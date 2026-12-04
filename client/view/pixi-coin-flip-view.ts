import type {
  CoinFlipView, CoinFlipViewModel, RoundPresentation, ViewIntent,
} from '../presenter/coin-flip-view.ts';
import { GameAudio } from './game-audio.ts';
import { WebAudioOutput } from './web-audio-output.ts';
import { CoinTextures, coinFaceUrl, textureIds } from './coin-textures.ts';
import { DomControls, requiredElement } from './dom-controls.ts';
import { PixiCoinScene } from './pixi-coin-scene.ts';
import { parseTheme } from './theme.ts';
import type { CoinTheme } from './theme.ts';
import solar from './themes/solar.json';
import jade from './themes/jade.json';

export class PixiCoinFlipView implements CoinFlipView {
  private readonly root: HTMLElement;
  private readonly textures: CoinTextures;
  private readonly scene: PixiCoinScene;
  private readonly controls: DomControls;
  private readonly audio: GameAudio;
  private readonly themes: readonly CoinTheme[];
  private readonly listeners = new Set<(intent: ViewIntent) => void>();
  private readonly events = new AbortController();
  private readonly motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  private model: CoinFlipViewModel | null = null;
  private disposed = false;

  private constructor(
    root: HTMLElement, textures: CoinTextures, scene: PixiCoinScene, themes: readonly CoinTheme[],
  ) {
    this.root = root;
    this.textures = textures;
    this.scene = scene;
    this.themes = themes;
    this.controls = new DomControls(
      root, themes, intent => this.emit(intent), id => this.changeTheme(id),
      enabled => this.audio.setEnabled(enabled),
      cue => {
        if (cue === 'press') this.audio.unlock();
        this.audio.play(cue);
      },
    );
    this.audio = new GameAudio(
      new WebAudioOutput(themes[0]?.soundProfile ?? 'classic'),
      state => this.controls.setAudioState(state),
      (error: unknown) => console.warn('Audio playback failed; gameplay can continue.', error),
    );
    scene.setCallbacks(command => this.finishPresentation(command), command => {
      this.audio.stop();
      this.emit({ type: 'presentation-failed', roundId: command.roundId, presentationId: command.presentationId });
    }, fraction => this.audio.spinProgress(fraction));
    root.addEventListener('pointerup', event => {
      if (event.isTrusted) this.audio.unlock();
    }, { signal: this.events.signal, passive: true });
    root.addEventListener('keydown', event => {
      if (event.isTrusted && (event.key === 'Enter' || event.key === ' ')) this.audio.unlock();
    }, { signal: this.events.signal });
    document.addEventListener('visibilitychange', () => this.configureMotion(), { signal: this.events.signal });
    this.motionPreference.addEventListener('change', () => this.configureMotion(), { signal: this.events.signal });
    this.configureMotion();
  }

  static async create(
    root: HTMLElement, onProgress: (progress: number) => void, signal: AbortSignal,
  ): Promise<PixiCoinFlipView> {
    const themes = [parseTheme(solar, textureIds), parseTheme(jade, textureIds)];
    const first = themes[0];
    if (first === undefined) throw new Error('No coin theme configured.');
    const textures = await CoinTextures.load(themes, progress => onProgress(progress * 0.8), signal);
    let scene: PixiCoinScene | null = null;
    try {
      signal.throwIfAborted();
      scene = await PixiCoinScene.create(requiredElement(root, '#scene', HTMLElement), textures, first);
      signal.throwIfAborted();
      const view = new PixiCoinFlipView(root, textures, scene, themes);
      view.applyTheme(first);
      onProgress(1);
      return view;
    } catch (error: unknown) {
      scene?.dispose();
      await textures.dispose();
      throw error;
    }
  }

  render(model: CoinFlipViewModel): void {
    if (this.disposed) return;
    const previousRoundId = this.model?.settledRoundId;
    this.model = model;
    this.controls.render(model, !model.turbo && !this.motionPreference.matches && !document.hidden);
    if (['disconnected', 'connecting', 'recovering', 'error'].includes(model.phase)) this.audio.stop();
    this.configureMotion();
    if (model.settledRoundId !== null && model.settledRoundId !== previousRoundId &&
        model.payoutMinor !== null && model.payoutMinor > 0) {
      this.scene.celebrateWin();
    }
  }

  subscribe(listener: (intent: ViewIntent) => void): () => void {
    if (this.disposed) return () => {};
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  present(command: RoundPresentation): void {
    this.audio.beginPresentation(command.roundId + ':' + command.presentationId);
    this.scene.present(command);
  }

  cancelPresentation(): void {
    this.scene.cancel();
    this.audio.cancelPresentation();
  }

  private finishPresentation(command: RoundPresentation): void {
    if (!this.audio.finishPresentation(command.roundId + ':' + command.presentationId, command.payoutMinor > 0)) return;
    this.emit({ type: 'presentation-finished', roundId: command.roundId, presentationId: command.presentationId });
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.events.abort();
    this.audio.dispose();
    this.controls.dispose();
    this.scene.dispose();
    this.listeners.clear();
    void this.textures.dispose().catch((error: unknown) => {
      console.error('Could not release owned coin textures.', error);
    });
  }

  private changeTheme(id: string): void {
    if (this.model?.canEdit !== true) return;
    const theme = this.themes.find(candidate => candidate.id === id);
    if (theme === undefined) throw new Error('Unknown coin theme.');
    this.scene.setTheme(theme);
    this.applyTheme(theme);
  }

  private applyTheme(theme: CoinTheme): void {
    this.audio.setProfile(theme.soundProfile);
    this.controls.setCoinFaces(coinFaceUrl(theme, 'heads'), coinFaceUrl(theme, 'tails'));
    this.root.style.setProperty('--accent', theme.accent);
  }

  private configureMotion(): void {
    this.scene.configure(
      this.model?.turbo ?? false, this.motionPreference.matches, !document.hidden,
      this.model?.phase === 'settled',
    );
    this.audio.setVisible(!document.hidden);
    if (document.hidden || this.motionPreference.matches) this.controls.finishSettlement();
  }

  private emit(intent: ViewIntent): void {
    if (this.disposed) return;
    for (const listener of [...this.listeners]) listener(intent);
  }
}
