# AI usage log — MVP, PixiJS and mock integration

Tool used: Codex. Date: 2026-12-04.

Selected interactions about the coin-flip demo's design, implementation and
validation. Requests are summarized. The entries follow the connected
Model–View–Presenter demo through the layout, animation, theme and settings
changes. [BASELINE.md](BASELINE.md) records the verification by checkpoint.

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

## 8. Plan reuse around a second game

The candidate asked what would change for twenty games over two years with a
five-person team. The AI compared duplicating each game, building a shared
engine up front, and extracting common pieces after a second game reveals
overlap. The decision log keeps the third approach. Lifecycle, cancellation
and resource ownership are likely reuse points. The coin-flip protocol and
rules stay game-specific. This is a proposed evolution of the demo.

## 9. Verify mock rejection and add live quoted potential win

**Request summary:** Verify how the client handles mock server errors and show
the potential win from the live quote.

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

## 10. Add cosmetic audio and prepare measurements on the connected phone

**Request summary:** Add audio and verify the connected mobile for the
performance record. The candidate confirmed the game worked on the phone
and asked how to measure its startup.

**AI contribution:** Added native gesture-activated Web Audio with flip/land/win
cues, a semantic Sound toggle and classic/soft theme profiles. GameAudio owns
unlock, mute/background and completion identity; WebAudioOutput owns bounded
voices, envelopes and cleanup. Added first-view/first-playable startup markers for
measurement without changing outcomes, commands or the server. No sound asset or
new dependency was downloaded.

**Disposition:** Implemented as View-owned presentation. No audio success/failure
can decide the round or delay acknowledgment. Review explicitly retained completion
identity through mute/background/failure so those states cannot strand settlement;
normal cleanup must also preserve the landing/win tail. Isolated tests exercise
both invariants, along with stale completion and disposal during pending activation.
The tests were not presented as evidence of physical audibility.

**Why:** Original procedural cues are adequate placeholders with explicit lifecycle
ownership. Recorded clips or a sound library would add resource/licensing concerns
without a demonstrated need here; richer sound design remains possible behind
AudioOutput and semantic cue/profile IDs.

**Validation:** 26 isolated and12 real-server cases passed (38 total), four type
configurations and a separate production build passed. The supplied server,
fixtures and dependency inputs remain unchanged. A Moto G(60)s / Android12 /
Chrome158.0.8127.94 was connected through USB; remote inspection reached loaded/
ready state and the candidate confirmed the game functions on it. No numeric
performance result or individual-cue audibility claim is inferred from that report.
This was the pre-measurement checkpoint; entry 11 records the later numeric
loading baseline and PERFORMANCE.md reports its conditions and limitations.

## 11. Measure physical-phone loading and retain the observed shortfall

**Request summary:** Measure startup on the connected phone using the brief's
network profile.

**AI contribution:** Captured three production reloads through the physical phone's
remote DevTools, with cache disabled, 1600 kbit/s down / 750 kbit/s up / 150 ms
latency, no CPU emulation and screencasting off. Read named startup/View events
and the full Network summary, including dynamically loaded chunks.

**Disposition / evidence:** First eligible Flip took 2.96 / 4.88 / 2.84 s on the
Moto G(60)s / Android 12 / Chrome 158.0.8127.94. Median 2.96 s, maximum 4.88 s;
2 of 3 are under three seconds. View setup completed at approximately
2.73 / 2.64 / 2.61 s as displayed in the corrected View mark table. Initial HTTP transfer was 163,186 B across HTML, CSS and
nine JS files, with 537,590 decoded resource bytes. PERFORMANCE.md contains the
table and method; the target remains inconsistent in KNOWN_GAPS/D14.

**Interpretation:** Load-event time is not time until playable; the third load
event was 1.16 s while first eligibility was 2.84 s. A main-bundle gzip estimate
also omits dynamic chunks. The slowest run includes extra waiting after View
setup, but no specific injected server fault was proved to cause it. No runtime
optimization or before/after speedup was inferred from three samples.

**Limits:** USB/local-preview network shaping is not a carrier/public-host test.
The browser process/session were retained; only HTTP cache was disabled. No
normal/Turbo FPS, memory, thermal, iOS or per-cue audibility result is claimed.
Functional test evidence remains the earlier 26 isolated / 12 integration run;
no new application-test run is implied by this documentation update.

## 12. Overlap server readiness with graphics initialization

**Request summary:** The candidate asked whether startup could be optimized,
then approved overlapping the connection and View setup and measuring the
stages separately on the same phone.

**AI contribution:** Identified that socket open, session handshake and quote
were starting after graphics. Split runtime creation from View attachment at
the composition root. The Presenter consumes the latest state once graphics
are ready, including a previously received quote or an open round to resume.
Added one-time socket, session and quote marks while retaining the
navigation-to-first-eligible-Flip measure.

**Verification:** 26 isolated and 13 real-server tests passed, including a quote
received before View attachment and presentation of a recovered round after
attachment. Four TypeScript configurations and the production build passed.

