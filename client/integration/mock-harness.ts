import { fork } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { CoinFlipApplication } from '../model/coin-flip-application.ts';
import type { GameState } from '../model/game-state.ts';

export interface Observation {
  readonly kind: string;
  readonly frameType?: string | null;
  readonly direction?: string;
  readonly commandId?: number;
  readonly url?: string;
  readonly epochMs?: number;
  readonly message?: string;
}

function observation(value: unknown): value is Observation {
  return typeof value === 'object' && value !== null && 'kind' in value && typeof value.kind === 'string';
}

export class MockHarness {
  readonly observations: Observation[] = [];
  private readonly child: ChildProcess;
  private readonly listeners = new Set<(entry: Observation) => void>();
  private sequence = 0;
  private stopped = false;
  private readonly exited: Promise<void>;
  url = '';
  epochMs = 0;

  private constructor() {
    this.child = fork(fileURLToPath(new URL('./mock-process.mjs', import.meta.url)), [], {
      cwd: fileURLToPath(new URL('../../', import.meta.url)),
      execArgv: [], stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
    });
    this.exited = new Promise(resolve => { this.child.once('exit', () => resolve()); });
    this.child.on('message', (message: unknown) => {
      if (!observation(message)) return;
      this.observations.push(message);
      for (const listener of [...this.listeners]) listener(message);
    });
    this.child.stderr?.on('data', data => {
      const message = { kind: 'failed', message: String(data) };
      this.observations.push(message);
      for (const listener of [...this.listeners]) listener(message);
    });
  }

  static async start(t: TestContext, options: { duplicate?: boolean; tierShift?: boolean; internalError?: boolean } = {}): Promise<MockHarness> {
    const server = new MockHarness();
    t.after(() => server.stop());
    const ready = server.next(entry => entry.kind === 'ready');
    server.child.send({ type: 'init', epochMs: Date.now(), ...options });
    const info = await ready;
    if (typeof info.url !== 'string' || typeof info.epochMs !== 'number') throw new Error('Invalid mock startup.');
    server.url = info.url;
    server.epochMs = info.epochMs;
    return server;
  }

  next(predicate: (entry: Observation) => boolean, afterIndex = this.observations.length): Promise<Observation> {
    const existing = this.observations.slice(afterIndex).find(predicate);
    if (existing !== undefined) return Promise.resolve(existing);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { cleanup(); reject(new Error('Timed out waiting for mock observation.')); }, 5000);
      const cleanup = () => { clearTimeout(timer); this.listeners.delete(listener); };
      const listener = (entry: Observation) => {
        if (entry.kind === 'failed') { cleanup(); reject(new Error(entry.message)); }
        else if (predicate(entry)) { cleanup(); resolve(entry); }
      };
      this.listeners.add(listener);
    });
  }

  count(type: string): number {
    return this.observations.filter(entry => entry.kind === 'frame' && entry.direction === 'in' && entry.frameType === type).length;
  }

  async command(type: 'advance' | 'latency', value: number): Promise<void> {
    const commandId = ++this.sequence;
    const done = this.next(entry => entry.kind === 'advanced' && entry.commandId === commandId);
    this.child.send(type === 'advance' ? { type, ms: value, commandId } : { type, probability: value, commandId });
    await done;
  }

  async stop(): Promise<void> {
    if (this.stopped) return;
    this.stopped = true;
    this.child.kill();
    await this.exited;
    this.listeners.clear();
  }
}

export function waitState(model: CoinFlipApplication, predicate: (state: GameState) => boolean): Promise<GameState> {
  const current = model.getSnapshot();
  if (predicate(current)) return Promise.resolve(current);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { unsubscribe(); reject(new Error('Timed out waiting for client state.')); }, 5000);
    const unsubscribe = model.subscribe(state => {
      if (!predicate(state)) return;
      clearTimeout(timer);
      unsubscribe();
      resolve(state);
    });
  });
}
