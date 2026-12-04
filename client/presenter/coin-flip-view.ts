import type { CoinSide } from '../model/contracts.ts';
import type { GameState, Notice } from '../model/game-state.ts';

export type ViewIntent =
  | { readonly type: 'bet-changed'; readonly betMinor: number }
  | { readonly type: 'pick-changed'; readonly pick: CoinSide }
  | { readonly type: 'turbo-changed'; readonly enabled: boolean }
  | { readonly type: 'flip' }
  | { readonly type: 'retry' }
  | { readonly type: 'presentation-finished'; readonly roundId: string; readonly presentationId: number }
  | { readonly type: 'presentation-failed'; readonly roundId: string; readonly presentationId: number };

export interface CoinFlipViewModel {
  readonly phase: GameState['phase'];
  readonly betMinor: number;
  readonly pick: CoinSide;
  readonly balanceMinor: number | null;
  readonly quotedMultiplier: number | null;
  // Non-authoritative estimate for a current quote; payoutMinor is server-owned.
  readonly potentialWinMinor: number | null;
  readonly appliedMultiplier: number | null;
  readonly result: CoinSide | null;
  readonly payoutMinor: number | null;
  readonly settledRoundId: string | null;
  readonly wins: number;
  readonly losses: number;
  readonly turbo: boolean;
  readonly canEdit: boolean;
  readonly canFlip: boolean;
  readonly canRetry: boolean;
  readonly notice: Notice | null;
}

export interface RoundPresentation {
  readonly roundId: string;
  readonly presentationId: number;
  readonly result: CoinSide;
  readonly payoutMinor: number;
}

// Rendering and motion belong here. Completion reports identity, never economics.
export interface CoinFlipView {
  render(model: CoinFlipViewModel): void;
  subscribe(listener: (intent: ViewIntent) => void): () => void;
  present(command: RoundPresentation): void;
  cancelPresentation(): void;
  dispose(): void;
}
