import { GameFailure } from './game-failure.ts';
import { applyGameEvent } from './game-events.ts';
import { settledState } from './settlement.ts';
import type { Clock, CoinSide, GameEvent, GamePort, Round } from './contracts.ts';
import { canEditSelection, canPlaceRound, initialState, validBetMinor } from './game-state.ts';
import type { GameState } from './game-state.ts';
import { OperationScope } from './operation-scope.ts';

export class CoinFlipApplication {
  private state: GameState = initialState();
  private readonly listeners = new Set<(state: GameState) => void>();
  private readonly operations = new OperationScope();
  private readonly gamePort: GamePort | null;
  private readonly clock: Clock;
  private readonly unsubscribePort: () => void;
  private presentationSequence = 0;
  private pendingAcknowledgment: Round | null = null;
  private disposed = false;

  constructor(gamePort: GamePort | null, clock: Clock) {
    this.gamePort = gamePort;
    this.clock = clock;
    this.unsubscribePort = gamePort?.subscribe((event) => this.receive(event)) ?? (() => {});
  }

  getSnapshot(): GameState {
    return this.state;
  }

  hasGamePort(): boolean {
    return this.gamePort !== null;
  }

  canFlip(): boolean {
    return !this.disposed && canPlaceRound(this.state, this.clock.now());
  }

  subscribe(listener: (state: GameState) => void): () => void {
    if (this.disposed) return () => {};
    this.listeners.add(listener);
    listener(this.state);
    return () => { this.listeners.delete(listener); };
  }

  setBetMinor(betMinor: number): void {
    if (this.disposed || !canEditSelection(this.state)) return;
    if (!validBetMinor(betMinor)) {
      this.update({ ...this.state, notice: 'invalid-bet' });
      return;
    }
    if (betMinor === this.state.selection.betMinor) {
      if (this.state.notice === 'invalid-bet') this.update({ ...this.state, notice: null });
      return;
    }
    this.operations.cancel();
    this.update({
      ...this.state,
      selection: Object.freeze({ ...this.state.selection, betMinor }),
      quote: null,
      notice: null,
    });
    if (this.state.phase !== 'disconnected') void this.refreshQuote();
  }

  setPick(pick: CoinSide): void {
    if (this.disposed || !canEditSelection(this.state)) return;
    this.update({
      ...this.state,
      selection: Object.freeze({ ...this.state.selection, pick }),
    });
  }

  async connect(): Promise<void> {
    const port = this.gamePort;
    if (this.disposed || port === null || this.state.phase === 'connecting' ||
        this.state.phase === 'requesting' || this.state.phase === 'acknowledging' ||
        (this.state.phase === 'error' && this.state.reason === 'session-replaced')) return;
    const operation = this.operations.begin();
    this.update({ ...this.state, phase: 'connecting', quote: null, notice: null });
    try {
      const session = await port.loadSession(operation.signal);
      if (!operation.isCurrent()) return;
      const newSession = !session.resumed || this.state.sessionId !== session.sessionId;
      if (newSession) this.pendingAcknowledgment = null;
      const base: GameState = {
        ...this.state, phase: 'ready',
        sessionId: session.sessionId, balanceMinor: session.balanceMinor,
        wins: newSession ? 0 : this.state.wins,
        losses: newSession ? 0 : this.state.losses,
        lastSettledRound: newSession ? null : this.state.lastSettledRound, notice: null,
      };
      if (session.openRound !== null) {
        this.pendingAcknowledgment = null;
        this.present(base, session.openRound);
      } else {
        const acknowledged = this.pendingAcknowledgment;
        this.pendingAcknowledgment = null;
        this.update(acknowledged === null ? base : settledState(base, acknowledged, session.balanceMinor));
        await this.refreshQuote();
      }
    } catch (error: unknown) {
      if (operation.isCurrent()) this.failOperation(error);
    }
  }

