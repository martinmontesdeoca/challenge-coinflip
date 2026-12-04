import assert from 'node:assert/strict';
import test from 'node:test';
import type { TestContext } from 'node:test';
import { MockGamePort } from '../adapters/mock-game-port.ts';
import type { StartupMilestone } from '../adapters/mock-game-port.ts';
import { nativeSocket } from '../adapters/socket.ts';
import type { SocketFactory, SocketHandle } from '../adapters/socket.ts';
import { createCoinFlipRuntime } from '../composition.ts';
import { RecordingView } from '../test/recording-view.ts';
import { ManualScheduler } from '../test/manual-scheduler.ts';
import { MockHarness, waitState } from './mock-harness.ts';

interface SetupOptions {
  readonly dropAck?: boolean;
  readonly userId?: string;
  readonly sessionId?: string | null;
  readonly heartbeatMs?: number;
  readonly dropQuoteChanges?: boolean;
  readonly onMessage?: (type: string) => void;
  readonly attachLater?: boolean;
  readonly onStartupMilestone?: (milestone: StartupMilestone) => void;
}

function setup(t: TestContext, server: MockHarness, options: SetupOptions = {}) {
  const scheduler = new ManualScheduler(server.epochMs);
  const sockets: SocketHandle[] = [];
  let dropAck = options.dropAck ?? false;
  const factory: SocketFactory = (url, events) => {
    let handle: SocketHandle | null = null;
    handle = nativeSocket(url, {
      ...events,
      message(data) {
        const parsed: unknown = typeof data === 'string' ? JSON.parse(data) : null;
        if (dropAck && typeof parsed === 'object' && parsed !== null &&
            'type' in parsed && parsed.type === 'acked') {
          dropAck = false;
          handle?.close();
          return;
        }
        if (options.dropQuoteChanges && typeof parsed === 'object' && parsed !== null &&
            'type' in parsed && parsed.type === 'quote_changed') return;
        events.message(data);
        if (typeof parsed === 'object' && parsed !== null && 'type' in parsed &&
            typeof parsed.type === 'string') options.onMessage?.(parsed.type);
      },
    });
    sockets.push(handle);
    return handle;
  };
  const port = new MockGamePort({
    endpoint: server.url, userId: options.userId ?? 'integration-player', sessionId: options.sessionId ?? null,
    scheduler, socketFactory: factory, heartbeatMs: options.heartbeatMs ?? 1_000_000,
    ...(options.onStartupMilestone === undefined ? {} : { onStartupMilestone: options.onStartupMilestone }),
  });
  const view = new RecordingView();
  const client = createCoinFlipRuntime({ gamePort: port, scheduler, recoveryJitterMs: () => 0 });
  t.after(() => client.dispose());
  if (!options.attachLater) client.attachView(view);
  return { client, view, scheduler, sockets, port };
}

async function presenting(model: ReturnType<typeof setup>['client']['model']) {
  const state = await waitState(model, state => state.phase === 'presenting');
  if (state.phase !== 'presenting') throw new Error('Expected presenting state.');
  return state;
}

test('real mock: a quote can arrive before the View attaches', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t);
  const milestones: string[] = [];
  const { client, view } = setup(t, server, {
    attachLater: true, onStartupMilestone: milestone => milestones.push(milestone),
  });

  await client.model.connect();
  assert.deepEqual(milestones, ['socket-open', 'session-ready', 'quote-ready']);
  assert.equal(server.count('place_round'), 0);
  client.attachView(view);
  assert.equal(view.latest().canFlip, true);
  assert.equal(view.latest().potentialWinMinor, 1950);

  client.model.setBetMinor(2500);
  await waitState(client.model, state => state.quote?.betMinor === 2500);
  assert.equal(milestones.length, 3);
});

