# V7 Production Audit

## Review status

Audit date 2 December 2026, Asia/Kolkata. Repository baseline `7977e45`. Repairs are local and uncommitted, ready for visual approval. The live Vercel observations describe the baseline deployment. Deployment-level verification of the repaired build is pending approval and release.

Production origin is https://dharaksh-kataria-site.vercel.app. SHA-256 comparisons matched the deployed bytes to `7977e45` for all 16 public HTML documents and both original Kio assets. The temporary baseline checkout provided the paired localhost performance comparison.

[Live revision comparisons](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production/revision.json)

## Actual production faults and repairs

P1 denotes a substantial visual stability defect. P2 denotes a usability or production discoverability defect. P3 denotes release hygiene or an advisory.

| ID | Severity | Affected routes | Observed fault and root cause | Repair and result |
| --- | --- | --- | --- | --- |
| F1 | P2 | Homepage | The closed Kio shell measured 56×56px at 1440px, 390px and 320px. A late CSS override cropped the original SVG to a face and set the name label to `display:none`. | Desktop can use the complete character in a 144×196px shell. A 76×80px compact dock displays the face and KIO label. The original SVG compares byte-for-byte with the baseline. |
| F2 | P2 | Homepage, especially Universe and Contact | Kio became invisible in 2 of 5 sampled sections at 390px and every sampled section at 320×568. The single right-edge search fell back to `visibility:hidden`. The mobile header trigger displayed an unexplained star. | Docking searches both edges, then reduces size, then hands access to the identified KIO header control. It measures text ink, controls and interactive artwork. Explicit Hide and saved minimize preferences take precedence. A focused launcher transfers focus to the header when required. |
| F3 | P1 | Homepage cold entry | A real-browser PerformanceObserver recorded CLS about 1.0 without scrolling. With a delayed controller, summed shifts measured 1.05177. The static fallback bar initially occupied 50px and the opening was hidden until deferred initialization, replacing the painted layout. Desktop production Lighthouse also reported CLS 1.0. | The synchronous opening state reserves the cinematic layout before first paint. The fallback controller restores the static document when initialization fails. The matched delayed-load probe measured 0.001053 after repair. No-JavaScript and failed-controller recovery checks pass. |
| F4 | P2 | All 16 public documents, sitemap and robots | Canonical and `og:url` tags were absent. Open Graph and Twitter images used relative URLs. `/sitemap.xml` returned 404 and robots omitted a sitemap reference. Deployment preparation was an independent post-processing step. | The approved origin is an authoritative generator input. All 16 documents receive one canonical, one `og:url`, absolute social images and byte-derived script/style versions. Sitemap and robots are generated and covered by `check:generated`. |
| F5 | P3 | Preview and review URLs | `/preview-standalone.html`, `/v9-integrated.html`, standalone lab HTML, `/projects/README.md` and `/assets/media/captures.json` returned 200 publicly. The published directory contained the full development tree. | Existing deployment preparation now stages `dist/`, excludes preview HTML, review Markdown, capture-registration JSON and unused lab experiments, and retains the cinematic runtime, vendored dependencies, licenses and approved evidence assets. Staging exclusion checks pass. |

## Kio implementation and preservation

- The size choices are implementation decisions for visual review. Full desktop docking requires at least 1024px width, 650px height, a completed opening and safe space. Mobile, short viewports, and saved minimization use the compact dock. A decorative Rift backdrop does not block a launcher, while interactive canvases and controls reserve their space.
- A first-visit greeting starts 900ms after the opening settles, lasts 5.5 seconds, and uses the existing wave. Reduced motion receives the static greeting. It opens no panel and preserves focus. The existing V6 preference record stores its one-time state. Hide, minimize, completion and saved continuation suppress it.
- All 14 tour records compare byte-for-byte with the baseline. Tour navigation, continuation, restart, project discoveries, contextual explanations, hello, high five, interruption, sleep and motion policies pass the focused and existing motion suites.
- Profile and case-study access uses a lightweight “Explore with Kio” link. It returns to the single homepage companion with the requested context. Those documents load zero Kio/tour scripts. Existing project actions lead their action rows. The explicit context survives incidental hover and the asynchronous initial toggle from a default-open X-Ray, then yields to a visitor’s X-Ray interaction.
- Docking checks repeat after layout and reveal transitions settle. During local repair validation, the larger character initially covered the résumé link after a reveal. The final pointer hit-test reaches the link and the full cursor suite passes. This was a repair regression caught during validation.
- Offscreen text boxes are rejected before range/style measurement and layout notifications share one scheduled check. An intermediate mobile Lighthouse trial attributed 837ms scripting to Kio, compared with 260ms in the final trial. These are individual lab traces. The lifecycle suite verifies a single SVG/component, stable listener/observer counts and zero idle JavaScript animation frames.

