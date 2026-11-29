# V4.1 cursor verification

## Review state

Awaiting manual visual approval. Local target is `main`, baseline `ee79b5d`. Evidence captured on 29 November 2026. Physical iOS and Android are **NOT TESTED**.

## Reproduction

Start the production static entry point with `python3 -m http.server 4173 --directory site`.

```sh
npm run check:generated
npm run test:interactions
PORTFOLIO_BROWSER=firefox npm run test:interactions
PORTFOLIO_BROWSER=webkit npm run test:interactions
npm run test:static
npm run test:accessibility
npm run test:motion
```

The default Chromium command runs all existing interaction suites and the new root-cause checks. Firefox and WebKit retain the existing targeted matrix and also run the complete new root-cause checks. `PORTFOLIO_ROOT_CAUSE_ONLY=1` runs the new checks in isolation. It is unnecessary for the commands above.

Browser binaries are the installed Playwright Chromium 159.0.8154.6, Firefox 159.0 and WebKit 27.2 on macOS. Desktop uses 1440 × 900. Trusted Chromium touch emulation uses 390 × 844. Additional pre-existing responsive cases remain in the suites.

## Executed results

| Command or check | Result |
| --- | --- |
| `node scripts/test_interactions.cjs` | PASS, 32 check groups, zero page errors |
| `PORTFOLIO_BROWSER=firefox node scripts/test_interactions.cjs` | PASS, 8 check groups, zero page errors |
| `PORTFOLIO_BROWSER=webkit node scripts/test_interactions.cjs` | PASS, 8 check groups, zero page errors |
| Isolated root-cause runs on all three engines | PASS during development, followed by the final matrix above |
| Isolated Chromium integration run | PASS, all 4 integration groups |
| `npm run test:static` | PASS, 7 groups and generation check |
| `npm run test:accessibility` | PASS, 8 groups |
| `npm run test:motion` | 17/18, existing Kio opening-screen layout failure |
| Untouched baseline motion suite | Same 17/18 and same Kio failure |
| Temporary asset-byte change followed by `--check` | PASS, stale `site/index.html` rejected, original bytes restored and check passed |
| `node --check` on changed JavaScript/CommonJS files | PASS |
| `git diff --check` | PASS |

The motion failure is `Kio quick routes, expansion and saved continuation` with `Quick routes fit on the opening screen`. It reproduced from a separate `git archive ee79b5d site` copy using the original motion test and the same installed browsers. The cursor repair remains scoped to the requested interaction work.

The final Chromium latency samples recorded a maximum 1.6 ms delay to the scheduled frame and maximum 0.000381 px position error. Idle frame counters remained stable. These are headless-run samples, rather than hardware display latency measurements.

The paired asset version is `a7deb3434bb6d80f`.

Machine-readable command reports remain in the standard ignored test output directory.

- `test-results/interactions/report.json`
- `test-results/interactions/targeted-firefox.json`
- `test-results/interactions/targeted-webkit.json`

Final command transcripts and the baseline comparison are copied into `test-results/v4_1/`. Existing suites also retain their ordinary captures under `test-results/`.

## Required coverage

| Case | Method |
| --- | --- |
| Ordinary backgrounds | Visible cursor and a single native-hidden owner on empty surfaces and decorative spans |
| Headings and selectable text | Glyph rectangle hits surrender ownership, whitespace retains the pointer, native mouse-drag selection succeeds |
| Links | Control state and native suppression, including nested labels and external arrows |
| Nested button labels/icons | Real hover over label, SVG and path, followed by pre-frame event snapshots with exact position and one owner |
| Project screenshots | Existing VIEW, finite dwell, optical pixels, source mapping and geometry invalidation suites |
| Dark/light sections | Existing real-section coverage and rendered dark/ivory/copper/bright/complex background pixel comparisons |
| Scrolling | Native cursor handoff, lens cancellation, native scrolling, re-hit-testing and inspection recovery |
| Selection | Native drag plus programmatic active selection, immediate cleanup and selection preservation |
| Dialogs | Existing Quick View/search/gallery cases plus dynamically inserted native dialog opening, closing and recovery |
| Focus loss | Dispatched blur/pagehide lifecycle events and subsequent pointer recovery |
| Resize | Native restoration, no stale owner and recovery on the next pointer event |
| Touch press/release | Rendered hold, paused release frame, final baseline pixel restoration and trusted Chromium touch hold |
| Touch movement | Existing threshold, rendered fading cancellation and native touch movement cleanup |
| Touch cancellation | Pointercancel and lost-capture cleanup, press class removal and second-contact cancellation |
| Existing pulse | A single pulse-owned control, no signature ring, rendered paused click pulse and completion cleanup |
| Reduced motion | Live preference switching, absent rendered touch ornament, native cursor and existing motion-switch coverage |
| Hybrid input | Mouse-to-touch concealment, cancellation and mouse recovery, existing trusted Chromium hybrid path |
| JavaScript disabled | Working native cursor styling, visible content and absent custom ownership/decorations |

Touch lifecycle sequences are dispatched PointerEvents across the three engines. Chromium additionally exercises trusted CDP touch movement and pinch input. Cross-browser native hardware touch is outside this run.

## Rendered assertions

Cursor visibility compares composited PNG pixels with the pointer painted and concealed. Each sampled background requires more than 35 changed pixels above an eight-channel-level difference and a peak separation above 65. Per-engine measured values are recorded in `screenshots/v4_1/after/*/rendered-contrast.json`. These assertions measure visible separation in sampled scenes.

Touch checks compare the actual ring's hold pixels with baseline, its paused release frame with hold, its cancellation frame with hold and its completed state with baseline. Completed release must match the original crop exactly. The existing click pulse is also captured while paused. State-only checks accompany these rendered assertions.