test('real mock: quote/place/present/ack with duplicated replies settles exactly once', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t, { duplicate: true });
  const { client, view } = setup(t, server);
  await client.model.connect();
  assert.equal(view.latest().balanceMinor, 100_000);
  assert.equal(view.latest().quotedMultiplier, 1.95);
  assert.equal(view.latest().potentialWinMinor, 1950);
  view.emit({ type: 'flip' });
  view.emit({ type: 'flip' });
  const shown = await presenting(client.model);
  assert.equal(view.presentations.length, 1);
  assert.equal(view.presentations[0]?.result, shown.round.result);
  assert.equal(view.latest().settledRoundId, null);
  view.emit({ type: 'presentation-finished', roundId: shown.round.id, presentationId: shown.presentationId });
  view.emit({ type: 'presentation-finished', roundId: shown.round.id, presentationId: shown.presentationId });
  const settled = await waitState(client.model, state => state.phase === 'settled' && state.quote !== null);
  assert.equal(settled.balanceMinor, 99_000 + shown.round.payoutMinor);
  assert.equal(view.latest().settledRoundId, shown.round.id);
  assert.equal(view.latest().payoutMinor, shown.round.payoutMinor);
  assert.equal(settled.wins + settled.losses, 1);
  assert.equal(server.count('place_round'), 1);
  assert.equal(server.count('ack_round'), 1);
});

test('real mock: drop during presentation resumes the open round and rejects stale completion', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t);
  const { client, view, scheduler, sockets } = setup(t, server);
  await client.model.connect();
  view.emit({ type: 'flip' });
  const first = await presenting(client.model);
  sockets[0]?.close();
  await waitState(client.model, state => state.phase === 'recovering');
  scheduler.advance(500);
  const recovered = await presenting(client.model);
  assert.equal(recovered.round.id, first.round.id);
  assert.notEqual(recovered.presentationId, first.presentationId);
  view.emit({ type: 'presentation-finished', roundId: first.round.id, presentationId: first.presentationId });
  assert.equal(client.model.getSnapshot().phase, 'presenting');
  assert.equal(server.count('ack_round'), 0);
  view.emit({ type: 'presentation-finished', roundId: recovered.round.id, presentationId: recovered.presentationId });
  const settled = await waitState(client.model, state => state.phase === 'settled' && state.quote !== null);
  assert.equal(settled.wins + settled.losses, 1);
  assert.equal(server.count('place_round'), 1);
  assert.equal(server.count('ack_round'), 1);
});

test('real mock: lost acknowledgment response recovers confirmed balance without another ack', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t);
  const { client, view, scheduler } = setup(t, server, { dropAck: true });
  await client.model.connect();
  view.emit({ type: 'flip' });
  const shown = await presenting(client.model);
  view.emit({ type: 'presentation-finished', roundId: shown.round.id, presentationId: shown.presentationId });
  await waitState(client.model, state => state.phase === 'recovering');
  scheduler.advance(500);
  const settled = await waitState(client.model, state => state.phase === 'settled' && state.quote !== null);
  assert.equal(settled.balanceMinor, 99_000 + shown.round.payoutMinor);
  assert.equal(settled.wins + settled.losses, 1);
  assert.equal(view.presentations.length, 1);
  assert.equal(server.count('ack_round'), 1);
});

test('real mock: placement timeout reconciles the debit/open round without placing again', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t);
  const { client, view, scheduler } = setup(t, server);
  await client.model.connect();
  await server.command('latency', 1);
  const received = server.next(entry => entry.kind === 'frame' && entry.direction === 'in' && entry.frameType === 'place_round');
  view.emit({ type: 'flip' });
  await received;
  const closed = server.next(entry => entry.kind === 'close');
  scheduler.advance(6000);
  await closed;
  assert.equal(client.model.getSnapshot().phase, 'recovering');
  await server.command('latency', 0);
  scheduler.advance(500);
  const recovered = await presenting(client.model);
  assert.equal(recovered.balanceMinor, 99_000);
  assert.equal(server.count('place_round'), 1);
});

