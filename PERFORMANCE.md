# Performance — physical-phone loading

Measured on the physical Moto G(60)s on 2026-12-04. With the challenge's
network profile, the public Netlify build enabled Flip in **2.73 s** on the
first navigation. The six reloads ranged from **2.987 to 3.879 s** with a
**3.042 s median**. One reload met the three-second target. The first
navigation transferred **157,748 B** for the app and **172,963 B** including
the browser's favicon request.

## Public Netlify release on the Moto G(60)s

The [public release](https://coinflip-challenge-montesdeoca.netlify.app/) used
source checkpoint 3b97463, entry index-zUHg5iI_.js and View chunk
pixi-coin-flip-view-Ccm6i1Hg.js. Chrome 158.0.8127.94 on Android 12 opened
one new tab and then reloaded it six times. The viewport was 387 × 785 CSS px
on the first navigation and 387 × 761 on reloads. USB was used for CDP
collection. Chrome loaded the public HTTPS origin over HTTP/2.

Applied the same 1,600 kbit/s down, 750 kbit/s up and 150 ms latency as the
local series. HTTP cache was disabled and CPU ran at 1×, with no performance
trace, screencast or viewport emulation. The tab remained visible and each
accepted sample reached an enabled Flip. The published mock had faults
enabled. Measurements used the existing Chrome profile and did not reset
DNS, TLS or the server between visits.

All timing columns are milliseconds from navigation. Transfer is in bytes
from CDP Network events through startup, including compressed responses.

| Visit | Socket open | Session ready | Quote ready | View ready | First eligible Flip | App transfer | HTTP total | Mock startup delay |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| First navigation | 1,409.3 | 1,669.3 | 1,908.5 | 2,715.9 | **2,725.6** | 157,748 | 172,963 | None |
| Reload 1 | 1,052.8 | 1,267.7 | 3,528.3 | 2,841.2 | 3,533.2 | 157,282 | 172,429 | 2,000 ms on quote |
| Reload 2 | 1,287.0 | 3,629.4 | 3,874.5 | 3,094.8 | 3,879.0 | 157,722 | 172,913 | 2,000 ms on welcome |
| Reload 3 | 1,751.4 | 2,083.2 | 2,347.0 | 3,031.8 | 3,039.6 | 157,201 | 172,349 | None |
| Reload 4 | 1,218.4 | 1,451.6 | 1,759.3 | 3,040.3 | 3,045.0 | 157,747 | 172,939 | None |
| Reload 5 | 1,174.0 | 1,389.6 | 1,709.8 | 2,982.8 | 2,987.2 | 157,172 | 172,319 | None |
| Reload 6 | 1,222.4 | 1,463.3 | 1,779.0 | 3,012.4 | 3,016.9 | 157,745 | 172,937 | None |

Each visit loaded 12 uncached app responses with HTTP 200 and 548,435 B of
decoded app bodies. The first navigation served 11 of those app responses
with Brotli. The HTTP total also includes favicon.ico, an HTTP 200 response
that added 15,215 B on the first visit and 15,147–15,192 B per reload.
WebSocket payloads are outside these HTTP totals.

The production server logs matched the seven hello and quote exchanges in
the capture. The mock deliberately delayed the quote by 2,000 ms on reload 1
and welcome by 2,000 ms on reload 2. Its fixture gives each eligible reply a 15% chance of
that delay. In both samples, Flip waited for the initial quote after
the View was ready. On the four other reloads, the View was the last
prerequisite, at 2.983–3.040 s.

The local series used a local proxy and controlled mock instances. The hosted
series includes a different network path, so the comparison does not isolate
the contribution of the hosting platform.

## Local presentation build on the Moto G(60)s

Across six cache-disabled local reloads, first eligible Flip ranged from
**1.93 to 2.06 s**. Each reload transferred **166,132 B** for the app and
157 B for the browser's favicon request.

The production build used entry `index-BKRYbVun.js` and View chunk
`pixi-coin-flip-view-6twYsiYi.js`. Chrome 158.0.8127.94 on Android 12 reported a
387 × 785 CSS pixel viewport during the measurements. Both local previews
served identical app assets through USB, with separate supplied mock instances
using the same fixture and seed. A warm-up navigation preceded each series.

Chrome DevTools Protocol applied 1,600 kbit/s down, 750 kbit/s up and 150 ms
latency to each test page. HTTP cache was disabled and CPU rate was 1×. No
device emulation, screencast, screenshot capture, memory sampling or Performance
trace ran during the timed reloads. The run read the existing User Timing marks
and the HTTP network events directly from the device. Before accepting each
sample, it verified an Android page visible on the phone and an enabled Flip.
[Chrome throttling profiles](https://developer.chrome.com/docs/devtools/settings/throttling/)
and [CDP Network reference](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Network.pdl).

All times below are milliseconds from navigation.

| Mock faults | Reload | DOMContentLoaded | Load event | Connect starts | Socket open | Session ready | Quote ready | View ready | First eligible Flip |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Off | 1 | 444.3 | 452.6 | 440.6 | 604.8 | 644.3 | 665.6 | 1,928.1 | 1,930.8 |
| Off | 2 | 448.9 | 453.2 | 446.9 | 606.0 | 629.5 | 659.0 | 2,059.3 | 2,063.6 |
| Off | 3 | 471.7 | 478.5 | 470.3 | 631.2 | 662.3 | 692.0 | 1,976.4 | 1,977.6 |
| On | 1 | 500.0 | 505.3 | 497.7 | 663.9 | 694.3 | 731.7 | 1,993.5 | 1,994.7 |
| On | 2 | 470.3 | 477.5 | 469.1 | 628.6 | 667.4 | 689.6 | 1,966.5 | 1,967.8 |
| On | 3 | 461.7 | 466.0 | 460.4 | 630.6 | 661.8 | 691.0 | 1,975.4 | 1,976.7 |

| Metric | Faults off | Faults on |
| --- | ---: | ---: |
| Median first eligible Flip | 1.98 s | 1.98 s |
| Slowest first eligible Flip | 2.06 s | 1.99 s |
| Reloads below 3 s | 3 of 3 | 3 of 3 |
| Injected delays on welcome or first quote | 0 | 0 |

The mock logs confirmed the configuration and the absence of injected delays
in those startup replies. In every timed reload, the quote was ready before
the View, and Flip became eligible 1.2–4.3 ms after View readiness. Earlier
light-entry captures include a timed 2,000 ms injected quote delay. This
series used direct CDP collection, and the earlier series recorded Performance
traces. The timing difference between series cannot be attributed to the UI
changes alone.

### First-load size for the measured presentation build

| Metric | Per reload |
| --- | ---: |
| Successful HTTP responses for startup | 12 (HTML, CSS and 10 JS files) |
| App transfer from CDP network events | **166,132 B** |
| Decoded bodies for those assets | 544,952 B |
| Browser favicon request (HTTP 404) | 157 B |
| Total HTTP transfer including favicon | **166,289 B** |

All 12 startup responses were HTTP 200 and transferred over the network on
every accepted reload. The transfer covers the main entry, the View and the
renderer chunks. WebSocket traffic and inlined data URLs are outside the HTTP
total. Compared with the earlier light-entry app transfer of 164,138 B, the
presentation build startup resources added 1,994 B (1.21%). The measured build retained
the light entry and startup instrumentation. The recheck required no
application code change.

## Serial startup baseline — build and conditions

- Production Vite build of the audio/startup-instrumentation working tree based on
  commit f7c611b, with PixiJS 8.23.0. Entry asset: `index-Ckwyx72m.js`.
  The working-tree changes were uncommitted at capture time; no development
  server/HMR was measured.
- Physical Moto G(60)s, Android 12, Chrome 158.0.8127.94; physical screen 1080x2460.
  No device/viewport or CPU emulation was applied. This is one Android device,
  not evidence for all low-end phones or Safari/iOS.
- Local production preview and the unchanged supplied mock, reached through USB
  reverse forwarding. This is not a public-host/carrier/CDN measurement.
- Custom DevTools network profile: **1600 kbit/s down, 750 kbit/s up, 150 ms
  latency**, matching the brief. HTTP cache disabled; no added CPU throttling.
  Screencast, screenshot capture and memory sampling were off during recordings.
- Three consecutive record-and-reload captures, with the browser process and
  demo identity/session retained. These are cache-disabled HTTP reloads, not
  fresh-browser, fresh-install or reset GPU/OS-cache runs. Mock fault injection
  remained enabled. Thermal state and background OS work were not controlled.

## What the timestamps mean

`coinflip:view-ready` marks completion of View initialization (textures and scene);
it does not prove the first painted frame or server readiness.
`coinflip:first-playable` marks the first state where Model.canFlip() is true,
including the server session and a usable matching quote. `coinflip:startup`
measures navigation start to that first eligibility, rather than load-event time
or the full duration of the profiler recording. These marks do not change gameplay.

Values come from Chrome's remote Performance panel. The first-eligible column
uses the duration of the User Timing measure displayed to 0.01 s. The View column
preserves the displayed mark timestamps. An earlier revision subtracted the
measure's displayed start timestamp from the mark. The parallel capture exposed
mixed time origins in those fields, so the table uses the mark values directly.
The three first-eligible durations are unchanged.

| Capture | View-ready mark as displayed | First eligible Flip | Under 3 s? |
| --- | ---: | ---: | --- |
| 1 | 2,731.9 ms | 2.96 s | Yes |
| 2 | 2,644.4 ms | 4.88 s | No |
| 3 | 2,609.1 ms | 2.84 s | Yes |

**Median first eligibility: 2.96 s; maximum: 4.88 s; 2 of 3 below 3 s.**
The target is not consistently met. Three samples are insufficient to establish
p95/p99, a stable service level or a renderer comparison.

In capture 2, View initialization completed well before first eligibility. This
locates an additional wait after View setup; it does not identify its exact cause.
The mock can inject latency, but that particular delay was not correlated with a
server fault event. It must not be attributed to an injected fault as a fact.

## Serial build — complete initial HTTP transfer

The Network panel for the latest reload reported the following, filtered with
`scheme:http` to exclude inline data-URI bookkeeping and WebSocket entries:

| Metric | Actual value |
| --- | ---: |
| Initial static HTTP requests | 11: HTML, CSS and 9 JavaScript files |
| Transferred bytes reported by DevTools | **163,186 B (163.19 kB decimal)** |
| Decoded HTTP resource bytes | **537,590 B** |
| DOMContentLoaded / load event, capture 3 | 1.08 s / 1.16 s |

The transfer includes the main entry and dynamically loaded PixiJS chunks, not
just the main JS gzip estimate printed by the build. It is the measured static
first-load transfer under these preview conditions; ongoing WebSocket payloads
are outside that total. Inline SVG content is already part of the entry bundle
and must not be added again as a separate wire download. The unfiltered panel
showed 23 entries / 167,424 B / 546,555 resource B, including data-URI bookkeeping;
those aggregate values are not used as the HTTP download size.

The load event is earlier than both View readiness and play eligibility. Reporting
1.16 s as time until playable would therefore misrepresent this result.

## Parallel startup — three measured reloads

The serial baseline exposed a dependency in the browser entry: it waited for
PixiJS before beginning the socket connection, session handshake and quote.
The entry now starts the Model and adapter while PixiJS initializes. It attaches
the Presenter and View once graphics are ready. A quote received earlier is
reflected in the first render. A recovered open round is presented on attachment
and acknowledged only after presentation completes. The mock and rules were
preserved.

The parallel build uses entry `index-bpNxndxj.js` and the same physical device,
USB transport, mock with faults enabled, cache setting, network profile and
recording settings. It ran on a separate local preview origin. One initial
unthrottled navigation established that origin before the measured reloads.
Each series retained its browser process and demo context between reloads. The
two builds ran under distinct demo identities and uncontrolled fault sequences.

| Milestone | Reload 1 | Reload 2 | Reload 3 |
| --- | ---: | ---: | ---: |
| Connection begins | 981.2 ms | 1,057.8 ms | 1,044.4 ms |
| WebSocket open | 1,171.3 ms | 1,285.9 ms | 1,293.9 ms |
| View initialized | 2,383.2 ms | 2,622.1 ms | 2,661.4 ms |
| Validated session received | 3,207.3 ms | 1,312.6 ms | 1,324.7 ms |
| First matching quote received by adapter | 3,227.0 ms | 1,348.6 ms | 3,370.9 ms |
| First eligible Flip | **3.23 s** | **2.63 s** | **3.37 s** |
| Under 3 s? | No | Yes | No |

Phase timestamps are the User Timing marks shown in DevTools. The first-playable
marks (3,229.1 / 2,627.1 / 3,374.1 ms) agree with the corresponding
`coinflip:startup` durations rounded to 0.01 s. The measure's own displayed start
timestamp is a separate field. The network intervals include client scheduling
and processing. On a retry they can also include recovery time.

All three traces show graphics initialization overlapping network work.
The longest network wait was socket-open to session-ready in reload 1
(2,036.0 ms) and session-ready to quote-ready in reload 3 (2,046.2 ms).
In reload 2 the quote arrived at 1,348.6 ms and the View determined when play
could start. The two long waits resemble the mock's injected latency, but this
series lacks matching server events to establish their causes.

## Parallel build — complete initial HTTP transfer

The same Network panel filter (`scheme:http`) returned identical totals in
reloads 2 and 3, with HTTP cache disabled and the challenge profile active.

| Metric | Reload 2 | Reload 3 |
| --- | ---: | ---: |
| Initial HTTP requests | 11 | 11 |
| Transferred bytes reported by DevTools | **163,356 B** | **163,356 B** |
| Decoded HTTP resource bytes | 538,158 B | 538,158 B |
| DOMContentLoaded | 1.06 s | 1.05 s |
| Load event | 1.11 s | 1.12 s |

This total includes HTML, CSS and nine JavaScript files, including the dynamic
PixiJS chunks. It excludes inline-data bookkeeping and WebSocket messages.
An exact Network total was retained for reloads 2 and 3. Vite's main-entry
build figures were 314.96 kB raw and 97.54 kB gzip.

## Earlier serial and parallel builds

| Metric | Serial | Parallel |
| --- | ---: | ---: |
| Median time to first eligible Flip | 2.96 s | 3.23 s |
| Slowest measured time | 4.88 s | 3.37 s |
| Loads below 3 s | 2 of 3 | 1 of 3 |
| Measured initial HTTP transfer | 163,186 B | 163,356 B |

The parallel build transferred **170 B more**, about **0.10%**.
Its slowest observed load was 1.51 s shorter, while its median was 0.27 s
longer. That parallel build missed the target in two of three reloads.
Three samples per build and uncontrolled fault sequences do not establish a
reliable speedup or regression.

## Light entry — build and physical-phone comparison

The current browser entry starts the Model and WebSocket before fetching the
PixiJS View with a dynamic import. The Presenter attaches when the View is ready.
The same first-eligible-Flip measure still requires an attached View and a valid
Model state. The playback, theme and renderer configuration are unchanged.

| Vite output | JavaScript before gzip | Gzip estimate |
| --- | ---: | ---: |
| Previous parallel main entry | 314.96 kB | 97.54 kB |
| Light entry (`index-BFLsx3Bw.js`) | 29.20 kB | 9.24 kB |
| View chunk (`pixi-coin-flip-view-y6t0-4rH.js`) | 285.81 kB | 88.60 kB |

The table shows emitted files. PixiJS and its additional renderer chunks are
still required before play. The light entry prioritizes starting the network
path while graphics download and initialize.

### Conditions

The six measured reloads used the same Moto G(60)s, Chrome version, USB local
route and challenge network profile (1600 kbit/s down, 750 kbit/s up, 150 ms
latency). CPU emulation, screencasting, screenshots and memory sampling were off.
Two isolated preview origins served the exact same production build, each with
its own instance of the supplied mock and the same default fixture and seed.
One enabled fault injection, the other disabled it. The browser and OS were not
reset between reloads. Each origin kept its demo session between captures.
The warm-up navigations were excluded. A preliminary recording with revalidated
HTTP responses (304) was also excluded. Each included reload fetched all 12
HTTP resources with status 200 and cache disabled.

### Timings by reload

The phase marks are in milliseconds from navigation. Flip is the displayed
duration of the existing `coinflip:startup` measure, rounded to 0.01 s.
Server delay recorded below is specific to `welcome` and the first `quote`
within each recorded reload.

| Mock faults | Reload | Connect starts | Socket open | Session ready | Quote ready | View ready | First eligible Flip | Injected delay |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Off | 1 | 488.1 | 669.4 | 717.9 | 759.5 | 2,836.6 | 2.84 s | 0 ms |
| Off | 2 | 488.1 | 675.9 | 717.6 | 756.2 | 2,739.5 | 2.74 s | 0 ms |
| Off | 3 | 468.8 | 650.6 | 690.4 | 724.1 | 2,849.9 | 2.86 s | 0 ms |
| On | 1 | 467.3 | 646.2 | 686.6 | 2,740.0 | 2,732.0 | 2.74 s | 2,000 ms on quote |
| On | 2 | 486.9 | 667.9 | 715.9 | 756.6 | 2,766.6 | 2.77 s | 0 ms |
| On | 3 | 457.7 | 637.1 | 679.3 | 719.1 | 2,780.4 | 2.79 s | 0 ms |

| Metric | Faults disabled | Faults enabled |
| --- | ---: | ---: |
| Median first eligible Flip | 2.84 s | 2.77 s |
| Slowest measured time | 2.86 s | 2.79 s |
| Reloads below 3 s | 3 of 3 | 3 of 3 |

The connection started between 457.7 and 488.1 ms in the six reloads, compared
with 981.2–1,057.8 ms in the earlier parallel build. The earlier median for
connection start was 1,044.4 ms. The light-entry median with faults enabled
was 467.3 ms, a difference of 577.1 ms between those series. View initialization
finished later than the quote on five reloads.

In the first timed fault-enabled reload, the mock recorded a 2,000 ms latency
event for the first quote. It spent 2,012 ms between receipt of that command
and sending the reply. The quote arrived at 2,740.0 ms, 8.0 ms after the View
was ready. In this sample most of the injected wait overlapped graphics work.
The initial, unmeasured connection on the same fault-enabled origin had
delay events for both welcome and quote. The three timed fault-enabled
reloads therefore do not establish behavior under consecutive delays or
a guarantee of meeting the target. With three samples per setting and
different sessions, the two medians describe these captures only.

### Initial HTTP transfer

| Metric | Each of the six reloads |
| --- | ---: |
| Requests | 12 (HTML, CSS and 10 JS files) |
| Transferred bytes reported by DevTools | **164,138 B** |
| Decoded HTTP resource bytes | 538,314 B |

The DevTools `scheme:http` filter included the light entry, the separate View
and all the renderer chunks loaded at startup. It excludes data-URI bookkeeping
and WebSocket traffic. The full transfer was 782 B above the prior parallel build
(about 0.48%). DOMContentLoaded took 464–495 ms and the load event 501–556 ms.
The time to eligibility was recorded independently.

**Result of the change.** The light entry starts the socket roughly half a
second earlier in these captures, with a small increase in full-transfer size.
All six reloads reached first eligible Flip in under 3 s. The prior parallel
build's median with faults enabled was 3.23 s, versus 2.77 s here. Fault sequences
differed, so the measured earlier connection is stronger evidence of the entry
split than the difference in end-to-end medians.

## Desktop check — light entry

Windows 11 Pro, Ryzen 7 3700X, Chromium 158 (in-app browser), DPR 1, desktop
viewport 1280 × 900. The local harness loaded the same production application
in a same-origin iframe and read its Navigation, Resource and User Timing entries.
The app HTML and assets match the light-entry build above. The preview and mock
ran on loopback with fault injection disabled and no network or CPU throttling.
The harness, iframe wrapper and protocol traffic are outside the app transfer
totals. These PC results apply to this local environment.

| Desktop navigation | DOMContentLoaded | Load event | View ready | First eligible Flip |
| --- | ---: | ---: | ---: | ---: |
| Full HTTP transfer 1 | 103.0 ms | 105.0 ms | 486.6 ms | 488.5 ms |
| Full HTTP transfer 2 | 85.6 ms | 89.9 ms | 210.8 ms | 211.3 ms |
| HTML body reused or revalidated 1 | 70.6 ms | 73.3 ms | 185.4 ms | 185.7 ms |
| HTML body reused or revalidated 2 | 31.4 ms | 34.7 ms | 355.0 ms | 355.6 ms |

Both full loads returned a body for all 12 HTTP entries and reported
**163,360 B** as Resource Timing transfer size, including navigation,
with **159,760 B encoded** and **538,314 B decoded** body bytes.
The other two loads showed 300 transfer bytes for HTML and 161,793 B total.
They are kept separate from the full-transfer samples. The phone uses
DevTools Network totals and mobile throttling, so its byte and timing values
have their own measurement conditions.

One normal-speed, winning Tails round at 25 demo credits was completed with
the Jade theme. The server log confirms a single place, result, acknowledgment
and settlement reply. Flip and bet editing were disabled during presentation
and Flip returned to enabled after settlement. The visible balance moved from
1,000.00 to 975.00 and then to 1,022.50 after the 47.50 payout. The UI showed
one win, zero losses and an applied multiplier of 1.90×.

| Desktop round measurement | Value |
| --- | ---: |
| Flip activation to presentation | 23.8 ms |
| Presentation to acknowledgment state | 1,592.8 ms |
| Flip activation to settled state | 1,621.8 ms |
| Browser animation callback interval, median / p95 / max | 13.3 / 13.5 / 13.7 ms |
| Sampled callback intervals | 119 |

The phase endpoints come from the visible UI state and the input event.
Callback intervals are from requestAnimationFrame during that one presentation.
They characterize browser scheduling rather than the count or timing of GPU
frames drawn by PixiJS. Turbo and the Sound checkbox were exercised by keyboard;
the timed round used normal speed. The sound engine reported ready. Audible
output was not independently verified. See BASELINE.md for the control checks.

## Payout count-up — desktop round observation

A follow-up production build contained the count-up View. In the local desktop
browser at 1280 × 900, a normal Heads win displayed 0.00 at settlement and
reached the confirmed 47.50 payout after 484.2 ms across 15 observed amounts.
A normal loss displayed 0.00 at settlement. A Turbo win displayed 47.50 at
settlement with a single observed amount. The local mock confirmed all five
tested rounds once. After the Balance follow-up, a normal win produced 15
synchronized samples over 479.6 ms. Payout rose 0.00 → 47.50 and Balance
950.00 → 997.50. A Turbo win showed 47.50 and 995.00 in a single update.
These values describe View timing. The Model keeps the confirmed settlement
balance. For the count-up build, Vite reported 30.74 kB raw and 9.67 kB gzip
for the main entry. The full initial HTTP transfer includes additional chunks
and resources.

A later layout check compared the positions of the results, scene and controls
through round phases. At 390 × 844, removing and reinserting the result row had
moved the controls by 33 CSS pixels in the previous build. The fixed rows
and control bounds stayed stable at 390 × 844, 844 × 390 and 1280 × 900 in the
build with the fixed rows. Later checks covered the roomier layout, the
coin's full toss, Jade artwork and Settings. [BASELINE.md](BASELINE.md) records
those functional viewport checks by checkpoint.

## Build impact of the expanded audio

The local production build moved the PixiJS View chunk from 288,372 B to
291,343 B. Compressing both files with the same gzip settings gives 88,886 B
and 89,718 B, an increase of 832 B for this chunk. All audio is synthesized
after interaction. The build adds no audio files or audio requests. These
are file sizes. The physical-phone HTTP totals above describe the earlier
local presentation build. The candidate confirmed that audio worked during
manual play on a phone.

## Remaining performance verification

Mobile Normal/Turbo frame-time percentiles, desktop Turbo frame-time percentiles,
CPU/GPU cost separation, peak win effects,
long-session memory/thermal stability, theme-switch cost and background/resume
remain unmeasured. The single PC callback sample does not establish actual GPU
frame throughput, mobile animation performance or sound audibility. There is
no second-phone or Safari/iOS result. The production Netlify URL passed
functional browser and WSS checks. Broader hosted coverage would require
additional devices and a controlled fault sequence for build comparisons.

## Reproduce

Use the production build and supplied mock from README. Attach Chrome remote
DevTools to the physical phone, configure the exact custom network profile above,
disable cache and CPU emulation, and turn screencasting off. Record and reload
at least three times per build, inspect the named timing events, then read the
full Network summary with the HTTP filter. A direct CDP run can use these same
network conditions and read the User Timing marks and completed HTTP requests.
Keep View initialization, first eligibility, load event and recording length
separate. Use a controlled server/fault setup for causal or
before/after comparisons and avoid publishing session identifiers or payloads.

References: [Chrome custom throttling](https://developer.chrome.com/docs/devtools/settings/throttling),
[Performance recordings](https://developer.chrome.com/docs/devtools/performance/reference),
[Network request sizes](https://developer.chrome.com/docs/devtools/network/reference/)
and [remote inspection / screencasting overhead](https://developer.chrome.com/docs/devtools/remote-debugging/).
