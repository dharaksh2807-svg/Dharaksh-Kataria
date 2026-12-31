/* Generate committed homepage content from the browser's authoritative records. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const site = path.join(root, 'site');
const context = vm.createContext({ window: {} });
for (const file of ['projects.js', 'content-extra.js']) {
  vm.runInContext(fs.readFileSync(path.join(site, file), 'utf8'), context, { filename: file });
}
const data = context.window.PORTFOLIO;
const render = require('../site/project-renderer.js').PORTFOLIO_RENDER;
const file = path.join(site, 'index.html');
const original = fs.readFileSync(file, 'utf8');
function block(html, name, content) {
  const pattern = new RegExp(`<!-- GENERATED ${name} START -->[\\s\\S]*?<!-- GENERATED ${name} END -->`);
  if (!pattern.test(html)) throw new Error(`Missing generated block ${name}`);
  return html.replace(pattern, () => `<!-- GENERATED ${name} START -->\n${content.replace(/[ \t]+$/gm, '')}\n<!-- GENERATED ${name} END -->`);
}
let html = block(original, 'PROJECTS', data.projects.map(p => {
  const classes = `project-card ${p.size === 'wide' ? 'is-wide is-featured' : p.size === 'compact' ? 'is-compact' : ''} reveal`;
  return `<article class="${classes}" data-category="${p.category}" data-project="${p.id}" style="--v8-vt-name:project-${p.id};--project-title-name:project-title-${p.id}">${render.projectCard(p)}</article>`;
}).join('\n'));
const workCount = String(data.projects.length).padStart(2, '0');
html = html.replace(/(data-filter="all" aria-pressed="true">All work <span>)\d+(<\/span>)/,
  (_, before, after) => before + workCount + after)
  .replace(/(id="filterCount" aria-live="polite">)SHOWING \d+ \/ \d+/,
    (_, before) => `${before}SHOWING ${workCount} / ${workCount}`);
// Keep the complete chronology and native case links usable before enhancement.
html = block(html, 'TIMELINE', data.timeline.map(event => {
  const project = data.projects.find(project => project.id === event.id);
  const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  if (!project) throw new Error(`Missing timeline project ${event.id}`);
  return `<article class="timeline-event" id="timeline-${escape(event.id)}"><span class="timeline-dot" aria-hidden="true"></span><span class="timeline-date mono">${escape(event.date)}</span><div class="timeline-feature"><span>${escape(event.tag)}</span><h3>${escape(event.title)}</h3><p>${escape(event.detail)}</p><a href="${escape(render.detailUrl(project))}">OPEN THE CASE STUDY ↗</a></div></article>`;
}).join('\n'));
// Version the coupled input assets from their exact bytes, independent of dates.
const interactionHash = require('node:crypto').createHash('sha256');
for (const asset of ['interaction-system.css', 'interaction-system.js']) {
  interactionHash.update(asset).update('\0').update(fs.readFileSync(path.join(site, asset))).update('\0');
}
const interactionVersion = interactionHash.digest('hex').slice(0, 16);
html = html.replace(/(interaction-system\.(?:css|js))\?v=[^"\s]+/g, `$1?v=${interactionVersion}`);
html = block(html, 'ARCHIVE', data.archive.map(a => {
  const search = `${a.name} ${a.kind} ${a.stack} ${a.status} ${a.technologies.join(' ')}`.toLowerCase().replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<article class="archive-row reveal archive-card" data-project="${a.id}" data-search="${search}">${render.archiveCard(a)}</article>`;
}).join('\n'));
const quickViewRender = require('../site/quick-view.js').PORTFOLIO_QUICK_VIEW;
function parseAnchors(fragment) {
  return [...String(fragment || '').matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(([, href, body]) => ({
    href: href.replace(/&amp;/g, '&'),
    label: body.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
  }));
}
const aboutLinks = parseAnchors(html.match(/<div class="about-actions">([\s\S]*?)<\/div>/)?.[1]);
const socialLinks = parseAnchors(html.match(/<div class="footer-social">([\s\S]*?)<\/div>/)?.[1]);
const emailMatch = html.match(/<a href="(mailto:[^"]+)" class="email-link">([^<]+)/);
const quickViewLinks = {
  aboutLinks,
  socialLinks,
  resumeHref: aboutLinks.find(link => /\.pdf(?:$|\?)/i.test(link.href || ''))?.href || 'assets/Dharaksh_Kataria_Resume.pdf',
  emailHref: emailMatch?.[1]?.replace(/&amp;/g, '&') || 'mailto:dharaksh2807@gmail.com?subject=Project%20inquiry',
  emailLabel: emailMatch?.[2]?.trim() || 'dharaksh2807@gmail.com'
};
html = block(html, 'QUICK_VIEW', quickViewRender.renderQuickViewBody(data, render, quickViewLinks));
for (const project of [...data.projects, ...data.archive]) {
  if (!fs.existsSync(path.join(site, render.detailUrl(project)))) throw new Error(`Missing case route ${project.id}`);
}
const profileFile = path.join(site, 'profile.html');
const profileOriginal = fs.readFileSync(profileFile, 'utf8');
const profileHtml = block(profileOriginal, 'PROFILE', require('./render_profile.cjs')(data, html, render));
const evidenceModel = require('./evidence_model.cjs');
const captures = JSON.parse(fs.readFileSync(path.join(site, 'assets/media/captures.json'), 'utf8'));
const graphicsRegistry = require('../content/graphics.cjs');
const evidenceProjects = evidenceModel([...data.projects, ...data.archive], captures, graphicsRegistry);
const graphics = require('./technical_graphics.cjs')(site, [...data.projects, ...data.archive], evidenceProjects, graphicsRegistry);
const discovery = require('./project_discovery.cjs')(data, evidenceProjects);
const walkthroughs = require('./render_walkthroughs.cjs')(site, captures, evidenceProjects, require('../content/walkthroughs.cjs'));
const caseOutputs = require('./generate_cases.cjs')(site, evidenceProjects, evidenceModel.kinds, discovery, graphics, walkthroughs, data.projects);
const journal = require('./generate_journal.cjs');
const journalOutputs = journal(root, [...data.projects, ...data.archive], evidenceProjects, evidenceModel.kinds);
const directoryFile = path.join(site, 'projects.html');
const directoryOriginal = fs.readFileSync(directoryFile, 'utf8');
const directoryHtml = block(directoryOriginal, 'DIRECTORY', require('./render_project_index.cjs')(discovery, evidenceModel.kinds));
const evidenceFile = path.join(site, 'evidence-records.json');
const evidenceJson = JSON.stringify({schemaVersion:1,kinds:evidenceModel.kinds,projects:evidenceProjects}, null, 2) + '\n';
const outputs = [
  {file, original, html},
  {file:profileFile, original:profileOriginal, html:profileHtml},
  {file:directoryFile, original:directoryOriginal, html:directoryHtml},
  ...caseOutputs,
  ...graphics.outputs,
  ...journalOutputs,
  {file:evidenceFile, original:fs.existsSync(evidenceFile) ? fs.readFileSync(evidenceFile,'utf8') : '', html:evidenceJson}
];
outputs.push(require('./reading_tools.cjs')(site, outputs, [...data.projects, ...data.archive], html));
require('./production_metadata.cjs')(root, outputs, interactionVersion);
if (process.argv.includes('--preview-journal')) {
  journal.preview(root, [...data.projects, ...data.archive], evidenceProjects, evidenceModel.kinds);
} else if (process.argv.includes('--check')) {
  const stale = outputs.filter(output => output.html !== output.original);
  if (stale.length) {
    console.error('Generated content is stale. Run npm run generate:home', stale.map(output=>path.relative(root,output.file)));
    process.exitCode = 1;
  } else console.log('Generated homepage, profile, directory, journal, case anchors and evidence match their authoritative sources.');
} else {
  for (const output of outputs) {
    if (output.html === null) fs.unlinkSync(output.file);
    else {
      fs.mkdirSync(path.dirname(output.file), {recursive:true});
      fs.writeFileSync(output.file, output.html);
    }
  }
  console.log('Generated homepage, profile, directory, journal, case anchors and evidence records.');
}
