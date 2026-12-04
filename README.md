# Coin Flip client and supplied mock server

## Client — MVP with a PixiJS View

The browser client uses Model–View–Presenter and PixiJS 8.23.0. This checkpoint
shows the concrete View in a disconnected state: no GamePort or mock connection
is supplied, no rounds are simulated, and play is disabled. Balance, quote and
result remain absent. You can edit selection/Turbo preferences and switch the
Solar/Jade coin art. The original technical panel is still client/index.html.

With Node 24–26 and the declared pnpm 12.9.0:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run dev:client
```

Open http://127.0.0.1:5173/. This starts only the client View, not the mock.
Vite 8.4.1 provides serving/building; tsc checks types independently.

```sh
pnpm run typecheck:client
pnpm run test:client
pnpm run build:client
```

The build is written to dist/client. After building, `pnpm run preview:client`
serves it at http://127.0.0.1:4173/. No public deployment is included.

Twelve isolated tests cover MVP contracts, theme validation and presentation
math. Browser checks cover the disconnected controls and emulated responsive
layouts; round-flow testing waits for the mock integration change. No
three-second loading, comparative speed or real-phone result is claimed.

Project-local `pnpm-workspace.yaml` selects the hoisted dependency layout so
Windows does not require per-package symlink privileges. This is a package-manager
setting, not a multi-package application architecture. See
[pnpm settings](https://pnpm.io/settings).

See ARCHITECTURE.md, DECISIONS.md, AI_LOG.md and client/assets/README.md for the
current boundaries, renderer trade-off, validation and texture/theme contract.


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
- `client/game/`: separate browser entry and responsive styles.
- `client/test/`: isolated client tests.
- `test/`: `node:test` suites.
- `fixtures/default.json`: default fixture.
- `scripts/`: candidate seed generator (`seed.ts`) and scripted demo (`demo.ts`).
- `CHANGELOG.md`: release notes.
