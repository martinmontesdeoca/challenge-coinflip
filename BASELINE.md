# Starter baseline

Date: 2026-12-04. This records implementation and validation checkpoints.

## Current status

- The client uses the local Vite WebSocket proxy and supplied mock for quotes,
  results, applied multipliers, payouts and balances. The Presenter projects the
  live estimate from a current quote. The Model owns round identity and recovery.
- The current View counts confirmed Payout and Balance together on eligible wins,
  fits the full coin toss, and keeps result rows and controls in place. Settings
  groups Sound and Theme. The updated Jade artwork loads in the main coin and
  the side picker.
- The release passed 100 tests (37 isolated client, 13 client integration and
  50 supplied mock), four TypeScript checks and the Vite build.
- The Netlify release reached first eligible Flip in 2.73 s on the Moto G(60)s
  on the first navigation. One of six reloads met the three-second target.
  All six local baseline reloads met it. [PERFORMANCE.md](PERFORMANCE.md)
  records the build, profile and transfer for each series.
- The candidate confirmed that audio worked on their phone during manual play.

## Source and environment

- Upstream: https://github.com/Drafteame/challenge-coinflip
- Original commit: `7a901e93481f809440b2bf6174bb1ad04c0fa0ab`.
- Checkout is separate from the existing HTML5 demo and retains upstream history.
- Runtime used: Node `24.22.3`, from the bundled desktop dependencies.
- Initial setup used pnpm `11.25.0`. The MVP and View checks use the declared
  pnpm `12.9.0`, invoked with Node 24.22.3. New renderer/build dependencies are
  recorded in the lockfile; the original direct-package versions are retained.
- Global Node was `18.20.4` and was not used to execute the mock.
- Installation: `pnpm install --frozen-lockfile --ignore-scripts --fetch-retries=0`.
  The first attempt hit a certificate-chain error. Using Node's
  `--use-system-ca` resolved it while preserving TLS verification. No dependency
  lifecycle scripts were executed and no global tooling settings were changed.
- The tracked lockfile contains two YAML documents: package-manager dependencies
  followed by application dependencies. Reading only its first document gives an
  incomplete view. The installed direct-package versions read during this review
  match the application lock entries: `ws@8.22.1`, `typescript@5.9.3`,
  `@types/node@24.19.2` and `@types/ws@8.18.2`. This version inspection is not a
  fresh install. The later View checkpoint additionally passed
  `pnpm install --frozen-lockfile --ignore-scripts` using pnpm 12.9.0.

## Executed checks against the unchanged mock

The commands below ran during initial setup on 2026-12-04. The later
documentation review checked source, installed package metadata and Git state;
it did not rerun the application tests or the demo.

| Command | Observed result |
| --- | --- |
| `pnpm test` | 50 passed, 0 failed, 0 skipped |
| `pnpm run typecheck` | Passed, exit 0 |
| `pnpm run demo` | `DEMO OK`, exit 0; connects, quotes, places, drops, resumes and acknowledges |

These checks validate the supplied mock baseline, not a candidate game client,
phone usability, rendering performance or production security.

## Findings relevant to the client

- Quotes expire after 30 seconds; replacing a quote for the same bet invalidates
  the previous quote ID. A pushed tier change keeps the quote ID/expiry but can
  alter the multiplier applied to a later round.
- Bets are whole units from 1 through 5000 in this mock. The server stores cents
  internally, deducts on placement and credits the returned payout on acknowledgment.
- `reqId` correlates replies. The server does not cache/deduplicate commands by
  `reqId`; never assume retransmission is safe merely because an ID is reused.
- A second acknowledgment returns `INTERNAL` rather than a second credit. This
  prevents double payment but is not a success-shaped idempotent acknowledgment.
- `welcome` contains the authoritative balance and open round. Replayed replies
  and duplicates must not repeat client presentation or acknowledgment.
- Replay is bounded to the latest 50 recorded replies and selected using the
  server's `writtenSeq`. `write()` advances that marker after a successful socket
  send callback; this is not an application-level receipt acknowledgment. Do not
  assume every reply unseen by the browser will necessarily be replayed.
