'use strict';
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = value => escape(JSON.stringify(value));
function options(values, label) {
  return `<option value="">${label}</option>`+[...new Set(values)].sort((a,b)=>a.localeCompare(b,'en')).map(value=>`<option value="${escape(value)}">${escape(value)}</option>`).join('');
}
function graph(model) {
  const projects=model.projects.filter(project=>project.capabilities.length);
  const height = Math.max(460, 58 + (projects.length - 1) * 48);
  return `<figure class="dna-figure"><div class="dna-map-scroll" tabindex="0" role="region" aria-label="Scrollable technical connection map">
    <svg viewBox="0 0 1000 ${height}" role="img" aria-labelledby="dnaMapTitle dnaMapDescription">
      <title id="dnaMapTitle">Documented technical connections</title><desc id="dnaMapDescription">${model.capabilities.length} capabilities connect to ${projects.length} project records. Every connection and its implementation and evidence links are listed in the expandable text below.</desc>
      <g class="dna-edges">${model.capabilities.map((capability,i)=>capability.projects.map(project=>{
        const target=projects.findIndex(p=>p.id===project.id);
        return `<path d="M260 ${45+i*70} C470 ${45+i*70},530 ${35+target*48},740 ${35+target*48}"/>`;
      }).join('')).join('')}</g>
      ${model.capabilities.map((capability,i)=>`<g><circle cx="260" cy="${45+i*70}" r="4"/><text x="245" y="${49+i*70}" text-anchor="end">${escape(capability.label)}</text></g>`).join('')}
      ${projects.map((project,i)=>`<g><circle cx="740" cy="${35+i*48}" r="4"/><text x="755" y="${39+i*48}">${escape(project.title)}</text></g>`).join('')}
    </svg></div><figcaption>Connections follow the technologies named in the project records. Scroll the map horizontally on narrow screens. Every connection is listed below with implementation sources and limitations.</figcaption></figure>`;
}
module.exports = function projectIndex(model,kinds) {
  const {projects,capabilities}=model;
  const evidenceKinds=[...new Set(projects.flatMap(project=>project.evidence))].sort();
  return `<header class="directory-header"><a class="directory-mark" href="index.html" aria-label="D/K — Dharaksh Kataria full portfolio">D/K</a><nav aria-label="Portfolio editions"><a href="profile.html">Recruiter profile</a><a href="index.html">Full cinematic portfolio ↗</a></nav></header>
  <main id="directory">
    <div class="directory-intro"><p class="directory-kicker">PROJECT RECORDS / TECHNICAL CONNECTIONS</p><h1>Project <em>index.</em></h1><p>Explore the builds, research and prototypes through their technologies, engineering context and available evidence.</p><a href="#technical-dna">Explore Technical DNA ↓</a></div>
    <p class="directory-fallback">All ${projects.length} project records are available below. Browser Find can locate titles and technologies. JavaScript enables combined filters and shareable filter state.</p>
    <form class="directory-filters" id="project-filters" method="get" role="search" aria-label="Filter project records" hidden>
      <div class="directory-search"><label for="directorySearch">Search project records</label><input id="directorySearch" name="q" type="search" placeholder="Title, description or technology" autocomplete="off"><button type="submit">Apply filters</button><a href="projects.html" data-clear-filters>Clear filters</a></div>
      <details class="directory-filter-details" id="directoryFilterDetails"><summary>Technology, domain, status and evidence<span id="directoryFilterState"></span></summary><div class="directory-filter-grid">
        <label>Technology<select name="tech">${options(projects.flatMap(p=>p.technologies),'Any technology')}</select></label>
        <label>Domain<select name="domain">${options(projects.flatMap(p=>p.domains),'Any domain')}</select></label>
        <label>Status<select name="status">${options(projects.map(p=>p.status),'Any status')}</select></label>
        <label>Evidence record<select name="evidence"><option value="">Any evidence record</option>${evidenceKinds.map(kind=>`<option value="${kind}">${escape(kind === 'missing-evidence' ? 'Interface captures pending' : kinds[kind])}</option>`).join('')}</select></label>
        <label>Technical connection<select name="capability"><option value="">Any connection</option>${capabilities.map(c=>`<option value="${c.id}">${escape(c.label)}</option>`).join('')}</select></label>
      </div></details>
    </form>
    <section class="directory-results" aria-labelledby="project-results">
      <div class="directory-results-heading"><h2 id="project-results" tabindex="-1">Project records</h2><p id="directoryCount" role="status">${projects.length} of ${projects.length} project records</p></div>
      <div class="directory-list" id="directoryList">
      ${projects.map((project,i)=>`<article class="directory-card" data-project="${project.id}" data-search="${escape(project.search)}" data-tech="${json(project.technologies)}" data-domain="${json(project.domains)}" data-status="${escape(project.status)}" data-evidence="${json(project.evidence)}" data-capability="${json(project.capabilities)}">
        <div class="directory-card-heading"><span class="directory-number">${String(i+1).padStart(2,'0')}</span><p class="directory-kicker">${escape(project.status)}</p><h3><a href="${project.route}">${escape(project.title)} ↗</a></h3></div>
        <div class="directory-card-body"><p>${escape(project.description)}</p><ul class="directory-technologies" aria-label="${escape(project.title)} technologies">${project.technologies.map(technology=>`<li>${escape(technology)}</li>`).join('')}</ul><details><summary>${escape(kinds[project.primaryEvidence])} · sources &amp; limitations</summary>${project.limitation ? `<p>${escape(project.limitation)}</p>` : ''}<a href="${project.route}#cp-provenance">Read the evidence record ↗</a></details></div>
      </article>`).join('\n')}
      </div>
      <p class="directory-empty" id="directoryEmpty" hidden>No project records match this combination. <button type="button" data-clear-filters>Clear filters</button></p>
    </section>
    <section class="reading-history" id="continue-reading" aria-labelledby="readingHistoryTitle">
      <h2 id="readingHistoryTitle">Continue reading.</h2><p>Optionally remember up to eight case studies and published articles on this device. Reading positions stay in this browser. Disabling history clears saved positions.</p>
      <noscript><p>JavaScript and available local storage are required to remember reading positions. All project links remain available above.</p></noscript>
      <div data-reading-history hidden><label class="reading-opt-in"><input type="checkbox" data-reading-opt-in> Remember my reading on this device</label><p data-reading-status role="status"></p><ul data-reading-list></ul><button type="button" data-reading-clear>Clear saved positions</button></div>
    </section>
    <section class="technical-dna" id="technical-dna" aria-labelledby="dnaTitle">
      <p class="directory-kicker">TECHNICAL DNA / DOCUMENTED CONNECTIONS</p><h2 id="dnaTitle">Follow the engineering threads.</h2><p>Capabilities connect to named technologies and available evidence. Each project link includes the scope and limitations of its record. Projects awaiting stronger evidence remain browsable in the index.</p>
      ${graph(model)}
      <div class="dna-text">${capabilities.map(capability=>`<details id="dna-${capability.id}"><summary>${escape(capability.label)} <span>${capability.projects.length} project records</span></summary><a href="?capability=${capability.id}#project-results" data-capability-filter="${capability.id}" hidden>Show these project records ↑</a><ul>${capability.projects.map(project=>`<li><a href="${project.route}#cp-implementation">${escape(project.title)}</a><p>${escape(project.technologies.join(' · '))} · ${escape(kinds[project.evidence])}</p><a href="${project.route}#cp-provenance">Sources and limitations ↗</a></li>`).join('')}</ul></details>`).join('')}</div>
    </section>
    <footer class="directory-footer"><a href="profile.html">Read the recruiter edition</a><a href="journal.html">Engineering journal</a><a href="index.html">Return to the full cinematic portfolio ↗</a></footer>
  </main>`;
};
module.exports.related = function relatedProjects(project) {
  if (!project.related.length) return '';
  return `<section class="cp-related" id="cp-related-projects" aria-labelledby="cpRelatedTitle"><div class="cp-related-heading"><p>RELATED ENGINEERING</p><h2 id="cpRelatedTitle">Continue through the work.</h2><a href="../projects.html">Browse the project index ↗</a></div><ul>${project.related.map(item=>`<li><h3><a href="${item.id}.html">${escape(item.title)} ↗</a></h3><p>${escape(item.reason)}</p><a href="${item.id}.html#cp-provenance">Evidence and limitations</a></li>`).join('')}</ul></section>`;
};
