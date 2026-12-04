import assert from 'node:assert/strict';
import test from 'node:test';
import type { Quote } from '../model/contracts.ts';
import { initialState } from '../model/game-state.ts';
import type { GameState } from '../model/game-state.ts';
import { quotedPotentialWinMinor } from '../presenter/quoted-potential-win.ts';

function quoted(overrides: Partial<Quote> = {}): GameState {
  return {
    ...initialState(), phase: 'ready', balanceMinor: 100_000,
    quote: { id: 'quote', betMinor: 1000, multiplier: 1.95, expiresAtMs: 30_000, ...overrides },
  };
}

test('potential win uses the supplied quote, with integer minor-unit estimates', () => {
  for (const [betMinor, multiplier, expected] of [
    [100, 1.14, 114], [2000, 1.95, 3900], [2500, 1.9, 4750],
    [20_000, 1.85, 37_000], [500_000, 1.8, 900_000],
  ] as const) {
    const state = quoted({ betMinor, multiplier });
    const selected = { ...state, selection: { ...state.selection, betMinor } };
    assert.equal(quotedPotentialWinMinor(selected, 0), expected);
    assert.equal(selected.balanceMinor, 100_000);
    assert.equal(selected.lastSettledRound, null);
    assert.equal(selected.wins + selected.losses, 0);
  }
});

test('potential win is absent without a current matching editable quote', () => {
  const state = quoted();
  const unavailable: GameState[] = [
    initialState(), { ...state, quote: null }, { ...state, phase: 'requesting' },
    { ...state, phase: 'recovering' }, { ...state, notice: 'invalid-bet' },
    quoted({ betMinor: 2500 }), quoted({ expiresAtMs: 0 }),
  ];
  for (const snapshot of unavailable) assert.equal(quotedPotentialWinMinor(snapshot, 0), null);
  assert.equal(quotedPotentialWinMinor(state, 30_000), null);
  assert.equal(quotedPotentialWinMinor(state, NaN), null);
  assert.equal(quotedPotentialWinMinor(state, 29_999), 1950);
  assert.equal(quotedPotentialWinMinor({ ...state, notice: 'insufficient-balance' }, 0), 1950);
});

test('potential win rejects unsupported multiplier precision and unsafe totals', () => {
  for (const multiplier of [NaN, Infinity, 0, -1, 1.234, Number.MAX_SAFE_INTEGER]) {
    assert.equal(quotedPotentialWinMinor(quoted({ multiplier }), 0), null);
  }
  const state = quoted({ betMinor: 500_000, multiplier: 30_000_000_000 });
  assert.equal(quotedPotentialWinMinor({ ...state, selection: { ...state.selection, betMinor: 500_000 } }, 0), null);
});
