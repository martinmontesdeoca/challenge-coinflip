# Coin texture and theme contract

These original SVG files were created for this implementation. No external
image pack or bundled font is used. PixiJS and Vite declare MIT licenses;
their dependency versions are pinned in package.json and pnpm-lock.yaml.

## Logical image format

- Each face is a 256 × 256 SVG with viewBox `0 0 256 256`, transparent outside
  the rim. Keep artwork within that square; the outer rim has a small margin.
- Sprite anchor is the center, (0.5, 0.5). Both sides use the same dimensions
  and pivot. Preserve these when replacing art.
- The theme's `coinDiameter` sets the logical sprite size, including padding.
  The scene uses a 480-unit reference width. Its vertical fit accounts for
  the coin's rise, the win pulse and the backdrop so the artwork fits the
  available canvas at a single scale through the round.
- Heads and tails identify faces, independently of their artwork. The initial
  coin illustration is decorative; it is not a confirmed game result.

## Theme data

`client/view/themes/solar.json` and `jade.json` share version 1. They specify
ID, label, accent color, logical coin size, normal/Turbo duration and semantic
texture IDs. Those IDs label art for each face. Solar shows a sun and a
crescent. Jade shows mountains and a lotus. The scene and the side picker
use the same face assets. The manifests contain cosmetic configuration.

`parseTheme` validates version, ranges, color format and texture IDs against
a fixed local catalog in coin-textures.ts. Arbitrary URLs and unknown assets
are rejected. Labels use textContent. No dynamic script evaluation is used.

Replace compatible existing SVGs or visual manifest parameters without changing
Model, Presenter or scene logic. New texture IDs require explicit registration
in the View's asset catalog. New behaviors may require code.

## Ownership

CoinTextures loads and owns the four face textures through PixiJS Assets.
The scene swaps texture references without rebuilding sprites. Theme switching
is permitted only while selection is editable. Scene destruction preserves
shared textures; its owning View then unloads them, with async errors handled.

Isolated tests cover the two manifests, invalid manifests and the toss/pulse
bounds at compact canvas sizes. In the connected Chromium View, changing the
theme in Settings updated both side images and the settled coin artwork while
preserving the displayed result.

## Original procedural audio

The View uses semantic flip/land/win cues generated with native Web Audio; no
external sound pack, audio file, RNG or additional library is used. Tone envelopes
and the classic/soft presets are in audio-cues.ts. Version-1 themes may specify
soundProfile; unknown values are rejected and omitted values retain classic for
compatibility. Solar uses classic and Jade uses soft. New sound profiles require
explicit registration, not executable handlers or arbitrary URLs in a manifest.

GameAudio owns mute/visibility/unlock and presentation identity. WebAudioOutput
owns its lazy AudioContext and at most 12 active oscillator/gain voices.
Ended or cancelled voices disconnect, and page destruction closes the context.
The native Sound toggle in Settings remains usable while a round runs. Audio failure disables sound feedback
without blocking animation completion or an acknowledgment. Controller tests pass;
actual audible/mobile output is verified separately from asset/contract tests.
