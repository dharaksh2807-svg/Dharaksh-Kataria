# V6 Known Issues and Behavior Classification

Audit baseline: `ee79b5d`, inspected 29 November 2026. Current-run observations are separated from intentional product behavior and known environmental limitations.

## Current-run defects or failures

| Priority | Finding | Evidence | Classification |
| --- | --- | --- | --- |
| P1 | Kio quick-route first-screen-fit browser assertion fails | `npm run test:motion`: 17/18; assertion “Quick routes fit on the opening screen” failed (`false !== true`). | Test failure and likely layout/expectation regression. The suite output alone does not establish which side is wrong; inspect the target viewport and assertion before changing behavior. |
| P2 | Integrated interaction suite did not complete | `npm run test:interactions` emitted no output and stalled until stopped. | Inconclusive/harness or startup problem; not a pass and not yet a product defect. |
| P2 | Visual suite produced captures without a final status | `npm run test:visuals` printed `CAPTURED` entries, then returned without summary. | Inconclusive result reporting; determine whether test process/summary path is missing. |
| P2 | Python V6/V7 scripts cannot be run with current environment | `scripts/test_v6.py` fails importing `playwright.sync_api`. | Tooling/dependency gap; scripts are outside npm and Python Playwright is not available. |

## Intended behavior, not defects

- The public journal is intentionally empty while all proposed articles remain drafts; publication requires explicit approval and a real date.
- Metro Runner remains private. No game URL/repository or unsupported gameplay evidence should be added; approved authentic gameplay remains pending.
- Quick View, guide states, animation, diagrams, audio, vibration and local reading history are opt-in or preference-controlled. Audio does not autoplay; haptics require explicit enablement and support.
- Software rendering is capped at 30 fps by design to reserve interaction time. The WebGL and software paths have different measured performance profiles.
- Case hero images and project-card captures have separate identities; architecture diagrams are documentation-derived explanatory models, not production telemetry.
- Navigation proceeds immediately when a View Transition is skipped or unsuitable; browser cancellation during deliberate immediate Back navigation is an expected platform outcome documented by the motion report.
- The homepage/project directory/case anchors/evidence outputs are generated from canonical sources. A stale generated file is a build consistency failure, not a reason to author generated HTML directly.

## Known limitations and external dependencies

- Approved media for project workflows remains incomplete for all twelve; public-interface media exists only for six projects, and authenticated flows require owner-approved captures.
- Production Lighthouse/Core Web Vitals and real-world traffic performance are unmeasured.
- Physical Safari, mobile GPU, haptic, screen-reader and printer/PDF plugin behavior require device/assistive-technology review.
- Current audit’s WebGL browser context identified SwiftShader; it verifies browser code paths but does not establish hardware GPU performance.
- External embeds may be blocked by provider frame policy; direct links remain the fallback.
- Deployment social metadata needs a real domain via `scripts/prepare_deploy.py`.
- Existing owner-reported analytics and repository-reported test results remain labeled as such; no independent verification is implied.

## Evidence that should be revalidated

Historical reports state 19 Nov 2026 pass counts and hardware measurements; artifacts under `test-results/` span multiple dates and experiments. They remain useful evidence, but should be cited with the originating report, date, browser/device and test scope. The current audit reran only commands explicitly listed in `V6_TEST_MATRIX.md`.
