# Dharaksh Kataria — V8 Engineering Universe

An editorial portfolio with an original explorable 3D technical world, responsive case-study routes, project-specific animated technical models, Kio companion, and optional sound/haptic effects.

## Start

```bash
cd site
python3 -m http.server 4173
```

Open **http://localhost:4173** (important: navigate via a server, not `file://`, when testing cross-document navigation and media).

- Main page: `/`
- Interactive 3D world: `/#universe`
- A case study: `/projects/srmedu.html`
- Private game story: `/projects/metro.html` (no game site/repository URL)

All core 3D and animation code is self-contained and does not require npm or a CDN at runtime. Google Fonts load if an internet connection is available; system-font fallbacks exist.

For Universe controls, rendering measurements and repeatable scene tests, see `ENGINEERING_UNIVERSE_REPORT.md`. Motion behavior, Kio layout and navigation checks are documented in `MOTION_POLISH_REPORT.md`.

## Delivered features

1. **Four-district, interactive 3D world**: Learning, Collaboration, AI Research, and 3D Creation. WebGL2 renderer with software-perspective 3D fallback; pointer/touch orbit, scroll zoom, keyboard focus, section inspector and direct case-study links.
2. **12 distinct HTML project pages**: six featured and six supporting projects, each with challenge, implementation, architectural model, technical evidence, appropriate caveats, direct known links, and previous/next navigation.
3. **Transitions**: cross-document View Transitions API where available; graceful fade otherwise, shorter intro, scroll entrance choreography, project-card interaction, micro-feedback and dedicated case-stage animation.
4. **Kio**: 216×280 CSS px desktop in balanced mode, with compact/dismiss controls and persisted preference. World-guide stop, project-focused gestures, accessibility support.
5. **Project-specific 3D models**: original explanatory geometry on case-study pages, draggable and pausable. These are *not* screenshots of the real applications.
6. **Opt-in audio/haptics**: short stereo-positioned Web Audio synthesizer chimes on district focus, and `navigator.vibrate` only where supported and explicitly enabled. Nothing autoplays.
7. **12 social cards**: original 1200×630 PNG illustrations; `scripts/prepare_deploy.py` sets correct absolute canonical/OG URLs once a real deployment domain is known.
8. **Privacy**: Metro Runner's game URL and repo are absent from the portfolio and the included résumé's game-specific hyperlink was removed.

## Authentic case-study media

The 12 case studies include responsive galleries, accessible keyboard lightboxes, optional videos, project-specific component diagrams and explicit engineering considerations. Six public applications have 11 genuine screenshots and five short silent interface walkthroughs captured from the existing authorized public links. Captions record sources and capture dates.

Approved owner evidence remains pending for six projects, including Metro Runner gameplay. Authenticated workflows also require approved owner captures. The full inventory, verification limits and registration process are documented in `site/assets/media/README.md`. Repeatable browser test commands are in `site/projects/README.md`.

## Social previews and deployment

After deploying to your own Vercel/Netlify domain, run:

```bash
python3 scripts/prepare_deploy.py --origin https://YOUR-ACTUAL-DOMAIN.com
```

Use your actual HTTPS origin; the script checks generated content, then patches canonical URLs, `og:url`, `og:image`, and `twitter:image` in the four index/edition routes, twelve case studies and any approved journal articles. Deploy the resulting `site/` folder. Test the previews in social sharing tools after deployment. **Do not publish unpatched relative social image metadata and assume it will work on all social networks.**

## Known limitations

- Public-interface captures cover six products. Approved media for the other six projects and authenticated workflows remains pending, including Metro Runner gameplay.
- Some public products block iframe embedding. The standalone external link is always available.
- Production Lighthouse results, macOS Safari behavior, mobile GPU WebGL and real-device haptics have not been independently measured.
- Isolated Chromium tested the software-rendered 3D fallback, not the actual WebGL2 GPU path, because browser security policy blocks local navigation/GL contexts in the test environment.
- Statistics remain attributed to documented reporting windows and are not represented as independent new measurements.

