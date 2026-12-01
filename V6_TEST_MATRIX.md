# V6 Test Matrix

Audit run: 29 November 2026, from repository root. “Passed” below means executed in this audit. Historical report results are identified separately.

## Available npm commands

| Command | Coverage / setup | Audit outcome |
| --- | --- | --- |
| `npm test` | All 12 case routes, responsive widths, media/dialog/fallback paths | **60/60 passed** |
| `npm run test:universe` | WebGL/software rendering, districts, input, lifecycle, fallback, Kio/audio and performance | **31/31 passed**; current native context used SwiftShader |
| `npm run test:motion` | Navigation, shared motion, reduced motion, Kio and all case routes | **17/18; one failure**: Kio quick routes do not satisfy first-screen-fit assertion |
| `npm run test:interactions` | Integrated interactions | **Inconclusive**: process produced no output and stalled; stopped manually |
| `npm run test:upgrades` | Legacy/V5 integration and regressions | **23 passed** |
| `npm run test:visuals` | Browser screenshot capture | Captures emitted; no final completion summary observed, so outcome is **inconclusive** |
| `npm run test:rift-home` | Rift homepage browser acceptance | Available; not run in this audit |
| `npm run test:static` | Generated freshness + static project content browser checks | Available; not run as a combined command |
| `npm run generate:home` | Mutates generated outputs | Available; **not run** (read-only audit) |
| `npm run check:generated` | Generated-output freshness | Passed: “homepage, profile, directory, journal, case anchors and evidence match” |
| `npm run test:profile` | Generated freshness + profile browser checks | Available; not run |
| `npm run test:accessibility` | Keyboard, dialogs, labels, contrast, Chromium zoom/reflow | Completed; report and screenshots updated under ignored `test-results/` |
| `npm run test:evidence` | Generated freshness + evidence links/history/clipboard/no-JS | Available; not run |
| `npm run test:discovery` | Generated freshness + search/filter/history/relationships | Available; not run |
| `npm run preview:journal` | Generates owner-review draft preview | Available; not run (writes preview output) |
| `npm run test:journal` | Freshness + draft exclusion, reading, navigation, print and approval fixtures | Available; not run |
| `npm run test:graphics` | Freshness + SVG/source/data/inspector/touch | Available; not run |
| `npm run test:walkthroughs` | Freshness + image geometry/annotations/gallery/static fallback | Available; not run |
| `npm run test:technical-motion` | Freshness + Chromium/WebKit/Firefox navigation and blueprint motion | Available; not run |
| `npm run test:reading` | Freshness + PDF dialog/download/history/print; requires journal preview server | Available; not run |

The accessibility suite writes ignored output; `git status` remained clean. `test:visuals` should be checked for completion because its launcher returned after capture messages without a clear summary.

## Other scripts and direct runners

| Entry point | Execution requirements | Audit outcome / note |
| --- | --- | --- |
| `scripts/test_v6.py` | Python `playwright` package | Could not start: `ModuleNotFoundError: No module named 'playwright'` |
| `scripts/test_v7.py` | Python `playwright` package | Not reached; same missing dependency likely applies, not asserted as executed |
| `scripts/test_quick_view.cjs` | Playwright/browser | Standalone suite exists but has no package script; not run separately |
| `scripts/test_hero_exit.cjs` | Playwright/browser | Standalone suite exists but has no package script; not run separately |
| `scripts/test_impact.cjs` | Playwright/browser | Standalone suite exists but has no package script; not run separately |
| `scripts/test_opening_entry.cjs` | Playwright/browser | Standalone suite exists but has no package script; not run separately |
| `scripts/test_profile.cjs`, `test_evidence.cjs`, `test_discovery.cjs`, `test_journal.cjs`, `test_graphics.cjs`, `test_walkthroughs.cjs`, `test_technical_motion.cjs`, `test_reading_tools.cjs`, `test_static_content.cjs` | Usually local server at `127.0.0.1:4173`; reading also preview server at 4174 | Package scripts available; not run individually in this audit |
| `scripts/qa_rift_home.cjs` | Playwright and local server on 4173 | Wired as `test:rift-home`; not run |

## CI coverage

`.github/workflows/rift-home-acceptance.yml` runs on pull requests targeting `main`, manual dispatch, and selected pushes to `feat/v8-technical-showcases`. It installs Node 22, npm dependencies and Chromium, starts a local server, then runs `test:rift-home`, `test:upgrades`, `test:motion`, `test:universe`, and `npm test`. It uploads Rift screenshots. It does not run accessibility, generated freshness as a standalone gate, or the later evidence/discovery/journal/graphics/walkthrough/technical-motion/reading suites.

## Material coverage gaps

- No single command runs the full relevant matrix; some suites require manually managed servers and one requires an additional journal preview server.
- CI does not gate much of the V5-A…V5-G surface area or accessibility checks.
- No automated VoiceOver/NVDA, physical mobile, Safari device, physical haptics, production Lighthouse/Core Web Vitals, or real external authenticated workflow verification.
- The current local WebGL test uses SwiftShader and cannot stand in for a physical GPU path.
- Python-only tests depend on an undeclared/uninstalled Python Playwright environment.
- Visual captures need a clear pass/fail terminator and review protocol rather than being treated as a test result solely because images were emitted.
