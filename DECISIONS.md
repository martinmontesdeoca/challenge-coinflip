# Decision log — connected MVP and PixiJS View

These entries describe the current implementation and the candidate's decisions.
The MVP foundation and concrete PixiJS View are implemented as separate changes.
The supplied mock is now connected through GamePort, with isolated and real-server
integration evidence. Entries distinguish implemented choices from retrospective
rationale, unverified expectations and future design proposals. This document is
not a claim that the challenge is complete; KNOWN_GAPS.md records the current limits.

## D01 — Keep the supplied mock as the integration authority

**Status:** The supplied mock was inspected and verified during setup. Its source,
fixtures, original browser panel and existing tests remain unchanged.

**Decision:** Build against its contract without moving game rules into the client.
The Model consumes semantic snapshots through an injected GamePort.

**Options:** Extend the earlier multi-game demo, build another server, or use the
provided starter directly.

**Why:** The challenge evaluates a client against a specific server. Keeping the
mock unchanged preserves a reproducible integration boundary. The current checkpoint
uses the supplied server through an adapter; no alternate server or offline outcome simulation is added.

**Revisit:** Reassess mappings if the protocol changes or a verified integration
blocker appears; never change server rules to accommodate presentation silently.

## D02 — Recover uncertain rounds instead of blindly retrying bets

**Status:** Implemented and verified in real-server integration cases for
duplicate replies, timeout, presentation drop, lost acknowledgment and reload.

**Decision:** An uncertain mutation enters an error/recovery state. Recovery
loads an authoritative session snapshot before another economic action;
the Model never resends placement automatically or invents a refund/result.

**Options:** Blind resend, local balance correction, or authoritative reconciliation.

**Why:** Source inspection shows no request-ID command deduplication. The mock
debits on placement, credits on acknowledgment and rejects a repeated ack after
settlement. The foundation uses cancellation/version checks and presentation
identity to reject obsolete completions; the adapter owns correlation,
timeouts, frame validation and connection mechanics.

**Limit:** A null open round cannot reconstruct an unseen settled result. Replay
is bounded and tracks socket writes rather than browser receipt. The adapter and Model preserve this uncertainty; a known pending ack can be
reconciled using a resumed same-session snapshot. Unknown outcomes are not
reconstructed. Controlled integration cases validate the implemented paths.

**Revisit:** Explicit server idempotency and durable round-query guarantees could
permit safe retry policies. Mock user/session identifiers are not production
authentication.

**Player feedback and timing:** A slow reply keeps the client in its waiting state;
6 seconds without the expected reply is treated as uncertainty, not proof of a
failed bet. INTERNAL produces a recoverable operation notice; connection loss
shows interruption/recovery. Operation failures allow bounded reconnect/manual
retry, and a new welcome determines what can safely happen next. A timeout cannot
distinguish a lost response from one that will arrive late; request identity and
connection generations prevent a late response from settling another operation.
The supplied 2-second fault delay fits inside the timeout, but that margin has
not been tuned against measured mobile networks. A dedicated real-server INTERNAL
case now confirms recoverable feedback, unchanged confirmed balance, no invented
round/result, and session recovery without another placement or acknowledgment.

## D03 — Select PixiJS for the View, without an unmeasured performance claim

**Status:** Selected by the candidate and implemented in the concrete View
using pinned PixiJS 8.23.0. Vite 8.4.1 serves/builds the TypeScript browser entry.

**Decision:** Use PixiJS with TypeScript for the game scene and semantic DOM
controls for critical interactions. Keep the renderer behind CoinFlipView.
TypeScript matches the starter, makes snapshot/command contracts explicit and
allows independent strict checks across browser and Node tests. Its static types
do not validate network JSON; D07 owns that runtime boundary.

**Options:** DOM/CSS, PixiJS or a 3D renderer. The AI initially recommended
DOM/CSS for the coin; the candidate chose PixiJS instead for the reasons below.

**Why — candidate's rationale:**

- **Rendering:** Precise sprite, transformation, animation and effect control.
- **Scalability:** Add richer visual elements, particles and presentations of new
  mechanics within the same rendering architecture.
- **Resources:** Explicit texture loading, reuse and disposal.
- **Game loop:** Drive animation by elapsed time through a central ticker.
- **Maintainability:** Keep game coordination separate from its visual
  representation behind the MVP View contract.
