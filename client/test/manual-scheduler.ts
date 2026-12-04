import type { Scheduler } from '../runtime/scheduler.ts';

export class ManualScheduler implements Scheduler {
  private time: number;
  private next = 0;
  private readonly jobs = new Map<number, { at: number; run(): void }>();

  constructor(epochMs: number) { this.time = epochMs; }
  now(): number { return this.time; }

  after(delayMs: number, run: () => void): () => void {
    const id = ++this.next;
    this.jobs.set(id, { at: this.time + delayMs, run });
    return () => { this.jobs.delete(id); };
  }

  advance(ms: number): void {
    const end = this.time + ms;
    for (;;) {
      const next = [...this.jobs.entries()].filter(([, job]) => job.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (next === undefined) break;
      this.time = next[1].at;
      this.jobs.delete(next[0]);
      next[1].run();
    }
    this.time = end;
  }
}
