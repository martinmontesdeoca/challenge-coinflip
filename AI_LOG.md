# AI usage log — MVP, PixiJS and mock integration

Tool used: Codex. Date: 2026-12-04.

Selected interactions about the coin-flip demo's design, implementation and
validation. Requests are summarized. Model–View–Presenter and its concrete
PixiJS View now connect to the supplied mock; there is no offline round simulation.

## 1. Server authority and recovery of uncertain rounds

**Request summary:** Review the challenge and supplied mock to understand the
client/server boundary before implementing the game.

**AI contribution:** Identified that quotes, outcomes, applied multipliers,
payouts and balances come from the server. Recommended reconciling authoritative
session state after an uncertain bet instead of treating request IDs as
idempotency keys.

**Disposition:** Kept the source-supported constraints. The Model now depends
on GamePort for semantic snapshots and commands. It has no payout formula,
outcome RNG, local refund or implicit placement retry. The network adapter is
now implemented; entry 7 describes the integration and its evidence.

**Why:** The mock debits on placement, credits on acknowledgment and does not
deduplicate commands by request ID. Bounded replay does not guarantee receipt.
Recovery and settlement are now exercised by the cases described in entry 7.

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
in entry 6. This rendering decision does not claim a comparative benchmark.
Separate mock integration evidence is described in entry 7.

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
Current client round-flow evidence is described separately in entry 7.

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

## 6. Implement the passive PixiJS View — historical View-only checkpoint

**Request summary:** Continue with a concrete PixiJS View after the MVP checkpoint,
keep the mock connection separate and wait for integration before testing rounds.

**AI contribution:** Implemented the View against the existing interface, with
semantic HTML controls, a Pixi scene/private ticker, elapsed-time motion helper,
loading/error handling, reduced-motion/visibility handling, texture ownership
and two validated visual themes. Added a separate Vite browser entry while
preserving the original technical panel and all Model/Presenter code.

**Disposition at that checkpoint:** Implemented without a GamePort; the page stayed disconnected,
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

**Validation at the View-only checkpoint:** The frozen install, client/original type checks and production
build passed. Twelve isolated tests passed: the original eight plus theme
validation/rejection and pure motion math. Browser checks covered both themes,
keyboard side selection, Turbo preference and valid/invalid bet edits; no console
warnings/errors were observed. Responsive checks used emulated 390×844, 1280×900
and 844×390 viewports, not real phones. These checks never placed or settled a
round and do not establish network recovery, audio or loading performance.

## 7. Connect MVP to the supplied mock and verify recovery

**Request summary:** After the separate PixiJS View checkpoint, connect the
server/mock to MVP and continue updating documentation.

**AI contribution:** Implemented a native WebSocket adapter behind GamePort,
runtime validation and minor-unit conversion, request correlation, generation/
duplicate handling, bounded timeouts, heartbeat, quote expiry/pushes, session
resume and bounded recovery. The local Vite route proxies the mock. The View
contract and Presenter remain independent of transport; the supplied server
source, fixtures, tests and scripts are unchanged.

**Disposition:** The browser now receives real server snapshots, presents the
confirmed round and acknowledges after PixiJS completes. No offline economic
simulation or automatic resend of an uncertain bet was introduced.

**Why:** The supplied protocol does not deduplicate commands by request ID.
Recovery must inspect welcome/openRound and the confirmed balance. The Model
tracks a known pending acknowledgment so a lost reply can be reconciled without
another ack or duplicate count. A new/non-resumed session resets that context.
Applied multipliers come from the round even when a tier push was missed.

**Review correction:** Reload recovered the round but initially left the default
bet/pick in the controls. Added a real-server regression with a fresh Model
resuming 25 credits/Tails. It failed with 10/Heads; Model.present now restores the
server-confirmed selection. The regression and all integration cases pass.