- `openRound: null` identifies the absence of an open round in that snapshot; it
  does not by itself reconstruct an unseen past result or prove a bet failed.
  If `welcome.resumed` is false, the mock created a fresh session, so do not
  present its balance as proof that a previous session was recovered.
- Sessions expire 30 minutes after disconnection and live in server memory.
  A server restart does not preserve the session. Recovery cannot promise more
  durability than the supplied server provides.
- Replaced tabs must stop reconnecting automatically to avoid taking over the
  newer socket repeatedly.
- Source protocol adds `INSUFFICIENT_BALANCE`, `welcome.resumed` and
  `Round.createdAt` to details in the brief. It does not define the optional
  `streak` object shown there. No streak client has been implemented; supporting
  it would require an agreed contract and scope decision.

Source references for these findings: `src/engine.ts` (`welcome`, `handleQuote`,
`handlePlace`, `handleAck`, `quoteChangedPushes`) and `src/server.ts` (`expired`,
`write`, `enqueueReply`, `enqueueReplay`, `doHello`). These are source-inspection
findings; edge cases not covered by the original tests need client tests.

## Project-specific constraints and repository ownership

These facts and constraints belong in project documentation. `AGENTS.md`
defines the user's working preferences independently of the company and game.

- Preserve the supplied mock source, fixtures and tests unless the candidate
  explicitly authorizes a change. The client must never decide or randomize an
  outcome, multiplier, payout or balance; it presents authoritative server data.
- The budget is at most 12 hours of work, with a delivery window of at most three
  days. The declared start, unknown earlier durations and unconfirmed exact
  deadline are recorded in `TIME_LOG.md`.
- Keep one WebSocket per player; handle duplicate/replayed replies, quote changes,
  heartbeat, bounded recovery and session replacement. Do not retry economic
  commands without a verified guarantee. Animation skipping cannot change a
  result or acknowledge it twice.
- Use safe integer minor units for local money formatting/interpolation while
  preserving the wire contract. A potential-win preview uses the server quote
  and does not authorize a payout. Do not hardcode fixture tiers into the client.
- The candidate explicitly requires leaving the original repository's contents,
  branches, settings, issues and pull requests untouched. All authorized remote
  writes for this work belong to the candidate's fork.
- origin fetch/push: https://github.com/martinmontesdeoca/challenge-coinflip.git
- upstream fetch: https://github.com/Drafteame/challenge-coinflip.git
- upstream push: `DISABLED` in local configuration; `remote.pushDefault=origin`.

## Manual browser smoke check — 2026-12-04

The unchanged mock was launched with Node 24.22.3 (`node src/main.ts`), default
fixture and faults enabled, and its original technical test panel was opened at
http://127.0.0.1:8080/. At that setup checkpoint the server was left running locally;
this URL requires that process to remain running and is not a deployed public app.

Observed using the panel's controls: connect → hello/welcome (balance 1000) →
get_quote (bet 10, multiplier 1.95) → place_round (pick heads, result heads,
payout 19.5, debited balance 990) → ack_round (confirmed balance 1009.5).
The quote and round IDs were copied from the actual responses, not fabricated.

This is one successful browser protocol check with fictitious credits. It does
not validate the new MVP foundation, a concrete game View, phone layout, performance,
audio or fault/recovery behavior. Automated setup results above are separate.
The existing panel requires manual quote/round ID entry and has no animated coin.

## Historical MVP foundation checks — 2026-12-04

| Command | Observed result |
| --- | --- |
| `pnpm run typecheck` | Passed: unchanged supplied project type check |
| `pnpm run typecheck:client` | Passed: strict client check and separate Node-only test check |
| `pnpm run test:client` | 8 isolated tests passed, 0 failed |

Checks cover disconnected state, selection and bet limits, Turbo isolation,
inactive commands without an adapter, construction without automatic connection,
operation invalidation and ownership/disposal. The Node-only configuration has
no DOM library. No renderer, browser-game check, network simulation or round-flow
test was run. The supplied mock's historical 50-test result above is separate.

## Historical PixiJS View checks — 2026-12-04

