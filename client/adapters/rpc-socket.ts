import { GameFailure } from '../model/game-failure.ts';
import type { Scheduler } from '../runtime/scheduler.ts';
import { decodeMessage } from './mock-protocol.ts';
import type { Push, Reply } from './mock-protocol.ts';
import type { SocketFactory, SocketHandle } from './socket.ts';

interface Pending {
  readonly expected: Reply['type'];
  readonly resolve: (reply: Reply) => void;
  readonly reject: (error: Error) => void;
  cleanup(): void;
}

export type DisconnectKind = 'network' | 'protocol' | 'session-replaced';

export interface RpcOptions {
  readonly scheduler: Scheduler;
  readonly socketFactory: SocketFactory;
  readonly requestId: () => string;
  readonly onPush: (push: Push) => void;
  readonly onDisconnect: (kind: DisconnectKind) => void;
  readonly timeoutMs: number;
  readonly heartbeatMs: number;
}

export class RpcSocket {
  private readonly options: RpcOptions;
  private readonly pending = new Map<string, Pending>();
  private socket: SocketHandle | null = null;
  private opening: { resolve(): void; reject(error: Error): void; cleanup(): void } | null = null;
  private cancelHeartbeat: (() => void) | null = null;
  private connected = false;
  private generation = 0;
  private terminal = false;
  private disposed = false;

  constructor(options: RpcOptions) { this.options = options; }

  async open(url: string, signal: AbortSignal): Promise<void> {
    if (this.disposed || this.terminal) throw new GameFailure('network', 'Connection is unavailable.');
    this.reset(new GameFailure('network', 'Connection replaced.'));
    signal.throwIfAborted();
    const generation = this.generation;
    await new Promise<void>((resolve, reject) => {
      const abort = () => this.reset(new GameFailure('network', 'Connection cancelled.'));
      const cancel = this.options.scheduler.after(this.options.timeoutMs, () => this.lose('network'));
      signal.addEventListener('abort', abort, { once: true });
      this.opening = {
        resolve, reject,
        cleanup: () => { cancel(); signal.removeEventListener('abort', abort); },
      };
      try {
        this.socket = this.options.socketFactory(url, {
          opened: () => {
            if (generation !== this.generation) return;
            this.connected = true;
            const opening = this.opening;
            this.opening = null;
            opening?.cleanup();
            opening?.resolve();
          },
          message: data => { if (generation === this.generation) this.receive(data); },
          closed: code => { if (generation === this.generation) this.lose(code === 4009 ? 'session-replaced' : 'network'); },
          failed: () => { if (generation === this.generation) this.lose('network'); },
        });
      } catch { this.lose('network'); }
    });
  }

  request(
    type: 'hello' | 'get_quote' | 'place_round' | 'ack_round' | 'ping',
    body: Readonly<Record<string, string | number>>,
    expected: Reply['type'],
    signal: AbortSignal,
  ): Promise<Reply> {
    if (signal.aborted) return Promise.reject(new GameFailure('network', 'Request cancelled.'));
    if (!this.connected || this.socket === null || this.pending.size >= 16) {
      return Promise.reject(new GameFailure('network', 'Connection is not ready.'));
    }
    const reqId = this.options.requestId();
    return new Promise<Reply>((resolve, reject) => {
      const abort = () => {
        const entry = this.pending.get(reqId);
        this.pending.delete(reqId);
        entry?.cleanup();
        reject(new GameFailure('network', 'Request cancelled.'));
      };
      const cancel = this.options.scheduler.after(this.options.timeoutMs, () => this.lose('network'));
      signal.addEventListener('abort', abort, { once: true });
      this.pending.set(reqId, {
        expected, resolve, reject,
        cleanup: () => { cancel(); signal.removeEventListener('abort', abort); },
      });
      try { this.socket?.send(JSON.stringify({ reqId, type, ...body })); }
      catch { this.lose('network'); }
    });
  }

  startHeartbeat(): void {
    this.cancelHeartbeat?.();
    this.cancelHeartbeat = this.options.scheduler.after(this.options.heartbeatMs, () => {
      this.cancelHeartbeat = null;
      const lifetime = new AbortController();
      void this.request('ping', {}, 'pong', lifetime.signal).then(
        () => { if (this.connected) this.startHeartbeat(); },
        () => { if (this.connected) this.lose('network'); },
      );
    });
  }

  dispose(): void {
    this.disposed = true;
    this.reset(new GameFailure('network', 'Connection disposed.'));
  }

  private receive(data: unknown): void {
    let message: Reply | Push;
    try { message = decodeMessage(data); }
    catch { this.lose('protocol'); return; }
    if (!('reqId' in message)) {
      if (message.type === 'session_replaced') this.lose('session-replaced');
      else this.options.onPush(message);
      return;
    }
    if (message.reqId === null) { this.lose('protocol'); return; }
    const entry = this.pending.get(message.reqId);
    // Replayed, duplicate and obsolete requests cannot resolve a new operation.
    if (entry === undefined) return;
    this.pending.delete(message.reqId);
    entry.cleanup();
    if (message.type === 'error') {
      entry.reject(new GameFailure('rejected', 'The mock rejected the request.', message.code));
    } else if (message.type !== entry.expected) {
      entry.reject(new GameFailure('protocol', 'Unexpected correlated reply.'));
      this.lose('protocol');
    } else entry.resolve(message);
  }

  private lose(kind: DisconnectKind): void {
    if (this.disposed || (this.terminal && kind === 'session-replaced')) return;
    if (kind === 'session-replaced') this.terminal = true;
    this.reset(new GameFailure(kind === 'protocol' ? 'protocol' : 'network', 'Mock connection interrupted.'));
    this.options.onDisconnect(kind);
  }

  private reset(error: Error): void {
    this.generation += 1;
    this.connected = false;
    this.cancelHeartbeat?.();
    this.cancelHeartbeat = null;
    const opening = this.opening;
    this.opening = null;
    opening?.cleanup();
    opening?.reject(error);
    for (const entry of this.pending.values()) { entry.cleanup(); entry.reject(error); }
    this.pending.clear();
    const socket = this.socket;
    this.socket = null;
    socket?.dispose();
  }
}
