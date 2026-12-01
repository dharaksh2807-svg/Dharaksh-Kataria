/* Incremental enhancements for the existing V8 case studies.
   Read-only explanations: no fabricated application or benchmark behavior. */
(() => {
  "use strict";
  const main = document.getElementById("cpMain");
  const project = document.body.dataset.caseId;
  if (!main || !project) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const add = (parent, tag, cls, text) => {
    const node = el(tag, cls, text);
    parent.append(node);
    return node;
  };

  // Optional enhancement; original sections and anchor navigation remain intact.
  function chapters() {
    const defs = [
      [".cp-hero", "Overview"],
      [".cp-intro", "Challenge"],
      [".cp-engineering", "Architecture"],
      [".cp-function", "Systems"],
      [".cp-decisions", "Trade-offs"],
      [".cp-media", "Evidence gallery"],
      [".cp-results", "Results"]
    ];
    const sections = defs.map(([query, label]) => {
      const node = main.querySelector(query);
      if (!node) return null;
      if (!node.id) node.id = "cp-chapter-" + query.slice(1);
      return {node, label};
    }).filter(Boolean);
    if (sections.length < 3) return;
    const nav = el("nav", "cp-chapters");
    nav.setAttribute("aria-label", "Case study chapters");
    const inner = add(nav, "div", "cp-chapters-inner");
    const back = add(inner,"a","cp-chapters-back","← BACK TO 3D WORLD");
    back.href="../index.html#universe";
    back.setAttribute("aria-label","Back to 3D World — Engineering Universe");
    add(inner, "span", "cp-chapters-kicker", "READING / " + project.toUpperCase());
    const scroller = add(inner, "div", "cp-chapters-links");
    const links = sections.map(({node,label}, i) => {
      const link = add(scroller, "a", "cp-chapters-link", (i + 1).toString().padStart(2, "0") + "  " + label);
      link.href = "#" + node.id;
      return link;
    });
    const track = add(nav, "div", "cp-chapters-track");
    const progress = add(track, "span", "cp-chapters-progress");
    track.setAttribute("aria-hidden","true");
    // The sticky chapter header uses a backdrop, so keep the fixed track out
    // of its containing block while retaining the existing single indicator.
    document.body.append(track);
    main.querySelector(".cp-hero").insertAdjacentElement("afterend",nav);
    function measureNav() {
      main.style.setProperty('--cp-chapters-height', `${nav.getBoundingClientRect().height}px`);
    }
    measureNav();
    if ('ResizeObserver' in window) new ResizeObserver(measureNav).observe(nav);
    else addEventListener('resize', measureNav);
    let frame = 0;
    function update() {
      frame = 0;
      const y = nav.getBoundingClientRect().height + 24;
      let active = 0;
      sections.forEach((part, index) => {
        if (part.node.getBoundingClientRect().top <= y) active = index;
      });
      links.forEach((link,index) => {
        const on = index === active;
        link.classList.toggle("is-current",on);
        if(on) link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      });
      const scrollMax = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      progress.style.width = Math.min(100, Math.max(0, scrollY / scrollMax * 100)).toFixed(1) + "%";
      const header = document.querySelector('.cp-header');
      const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
      const chapterBox = nav.getBoundingClientRect();
      const chapterBottom = chapterBox.top <= 0 ? chapterBox.bottom : 0;
      track.style.top = `${Math.max(0, headerBottom - 2, chapterBottom - 2)}px`;
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    addEventListener("scroll", schedule, {passive:true});
    addEventListener("resize", schedule);
    addEventListener("pageshow", schedule);
    document.addEventListener("load", schedule, true);
    document.fonts.ready.then(schedule);
    document.fonts.addEventListener('loadingdone', schedule);
    if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
    schedule();
  }

  // Node details describe the documented systems. These are not live topology probes.
  const architectures = {
    srmedu: {
      title: "Explore the study platform architecture",
      summary: "Documented components and their responsibilities. Paths are illustrative; exact production network topology is not asserted.",
      nodes: [
        {id:"ui", name:"Study interface", group:"Client", role:"Subject catalogue, PYQ tools, practice and academic workflows.", connects:["pwa","auth","docs","ai"]},
        {id:"pwa", name:"Offline / PWA layer", group:"Client", role:"Service-worker caching provides an offline-first path for eligible study resources; online tools still require connectivity.", connects:["ui"]},
        {id:"auth", name:"Firebase authentication", group:"Identity", role:"Handles account and sign-in workflows for features that use cloud progress.", connects:["store"]},
        {id:"store", name:"Cloud Firestore", group:"Data", role:"Supports account-linked study progress and synchronization as documented by the project.", connects:["auth"]},
        {id:"docs", name:"Study documents", group:"Content", role:"Cloud document access makes notes and subject resources available through the platform.", connects:["ui"]},
        {id:"ai", name:"AI study assistance", group:"External provider", role:"Subject-aware tutor integrates supported model providers. Provider availability and key handling may vary by feature.", connects:["ui"]}
      ]
    },
    projectmatch: {
      title: "Explore the collaboration architecture",
      summary: "A conceptual dependency map grounded in the documented Next.js, authentication, matching and database stack.",
      nodes: [
        {id:"web", name:"Next.js / React UI", group:"Client", role:"Presents projects, skill profiles, role applications and messaging.", connects:["auth","match","api"]},
        {id:"auth", name:"NextAuth", group:"Identity", role:"Supports authenticated account/session flows for relevant collaboration features.", connects:["api"]},
        {id:"match", name:"Matching logic", group:"Application", role:"Weighted compatibility logic considers documented skill, experience and availability dimensions.", connects:["api"]},
        {id:"api", name:"Server/application routes", group:"Application", role:"Application-side flows coordinate recruitment, messages, AI provider calls and persistence.", connects:["orm","llm"]},
        {id:"orm", name:"Prisma ORM", group:"Data access", role:"Models relational entities for the documented project, recruitment, messaging and reputation features.", connects:["db"]},
        {id:"db", name:"PostgreSQL", group:"Database", role:"The project source documents 28 Prisma model declarations; this is not a claim of 28 deployed services.", connects:["orm"]},
        {id:"llm", name:"AI provider integrations", group:"External", role:"Documented configurable Gemini and Claude assistance. Provider keys and access are subject to project configuration.", connects:["api"]}
      ]
    }
  };
  function architectureExplorer() {
    const data = architectures[project];
    const target = main.querySelector(".cp-architecture-figure");
    if (!data || !target) return;
    const section = el("section", "cp-live-explorer");
    section.setAttribute("aria-label", data.title);
    add(section, "span", "cp-explorer-kicker", "INTERACTIVE / COMPONENT EXPLORER");
    add(section, "h3", "", data.title);
    add(section, "p", "cp-explorer-caption", data.summary);
    const nodes = add(section,"div","cp-explorer-nodes");
    const info = add(section,"div","cp-explorer-inspector");
    info.setAttribute("aria-live","polite");
    const infoType = add(info,"span","cp-explorer-type");
    const infoTitle = add(info,"h4");
    const infoBody = add(info,"p");
    const infoLinks = add(info,"p","cp-explorer-relationships");
    const buttons = data.nodes.map((item,index)=>{
      const b=add(nodes,"button","cp-explorer-node");
      b.type="button"; b.setAttribute("aria-pressed","false");
      add(b,"span","cp-explorer-number",String(index+1).padStart(2,"0"));
      add(b,"strong","",item.name);
      add(b,"small","",item.group);
      b.addEventListener("click",()=>select(item.id));
      return {b,item};
    });
    function select(id) {
      const selected = data.nodes.find(n=>n.id===id);
      if(!selected)return;
      buttons.forEach(({b,item})=>{
        b.setAttribute("aria-pressed",String(item.id===id));
        b.classList.toggle("is-linked",selected.connects.includes(item.id));
      });
      infoType.textContent=selected.group.toUpperCase();
      infoTitle.textContent=selected.name;
      infoBody.textContent=selected.role;
      const links=selected.connects.map(x=>data.nodes.find(n=>n.id===x)?.name).filter(Boolean);
      infoLinks.textContent=links.length ? "Documented relationships: "+links.join(" · ") : "No additional path asserted.";
    }
    select(data.nodes[0].id);
    target.insertAdjacentElement("afterend", section);
  }

  function benchmarkExplorer() {
    if (project !== "kv") return;
    const panel = document.getElementById('cp-research-charts');
    if (!panel) return;
    const modes = panel.querySelector('.cp-benchmark-modes');
    const buttons = [...modes.querySelectorAll('[data-select-chart]')];
    function select(metric) {
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.selectChart === metric)));
      panel.querySelectorAll('[data-chart-metric]').forEach(figure => {
        // Keep both complete data tables and native fragment targets visible.
        figure.querySelector('.tg-scroll').hidden = figure.dataset.chartMetric !== metric;
      });
    }
    buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.selectChart)));
    modes.hidden = false;
    select('retained-kv-memory');
  }

  // Mount real development artifacts only when explicitly supplied and reviewed.
  function processGallery() {
    const items=window.V8_PROCESS_MEDIA?.[project];
    if(!Array.isArray(items)||!items.length)return;
    const target=main.querySelector(".cp-decisions .cp-prose");
    if(!target)return;
    const section=add(target,"section","cp-process");
    add(section,"h3","","Inside the build / documented iterations");
    const gallery=add(section,"div","cp-process-gallery");
    items.filter(item=>item?.approved===true && typeof item.file==="string" && /^[-a-z0-9_/]+\.(webp|png|jpe?g)$/i.test(item.file) && typeof item.caption==="string").forEach(item=>{
      const figure=add(gallery,"figure","cp-process-item");
      const pic=add(figure,"img");
      pic.loading="lazy";pic.decoding="async";pic.src="../assets/media/"+item.file;
      pic.alt=item.alt||item.caption;
      add(figure,"figcaption","",item.caption);
    });
    if(!gallery.children.length)section.remove();
  }
  function sectionLinks() {
    if (!window.portfolioClipboard) return;
    const status = el('p', 'cp-section-link-status');
    status.setAttribute('role', 'status');
    let copying = false;
    main.querySelectorAll('[data-section-link]').forEach(tools => {
      const copy = add(tools, 'button', 'cp-copy-section', 'Copy link');
      copy.type = 'button';
      copy.setAttribute('aria-label', `Copy link to ${tools.dataset.sectionLabel} section`);
      copy.addEventListener('click', async () => {
        if (copying) return;
        copying = true;
        const url = new URL(location.href);
        url.hash = tools.dataset.sectionLink;
        const copied = await window.portfolioClipboard.copy(url.href);
        copying = false;
        tools.after(status);
        status.replaceChildren();
        if (copied) status.textContent = 'Section link copied.';
        else {
          status.append('Copy failed. Use the section link menu or copy this URL manually: ');
          const manual = add(status, 'a', '', url.href);
          manual.href = url.href;
        }
      });
    });
  }

  // Resolve the new bottom-of-page entry after existing entrance transitions.
  // User input always takes priority over this one-time alignment.
  function relatedEntry() {
    if (location.hash !== '#cp-related-projects') return;
    const target = document.getElementById('cp-related-projects');
    if (!target) return;
    let interrupted = false;
    const interrupt = () => { interrupted = true; };
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    inputs.forEach(type => addEventListener(type, interrupt, {passive:true,once:true}));
    addEventListener('load', async () => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      const finite = (document.getAnimations?.() || []).filter(animation => Number.isFinite(animation.effect?.getTiming().iterations));
      await Promise.allSettled(finite.map(animation => animation.finished));
      inputs.forEach(type => removeEventListener(type, interrupt));
      if (!interrupted && location.hash === '#cp-related-projects' && !document.hidden) {
        target.scrollIntoView({behavior:'instant',block:'start'});
      }
    }, {once:true});
  }

  // Finite native animations share the portfolio preference and the existing media dialog.
  function technicalMotion() {
    if (!window.portfolioMotion || !Element.prototype.animate || !window.IntersectionObserver) return;
    const printing = matchMedia('print');
    const blockedOverlay = () => !!document.querySelector('dialog[open],[role="dialog"]:not([hidden])');
    const states = [...main.querySelectorAll('.tg-blueprint')].map(svg => {
      const figure=svg.closest('figure'), controls=figure.querySelector('.tg-motion-controls');
      const state={svg,controls,visible:false,entered:false,assembly:[],flow:[],signals:[],requested:false};
      state.replay=controls.querySelector('[data-assembly-replay]');
      state.toggle=controls.querySelector('[data-flow-toggle]');
      state.flowReplay=controls.querySelector('[data-flow-replay]');
      state.status=controls.querySelector('.tg-motion-status');
      return state;
    });
    const markers=[...main.querySelectorAll('.cp-rail,.cp-media-head > span:first-child')].map(node=>({node,visible:false,entered:false,animation:null}));
    const disabled = () => window.portfolioMotion.disabled || printing.matches;
    const available = state => state.visible && !document.hidden && !blockedOverlay() && !disabled();
    function clearFlow(state) {
      const animations=state.flow;state.flow=[];state.requested=false;
      animations.forEach(animation=>animation.cancel());
      state.signals.forEach(signal=>signal.remove());state.signals=[];
    }
    function clearAssembly(state) {
      const animations=state.assembly;state.assembly=[];
      animations.forEach(animation=>animation.cancel());
    }
    function assembly(state) {
      clearAssembly(state);clearFlow(state);
      const nodes=[...state.svg.querySelectorAll('[data-node-id]')];
      const paths=[...state.svg.querySelectorAll('[data-flow-from]')];
      const stages=Math.max(...nodes.map(node=>Number(node.dataset.assemblyStage)))+1;
      const duration=1000, part=duration/stages;
      nodes.forEach(node=>state.assembly.push(node.animate([
        {opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}
      ],{duration:part,delay:Number(node.dataset.assemblyStage)*part,fill:'backwards',easing:'ease-out'})));
      paths.forEach(path=>{
        const length=path.getTotalLength();
        state.assembly.push(path.animate([
          {strokeDasharray:String(length),strokeDashoffset:String(length),opacity:0},
          {strokeDasharray:String(length),strokeDashoffset:'0',opacity:1}
        ],{duration:part,delay:Math.max(0,Number(path.dataset.assemblyStage)-.5)*part,fill:'backwards',easing:'ease-out'}));
      });
      state.status.textContent='Assembling documented components. Separate validation remains a distinct group.';
      const current=state.assembly;
      Promise.all(current.map(animation=>animation.finished)).then(()=>{
        if(state.assembly!==current)return;
        clearAssembly(state);state.status.textContent='Diagram assembly complete.';reconcile();
      }).catch(()=>{});
      reconcile();
    }
    function flow(state) {
      clearFlow(state);
      const paths=[...state.svg.querySelectorAll('[data-flow-from]')];
      state.requested=true;
      paths.forEach(path=>{
        const signal=document.createElementNS('http://www.w3.org/2000/svg','circle');
        signal.setAttribute('r','6');signal.setAttribute('aria-hidden','true');signal.classList.add('tg-flow-signal');
        signal.style.offsetPath=`path("${path.getAttribute('d')}")`;
        state.svg.append(signal);state.signals.push(signal);
        state.flow.push(signal.animate([
          {offsetDistance:'0%',opacity:0},{offsetDistance:'5%',opacity:1,offset:.05},
          {offsetDistance:'95%',opacity:1,offset:.95},{offsetDistance:'100%',opacity:0}
        ],{duration:1600,delay:Math.max(0,Number(path.dataset.assemblyStage)-1)*500,fill:'both',easing:'linear'}));
      });
      const current=state.flow;
      Promise.all(current.map(animation=>animation.finished)).then(()=>{
        if(state.flow!==current)return;
        clearFlow(state);state.status.textContent='Explanatory flow finished. Replay is available.';reconcile();
      }).catch(()=>{});
      reconcile();
    }
    function reconcile() {
      for(const state of states) {
        if(disabled()) {clearAssembly(state);clearFlow(state);}
        const active=available(state);
        if(state.visible && !state.entered && !document.hidden && !blockedOverlay()) {
          state.entered=true;
          if(!disabled()) {assembly(state);continue;}
        }
        for(const animation of state.assembly) active?animation.play():animation.pause();
        for(const animation of state.flow) active&&state.requested?animation.play():animation.pause();
        const wasDisabled=state.replay.disabled;
        state.replay.disabled=disabled();
        if(wasDisabled && !state.replay.disabled && !state.assembly.length && !state.flow.length) state.status.textContent='Motion available. Replay controls are ready.';
        state.toggle.disabled=disabled() || state.assembly.length>0;
        state.flowReplay.disabled=state.toggle.disabled;
        state.toggle.textContent=state.flow.length ? state.requested?'Pause explanatory flow':'Resume explanatory flow' : 'Play explanatory flow';
        if(disabled())state.status.textContent='Motion disabled. The complete diagram and text remain available.';
      }
      for(const marker of markers) {
        if(disabled()) {marker.animation?.cancel();marker.animation=null;}
        if(marker.visible && !marker.entered && !document.hidden && !blockedOverlay()) {
          marker.entered=true;
          if(!disabled()) {
            const animation=marker.node.animate([{opacity:.2,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:450,easing:'ease-out'});
            marker.animation=animation;
            animation.finished.then(()=>{if(marker.animation===animation)marker.animation=null;}).catch(()=>{});
          }
        }
        if(marker.animation) marker.visible&&!document.hidden&&!blockedOverlay()?marker.animation.play():marker.animation.pause();
      }
    }
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) {
        const state=states.find(state=>state.svg===entry.target) || markers.find(marker=>marker.node===entry.target);
        state.visible=entry.isIntersecting;
      }
      reconcile();
    },{threshold:0});
    for(const state of states) {
      state.replay.addEventListener('click',()=>{if(available(state))assembly(state);});
      state.toggle.addEventListener('click',()=>{
        if(!state.flow.length)flow(state);
        else {state.requested=!state.requested;state.status.textContent=state.requested?'Explanatory flow resumed.':'Explanatory flow paused.';reconcile();}
      });
      state.flowReplay.addEventListener('click',()=>flow(state));
      const supportsFlow=CSS.supports('offset-path','path("M0 0L1 1")');
      state.toggle.hidden=state.flowReplay.hidden=!supportsFlow;
      state.controls.hidden=false;
      observer.observe(state.svg);
    }
    markers.forEach(marker=>observer.observe(marker.node));
    document.addEventListener('portfolio:motion',reconcile);
    document.addEventListener('visibilitychange',reconcile);
    printing.addEventListener('change',reconcile);
    const finish = () => {
      states.forEach(state=>{clearAssembly(state);clearFlow(state);});
      markers.forEach(marker=>{marker.animation?.cancel();marker.animation=null;});
    };
    addEventListener('beforeprint',finish);
    addEventListener('pagehide',finish);
    addEventListener('pageshow',reconcile);
    new MutationObserver(reconcile).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['class','hidden','open']});
    reconcile();
  }

  chapters();
  architectureExplorer();
  benchmarkExplorer();
  processGallery();
  sectionLinks();
  relatedEntry();
  if(window.portfolioMotion) technicalMotion();
  else document.addEventListener('DOMContentLoaded',technicalMotion,{once:true});
})();
