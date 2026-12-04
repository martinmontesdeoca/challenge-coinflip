# AI usage log — MVP foundation checkpoint

Tool used: Codex. Date: 2026-12-04.

Selected interactions about the coin-flip demo's design, implementation and
validation. Requests are summarized. Model–View–Presenter foundations exist;
the concrete PixiJS View and mock connection are separate changes.

## 1. Server authority and recovery of uncertain rounds

**Request summary:** Review the challenge and supplied mock to understand the
client/server boundary before implementing the game.

**AI contribution:** Identified that quotes, outcomes, applied multipliers,
payouts and balances come from the server. Recommended reconciling authoritative
session state after an uncertain bet instead of treating request IDs as
idempotency keys.

**Disposition:** Kept the source-supported constraints. The Model now depends
on GamePort for semantic snapshots and commands. It has no payout formula,
outcome RNG, local refund or implicit placement retry. The network adapter has
not been implemented.

**Why:** The mock debits on placement, credits on acknowledgment and does not
deduplicate commands by request ID. Bounded replay does not guarantee receipt.
Recovery and settlement remain unverified until integration with the mock.

## 2. Candidate changes the rendering choice to PixiJS

**Request summary:** Implement MVP and record PixiJS as the chosen View technology,
justifying it through rendering control, growth, resources, game loop and
maintainability rather than unmeasured performance.

**AI contribution:** Initially proposed evaluating semantic DOM controls with a
CSS-transformed coin as a small starting point.

**Disposition:** Modified by the candidate. PixiJS is the selected scene renderer;
semantic DOM controls remain the approach for accessible critical actions.
The foundation depends only on CoinFlipView. The concrete renderer belongs to
a separate change and has not been added yet.

**Why:** Precise sprite/transformation/effect control, texture ownership and
reuse, elapsed-time animation and room for richer scenes fit HTML5 game
development. For this simple coin, optimized DOM/CSS could perform similarly.
The candidate explicitly rejected performance alone as sufficient justification;
no comparative benchmark or speed advantage is claimed.

## 3. Verify the supplied round lifecycle before building presentation

**Request summary:** Run the supplied demo and explain connection, quoting,
placement and acknowledgment.

**AI contribution/action:** During initial setup, executed the supplied mock's
tests, type check and scripted recovery demo. Later used its original browser
panel, with fault injection enabled, for one quote/place/ack flow.

**Disposition:** Retained as historical integration-baseline evidence in
BASELINE.md. The observed round started at 1000, quoted bet 10 at 1.95x, returned
heads with payout 19.5 and debited balance 990, then confirmed 1009.5 on ack.

**Why:** Those observations establish which data must come from the server.
They do not demonstrate an animated client or the newly written MVP foundation.

**Verification limits:** The setup run passed 50 supplied tests, the server type
check and its scripted demo. The supplied tests, scripted demo and browser round
were not rerun for this checkpoint. The original type check also passes now.
New round-flow testing waits for mock integration.

## 4. Implement the candidate's Model–View–Presenter direction

**Request summary:** Separate application logic, Presenter and View so graphics
and animations can be replaced. Implement MVP first, then the PixiJS View in a
separate change, and connect/test the round flow with the mock later.

**AI contribution:** Implemented a client application Model with discriminated
states and integer minor-unit amounts, an injected GamePort contract, a Presenter
that maps read-only View models and semantic intents, a passive View interface,
operation cancellation/versioning and an explicit composition/disposal root.
Presentation completion includes round and presentation identity.

**Disposition:** Implemented at the foundation level. The candidate's separation
of MVP, concrete rendering and integration is preserved. No WebSocket adapter,
offline outcome simulation or new browser game entry is included.

**Why:** Model/Presenter can be checked without a renderer or network. Turbo
stays a visual preference. The disconnected state exposes no invented quote,
balance or outcome and keeps economic commands inactive.

**Validation:** `pnpm run typecheck:client` passed browser and Node-only type
checks. `pnpm run test:client` passed eight isolated tests for disconnected
state, selection/limits, Turbo isolation, absent-adapter behavior, cancellation
and disposal. These are not round-flow, rendering, recovery or settlement tests.

## 5. Clear invalid-bet feedback when the last valid value is restored

**Review finding:** The initial selection guard returned immediately when the
entered amount matched the stored valid bet. After a rejected edit, that left
an invalid-bet notice visible even when the user restored the valid value.

**Change kept:** Clear only that notice when the same valid amount is restored,
while retaining the selected amount and avoiding an unnecessary quote request.
Added the boundary case to the isolated input test; it passes. This correction
concerns input feedback and does not exercise a round or connection.