**Measured result:** At the candidate's request, completed the three parallel
reloads with the same phone and network profile. Time to first eligible Flip was
3.23 / 2.63 / 3.37 s. Reloads 2 and 3 transferred 163,356 B each including all
initial HTTP chunks, compared with 163,186 B for the measured serial reload.
The traces showed overlap in all three samples. The largest network wait was
session setup in reload 1 and quote delivery in reload 3.

**Disposition:** Keep the performance report grounded in the captures. One of
three parallel reloads met the target. The observed lower maximum and higher
median do not establish a repeatable gain. Review also caught mixed time origins
in the DevTools Timestamp fields and corrected the prior View-mark table while
preserving the startup durations. See PERFORMANCE.md for conditions, timings
and sample limits.

## 13. Start the socket before fetching the PixiJS View

**Request summary:** Implement a smaller entry that starts the WebSocket while the
renderer loads, then measure it on the phone with and without mock faults.

**AI contribution:** Replaced the static PixiJS View import with a dynamic import
after connection starts. Reused the runtime's ownership and recovery behavior;
attachment and first-eligible-Flip measurement still wait for the View. An abort
during the module download stops startup before scene creation.

**Verification:** 39 tests, four TypeScript configurations and the production build
passed. Vite emitted a 29.20 kB entry plus a separate 285.81 kB View chunk. The
previous parallel entry was 314.96 kB. Confirmed six complete mobile reloads at
the challenge profile, three per fault setting. First eligible Flip took 2.84 /
2.74 / 2.86 s with faults disabled and 2.74 / 2.77 / 2.79 s with faults enabled.
Each reload transferred 164,138 B including the renderer chunks.

**Measurement review:** Excluded a preliminary reload after the Network panel
showed 304 responses, then verified all 12 HTTP responses were 200 for each
accepted reload. The socket started roughly half a second earlier than in the
prior parallel build. Server timing confirmed a 2,000 ms injected quote delay
in one timed reload; the View was ready just before the quote. The measurements
establish results for these captures. Different sessions and small samples
limit end-to-end comparisons across builds.

## 14. Verify one complete desktop round and measure the same build

**Request summary:** Verify the desktop controls, a complete round and startup
performance on the light-entry build.

**AI contribution and evidence:** Checked the real production app in a 1280 × 900
desktop viewport using an isolated local mock. Invalid input disabled play and
valid input restored the quote. Switched sides by keyboard and selected Jade.
Verified Turbo and Sound toggles and launched one normal round from the keyboard.
A 25-credit Tails win settled once with a 47.50 payout and 1,022.50 balance.
The mock log confirmed one place and one acknowledgment.

**Measured result:** The two full HTTP loads took 488.5 and 211.3 ms to eligibility,
with 163,360 B reported by Resource Timing. The normal round took 1,621.8 ms from
activation to settlement. The p95 browser animation callback interval was
13.5 ms over 119 intervals. The local PC measurement uses different conditions
from the mobile profile. Details and limitations are in PERFORMANCE.md and
BASELINE.md.

## 15. Count up the confirmed payout in the View

**Request summary:** Animate the server-confirmed payout and verify the display
on a win, a loss and a Turbo win.

**AI contribution:** Use the settled round identity to run a cancellable
480 ms count-up in the DOM View. The Model still records settlement and balance
when the server confirms them. Loss shows zero, and Turbo or reduced motion
shows the final payout directly. The accessible announcement exposes only the
confirmed amount.

**Disposition:** Kept the short ease-out count in normal mode and the immediate
value for fast or reduced-motion play. A quote refresh cannot restart a count.
The intermediate values have no effect on acknowledgment, wins or balance.

**Validation:** 44 tests passed, plus four TypeScript configurations and the
production build. Five desktop rounds against the supplied mock included a
normal win (0.00 to 47.50 in 484.2 ms), normal loss (0.00) and Turbo win
(47.50 immediately). The server confirmed each round once.

## 16. Candidate adds Balance to the payout animation

**Candidate correction:** The first count animated Payout only. The candidate
asked for Balance to count at the same time.

**Change kept:** The two values use one timer. The displayed balance starts from
the last confirmed amount shown and ends at the server's confirmed settlement
balance. The View uses these endpoints and never derives the final balance from
the payout. Loss, Turbo and reduced motion show the final values immediately.

**Verification:** A normal desktop win showed Payout 0.00 → 47.50 and Balance
950.00 → 997.50 in the same 15 sampled steps. The loss and Turbo cases displayed
both final values immediately. Four rounds each settled once with the mock.
46 tests, four TypeScript configurations and the production build passed.

## 17. Keep the result row fixed and put the game artwork on the side picker

**Candidate correction:** The Applied and Payout line disappeared during Flip
and the controls underneath moved. The candidate asked to select the coin
faces directly and add a small win animation to the displayed coin.

