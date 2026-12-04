# Coin Flip client architecture — connected mock

Status: MVP and PixiJS View are connected to the supplied mock. The server is the
authority for quotes, rounds, payouts and balances. No local outcome or authoritative
payout is generated. A quoted potential-win estimate is presentation only; no
supplied server source/rules were changed.

```mermaid
flowchart LR
  View["PixiCoinFlipView + HTML controls"] -->|"intents / completion"| Presenter
  Presenter -->|"View model / presentation"| View
  Presenter -->|"commands"| Model["CoinFlipApplication"]
  Model -->|"read-only snapshots"| Presenter
  Model -->|"GamePort"| Adapter["MockGamePort + RpcSocket"]
  Adapter <-->|"validated WebSocket messages"| Server["Supplied mock"]
  Recovery["RecoveryCoordinator"] -->|"bounded reconnect"| Model
  View --> Scene["Pixi scene / textures / motion"]
```

## Responsibilities

- **Model:** selection, discriminated phases, confirmed snapshots and command
  eligibility. Amounts are integer minor units. GameFailure distinguishes
  protocol faults from other operation failures; event/settlement reducers keep
  the coordination class focused.
- **Presenter/View:** the existing contract and Presenter remain renderer/network
  independent. A pure Presenter projection derives a labeled potential-win estimate
  from a current matching quote using the injected clock; it cannot settle money.
  DomControls emits intents, PixiCoinScene renders the supplied
  result, CoinMotion interpolates elapsed time and CoinTextures owns assets.
- **MockGamePort:** maps wire units into semantic contracts, maintains the current
  quote, expiry and session ID, and exposes balance/quote/connection events.
- **RpcSocket:** owns one connection, generation, bounded pending-request map,
  request IDs, expected reply types, timeouts, abort cleanup and JSON ping/pong.
  Unmatched/replayed/duplicate replies do not resolve another operation.
- **Composition/runtime:** owns recovery, Presenter, Model, adapter and View.
  The browser entry starts connection and then imports the PixiJS View asynchronously.
  The Presenter attaches to the current Model snapshot once the View is ready.
  An already open round is rendered on attachment. Initialization failure or page
  exit releases the partial runtime.
  Recovery allows three automatic
  retries with backoff/jitter; replacement by another connection is terminal.
- **Local route:** Vite proxies the same-origin /games/coinflip WebSocket to
  localhost:8080. This is local development/preview plumbing, not deployed hosting.

## Reuse for a second game

Coin selection/state, Presenter/View, motion/assets and the coin-flip wire mapping
are game-specific. Scheduler, cancellation and correlation/lifecycle mechanics
are reuse candidates; RpcSocket still imports the coin-flip decoder. A second
game supplies its own Model, contracts, mapping and View, preserving composition
and testing patterns. Extract decoder-independent transport only after shared
needs are demonstrated; compatible theme swapping does not implement new rules.

## Round, recovery and identity

Phases are disconnected, connecting, ready, requesting, presenting,
acknowledging, settled, recovering and error. A fresh quote is required before
placement; expiry refreshes it and quote_changed updates its multiplier.
Applied multipliers come from the round and remain visible if a push was missed.

The View reports round ID and presentation ID on completion. The Model gates
acknowledgment before sending it. Connection loss invalidates presentation.
Recovery loads welcome: an open round is presented again with its confirmed bet/
pick. A known pending acknowledgment plus a resumed same-session snapshot with
no open round uses the confirmed balance to record settlement once. A new or
non-resumed session never inherits this inference. Unknown outcomes are not
invented, and uncertain placements/acknowledgments are not blindly resent.

The unauthenticated mock uses a browser-shared demo player ID and a per-tab
session ID for reload. These are demo identifiers, not production credentials.
Only those identifiers are stored; results and financial authority stay on the
server. Counters cover rounds observed by the current Model, not server history.

## Presentation and evidence

Two validated JSON themes swap local SVGs without changing coordination. A
private ticker uses elapsed time, bounded deltas and reduced-motion preferences;
it stops when idle/hidden. ResizeObserver scales logical coordinates and initial
DPR is capped at 2. Resource destruction and async texture unload have owners.

The View counts a confirmed win from zero to the server payout and animates an
increasing Balance from the previously displayed value to the new confirmed
balance. Both use one cancellable timer. Turbo, reduced motion and loss show the
settled values immediately. The animation has no effect on acknowledgment.

Thirty-three isolated tests and thirteen real-server integration tests pass, with strict
client/Node/tool type checks and a production build. Integration uses the
original server, controlled time and test-only fault/delivery controls outside
the browser bundle. It covers duplicate/late completion, timeout, lost ack,
resume/reload, quote expiry/pushes, heartbeat, session replacement, INTERNAL rejection and live estimates.
Browser checks exercised real Pixi playback/settlement and open-round reload.
The View owns GameAudio and a lazy WebAudioOutput: trusted pointer-up/keyboard
activation, mute/visibility handling, bounded voices and context cleanup. Audio
completion identity survives mute/failure, so it never blocks acknowledgment.
The candidate reports the game works on the connected Moto G(60)s. Navigation/
View/connection/session/quote marks and the first-eligibility measure support
the physical-phone results in PERFORMANCE.md. The current light entry reached
first eligible Flip in 2.74–2.86 s across six reloads with the specified network
profile, three per mock fault setting. A 1280 × 900 desktop check completed one
round with one server acknowledgment. PERFORMANCE.md has local desktop timing
and browser callback intervals. Mobile frame-time coverage, prolonged stability
and confirmation of every audible cue remain open.
