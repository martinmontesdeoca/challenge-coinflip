# Coin texture and theme contract

These original SVG files were created for this implementation. No external
image pack or bundled font is used. PixiJS and Vite declare MIT licenses;
their dependency versions are pinned in package.json and pnpm-lock.yaml.

## Logical image format

- Each face is a 256 × 256 SVG with viewBox `0 0 256 256`, transparent outside
  the rim. Keep artwork within that square; the outer rim has a small margin.
- Sprite anchor is the center, (0.5, 0.5). Both sides use the same dimensions
  and pivot. Preserve these when replacing art.
- The theme's coinDiameter sets the logical sprite size, including its padding;
  the complete scene scales proportionally from a 480 × 380 logical area.
- Heads and tails identify faces, independently of their artwork. The initial
  coin illustration is decorative; it is not a confirmed game result.

## Theme data

`client/view/themes/solar.json` and `jade.json` share version 1. They specify
ID, label, accent color, logical coin size, normal/Turbo duration and semantic
texture IDs. They contain no bets, probabilities, payout tables or executable
handlers.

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

Two theme manifests and rejection cases have isolated tests, and Solar/Jade
switching was checked in the disconnected browser View. This does not constitute
round-flow, real-device performance or a second-renderer test.

## Original procedural audio

The View uses semantic flip/land/win cues generated with native Web Audio; no
external sound pack, audio file, RNG or additional library is used. Tone envelopes
and the classic/soft presets are in audio-cues.ts. Version-1 themes may specify
soundProfile; unknown values are rejected and omitted values retain classic for
compatibility. Solar uses classic and Jade uses soft. New sound profiles require
explicit registration, not executable handlers or arbitrary URLs in a manifest.

GameAudio owns mute/visibility/unlock and presentation identity. WebAudioOutput
owns its lazy AudioContext and at most12 active oscillator/gain voices; ended or
cancelled voices disconnect, and page destruction closes the context. Native Sound
controls remain usable while a round runs. Audio failure disables sound feedback
without blocking animation completion or an acknowledgment. Controller tests pass;
actual audible/mobile output is verified separately from asset/contract tests.
