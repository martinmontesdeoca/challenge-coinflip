import type { Quote, Round, Selection } from './contracts.ts';

export type Notice =
  | 'protocol-error'
  | 'insufficient-balance'
  | 'invalid-bet'
  | 'quote-expired'
  | 'multiplier-changed'
  | 'operation-failed'
  | 'connection-lost'
  | 'session-replaced'
  | 'presentation-failed';

interface CommonState {
  readonly selection: Selection;
  readonly sessionId: string | null;
  readonly balanceMinor: number | null;
  readonly quote: Quote | null;
  readonly lastSettledRound: Round | null;
  readonly wins: number;
  readonly losses: number;
  readonly notice: Notice | null;
}

export type GameState = CommonState & (
  | { readonly phase: 'disconnected' }
  | { readonly phase: 'connecting' }
  | { readonly phase: 'ready' }
  | { readonly phase: 'requesting' }
  | { readonly phase: 'presenting'; readonly round: Round; readonly presentationId: number }
  | { readonly phase: 'acknowledging'; readonly round: Round; readonly presentationId: number }
  | { readonly phase: 'settled'; readonly round: Round }
  | { readonly phase: 'recovering' }
  | { readonly phase: 'error'; readonly reason: 'operation' | 'session-replaced' | 'presentation' | 'protocol' }
);

export function initialState(): GameState {
  return Object.freeze({
    phase: 'disconnected',
    selection: Object.freeze({ betMinor: 1000, pick: 'heads' }),
    sessionId: null,
    balanceMinor: null,
    quote: null,
    lastSettledRound: null,
    wins: 0,
    losses: 0,
    notice: null,
  });
}

export function canEditSelection(state: GameState): boolean {
  return state.phase === 'disconnected' || state.phase === 'ready' || state.phase === 'settled';
}

export function validBetMinor(betMinor: number): boolean {
  return Number.isSafeInteger(betMinor) && betMinor >= 100 &&
    betMinor <= 500_000 && betMinor % 100 === 0;
}

export function canPlaceRound(state: GameState, nowMs: number): boolean {
  return (state.phase === 'ready' || state.phase === 'settled') &&
    validBetMinor(state.selection.betMinor) &&
    state.balanceMinor !== null &&
    state.selection.betMinor <= state.balanceMinor &&
    state.quote !== null &&
    state.quote.betMinor === state.selection.betMinor &&
    state.quote.expiresAtMs > nowMs;
}
