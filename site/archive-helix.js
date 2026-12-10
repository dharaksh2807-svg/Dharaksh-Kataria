/* Concept 09 — Helix Ascent from Portfolio_25_3D_Timeline_Demos.html. */
(() => {
  'use strict';
  const section = document.getElementById('archive');
  const rail = document.getElementById('archiveList');
  if (!section || !rail || section.dataset.archiveHelixReady) return;
  const cards = [...rail.querySelectorAll('.archive-card')];
  if (!cards.length || !window.ResizeObserver) return;
  section.dataset.archiveHelixReady = 'true';
  const originalStyles = cards.map(card => card.getAttribute('style'));
  const viewSwitch = document.createElement('div');
  viewSwitch.className = 'archive-view-switch';
  viewSwitch.innerHTML = '<button type="button" id="archiveListView" class="archive-view-toggle" aria-controls="archiveList" aria-pressed="false">List View</button><span class="archive-helix-hint">DRAG TO EXPLORE THE SUPPORTING WORK</span>';
  const toggle = viewSwitch.querySelector('button');
  const controls = document.createElement('div');
  controls.className = 'archive-helix-controls';
  controls.hidden = true;
  controls.innerHTML = '<div class="archive-helix-progress"><span id="archivePosition">01 / 06</span><span class="archive-helix-bar" aria-hidden="true"><span id="archiveProgress"></span></span></div><div class="archive-helix-buttons"><button type="button" id="archivePlay" class="archive-helix-play" aria-pressed="true">Pause</button><button type="button" id="archivePrev" aria-label="Previous supporting project">←</button><button type="button" id="archiveNext" aria-label="Next supporting project">→</button></div>';
  const play = controls.querySelector('#archivePlay');
  const previous = controls.querySelector('#archivePrev');
  const next = controls.querySelector('#archiveNext');
  const position = controls.querySelector('#archivePosition');
  const progress = controls.querySelector('#archiveProgress');
  const status = document.createElement('p');
  status.className = 'archive-helix-status';
  status.setAttribute('role', 'status');
  const empty = document.createElement('p');
  empty.className = 'archive-helix-empty';
  empty.textContent = 'No supporting projects match your search.';
  empty.hidden = true;
  rail.before(viewSwitch);
  rail.after(controls, status, empty);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const printing = matchMedia('print');
  const count = cards.length;
  const autoplayStepDuration = 1500;
  const transitionDuration = 1200;
  const mod = (value, divisor) => ((value % divisor) + divisor) % divisor;
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  const disabled = () => reduced.matches || printing.matches || window.portfolioMotion?.disabled
    || document.documentElement.classList.contains('motion-off')
    || !document.documentElement.classList.contains('content-enhanced')
    || document.documentElement.classList.contains('content-fallback');
  let indices = cards.map((card, index) => index).filter(index => !cards[index].hidden);
  let listRequested = false;
  let enhanced = false;
  let visible = false;
  let playing = true;
  let hovering = false;
  let dragging = null;
  let phase = 0;
  let active = null;
  let transition = null;
  let frame = 0;
  let lastTime = 0;
  let width = rail.clientWidth;
  let suppressClick = false;

  const track = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  track.setAttribute('viewBox', '0 0 1000 470');
  track.setAttribute('aria-hidden', 'true');
  track.classList.add('archive-helix-track');
  track.innerHTML = '<path d="M500 35C850 50 850 130 500 145S150 225 500 240S850 320 500 335S150 415 500 430"/>';

  function updateControls() {
    const index = mod(Math.round(phase), count);
    const current = indices.indexOf(index) + 1;
    position.textContent = `${String(current).padStart(2, '0')} / ${String(indices.length).padStart(2, '0')}`;
    progress.style.transform = `scaleX(${indices.length ? current / indices.length : 0})`;
    controls.hidden = !enhanced || !indices.length;
    empty.hidden = indices.length > 0;
    rail.classList.toggle('is-archive-empty', indices.length === 0);
    play.textContent = playing ? 'Pause' : 'Play';
    play.setAttribute('aria-pressed', String(playing));
    play.setAttribute('aria-label', playing ? 'Pause archive autoplay' : 'Play archive automatically');
    play.disabled = previous.disabled = next.disabled = indices.length < 2;
    toggle.disabled = disabled();
    toggle.title = enhanced ? 'Show the original archive list' : 'Return to the helix';
    toggle.setAttribute('aria-pressed', String(!enhanced));
    if (toggle.disabled) toggle.title = 'Static list. Motion is disabled.';
  }

  function setActive(index) {
    if (active === index) return;
    if (cards.some((card, i) => i !== index && card.contains(document.activeElement))) rail.focus({preventScroll: true});
    active = index;
    cards.forEach((card, i) => {
      const current = i === index && !card.hidden;
      card.inert = !current;
      card.classList.toggle('is-archive-active', current);
      card.setAttribute('aria-hidden', String(!current));
      card.querySelectorAll('a').forEach(link => { link.tabIndex = current ? 0 : -1; });
    });
  }

  function render() {
    // Keep the demo's spiral, rotations, fade and z-order, with a gentle center zoom.
    // Distances adapt to the larger canonical archive cards and available width.
    const spatial = Math.min(1.55, Math.max(.5, width / 900));
    const vertical = Math.min(1.65, Math.max(1.08, width / 700));
    cards.forEach((card, i) => {
      const q = mod(i - phase + count / 2, count) - count / 2;
      const a = q * .9;
      const x = 255 * Math.sin(a) * spatial;
      const y = q * 82 * vertical;
      const z = 180 * (Math.cos(a) - 1) * spatial;
      const ry = -34 * Math.sin(a);
      const rz = q * 5;
      const centerZoom = .20 * Math.exp(-8 * q * q);
      const scale = 1 - .10 * Math.abs(q) + centerZoom;
      const opacity = clamp((2.7 - Math.abs(q)) / .65);
      // Archive reveal rules use !important. The helix owns these two properties
      // while enhanced, then restores each row's original inline style for List View.
      card.style.setProperty('transform', `translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,${z.toFixed(3)}px) rotateZ(${rz.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotateX(0deg) scale(${scale.toFixed(4)})`, 'important');
      card.style.setProperty('opacity', opacity.toFixed(3), 'important');
      card.style.zIndex = String(Math.round(300 + z - Math.abs(q) * 10));
      card.style.visibility = opacity < .005 ? 'hidden' : 'visible';
    });
    const index = mod(Math.round(phase), count);
    setActive(transition || dragging?.active || !indices.includes(index) ? -1 : index);
    updateControls();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    section.classList.remove('is-archive-moving');
  }
  const available = () => enhanced && visible && !document.hidden && !disabled();
  const auto = () => playing && !hovering && !dragging && indices.length > 1;

  function schedule() {
    if (!available() || dragging || frame || !transition && !auto()) return;
    frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    if (!available() || dragging) return;
    const elapsed = lastTime ? Math.min(now - lastTime, 50) : 0;
    lastTime = now;
    section.classList.add('is-archive-moving');
    if (transition) {
      transition.elapsed += elapsed;
      const fraction = clamp(transition.elapsed / transitionDuration);
      phase = transition.from + (transition.to - transition.from) * ease(fraction);
      if (fraction === 1) {
        phase = mod(transition.to, count);
        transition = null;
      }
    } else if (auto()) {
      // Constant phase speed along concept 09's original spiral. One full six-card
      // loop takes 9 seconds, with no reading holds or eased stops between cards.
      phase = mod(phase + elapsed / autoplayStepDuration, count);
    }
    render();
    if (!transition && !auto()) stop();
    else schedule();
  }
  function pauseManually() {
    playing = false;
    stop();
    updateControls();
  }
  function move(direction, destination) {
    pauseManually();
    if (!enhanced || !indices.length) return;
    const base = Math.round(transition?.to ?? phase);
    const current = mod(base, count);
    let target = destination;
    if (target === undefined) {
      const index = indices[mod(indices.indexOf(current) + direction, indices.length)];
      const distance = direction > 0 ? mod(index - current, count) : -mod(current - index, count);
      target = base + distance;
    }
    transition = {from: phase, to: target, elapsed: 0};
    lastTime = 0;
    render();
    status.textContent = `${indices.indexOf(mod(target, count)) + 1} of ${indices.length}. ${cards[mod(target, count)].querySelector('h3').textContent}`;
    schedule();
  }

  function synchronize() {
    stop();
    const next = !disabled() && !listRequested && 'IntersectionObserver' in window && CSS.supports('perspective', '1100px');
    if (next !== enhanced) {
      enhanced = next;
      section.classList.toggle('is-helix', enhanced);
      if (enhanced) {
        rail.setAttribute('tabindex', '0');
        rail.setAttribute('role', 'region');
        rail.setAttribute('aria-label', 'Supporting work helix. Use arrow keys, Home or End to explore.');
        rail.prepend(track);
        phase = mod(Math.round(phase), count);
        if (!indices.includes(phase)) phase = indices[0] ?? 0;
        transition = null;
        active = null;
        render();
      } else {
        dragging = null;
        transition = null;
        track.remove();
        rail.removeAttribute('tabindex');
        rail.removeAttribute('role');
        rail.removeAttribute('aria-label');
        rail.classList.remove('is-dragging');
        cards.forEach((card, i) => {
          if (originalStyles[i] === null) card.removeAttribute('style');
          else card.setAttribute('style', originalStyles[i]);
          card.removeAttribute('aria-hidden');
          card.inert = false;
          card.classList.remove('is-archive-active');
          card.querySelectorAll('a').forEach(link => link.removeAttribute('tabindex'));
        });
        active = null;
      }
    }
    updateControls();
    schedule();
  }

  toggle.addEventListener('click', () => {
    listRequested = !listRequested;
    playing = false;
    synchronize();
  });
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  play.addEventListener('click', () => {
    playing = !playing;
    stop();
    updateControls();
    schedule();
  });
  rail.addEventListener('keydown', event => {
    if (!enhanced || event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const destination = event.key === 'Home' ? indices[0] : event.key === 'End' ? indices.at(-1) : undefined;
    move(['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1, destination);
  });
  section.addEventListener('focusin', event => {
    // Reading a project link or editing search is deliberate interaction. Focus
    // on the rail or Play button must allow continuous playback to resume.
    if (!event.target.closest('.archive-card a,#archiveSearch')) return;
    pauseManually();
    schedule();
  });
  rail.addEventListener('click', event => {
    if (suppressClick) { event.preventDefault(); event.stopPropagation(); suppressClick = false; return; }
    pauseManually();
    schedule();
  }, true);
  section.addEventListener('pointermove', event => {
    if (!enhanced || event.pointerType !== 'mouse' || dragging) return;
    // Inert background cards also pause autoplay without receiving interactions.
    const overCard = cards.some(card => {
      if (card.hidden || Number(card.style.opacity) < .005) return false;
      const box = card.getBoundingClientRect();
      return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    });
    if (overCard === hovering) return;
    hovering = overCard;
    stop();
    schedule();
  });
  section.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  rail.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (!enhanced || event.button !== 0 || event.target.closest('a,button')) return;
    stop();
    dragging = {id: event.pointerId, x: event.clientX, y: event.clientY, phase, active: false};
  });
  rail.addEventListener('pointermove', event => {
    if (!dragging || dragging.id !== event.pointerId) return;
    const dx = event.clientX - dragging.x;
    const dy = event.clientY - dragging.y;
    if (!dragging.active) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) { finishDrag(true); return; }
      if (Math.abs(dx) < 8) return;
      dragging.active = true;
      playing = false;
      transition = null;
      rail.setPointerCapture(event.pointerId);
      rail.classList.add('is-dragging');
    }
    phase = dragging.phase - dx / Math.max(140, Math.min(300, width * .6));
    render();
  });
  function finishDrag(cancelled = false) {
    if (!dragging) return;
    const gesture = dragging;
    dragging = null;
    rail.classList.remove('is-dragging');
    if (rail.hasPointerCapture(gesture.id)) rail.releasePointerCapture(gesture.id);
    if (gesture.active) {
      suppressClick = !cancelled;
      const delta = phase - gesture.phase;
      let target = Math.abs(delta) > .16 ? Math.round(gesture.phase) + Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta))) : Math.round(gesture.phase);
      if (!indices.includes(mod(target, count))) target = indices[0] ?? 0;
      move(0, target);
    }
    schedule();
  }
  rail.addEventListener('pointerup', () => finishDrag());
  rail.addEventListener('pointercancel', () => finishDrag(true));
  rail.addEventListener('lostpointercapture', () => finishDrag(true));
  rail.addEventListener('pointerleave', () => {
    if (!dragging?.active) finishDrag(true);
  });
  document.getElementById('archiveSearch').addEventListener('input', () => {
    pauseManually();
    indices = cards.map((card, index) => index).filter(index => !cards[index].hidden);
    transition = null;
    phase = indices.includes(mod(Math.round(phase), count)) ? Math.round(phase) : indices[0] ?? 0;
    active = null;
    if (enhanced) render();
    else updateControls();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finishDrag(true);
    stop();
    schedule();
  });
  window.addEventListener('pagehide', () => { finishDrag(true); stop(); });
  window.addEventListener('pageshow', synchronize);
  // content-resilience.js selects the static fallback in its earlier load handler.
  window.addEventListener('load', synchronize, {once: true});
  const policyChanged = () => queueMicrotask(synchronize);
  document.addEventListener('portfolio:motion', policyChanged);
  reduced.addEventListener('change', policyChanged);
  printing.addEventListener('change', synchronize);
  new ResizeObserver(() => { width = rail.clientWidth; if (enhanced) render(); }).observe(rail);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    const intersecting = entries[0].isIntersecting;
    if (visible === intersecting) return;
    visible = intersecting;
    if (visible) schedule();
    else stop();
  }, {threshold: 0}).observe(rail);
  synchronize();
})();