| Command | Observed result |
| --- | --- |
| `pnpm install --frozen-lockfile --ignore-scripts` | Passed with pnpm 12.9.0 |
| `pnpm run typecheck` | Passed for the unchanged supplied project |
| `pnpm run typecheck:client` | Passed browser-facing and Node-only isolated test checks |
| `pnpm run test:client` | 12 isolated tests passed, 0 failed |
| `pnpm run build:client` | Passed; static output in dist/client |
| `pnpm audit --json` | Exit 1: one high advisory in existing ws@8.22.1 |

The four added tests cover two theme manifests/rejection cases and pure
presentation interpolation/cancellation. They do not place or settle rounds.

The production View was served locally for browser verification and that preview
process was stopped afterwards. Observed: successful critical asset load;
Solar/Jade switching in the same scene; side selection by keyboard; Turbo
preference; valid bet edits; zero rejected with the last accepted 25 restored;
entering 10 cleared feedback. Play remained disabled and economic data absent.
No console warnings/errors were observed.

Emulated checks: 390×844 portrait showed the entire screen with page dimensions
390×844, without scrolling. Desktop 1280×900 used two columns and vertical page
scroll; landscape 844×390 also used two columns and vertical scrolling. Neither
showed horizontal overflow. These are browser viewport checks, not real phones.

Build output reports main JS at 295.96 kB / 91.93 kB gzip, plus separate renderer
and utility chunks. This is emitted-file size, not measured initial transfer or
a verified three-second startup under the challenge network profile. There is
no comparative DOM/CSS performance result or integrated round-flow result.

