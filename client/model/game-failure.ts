export type RejectionCode =
  | 'INVALID_BET' | 'QUOTE_EXPIRED' | 'ROUND_OPEN' | 'INSUFFICIENT_BALANCE' | 'INTERNAL';

export class GameFailure extends Error {
  readonly kind: 'network' | 'protocol' | 'rejected';
  readonly code: RejectionCode | null;

  constructor(kind: GameFailure['kind'], message: string, code: RejectionCode | null = null) {
    super(message);
    this.name = 'GameFailure';
    this.kind = kind;
    this.code = code;
  }
}
