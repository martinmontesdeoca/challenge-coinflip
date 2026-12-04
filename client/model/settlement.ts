import type { Round } from './contracts.ts';
import type { GameState } from './game-state.ts';

export function settledState(state: GameState, original: Round, balanceMinor: number): GameState {
  const round: Round = Object.freeze({ ...original, state: 'acked' });
  const counted = state.lastSettledRound?.id === round.id;
  const won = round.result === round.pick;
  return {
    ...state, phase: 'settled', round, lastSettledRound: round, balanceMinor, quote: null,
    wins: state.wins + (!counted && won ? 1 : 0),
    losses: state.losses + (!counted && !won ? 1 : 0),
  };
}
