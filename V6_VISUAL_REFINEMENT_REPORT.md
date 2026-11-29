# V6-F visual and recruiter review

Reviewed 29 November 2026 using the working tree containing V6-C and V6-D work. The implementation change adds six lines to `site/homepage-polish.css`.

## Confirmed defect and repair

The contact address inherited the generic `.email-link span` arrow styling after the Signature interaction controller wrapped its text in `.signature-action-label`. This reduced the address to 55% of its intended font size. At 320px it rendered at approximately 9.9px and occupied only 114px, weakening contact discoverability.

A scoped override restores inherited font size and baseline alignment on the address label. The directional arrow retains its smaller size. The measured result is 18px at 320px, 19.11px at 390px, 23.808px at 768px, 31.744px at 1024px and 43px at 1440/1920px. The tested pages have no document overflow at those widths.

## Review coverage

Before/after viewport captures cover Work/project cards, contact/footer, the profile, an SRM case hero, its technical diagram and contextual Kio at 320, 390, 1024 and 1440px. Additional final-state gallery and Quick View captures cover 390 and 1440px. The paired captures use the same 900px height, reduced-motion state and blocked external HTTPS requests, with locally available font fallbacks. These conditions make the local comparison repeatable.

The screenshots were inspected for typography, spacing, navigation, alignment, clipped content, gallery controls and overlap. Contact text was the confirmed visual defect repaired in this pass. Native horizontal scrolling in technical diagrams and the chapter rail is expected behavior. Kio's contextual panel includes internal scrolling. Its previously reported quick-route first-screen-fit assertion remains a separate open finding requiring focused diagnosis, since the initial screen can vary with tour context and panel state.

The profile and Quick View provide selected projects, résumé and contact paths. Existing project cards and case navigation expose engineering explanations and source/evidence sections. The reviewed serif/sans hierarchy, copper/champagne accents and charcoal/ivory surfaces retain their existing structure.

## Recruiter task walkthrough

This was an expert inspection of the available paths. No unfamiliar visitors participated during this session, and no participant timings or success rates were collected.

| Task | Existing path inspected | Observation |
| --- | --- | --- |
| Find strongest projects | Work, featured SRM card, Quick View and static profile | Featured and selected-engineering hierarchy is visible. Project strength still requires visitor judgment. |
| Identify technical contributions | Engineering X-Ray and case implementation/architecture sections | Existing component and decision explanations provide entry points. |
| Find supporting evidence | Card evidence links, case source/provenance sections and galleries | Evidence labels distinguish reported claims and recorded captures. |
| Find résumé | Profile resources, Quick View resources and contact résumé link | Native download and preview links are available. |
| Find contact information | Header contact action, Quick View/profile email and contact section | The homepage address is now readable at its intended size. |

## Visitor testing script

When 3–5 unfamiliar participants are available, start each person on the homepage in a fresh session. Ask them to think aloud without coaching.

1. Find two projects you would discuss in an interview and explain why.
2. Find one specific technical contribution and summarize it.
3. Find evidence supporting a project claim and explain its limitations.
4. Locate and open or download the résumé.
5. Find a way to contact Dharaksh.

For each task record participant identifier, device/viewport, completion, elapsed time, path, wrong turns, points of confusion and exact comments. Ask where they expected to find information after each task. Obtain permission before recording a participant. Report observations separately from expert inspection.

## Screenshot evidence

Paired examples reside in the existing ignored results tree.

- `test-results/v6-visual/before/contact-320.png` and `after/contact-320.png`
- `test-results/v6-visual/before/contact-1440.png` and `after/contact-1440.png`
- Work, profile, case, diagram and Kio pairs follow `<area>-<width>.png` in the same directories.
- Additional final-state gallery and Quick View images reside in `after/`.

The capture runner is retained at `test-results/v6-visual/capture.cjs`. With the site served on port 4173, run `node test-results/v6-visual/capture.cjs after` from the repository root to refresh final-state captures. Preserve the original `before/` directory as the pre-change reference.

## Executed validation

- `npm run test:accessibility` exited successfully, including keyboard paths, contrast samples, actual Chromium 200%/400% zoom and 320px reflow.
- `npm run test:profile` exited successfully.
- `npm run check:generated` exited successfully.
- Contact measurements at 320, 390, 768, 1024, 1440 and 1920px confirm label size equals the parent size and the smaller arrow size remains separate. Results are in `test-results/v6-visual/contact-measurements.json`.
- All 24 before and 24 paired after captures completed. Their overflow measurements are retained beside each capture set.

Normal-motion cinematic appearance, every case narrative and all interactive state combinations were not visually re-reviewed in this focused pass. Existing V6-D browser results remain the broader compatibility evidence. Manual owner visual approval is pending.
