import { quotedPotentialWinMinor } from './quoted-potential-win.ts';
import type { Clock } from '../model/contracts.ts';
import type { GameState } from '../model/game-state.ts';
import { canEditSelection } from '../model/game-state.ts';
import type { CoinFlipApplication } from '../model/coin-flip-application.ts';
import type { CoinFlipView, CoinFlipViewModel, ViewIntent } from './coin-flip-view.ts';

export class CoinFlipPresenter {
  private readonly model: CoinFlipApplication;
  private readonly clock: Clock;
  private readonly view: CoinFlipView;
  private readonly unsubscribeModel: () => void;
  private readonly unsubscribeView: () => void;
  private activePresentation: string | null = null;
  private turbo = false;
  private disposed = false;

  constructor(model: CoinFlipApplication, view: CoinFlipView, clock: Clock) {
    this.clock = clock;
    this.model = model;
    this.view = view;
    this.unsubscribeView = view.subscribe((intent) => this.handle(intent));
    this.unsubscribeModel = model.subscribe((state) => this.render(state));
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.unsubscribeView();
    this.unsubscribeModel();
    this.view.cancelPresentation();
    this.activePresentation = null;
  }

  private handle(intent: ViewIntent): void {
    if (this.disposed) return;
    switch (intent.type) {
      case 'bet-changed':
        this.model.setBetMinor(intent.betMinor);
        return;
      case 'pick-changed':
        this.model.setPick(intent.pick);
        return;
      case 'turbo-changed':
        this.turbo = intent.enabled;
        this.render(this.model.getSnapshot());
        return;
      case 'flip':
        void this.model.flip();
        return;
      case 'retry':
        void this.model.connect();
        return;
      case 'presentation-finished':
        void this.model.finishPresentation(intent.roundId, intent.presentationId);
        return;
      case 'presentation-failed':
        this.model.presentationFailed(intent.roundId, intent.presentationId);
        return;
    }
  }

  private render(state: GameState): void {
    const round = state.phase === 'presenting' || state.phase === 'acknowledging' ||
      state.phase === 'settled' ? state.round : state.lastSettledRound;
    const viewModel: CoinFlipViewModel = Object.freeze({
      phase: state.phase,
      betMinor: state.selection.betMinor,
      pick: state.selection.pick,
      balanceMinor: state.balanceMinor,
      quotedMultiplier: state.quote?.multiplier ?? null,
      potentialWinMinor: quotedPotentialWinMinor(state, this.clock.now()),
      appliedMultiplier: round?.multiplier ?? null,
      result: round?.result ?? null,
      payoutMinor: round?.payoutMinor ?? null,
      settledRoundId: state.phase === 'settled' ? state.round.id : null,
      wins: state.wins,
      losses: state.losses,
      turbo: this.turbo,
      canEdit: canEditSelection(state),
      canFlip: this.model.canFlip(),
      canRetry: this.model.hasGamePort() &&
        (state.phase === 'disconnected' || state.phase === 'recovering' ||
          (state.phase === 'error' && state.reason !== 'session-replaced')),
      notice: state.notice,
    });
    this.view.render(viewModel);
    if (state.phase === 'presenting') {
      const key = state.round.id + ':' + state.presentationId;
      if (this.activePresentation === key) return;
      if (this.activePresentation !== null) this.view.cancelPresentation();
      this.activePresentation = key;
      this.view.present({
        roundId: state.round.id,
        presentationId: state.presentationId,
        result: state.round.result,
        payoutMinor: state.round.payoutMinor,
      });
    } else if (this.activePresentation !== null) {
      this.activePresentation = null;
      this.view.cancelPresentation();
    }
  }
}
