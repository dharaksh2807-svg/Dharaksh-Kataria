# Dharaksh Kataria

**Software engineering, applied AI, and interactive graphics.**

This repository contains my portfolio: a responsive collection of project case studies, an explorable 3D engineering universe, and a concise recruiter edition. It is built as a static site, so the published experience needs no application server or runtime package installation.

> **Explore the portfolio:** [Open the live site](https://dharaksh-kataria-site.vercel.app/) · [Browse the engineering universe](https://dharaksh-kataria-site.vercel.app/#universe) · [View the project index](https://dharaksh-kataria-site.vercel.app/projects.html) · [Read the recruiter edition](https://dharaksh-kataria-site.vercel.app/profile.html)

## What you’ll find

- **An interactive engineering universe** organized into Learning, Collaboration, AI Research, and 3D Creation districts. Explore with pointer, touch, or keyboard; use the inspector to open project stories.
- **12 project case studies** with implementation context, technical diagrams, evidence links, limitations, and related work. The case studies cover education, full-stack applications, AI systems, research, and interactive experiences.
- **A searchable project index** with filters, shareable result URLs, capability connections, and related-project explanations.
- **A recruiter edition** that presents selected projects in a compact, print-friendly format.
- **Accessible media and reading controls**, including screenshot galleries, optional walkthroughs, keyboard-operable figure inspection, and résumé reading options.

Claims and visuals are labeled according to their sources. Some diagrams are explanatory models rather than screenshots of production software. Project-specific evidence notes describe what has and has not been independently verified.

## Open locally

Python 3 is enough to serve the site; Node.js is only needed for generation and browser checks.

```bash
git clone https://github.com/dharaksh2807-svg/Dharaksh-Kataria.git
cd Dharaksh-Kataria
python3 -m http.server 4173 --directory site
```

Then open [http://localhost:4173](http://localhost:4173). Use an HTTP server instead of opening `site/index.html` directly so route navigation, media, and browser checks work as intended.

Useful routes:

| Route | Page |
| --- | --- |
| `/` | Portfolio homepage |
| `/#universe` | Interactive 3D engineering universe |
| `/projects.html` | Searchable project directory |
| `/profile.html` | Recruiter edition |
| `/journal.html` | Engineering journal (currently an honest empty state while articles remain drafts) |
| `/projects/srmedu.html` | Example project case study |

## Technology

- Semantic HTML, CSS, and browser-native JavaScript modules
- WebGL2 for the interactive world, with a software-rendered fallback
- Native browser APIs for dialogs, navigation transitions, audio, print, and optional vibration
- Node.js scripts for generated pages, evidence metadata, graphics, and regression checks
- Playwright for focused Chromium, Firefox, and WebKit browser coverage

The site has no runtime framework or third-party 3D library dependency. Google Fonts are optional; system font fallbacks are included. Audio and vibration are opt-in, and nothing autoplays.

## Develop and maintain

Install the pinned development dependencies when working on generation or browser checks:

```bash
npm ci
```

Homepage cards, recruiter content, case-study metadata, evidence records, graphics, walkthroughs, and journal pages share source records. Regenerate and check committed output with:

```bash
npm run generate:home
npm run check:generated
```

Generated HTML and metadata are checked into `site/` so deployment remains a static-file publish. Edit source records and templates rather than generated output. Start the local server above before running browser suites; most target `http://127.0.0.1:4173`.

Common focused checks:

| Command | Coverage |
| --- | --- |
| `npm run test:static` | Generated content freshness and static homepage content |
| `npm run test:accessibility` | Keyboard paths, focus, contrast samples, and browser zoom |
| `npm run test:evidence` | Evidence links, direct entry, history, and clipboard behavior |
| `npm run test:discovery` | Search, filters, URL state, keyboard use, and project relationships |
| `npm run test:graphics` | Technical SVG source integrity, diagrams, and figure inspection |
| `npm run test:walkthroughs` | Screenshot annotations, image geometry, and gallery behavior |
| `npm run test:technical-motion` | Case-study motion policy and static fallbacks |
| `npm run test:reading` | Reading history, résumé handling, and print output |
| `npm run test:accessibility:v6` | V6-focused accessibility checks |
| `npm run test:browser-matrix:v6` | V6 browser matrix |
| `npm run test:browser-components:v6` | V6 browser component checks |

For the full command list, see [`package.json`](package.json). The root README and the reports below document test scope and known limitations; passing an automated suite does not replace assistive-technology or physical-device review.

## Evidence, media, and privacy

The case studies distinguish public-interface captures, owner-provided material, source documentation, reported metrics, and conceptual artwork. A capture’s hash establishes file identity; it does not independently verify the depicted behavior or authorize publication. Each project page carries its own caveats.

Six projects currently have registered captures from public interfaces. Approved owner evidence is still pending for the remaining projects and for authenticated workflows, including Metro Runner gameplay. Metro Runner’s game URL and repository are intentionally omitted. See [`site/assets/media/README.md`](site/assets/media/README.md) for the capture inventory, provenance, and registration process.

Metrics retain their reported periods and source links. Research experiments, local test outcomes, and owner-reported usage are described within their stated scope; they are not presented as independent replication. See the project evidence records and each case study for specific definitions and limitations.

## Deployment

Publish the contents of `site/` to a static host. Before deployment, set the canonical and social preview metadata to the real HTTPS origin:

```bash
python3 scripts/prepare_deploy.py --origin https://YOUR-ACTUAL-DOMAIN.com
```

The script updates canonical URLs and social image metadata across the supported routes. Review the generated diff, deploy `site/`, and verify a live page and its social preview. Do not publish placeholder or relative social metadata as if it were a production domain.

## Documentation

- [`ENGINEERING_UNIVERSE_REPORT.md`](ENGINEERING_UNIVERSE_REPORT.md) — world controls, rendering, and scene checks
- [`MOTION_POLISH_REPORT.md`](MOTION_POLISH_REPORT.md) — navigation transitions, motion behavior, and Kio
- [`site/projects/README.md`](site/projects/README.md) — case-study routes, media, and browser checks
- [`site/assets/media/README.md`](site/assets/media/README.md) — capture provenance and approved media workflow
- [`V6_TEST_MATRIX.md`](V6_TEST_MATRIX.md) — focused V6 test coverage
- [`V6_KNOWN_ISSUES.md`](V6_KNOWN_ISSUES.md) — outstanding limitations and review items

## Known limitations

- Production Lighthouse results, macOS Safari behavior, mobile GPU WebGL, real-device haptics, and physical-device accessibility have not been independently measured.
- Isolated Chromium checks exercised the software-rendered 3D fallback; the test environment did not validate the actual WebGL2 GPU path.
- Some public products block iframe embedding; direct external links remain available.
- Owner-approved media for six projects and authenticated workflows remains pending, including Metro Runner gameplay.
- Journal articles are drafts and are not published. They require explicit approval and a real publication date before generation into public routes.

## Contact

For software projects, collaboration, or engineering opportunities, use [email](mailto:dharaksh2807@gmail.com) or connect on [LinkedIn](https://www.linkedin.com/in/dharaksh-kataria-a24353305/). More work and contact links are available on the [portfolio homepage](https://dharaksh-kataria-site.vercel.app/).
