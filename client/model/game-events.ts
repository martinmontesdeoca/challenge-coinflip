import type { GameEvent } from './contracts.ts';
import type { GameState } from './game-state.ts';

export function applyGameEvent(state: GameState, event: GameEvent): GameState {
  switch (event.type) {
    case 'balance-changed': return { ...state, balanceMinor: event.balanceMinor };
    case 'quote-changed':
      return state.quote?.id === event.quote.id && event.quote.betMinor === state.selection.betMinor
        ? { ...state, quote: Object.freeze({ ...event.quote }) } : state;
    case 'quote-expired':
      return state.quote?.id === event.quoteId
        ? { ...state, quote: null, notice: 'quote-expired' } : state;
    case 'disconnected':
      return { ...state, phase: 'recovering', quote: null, notice: 'connection-lost' };
    case 'protocol-error':
      return { ...state, phase: 'error', reason: 'protocol', quote: null, notice: 'protocol-error' };
    case 'session-replaced':
      return { ...state, phase: 'error', reason: 'session-replaced', quote: null, notice: 'session-replaced' };
  }
}
