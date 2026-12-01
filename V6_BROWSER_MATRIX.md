# V6-D browser matrix

Run date 29 November 2026. The tested working tree includes the preceding V6-C accessibility changes on top of `ee79b5d`. Detailed results and working-tree source hashes are retained under `test-results/v6-browser/`.

## Engines and viewports

| Playwright engine | Reported version | 320 | 390 | 768 | 1024 | 1440 | 1920 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Chromium | 159.0.8154.6 | Pass | Pass | Pass | Pass | Pass | Pass |
| Firefox | 159.0 | Pass | Pass | Pass | Pass | Pass | Pass |
| WebKit | 27.2 | Pass | Pass | Pass | Pass | Pass | Pass |

At every engine/width pair, the matrix checks HTTP routing, visible main content and an H1, and document overflow on the homepage, profile, project index and all twelve case studies. It also checks directory search and touch activation of filter reset. These checks use a 1000px viewport height, reduced motion and emulated touch capability. The 300-check total includes 270 route/viewport checks, 18 discovery checks, nine renderer checks and three history probes.

## Feature coverage

| Feature | Chromium | Firefox | WebKit | Scope |
| --- | --- | --- | --- | --- |
| Fifteen primary routes, six widths | Pass | Pass | Pass | HTTP 200, content and document overflow |
| Project search and filter reset | Pass | Pass | Pass | Every requested width, touch reset |
| Universe and Kio | Pass | Pass | Pass | 390px emulated touch, reduced motion, guide opening |
| WebGL2 | Observed | Observed | Observed | Native-requested scene reported `webgl2` |
| Software fallback | Pass | Pass | Pass | WebGL2 denied for the Universe canvas |
| Rendering unavailable | Pass | Pass | Pass | All Universe contexts denied, four story links retained |
| Back/Forward | Pass | Pass | Pass | Directory/case history probe and existing motion suite |
| BFCache restored document | Unobserved | Unobserved | Unobserved | `pageshow.persisted` was false on tested Back traversal |
| Native heading View Transition | Confirmed | Fallback | Confirmed | Existing motion suite observes readiness and 400ms shared heading animations |
| Diagram motion and lifecycle | Pass | Pass | Pass | Assembly, finite signals, visibility, dialog suspension, print and motion preferences |
| PDF download and fallback | Pass | Pass | Pass | Native download bytes/hash, embed construction, mobile/unsupported fallback |
| Print content | Pass | Pass | Pass | No-JavaScript print CSS checks, Chromium PDF artifact generation |
| Galleries and diagram inspector | Component smoke | Component smoke | Component smoke | 18/18 passed across three engines and two widths |
| Failed diagram requests | Component smoke | Component smoke | Component smoke | Forced SVG request failure with source-link recovery |
| Failed screenshot/video requests | Pass | Available only in Chromium suite | Available only in Chromium suite | Existing 60-check media suite exercises failure and recovery |

The matrix establishes sampled browser-engine behavior. WebKit coverage uses Playwright's bundled browser. Native branded Safari and mobile OS browser behavior require separate device runs.

## Reproduction

Install the lockfile dependencies and browser binaries, then start the portfolio and journal review servers in separate terminals.

```sh
npm ci
npx playwright install chromium firefox webkit
python3 -m http.server 4173 --bind 127.0.0.1 --directory site
```

The reading suite also requires the existing draft journal preview. Generate it and serve the ignored review directory separately.

```sh
npm run preview:journal
python3 -m http.server 4174 --bind 127.0.0.1 --directory test-results/journal-preview
```

Run from the repository root while both servers are running.

```sh
npm run check:generated
npm run test:browser-matrix:v6
npm run test:browser-components:v6
npm run test:technical-motion
npm run test:reading
npm test
npm run test:graphics
```

Matrix and component tests accept `PORTFOLIO_TEST_ORIGIN`. Existing suites retain their documented fixed ports. Both new smoke runners block external HTTPS requests except the history probe, which intentionally avoids request interception to avoid introducing a cache-related test constraint.

## Evidence interpretation

The route matrix uses reduced motion to avoid timing-sensitive layout measurements during animated entry. Normal-motion behavior is covered by the existing technical-motion suite. WebGL availability is recorded as a renderer path, without treating it as a physical GPU measurement. Touch events are emulated by Playwright. Screenshot/video failure tests are Chromium coverage, while the new failed-diagram smoke extends fault injection to all three engines. Desktop PDF embedding is checked through capability fixtures and DOM construction. Native PDF plugin pixels and physical printer output remain unverified.
