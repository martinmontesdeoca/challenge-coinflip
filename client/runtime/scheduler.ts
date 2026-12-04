import type { Clock } from '../model/contracts.ts';

export interface Scheduler extends Clock {
  after(delayMs: number, callback: () => void): () => void;
}

export const runtimeScheduler: Scheduler = {
  now: () => Date.now(),
  after(delayMs, callback) {
    const timer = setTimeout(callback, delayMs);
    return () => clearTimeout(timer);
  },
};
