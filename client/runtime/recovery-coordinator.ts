import type { CoinFlipApplication } from '../model/coin-flip-application.ts';
import type { GameState } from '../model/game-state.ts';
import type { Scheduler } from './scheduler.ts';

export class RecoveryCoordinator {
  private readonly model: CoinFlipApplication;
  private readonly scheduler: Scheduler;
  private readonly jitterMs: () => number;
  private readonly unsubscribe: () => void;
  private cancel: (() => void) | null = null;
  private attempts = 0;

  constructor(model: CoinFlipApplication, scheduler: Scheduler, jitterMs: () => number) {
    this.model = model;
    this.scheduler = scheduler;
    this.jitterMs = jitterMs;
    this.unsubscribe = model.subscribe(state => this.changed(state));
  }

  dispose(): void {
    this.cancel?.();
    this.cancel = null;
    this.unsubscribe();
  }

  private changed(state: GameState): void {
    if (state.phase === 'settled' || (state.phase === 'ready' && state.quote !== null)) this.attempts = 0;
    const recover = state.phase === 'recovering' || (state.phase === 'error' && state.reason === 'operation');
    if (!recover) { this.cancel?.(); this.cancel = null; return; }
    if (this.cancel !== null || this.attempts >= 3) return;
    const delayMs = 500 * 2 ** this.attempts + Math.max(0, Math.min(150, this.jitterMs()));
    this.attempts += 1;
    this.cancel = this.scheduler.after(delayMs, () => {
      this.cancel = null;
      void this.model.connect();
    });
  }
}