[Integrity checks](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/integrity.json) · [Kio geometry and behavior results](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/kio/results.json) · [Final motion suite](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/motion-final.log)

## Comprehensive live audit

### Route and viewport coverage

The homepage, project directory, engineering profile and journal were rendered, along with every case study below.

`alarm`, `fairshift`, `kv`, `metro`, `micchami`, `oodp`, `postpro`, `projectmatch`, `regula`, `revalue`, `srmedu`, `toll`.

Each route was tested at 320, 390, 768, 1024, 1440 and 1920px, at 900px and 480px heights. Additional companion captures include 320×568. The route sweeps use reduced motion to isolate layout. Dedicated opening and motion runs cover animated behavior.

| Browser engine | Version | Live production route checks | Final staged route checks |
| --- | --- | --- | --- |
| Chromium | 159.0.8154.6 | 192/192 | 192/192 |
| Firefox | 159.0 | 192/192 | 192/192 |
| Webkit | 27.2 | 192/192 | 192/192 |

Both route matrices passed 576/576 checks, including horizontal overflow, document structure and broken rendered images. The passed live grid recorded zero page exceptions or HTTP error responses. Its rapid navigation cancelled 147 lazy image requests, comprising 64 `NS_BINDING_ABORTED` and 83 `cancelled` records. Explicit gallery decoding and video checks subsequently passed.

The first WebKit sweep lost network connectivity partway through. A fresh-browser retry completed the affected cases. The raw records retain the earlier attempt details.

[Live route matrix and screenshots](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production/matrix.json) · [Final staged matrix and screenshots](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/verified-build/matrix.json)

### Interaction and visual coverage

| Area | Actual coverage and result |
| --- | --- |
| Five opening modes | 36 live configurations, each exercising Director’s Cut, Kinetic, Fracture, Infinite and Ascension. All 180 mode states passed. Mobile uses the native style selector. Normal viewports exercise the cinematic handoff and signature exit. Viewports at or below 500px use the existing compact fast-travel behavior. |
| Cursor, precision and touch | Live targeted suites passed in all three engines, with 9 Chromium and 8 checks in each other engine. They cover text/whitespace handoff, rendered marker contrast, center alignment, optical behavior, controls, galleries, native cursor recovery, cancellation, touch feedback and gesture ownership. The complete repaired Chromium interaction suite also passed. |
| Navigation and discovery | Search results, keyboard Escape and focus restoration, mobile menu, Quick View, homepage filters, directory search/reset and Back/Forward passed live at 390px and 1440px in all three engines. Existing discovery tests cover combined URL filters, reloads and empty-state recovery. |
| Universe, Journey, Proof Lab and X-Ray | Live component checks exercised district selection, Memory Lab and evidence tabs. Existing Universe and motion/upgrade suites cover orbit/zoom, keyboard controls, touch cancellation, renderer fallbacks, Journey chapters, other Proof Lab inputs and project discovery behavior. Universe passed 31/31 checks. |
| Kio throughout the homepage | 36 geometry configurations cover all 14 sections, with independent control/image/canvas collision checks, header fallback, panel bounds, Escape and focus return. Six further behavior checks cover all tour stops, 13 contextual return links, one-time greetings and saved preferences. All 42 passed. |
| Case-study evidence | 72 live case/viewport/engine checks passed. These include 36 gallery checks, 30 walkthrough checks and 30 requested video playback checks. Registered diagrams open in the shared viewer and restore focus. Six projects have approved interface captures and five have recorded walkthroughs. |
| Journal | The published route correctly shows zero articles and an editorial-approval empty state. The existing journal suite passed publication approval/date fixtures, metadata generation, revocation and stale-output rejection. |
| Certificates, résumé and contact | The résumé and all five certificate PDFs returned 200. Live résumé downloads and mailto destinations passed across the component matrix. Clipboard success/failure and native PDF recovery are covered by the existing evidence/reading suites. The approved résumé SHA-256 is recorded in the integrity artifact. |
| Typography, spacing and hierarchy | Real desktop/mobile entry screenshots for all case studies and the non-case routes were inspected, together with the repair captures. Layout sweeps found zero horizontal overflow across the tested grid. Existing typography, conceptual artwork and evidence presentation form the retained design baseline. |
| Console and network | The 90 live component results include zero collected console errors, page exceptions or HTTP failures after retries. External source-link provider responses are listed separately below. |
| Accessibility | The native keyboard/zoom suite and route-wide axe suite passed. Axe retains the existing skip-link landmark advisory. Physical assistive-technology review is listed under limitations. |

