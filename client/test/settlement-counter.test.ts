import assert from 'node:assert/strict';
import test from 'node:test';
import { SettlementCounter } from '../view/settlement-counter.ts';
import { ManualScheduler } from './manual-scheduler.ts';

function setup() {
  const scheduler = new ManualScheduler(0);
  const seen: [number | null, number | null][] = [];
  const audibleSteps: number[] = [];
  const counter = new SettlementCounter(scheduler, ({ payoutMinor, balanceMinor }) => {
    seen.push([payoutMinor, balanceMinor]);
  }, () => audibleSteps.push(scheduler.now()));
  return { counter, scheduler, seen, audibleSteps };
}

const debitedBalance = { roundId: null, payoutMinor: null, balanceMinor: 97_500 };
const win = { roundId: 'win', payoutMinor: 4_750, balanceMinor: 102_250 };
const loss = { roundId: 'loss', payoutMinor: 0, balanceMinor: 97_500 };

test('payout and balance use synchronized, rising values until the exact server targets', () => {
  const { counter, scheduler, seen } = setup();
  counter.show(debitedBalance, true);
  counter.show(win, true);
  assert.deepEqual(seen, [[null, 97_500], [0, 97_500]]);
  scheduler.advance(224);
  const [payout, balance] = seen.at(-1) ?? [];
  assert.ok(typeof payout === 'number' && payout > 0 && payout < 4_750);
  assert.equal(balance, 97_500 + payout);
  counter.show(win, true); // Duplicate balance pushes or a refreshed quote do not restart the animation.
  scheduler.advance(256);
  assert.deepEqual(seen.at(-1), [4_750, 102_250]);
  assert.deepEqual(seen.filter(([value]) => value === 0), [[0, 97_500]]);
  const updates = seen.length;
  scheduler.advance(1000);
  assert.equal(seen.length, updates);
});

test('loss and Turbo show both confirmed values immediately', () => {
  const { counter, scheduler, seen } = setup();
  counter.show(debitedBalance, true);
  counter.show(loss, true);
  counter.show(win, false);
  scheduler.advance(1000);
  assert.deepEqual(seen, [[null, 97_500], [0, 97_500], [4_750, 102_250]]);
});

test('turning Turbo on completes both counters and turning it off does not replay them', () => {
  const { counter, scheduler, seen } = setup();
  counter.show(debitedBalance, true);
  counter.show(win, true);
  scheduler.advance(64);
  counter.show(win, false);
  assert.deepEqual(seen.at(-1), [4_750, 102_250]);
  const completed = [...seen];
  counter.show(win, true);
  scheduler.advance(1000);
  assert.deepEqual(seen, completed);
});

test('new activity and disposal cancel the pending visual updates', () => {
  const { counter, scheduler, seen } = setup();
  counter.show(debitedBalance, true);
  counter.show(win, true);
  scheduler.advance(96);
  counter.show({ ...debitedBalance, balanceMinor: 102_250 }, true);
  const afterClear = [...seen];
  scheduler.advance(1000);
  assert.deepEqual(seen, afterClear);
  assert.deepEqual(seen.at(-1), [null, 102_250]);

  counter.show({ ...win, roundId: 'win-two', balanceMinor: 107_000 }, true);
  scheduler.advance(64);
  counter.dispose();
  const afterDispose = [...seen];
  counter.show(loss, true);
  counter.finish();
  scheduler.advance(1000);
  assert.deepEqual(seen, afterDispose);
});

test('visibility and reduced-motion can finish a running count', () => {
  const { counter, scheduler, seen } = setup();
  counter.show(debitedBalance, true);
  counter.show(win, true);
  scheduler.advance(32);
  counter.finish();
  const completed = [...seen];
  assert.deepEqual(completed.at(-1), [4_750, 102_250]);
  scheduler.advance(1000);
  assert.deepEqual(seen, completed);
});

test('a new authoritative balance on the same round replaces an in-progress display', () => {
  const { counter, scheduler, seen } = setup();
  counter.show(debitedBalance, true);
  counter.show(win, true);
  scheduler.advance(64);
  counter.show({ ...win, balanceMinor: 105_000 }, true);
  const updated = [...seen];
  assert.deepEqual(updated.at(-1), [4_750, 105_000]);
  scheduler.advance(1000);
  assert.deepEqual(seen, updated);
});

test('a win with no lower confirmed balance still counts only its payout', () => {
  const { counter, scheduler, seen } = setup();
  counter.show(win, true);
  scheduler.advance(480);
  counter.show({ ...debitedBalance, balanceMinor: 105_000 }, true);
  counter.show(win, true);
  scheduler.advance(480);
  assert.deepEqual(seen.filter(([payout]) => payout === 0), [[0, 102_250], [0, 102_250]]);
  assert.ok(seen.every(([payout, balance]) => payout === null || balance === 102_250));
});

test('sound follows rising balance only and stops when Turbo completes the count', () => {
  const { counter, scheduler, audibleSteps } = setup();
  counter.show(debitedBalance, true);
  counter.show(loss, true);
  scheduler.advance(480);
  assert.deepEqual(audibleSteps, []);
  counter.show(win, true);
  scheduler.advance(256);
  assert.deepEqual(audibleSteps, [576, 672]);
  counter.show(win, false);
  scheduler.advance(480);
  assert.deepEqual(audibleSteps, [576, 672]);
  counter.show({ ...win, roundId: 'duplicate-balance' }, true);
  scheduler.advance(480);
  assert.deepEqual(audibleSteps, [576, 672]);
});
