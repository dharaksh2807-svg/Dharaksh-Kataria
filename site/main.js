(() => {
  'use strict';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const data = window.PORTFOLIO;
  if (!data) return;
  const escape = (str) => String(str ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const external = (url) => url && /^https:\/\//.test(url) ? url : null;
  let lastFocus = null;
  let openUI = null;
  let toastTimeout = null;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const { artFor, impactSnapshot, detailUrl } = window.PORTFOLIO_RENDER;
  const projects = data.projects;
  const navigateToDetail = project => {
    if (!project) return;
    if (window.portfolioMotion?.navigate) window.portfolioMotion.navigate(detailUrl(project), project.id);
    else location.href = detailUrl(project);
  };
  const grid = $('#projectsGrid');
  const cards = projects.map((p) => {
    const card = grid.querySelector(`[data-project="${p.id}"]`);
    card.addEventListener('click', event => {
      const link=event.target.closest('.project-case-open,.project-evidence-link,.project-visual');
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!window.portfolioMotion?.navigate) return;
      event.preventDefault();
      window.portfolioMotion.navigate(link.getAttribute('href'),p.id,
        link.classList.contains('project-evidence-link')?'project-evidence-link':link.classList.contains('project-visual')?'project-visual':'project-case-open');
    });
    const xray=$('.project-xray',card);
    const map=$('.xray-map',xray);
    const wires=$('.xray-connectors',map);
    const nodes=$$('.xray-node',map);
    const tabs=$$('[role="tab"]',xray);
    let selectedNode=0;
    function notifyInspection() {
      document.dispatchEvent(new CustomEvent('portfolio:xray-open',{
        detail:{id:p.id,title:p.title,lens:$('.project-xray-content',xray).dataset.lens,node:selectedNode}
      }));
    }
    function drawConnections() {
      if (!xray.open || card.hidden) return;
      const bounds=map.getBoundingClientRect();
      wires.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
      wires.replaceChildren();
      p.systemFlow.nodes.forEach((node,from)=>node.connects.forEach(to=>{
        const first=nodes[from].getBoundingClientRect();
        const second=nodes[to].getBoundingClientRect();
        const horizontal=Math.abs(first.x-second.x)>first.width/2;
        const forward=horizontal ? second.x>first.x : second.y>first.y;
        let x1=first.x+first.width/2-bounds.x;
        let y1=first.y+first.height/2-bounds.y;
        let x2=second.x+second.width/2-bounds.x;
        let y2=second.y+second.height/2-bounds.y;
        if (horizontal) {
          x1=(forward?first.right:first.left)-bounds.x;
          x2=(forward?second.left:second.right)-bounds.x;
        } else {
          y1=(forward?first.bottom:first.top)-bounds.y;
          y2=(forward?second.top:second.bottom)-bounds.y;
        }
        const middle=(x1+x2)/2;
        const path=document.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('d',horizontal?`M${x1},${y1} H${middle} V${y2} H${x2}`:`M${x1},${y1} V${y2}`);
        path.classList.toggle('is-active',from===selectedNode||to===selectedNode);
        path.classList.toggle('is-validation',!!p.systemFlow.nodes[to].validation);
        wires.append(path);
        const endpoint=document.createElementNS('http://www.w3.org/2000/svg','circle');
        endpoint.setAttribute('cx',x2);endpoint.setAttribute('cy',y2);endpoint.setAttribute('r','3');
        endpoint.classList.toggle('is-active',from===selectedNode||to===selectedNode);
        wires.append(endpoint);
      }));
    }
    function selectLens(id) {
      $('.project-xray-content',xray).dataset.lens=id;
      tabs.forEach(tab=>{
        const active=tab.dataset.lens===id;
        tab.setAttribute('aria-selected',String(active));
        tab.tabIndex=active?0:-1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden=!active;
      });
      notifyInspection();
    }
    tabs.forEach((tab,index)=>{
      tab.addEventListener('click',()=>selectLens(tab.dataset.lens));
      tab.addEventListener('keydown',event=>{
        if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey) return;
        const keys={ArrowRight:(index+1)%tabs.length,ArrowLeft:(index+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
        if(!(event.key in keys))return;
        event.preventDefault();
        const next=tabs[keys[event.key]];
        selectLens(next.dataset.lens);next.focus();
      });
    });
    nodes.forEach((node,index)=>node.addEventListener('click',()=>{
      selectedNode=index;
      nodes.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      $('.xray-component h5',xray).textContent=p.systemFlow.nodes[index].name;
      $('.xray-component p',xray).textContent=p.systemFlow.nodes[index].detail;
      selectLens('architecture');
      drawConnections();
    }));
    const mapObserver=new ResizeObserver(drawConnections);
    mapObserver.observe(map);
    xray.addEventListener('toggle',()=>{
      if (!xray.open) return;
      drawConnections();notifyInspection();
    });
    const screenshot=$('.project-screenshot',card);
    screenshot?.addEventListener('error',()=>{
      const fallback=document.createElement('p');
      fallback.className='project-media-unavailable';
      fallback.textContent='Interface capture unavailable. Open the case study for project documentation.';
      $('.project-visual',card).replaceChildren(fallback);
    },{once:true});
    return card;
  });

  function applyFilter(filter) {
    let visible = 0;
    cards.forEach((card) => {
      const show = filter === 'all' || card.dataset.category === filter;
      card.hidden = !show;
      const media = $('.project-media',card);
      media.getAnimations().forEach(animation=>animation.cancel());
      if(show){
        visible++;
        card.classList.add('in-view');
        if(window.portfolioMotion && !window.portfolioMotion.disabled)media.animate([
          {opacity:.55,transform:'translateY(8px)'},
          {opacity:1,transform:'translateY(0)'}
        ],{duration:280,easing:'cubic-bezier(.22,.7,.2,1)'});
      }
    });
    $$('.filter-button').forEach((b) => { const active = b.dataset.filter === filter; b.classList.toggle('is-active', active); b.setAttribute('aria-pressed', String(active)); });
    $('#filterCount').textContent = `SHOWING ${String(visible).padStart(2,'0')} / ${String(projects.length).padStart(2,'0')}`;
  }
  $$('.filter-button').forEach((btn) => btn.addEventListener('click', () => applyFilter(btn.dataset.filter)));
  $('#allProjectsButton').addEventListener('click', () => $('#archive').scrollIntoView({behavior: reduceMotion ? 'instant' : 'smooth'}));

  const archive = $('#archiveList');
  const archiveCards = data.archive.map((a, i) => {
    const node = archive.querySelector(`[data-project="${a.id}"]`);
    $('.archive-open', node).addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !window.portfolioMotion?.navigate) return;
      event.preventDefault();
      navigateToDetail(a);
    });
    return node;
  });
  function filterArchive(q){let count=0;const query=q.trim().toLowerCase();archiveCards.forEach(n=>{let show=n.dataset.search.includes(query);n.hidden=!show;if(show){count++;n.classList.add('in-view')}});$('#archiveCount').textContent=`${count} / ${archiveCards.length} PROJECTS`}
  $('#archiveSearch').addEventListener('input',e=>filterArchive(e.target.value));
  filterArchive('');
  document.documentElement.classList.add('content-enhanced');
  const credentials=$('#credentialGrid');
  function evidenceLink(entry){
    const evidence=entry.evidence;
    if(!evidence?.url)return '';
    const url=external(evidence.url)||(evidence.type==='certificate'&&/^assets\/evidence\/certificates\/[a-z0-9-]+\.pdf$/.test(evidence.url)?evidence.url:null);
    return url?`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer" class="evidence-link" aria-label="${escape(evidence.label+' — '+entry.name+(evidence.type==='certificate'?' (PDF, opens in a new tab)':''))}">${escape(evidence.label)}</a>`:'';
  }
  data.credentials.forEach(c=>{
    const el=document.createElement('article');el.className='credential-card reveal';
    const issuerUrl=external(c.url);
    const status=c.evidence?.type==='certificate'?'CERTIFICATE PDF':issuerUrl?'ISSUER RECORD':'EVIDENCE PENDING';
    el.innerHTML=`<div class="credential-meta"><span>${escape(c.code)}</span><p class="evidence-status">${status}</p></div><div class="credential-copy"><span>${escape(c.issuer)}</span><h3>${escape(c.name)}</h3>${c.recipient?`<p class="credential-recipient">Issued to ${escape(c.recipient)}</p>`:''}<p class="credential-date">${escape(c.date)}</p></div><div class="credential-evidence">${issuerUrl?`<a href="${escape(issuerUrl)}" target="_blank" rel="noopener noreferrer" class="credential-link" aria-label="Open issuer record — ${escape(c.name)}">OPEN ISSUER RECORD</a>`:''}${evidenceLink(c)}${!issuerUrl&&!c.evidence?.url?`<span class="credential-unlinked">${escape(c.recordNote||'Evidence pending')}</span>`:''}</div>`;
    credentials.appendChild(el);
  });
  const challenges=$('#challengeGrid');
  data.hackathons.forEach((c,i)=>{
    const el=document.createElement('article');el.className='challenge-card reveal';
    el.innerHTML=`<span class="challenge-index mono">${escape(c.num||String(i+1).padStart(2,'0'))}</span><div class="challenge-copy"><h3>${escape(c.name)}</h3><p>${escape(c.detail)}</p>${c.recipient?`<p class="challenge-recipient">${escape(c.recipient)} · ${escape(c.date)}</p>`:''}</div><span class="challenge-status">${escape(c.status)}</span><div class="challenge-evidence">${c.recordNote?`<p>${escape(c.recordNote)}</p>`:''}${evidenceLink(c)}</div>`;
    challenges.appendChild(el);
  });
  const research=$('#researchGrid');
  data.research.forEach((c,i)=>{const el=document.createElement('article');el.className='research-card reveal';el.innerHTML=`<span class="mono">RESEARCH / ${String(i+1).padStart(2,'0')}</span><h3>${escape(c.name)}</h3><p>${escape(c.detail)}</p>${external(c.url)?`<a href="${escape(c.url)}" target="_blank" rel="noopener noreferrer">VIEW RESEARCH ↗</a>`:'<span class="research-private">ACADEMIC WORK / NO PUBLIC LINK</span>'}`;research.appendChild(el)});
  const atlasTabs=$('#atlasTabs'),atlasDetail=$('#atlasDetail');
  const atlasCats=data.capabilities;
  atlasTabs.innerHTML=atlasCats.map((c,i)=>`<button class="atlas-tab ${i===0?'is-active':''}" data-index="${i}" type="button" aria-pressed="${i===0}"><span>0${i+1}</span>${escape(c.label)}<span aria-hidden="true">↗</span></button>`).join('');
  function showAtlas(i){const c=atlasCats[i];$$('.atlas-tab',atlasTabs).forEach((b,j)=>{b.classList.toggle('is-active',i===j);b.setAttribute('aria-pressed',String(i===j))});$('#atlasVisual').dataset.active=c.id;
    atlasDetail.innerHTML=`<span class="atlas-detail-index mono">ACTIVE DISCIPLINE / 0${i+1}</span><h3>${escape(c.label)}</h3><p>${escape(c.summary)}</p><div class="atlas-skill-tags">${c.tools.map(t=>`<span>${escape(t)}</span>`).join('')}</div><div class="atlas-proof"><span>APPLIED IN</span><p>${escape(c.proof)}</p></div><button type="button" id="atlasExplore">EXPLORE RELATED CASE STUDY ↗</button>`;
    $('#atlasExplore').addEventListener('click',()=>navigateToDetail(projects.find(p=>p.id===c.project)));
  }
  $$('.atlas-tab',atlasTabs).forEach(b=>b.addEventListener('click',()=>showAtlas(Number(b.dataset.index))));showAtlas(0);

  const overlay = $('#caseOverlay');
  const caseDialog = $('.case-dialog');
  function openCase(p, { updateUrl = true } = {}) {
    if (!p) return;
    if (quickView.open) closeQuickView();
    if (openUI === 'palette') closePalette();
    closeMobile();
    if (!overlay.hidden) closeCase({ updateUrl: false });
    lastFocus = document.activeElement;
    openUI = 'case';
    $('#caseNumber').textContent = p.num;
    const projectLink = external(p.link||p.live);
    const sourceLink = external(p.source);
    const links=`${projectLink?`<a class="case-button" href="${escape(projectLink)}" target="_blank" rel="noopener noreferrer">${p.category==='research'?'VIEW RESEARCH':'OPEN LIVE WEBSITE'} <span>↗</span></a>`:''}${sourceLink && sourceLink!==projectLink?`<a class="case-button secondary" href="${escape(sourceLink)}" target="_blank" rel="noopener noreferrer">SOURCE CODE / DOCUMENTATION <span>↗</span></a>`:''}${!projectLink && !sourceLink?'<span class="mono">PRIVATE DEVELOPMENT · NO PUBLIC LINKS</span>':''}`;
    const features=(p.features||p.concepts||[]);
    $('#caseContent').dataset.id=p.id;
    $('#caseContent').innerHTML = `<div class="case-overline"><span>${escape((p.categories||[p.kind]).join(' / '))}</span><span>${escape(p.period||p.year)}</span></div><h2 class="case-heading" id="caseTitle">${escape(p.title).replace(/[.!?]+$/,'')}<em>.</em></h2><p class="case-lead">${escape(p.lead)}</p><div class="case-quicklinks">${links}</div><div class="case-hero-art visual-${escape(p.theme)}">${p.theme==='archive'?`<div class="case-archive-art"><span>ENGINEERING / ARCHIVE</span><strong>${escape(p.name||p.title)}</strong><div class="archive-art-rings"><i></i><i></i><i></i></div></div>`:artFor(p.theme)}</div>${p.metrics?.length?`<div class="case-data-grid">${p.metrics.map(x=>`<div><strong>${escape(x[0])}</strong><span>${escape(x[1])}</span></div>`).join('')}</div>`:''}<div class="case-meta"><span>STATUS <strong>${escape(p.status)}</strong></span><span>ROLE <strong>${escape(p.role)}</strong></span></div><div class="case-body-grid"><span class="case-label">01 / CONTEXT</span><div><h3>The problem</h3><p>${escape(p.problem)}</p></div></div><div class="case-body-grid"><span class="case-label">02 / APPROACH</span><div><h3>What I built</h3><p>${escape(p.solution)}</p></div></div><div class="case-body-grid"><span class="case-label">03 / ENGINEERING</span><div><h3>Under the hood</h3><p>${escape(p.architecture)}</p></div></div><div class="case-body-grid"><span class="case-label">04 / FEATURES</span><div><h3>Systems & modules</h3><ul class="case-features">${features.map(x=>`<li>${escape(x)}</li>`).join('')}</ul></div></div><div class="case-body-grid"><span class="case-label">05 / EVIDENCE</span><div><h3>What the record supports</h3><p>${escape(p.proof)}</p></div></div><div class="case-tech">${(p.technologies||[]).map((t)=>`<span>${escape(t)}</span>`).join('')}</div><p class="case-disclaimer">NOTE / ${escape(p.note)}</p><div class="case-buttons">${links}</div>`;

    overlay.hidden = false; document.body.style.overflow = 'hidden';
    document.querySelector('main').inert = true; document.querySelector('header').inert = true;
    caseDialog.scrollTop = 0; caseDialog.focus();
    document.dispatchEvent(new CustomEvent('portfolio:case-open', {detail:{id:p.id,title:p.title}}));
    if (updateUrl) {const url=new URL(location.href);url.searchParams.set('project',p.id);history.pushState({project:p.id},'',url);}
    const share = document.createElement('button');
    share.type='button'; share.className='case-share-action'; share.textContent='COPY CASE STUDY LINK ↗';
    share.addEventListener('click',async()=>{const url=new URL(location.href);url.searchParams.set('project',p.id);if(await window.portfolioClipboard?.copy(url.toString()))share.textContent='LINK COPIED ✓';else window.prompt('Copy the project link:',url.toString())});
    $('#caseContent').querySelector('.case-quicklinks').append(share);
  }
  function closeCase({ updateUrl = true } = {}) { overlay.hidden = true; openUI = null; document.body.style.overflow = ''; document.querySelector('main').inert = false; document.querySelector('header').inert = false; $('#caseContent').innerHTML = ''; document.dispatchEvent(new CustomEvent('portfolio:case-close')); if(updateUrl && new URL(location.href).searchParams.has('project')){const url=new URL(location.href);url.searchParams.delete('project');history.replaceState({},'',url);} lastFocus?.focus?.({preventScroll:true}); }
  $('#caseClose').addEventListener('click', closeCase);
  $('.case-backdrop').addEventListener('click', closeCase);
  // Shareable project URLs work on static hosts: ?project=project-id.
  // These are direct links to the case-study overlay, not separate HTML/SEO pages.
  const allCaseProjects=[...projects,...data.archive];
  function openFromUrl(){
    const id=new URL(location.href).searchParams.get('project');
    const target=allCaseProjects.find(p=>p.id===id);
    if(target){if(overlay.hidden || $('#caseContent').dataset.id!==id)openCase(target,{updateUrl:false});}
    else if(!overlay.hidden)closeCase({updateUrl:false});
  }
  window.addEventListener('popstate',openFromUrl);
  window.setTimeout(openFromUrl,0);


  // Search command palette, with keyboard-friendly project and section navigation.
  const palette = $('#commandPalette');
  const paletteInput = $('#paletteInput');
  const paletteItems = [
    ...projects.map((p) => ({ label: p.title, description: p.categories.join(' / '), run: () => openCase(p) })),
    ...data.archive.map((a)=>({label:a.name,description:a.kind,run:()=>openCase(a)})),
    {label:'Quick View',description:'RECRUITER QUICK VIEW · PROFILE, ALL PROJECTS, SKILLS, RECORDS & RÉSUMÉ',run:()=>openQuickView()},
    {label:'All projects',description:'JUMP TO SELECTED WORK',run:()=>$('#work').scrollIntoView()},
    {label:'Technical approach',description:'JUMP TO CAPABILITIES',run:()=>$('#lab').scrollIntoView()},
    {label:'Project archive',description:'JUMP TO MORE WORK',run:()=>$('#archive').scrollIntoView()},
    {label:'Live visualization',description:'INTERACTIVE SYSTEM EXPLORER',run:()=>{const section=$('#motion-lab');$('details',section).open=true;section.scrollIntoView()}},
    {label:'Project timeline',description:'2026 BUILD CHRONOLOGY',run:()=>$('#timeline').scrollIntoView()},
    {label:'Engineering atlas',description:'INTERACTIVE SKILLS MAP',run:()=>$('#capabilities').scrollIntoView()},
    {label:'Recognition & credentials',description:'JUMP TO HACKATHONS AND COURSES',run:()=>$('#recognition').scrollIntoView()},
    {label:'About Dharaksh',description:'JUMP TO ABOUT',run:()=>$('#about').scrollIntoView()},
    {label:'Contact',description:'JUMP TO CONTACT',run:()=>$('#contact').scrollIntoView()}
  ];
  let selected = 0;
  let filteredItems = [];
  function drawPalette() {
    const q = paletteInput.value.trim().toLowerCase();
    filteredItems = paletteItems.filter((item) => `${item.label} ${item.description}`.toLowerCase().includes(q)).slice(0,9);
    selected = Math.min(selected, Math.max(0,filteredItems.length - 1));
    $('#paletteResults').innerHTML = filteredItems.length ? filteredItems.map((x,i)=>`<button class="palette-result" id="palette-result-${i}" type="button" role="option" tabindex="-1" aria-selected="${i === selected}" data-index="${i}"><span><strong>${escape(x.label)}</strong><br><small>${escape(x.description)}</small></span><span aria-hidden="true">↗</span></button>`).join('') : '<div class="palette-empty" role="status">No matching projects or sections.</div>';
    if(filteredItems.length)paletteInput.setAttribute('aria-activedescendant',`palette-result-${selected}`);
    else paletteInput.removeAttribute('aria-activedescendant');
    $(`#palette-result-${selected}`)?.scrollIntoView({block:'nearest'});
    $$('.palette-result').forEach((el)=>el.addEventListener('click',()=>activatePalette(Number(el.dataset.index))));
  }
  function openPalette(event) {
    if (quickView.open) closeQuickView();
    closeMobile();
    if(openUI==='case') closeCase();
    lastFocus = event?.currentTarget instanceof HTMLElement ? event.currentTarget : document.activeElement;
    openUI = 'palette';
    palette.hidden = false;
    paletteInput.setAttribute('aria-expanded','true');
    document.body.style.overflow = 'hidden';
    document.querySelector('main').inert = true;
    document.querySelector('header').inert = true;
    paletteInput.value = '';
    selected = 0;
    drawPalette();
    setTimeout(()=>{if(openUI==='palette')paletteInput.focus({preventScroll:true})},0);
  }
  function closePalette() {
    palette.hidden = true;
    paletteInput.setAttribute('aria-expanded','false');
    openUI = null;
    document.body.style.overflow = '';
    document.querySelector('main').inert = false;
    document.querySelector('header').inert = false;
    lastFocus?.focus?.({preventScroll:true});
  }
  function activatePalette(i) { const item=filteredItems[i]; if(!item)return; closePalette(); item.run(); }
  $('#searchTrigger').addEventListener('click',openPalette);
  $('#paletteBackdrop').addEventListener('click',closePalette);
  $('#paletteClose').addEventListener('click',closePalette);
  paletteInput.addEventListener('input',()=>{selected=0;drawPalette()});
  paletteInput.addEventListener('keydown',(event)=>{
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if(event.key==='ArrowDown'){event.preventDefault();selected=(selected+1)%Math.max(1,filteredItems.length);drawPalette()}
    if(event.key==='ArrowUp'){event.preventDefault();selected=(selected+Math.max(1,filteredItems.length)-1)%Math.max(1,filteredItems.length);drawPalette()}
    if(event.key==='Enter'){event.preventDefault();activatePalette(selected)}
  });
  function focusTrap(event, element) {
    const focusables = $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])',element)
      .filter(node=>node.tabIndex>=0 && !node.closest('[hidden],[inert]') && node.getClientRects().length);
    if(!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length-1];
    if(!element.contains(document.activeElement)){
      event.preventDefault();
      first.focus();
    }else if(event.shiftKey && document.activeElement===first){
      event.preventDefault();
      last.focus();
    }else if(!event.shiftKey && document.activeElement===last){
      event.preventDefault();
      first.focus();
    }
  }
  document.addEventListener('keydown',(e)=>{
    if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
    const nativeDialog = e.target.closest?.('dialog');
    if (nativeDialog?.open && nativeDialog !== quickView) return;
    const specialized = e.target.closest?.('#kioGuide,#universe,#dimensions,#prooflab,#journeySticky,.project-xray,.intro,#nameOpening,#signalStage,#timelineRail,canvas');
    const editing = e.target.closest?.('input,textarea,select,[contenteditable],[role="textbox"],[role="combobox"],[role="slider"],[role="spinbutton"]');
    if ((e.metaKey||e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase()==='k') {
      // Owned overlays already coordinate their palette handoff in openPalette.
      const independentDialog = e.target.closest?.('dialog,[role="dialog"]') && !quickView.open && openUI !== 'case';
      if (e.repeat || (openUI !== 'palette' && (editing || specialized || independentDialog))) return;
      e.preventDefault();
      if(openUI==='palette')closePalette();else openPalette();
      return;
    }
    if (specialized && !openUI) return;
    if (quickView.open) {
      if (e.key === 'Escape') { e.preventDefault(); closeQuickView(); }
      else if (e.key === 'Tab') focusTrap(e, quickView);
      return;
    }
    if(e.key==='Escape'){if(openUI==='palette')closePalette();else if(openUI==='case')closeCase();else closeMobile();return}
    if(e.key==='Tab'&&openUI==='palette')focusTrap(e,$('.palette-dialog'));
    else if(e.key==='Tab'&&openUI==='case')focusTrap(e,caseDialog);
  });

  // Mobile menu
  const menuToggle=$('#menuToggle'), mobileMenu=$('#mobileMenu');
  const closeMobile = () => {
    const restoreFocus = mobileMenu.contains(document.activeElement);
    mobileMenu.hidden = true;
    menuToggle.setAttribute('aria-expanded','false');
    menuToggle.setAttribute('aria-label','Open navigation menu');
    if(restoreFocus) menuToggle.focus({preventScroll:true});
  };
  menuToggle.addEventListener('click',()=>{const shouldOpen=mobileMenu.hidden;mobileMenu.hidden=!shouldOpen;menuToggle.setAttribute('aria-expanded',String(shouldOpen));menuToggle.setAttribute('aria-label',shouldOpen?'Close navigation menu':'Open navigation menu')});
  $$('#mobileMenu a').forEach((a)=>a.addEventListener('click',closeMobile));

  // Native modal semantics keep all background controls out of the focus order.
  const quickView = $('#quickView');
  const quickViewScroll = $('.quick-view-scroll', quickView);
  const quickViewTriggers = $$('[data-quick-view]');
  const recordsShortcut = $('#recognitionRecordsShortcut');
  let quickViewReturnFocus = null;
  let quickViewOverflow = '';

  function collectQuickViewLinks() {
    const emailSource = $('.email-link');
    const aboutLinks = $$('.about-actions a').map(node => ({
      href: node.getAttribute('href'),
      label: node.textContent.replace(/\s+/g, ' ').trim()
    }));
    const socialLinks = $$('.footer-social a').map(node => ({
      href: node.getAttribute('href'),
      label: node.textContent.replace(/\s+/g, ' ').trim()
    }));
    const resumeHref = aboutLinks.find(link => /\.pdf(?:$|\?)/i.test(link.href || ''))?.href || 'assets/Dharaksh_Kataria_Resume.pdf';
    return {
      aboutLinks,
      socialLinks,
      resumeHref,
      emailHref: emailSource?.getAttribute('href') || 'mailto:dharaksh2807@gmail.com?subject=Project%20inquiry',
      emailLabel: emailSource?.childNodes[0]?.textContent?.trim() || 'dharaksh2807@gmail.com'
    };
  }

  try {
    if (quickViewScroll && window.PORTFOLIO_QUICK_VIEW?.renderQuickViewBody) {
      quickViewScroll.innerHTML = window.PORTFOLIO_QUICK_VIEW.renderQuickViewBody(
        data,
        window.PORTFOLIO_RENDER,
        collectQuickViewLinks()
      );
    }
    if (quickViewScroll) {
      quickViewScroll.addEventListener('click', event => {
        const filterBtn = event.target.closest('[data-qv-filter]');
        if (filterBtn) {
          const filter = filterBtn.dataset.qvFilter;
          const items = $$('#qvDirectoryList .qv-dir-item', quickViewScroll);
          let shown = 0;
          items.forEach(item => {
            const match = filter === 'all' || item.dataset.qvGroup === filter;
            item.hidden = !match;
            if (match) shown++;
          });
          $$('[data-qv-filter]', quickViewScroll).forEach(btn => {
            const active = btn === filterBtn;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
          });
          const countEl = $('#qvDirCount', quickViewScroll);
          if (countEl) countEl.textContent = `Showing ${shown} of ${items.length} documented records`;
          return;
        }
        const jump = event.target.closest('a[href^="#qvSection"]');
        if (jump) {
          const target = $(jump.getAttribute('href'), quickViewScroll);
          if (target instanceof HTMLDetailsElement) {
            event.preventDefault();
            target.open = true;
            target.scrollIntoView({
              block: 'start',
              behavior: reduceMotion || window.portfolioMotion?.disabled ? 'instant' : 'smooth'
            });
            $('summary', target)?.focus({ preventScroll: true });
          }
        }
      });
    }
    if (recordsShortcut) recordsShortcut.hidden = false;
  } catch {
    document.documentElement.classList.add('content-fallback');
  }

  function openQuickView(event) {
    if (quickView?.open) return;
    if (typeof quickView?.showModal !== 'function') {
      location.href = 'profile.html';
      return;
    }
    if (openUI === 'case') closeCase();
    if (openUI === 'palette') closePalette();
    const trigger = event?.currentTarget || document.activeElement;
    quickViewReturnFocus = mobileMenu.contains(trigger) ? menuToggle : trigger;
    closeMobile();
    // Stop any unfinished smooth navigation at its current position.
    window.scrollTo({left:scrollX, top:scrollY, behavior:'instant'});
    quickViewOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    openUI = 'quick-view';
    document.documentElement.classList.add('quick-view-active');
    document.dispatchEvent(new CustomEvent('portfolio:quick-view', {detail:{open:true}}));
    try {
      quickView.showModal();
    } catch {
      document.documentElement.classList.remove('quick-view-active');
      document.body.style.overflow = quickViewOverflow;
      openUI = null;
      location.href = 'profile.html';
      return;
    }
    quickViewTriggers.forEach(button => button.setAttribute('aria-expanded', 'true'));
    if (trigger?.dataset?.quickViewTarget === 'records') {
      ['qvSectionCredentials', 'qvSectionHackathons', 'qvSectionResearch'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.open = true;
      });
      const recordsHeading = $('#qvRecordsHeading');
      if (recordsHeading) {
        recordsHeading.scrollIntoView({ block: 'start', behavior: 'instant' });
        recordsHeading.focus({ preventScroll: true });
      } else {
        $('#quickViewClose').focus({ preventScroll: true });
      }
    } else {
      $$('.qv-disclosure', quickViewScroll).forEach(el => { el.open = false; });
      if (quickViewScroll) quickViewScroll.scrollTop = 0;
      $('#quickViewClose').focus({preventScroll:true});
    }
  }
  function closeQuickView() {
    if (!quickView.open) return;
    quickView.close();
    finishQuickView();
  }
  function finishQuickView() {
    document.documentElement.classList.remove('quick-view-active');
    document.dispatchEvent(new CustomEvent('portfolio:quick-view', {detail:{open:false}}));
    document.body.style.overflow = quickViewOverflow;
    if (openUI === 'quick-view') openUI = null;
    quickViewTriggers.forEach(button => button.setAttribute('aria-expanded', 'false'));
    quickViewReturnFocus?.focus?.({preventScroll:true});
    quickViewReturnFocus = null;
  }
  quickView.addEventListener('close', () => {
    if (!quickView.open && openUI === 'quick-view') finishQuickView();
  });
  quickView.addEventListener('cancel', event => { event.preventDefault(); closeQuickView(); });
  $('#quickViewClose').addEventListener('click', closeQuickView);
  quickViewTriggers.forEach(button => button.addEventListener('click', openQuickView));
  // Require both ends of a pointer gesture on the backdrop, so a text-selection
  // drag or a touch scroll ending outside the sheet cannot dismiss it.
  let quickViewBackdrop = false;
  quickView.addEventListener('pointerdown', event => { quickViewBackdrop = event.target === quickView; });
  quickView.addEventListener('click', event => {
    if (quickViewBackdrop && event.target === quickView) closeQuickView();
    quickViewBackdrop = false;
  });
  quickView.addEventListener('pointercancel', () => { quickViewBackdrop = false; });

  // Expanded area: one at a time, with actual content toggled.
  $$('.discipline button').forEach((button)=>button.addEventListener('click',()=>{
    const parent=button.closest('.discipline');const wasOpen=parent.classList.contains('is-open');
    $$('.discipline').forEach((d)=>{d.classList.remove('is-open');$('button',d).setAttribute('aria-expanded','false');$('.disc-toggle',d).textContent='+'});
    if(!wasOpen){parent.classList.add('is-open');button.setAttribute('aria-expanded','true');$('.disc-toggle',parent).textContent='−'}
  }));

  // Scroll states, low-cost rAF updates.
  const header=$('#siteHeader'),indicator=$('#scrollIndicator');let ticking=false;
  function renderScroll(){const scroll=Math.max(0,window.scrollY),total=Math.max(1,document.documentElement.scrollHeight-innerHeight);if(indicator)indicator.style.width=`${Math.min(100,scroll/total*100)}%`;header.classList.toggle('scrolled',scroll>40);ticking=false}
  window.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(renderScroll);ticking=true}},{passive:true});renderScroll();
  if('IntersectionObserver' in window){
    const sectionObserver=new IntersectionObserver(entries=>{
      for(const entry of entries)entry.target.classList.toggle('perf-offscreen',!entry.isIntersecting);
    },{threshold:0,rootMargin:'250px 0px'});
    ['#work','#journey','#dimensions','#motion-lab','#capabilities','#recognition','#about','#lab'].forEach(sel=>{
      const sec=$(sel);if(sec)sectionObserver.observe(sec);
    });
  }
  function updateIST(){const clock=$('#liveTime');if(!clock)return;try{clock.textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date())+' IST'}catch{clock.textContent='INDIA / IST'}}
  updateIST();setInterval(updateIST,60000);
  $('#year').textContent=new Date().getFullYear();
  function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove('show'),2300)}
  const emailCopy = $('#copyEmail');
  const copyLabel = document.createElement('span');
  copyLabel.className = 'signature-copy-label';
  const copyText = [...emailCopy.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
  copyText.replaceWith(copyLabel);
  copyLabel.append(copyText);
  const copiedLabel = document.createElement('span');
  copiedLabel.textContent = 'COPIED ✓';
  copiedLabel.setAttribute('aria-hidden', 'true');
  copiedLabel.className = 'signature-copy-result';
  emailCopy.append(copiedLabel);
  let copyTimer = 0;
  let copyPending = false;
  emailCopy.addEventListener('click',async()=>{
    if (copyPending) return;
    copyPending = true;
    clearTimeout(copyTimer);
    emailCopy.classList.remove('signature-copied');
    const email='dharaksh2807@gmail.com';
    const copied = await window.portfolioClipboard?.copy(email) || false;
    copyPending = false;
    if (copied) {
      emailCopy.classList.add('signature-copied');
      copyTimer = setTimeout(() => emailCopy.classList.remove('signature-copied'), 2300);
    }
    toast(copied?'EMAIL ADDRESS COPIED':`COPY FAILED · EMAIL: ${email}`);
  });
})();
