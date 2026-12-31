/* Editorial detail for the public submissions. Core summaries/stack/metrics live in projects.js. */
module.exports = {
  custodian: {
    storyTitle: 'From symptom to <em>supported cause.</em>',
    contribution: 'As software lead for Team Vibe, I led the investigator, host-side evidence checks and review workflow. The submission belongs to Aritra Das, Dharaksh Kataria and Arnav Tandon. My engineering focus was the boundary between what a model suggests, what the captured evidence supports and what a human may approve.',
    implementation: 'The native LogiFlow simulator produces synthetic operational events; Median/MAD baselines monitor 14 metrics. An incident can also arrive as a structured evidence bundle. Bounded, typed SELECT tools collect observations from curated observe.* views. The investigator compares candidate causes, then deterministic host checks decide whether the causal claim is supported or should abstain.',
    decisions: [
      ['Separate observation from authority', 'A dedicated database reader and read-only transactions constrain source access. Custodian persists incidents, traces and review decisions in its own database. An LLM response cannot expand privileges or execute remediation.'],
      ['Verify a claim before packaging a fix', 'In the warehouse example, configuration failures are paired with passing reachability controls. The producer quorum is 1 against an authoritative requirement of 3. The recommendation corrects the producer; lowering the requirement would hide the defect. Unsupported diagnoses and recommendations can abstain.'],
      ['Make review a durable boundary', 'Evidence and frozen packages are SHA-256 bound. Decisions append to history instead of rewriting it. An engineer can approve, reject or request more investigation; the invariant stays not_applied. Validation and rollback plans remain advisory until separately verified.']
    ],
    workflow: ['Detect an abnormal metric or import a bounded incident bundle.', 'Inspect source observations, rival hypotheses and causal verification.', 'Review the proposed intervention, risks, impact and prerequisites.', 'Freeze an approval package and append a human decision. No change is executed.'],
    mediaIntro: 'Real interface evidence from the public retained investigation and the published workflow recording. The native filtering incident and imported warehouse incident are separate executions.',
    result: 'The retained native filtering case reconciles 30 unique eligible events with 20 outputs and 10 missing events, with zero observed duplicates. It attributes filtering to normalize_transform; the historical human decision requests further investigation. Separately, the hosted warehouse case identifies a quorum mismatch through 43 failed configuration checks and proposes 1 → 3. Neither workflow applies remediation.',
    tradeoff: 'Read-only evidence and deterministic gates make the reasoning inspectable, but they do not guarantee a useful remedy. Provider recovery adds latency; unresolved state and rollback prerequisites can keep a package conditional. The later five-case blinded cohort produced only one semantically correct actionable recommendation from three actionable cases.',
    links: [
      ['Watch the public judging demo', 'https://www.youtube.com/watch?v=tzQ3fJ87dlI'],
      ['Open the retained native investigation', 'https://custodian-production-aa92298d.up.railway.app/?investigation=c7f455af-1d29-4775-94ec-9b5f99a39733&tab=remediation'],
      ['Published workflow recording', 'https://github.com/dharaksh2807-svg/custodian/blob/main/submission/evidence/level2-release/retained-genuine-workflow.webm'],
      ['Read the sanitized warehouse package', 'https://github.com/dharaksh2807-svg/custodian/blob/main/submission/evidence/reliability-sprint/final-level2-package.md']
    ]
  },
  medibridge: {
    storyTitle: 'A shortage is a <em>network decision.</em>',
    contribution: 'I built the public challenge prototype across inventory modeling, deterministic planning, role-scoped application services and the evaluator experience. This case follows that public submission. Separate private commercial development is outside its source and evidence scope; the screenshots below show synthetic demonstration data.',
    implementation: 'The modular monolith keeps forecasting and allocation in pure domain functions with explicit inputs and an injected clock. PostgreSQL is the source of truth. Availability subtracts disjoint reserved, quarantined and expired buckets; in-transit supply stays separate. Rolling averages and configurable exponential smoothing feed daily first-expiry-first-out (FEFO) projections with explicit data-quality flags.',
    decisions: [
      ['Reject unsafe donors before ranking', 'Quantity alone cannot decide a transfer. Eligibility checks preserve the donor safety horizon, shelf life at arrival, cold-chain compatibility and vehicle capacity. Recipient need is evaluated at arrival. Emergency urgency takes precedence over weighted tie-break scores.'],
      ['Separate a proposal from a stock movement', 'The requester cannot approve their own transfer or purchase order. Approval reserves inventory atomically; dispatch consumes the stored reservations. Receipt accounts for good, damaged and missing quantities separately. Idempotent retries keep the append-only ledger consistent.'],
      ['Let AI explain authoritative numbers', 'Server-built, redacted fact bundles drive optional Gemini narration. Schema, numeric, currency and safety checks reject unsupported explanations. Read-only evaluators receive matching cached evidence or a labelled deterministic preview; they cannot trigger persistent operations.']
    ],
    workflow: ['Inspect Medicine X at Facility A: 20 usable units and 5 units/day.', 'Distinguish the safety-stock breach from projected stockout on 10 December.', 'Compare B’s 26-unit offer with C’s 13-unit alternative, including donor protection, expiry and ETA.', 'Review the proposal. Authorized operators independently approve, reserve, dispatch and reconcile receipt.'],
    mediaIntro: 'These captures show a fresh local run of public submission 5618c87, using an isolated synthetic database and the frozen 6 December scenario. Stockout and redistribution values are visible in the actual interface. The hosted evaluator did not reach authenticated pages during the 31 December check; these are local reproduction evidence, not a new hosted verification.',
    result: 'At the frozen clock of 6 December 2026, Facility A has four days of supply. A target of 45 units minus 19 projected units at arrival yields a 26-unit need. Donor B can offer 26 units with an 84-minute ETA and ₹281 simulated total cost; Donor C offers 13 at 88 minutes. B’s ETA includes preparation, handling, travel and receiving. These are reproducible planning outputs, not evidence of improved hospital outcomes.',
    tradeoff: 'Deterministic rules make every quantity inspectable and reproducible, but demand history can be sparse and transport is simulated. The public evaluator deliberately cannot complete operational writes. Procurement supplies an alternative when redistribution is ineligible; optional routing and AI failures remain visible through labelled fallbacks.',
    links: [
      ['Open the public evaluator', 'https://medibridge-theta-eight.vercel.app/'],
      ['Follow the five-minute walkthrough', 'https://github.com/dharaksh2807-svg/medicbridge/blob/main/docs/EVALUATOR_GUIDE.md'],
      ['Inspect fixed-seed expected outputs', 'https://github.com/dharaksh2807-svg/medicbridge/blob/main/tests/fixtures/EXPECTED_OUTPUTS.md'],
      ['Read the public verification record', 'https://github.com/dharaksh2807-svg/medicbridge/blob/main/docs/SUBMISSION_VERIFICATION.md']
    ]
  }
};
