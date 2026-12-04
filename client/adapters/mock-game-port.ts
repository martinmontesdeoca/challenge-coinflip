import type { GameEvent, GamePort, Quote, Round, Selection, SessionSnapshot, Settlement } from '../model/contracts.ts';
import { GameFailure } from '../model/game-failure.ts';
import { runtimeScheduler } from '../runtime/scheduler.ts';
import type { Scheduler } from '../runtime/scheduler.ts';
import { nativeSocket } from './socket.ts';
import type { SocketFactory } from './socket.ts';
import type { Push } from './mock-protocol.ts';
import { RpcSocket } from './rpc-socket.ts';

export interface MockPortOptions {
  readonly endpoint: string;
  readonly userId: string;
  readonly sessionId?: string | null;
  readonly saveSession?: (sessionId: string) => void;
  readonly scheduler?: Scheduler;
  readonly socketFactory?: SocketFactory;
  readonly requestId?: () => string;
  readonly timeoutMs?: number;
  readonly heartbeatMs?: number;
}

export class MockGamePort implements GamePort {
  private readonly options: MockPortOptions;
  private readonly scheduler: Scheduler;
  private readonly rpc: RpcSocket;
  private readonly listeners = new Set<(event: GameEvent) => void>();
  private sessionId: string | null;
  private quote: Quote | null = null;
  private cancelExpiry: (() => void) | null = null;

  constructor(options: MockPortOptions) {
    const url = new URL(options.endpoint);
    if (!['ws:', 'wss:'].includes(url.protocol) || url.pathname !== '/games/coinflip' ||
        url.username !== '' || url.password !== '' || options.userId.length === 0) {
      throw new Error('Invalid mock endpoint or player.');
    }
    this.options = options;
    this.sessionId = options.sessionId ?? null;
    this.scheduler = options.scheduler ?? runtimeScheduler;
    this.rpc = new RpcSocket({
      scheduler: this.scheduler, socketFactory: options.socketFactory ?? nativeSocket,
      requestId: options.requestId ?? (() => crypto.randomUUID()),
      timeoutMs: options.timeoutMs ?? 6000, heartbeatMs: options.heartbeatMs ?? 15_000,
      onPush: push => this.receive(push),
      onDisconnect: kind => {
        this.clearQuote();
        this.emit({ type: kind === 'session-replaced' ? 'session-replaced'
          : kind === 'protocol' ? 'protocol-error' : 'disconnected' });
      },
    });
  }

  async loadSession(signal: AbortSignal): Promise<SessionSnapshot> {
    this.clearQuote();
    const url = new URL(this.options.endpoint);
    url.searchParams.set('userId', this.options.userId);
    if (this.sessionId !== null) url.searchParams.set('sessionId', this.sessionId);
    await this.rpc.open(url.href, signal);
    const reply = await this.rpc.request('hello', { clientVersion: 'coinflip-client/0.1' }, 'welcome', signal);
    if (reply.type !== 'welcome' || reply.userId !== this.options.userId) {
      throw new GameFailure('protocol', 'Welcome does not match the player.');
    }
    this.sessionId = reply.session.sessionId;
    this.options.saveSession?.(this.sessionId);
    this.rpc.startHeartbeat();
    return reply.session;
  }

  async getQuote(betMinor: number, signal: AbortSignal): Promise<Quote> {
    const reply = await this.rpc.request('get_quote', { bet: betMinor / 100 }, 'quote', signal);
    if (reply.type !== 'quote' || reply.quote.betMinor !== betMinor) {
      throw new GameFailure('protocol', 'Quote does not match the selection.');
    }
    this.clearQuote();
    this.quote = reply.quote;
    const id = reply.quote.id;
    this.cancelExpiry = this.scheduler.after(Math.max(0, reply.quote.expiresAtMs - this.scheduler.now()), () => {
      if (this.quote?.id !== id) return;
      this.clearQuote();
      this.emit({ type: 'quote-expired', quoteId: id });
    });
    return reply.quote;
  }

  async placeRound(selection: Selection & { readonly quoteId: string }, signal: AbortSignal): Promise<Round> {
    const reply = await this.rpc.request('place_round', {
      bet: selection.betMinor / 100, pick: selection.pick, quoteId: selection.quoteId,
    }, 'round', signal);
    if (reply.type !== 'round') throw new GameFailure('protocol', 'Expected round reply.');
    this.clearQuote();
    return reply.round;
  }

  async acknowledgeRound(roundId: string, signal: AbortSignal): Promise<Settlement> {
    const reply = await this.rpc.request('ack_round', { roundId }, 'acked', signal);
    if (reply.type !== 'acked') throw new GameFailure('protocol', 'Expected settlement reply.');
    return reply.settlement;
  }

  subscribe(listener: (event: GameEvent) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  dispose(): void {
    this.clearQuote();
    this.listeners.clear();
    this.rpc.dispose();
  }

  private receive(push: Push): void {
    switch (push.type) {
      case 'balance_changed': this.emit({ type: 'balance-changed', balanceMinor: push.balanceMinor }); return;
      case 'quote_changed':
        if (this.quote?.id === push.quoteId && this.quote.betMinor === push.betMinor) {
          this.quote = Object.freeze({ ...this.quote, multiplier: push.multiplier });
          this.emit({ type: 'quote-changed', quote: this.quote });
        }
        return;
      case 'session_replaced': return;
    }
  }

  private clearQuote(): void {
    this.cancelExpiry?.();
    this.cancelExpiry = null;
    this.quote = null;
  }

  private emit(event: GameEvent): void {
    for (const listener of [...this.listeners]) listener(event);
  }
}
