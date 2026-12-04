import type { SoundProfile } from './audio-cues.ts';

interface MusicStep {
  readonly melody: number | null;
  readonly bass: number;
}

interface ThemeTrack {
  readonly beatSeconds: number;
  readonly steps: readonly MusicStep[];
}

export const MUSIC_SAMPLE_RATE = 16_000;

// Original loops, in MIDI notes. A rest keeps the melody and bass from competing.
const tracks: Readonly<Record<SoundProfile, ThemeTrack>> = {
  classic: {
    beatSeconds: 0.29,
    steps: [
      { melody: 72, bass: 48 }, { melody: 76, bass: 55 }, { melody: 79, bass: 48 }, { melody: null, bass: 55 },
      { melody: 74, bass: 53 }, { melody: 77, bass: 60 }, { melody: 76, bass: 55 }, { melody: 67, bass: 55 },
      { melody: 72, bass: 48 }, { melody: 76, bass: 55 }, { melody: 81, bass: 57 }, { melody: 79, bass: 52 },
      { melody: 77, bass: 53 }, { melody: 74, bass: 55 }, { melody: 71, bass: 55 }, { melody: null, bass: 43 },
    ],
  },
  soft: {
    beatSeconds: 0.43,
    steps: [
      { melody: 69, bass: 45 }, { melody: null, bass: 52 }, { melody: 72, bass: 57 }, { melody: 76, bass: 52 },
      { melody: 74, bass: 50 }, { melody: null, bass: 57 }, { melody: 72, bass: 53 }, { melody: 67, bass: 48 },
      { melody: 69, bass: 45 }, { melody: null, bass: 52 }, { melody: 76, bass: 57 }, { melody: 79, bass: 55 },
      { melody: 77, bass: 53 }, { melody: 72, bass: 48 }, { melody: 71, bass: 52 }, { melody: null, bass: 40 },
    ],
  },
};

function phasePerSample(midiNote: number): number {
  const frequencyHz = 440 * 2 ** ((midiNote - 69) / 12);
  return 2 * Math.PI * frequencyHz / MUSIC_SAMPLE_RATE;
}

export function renderThemeLoop(profile: SoundProfile): Float32Array {
  const { beatSeconds, steps } = tracks[profile];
  const beatSamples = Math.round(beatSeconds * MUSIC_SAMPLE_RATE);
  const samples = new Float32Array(beatSamples * steps.length);
  const brighter = profile === 'classic';
  const attackSamples = Math.round(MUSIC_SAMPLE_RATE * (brighter ? 0.012 : 0.035));
  const releaseSamples = Math.round(MUSIC_SAMPLE_RATE * (brighter ? 0.08 : 0.14));

  for (const [beat, { bass, melody }] of steps.entries()) {
    const bassPhase = phasePerSample(bass);
    const melodyPhase = melody === null ? 0 : phasePerSample(melody);
    for (let sample = 0; sample < beatSamples; sample += 1) {
      const envelope = Math.min(1, sample / attackSamples, (beatSamples - 1 - sample) / releaseSamples);
      const phase = sample * melodyPhase;
      const lead = Math.sin(phase) + (brighter ? 0.2 * Math.sin(2 * phase) : 0);
      samples[beat * beatSamples + sample] =
        envelope * (0.012 * Math.sin(sample * bassPhase) + 0.019 * lead);
    }
  }
  return samples;
}
