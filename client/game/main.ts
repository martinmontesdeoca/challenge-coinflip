import { MockGamePort } from '../adapters/mock-game-port.ts';
import { demoSession } from './demo-session.ts';
import { createCoinFlipRuntime } from '../composition.ts';
import type { CoinFlipClient } from '../composition.ts';
import { requiredElement } from '../view/dom-controls.ts';
import { copy } from '../view/text.ts';
import './style.css';

const root = requiredElement(document, '#game', HTMLElement);
const startup = requiredElement(document, '#startup', HTMLElement);
const progress = requiredElement(document, '#load-progress', HTMLProgressElement);
const startupText = requiredElement(document, '#startup-text', HTMLElement);
const lifetime = new AbortController();
let client: CoinFlipClient | null = null;

startupText.textContent = copy.loading;
window.addEventListener('pagehide', () => {
  lifetime.abort();
  client?.dispose();
  client = null;
}, { once: true });

async function boot(): Promise<void> {
  const identity = demoSession();
  const endpoint = new URL('/games/coinflip', window.location.href);
  endpoint.protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const gamePort = new MockGamePort({
    endpoint: endpoint.href, userId: identity.userId, sessionId: identity.sessionId,
    saveSession: identity.saveSession,
    onStartupMilestone: milestone => performance.mark('coinflip:' + milestone),
  });
  const connectedClient = createCoinFlipRuntime({ gamePort });
  client = connectedClient;
  performance.mark('coinflip:connect-start');
  void connectedClient.model.connect();

  // Start the connection before fetching the renderer. The Model retains its
  // latest snapshot until the Presenter attaches to the completed View.
  const { PixiCoinFlipView } = await import('../view/pixi-coin-flip-view.ts');
  lifetime.signal.throwIfAborted();
  const view = await PixiCoinFlipView.create(root, value => { progress.value = value; }, lifetime.signal);
  if (lifetime.signal.aborted) {
    view.dispose();
    return;
  }
  performance.mark('coinflip:view-ready');
  connectedClient.attachView(view);
  startup.hidden = true;
  root.dataset.loaded = 'true';

  let firstPlayableMeasured = false;
  const unsubscribeMetrics = connectedClient.model.subscribe(() => {
    if (firstPlayableMeasured || !connectedClient.model.canFlip()) return;
    firstPlayableMeasured = true;
    performance.mark('coinflip:first-playable');
    performance.measure('coinflip:startup', { start: 0, end: 'coinflip:first-playable' });
  });
  lifetime.signal.addEventListener('abort', unsubscribeMetrics, { once: true });
}

void boot().catch((error: unknown) => {
  if (lifetime.signal.aborted) return;
  lifetime.abort();
  client?.dispose();
  client = null;
  startupText.textContent = copy.startupError;
  progress.hidden = true;
  console.error('Coin Flip View initialization failed.', error);
});

// pagehide releases GPU resources; a restored cached document needs a fresh root.
window.addEventListener('pageshow', event => {
  if (event.persisted) window.location.reload();
});
