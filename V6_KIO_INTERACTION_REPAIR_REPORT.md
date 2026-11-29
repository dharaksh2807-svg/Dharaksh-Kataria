# V6-B Kio and interaction repair

Repair branch `codex/v6-kio-interaction-repair` starts from `ee79b5d`. The existing uncommitted V6-C, V6-D and V6-F work was carried onto this branch. This repair was tested against that actual working tree. No commits, pushes or deployment were performed.

## Root causes and changes

1. Kio quick routes appeared after the character and variable-length guidance inside a fixed-height scrolling body. At both 390px and 1440px the routes extended below the visible body. Moving the existing navigation to the beginning of that body makes the routes immediately reachable. Guidance, contextual project discovery and tour options continue through the same controller.
2. Once the route was reachable, the strict motion test exposed a state collision. Scrolling to Work could trigger passive project-hover guidance beneath the pointer, replacing the active tour view and its “You’re here” progress label. Passive hover now yields while a tour is active. Explicit project inspection continues to work.
3. Firefox compact guidance at 1440px measured 225px of text layout inside a 224.667px body. The desktop compact panel now reserves 440px instead of 428px, providing reading space while retaining its viewport maximum-height constraints. The test geometry remains strict.
4. Search stored `document.activeElement` as its opener even when WebKit pointer activation left the button unfocused. Search now records the event's current target for click activation and retains the active-element path for keyboard shortcuts.
5. Quick View's resource-focus test at 768px measured a link bottom at 1024.297px in a 1024px viewport after native scrolling. Focusable drawer controls now receive 8px block scroll margins so they clear the scrollport edge.

## Exact files changed in this repair

- `site/guide.js` moves the existing quick-route markup and guards passive hover during active tours.
- `site/guide.css` increases the desktop compact guidance panel height by 12px.
- `site/main.js` records the clicked search opener. This file also contains an earlier V6-C label repair, which predates this branch's work.
- `site/quick-view.css` adds focus scroll margins.
- `scripts/test_v6_kio_repair.cjs` adds focused regression coverage for the observed failures across Chromium, Firefox and WebKit at 390px and 1440px, including touch, active-tour hover, compact bounds, expansion, 320px resizing, saved continuation, progress and focus restoration.
- `V6_KIO_INTERACTION_REPAIR_REPORT.md` records this repair and evidence.

Existing motion, interaction, V4 and Quick View assertions were preserved. Other working-tree changes listed by Git belong to the preceding tasks.

## Reproduction and evidence

`test-results/v6-kio-repair/guide-before.js` and `guide-before.css` retain the pre-repair controller and stylesheet. The original motion run reported 17/18 with the quick-route containment failure. A controlled browser replay supplied the saved original controller against the actual current site and independently reproduced failure at both requested widths. `geometry.json` records strict bounds before and after, with paired screenshots `before-390.png`, `after-390.png`, `before-1440.png` and `after-1440.png`.

The repair exposed additional failures only after earlier assertions became reachable. Intermediate logs are retained rather than counted as final successes.

## Reproducible commands

Serve `site/` at `http://127.0.0.1:4173` and use the installed Playwright Chromium, Firefox and WebKit builds.

```sh
npm run test:motion
npm run test:interactions
PORTFOLIO_BROWSER=webkit npm run test:interactions
PORTFOLIO_BROWSER=firefox npm run test:interactions
npm run test:technical-motion
npm run test:upgrades
npm run test:rift-home
node scripts/test_quick_view.cjs
node scripts/test_v6_kio_repair.cjs
npm run test:browser-matrix:v6
npm run test:accessibility
npm run check:generated
```

The default interaction suite includes `verifyV4`, selected refinements, integration and targeted regressions. Its checks cover project filters, X-Ray, Proof Lab, timeline controls, native touch, optical geometry, modifier/IME exclusions and gallery interaction. The dedicated technical-motion suite tests actual navigation and transitions across all three engines. The browser matrix additionally checks renderer fallbacks and history.

## Limits

The history probe succeeded in Back/Forward traversal across all three engines but observed `pageshow.persisted === false`. Actual BFCache document restoration remains unverified in this environment. Playwright touch is emulated. Physical mobile devices and assistive technologies were not exercised during this repair. The paired screenshots document the quick-route placement before the later compact-height refinement.

## Final executed results

| Suite | Result |
| --- | --- |
| Motion | 18/18 passed, including the original strict quick-route and compact-guidance assertions |
| Full interaction / V4 | 27 grouped checks passed, empty error list |
| WebKit targeted interactions | Passed, empty error list |
| Firefox targeted interactions | Passed, empty error list |
| Focused repair test | 6/6 engine/width scenarios passed |
| Technical motion | Passed in Chromium, WebKit and Firefox, six grouped coverage summaries |
| Homepage upgrades | 23 passed |
| Rift homepage | Passed, empty error list |
| Quick View | 7/7 passed, including all eight viewport sizes |
| Browser matrix | 300/300 passed, including Universe WebGL2/software/unavailable paths and history |
| Accessibility | Passed keyboard, focus, contrast and native zoom checks |
| Generated content | Passed |
| Git whitespace checks | Passed |

Final and diagnostic logs, JSON results and repair source hashes are saved in `test-results/v6-kio-repair/`. The result directory follows the existing ignored-artifact policy. The report and focused regression script remain visible in the working tree for review.
