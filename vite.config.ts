import { defineConfig } from 'vite';

const proxy = { '/games/coinflip': { target: 'http://127.0.0.1:8080', ws: true } };

// Local-only proxy. A deployed client needs an explicit same-origin WS route.
export default defineConfig({
  server: { proxy },
  preview: { proxy },
});
