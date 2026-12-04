import { cueTones } from './audio-cues.ts';
import type { AudioCue, SoundProfile, Tone } from './audio-cues.ts';
import type { AudioOutput } from './game-audio.ts';
import { MUSIC_SAMPLE_RATE, renderThemeLoop } from './theme-music.ts';

interface Voice { readonly oscillator: OscillatorNode; readonly gain: GainNode }

export class WebAudioOutput implements AudioOutput {
  private context: AudioContext | null = null;
  private readonly voices = new Set<Voice>();
  private readonly musicBuffers = new Map<SoundProfile, AudioBuffer>();
  private music: AudioBufferSourceNode | null = null;
  private profile: SoundProfile;
  private disposed = false;

  constructor(profile: SoundProfile) { this.profile = profile; }

  async resume(): Promise<void> {
    if (this.disposed) throw new Error('Audio output is disposed.');
    // Construct/resume only from the View's trusted gesture path.
    this.context ??= new AudioContext();
    const context = this.context;
    await context.resume();
    if (this.disposed || context.state !== 'running') throw new Error('Audio activation was not allowed.');
  }

  play(cue: AudioCue): void {
    const context = this.context;
    if (this.disposed || context === null || context.state !== 'running') return;
    for (const tone of cueTones(cue, this.profile)) this.tone(context, tone);
  }

  setProfile(profile: SoundProfile): void {
    if (this.profile === profile) return;
    this.stopMusic();
    this.profile = profile;
  }

  startMusic(): void {
    const context = this.context;
    if (this.disposed || this.music !== null || context?.state !== 'running') return;
    let buffer = this.musicBuffers.get(this.profile);
    if (buffer === undefined) {
      const samples = renderThemeLoop(this.profile);
      buffer = context.createBuffer(1, samples.length, MUSIC_SAMPLE_RATE);
      buffer.getChannelData(0).set(samples);
      this.musicBuffers.set(this.profile, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(context.destination);
    source.start();
    this.music = source;
  }

  stopMusic(): void {
    if (this.music === null) return;
    this.music.stop();
    this.music.disconnect();
    this.music = null;
  }

  stop(): void {
    for (const voice of this.voices) {
      voice.oscillator.stop();
      this.release(voice);
    }
  }

  async suspend(): Promise<void> {
    if (this.context?.state === 'running') await this.context.suspend();
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.stopMusic();
    this.musicBuffers.clear();
    const context = this.context;
    this.context = null;
    if (context !== null && context.state !== 'closed') await context.close();
  }

  private tone(context: AudioContext, tone: Tone): void {
    if (this.voices.size >= 12) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const voice = { oscillator, gain };
    const startSeconds = context.currentTime + tone.delaySeconds;
    const endSeconds = startSeconds + tone.durationSeconds;
    oscillator.type = tone.wave;
    oscillator.frequency.setValueAtTime(tone.frequencyHz, startSeconds);
    oscillator.frequency.exponentialRampToValueAtTime(tone.endFrequencyHz, endSeconds);
    gain.gain.setValueAtTime(0.0001, startSeconds);
    gain.gain.linearRampToValueAtTime(tone.gain, startSeconds + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, endSeconds);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.onended = () => this.release(voice);
    this.voices.add(voice);
    oscillator.start(startSeconds);
    oscillator.stop(endSeconds + 0.02);
  }

  private release(voice: Voice): void {
    voice.oscillator.onended = null;
    voice.oscillator.disconnect();
    voice.gain.disconnect();
    this.voices.delete(voice);
  }
}
