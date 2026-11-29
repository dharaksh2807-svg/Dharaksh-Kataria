# V6-D device and compatibility validation

29 November 2026. Browser runs used the existing portfolio working tree with V6-C changes present. V6-D adds two focused smoke runners and their npm commands. It also produces the requested reports and ignored result artifacts.

## Device availability

`xcrun xctrace list devices` identified the Mac host and several iPhone/iPad simulators. It listed no attached physical iPhone or iPad. `adb` was unavailable in the shell. Physical iOS Safari and Android Chrome testing remain pending. No iOS simulator session was launched. All responsive and touch results in this report come from Playwright browser contexts.

The Xcode inventory is copied to `test-results/v6-browser/device-inventory.log`. Bundled WebKit is recorded separately from a physical Safari run.

## Executed validation

- The new route/viewport/renderer/history matrix passed all 300 checks. It exercised three engines, six requested widths and fifteen public routes.
- `npm run test:technical-motion` completed successfully across Chromium, WebKit and Firefox. Chromium and WebKit exposed ready native heading transitions. Firefox used the existing fallback. Navigation, new-tab modifiers, Back/Forward, focus restoration, deep hashes, reduced motion, policy failure and static diagrams were exercised.
- `npm run test:reading` completed successfully. All three engines passed PDF byte/hash download checks, dialog focus restoration, capability-fixture embed creation, mobile/unsupported fallbacks, bounded opt-in history and static print checks. Chromium generated case and review-draft print PDFs.
- `npm test` passed 60 of 60 checks, covering responsive cases, keyboard galleries, video opt-in, failed media, missing rendering, disabled JavaScript and optional live preview fallbacks.
- `npm run test:graphics` completed successfully, including source integrity, diagram inspection, keyboard containment/restoration, emulated pinch/pan, failure recovery and reduced-motion behavior.
- The component smoke runner checks search and Quick View, gallery/diagram restoration and failed SVG recovery at 390px and 1440px in all three engines. The final run passed 18 of 18 checks. Its results are preserved in `components.json`.

## Findings and limitations

The BFCache probe observed `pageshow.persisted === false` in all three engines. Back/Forward navigation succeeded, so history fallback is covered. Actual restoration of a cached document still needs a browser/environment that enters BFCache for these routes.

The initial component smoke query used `KV`. Existing homepage search matches the project label/category fields and produced an empty result for that abbreviation. The test was corrected to use `SRM Smart Study Hub`, matching the source's indexed title. Initial failures remain in the diagnostic logs. The component fixture also initially targeted the hidden desktop Quick View trigger at 390px and assumed pointer clicks focus buttons in WebKit. The corrected run uses the visible mobile-menu entry and explicitly keyboard-focuses the search/Quick View openers. Pointer-click focus restoration in WebKit remains a separately observed limitation because its button click did not set the opener as the active element.

The new route tests check overflow and visible structure. They do not perform screenshot-based visual review at every engine/width combination. Browser zoom, forced colours and detailed accessibility are covered in the preceding V6-C report. No product layout repair or redesign was performed during V6-D.

PDF plugin rendering, printing to physical hardware, mobile GPU drivers, physical gesture recognizers, haptics, OS lifecycle behavior and production network/CDN behavior remain outside the executed evidence. Local tests block external requests or inject controlled failures. Public authenticated application workflows require separate project evidence.

## Physical-device follow-up procedure

On an attached iPhone, use Safari to visit the local network or deployed HTTPS origin. Record iPhone model, iOS/Safari version, orientation and text/zoom settings. On an attached Android phone, repeat in Chrome and record device model, Android/Chrome version and display scaling.

For each device, navigate homepage, profile, project directory and all twelve cases. Test browser Back/Forward, search and Quick View dismissal, Kio opening and tour continuation, Universe orbit and zoom, screenshot/diagram touch gestures, page pinch zoom, PDF original/download, reduced motion and rotation. Throttle/disconnect the network after initial load and inspect missing-media recovery. Record each outcome with steps, expected behavior, actual behavior and a screenshot or recording. Mark a case as tested only after completing it on the named physical device.
