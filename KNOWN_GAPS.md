# Known gaps — connected mock checkpoint

This is a status report, not a declaration that every unfinished feature has been
removed from scope. The candidate requested documentation first and PERFORMANCE.md
last. No additional omission of an expected game feature is approved by this file.
Update these entries as implementation and verification advance.

## Existing boundaries and their rationale

| Boundary / choice already present | Reason and consequence | Revisit trigger |
| --- | --- | --- |
| One coin-flip game with MVP boundaries; no generic multi-game engine | Keeps graphics replaceable without speculative framework code. The transport still imports a coin-flip decoder. | A second real mechanic establishes which contracts are actually shared; see D04/D09. |
| Two local SVG themes and one elapsed-time coin scene | Demonstrates compatible visual replacement and clear asset ownership with a small original asset catalog. It does not provide new mechanics or a full art pipeline. | More symbols/effects or a measured loading/resource problem. |
| WebGL is the requested renderer | One renderer path limits implementation scope. A dependency supporting other renderers does not establish application support for them. | Test target devices, context-loss behavior and an explicit fallback strategy. |
| Counters cover the current Model's observed rounds | The protocol provides an open round and balance, not a historical win/loss aggregate. A new page cannot reconstruct all previous totals honestly. | A server history/aggregate contract; do not persist local counters as authoritative history. |
| Supplied mock source, rules and fixtures remain unchanged | Preserves the challenge's integration authority. Client validation/recovery stays in the adapter and Model. | A separately reviewed protocol or dependency change, not a silent workaround in game presentation. |

## Expected game behavior still incomplete

These are requirements to finish or explicitly discuss with the candidate. Their
absence is not a decision to omit them from the final submission.

| Requirement | Current state | Impact / next verification |
| --- | --- | --- |
| Payout count-up and win/loss feel | The server payout appears directly after settlement; there is no count-up or distinct celebration sequence. | Add presentation-only interpolation; it must not calculate/credit an authoritative payout or duplicate completion. |
| Flip, landing and win audio after first tap | No audio implementation or sound assets exist. | Add gesture unlock, sound timing and failure/pause handling; verify in mobile browsers. |
| First interactive within 3 seconds on the specified mobile network | Startup progress exists, but the target has not been measured. Progress covers textures/scene, not complete network bytes or quote readiness. | Measure the production first load at 1.6 Mbps down / 750 kbps up / 150 ms latency. Performance work is the final step, not this update. |

## Delivery and validation still incomplete

- **PERFORMANCE.md:** Not created yet, at the candidate's request to do performance
  last. It must report the measured device/emulation, complete first-load size,
  conditions, results and any change supported by before/after evidence. Existing
  main-JS build sizes in BASELINE are not complete startup measurements.
- **Public URL or real-phone recording:** Neither is included. Localhost previews
  and desktop viewport emulation do not fulfill that delivery item. Deployment
  needs an appropriate WebSocket route and an explicitly reviewed security boundary.
- **Physical devices:** Portrait/landscape and desktop were checked through browser
  viewports; low-end Android and iOS behavior are not established. No physical-device
  FPS, memory, thermal or cold-start result is claimed.
- **Fault coverage:** Twelve real-server client integration cases now include a
  dedicated INTERNAL rejection/recovery case and live quote estimates. They cover
  these paths, not every possible error or a complete security audit.
- **Lifecycle and accessibility:** Keyboard/native controls and reduced-motion/
  visibility handling exist. Long-session resource stability, graphics context
  loss/restoration, real mobile background/resume and assistive-technology review
  have not been comprehensively verified. There is no automated browser E2E or
  visual-regression suite establishing all presentation behavior.
- **Effort record:** TIME_LOG retains the declared 11:00 start. Pauses/end time and
  cumulative active effort are not verified; the 12-hour budget must not be
  reported as checked on the basis of elapsed chat time.

The reason for naming these limits is that work so far established MVP, a replaceable
View and authoritative server integration first. That ordering does not waive
requirements. D13 describes the evidence and why existing checks cannot establish
the remaining properties; D14 gives the proposed measurement method.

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

The previous dependency audit found a high advisory in the starter's ws@8.22.1,
[GHSA-37g9-w4hg-h9qr](https://github.com/websockets/ws/security/advisories/GHSA-37g9-w4hg-h9qr).
It remains unresolved in this client checkpoint; BASELINE records the original
finding and the maintainer's patched 8.x release. Preserving the starter for this
change is not evidence that the dependency is safe or that the audit is clean.

## Closed in the live potential-win step

- Potential win is now a labeled quote-derived estimate, with absent values for
  unavailable/stale/invalid selections. Unit and real-server tests exercise bet,
  quote push, expiry and recovery; the browser confirmed live/invalid/restored values.
- INTERNAL rejection now has a dedicated real-server case: recoverable state,
  unchanged confirmed balance, no invented round/count and no automatic bet resend.

Current evidence is 19 isolated / 12 real-server cases, independent type checks
and a production build. The browser functional check used the available 494x893
viewport; it is not a new 390x844 or physical-device result. No security audit,
physical-device run or performance measurements were added. Earlier milestones
in BASELINE remain historical evidence, not coverage of absent features.
