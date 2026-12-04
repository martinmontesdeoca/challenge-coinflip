# Decision log — working draft

Entries describe their current status. Proposed implementation is not evidence
that a feature exists. The final log must cover the guided questions in the brief
with the candidate's own reviewed reasoning.

Current scope: four initial entries, not the final requested 8–15. Rendering and
recovery implementation remain pending. Guided topics still needing concrete
experience include fault/reconnect UX, DevTools threats and production identity,
animation timing/Turbo, asset loading, actual client tests and measurements, and
the least-certain implementation choice. Do not fill those with invented results.

## D01 — Keep the supplied mock as the integration authority

**Status:** The supplied mock has been inspected and verified; the custom client
has not been implemented.

**Decision:** Treat the supplied mock as the demo's integration authority, keep
its rules unchanged and build the client against its WebSocket contract.

**Options:** Extend the existing multi-game demo, build another server, or use the
provided starter directly.

**Why:** The challenge evaluates a client against a specific server. Keeping the
mock unchanged makes failures reproducible and preserves a useful baseline.
The previous demo can inform reasoning, but its contracts are different.

**Revisit:** Reassess the client mapping if the agreed protocol changes or a
verified integration blocker appears. Changing server rules to make presentation
work would stop exercising the same contract and must not be hidden as a client fix.

## D02 — Recover uncertain rounds instead of blindly retrying bets

**Status:** Proposed client policy supported by source inspection; not implemented.

**Proposed policy:** After a lost/uncertain placement or acknowledgment, reconcile
using the resumed `welcome` before permitting another economic command. Never infer
failure from a timeout or generate a client outcome.

**Options:** Blind resend, client-side balance correction, or authoritative recovery.

**Why:** Source inspection shows no `reqId` command deduplication. `ack_round`
prevents a second credit but returns an error for an already-acked round.
Recovery must distinguish an open round from an acknowledgment that already
settled, and ignore stale/duplicate replies consistently.

**Limit:** A null open round alone cannot prove an uncertain placement failed or
reconstruct its unseen result. Replayed replies are bounded and track socket
writes rather than browser receipt. The client must show the confirmed snapshot
and an honest recovery status without inventing the missing outcome. This is a
design constraint identified in source review, not a tested client behavior.

**Revisit:** Safe retries if a future server supplies explicit idempotency,
session durability and round-query guarantees. `userId` and deterministic mock
session identifiers are not production authentication.

## D03 — Evaluate a small TypeScript client before adding a renderer

**Status:** AI recommendation awaiting implementation choice and candidate review.

**Proposal:** TypeScript with semantic DOM controls and a CSS-transformed coin,
with transport/application/presentation responsibilities separated. Use no
client-side tier tables or economic randomization.

**Options:** DOM/CSS, PixiJS or a 3D renderer.

**Why:** One coin and a few controls are a small rendering problem, and the
three-second mobile-start target favors a small critical path. DOM controls also
provide an accessible input surface. This is reasoning, not a measured claim
that DOM will outperform PixiJS on a low-end phone. CSS depth/landing quality
must be validated before committing to it.

**Tradeoff:** Gives up a scene graph, unified canvas effects and a familiar game
rendering toolchain. Those may matter more for a larger catalog or richer games.

**Revisit:** Measure the first working animation and bundle; use a renderer if it
solves an observed presentation or performance need. For a five-person team and
twenty games, agree shared transport, lifecycle, asset and testing contracts
before standardizing a rendering engine for all games.

## D04 — Model–View–Presenter with a passive View

**Status:** Candidate-proposed architecture direction, documented for
implementation. The detailed contracts and test plan remain proposals.

**Decision:** Separate a client application Model, a Presenter and a passive
View. The Model owns state transitions and allowed commands against the supplied
server. The Presenter maps confirmed state into a View model and animation
commands. The View owns controls, graphics and animations through a small contract.

**Options:** A renderer-bound controller, a View that owns game coordination,
or explicit MVP boundaries with a transport adapter behind the Model.

**Why:** The candidate wants to replace graphics and animations without changing
round coordination. Keeping DOM/PixiJS APIs, asset paths and timing out of the
Model/Presenter permits alternative Views and tests that do not need rendering.
The Model still does not generate results or calculate authoritative payouts.

**Tradeoff:** Requires a View model, explicit intents and completion contracts.
Keep these small rather than building a general framework for hypothetical games.
The Presenter must not become a renderer wrapper containing all application logic.

**Completion contract:** The View reports completion with round ID and
presentation token. The Presenter forwards it; the Model validates the current
round and phase before acknowledgment. Duplicate/stale completions and Turbo
must not create another bet or repeat settlement. This is a design requirement,
not a verified implementation guarantee.

**Revisit:** Implement one playable slice, then check the separation with a fake
View and controlled transport. Measure the first renderer and demonstrate visual
substitution before claiming that it works. Proposed boundaries and reuse for a
second game are described in `ARCHITECTURE.md`.
