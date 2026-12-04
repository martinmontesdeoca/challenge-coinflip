import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeMessage, moneyMinor } from '../adapters/mock-protocol.ts';

test('wire money is normalized to integer minor units without accepting arbitrary precision', () => {
  assert.equal(moneyMinor(19.5), 1950);
  assert.equal(moneyMinor(0.29), 29);
  for (const value of [NaN, Infinity, -1, 1.234, '10', Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => moneyMinor(value));
  }
});

test('external frame validation rejects malformed, oversized and unknown data', () => {
  for (const frame of ['{', '[]', 'null', '{}', JSON.stringify({ type: 'unknown' }),
    JSON.stringify({ type: 'balance_changed', balance: 1.234 }), 'x'.repeat(16_385)]) {
    assert.throws(() => decodeMessage(frame));
  }
});

test('welcome validates identity, resume state and coherent round fields', () => {
  const valid = { type: 'welcome', reqId: 'request', gameId: 'coinflip', userId: 'demo',
    sessionId: 'session', balance: 1000, openRound: null, resumed: false };
  const reply = decodeMessage(JSON.stringify(valid));
  assert.equal(reply.type, 'welcome');
  if (reply.type === 'welcome') assert.equal(reply.session.balanceMinor, 100_000);
  assert.throws(() => decodeMessage(JSON.stringify({ ...valid, resumed: 'yes' })));
  assert.throws(() => decodeMessage(JSON.stringify({ ...valid, gameId: 'other' })));
});
