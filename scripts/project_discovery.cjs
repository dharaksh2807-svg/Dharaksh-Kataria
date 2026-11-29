/* Shared build-time discovery model. No project records or figures are authored here. */
'use strict';
const capabilityRules = [
  {id:'web-interfaces',label:'Web interfaces',technologies:['JavaScript','HTML','CSS','HTML / CSS','React','Next.js','TypeScript']},
  {id:'data-authorization',label:'Data & authorization',technologies:['PostgreSQL','Prisma','Supabase','RLS','Firebase','SQL testing']},
  {id:'llm-retrieval',label:'LLM systems & retrieval',technologies:['PyTorch','Transformers','Qwen2.5','Gemini','Gemini / Claude','OpenAI','Groq','BM25','FastAPI']},
  {id:'graphics',label:'Interactive graphics',technologies:['Three.js','WebGL','SVG','Canvas','Web Audio','Procedural generation']},
  {id:'evaluation',label:'Evaluation & testing',technologies:['Benchmarking','Playwright','SQL testing','Vitest']},
  {id:'platform-interfaces',label:'Platform interfaces',technologies:['PWA','Capacitor','Android','Tkinter','GUI']}
];
const normalized = value => value.trim().toLowerCase();
function intersect(first, second) {
  const keys = new Set(second.map(normalized));
  return first.filter(value => keys.has(normalized(value)));
}
function related(project, projects, capabilities) {
  return projects.filter(candidate=>candidate.id!==project.id).map(candidate=>{
    const technology = intersect(project.technologies,candidate.technologies);
    const domains = intersect(project.domains,candidate.domains);
    const capability = project.capabilities.filter(id=>candidate.capabilities.includes(id));
    const specificCapability = capability.filter(id=>!['web-interfaces','platform-interfaces'].includes(id));
    // HTML/CSS alone is too broad to justify a recommendation.
    const specificTechnology = technology.filter(name=>!['html','css','html / css'].includes(normalized(name)));
    if (!specificTechnology.length && !domains.length && !specificCapability.length) return null;
    const reasons = [];
    if (specificTechnology.length) reasons.push(`Both records list ${specificTechnology.join(', ')}.`);
    if (domains.length) reasons.push(`Both are tagged ${domains.join(', ')}.`);
    if (!specificTechnology.length && !domains.length) reasons.push(`Both connect to ${specificCapability.map(id=>capabilities.find(c=>c.id===id).label).join(', ')} through their documented technologies.`);
    return {id:candidate.id,title:candidate.title,route:candidate.route,reason:reasons.join(' '),
      sharedTechnologies:specificTechnology,sharedDomains:domains,sharedCapabilities:specificCapability,
      score:specificTechnology.length*3+domains.length*2+specificCapability.length};
  }).filter(Boolean).sort((a,b)=>b.score-a.score || a.id.localeCompare(b.id,'en')).slice(0,3);
}
module.exports = function discoveryModel(data, evidence) {
  const projects = [...data.projects,...data.archive].map(project=>{
    const records = evidence.find(entry=>entry.id===project.id).records;
    const primary = records[0];
    const reviewedMedia = records.some(record=>record.kind==='reviewed-capture');
    const dnaEligible = primary.kind !== 'project-documentation' || reviewedMedia;
    const technologies = [...new Set(project.technologies)];
    const capabilities = dnaEligible ? capabilityRules.filter(rule=>intersect(technologies,rule.technologies).length).map(rule=>rule.id) : [];
    const kinds = new Set([primary.kind,...records.filter(record=>['reviewed-capture','owner-supplied-capture'].includes(record.kind)).map(record=>record.kind)]);
    if (!reviewedMedia && !records.some(record=>record.kind==='owner-supplied-capture')) kinds.add('missing-evidence');
    const title = data.recruiterStories.find(story=>story.id===project.id)?.title || project.title;
    return {id:project.id,title,originalTitle:project.title,description:project.short || project.lead,
      search:[title,project.title,project.short,project.lead,project.solution,project.architecture,...technologies,...project.categories,project.status].filter(Boolean).join(' ').toLowerCase(),
      technologies,domains:[...project.categories],status:project.status,evidence:[...kinds],
      primaryEvidence:primary.kind,limitation:project.impact?.limitation || project.note,
      route:`projects/${project.id}.html`,capabilities,dnaEligible};
  });
  const capabilities = capabilityRules.map(rule=>({
    ...rule,
    projects:projects.filter(project=>project.capabilities.includes(rule.id)).map(project=>({
      id:project.id,title:project.title,route:project.route,evidence:project.primaryEvidence,
      technologies:intersect(project.technologies,rule.technologies)
    }))
  })).filter(rule=>rule.projects.length);
  for (const project of projects) project.related = related(project,projects,capabilities);
  return {projects,capabilities};
};
module.exports.related = related;
