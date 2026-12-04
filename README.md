# Coin Flip client and supplied mock server

## Connected client — MVP and PixiJS

The submission source is on
[`codex/coinflip-client`](https://github.com/martinmontesdeoca/challenge-coinflip/tree/codex/coinflip-client).
The repository's default branch, `main`, carries the supplied starter.

[Play Coin Flip on Netlify](https://coinflip-challenge-montesdeoca.netlify.app/) with demo credits.

The TypeScript client uses Model–View–Presenter, PixiJS 8.23.0 and an injected
MockGamePort. Quotes, results, applied multipliers, payouts and balances come
from the supplied server. The View contains no socket or game-outcome logic.

With Node 24–26 and pnpm 12.9.0, install once:

```sh
pnpm install --frozen-lockfile --ignore-scripts
```

Start the supplied mock in one terminal:

```sh
pnpm start
```

Start the client in a second terminal:

```sh
pnpm run dev:client
```

Open http://127.0.0.1:5173/. Vite proxies /games/coinflip to the local mock on 8080.
The original technical panel remains at http://127.0.0.1:8080/.

The client connects, quotes on bet changes/expiry, presents the server round and
acknowledges after animation. Potential win is a display-only estimate from the
current server quote, shown separately from the actual round payout. It updates
on bet/quote changes and shows an absent value while a valid matching quote is
unavailable. Turbo changes visual timing only. Recovery resumes
open rounds after disconnect/reload; a replaced tab stops reconnecting.
The coin and result share one panel. The second panel contains Balance,
the side picker, the bet and estimate, Turbo and Flip. The panels stack on
narrow screens. Applied and Payout keep their positions through the round,
and the scene reserves space for the full toss. A confirmed normal-speed
win gives the coin a brief pulse.

On a win, Payout counts up from zero. When the confirmed balance increases,
Balance counts up alongside it from the last displayed amount. Both end at
the server values. Loss, Turbo and reduced motion show the final amounts
immediately. Settlement is already confirmed when the count begins.

Open **Settings** in the header to toggle **Sound** and switch **Theme**.
Solar has a sun and crescent. Jade has mountains and a lotus. The main
coin and keyboard-accessible side picker use the same theme images.
Six Web Audio effects cover controls, launch, spin, landing, win and the
rising balance count. Solar has a brighter, quicker loop, and Jade has a
slower, softer melody. The first interaction activates audio. Sound mutes
both the effects and the theme music. Turbo and reduced motion show the
balance immediately, so there are no count ticks in those modes.

This is the supplied unauthenticated demo protocol. A browser-shared player ID
and per-tab session ID preserve the demo context; they are not production
authentication. The run counters do not reconstruct unavailable server history.
The page uses demo credits only.

```sh
pnpm run typecheck:client
pnpm run test:client
pnpm run test:integration
pnpm run build:client
```

Checks cover 34 isolated tests and 13 integration cases against the supplied
server. These include live quote changes, recovery, INTERNAL rejection and
a regression for the toss and win pulse in a compact canvas. Chromium viewport
checks exercise the connected PixiJS View and the Settings controls.
[BASELINE.md](BASELINE.md) records which build and viewport each check used.

The build is in `dist/client`. After building, `pnpm run preview:client` serves
it at http://127.0.0.1:4173/ with the same local proxy.

### Netlify deployment

The repository's `netlify.toml` builds the Vite client with Node 24 and publishes
`dist/client`. Netlify Server starts the supplied mock on `/games/coinflip`
using the bundled fixture and serves it over WSS on the same origin. The
deployment uses one instance for this in-memory demo. Sessions can reset
when the instance restarts.

Use Netlify CLI 27.17 or later from this repository and select the separate
Coin Flip project. Use `netlify deploy --site <coin-flip-site-id>` for a draft.
Use `--prod` when promoting a verified build. [Netlify Server setup](https://docs.netlify.com/build/server/get-started/).

Project-local pnpm-workspace.yaml selects the hoisted dependency layout for
Windows. Vite 8.4.1 serves/builds; independent tsc configurations check client,
Node tests and tool configuration.

See ARCHITECTURE.md, DECISIONS.md, AI_LOG.md, BASELINE.md, KNOWN_GAPS.md and
client/assets/README.md for boundaries, reasoning, validation and the texture contract.
The browser starts the server connection before importing the PixiJS View.
On the Moto G(60)s, the measured presentation build reached its first eligible Flip in
1.93–2.06 s across three reloads per mock fault setting. The app transferred
166,132 B per reload, including the renderer chunks. The timed startup replies
had zero injected delays. [PERFORMANCE.md](PERFORMANCE.md) records the profile,
full HTTP total and earlier phone and desktop measurements.

## What this is

A deterministic coin-flip mock game server. Candidates build a casino coin-flip client against it over a weekend. The server is the single source of truth for outcomes, multipliers and balances: the client sends only `bet`, `pick` and `quoteId`, and whatever the server returns is what was applied. A seeded PRNG drives every outcome and every injected fault, so a run can be reproduced exactly. The server injects faults (latency, internal errors, socket drops, tier shifts, duplicate delivery) that the client must recover from without changing what the server decided. The message contract is described in the challenge brief.

## Requirements and start

Node 24 or newer (`engines` declares `>=24 <27`). The supplied server runs on Node's native TypeScript stripping and needs no build. The candidate View uses the separate Vite commands above.

```sh
pnpm install
pnpm start
```

The server listens on port 8080 by default. Set `PORT` to override it. The browser test client is served at `http://localhost:8080/`.

## CLI

All flags go after `--` when run through npm.

- `pnpm start` runs the server with `fixtures/default.json`.
- `pnpm start -- --seed <string>` overrides the PRNG seed from the fixture.
- `pnpm start -- --fixture <path>` loads another fixture file.
- `pnpm start -- --faults off` disables all fault injection. `--faults on` is the default.
- `pnpm run seed -- --candidate <name>` prints a reproducible per-candidate seed in the form `<slug>-<YYYYMMDD UTC>`, for example `ana-lopez-20261109`.
- `pnpm run demo` runs a scripted client through connect, quote, round, ack, drop and reconnect. It exits 0 on success.
- `pnpm test` runs the test suite with `node --test`.
- `pnpm run typecheck` runs `tsc --noEmit`.

To give a candidate a seed, run `pnpm run seed -- --candidate "<name>"` and pass the output to `pnpm start -- --seed <seed>`.

## Fixtures

`fixtures/default.json` holds the PRNG seed, the starting balance, the multiplier tiers and the fault rates. To try other values, copy it and load the copy with `--fixture`. The server validates the file at startup (the rules are in `src/config.ts`) and exits without starting if it is invalid.

## Faults

- Latency: probability 0.15 per reply, delays the reply by 2000 ms.
- Internal error: probability 1/15 on `place_round`, returns `INTERNAL` `simulated failure` and creates no round.
- Socket drop: about every 180 s of socket lifetime (±30 s), closes with 1011 `simulated drop`. The session survives.
- Tier shift: probability 0.1 per minute per session, lowers all tiers by 0.05 and pushes `quote_changed`.
- Duplicate delivery: probability 0.05 per reply, sends the same frame twice.

All of these are drawn from the seeded PRNG. `--faults off` suppresses every kind.

## Reading the logs

Every frame the server writes or receives is one JSON line:

```
{"direction":"in|out","userId":...,"sessionId":...,"type":...,"reqId":...,"timestamp":...}
```

Absent fields are `null`. Each injected fault is one line `{"fault":"<kind>",...}`, where the kind is `latency`, `internal_error`, `drop`, `tier_shift` or `duplicate`. A tier-shift revert carries `"revert":true`. A close is logged as `{"type":"close",...,"code":...,"reason":...}` in both directions. A resend after a reconnect carries `"replayed":true`. Timestamps are epoch milliseconds.

To correlate a candidate's behaviour with the server's decisions, match the `reqId` on each `in` line with the `out` lines and any `fault` line that shares it.

## Determinism

With the same seed, the same fixture and the same sequence of client frames and socket events, the server produces byte-identical results and injected faults. A test checks this with an injected clock. With the real clock, outcomes and faults are still identical; only the wall-clock fields (`timestamp`, `createdAt`, `expiresAt`) and the relative timing of events differ.

## Project layout

- `src/`: protocol types, PRNG, clock, config, faults, engine, log, server and the entry point (`main.ts`).
- `client/index.html`: unchanged original technical panel, served by the mock at `/`.
- `client/model/`, `client/presenter/`, `client/composition.ts`: renderer-independent MVP.
- `client/view/`, `client/assets/`: concrete PixiJS View, controls, themes and textures.
- `client/adapters/`, `client/runtime/`: mock protocol/connection and bounded recovery.
- `client/game/`: separate browser entry and responsive styles.
- `client/test/`: isolated client tests; `client/integration/`: real-server tests.
- `test/`: `node:test` suites.
- `fixtures/default.json`: default fixture.
- `scripts/`: candidate seed generator (`seed.ts`) and scripted demo (`demo.ts`).
- `CHANGELOG.md`: release notes.
