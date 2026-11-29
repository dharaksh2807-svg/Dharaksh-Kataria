/* Optional native PDF preview, device-local reading positions and print preparation. */
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const catalog = window.PORTFOLIO_READING;
  if (!catalog || catalog.schemaVersion !== 1) return;
  const documents = new Map(catalog.documents.map(record => [record.id, record]));
  const current = catalog.documents.find(record => new URL(record.route, base).href === location.origin + location.pathname);
  const preference = 'dk-reading-enabled';
  const prefix = 'dk-reading-v1:';
  const limit = 8;
  const manager = document.querySelector('[data-reading-history]');
  const checkbox = manager?.querySelector('[data-reading-opt-in]');
  let storageFailed = false;
  let timer;
  let lastPosition = '';
  let printState = null;

  function message(text) {
    const status = manager?.querySelector('[data-reading-status]');
    if (status) status.textContent = text;
  }
  function storageFailure() {
    storageFailed = true;
    clearTimeout(timer);
    timer = null;
    if (checkbox) { checkbox.checked = false; checkbox.disabled = true; }
    message('Local storage is unavailable. Reading positions cannot be saved here. Project links remain available.');
  }
  function enabled() {
    try { return !storageFailed && localStorage.getItem(preference) === 'true'; }
    catch { storageFailure(); return false; }
  }
  function records() {
    const saved = [];
    const keys = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (key?.startsWith(prefix)) keys.push(key);
    }
    for (const key of keys) {
      let value;
      try { value = JSON.parse(localStorage.getItem(key)); } catch { /* Discard malformed owned records. */ }
      const record = documents.get(value?.id);
      if (!record || Object.keys(value).sort().join(',') !== 'id,progress,section,updatedAt' || key !== prefix + encodeURIComponent(record.id) || !Number.isFinite(value.progress) || value.progress < 0 || value.progress > 100 || !Number.isInteger(value.updatedAt) || value.updatedAt <= 0 || value.updatedAt > Date.now() + 300000) {
        localStorage.removeItem(key);
        continue;
      }
      const section = record.sections.find(section => section.id === value.section);
      saved.push({id:record.id, section:section?.id || record.sections[0].id, progress:section ? value.progress : 0, updatedAt:value.updatedAt});
    }
    saved.sort((a,b) => b.updatedAt-a.updatedAt || a.id.localeCompare(b.id));
    for (const value of saved.slice(limit)) localStorage.removeItem(prefix + encodeURIComponent(value.id));
    return saved.slice(0, limit);
  }
  function removeAll() {
    const keys = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (key?.startsWith(prefix)) keys.push(key);
    }
    keys.forEach(key => localStorage.removeItem(key));
  }
  function refresh() {
    if (!manager) return;
    const list = manager.querySelector('[data-reading-list]');
    list.replaceChildren();
    const active = enabled();
    checkbox.checked = active;
    try {
      const saved = active ? records() : [];
      for (const value of saved) {
        const record = documents.get(value.id);
        const section = record.sections.find(section => section.id === value.section);
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = new URL(record.route + '#' + encodeURIComponent(section.id), base).href;
        link.textContent = record.title + ' — ' + section.label;
        const detail = document.createElement('p');
        detail.textContent = Math.round(value.progress) + '% read · ' + new Date(value.updatedAt).toLocaleDateString();
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'Remove';
        remove.setAttribute('aria-label', 'Remove ' + record.title + ' from reading history');
        remove.addEventListener('click', () => {
          try {
            localStorage.removeItem(prefix + encodeURIComponent(value.id));
            refresh();
            checkbox.focus();
            message('Saved position removed.');
          } catch { storageFailure(); }
        });
        item.append(link, detail, remove);
        list.append(item);
      }
      manager.querySelector('[data-reading-clear]').disabled = !saved.length;
      if (!storageFailed) message(active ? saved.length ? saved.length + ' saved reading positions.' : 'History is enabled. Open a case study or published article to begin.' : 'History is off. No reading positions are recorded.');
    } catch { storageFailure(); }
  }
  if (manager) {
    manager.hidden = false;
    refresh();
    addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    checkbox.addEventListener('change', () => {
      try {
        localStorage.setItem(preference, String(checkbox.checked));
        if (!checkbox.checked) removeAll();
        refresh();
      } catch { storageFailure(); }
    });
    manager.querySelector('[data-reading-clear]').addEventListener('click', () => {
      try { removeAll(); refresh(); message('Saved reading positions cleared.'); }
      catch { storageFailure(); }
    });
  }
  function savePosition(allowHidden = false) {
    timer = null;
    if (!current || printState || (!allowHidden && document.visibilityState === 'hidden') || !enabled()) return;
    const header = document.querySelector('.cp-chapters');
    const threshold = Math.max(100, header?.getBoundingClientRect().bottom || 0) + 24;
    const section = current.sections.filter(section => document.getElementById(section.id)?.getBoundingClientRect().top <= threshold).at(-1) || current.sections[0];
    const progressBar = document.querySelector('.cp-chapters-progress');
    const height = document.documentElement.scrollHeight - innerHeight;
    const progress = Math.round(Math.min(100, Math.max(0, progressBar ? parseFloat(progressBar.style.width) || 0 : height > 0 ? scrollY / height * 100 : 100)) * 10) / 10;
    const position = section.id + ':' + progress;
    if (position === lastPosition) return;
    try {
      localStorage.setItem(prefix + encodeURIComponent(current.id), JSON.stringify({id:current.id, section:section.id, progress, updatedAt:Date.now()}));
      records();
      lastPosition = position;
    } catch { storageFailure(); }
  }
  function schedule() {
    if (!current || printState || !enabled()) return;
    clearTimeout(timer);
    timer = setTimeout(savePosition, 1000);
  }
  if (current) {
    addEventListener('scroll', schedule, {passive:true});
    addEventListener('resize', schedule, {passive:true});
    addEventListener('pageshow', () => { lastPosition = ''; schedule(); });
    schedule();
    addEventListener('pagehide', () => {
      if (timer) { clearTimeout(timer); savePosition(true); }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && timer) { clearTimeout(timer); savePosition(true); }
    });
  }
  addEventListener('storage', event => {
    if (event.key === preference || event.key?.startsWith(prefix) || event.key === null) {
      clearTimeout(timer);
      timer = null;
      lastPosition = '';
      refresh();
    }
  });

  // Native details are expanded only for printing, then restored to their reading state.
  function beforePrint() {
    if (printState || (!document.body.dataset.caseId && !document.querySelector('.journal-article'))) return;
    clearTimeout(timer);
    timer = null;
    printState = [...document.querySelectorAll('details')].map(node => ({node, open:node.open}));
    printState.forEach(({node}) => { node.open = true; });
  }
  function afterPrint() {
    if (!printState) return;
    printState.forEach(({node,open}) => { node.open = open; });
    printState = null;
  }
  addEventListener('beforeprint', beforePrint);
  addEventListener('afterprint', afterPrint);
  matchMedia('print').addEventListener('change', event => event.matches ? beforePrint() : afterPrint());
  document.querySelectorAll('[data-print-document]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => window.print());
  });

  const resume = new URL(catalog.resume, base);
  let dialog;
  let opener;
  function closePreview() {
    dialog.querySelector('.resume-embed').replaceChildren();
    document.body.classList.remove('reading-preview-open');
    opener?.focus({preventScroll:true});
  }
  function createPreview() {
    const node = document.createElement('dialog');
    node.className = 'resume-dialog';
    node.setAttribute('aria-labelledby', 'resumePreviewTitle');
    node.innerHTML = '<div class="resume-dialog-actions"><h2 id="resumePreviewTitle">Résumé preview</h2><a data-resume-original target="_blank" rel="noopener">Open original PDF ↗</a><a data-resume-download download>Download PDF</a><button type="button" data-resume-close autofocus>Close</button></div><p class="resume-fallback">The original PDF can always be opened or downloaded directly. Embedded viewing depends on this browser.</p><button type="button" data-resume-load>Load browser PDF preview</button><p data-resume-support role="status"></p><div class="resume-embed"></div>';
    node.querySelector('[data-resume-original]').href = resume.href;
    node.querySelector('[data-resume-download]').href = resume.href;
    node.querySelector('[data-resume-close]').addEventListener('click', () => node.close());
    node.addEventListener('close', closePreview);
    node.querySelector('[data-resume-load]').addEventListener('click', () => {
      const object = document.createElement('object');
      object.type = 'application/pdf';
      object.data = resume.href;
      object.setAttribute('aria-label', 'Owner-approved résumé PDF');
      object.tabIndex = -1;
      const link = document.createElement('a');
      link.href = resume.href;
      link.textContent = 'Open original résumé PDF';
      object.append(link);
      node.querySelector('.resume-embed').replaceChildren(object);
      node.querySelector('[data-resume-support]').textContent = 'If the preview does not appear, use Open original PDF or Download PDF above.';
      node.querySelector('[data-resume-load]').hidden = true;
      node.querySelector('[data-resume-close]').focus({preventScroll:true});
    });
    document.body.append(node);
    return node;
  }
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-resume-preview]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
    dialog ||= createPreview();
    opener = link;
    const inline = navigator.pdfViewerEnabled === true && innerWidth > 640 && !matchMedia('(pointer:coarse)').matches;
    dialog.querySelector('[data-resume-load]').hidden = !inline;
    dialog.querySelector('[data-resume-support]').textContent = inline ? 'Load the optional browser preview, or use the original PDF immediately.' : 'Direct PDF access is available above. This device uses the original PDF for viewing.';
    try {
      dialog.showModal();
      event.preventDefault();
      document.body.classList.add('reading-preview-open');
    } catch { /* Preserve the original link if native dialog opening is unavailable. */ }
  });
})();
