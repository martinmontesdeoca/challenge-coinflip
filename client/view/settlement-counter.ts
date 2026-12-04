import type { Scheduler } from '../runtime/scheduler.ts';

const COUNT_DURATION_MS = 480;
const COUNT_STEP_MS = 32;
const BALANCE_SOUND_INTERVAL_MS = 96;

interface Amounts {
  readonly payoutMinor: number | null;
  readonly balanceMinor: number | null;
}

interface SettlementDisplay extends Amounts {
  readonly roundId: string | null;
}

// Both amounts share one timer. The model always retains the server values.
export class SettlementCounter {
  private target: SettlementDisplay = { roundId: null, payoutMinor: null, balanceMinor: null };
  private displayed: Amounts = { payoutMinor: null, balanceMinor: null };
  private cancelStep: (() => void) | null = null;
  private lastBalanceSoundMs = 0;
  private disposed = false;

  private readonly scheduler: Scheduler;
  private readonly display: (amounts: Amounts) => void;
  private readonly balanceTick: () => void;

  constructor(
    scheduler: Scheduler, display: (amounts: Amounts) => void,
    balanceTick: () => void,
  ) {
    this.scheduler = scheduler;
    this.display = display;
    this.balanceTick = balanceTick;
  }

  show(target: SettlementDisplay, animate: boolean): void {
    if (this.disposed) return;
    const sameRound = this.target.roundId === target.roundId;
    const unchanged = sameRound && this.target.balanceMinor === target.balanceMinor &&
      this.target.payoutMinor === target.payoutMinor;

    if (unchanged) {
      if (!animate) this.finish();
      return;
    }

    this.target = target;
    this.stop();
    if (sameRound || !animate || target.roundId === null ||
        target.payoutMinor === null || target.payoutMinor === 0) {
      this.finish();
      return;
    }

    // A missing, unchanged, or decreasing balance is shown directly.
    const previousBalance = this.displayed.balanceMinor;
    const balanceStart = previousBalance !== null && target.balanceMinor !== null
      ? Math.min(previousBalance, target.balanceMinor)
      : target.balanceMinor;
    this.write({ payoutMinor: 0, balanceMinor: balanceStart });
    const startedAtMs = this.scheduler.now();
    this.lastBalanceSoundMs = startedAtMs;
    this.schedule(startedAtMs, target.payoutMinor, balanceStart, target.balanceMinor);
  }

  finish(): void {
    this.stop();
    if (!this.disposed) this.write(this.target);
  }

  dispose(): void {
    this.disposed = true;
    this.stop();
  }

  private schedule(
    startedAtMs: number, payoutMinor: number, balanceStart: number | null, balanceTarget: number | null,
  ): void {
    const elapsedMs = Math.max(0, this.scheduler.now() - startedAtMs);
    const remainingMs = COUNT_DURATION_MS - elapsedMs;
    if (remainingMs <= 0) {
      this.finish();
      return;
    }

    this.cancelStep = this.scheduler.after(Math.min(COUNT_STEP_MS, remainingMs), () => {
      this.cancelStep = null;
      const nowMs = this.scheduler.now();
      const fraction = Math.min(1, Math.max(0, (nowMs - startedAtMs) / COUNT_DURATION_MS));
      const eased = 1 - (1 - fraction) ** 2;
      const balanceMinor = balanceStart === null || balanceTarget === null
        ? balanceTarget
        : balanceStart + Math.floor((balanceTarget - balanceStart) * eased);
      const previousBalance = this.displayed.balanceMinor;
      this.write({ payoutMinor: Math.floor(payoutMinor * eased), balanceMinor });
      if (fraction < 1 && balanceMinor !== null && previousBalance !== null &&
          balanceMinor > previousBalance && nowMs - this.lastBalanceSoundMs >= BALANCE_SOUND_INTERVAL_MS) {
        this.lastBalanceSoundMs = nowMs;
        this.balanceTick();
      }
      this.schedule(startedAtMs, payoutMinor, balanceStart, balanceTarget);
    });
  }

  private stop(): void {
    this.cancelStep?.();
    this.cancelStep = null;
  }

  private write({ payoutMinor, balanceMinor }: Amounts): void {
    if (payoutMinor === this.displayed.payoutMinor && balanceMinor === this.displayed.balanceMinor) return;
    this.displayed = { payoutMinor, balanceMinor };
    this.display(this.displayed);
  }
}
