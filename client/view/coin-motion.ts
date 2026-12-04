import type { CoinSide } from '../model/contracts.ts';

export const MAX_FLIP_LIFT = 62;

export interface CoinPose {
  readonly side: CoinSide;
  readonly scaleX: number;
  readonly lift: number;
}

// Presentation math only: no clock, renderer, randomness or round command.
export class CoinMotion {
  private startAngle = 0;
  private endAngle = 0;
  private angle = 0;
  private progress = 1;
  private target: CoinSide = 'heads';

  get running(): boolean { return this.progress < 1; }
  get completedFraction(): number { return this.progress; }

  begin(target: CoinSide): void {
    this.target = target;
    this.startAngle = this.angle;
    const wholeTurns = Math.floor(this.angle / (2 * Math.PI)) + 5;
    this.endAngle = wholeTurns * 2 * Math.PI + (target === 'tails' ? Math.PI : 0);
    this.progress = 0;
  }

  advance(deltaMs: number, durationMs: number, reducedMotion: boolean): CoinPose {
    if (!Number.isFinite(deltaMs) || deltaMs < 0 ||
        !Number.isFinite(durationMs) || durationMs <= 0) throw new Error('Invalid animation time.');
    this.progress = reducedMotion ? 1 : Math.min(1, this.progress + Math.min(deltaMs, 50) / durationMs);
    const eased = 1 - (1 - this.progress) ** 3;
    this.angle = this.startAngle + (this.endAngle - this.startAngle) * eased;
    if (this.progress === 1) this.angle = this.target === 'heads' ? 0 : Math.PI;
    return this.pose();
  }

  pose(): CoinPose {
    const cosine = Math.cos(this.angle);
    return {
      side: cosine >= 0 ? 'heads' : 'tails',
      scaleX: Math.max(0.035, Math.abs(cosine)),
      lift: this.running ? Math.sin(Math.PI * this.progress) * MAX_FLIP_LIFT : 0,
    };
  }

  cancel(): void {
    this.angle = Math.cos(this.angle) >= 0 ? 0 : Math.PI;
    this.progress = 1;
  }
}
