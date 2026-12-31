/* Shared static templates. Project records remain in projects.js and content-extra.js. */
(function (root) {
  'use strict';
  const escape = str => String(str ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const external = url => url && /^https:\/\//.test(url) ? url : null;
  function incidentArt(interactive) {
    return `<div class="visual-content domain-visual domain-custodian" data-domain="custodian" data-step="0">
      <div class="domain-board"><div class="domain-eyebrow"><span>INCIDENT / WAREHOUSE LOADER</span><span class="domain-signal">EVIDENCE CAPTURED</span></div>
      <div class="domain-title">A cause you can<br><em>trace back.</em></div>
      <svg class="domain-map" viewBox="0 0 560 270" role="img" aria-label="Configuration and reachability evidence converge on a quorum mismatch; the proposal remains behind human review.">
        <path class="domain-edge" d="M165 68H205V138H232M165 208H205V138M388 138H426"/>
        <g class="domain-node"><rect x="4" y="25" width="161" height="86" rx="5"/><text x="20" y="49" class="domain-svg-label">CONFIGURATION</text><text x="20" y="76" class="domain-svg-value">43 / 43 failed</text><text x="20" y="96">observed quorum: 1</text></g>
        <g class="domain-node"><rect x="4" y="165" width="161" height="86" rx="5"/><text x="20" y="189" class="domain-svg-label">REACHABILITY</text><text x="20" y="216" class="domain-svg-value">Checks pass</text><text x="20" y="236">matched controls</text></g>
        <g class="domain-node domain-cause"><rect x="232" y="82" width="156" height="112" rx="5"/><text x="248" y="109" class="domain-svg-label">SUPPORTED CAUSE</text><text x="248" y="139" class="domain-svg-value">1 ≠ 3</text><text x="248" y="164">producer / contract</text><text x="248" y="181">quorum mismatch</text></g>
        <g class="domain-node domain-gate"><rect x="426" y="91" width="130" height="94" rx="5"/><text x="441" y="116" class="domain-svg-label">REVIEW GATE</text><text x="441" y="144" class="domain-svg-value">1 → 3</text><text x="441" y="168">not_applied</text></g>
        <circle class="domain-pulse" cx="205" cy="138" r="4"/>
      </svg><div class="domain-foot"><span>READ-ONLY EVIDENCE</span><span>HUMAN-CONTROLLED REVIEW</span></div>
      ${interactive ? domainControls('custodian', ['Evidence', 'Causal check', 'Review gate'], [
        ['Two evidence paths, one incident.', 'All 43 captured configuration checks failed while matched reachability checks passed. These controls distinguish a configuration mismatch from a network failure.'],
        ['Correct the producer, preserve the contract.', 'The observed quorum is 1; the authoritative requirement is 3. The supported proposal changes the producer setting, without weakening the requirement.'],
        ['Approval records a decision.', 'The package carries risks, validation and rollback prerequisites. Approve, reject or request investigation: every route remains not_applied. This diagram issues no application commands.']
      ]) : ''}</div></div>`;
  }
  function inventoryArt(interactive) {
    return `<div class="visual-content domain-visual domain-medibridge" data-domain="medibridge" data-step="0">
      <div class="domain-board"><div class="domain-eyebrow"><span>MEDICINE X / FROZEN SEED</span><span class="domain-signal">06 DEC 2026</span></div>
      <div class="domain-title">Move the stock.<br><em>Protect both shelves.</em></div>
      <svg class="domain-map" viewBox="0 0 560 270" role="img" aria-label="Facility A has four days of supply. Donor B offers 26 units at 84 minutes; Donor C offers 13 at 88 minutes. Synthetic scenario, human approval required.">
        <path class="domain-edge domain-route-b" d="M176 68H245Q280 68 280 110V140"/><path class="domain-edge domain-route-c" d="M386 68H315Q280 68 280 110"/>
        <g class="domain-node domain-donor"><rect x="4" y="20" width="172" height="96" rx="5"/><text x="20" y="44" class="domain-svg-label">DONOR B</text><text x="20" y="72" class="domain-svg-value">26 units</text><text x="20" y="97">84 min · ₹281 simulated</text></g>
        <g class="domain-node"><rect x="386" y="20" width="170" height="96" rx="5"/><text x="402" y="44" class="domain-svg-label">DONOR C</text><text x="402" y="72" class="domain-svg-value">13 units</text><text x="402" y="97">88 min · partial offer</text></g>
        <g class="domain-node domain-recipient"><rect x="165" y="140" width="230" height="120" rx="5"/><text x="183" y="166" class="domain-svg-label">FACILITY A / RECIPIENT</text><text x="183" y="195" class="domain-svg-value">4 days of supply</text><text x="183" y="218">20 usable units ÷ 5 per day</text><path d="M184 238H375" stroke="#62736b" stroke-width="6"/><path class="domain-stock" d="M184 238H224" stroke-width="6"/></g>
        <circle class="domain-pulse" cx="280" cy="110" r="4"/>
      </svg><div class="domain-foot"><span>EXPIRY + DONOR SAFETY CHECKS</span><span>APPROVAL REQUIRED</span></div>
      ${interactive ? domainControls('medibridge', ['Stockout', 'Redistribute', 'Reserve & receive'], [
        ['Four days to an empty shelf.', 'The frozen seed gives Facility A 20 usable units at 5 units per day: projected depletion on 10 December. A safety-stock breach and actual stockout are separate signals.'],
        ['Compare offers at arrival.', 'Target stock is 45 units; 19 remain at arrival, leaving a 26-unit need. B offers all 26 with an 84-minute ETA and ₹281 simulated cost. C offers 13 at 88 minutes.'],
        ['A proposal is not inventory.', 'Independent human approval reserves eligible stock atomically. Dispatch consumes reservations; receipt reconciles good, damaged and missing units. The public evaluator cannot make these writes.']
      ]) : ''}</div></div>`;
  }
  function domainControls(id, labels, panels) {
    return `<div class="domain-controls" role="group" aria-label="Explore ${id} workflow" hidden>${labels.map((label,i)=>`<button type="button" data-domain-step="${i}" aria-pressed="${i===0}" aria-controls="${id}-domain-panel-${i}"><span>0${i+1}</span> ${label}</button>`).join('')}</div><div class="domain-panels" aria-live="polite">${panels.map(([title,body],i)=>`<div id="${id}-domain-panel-${i}" data-domain-panel="${i}"><h3>${title}</h3><p>${body}</p></div>`).join('')}</div><p class="domain-caption">Explore the documented workflow · explanatory model, not a live application</p>`;
  }

  function artFor(type, interactive = false) {
    switch (type) {
      case 'study': return `<div class="visual-content"><div class="study-dashboard" aria-hidden="true"><aside class="study-sidebar"><div class="study-side-logo">SMART / STUDY</div><div class="study-side-item active">⌑ OVERVIEW</div><div class="study-side-item">≋ SUBJECTS</div><div class="study-side-item">⌗ PYQ ANALYTICS</div><div class="study-side-item">⌁ FORMULAS</div></aside><div class="study-main"><div class="study-header"><span>ACADEMIC INTELLIGENCE / 2026</span><i></i></div><h4>Know what matters.</h4><div class="study-sub">TOPIC FREQUENCY — CONCEPT DIAGRAM</div><div class="study-chart">${[44,72,90,56,84,68,97,50].map((h,i)=>`<span style="height:${h}%;animation-delay:${i*.08}s"></span>`).join('')}</div><div class="study-stats"><div><strong>67</strong>SUBJECTS</div><div><strong>06</strong>SEMESTERS</div><div><strong>AI</strong>STUDY TOOLS</div></div></div></div><div class="study-floating">STUDY SIGNAL<strong>↑</strong></div></div>`;
      case 'kv': return `<div class="visual-content"><div class="kv-art"><div class="kv-title">Context has<br><i>a memory cost.</i></div><div class="kv-labels"><span>FULL CONTEXT</span><span>MORE RETAINED STATE</span></div><div class="kv-cells">${Array.from({length:20},(_,i)=>`<span class="${i%7===0?'warm':''}"></span>`).join('')}</div><div class="kv-divider"></div><div class="kv-labels"><span>SELECTIVE RETENTION</span><strong>260-TOKEN BUDGET</strong></div><div class="kv-cells">${Array.from({length:20},(_,i)=>`<span class="${[0,1,9,10,18,19].includes(i)?'warm':'dim'}"></span>`).join('')}</div><div class="kv-result"><strong>86.8% LESS</strong> RETAINED KV / PHASE 4</div></div></div>`;
      case 'match': return `<div class="visual-content"><div class="match-graphic"><div class="match-grid"></div><svg viewBox="0 0 600 370" role="presentation"><g class="match-edges"><path d="M300 180 L118 85 L184 273 L300 180 L450 90 L500 251 L300 180 M118 85 L450 90 M184 273 L500 251"/></g><g class="node"><circle cx="118" cy="85" r="27"/><text x="118" y="88" text-anchor="middle">DEV</text></g><g class="node"><circle cx="184" cy="273" r="32"/><text x="184" y="277" text-anchor="middle">UX</text></g><g class="node central"><circle cx="300" cy="180" r="50"/><text x="300" y="184" text-anchor="middle">MATCH</text></g><g class="node"><circle cx="450" cy="90" r="31"/><text x="450" y="94" text-anchor="middle">AI</text></g><g class="node"><circle cx="500" cy="251" r="28"/><text x="500" y="255" text-anchor="middle">OPS</text></g></svg><div class="match-bubble">SKILLS <span>↗</span> TEAMS</div><div class="match-annotation">CONNECTED BY CAPABILITY / NOT PROXIMITY</div></div></div>`;
      case 'metro': return `<div class="visual-content"><svg class="metro-svg" viewBox="0 0 960 470" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="metSky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#203a3c"/><stop offset="1" stop-color="#50746b"/></linearGradient><linearGradient id="metRail" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stop-color="#111e1d"/><stop offset="1" stop-color="#566a61"/></linearGradient><linearGradient id="metTrain" x1="0" x2="1"><stop offset="0" stop-color="#e4b28d"/><stop offset=".55" stop-color="#d47f62"/><stop offset="1" stop-color="#b65d4d"/></linearGradient></defs><rect width="960" height="470" fill="url(#metSky)"/><circle cx="710" cy="105" r="62" fill="#e2a77d" opacity=".5"/><g fill="#254542"><rect x="0" y="104" width="92" height="246"/><rect x="88" y="70" width="81" height="276"/><rect x="166" y="130" width="66" height="206"/><rect x="735" y="100" width="55" height="255"/><rect x="785" y="45" width="89" height="300"/><rect x="875" y="85" width="85" height="290"/></g><g stroke="#77a0a0" opacity=".36"><path d="M0 350 H960 M0 320 H960 M0 295 H960"/><path d="M0 0V335 M85 0V340 M165 0V340 M785 0V340 M880 0V340"/></g><path d="M385 235 L575 235 L1020 470 H-55Z" fill="url(#metRail)"/><path d="M421 235 L336 470 M539 235 L635 470" stroke="#a7ada0" stroke-width="8"/><path d="M456 235 L445 470 M503 235 L520 470" stroke="#7c847b" stroke-width="6"/><g class="metro-track" stroke="#b1a896" opacity=".6" stroke-width="5"><path d="M365 247 H600 M350 271 H623 M330 301 H654 M295 343 H704 M250 408 H793"/></g><path d="M505 260 L615 268 L766 470 H512Z" fill="url(#metTrain)" stroke="#f3c39b" stroke-width="2"/><path d="M525 275 L600 279 L628 336 L532 328Z" fill="#23373b"/><path d="M540 283 L570 286 L583 317 L541 313Z" fill="#719c9c"/><path d="M581 287 L597 289 L614 318 L593 315Z" fill="#719c9c"/><path d="M546 351 L672 365" stroke="#8c4c46" stroke-width="7"/><path d="M513 283 L524 287 L535 324 L523 321Z" fill="#ffd5a2"/><g transform="translate(421 316)"><ellipse cx="26" cy="115" rx="46" ry="12" fill="#0c1e21" opacity=".4"/><circle cx="24" cy="2" r="16" fill="#f0c59d"/><path d="M10 18 Q24 10 40 20 L46 71 L5 70Z" fill="#e97650"/><path d="M12 69 L5 114 M40 70 L49 114" fill="none" stroke="#1a2527" stroke-width="12" stroke-linecap="round"/><path d="M7 30 L-8 57 M43 28 L56 53" stroke="#eab38e" stroke-width="10" stroke-linecap="round"/></g><path d="M0 395 L230 286 M960 411 L745 284" stroke="#a1baab" stroke-width="9" opacity=".55"/></svg><div class="metro-title-card">BUILT TO<br><span>keep moving.</span></div><div class="metro-overlay"><span class="metro-square"></span>PROCEDURAL WORLD / IN DEVELOPMENT</div></div>`;
      case 'oodp': return `<div class="visual-content"><div class="code-window"><div class="code-top"><i></i><i></i><i></i><span>main.cpp — UNDERSTANDING OVER MEMORIZATION</span></div><div class="code-body"><div><span class="ln">01</span><span class="keyword">class</span> <span class="type">Idea</span> {</div><div><span class="ln">02</span>  <span class="keyword">public:</span></div><div><span class="ln">03</span>  <span class="keyword">virtual</span> <span class="type">void</span> build() {</div><div><span class="ln">04</span>    understand();</div><div><span class="ln">05</span>    experiment();</div><div><span class="ln">06</span>  }</div><div><span class="ln">07</span>};</div><div><span class="ln">08</span><span class="type">Idea</span>* learning = <span class="keyword">new</span> <span class="type">Practice</span>();</div><div><span class="ln">09</span>learning-&gt;build(); <span class="string">// actually understand</span></div></div><div class="code-foot">5 UNITS &nbsp;·&nbsp; 100+ EXAMPLES &nbsp;·&nbsp; C++</div></div></div>`;
      case 'fair': return `<div class="visual-content"><div class="fair-dashboard"><div class="fair-head"><strong>FAIR / SHIFT</strong><span>PAY TRANSPARENCY</span></div><div class="fair-dash-title">A clearer workday.</div><div class="fair-subtitle">EXAMPLE WORKFLOW · NO REAL PAYROLL DATA</div><div class="fair-table"><div class="fair-row"><span>Hours recorded</span><strong>CHECKED</strong></div><div class="fair-row"><span>Breaks & overtime</span><strong>CALCULATED</strong></div><div class="fair-row"><span>Wage discrepancy</span><strong>REVIEWABLE</strong></div><div class="fair-row"><span>Dispute status</span><strong>TRACKABLE</strong></div></div><div class="fair-total"><span>YOUR WORK, EXPLAINED.</span><strong>↗</strong></div></div><div class="fair-stamp">WORK / WAGES / TRUST</div></div>`;
      case 'custodian': return incidentArt(interactive);
      case 'medibridge': return inventoryArt(interactive);
      default: return '<div class="visual-content"></div>';
    }
  }
  const detailUrl=(p)=>`projects/${encodeURIComponent(p.id)}.html`;
  // Cards hold the complete snapshot. Quick View keeps a short, attributed
  // reading with the research trade-off always visible beside retained memory.
  function impactSnapshot(project, compact = false) {
    const impact = project.impact;
    if (!impact) return '';
    const metrics = compact && impact.kind !== 'experimental' ? impact.metrics.slice(0, 1) : impact.metrics;
    return `<div class="impact-snapshot ${compact ? 'impact-snapshot-brief' : ''}" data-evidence-kind="${escape(impact.kind)}">
      <p class="impact-kind">${escape(impact.label)}</p>
      <dl class="impact-metrics">
        ${metrics.map(metric => `<div><dt>${escape(metric.label)}</dt><dd>${escape(metric.value)}</dd></div>`).join('')}
      </dl>
      ${impact.period ? `<p class="impact-period">${escape(impact.period)}</p>` : ''}
      ${impact.scope && (!compact || impact.kind === 'experimental') ? `<p class="impact-scope">${escape(impact.scope)}</p>` : ''}
      ${impact.limitation ? `<p class="impact-limitation">${escape(impact.limitation)}</p>` : ''}
      ${compact ? '' : `<a class="impact-source" href="${escape(impact.source.href)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(project.title)} — ${escape(impact.source.label)}">${escape(impact.source.label)}</a>`}
    </div>`;
  }
  function engineeringInspector(p) {
    const lenses = [
      ['challenge', 'Challenge', p.problem],
      ['architecture', 'Architecture', p.architecture],
      ['tradeoff', 'Trade-off', p.decision || p.solution],
      ['evidence', 'Evidence', p.proof]
    ];
    return `<details class="project-decisions project-xray" data-project-xray="${escape(p.id)}" ${p.size === 'wide' ? 'open' : ''}>
      <summary>
        <span class="project-xray-symbol" aria-hidden="true">⌖</span>
        <span class="project-xray-label">Engineering X-Ray<small>Explore the system behind the interface</small></span>
        <span class="project-xray-hint">INTERACTIVE INSPECTOR</span>
        <span class="project-xray-chevron" aria-hidden="true">＋</span>
      </summary>
      <div class="project-xray-content" data-lens="architecture">
        <div class="xray-toolbar" role="tablist" aria-label="Inspect ${escape(p.title)}">
          ${lenses.map(([id, label]) => `<button type="button" role="tab" id="xray-${p.id}-${id}" aria-controls="xray-${p.id}-${id}-panel" aria-selected="${id === 'architecture'}" tabindex="${id === 'architecture' ? 0 : -1}" data-lens="${id}">${label}</button>`).join('')}
        </div>
        <div class="xray-workbench">
          <div class="xray-system">
            <p class="xray-map-label">${escape(p.categories[0])} <span>COMPONENT MAP</span></p>
            <div class="xray-map is-${p.systemFlow.layout}" role="group" aria-label="${escape(p.title)} documented components">
              <svg class="xray-connectors" aria-hidden="true"></svg>
              ${p.systemFlow.nodes.map((node, i) => `<button type="button" class="xray-node" data-node="${i}" aria-pressed="${i === 0}" aria-controls="xray-${p.id}-component"><span class="xray-node-layer">${escape(node.layer)}</span><strong>${escape(node.name)}</strong><span class="xray-node-indicator" aria-hidden="true"></span></button>`).join('')}
            </div>
            <p class="xray-map-caption">Select a component to inspect its role. ${p.systemFlow.nodes.some(node => node.validation) ? 'Dashed paths mark validation.' : 'Simplified relationships from project documentation.'}</p>
          </div>
          <div class="xray-inspection">
            ${lenses.map(([id, label, body]) => `<div class="xray-pane" role="tabpanel" id="xray-${p.id}-${id}-panel" aria-labelledby="xray-${p.id}-${id}" tabindex="0" ${id !== 'architecture' ? 'hidden' : ''}>
              <span class="xray-pane-label">${escape(p.status)} / ${label.toUpperCase()}</span>
              <h4>${{challenge:'The problem to solve', architecture:'How the system fits', tradeoff:'The engineering choice', evidence:'What the record shows'}[id]}</h4>
              <p>${escape(body)}</p>
              ${id === 'architecture' ? `<div class="xray-component" id="xray-${p.id}-component" aria-live="polite"><h5>${escape(p.systemFlow.nodes[0].name)}</h5><p>${escape(p.systemFlow.nodes[0].detail)}</p></div>` : ''}
              ${id === 'evidence' ? `<p class="project-scope">${escape(p.note)}</p>` : ''}
            </div>`).join('')}
          </div>
        </div>
        <div class="xray-footer"><span>DOCUMENTED SYSTEM / ${escape(p.year)}</span><a class="project-evidence-link" href="${detailUrl(p)}#cp-chapter-cp-results">Read evidence and limitations</a></div>
      </div>
    </details>`;
  }
  function projectCard(p) {
    const live = external(p.link);
    const source = external(p.source);
    const same = live && live === source;
    const linkHtml = live ? `<a class="project-direct project-live" href="${escape(live)}" target="_blank" rel="noopener noreferrer" aria-label="${p.category === 'research' ? 'RESEARCH' : 'LIVE WEBSITE'} — ${escape(p.title)}">${p.category === 'research' ? 'RESEARCH' : 'LIVE WEBSITE'} <span>↗</span></a>` : '';
    const sourceHtml = source && !same ? `<a class="project-direct project-source" href="${escape(source)}" target="_blank" rel="noopener noreferrer" aria-label="GITHUB — ${escape(p.title)} source code">GITHUB <span>↗</span></a>` : '';
    const preview = p.preview;
    const visual = preview ? `<img class="project-screenshot" src="${escape(preview.src)}" alt="${escape(preview.alt)}" width="${preview.width}" height="${preview.height}" loading="lazy" decoding="async">` : artFor(p.theme);
    const visualLabel = preview ? preview.label : p.id === 'metro' ? 'ORIGINAL CONCEPT ART · IN DEVELOPMENT' : 'ORIGINAL SYSTEM VISUAL';
    return `
      ${p.size === 'wide' ? `<header class="project-editorial-heading"><div class="project-num">FEATURED BUILD <span>${escape(p.status)} · ${escape(p.year)}</span></div><h3 class="project-title">${escape(p.title)}</h3><p>${escape(p.lead)}</p></header>` : ''}
      <figure class="project-media">
        <a class="project-visual visual-${escape(p.theme)}" href="${detailUrl(p)}">
          ${visual}
          <span class="project-preview-hint" aria-hidden="true">View case study</span>
        </a>
        <figcaption class="project-visual-tag">${escape(visualLabel)}</figcaption>
      </figure>
      <div class="project-info">
        <div class="project-info-left">
          ${p.size === 'wide' ? '' : `<div class="project-num">${escape(p.num)} — ${escape(p.status)}</div><h3 class="project-title">${escape(p.title)}</h3>`}
          <p class="project-summary">${escape(p.short)}</p>
          ${p.size === 'wide' ? `<p class="project-role">${escape(p.role)}</p>` : ''}
          ${p.highlights ? `<dl class="project-highlights">${p.highlights.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>` : `<div class="project-stack">${p.technologies.slice(0, 4).map(technology => `<span>${escape(technology)}</span>`).join('')}</div>`}
          ${impactSnapshot(p)}
        </div>
        <div class="project-arrow-wrap"><span class="project-open" aria-hidden="true">↗</span></div>
      </div>
      ${engineeringInspector(p)}
      <div class="project-linkbar">
        <a class="project-case-open" href="${detailUrl(p)}" aria-label="Read case study — ${escape(p.title)}">Read case study</a>
        ${linkHtml}${sourceHtml}${!live&&!source?'<span class="private-pill">NO PUBLIC DEMO</span>':''}
      </div>`;
  }
  function archiveCard(a, i = 0) {
    const live = external(a.live), source = external(a.source);
    return `<span class="archive-index">${escape(a.num||String(i+7).padStart(2,'0'))}</span><div class="archive-main"><span class="archive-kind">${escape(a.kind)}</span><h3 class="archive-name">${escape(a.name)}</h3><p class="archive-summary">${escape(a.lead)}</p><span class="archive-status">${escape(a.status)}</span></div><span class="archive-stack">${escape(a.stack)}</span><div class="archive-actions"><a class="archive-open" href="${detailUrl(a)}">STORY ↗</a>${live?`<a href="${escape(live)}" target="_blank" rel="noopener noreferrer">WEBSITE ↗</a>`:''}${source?`<a href="${escape(source)}" target="_blank" rel="noopener noreferrer">SOURCE ↗</a>`:''}${!live&&!source?'<span>PRIVATE / CONCEPT</span>':''}</div>`;
  }
  root.PORTFOLIO_RENDER = { artFor, impactSnapshot, projectCard, archiveCard, detailUrl };
})(typeof module === "object" ? module.exports : window);
