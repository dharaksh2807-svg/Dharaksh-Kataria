# V6-C accessibility review

29 November 2026. Work began from `ee79b5d` with the four V6-A audit documents present as untracked files. This review covers the homepage, profile, project index, twelve case studies and their existing interactive components.

## Confirmed repairs

- Accessible names now include visible control labels for project links, source links, section permalinks, case chapter return links, project-directory branding, Universe markers, semester controls, search dismissal, email copying and Quick View case links. Context remains available alongside the visible wording.
- Logo and Universe story links use their native content for naming. Project artwork links use native text/image alternatives, avoiding overrides that omitted conceptual artwork labels.
- Search result metadata and keyboard hints now use the existing darker green palette. The search close button has an opaque background and darker text. The scanner previously measured result metadata at 2.75 to 1 and hints at 2.96 to 1 against the dialog surface.
- Forced-colours rules use system text, link, button, border and focus colors on the homepage, case pages and project directory. These repairs respond to scanned light text against forced white backgrounds.
- Canonical renderer and case generation sources were updated alongside generated HTML. All twelve case narratives, diagrams, evidence and provenance remain available through the existing generation pipeline.

## Automated scanner

`axe-core` is a pinned development dependency. Run `npm run test:accessibility:v6` with the portfolio served at `http://127.0.0.1:4173`. `PORTFOLIO_TEST_ORIGIN` can override the origin.

The runner checks fifteen primary routes, open search, Quick View and Kio states, and four representative routes at 320px with forced colours and reduced motion. It retains complete violations and incomplete/manual-review findings in `test-results/v6-accessibility/axe-results.json`. It checks WCAG 2 A/AA, 2.1 A/AA, 2.2 AA and best-practice tags. External HTTPS requests are blocked to make local checks repeatable.

The scanner retains a `region` advisory for the homepage skip link before the main landmark. This native bypass belongs before the destination content. The gate explicitly excludes only this exact advisory while retaining its raw record. Other violations fail the command.

## Inspection and test coverage

| Area | Evidence |
| --- | --- |
| Semantic HTML and heading structure | Route-wide axe rules cover document language, headings, landmarks and semantic/ARIA errors. The profile, directory and all twelve cases were scanned. The homepage has two cinematic title stages with existing inert-state management. |
| Names and ARIA relationships | Route and open-component axe runs check names, references, roles and label wording. Repairs address observed label-content mismatches. |
| Keyboard, focus and dialogs | Existing focused accessibility tests exercise skip navigation, project filtering, search containment/restoration, gallery native modality, shortcuts and IME/modifier exclusions. Graphics tests exercise the shared diagram/screenshot inspector. |
| Contrast and focus visibility | Existing accessibility tests sample repaired text at 4.5 to 1 and focus indicators at 3 to 1. Axe scans add visible route and dialog text checks. |
| Reflow and zoom | Existing suite uses actual Chromium 200%/400% browser zoom plus 320px equivalent reflow. Profile, discovery, media and graphics suites cover responsive routes and controls. |
| Motion and forced colours | Scanner exercises reduced motion and forced colours at 320px. Existing graphics tests exercise reduced-motion inspection and forced-colour focus. |
| Alternatives and announcements | Existing media/graphics tests exercise image descriptions, provenance, text equivalents, failure recovery and keyboard access. Generated diagrams retain source links and tables. Existing status/live regions remain in use. Screen-reader announcement timing needs manual review. |
| Résumé and reading tools | Existing controller uses a named native dialog, direct original/download links, storage opt-in and text fallbacks. Dedicated reading-tool browser suite was not rerun in this review. |

## Executed commands

- `npm run test:accessibility` completed successfully after the main repairs. It covers eight grouped keyboard, focus, contrast and zoom checks. The final rerun after the contrast changes also exited successfully.
- `npm test` passed 60 of 60 case-media checks.
- `npm run test:profile` completed successfully.
- `npm run test:discovery` completed successfully.
- `npm run test:graphics` completed successfully, including inspector containment/restoration, native zoom shortcuts, emulated touch and failure recovery.
- `npm run check:generated` passed after regeneration.
- `git diff --check` passed.
- The new axe runner was executed repeatedly to diagnose and recheck repairs. The final run exited 0 across 22 route/state samples. It reported zero actionable violations and retained four homepage skip-link landmark advisories in the raw output.

Initial scan output is preserved in `test-results/v6-accessibility/initial-axe.json`. Browser results from existing suites remain in their standard `test-results/a11y`, `cases`, `profile`, `project-discovery` and `graphics` directories. These directories follow the repository's existing ignored-artifact policy.

## Manual assistive-technology procedure

Use a local HTTP server or the actual deployed build. Record OS, browser, assistive-technology version, viewport, zoom, input method, route, reproduction steps, expected result and observed result for each finding.

### VoiceOver on macOS with Safari

Enable VoiceOver with Command-F5 and enable full keyboard navigation. Use the rotor with Control-Option-U to inspect headings, landmarks, links and controls. Navigate from the homepage skip link to Work, then visit the profile, directory and every case route. Check meaningful heading order and project/evidence descriptions. Use Control-Option-Space to activate controls.

Open search and Quick View. Confirm their names are announced, keyboard focus stays inside the active modal, Escape closes it and focus returns to the opener. Repeat for screenshot, diagram and résumé dialogs. Open Kio, navigate tour stops and minimize/hide it. Confirm guidance and focus destinations remain understandable. Navigate Universe using ordinary project links and keyboard controls. Verify no duplicate announcement stream from decorative canvas elements.

### NVDA on Windows with Firefox and Chrome

Start NVDA. Use H for headings, D for landmarks, K for links and F for form controls in browse mode. Use Tab and Shift-Tab in focus mode to traverse interactive components. Verify control name, role, selected/expanded/pressed state and help text for directory filters, Proof Lab tabs, X-Ray tabs, Universe controls and Kio.

Repeat modal open, Tab wrapping, Escape and restoration checks. Change search and project filters and listen for clear result announcements. Exercise clipboard success/failure and disabled local storage. Turn Windows contrast themes on and inspect controls, selected states and focus outlines. Test 200% and 400% browser zoom and ensure actionable content remains reachable without page-level horizontal scrolling.

### TalkBack on Android with Chrome

Enable TalkBack and navigate by swiping through controls, then double-tap to activate. Inspect headings and links using reading controls. Test portrait at narrow width, landscape, large system text and browser zoom. Check the mobile menu, search, Quick View, Kio, directory filters, gallery and diagram inspector. Confirm touch exploration exposes visible controls and modal dismissal returns to the opener.

Verify that page scrolling and native pinch zoom remain usable outside diagram inspection. Open the résumé through its direct link/download fallback and test reading-history opt-in, resume and clear actions. Confirm touch targets and focused items remain visible beneath sticky controls.

## Remaining limitations

Automated runs do not establish formal WCAG 2.2 AA conformance. VoiceOver, NVDA and TalkBack procedures above remain manual work. Physical device, native PDF plugin, magnifier and braille behavior remain unverified. Axe incomplete results require human judgment, especially artwork/gradient contrast, text alternatives and diagram meaning. Forced-colour coverage samples four routes, while all twelve case pages share the repaired case stylesheet. Kio and Universe state combinations exceed the sampled scanner states. The earlier baseline's Kio first-screen-fit test failure requires separate layout investigation.