## Static homepage content

`site/projects.js` and `site/content-extra.js` own project records, metrics and caveats.
`site/project-renderer.js` owns the existing card templates and the impact snapshot shared with Quick View.
After editing records or templates, run `npm run generate:home` and include the generated `site/index.html`.
Run `npm run check:generated` to reject stale HTML, or `npm run test:static` for the check plus focused browser acceptance against `http://127.0.0.1:4173`.
Serve `site/` locally on port 4173 before browser acceptance. Deployment still serves static files.
`main.js` binds filtering, inspector and navigation behavior to the generated cards.
Without JavaScript, the six featured cards and six archive story links remain available, with direct résumé and contact access.

## Static recruiter edition

`site/profile.html` is generated by `npm run generate:home` alongside homepage cards.
It reads shared `recruiterStories` from `site/content-extra.js`, project records from `site/projects.js`, and existing homepage identity/contact/resources.
`npm run check:generated` checks both outputs. `npm run test:profile` verifies the route on the local HTTP server at port 4173.
The page uses static HTML/CSS, with native links and print styles. Quick View includes its shareable route.
Deployment metadata tooling includes the route and reuses the homepage social image.

## Focused accessibility checks

Run `npm run test:accessibility` against the local site on port 4173 for keyboard paths, shortcut/IME exclusions, focus, named controls, repaired contrast samples and actual Chromium browser zoom at 200%/400%. The temporary zoom probe uses Chromium extension APIs and adds no package dependency. Screenshots use equivalent CSS viewport sizes because native-zoom capture surfaces can be incorrect in headless Chromium.
These browser checks do not establish formal WCAG compliance or replace VoiceOver/NVDA and physical-device testing.

## Evidence foundation and technical links

- `site/projects.js` and `site/content-extra.js` own project claims, impact figures, periods, caveats and source links. Impact metrics now have stable semantic IDs.
- `site/assets/media/captures.json` remains the reviewed media registry; its dates, source links and hashes are reused. The existing runtime manifest is preserved. Owner-supplied homepage previews retain their separate provenance.
- `scripts/evidence_model.cjs` defines evidence classes and measurement descriptions, deriving records from those sources. Unknown revisions/verification fields remain null. No current record is promoted to independently verified evidence.
- `site/evidence-records.json` is generated metadata for future diagrams, charts, annotations, relationships and articles. It includes project IDs, record IDs, metric IDs, source revisions and section references. Do not hand-edit it.
- `npm run generate:home` also generates case anchors, provenance details, impact-backed case metric cells and summaries. `npm run check:generated` rejects stale outputs. Existing supplementary editorial figures and case narratives remain intact.
- The KV comparison reads its values and source from its embedded generated evidence record. Its baseline/compressed values are derived from the canonical impact metric, without another manually maintained number table.

Existing case routes and anchors such as `cpStory` and `cp-chapter-cp-results` are retained. Missing chapter IDs use the existing `cp-chapter-cp-*` convention. Semantic technical targets include `cp-implementation`, `cp-architecture-flow`, `cp-limitations`, and `cp-experiment` for the KV experiment. Record anchors use `evidence-<record-id>`. Preserve these identifiers when editing or reordering content.

Section links are native anchors in initial HTML. Optional copy buttons reuse `site/clipboard.js`, including native clipboard fallback and focus restoration. A complete failure exposes the URL for manual copying. `npm run test:evidence` checks no-JavaScript routes, direct entry, native history, clipboard paths, evidence references and generated-content staleness on the local server at port 4173. Recorded external references are source attribution, not a new external verification or reproduction claim.

## Project discovery and Technical DNA

`site/projects.html` is a generated static directory of all approved project records. `scripts/project_discovery.cjs` derives its searchable descriptions, technologies, domains, status, evidence filters, capability connections and related projects from the existing project records and evidence model. There is no second authored project database.

The capability rules group explicitly named technologies. DNA membership requires a classified evidence record beyond generic project documentation or a reviewed interface capture. Projects awaiting that evidence remain in the full directory. The SVG and native expandable text list describe the same connections and link to implementation and source/limitation sections. These connections express documented context and carry no proficiency rating.

