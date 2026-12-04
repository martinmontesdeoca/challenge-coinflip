# Coin Flip client architecture — MVP foundation

Status: Model, Presenter, View contract and composition root are implemented.
There is no concrete client View or GamePort adapter in this checkpoint. PixiJS
is selected for the next View change; the original browser panel is unchanged.

## Responsibilities and server boundary

The client uses Model–View–Presenter with a passive View. The supplied server
will remain authoritative for quotes, outcomes, payouts and balances. The Model
coordinates client state; it is not an outcome engine.

```mermaid
flowchart LR
  View["CoinFlipView contract"] -->|"semantic intents / completion"| Presenter
  Presenter -->|"View model / presentation commands"| View
  Presenter -->|"application commands"| Model["CoinFlipApplication"]
  Model -->|"read-only snapshots"| Presenter
  Model -->|"injected GamePort contract"| Port["GamePort"]
  Pixi["PixiJS View: separate change"] -.-> View
  Adapter["Mock adapter: later change"] -.-> Port
  Adapter -.-> Server["Supplied mock: unchanged"]
```

- **Model:** `client/model/coin-flip-application.ts` owns selection, phases,
  server-confirmed snapshots and permitted commands. The injected `GamePort`
  supplies session, quote, round and acknowledgment data. The Model contains no
  DOM, PixiJS, assets, animation duration or payout formula.
- **Presenter:** `client/presenter/coin-flip-presenter.ts` maps snapshots to a
  read-only View model, translates semantic intents and sequences presentation.
  It owns Turbo as a visual preference, not a second balance or result.
- **View contract:** `client/presenter/coin-flip-view.ts` defines render,
  presentation, cancellation, intent subscription and disposal. A future View
  owns controls, graphics, audio and animation; it cannot access transport or
  acknowledge a round directly.
- **Composition:** `client/composition.ts` constructs Model and Presenter from
  an injected View, optional GamePort and optional clock. It owns their disposal.
  Construction renders disconnected state and does not initiate a connection.
- **Transport boundary:** `client/model/contracts.ts` defines semantic data.
  Amounts use integer minor units; the future adapter must validate external
  frames and convert wire units. No server implementation is imported.

## State, completion and cancellation

The discriminated phases are disconnected, connecting, ready, requesting,
presenting, acknowledging, settled, recovering and error. Selection can change
while disconnected or idle. Without an adapter, balance/quote/result stay absent
and economic commands remain inactive.

The coordination code passes a confirmed round to the View. Completion carries
round ID and presentation ID; the Model checks both and changes phase before
requesting acknowledgment. Turbo changes only the View model. Operation scopes
abort and invalidate obsolete asynchronous completions. A lost connection
invalidates presentation; recovery must reconcile through the adapter rather
than resend an uncertain mutation. Session replacement blocks retry.

These round/recovery paths are code awaiting verification against the mock;
this checkpoint does not claim end-to-end settlement or recovery correctness.

## Substitution and verification

Model and Presenter depend on the View interface, not a renderer. The
`RecordingView` used by isolated tests demonstrates that these layers run
without PixiJS, a DOM or a network connection. It is a test collaborator, not an
offline game simulation. Actual graphics substitution is not yet demonstrated.

Strict type checks pass for browser-facing contracts and separately with Node
types and no DOM library. Eight isolated tests cover disconnected state, input
limits, selection intents, Turbo isolation, absent-adapter behavior, operation
invalidation and disposal. Round-flow tests wait for mock integration.