The existing assertion set is retained. Two integration waits were strengthened to require the rendered spotlight and a visible, settled cursor. Synchronous mode updates now precede decorative rendering, making the former mode-only readiness condition insufficient.

## Screenshots for manual approval

The before images were captured from the requested baseline before editing. Corresponding real-page after images are available for each engine. The native phone comparison uses Chromium's trusted touch path. Small touch/contrast crops isolate the test fixture for pixel assertions.

| Scene | Before | After |
| --- | --- | --- |
| Résumé control | `screenshots/v4_1/before/button.png` | `screenshots/v4_1/after/chromium/button.png` |
| Heading/text area | `screenshots/v4_1/before/text.png` | `screenshots/v4_1/after/chromium/text.png` |
| Project screenshot | `screenshots/v4_1/before/image.png` | `screenshots/v4_1/after/chromium/image.png` |
| Native phone hold | `screenshots/v4_1/before/touch-press.png` | `screenshots/v4_1/after/chromium/native-touch-press.png` |

Manual review should cover the same scenes during movement, crossing nested elements, selection, scroll, dialog closure and device interruption. Operating-system cursors are omitted by automated page screenshots. Computed native styles and class ownership provide the complementary assertions.

## Remaining limitations and decisions

- Physical iOS is **NOT TESTED**.
- Physical Android is **NOT TESTED**.
- OS/application focus switching is **NOT TESTED**. Headless pages retained `document.hasFocus()` across tab activation, so blur and pagehide handlers were tested by dispatching lifecycle events.
- Pointercancel performs immediate cleanup. Movement and lost-capture cancellation use the finite fade. This retains the existing interruption-cleanup contract.
- The deployed CDN/browser cache was unavailable. The repair verifies content-derived URLs and stale-reference rejection locally.
- Image contrast uses existing opposite-polarity keylines and sampled visual assertions. Exhaustive visibility across arbitrary image pixels remains a manual-review limitation.
- Before/after image crops can differ slightly in scroll alignment and browser text rasterization. Pixel assertions use controlled same-page crops.

## Exact modified-file manifest

This list covers all tracked modifications and all non-ignored new deliverables. Standard ignored runtime test outputs are described above.

- `V4_1_CURSOR_ROOT_CAUSE.md`
- `V4_1_CURSOR_VERIFICATION.md`
- `screenshots/v4_1/after/chromium/button.png`
- `screenshots/v4_1/after/chromium/contrast-bright-image.png`
- `screenshots/v4_1/after/chromium/contrast-complex-image.png`
- `screenshots/v4_1/after/chromium/contrast-copper.png`
- `screenshots/v4_1/after/chromium/contrast-dark.png`
- `screenshots/v4_1/after/chromium/contrast-ivory.png`
- `screenshots/v4_1/after/chromium/existing-click-pulse.png`
- `screenshots/v4_1/after/chromium/image.png`
- `screenshots/v4_1/after/chromium/native-touch-press.png`
- `screenshots/v4_1/after/chromium/no-javascript.png`
- `screenshots/v4_1/after/chromium/rendered-contrast.json`
- `screenshots/v4_1/after/chromium/text.png`
- `screenshots/v4_1/after/chromium/touch-movement-cancel.png`
- `screenshots/v4_1/after/chromium/touch-press.png`
- `screenshots/v4_1/after/chromium/touch-release.png`
- `screenshots/v4_1/after/firefox/button.png`
- `screenshots/v4_1/after/firefox/contrast-bright-image.png`
- `screenshots/v4_1/after/firefox/contrast-complex-image.png`
- `screenshots/v4_1/after/firefox/contrast-copper.png`
- `screenshots/v4_1/after/firefox/contrast-dark.png`
- `screenshots/v4_1/after/firefox/contrast-ivory.png`
- `screenshots/v4_1/after/firefox/existing-click-pulse.png`
- `screenshots/v4_1/after/firefox/image.png`
- `screenshots/v4_1/after/firefox/no-javascript.png`
- `screenshots/v4_1/after/firefox/rendered-contrast.json`
- `screenshots/v4_1/after/firefox/text.png`
- `screenshots/v4_1/after/firefox/touch-movement-cancel.png`
- `screenshots/v4_1/after/firefox/touch-press.png`
- `screenshots/v4_1/after/firefox/touch-release.png`
- `screenshots/v4_1/after/webkit/button.png`
- `screenshots/v4_1/after/webkit/contrast-bright-image.png`
- `screenshots/v4_1/after/webkit/contrast-complex-image.png`
- `screenshots/v4_1/after/webkit/contrast-copper.png`
- `screenshots/v4_1/after/webkit/contrast-dark.png`
- `screenshots/v4_1/after/webkit/contrast-ivory.png`
- `screenshots/v4_1/after/webkit/existing-click-pulse.png`
- `screenshots/v4_1/after/webkit/image.png`
- `screenshots/v4_1/after/webkit/no-javascript.png`
- `screenshots/v4_1/after/webkit/rendered-contrast.json`
- `screenshots/v4_1/after/webkit/text.png`
- `screenshots/v4_1/after/webkit/touch-movement-cancel.png`
- `screenshots/v4_1/after/webkit/touch-press.png`
- `screenshots/v4_1/after/webkit/touch-release.png`
- `screenshots/v4_1/before/button.png`
- `screenshots/v4_1/before/image.png`
- `screenshots/v4_1/before/text.png`
- `screenshots/v4_1/before/touch-press.png`
- `scripts/generate_home.cjs`
- `scripts/test_interactions.cjs`
- `site/index.html`
- `site/interaction-system.css`
- `site/interaction-system.js`