Related recommendations use shared documented technologies, domain tags and specific capability connections. HTML/CSS alone is insufficient. Candidates rank by shared technologies (three per match), domains (two) and specific capabilities (one), with a stable project-ID tie break and a maximum of three. Each displayed explanation names the shared basis. No-match records receive no recommendation section. Existing previous/next case navigation is retained.

The directory enhances generated HTML in place. Additional filters collapse on narrow screens and open when a shared URL contains an active filter. Search typing replaces the current URL state, committed select changes push history, and Back/Forward restore the controls and results. Native modifiers and IME input remain available. Unknown shared filters produce an empty result. Without JavaScript, all projects, source links, related recommendations and native DNA details remain browsable.

Use `npm run generate:home` and `npm run check:generated` for all generated routes and relationships. Run `npm run test:discovery` against the site on port 4173 for focused search/filter/history, keyboard, reflow, no-JavaScript and relationship checks. Deployment metadata includes `/projects.html` and uses the existing homepage social image.

## Static engineering journal

`content/journal.cjs` owns editorial article records outside the production `site/` tree. Project-field references and evidence IDs resolve through the existing project/evidence models during generation. Code excerpts resolve from actual repository files and carry an exact SHA-256. Unknown authorship, publication dates and committed working-tree revisions remain unassigned.

`scripts/render_journal.cjs` provides the static index/article layout, stable section contents, evidence blocks, accessible conceptual figures, source excerpts and mobile/print styles. `scripts/generate_journal.cjs` integrates with `npm run generate:home` and `npm run check:generated`. Article routes use `/journal/<semantic-id>.html`. Section IDs use stable semantic names such as `problem`, `decisions`, `evidence`, `limitations` and `sources`.

The public `/journal.html` currently has an honest empty state. All three proposed articles remain drafts. An article enters `site/journal/` only with `status: 'published'`, explicit owner approval recorded as `approved: true` and an authentic `publishedAt` date in `YYYY-MM-DD` form. An optional byline must be owner-confirmed. These fields must reflect a real editorial decision. Generation removes previously generated article output after approval is revoked, and stops on unexpected owner files. Deployment metadata checks freshness before indexing public articles.

Run `npm run preview:journal` to generate clearly marked, no-index review pages in ignored `test-results/journal-preview/`. Serve that directory separately on port 4174 to review `/journal.html`. Keep the actual portfolio running on port 4173 for project/source links. Publish only `site/`. Review drafts, source content and test artifacts stay outside that deployment root.

`npm run test:journal` verifies public draft exclusion, static reading, source links, keyboard/TOC navigation, narrow typography, forced-colour focus and print reflow. Isolated publication fixtures exercise approval/date gating, stale output, metric updates, metadata and revocation without approving real articles. Owner review remains necessary for wording, attribution, publication dates and visual approval.

## Engineering graphics

`scripts/technical_graphics.cjs` is the build-time SVG system for component blueprints, measured charts and decorative project identities. It shares one palette and vocabulary. `content/graphics.cjs` registers source documents, supported semantic node IDs and scope restrictions. Project components and connections continue to come from `systemFlow` in the existing project records. Numerical chart values resolve from the V5-A evidence model. Generated `site/assets/graphics/*.svg` and case markup belong in the static deployment output.

Five featured projects have documentation-derived blueprints in the existing `cp-architecture-flow` figures. SRM covers its public interface, service-worker caching and account/progress modules, with observed public-source hashes and dates. Its document/tutor path remains deferred. KV uses its pinned Phase 3 report. ProjectMatch uses its pinned schema, dependency, authentication and matching records. OODP uses its pinned README. FairShift uses its pinned pre-submission audit, retaining the failed live-preflight limitation. Metro's new architecture blueprint awaits approved implementation evidence. Its existing conceptual summary remains available.

