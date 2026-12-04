import type { GameState, Notice } from '../model/game-state.ts';

export const copy = {
  title: 'Coin Flip', eyebrow: 'A LITTLE LUCK. YOUR CALL.',
  heading: 'Choose your side.', subtitle: 'One coin. Two possibilities.',
  balance: 'Balance', quote: 'Multiplier', wins: 'Wins', losses: 'Losses',
  bet: 'Your bet', side: 'Your side', heads: 'Heads', tails: 'Tails',
  potentialWin: 'Potential win (estimate)',
  payoutLabel: 'Payout:',
  sound: 'Sound', soundUnavailable: 'Sound unavailable',
  turbo: 'Turbo', theme: 'Coin style', flip: 'Flip coin', retry: 'Reconnect',
  result: 'Result', noResult: 'Your next story starts with a flip.',
  offline: 'Waiting for a connection. Play is unavailable.',
  footer: 'Demo credits · No real money', loading: 'Preparing your coin',
  startupError: 'The game view could not load. Reload to try again.',
  quoting: 'Updating quote…',
  betHint: 'Whole credits · 1–5,000',
} as const;

export const phaseCopy: Readonly<Record<GameState['phase'], string>> = {
  disconnected: 'Offline', connecting: 'Connecting', ready: 'Ready',
  requesting: 'Waiting for result', presenting: 'Coin in motion',
  acknowledging: 'Confirming round', settled: 'Round complete',
  recovering: 'Connection interrupted', error: 'Attention needed',
};

export const noticeCopy: Readonly<Record<Notice, string>> = {
  'protocol-error': 'Unexpected server data. Reconnect to verify the session.',
  'insufficient-balance': 'Your balance is below the selected bet.',
  'invalid-bet': 'Enter a whole-credit bet from 1 to 5,000.',
  'quote-expired': 'The quote expired. A fresh quote is required.',
  'multiplier-changed': 'The applied multiplier differs from the quoted multiplier.',
  'operation-failed': 'The operation could not be confirmed. Reconnect to recover its state.',
  'connection-lost': 'Connection lost. Recover the session before playing again.',
  'session-replaced': 'This session is active in another tab.',
  'presentation-failed': 'The animation was interrupted. Reconnect to recover the round.',
};

export function isCopyKey(key: string): key is keyof typeof copy {
  return Object.hasOwn(copy, key);
}
