import { startServer } from '../../src/server.ts';
import { loadFixture, validateFixture } from '../../src/config.ts';
import { ManualClock } from '../../src/clock.ts';

let server;
let clock;
let fixture;

process.on('message', async message => {
  try {
    if (message.type === 'init') {
      const base = loadFixture('fixtures/default.json');
      fixture = validateFixture({
        ...base,
        faults: {
          ...base.faults,
          latency: { probability: 0, delayMs: 2000 },
          internalError: { probability: message.internalError ? 1 : 0 },
          duplicate: { probability: message.duplicate ? 1 : 0 },
          tierShift: { probabilityPerMinute: message.tierShift ? 1 : 0, delta: 0.05 },
        },
      });
      clock = new ManualClock(message.epochMs);
      server = await startServer({
        fixture, seed: 'client-integration', faults: true, port: 0, clock,
        log: {
          message: entry => process.send?.({ kind: 'frame', direction: entry.direction, frameType: entry.type, reqId: entry.reqId }),
          fault: entry => process.send?.({ kind: 'fault', fault: entry.kind }),
          close: entry => process.send?.({ kind: 'close', direction: entry.direction, code: entry.code }),
        },
      });
      process.send?.({ kind: 'ready', url: server.url(), epochMs: clock.now() });
    } else if (message.type === 'advance' && clock) {
      clock.advance(message.ms);
      process.send?.({ kind: 'advanced', commandId: message.commandId });
    } else if (message.type === 'latency' && fixture) {
      fixture.faults.latency.probability = message.probability;
      process.send?.({ kind: 'advanced', commandId: message.commandId });
    } else if (message.type === 'stop' && server) {
      await server.stop();
      process.exit(0);
    }
  } catch (error) {
    process.send?.({ kind: 'failed', message: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  }
});
