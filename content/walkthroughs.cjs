/* Reviewed capture pins and normalized source-image points. */
'use strict';
module.exports = {
  "srmedu": {
    "scope": "Public catalogue browsing across two recorded frames.",
    "limitation": "Subject destinations, sign-in, synchronized progress and tutor interactions need additional approved media.",
    "steps": [
      {
        "id": "catalogue-overview",
        "media": "srmedu-capture-01.webp",
        "reviewedSha256": "63e88992fb652c527b337607937530cc7b6ccb707e09ea82647fcaa6846a45f0",
        "action": "Open the public dashboard and review the semester groups.",
        "explanation": "The public client groups its catalogue into semester cards. The frame records their overview state.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "semester-group",
            "x": 0.1875,
            "y": 0.4875,
            "label": "Semester grouping",
            "explanation": "A semester card groups its subject catalogue in the public JavaScript interface.",
            "evidenceRefs": [
              "srmedu-architecture-source-1"
            ]
          },
          {
            "id": "subject-summary",
            "x": 0.3515625,
            "y": 0.6625,
            "label": "Subject summary",
            "explanation": "Topic chips summarize the second semester in this recorded dashboard view.",
            "evidenceRefs": [
              "srmedu-architecture-source-1"
            ]
          }
        ]
      },
      {
        "id": "later-semesters",
        "media": "srmedu-capture-02.webp",
        "reviewedSha256": "a17fdf4d57cb7c380c491f442d0c3c8254a8f55b1da6f9f7765f7aeca9fc2e5f",
        "action": "Scroll to the later semesters and read the feature notices.",
        "explanation": "The second frame records later catalogue groups and the application’s planned-feature panel.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "later-catalogue",
            "x": 0.1875,
            "y": 0.4625,
            "label": "Later-semester catalogue",
            "explanation": "The overview continues with later-semester groups, using the same public catalogue interface.",
            "evidenceRefs": [
              "srmedu-architecture-source-1"
            ]
          },
          {
            "id": "planned-features",
            "x": 0.5,
            "y": 0.6625,
            "label": "Planned-feature notice",
            "explanation": "The panel is labeled Upcoming Features in this capture. Its cloud-sync and discussion text describes announced scope.",
            "evidenceRefs": []
          }
        ]
      }
    ]
  },
  "projectmatch": {
    "scope": "Public landing page, illustrative role preview and workflow explanation.",
    "limitation": "Authenticated profiles, applications, matching outcomes and chat require approved recordings. The example compatibility badge is illustrative.",
    "steps": [
      {
        "id": "public-entry",
        "media": "projectmatch-capture-01.webp",
        "reviewedSha256": "f737dd7184df9943bad30ef4aac1bde8804afd2657ac38e28da7ed69759cb51c",
        "action": "Open the landing page and review its discovery entry points.",
        "explanation": "The project records document a Next.js interface. This frame shows its public discovery and team-creation entry points.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "discovery-entry",
            "x": 0.43125,
            "y": 0.5875,
            "label": "Project-discovery entry",
            "explanation": "The public interface offers a project-discovery action. Its destination state needs a separate approved capture.",
            "evidenceRefs": [
              "projectmatch-architecture-source-1"
            ]
          },
          {
            "id": "platform-description",
            "x": 0.64453125,
            "y": 0.46625,
            "label": "Matching description",
            "explanation": "The landing copy describes skills, availability and experience. Repository matching code supplies separate implementation context.",
            "evidenceRefs": [
              "projectmatch-architecture-source-2"
            ]
          }
        ]
      },
      {
        "id": "example-and-explainer",
        "media": "projectmatch-capture-02.webp",
        "reviewedSha256": "6ac60778e093d0fd08993eea6c1a5c096d5c5f79f1f2209c2bd37d90db57ad11",
        "action": "Scroll to the example role and the workflow explanation.",
        "explanation": "The page presents an illustrative role and a description of profile, discovery and collaboration stages.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "example-skills",
            "x": 0.390625,
            "y": 0.2875,
            "label": "Illustrative role skills",
            "explanation": "These technology chips belong to the page’s example role. Ranking quality remains unevaluated in the recorded frames.",
            "evidenceRefs": [
              "projectmatch-architecture-source-2"
            ]
          },
          {
            "id": "workflow-description",
            "x": 0.5,
            "y": 0.775,
            "label": "Public workflow explanation",
            "explanation": "The cards describe intended profile, discovery and collaboration steps. Authenticated execution awaits approved media.",
            "evidenceRefs": [
              "projectmatch-architecture-source-3"
            ]
          }
        ]
      }
    ]
  },
  "oodp": {
    "scope": "Public learning overview, unit cards and revision entry points.",
    "limitation": "Compiler execution, AI responses and the linked lesson/revision destinations require additional approved captures.",
    "steps": [
      {
        "id": "learning-overview",
        "media": "oodp-capture-01.webp",
        "reviewedSha256": "d86acf779784320ccd24fc186452066f7047c1f3764a029f1f8122b849b9201c",
        "action": "Open the study guide and review the curriculum overview.",
        "explanation": "The project README documents unit-based learning material and the compiler/AI entry point visible in this overview.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "unit-card",
            "x": 0.2109375,
            "y": 0.8125,
            "label": "Curriculum card",
            "explanation": "The first unit card introduces classes and foundational C++ concepts in the documented learning interface.",
            "evidenceRefs": [
              "oodp-architecture-source-1"
            ]
          },
          {
            "id": "overview-summary",
            "x": 0.5546875,
            "y": 0.45625,
            "label": "Learning-material summary",
            "explanation": "The overview presents a summary of its learning material. The frame establishes the displayed interface.",
            "evidenceRefs": [
              "oodp-architecture-source-1"
            ]
          }
        ]
      },
      {
        "id": "revision-entry",
        "media": "oodp-capture-02.webp",
        "reviewedSha256": "09bf268e26b9674bea78f16e3c7f2ddc1b6a6359d5612faf0a6837d9b286fdf8",
        "action": "Scroll to the later units and emergency revision entry point.",
        "explanation": "The public guide separates later-unit material from its revision route, as described in the project README.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "topic-checklist",
            "x": 0.2109375,
            "y": 0.7625,
            "label": "Topic checklist",
            "explanation": "The unit card lists templates and exception topics within the documented curriculum.",
            "evidenceRefs": [
              "oodp-architecture-source-1"
            ]
          },
          {
            "id": "revision-route",
            "x": 0.78125,
            "y": 0.6,
            "label": "Revision entry point",
            "explanation": "The emergency-study card advertises revision material. Its destination experience awaits approved media.",
            "evidenceRefs": [
              "oodp-architecture-source-1"
            ]
          }
        ]
      }
    ]
  },
  "postpro": {
    "scope": "Public translator interface before and after entering a generic sample.",
    "limitation": "The output pane is empty in both frames. A successful model response requires approved output evidence.",
    "steps": [
      {
        "id": "empty-translator",
        "media": "postpro-capture-01.webp",
        "reviewedSha256": "ac5a39e46060f878fa337f6832348145bc1d28c821aac5d00b1a936b47faf993",
        "action": "Open the translator and review its input and context fields.",
        "explanation": "The project records describe a React client with a Next.js provider route. This frame records the empty public interface.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "plain-input",
            "x": 0.2734375,
            "y": 0.275,
            "label": "Plain-language input",
            "explanation": "The client separates the input field from the output pane. Provider execution is outside this frame.",
            "evidenceRefs": [
              "postpro-documentation"
            ]
          },
          {
            "id": "optional-context",
            "x": 0.2734375,
            "y": 0.52875,
            "label": "Optional context",
            "explanation": "An optional context field supplies a separate place for additional input.",
            "evidenceRefs": [
              "postpro-documentation"
            ]
          }
        ]
      },
      {
        "id": "sample-entry",
        "media": "postpro-capture-02.webp",
        "reviewedSha256": "04a566aa1b5eb4c7c473087dd4030504493bcc33bb85808e32aa724c62a1dfad",
        "action": "Enter the recorded generic sample and review the available action.",
        "explanation": "The second frame records entered sample text while the output pane remains empty.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "entered-sample",
            "x": 0.2734375,
            "y": 0.25,
            "label": "Entered sample",
            "explanation": "Generic text is present in the React input field in this approved capture.",
            "evidenceRefs": [
              "postpro-documentation"
            ]
          },
          {
            "id": "empty-output",
            "x": 0.703125,
            "y": 0.25,
            "label": "Output awaiting a response",
            "explanation": "The output placeholder is still visible. Successful generation needs an approved result capture.",
            "evidenceRefs": []
          }
        ]
      }
    ]
  },
  "micchami": {
    "scope": "The greeting after the recorded Begin Silently entry, followed by a scrolled view.",
    "limitation": "These frames show visual appearance and partial reveal states. Audio playback, personalization and payment processing need separate approved evidence.",
    "steps": [
      {
        "id": "greeting-entry",
        "media": "micchami-capture-01.webp",
        "reviewedSha256": "2be017ab98870786f4e413ce3308532aaaaa2e79d4872060be78a4c5e8710cb0",
        "action": "Choose Begin Silently and review the recorded greeting.",
        "explanation": "The capture registry records this frame after the silent entry. Project documentation describes a vanilla JavaScript presentation.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "greeting-heading",
            "x": 0.5,
            "y": 0.225,
            "label": "Greeting heading",
            "explanation": "The title forms the greeting’s visible typographic hierarchy. The documented presentation uses HTML, CSS and JavaScript.",
            "evidenceRefs": [
              "micchami-documentation"
            ]
          },
          {
            "id": "reveal-panel",
            "x": 0.5,
            "y": 0.4875,
            "label": "Partial text reveal",
            "explanation": "This recorded frame contains an incomplete text reveal. A still image establishes its appearance at capture time.",
            "evidenceRefs": [
              "micchami-documentation"
            ]
          }
        ]
      },
      {
        "id": "scrolled-greeting",
        "media": "micchami-capture-02.webp",
        "reviewedSha256": "435553b0a6b4ba9f573d3d97241d7d065f10b77d152d445e8f3a7b35ef6ac0d2",
        "action": "Scroll through the greeting and review its recorded visual details.",
        "explanation": "The second frame records additional greeting text and decorative effects in the presentation.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "greeting-text",
            "x": 0.5078125,
            "y": 0.4125,
            "label": "Greeting text",
            "explanation": "The scrolled capture records a later partial text state in the presentation.",
            "evidenceRefs": [
              "micchami-documentation"
            ]
          },
          {
            "id": "decorative-field",
            "x": 0.6875,
            "y": 0.65375,
            "label": "Decorative effects",
            "explanation": "The visible ornaments accompany the greeting. The project records document SVG and Canvas effects.",
            "evidenceRefs": [
              "micchami-documentation"
            ]
          }
        ]
      }
    ]
  },
  "custodian": {
    "scope": "Public retained native diagnosis and the published historical review workflow. No fresh model execution.",
    "limitation": "The warehouse quorum example is a separate execution. Native protected review requires operator authorization; the linked public recording and sanitized packages remain available.",
    "steps": [
      {
        "id": "inspect-causal-evidence",
        "media": "custodian-causal-public-20261231.png",
        "reviewedSha256": "3db17e2dc6f162fae4405eca868182e5c1d9c37ad8038fb0f301789a517e81bf",
        "action": "Follow the native causal chain.",
        "explanation": "Public retained native investigation, captured 31 December 2026. The causal path identifies normalize_transform → tracking_mart; the score is an uncalibrated heuristic. The displayed row totals are distinct from the reconciled unique-event counts.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "causal-path",
            "x": 0.7,
            "y": 0.86,
            "label": "Cause and observed effect",
            "explanation": "The retained interface links normalize_transform to the downstream tracking_mart symptom. Its causal explanation remains inferred.",
            "evidenceRefs": []
          }
        ]
      },
      {
        "id": "review-prerequisites",
        "media": "custodian-review-retained-20261227.png",
        "reviewedSha256": "637e86b10b25e2af1c3890639733ddecff9c1a5ebb103f3e698bb2c4f5bcf55d",
        "action": "Review validation and rollback prerequisites.",
        "explanation": "Frame at 00:17 of the publicly published retained workflow (27 December 2026). This historical review view exposes rollback prerequisites and unverified recoverability; it is not a fresh investigation.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "rollback-prerequisites",
            "x": 0.7,
            "y": 0.57,
            "label": "Recoverability is unverified",
            "explanation": "The displayed package distinguishes a referenced rollback artifact from a proven recovery path.",
            "evidenceRefs": []
          }
        ]
      }
    ]
  },
  "medibridge": {
    "scope": "Two genuine local UI captures from the public submission at 5618c87, using a fresh isolated synthetic database and fixed scenario clock.",
    "limitation": "Hosted evaluator entry redirected protected routes to login during 31 December review. These captures establish the local public-submission workflow, not hosted availability or private commercial capability.",
    "steps": [
      {
        "id": "inspect-stockout",
        "media": "medibridge-stockout-public-seed-20261231.png",
        "reviewedSha256": "5cc4414f21dbc5755376f2569d9e65fa9178e7b73d1f920a11b59ef68b08dfb7",
        "action": "Inspect Medicine X stockout risk.",
        "explanation": "Fresh local rendering of public submission 5618c87 with the frozen 6 December seed. Facility A / Medicine X shows four days of supply. This is not a live hospital or a hosted verification.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "four-day-risk",
            "x": 0.75,
            "y": 0.92,
            "label": "Four days of supply",
            "explanation": "20 usable units at 5 units per day yield projected depletion on 10 December, separate from the safety breach.",
            "evidenceRefs": []
          }
        ]
      },
      {
        "id": "compare-donor-offer",
        "media": "medibridge-redistribution-public-seed-20261231.png",
        "reviewedSha256": "a16212aa9e28b0251be4479f202e20134f9e29a6712fca5853697e26ea1b4d98",
        "action": "Compare the Medicine X redistribution offer.",
        "explanation": "Fresh local rendering of public submission 5618c87 with an isolated synthetic seed. Medicine X: 26-unit offer, 84-minute ETA and ₹281 simulated cost; no transfer submitted.",
        "evidenceRefs": [],
        "annotations": [
          {
            "id": "donor-offer",
            "x": 0.36,
            "y": 0.79,
            "label": "26 units at 84 minutes",
            "explanation": "The recommendation covers a 26-unit recipient need. The shown ETA and cost are synthetic estimates.",
            "evidenceRefs": []
          }
        ]
      }
    ]
  }
};