- **Technology fit:** Use tooling suited to professional HTML5 game development.

**Tradeoff:** For one coin, optimized DOM/CSS may perform similarly. PixiJS adds
dependency, download and resource-management costs. Early local builds sometimes
exceeded three seconds on the Moto G(60)s. After the entry and startup changes,
all six reloads of the measured local presentation build met the target. On
the public release, the first navigation and one of six reloads met it.
A DOM/CSS comparison and gameplay frame times would require separate measurements. New game rules still require their
own application and server work.

**References:** [PixiJS Application](https://pixijs.com/8.x/guides/components/application),
[Ticker](https://pixijs.com/8.x/guides/components/ticker) and
[Assets](https://pixijs.com/8.x/guides/components/assets).

**Revisit:** Profile animation frame times and resource lifetime on a low-end
Android device, alongside the existing loading measurements.

**Low-end Android expectation:** One coin, a shared scene clock, no full-screen
filters/particle system, a 60 FPS cap and paused idle/hidden rendering keep scene
work bounded. The initial DPR cap of 2 limits pixel density, but antialiasing,
texture upload, JavaScript startup and WebGL capability can still be costly.
These are design expectations, not phone measurements. DOM/CSS would avoid much
of the renderer download/resource setup for this small game. Cold-load, frame-time
and context-loss checks on an actual low-end Android phone must decide whether
to lower resolution, defer a theme or reconsider the rendering cost. No WebGPU,
canvas fallback or real-device compatibility result is claimed.

## D04 — Model–View–Presenter with a passive View

**Status:** The boundaries are retained with a concrete View and GamePort adapter.
Model/composition add recovery coordination; Presenter and View contract stay
transport independent. The client suite passes 37 isolated tests and 13
integration tests against the supplied mock.

**Decision:** The Model owns selection, state transitions and allowed commands.
The Presenter maps snapshots into View models and presentation commands. The
View renders, emits intents and reports completion through a small interface.

**Options:** A renderer-bound controller, a View that coordinates game state,
or explicit MVP boundaries with an injected transport port.

**Why:** The candidate wants graphics and animations to be replaceable without
rewriting round coordination. The implemented boundaries keep asset paths,
renderer APIs and animation duration out of Model/Presenter. Integer minor-unit
amounts avoid arbitrary floating-point balance arithmetic.

**Tradeoff:** Explicit state, intent and completion contracts add structure.
They remain specific to this game instead of becoming a generic framework.

**Completion contract:** The View reports round ID and presentation ID. The Model
checks the current phase and identity before requesting acknowledgment. Turbo is
a Presenter preference and cannot directly mutate the Model. Round completion,
duplicate settlement and recovery are covered by the controlled mock-backed cases.

**Evidence:** The recording View exercises selection, disconnected rendering,
Turbo isolation and disposal without a DOM, PixiJS or network. The concrete
scene also swaps Solar/Jade assets in browser checks without changing those
layers. Real-server integration is now demonstrated; no second renderer is claimed.

**Reuse boundary:** CoinSide, CoinFlipApplication, the bet/pick/quote/round contracts,
CoinFlipPresenter, coin motion, face textures and the /games/coinflip mapping are
game-specific. Scheduler, cancellation/version ownership, correlation and bounded
connection mechanics are candidates for reuse. RpcSocket currently imports the
coin-flip decoder, so it is not an independent generic transport package yet.
A second game needs its own state machine, protocol mapping, Presenter/View and
assets. Preserve the same composition/testing pattern; extract a decoder-injected
transport only when both games establish the common contract. Swapping a theme
changes compatible visuals, not mechanics.

**Revisit:** Implement a second game before extracting common packages; compare
its recovery/lifecycle needs to avoid encoding coin-flip rules as a framework.

## D05 — Keep theme data cosmetic and resource ownership explicit

**Status:** Implemented and checked with two manifests and browser theme switching.

**Decision:** Versioned JSON themes contain semantic texture IDs, colors, size and
motion durations and an optional semantic soundProfile (classic/soft, default
classic for existing version-1 manifests). A fixed catalog resolves local SVGs
and procedural cue profiles; arbitrary audio URLs/scripts are rejected. Texture
ownership and audio-context ownership remain separate and explicit.

**Options:** Hardcode filenames throughout the scene, or keep compatible visuals
in validated configuration behind a single texture owner.

**Why:** Compatible art replacement should not alter application coordination.
Rejecting unknown IDs and invalid configuration makes critical asset failures
explicit. The manifest never controls game economics or executes scripts.

**Tradeoff:** Four small SVG faces are loaded at startup for synchronous theme
switching. The side picker reuses the active theme's two face URLs, with no
new art catalog or change to the selection command. This is a simple resource policy, not evidence of meeting the
three-second network target. New IDs need explicit catalog registration.

**Before interaction:** Vite loads the entry/modules and theme configuration;
CoinTextures then loads the four catalog faces before scene creation. The startup
bar reports texture-count progress over 80% and scene completion over the remainder.
It is not a byte-weighted progress report for JavaScript download, nor confirmation
that the session/quote is ready. Boot starts the connection before importing
the View. Play waits for both the attached View and Model eligibility. No external font, audio file or optional scene is loaded. Web Audio is
constructed/resumed only on an allowed gesture; synthesized tones have no asset
fetch. This avoids an audio dependency/download without claiming measured savings.

**Revisit:** Measure the complete cold-load dependency graph before choosing
lazy loading. Loading only the selected theme would reduce upfront work at the
cost of asynchronous theme switching and additional failure handling.

The candidate requested different artwork for Jade to demonstrate this
boundary. Its mountain and lotus replace the existing Jade SVGs. The theme
manifest, texture IDs and switching logic already support those files. The
browser showed both new designs and kept the displayed round result when
switching from Solar to Jade.

## D06 — Own animation/audio lifecycle, with semantic controls outside canvas

**Status:** Implemented. Timing math has isolated tests; the connected browser
also exercised real round playback and server acknowledgment.

**Decision:** A private Pixi application ticker advances visual motion in
milliseconds, clamps long gaps and stops while idle/hidden. Critical controls
remain native HTML, with keyboard operation and live status text.

**Options:** Independent animation loops per effect or one scene clock; canvas-only
input or semantic controls. For the initial sounds, externally licensed clips,
an audio library and native procedural Web Audio were considered. Native
synthesis keeps the dependency/resource policy small and leaves a replaceable
AudioOutput behind the lifecycle controller. The same approach supports six
original effects and two low-volume theme loops.

**Why:** One clock gives motion a clear owner and cleanup path. Keeping input
semantic permits keyboard use without giving the View authority over outcomes.
Reduced-motion preferences skip repeated spins; Turbo changes duration only.
GameAudio owns gesture unlock, one pending cue, mute/background cancellation and
presentation identity. WebAudioOutput owns a lazy context, gain envelopes, bounded
oscillators (maximum 12 voices) and disconnect/close. Sound has no RNG or economic
command. Normal scene cleanup preserves landing/win tails; interruption cancels
them. Crucially, muted/unavailable audio retains completion identity so the View
can still report animation completion and the Model can acknowledge the round.
The spin cues follow four fractions of the actual animation, so Turbo naturally
compresses their timing and reduced motion skips them. Balance ticks are spaced
at least 96 ms apart and play only while the displayed balance rises toward the
confirmed target. Immediate settlement in Turbo and reduced motion has no
balance ticks. The theme profile selects the timbre and the loop composition.
Each loop is synthesized lazily after audio activation and cached by profile.
Sound and page visibility stop both effects and music; a theme change replaces
the active loop. Automated checks cover these lifecycle and failure boundaries.

**References:** [MDN Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
and [Chrome autoplay policy](https://developer.chrome.com/blog/autoplay).

**Tradeoff:** DOM and canvas share layout responsibilities. Input drafts must
not enable a command for an amount different from the Model's selection.
Browser review found and corrected draft synchronization. Input events update
the Model. Invalid drafts block play and restore the last valid amount on blur.

The candidate asked to group Sound and Theme in Settings. Moving those
controls out of the board leaves Turbo beside Flip for use during a round.
A native HTML disclosure provides keyboard operation. The overlay keeps
the board in place, and Escape dismisses it and returns focus to Settings.
The demo uses English, which satisfies the brief without a locale selector.

**Revisit:** Check native control focus/live announcements with assistive technology
and check pause/resume on physical devices. Current keyboard/viewport checks do
not establish a full accessibility or mobile-lifecycle audit.

## D07 — Validate/correlate WebSocket data in the GamePort adapter

**Status:** Implemented and exercised against the unchanged supplied server.

**Decision:** MockGamePort translates the wire contract into semantic snapshots
and integer minor units. RpcSocket correlates unique request IDs and expected
reply types, removes completed/aborted entries, ignores unmatched duplicates/
replays and bounds frames, pending requests and timeouts.

**Options:** Consume unchecked messages in the View, use a broad message bus, or
validate/correlate messages in the small GamePort adapter. The adapter keeps the
existing MVP boundary and avoids introducing a second authority for round data.

**Why:** The renderer must not know WebSocket details or trust unvalidated JSON.
Request IDs identify replies; they do not provide server-side idempotency.
Defaults are a 6-second timeout, ping/pong every 15 seconds after the last pong,
at most 16 pending requests and 16 KiB incoming frames.
A timeout closes the uncertain connection and recovery loads a snapshot rather
than resending an economic command. JSON ping/pong and server quote deadlines
have explicit timer owners.

**Tradeoff:** Validation is specific to the supplied mock contract. Unknown
message/error types fail explicitly. These validators are not an audit of all
security properties, and server authentication is not provided by the client.

**Evidence:** Integration cases exercise duplicate replies, timeout after debit,
heartbeat, quote expiry/pushes and a missed push with a different applied
multiplier. Protocol unit tests reject malformed/oversized frames and amounts
with unsupported precision. The browser has no test result-forcing controls.

**Revisit:** Tune limits using observed mobile latency and payload sizes. Extract
protocol-independent RPC only after a second real contract needs it; review
forward compatibility before accepting new message types or error codes.

## D08 — Resume the demo session and bound reconnection

**Status:** Implemented; drop, reload, lost-ack and replacement cases pass.

**Decision:** Store a demo player ID in localStorage and its per-tab session ID
in sessionStorage. Load welcome after reconnect/reload. Replay a confirmed open
round with its server bet/pick and a new presentation identity. Stop automatic
recovery after three retries (500/1000/2000 ms plus up to 150 ms jitter);
permit explicit retry. A replaced
connection is terminal and must not compete with the new tab.

**Options:** Forget the session on reload, persist authoritative-looking local
round/balance state, or retain only demo identifiers and reconstruct from welcome.
Unlimited reconnects were considered as a policy alternative, not implemented;
bounded recovery gives interruption and manual retry an explicit stopping point.

**Why:** The mock allows one active connection per player and retains sessions
in process. Reconciliation avoids another debit or duplicate acknowledgment.
A known pending acknowledgment with a resumed same-session null open round can
record the known settlement using the confirmed balance; an unknown placement
or a fresh/non-resumed session cannot support that inference.

**Boundary:** These stored values are identifiers for the supplied unauthenticated
demo, not production credentials. No outcome, balance or financial authority is
stored in the browser. Counters describe the current Model's observed rounds,
not unavailable historical server totals.

**Correction:** A fresh Model initially kept its default selection during open
round recovery. A real-server regression failed for a 25-credit Tails round;
Model.present now takes both fields from the confirmed round. The case passes.

**Revisit:** A production session must use authenticated identity rather than these
browser-controlled identifiers. Durable round lookup and explicit server command
idempotency would remove assumptions the demo cannot guarantee.

## D09 — Grow shared infrastructure from a second game, not a speculative engine

**Status:** Design response to the twenty-games/two-years/five-person scenario;
no multi-game framework or team workflow is implemented by this demo.

**Decision:** Retain TypeScript/PixiJS as a starting point while measuring the
first game's mobile cost. Grow a small shared runtime around lifecycle, transport,
asset ownership and accessible controls; keep each game's rules/state/presentation
in a separate module. Make contract and asset versions explicit.

**Options:** Duplicate every game, design a universal engine now, or extract
stable capabilities as a second game reveals real overlap. The third approach
limits both divergence and abstractions that only fit a coin flip.

**Why:** Five people need clear ownership and reviewable contracts more than a
large internal framework. Proposed ownership is one rotating shared-runtime
maintainer with game-focused contributors and cross-review, not isolated teams
per layer. Shared type/contract tests, CI checks, documented asset exports and
repeatable device budgets would make changes across twenty games reviewable.
Reusable packages should have compatibility/versioning rules so one game can
upgrade without forcing all games to change simultaneously.

**Tradeoff:** Extraction costs arrive during the second game and initially leave
some duplication. PixiJS does not by itself solve delivery, coordination or new
mechanics. A mobile benchmark could justify lighter rendering for a simple game.

**Revisit:** Build a second mechanic, measure maintenance/startup costs and use
actual shared changes to choose package boundaries before standardizing further.

## D10 — Treat the browser and demo identity as untrusted

**Status:** Production design analysis; authentication, a durable financial ledger
and a hardened deployment are not implemented in the supplied demo.

**Decision:** Keep economic authority on the server. Before real-money use, the
backend must authenticate the player, authorize session/round access, validate
commands and enforce atomic debit/result/credit with durable records, idempotency
and reconciliation. A caller-supplied userId must not establish identity.

**Options:** Trust the URL/local storage or hidden UI, add obfuscation, or enforce
identity and economic invariants at the server boundary. Only the last option
can protect an account controlled through a modified client.

**DevTools model:** A user can change DOM balance/result text, modify browser
state, change userId/sessionId, send crafted/repeated place/ack messages and bypass
disabled buttons. Local text changes do not change the server ledger. The mock
checks bets, quote/round state and one open round; the client also gates commands,
checks presentation identity and ignores duplicate replies. Those client checks
improve normal behavior but cannot constrain a malicious client. In particular,
changing identifiers can impersonate or replace a demo session: the current mock
does not stop that attack and must not be used for real money.

**Client/deployment work:** Use HTTPS/WSS, handle session expiry and remove reliance
on URL identity and JavaScript-readable demo session storage. Prefer server-managed
HttpOnly/Secure/SameSite cookies when the integration permits; validate WebSocket
Origin and authorization at the backend. Add appropriate deployed CSP and restrict
asset/connect origins; client error messages/logs must not reveal credentials.
These are proposed changes, not protections verified in this checkpoint.

**Why / tradeoff:** A validator can reject malformed data but cannot prove who
sent a command. Production security needs backend and deployment changes as well
as client handling, and goes beyond replacing the renderer or adding TLS alone.
The fork updated `ws` to 8.23.0 before deploying the mock. The Netlify deployment
uses one server instance and routes only `/games/coinflip` to it. This
keeps same-origin WSS and the existing demo protocol. Session state is
in memory and can reset on a server restart. BASELINE records the dependency
check and the hosted round recovery test.

**Revisit:** Agree an authenticated protocol and threat model with backend owners;
review session replacement, replay, concurrent commands and expired credentials
against that implementation before making a real-money readiness claim.

**References:** [OWASP WebSocket Security](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html)
and [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

## D11 — Keep visual timing separate from request and settlement timing

**Status:** The implemented baseline is 1600 ms normal / 450 ms Turbo for both
themes. The following rationale describes that baseline retrospectively; there
has been no comparative timing experiment or user study.

**Decision:** Start the visual flip only after a confirmed result. CoinMotion
moves from its current angle through whole turns to the exact target face, uses
cubic ease-out to slow the landing, and a sine-shaped lift for the toss arc.
The earlier requesting state exposes network waiting separately. The coin uses
its existing lift and slowdown without a separate hold or landing bounce.
Flip audio starts with presentation, spin cues track the toss and landing
plays at completion. A short rising win cue follows a positive server payout. Audio
duration never delays acknowledgment. Both themes retain normal/Turbo motion
values while classic/soft select different pitch/gain profiles.

**Options:** A fixed frame-count animation, renderer-independent elapsed-time
motion, or a richer multi-stage anticipation/landing/celebration sequence. The
elapsed-time baseline was implemented; the richer sequence was not tried and
must not be described as a rejected prototype. For payout, an immediate display
was the earlier baseline. A linear count and a short ease-out were considered.
The View now counts from zero to the confirmed amount over 480 ms, rounding
each displayed step to an integer minor unit. An ease-out gives visible progress
early and slows near the final amount. Following the candidate's review, Balance
uses the same count from the last displayed confirmed balance to the confirmed
settlement balance when that balance increases. The View interpolates the two
known endpoints. The Model applies the server balance as soon as settlement
arrives. Losses, Turbo and reduced motion show both final amounts immediately.
If Turbo is enabled during the count, both displays finish. Screen readers
receive the confirmed values apart from the animated digits.

**Why:** 1.6 seconds provides a readable toss/slowdown; 450 ms provides a shorter
version of the same presentation. These are initial tuning values, not measured
preferences. Starting after confirmation avoids implying an outcome while its
request is uncertain. Completion reports round/presentation IDs before the Model
acks; counts/balance use the confirmed settlement. Reduced motion completes
without repeated spins. Delta clamping prevents one long paused frame from
advancing the entire visual sequence.

**Turbo boundary:** Switching Turbo selects duration for subsequent motion steps;
it does not select a new target or issue economic commands. The final face comes
from the existing round even when Turbo is changed during the animation.

**Tried/corrected:** Browser review found excessive portrait scrolling and bet
input synchronization problems; those were corrected. The mobile result row
was initially removed when unsettled and shifted the controls by 33 CSS px.
Keeping it visible with placeholders produced zero movement in the measured
round phases at 390 × 844, 844 × 390 and 1280 × 900. A connected desktop
verification observed a normal 47.50-credit win count up in about 484 ms,
an immediate zero on loss, and an immediate 47.50 on a Turbo win. In a follow-up
normal win, Balance and Payout advanced together from 950.00 and 0.00 to 997.50
and 47.50 across the same 15 observed steps. Turbo displayed both targets in
one step. These are observed behaviors. Perceived timing and alternative landing styles have yet
to be compared with users.

**Revisit:** Compare count and landing timing on a phone. The candidate confirmed
that audio worked during manual play on their phone. The implemented victory
pulse is a 360 ms lift and scale animation using the scene ticker. It leaves
layout fixed and is skipped for Turbo, reduced motion or a hidden tab. Browser
checks verified the pulse on a normal win and its absence on loss and Turbo.
A richer celebration could be compared independently of settlement.

The candidate observed the coin clipping at the top of its toss. The canvas
now reserves room for the full arc and win pulse by fitting the scene once
per resize or theme selection. The canvas dimensions and normal/Turbo
durations are unchanged. This keeps the result and controls stable while
providing enough space for larger coin diameters supported by the manifest.

## D12 — Review AI recommendations and verify corrections

**Status**

The candidate revised two AI proposals about rendering and win presentation.
The AI log records the original proposals, the candidate's reasoning and the
outcomes in entries 2 and 16. [AI_LOG.md](AI_LOG.md)

**Decision**

Use PixiJS for the coin scene, retain semantic HTML controls and show Balance
and Payout counting up together on a normal win.

**Options**

The AI recommended a CSS-transformed coin and initially animated Payout
on its own. The candidate chose PixiJS for the scene and asked to animate
Balance alongside Payout.

**Why**

- **PixiJS for visual scalability.** The candidate chose PixiJS primarily
  to make the scene easier to extend with more sprites, particles and effects.
  PixiJS gives the View precise control of transforms and animation, explicit
  texture management and a central ticker for time-based motion. The MVP View
  boundary keeps those changes in the presentation layer. For a one-coin
  scene, optimized DOM/CSS could deliver similar performance. D03 covers
  the tradeoffs and the scope of the measurements.
- **Balance count-up.** The candidate wanted the credited balance change
  to be visible alongside the win. Both displays use the same animation timer
  and end at the values confirmed by the server. In a desktop run with the
  mock, Payout rose from 0.00 to 47.50 and Balance from 950.00 to 997.50
  across the same 15 sampled updates. [PERFORMANCE.md](PERFORMANCE.md)

**Additional implementation regressions**

- **Invalid bet feedback.** The initial selection guard kept the invalid-bet
  notice when the last accepted amount was restored. An isolated regression
  confirms the notice clears without requesting another quote.
- **Reload selection.** The initial recovery left the controls on 10/Heads
  while presenting an open 25/Tails round. A fresh-Model integration regression
  verifies that the controls now restore the server-confirmed bet and side.

**Revisit**

Profile the PixiJS scene on low-end Android and check the synchronized
count-up with touch and assistive technology.

## D13 — Test protocol/state risk first and name uncovered behavior

**Status:** The release passed 100 tests (37 isolated client, 13 client
integration and 50 supplied mock), four TypeScript checks and the Vite build.
Browser checks cover Settings, both themes, normal wins and losses, and Turbo.
[BASELINE.md](BASELINE.md) records evidence by checkpoint.

**Decision:** Use controlled clocks, fault/delivery controls and a recording View
for state/protocol assertions; use browser smoke checks for actual Pixi playback.

**Options:** Test only the happy path, depend entirely on manual fault injection,
or combine isolated state tests with real-socket integration and browser review.
The combination makes lost replies, timeout after debit and stale completions
repeatable without waiting through real game time.

**Why:** A duplicate debit/ack or invented recovery result is harder to notice
and more consequential than placeholder artwork. Tests therefore concentrate
on authoritative state and economic command counts. Test-only controls stay out
of the production browser entry.

**Covered:** Input/state boundaries, theme rejection, elapsed-time interpolation,
protocol validation, bounded recovery, duplicate replies/commands, drop during
presentation, lost ack, timeout after debit, quote expiry/push/applied mismatch,
heartbeat, replacement, fresh-Model reload selection, INTERNAL rejection without
resend/debit, and quoted estimates across pending/new/pushed/expired quotes and
recovery. BASELINE contains current evidence and separate historical checkpoints.

**Additional loading evidence:** PERFORMANCE.md records three cache-disabled
production reloads on the physical Moto G(60)s with the specified network profile:
2.96 / 4.88 / 2.84 s to first eligible Flip, and 163,186 B initial HTTP transfer.
The prior parallel series measured 3.23 / 2.63 / 3.37 s and 163,356 B initial
HTTP transfer in the last two reloads. All six light-entry reloads were below
three seconds and transferred 164,138 B each. At 1280 × 900 on desktop, two
full HTTP loads on the local mock took 488.5 and 211.3 ms to first eligible Flip,
and a normal round settled once after keyboard activation. Desktop and phone
used different network and measurement conditions. With the measured local
presentation build, six physical-phone reloads reached first eligible Flip in
1.93–2.06 s and transferred 166,132 B in app resources each. [PERFORMANCE.md](PERFORMANCE.md)
records the samples and their limits.

**Not established / why:** General low-end Android/iOS behavior, gameplay frame
times, long-session resource stability, context restoration and a complete
accessibility or security audit need different devices, profiling or dedicated
scenarios. Desktop Chrome checks cover count-up, activation on the first
interaction, and individual sound events. The candidate confirmed audible
playback during manual play on a phone. See [KNOWN_GAPS.md](KNOWN_GAPS.md)
for verification limits.

**Revisit:** Add further lifecycle regressions, then verify each new presentation
feature and the actual target devices. Record device/network/build
conditions with measurements, rather than increasing test counts as a proxy.

## D14 — Treat eager renderer/theme startup as the least validated choice

**Status:** Cache-disabled physical-phone series establish a loading baseline.
The series use the same network profile and distinct demo identities. The
recorded startup fault patterns differ between series.

**Decision:** Start the Model's connection during PixiJS initialization. Attach the
Presenter after the View is ready and use the Model's current snapshot. Continue
to require an available View and valid quote before recording first eligibility.
The serial baseline identified the opportunity to overlap these independent tasks.

**Options:** Eager-load both themes, defer the second theme, reduce initial DPR,
or revisit DOM/CSS for this simple game. The eager theme policy remains in use. The startup change affects when the
connection begins. Deferred themes and lower resolution remain hypotheses.

**Why uncertain:** Low scene complexity does not establish low cold-start cost.
The entry, dynamically loaded renderer chunks, SVG decoding, GPU setup and the
first usable server quote all affect readiness. Viewport emulation and a 60 FPS
cap do not establish low-end phone performance or the three-second target.

**Measured evidence:** On the Moto G(60)s / Android 12 / Chrome 158.0.8127.94,
three production reloads at 1600/750 kbit/s and 150 ms latency, cache disabled and
no CPU emulation, gave 2.96 / 4.88 / 2.84 s until first eligible Flip. The three View marks
were displayed at 2.73 / 2.64 / 2.61 s. The complete initial HTTP transfer
was 163,186 B, including dynamic chunks. Two of three meet the target; the slowest
has additional waiting after View setup. Its exact cause was not correlated with
a server event, so fault injection is only a possible explanation. PERFORMANCE.md
records conditions, definitions and limits.

**Change after measurement:** Parallel startup is implemented. Its reloads
reached the first eligible Flip at 3.23 / 2.63 / 3.37 s. Graphics finished before
the first quote in two reloads. The longest waits occurred at different stages:
2.04 s from socket open to session in reload 1 and 2.05 s from session to quote
in reload 3. Initial HTTP transfer was 163,356 B in reloads 2 and 3.
The parallel median was higher and the maximum lower than in the serial series.
These three samples per build do not establish a speedup under uncontrolled
fault sequences. The slow network phases have no verified fault attribution.

**Follow-up:** Move PixiJS behind a dynamic import so the entry can start the
WebSocket before fetching the View. The Vite entry fell from 314.96 kB to
29.20 kB before gzip, with a separate View chunk. On the same phone and network
profile the new connection started at 0.46–0.49 s, compared with 0.98–1.06 s
in the previous parallel build. Initial HTTP transfer became 164,138 B (+782 B).
First play was below 3 s on all three fault-off and all three fault-on reloads.
One timed reload overlapped a confirmed 2,000 ms quote delay with View setup.
These captures establish the earlier connection and describe the tested
sequences. They leave consecutive reply delays and wider device coverage open.

**Measured presentation build:** With the light entry, six cache-disabled local
reloads met the target at 1.93–2.06 s on the same phone and network profile.
The initial HTTP transfer for app resources was 166,132 B. The mock logged
zero delays in the timed startup replies. The earlier traces and this direct
CDP series used different collection methods and timed fault patterns.

**Published release check:** The first navigation took 2.73 s and transferred
157,748 B for the app. The six reloads had a 3.042 s median and one met the
three-second target. On the two slowest reloads, the View was ready before the
quote arrived. Production logs confirmed a 2,000 ms mock delay on quote in
reload 1 and on welcome in reload 2. On the other reloads the View finished
last, so profiling its startup remains relevant.

**Revisit:** Use larger samples and a consistent, scripted fault sequence when
comparing end-to-end speed across builds. Compare a deferred-theme or lower-resolution variant
only if profiling identifies that cost, retaining comparable before/after evidence.
Measure frame-time percentiles during normal/Turbo flips separately; loading
measurements on one phone do not establish gameplay or general low-end behavior.

## D15 — Show a quoted estimate without turning it into a payout authority

**Status:** Implemented in the Presenter projection and semantic HTML output;
unit, real-server integration and a browser functional check pass.

**Decision:** Show Potential win (estimate) only for an editable, valid selection
with a matching unexpired server quote. Pass the same injected clock to Model and
Presenter. Recompute when state/quote changes; hide the estimate for invalid drafts,
pending quotes, expiry, requesting/presentation or recovery. The actual payout still
comes exclusively from the server round, and settlement never reads this estimate.

**Options:** Omit the required preview, hardcode fixture tiers, or derive a
non-authoritative estimate from the quote already supplied. The third option
fulfills live feedback without predicting a result or choosing a multiplier.

**Why / units:** The supplied mock accepts whole-credit bets and quotes multipliers
in hundredths. Normalize that quoted multiplier to validated integer hundredths,
then multiply by the selected whole credits to obtain safe integer minor units.
Unsupported precision/unsafe totals produce an absent estimate, never a guessed
amount. There is no tier table, outcome RNG, debit, credit or new economic command
in this projection. A quote push can change the estimate before a flip; the round's
applied multiplier and payout remain authoritative even if they differ.

**Input handling:** An invalid draft suppresses the estimate. On blur, the View
restores the accepted bet through the existing Model selection command, clearing
stale invalid feedback and refreshing the displayed estimate without a new quote
request for the same amount.

**Evidence:** Examples include 10 at 1.95x -> 19.50; 25 at 1.90x -> 47.50; a tier
push to 1.85x -> 46.25. Tests cover integer precision/overflow, expiry, pending
quotes and recovery without creating a round. The browser also confirmed hiding
on invalid zero and restoration of 25 / 47.50 on blur. These are functional checks,
not device/network performance measurements.

**Revisit:** If bet precision or quote format changes, revise this display contract
with the server; do not extend its assumptions silently. Keep the payout count-up,
audio and celebrations independent of the estimate and settlement authority.
