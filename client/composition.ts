import { RecoveryCoordinator } from './runtime/recovery-coordinator.ts';
import { runtimeScheduler } from './runtime/scheduler.ts';
import type { Scheduler } from './runtime/scheduler.ts';
import { CoinFlipApplication } from './model/coin-flip-application.ts';
import type { Clock, GamePort } from './model/contracts.ts';
import { CoinFlipPresenter } from './presenter/coin-flip-presenter.ts';
import type { CoinFlipView } from './presenter/coin-flip-view.ts';

interface ClientOptions {
  readonly gamePort?: GamePort;
  readonly clock?: Clock;
  readonly scheduler?: Scheduler;
  readonly recoveryJitterMs?: () => number;
}

export interface CoinFlipClient {
  readonly model: CoinFlipApplication;
  dispose(): void;
}

interface CoinFlipRuntime extends CoinFlipClient {
  attachView(view: CoinFlipView): void;
}

// Own the adapter and Model while the browser initializes its View.
export function createCoinFlipRuntime(options: ClientOptions): CoinFlipRuntime {
  const scheduler = options.scheduler ?? runtimeScheduler;
  const clock = options.clock ?? scheduler;
  const model = new CoinFlipApplication(
    options.gamePort ?? null,
    clock,
  );
  let presenter: CoinFlipPresenter | null = null;
  let view: CoinFlipView | null = null;
  // Jitter affects transport recovery only, never outcomes or money.
  const recovery = new RecoveryCoordinator(model, scheduler, options.recoveryJitterMs ?? (() => Math.floor(Math.random() * 150)));
  let disposed = false;
  return {
    model,
    attachView(nextView) {
      if (disposed || view !== null) throw new Error('Cannot attach another Coin Flip View.');
      view = nextView;
      presenter = new CoinFlipPresenter(model, nextView, clock);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      recovery.dispose();
      presenter?.dispose();
      model.dispose();
      options.gamePort?.dispose();
      view?.dispose();
    },
  };
}

// Synchronous composition remains available for callers with a ready View.
export function createCoinFlipClient(options: ClientOptions & { readonly view: CoinFlipView }): CoinFlipClient {
  const runtime = createCoinFlipRuntime(options);
  try {
    runtime.attachView(options.view);
    return runtime;
  } catch (error: unknown) {
    runtime.dispose();
    throw error;
  }
}
