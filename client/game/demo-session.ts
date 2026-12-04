export interface DemoSession {
  readonly userId: string;
  readonly sessionId: string | null;
  saveSession(sessionId: string): void;
}

// These identifiers belong only to the unauthenticated mock protocol.
// They are not tokens or a production identity/session design.
export function demoSession(): DemoSession {
  const playerKey = 'coinflip-demo-player';
  const sessionKey = 'coinflip-demo-session';
  let userId = localStorage.getItem(playerKey);
  if (userId === null || !/^[a-zA-Z0-9_-]{1,128}$/.test(userId)) {
    userId = 'demo-' + crypto.randomUUID();
    localStorage.setItem(playerKey, userId);
  }
  const stored = sessionStorage.getItem(sessionKey);
  const sessionId = stored !== null && /^[a-zA-Z0-9_-]{1,128}$/.test(stored) ? stored : null;
  return {
    userId, sessionId,
    saveSession: id => { sessionStorage.setItem(sessionKey, id); },
  };
}
