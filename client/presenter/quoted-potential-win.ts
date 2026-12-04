import type { GameState } from '../model/game-state.ts';
import { canEditSelection, validBetMinor } from '../model/game-state.ts';

// Display-only estimate from the server quote. Never used to settle a round.
export function quotedPotentialWinMinor(state: GameState, nowMs: number): number | null {
  const quote = state.quote;
  if (!canEditSelection(state) || state.notice === 'invalid-bet' ||
      !validBetMinor(state.selection.betMinor) || quote === null ||
      quote.betMinor !== state.selection.betMinor || !Number.isFinite(nowMs) ||
      quote.expiresAtMs <= nowMs || !Number.isFinite(quote.multiplier)) return null;

  // The supplied mock quotes hundredths and accepts whole-credit bets.
  // Integer multiplication avoids arbitrary floating-point money arithmetic.
  const scaledMultiplier = quote.multiplier * 100;
  const multiplierHundredths = Math.round(scaledMultiplier);
  if (!Number.isSafeInteger(multiplierHundredths) || multiplierHundredths <= 0 ||
      Math.abs(scaledMultiplier - multiplierHundredths) > 1e-6) return null;
  const estimateMinor = (quote.betMinor / 100) * multiplierHundredths;
  return Number.isSafeInteger(estimateMinor) ? estimateMinor : null;
}
