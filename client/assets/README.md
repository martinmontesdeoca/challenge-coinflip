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

Native Web Audio synthesizes six effects using the semantic cues in
[audio-cues.ts](../view/audio-cues.ts).

| Cue | When it plays |
| --- | --- |
| `press` | A game control is activated. |
| `flip` | The coin launches. |
| `spin` | The coin reaches an accent point during the toss. |
| `land` | The coin lands. |
| `win` | The winning side is revealed. |
| `count` | The displayed Balance counts up after a win. |

Each theme has its own original music loop. Solar uses the brighter, faster
`classic` loop and Jade uses the softer, slower `soft` loop. The version-1
theme manifest selects a registered profile through `soundProfile`, which
defaults to `classic` when omitted. The two loops are defined in
[theme-music.ts](../view/theme-music.ts). Synthesis adds no audio files or
dependencies.

GameAudio handles activation on a user gesture, visibility, mute and
presentation identity. WebAudioOutput owns the AudioContext, up to 12 effect
voices and one music source. It caches generated loops by profile and releases
the voices, source and context on disposal. The Sound setting controls effects
and music together. Presentation completion and acknowledgment continue if
audio fails.
