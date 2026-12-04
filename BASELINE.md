# Starter baseline

Date: 2026-12-04. This is a local setup checkpoint, not a completed game.

## Status at this documentation review

- Separate checkout and candidate fork: prepared; remote details are listed below.
  The supplied mock, original browser client, fixtures, tests and package inputs
  still match the original commit. `.gitignore` has an intentional local-log rule.
- Candidate client: not implemented. Rendering choice and client recovery policy
  are proposals in `DECISIONS.md`, not completed features. The candidate proposed
  MVP for replaceable graphics/animation; its planned boundaries are documented
  in `ARCHITECTURE.md` without claiming implementation or renderer substitution.
- Git: pending changes are setup documentation, the curated `AI_LOG.md` draft and
  the local-log ignore rule. The debug record is local-only and not tracked. The
  index is empty; no new commit or push has been made. Every commit still requires
  explicit candidate authorization and review of the curated report.
- Follow-ups: verify installation with the requested package-manager version,
  settle the initial implementation choices, then build and test the client.

## Source and environment

- Upstream: https://github.com/Drafteame/challenge-coinflip
- Original commit: `7a901e93481f809440b2bf6174bb1ad04c0fa0ab`.
- Checkout is separate from the existing HTML5 demo and retains upstream history.
- Runtime used: Node `24.22.3`, from the bundled desktop dependencies.
- Available package manager used: pnpm `11.25.0`. The supplied `package.json`
  requests pnpm `12.9.0`; that field and the supplied lockfile were not changed.
  A clean install with the requested manager is still a reproducibility follow-up.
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
  fresh install with pnpm 12.9.0 and does not close that follow-up.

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
http://127.0.0.1:8080/. The server was left running locally after the check;
this URL requires that process to remain running and is not a deployed public app.

Observed using the panel's controls: connect → hello/welcome (balance 1000) →
get_quote (bet 10, multiplier 1.95) → place_round (pick heads, result heads,
payout 19.5, debited balance 990) → ack_round (confirmed balance 1009.5).
The quote and round IDs were copied from the actual responses, not fabricated.

This is one successful browser protocol check with fictitious credits. It does
not validate the candidate's yet-unimplemented game, phone layout, performance,
audio or fault/recovery behavior. Automated setup results above are separate.
The existing panel requires manual quote/round ID entry and has no animated coin.

## Next checkpoint

Record the rendering choice and implement the small quote → place → present →
acknowledge flow through the proposed MVP boundaries. Add recovery tests before
expanding visual polish. Fork creation and remote setup were subsequently
completed under explicit candidate authorization:
https://github.com/martinmontesdeoca/challenge-coinflip. `origin` points to that
fork; `upstream` reads the supplied repository and has its local push URL disabled.
Nothing has been pushed and no new commit has been created.
