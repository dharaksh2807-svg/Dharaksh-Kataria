# Authentic case-study media

## Registered captures

`captures.json` is the reviewed inventory. `manifest.js` is generated from it. The original gallery registers 11 screenshots and five silent public-interface walkthroughs captured on 19 November 2026. Four additional PNG frames document the public Custodian and MediBridge submissions; their provenance and limitations are below.

Each entry records the original HTTPS source, capture date, accessible description, dimensions, SHA-256 hash and explicit authorization/privacy-review status. The original November captures used fresh browser contexts and public pages. The browser viewport excludes local paths, source code, developer tools and address bars. No accounts or credentials were entered for those November captures. ReValue shows its public sign-in screen with empty fields. ProjectMatch’s public example listing remains identified as illustrative. LinkedInPostPro shows generic text entry with empty generated output.

The original images are compressed WebP captures at 1280×800. The four flagship PNGs are 1440×900 or 1440×1000. Videos are H.264 MP4, 4.8–6 seconds, silent and metadata-stripped, with fast-start enabled. Videos show interface browsing, and text entry for LinkedInPostPro. They provide visual context for the public interface. Feature correctness still relies on separate technical evidence.

The existing `*-public-01.png` files are unregistered and are outside this inventory. The original artwork in `assets/og/` and the interactive 3D models remain explicitly labeled conceptual.

## Flagship recovery captures — 31 December 2026

- **Custodian causal view:** fresh capture of the public retained native investigation, ID `c7f455af-1d29-4775-94ec-9b5f99a39733`. Its displayed row totals are not the report’s reconciled unique-event counts.
- **Custodian review gate:** frame 00:17 from the published `submission/evidence/level2-release/retained-genuine-workflow.webm`, dated 27 December. This is a historical recorded state, not a new run. The public judging video is linked from the case. The private recruiter film is excluded.
- **MediBridge stockout and redistribution:** fresh local rendering of public repository `medicbridge` at `5618c873d79737e0537e3c6bd2a2f271f1e791a6`. An isolated, newly seeded PostgreSQL database supplied only synthetic facilities and the frozen 6 December scenario. Local demo authentication was used; no credentials are visible in the frames. No transfer was submitted. The hosted evaluator did not reach authenticated pages during the check, so the captures do not establish current hosted availability. No private commercial source or media is included.

The four frames were visually inspected and registered with their exact hashes, dimensions, source URLs and captions. They appear in the existing gallery, original-image viewer and annotated workflow controls. Public authorization follows the owner’s request to use the public submissions and their published evidence.

## Missing owner evidence

| Project | Available | Still needed |
| --- | --- | --- |
| SRMedu | Two public catalogue screenshots and walkthrough | Approved subject-tool and account workflows |
| ProjectMatch | Two public landing/workflow screenshots and walkthrough | Approved authenticated matching and messaging captures |
| OODP Mastery | Two public curriculum screenshots and walkthrough | Approved compiler and learning-workflow recording |
| ReValue | Public sign-in screenshot | Approved authenticated prototype screenshots and demonstration |
| LinkedInPostPro | Empty interface, generic text-entry screenshot and walkthrough | Approved output-generation demonstration |
| Micchami Dukkadam | Two public greeting screenshots and silent walkthrough | Optional approved customization/audio demonstration |
| KV-cache research | No registered capture | Owner-approved benchmark artifacts, charts and execution recording |
| FairShift | No registered capture | Approved local worker/employer dashboard capture and demonstration |
| Regula | No registered capture | Approved retrieval monitor and benchmark recording |
| Nexus / AlarmCluster | No registered capture | Approved actual-device screenshots and alarm demonstration |
| Smart Toll Plaza | No registered capture | Approved actual Tkinter application capture and workflow demonstration |
| Metro Runner | No registered capture | Owner-approved genuine gameplay screenshots and recording |

## Adding approved media

1. Capture the actual running project. For Metro Runner, use owner-provided gameplay only. Inspect the entire recording for private paths, credentials, usernames, repository URLs and source details. Approval must precede registration.
2. Add the file to this directory with a plain basename. Use PNG/WebP/JPEG for screenshots or a silent MP4/WebM recording no longer than 60 seconds.
3. Add an entry under the relevant project slug in `captures.json`. Supply `type`, `file`, `caption`, `alt` for images, `width`, `height`, `captured` as YYYY-MM-DD, `sha256`, `approved: true` and `privacyReviewed: true`. Public captures also include `source`. Metro entries must omit source URLs.
4. Run `python3 scripts/install_media.py --confirm-authentic`. Requires FFmpeg’s `ffprobe` on PATH. Validation checks bytes, dimensions, duration, audio absence, metadata fields and review hash before atomically replacing the runtime manifest. A hash verifies file identity. Human review establishes authenticity and privacy approval.
5. Run the browser regression suite described in `site/projects/README.md`.

Absent or failed media has a textual fallback. Images load lazily. Videos remain unloaded until requested and require the native play control to start. Live-site embeds are opt-in, include direct-link fallback and can be unloaded.
