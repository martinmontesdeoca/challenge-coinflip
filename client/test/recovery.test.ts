import assert from 'node:assert/strict';
import test from 'node:test';
import { createCoinFlipClient } from '../composition.ts';
import type { GamePort } from '../model/contracts.ts';
import { GameFailure } from '../model/game-failure.ts';
import { RecordingView } from './recording-view.ts';
import { ManualScheduler } from './manual-scheduler.ts';

test('automatic recovery stops after three retries and disposal cancels scheduled work', async () => {
  let connections = 0;
  const forbidden = (): never => { throw new Error('Unexpected economic command.'); };
  const port: GamePort = {
    loadSession: () => { connections += 1; return Promise.reject(new GameFailure('network', 'Offline.')); },
    getQuote: forbidden, placeRound: forbidden, acknowledgeRound: forbidden,
    subscribe: () => () => {}, dispose() {},
  };
  const scheduler = new ManualScheduler(0);
  const view = new RecordingView();
  const client = createCoinFlipClient({ view, gamePort: port, scheduler, recoveryJitterMs: () => 0 });
  await client.model.connect();
  for (const delay of [500, 1000, 2000]) {
    scheduler.advance(delay);
    await Promise.resolve();
    await Promise.resolve();
  }
  scheduler.advance(100_000);
  assert.equal(connections, 4);
  assert.equal(client.model.getSnapshot().phase, 'error');
  assert.equal(view.latest().canRetry, true);
  client.dispose();
  scheduler.advance(100_000);
  assert.equal(connections, 4);
});
