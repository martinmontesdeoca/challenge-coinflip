import type {
  CoinFlipView, CoinFlipViewModel, RoundPresentation, ViewIntent,
} from '../presenter/coin-flip-view.ts';
import { CoinTextures, textureIds } from './coin-textures.ts';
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
    this.controls = new DomControls(root, themes, intent => this.emit(intent), id => this.changeTheme(id));
    scene.setCallbacks(
      command => this.emit({ type: 'presentation-finished', roundId: command.roundId, presentationId: command.presentationId }),
      command => this.emit({ type: 'presentation-failed', roundId: command.roundId, presentationId: command.presentationId }),
    );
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
      root.style.setProperty('--accent', first.accent);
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
    this.model = model;
    this.controls.render(model);
    this.configureMotion();
  }

  subscribe(listener: (intent: ViewIntent) => void): () => void {
    if (this.disposed) return () => {};
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  present(command: RoundPresentation): void { this.scene.present(command); }
  cancelPresentation(): void { this.scene.cancel(); }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.events.abort();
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
    this.root.style.setProperty('--accent', theme.accent);
  }

  private configureMotion(): void {
    this.scene.configure(this.model?.turbo ?? false, this.motionPreference.matches, !document.hidden);
  }

  private emit(intent: ViewIntent): void {
    if (this.disposed) return;
    for (const listener of [...this.listeners]) listener(intent);
  }
}
