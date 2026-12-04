# Coin Flip architecture

The supplied mock decides quotes, outcomes, applied multipliers, payouts and
balances. The TypeScript client coordinates each round and presents the
confirmed values.

```mermaid
flowchart LR
  View["HTML controls and PixiJS"] -->|"intents / completion"| Presenter
  Presenter -->|"View model / presentation"| View
  Presenter -->|"commands"| Model["CoinFlipApplication"]
  Model -->|"read-only snapshots"| Presenter
  Model -->|"GamePort"| Adapter["MockGamePort and RpcSocket"]
  Adapter <-->|"validated WebSocket messages"| Server["Supplied mock"]
  Recovery["RecoveryCoordinator"] -->|"bounded reconnect"| Model
```

## Layers and lifecycle

- **Model:** Tracks selection, round phases and confirmed snapshots. It gates
  placement on a valid quote, works in integer minor units and owns settlement
  identity.
- **Presenter:** Converts View intents to Model commands. It projects the
  labeled potential-win estimate from the matching server quote. The
  actual payout comes from the confirmed round.
- **View:** HTML provides controls and values. PixiJS renders the supplied
  coin result. The View owns the toss, win pulse, synchronized count-up,
  visual themes and gesture-activated audio. Spin cues follow elapsed animation
  progress, and count cues follow the shared display counter. Theme profiles
  select a synthesized music loop. Turbo and reduced motion affect presentation
  timing. Resources are released on disposal.
- **Server adapter:** MockGamePort translates wire data and owns quotes and
  the demo session. RpcSocket correlates replies, validates messages and
  owns timeouts, connection generations and client ping/pong.
- **Composition:** The browser starts the connection before fetching PixiJS.
  The Presenter attaches to the current Model snapshot when the View is
  ready. Vite proxies `/games/coinflip` locally. Netlify Server runs the same
  mock on that path over WSS. One instance holds demo sessions in memory.

## Round recovery and settlement

On completion the View reports round and presentation IDs. The Model gates
acknowledgment and updates the confirmed balance. A lost socket invalidates
presentation. On reconnect, `welcome` restores any open round and its original
bet, pick and multiplier. A resumed same-session snapshot can reconcile a
known pending acknowledgment using the confirmed balance. Uncertain placements
remain subject to server reconciliation. Recovery is bounded with backoff.
The demo uses a browser-shared player ID and a per-tab session ID.

## Reuse for a second game

The coin-flip rules, Presenter, wire mapping and View are game-specific.
A second game would supply those pieces and reuse composition, scheduler,
cancellation and lifecycle patterns. RpcSocket still imports the coin-flip
decoder. A second protocol would inform whether a shared transport
abstraction is worthwhile.

[Functional evidence](BASELINE.md) and [performance measurements](PERFORMANCE.md).
