export type CoinSide = 'heads' | 'tails';

export interface Selection {
  readonly betMinor: number;
  readonly pick: CoinSide;
}

export interface Quote {
  readonly id: string;
  readonly betMinor: number;
  readonly multiplier: number;
  readonly expiresAtMs: number;
}

export interface Round {
  readonly id: string;
  readonly betMinor: number;
  readonly pick: CoinSide;
  readonly result: CoinSide;
  readonly multiplier: number;
  readonly payoutMinor: number;
  readonly state: 'open' | 'acked';
}

export interface SessionSnapshot {
  readonly resumed: boolean;
  readonly sessionId: string;
  readonly balanceMinor: number;
  readonly openRound: Round | null;
}

export interface Settlement {
  readonly roundId: string;
  readonly balanceMinor: number;
}

export type GameEvent =
  | { readonly type: 'balance-changed'; readonly balanceMinor: number }
  | { readonly type: 'quote-changed'; readonly quote: Quote }
  | { readonly type: 'quote-expired'; readonly quoteId: string }
  | { readonly type: 'protocol-error' }
  | { readonly type: 'disconnected' }
  | { readonly type: 'session-replaced' };

// Implementations validate external data and convert wire amounts to minor units.
// Request correlation, timeouts and recovery mechanics belong to the adapter.
// A rejected mutation must never be retried implicitly.
export interface GamePort {
  loadSession(signal: AbortSignal): Promise<SessionSnapshot>;
  getQuote(betMinor: number, signal: AbortSignal): Promise<Quote>;
  placeRound(
    selection: Selection & { readonly quoteId: string },
    signal: AbortSignal,
  ): Promise<Round>;
  acknowledgeRound(roundId: string, signal: AbortSignal): Promise<Settlement>;
  subscribe(listener: (event: GameEvent) => void): () => void;
  dispose(): void;
}

export interface Clock {
  now(): number;
}