[Live mode results](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production-opening/results.json) · [Live component results](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production-components/results.json) · [Chromium cursor results](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production-cursor-chromium.log) · [Firefox cursor results](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production-cursor-firefox.log) · [WebKit cursor results](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production-cursor-webkit.log)

## Production performance

Lighthouse 13.6.0 ran against the real Vercel origin and the local baseline/repaired builds, using its mobile default and desktop preset. These are individual lab runs on a shared host. The localhost Python servers deliver uncompressed assets, while Vercel uses compressed responses. Paired repair comparisons use the localhost rows. Field Core Web Vitals and post-release measurements remain pending.

An initial production mobile run failed at DevTools `CSS.enable`. The successful retry is reported below. The failed attempt remains in the run log.

### Measured Lighthouse results

| Origin/build | Page | Performance | Accessibility | Best practices | SEO | LCP ms | TBT ms | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| production | home-mobile | 94 | 100 | 100 | 100 | 2470 | 80 | 0.000000 |
| production | home-desktop | 39 | 100 | 100 | 100 | 1172 | 2399 | 1.000000 |
| production | profile | 89 | 100 | 100 | 100 | 2085 | 0 | 0.000000 |
| production | directory | 97 | 100 | 100 | 100 | 2039 | 0 | 0.000000 |
| production | journal | 98 | 100 | 100 | 100 | 1890 | 0 | 0.000000 |
| production | case-kv | 72 | 100 | 100 | 92 | 3774 | 0 | 0.001095 |
| local-before | home-mobile | 56 | 100 | 100 | 100 | 6555 | 133 | 0.000749 |
| local-before | home-desktop | 49 | 100 | 100 | 100 | 2127 | 0 | 1.000000 |
| local-after | home-mobile | 63 | 100 | 100 | 100 | 3804 | 674 | 0.000000 |
| local-after | home-desktop | 95 | 100 | 100 | 100 | 764 | 171 | 0.001193 |
| local-after | profile | 99 | 100 | 100 | 100 | 1622 | 0 | 0.000436 |
| local-after | directory | 99 | 100 | 100 | 100 | 1719 | 0 | 0.000000 |
| local-after | journal | 99 | 100 | 100 | 100 | 1593 | 0 | 0.000582 |
| local-after | case-kv | 99 | 100 | 100 | 92 | 1703 | 0 | 0.000459 |

The desktop paired performance score moved from 49 to 95 and CLS from 1.0 to 0.001193. The matched delayed-load browser probe moved from 1.051770 to 0.001053. The final startup regression measured below 0.02 at both tested widths and preserved static recovery.

The repaired local mobile score is 63 with LCP 3804ms and TBT 674ms. Its uncompressed transfer was approximately 1.62MB. This remains a lab loading/CPU limitation. Cinematic initialization, offscreen world setup, font delivery and software-rendered graphics contribute to the trace. Production mobile baseline measured 94 with LCP 2470ms, TBT 80ms and CLS 0. A production after measurement is required following an approved release.

KV case-study SEO scores 92 because two anchors in the closed technical-inspection dialog receive destinations when the viewer opens. Their initialized viewer interactions pass. This automated crawl advisory was retained as an advisory, with the real case-study source and reading links available in document content.

[All Lighthouse measurements](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/lighthouse/summary.json) · [Repaired desktop HTML report](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/lighthouse/local-after-home-desktop.report.html) · [Repaired mobile HTML report](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/lighthouse/local-after-home-mobile.report.html) · [Cold-load regression](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/startup/results.json)

## Production configuration review

