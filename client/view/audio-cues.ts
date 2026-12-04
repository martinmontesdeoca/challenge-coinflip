export type AudioCue = 'press' | 'flip' | 'spin' | 'land' | 'win' | 'count';
export type SoundProfile = 'classic' | 'soft';

export interface Tone {
  readonly wave: 'sine' | 'triangle';
  readonly frequencyHz: number;
  readonly endFrequencyHz: number;
  readonly delaySeconds: number;
  readonly durationSeconds: number;
  readonly gain: number;
}

const cues: Readonly<Record<AudioCue, readonly Tone[]>> = {
  press: [{ wave: 'triangle', frequencyHz: 580, endFrequencyHz: 420, delaySeconds: 0, durationSeconds: 0.05, gain: 0.032 }],
  spin: [
    { wave: 'triangle', frequencyHz: 900, endFrequencyHz: 420, delaySeconds: 0, durationSeconds: 0.045, gain: 0.033 },
    { wave: 'sine', frequencyHz: 1850, endFrequencyHz: 1200, delaySeconds: 0.004, durationSeconds: 0.027, gain: 0.012 },
  ],
  count: [{ wave: 'sine', frequencyHz: 690, endFrequencyHz: 990, delaySeconds: 0, durationSeconds: 0.048, gain: 0.027 }],
  flip: [
    { wave: 'triangle', frequencyHz: 240, endFrequencyHz: 720, delaySeconds: 0, durationSeconds: 0.12, gain: 0.035 },
    { wave: 'triangle', frequencyHz: 540, endFrequencyHz: 180, delaySeconds: 0.09, durationSeconds: 0.16, gain: 0.025 },
  ],
  land: [{ wave: 'triangle', frequencyHz: 160, endFrequencyHz: 65, delaySeconds: 0, durationSeconds: 0.13, gain: 0.08 }],
  win: [
    { wave: 'sine', frequencyHz: 523.25, endFrequencyHz: 523.25, delaySeconds: 0.12, durationSeconds: 0.22, gain: 0.05 },
    { wave: 'sine', frequencyHz: 659.25, endFrequencyHz: 659.25, delaySeconds: 0.2, durationSeconds: 0.22, gain: 0.05 },
    { wave: 'sine', frequencyHz: 783.99, endFrequencyHz: 783.99, delaySeconds: 0.28, durationSeconds: 0.26, gain: 0.045 },
  ],
};

export function isSoundProfile(value: unknown): value is SoundProfile {
  return value === 'classic' || value === 'soft';
}

export function cueTones(cue: AudioCue, profile: SoundProfile): readonly Tone[] {
  const pitch = profile === 'soft' ? 0.8 : 1;
  const volume = profile === 'soft' ? 0.7 : 1;
  return cues[cue].map(tone => ({
    ...tone, frequencyHz: tone.frequencyHz * pitch,
    endFrequencyHz: tone.endFrequencyHz * pitch, gain: tone.gain * volume,
  }));
}
