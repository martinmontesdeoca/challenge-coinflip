import { RecoveryCoordinator } from './runtime/recovery-coordinator.ts';
import { runtimeScheduler } from './runtime/scheduler.ts';
import type { Scheduler } from './runtime/scheduler.ts';
import { CoinFlipApplication } from './model/coin-flip-application.ts';
import type { Clock, GamePort } from './model/contracts.ts';
import { CoinFlipPresenter } from './presenter/coin-flip-presenter.ts';
import type { CoinFlipView } from './presenter/coin-flip-view.ts';

interface ClientOptions {
  readonly view: CoinFlipView;
  readonly gamePort?: GamePort;
  readonly clock?: Clock;
  readonly scheduler?: Scheduler;
  readonly recoveryJitterMs?: () => number;
}

export interface CoinFlipClient {
  readonly model: CoinFlipApplication;
  dispose(): void;
}

// The caller transfers ownership of the View and optional adapter to this root.
// Construction renders disconnected state; it does not connect or place a bet.
export function createCoinFlipClient(options: ClientOptions): CoinFlipClient {
  const scheduler = options.scheduler ?? runtimeScheduler;
  const clock = options.clock ?? scheduler;
  const model = new CoinFlipApplication(
    options.gamePort ?? null,
    clock,
  );
  const presenter = new CoinFlipPresenter(model, options.view, clock);
  // Jitter affects transport recovery only, never outcomes or money.
  const recovery = new RecoveryCoordinator(model, scheduler, options.recoveryJitterMs ?? (() => Math.floor(Math.random() * 150)));
  let disposed = false;
  return {
    model,
    dispose() {
      if (disposed) return;
      disposed = true;
      recovery.dispose();
      presenter.dispose();
      model.dispose();
      options.gamePort?.dispose();
      options.view.dispose();
    },
  };
}
