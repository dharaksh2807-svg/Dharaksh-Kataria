# Flagship recovery — local release candidate

Based on `main` at `65c43dc`, on branch `codex/flagship-quality-recovery`. The integrated production files are staged in ignored `public-build/`. **Nothing has been pushed or deployed.**

## Changes

- **Contrast:** Custodian and MediBridge had no case theme variables. Their hero background resolved transparent against the pale page while text and secondary actions inherited light colors. Added explicit dark themes and a background fallback, retaining the portfolio’s fonts, palette and layout.
- **Distinct visual systems:** the existing project renderer now draws Custodian’s evidence convergence, quorum mismatch and review gate, and MediBridge’s recipient/donor network, stockout horizon and redistribution comparison. Case heroes have keyboard-operable inspection stages; selected-work cards use the same visuals. Both honor reduced motion and the global motion-off preference. Kio’s existing collision avoidance recognizes them. The two selected-work boards use their intrinsic height, fixing clipping from the homepage’s fixed visual ratio.
- **Actual product evidence:** four reviewed screenshots replace the empty galleries. Existing original-image viewing, technical annotations and walkthrough controls remain available. Custodian links its public judging video and retained workflow. MediBridge shows the four-day supply forecast and 26-unit donor offer, including 84-minute ETA and ₹281 simulated cost.
- **Engineering narrative:** both cases now explain contribution, implementation, verified stack, decision boundaries, actual workflow, trade-offs and measured scope. The public MediBridge submission is explicitly separate from private commercial work.
- **KV research:** Phase 4 now leads with 17/20 correct (85%), matching full cache, and 86.8% less mean retained KV storage. Raw bytes convert to **53.72 → 7.11 MiB**; the source report’s 56.3 “MiB” presentation mixed units. The page states the model/revision, seed, 1K/2K/4K split, BF16/MPS, 260-token budget and 35-token answer cap. Lexical question access, post-prefill compression, small synthetic sample and unmeasured peak memory remain explicit. Earlier failures remain in technical detail.
- **Synchronization:** canonical records generate case pages, metadata, selected work, Quick View, index, recruiter profile, chronology, skills, credentials, evidence records and charts. Project order is unchanged. Homepage opening, Rift, 3D World, typography and the existing motion system remain intact.

## Evidence and boundaries

| Project | Source and provenance | Limitation |
| --- | --- | --- |
| Custodian | [Public repository](https://github.com/dharaksh2807-svg/custodian), reviewed at `e417321e58d5bcf4b21d6d6cc1b60e3074970f94`; current public retained causal view; frame 00:17 of the published 27 December workflow; [public judging video](https://www.youtube.com/watch?v=tzQ3fJ87dlI) | Native filtering and imported warehouse incidents are separate executions. No remediation applied. Hosted automatic generation is paused. Private recruiter film excluded. |
| MediBridge | [Public submission at 5618c87](https://github.com/dharaksh2807-svg/medicbridge/tree/5618c873d79737e0537e3c6bd2a2f271f1e791a6), freshly run locally against an isolated synthetic database with the frozen 6 December scenario | Hosted sign-in did not reach protected pages during the check. Screenshots establish local reproduction, not current hosted availability or hospital outcomes. No commercial source/media included; no transfer submitted. |
| KV-cache | [Pinned Phase 4 report](https://github.com/dharaksh2807-svg/iitB/blob/f12dea89688bd021b75adefa8d549819b30db531/PHASE4_VALIDATION_REPORT.md) and [raw summary](https://github.com/dharaksh2807-svg/iitB/blob/f12dea89688bd021b75adefa8d549819b30db531/artifacts/phase4-fresh-eval/summary.json) | Twenty distinct held-out cases, four policies, 80 runs. Published results were checked against the artifacts; the model experiment was not rerun. No peak-memory, speedup or general equivalence claim. |

Media hashes, dimensions and capture provenance are in [captures.json](site/assets/media/captures.json) and the [media notes](site/assets/media/README.md).

## Validation

- Actual rendered Chromium pages checked at **320, 390, 768 and 1440 px**: no horizontal overflow, page errors or axe color-contrast violations. Keyboard inspection stages, original-image links, modal Escape, sticky chapters, reduced motion and explicit motion-off passed. [Machine-readable results](screenshots/flagship-recovery/verification.json).
- Focused case regressions: **12/12**. Motion: **18/18**. Universe: **31/31**.
- Passed: generated-content consistency, static content, profile/Quick View, discovery, evidence, graphics and walkthrough checks. Walkthrough checks cover seven walkthroughs, fourteen source-pinned frames, 24 annotations, no-JavaScript reading, touch targets and failure fallbacks.
- Reading checks passed in **Chromium, WebKit and Firefox**, including résumé preview/download, reading history and print. The résumé itself is unchanged from the main baseline; its stale test hash was corrected.
- Rift acceptance passed seven representative viewports and 25 mode/progress states, including navigation, reverse scrolling, Kio, motion controls and WebGL fallback/restoration.
- Local production staging and `git diff --check` passed. This is browser emulation, not physical-device or assistive-technology certification.

## Before / after screenshots

The before captures are from the main baseline. After captures show the local release candidate. Full-page images include architecture, workflow, galleries and results.

| Case | Desktop 1440 px | Mobile 390 px |
| --- | --- | --- |
| Custodian | [Before](screenshots/flagship-recovery/before/custodian-1440.png) · [After](screenshots/flagship-recovery/after/custodian-1440-full.png) · [Hero](screenshots/flagship-recovery/after/custodian-1440-hero.png) | [Before](screenshots/flagship-recovery/before/custodian-390.png) · [After](screenshots/flagship-recovery/after/custodian-390-full.png) |
| MediBridge | [Before](screenshots/flagship-recovery/before/medibridge-1440.png) · [After](screenshots/flagship-recovery/after/medibridge-1440-full.png) · [Gallery](screenshots/flagship-recovery/after/medibridge-1440-gallery.png) | [Before](screenshots/flagship-recovery/before/medibridge-390.png) · [After](screenshots/flagship-recovery/after/medibridge-390-full.png) |
| KV research | [Before](screenshots/flagship-recovery/before/kv-1440.png) · [After](screenshots/flagship-recovery/after/kv-1440-full.png) | [Before](screenshots/flagship-recovery/before/kv-390.png) · [After](screenshots/flagship-recovery/after/kv-390-full.png) |

Additional [homepage](screenshots/flagship-recovery/after/home-1440.png), [selected work](screenshots/flagship-recovery/after/selected-work-1440.png) and [recruiter profile](screenshots/flagship-recovery/after/profile-1440.png) captures are included. Reproduce the focused visual gate with `node scripts/qa_flagship_recovery.cjs` while serving `site/` on port 4173.
