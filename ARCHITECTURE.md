# Coin Flip client architecture — MVP and PixiJS View

Status: Model, Presenter, composition root and concrete PixiJS View are
implemented. The browser root supplies no GamePort: the screen is disconnected,
economic fields are absent and playing is disabled. The mock adapter is separate.

## Responsibilities and boundaries

```mermaid
flowchart LR
  View["PixiCoinFlipView + semantic HTML controls"] -->|"intents / completion"| Presenter
  Presenter -->|"View model / presentation commands"| View
  Presenter -->|"commands"| Model["CoinFlipApplication"]
  Model -->|"read-only snapshots"| Presenter
  Model -->|"GamePort contract"| Port["No adapter supplied"]
  View --> Scene["Pixi scene + texture owner + motion"]
  Adapter["Future mock adapter"] -.-> Port
  Adapter -.-> Server["Supplied server: authority"]
```

- **Model:** `client/model/` owns selection, discriminated phases, confirmed
  snapshots and command eligibility. GamePort supplies session, quote, round and
  settlement data in integer minor units. The Model contains no renderer, assets,
  animation durations, local outcomes or payout formula.
- **Presenter:** `client/presenter/` maps snapshots into a read-only View model,
  translates semantic intents, sequences presentation and owns the Turbo
  preference. It depends on CoinFlipView, without DOM/PixiJS imports.
- **View:** `client/view/pixi-coin-flip-view.ts` implements that contract.
  DomControls renders semantic inputs, pressed buttons and live status text;
  PixiCoinScene owns sprites, a private application/ticker and resizing.
  CoinMotion performs only elapsed-time interpolation.
- **Assets:** CoinTextures owns four local SVG textures. Two validated,
  versioned JSON themes reference semantic IDs and visual parameters only.
  Scenes reuse these textures and never destroy them; the owner unloads after
  scene destruction. Missing/invalid critical resources produce a loading error.
- **Composition:** `client/game/main.ts` creates the View and passes it to the
  existing root in `client/composition.ts`. Model, Presenter and their contract
  remain unchanged from the MVP commit. No mock, socket or simulation is created.

## State, presentation and lifecycle

Phases are disconnected, connecting, ready, requesting, presenting,
acknowledging, settled, recovering and error. Balance, multipliers and results
must come through the future validated adapter, never the View.

Presentation commands contain the supplied result, round ID and presentation
ID. Completion reports those identities; the Model gates acknowledgment.
These coordination paths await mock-backed verification. Turbo alters visual
timing only. A single private ticker advances motion using elapsed milliseconds
with a bounded delta; reduced motion completes without repeated spins. The ticker
stops while idle/hidden. ResizeObserver uses proportional logical coordinates;
initial renderer resolution is capped at DPR 2 and requests WebGL.

Scene cancellation clears its completion command. Disposal aborts DOM/media/
visibility listeners, disconnects resize observation and destroys the scene
before requesting owned texture unload; async unload failures are reported.
The page root disposes on pagehide and reloads a restored cached document.
These lifecycle mechanisms are code, not a prolonged device-stability result.

## Demonstrated scope

The same scene displays Solar/Jade assets without changing Model or Presenter.
The recording View still exercises MVP without DOM/PixiJS; this does not prove
a second renderer. Twelve isolated tests cover MVP boundaries, theme validation
and pure timing math. Browser checks covered disconnected controls, keyboard
selection, input rejection/recovery and theme switching. Emulated 390×844 fits
without scrolling; desktop and landscape use two columns. Landscape can scroll
vertically. No round, settlement, network recovery or real-phone test was run.
