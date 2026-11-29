/* Enhance the generated directory in place; native project links remain intact. */
(() => {
  'use strict';
  const form=document.getElementById('project-filters');
  if (!form) return;
  const fields=['q','tech','domain','status','evidence','capability'];
  const cards=[...document.querySelectorAll('.directory-card')].map(node=>({
    node,search:node.dataset.search,status:node.dataset.status,
    tech:JSON.parse(node.dataset.tech),domain:JSON.parse(node.dataset.domain),
    evidence:JSON.parse(node.dataset.evidence),capability:JSON.parse(node.dataset.capability)
  }));
  const count=document.getElementById('directoryCount');
  const empty=document.getElementById('directoryEmpty');
  const filterDetails=document.getElementById('directoryFilterDetails');
  filterDetails.open=matchMedia('(min-width:701px)').matches;
  let composing=false;
  function state() { return Object.fromEntries(fields.map(name=>[name,form.elements.namedItem(name).value.trim()])); }
  function render() {
    const selected=state();
    const active=fields.filter(name=>name!=='q' && selected[name]).length;
    document.getElementById('directoryFilterState').textContent=active ? ` (${active} active)` : '';
    const words=selected.q.toLowerCase().split(/\s+/).filter(Boolean);
    let visible=0;
    for (const card of cards) {
      const show=words.every(word=>card.search.includes(word)) &&
        ['tech','domain','evidence','capability'].every(name=>!selected[name] || card[name].includes(selected[name])) &&
        (!selected.status || card.status===selected.status);
      card.node.hidden=!show;
      if (show) visible++;
    }
    count.textContent=`${visible} of ${cards.length} project records`;
    empty.hidden=visible!==0;
  }
  function apply(historyMode, hash='project-results') {
    render();
    const selected=state();
    const url=new URL(location.href);
    for (const name of fields) {
      if (selected[name]) url.searchParams.set(name,selected[name]);
      else url.searchParams.delete(name);
    }
    url.hash=hash;
    if (url.href!==location.href) history[historyMode==='push'?'pushState':'replaceState'](null,'',url);
  }
  function readURL() {
    const params=new URLSearchParams(location.search);
    for (const name of fields) {
      const input=form.elements.namedItem(name);
      const value=params.get(name) || '';
      if (input.tagName==='SELECT' && value && ![...input.options].some(option=>option.value===value)) {
        // Preserve unknown shared filters as an honest empty result.
        input.add(new Option(`Unavailable — ${value}`,value));
      }
      input.value=value;
    }
    if (fields.some(name=>name!=='q' && form.elements.namedItem(name).value)) filterDetails.open=true;
    render();
  }
  const search=form.elements.namedItem('q');
  search.addEventListener('compositionstart',()=>{composing=true;});
  search.addEventListener('compositionend',()=>{composing=false;apply('replace');});
  search.addEventListener('input',event=>{if (!composing && !event.isComposing) apply('replace');});
  form.addEventListener('change',event=>{if(event.target.tagName==='SELECT') apply('push');});
  form.addEventListener('submit',event=>{event.preventDefault();if(!composing)apply('push');});
  document.querySelectorAll('[data-clear-filters]').forEach(control=>control.addEventListener('click',event=>{
    if (event.button!==0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const restore=empty.contains(document.activeElement);
    for (const name of fields) form.elements.namedItem(name).value='';
    apply('push','');
    if (restore) search.focus();
  }));
  document.querySelectorAll('[data-capability-filter]').forEach(link=>link.addEventListener('click',event=>{
    if (event.button!==0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    for (const name of fields) form.elements.namedItem(name).value='';
    form.elements.namedItem('capability').value=link.dataset.capabilityFilter;
    apply('push');
    const results=document.getElementById('project-results');
    results.scrollIntoView();
    results.focus({preventScroll:true});
  }));
  addEventListener('popstate',readURL);
  readURL();
  document.querySelectorAll('[data-capability-filter]').forEach(link=>{link.hidden=false;});
  form.hidden=false;
  document.documentElement.classList.add('directory-enhanced');
})();
