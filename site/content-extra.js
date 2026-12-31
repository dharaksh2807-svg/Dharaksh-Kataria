/* Editorial archive — distinguish deployed work, prototypes, and ideas. */
(() => {
const d=window.PORTFOLIO;
const entry=(id,name,kind,status,stack,live,source,lead,problem,solution,architecture,proof,note,technologies,features)=>({
 id,name,title:name,kind,status,stack,live,source,lead,problem,solution,architecture,proof,note,technologies,features,year:'2026',num:'ARCHIVE',categories:[kind],theme:'archive',role:'Independent project / see notes',short:lead,category:'archive'
});
d.recruiterStories = [
  { id: 'srmedu', value: 'Built an offline-first study workspace around a six-semester catalogue, past-paper analysis and modular practice tools. Firebase and Drive support cloud-backed workflows.' },
  { id: 'custodian', value: 'Led software development for a read-only incident investigator that checks a proposed diagnosis against observed evidence and prepares an engineering review package.' },
  { id: 'medibridge', value: 'Built a synthetic medicine supply planner that connects stockout and expiry forecasts to deterministic redistribution and procurement options.' },
  { id: 'projectmatch', value: 'Built role discovery and team formation around an auditable five-factor compatibility score, backed by authenticated workflows and relational data.' },
  { id: 'kv', title: 'KV-cache Research', value: 'Phase 4 held-out evaluation: 85% accuracy matching full cache on 20 cases, with 86.8% less retained KV storage. Peak-memory savings remain unverified.' }
];
d.archive=[
entry('regula','RegulaStream','STREAMING RAG / AI SYSTEMS','RESEARCH PROTOTYPE','Python · FastAPI · WebSockets · RRF',null,'https://github.com/dharaksh2807-svg/samsung-prisma','Retrieval before the question ends.','Conventional RAG waits until a complete user query arrives, creating avoidable latency.','Created a speculative retrieval pipeline with multi-intent decomposition, session-aware refinements and citation-ID validation.','Streaming WebSockets, FastAPI, BM25 + Gemini dense embeddings fused with reciprocal rank fusion, React monitoring and Docker packaging.','Repository benchmark describes 20 simulated sessions, 95% early retrieval and 90% multi-intent detection.','The submission was not successful. Benchmarks are repository-reported simulations, not production evidence.',['Python','FastAPI','React','WebSockets','BM25','Gemini','Docker'],['Speculative streaming retrieval','Multi-intent detection','Hybrid ranking','Citation identifier filtering','Live telemetry']),
entry('revalue','ReValue','CIRCULAR ECONOMY','INTERACTIVE PROTOTYPE','React 19 · Vite · Recharts · Leaflet','https://revalue-gray.vercel.app/',null,'Making material recovery systems understandable.','Recycling and waste flows span routing, traceability, infrastructure, policy and procurement.','Built an interactive industrial operations prototype with material passports, environmental calculators, simulated logistics and visual dashboards.','React/Vite application with in-memory prototype state, Recharts, Leaflet maps and QR-code generators.','Owner-provided records describe an interactive feature registry. Backend and infrastructure work remains proposed.','The backend, IoT infrastructure and trading settlement remain proposed. The public source link is currently unavailable.',['React','Vite','Leaflet','Recharts','QR codes'],['Material passports','Circularity simulations','Facility maps','Environmental models','Simulated fleet telemetry']),
entry('postpro','LinkedInPostPro','GENERATIVE AI / SATIRE','DOCUMENTED DEPLOYMENT','Next.js · React · OpenAI · Groq','https://linkedinpostpro.vercel.app/','https://github.com/dharaksh2807-svg/linkedinpost.','The internet has enough corporate buzzwords.','Ordinary observations are often reframed as elaborate corporate narratives.','Created a satirical tone-transformation app with contextual prompting, one-click copying and local fallback.','Next.js API route calling OpenAI or Groq, React client and Tailwind interface.','A working application and public showcase README are documented.','Satire and prompt-engineering exploration; not an enterprise writing tool.',['Next.js','React','Tailwind','OpenAI','Groq'],['Context-aware translation','Direct post sharing','Clipboard support','Fallback engine']),
entry('micchami','Micchami Dukkadam','INTERACTIVE STORYTELLING','DOCUMENTED DEPLOYMENT','HTML · CSS · Canvas · SVG · Web Audio','https://micchami-dukkadam.vercel.app/','https://github.com/dharaksh2807-svg/Micchami-Dukkadam.','Personalized cultural storytelling for the browser.','A greeting can be more meaningful than a static card.','Created a shareable Samvatsari and Paryushana experience with SVG drawing, particles, audio and customizable names.','Vanilla JavaScript, SVG stroke animation, Canvas particles, Web Audio API and encoded URL state.','The public showcase documents the experience and its content gallery.','Payment integration is documented in source; live payment processing has not been independently verified.',['HTML','CSS','JavaScript','SVG','Canvas','Web Audio'],['Animated artwork','24 Tirthankara gallery','Personalized links','WhatsApp sharing']),
entry('alarm','Nexus / AlarmCluster','MOBILE / PRODUCTIVITY','EARLY PROTOTYPE','React · Capacitor · Android Studio',null,null,'An alarm that expects you to wake up.','A standard snooze button is often too easy to ignore.','Explored multi-alarm scheduling with math-based wake-up challenges, reminders and task-verification ideas.','Hybrid Android / Capacitor architecture discussed in previous project work.','Discussed development prototype; no verified production release or device-level reliability test.','Final project name, background alarm permissions and actual device reliability remain unconfirmed.',['React','Vite','Capacitor','Android','Gradle'],['Multi-alarm workflows','Wake-up challenges','Task verification','Mobile background behavior']),
entry('toll','Smart Toll Plaza','PYTHON / DESKTOP','ACADEMIC PROJECT','Python · Tkinter',null,'https://github.com/dharaksh2807-svg/Smart-Toll-Plaza','A practical GUI experiment for vehicle toll workflows.','A college software project needed an understandable live demonstration and clear division of components.','Developed or planned Python/Tkinter toll management workflow as an academic project.','Tkinter user interface and local Python application structure.','Classroom project notes exist; public GitHub repository was empty at last check.','Functional completeness and database integration are not yet verified.',['Python','Tkinter','GUI'],['Desktop UI','Input validation','Academic demonstration']),
 ];
// Preserve the original project numbers after removal: 12,13,14,15,17,18,19 stay absent.
// The repository describes a simulated experiment, rather than production evidence.
d.archive.find(project => project.id === 'regula').evidenceKind = 'documented-experiment';
['07','08','09','10','11','16'].forEach((n,i)=>{ if(d.archive[i])d.archive[i].num=n; });
d.credentials=[
{issuer:'IBM SkillsBuild',name:'Build Your Own Chatbot',recipient:'DHARAKSH KATARIA',date:'30 June 2026',url:null,evidence:{type:'certificate',url:'assets/evidence/certificates/ibm-build-your-own-chatbot.pdf',label:'VIEW CERTIFICATE'},code:'IBM / 01'},
{issuer:'IBM SkillsBuild',name:'AI Fundamentals: Language and Vision in AI',date:'June 2026',url:'https://www.credly.com/badges/b568356d-2141-4811-a827-b7df76824b75',code:'IBM / 02'},
{issuer:'Anthropic',name:'Claude Code 101',recipient:'Dharaksh Kataria',date:'Completion date not printed',url:null,evidence:{type:'certificate',url:'assets/evidence/certificates/anthropic-claude-code-101.pdf',label:'VIEW CERTIFICATE'},code:'ANT / 03'}
];
d.hackathons=[
{num:'06',name:'IIT Madras SHAASTRA 2027 × FedEx SMART Center',detail:'Custodian · Team Vibe · software lead',status:'Level 2 public submission',evidence:{type:'repository',url:'https://github.com/dharaksh2807-svg/custodian',label:'VIEW PUBLIC SUBMISSION'},recordNote:'Public judging demo, retained investigation and approval package. No award or organizer score claimed.'},
{num:'07',name:'MediBridge · healthcare operations challenge',detail:'Essential-medicine supply intelligence',status:'Public hackathon prototype',evidence:{type:'repository',url:'https://github.com/dharaksh2807-svg/medicbridge',label:'VIEW PUBLIC SUBMISSION'},recordNote:'Synthetic stockout and redistribution workflow. Separate private commercial development is outside this record.'},
{num:'01',name:'IIT Bombay Techfest / Perceptron',detail:'Team AutonomOS · KV-cache compression research',status:'Research submission · project repository',evidence:{type:'repository',url:'https://github.com/dharaksh2807-svg/iitB',label:'VIEW PROJECT REPOSITORY'},recordNote:'Project and code submitted by Team AutonomOS.'},
{num:'03',name:'PromptWars × SRM ACM Student Chapter',detail:'FairShift · workforce and wage transparency',recipient:'DHARAKSH KATARIA',date:'27 October 2026',status:'Certificate of participation',evidence:{type:'certificate',url:'assets/evidence/certificates/promptwars-srm-acm-participation-2026.pdf',label:'VIEW CERTIFICATE'},recordNote:'Certificate records participation and deployment of a functional AI prototype using Google Antigravity.'},
{num:'04',name:'PromptWars × F.A.S.T SRM',detail:'AI and software prototype development',recipient:'DHARAKSH KATARIA',date:'25 August 2026',status:'Certificate of participation',evidence:{type:'certificate',url:'assets/evidence/certificates/promptwars-fast-srm-participation-2026.pdf',label:'VIEW CERTIFICATE'},recordNote:'Certificate records participation in the one-day hackathon and deployment of a working AI prototype using Google Antigravity.'},
{num:'05',name:'Code Merge Hackathon v2.0 — AI for Impact',detail:'ReValue · sustainability track',recipient:'Dharaksh Kataria',date:'9–11 September 2026',status:'Certificate of participation',evidence:{type:'certificate',url:'assets/evidence/certificates/code-merge-v2-ai-for-impact-2026.pdf',label:'VIEW CERTIFICATE'},recordNote:'Issued by SRMIST, Department of Data Science and Business Systems. The participant line includes a handwritten “FINALIST” annotation.'}
];
d.research=[
{name:'Observation-Guided KV-Cache Compression',detail:'IIT Bombay hackathon project · Phase 4: 17/20 correct, matching full cache; 86.8% less retained KV storage',url:'https://github.com/dharaksh2807-svg/iitB'},
{name:'Systems Thinking in Engineering',detail:'Co-authored academic research poster · 2026',url:null},
{name:'Ontology-Based Electric Car Conceptual Model',detail:'Academic ontology and system design report · 2026',url:null}
];
d.capabilities=[
{id:'product',label:'PRODUCT / FULL STACK',summary:'Interfaces, authentication, APIs, data models and real product workflows.',tools:['TypeScript','Next.js','React','PostgreSQL','Prisma','Neon','Supabase','Firebase','Vercel'],proof:'MediBridge · ProjectMatch · SRM Smart Study Hub',project:'projectmatch'},
{id:'intelligence',label:'APPLIED AI / LLM SYSTEMS',summary:'Multi-provider inference, retrieval, evaluation design and cache-efficiency experiments.',tools:['Python','FastAPI','Pydantic','PyTorch','Transformers','Gemini','Groq','Claude','OpenAI','RAG','BM25'],proof:'Custodian · KV-cache Research · SRMedu',project:'kv'},
{id:'creative',label:'CREATIVE / REAL-TIME',summary:'Real-time graphics, scene generation, input systems and deliberate interaction design.',tools:['Three.js','WebGL','Canvas','SVG','TypeScript','Web Audio','Vite'],proof:'Metro Runner 3D · Micchami Dukkadam',project:'metro'},
{id:'quality',label:'RELIABILITY / TESTING',summary:'Benchmark discipline, transactional logic, browser automation and transparent limitations.',tools:['Playwright','pytest','Vitest','SQL','RLS','Git','Docker','Profiling'],proof:'Custodian · MediBridge · KV-cache research',project:'fairshift'}
];
d.education=[
{institution:'SRM Institute of Science and Technology, Kattankulathur (SRMIST)',degree:'B.Tech in Computer Science & Engineering',specialization:'Software Engineering',period:'2025 — 2029',location:'Chennai, India',note:'Undergraduate engineering studies alongside independent product builds, applied AI experiments and team hackathons.'}
];
d.experience=[
{role:'Software Lead · Team Vibe',context:'Custodian · SHAASTRA 2027 × FedEx SMART Center Level 2',period:'Dec 2026',summary:'Led the public incident investigator, deterministic evidence checks and immutable human-review workflow; retained synthetic executions remain not_applied.',evidenceLabel:'Custodian public case study',evidenceHref:'projects/custodian.html'},
{role:'Developer · Public Challenge Submission',context:'MediBridge · essential-medicine supply intelligence',period:'Dec 2026',summary:'Built deterministic stockout, expiry and replenishment planning with scoped authorization, transactional inventory and advisory explanations. This entry covers the public synthetic prototype.',evidenceLabel:'MediBridge public case study',evidenceHref:'projects/medibridge.html'},
{role:'Independent Software & EdTech Builder',context:'Independent platforms · Chennai, India',period:'May 2026 — Present',summary:'Designed, shipped and maintained student-facing web platforms (SRM Smart Study Hub, OODP Mastery) alongside full-stack collaboration and real-time 3D projects.',evidenceLabel:'Résumé & live project case studies',evidenceHref:'assets/Dharaksh_Kataria_Resume.pdf#page=1'},
{role:'Applied AI Research Contributor · Team AutonomOS',context:'IIT Bombay Techfest / Perceptron · KV-Cache Compression',period:'Oct — Nov 2026',summary:'Implemented and evaluated KV retention on Qwen2.5-1.5B. Phase 4: 17/20 correct, matching full cache with 86.8% less retained KV storage; lexical query access and peak-memory limits remain explicit.',evidenceLabel:'KV-cache Research case study',evidenceHref:'projects/kv.html'},
{role:'Hackathon Prototype Builder',context:'PromptWars (SRM ACM & F.A.S.T SRM) · Code Merge Hackathon v2.0',period:'Aug — Oct 2026',summary:'Built and deployed working AI and full-stack software prototypes including FairShift (PostgreSQL RLS & integer-paise wage logic) and ReValue.',evidenceLabel:'Participation records',evidenceHref:'#qvSectionHackathons'}
];
d.profileMeta={
name:'Dharaksh Kataria',
titleHtml:'Dharaksh<br><em>Kataria.</em>',
positioning:'Computer Science and Engineering undergraduate at SRM Institute of Science and Technology, specializing in software engineering.',
intro:'Building across education, full-stack applications, LLM systems and interactive graphics. Different disciplines; a consistent interest in making technology useful and well-crafted.',
specialization:'Software Engineering',
university:'SRM Institute of Science and Technology (SRMIST)',
degree:'B.Tech CSE · SRMIST',
duration:'2025 — 2029',
location:'Chennai, India',
focus:'Full-stack · Applied AI · 3D',
languages:['C','C++','Java','Python','JavaScript','TypeScript','SQL']
};

const details={
 srmedu:{period:'September 2026 — ongoing',features:['67 subject listings / six semesters','Historical previous-year question analysis','Topic recurrence and exam heatmaps','Subject-aware AI study companion','Viva, MCQ and exam practice modes','Embedded C / C++ / Java / Python code runner','Interactive formula vault and scratchpad','CGPA and target-grade calculator','Google Drive document viewer','Firebase account and progress modules','Offline-first PWA service-worker caching','24 documented interface themes','JSON import / export of learning progress','AI-assisted subject preparation']},
 kv:{period:'October–November 2026',features:['Physical post-decode KV-cache pruning','Strict retained-token budget enforcement','RoPE absolute-position handling','Observation-guided chunk selection','Record-aware and reserved selection variants','StreamingLLM-style baseline comparison','Sliding-window retention comparison','Static H2O prefill approximation','Needle-in-a-haystack recall benchmarks','Hardware timing and cache-byte telemetry','Independent seeds and reproducibility checks','Explicit benchmark failures and limitations']},
 projectmatch:{period:'August–October 2026 · ongoing updates',features:['Skills-based candidate and project search','Weighted team compatibility ranking','Project and role application workflows','Hackathon discovery and deduplication','Campus and national opportunity streams','Availability and interest matching','NextAuth authentication','Messaging and direct conversations','Peer reviews and reputation fields','Notifications and invitations','Encrypted per-user AI API keys','Gemini / Claude / OpenAI AI studio','PromptBattle comparison workflows','Prisma/PostgreSQL relational data model']},
 custodian:{period:'December 2026 · SHAASTRA 2027 Level 2',features:['Anomaly and imported incident entry points','Bounded evidence collection with read-only tools','Source-cited root-cause diagnosis','Deterministic checking of provider proposals','Remediation and rollback considerations','Approval records without application writes']},
 medibridge:{period:'December 2026 · public challenge submission',features:['Batch and facility inventory views','Demand and stockout forecasting','Expiry-risk review','Redistribution and procurement planning','Role-scoped synthetic evaluator','Advisory explanations and a deterministic evaluator preview']},
 metro:{period:'November 2026 — in development',features:['Three-lane buffered input controller','Jump / slide / mid-air fast drop','Moving trains and ramp traversal','Procedural track-chunk streaming','Train-rooftop collision and climbing','Multiple environments and theme selection','Difficulty scaling and hard mode','Coin paths and collections','Hoverboard and jetpack mechanics','Other power-up timers and HUD','Characters, outfit and board stores','Missions, achievements and progression','Web Audio API game sound design','Keyboard, touch and gamepad inputs','Automated gameplay regression suites','Developer collision diagnostics'],metrics:[['3','MOVEMENT LANES'],['17','DOCUMENTED WORLD THEME NAMES'],['PRIVATE','GAME WEBSITE'],['ACTIVE','VISUAL & GAMEPLAY DEVELOPMENT']]},
 oodp:{period:'May 2026 — ongoing',features:['Five-unit C++ and OODP curriculum','30+ topic breakdowns','100+ documented programming examples','49 solved previous-year questions','Twelve-stage learning methodology','Runtime memory models and dry runs','Classes, polymorphism, inheritance','Templates, exceptions and C++ STL','UML and conceptual diagrams','In-browser C++ execution','AI-assisted explanations','English and Hinglish teaching','Exam prediction and revision workflows','Last-Nighter emergency preparation']},
 fairshift:{period:'27 October 2026 · hackathon',features:['Worker and employer dashboards','Shift creation and attendance tracking','Check-in and check-out validation','Construction and campus pay rules','Overtime and break calculations','Integer-paise financial arithmetic','Immutable shift-rate snapshots','Discrepancy detection','Worker dispute and employer resolution','Role and organization isolation','PostgreSQL RLS permission checks','Transactional SQL functions','Keyboard accessibility and responsive UI','Local SQL regression and Playwright checks']}
};
d.projects.forEach(project => {
 Object.assign(project, details[project.id] || {});
 if (project.impact) {
  project.metrics = project.impact.metrics.map(metric => [
   metric.value,
   `${metric.label.toUpperCase()}${project.impact.period ? ` · ${project.impact.period.toUpperCase()}` : ''}`
  ]);
 }
});
d.timeline=[
{date:'MAY 2026',tag:'INTERACTIVE EDUCATION',title:'OODP Mastery',detail:'A deeper C++ learning environment with practice and compiler workflows.',id:'oodp'},
{date:'AUG 2026',tag:'FULL-STACK PRODUCT',title:'ProjectMatch',detail:'Skills-based collaboration and hackathon discovery system.',id:'projectmatch'},
{date:'SEP 2026',tag:'INDEPENDENT PLATFORM',title:'SRM Smart Study Hub',detail:'An academic companion built around modular course and exam data.',id:'srmedu'},
{date:'OCT 2026',tag:'SECURE BACKEND',title:'FairShift',detail:'Shift, wage transparency and PostgreSQL authorization.',id:'fairshift'},
{date:'OCT–NOV 2026',tag:'APPLIED RESEARCH',title:'KV-Cache Compression',detail:'Phase 4: 85% held-out accuracy, matching full cache on 20 cases; 86.8% less retained KV storage.',id:'kv'},
{date:'NOV 2026 →',tag:'REAL-TIME 3D',title:'Metro Runner 3D',detail:'Procedural tracks, interaction and world-building in progress.',id:'metro'},
{date:'DEC 2026',tag:'HEALTHCARE OPERATIONS',title:'MediBridge',detail:'Four days of supply to a 26-unit eligible donor offer in the frozen synthetic scenario.',id:'medibridge'},
{date:'DEC 2026',tag:'DATA RELIABILITY',title:'Custodian',detail:'SHAASTRA 2027 Level 2: evidence-backed incident diagnosis and immutable review packages; no remediation applied.',id:'custodian'}
];

})();
