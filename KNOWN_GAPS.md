# Known gaps

The first section records implementation boundaries and their rationale.
The following sections record open verification and delivery work.

## Existing boundaries and their rationale

| Boundary / choice already present | Reason and consequence | Revisit trigger |
| --- | --- | --- |
| One coin-flip game with MVP boundaries; no generic multi-game engine | Keeps graphics replaceable without speculative framework code. The transport still imports a coin-flip decoder. | A second real mechanic establishes which contracts are actually shared; see D04/D09. |
| Two local SVG themes and one elapsed-time coin scene | Demonstrates compatible visual replacement and clear asset ownership with a small original asset catalog. It does not provide new mechanics or a full art pipeline. | More symbols/effects or a measured loading/resource problem. |
| One WebGL renderer | One renderer path limits implementation scope. A dependency supporting other renderers does not establish application support for them. | Test target devices, context-loss behavior and an explicit fallback strategy. |
| Counters cover the current Model's observed rounds | The protocol provides an open round and balance, not a historical win/loss aggregate. A new page cannot reconstruct all previous totals honestly. | A server history/aggregate contract; do not persist local counters as authoritative history. |
| Supplied mock source, rules and fixtures remain unchanged | Preserves the challenge's integration authority. Client validation/recovery stays in the adapter and Model. | A separately reviewed protocol or dependency change, not a silent workaround in game presentation. |

## Physical-phone verification still open

| Check | Current evidence | Next verification |
| --- | --- | --- |
| Current round presentation and Settings | Chromium viewport checks cover synchronized count-up, stable controls, the full toss and theme switching across the presentation checkpoints. | Check the current build on the physical phone, including the toss, pulse and Settings interactions. |
| Audio after the first tap | Desktop Chrome verified Web Audio playback events for controls, rotation, count-up and both theme loops with the supplied mock. | Confirm audible output, the music/effects mix and mute behavior on the physical phone. |
| Slow replies during startup | The measured presentation build met the three-second target on all six timed reloads. The startup replies in those runs had zero injected delays. An earlier light-entry sample included one delayed quote. | Use a repeatable delay sequence on the current build to quantify startup under consecutive slow replies. See [PERFORMANCE.md](PERFORMANCE.md). |

## Delivery and validation still incomplete

- **Performance coverage:** [PERFORMANCE.md](PERFORMANCE.md) now records the physical-phone
  loading results, exact network/cache conditions and initial HTTP transfer including
  chunks (163,186 B serial, 163,356 B prior parallel, 164,138 B light entry
  and 166,132 B for the measured presentation build). That build has three
  measured reloads per fault setting. Desktop has a full-round check and one
  normal-round browser callback sample. Mobile
  frame times, CPU/GPU cost, memory, thermal stability and public-host loading
  remain unmeasured.
- **Hosted demo:** The [production site](https://coinflip-challenge-montesdeoca.netlify.app/) serves
  the Vite client and mock on the same origin. A browser round and WebSocket
  open-round recovery passed. Public-host loading measurements and audible
  playback on the physical phone remain open.
- **Physical devices:** The connected Moto G(60)s (Android 12, Chrome 158.0.8127.94)
  loads the audio build through USB; the candidate reports the game works on it.
  That device was measured on the serial, prior parallel, light-entry and
  current presentation builds. See PERFORMANCE.md. Neither its functional report nor those loading samples establish
  gameplay FPS, memory/thermal stability or general low-end Android/iOS compatibility.
- **Fault coverage:** Thirteen real-server client integration cases now include a
  dedicated INTERNAL rejection/recovery case and live quote estimates. They cover
  these paths, not every possible error or a complete security audit.
- **Lifecycle and accessibility:** Keyboard/native controls and reduced-motion/
  visibility handling exist. Long-session resource stability, graphics context
  loss/restoration, real mobile background/resume and assistive-technology review
  have not been comprehensively verified. There is no automated browser E2E or
  visual-regression suite establishing all presentation behavior.
- **Effort record:** [TIME_LOG.md](TIME_LOG.md) records the candidate's 11:00 start
  and the ongoing interval. The active total requires the breaks, preparation
  time and the final end time.

The reason for naming these limits is that work so far established MVP, a replaceable
View and authoritative server integration first. That ordering does not waive
requirements. D13 describes the evidence and why existing checks cannot establish
the remaining properties; D14 records the loading evidence and next investigation.

## Protocol and production boundaries

The demo accepts browser-controlled user/session identifiers. It has no production
authentication/authorization guarantee and must not be presented as ready for real
money. Backend identity, durable economic records, idempotency/reconciliation and
deployment protections require a separate production contract; D10 distinguishes
backend responsibilities from client work.

A lost response is not proof that a command failed. The client reconciles welcome
and does not blindly resend an uncertain place/ack. With a known pending ack and
a resumed same-session snapshot, it can reconcile that known settlement; an unknown
settled outcome cannot be reconstructed from a null openRound or a balance alone.
The supplied protocol does not provide a durable arbitrary-round lookup guarantee.

The fork pins `ws` 8.23.0, the patched 8.x release. The dependency audit
reported zero advisories for this lockfile. The hosted mock still uses
in-memory sessions and demo identifiers. A server restart can reset the
session. [Maintainer advisory](https://github.com/websockets/ws/security/advisories/GHSA-37g9-w4hg-h9qr).

## Closed in the live potential-win step

- Potential win is now a labeled quote-derived estimate, with absent values for
  unavailable/stale/invalid selections. Unit and real-server tests exercise bet,
  quote push, expiry and recovery; the browser confirmed live/invalid/restored values.
- INTERNAL rejection now has a dedicated real-server case: recoverable state,
  unchanged confirmed balance, no invented round/count and no automatic bet resend.

[BASELINE.md](BASELINE.md) records those earlier checks and later presentation
checks, with the viewport and build identified at each checkpoint. The current
client suite has 34 isolated tests and 13 real-server cases.
