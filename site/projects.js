/* Source-of-truth data for the public portfolio. Deliberately excludes private game deployment URLs. */
window.PORTFOLIO = {
  projects: [
    {
      id: 'srmedu',
      systemFlow: { layout: 'branches', nodes: [
        { id: 'study-interface', name: 'Study interface', layer: 'Vanilla JavaScript', detail: 'The modular academic workspace brings the subject catalogue, exam intelligence and study tools together.', connects: [1, 2, 3] },
        { id: 'offline-access', name: 'Offline access', layer: 'PWA caching', detail: 'Offline-first caching reduces network dependence for eligible study content. Online tools still require their configured services.', connects: [] },
        { id: 'accounts-progress', name: 'Accounts & progress', layer: 'Firebase Auth / Firestore', detail: 'Firebase modules support authentication and account-linked progress. Cloud features can vary by production rollout.', connects: [] },
        { id: 'documents-tutor', name: 'Documents & tutor', layer: 'Drive / BYOK providers', detail: 'Cloud document integration and a subject-aware, multi-model tutor extend the study workspace. These integrations depend on configured external services.', connects: [] }
      ] },
      decision: "Offline content access reduces network dependence. Account, document and tutor features still depend on their configured services.",
      preview: { src: 'assets/media/srmedu-dashboard-provided-20261121.jpg', alt: 'SRM Smart Study Hub dashboard showing the semester catalogue and study tools', label: 'OWNER-SUPPLIED DASHBOARD · 21 NOV 2026', width: 1024, height: 666 }, num: '01', title: 'SRM Smart Study Hub', short: 'Course resources, exam intelligence and study tools in one academic workspace.',
      category: 'product', categories: ['EDTECH', 'PRODUCT ENGINEERING'], year: '2026', status: 'LIVE PRODUCT',
      highlights: [['Content', '67 subjects · 6 semesters'], ['Delivery', 'Offline-first PWA'], ['Integrations', 'Firebase · Drive · BYOK tutor']],
      theme: 'study', size: 'wide', role: 'Independent creator & developer',
      link: 'https://www.srmedu.in/', linkLabel: 'Visit live platform', source: 'https://github.com/dharaksh2807-svg/SRMedu',
      lead: 'Making university learning less fragmented, more focused, and actually useful.',
      problem: 'Notes, slides, exam papers and study tools often live in disconnected folders and apps. Finding the right material — and figuring out what matters — takes time students do not have.',
      solution: 'An independent academic workspace organizing 67 listed subjects across six semesters, with previous-year question analysis, topic heatmaps, an embedded compiler, formula tools, active recall and subject-aware AI support.',
      architecture: 'Modular vanilla JavaScript, offline-first PWA caching, Firebase Auth / Firestore modules, cloud document integration and a BYOK multi-model tutor. Some cloud features may vary by production rollout.',
      impact: {
        kind: 'owner-analytics', label: 'Owner-reported analytics',
        period: '2 Oct–10 Nov 2026', scope: 'GA4 figures reported in the résumé.',
        metrics: [
          { id: 'active-users', value: '802', label: 'active users' },
          { id: 'events', value: '7,853', label: 'events' }
        ],
        limitation: 'Owner-reported figures. Raw analytics exports are unavailable in this portfolio.',
        source: { label: 'Résumé · analytics record', href: 'assets/Dharaksh_Kataria_Resume.pdf#page=1' }
      },
      get proof() {
        const [users, events] = this.impact.metrics;
        return `Reported ${users.value} active users and ${events.value} events during ${this.impact.period}. Analytics figures are owner-reported.`;
      },
      note: 'Student-built, independent and not officially affiliated with SRMIST. Usage figures are from project analytics as reported in the CV.',
      technologies: ['JavaScript', 'Firebase', 'PWA', 'Google Drive API', 'Gemini / Claude', 'HTML / CSS'],
      concepts: ['Exam-intelligence architecture', 'Offline-first content access', 'Study workflows', 'Multi-model learning assistance']
    },
    {
      id: 'custodian',
      systemFlow: { layout: 'pipeline', nodes: [
        { id: 'anomaly', name: 'Abnormal signal', layer: 'Data platform metrics', detail: 'A pipeline anomaly or imported incident gives the investigator a bounded starting point.', connects: [1] },
        { id: 'evidence', name: 'Gather evidence', layer: 'Read-only tools', detail: 'Typed tools inspect curated operational views or imported evidence. Source systems are accessed read-only.', connects: [2] },
        { id: 'verification', name: 'Verify diagnosis', layer: 'Deterministic Python checks', detail: 'Host-side verification checks whether the captured evidence supports the root cause and proposed intervention.', connects: [3] },
        { id: 'review', name: 'Engineer review', layer: 'Approval package', detail: 'A reviewer sees the proposed change, the supporting evidence and unresolved risks. Recording approval does not apply the change.', connects: [] }
      ] },
      num: '02', title: 'Custodian', short: 'Read-only incident investigation with evidence-backed remediation proposals for engineer review.',
      category: 'product', categories: ['APPLIED AI', 'DATA RELIABILITY', 'HACKATHON'], year: '2026', status: 'LEVEL 2 SUBMISSION',
      theme: 'custodian', size: 'normal', role: 'Software lead · Team Vibe',
      link: 'https://custodian-production-aa92298d.up.railway.app/', linkLabel: 'Open hosted application', source: 'https://github.com/dharaksh2807-svg/custodian',
      lead: 'From an abnormal signal to an engineering decision.',
      problem: 'Pipeline failures surface as metrics, logs and symptoms across multiple stages. Engineers need to know which observation supports a diagnosis before they can review a change.',
      solution: 'I led development of the investigator, evidence checks and review workflow for Team Vibe’s IIT Madras SHAASTRA 2027 × FedEx SMART Center Level 2 submission.',
      architecture: 'A browser dashboard calls a Python/FastAPI service with typed tools, PostgreSQL evidence views, Gemini-assisted investigation and deterministic checks before recommendations reach the review workflow.',
      decision: 'Keep production-like source access read-only and persist case evidence and review decisions separately. The workflow can prepare a package while an engineer retains control of the proposed intervention.',
      impact: {
        kind: 'hosted-verification', label: 'Published hosted incident',
        period: '28 Dec 2026', scope: 'One hosted synthetic warehouse-loader case. The investigator identified a producer setting that conflicted with the captured quorum contract.',
        metrics: [
          { id: 'quorum-proposal', value: '1 → 3', label: 'proposed producer quorum' },
          { id: 'investigation-time', value: '5.543 s', label: 'recorded investigation time' }
        ],
        limitation: 'Human review remained pending. The change was not executed. This is one recorded run, not a latency benchmark.',
        source: { label: 'Reliability sprint · hosted evidence', href: 'https://github.com/dharaksh2807-svg/custodian/blob/main/submission/evidence/reliability-sprint/README.md' }
      },
      proof: 'In the published hosted case, Custodian linked the warehouse-loader failure to a quorum mismatch and packaged a proposal to change the producer setting from 1 to 3.',
      note: 'This is a hackathon submission evaluated on scoped incidents. Recommendations can abstain when evidence is incomplete. Approval records a decision without altering a source system.',
      technologies: ['Python', 'FastAPI', 'PostgreSQL', 'Gemini', 'TypeScript', 'Playwright'],
      concepts: ['Read-only evidence', 'Root-cause investigation', 'Human review', 'Configuration validation']
    },
    {
      id: 'medibridge',
      systemFlow: { layout: 'pipeline', nodes: [
        { id: 'inventory', name: 'Inventory & demand', layer: 'Batch and consumption records', detail: 'Facility stock, expiry dates and consumption histories supply the planning inputs.', connects: [1] },
        { id: 'forecast', name: 'Identify risk', layer: 'Deterministic forecasting', detail: 'Forecasts surface expected stockouts and unused expiry risk from tracked data.', connects: [2] },
        { id: 'options', name: 'Compare options', layer: 'Redistribution & procurement', detail: 'The prototype evaluates redistribution and reorder options under explicit supply and eligibility constraints.', connects: [3] },
        { id: 'approval', name: 'Review a proposal', layer: 'Role-scoped application', detail: 'Authorized roles govern operational actions. Public evaluators can inspect the synthetic workflow in read-only mode.', connects: [] }
      ] },
      num: '03', title: 'MediBridge', short: 'A synthetic-data planning prototype for medicine stockouts, expiry, redistribution and procurement.',
      category: 'product', categories: ['HEALTHCARE OPERATIONS', 'FULL STACK', 'HACKATHON'], year: '2026', status: 'HACKATHON PROTOTYPE',
      theme: 'medibridge', size: 'normal', role: 'Developer · public challenge submission',
      link: 'https://medibridge-theta-eight.vercel.app/', linkLabel: 'Open read-only evaluator', source: 'https://github.com/dharaksh2807-svg/medicbridge',
      lead: 'Make the replenishment decision before a shelf runs empty.',
      problem: 'Medicine supply teams must spot likely shortages and avoidable expiry early enough to move stock or order replacements.',
      solution: 'I built a planning prototype that connects stock and demand records to expiry and stockout forecasts, then presents redistribution and procurement options for human review.',
      architecture: 'Next.js and TypeScript over PostgreSQL and Prisma, with deterministic planning rules, authorized operator workflows and optional advisory explanations.',
      decision: 'Keep inventory and planning rules authoritative. The public evaluator uses synthetic data, facility-scoped viewing and enforced write denial.',
      impact: {
        kind: 'hosted-verification', label: 'Published hosted acceptance',
        period: '9 Dec 2026', scope: 'Public synthetic evaluator on the documented submission release. The acceptance record covers scoped inspection, simulator behavior and write denial.',
        metrics: [{ id: 'evaluator-write-status', value: 'HTTP 403', label: 'for attempted evaluator writes' }],
        limitation: 'The exercised data and facilities were synthetic. These checks do not establish clinical performance or production adoption.',
        source: { label: 'Submission · hosted verification', href: 'https://github.com/dharaksh2807-svg/medicbridge#verification-and-judging-evidence' }
      },
      proof: 'The public submission records hosted read-only access, five evaluator capability areas and server-side rejection of writes.',
      note: 'The public demo uses synthetic data. AI explanations are advisory and the public evaluator offers a deterministic preview.',
      technologies: ['Next.js', 'TypeScript', 'PostgreSQL', 'Prisma', 'React', 'Gemini'],
      concepts: ['Stockout forecasting', 'Expiry management', 'Redistribution', 'Role-scoped decisions']
    },
    {
      id: 'projectmatch',
      systemFlow: { layout: 'pipeline', nodes: [
        { id: 'collaboration-ui', name: 'Collaboration UI', layer: 'Next.js / TypeScript', detail: 'Project and skill profiles, role applications and messaging form the collaboration interface.', connects: [1] },
        { id: 'application-workflows', name: 'Application workflows', layer: 'NextAuth / weighted matching', detail: 'Authenticated workflows coordinate weighted compatibility, recruitment, messaging and configurable AI provider calls.', connects: [2] },
        { id: 'relational-persistence', name: 'Relational persistence', layer: 'Prisma / PostgreSQL', detail: 'The repository confirms 28 Prisma schema models for the project’s relational data.', connects: [3] },
        { id: 'test-infrastructure', name: 'Test infrastructure', validation: true, layer: 'Vitest / Playwright', detail: 'The documented test stack covers application behavior. Performance and ranking claims still depend on their test or organizer evidence.', connects: [] }
      ] },
      decision: "Weighted compatibility makes ranking explicit. Its usefulness still needs evaluation with real teams and configured provider services.",
      preview: { src: 'assets/media/projectmatch-capture-01.webp', alt: 'ProjectMatch public collaboration platform', label: 'PUBLIC INTERFACE · 19 NOV 2026', width: 1280, height: 800 }, num: '04', title: 'ProjectMatch', short: 'Student team formation with deterministic compatibility scoring and hackathon discovery.',
      category: 'product', categories: ['FULL STACK', 'COLLABORATION'], year: '2026', status: 'LIVE DEMO',
      theme: 'match', size: 'normal', role: 'Independent developer',
      link: 'https://projectmatch-phi.vercel.app/', linkLabel: 'Explore the app', source: 'https://github.com/dharaksh2807-svg/projectmatch',
      lead: 'A better way to find the right people for ambitious projects.',
      problem: 'Student teams commonly form through existing networks rather than aligning around complementary skills, time availability and project needs.',
      solution: 'A collaboration and hackathon-discovery platform with a deterministic five-factor score based on skills, availability, interests, experience and reputation.',
      architecture: 'Next.js + TypeScript, PostgreSQL with 28 Prisma models, NextAuth, provider SDKs, test infrastructure with Vitest and Playwright.',
      impact: {
        kind: 'repository-structure', label: 'Repository-supported engineering',
        period: 'Repository revision · 24 Oct 2026 UTC', scope: 'Model declarations counted in prisma/schema.prisma.',
        metrics: [{ id: 'prisma-models', value: '28', label: 'Prisma model declarations' }],
        limitation: 'Schema scope is documented. Ranking quality and performance claims require separate evidence.',
        source: { label: 'Prisma schema · pinned revision', href: 'https://github.com/dharaksh2807-svg/projectmatch/blob/5aef8e85f786382ca7dbf42311092e6d4c7eb9c3/prisma/schema.prisma' }
      },
      get proof() {
        return `${this.impact.metrics[0].value} Prisma schema models confirmed in repository. Hackathon ranking and performance metrics remain organizer / test-evidence dependent.`;
      },
      note: 'Development is ongoing. Features depend on application configuration and external service availability.',
      technologies: ['Next.js', 'React', 'TypeScript', 'PostgreSQL', 'Prisma', 'Playwright'],
      concepts: ['Weighted ranking', 'Relational data modeling', 'Authentication', 'Project collaboration']
    },
    {
      id: 'kv',
      systemFlow: { layout: 'pipeline', nodes: [
        { id: 'model-context', name: 'Model & context', layer: 'Qwen2.5-1.5B', detail: 'PyTorch and Hugging Face Transformers provide the model used in the documented long-context experiments.', connects: [1] },
        { id: 'retained-states', name: 'Select retained states', layer: 'Observation-guided retention', detail: 'Record-aware selection is compared against sliding-window, StreamingLLM-style and static H2O-style baselines.', connects: [2] },
        { id: 'decode-budget', name: 'Decode within budget', layer: 'KV budget / absolute RoPE', detail: 'Exact post-decode KV budget enforcement and absolute RoPE positions address decoding correctness.', connects: [3] },
        { id: 'evaluation', name: 'Evaluate & compare', validation: true, layer: 'Reproducible artifacts', detail: 'Reproducible seeds and independently checked benchmark artifacts support the corrected 60-question experiment. General reliability remains unestablished.', connects: [] }
      ] },
      decision: "Retaining fewer KV states lowers retained-cache size. The documented recall difference and unresolved consistency issues constrain the result.",
      num: '05', title: 'Less memory. More context.', short: 'Researching KV-cache compression for long-context LLMs.',
      category: 'research', categories: ['LLM SYSTEMS', 'RESEARCH'], year: '2026', status: 'EXPERIMENTAL',
      theme: 'kv', size: 'normal', role: 'Research contributor · Team AutonomOS',
      link: 'https://github.com/dharaksh2807-svg/iitB/blob/main/PHASE3_RESEARCH_REPORT.md', linkLabel: 'Explore the research', source: 'https://github.com/dharaksh2807-svg/iitB',
      lead: 'What can a language model remember when its working memory is constrained?',
      problem: 'Autoregressive inference retains key/value states that grow with context length. Reducing retained states without collapsing recall requires careful selection and correct decoding.',
      solution: 'Built and evaluated an observation-guided cache retention pipeline, comparing record-aware selection against sliding-window, StreamingLLM-style and static H2O-style baselines on synthetic long-context questions.',
      architecture: 'PyTorch + Hugging Face Transformers on Qwen2.5-1.5B. Exact post-decode KV budget enforcement, absolute RoPE positions, reproducible seeds and independently checked benchmark artifacts.',
      impact: {
        kind: 'experimental', label: 'Experimental research measurement',
        period: 'Report dated 31 Oct 2026',
        scope: 'V2 · 60 synthetic held-out questions · Qwen2.5-1.5B-Instruct · 1K/2K contexts · B=260.',
        metrics: [
          { id: 'retained-kv-memory', value: '42.53 → 7.11 MiB', label: 'mean retained KV · full → compressed' },
          { id: 'all-facts-recall', value: '83.3% → 80.0%', label: 'all-facts recall · full → compressed' }
        ],
        limitation: 'The predeclared query-type consistency criterion failed. Peak-memory savings and general long-context reliability remain unestablished.',
        source: { label: 'Phase 3 report · V2 results', href: 'https://github.com/dharaksh2807-svg/iitB/blob/f12dea89688bd021b75adefa8d549819b30db531/PHASE3_RESEARCH_REPORT.md#v2-independent-held-out-results-reservation-correct-consistency-still-fails' }
      },
      get proof() {
        const [memory, recall] = this.impact.metrics;
        return `One corrected 60-question experiment: ${memory.value} mean retained KV; ${recall.value} all-facts recall (full-cache → compressed).`;
      },
      note: 'Experimental result only. Peak-memory savings and general long-context reliability have not been established. The repository documents unresolved consistency limitations.',
      technologies: ['Python', 'PyTorch', 'Transformers', 'Qwen2.5', 'MPS', 'Benchmarking'],
      concepts: ['Memory-efficient inference', 'Retention policies', 'Reproducible evaluation', 'Failure analysis']
    },
    {
      id: 'metro',
      systemFlow: { layout: 'pipeline', nodes: [
        { id: 'generated-track', name: 'Generated track', layer: 'Procedural generation', detail: 'Procedural tracks and obstacles create the runner’s changing environment.', connects: [1] },
        { id: 'movement-collision', name: 'Movement & collision', layer: 'TypeScript / game systems', detail: 'Three-lane movement, train-roof traversal and collisions must stay synchronized as the game speeds up.', connects: [2] },
        { id: 'world-feedback', name: 'World & feedback', layer: 'Three.js / WebGL / Web Audio', detail: 'Real-time rendering and audio present the dynamic world, collectibles and powers.', connects: [3] },
        { id: 'gameplay-regression', name: 'Gameplay regression', validation: true, layer: 'Tests in development', detail: 'Automated gameplay regression tests are in development. Solvability and collision behavior need evidence across generated sequences.', connects: [] }
      ] },
      decision: "Procedural generation creates variety. Solvability and collision behavior need gameplay regression evidence across generated sequences.",
      num: '06', title: 'Metro Runner 3D', short: 'An endless runner built from geometry, systems and timing.',
      category: 'interactive', categories: ['REAL-TIME 3D', 'GAME DEVELOPMENT'], year: '2026', status: 'IN DEVELOPMENT',
      theme: 'metro', size: 'compact', role: 'Independent developer',
      link: null, linkLabel: null, source: null,
      lead: 'Designing the kind of moment-to-moment play that feels good before it looks impressive.',
      problem: 'Procedural runners are deceptively complex: movement, train geometry, collisions and generated obstacles must stay synchronized at increasingly high speeds.',
      solution: 'A browser-based 3D endless runner with three-lane movement, train-roof traversal, dynamic environments, collectible systems, powers and persistent progression.',
      architecture: 'Three.js, TypeScript, WebGL and Vite, with procedural track generation, collision systems, Web Audio, and automated gameplay regression tests.',
      proof: 'Technical systems and tests are in development. Public release and final visual-quality certification are not claimed.',
      note: 'Metro Runner is in private development. No playable deployment or source repository is linked from this portfolio; visuals are original conceptual art.',
      technologies: ['Three.js', 'TypeScript', 'WebGL', 'Vite', 'Procedural generation', 'Physics'],
      concepts: ['Collision engineering', 'Procedural solvability', 'World generation', 'Performance']
    },
    {
      id: 'oodp',
      systemFlow: { layout: 'branches', nodes: [
        { id: 'learning-interface', name: 'Learning interface', layer: 'HTML / CSS / JavaScript', detail: 'An interactive learning site organizes five teaching units, 30+ topics and 100+ code examples.', connects: [1, 2, 3] },
        { id: 'runtime-explanations', name: 'Runtime explanations', layer: 'Visual learning models', detail: 'Visual explanations and dry runs cover memory behavior, dispatch, exception flow, pitfalls and practice.', connects: [] },
        { id: 'cpp-execution', name: 'Run C++ examples', layer: 'Embedded execution', detail: 'Embedded C++ execution supports experimentation with examples. Compiler integration introduces an external service dependency.', connects: [] },
        { id: 'revision-assistance', name: 'Revision & assistance', layer: 'Study workflows / AI support', detail: 'Revision workflows and AI support complement the teaching material. AI integration depends on its external services.', connects: [] }
      ] },
      decision: "Embedded execution supports experimentation. External compiler and AI integrations introduce service dependencies.",
      preview: { src: 'assets/media/oodp-capture-01.webp', alt: 'OODP Mastery public learning interface', label: 'PUBLIC INTERFACE · 19 NOV 2026', width: 1280, height: 800 }, num: '07', title: 'OODP Mastery', short: 'C++ learning through explanations, runtime models and executable examples.',
      category: 'product', categories: ['EDTECH', 'C++ LEARNING'], year: '2026', status: 'LIVE PRODUCT',
      theme: 'oodp', size: 'compact', role: 'Independent creator & developer',
      link: 'https://oops-mastery.netlify.app/', linkLabel: 'Explore learning platform', source: 'https://github.com/dharaksh2807-svg/oops-mastery.',
      lead: 'Helping students understand what their code does — not just memorize definitions.',
      problem: 'Many students study object-oriented programming as vocabulary, without grasping memory behavior, dispatch, exception flow or why a design works.',
      solution: 'Five teaching units, 30+ topics, 100+ code examples and a 12-layer learning method covering intuition, internal behavior, dry runs, pitfalls and practice.',
      architecture: 'An interactive HTML, CSS and JavaScript learning site with embedded C++ execution, visual explanations, revision workflows and AI support.',
      impact: {
        kind: 'owner-analytics', label: 'Owner-reported analytics',
        period: '1–28 May 2026', scope: 'GA4 figures reported in the résumé.',
        metrics: [
          { id: 'active-users', value: '2,765', label: 'active users' },
          { id: 'events', value: '71,726', label: 'events' }
        ],
        limitation: 'Owner-reported figures. Raw analytics exports are unavailable in this portfolio.',
        source: { label: 'Résumé · analytics record', href: 'assets/Dharaksh_Kataria_Resume.pdf#page=1' }
      },
      get proof() {
        const [users, events] = this.impact.metrics;
        return `Reported ${users.value} active users, ${events.value} events during ${this.impact.period}; analytics source documented in the résumé.`;
      },
      note: '',
      technologies: ['C++', 'JavaScript', 'HTML / CSS', 'Compiler integration', 'Netlify'],
      concepts: ['Learning design', 'Runtime reasoning', 'Exam workflows', 'Interactive examples']
    },
    {
      id: 'fairshift',
      systemFlow: { layout: 'pipeline', nodes: [
        { id: 'worker-employer', name: 'Worker & employer', layer: 'Next.js dashboards', detail: 'Separate dashboards expose attendance transitions, wage discrepancies and structured disputes.', connects: [1] },
        { id: 'authorized-records', name: 'Authorized records', layer: 'Supabase / PostgreSQL RLS', detail: 'Row-level security centralizes access constraints around the prototype’s database records.', connects: [2] },
        { id: 'pay-rules', name: 'Transactional pay rules', layer: 'SQL / integer-paise arithmetic', detail: 'Transactional SQL functions and integer-paise arithmetic support sector-specific pay calculations.', connects: [3] },
        { id: 'focused-validation', name: 'Focused validation', validation: true, layer: 'App / SQL audit', detail: 'The repository pre-submission audit records 62 passing focused app/SQL tests. Production readiness remains unverified.', connects: [] }
      ] },
      decision: "Database transactions and row-level security centralize correctness constraints. The documented local tests leave production readiness unverified.",
      num: '08', title: 'FairShift', short: 'Making work hours, wages and disputes easier to understand.',
      category: 'product', categories: ['FULL STACK', 'HACKATHON'], year: '2026', status: 'HACKATHON PROTOTYPE',
      theme: 'fair', size: 'compact', role: 'Independent developer',
      link: null, linkLabel: null, source: 'https://github.com/dharaksh2807-svg/hackathon',
      lead: 'The details of a payslip should never be a mystery.',
      problem: 'Workers and employers need understandable records of shifts, overtime, breaks and disagreements over calculated wages.',
      solution: 'Separate worker and employer dashboards, attendance state transitions, sector-specific pay rules, discrepancy detection and structured dispute resolution.',
      architecture: 'Next.js and Supabase/PostgreSQL with row-level security, transactional SQL functions and integer-paise financial arithmetic.',
      impact: {
        kind: 'repository-audit', label: 'Repository audit · prototype',
        period: 'Audit dated 27 Oct 2026', scope: 'Focused local app/SQL suite · PGlite Auth shim · 0 failed.',
        metrics: [{ id: 'app-sql-tests', value: '62 passed · 1 skipped', label: 'local app/SQL tests' }],
        limitation: 'Repository-reported run. Real Supabase preflight failed. Production readiness remains unverified.',
        source: { label: 'Pre-submission audit · exact checks', href: 'https://github.com/dharaksh2807-svg/hackathon/blob/7b0cceb2b361af7b69f494ba9b473546ca41de1d/docs/AUDIT_REPORT.md' }
      },
      get proof() {
        return `Repository pre-submission audit records ${this.impact.metrics[0].value} in the focused local app/SQL suite. Live deployment readiness was not established.`;
      },
      note: 'This is a hackathon prototype; not a live payroll or payment-processing service.',
      technologies: ['Next.js', 'TypeScript', 'PostgreSQL', 'Supabase', 'RLS', 'SQL testing'],
      concepts: ['Financial correctness', 'Authorization', 'Transactional workflows', 'Accessible UI']
    }
  ],
  archive: []
};
