import { Application, Container, Graphics, Sprite } from 'pixi.js';
import type { Ticker } from 'pixi.js';
import type { RoundPresentation } from '../presenter/coin-flip-view.ts';
import { CoinMotion } from './coin-motion.ts';
import { fitCoinScene, OUTER_RING_RADIUS, WIN_LIFT, WIN_SCALE_BOOST } from './coin-scene-layout.ts';
import type { CoinTextures } from './coin-textures.ts';
import type { CoinTheme } from './theme.ts';

const WIN_PULSE_MS = 360;

export class PixiCoinScene {
  private readonly app: Application;
  private readonly host: HTMLElement;
  private readonly textures: CoinTextures;
  private readonly group = new Container();
  private readonly rings = new Graphics();
  private readonly shadow = new Graphics();
  private readonly coin: Sprite;
  private readonly motion = new CoinMotion();
  private readonly resizeObserver: ResizeObserver;
  private theme: CoinTheme;
  private command: RoundPresentation | null = null;
  private finished: ((command: RoundPresentation) => void) | null = null;
  private failed: ((command: RoundPresentation) => void) | null = null;
  private spinProgress: ((fraction: number) => void) | null = null;
  private turbo = false;
  private reducedMotion = false;
  private visible = true;
  private winElapsedMs: number | null = null;
  private disposed = false;

  private constructor(app: Application, host: HTMLElement, textures: CoinTextures, theme: CoinTheme) {
    this.app = app;
    this.host = host;
    this.textures = textures;
    this.theme = theme;
    this.coin = new Sprite(textures.get(theme, 'heads'));
    this.coin.anchor.set(0.5);
    this.shadow.ellipse(0, 0, 100, 12).fill({ color: 0x000000, alpha: 0.42 });
    this.shadow.y = 143;
    this.group.addChild(this.rings, this.shadow, this.coin);
    app.stage.addChild(this.group);
    app.canvas.setAttribute('aria-hidden', 'true');
    host.append(app.canvas);
    app.ticker.maxFPS = 60;
    app.ticker.add(this.tick);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.setTheme(theme);
  }

  static async create(host: HTMLElement, textures: CoinTextures, theme: CoinTheme): Promise<PixiCoinScene> {
    const app = new Application();
    await app.init({
      width: Math.max(1, host.clientWidth), height: Math.max(1, host.clientHeight),
      preference: 'webgl', backgroundAlpha: 0, antialias: true,
      autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoStart: false, sharedTicker: false,
    });
    return new PixiCoinScene(app, host, textures, theme);
  }

  setCallbacks(
    finished: (command: RoundPresentation) => void,
    failed: (command: RoundPresentation) => void,
    spinProgress: (fraction: number) => void,
  ): void {
    this.finished = finished;
    this.failed = failed;
    this.spinProgress = spinProgress;
  }

  setTheme(theme: CoinTheme): void {
    if (this.disposed || this.motion.running) return;
    this.theme = theme;
    const color = Number.parseInt(theme.accent.slice(1), 16);
    this.rings.clear()
      .circle(0, 0, 161).stroke({ color, width: 1, alpha: 0.22 })
      .circle(0, 0, OUTER_RING_RADIUS).stroke({ color, width: 1, alpha: 0.08 });
    const dots: ReadonlyArray<readonly [number, number]> = [[0, -161], [161, 0], [0, 161], [-161, 0]];
    for (const [x, y] of dots) this.rings.circle(x, y, 3).fill({ color, alpha: 0.7 });
    this.resize();
  }

  configure(turbo: boolean, reducedMotion: boolean, visible: boolean, settled: boolean): void {
    this.turbo = turbo;
    this.reducedMotion = reducedMotion;
    this.visible = visible;
    if (!settled || turbo || reducedMotion || !visible) this.clearWinPulse();
    if (visible && (this.motion.running || this.winElapsedMs !== null)) this.app.start();
    else this.app.stop();
    if (visible && !this.motion.running) this.draw();
  }

  celebrateWin(): void {
    if (this.disposed || this.turbo || this.reducedMotion || !this.visible || this.motion.running) return;
    this.winElapsedMs = 0;
    this.host.setAttribute('data-win-celebration', '');
    this.app.start();
  }

  private clearWinPulse(): void {
    if (this.winElapsedMs === null) return;
    this.winElapsedMs = null;
    this.host.removeAttribute('data-win-celebration');
  }

  present(command: RoundPresentation): void {
    if (this.disposed) throw new Error('The coin scene has been disposed.');
    this.clearWinPulse();
    this.command = command;
    this.motion.begin(command.result);
    if (this.visible) this.app.start();
  }

  cancel(): void {
    if (this.disposed) return;
    this.command = null;
    this.motion.cancel();
    this.clearWinPulse();
    this.app.stop();
    this.draw();
  }

  dispose(): void {
    if (this.disposed) return;
    this.cancel();
    this.disposed = true;
    this.resizeObserver.disconnect();
    this.app.ticker.remove(this.tick);
    this.finished = null;
    this.failed = null;
    this.spinProgress = null;
    this.app.destroy({ removeView: true }, { children: true, texture: false, textureSource: false });
  }

  private readonly tick = (ticker: Ticker): void => {
    if (this.disposed) return;
    const command = this.command;
    if (command === null) {
      this.tickWinPulse(ticker.deltaMS);
      return;
    }
    try {
      this.motion.advance(
        ticker.deltaMS, this.turbo ? this.theme.turboDurationMs : this.theme.durationMs,
        this.reducedMotion,
      );
      this.draw();
      if (this.motion.running) {
        this.spinProgress?.(this.motion.completedFraction);
      } else {
        this.command = null;
        this.app.stop();
        this.finished?.(command);
      }
    } catch (error: unknown) {
      this.motion.cancel();
      console.error('Coin presentation failed.', error);
      this.command = null;
      this.app.stop();
      this.failed?.(command);
    }
  };

  private tickWinPulse(deltaMs: number): void {
    if (this.winElapsedMs === null) return;
    this.winElapsedMs += deltaMs;
    if (this.winElapsedMs >= WIN_PULSE_MS) {
      this.clearWinPulse();
      this.app.stop();
    }
    this.draw();
  }

  private resize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.app.renderer.resize(width, height);
    const { centerYPx, scale } = fitCoinScene(width, height, this.theme.coinDiameter);
    this.group.position.set(width / 2, centerYPx);
    this.group.scale.set(scale);
    this.draw();
  }

  private draw(): void {
    if (this.disposed) return;
    const pose = this.motion.pose();
    const texture = this.textures.get(this.theme, pose.side);
    this.coin.texture = texture;
    const pulse = this.winElapsedMs === null ? 0 : Math.sin(Math.PI * this.winElapsedMs / WIN_PULSE_MS);
    const scale = 1 + WIN_SCALE_BOOST * pulse;
    this.coin.scale.set(
      (this.theme.coinDiameter / texture.width) * pose.scaleX * scale,
      this.theme.coinDiameter / texture.height * scale,
    );
    this.coin.y = -pose.lift - WIN_LIFT * pulse;
    this.shadow.scale.x = 1 - pose.lift / 180;
    if (this.visible && !this.app.ticker.started) this.app.render();
  }
}
