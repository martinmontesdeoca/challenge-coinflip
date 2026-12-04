import fixtureData from '../../fixtures/default.json' with { type: 'json' };
import { validateFixture } from '../../src/config.ts';
import { startServer } from '../../src/server.ts';

const port = Number(process.env['PORT']);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Netlify Server must provide a valid PORT.');
}

const fixture = validateFixture(fixtureData);
await startServer({ fixture, seed: fixture.seed, faults: true, port, host: '0.0.0.0' });
