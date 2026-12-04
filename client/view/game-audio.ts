import type { AudioCue, SoundProfile } from './audio-cues.ts';

export interface AudioOutput {
  resume(): Promise<void>;
  play(cue: AudioCue): void;
  stop(): void;
  startMusic(): void;
  stopMusic(): void;
  suspend(): Promise<void>;
  setProfile(profile: SoundProfile): void;
  dispose(): Promise<void>;
}

export type AudioMode = 'locked' | 'ready' | 'unavailable' | 'disposed';
export interface AudioState { readonly mode: AudioMode; readonly enabled: boolean }

const SPIN_CUE_FRACTIONS = [0.18, 0.36, 0.56, 0.76];

// Owns cosmetic audio only. No round commands, timers or economic state.
export class GameAudio {
  private readonly output: AudioOutput;
  private readonly changed: (state: AudioState) => void;
  private readonly reportFailure: (error: unknown) => void;
  private mode: AudioMode = 'locked';
  private enabled = true;
  private visible = true;
  private resuming = false;
  private generation = 0;
  private pending: AudioCue | null = null;
  private presentation: string | null = null;
  private spinCueIndex = 0;

  constructor(output: AudioOutput, changed: (state: AudioState) => void, reportFailure: (error: unknown) => void) {
    this.output = output;
    this.changed = changed;
    this.reportFailure = reportFailure;
    this.notify();
  }

  unlock(): void {
    if (!this.canSound() || this.mode === 'ready' || this.resuming) return;
    const generation = this.generation;
    this.resuming = true;
    void this.output.resume().then(() => {
      this.resuming = false;
      if (generation !== this.generation) { if (this.canSound()) this.unlock(); return; }
      if (!this.canSound()) return;
      this.mode = 'ready';
      this.notify();
      const pending = this.pending;
      this.pending = null;
      if (pending !== null) this.play(pending);
      if (!this.canSound()) return;
      try { this.output.startMusic(); }
      catch (error: unknown) { this.reportFailure(error); }
    }, (error: unknown) => {
      this.resuming = false;
      if (generation === this.generation) this.fail(error);
    });
  }

  play(cue: AudioCue): void {
    if (!this.canSound()) return;
    if (this.mode !== 'ready') {
      // At most one cue may wait for an in-flight gesture unlock.
      if (this.resuming) this.pending = cue;
      return;
    }
    try { this.output.play(cue); }
    catch (error: unknown) { this.fail(error); }
  }

  beginPresentation(identity: string): void {
    if (this.presentation !== null) this.stop();
    this.presentation = identity;
    this.spinCueIndex = 0;
    this.play('flip');
  }

  spinProgress(fraction: number): void {
    if (this.presentation === null) return;
    let nextIndex = this.spinCueIndex;
    let threshold = SPIN_CUE_FRACTIONS[nextIndex];
    while (threshold !== undefined && fraction >= threshold) {
      nextIndex += 1;
      threshold = SPIN_CUE_FRACTIONS[nextIndex];
    }
    if (nextIndex === this.spinCueIndex) return;
    this.spinCueIndex = nextIndex;
    // A delayed frame plays once instead of emitting several sounds at once.
    if (this.mode === 'ready') this.play('spin');
  }

  finishPresentation(identity: string, won: boolean): boolean {
    if (this.presentation !== identity) return false;
    this.presentation = null;
    this.play('land');
    if (won) this.play('win');
    return true;
  }

  cancelPresentation(): void {
    if (this.presentation !== null) this.stop();
  }

  setEnabled(enabled: boolean): void {
    if (this.mode === 'disposed' || this.mode === 'unavailable' || this.enabled === enabled) return;
    this.enabled = enabled;
    if (!enabled) this.pause();
    this.notify();
    if (enabled) this.unlock();
  }

  setVisible(visible: boolean): void {
    if (this.mode === 'disposed' || this.visible === visible) return;
    this.visible = visible;
    if (!visible) this.pause();
    // The next gesture resumes audio after backgrounding.
  }

  setProfile(profile: SoundProfile): void {
    if (this.mode === 'disposed') return;
    this.pending = null;
    this.output.stop();
    try {
      this.output.setProfile(profile);
      if (this.mode === 'ready') this.output.startMusic();
    } catch (error: unknown) {
      this.reportFailure(error);
    }
  }

  stop(): void {
    this.presentation = null;
    this.pending = null;
    this.output.stop();
  }

  dispose(): void {
    if (this.mode === 'disposed') return;
    this.generation += 1;
    this.stop();
    this.mode = 'disposed';
    void this.output.dispose().catch(this.reportFailure);
  }

  private canSound(): boolean {
    return this.enabled && this.visible && this.mode !== 'disposed' && this.mode !== 'unavailable';
  }

  private pause(): void {
    this.generation += 1;
    const presentation = this.presentation;
    this.stop();
    this.output.stopMusic();
    this.presentation = presentation;
    if (this.mode !== 'unavailable') this.mode = 'locked';
    this.notify();
    void this.output.suspend().catch((error: unknown) => this.fail(error));
  }

  private fail(error: unknown): void {
    if (this.mode === 'disposed') return;
    this.generation += 1;
    this.mode = 'unavailable';
    const presentation = this.presentation;
    this.stop();
    this.output.stopMusic();
    this.presentation = presentation;
    this.notify();
    this.reportFailure(error);
  }

  private notify(): void { this.changed({ mode: this.mode, enabled: this.enabled }); }
}
