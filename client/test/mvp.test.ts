import assert from 'node:assert/strict';
import test from 'node:test';
import { createCoinFlipClient } from '../composition.ts';
import { CoinFlipApplication } from '../model/coin-flip-application.ts';
import { validBetMinor } from '../model/game-state.ts';
import { OperationScope } from '../model/operation-scope.ts';
import type { GamePort } from '../model/contracts.ts';
import { RecordingView } from './recording-view.ts';

test('composition renders disconnected state without inventing balances or results', () => {
  const view = new RecordingView();
  const client = createCoinFlipClient({ view });
  const state = view.latest();
  assert.equal(state.phase, 'disconnected');
  assert.equal(state.balanceMinor, null);
  assert.equal(state.quotedMultiplier, null);
  assert.equal(state.result, null);
  assert.equal(state.payoutMinor, null);
  assert.equal(state.canFlip, false);
  assert.equal(state.canRetry, false);
  assert.equal(view.presentations.length, 0);
  client.dispose();
});

test('selection changes cross the View contract without a renderer or transport', () => {
  const view = new RecordingView();
  const client = createCoinFlipClient({ view });
  view.emit({ type: 'bet-changed', betMinor: 2500 });
  view.emit({ type: 'pick-changed', pick: 'tails' });
  assert.deepEqual(client.model.getSnapshot().selection, { betMinor: 2500, pick: 'tails' });
  assert.equal(view.latest().pick, 'tails');
  assert.equal(view.latest().betMinor, 2500);
  assert.equal(view.latest().phase, 'disconnected');
  assert.equal(view.presentations.length, 0);
  client.dispose();
});

test('minor-unit bet limits reject invalid edits and preserve the last valid selection', () => {
  const model = new CoinFlipApplication(null, { now: () => 0 });
  for (const value of [0, 99, 150, 500_100, NaN, Infinity, Number.MAX_SAFE_INTEGER]) {
    assert.equal(validBetMinor(value), false);
    model.setBetMinor(value);
    assert.equal(model.getSnapshot().selection.betMinor, 1000);
    assert.equal(model.getSnapshot().notice, 'invalid-bet');
  }
  model.setBetMinor(1000);
  assert.equal(model.getSnapshot().notice, null);
  model.setBetMinor(100);
  assert.equal(model.getSnapshot().selection.betMinor, 100);
  assert.equal(model.getSnapshot().notice, null);
  model.setBetMinor(500_000);
  assert.equal(model.getSnapshot().selection.betMinor, 500_000);
  model.dispose();
});

test('Turbo is presentation state and does not modify the application snapshot', () => {
  const view = new RecordingView();
  const client = createCoinFlipClient({ view });
  const snapshot = client.model.getSnapshot();
  view.emit({ type: 'turbo-changed', enabled: true });
  assert.equal(view.latest().turbo, true);
  assert.equal(client.model.getSnapshot(), snapshot);
  assert.equal(view.presentations.length, 0);
  client.dispose();
});

test('an absent adapter keeps commands inactive', async () => {
  const model = new CoinFlipApplication(null, { now: () => 0 });
  const before = model.getSnapshot();
  await model.connect();
  await model.flip();
  await model.finishPresentation('unknown', 1);
  assert.equal(model.getSnapshot(), before);
  model.dispose();
});

test('disposal releases bindings once and makes subsequent intents inert', () => {
  const view = new RecordingView();
  const client = createCoinFlipClient({ view });
  const snapshot = client.model.getSnapshot();
  const renderedCount = view.models.length;
  client.dispose();
  client.dispose();
  view.emit({ type: 'pick-changed', pick: 'tails' });
  client.model.setBetMinor(5000);
  assert.equal(client.model.getSnapshot(), snapshot);
  assert.equal(view.models.length, renderedCount);
  assert.equal(view.disposals, 1);
  assert.equal(view.cancellations, 1);
});

test('replacing an operation aborts and invalidates its stale completion', () => {
  const scope = new OperationScope();
  const first = scope.begin();
  const second = scope.begin();
  assert.equal(first.signal.aborted, true);
  assert.equal(first.isCurrent(), false);
  assert.equal(second.isCurrent(), true);
  scope.cancel();
  assert.equal(second.signal.aborted, true);
  assert.equal(second.isCurrent(), false);
});

test('construction does not start an injected adapter and disposal releases its ownership', () => {
  let subscriptions = 0;
  let unsubscriptions = 0;
  let disposals = 0;
  const forbidden = (): never => { throw new Error('Construction must not request game data.'); };
  const port: GamePort = {
    loadSession: forbidden,
    getQuote: forbidden,
    placeRound: forbidden,
    acknowledgeRound: forbidden,
    subscribe() {
      subscriptions += 1;
      return () => { unsubscriptions += 1; };
    },
    dispose() { disposals += 1; },
  };
  const view = new RecordingView();
  const client = createCoinFlipClient({ view, gamePort: port });
  assert.equal(subscriptions, 1);
  assert.equal(view.latest().phase, 'disconnected');
  client.dispose();
  client.dispose();
  assert.equal(unsubscriptions, 1);
  assert.equal(disposals, 1);
});