test('real mock: quote expiry fetches a fresh quote without an economic command', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t);
  const { client, view, scheduler } = setup(t, server);
  await client.model.connect();
  const old = client.model.getSnapshot().quote?.id;
  await server.command('advance', 30_000);
  scheduler.advance(30_000);
  assert.equal(view.latest().potentialWinMinor, null);
  const refreshed = await waitState(client.model, state => state.quote !== null && state.quote.id !== old);
  assert.notEqual(refreshed.quote?.id, old);
  assert.equal(server.count('get_quote'), 2);
  assert.equal(server.count('place_round'), 0);
});

test('real mock: another connection replaces the session without an automatic reconnect fight', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t);
  const first = setup(t, server);
  await first.client.model.connect();
  const second = setup(t, server);
  await second.client.model.connect();
  const replaced = await waitState(first.client.model, state => state.phase === 'error' && state.reason === 'session-replaced');
  first.scheduler.advance(20_000);
  assert.equal(replaced.notice, 'session-replaced');
  assert.equal(first.view.latest().canRetry, false);
  assert.equal(server.count('hello'), 2);
});

test('real mock: heartbeat uses correlated ping/pong and stays connected', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t);
  let receivedPong: () => void = () => {};
  const pong = new Promise<void>(resolve => { receivedPong = resolve; });
  const { client, scheduler } = setup(t, server, {
    heartbeatMs: 15_000,
    onMessage: type => { if (type === 'pong') receivedPong(); },
  });
  await client.model.connect();
  await server.command('advance', 15_000);
  scheduler.advance(15_000);
  await pong;
  scheduler.advance(5000);
  assert.equal(server.count('ping'), 1);
  assert.equal(client.model.getSnapshot().phase, 'ready');
});

test('real mock: quote_changed updates the current quote without replacing its identity', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t, { tierShift: true });
  const { client, view } = setup(t, server);
  await client.model.connect();
  await server.command('advance', 45_000);
  client.model.setBetMinor(2500);
  const quoted = await waitState(client.model, state => state.quote?.betMinor === 2500);
  assert.equal(quoted.quote?.multiplier, 1.9);
  assert.equal(view.latest().potentialWinMinor, 4750);
  const changed = waitState(client.model, state => state.quote?.multiplier === 1.85);
  await server.command('advance', 15_000);
  const updated = await changed;
  assert.equal(updated.quote?.id, quoted.quote?.id);
  assert.equal(updated.quote?.expiresAtMs, quoted.quote?.expiresAtMs);
  assert.equal(view.latest().potentialWinMinor, 4625);
  assert.equal(server.count('place_round'), 0);
});

test('real mock: missed tier push still displays the multiplier actually applied', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t, { tierShift: true });
  const { client, view } = setup(t, server, { dropQuoteChanges: true });
  await client.model.connect();
  await server.command('advance', 45_000);
  client.model.setBetMinor(2500);
  await waitState(client.model, state => state.quote?.betMinor === 2500);
  await server.command('advance', 15_000);
  view.emit({ type: 'flip' });
  const shown = await presenting(client.model);
  assert.equal(shown.round.multiplier, 1.85);
  assert.equal(view.latest().potentialWinMinor, null);
  assert.equal(shown.notice, 'multiplier-changed');
  view.emit({ type: 'presentation-finished', roundId: shown.round.id, presentationId: shown.presentationId });
  const settled = await waitState(client.model, state => state.phase === 'settled' && state.quote !== null);
  assert.equal(settled.notice, 'multiplier-changed');
  assert.equal(view.latest().appliedMultiplier, 1.85);
});

