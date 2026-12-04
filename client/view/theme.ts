import { isSoundProfile } from './audio-cues.ts';
import type { SoundProfile } from './audio-cues.ts';

export interface CoinTheme {
  readonly version: 1;
  readonly id: string;
  readonly label: string;
  readonly accent: string;
  readonly soundProfile: SoundProfile;
  readonly coinDiameter: number;
  readonly durationMs: number;
  readonly turboDurationMs: number;
  readonly textures: { readonly heads: string; readonly tails: string };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function bounded(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum;
}

// Only semantic IDs from the local texture catalog are allowed, never URLs.
export function parseTheme(input: unknown, textureIds: ReadonlySet<string>): CoinTheme {
  if (!record(input)) throw new Error('Invalid or incompatible coin theme.');
  const soundProfile = input.soundProfile === undefined ? 'classic' : input.soundProfile;
  if (!isSoundProfile(soundProfile) || input.version !== 1 ||
      typeof input.id !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(input.id) ||
      typeof input.label !== 'string' || input.label.length < 1 || input.label.length > 40 ||
      typeof input.accent !== 'string' || !/^#[0-9a-f]{6}$/i.test(input.accent) ||
      !bounded(input.coinDiameter, 96, 320) || !bounded(input.durationMs, 200, 5000) ||
      !bounded(input.turboDurationMs, 100, 1000) || input.turboDurationMs > input.durationMs ||
      !record(input.textures) ||
      typeof input.textures.heads !== 'string' || !textureIds.has(input.textures.heads) ||
      typeof input.textures.tails !== 'string' || !textureIds.has(input.textures.tails)) {
    throw new Error('Invalid or incompatible coin theme.');
  }
  return Object.freeze({
    version: 1, id: input.id, label: input.label, accent: input.accent, soundProfile,
    coinDiameter: input.coinDiameter, durationMs: input.durationMs,
    turboDurationMs: input.turboDurationMs,
    textures: Object.freeze({ heads: input.textures.heads, tails: input.textures.tails }),
  });
}