- `content/deployment.json` stores the approved HTTPS origin. `generate_home.cjs` applies production metadata after authoritative document generation and reading-tool enhancement. Future approved journal articles enter this same flow.
- `prepare_deploy.py` first rejects stale generated output, applies the selected origin, regenerates and checks it, and optionally stages the curated public tree. The stale-publication safeguard remains exercised by the journal suite.
- Every local HTML script/style reference uses a SHA-256-derived version. The existing pointer stylesheet/runtime remain a coupled release unit. The production regression changes an asset in an isolated fixture, verifies stale detection, regenerates and verifies the new digest.
- Sitemap contains 16 public routes and robots advertises its absolute URL. The approved social images exist at the resolved absolute paths.
- The live missing-route probe returned the custom portfolio page with HTTP 404. `404.html` has `noindex,follow`. The staged output includes this file and uses Vercel’s static routing, with the existing HTML route paths.
- Live responses already include HSTS, ETags and `public, max-age=0, must-revalidate`. The proposed manifest adds `nosniff`, strict-origin referrers, frame-embedding denial and disabled unused camera/microphone/geolocation permissions. Cache revalidation also covers raw asset URLs and HTML. Deployment-level application of these headers is pending.
- The root manifest selects the existing preparation script and `dist/`. The Vercel project must evaluate it from the repository root. Dashboard root-directory settings and the future deployment’s response headers require release-time verification. The configuration properties were checked against the official Vercel reference. [Vercel configuration reference](https://vercel.com/docs/project-configuration/vercel-json)

[Observed production headers and public paths](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production/configuration.json) · [Production regression results](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production-targeted.log)

## Regression suites

All existing npm suites were run. Network failures and fixture assumptions identified during the first pass were corrected or retried. The final results below reflect successful runs.

| Suite | Result |
| --- | --- |
| `npm test` | Passed |
| `test:universe` | Passed, 31/31 |
| `test:motion` | Passed, 18/18 |
| `test:interactions` | Passed, complete Chromium suite |
| `test:upgrades`, `test:visuals` | Passed |
| `test:rift-home` | Passed, full mode/pixel and interaction acceptance |
| `test:static`, `test:profile` | Passed |
| `test:accessibility`, `test:accessibility:v6` | Passed, existing skip-link advisory retained |
| `test:evidence`, `test:discovery`, `test:journal` | Passed |
| `test:graphics`, `test:walkthroughs`, `test:technical-motion`, `test:reading` | Passed |
| `test:browser-matrix:v6`, `test:browser-components:v6` | Passed |
| Existing `test_opening_entry.cjs`, `test_hero_exit.cjs` | Passed |
| New `test:v7:kio` | Passed, 42 checks |
| New `test:v7:startup` | Passed, cold entry and both recovery modes |
| New `test:v7:production` | Passed, metadata, hashing, staging and stale-output rejection |
| `check:generated`, `git diff --check` | Passed |

Harness updates preserve the functional assertions. The profile test compares script basenames alongside the new digest regression. The evidence fixture copies the full dependency graph and its missing-clipboard test matches versioned and raw URLs. The Universe locator uses the existing accessible label. Cursor idle measurement waits for the finite first-visit greeting. Hero typography pixel comparison temporarily suppresses Kio’s blinking overlay during those two captures, while retaining every geometry assertion and the separate companion collision/animation suites.

The reading suite requires the existing owner-only journal preview on port 4174. That preview server was started for the run. Journal network retry completed with the existing immutable-source fallback.

[Initial suite outcomes](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/regressions/results.json) · [Final motion run](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/motion-final.log) · [Final interaction run](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/interactions-final.log) · [Final Rift run](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/rift-final.log) · [Opening entry run](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/opening-entry-final.log) · [Hero exit run](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/hero-exit-final.log)

## Before and after captures

The normal Before column contains actual production screenshots. The contact-reveal regression row explicitly shows an intermediate local repair. Cold-start captures use the same delayed main-controller condition and Chromium’s screenshot protocol to capture the painted page before deferred initialization. Other repair captures use matching viewport and route conditions.

| Repair/state | Before | After |
| --- | --- | --- |
| Full desktop character | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/desktop-work.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/desktop-work.png) |
| Desktop contact docking | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/desktop-contact.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/desktop-contact.png) |
| Compact mobile access | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/mobile-work.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/mobile-work.png) |
| 320px contact access | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/mobile-contact.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/mobile-contact.png) |
| Identified header fallback | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/header-fallback.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/header-fallback.png) |
| Opposite-edge desktop docking | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/left-dock.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/left-dock.png) |
| Saved minimization | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/minimized.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/minimized.png) |
| Constrained panel | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/mobile-panel.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/mobile-panel.png) |
| First-visit greeting | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/greeting.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/greeting.png) |
| Profile contextual access | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/profile.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/profile.png) |
| Case contextual access | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/case.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/case.png) |
| Mobile case actions | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/mobile-case.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/mobile-case.png) |
| Cold startup | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/cold-start.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/cold-start.png) |
| Intermediate local contact-reveal regression | [Before](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/before/contact-reveal-regression.png) | [After](/Users/dharaksh/Downloads/Dharaksh_Portfolio/screenshots/v7/after/contact-reveal-regression.png) |