**Change kept:** Reserve a stable row with placeholders through the round.
Reuse the selected theme faces for side selection, preserving keyboard and
selection semantics. The candidate asked to frame and enlarge the faces;
there is now a shared panel with 42 px coins on narrow screens and 52 px on desktop. A brief pulse on the confirmed winning coin uses its
existing scene ticker and is omitted in Turbo and reduced-motion modes.

**Evidence:** Reproduced a 33 CSS pixel shift in portrait before the change
and zero movement in the measured controls afterward, including between
consecutive rounds. Verified portrait, landscape and desktop layouts, Solar
and Jade images, keyboard selection, and pulse behavior for a normal win,
loss and Turbo win. All 46 tests, four type checks and the build passed.

## 18. Give the coin and the game controls separate space

**Candidate feedback:** The candidate found the screen crowded and the controls
hard to distinguish.

**Change kept:** Place the coin and the last round's result in one panel.
Group the balance, side picker, stake, live estimate and Flip action in a
second panel, with spacing and borders that distinguish each group. Stack the
panels on narrow screens. The top status continues to show the round phase;
the notice area carries contextual messages.

**Verification:** Played one complete round per viewport at 390 x 844,
844 x 390 and 1280 x 900 in a desktop browser against the supplied mock.
Keyboard side selection worked and the measured Applied, Payout, controls
and Flip bounds stayed fixed through settlement. All 46 tests, four
TypeScript configurations and the production build passed.

## 19. Keep the full coin visible at the top of the toss

The candidate noticed that the top of the coin was clipped as it rose. The
scene now fits the full toss and win pulse within the existing canvas and
uses the same fit throughout the round. The portrait browser check captured
the whole coin near the apex. A regression test covers compact scene sizes
and the largest supported theme coin. The result row and Flip stayed fixed
in the portrait and desktop rounds.

## 20. Demonstrate theme switching with distinct Jade artwork

The candidate asked for distinct Jade faces to show that the View can use
different designs without a code change. Jade Heads now shows mountains and
Tails shows a lotus. The artwork change replaces the two existing SVG files
through the existing theme IDs. Switching between Solar and Jade updated the
main coin and both side choices while retaining the displayed round result.

## 21. Put Sound and Theme in the Settings menu

The candidate asked to group Sound and Theme in a menu and asked whether
the demo needed a language selector. Both controls now live under Settings
in the header. Turbo remains beside the Flip action for quick access during
a round. The challenge asks the candidate to justify the programming
language and has no interface localization requirement. The demo uses
English.

Verified keyboard opening, focus and Escape in Chromium at 390 x 844.
Turned Sound off, switched to Jade and completed a Turbo round with the
mock. The menu also opened by click on desktop, where Sound toggled in
both directions.

## 22. Remeasure phone startup after the presentation updates

The candidate asked to measure the current build on the connected phone
using the same network profile and three reloads per mock fault setting.
Recorded the existing first-eligibility measure and the full initial HTTP
transfer so the presentation changes had current device evidence.

All six reloads reached first eligible Flip in 1.93–2.06 s, below the 3 s
target. The app transferred 166,132 B per reload. The browser also requested
a favicon, bringing the HTTP total to 166,289 B. The fixture recorded no
injected delay on the startup replies in these samples. The report retains
the older traces and describes the different collection methods.

## 23. Expand round and control audio and give each theme its own music

The candidate requested feedback while the coin spins, on control
activation and during the balance count-up, plus a distinct soundtrack for
each theme. Kept the existing Web Audio layer and synthesized the new cues and
two original loops to avoid audio downloads. Spin accents follow scene timing
and balance ticks follow the animated display. The existing Sound setting
applies to effects and music.

Local Chrome with the supplied mock verified playback events for control
feedback, mute, theme switching, a normal win, a loss and a Turbo win. The
candidate later confirmed audible playback during manual play on a phone.

## 24. Publish the playable demo with the supplied mock

The candidate asked for a public, playable demo on Netlify. Kept the same-origin
WebSocket route so the hosted client can use the supplied mock. Added a small
server entry for its bundled fixture and patched the WebSocket dependency
before publishing. One server instance preserves the mock's in-memory sessions.

Verified the draft before publishing the build with expanded audio to
production. The production URL passed the WSS sequence from quote to
open-round recovery and settlement. Chrome completed a hosted round with
demo credits. The release passed 100 tests, four type checks and the build.

## 25. Measure the published build on the physical phone

The candidate requested a startup measurement against the Netlify URL on the
connected phone. Kept the local-series network profile, cache policy and
first-eligible-Flip mark so the measurements cover the same milestones.
Timed the first navigation and six reloads of the published build.

Recorded 2.73 s to Flip on the first visit, with 157,748 B for app resources
and 172,963 B including the favicon. One of six reloads met the three-second
target. When the candidate asked whether hosting caused the wait, matched the
browser phases with production server logs. The longest two reloads each
included an intentional 2,000 ms mock delay, one on quote and one on welcome.
The report keeps the local and hosted samples because they describe different
deployment paths.
