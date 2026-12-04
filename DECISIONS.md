# Decision log — connected MVP and PixiJS View

These entries describe the current implementation and the candidate's decisions.
The MVP foundation and concrete PixiJS View are implemented as separate changes.
The supplied mock is now connected through GamePort, with isolated and real-server integration evidence.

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

## D03 — Select PixiJS for the View, without an unmeasured performance claim

**Status:** Selected by the candidate and implemented in the concrete View
using pinned PixiJS 8.23.0. Vite 8.4.1 serves/builds the TypeScript browser entry.

**Decision:** Use PixiJS with TypeScript for the game scene and semantic DOM
controls for critical interactions. Keep the renderer behind CoinFlipView.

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
dependency, download and resource-management costs. No comparative performance
advantage is claimed; build output is available, but first-interaction latency
under the challenge network profile and real-device performance are not measured. Extending presentation does not automatically implement
new game rules.

**References:** [PixiJS Application](https://pixijs.com/8.x/guides/components/application),
[Ticker](https://pixijs.com/8.x/guides/components/ticker) and
[Assets](https://pixijs.com/8.x/guides/components/assets).

**Revisit:** Measure the first concrete View and validate its resource lifecycle
and animation behavior before making performance or mobile-compatibility claims.

## D04 — Model–View–Presenter with a passive View

**Status:** The boundaries are retained with a concrete View and GamePort adapter.
Model/composition add recovery coordination; Presenter and View contract stay
transport independent. Sixteen isolated and ten real-server tests pass.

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

## D05 — Keep theme data visual and texture ownership explicit

**Status:** Implemented and checked with two manifests and browser theme switching.

**Decision:** Versioned JSON themes contain semantic texture IDs, colors, size and
motion durations. A fixed View catalog resolves local SVGs. The asset owner
loads/reuses textures and unloads only after scene destruction.

**Options:** Hardcode filenames throughout the scene, or keep compatible visuals
in validated configuration behind a single texture owner.

**Why:** Compatible art replacement should not alter application coordination.
Rejecting unknown IDs and invalid configuration makes critical asset failures
explicit. The manifest never controls game economics or executes scripts.

**Tradeoff:** Four small SVG faces are loaded at startup for synchronous theme
switching. This is a simple resource policy, not evidence of meeting the
three-second network target. New IDs need explicit catalog registration.

## D06 — One elapsed-time ticker, with semantic controls outside canvas

**Status:** Implemented. Timing math has isolated tests; the connected browser
also exercised real round playback and server acknowledgment.

**Decision:** A private Pixi application ticker advances visual motion in
milliseconds, clamps long gaps and stops while idle/hidden. Critical controls
remain native HTML, with keyboard operation and live status text.

**Options:** Independent animation loops per effect or a single scene clock;
canvas-only input or semantic controls alongside the scene.

**Why:** One clock gives motion a clear owner and cleanup path. Keeping input
semantic permits keyboard use without giving the View authority over outcomes.
Reduced-motion preferences skip repeated spins; Turbo changes duration only.

**Tradeoff:** DOM and canvas share layout responsibilities. Input drafts must
not enable a command for an amount different from the Model's selection.
Browser review found and corrected draft synchronization: input events update
the Model; invalid drafts block play and restore the last valid amount on blur.

## D07 — Validate/correlate WebSocket data in the GamePort adapter

**Status:** Implemented and exercised against the unchanged supplied server.

**Decision:** MockGamePort translates the wire contract into semantic snapshots
and integer minor units. RpcSocket correlates unique request IDs and expected
reply types, removes completed/aborted entries, ignores unmatched duplicates/
replays and bounds frames, pending requests and timeouts.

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

## D08 — Resume the demo session and bound reconnection

**Status:** Implemented; drop, reload, lost-ack and replacement cases pass.

**Decision:** Store a demo player ID in localStorage and its per-tab session ID
in sessionStorage. Load welcome after reconnect/reload. Replay a confirmed open
round with its server bet/pick and a new presentation identity. Stop automatic
recovery after three retries (500/1000/2000 ms plus up to 150 ms jitter);
permit explicit retry. A replaced
connection is terminal and must not compete with the new tab.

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