  async flip(): Promise<void> {
    const port = this.gamePort;
    if (port === null || !this.canFlip()) return;
    const quote = this.state.quote;
    if (quote === null) return;
    const selection = this.state.selection;
    const operation = this.operations.begin();
    this.update({ ...this.state, phase: 'requesting', notice: null });
    try {
      const round = await port.placeRound({ ...selection, quoteId: quote.id }, operation.signal);
      if (!operation.isCurrent()) return;
      if (round.state !== 'open' || round.betMinor !== selection.betMinor ||
          round.pick !== selection.pick) throw new GameFailure('protocol', 'Round does not match the request.');
      this.present({
        ...this.state,
        quote: null,
        notice: round.multiplier === quote.multiplier ? null : 'multiplier-changed',
      }, round);
    } catch (error: unknown) {
      // The result may be unknown: reconcile instead of resending the mutation.
      if (operation.isCurrent()) this.failOperation(error);
    }
  }

  async finishPresentation(roundId: string, presentationId: number): Promise<void> {
    const port = this.gamePort;
    const state = this.state;
    if (this.disposed || port === null || state.phase !== 'presenting' ||
        state.round.id !== roundId || state.presentationId !== presentationId) return;
    const operation = this.operations.begin();
    this.pendingAcknowledgment = state.round;
    this.update({ ...state, phase: 'acknowledging' });
    try {
      const settlement = await port.acknowledgeRound(roundId, operation.signal);
      if (!operation.isCurrent()) return;
      if (settlement.roundId !== roundId) throw new GameFailure('protocol', 'Settlement round mismatch.');
      this.pendingAcknowledgment = null;
      this.update(settledState(this.state, state.round, settlement.balanceMinor));
      await this.refreshQuote();
    } catch (error: unknown) {
      if (operation.isCurrent()) this.failOperation(error);
    }
  }

  presentationFailed(roundId: string, presentationId: number): void {
    const state = this.state;
    if (this.disposed || state.phase !== 'presenting' ||
        state.round.id !== roundId || state.presentationId !== presentationId) return;
    this.operations.cancel();
    this.update({ ...state, phase: 'error', reason: 'presentation', notice: 'presentation-failed' });
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.operations.cancel();
    this.unsubscribePort();
    this.listeners.clear();
  }

  private async refreshQuote(): Promise<void> {
    const port = this.gamePort;
    if (this.disposed || port === null || !canEditSelection(this.state) ||
        this.state.phase === 'disconnected') return;
    const betMinor = this.state.selection.betMinor;
    const operation = this.operations.begin();
    try {
      const quote = await port.getQuote(betMinor, operation.signal);
      if (!operation.isCurrent()) return;
      if (quote.betMinor !== betMinor || quote.expiresAtMs <= this.clock.now()) {
        throw new GameFailure('protocol', 'Quote does not match the current selection or has expired.');
      }
      this.update({
        ...this.state, quote: Object.freeze({ ...quote }),
        notice: this.state.balanceMinor !== null && betMinor > this.state.balanceMinor
          ? 'insufficient-balance' : this.state.notice === 'multiplier-changed' ? 'multiplier-changed' : null,
      });
    } catch (error: unknown) {
      if (operation.isCurrent()) this.failOperation(error);
    }
  }

  private present(state: GameState, round: Round): void {
    if (round.state !== 'open') throw new Error('Only an open round can be presented.');
    this.presentationSequence += 1;
    this.update({
      ...state,
      phase: 'presenting',
      selection: Object.freeze({ betMinor: round.betMinor, pick: round.pick }),
      round: Object.freeze({ ...round }),
      presentationId: this.presentationSequence,
    });
  }

  private receive(event: GameEvent): void {
    if (this.disposed) return;
    if (event.type === 'disconnected' || event.type === 'session-replaced' || event.type === 'protocol-error') {
      this.operations.cancel();
    }
    const next = applyGameEvent(this.state, event);
    if (next === this.state) return;
    this.update(next);
    if (event.type === 'quote-expired') void this.refreshQuote();
  }

  private failOperation(error: unknown): void {
    const protocol = error instanceof GameFailure && error.kind === 'protocol';
    this.update({
      ...this.state, phase: 'error', reason: protocol ? 'protocol' : 'operation',
      quote: null, notice: protocol ? 'protocol-error' : 'operation-failed',
    });
  }

  private update(state: GameState): void {
    this.state = Object.freeze(state);
    for (const listener of [...this.listeners]) listener(this.state);
  }
}
