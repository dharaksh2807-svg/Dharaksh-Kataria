/* Concept 08 — Infinity Loop from Portfolio_25_3D_Timeline_Demos.html, progressively enhanced. */
(() => {
  'use strict';
  const section = document.getElementById('timeline');
  const rail = document.getElementById('timelineRail');
  if (!section || !rail) return;
  const cards = [...rail.querySelectorAll('.timeline-event')];
  if (!cards.length) return;
  const controls = section.querySelector('.timeline-controls');
  const play = document.getElementById('timelinePlay');
  const position = document.getElementById('timelinePosition');
  const progress = document.getElementById('timelineProgress');
  const status = document.getElementById('timelineStatus');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const printing = matchMedia('print');
  const count = cards.length;
  const autoplayStepDuration = 1250;
  const transitionDuration = 600;
  const mod = (value, divisor) => ((value % divisor) + divisor) % divisor;
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  const disabled = () => reduced.matches || printing.matches || window.portfolioMotion?.disabled || document.documentElement.classList.contains('motion-off');
  let enhanced = false;
  let visible = false;
  let playing = true;
  let hovering = false;
  let focused = false;
  let dragging = null;
  let phase = 0;
  let active = -1;
  let transition = null;
  let frame = 0;
  let lastTime = 0;
  let width = rail.clientWidth;
  let suppressClick = false;

  const track = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  track.setAttribute('viewBox', '0 0 1000 470');
  track.setAttribute('aria-hidden', 'true');
  track.classList.add('timeline-ribbon-track');
  // The reference's figure-eight guide, kept separate from its spatial card path.
  track.innerHTML = '<path d="M500 235C280 -90 50 110 190 235S420 380 500 235S770 -35 830 235S660 470 500 235Z"/>';

  function updateControls() {
    const index = mod(Math.round(phase), count);
    position.textContent = `${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;
    progress.style.transform = `scaleX(${(index + 1) / count})`;
    play.hidden = !enhanced;
    play.textContent = playing ? 'Pause' : 'Play';
    play.setAttribute('aria-pressed', String(playing));
    play.setAttribute('aria-label', playing ? 'Pause timeline autoplay' : 'Play timeline automatically');
  }

  function setActive(index) {
    if (active === index) return;
    // A card leaving the reading position must never strand focus in inert content.
    if (cards.some((card, i) => i !== index && card.contains(document.activeElement))) rail.focus({preventScroll: true});
    active = index;
    cards.forEach((card, i) => {
      const current = i === index;
      card.inert = !current;
      card.classList.toggle('is-active', current);
      card.setAttribute('aria-hidden', String(!current));
      card.querySelector('a').tabIndex = current ? 0 : -1;
    });
  }

  function render() {
    // Concept 08 geometry with responsive distances and a gentle center zoom.
    const spatial = Math.min(1.3, Math.max(.46, width / 1000));
    const vertical = Math.min(1.2, Math.max(.58, width / 1000));
    cards.forEach((card, i) => {
      const q = mod(i - phase + count / 2, count) - count / 2;
      const a = q * Math.PI * 2 / count;
      const x = 340 * Math.sin(a) * spatial;
      const y = 105 * Math.sin(2 * a) * vertical;
      const z = -155 * (1 - Math.cos(a)) * spatial;
      const ry = -22 * Math.sin(a);
      const rx = 10 * Math.sin(2 * a);
      const rz = -8 * Math.sin(a);
      const centerZoom = .20 * Math.exp(-8 * q * q);
      const scale = .78 + .22 * Math.cos(a) + centerZoom;
      const opacity = .18 + .82 * clamp((Math.cos(a) + 1) / 2);
      card.style.transform = `translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,${z.toFixed(3)}px) rotateZ(${rz.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotateX(${rx.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = String(Math.round(300 + z - Math.abs(q) * 10));
    });
    setActive(transition || dragging?.active ? -1 : mod(Math.round(phase), count));
    updateControls();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    section.classList.remove('is-moving');
  }
  const available = () => enhanced && visible && !document.hidden && !disabled();
  const auto = () => playing && !hovering && !focused && !dragging;

  function schedule() {
    if (!available() || dragging || frame || (!transition && !auto())) return;
    frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = 0;
    if (!available() || dragging) return;
    const elapsed = lastTime ? Math.min(now - lastTime, 50) : 0;
    lastTime = now;
    section.classList.add('is-moving');
    if (transition) {
      transition.elapsed += elapsed;
      const fraction = clamp(transition.elapsed / transitionDuration);
      phase = transition.from + (transition.to - transition.from) * ease(fraction);
      if (fraction === 1) {
        phase = mod(transition.to, count);
        transition = null;
      }
    } else if (auto()) {
      // Constant phase speed. Six projects complete one uninterrupted 7.5-second loop.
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
    schedule();
  }
  function staticMove(direction) {
    const gutter = parseFloat(getComputedStyle(rail).paddingLeft);
    const end = rail.scrollWidth - rail.clientWidth;
    const stops = cards.map(card => Math.min(end, Math.max(0, card.offsetLeft - gutter)));
    const destination = direction > 0
      ? stops.find(stop => stop > rail.scrollLeft + 2) ?? end
      : stops.reverse().find(stop => stop < rail.scrollLeft - 2) ?? 0;
    rail.scrollTo({left: destination, behavior: 'instant'});
  }
  function move(direction, manual = true, destination) {
    if (manual) pauseManually();
    if (!enhanced) { staticMove(direction); return; }
    const target = destination ?? Math.round(transition?.to ?? phase) + direction;
    transition = {from: phase, to: target, elapsed: 0};
    lastTime = 0;
    render();
    if (manual) status.textContent = `${mod(target, count) + 1} of ${count}. ${cards[mod(target, count)].querySelector('h3').textContent}`;
    schedule();
  }

  function synchronize() {
    stop();
    const next = !disabled() && 'IntersectionObserver' in window && CSS.supports('perspective', '1100px');
    if (next !== enhanced) {
      enhanced = next;
      section.classList.toggle('is-ribbon', enhanced);
      if (enhanced) {
        rail.scrollLeft = 0;
        rail.prepend(track);
        phase = mod(Math.round(phase), count);
        transition = null;
        active = -1;
        render();
      } else {
        dragging = null;
        transition = null;
        track.remove();
        cards.forEach(card => {
          card.removeAttribute('style');
          card.removeAttribute('aria-hidden');
          card.inert = false;
          card.classList.remove('is-active');
          card.querySelector('a').removeAttribute('tabindex');
        });
        rail.classList.remove('is-dragging');
        active = -1;
      }
    }
    updateControls();
    schedule();
  }

  controls.hidden = false;
  document.getElementById('timelinePrev').addEventListener('click', () => move(-1));
  document.getElementById('timelineNext').addEventListener('click', () => move(1));
  play.addEventListener('click', () => {
    playing = !playing;
    stop();
    updateControls();
    schedule();
  });
  rail.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (!enhanced && ['Home', 'End'].includes(event.key)) {
      rail.scrollTo({left: event.key === 'Home' ? 0 : rail.scrollWidth, behavior: 'instant'});
      return;
    }
    const destination = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : undefined;
    move(event.key === 'ArrowLeft' ? -1 : 1, true, destination);
  });
  cards.forEach(card => {
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      hovering = true;
      stop();
      schedule();
    });
    card.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  });
  section.addEventListener('pointermove', event => {
    if (!enhanced || event.pointerType !== 'mouse') return;
    // Background cards stay inert while still contributing to hover-pause.
    const overCard = cards.some(card => {
      if (Number(card.style.opacity) < .005) return false;
      const box = card.getBoundingClientRect();
      return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    });
    if (overCard === hovering) return;
    hovering = overCard;
    stop();
    schedule();
  });
  section.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  section.addEventListener('focusin', () => { focused = true; stop(); schedule(); });
  section.addEventListener('focusout', event => {
    focused = section.contains(event.relatedTarget);
    if (!focused) schedule();
  });
  rail.addEventListener('click', event => {
    if (suppressClick) { event.preventDefault(); event.stopPropagation(); suppressClick = false; return; }
    pauseManually();
  }, true);
  rail.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (event.button !== 0 || event.target.closest('a,button')) return;
    if (!enhanced && event.pointerType !== 'mouse') return;
    stop();
    dragging = {id: event.pointerId, x: event.clientX, y: event.clientY, phase, scroll: rail.scrollLeft, active: false};
  });
  window.addEventListener('pointermove', event => {
    if (!dragging || dragging.id !== event.pointerId) return;
    const dx = event.clientX - dragging.x;
    const dy = event.clientY - dragging.y;
    if (!dragging.active) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) { finishDrag(true); return; }
      if (Math.abs(dx) < 8) return;
      dragging.active = true;
      playing = false;
      transition = null;
      if (event.pointerType === 'mouse') rail.setPointerCapture(event.pointerId);
      rail.classList.add('is-dragging');
    }
    if (enhanced) {
      phase = dragging.phase - dx / Math.max(140, Math.min(300, width * .6));
      render();
    } else rail.scrollLeft = dragging.scroll - dx;
  });
  function finishDrag(cancelled = false) {
    if (!dragging) return;
    const gesture = dragging;
    dragging = null;
    rail.classList.remove('is-dragging');
    if (rail.hasPointerCapture(gesture.id)) rail.releasePointerCapture(gesture.id);
    if (gesture.active) {
      suppressClick = !cancelled;
      // A short deliberate swipe advances even if it covers less than half a card.
      const delta = phase - gesture.phase;
      const target = Math.abs(delta) > .16 ? Math.round(gesture.phase) + Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta))) : Math.round(gesture.phase);
      if (enhanced) move(0, true, target);
    }
    schedule();
  }
  window.addEventListener('pointerup', event => { if (dragging?.id === event.pointerId) finishDrag(); });
  window.addEventListener('pointercancel', event => { if (dragging?.id === event.pointerId) finishDrag(true); });
  rail.addEventListener('lostpointercapture', event => { if (dragging?.id === event.pointerId) finishDrag(true); });
  document.addEventListener('visibilitychange', () => { stop(); schedule(); });
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', synchronize);
  // The shared policy commits its preference in the same event dispatch.
  const policyChanged = () => queueMicrotask(synchronize);
  document.addEventListener('portfolio:motion', policyChanged);
  reduced.addEventListener('change', policyChanged);
  printing.addEventListener('change', synchronize);
  new ResizeObserver(() => { width = rail.clientWidth; if (enhanced) render(); }).observe(rail);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    stop();
    schedule();
  }, {threshold: 0}).observe(rail);
  synchronize();
})();