Dependency review found the starter's unchanged ws@8.22.1 affected by
[GHSA-37g9-w4hg-h9qr](https://github.com/websockets/ws/security/advisories/GHSA-37g9-w4hg-h9qr)
(memory exhaustion through automatic pong responses); the maintainer lists
8.23.0 as the patched 8.x release. No server dependency fix was mixed into this
View change. The browser bundle does not import ws and creates no mock socket.
The audit finding remains real; the overall dependency audit is not clean.

## Mock integration checks — 2026-12-04

| Command | Observed result |
| --- | --- |
| `pnpm run typecheck:client` | Passed: client, Node tests and Vite tool configuration |
| `pnpm run typecheck` | Passed for the supplied project |
| `pnpm run test:client` | 16 isolated tests passed, 0 failed |
| `pnpm run test:integration` | 10 real-server integration tests passed, 0 failed |
| `pnpm run build:client` | Passed; output in dist/client |

The integration harness starts the unchanged supplied server in child processes,
using validated fixture options and its ManualClock. Client scheduling is also
controlled. Tests wait on actual socket/IPC/state events; no game-time sleeps or
browser-accessible result forcing are used.

Covered cases: duplicate replies plus repeated commands settle once; disconnect
during presentation resumes the same open round; obsolete completion is ignored;
a lost ack response reconciles the confirmed balance without another ack; a
placement timeout recovers debit/open round without another placement; quote
expiry refreshes only the quote; replacement stops reconnect competition;
heartbeat ping/pong; quote_changed preserves quote identity/expiry; the applied
multiplier is shown even after a missed push; a fresh Model restores an open
round's bet/pick. Several assertions share one case, giving ten tests.

A regression for a fresh Model resuming 25/Tails first failed with 10/Heads.
Model.present now restores selection from the confirmed round; the case and
full integration suite pass.

The production build was exercised in the real PixiJS browser View through the
local proxy. One observed flow showed balance 1000, bet 10/Heads, quote 1.95,
server result Tails/payout 0, then balance 990 and losses 1 after acknowledgment.
After the correction, reload during a 25/Tails round showed the recovered
selection 25/Tails and server-debited balance 975. Browser checks are smoke
evidence; exact command/count assertions come from isolated integration cases.

No mock messages, player/session identifiers or full response payloads are
published here. Identifiers are persisted only for the unauthenticated demo:
browser-profile player ID in localStorage, per-tab session ID in sessionStorage.
No balance or result is persisted as financial authority. Current Model counters
do not reconstruct unavailable historical totals.

The final build reports main JS 307.75 kB / 95.36 kB gzip plus separate chunks.
These are emitted-file sizes, not measured startup transfer/time. No real-device,
audio, prolonged-session or challenge-network performance result is claimed.
The existing ws@8.22.1 advisory recorded above remains; no dependency change or
server-side fix is included in this client integration.

## Live potential win and INTERNAL checks — 2026-12-04

| Executed check | Observed result |
| --- | --- |
| `node --test --test-name-pattern=INTERNAL client/integration/connection.test.ts` | Dedicated real-server rejection/recovery case passed before potential-win implementation |
| `node --test "client/test/**/*.test.ts" "client/integration/**/*.test.ts"` | 31 passed: 19 isolated + 12 real-server integration; 0 failed |
| `node node_modules/typescript/bin/tsc -p <config> --noEmit` | Passed for tsconfig.client.json, tsconfig.client-tests.json, tsconfig.tools.json and tsconfig.json |
| Vite production build, same entry/config with a separate QA output directory | Passed; preserves the existing user preview build |

New checks cover unsupported multiplier precision/unsafe totals, matching/current
quotes, quote latency, invalid selection/restoration, quote pushes and recovery.
The estimate is absent during requesting/presentation; applied round values remain
server-owned. An INTERNAL failure retains confirmed balance and zero presentations/
counts, then recovers the session with one place and zero ack commands in total.
The original server source, fixtures and tests were not changed for these cases;
only the client test harness enables the existing fault in its child process.

Browser functional check: separate QA page, available viewport 494x893. Observed
10 credits / 1.95x -> estimate19.50; editing25 / 1.90x ->47.50; invalid0 -> absent
estimate and disabled Flip; blur -> accepted25, cleared invalid feedback,47.50 and
eligible Flip. No browser round was placed by this check, and no console warnings/
errors were observed. Document width and scrollWidth were both494 (no horizontal
overflow); page/viewport height were both893 at that observation. This does not
repeat the historical exact 390x844/landscape checks or establish real-phone behavior.

Main JS build output is308.38kB /95.53kB gzip plus chunks. This is emitted-file size,
not complete first-load transfer or a performance measurement. PERFORMANCE.md and
network/device profiling remain for the final step. The temporary QA page/server
were closed; the user's existing preview4173 and mock8080 remain running unchanged.

## Audio checks and phone connection — 2026-12-04

- Combined `node --test "client/test/**/*.test.ts" "client/integration/**/*.test.ts"`:
  38 passed, 0 failed (26 isolated / 12 real-server integration).
- Seven new audio tests cover gesture lock/single pending cue, landing/win after
  normal cleanup, duplicate/stale identities, mute/background without blocking
  completion, playback/activation failure and disposal during unlock/profile ownership.
- All four TypeScript configurations passed. After adding startup marks/audio-state
  observability, the browser-client type check and separate production build passed.
- Current main-JS build metadata: 314.39 kB / 97.34 kB gzip plus chunks. These numbers
  are not measured first-load transfer or a phone performance result.
- Connected physical phone: Moto G(60)s, Android 12 / API31, Chrome 158.0.8127.94,
  physical screen1080x2460. USB reverse exposes only the local QA preview; it does
  not represent a public deployment or a mobile carrier connection.
- Chrome remote inspection confirms game loaded/ready with audio initially locked.
  The candidate reports testing the game on the phone and that it works well.
  This does not separately confirm hearing each cue or quantify performance.

The build emits `coinflip:view-ready` and `coinflip:first-playable` marks and a
`coinflip:startup` measure from navigation start until the first eligible Flip
(server session and matching quote ready). These markers change no game state.
A subscription owned by page lifetime records the readiness condition once.

For the measurement step: target this phone's DevTools, disable HTTP cache, use
1600 kbit/s down /750 kbit/s up /150ms latency and no additional CPU emulation.
Record repeated reloads with build/profile/cache conditions, actual startup measure
and full first-load transfer, including chunks and document. For animation traces,
disable screencasting because it adds overhead, then record normal/Turbo rounds.
Preserve the raw trace/HAR locally and publish only reviewed, sanitized results;
do not include player/session IDs, full WebSocket messages or unrelated phone tabs.
That paragraph records the planned protocol before capture. The actual loading
results follow; no raw trace/HAR export is claimed as an attached artifact.

## Physical-phone loading measurements — 2026-12-04

Production audio/instrumentation build, entry index-Ckwyx72m.js, based on f7c611b
with uncommitted audio changes. Same Moto G(60)s / Android12 / Chrome158.0.8127.94;
USB reverse to local preview and unchanged mock with faults enabled. Three reload
captures used cache disabled, 1600 kbit/s down /750 kbit/s up /150ms latency,
no CPU emulation, screencast/screenshot capture/memory sampling off. The browser
process, demo identity/session and OS/GPU caches were not reset between reloads.

| Capture | View-ready mark as displayed | First eligible Flip |
| --- | ---: | ---: |
| 1 | 2,731.9 ms | 2.96 s |
| 2 | 2,644.4 ms | 4.88 s |
| 3 | 2,609.1 ms | 2.84 s |

Startup values were read from coinflip:startup Duration in the actual phone's
Performance panel. The table preserves the View mark timestamps directly. Later
inspection showed mixed time origins in the mark and measure Timestamp fields,
so the previous subtraction was removed. See PERFORMANCE.md.
Median first eligibility2.96s, max4.88s;2/3 below3s. The target is not consistently
met. Additional post-View waiting in the slow run was not causally correlated
with a server fault. No new runtime optimization or measured speedup is claimed.

The latest reload's Network HTTP filter reports11requests,163186B transferred,
537590B decoded resources, including HTML/CSS and all9JavaScript files. The
unfiltered23entries/167424B include inline-data bookkeeping; do not double-count
embedded SVGs. DOMContentLoaded1.08s/load1.16s are not play-eligibility times.
PERFORMANCE.md records the complete conditions, interpretation and remaining
frame-time/memory/device work. Loading evidence does not prove gameplay FPS,
per-cue audibility or broad mobile compatibility. No application tests were
rerun for this documentation-only measurement update.

## Parallel startup and mobile phase timing — 2026-12-04

- Combined client test run: 39 passed, 0 failed (26 isolated and 13 real-server).
  The new regression attaches the View after the quote arrives and verifies the
  first render. The resume regression attaches the View after the Model receives
  an open round and verifies one presentation and one acknowledgment.
- Four strict TypeScript configurations and Vite production build passed.
  Parallel entry: index-bpNxndxj.js, emitted 314.96 kB / 97.54 kB gzip, plus chunks.
- Physical Moto G(60)s, HTTP cache disabled, 1600/750 kbit/s and 150 ms latency,
  unchanged mock with faults enabled. Completed three parallel reloads:
  first eligible Flip 3.23 / 2.63 / 3.37 s. The first-playable mark timestamps
  were 3,229.1 / 2,627.1 / 3,374.1 ms. PERFORMANCE.md contains all phase marks.
- The traces show overlap. The first reload spent 2,036.0 ms from socket open
  to validated session; the third spent 2,046.2 ms from session to quote.
  The second finished quoting before graphics were ready. The exact causes of
  the long waits were not matched to server events.
- Network `scheme:http` on reloads 2 and 3 showed 11 requests, 163,356 B
  transferred and 538,158 B decoded in both. This is 170 B more than the serial
  baseline. The serial and parallel series used separate preview origins.
- Parallel median 3.23 s and maximum 3.37 s. One out of three met the 3 s target.
  These observations do not establish the effect of the change on latency under
  controlled faults. Application checks above belong to the unchanged build.

## Light entry build and isolated mock setup — 2026-12-04

- Dynamic View import starts after Model.connect() and checks cancellation before
  initializing the scene. The attached View and valid Model state still delimit
  first-playable timing.
- Combined client suite passed 39/39 (26 isolated / 13 real-server). All four
  TypeScript configurations and the Vite production build passed.
- Vite entry index-BFLsx3Bw.js 29.20 kB / 9.24 kB gzip, with View chunk
  pixi-coin-flip-view-y6t0-4rH.js 285.81 kB / 88.60 kB gzip plus renderer chunks.
  The 314.96 kB / 97.54 kB previous entry is build metadata for the prior variant.
- Both isolated previews served the same production build and used the supplied
  mock with the default fixture and seed, with injection separately disabled and
  enabled. Same physical Moto G(60)s and 1600/750 kbit/s, 150 ms profile.
- Six cache-disabled reloads with 12 HTTP 200 responses each. A prior recording
  with 304 responses and the initial warm-up navigations were excluded.
- First eligible Flip with faults off: 2.84 / 2.74 / 2.86 s (median 2.84 s).
  With faults on: 2.74 / 2.77 / 2.79 s (median 2.77 s).
- Connect began at 457.7–488.1 ms. On the first measured fault-on reload, a
  matching server log showed 2,000 ms injected on get_quote, with a 2,012 ms
  request-to-send interval. The View arrived 8.0 ms before the quote.
- Each reload transferred 164,138 B and loaded 538,314 B of decoded HTTP
  resources. Both totals include the dynamic View and renderer chunks.
  PERFORMANCE.md has the full phase table and conditions. No runtime files
  changed during this measurement pass.

## Desktop controls, full round and load timing — 2026-12-04

Same light-entry production build in the Chromium 158 in-app browser on Windows
11 Pro / Ryzen 7 3700X. Tests used a same-origin measurement iframe with a
1280 × 900 viewport, DPR 1, no network/CPU throttling and an isolated supplied
mock with fault injection disabled.

- The desktop document had client and scroll widths of 1,265 CSS px. Its
  document height was 1,054 CSS px in the 900 px viewport, so some content
  required vertical scrolling. Flip fit within the first viewport.
- A value of 0 disabled Flip and hid the estimated payout. Entering 25
  restored a valid quote and 47.50 estimate. Tails selected by keyboard and
  the Jade theme rendered. Turbo toggled on and off. Sound toggled off and
  on, and the audio state reached ready. Audible cues were not monitored.
- One normal-speed round launched by Enter. During presentation the balance
  showed 975.00 and both Flip and bet were disabled. Tails landed at 1.90×,
  payout 47.50, balance 1,022.50, one win and zero losses. Flip re-enabled.
  The mock log showed exactly one place_round and one ack_round, with round
  and acked replies respectively.
- Two full HTTP loads measured 488.5 / 211.3 ms to first eligible Flip
  and 163,360 B via Resource Timing. Two alternate reloads with evidence of
  HTML reuse/revalidation took 185.7 / 355.6 ms and transferred 161,793 B.
  Full details, including DOM/load phases, are in PERFORMANCE.md.
- Flip to presentation took 23.8 ms, presentation 1,592.8 ms and Flip to
  settled 1,621.8 ms. The 119 rAF intervals had a median of 13.3 ms and p95
  of 13.5 ms. These are browser callbacks for one normal round.
- The browser reported a single unsourced MutationObserver error during the
  diagnostics. The controls, observed round and performance capture
  completed. No application-source attribution or clean-console claim.

## Payout count-up — 2026-12-04

- Client suite passed 44/44 (31 isolated / 13 real-server). Five new tests
  check monotonic exact completion, loss/Turbo, changing Turbo mid-count,
  cancellation/disposal and finishing for visibility or reduced motion.
  The real-server integration case checks that the counting identity is absent
  before acknowledgment, then matches the settled round and exact payout.
- All four TypeScript configurations and the production build passed.
  Main entry index-DwXl3TIc.js, emitted 30.74 kB / 9.67 kB gzip plus chunks.
- Chromium desktop at 1280 × 900, same production build in a local test frame,
  isolated original mock with faults disabled. Five 25-credit Heads bets.
  The server log recorded five place commands, five acknowledgments and one
  corresponding result and settlement reply per round.
- Normal victory: Heads at 1.90×, payout 47.50, balance 1,000.00 → 1,022.50.
  At settlement the visible count started at 0.00 and reached 47.50 in 484.2 ms,
  with 15 distinct displayed amounts (including both endpoints).
- Normal defeat: Tails, payout 0.00 with one displayed amount, balance
  1,022.50 → 997.50. Two Turbo defeats also displayed 0.00 immediately.
- Turbo victory: Heads at 1.90× showed 47.50 immediately at settlement as the
  only observed amount, with balance 947.50 → 970.00. Settlement occurred
  471.2 ms after Flip during this local round.
- These are round/payout observations. The phone load measurements still
  describe the build before this change.

## Payout and Balance count together — 2026-12-04

- Following candidate review, replaced the payout-only counter with one timer
  for both displays. Balance interpolates between the last displayed confirmed
  amount and the newly confirmed balance. Debit, loss, a missing starting
  balance, a lower final balance, Turbo and reduced motion display the confirmed
  balance immediately.
- Four desktop rounds, same 25-credit Heads selection against an isolated
  supplied mock. The server log confirmed four place and four ack commands.
  Normal loss displayed Payout 0.00 and Balance 975.00 in one step.
  Normal win displayed 15 synchronized steps over 479.6 ms, starting from
  Payout 0.00 and Balance 950.00 and ending at 47.50 and 997.50.
  Turbo loss showed 0.00 and 972.50 immediately. Turbo win showed 47.50 and
  995.00 immediately. The result and confirmed balance came from the server.
- 46 tests passed (33 isolated / 13 real-server) with four type checks and
  the production build. The local payout preview was refreshed to this build.

## Stable round layout, selectable coin faces and win pulse — 2026-12-04

- Reproduced the original 33 CSS pixel upward shift when starting a second
  round in a 390 × 844 portrait viewport. The result row was removed while
  unsettled and returned on settlement.
- In the revised production build, observed zero movement in the measured
  scene, result row, bet, Flip and footer bounds from waiting for the result
  through settlement and the count-up. Checked 390 × 844 portrait (including
  a consecutive round), 844 × 390 landscape and 1280 × 900 desktop. No
  horizontal overflow in those checks. Landscape still uses vertical scroll.
- Verified both images load, depict different faces, and both change together
  when selecting Jade after Solar. Keyboard selection still sets Tails.
  The selection faces share one bordered panel with a highlighted choice.
  Both loaded at 42 × 42 CSS pixels in portrait and 52 × 52 in desktop.
  At 390 × 844, Flip and the result row stayed fixed through settlement.
- The new 360 ms visual pulse ran on an observed normal win and cleared.
  It was absent for an observed defeat and a Turbo win. The result row stayed
  fixed throughout. No newly measured FPS or physical-phone loading figures.
- All 46 client tests, four TypeScript configurations and the production build
  passed. Served the updated artifact through the existing local preview.

## Roomier game layout (2026-12-04)

- Visually checked the two-panel layout at 390 x 844 portrait and 1280 x 900
  desktop. The result stays with the coin. The controls panel separates the
  balance, side selection, stake with live estimate, and Flip action.
- Ran one complete round per viewport at 390 x 844 portrait, 844 x 390
  landscape and 1280 x 900 desktop in Chromium against an isolated supplied
  mock. Selected Tails with Space and activated Flip with Enter. Applied,
  Payout, the controls panel and Flip kept their measured bounds from Ready
  through Settled. Checked that none of these viewports overflowed
  horizontally. The landscape layout uses vertical scrolling.
- All 46 client tests, four TypeScript configurations and the production
  build passed.

## Coin clipping and Jade art (2026-12-04)

### Toss bounds

- The scene sizes and centers the artwork for the full trajectory within the
  existing canvas. The same transform accommodates the win pulse.
- The regression samples the toss and checks the full pulse at three canvas
  sizes using a shipped coin and the largest allowed theme diameter. In
  Chromium portrait (390 x 844), a frame captured near the highest point
  showed the whole Jade coin. One portrait round and one desktop round
  (1280 x 900) with the supplied mock kept the scene, Applied, Payout,
  controls and Flip bounds constant through settlement.
- All 47 client tests, four TypeScript configurations and the production build
  passed.

### Theme artwork

- Switched between Solar and Jade in the same running View. Observed the
  mountain and lotus in the side picker and each face on the main coin.
  After a round ended on Tails, switching from Solar to Jade showed the
  lotus and preserved the Tails result. The two Jade SVGs retain 256 x 256
  source dimensions and their existing manifest references.

## Settings menu (2026-12-04)

- Opened Settings with Enter and Space at 390 x 844 in Chromium. Tab moved
  to the Sound toggle. Switched to Jade and confirmed both side textures
  loaded. Escape returned focus to Settings. Clicking outside closed it.
- Menu opening kept the scene, result row and Flip bounds fixed and caused
  no horizontal overflow. After selecting Jade and muting, a Turbo round
  against the supplied mock settled with the measured layout fixed.
- In desktop Chromium, opened Settings by click and toggled Sound off and
  on by clicking its label. This check covered the toggle state.
- All 47 client tests, four TypeScript configurations and the production
  build passed.

## Local presentation build loading on the physical phone (2026-12-04)

- Repeated three reloads per mock fault setting on the Moto G(60)s, Android 12,
  Chrome 158.0.8127.94. Used the original 1,600 / 750 kbit/s and 150 ms profile.
  CDP captured each navigation with cache disabled, no CPU throttling and the
  local production preview visible on the phone.
- First eligible Flip ranged from 1,930.8 to 2,063.6 ms. The load event ranged
  from 452.6 to 505.3 ms. Every timed startup loaded the View and received a
  quote before Flip was enabled. The mock reported zero injected delays on
  welcome or the first quote in both series.
- The app transferred 166,132 B across 12 HTTP 200 responses each time. The
  browser favicon request added 157 B. [PERFORMANCE.md](PERFORMANCE.md)
  contains the six rows and build references.

## Netlify draft

- Updated the fork from `ws` 8.22.1 to 8.23.0. The pnpm dependency audit
  reported zero advisories. All 97 tests passed (47 client and 50 supplied
  mock tests), plus four TypeScript configurations and the Vite build.
- Netlify Dev and the public draft both served the built HTML, entry script
  and stylesheet. WebSocket checks used demo credits to quote, place a
  round, reconnect with the open round, acknowledge and verify settlement.
- In external Chrome the hosted game enabled Flip and completed a round.
  The server returned zero payout and a new balance of 990.00 after a
  10-credit loss. Audio audibility and physical-phone loading were separate
  checks and were not measured on this deploy.
- [Public Netlify draft](https://6b134c3d3abed9f895b99ebf--coinflip-challenge-montesdeoca.netlify.app/).

## Expanded audio with both themes — 2026-12-04

- A local production build in desktop Chrome with the supplied mock verified
  first-gesture activation, control feedback, muting and replacing Solar's
  loop with Jade's. Web Audio events showed four spin accents per checked
  round and balance ticks during a normal-speed win.
- A normal win, a loss and a Turbo win reached the confirmed balance. The
  normal win produced count ticks; the loss and Turbo win did not.
- The full suite passed 100 tests, four TypeScript checks and the Vite build.
  Chrome automation observed playback events. In a follow-up manual check, the
  candidate confirmed audible playback on their phone.

## Public Netlify production build — 2026-12-04

- Production served the HTML, entry, CSS and updated PixiJS View chunk.
  The View file matched the local build byte for byte.
- WSS passed quote, server result, reconnect with an open round,
  acknowledgment and confirmed balance. In external Chrome, a 10-credit
  win displayed 19.50 payout and 1,009.50 balance, then re-enabled Flip.
- The release passed 100 tests, four type checks and the Vite build.
  pnpm audit reported zero advisories for the release lockfile.
- [Play Coin Flip on Netlify](https://coinflip-challenge-montesdeoca.netlify.app/).

## Netlify startup on the physical phone — 2026-12-04

- On the Moto G(60)s, Chrome 158.0.8127.94 loaded the public build with cache
  disabled and the 1,600 / 750 kbit/s, 150 ms profile. The first navigation
  enabled Flip in 2,725.6 ms. Six reloads ranged from 2,987.2 to 3,879.0 ms,
  with a 3,042.3 ms median.
- First navigation transferred 157,748 B across 12 app responses and 172,963 B
  including the favicon. Production logs confirmed a 2,000 ms mock delay on
  quote in reload 1 and on welcome in reload 2. [PERFORMANCE.md](PERFORMANCE.md)
  holds the browser milestones, transfer totals and measurement conditions.
