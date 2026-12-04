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
      const newSession = this.state.sessionId !== session.sessionId;
      const base = {
        ...this.state,
        sessionId: session.sessionId,
        balanceMinor: session.balanceMinor,
        wins: newSession ? 0 : this.state.wins,
        losses: newSession ? 0 : this.state.losses,
        lastSettledRound: newSession ? null : this.state.lastSettledRound,
        notice: null,
      };
      if (session.openRound !== null) {
        this.present({ ...base, phase: 'ready' }, session.openRound);
      } else {
        this.update({ ...base, phase: 'ready' });
        await this.refreshQuote();
      }
    } catch {
      if (operation.isCurrent()) this.failOperation();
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
          round.pick !== selection.pick) throw new Error('Round does not match the request.');
      this.present({
        ...this.state,
        quote: null,
        notice: round.multiplier === quote.multiplier ? null : 'multiplier-changed',
      }, round);
    } catch {
      // The result may be unknown: reconcile instead of resending the mutation.
      if (operation.isCurrent()) this.failOperation();
    }
  }

  async finishPresentation(roundId: string, presentationId: number): Promise<void> {
    const port = this.gamePort;
    const state = this.state;
    if (this.disposed || port === null || state.phase !== 'presenting' ||
        state.round.id !== roundId || state.presentationId !== presentationId) return;
    const operation = this.operations.begin();
    this.update({ ...state, phase: 'acknowledging' });
    try {
      const settlement = await port.acknowledgeRound(roundId, operation.signal);
      if (!operation.isCurrent()) return;
      if (settlement.roundId !== roundId) throw new Error('Settlement round mismatch.');
      const round: Round = Object.freeze({ ...state.round, state: 'acked' });
      const won = round.result === round.pick;
      this.update({
        ...this.state,
        phase: 'settled',
        round,
        lastSettledRound: round,
        balanceMinor: settlement.balanceMinor,
        wins: this.state.wins + (won ? 1 : 0),
        losses: this.state.losses + (won ? 0 : 1),
        quote: null,
      });
      await this.refreshQuote();
    } catch {
      if (operation.isCurrent()) this.failOperation();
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
        throw new Error('Quote does not match the current selection or has expired.');
      }
      this.update({ ...this.state, quote: Object.freeze({ ...quote }), notice: null });
    } catch {
      if (operation.isCurrent()) this.failOperation();
    }
  }

  private present(state: GameState, round: Round): void {
    if (round.state !== 'open') throw new Error('Only an open round can be presented.');
    this.presentationSequence += 1;
    this.update({
      ...state,
      phase: 'presenting',
      round: Object.freeze({ ...round }),
      presentationId: this.presentationSequence,
    });
  }

  private receive(event: GameEvent): void {
    if (this.disposed) return;
    switch (event.type) {
      case 'balance-changed':
        this.update({ ...this.state, balanceMinor: event.balanceMinor });
        return;
      case 'quote-changed':
        if (this.state.quote?.id === event.quote.id &&
            event.quote.betMinor === this.state.selection.betMinor) {
          this.update({ ...this.state, quote: Object.freeze({ ...event.quote }) });
        }
        return;
      case 'disconnected':
        this.operations.cancel();
        this.update({ ...this.state, phase: 'recovering', quote: null, notice: 'connection-lost' });
        return;
      case 'session-replaced':
        this.operations.cancel();
        this.update({
          ...this.state, phase: 'error', reason: 'session-replaced',
          quote: null, notice: 'session-replaced',
        });
        return;
    }
  }

  private failOperation(): void {
    this.update({ ...this.state, phase: 'error', reason: 'operation', quote: null, notice: 'operation-failed' });
  }

  private update(state: GameState): void {
    this.state = Object.freeze(state);
    for (const listener of [...this.listeners]) listener(this.state);
  }
}
