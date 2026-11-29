/* Optional controls over the generated gallery. Original-image links stay native. */
(() => {
  'use strict';
  const mount=document.getElementById('cpCaptures');
  const source=document.getElementById('cp-walkthrough-data');
  if (!mount || !source || mount.dataset.walkthroughEnhanced) return;
  const data=JSON.parse(source.textContent);
  const geometry=window.portfolioImageGeometry;
  const timeline=mount.querySelector('.cp-walkthrough');
  const gallery=mount.querySelector('.cp-gallery');
  const figures=[...gallery.querySelectorAll('.cp-capture')];
  const links=[...timeline.querySelectorAll('[data-walk-step]')];
  const controls=timeline.querySelector('.cp-walk-controls');
  const previous=controls.querySelector('[data-walk-previous]');
  const next=controls.querySelector('[data-walk-next]');
  const progress=controls.querySelector('.cp-walk-progress');
  const summary=timeline.querySelector('summary');
  const viewer=document.querySelector('.cp-lightbox');
  let selected=-1,frame=0,pendingStep=null;
  const annotations=[];

  function update() {
    frame=0;
    for (const state of annotations) {
      const {figure,image,layer,toggle,buttons,status}=state;
      layer.hidden=!state.enabled || figure.hidden;
      if (layer.hidden) continue;
      let visible=0,unsupported=false;
      buttons.forEach(button=>{
        const point=geometry.mapPoint(image,layer,Number(button.dataset.sourceX),Number(button.dataset.sourceY));
        button.hidden=!point?.visible;
        if (!point) unsupported=true;
        if (point?.visible) {
          visible++;
          button.style.left=point.left+'px';button.style.top=point.top+'px';
        }
        if (button.hidden && button===document.activeElement) toggle.focus();
      });
      buttons.forEach(button=>button.tabIndex=button.hidden?-1:0);
      const message=unsupported?'Markers are unavailable for this image geometry. Read the technical annotations below.':`${visible} of ${buttons.length} markers visible. All technical annotations are available below.`;
      if (state.geometryMessage!==message) {status.textContent=message;state.geometryMessage=message;}
    }
  }
  function schedule() {if (!frame) frame=requestAnimationFrame(update);}
  for (const step of data.steps) {
    const figure=document.getElementById(step.captureId);
    const image=figure.querySelector('.cp-gallery-open img');
    const layer=figure.querySelector('.cp-hotspot-layer');
    const toggle=figure.querySelector('.cp-hotspot-toggle');
    if (!image || !layer || !toggle) continue;
    const notes=figure.querySelector('.cp-capture-notes');
    const buttons=[...layer.querySelectorAll('button')];
    const state={figure,image,layer,toggle,buttons,status:figure.querySelector('.cp-hotspot-status'),enabled:false};
    annotations.push(state);
    function select(button) {
      buttons.forEach(point=>point.setAttribute('aria-pressed',String(point===button)));
      notes.open=true;
      notes.querySelectorAll('[data-annotation-note]').forEach((note,index)=>note.classList.toggle('is-selected',index===Number(button.dataset.hotspot)));
      state.status.textContent=step.annotations[Number(button.dataset.hotspot)].label+' selected. Explanation expanded below the screenshot.';
    }
    buttons.forEach(button=>button.addEventListener('click',()=>select(button)));
    layer.addEventListener('keydown',event=>{
      if (event.defaultPrevented || event.isComposing || event.keyCode===229 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const shown=buttons.filter(button=>!button.hidden);
      const index=shown.indexOf(document.activeElement);
      if (index<0) return;
      let target;
      if (event.key==='Home') target=shown[0];
      if (event.key==='End') target=shown[shown.length-1];
      if (['ArrowRight','ArrowDown'].includes(event.key)) target=shown[(index+1)%shown.length];
      if (['ArrowLeft','ArrowUp'].includes(event.key)) target=shown[(index+shown.length-1)%shown.length];
      if (target) {event.preventDefault();select(target);target.focus();}
    });
    toggle.addEventListener('click',()=>{
      state.enabled=!state.enabled;
      state.geometryMessage=null;
      toggle.setAttribute('aria-pressed',String(state.enabled));
      toggle.textContent=state.enabled?'Hide technical hotspots':'Show technical hotspots';
      if (!state.enabled) state.status.textContent='Technical hotspots hidden. Read all annotations below.';
      schedule();
    });
    if (typeof geometry?.mapPoint==='function' && getComputedStyle(layer).position==='absolute') toggle.hidden=false;
    image.addEventListener('load',schedule);image.addEventListener('error',schedule);
  }
  function selectStep(index) {
    if (index<0 || index>=data.steps.length) return;
    selected=index;timeline.open=true;controls.hidden=false;gallery.classList.add('is-walking');
    const target=data.steps[index].captureId;
    const active=document.activeElement;
    figures.forEach(figure=>figure.hidden=figure.id!==target);
    if (figures.some(figure=>figure.hidden && figure.contains(active))) document.getElementById(target).querySelector('.cp-gallery-open').focus();
    links.forEach((link,i)=>{if(i===index)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current');});
    previous.disabled=index===0;next.disabled=index===data.steps.length-1;
    progress.textContent=`Step ${index+1} of ${data.steps.length} · ${data.steps[index].action}`;
    if (document.activeElement===previous && previous.disabled) next.focus();
    if (document.activeElement===next && next.disabled) previous.focus();
    schedule();
  }
  function showAll(restoreFocus=false) {
    selected=-1;figures.forEach(figure=>figure.hidden=false);gallery.classList.remove('is-walking');
    links.forEach(link=>link.removeAttribute('aria-current'));controls.hidden=true;
    if (restoreFocus) summary.focus();
    schedule();
  }
  links.forEach((link,index)=>link.addEventListener('click',event=>{
    if (event.button===0 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) selectStep(index);
  }));
  previous.addEventListener('click',()=>selectStep(selected-1));next.addEventListener('click',()=>selectStep(selected+1));
  controls.querySelector('[data-walk-reset]').addEventListener('click',()=>showAll(true));
  addEventListener('hashchange',()=>{
    if (viewer?.open && !viewer.contains(document.activeElement)) viewer.querySelector('button').focus();
    if (selected<0) return;
    const index=data.steps.findIndex(step=>'#'+step.captureId===location.hash);
    pendingStep=null;
    if (index>=0 && viewer?.open) {pendingStep=index;return;}
    if (index>=0) selectStep(index);else showAll(controls.contains(document.activeElement));
  });
  viewer?.addEventListener('close',()=>{
    const index=pendingStep;pendingStep=null;
    if (index!==null && '#'+data.steps[index].captureId===location.hash) selectStep(index);
  });
  if ('ResizeObserver' in window) {
    const observer=new ResizeObserver(schedule);
    [document.body,mount,...annotations.flatMap(state=>[state.figure,state.image,state.layer])].forEach(node=>observer.observe(node));
  }
  new MutationObserver(records=>{
    if (records.some(record=>annotations.some(state=>record.target===state.image || record.target.contains(state.image)))) schedule();
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','src','srcset','width','height']});
  addEventListener('resize',schedule);
  document.fonts.ready.then(schedule);
  mount.dataset.walkthroughEnhanced='true';
  schedule();
})();
