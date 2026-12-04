# Decision log — MVP foundation checkpoint

These entries describe the current implementation and the candidate's decisions.
The MVP foundation is implemented. The concrete PixiJS View and the connection
to the supplied mock belong to separate changes; no round flow has been tested.

## D01 — Keep the supplied mock as the integration authority

**Status:** The supplied mock was inspected and verified during setup. Its source,
fixtures, original browser panel and existing tests remain unchanged.

**Decision:** Build against its contract without moving game rules into the client.
The Model consumes semantic snapshots through an injected GamePort.

**Options:** Extend the earlier multi-game demo, build another server, or use the
provided starter directly.

**Why:** The challenge evaluates a client against a specific server. Keeping the
mock unchanged preserves a reproducible integration boundary. The MVP checkpoint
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

**Status:** Selected explicitly by the candidate. Not installed or implemented
in the MVP foundation checkpoint; the concrete View is a separate change.

**Decision:** Use PixiJS with TypeScript for the game scene and semantic DOM
controls for critical interactions. Keep the renderer behind CoinFlipView.

**Options:** DOM/CSS, PixiJS or a 3D renderer. The earlier AI recommendation to
start with a CSS-transformed coin was superseded by the candidate's selection.

**Why:** PixiJS gives precise sprite, transform, animation and effect control;
a scene structure that can grow to particles and additional elements; explicit
texture loading, reuse and disposal; and a ticker for elapsed-time animation.
These capabilities suit professional HTML5 game development while MVP keeps
visual representation separate from game coordination.

**Tradeoff:** For one coin, optimized DOM/CSS may perform similarly. PixiJS adds
dependency, download and resource-management costs. No comparative performance
advantage is claimed; loading and device performance must be measured when the
concrete View exists. Extending presentation does not automatically implement
new game rules.

**References:** [PixiJS Application](https://pixijs.com/8.x/guides/components/application),
[Ticker](https://pixijs.com/8.x/guides/components/ticker) and
[Assets](https://pixijs.com/8.x/guides/components/assets).

**Revisit:** Measure the first concrete View and validate its resource lifecycle
and animation behavior before making performance or mobile-compatibility claims.

## D04 — Model–View–Presenter with a passive View

**Status:** Implemented as Model, Presenter, semantic View contract and composition
root. Eight isolated tests and strict type checks pass. No concrete View or
network adapter is included in this checkpoint.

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
Turbo isolation and disposal without a DOM, PixiJS or network. These tests do not
prove graphics substitution or complete server integration.
