import assert from 'node:assert/strict';
import test from 'node:test';
import type { AudioCue, SoundProfile } from '../view/audio-cues.ts';
import { GameAudio } from '../view/game-audio.ts';
import type { AudioOutput, AudioState } from '../view/game-audio.ts';
import { renderThemeLoop } from '../view/theme-music.ts';

class TestAudioOutput implements AudioOutput {
  readonly played: AudioCue[] = [];
  resumes = 0;
  stops = 0;
  suspends = 0;
  disposals = 0;
  musicStarts = 0;
  musicStops = 0;
  profile: SoundProfile = 'classic';
  resumeResult: Promise<void> = Promise.resolve();
  failPlay = false;
  resume(): Promise<void> { this.resumes += 1; return this.resumeResult; }
  play(cue: AudioCue): void {
    if (this.failPlay) throw new Error('Synthetic output failure.');
    this.played.push(cue);
  }
  stop(): void { this.stops += 1; }
  startMusic(): void { this.musicStarts += 1; }
  stopMusic(): void { this.musicStops += 1; }
  suspend(): Promise<void> { this.suspends += 1; return Promise.resolve(); }
  setProfile(profile: SoundProfile): void { this.profile = profile; }
  dispose(): Promise<void> { this.disposals += 1; return Promise.resolve(); }
}

function setup() {
  const output = new TestAudioOutput();
  const states: AudioState[] = [];
  const failures: unknown[] = [];
  const audio = new GameAudio(output, state => states.push(state), error => failures.push(error));
  return { output, states, failures, audio };
}

function deferred() {
  let resolve: () => void = () => {};
  const promise = new Promise<void>(done => { resolve = done; });
  return { promise, resolve };
}

test('audio stays locked until gesture activation and only queues one cue while unlocking', async () => {
  const { audio, output } = setup();
  const activation = deferred();
  output.resumeResult = activation.promise;
  audio.play('flip');
  assert.equal(output.resumes, 0);
  assert.equal(output.musicStarts, 0);
  assert.deepEqual(output.played, []);
  audio.unlock();
  audio.unlock();
  audio.play('flip');
  audio.play('land');
  assert.equal(output.resumes, 1);
  activation.resolve();
  await activation.promise;
  assert.deepEqual(output.played, ['land']);
  assert.equal(output.musicStarts, 1);
  audio.dispose();
});

test('audio completion keeps landing/win after normal scene cleanup and rejects stale identities', async () => {
  const { audio, output } = setup();
  audio.unlock();
  await output.resumeResult;
  audio.beginPresentation('round:1');
  assert.equal(audio.finishPresentation('round:1', true), true);
  const stops = output.stops;
  audio.cancelPresentation();
  assert.equal(output.stops, stops);
  assert.equal(audio.finishPresentation('round:1', true), false);
  audio.beginPresentation('round:2');
  assert.equal(audio.finishPresentation('round:1', true), false);
  assert.equal(audio.finishPresentation('round:2', false), true);
  assert.deepEqual(output.played, ['flip', 'land', 'win', 'flip', 'land']);
  audio.dispose();
});

test('muting and backgrounding stop audio without blocking the current presentation completion', async () => {
  const { audio, output } = setup();
  audio.unlock();
  await output.resumeResult;
  audio.beginPresentation('muted');
  audio.setEnabled(false);
  assert.equal(audio.finishPresentation('muted', true), true);
  assert.deepEqual(output.played, ['flip']);
  audio.setEnabled(true);
  await output.resumeResult;
  audio.beginPresentation('hidden');
  audio.setVisible(false);
  assert.equal(audio.finishPresentation('hidden', true), true);
  assert.deepEqual(output.played, ['flip', 'flip']);
  assert.equal(output.suspends, 2);
  assert.equal(output.musicStarts, 2);
  assert.equal(output.musicStops, 2);
  audio.setVisible(true);
  audio.play('land');
  assert.deepEqual(output.played, ['flip', 'flip']);
  audio.unlock();
  await output.resumeResult;
  audio.play('land');
  assert.deepEqual(output.played, ['flip', 'flip', 'land']);
  assert.equal(output.musicStarts, 3);
  audio.dispose();
});

test('failed audio output does not block completion or keep retrying a broken backend', async () => {
  const { audio, output, failures, states } = setup();
  audio.unlock();
  await output.resumeResult;
  output.failPlay = true;
  assert.doesNotThrow(() => audio.beginPresentation('failed'));
  assert.equal(audio.finishPresentation('failed', true), true);
  assert.equal(states.at(-1)?.mode, 'unavailable');
  assert.equal(failures.length, 1);
  audio.unlock();
  assert.equal(output.resumes, 1);
  audio.dispose();
});

test('failed activation is reported without unhandled rejection or invented playback', async () => {
  const { audio, output, failures, states } = setup();
  output.resumeResult = Promise.reject(new Error('Activation denied.'));
  audio.unlock();
  await output.resumeResult.catch(() => {});
  assert.equal(states.at(-1)?.mode, 'unavailable');
  assert.equal(failures.length, 1);
  assert.deepEqual(output.played, []);
  audio.dispose();
});

test('disposal cancels a pending unlock and closes the owned output once', async () => {
  const { audio, output, failures } = setup();
  const activation = deferred();
  output.resumeResult = activation.promise;
  audio.unlock();
  audio.play('win');
  audio.dispose();
  audio.dispose();
  activation.resolve();
  await activation.promise;
  assert.equal(output.disposals, 1);
  assert.equal(output.musicStarts, 0);
  assert.equal(output.resumes, 1);
  assert.equal(failures.length, 0);
  assert.deepEqual(output.played, []);
});

test('changing a sound profile stops old voices while retaining explicit ownership', () => {
  const { audio, output } = setup();
  audio.setProfile('soft');
  assert.equal(output.profile, 'soft');
  assert.equal(output.stops, 1);
  audio.dispose();
});

test('spin cues follow round progress once and stop when the scene completes or cancels', async () => {
  const { audio, output } = setup();
  audio.unlock();
  await output.resumeResult;
  audio.play('press');
  audio.beginPresentation('first');
  for (const progress of [0.12, 0.2, 0.21, 0.58, 0.59, 0.8]) audio.spinProgress(progress);
  audio.finishPresentation('first', true);
  audio.spinProgress(1);
  audio.beginPresentation('second');
  audio.spinProgress(0.2);
  audio.cancelPresentation();
  audio.spinProgress(0.9);
  assert.deepEqual(output.played, ['press', 'flip', 'spin', 'spin', 'spin', 'land', 'win', 'flip', 'spin']);
  assert.equal(output.musicStarts, 1);
  assert.equal(output.musicStops, 0);
  audio.dispose();
});

test('theme soundtracks have different melodies and tempos, with silent loop boundaries', () => {
  const solar = renderThemeLoop('classic');
  const jade = renderThemeLoop('soft');
  assert.notEqual(solar.length, jade.length);
  assert.notDeepEqual(solar.slice(1000, 1100), jade.slice(1000, 1100));
  for (const samples of [solar, jade]) {
    assert.equal(Math.abs(samples[0] ?? 1), 0);
    assert.equal(Math.abs(samples.at(-1) ?? 1), 0);
    assert.ok(samples.some(sample => Math.abs(sample) > 0.02));
    assert.ok(samples.every(sample => Math.abs(sample) < 0.035));
  }
});
