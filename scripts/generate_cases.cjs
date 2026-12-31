'use strict';
const fs = require('node:fs');
const path = require('node:path');
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href = url => url?.startsWith('assets/') ? '../' + url : url;
const plain = html => html.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&');
function tools(id, title) {
  return `<span class="cp-section-tools" data-section-link="${escape(id)}" data-section-label="${escape(title)}"><a href="#${escape(id)}" aria-label="Section link — ${escape(title)}">Section link</a></span>`;
}
function provenance(project, kinds) {
  return `<details class="cp-provenance" id="cp-provenance"><summary>Sources &amp; measurement details <span>${escape(kinds[project.records[0].kind])}</span></summary>
    ${project.records.map(record=>`<div class="cp-source-record" id="evidence-${record.id}" data-evidence-id="${record.id}" data-evidence-kind="${record.kind}">
      <p class="cp-source-kind">${escape(kinds[record.kind])}</p>
      ${record.source ? `<a href="${escape(href(record.source.href))}" ${record.source.href.startsWith('https:') ? 'target="_blank" rel="noopener noreferrer"' : ''}>${escape(record.source.label)}</a>` : ''}
      ${record.period ? `<p>Reporting period / record date — ${escape(record.period)}</p>` : ''}
      ${record.conditions ? `<p>${escape(record.conditions)}</p>` : ''}
      ${record.metrics ? `<dl>${record.metrics.map(metric=>`<div data-metric-ref="${project.id}/${metric.id}"><dt>${escape(metric.label)}</dt><dd>${escape(metric.definition || 'Definition not supplied.')}</dd></div>`).join('')}</dl>` : ''}
      ${record.description ? `<p>${escape(record.description)}</p>` : ''}
      ${record.limitation ? `<p>${escape(record.limitation)}</p>` : ''}
      ${record.kind === 'documented-experiment' || record.kind === 'local-test-result' ? '<p>Source-reported results. This portfolio has not independently reproduced the run.</p>' : ''}
      ${record.source ? `<p class="cp-source-revision">Source revision — ${escape(record.sourceRevision || 'Unknown / not recorded')}</p>` : ''}
      ${record.capturedAt ? `<p>Capture date — ${escape(record.capturedAt)}</p>` : ''}
      ${record.sha256 ? `<p class="cp-source-revision">Reviewed file SHA-256 — ${escape(record.sha256)}</p>` : ''}
      ${record.observedAt ? `<p>Public source observed — ${escape(record.observedAt)}</p>` : ''}
      ${record.contentSha256 ? `<p class="cp-source-revision">Observed source SHA-256 — ${escape(record.contentSha256)}</p>` : ''}
    </div>`).join('\n')}
  </details>`.replace(/^[ \t]+$/gm, '');
}
module.exports = function generateCases(site, records, kinds, discovery, graphics, walkthroughs, canonicalProjects = []) {
  return records.map(project => {
    const file = path.join(site,project.route);
    const original = fs.readFileSync(file,'utf8');
    const canonical = canonicalProjects.find(p => p.id === project.id);
    let html = require('./render_flagship_cases.cjs')(original, canonical);
    if (['custodian','medibridge','kv'].includes(project.id)) {
      html = html.replace(/(<meta (?:name|property)="(?:description|og:description)" content=")[^"]*(">)/g, (_,prefix,suffix) => prefix + escape(canonical.short) + suffix);
    }
    if (project.id === 'kv') {
      const p = canonicalProjects.find(p => p.id === 'kv');
      const detail = require('../content/kv-phase4.cjs');
      html = html.replace(/<p class="cp-lead">[\s\S]*?<\/p>/, `<p class="cp-lead">${escape(p.lead)}</p>`);
      html = html.replace(/href="https:\/\/github.com\/dharaksh2807-svg\/iitB\/blob\/main\/PHASE3_RESEARCH_REPORT.md"/g, `href="${detail.source}"`);
      html = html.replace(/(<h3 id="cp-experiment">Result<\/h3>)[\s\S]*?(?=<!-- GENERATED CHARTS START -->)/, (_,heading) => heading + `<p>${escape(detail.result)}</p><h3>Exact experimental scope</h3><p>${escape(detail.protocol)}</p><p>${escape(detail.boundary)}</p><p><a href="${detail.raw}" target="_blank" rel="noopener noreferrer">Inspect the raw Phase 4 summary ↗</a></p>`);
      const history = `<!-- PHASE4 TECHNICAL DETAIL START --><details class="cp-research-history"><summary>Earlier failures &amp; remaining constraints</summary><p>${escape(detail.history)}</p><p>${escape(detail.failures)}</p><a href="https://github.com/dharaksh2807-svg/iitB/blob/f12dea89688bd021b75adefa8d549819b30db531/PHASE3_RESEARCH_REPORT.md" target="_blank" rel="noopener noreferrer">Read the retained Phase 3 failures ↗</a></details><!-- PHASE4 TECHNICAL DETAIL END -->`;
      html = html.replace(/<!-- PHASE4 TECHNICAL DETAIL START -->[\s\S]*?<!-- PHASE4 TECHNICAL DETAIL END -->/g,'');
      html = html.replace(/(<section class="cp-section cp-function"[\s\S]*?)(<\/div><\/section>)/,(_,body,end)=>body+history+end);
      html = html.replace(/FULL-CACHE MEAN · V2 EXPERIMENT/g,'FULL-CACHE MEAN · PHASE 4').replace(/COMPRESSED RETAINED KV · V2/g,'RESERVED RETAINED KV · PHASE 4').replace(/ALL-FACTS RECALL/g,'HELD-OUT ACCURACY').replace(/60 QUESTIONS/g,'20 CASES').replace(/FULL-CACHE RECALL/g,'FULL-CACHE ACCURACY').replace(/COMPRESSED RECALL/g,'RESERVED ACCURACY');
    }
    html=html.replace(/(src="\.\.\/v8\.js)(?:\?[^"]*)?"/,'$1?v=technical-motion-20261129-1"');
    html=html.replace(/(href="\.\.\/motion-system\.css)(?:\?[^"]*)?"/,'$1?v=technical-motion-20261129-1"');
    html = html.replace(/(src="\.\.\/case-media\.js)(?:\?[^"]*)?"/, '$1?v=walkthroughs-20261129-1"');
    if (walkthroughs[project.id]) {
      if (html.includes('<!-- GENERATED WALKTHROUGH START -->')) html=html.replace(/<!-- GENERATED WALKTHROUGH START -->[\s\S]*?<!-- GENERATED WALKTHROUGH END -->/,()=>walkthroughs[project.id]);
      else html=html.replace(/(<div class="cp-captures" id="cpCaptures"[^>]*>[\s\S]*?<\/noscript>)(<\/div>)/,(_,open,close)=>open+walkthroughs[project.id]+close);
      html=html.replace('<noscript><p>Enable JavaScript to load the capture gallery. Existing project links and technical content remain available.</p></noscript>','<noscript><p>Recorded frames, walkthrough actions and technical notes are available below. Open a screenshot to inspect its original file.</p></noscript>');
      if (!html.includes('<!-- GENERATED WALKTHROUGH START -->')) throw new Error(`Missing walkthrough mount ${project.id}`);
      if (!html.includes('../image-geometry.js')) html=html.replace('<script defer src="../case-media.js','<script defer src="../image-geometry.js?v=20261129-1"></script><script defer src="../case-media.js');
      if (!html.includes('../case-walkthroughs.js')) html=html.replace('</head>','<link rel="stylesheet" href="../case-walkthroughs.css?v=20261129-1"><script defer src="../case-walkthroughs.js?v=20261129-1"></script></head>');
    } else if (html.includes('<!-- GENERATED WALKTHROUGH START -->')) {
      html=html.replace(/<!-- GENERATED WALKTHROUGH START -->[\s\S]*?<!-- GENERATED WALKTHROUGH END -->/,'');
      html=html.replace('<noscript><p>Recorded frames, walkthrough actions and technical notes are available below. Open a screenshot to inspect its original file.</p></noscript>','<noscript><p>Enable JavaScript to load the capture gallery. Existing project links and technical content remain available.</p></noscript>');
      html=html.replace(/<script defer src="\.\.\/(?:image-geometry|case-walkthroughs)\.js(?:\?[^"]*)?"><\/script>/g,'').replace(/<link rel="stylesheet" href="\.\.\/case-walkthroughs\.css(?:\?[^"]*)?">/g,'');
    }
    if (!html.includes('../technical-graphics.css')) html=html.replace('</head>','<link rel="stylesheet" href="../technical-graphics.css?v=20261129-1"></head>');
    html=html.replace(/(href="\.\.\/technical-graphics\.css)(?:\?[^"]*)?"/,'$1?v=technical-motion-20261129-1"');
    html = html.replace(/(src="\.\.\/case-upgrades\.js)(?:\?[^"]*)?"/, '$1?v=technical-motion-20261129-1"');
    html = html.replace(/(href="\.\.\/case-upgrades\.css)(?:\?[^"]*)?"/, '$1?v=technical-graphics-20261129-1"');
    if (!html.includes('../clipboard.js')) html = html.replace('<script defer src="../case-upgrades.js', '<script defer src="../clipboard.js"></script><script defer src="../case-upgrades.js');
    const sections = ['cp-hero','cp-intro','cp-engineering','cp-function','cp-media','cp-results'];
    html = html.replace(/<section\b[^>]*class="[^"]*\bcp-decisions\b[^"]*"[^>]*>[\s\S]*?<\/section>/g, '');
    html=html.replace(/(<div class="cp-rail">|<div class="cp-media-head"><span>)(\d{2})(?!<\/span>)/g,(_,open,number)=>`${open}<span class="cp-chapter-number">${number}</span>`);
    html = html.replace(/<section\b([^>]*)>/g,(tag,attrs)=>{
      const classes = attrs.match(/class="([^"]+)"/)?.[1].split(/\s+/) || [];
      const chapter = sections.find(name=>classes.includes(name));
      return chapter && !/\bid=/.test(attrs) ? `<section${attrs} id="cp-chapter-${chapter}">` : tag;
    });
    html = html.replace(/<figure class="cp-architecture-figure"(?![^>]*\bid=)/g,'<figure class="cp-architecture-figure" id="cp-architecture-flow"');
    const architecture=graphics.architecture[project.id];
    if (architecture) html=html.replace(/<figure class="cp-architecture-figure[^"]*"[^>]*>[\s\S]*?<\/figure>/,figure=>{
      if (architecture.html) return architecture.html;
      const clean=figure.replace(/<!-- GENERATED IDENTITY START -->[\s\S]*?<!-- GENERATED IDENTITY END -->/,'');
      return clean.replace(/(<figure[^>]*>)/,(_,open)=>open+`<!-- GENERATED IDENTITY START -->${architecture.identityMarkup}<p class="tg-deferred">${escape(architecture.deferred)}</p><!-- GENERATED IDENTITY END -->`);
    });
    const chartBlock=`<!-- GENERATED CHARTS START -->\n${graphics.charts[project.id] || ''}\n<!-- GENERATED CHARTS END -->`;
    if (html.includes('<!-- GENERATED CHARTS START -->')) html=html.replace(/<!-- GENERATED CHARTS START -->[\s\S]*?<!-- GENERATED CHARTS END -->/,()=>chartBlock);
    else if (graphics.charts[project.id]) html=html.replace('<div class="cp-metrics">',()=>chartBlock+'<div class="cp-metrics">');
    const headings = {'Problem':'cp-problem','Solution':'cp-solution','Implementation':'cp-implementation','Engineering challenge':'cp-engineering-challenge','Trade-offs':'cp-tradeoffs','Limitations & verification':'cp-limitations','What can be substantiated':'cp-evidence-record','What is not claimed':'cp-evidence-limitations'};
    if (project.id === 'kv') headings.Result = 'cp-experiment';
    // Rebuild only our tools so generation is deterministic and never duplicates them.
    html = html.replace(/<span class="cp-section-tools"[^>]*>[\s\S]*?<\/span>/g,'');
    html = html.replace(/<h3([^>]*)>([\s\S]*?)<\/h3>/g,(tag,attrs,content)=>{
      const name=plain(content), requested=headings[name];
      if (!requested) return tag;
      const id=attrs.match(/\bid="([^"]+)"/)?.[1] || requested;
      return `<h3${/\bid=/.test(attrs)?attrs:attrs+` id="${id}"`}>${content}</h3>${['cp-limitations','cp-experiment'].includes(id) ? tools(id,name) : ''}`;
    });
    html = html.replace(/(<section\b[^>]*\bid="([^"]+)"[^>]*>)([\s\S]*?)(<\/section>)/g,(all,open,id,content,close)=>{
      if (!sections.some(name=>open.includes(name))) return all;
      return open + content.replace(/(<h2[^>]*>([\s\S]*?)<\/h2>)/,(_,heading,title)=>heading+tools(id,plain(title))) + close;
    });
    const impact = project.records.find(record => record.metrics);
    // Synchronize cells already backed by the impact record, preserving other
    // editorial project figures and their established labels/layout.
    if (impact) {
      html = html.replace(/<div class="cp-metrics">([\s\S]*?)<div class="cp-evidence">/, (block) =>
        block.replace(/<div(?: data-metric-ref="([^"]+)")?><strong>[^<]*<\/strong><span>([^<]*)<\/span><\/div>/g,(cell,reference,label)=>{
          let metric, value;
          if (label.includes('ACTIVE USERS')) metric = impact.metrics.find(m=>m.id==='active-users');
          else if (label.includes('EVENTS')) metric = impact.metrics.find(m=>m.id==='events');
          else if (label.includes('PRISMA MODEL')) metric = impact.metrics.find(m=>m.id==='prisma-models');
          else if (label.includes('LOCAL APP/SQL TESTS')) {
            metric = impact.metrics.find(m=>m.id==='app-sql-tests');
            value = metric?.value.match(/^([\d,]+) passed/)?.[1];
          } else if (project.id === 'kv' && (label.includes('RECALL') || label.includes('ACCURACY') || label.includes('FULL-CACHE MEAN') || label.includes('RETAINED KV'))) {
            metric = impact.metrics.find(m=>m.id===((label.includes('RECALL') || label.includes('ACCURACY'))?'all-facts-recall':'retained-kv-memory'));
            const number = label.includes('FULL-CACHE') ? metric.comparison.baseline : metric.comparison.compressed;
            value = metric.comparison.unit === '%' ? number.toFixed(1)+'%' : number.toFixed(2)+' MiB';
          }
          if (!metric && reference?.startsWith(project.id + '/')) metric = impact.metrics.find(m=>reference === project.id + '/' + m.id);
          return metric ? `<div data-metric-ref="${project.id}/${metric.id}"><strong>${escape(value ?? metric.value)}</strong><span>${label}</span></div>` : cell;
        }));
    }
    // The visible evidence summary shares the same authoritative proof as the
    // project cards, so metric edits cannot leave an older claim on the case.
    html = html.replace(/(<h3 id="cp-evidence-record">[^<]*<\/h3>\s*<p>)[\s\S]*?(<\/p>)/,
      (_, start, end) => start + escape(project.summary) + end);
    if (impact) {
    }
    const evidenceData = `<script type="application/json" id="cp-evidence-data">${JSON.stringify(impact || null).replace(/</g,'\\u003c')}</script>`;
    const generated = `<!-- GENERATED PROVENANCE START -->\n${evidenceData}\n<div id="cp-limitations"><h3>Limitations &amp; verification</h3>${tools('cp-limitations','Limitations & verification')}${[...new Set(project.records.flatMap(record => [record.kind === 'known-limitation' ? record.description : '', record.limitation]).filter(Boolean))].map(text => `<p>${escape(text)}</p>`).join('')}</div>\n${provenance(project, kinds)}\n<!-- GENERATED PROVENANCE END -->`;
    html = html.replace(/<details class="cp-provenance"[\s\S]*?<\/details>/g, '');
    if (html.includes('<!-- GENERATED PROVENANCE START -->')) html=html.replace(/<!-- GENERATED PROVENANCE START -->[\s\S]*?<!-- GENERATED PROVENANCE END -->/,()=>generated);
    else html=html.replace('<div class="cp-actions cp-bottom-actions">',()=>generated+'<div class="cp-actions cp-bottom-actions">');
    if (!html.includes('<!-- GENERATED PROVENANCE START -->')) throw new Error(`Missing provenance mount in ${project.route}`);
    const related = require('./render_project_index.cjs').related(discovery.projects.find(item=>item.id===project.id));
    const relatedBlock = `<!-- GENERATED RELATED START -->\n${related}\n<!-- GENERATED RELATED END -->`;
    if (html.includes('<!-- GENERATED RELATED START -->')) html=html.replace(/<!-- GENERATED RELATED START -->[\s\S]*?<!-- GENERATED RELATED END -->/,()=>relatedBlock);
    else html=html.replace('<nav class="cp-next"',()=>relatedBlock+'<nav class="cp-next"');
    project.sections = [...html.matchAll(/<(?:section|h[1-6]|figure|details)\b[^>]*\bid="([^"]+)"/g)].map(match=>match[1]).filter(id=>id.startsWith('cp-') || id==='cpStory');
    const index = discovery.projects.findIndex(item => item.id === project.id);
    const adjacent = (offset, label) => {
      const item = discovery.projects[(index + offset + discovery.projects.length) % discovery.projects.length];
      return `<a href="${escape(path.basename(item.route))}"><small>${label}</small><strong>${escape(item.originalTitle)}</strong></a>`;
    };
    html = html.replace(/(<nav class="cp-next"[^>]*>)[\s\S]*?(<\/nav>)/,
      (_, open, close) => open + adjacent(-1, '← PREVIOUS CASE STUDY') + adjacent(1, 'NEXT CASE STUDY →') + close);

    html = html.replace(/<span id="cp-limitations" hidden><\/span>/g, '');
    const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
    if (ids.length !== new Set(ids).size) throw new Error(`Duplicate identifiers in ${project.route}`);
    for (const record of project.records) if (!ids.includes(record.section)) throw new Error(`Missing target ${project.route}#${record.section}`);
    html = html.replace(/<!-- GENERATED KIO ACCESS START -->[\s\S]*?<!-- GENERATED KIO ACCESS END -->/g, '');
    html = html.replace(/<div class="cp-actions">([\s\S]*?)<\/div>/, (_, actions) => `<div class="cp-actions">${actions}<!-- GENERATED KIO ACCESS START --><a class="cp-action" href="../index.html?guide=${encodeURIComponent(project.id)}#work">Explore with Kio</a><!-- GENERATED KIO ACCESS END --></div>`);
    return {file,original,html};
  });
};
