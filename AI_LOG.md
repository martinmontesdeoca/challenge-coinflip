# AI usage log — MVP and PixiJS View checkpoint

Tool used: Codex. Date: 2026-12-04.

Selected interactions about the coin-flip demo's design, implementation and
validation. Requests are summarized. Model–View–Presenter and its concrete
PixiJS View exist; there is no mock connection or offline round simulation.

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

## 2. Candidate chooses PixiJS instead of the AI's DOM/CSS recommendation

**AI recommendation:** Start with a small TypeScript client using semantic HTML
controls and a CSS-transformed coin. For one coin and a few controls, DOM/CSS was
the AI's recommended initial rendering approach.

**Candidate decision — recommendation changed:** The candidate chose PixiJS for
the game scene instead of the recommended DOM/CSS coin rendering. Semantic HTML
controls are retained for accessible interaction; the renderer stays behind
CoinFlipView.

**Candidate's reasons:**

- **Rendering:** Precise control over sprites, transformations, animations and
  visual effects.
- **Scalability:** A scene structure that can accommodate particles, effects,
  additional elements and the presentation of new mechanics without replacing
  the rendering architecture.
- **Resource management:** Explicit texture loading, reuse and disposal.
- **Game loop:** Time-based animation through a central ticker rather than
  counting frames.
- **Maintainability:** Keep game coordination separate from visuals through MVP,
  making compatible graphics and animation changes local to the View.
- **Technology fit:** Use a game-oriented toolset suited to professional HTML5
  game development.

**Tradeoff:** The candidate did not justify PixiJS solely through performance.
For this simple game, optimized DOM/CSS could perform similarly; no meaningful
speed advantage has been demonstrated. PixiJS adds dependency/download and
resource-management costs. New game rules still require application/server
changes; renderer extensibility does not provide those rules.

**Implementation status:** The concrete PixiJS View is implemented as described
in entry 6. This decision does not claim a comparative benchmark or a connection
to the mock.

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

**Disposition at the MVP checkpoint:** Implemented at the foundation level. The candidate's separation
of MVP, concrete rendering and integration is preserved. At that checkpoint,
no WebSocket adapter, offline outcome simulation or browser game entry was included.
Entry 6 records the later concrete View and browser entry.

**Why:** Model/Presenter can be checked without a renderer or network. Turbo
stays a visual preference. The disconnected state exposes no invented quote,
balance or outcome and keeps economic commands inactive.

**MVP checkpoint validation:** `pnpm run typecheck:client` passed browser and
Node-only type checks. `pnpm run test:client` passed eight isolated tests for disconnected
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

## 6. Implement the passive PixiJS View without a mock connection

**Request summary:** Continue with a concrete PixiJS View after the MVP checkpoint,
keep the mock connection separate and wait for integration before testing rounds.

**AI contribution:** Implemented the View against the existing interface, with
semantic HTML controls, a Pixi scene/private ticker, elapsed-time motion helper,
loading/error handling, reduced-motion/visibility handling, texture ownership
and two validated visual themes. Added a separate Vite browser entry while
preserving the original technical panel and all Model/Presenter code.

**Disposition:** Implemented without a GamePort. The page stays disconnected,
shows absent balance/quote/result and keeps play disabled. It does not invent
server responses or run a local economic simulation.

**Why:** This makes renderer boundaries and compatible art substitution reviewable
before integrating transport. PixiJS was chosen for its rendering/resources/game
loop capabilities, not an assumed speed advantage over DOM/CSS.

**Review corrections:** Initial phone layout required excessive scrolling;
compacted the portrait controls and verified the complete disconnected screen at
390×844. The first input handler did not consistently synchronize the edited bet
during browser checks. Switched bet editing to input events, blocked invalid
drafts and restored the last valid amount on blur. A check confirmed that an
invalid zero restores the previously accepted 25, shows validation feedback and
leaves play disabled; entering 10 clears feedback.

**Validation:** The frozen install, client/original type checks and production
build passed. Twelve isolated tests passed: the original eight plus theme
validation/rejection and pure motion math. Browser checks covered both themes,
keyboard side selection, Turbo preference and valid/invalid bet edits; no console
warnings/errors were observed. Responsive checks used emulated 390×844, 1280×900
and 844×390 viewports, not real phones. These checks never placed or settled a
round and do not establish network recovery, audio or loading performance.
