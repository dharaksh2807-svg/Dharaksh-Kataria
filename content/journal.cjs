/* Editorial drafts. Project fields and evidence IDs resolve at build time.
   Publication requires owner approval, an authentic date and status 'published'. */
'use strict';
module.exports = [
  {
    id: 'kv-cache-retention',
    title: 'Reading a KV-cache result with its limits intact',
    topic: 'LLM systems / evaluation',
    summary: 'A source-based reading of retained-cache size, recall and the scope of the corrected experiment.',
    projectIds: ['kv'],
    status: 'draft', approved: false, publishedAt: null, author: null,
    sections: [
      {id:'problem', title:'The memory problem', blocks:[{field:'problem'}]},
      {id:'approach', title:'The documented approach', blocks:[{field:'solution'}]},
      {id:'decisions', title:'Decoding and retention decisions', blocks:[{field:'architecture'}, {figure:'systemFlow'}]},
      {id:'trade-offs', title:'Memory and recall trade-offs', blocks:[{field:'decision'}]},
      {id:'evidence', title:'The recorded experiment', blocks:[{evidenceId:'kv-impact'}]},
      {id:'limitations', title:'Where the result stops', blocks:[{field:'note'}]},
      {id:'lessons', title:'Lessons for review', blocks:[{text:'Measurement definitions belong beside the result. Retained KV memory, recall and peak process memory describe different properties. A review of this experiment needs its evaluation conditions and failed consistency criterion alongside the reported comparison.'}]}
    ],
    reviewNotes: ['Confirm the technical interpretation and contribution attribution.', 'Approve the editorial synthesis in Lessons for review.', 'Assign a byline and publication date only if appropriate.']
  },
  {
    id: 'projectmatch-system-design',
    title: 'Tracing ProjectMatch from workflows to relational records',
    topic: 'System design / collaboration',
    summary: 'A bounded architecture reading of the collaboration platform and its repository-backed schema evidence.',
    projectIds: ['projectmatch'],
    status: 'draft', approved: false, publishedAt: null, author: null,
    sections: [
      {id:'problem', title:'The team-formation problem', blocks:[{field:'problem'}]},
      {id:'approach', title:'From profiles to collaboration', blocks:[{field:'solution'}]},
      {id:'decisions', title:'The documented system boundaries', blocks:[{field:'architecture'}, {figure:'systemFlow'}]},
      {id:'trade-offs', title:'Matching and service dependencies', blocks:[{field:'decision'}]},
      {id:'evidence', title:'What the schema establishes', blocks:[{evidenceId:'projectmatch-impact'}]},
      {id:'limitations', title:'What remains to be evaluated', blocks:[{field:'note'}]},
      {id:'lessons', title:'Lessons for review', blocks:[{text:'Schema structure can establish the breadth of a data model. Evaluating the usefulness of team matching requires a separate assessment of outcomes. Review the workflow boundaries and the schema evidence as distinct parts of the system description.'}]}
    ],
    reviewNotes: ['Confirm workflow boundaries and any intended design rationale.', 'Review the distinction between schema evidence and matching outcomes.', 'Assign a byline and publication date only if appropriate.']
  },
  {
    id: 'portfolio-static-content',
    title: 'Keeping project evidence readable through enhancement failure',
    topic: 'Portfolio engineering / testing',
    summary: 'A working-tree implementation note on shared records, generated HTML and focused browser assertions.',
    projectIds: [],
    status: 'draft', approved: false, publishedAt: null, author: null,
    sections: [
      {id:'problem', title:'Essential content at the entry point', blocks:[{text:'The current implementation generates featured and supporting project content into the homepage before browser scripts run. The implementation problem is to retain direct access to case studies and professional links while cinematic and interactive features initialize.'}]},
      {id:'approach', title:'One record set, static reading paths', blocks:[{text:'The build reads the existing project records and card renderer. Browser code binds filtering and inspection behavior to those generated cards. Separate static recruiter and project-directory routes reuse the same records.'}, {code:{path:'scripts/generate_home.cjs',from:"let html = block(original, 'PROJECTS'",to:"}).join('\\n'));",language:'JavaScript'}}]},
      {id:'decisions', title:'Visibility after initializer failure', blocks:[{text:'A small load-time resilience handler exposes essential content when the expected cinematic controllers are unavailable. Its source is reproduced below for review.'}, {code:{path:'site/content-resilience.js',from:'(() => {',to:'})();',language:'JavaScript'}}]},
      {id:'trade-offs', title:'Build-time ownership and stale output', blocks:[{text:'Changes to project records require regeneration of committed HTML. The generated-content check compares expected output with the current files. Interactive filtering and inspection continue to depend on JavaScript.'}]},
      {id:'evidence', title:'Assertions and historical reports', blocks:[{text:'The focused static-content test exercises ordinary rendering, disabled JavaScript and simulated initializer failures. The excerpt shows assertions present in the repository. Test source alone does not establish that a run passed.'}, {code:{path:'scripts/test_static_content.cjs',from:'      const links = await page.locator',to:'assert.equal(new Set(links).size, 12);',language:'JavaScript'}}, {source:{path:'QA_REPORT.md',label:'Historical V8 implementation and verification report'}}]},
      {id:'limitations', title:'Verification boundaries', blocks:[{text:'This draft describes the local working tree. A stable source revision and release date are unassigned. The comprehensive Task 01 quality gate remains deferred. Automated browser assertions do not establish screen-reader usability, physical-device behavior or formal accessibility compliance.'}]},
      {id:'lessons', title:'Lessons for review', blocks:[{text:'Keep claims and caveats attached to the records that own them. Review generated reading paths and optional interaction behavior separately, and record actual test output when preparing a release.'}]}
    ],
    reviewNotes: ['Review the implementation description after integration.', 'Attach an approved source revision and actual test report before publication.', 'Confirm any personal rationale or byline rather than inferring it from code.']
  }
];
