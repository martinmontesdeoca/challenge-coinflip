import { CoinFlipApplication } from './model/coin-flip-application.ts';
import type { Clock, GamePort } from './model/contracts.ts';
import { CoinFlipPresenter } from './presenter/coin-flip-presenter.ts';
import type { CoinFlipView } from './presenter/coin-flip-view.ts';

interface ClientOptions {
  readonly view: CoinFlipView;
  readonly gamePort?: GamePort;
  readonly clock?: Clock;
}

export interface CoinFlipClient {
  readonly model: CoinFlipApplication;
  dispose(): void;
}

// The caller transfers ownership of the View and optional adapter to this root.
// Construction renders disconnected state; it does not connect or place a bet.
export function createCoinFlipClient(options: ClientOptions): CoinFlipClient {
  const model = new CoinFlipApplication(
    options.gamePort ?? null,
    options.clock ?? { now: () => Date.now() },
  );
  const presenter = new CoinFlipPresenter(model, options.view);
  let disposed = false;
  return {
    model,
    dispose() {
      if (disposed) return;
      disposed = true;
      presenter.dispose();
      model.dispose();
      options.gamePort?.dispose();
      options.view.dispose();
    },
  };
}
