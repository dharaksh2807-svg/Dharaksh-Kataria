# V4.1 cursor root-cause repair

## Scope and baseline

Repair prepared locally on `main` from `ee79b5d`. The clean workspace initially selected `codex/v6-kio-interaction-repair` at `aa074c0`. The requested baseline was selected before capturing evidence or changing files. Review status is awaiting manual visual approval.

## Confirmed causes and repairs

### Asset cache identity

`site/index.html` used `signature-audit-20261124-2` for interaction CSS and `walkthrough-geometry-20261129-1` for JavaScript. CSS had changed under its old URL, allowing a browser or intermediary cache to reuse incompatible styling. The repository confirms reused asset identity. An actual deployed stale-cache session was unavailable for inspection.

The existing homepage generator now hashes the ordered filenames and exact bytes of both interaction assets with SHA-256. Both references receive the same first 16 hexadecimal characters. Changing either asset changes both URLs. `npm run generate:home` refreshes them and `npm run check:generated` rejects stale references. The interaction acceptance test independently calculates the expected digest. The existing deployment-preparation script already runs the generation check. Release preparation must continue to include that check.

### Text classification

The old `closest('p,h1,h2,h3,h4,li,dt,dd,span')` rule surrendered entire boxes to the native cursor. Whitespace, decorative spans and nested non-text surfaces therefore produced abrupt changes unrelated to selection.

Classification now checks caret geometry and adjacent character rectangles at the pointer position. Native cursor ownership remains over selectable text glyphs. Whitespace and `user-select:none` decoration can use the custom pointer. Links, button labels/icons and the existing timeline drag region retain their control semantics. Browsers without either caret API conservatively retain the semantic text exclusion.

The original exclusions remain, including editable fields, contenteditable regions, dialogs, scene/canvas interactions, sliders, comboboxes, draggable regions, media, disclosure controls and intentionally isolated inspection experiences. Native mouse-drag selection was exercised in the browser. Active selections surrender cursor ownership globally.

### Cursor handoff

`move()` previously called `hideCursor()` whenever the deepest target changed. That removed `signature-native-hidden` and concealed the custom pointer until the scheduled `render()`. Crossing a label, SVG or other descendant therefore introduced an observable native-only interval. The custom cursor could also acquire its new mode only in a later frame.

A shared synchronous handoff now validates eligibility, selection, mode, tone, exact coordinates and native ownership within the event. Eligible-to-eligible changes keep the custom cursor visible. The previous owner's class is removed and exactly one new owner is armed before returning. `render()` uses the same classification after geometry hit-testing. Hidden cursors clear their exposed mode. Inspection cancellation precedes the synchronous mode commit, preventing a stale optical mode on a new control. Decorative geometry remains frame-coalesced. Tests inspect visibility, native suppression, class count and coordinate error inside the event before the next animation frame.

Selection-start resets pending work. Context menus, native drag start, blur, pagehide, visibility changes, resize, cancellation and motion preference changes restore the native cursor and clear transient state. The layout observer now also invalidates ordinary cursor surfaces and notices dynamically inserted/opened dialogs. Its active-interaction guard prevents cleanup from observing itself indefinitely.

The established native-cursor handoff during scrolling is retained. After scrolling settles, the actual element under the stationary pointer is hit-tested again.

### Contrast

The old tone decision depended on a small list of section classes and `.project-visual`. It could miss bright surfaces, copper fills and images elsewhere in the page.

Tone now follows the nearest rendered opaque background. Images, SVGs and CSS image/gradient backgrounds use the existing two-tone treatment. Light opaque backgrounds use the existing ivory palette. Dark and copper surfaces use champagne with the existing dark keyline. The three-pixel center marker retains champagne in every tone. Existing cursor dimensions and keyline thickness are retained.

Rendered tests compare pixels with the cursor painted and concealed over dark, ivory, copper, bright and complex backgrounds. Real project screenshot states are also exercised. Pixel separation verifies visibility in those samples. Arbitrary image content cannot be exhaustively guaranteed by these samples.

### Existing touch feedback

The original implementation already created one `signature-tap` ring for eligible controls and excluded the controls owned by `v4-motion.js`'s `interaction-pulse`. That ownership split is retained.

Trusted Chromium touch emulation exposed a hold where the ring existed but the browser's native `:active` label styling did not activate. A pointer-tracked `signature-pressed` class now reuses the existing label, arrow, sweep and subtle button-scale treatments. The press class is shared with pulse-owned controls without giving them a second ring.

Movement beyond the existing eight-pixel threshold releases the press treatment and fades the existing ring over 120 ms. Pointer release verifies the release hit target and retains the existing 320 ms ring animation. Pointer cancellation clears state immediately. Lost capture, second contact, scrolling, keyboard input and lifecycle resets also clear ownership. Release and cancellation promises retain node-identity checks so an old animation cannot remove a later ring.

No event prevents native scrolling or zooming. No pointer capture was introduced. Reduced motion and the existing motion switch suppress these enhancements through the existing gate.

## Implementation constraints

- Event-driven scheduling and finite animations remain. Idle-render counters are asserted.
- No new dependencies or permanent decorative nodes were introduced. The existing transient tap node is reused.
- The initialization guard still prevents duplicate listeners and decorative roots.
- Decorative nodes retain `pointer-events:none` and `aria-hidden`.
- Keyboard focus, selection, browser zoom, native controls and the no-JavaScript path remain covered.
- `v4-motion.js` retains ownership of its existing click pulses.

## Review limitations

Physical iOS and Android are **NOT TESTED**. Cross-browser touch lifecycle cases use dispatched PointerEvents. Chromium additionally uses trusted browser-emulated touch and pinch input. Automated screenshots omit the operating system cursor, so native ownership is also verified through computed cursor styles and hidden-class cleanup. Manual visual approval remains outstanding.
