# V6-A Portfolio Baseline Audit

Audit date: 29 November 2026 (Asia/Kolkata)  
Audited revision: `ee79b5d` (`fix: stabilize V5 native transitions and navigation assertions`)  
Branch: `main`, tracking `origin/main`; audit began with a clean worktree.  
Scope: read-only inspection and test execution. No application source was edited.

## Executive summary

This is a large, static-first portfolio with twelve project case studies, a generated homepage/profile/project directory, an interactive 3D Engineering Universe, a guide companion named Kio, evidence/provenance infrastructure, accessibility support, media galleries, diagrams and optional motion. Content is intentionally source-owned and generated into HTML. The README and project records preserve significant caveats and distinguish owner-reported claims, repository facts, research measurements, conceptual artwork and pending owner evidence.

The current browser validation is broad but fragmented across many standalone suites and only partially represented in npm scripts or CI. During this audit, the generated-output check, 60-case media suite, 31-check Universe suite, 23-check upgrades suite, and accessibility suite completed successfully. The motion suite reported **17/18**, with its quick-route first-screen fit assertion failing. The visual capture process produced captures but did not print a final pass/fail summary before returning. The interactions run stalled without output and was stopped. Python V6/V7 suites could not start because Python Playwright is missing. These are audit-run observations; prior committed reports and checked-in result files are historical evidence, not reruns.

## Repository and history

- `HEAD` is exactly `ee79b5d`; parent lineage shows V4 interaction work, V5 integration and a V5 native transition regression repair.
- Worktree was clean before inspection and remained clean after test execution.
- `origin` points to `https://github.com/dharaksh2807-svg/Dharaksh-Kataria.git`; no fetch or push was performed.
- The commit itself modifies the motion test and generated index/case metadata version strings. Earlier history includes V4 interaction commits and V5 integration.
- No V6 feature implementation exists as a tracked feature release; `scripts/test_v6.py`, `scripts/test_v7.py`, `site/v6.*`, and V6/V7 labels concern earlier experiments/quality checks and are not evidence of an implemented V6-B through V6-H roadmap.

## Feature inventory and source map

| Area | Existing behavior | Primary source files |
| --- | --- | --- |
| Homepage and global navigation | Cinematic Rift opening, name hero, six featured cards, archive, section navigation, mobile menu, search, contact and résumé links | `site/index.html`, `site/main.js`, `site/styles.css`, `site/opening.js`, `site/hero.js`, `site/hero-exit.js`, `site/rift-home.css`, `site/homepage-polish.css`, `site/interaction-system.js` |
| Profile/recruiter view | Generated static professional profile with print styles and native links | `site/profile.html`, `site/profile.css`, `scripts/render_profile.cjs`, `site/content-extra.js` |
| Twelve case studies | Six featured plus six archive project pages; problem/solution/implementation/results, limitations, diagrams, navigation, evidence and media | `site/projects/*.html`, `site/projects.js`, `site/content-extra.js`, `scripts/generate_cases.cjs`, `site/case.js`, `site/case.css`, `site/case-upgrades.js` |
| Project data and generated routes | Project record source, generated homepage/profile/directory/journal/case anchors/evidence and route freshness check | `site/projects.js`, `site/content-extra.js`, `scripts/generate_home.cjs`, `scripts/render_project_index.cjs`, `site/project-renderer.js`, `site/evidence-records.json` |
| Project media | Registered screenshots and silent videos, provenance and authorization metadata, native dialog/lightbox, optional live embeds and fallback | `site/assets/media/captures.json`, `site/assets/media/manifest.js`, `site/assets/media/README.md`, `site/case-media.js`, `scripts/install_media.py` |
| V4 interaction systems | Shared image fit/position geometry, pointer/touch/keyboard interactions, gallery inspection and focus restoration; image geometry reused for walkthrough annotation projection | `site/v4-motion.js`, `site/v4-motion.css`, `site/interaction-system.js`, `site/interaction-system.css`, `site/image-geometry.js`, `site/case-media.js` |
| Engineering Universe | Four connected districts with WebGL2 and software-rendering paths, orbit/zoom/focus, scroll tour, project links, lifecycle/resource recovery, performance adaptation and opt-in audio/haptics | `site/world.js`, `site/world-continuity.js`, `site/v8.js`, `site/v8.css`, `site/index.html`, `ENGINEERING_UNIVERSE_REPORT.md` |
| Kio | Responsive inline guide, guided tour, context cues, gestures, hide/compact/minimize persistence, focus management and reduced-motion handling | `site/guide.js`, `site/guide.css`, `site/polish-interactions.js`, `site/v6.js`, `site/v6.css` |
| V5-A evidence foundation | Typed evidence model, provenance/source hashes, stable metric IDs, source links, caveats and generated evidence records | `scripts/evidence_model.cjs`, `site/projects.js`, `site/content-extra.js`, `site/assets/media/captures.json`, `site/evidence-records.json` |
| V5-B project discovery | Generated searchable project directory, facets, URL state/history, capability connections and recommendations derived from records | `scripts/project_discovery.cjs`, `scripts/render_project_index.cjs`, `site/project-discovery.js`, `site/project-discovery.css`, `site/projects.html` |
| V5-C recruiter quick view | Shareable recruiter profile/quick-view route, profile generation and print output | `site/main.js`, `site/quick-view.css`, `site/profile.html`, `scripts/render_profile.cjs`, `scripts/test_quick_view.cjs` |
| V5-D engineering journal | Draft-only article records, approval/date gating, source excerpts, evidence blocks and no-index review preview | `content/journal.cjs`, `scripts/render_journal.cjs`, `scripts/generate_journal.cjs`, `site/journal.html`, `site/journal.css` |
| V5-E engineering graphics | Source-scoped SVG blueprints, charts and identity marks; accessible textual/data equivalents and optional inspection/animation | `content/graphics.cjs`, `scripts/technical_graphics.cjs`, `site/technical-graphics.css`, case pages, `site/case-media.js` |
| V5-F recorded walkthroughs | Approved capture-bound annotations and walkthrough steps, image geometry mapping and static text fallback | `content/walkthroughs.cjs`, `scripts/render_walkthroughs.cjs`, `site/case-walkthroughs.js`, `site/case-walkthroughs.css`, `site/image-geometry.js` |
| V5-G case-study motion and reading tools | Cross-document heading transitions, reversible/reduced motion, blueprint motion, résumé dialog/download, local reading history and print stylesheet | `site/v8.js`, `site/case-upgrades.js`, `site/reading-tools.js`, `site/reading-documents.js`, `site/reading-print.css`, `scripts/reading_tools.cjs` |
| Accessibility | Skip links, semantic landmarks, keyboard navigation, named controls, reduced motion, dialog focus management, contrast repairs, 200/400% zoom and reflow checks | `site/index.html`, `site/profile.html`, case routes, component JS/CSS files, `scripts/test_accessibility.cjs`, `test-results/a11y/` |
| Motion/rendering policy | Shared persisted motion preference, OS reduced-motion handling, reversible reveal choreography, cross-document transitions and demand/lifecycle-based 3D rendering | `site/v8.js`, `site/motion-system.css`, `site/motion.css`, `site/world.js`, `site/case-upgrades.js`, `MOTION_POLISH_REPORT.md`, `ENGINEERING_UNIVERSE_REPORT.md` |
| CI | Chromium browser acceptance workflow for Rift plus four legacy regressions | `.github/workflows/rift-home-acceptance.yml` |

