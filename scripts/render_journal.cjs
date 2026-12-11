/* Build-only templates. All project claims resolve through the existing records. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));

function validate(articles) {
  const ids = new Set();
  for (const article of articles) {
    if (!/^[a-z][a-z0-9-]*$/.test(article.id) || ids.has(article.id)) throw new Error('Invalid or duplicate journal ID');
    ids.add(article.id);
    if (!['draft','published'].includes(article.status)) throw new Error(`Unknown journal status ${article.id}`);
    const sectionIds = article.sections.map(section => section.id);
    if (sectionIds.some(id => !/^[a-z][a-z0-9-]*$/.test(id) || id === 'sources') || new Set(sectionIds).size !== sectionIds.length) throw new Error(`Invalid section IDs ${article.id}`);
    if (article.status === 'published' && (article.approved !== true || !/^\d{4}-\d{2}-\d{2}$/.test(article.publishedAt) || !Number.isFinite(Date.parse(article.publishedAt)) || new Date(article.publishedAt).toISOString().slice(0,10) !== article.publishedAt)) throw new Error(`Publication requires owner approval and an authentic date ${article.id}`);
  }
}

function header(base) {
  return `<header class="journal-header"><a class="journal-mark" href="${base}index.html" aria-label="Dharaksh Kataria — full portfolio">D/K</a><nav aria-label="Portfolio editions"><a href="${base}projects.html">Project index</a><a href="${base}profile.html">Recruiter profile</a><a href="${base}index.html">Full portfolio</a></nav></header>`;
}
function footer(base) {
  return `<footer class="journal-footer"><a href="${base}journal.html">Engineering journal</a><a href="${base}projects.html">Explore project records</a><a href="${base}index.html">Return to the cinematic portfolio</a></footer>`;
}
function date(article) {
  return article.status === 'published' ? `Published · <time datetime="${article.publishedAt}">${article.publishedAt}</time>` : 'Draft · publication date unassigned';
}
function index(articles, preview = false, base = '') {
  const list = preview ? articles : articles.filter(article => article.status === 'published');
  return `${header(base)}<main id="journal-main">
    ${preview ? '<aside class="journal-review"><strong>Owner review only</strong><p>These editorial drafts are excluded from the public site. Authorship and publication dates remain unassigned.</p></aside>' : ''}    <div class="journal-intro"><p class="journal-kicker">ENGINEERING / RESEARCH / SYSTEMS</p><h1>Engineering<br><em>journal.</em></h1><p class="journal-deck">Technical notes grounded in project records, implementation evidence and documented limitations.</p><div class="journal-topics" aria-label="Journal scope"><span>Questions</span><span>Decisions</span><span>Evidence</span></div></div>
    <section class="journal-list" aria-labelledby="journalNotes"><div class="journal-list-heading"><h2 id="journalNotes">${preview ? 'Drafts for review' : 'Published notes'}</h2><span class="journal-kicker">${list.length} ${preview ? 'DRAFTS' : 'ARTICLES'}</span></div>
      ${list.length ? list.map(article => `<article class="journal-entry"><p class="journal-kicker">${escape(article.topic)}</p><h3><a href="journal/${article.id}.html">${escape(article.title)}</a></h3><p>${escape(article.summary)}</p><p class="journal-meta">${date(article)}</p></article>`).join('\n') : '<div class="journal-empty"><p class="journal-empty-title">The first notes are awaiting editorial approval.</p><p>Published articles will appear here after review. The project records already include implementation details, sources and limitations.</p><a href="projects.html">Browse the engineering work</a></div>'}
    </section>
  </main>${footer(base)}`;
}

function article(record, context, preview = false) {
  const {root, projects, evidence, kinds} = context;
  const base = preview ? 'http://127.0.0.1:4173/' : '../';
  const project = projects.find(item => item.id === record.projectIds[0]);
  for (const id of record.projectIds) if (!projects.some(item => item.id === id)) throw new Error(`Unknown journal project ${id}`);
  const sources = new Map();
  function cite(source) {
    sources.set(source.id, source);
    return `<p class="journal-citation"><a href="#source-${source.id}">Source · ${escape(source.label)}</a></p>`;
  }
  function localSource(file, label) {
    const text = fs.readFileSync(path.join(root,file),'utf8');
    return {id:file.replace(/[^a-z0-9]+/gi,'-').toLowerCase(),label:label || file,kind:'repository-fact',path:file,
      sha256:crypto.createHash('sha256').update(text).digest('hex'),sourceRevision:null,text};
  }
  function block(item) {
    if (item.text) return `<p>${escape(item.text)}</p>`;
    if (item.field) {
      if (!project || typeof project[item.field] !== 'string') throw new Error(`Unknown project field ${item.field}`);
      return `<p data-project-field="${escape(item.field)}">${escape(project[item.field])}</p><p class="journal-citation"><a href="${base}projects/${project.id}.html#cp-implementation">Project record</a></p>`;
    }
    if (item.evidenceId) {
      const entry = evidence.find(entry => entry.records.some(source => source.id === item.evidenceId));
      const source = entry?.records.find(source => source.id === item.evidenceId);
      if (!source) throw new Error(`Unknown journal evidence ${item.evidenceId}`);
      return `<div class="journal-evidence" data-evidence-id="${source.id}"><p class="journal-kicker">${escape(kinds[source.kind])}</p><dl>${(source.metrics || []).map(metric => `<div data-metric-id="${metric.id}"><dt>${escape(metric.label)}</dt><dd>${escape(metric.value)}</dd></div>`).join('')}</dl><p>${escape(source.period)}</p><p>${escape(source.conditions)}</p><p>${escape(source.limitation)}</p></div>${cite({...source,label:source.source?.label || source.label || kinds[source.kind]})}`;
    }
    if (item.figure === 'systemFlow') {
      const nodes = project.systemFlow.nodes;
      const source = evidence.find(entry => entry.id === project.id).records.find(item => item.kind === 'conceptual-illustration');
      return `<figure class="journal-figure"><svg viewBox="0 0 400 ${nodes.length*72+8}" role="img" aria-labelledby="flowTitle flowDescription"><title id="flowTitle">${escape(project.title)} component sequence</title><desc id="flowDescription">Conceptual illustration from the existing project record. Each component and its role is listed below.</desc>${nodes.map((node,i) => `<g><rect x="1" y="${i*72+1}" width="398" height="56" rx="4"/><text x="20" y="${i*72+35}">${escape(node.name)}</text>${i<nodes.length-1 ? `<path d="M200 ${i*72+57}v16"/>` : ''}</g>`).join('')}</svg><figcaption>Conceptual illustration · simplified component sequence from the project record.</figcaption><ol>${nodes.map(node => `<li><strong>${escape(node.name)}</strong><p>${escape(node.detail)}</p></li>`).join('')}</ol></figure>${cite({...source,label:'Project component model',source:{label:'Architecture and limitations',href:`projects/${project.id}.html#cp-architecture-flow`}})}`;
    }
    if (item.code) {
      const source = localSource(item.code.path);
      const start = source.text.indexOf(item.code.from);
      const end = source.text.indexOf(item.code.to,start);
      if (start < 0 || end < 0) throw new Error(`Stale journal excerpt ${item.code.path}`);
      const code = source.text.slice(start,end+item.code.to.length);
      return `<figure class="journal-code"><figcaption>${escape(item.code.language)} · actual source excerpt</figcaption><pre tabindex="0" aria-label="${escape(item.code.path)} source excerpt"><code>${escape(code)}</code></pre></figure>${cite(source)}`;
    }
    if (item.source) return cite({...localSource(item.source.path,item.source.label),kind:'project-documentation'});
    throw new Error(`Unknown journal block ${record.id}`);
  }
  const sections = record.sections.map(section => `<section id="${section.id}" class="journal-section" aria-labelledby="heading-${section.id}"><h2 id="heading-${section.id}">${escape(section.title)}</h2>${section.blocks.map(block).join('\n')}</section>`).join('\n');
  const sourceList = [...sources.values()].map(source => `<li id="source-${source.id}"><h3>${escape(source.label)}</h3><p class="journal-kicker">${escape(kinds[source.kind])}</p>${source.source ? `<p><a href="${escape(/^https:\/\//.test(source.source.href) ? source.source.href : base+source.source.href)}">${escape(source.source.label)}</a></p>` : ''}${source.path ? `<p>Repository file <code>${escape(source.path)}</code></p><p>Exact file SHA-256 <code>${source.sha256}</code></p><p>Working-tree record · committed revision unassigned.</p>` : ''}${source.sourceRevision ? `<p>Source revision <code>${escape(source.sourceRevision)}</code></p>` : ''}${source.period ? `<p>Source reporting period · ${escape(source.period)}</p>` : ''}${source.metrics ? source.metrics.map(metric => `<p><strong>${escape(metric.label)}</strong> ${escape(metric.definition || 'Measurement definition unrecorded.')}</p>`).join('') : ''}</li>`).join('');
  return `${header(base)}<main id="journal-main" class="journal-article">
    <a class="journal-back" href="../journal.html">Back to ${preview ? 'review drafts' : 'journal'}</a>
    ${preview ? `<aside class="journal-review"><strong>Unapproved editorial draft · owner review only</strong><p>Source-based synthesis prepared for review. Byline and publication date are unassigned.</p><details><summary>Owner review questions</summary><ul>${record.reviewNotes.map(note => `<li>${escape(note)}</li>`).join('')}</ul></details></aside>` : ''}
    <article><header class="journal-article-header"><p class="journal-kicker">${escape(record.topic)}</p><h1>${escape(record.title)}</h1><p class="journal-deck">${escape(record.summary)}</p><p class="journal-meta">${date(record)}${record.author ? ` · ${escape(record.author)}` : ''}</p><p class="journal-relationship">Project relationship · ${project ? `<a href="${base}projects/${project.id}.html">${escape(project.title)}</a>` : `<a href="${base}index.html#work">Portfolio implementation</a>`}</p></header>
    <div class="journal-reading"><nav class="journal-toc" aria-label="Article contents"><h2>On this page</h2><ol>${record.sections.map(section => `<li><a href="#${section.id}">${escape(section.title)}</a></li>`).join('')}<li><a href="#sources">Sources</a></li></ol></nav><div class="journal-prose">${sections}<section id="sources" class="journal-section" aria-labelledby="heading-sources"><h2 id="heading-sources">Sources and provenance</h2><ol class="journal-sources">${sourceList}</ol></section></div></div>
    <aside class="journal-related" aria-labelledby="relatedTitle"><h2 id="relatedTitle">Continue through the work</h2>${record.projectIds.map(id => `<a href="${base}projects/${id}.html">${escape(projects.find(item => item.id === id).title)} · complete case study</a>`).join('')}<a href="${base}projects.html">All project records and Technical DNA</a><a href="${base}index.html">Full cinematic portfolio</a></aside></article>
  </main>${footer(base)}`;
}
function document(title, body, preview = false) {
  return `<!doctype html>\n<!-- GENERATED JOURNAL ARTICLE -->\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light">${preview ? '<meta name="robots" content="noindex,nofollow,noarchive">' : ''}<title>${escape(title)} — Engineering journal</title><meta property="og:type" content="article"><meta property="og:title" content="${escape(title)}"><meta property="og:image" content="../assets/og-cover.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="../assets/og-cover.png"><link rel="icon" href="${preview ? 'http://127.0.0.1:4173/' : '../'}assets/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" media="print" onload="this.media=\'all\'"><noscript><link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></noscript><link rel="stylesheet" href="../journal.css"></head><body class="journal"><a class="journal-skip" href="#journal-main">Skip to article</a>${body}</body></html>\n`;
}
module.exports = {validate, index, article, document};