The requested visual decisions ready for review are the desktop/compact sizes, placement on either safe edge, visible KIO header naming, the brief greeting, and contextual return links. The checked original SVG, palette, tour content and approved evidence underpin these repairs.

## Remaining limitations and untested surfaces

- The repaired build awaits visual approval and deployment. Its real Vercel headers, root-directory settings, social platform fetches and production after Lighthouse metrics require release-time verification.
- Mobile local loading/CPU cost remains visible in the Lighthouse trace. These individual shared-host runs provide lab observations. Real-user field data and controlled-device medians require separate measurement.
- Playwright WebKit 27.2 is the tested engine. Physical macOS/iOS Safari, Android devices, hardware GPU performance, real haptics and physical gesture ergonomics remain untested. Headless WebGL and forced fallback coverage are recorded in the browser suites.
- Physical VoiceOver/NVDA and native mobile PDF application handoffs remain untested. Automated keyboard, focus, zoom, reduced-motion and forced-colour coverage passed.
- A 35-link production probe encountered GitHub 429/503 responses, LinkedIn 999 and LeetCode/HackerRank 403 responses. The source records and links were retained. The successful journal suite also checked immutable GitHub source fallbacks. Provider rate limits and authenticated experiences constrain independent live validation.
- Authenticated product workflows, private Metro Runner gameplay and owner evidence still pending delivery require owner access. The portfolio presents their existing evidence boundaries. Third-party iframe embedding policies and mail-client delivery were not exhaustively tested. Mailto destinations and portfolio controls were tested without sending messages.

[External and PDF link observations](/Users/dharaksh/Downloads/Dharaksh_Portfolio/test-results/v7/production/links.json)

## Reproduction

Serve `site/` on port 4173 for the existing browser suites. Generate the owner-only journal preview outside the public tree and serve it on 4174 for the reading suite. `audit_v7_live.cjs`, `audit_v7_opening.cjs` and `audit_v7_components.cjs` default to the real production origin and accept `PORTFOLIO_TEST_ORIGIN` and `V7_OUTPUT` for staged comparisons. Their JSON artifacts include individual outcomes and screenshots.

```sh
npm run generate:home
npm run check:generated
npm run test:v7:kio
npm run test:v7:startup
npm run test:v7:production
python3 scripts/prepare_deploy.py --origin https://dharaksh-kataria-site.vercel.app --output dist
node scripts/audit_v7_live.cjs
node scripts/audit_v7_opening.cjs
node scripts/audit_v7_components.cjs
```

`audit_v7_performance.cjs` uses an ephemeral, pinned Lighthouse 13.6.0 CLI and the installed Playwright Chromium. Its baseline and staged comparisons expect local servers on 4176 and 4175. The existing project dependency manifest gains only test commands.

The source preview on port 4173 is available for visual approval. Release work resumes after that approval.

## Full-character Kio follow-up

The owner approved the full-character reference across the website after the initial V7 review. Desktop viewports at least 1024px wide and 650px tall now keep the existing full character at the bottom-right. A 160px right gutter reserves space beside the content. This intentionally reduces desktop content width. Mobile and short viewports retain progressive compact docking. Explicit Hide and minimize preferences remain active.

The same guide runtime now mounts on all 16 public routes through the authoritative production metadata generator. The homepage retains its fourteen-stop tour. Other pages use a page-specific introduction, the existing greetings and high-five controls, and links to the homepage tour. They provide a labeled reopen button. No second character or animation implementation was introduced.

Chromium, Firefox and WebKit each passed a targeted check on all 16 routes for the full desktop character, panel opening and Escape dismissal. Mobile profile checks passed without horizontal overflow in all three engines. A separate check verified all fourteen homepage tour options, the profile tour link, Hide and reopening. Generated-output validation passed.

The geometry regression helper now clips controls to scrolling ancestors before comparing visible bounds. The timeline contains offscreen buttons whose raw rectangles extend into the companion gutter, although the scrolling rail clips their paint. The actual visible control collision assertion remains in place.

Updated local screenshots are available in [homepage preview](test-results/v7/kio-sitewide-chromium.png) and [profile preview](test-results/v7/kio-sitewide-profile.png). Deployment and production verification await visual approval.

Follow-up regression results passed all 42 Kio records after targeted retries. One WebKit navigation timed out on the first full run and passed on retry. The tests now require exactly one shared guide script on the profile and case pages, reflecting the requested sitewide companion. All 75 secondary-page viewport overflow checks passed at widths 320, 390, 768, 1024 and 1920. Generated-output and whitespace checks passed.
