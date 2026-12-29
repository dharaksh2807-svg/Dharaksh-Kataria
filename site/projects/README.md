# Project case studies

Fourteen static HTML routes retain their existing project narratives, metrics, evidence caveats, conceptual artwork, navigation and authorized links. Each has explicit Problem, Solution, Implementation and Result sections, a project-specific component-flow diagram and engineering challenge/trade-off/limitation sections. Added engineering considerations are derived from the existing case descriptions. The diagrams summarize documented components. Independent implementation verification remains subject to the evidence caveats on each page.

`../case-media.js` owns galleries, optional videos, keyboard lightboxes and live embeds independently of the decorative canvas. Lightboxes support Enter to open, Tab/Shift+Tab containment, Left/Right, Home/End, Escape to close and focus restoration. The responsive gallery collapses to one column at 640px. The existing design tokens remain in use.

Media provenance and missing evidence for all 14 projects are documented in `../assets/media/README.md`. Metro Runner remains private with approved gameplay pending.

The existing architecture figures now include source-scoped static SVG blueprints where documentation supports them, native text equivalents and six decorative domain identities. KV and FairShift measured charts include visible tables and source limitations. The existing lightbox also inspects these SVGs with fit/zoom/pan/reset and direct source/text access. Screenshot gallery navigation retains its original controls. Source ownership, deferred diagrams and generation commands are documented in the root README.

Five public galleries also provide optional normalized technical annotations and recorded-frame walkthroughs. Their generated native notes and original-image links work without JavaScript. The optional controller enhances those gallery nodes in place and reuses the same screenshot dialog. The root README records coverage, evidence limitations and geometry conventions.

## Repeatable browser checks

From the repository root, run the following commands.

```sh
npm ci
npx playwright install chromium
npm test
```

The suite serves actual HTML routes on an ephemeral localhost port and blocks external requests. It tests all 14 pages at 320, 390, 768 and 1440 pixels, six populated keyboard lightboxes, optional playback, failed assets, decorative-canvas failure, disabled JavaScript, motion preferences and iframe loading/unloading. Results and screenshots go into the ignored `test-results/cases/` directory. It leaves the V8 screenshots unchanged.

To use an existing Chromium installation, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable path before `npm test`. The result JSON records the actual browser version. Public-source availability and authenticated product functionality are outside this local regression suite.

Case technical motion reuses `v8.js` and `case-upgrades.js`. Generated blueprint assembly stages follow the existing project graph. Native SVG signals illustrate those same paths in a user-controlled finite pass. Original SVGs, complete inline diagrams and text equivalents remain static by default. Case heading IDs and chapter navigation remain unchanged. Run `npm run test:technical-motion` on port 4173 for the focused three-engine checks.
