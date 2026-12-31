/* Source registry and scope only. Components and measurements stay in project records. */
'use strict';
module.exports = {
  srmedu: {
    nodes: ['study-interface', 'offline-access', 'accounts-progress'],
    scope: 'Public client interface, service-worker caching and Firebase account/progress modules. The document/tutor integration path awaits supporting technical documentation.',
    sources: [
      {label:'Public dashboard source',href:'https://www.srmedu.in/',observedAt:'2026-11-29',contentSha256:'1d92f7d224fa0da1286f7ae2ed23b49cbeb768824574a7571e54ff98c5da4ea5'},
      {label:'Public service-worker source',href:'https://www.srmedu.in/sw.js',observedAt:'2026-11-29',contentSha256:'46f61f152582e8b868dfabfc57accd42fdd420a9ebef4b16ddd037fa717e80a9'},
      {label:'Public account module source',href:'https://www.srmedu.in/shared/auth-manager.js?v=3',observedAt:'2026-11-29',contentSha256:'4853dd2d5f0e498e3a54faf082afd6fd8a8d5372b74ba907c400801834163217'}
    ]
  },
  kv: {
    nodes: ['model-context', 'retained-states', 'decode-budget', 'evaluation'],
    scope: 'Documented retention and evaluation sequence for the corrected experiment. General long-context reliability remains unestablished.',
    evidenceRefs: ['kv-impact']
  },
  projectmatch: {
    nodes: ['collaboration-ui', 'application-workflows', 'relational-persistence', 'test-infrastructure'],
    scope: 'Documented application components and separate test tooling. Service deployment and ranking performance require separate evidence.',
    evidenceRefs: ['projectmatch-impact'],
    sources: [
      {label:'Application and test dependencies',href:'https://github.com/dharaksh2807-svg/projectmatch/blob/5aef8e85f786382ca7dbf42311092e6d4c7eb9c3/package.json'},
      {label:'Matching implementation',href:'https://github.com/dharaksh2807-svg/projectmatch/blob/5aef8e85f786382ca7dbf42311092e6d4c7eb9c3/src/lib/matching.ts'},
      {label:'Application authentication',href:'https://github.com/dharaksh2807-svg/projectmatch/blob/5aef8e85f786382ca7dbf42311092e6d4c7eb9c3/src/lib/auth.ts'}
    ]
  },
  custodian: {
    nodes: ['anomaly', 'evidence', 'verification', 'review'],
    positions: [[30,112,370,126],[440,112,370,126],[220,320,400,126],[220,530,400,126]],
    height: 706,
    scope: 'Two evidence entry points converge on bounded investigation and deterministic verification. Review metadata is separate from the read-only source database.',
    evidenceRefs: ['custodian-impact'],
    sources: [{label:'Level 2 workflow and architecture',href:'https://github.com/dharaksh2807-svg/custodian#architecture-and-security'}]
  },
  medibridge: {
    nodes: ['inventory', 'forecast', 'options', 'approval', 'procurement', 'explanation'],
    positions: [[30,112,370,126],[440,112,370,126],[440,320,370,126],[30,530,370,126],[30,320,370,126],[440,530,370,126]],
    height: 706,
    scope: 'Deterministic inventory projection feeds donor eligibility and procurement. Independent approval controls the ledger; optional narration stays advisory.',
    evidenceRefs: ['medibridge-impact'],
    sources: [{label:'Submission architecture',href:'https://github.com/dharaksh2807-svg/medicbridge#architecture'}]
  },
  oodp: {
    nodes: ['learning-interface', 'runtime-explanations', 'cpp-execution', 'revision-assistance'],
    scope: 'Learning-interface capabilities documented in the project README. Provider internals and deployment topology remain unrecorded.',
    sources: [{label:'Learning interface documentation',href:'https://github.com/dharaksh2807-svg/oops-mastery./blob/38e30212fd83561ed6488e9b5ffaa9069ddb57a1/README.md'}]
  },
  fairshift: {
    nodes: ['worker-employer', 'authorized-records', 'pay-rules', 'focused-validation'],
    scope: 'Prototype application, database pay rules and a separate focused local validation boundary. The live Supabase preflight failed.',
    evidenceRefs: ['fairshift-impact']
  },
  metro: {
    deferred: 'An architectural blueprint awaits approved implementation documentation. The existing conceptual summary and decorative domain identity remain available.'
  }
};
