# V6-B through V6-H Prioritized Implementation Plan

This plan follows the read-only V6-A audit. It preserves the existing project narratives, metrics, provenance, approvals, privacy boundaries and generated-source ownership. Each phase should be separately reviewable and should add/update the test matrix before broad implementation.

## V6-B — Stabilize the baseline gate (P0)

1. Diagnose the `test:motion` Kio quick-route first-screen failure at the exact viewport; determine whether product layout or assertion is incorrect, then correct only the validated cause.
2. Investigate why `test:interactions` stalls and why `test:visuals` exits without a final status. Make success/failure explicit.
3. Define deterministic local-server ownership, ports, timeouts and cleanup for browser suites.
4. Establish a documented “baseline” command set and avoid claiming skipped suites passed.

**Exit criteria:** motion suite green with meaningful assertion, interaction suite completes, visual suite exits explicitly, generated checks are clean, no unintended worktree changes.

## V6-C — Consolidate test discovery and CI (P0)

1. Add an inventory mapping every npm/standalone test to feature coverage and prerequisites.
2. Add the later V5 suites and accessibility to CI in practical shards; include generated-output freshness.
3. Resolve Python Playwright handling: declare setup/dependency or remove/retire stale test entry points after confirming their purpose.
4. Keep browser versions and artifacts attributable; upload concise result summaries and failure screenshots.

**Exit criteria:** one documented local full gate mirrors CI; all active suites have owners and reproducible prerequisites.

## V6-D — Accessibility and responsive interaction hardening (P1)

1. Review the current automated 200/400% zoom and contrast findings, including Quick View and Kio surfaces.
2. Add automated static checks for duplicate IDs, missing names/labels, invalid ARIA relationships and keyboard reachability on generated routes.
3. Perform owner-led screen-reader and physical keyboard review for high-value routes; record device/browser scope and outcomes.
4. Preserve native link, form, zoom, modifier, IME and no-JavaScript behavior.

**Exit criteria:** automated accessibility checks are CI-gated and manual review items have dated evidence without claiming formal certification.

## V6-E — Performance and rendering evidence (P1)

1. Separate SwiftShader/fault-injection results from physical GPU measurements in reports.
2. Capture repeatable production-like Core Web Vitals/Lighthouse only after a deployment origin exists; record device, network, cache and run count.
3. Recheck homepage startup cost and long page behavior with all progressive enhancements active; keep the software renderer and static bypass usable.
4. Measure current script/CSS transfer sizes and identify safe opportunities to consolidate obsolete selectors or duplicate listeners.

**Exit criteria:** reproducible, scoped before/after measurements with no new unsupported claims.

## V6-F — Reduce maintenance duplication safely (P2)

1. Map CSS/JS ownership by page and feature, including cache-busting version references.
2. Identify truly unused rules/modules with runtime and route evidence before removal.
3. Keep project records and evidence canonical; avoid creating parallel hand-maintained content stores.
4. Reduce repeated route shell markup only through generation/template sources, retaining the twelve static HTML outputs and stable anchors.

**Exit criteria:** smaller or clearer ownership surface with generated output parity and full regression coverage.

## V6-G — Evidence and media completeness workflow (P2)

1. Preserve current six-project public captures, hashes, dates and privacy review records.
2. Provide an owner-ready checklist for pending authentic project evidence; never synthesize screenshots or imply authenticated workflow completion.
3. Keep draft journal approval gating and Metro privacy constraints intact.
4. Add regression checks that evidence claims, generated diagrams/charts and media registry provenance remain consistent.

**Exit criteria:** workflow is clear and machine-checked where possible; pending evidence remains explicitly pending until owner approval.

## V6-H — Release verification and baseline refresh (P2)

1. Run the consolidated gate from a clean checkout and review visual evidence at desktop/mobile/reduced-motion states.
2. Reconcile known issues and historical reports; archive a dated, concise baseline result bundle.
3. Verify all twelve project routes, homepage, profile, directory, journal empty state, case media fallbacks and Universe bypass in the deployed build.
4. Present the concrete release candidate for owner approval before any publication/deployment action.

**Exit criteria:** all required tests have explicit statuses, limitations remain visible, evidence is preserved, and the baseline report identifies exact commit and environment.

## Cross-phase constraints

- Do not change project claims, numbers, privacy controls, media provenance, source hashes or publication approval state without a specific evidence-backed reason.
- Prefer progressive enhancement and native navigation/control fallbacks.
- Keep production/build output static and self-contained unless an approved architecture change says otherwise.
- No phase should mark historical or skipped tests as current passes.