test('real mock: a fresh MVP restores bet and pick from the resumed open round', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t);
  const original = setup(t, server);
  await original.client.model.connect();
  original.client.model.setBetMinor(2500);
  original.client.model.setPick('tails');
  await waitState(original.client.model, state => state.quote?.betMinor === 2500);
  original.view.emit({ type: 'flip' });
  const open = await presenting(original.client.model);
  const sessionId = open.sessionId;
  original.client.dispose();
  const fresh = setup(t, server, { sessionId, attachLater: true });
  await fresh.client.model.connect();
  const restored = await presenting(fresh.client.model);
  assert.equal(restored.round.id, open.round.id);
  assert.deepEqual(restored.selection, { betMinor: 2500, pick: 'tails' });
  assert.equal(server.count('ack_round'), 0);
  fresh.client.attachView(fresh.view);
  assert.equal(fresh.view.presentations.length, 1);
  assert.equal(fresh.view.presentations[0]?.roundId, restored.round.id);
  assert.equal(fresh.view.latest().canFlip, false);
  fresh.view.emit({ type: 'presentation-finished', roundId: restored.round.id, presentationId: restored.presentationId });
  await waitState(fresh.client.model, state => state.phase === 'settled' && state.quote !== null);
  assert.equal(server.count('place_round'), 1);
  assert.equal(server.count('ack_round'), 1);
});

test('real mock: INTERNAL rejection recovers without inventing a round or repeating the bet', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t, { internalError: true });
  const { client, view, scheduler } = setup(t, server);
  await client.model.connect();
  view.emit({ type: 'flip' });
  const failed = await waitState(client.model, state => state.phase === 'error');
  assert.equal(failed.phase, 'error');
  assert.equal(failed.notice, 'operation-failed');
  assert.equal(failed.balanceMinor, 100_000);
  assert.equal(failed.wins + failed.losses, 0);
  assert.equal(view.latest().canRetry, true);
  assert.equal(view.latest().canFlip, false);
  assert.equal(view.latest().result, null);
  assert.equal(view.latest().payoutMinor, null);
  assert.equal(view.presentations.length, 0);
  assert.equal(server.count('place_round'), 1);
  assert.equal(server.count('ack_round'), 0);
  scheduler.advance(500);
  const recovered = await waitState(client.model, state => state.phase === 'ready' && state.quote !== null);
  assert.equal(recovered.balanceMinor, 100_000);
  assert.equal(recovered.wins + recovered.losses, 0);
  assert.equal(view.latest().canFlip, true);
  assert.equal(view.latest().result, null);
  assert.equal(view.presentations.length, 0);
  assert.equal(server.count('hello'), 2);
  assert.equal(server.count('place_round'), 1);
  assert.equal(server.count('ack_round'), 0);
});

test('real mock: potential win waits for the new bet quote and hides during recovery', { timeout: 10000 }, async t => {
  const server = await MockHarness.start(t);
  const { client, view, sockets } = setup(t, server);
  await client.model.connect();
  assert.equal(view.latest().potentialWinMinor, 1950);
  await server.command('latency', 1);
  const received = server.next(entry => entry.kind === 'frame' && entry.direction === 'in' && entry.frameType === 'get_quote');
  view.emit({ type: 'bet-changed', betMinor: 2500 });
  assert.equal(view.latest().potentialWinMinor, null);
  await received;
  await server.command('advance', 2000);
  await waitState(client.model, state => state.quote?.betMinor === 2500);
  assert.equal(view.latest().potentialWinMinor, 4750);
  view.emit({ type: 'bet-changed', betMinor: 0 });
  assert.equal(view.latest().potentialWinMinor, null);
  view.emit({ type: 'bet-changed', betMinor: 2500 });
  assert.equal(view.latest().potentialWinMinor, 4750);
  assert.equal(server.count('get_quote'), 2);
  sockets[0]?.close();
  await waitState(client.model, state => state.phase === 'recovering');
  assert.equal(view.latest().potentialWinMinor, null);
  assert.equal(view.latest().payoutMinor, null);
  assert.equal(view.latest().balanceMinor, 100_000);
  assert.equal(server.count('place_round'), 0);
  assert.equal(server.count('ack_round'), 0);
});
