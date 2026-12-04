# Decision log — MVP and PixiJS View checkpoint

These entries describe the current implementation and the candidate's decisions.
The MVP foundation and concrete PixiJS View are implemented as separate changes.
The connection to the supplied mock is not implemented; no round flow has been tested.

## D01 — Keep the supplied mock as the integration authority

**Status:** The supplied mock was inspected and verified during setup. Its source,
fixtures, original browser panel and existing tests remain unchanged.

**Decision:** Build against its contract without moving game rules into the client.
The Model consumes semantic snapshots through an injected GamePort.

**Options:** Extend the earlier multi-game demo, build another server, or use the
provided starter directly.

**Why:** The challenge evaluates a client against a specific server. Keeping the
mock unchanged preserves a reproducible integration boundary. The current checkpoint
adds no WebSocket adapter, alternate server or offline outcome simulation.

**Revisit:** Reassess mappings if the protocol changes or a verified integration
blocker appears; never change server rules to accommodate presentation silently.

## D02 — Recover uncertain rounds instead of blindly retrying bets

**Status:** Coordination hooks are implemented behind GamePort. Network recovery
and economic-flow verification are deferred to the mock integration change.

**Decision:** An uncertain mutation enters an error/recovery state. Explicit
recovery loads an authoritative session snapshot before another economic action;
the Model never resends placement automatically or invents a refund/result.

**Options:** Blind resend, local balance correction, or authoritative reconciliation.

**Why:** Source inspection shows no request-ID command deduplication. The mock
debits on placement, credits on acknowledgment and rejects a repeated ack after
settlement. The foundation uses cancellation/version checks and presentation
identity to reject obsolete completions; the future adapter owns correlation,
timeouts, frame validation and connection mechanics.

**Limit:** A null open round cannot reconstruct an unseen settled result. Replay
is bounded and tracks socket writes rather than browser receipt. A future
adapter must preserve this uncertainty honestly. The current isolated tests
do not establish correct recovery or settlement against the server.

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

**Status:** Model, Presenter and composition from the MVP commit are unchanged.
PixiCoinFlipView now implements the contract. Twelve isolated tests, strict
type checks and the View build pass. No network adapter is included.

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
duplicate settlement and recovery still require mock-backed flow verification.

**Evidence:** The recording View exercises selection, disconnected rendering,
Turbo isolation and disposal without a DOM, PixiJS or network. The concrete
scene also swaps Solar/Jade assets in browser checks without changing those
layers. No second renderer or complete server integration is demonstrated.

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

**Status:** Implemented. Timing math has isolated tests; actual round playback
and completion through the server are not exercised.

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
