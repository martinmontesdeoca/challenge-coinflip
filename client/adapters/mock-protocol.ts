import type { Quote, Round, SessionSnapshot, Settlement } from '../model/contracts.ts';
import { GameFailure } from '../model/game-failure.ts';
import type { RejectionCode } from '../model/game-failure.ts';

export type Reply =
  | { readonly type: 'welcome'; readonly reqId: string; readonly userId: string; readonly session: SessionSnapshot }
  | { readonly type: 'quote'; readonly reqId: string; readonly quote: Quote }
  | { readonly type: 'round'; readonly reqId: string; readonly round: Round }
  | { readonly type: 'acked'; readonly reqId: string; readonly settlement: Settlement }
  | { readonly type: 'pong'; readonly reqId: string }
  | { readonly type: 'balance'; readonly reqId: string; readonly balanceMinor: number }
  | { readonly type: 'open_round'; readonly reqId: string; readonly round: Round | null }
  | { readonly type: 'error'; readonly reqId: string | null; readonly code: RejectionCode };

export type Push =
  | { readonly type: 'balance_changed'; readonly balanceMinor: number }
  | { readonly type: 'quote_changed'; readonly quoteId: string; readonly betMinor: number; readonly multiplier: number }
  | { readonly type: 'session_replaced' };

function invalid(field: string): never {
  throw new GameFailure('protocol', 'Invalid mock protocol field: ' + field);
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function object(value: unknown): Record<string, unknown> {
  if (!record(value)) return invalid('object');
  return value;
}

function text(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 512) return invalid('string');
  return value;
}

function positive(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return invalid('number');
  return value;
}

export function moneyMinor(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return invalid('amount');
  const scaled = value * 100;
  const minor = Math.round(scaled);
  if (!Number.isSafeInteger(minor) || Math.abs(scaled - minor) > 0.000001) return invalid('amount precision');
  return minor;
}

function betMinor(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5000) return invalid('bet');
  return value * 100;
}

function dateMs(value: unknown): number {
  const ms = Date.parse(text(value));
  if (!Number.isFinite(ms)) return invalid('date');
  return ms;
}

function side(value: unknown): 'heads' | 'tails' {
  if (value !== 'heads' && value !== 'tails') return invalid('coin side');
  return value;
}

function round(value: unknown): Round {
  const r = object(value);
  if (r.state !== 'open' && r.state !== 'acked') return invalid('round state');
  dateMs(r.createdAt);
  const pick = side(r.pick);
  const result = side(r.result);
  const payoutMinor = moneyMinor(r.payout);
  if ((pick === result) !== (payoutMinor > 0)) return invalid('round payout coherence');
  return Object.freeze({
    id: text(r.id), betMinor: betMinor(r.bet), pick, result,
    multiplier: positive(r.multiplier), payoutMinor, state: r.state,
  });
}

function rejection(value: unknown): RejectionCode {
  switch (value) {
    case 'INVALID_BET': case 'QUOTE_EXPIRED': case 'ROUND_OPEN':
    case 'INSUFFICIENT_BALANCE': case 'INTERNAL': return value;
    default: return invalid('error code');
  }
}

export function decodeMessage(data: unknown): Reply | Push {
  if (typeof data !== 'string' || data.length > 16_384 ||
      new TextEncoder().encode(data).length > 16_384) return invalid('frame size/type');
  let parsed: unknown;
  try { parsed = JSON.parse(data); }
  catch { return invalid('JSON'); }
  const m = object(parsed);
  switch (m.type) {
    case 'balance_changed': return { type: m.type, balanceMinor: moneyMinor(m.balance) };
    case 'quote_changed': return {
      type: m.type, quoteId: text(m.quoteId), betMinor: betMinor(m.bet), multiplier: positive(m.multiplier),
    };
    case 'session_replaced': return { type: m.type };
    case 'error':
      text(m.message);
      return { type: m.type, reqId: m.reqId === undefined ? null : text(m.reqId), code: rejection(m.code) };
    case 'welcome': {
      if (m.gameId !== 'coinflip' || typeof m.resumed !== 'boolean') return invalid('welcome');
      const openRound = m.openRound === null ? null : round(m.openRound);
      if (openRound?.state === 'acked') return invalid('open round');
      return {
        type: m.type, reqId: text(m.reqId), userId: text(m.userId),
        session: Object.freeze({
          sessionId: text(m.sessionId), resumed: m.resumed,
          balanceMinor: moneyMinor(m.balance), openRound,
        }),
      };
    }
    case 'quote': return {
      type: m.type, reqId: text(m.reqId),
      quote: Object.freeze({
        id: text(m.quoteId), betMinor: betMinor(m.bet),
        multiplier: positive(m.multiplier), expiresAtMs: dateMs(m.expiresAt),
      }),
    };
    case 'round': return { type: m.type, reqId: text(m.reqId), round: round(m.round) };
    case 'acked': return {
      type: m.type, reqId: text(m.reqId),
      settlement: Object.freeze({ roundId: text(m.roundId), balanceMinor: moneyMinor(m.balance) }),
    };
    case 'pong': return { type: m.type, reqId: text(m.reqId) };
    case 'balance': return { type: m.type, reqId: text(m.reqId), balanceMinor: moneyMinor(m.balance) };
    case 'open_round': return {
      type: m.type, reqId: text(m.reqId), round: m.round === null ? null : round(m.round),
    };
    default: return invalid('message type');
  }
}
