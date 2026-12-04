# Starter baseline

Date: 2026-12-04. This records setup, MVP, View and local mock integration.

## Current status — live potential win and mock error coverage

- The client now connects through MockGamePort/RpcSocket. The provided server
  source, fixtures, original tests/scripts and technical panel remain unchanged.
- Existing MVP and View checkpoints are commits `603f75f` and `bc0b5da` in the candidate
  fork. Integration adds no runtime dependency or lockfile change.
- Presenter and the View contract stay independent of transport. Model and
  composition add confirmed-session recovery and owned retry coordination.
- The browser explicitly connects through the local Vite WebSocket proxy.
  Server snapshots provide balance, quotes, rounds, applied multiplier and payout.
- Nineteen isolated tests and twelve integration cases against the actual server
  pass, as do client/Node/tool type checks, the supplied project type check and
  the production build. Prior setup/View/integration evidence below is historical.
- Potential win is a labeled display estimate from a current server quote; it
  cannot credit money or replace the round's actual payout. INTERNAL rejection
  now has a dedicated no-resend/recovery regression.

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
