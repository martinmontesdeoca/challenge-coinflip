import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseTheme } from '../view/theme.ts';
import { CoinMotion } from '../view/coin-motion.ts';
import { fitCoinScene, WIN_LIFT, WIN_SCALE_BOOST } from '../view/coin-scene-layout.ts';

const ids = new Set(['solar-heads', 'solar-tails', 'jade-heads', 'jade-tails']);

function manifest(name: string): unknown {
  return JSON.parse(readFileSync(new URL('../view/themes/' + name + '.json', import.meta.url), 'utf8'));
}

test('both visual themes satisfy the same versioned texture contract', () => {
  const solar = parseTheme(manifest('solar'), ids);
  const jade = parseTheme(manifest('jade'), ids);
  assert.notEqual(solar.textures.heads, jade.textures.heads);
  assert.notEqual(solar.soundProfile, jade.soundProfile);
  assert.equal(solar.coinDiameter, jade.coinDiameter);
  assert.equal(solar.durationMs, jade.durationMs);
  assert.equal(Object.isFrozen(solar.textures), true);
});

test('incompatible themes and arbitrary asset URLs are rejected', () => {
  const valid = parseTheme(manifest('solar'), ids);
  for (const invalid of [
    null, [], { ...valid, version: 2 }, { ...valid, durationMs: NaN },
    { ...valid, turboDurationMs: 8000 }, { ...valid, coinDiameter: 0 },
    { ...valid, accent: 'url(javascript:invalid)' },
    { ...valid, soundProfile: 'https://invalid.example/sound.js' },
    { ...valid, textures: { heads: 'https://invalid.example/coin.svg', tails: 'solar-tails' } },
    { ...valid, textures: { heads: '../coin.svg', tails: 'solar-tails' } },
  ]) assert.throws(() => parseTheme(invalid, ids));
});

test('presentation interpolation uses elapsed time and lands on the supplied side', () => {
  for (const firstSide of ['heads', 'tails'] as const) {
    for (const targetSide of ['heads', 'tails'] as const) {
      const first = new CoinMotion();
      first.begin(firstSide);
      first.advance(0, 1600, true);
      first.begin(targetSide);
      for (let step = 0; step < 100; step += 1) first.advance(16, 1600, false);
      assert.equal(first.running, false);
      assert.equal(first.pose().side, targetSide);
      assert.equal(first.pose().scaleX, 1);
      assert.equal(first.pose().lift, 0);
      const second = new CoinMotion();
      second.begin(targetSide);
      for (let step = 0; step < 40; step += 1) second.advance(40, 1600, false);
      assert.deepEqual(second.pose(), first.pose());
    }
  }
});

test('presentation timing clamps long gaps, rejects invalid deltas and cancels cleanly', () => {
  const motion = new CoinMotion();
  motion.begin('tails');
  motion.advance(5000, 1600, false);
  assert.equal(motion.running, true);
  assert.throws(() => motion.advance(NaN, 1600, false));
  assert.throws(() => motion.advance(-1, 1600, false));
  assert.throws(() => motion.advance(16, 0, false));
  motion.cancel();
  assert.equal(motion.running, false);
  assert.equal(motion.pose().lift, 0);
});

test('the toss and win pulse fit the canvas even at the compact portrait height', () => {
  const solar = parseTheme(manifest('solar'), ids);
  const largest = parseTheme({ ...solar, coinDiameter: 320 }, ids);
  for (const [widthPx, heightPx] of [[264, 156], [480, 220], [566, 340]] as const) {
    for (const theme of [solar, largest]) {
      const { centerYPx, scale } = fitCoinScene(widthPx, heightPx, theme.coinDiameter);
      const motion = new CoinMotion();
      const radius = theme.coinDiameter / 2;
      motion.begin('tails');
      for (let frame = 0; frame <= 50; frame += 1) {
        const { lift } = motion.advance(frame === 0 ? 0 : 20, 1000, false);
        assert.ok(centerYPx - (lift + radius) * scale >= 4 - 1e-9);
        assert.ok(centerYPx + (radius - lift) * scale <= heightPx - 4 + 1e-9);
      }
      const winRadius = radius * (1 + WIN_SCALE_BOOST);
      const winCenterYPx = centerYPx - WIN_LIFT * scale;
      assert.ok(winCenterYPx - winRadius * scale >= 4 - 1e-9);
      assert.ok(winCenterYPx + winRadius * scale <= heightPx - 4 + 1e-9);
    }
  }
});
