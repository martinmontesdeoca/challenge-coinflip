import type {
  CoinFlipView, CoinFlipViewModel, RoundPresentation, ViewIntent,
} from '../presenter/coin-flip-view.ts';

export class RecordingView implements CoinFlipView {
  readonly models: CoinFlipViewModel[] = [];
  readonly presentations: RoundPresentation[] = [];
  cancellations = 0;
  disposals = 0;
  private listener: ((intent: ViewIntent) => void) | null = null;

  render(model: CoinFlipViewModel): void {
    this.models.push(model);
  }

  subscribe(listener: (intent: ViewIntent) => void): () => void {
    this.listener = listener;
    return () => { this.listener = null; };
  }

  present(command: RoundPresentation): void {
    this.presentations.push(command);
  }

  cancelPresentation(): void {
    this.cancellations += 1;
  }

  dispose(): void {
    this.disposals += 1;
  }

  emit(intent: ViewIntent): void {
    this.listener?.(intent);
  }

  latest(): CoinFlipViewModel {
    const model = this.models.at(-1);
    if (model === undefined) throw new Error('No View model was rendered.');
    return model;
  }
}