**Validation:** Sixteen isolated tests and ten integration tests against the
actual supplied server passed. Integration covers duplicate/rapid commands,
stale completion after presentation drop, lost ack response, timeout after debit,
quote expiry, session replacement, heartbeat, tier pushes/applied multiplier and
reload selection. Test clocks/fault controls are isolated from the browser bundle;
tests wait on socket/state events rather than sleep through game time.

Client/Node/tool type checks and the production build passed. The connected
browser completed Pixi playback and settlement: one observed example started at
1000, bet 10/Heads at 1.95x, returned Tails/payout0 and confirmed 990 with one loss.
Open-round reload also restored 25/Tails after the correction. Broader browser
counts are not used as isolated economic evidence. This is local integration
evidence, not real-phone, audio or constrained-network performance validation.

## 8. Complete guided reasoning without inventing scope cuts or measurements

**Request summary:** Complete the decision-log questions and document known gaps;
then keep PERFORMANCE.md and measurement work for the final step.

**AI contribution:** Expanded the rationale for mobile rendering, a possible
multi-game/team evolution, the production trust boundary/DevTools model, actual
animation timing, reuse boundaries, two real implementation corrections, test
limits and the least validated startup choice. Created KNOWN_GAPS to distinguish
existing design boundaries from unfinished expected behavior and delivery checks.

**Disposition:** Implemented as documentation only. Future architecture/security
changes and measurement methods are labeled as proposals; timing rationale is
retrospective, not evidence of a comparison trial. No missing game feature is
presented as a candidate-approved omission. The AI's initial DOM/CSS recommendation
and the candidate's PixiJS rationale remain unchanged.

**Why:** Guided answers must be traceable to the code and observed checks. A test
count or emitted main-JS size cannot establish phone performance, an authenticated
financial system or completion of the challenge.

**Validation:** Compared the decision entries with the brief and current source/
checkpoint records; checked document links, consistency and diff formatting.
The 16/10 passing tests remain evidence from the integration checkpoint, not new
runs. No application code, browser session or runtime service was changed. No
PERFORMANCE file or new measurements were created in this step.

## 9. Verify mock rejection and add live quoted potential win

**Request summary:** Confirm mock behavior, then continue with live potential win;
update product documentation and the local record, keep PERFORMANCE last and ask
before the next commit.

**AI contribution:** Added a dedicated real-server INTERNAL rejection case using
the existing fault in the isolated harness. It confirms recoverable feedback,
unchanged confirmed balance, no invented result/count and no repeated economic
command. Added a pure Presenter projection and semantic estimate output driven
by the current server quote and the same injected clock used by the Model.

**Disposition:** Implemented the quote-based display estimate, keeping actual
round payout/result and settlement exclusively server-owned. It updates on bet/
quote pushes and is absent for invalid drafts, missing/mismatched/expired quotes,
requesting/presentation and recovery. No fixture tier table or new economic command
was added. Hundredths/whole-credit validation yields safe integer minor units;
unsupported precision or unsafe totals do not produce a guessed value.

**Input adjustment:** On blur, restoring the last accepted bet now passes through
the existing Model selection command instead of only toggling a DOM button. This
clears stale invalid feedback and re-renders the estimate without another quote
request for the same amount. Browser review confirmed invalid0 -> absent estimate,
then restored25 ->47.50 with an eligible Flip.

**Why:** The brief requires a live potential win while the protocol sends only a
quoted multiplier. A clearly labeled estimate can reflect that quote without
predicting an outcome or crediting a payout. Later tier changes may make the
actual applied multiplier differ; the server round still decides what happened.

**Validation:** The dedicated INTERNAL case passed first. The full client run then
passed 19 isolated and 12 real-server cases (31 total), including pending/new/pushed/
expired quote estimates, recovery and numeric bounds. Browser/Node/tool/original
type checks and a production build passed. A browser functional check observed
10/1.95x ->19.50,25/1.90x ->47.50 and invalid/blur restoration; no console warnings/
errors were observed. Available viewport was494x893, not a physical phone or a new
390x844 run. No audio/count-up or network/device performance result is claimed.
