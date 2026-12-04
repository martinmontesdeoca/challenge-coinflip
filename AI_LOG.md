# AI usage log — demo design draft

Tool used: Codex. Date: 2026-12-04.

Selected interactions about the coin-flip demo's design and validation. Requests
are summarized. The custom game client has not been implemented; proposals are
identified separately from source findings and completed verification.

## 1. Server authority and recovery of uncertain rounds

**Request summary:** Review the challenge and the supplied mock to understand
the client/server boundary before implementing the game.

**AI contribution:** Identified that quotes, outcomes, applied multipliers,
payouts and balances come from the server. Recommended recovering authoritative
session state after an uncertain bet instead of assuming a repeated `reqId`
makes a retry safe.

**Disposition:** Kept the source-supported constraints in the demo design.
The recovery policy is a proposal in `DECISIONS.md`, not implemented behavior.

**Why:** The mock does not deduplicate commands by request ID. It deducts on
placement and credits on acknowledgment. Replayed replies are bounded and track
socket writes rather than browser receipt. A missing reply cannot justify an
invented result, refund or additional bet.

## 2. Rendering options for a single animated coin

**Request summary:** Assess an implementation approach suited to the challenge's
scope, phone layout and three-second first-interaction target.

**AI contribution:** Proposed evaluating TypeScript with semantic DOM controls
and a CSS-transformed coin against PixiJS. Suggested separating transport,
application state and presentation so animation does not decide outcomes.

**Disposition:** Pending choice. No renderer was selected and no comparative
benchmark or coin-animation prototype has been completed.

**Why:** One coin and a small set of controls may not require a scene graph.
DOM/CSS could keep the rendering dependency cost low and provide accessible
controls, while PixiJS offers a game-oriented scene/effects toolchain. The
proposal needs actual animation, loading and mobile measurements; it is not a
claim that one option has already performed better.

## 3. Verify the supplied round lifecycle before building presentation

**Request summary:** Run the supplied demo and explain connection, quoting,
placement and acknowledgment.

**AI contribution/action:** Executed the supplied mock's tests, type check and
scripted recovery demo during setup. Later used its original browser panel with
fault injection enabled to complete one quote/place/ack flow.

**Disposition:** Used the supplied mock as the integration baseline and recorded
the observed lifecycle in `BASELINE.md`. The browser example started at 1000,
quoted bet 10 at 1.95x, returned heads with payout 19.5 and debited balance 990,
then confirmed balance 1009.5 on acknowledgment.

**Why:** These observations constrain the future presentation: display server
balances, use the multiplier actually applied to the round and separate result
playback from settlement. The existing technical panel demonstrates protocol
behavior; it is not the animated game client.

**Verification limits:** The original `pnpm test` passed 50 tests;
`pnpm run typecheck` and `pnpm run demo` also passed. Those setup results are
separate from the single browser round. Neither verifies a new client, phone
usability, audio, loading performance or complete client fault recovery.

## 4. Separate the demo through Model–View–Presenter

**Request summary:** The candidate proposed separating logic, Presenter and View
to make graphics and animations replaceable, then identified the pattern as MVP.

**AI contribution:** Refined the proposal into a client application Model for
state/transitions, a Presenter for View models and presentation sequencing, and
a passive View for controls, graphics and animations. Put socket mechanics behind
a Model port and kept the server as the authority for economic decisions.

**Disposition:** Candidate-proposed direction documented in `ARCHITECTURE.md`
and `DECISIONS.md`. The detailed contracts are proposals and no MVP client has
been implemented or renderer selected.

**Why:** A View contract can isolate DOM/CSS or PixiJS and visual assets from
round coordination. The proposed completion contract identifies the round and
presentation so the Model can ignore stale/duplicate callbacks. Turbo changes
visual timing without selecting a result or repeating settlement. Controlled
transport and a recording View will allow separate Model/Presenter tests; these
tests and actual View substitution remain to be implemented and verified.
