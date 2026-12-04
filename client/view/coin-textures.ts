import { Assets, Texture } from 'pixi.js';
import solarHeads from '../assets/solar-heads.svg?url';
import solarTails from '../assets/solar-tails.svg?url';
import jadeHeads from '../assets/jade-heads.svg?url';
import jadeTails from '../assets/jade-tails.svg?url';
import type { CoinSide } from '../model/contracts.ts';
import type { CoinTheme } from './theme.ts';

const catalog: Readonly<Record<string, string>> = {
  'solar-heads': solarHeads, 'solar-tails': solarTails,
  'jade-heads': jadeHeads, 'jade-tails': jadeTails,
};

export const textureIds: ReadonlySet<string> = new Set(Object.keys(catalog));

export function coinFaceUrl(theme: CoinTheme, side: CoinSide): string {
  return textureUrl(theme.textures[side]);
}

function textureUrl(id: string): string {
  const url = catalog[id];
  if (url === undefined) throw new Error('Missing critical coin texture: ' + id);
  return url;
}

export class CoinTextures {
  private readonly textures = new Map<string, Texture>();
  private readonly urls: string[] = [];
  private disposed = false;

  static async load(
    themes: readonly CoinTheme[], onProgress: (progress: number) => void, signal: AbortSignal,
  ): Promise<CoinTextures> {
    const bank = new CoinTextures();
    const ids = [...new Set(themes.flatMap(theme => [theme.textures.heads, theme.textures.tails]))];
    try {
      for (const id of ids) {
        signal.throwIfAborted();
        const url = textureUrl(id);
        const texture = await Assets.load<unknown>(url);
        bank.urls.push(url);
        if (!(texture instanceof Texture)) throw new Error('Invalid coin texture: ' + id);
        bank.textures.set(id, texture);
        onProgress(bank.textures.size / ids.length);
      }
      signal.throwIfAborted();
      return bank;
    } catch (error: unknown) {
      try { await bank.dispose(); }
      catch (cleanupError: unknown) {
        throw new AggregateError([error, cleanupError], 'Coin initialization and cleanup failed.');
      }
      throw error;
    }
  }

  get(theme: CoinTheme, side: CoinSide): Texture {
    const texture = this.textures.get(theme.textures[side]);
    if (this.disposed || texture === undefined) throw new Error('Coin texture is unavailable.');
    return texture;
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    this.textures.clear();
    await Assets.unload(this.urls);
    this.urls.length = 0;
  }
}