The twelve routes are `alarm`, `fairshift`, `kv`, `metro`, `micchami`, `oodp`, `postpro`, `projectmatch`, `regula`, `revalue`, `srmedu`, and `toll`. Project content, evidence classifications and limitations remain in canonical records rather than being newly re-authored by this audit.

## README and package observations

The README documents feature behavior and test commands for much of the system, plus deployment metadata handling, generated content ownership and owner-evidence requirements. It explicitly says production Lighthouse/Core Web Vitals, macOS Safari, physical mobile GPU behavior and haptics are not independently measured. Its `Delivered features` list predates several later V5 capabilities, while later sections describe those additions.

`package.json` exposes 21 scripts. It pins Playwright 1.65.1 as a dev dependency and has no runtime dependencies. Many suites expect a local server at port 4173; a number of other suites launch their own ephemeral server. The sole workflow checks only `site/index.html`, `main.js`, `guide.js`, motion-related files and runs `test:rift-home`, `test:upgrades`, `test:motion`, `test:universe` and `npm test`. Most later suites are not in CI.

## Reports and current limitations

- `ENGINEERING_UNIVERSE_REPORT.md` documents implementation, lifecycle fallbacks and measurements. Its 19 Nov report cites 31/31 Universe and 60/60 case tests, and native/software measurements. This audit reran those test suites; current Chromium reported SwiftShader as its WebGL device, so the fresh performance output is not a physical GPU measurement. The report's historical Apple Metal figures are host- and run-specific.
- `MOTION_POLISH_REPORT.md` documents prior 10/10 motion, 60/60 case and 31/31 Universe results from 19 Nov. Current motion rerun is 17/18; see known issues.
- `QA_REPORT.md`, `VISUAL_UPGRADE_REPORT.md`, `ENHANCEMENT_REPORT.md`, `RIFT_V9_4_INTEGRATION_REPORT.md`, `CASE_STUDY_MEDIA_REPORT.md` and README sections preserve prior verification evidence. Several explicitly describe local/isolation-only outcomes and pending physical device, Safari, screen reader, production and approved media evidence.
- `site/assets/media/README.md` lists pending approved evidence for all twelve project workflows. Existing public UI captures are limited to six projects; they do not certify authenticated workflows or feature correctness.
- `/journal.html` intentionally shows an empty public state. Proposed articles remain drafts pending owner approval.
- Deployment social metadata is relative until `scripts/prepare_deploy.py` receives the real HTTPS origin.

## Maintenance risks and duplication

1. **Script discoverability and CI drift:** Numerous standalone suites exist, but npm mappings and CI cover only a subset. V6 work should define one auditable matrix before adding more tests.
2. **Layered CSS/JS and cache versions:** The homepage imports many versioned CSS and JS layers plus unversioned enhancements. This supports iterative feature work but makes cascade ownership and stale asset/version references harder to review.
3. **Generated HTML volume:** Homepage, profile, project directory, case pages, evidence records, graphics, walkthroughs and reading documents are generated or partly generated. Changes must be made at canonical owners and regenerated; direct output edits risk drift.
4. **Historical test artifacts:** `test-results/` contains large, numerous, differently dated reports and screenshots, including stale comparison evidence and diagnostics. Result freshness and provenance need explicit interpretation; artifacts should not be mistaken for current baseline execution.
5. **Repeated per-route markup:** Twelve static case pages intentionally preserve route-specific content but repeat shell and controls. Generation mitigates this, although generated outputs make local changes appear much larger.
6. **Overlapping feature-era naming:** `v4`, `v6`, `v7`, `v8`, `v9` filenames and V5-A…V5-G report terminology do not align as a single chronological code architecture. Keep source mapping explicit.

## Recommended V6 direction

See `V6_PHASE_PLAN.md` for prioritized work. The governing constraints are to preserve all project/evidence narratives, avoid upgrading evidence claims without new approved sources, prefer progressive enhancement, and add tests to a consolidated and reproducible gate.
