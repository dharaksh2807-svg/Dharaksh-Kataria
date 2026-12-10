/* Two coordinated orbits over the site's canonical credential and participation cards. */
(() => {
  'use strict';
  const section = document.getElementById('recognition');
  if (!section || !window.ResizeObserver || !window.IntersectionObserver) return;
  const groups = [
    {id: 'credentialGrid', selector: '.credential-card', direction: 1},
    {id: 'challengeGrid', selector: '.challenge-card', direction: -1}
  ].map(group => {
    const stage = document.getElementById(group.id);
    return {...group, stage, cards: [...stage.querySelectorAll(group.selector)], visible: false};
  }).filter(group => group.cards.length);
  const cards = groups.flatMap(group => group.cards);
  if (!cards.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const printing = matchMedia('print');
  const mouseHover = matchMedia('(hover: hover)');
  const disabled = () => reduced.matches || printing.matches || window.portfolioMotion?.disabled || document.documentElement.classList.contains('motion-off');
  const mod = (value, size) => ((value % size) + size) % size;
  let phase = 0;
  let last = 0;
  let frame = 0;
  let playing = true;
  let listView = false;

  const controls = document.createElement('div');
  controls.className = 'recognition-motion-controls';
  controls.innerHTML = '<span>LEARNING IN MOTION <span aria-hidden="true">↻ &nbsp; ↺</span></span><div><button type="button" aria-pressed="false">Pause motion</button><button type="button" aria-pressed="false">List view</button></div>';
  const [play, list] = controls.querySelectorAll('button');
  groups[0].stage.before(controls);

  function inspecting() {
    return cards.some(card => (mouseHover.matches && card.matches(':hover')) || card.contains(document.activeElement));
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }
  function schedule() {
    if (frame || disabled() || listView || !playing || document.hidden || inspecting() || !groups.some(group => group.visible)) return;
    frame = requestAnimationFrame(tick);
  }
  function render(group) {
    const {stage, cards, direction} = group;
    const width = stage.clientWidth;
    const radiusX = Math.max(12, (width - cards[0].offsetWidth) / 2 - 24);
    const radiusY = width < 540 ? 60 : 100;
    const slots = Math.min(cards.length, 5);
    cards.forEach((card, index) => {
      const offset = mod(index + direction * phase + cards.length / 2, cards.length) - cards.length / 2;
      const angle = offset * Math.PI * 2 / slots;
      const depth = (Math.cos(angle) + 1) / 2;
      const fade = cards.length > 5 ? Math.max(0, Math.min(1, (2.5 - Math.abs(offset)) / .35)) : 1;
      const inspected = card.matches(':hover') || card.contains(document.activeElement);
      // A soft center emphasis grows and recedes with the orbit, without a hold.
      const centerZoom = .20 * Math.exp(-8 * offset * offset);
      const scale = .78 + depth * .22 + centerZoom;
      card.style.setProperty('--recognition-transform', `translate(${(Math.sin(angle) * radiusX).toFixed(2)}px,${(-Math.cos(angle) * radiusY).toFixed(2)}px) scale(${scale.toFixed(4)})`);
      card.style.setProperty('--recognition-opacity', String(inspected ? 1 : fade));
      card.style.setProperty('--recognition-order', String(inspected ? 100 : Math.round(10 + depth * 50)));
      card.style.setProperty('--recognition-visibility', fade === 0 ? 'hidden' : 'visible');
      card.classList.toggle('is-recognition-front', depth > .6 || inspected);
    });
  }
  function tick(now) {
    frame = 0;
    if (inspecting()) { stop(); return; }
    const elapsed = last ? Math.min(now - last, 50) : 0;
    last = now;
    // Six seconds between records, with one shared clock and opposite signs.
    phase += elapsed / 6000;
    groups.filter(group => group.visible).forEach(render);
    schedule();
  }
  function synchronize() {
    stop();
    const staticView = disabled() || listView;
    groups.forEach(group => {
      group.stage.classList.toggle('is-recognition-orbit', !staticView);
      group.stage.dataset.orbitDirection = group.direction === 1 ? 'clockwise' : 'anticlockwise';
      group.stage.setAttribute('role', 'group');
      group.stage.setAttribute('aria-label', group.direction === 1 ? 'Credentials, clockwise orbit' : 'Participation, anticlockwise orbit');
      group.cards.forEach(card => { card.tabIndex = 0; });
      if (!staticView) render(group);
    });
    play.disabled = disabled() || listView;
    play.textContent = playing ? 'Pause motion' : 'Play motion';
    play.setAttribute('aria-pressed', String(!playing));
    list.textContent = listView ? 'Motion view' : 'List view';
    list.setAttribute('aria-pressed', String(listView));
    schedule();
  }
  play.addEventListener('click', () => { playing = !playing; synchronize(); });
  list.addEventListener('click', () => { listView = !listView; synchronize(); });
  cards.forEach(card => {
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || disabled() || listView) return;
      stop();
      // Freeze the orbit in place. Inspection styling never changes its geometry.
    });
    card.addEventListener('pointerleave', () => schedule());
    card.addEventListener('focusin', () => { stop(); });
    card.addEventListener('focusout', () => queueMicrotask(schedule));
  });
  groups.forEach(group => {
    let swipe = null;
    group.stage.addEventListener('pointerdown', event => {
      if (disabled() || listView || event.pointerType === 'mouse' || event.target.closest('a,button')) return;
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, startPhase: phase, active: false };
    });
    group.stage.addEventListener('pointermove', event => {
      if (!swipe || swipe.id !== event.pointerId) return;
      const dx = event.clientX - swipe.x;
      const dy = event.clientY - swipe.y;
      if (!swipe.active) {
        if (Math.abs(dy) > Math.abs(dx) * 1.1 && Math.abs(dy) > 8) { swipe = null; return; }
        if (Math.abs(dx) < 8) return;
        swipe.active = true;
        stop();
      }
      phase = swipe.startPhase - group.direction * (dx / Math.max(140, group.stage.clientWidth * 0.5));
      groups.filter(g => g.visible).forEach(render);
    }, { passive: true });
    const endSwipe = event => {
      if (!swipe || swipe.id !== event.pointerId) return;
      const wasActive = swipe.active;
      swipe = null;
      if (wasActive) schedule();
    };
    group.stage.addEventListener('pointerup', endSwipe);
    group.stage.addEventListener('pointercancel', endSwipe);
    group.cards.forEach((card, index) => {
      card.addEventListener('click', event => {
        if (disabled() || listView || event.target.closest('a,button')) return;
        if (!card.classList.contains('is-recognition-front')) {
          stop();
          phase = mod(-group.direction * index, group.cards.length);
          groups.filter(g => g.visible).forEach(render);
          schedule();
        }
      });
    });
    new ResizeObserver(() => { if (!disabled() && !listView) render(group); }).observe(group.stage);
    new IntersectionObserver(([entry]) => {
      group.visible = entry.isIntersecting;
      if (!groups.some(group => group.visible)) stop();
      else schedule();
    }, {threshold: .01}).observe(group.stage);
  });
  document.addEventListener('visibilitychange', () => { stop(); schedule(); });
  document.addEventListener('portfolio:motion', () => queueMicrotask(synchronize));
  reduced.addEventListener('change', synchronize);
  printing.addEventListener('change', synchronize);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', synchronize);
  synchronize();
})();