KV charts show mean retained cache in MiB and all-facts recall on the recorded held-out evaluation. FairShift's chart reports focused local app/SQL outcomes with an explicit denominator. Definitions, conditions and limitations accompany visible tables. Owner-reported usage analytics are excluded from new charts. Existing Proof Lab studies and X-Ray controls retain their separate documented scopes. All six small domain identities are explicitly decorative and accompany the existing technical figures.

`site/case-media.js` extends its existing native dialog to inspect technical SVGs alongside screenshot galleries. Figure inspection provides fit, zoom, pan buttons, reset, keyboard navigation, direct originals and text/data links. Arrow keys pan while zoomed, Page Up/Down changes figures and Home fits. Pinch/drag handlers are scoped to the open figure viewport. Browser zoom modifiers and page scrolling remain native outside it. Static originals and complete equivalents work without JavaScript. Stable IDs in the canonical component records, semantic SVG node/edge/data hooks and generated evidence references prepare later assembly work. Continuous animation is unimplemented.

Run `npm run generate:home`, `npm run check:generated` and `npm run test:graphics` against the site on port 4173. The focused graphics suite covers source/data integrity, SVG arrow geometry, static/mobile reading, the shared inspector, emulated touch and recovery. Existing media, evidence and accessibility suites cover gallery compatibility and integration. Tests retain external source attribution while experiments and project-local suites remain source-reported. Physical-device, screen-reader and Safari review remain owner checks.

## Recorded project walkthroughs

`content/walkthroughs.cjs` owns the public-frame actions and annotation explanations for SRM Smart Study Hub, ProjectMatch, OODP Mastery, LinkedInPostPro and Micchami Dukkadam. Each step references an approved capture by filename and pins the reviewed SHA-256. Replacing a capture requires coordinate/content review. Positions use normalized intrinsic-image coordinates, with `(0,0)` at the top-left and `(1,1)` at the bottom-right. Evidence IDs resolve through the existing V5-A model and capture registry.

`scripts/render_walkthroughs.cjs` generates the gallery, native annotation notes, static walkthrough links and reusable metadata into existing case-study media mounts. `npm run generate:home` and `npm run check:generated` include this output. Removing a walkthrough record removes its generated block while retaining the normal gallery controller. Source metrics and complete project descriptions retain their existing owners.

The existing two-frame gallery is the resting state. Readers can enable numbered hotspots or choose an optional walkthrough step. Previous/next controls stop at the first/last step, and Show all recorded frames restores the gallery. Static HTML retains all recorded frames, action explanations, native text notes and original-image links without JavaScript. The existing case-media dialog opens original screenshots and retains gallery navigation. Hotspots stay on the inline frames.

`site/image-geometry.js` shares V4's fit/position calculations with the annotation controller. It supports contain, cover, fill, none, scale-down, percentage/keyword/pixel positions and linear percentage/pixel calculations. Marker projection accounts for content-box padding/borders, cropping and positive axis-aligned scale/translation. Cropped points hide while their notes remain available. Rotated, reflected or perspective geometry uses the complete text fallback. Layout/image changes trigger coalesced measurements on demand.

The walkthroughs describe recorded public browsing. ProjectMatch's example listing remains illustrative. LinkedInPostPro output is empty in its approved captures. Authenticated activity, successful generated results, audio and transaction/payment completion require additional approved evidence. ReValue has a sign-in-only capture. KV, Metro and FairShift await suitable approved interface media for workflow coverage.

Run `npm run test:walkthroughs` on port 4173 for independent source-pixel geometry fixtures, crop/resize transformations, keyboard/touch selection, native pinch zoom, gallery focus restoration, static reading and failure recovery. Evidence regression also checks stale annotation output and removal. The V4 interaction suite validates optical pixel mapping after the geometry extraction. Physical-device and screen-reader testing remain owner review items.

## Case-study technical motion

