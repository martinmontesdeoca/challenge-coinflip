# Coin Flip client architecture — MVP design

Status: candidate-proposed design direction, not implemented. The concrete
contracts below are proposed; the rendering engine remains undecided.

## Responsibilities and server boundary

The client uses Model–View–Presenter with a passive View. The server remains the
authority for quotes, outcomes, payouts and balances; the client Model is an
application model, not a local game-outcome engine.

```mermaid
flowchart LR
  View["View: controls, graphics, animation"] -->|"intents / presentation finished"| Presenter
  Presenter -->|"view model / animation commands"| View
  Presenter -->|"application commands"| Model["Model: round state and allowed actions"]
  Model -->|"read-only snapshots"| Presenter
  Model -->|"GamePort requests"| Adapter["WebSocket adapter"]
  Adapter -->|"validated replies / pushes"| Model
  Adapter <-->|"single WebSocket"| Server["Supplied mock server"]
```

Arrows show runtime flow. Model and Presenter do not import a concrete renderer.

- **Model (`CoinFlipApplication`):** owns client transitions, the latest
  server-confirmed snapshot and allowed commands. Uses an injected `GamePort`
  for quotes, placement, acknowledgment and recovery. Exposes read-only state;
  has no DOM/PixiJS, texture, animation-duration or payout-rule dependency.
- **Presenter (`CoinFlipPresenter`):** binds semantic intents, calls Model
  commands and maps snapshots to a View model and presentation commands. It
  owns presentation sequencing, not a second authoritative balance or outcomes.
  Depends on a small `CoinFlipView` contract, not DOM or PixiJS APIs.
- **View:** renders the View model, emits intents and plays a confirmed result.
  Owns graphics, motion, sound effects and their cleanup. It does not access the
  socket, decide awards or acknowledge rounds. Compatible visual assets and
  motion settings are View configuration; their filenames do not reach the Model.
- **WebSocket adapter:** implements `GamePort`, validates external messages and
  owns socket correlation, heartbeat and connection mechanics. Supplies
  authoritative data without deciding application or visual transitions.

## Completion, Turbo and recovery

The proposed Model phases are connecting, ready, requesting, presenting,
acknowledging, settled and recovering/error. During requesting the View may play
anticipation, but cannot land on a result it has not received. The Presenter
passes a confirmed result to the View. Completion carries a round identifier
and presentation token; the Model verifies the current round/phase and permits
only one in-flight acknowledgment. Turbo/skip changes presentation duration,
not the result, payout or settlement count. Interruption invalidates old
presentation callbacks before recovery; recovery follows the server snapshot.
Duplicate, late and already-settled replies must not start another celebration
or repeat settlement. These are implementation requirements, not passed tests.

## Substitution, reuse and planned verification

A composition root will construct the adapter, Model, Presenter and one concrete
View and own their disposal. Swapping compatible graphics changes View data;
swapping DOM/CSS for PixiJS changes the View adapter and composition. This promise
must be verified, not inferred from the pattern name. No generic framework or
second renderer is needed before the first playable flow.

The round model, coin presentation and Presenter are game-specific. A second
game can reuse proven connection/correlation, scheduling and lifecycle helpers
while defining its own semantic application and View contracts.

Planned checks: Model tests with controlled transport/clock; Presenter tests with
a recording View; integration against the supplied mock; landing on either side
from either starting side; skip, repeated completion and interruption without
extra economic commands. View substitution and real-phone behavior remain to test.