V5-F extends `site/v8.js`, the existing shared motion policy, and `site/case-upgrades.js`. Native `pageswap`/`pagereveal` events name one visible project heading and its corresponding case hero headline for a 400ms cross-document transition. Shared names require a route-matched session handoff at both ends. Return context stays on the native history entry for repeated Back/Forward traversal. Eligibility requires a same-origin homepage/case pair, a visible heading, normal motion and an unobstructed document. Deep case hashes, overlays and unsuitable geometry skip the transition. Existing links and return-focus state retain their navigation ownership. Current card screenshots and conceptual case-hero artwork keep separate visual identities. Native navigation proceeds immediately. The platform behavior follows the [cross-document View Transitions documentation](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document).

`scripts/technical_graphics.cjs` derives assembly stages from existing documented edges. Separate validation groups appear after application layers and receive no animated traffic. The same generated SVG supplies the complete inline blueprint and original viewer asset. Inline IDs are project-prefixed, and SVG text styles are scoped. Metro's unsupported architecture remains deferred.

Five blueprints offer a one-time 1000ms assembly and replay. Existing chapter rails retain their numbering, add Instrument Serif numerals and a thin copper rule, and receive a one-time 450ms marker reveal. Case prose remains fully visible. User-controlled explanatory signals follow only documented SVG paths in a finite pass, with pause, resume and replay. The permanent static path model and textual equivalent remain available. These signals carry no live production-traffic claim.

The shared preference, URL `motion=off`, reduced motion and print cancel motion and restore complete diagrams. Native animations pause outside the viewport, under the existing media dialog and while the document is hidden. Controls use existing case components, with one intersection observer and no new animation-frame loop or rendering dependency. Policy/controller failure leaves static diagrams, headings, source references and original links available.

Run `npm run test:technical-motion` against port 4173. It exercises Chromium, WebKit and Firefox navigation, native transition observations, source-path signal positions, first-entry/replay timing, lifecycle suspension, motion preferences, print, no-JavaScript reading and mobile reflow. The installed Firefox uses ordinary navigation fallback. Native new-tab activation uses middle-click in Chromium/Firefox and Meta-click in macOS WebKit. Deliberately interrupting a native transition can produce Chromium’s `InvalidStateError` cancellation. A controlled fixture using HEAD’s original three motion files reproduces the same message within the integrated site. The stress test records that exact cancellation separately, and unexpected errors retain their failure gate. Physical devices, browser chrome menus and assistive technology remain owner review items.

## Professional reading tools

`site/reading-tools.js` progressively enhances native résumé links with an optional native dialog. It opens the existing `site/assets/Dharaksh_Kataria_Resume.pdf` directly and preserves its download. Desktop readers can request the browser's PDF embed. Mobile, unsupported and failed embeds retain immediate original/download links. The gallery's native dialog conventions are reused. PDF handling stays separate from image zoom and pan.

`scripts/reading_tools.cjs` derives `site/reading-documents.js` from the same generated cases and approved published journal output. Routes, titles and section labels remain owned by their existing records and templates. Drafts are excluded. Generation and stale checks use the existing `generate:home` and `check:generated` commands.

The Project Index offers explicit opt-in local history. `dk-reading-enabled` stores the preference. At most eight `dk-reading-v1:<encoded-document-id>` records contain only the document ID, stable section ID, progress and last-read timestamp. Separate document keys preserve concurrent reads. Remove, clear and disable controls affect only these keys. Resume links use ordinary hashes. History leaves native scroll restoration in control and sends no data externally. Blocked or exhausted storage disables saving with a visible explanation.

`site/reading-print.css` supplies shared A4 output for cases and articles, including static diagrams, chart tables, all recorded screenshots, expanded evidence and source URLs. Optional native print controls call `window.print()`. The reading controller temporarily expands details for print and restores them afterward. CSS also exposes collapsed sources without JavaScript. Owner-review journal PDFs retain their unapproved status.

Run `npm run test:reading` against port 4173 after `npm run preview:journal` with the owner-review preview served on port 4174. The focused suite covers Chromium, WebKit and Firefox, native download byte identity, dialog fallback/focus, history validation and storage failure, concurrent tabs and print content. Real PDF-plugin, screen-reader, physical mobile and printer review remain owner checks. Deferred quality gates retain their deferred status.
