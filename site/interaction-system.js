/* Event-driven input accents. Existing controls retain ownership of gestures. */
(() => {
  'use strict';
  if (window.__portfolioInteractions) return;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = matchMedia('(forced-colors: active)');
  if (!window.PointerEvent || !Element.prototype.animate || !CSS.supports('cursor', 'none') || getComputedStyle(root).getPropertyValue('--signature-input-ready').trim() !== '1') return;
  const urlMotionOff = new URLSearchParams(location.search).get('motion') === 'off';
  const excluded = '.intro,#nameOpening,#journeySticky,#universe,#dimensions,#signalStage,canvas,#kioGuide,.project-xray,dialog,[role="dialog"],[role="slider"],[role="combobox"],[draggable="true"],input,textarea,select,[contenteditable],summary,iframe,video,audio';
  const controls = 'a[href],button,[role="button"],.project-visual';
  const existingPulse = '.hero-action,.rift-mode,.filter-button,.project-case-open,.nav-availability,.copy-button';
  const modal = 'dialog[open],#caseOverlay:not([hidden]),#commandPalette:not([hidden]),#mobileMenu:not([hidden])';
  const cursor = document.createElement('div');
  cursor.className = 'signature-pointer';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.hidden = true;
  const ring = document.createElement('span');
  ring.className = 'signature-pointer-ring';
  const position = document.createElement('span');
  position.className = 'signature-pointer-position';
  const label = document.createElement('span');
  label.className = 'signature-pointer-label';
  ring.append(label);
  const arc = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  arc.setAttribute('viewBox', '0 0 54 54');
  arc.classList.add('signature-dwell-arc');
  const arcPath = document.createElementNS(arc.namespaceURI, 'circle');
  for (const [name, value] of Object.entries({ cx: 27, cy: 27, r: 25, pathLength: 100 })) arcPath.setAttribute(name, value);
  arc.append(arcPath);
  ring.append(arc);
  position.append(ring);
  cursor.append(position);
  document.body.append(cursor);
  const lens = document.createElement('div');
  lens.className = 'signature-lens';
  lens.setAttribute('aria-hidden', 'true');
  lens.hidden = true;
  const lensImage = document.createElement('img');
  lensImage.alt = '';
  lensImage.draggable = false;
  lens.append(lensImage);
  document.body.append(lens);
  // Explicitly opt in only the authentic, public/owner-approved screenshots.
  document.querySelectorAll('[data-project="srmedu"] .project-screenshot,[data-project="projectmatch"] .project-screenshot,[data-project="oodp"] .project-screenshot').forEach(image => {
    image.dataset.signatureOptical = '';
  });

  // These surfaces move only a decorative inset or rule, preserving hitboxes.
  const surfaces = new Map();
  document.querySelectorAll('#about .button-light,.contact-resume,#allProjectsButton,#about .about-social,.contact-links .email-link').forEach(node => {
    const accent = document.createElement('span');
    accent.className = 'signature-accent';
    accent.setAttribute('aria-hidden', 'true');
    node.classList.add('signature-surface');
    node.classList.toggle('signature-directional', node.matches('.about-social,.email-link'));
    node.append(accent);
    node.classList.add('signature-action');
    for (const child of [...node.childNodes]) {
      if (child.nodeType !== Node.TEXT_NODE || !child.textContent.trim()) continue;
      const text = document.createElement('span');
      text.className = 'signature-action-label';
      child.replaceWith(text);
      text.append(child);
    }
    node.querySelector('span:not(.signature-accent):not(.signature-action-label)')?.classList.add('signature-action-arrow');
    surfaces.set(node, accent);
  });
  const circle = document.querySelector('#about .about-circle');
  circle?.classList.add('signature-scroll-accent');
  let circleVisible = false;
  if (circle) new IntersectionObserver(entries => {
    circleVisible = entries[0].isIntersecting;
    if (!circleVisible) resetDrift();
  }).observe(circle.closest('.about-visual'));
  const lights = new Map();
  document.querySelectorAll('.project-card.is-featured .project-info,#about .about-visual').forEach(node => {
    const light = document.createElement('span');
    light.className = 'signature-light';
    light.setAttribute('aria-hidden', 'true');
    node.classList.add('signature-lit');
    node.append(light);
    lights.set(node, light);
  });
  const navigation = document.querySelector('.nav-links');
  const navLine = document.createElement('span');
  navLine.className = 'signature-nav-line';
  navLine.setAttribute('aria-hidden', 'true');
  navigation?.append(navLine);
  navigation?.classList.add('signature-fluid-nav');
  let navDirty = true;
  function scheduleNav() { navDirty = true; schedule(); }
  if (navigation) new MutationObserver(scheduleNav).observe(navigation, { subtree: true, attributes: true, attributeFilter: ['class'] });
  document.fonts.ready.then(scheduleNav);
  document.fonts.addEventListener('loadingdone', () => { reset(); scheduleNav(); });
  window.addEventListener('pageshow', scheduleNav);
  window.addEventListener('hashchange', scheduleNav);
  window.addEventListener('popstate', scheduleNav);

  let frame = 0;
  let renders = 0;
  let x = 0;
  let y = 0;
  let mouse = false;
  let target = null;
  let surface = null;
  let bounds = null;
  let press = null;
  let tap = null;
  let tapAnimation = null;
  let ringAnimation = null;
  let driftTimer = 0;
  let scrollTimer = 0;
  let previousScroll = scrollY;
  let previousTime = performance.now();
  let nativeTarget = null;
  let mousePressed = false;
  let inspected = null;
  let optics = null;
  let dwellTimer = 0;
  let dwellOrigin = null;
  let opticalActive = false;
  let previewBounds = null;
  let lightSurface = null;
  let lightBounds = null;
  const disabled = () => forced.matches || urlMotionOff || reduced.matches || root.classList.contains('motion-off') || window.portfolioMotion?.disabled;
  const blocked = () => disabled() || root.matches('.hero-exit-active,.name-intro-active,.name-hero-pending') || !!document.querySelector(modal);
  const eligible = node => node instanceof Element && node !== root && node.isConnected && !node.closest(excluded) && !node.closest('[hidden],[inert],[aria-disabled="true"],:disabled');

  function restoreNative() {
    nativeTarget?.classList.remove('signature-native-hidden');
    nativeTarget = null;
  }
  function hideCursor() { cursor.hidden = true; restoreNative(); }
  function cancelInspection() {
    clearTimeout(dwellTimer);
    dwellTimer = 0;
    dwellOrigin = null;
    opticalActive = false;
    optics = null;
    cursor.removeAttribute('data-dwell');
    arcPath.getAnimations().forEach(animation => animation.cancel());
    lens.hidden = true;
    lensImage.removeAttribute('src');
    inspected?.closest('.project-visual')?.classList.remove('signature-image-depth', 'signature-optical-active');
    inspected?.closest('.project-visual')?.style.removeProperty('--signature-depth-x');
    inspected?.closest('.project-visual')?.style.removeProperty('--signature-depth-y');
    inspected = null;
    previewBounds = null;
  }
  function resetLight() {
    lightSurface?.classList.remove('signature-light-on');
    lightSurface = null;
    lightBounds = null;
  }
  // CSS object-position percentages resolve against the spare space, which
  // is negative for cover. Unsupported math falls back to the VIEW indicator.
  function imagePosition(position, spareX, spareY) {
    let tokens = position.match(/calc\([^)]*\)|\S+/g) || [];
    if (tokens.length === 1) tokens.push('50%');
    if (tokens.length === 2 && /^(top|bottom)$/.test(tokens[0])) tokens.reverse();
    const resolve = (token, spare) => {
      const keywords = { left: 0, top: 0, center: .5, right: 1, bottom: 1 };
      if (token in keywords) return keywords[token] * spare;
      const expression = token.replace(/^calc\((.*)\)$/, '$1').replace(/\s+/g, '');
      if (!/^[+-]?[\d.]+(?:px|%)(?:[+-][\d.]+(?:px|%))*$/.test(expression)) return NaN;
      return [...expression.matchAll(/([+-]?[\d.]+)(px|%)/g)].reduce((sum, match) => sum + Number(match[1]) * (match[2] === '%' ? spare / 100 : 1), 0);
    };
    if (tokens.length === 2) return [resolve(tokens[0], spareX), resolve(tokens[1], spareY)];
    const offsets = [spareX / 2, spareY / 2];
    for (let i = 0; i < tokens.length; i++) {
      const edge = tokens[i];
      const axis = /^(left|right)$/.test(edge) ? 0 : /^(top|bottom)$/.test(edge) ? 1 : -1;
      if (axis < 0) return [NaN, NaN];
      const spare = axis === 0 ? spareX : spareY;
      let offset = 0;
      if (tokens[i + 1] && !/^(left|right|top|bottom|center)$/.test(tokens[i + 1])) offset = resolve(tokens[++i], spare);
      offsets[axis] = /^(right|bottom)$/.test(edge) ? spare - offset : offset;
    }
    return offsets;
  }
  function measureOptics(image) {
    const visual = image.closest('.project-visual');
    visual.classList.add('signature-optical-active');
    const box = image.getBoundingClientRect();
    const clip = visual.getBoundingClientRect();
    const style = getComputedStyle(image);
    const fit = style.objectFit;
    const ratios = [box.width / image.naturalWidth, box.height / image.naturalHeight];
    let scale = 1;
    if (fit === 'cover') scale = Math.max(...ratios);
    else if (fit === 'contain' || fit === 'scale-down') scale = Math.min(...ratios, fit === 'scale-down' ? 1 : Infinity);
    const width = fit === 'fill' ? box.width : image.naturalWidth * scale;
    const height = fit === 'fill' ? box.height : image.naturalHeight * scale;
    const [offsetX, offsetY] = imagePosition(style.objectPosition, box.width - width, box.height - height);
    const left = box.left + offsetX;
    const top = box.top + offsetY;
    const headerBottom = document.getElementById('siteHeader')?.getBoundingClientRect().bottom || 0;
    const visible = { left: Math.max(left, box.left, clip.left, 0), top: Math.max(top, box.top, clip.top, headerBottom), right: Math.min(left + width, box.right, clip.right, innerWidth), bottom: Math.min(top + height, box.bottom, clip.bottom, innerHeight) };
    if (![left, top, width, height].every(Number.isFinite) || Math.min(visible.right - visible.left, visible.bottom - visible.top) < 120) return null;
    return { left, top, width, height, visible, zoom: 1.5, diameter: 120 };
  }
  function prepareInspection() {
    const image = eligible(target) ? target.closest('.project-visual')?.querySelector('img[data-signature-optical]') : null;
    if (image !== inspected) cancelInspection();
    if (!image || !image.complete || !image.naturalWidth || mousePressed) return;
    inspected = image;
    const visual = image.closest('.project-visual');
    if (!previewBounds) previewBounds = visual.getBoundingClientRect();
    visual.classList.add('signature-image-depth');
    if (opticalActive) return;
    if (dwellOrigin && Math.hypot(x - dwellOrigin.x, y - dwellOrigin.y) <= 6) return;
    clearTimeout(dwellTimer);
    cursor.removeAttribute('data-dwell');
    dwellOrigin = { x, y };
    // Restart the finite CSS arc without a JavaScript animation loop.
    arcPath.getAnimations().forEach(animation => animation.cancel());
    cursor.dataset.dwell = 'pending';
    arcPath.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 600, fill: 'forwards' });
    dwellTimer = setTimeout(() => {
      dwellTimer = 0;
      if (blocked() || !mouse || inspected !== image) { cancelInspection(); return; }
      optics = measureOptics(image);
      if (!optics) { cancelInspection(); return; }
      lensImage.src = image.currentSrc || image.src;
      lensImage.style.width = `${optics.width * optics.zoom}px`;
      lensImage.style.height = `${optics.height * optics.zoom}px`;
      opticalActive = true;
      cursor.removeAttribute('data-dwell');
      schedule();
    }, 600);
  }
  function drawOptics() {
    const radius = optics.diameter / 2;
    const centerX = Math.max(optics.visible.left + radius, Math.min(optics.visible.right - radius, x));
    const centerY = Math.max(optics.visible.top + radius, Math.min(optics.visible.bottom - radius, y));
    lens.hidden = false;
    lens.style.transform = `translate3d(${centerX - radius}px,${centerY - radius}px,0)`;
    lensImage.style.transform = `translate3d(${radius - (centerX - optics.left) * optics.zoom}px,${radius - (centerY - optics.top) * optics.zoom}px,0)`;
  }

  function resetSurface() {
    surface?.classList.remove('signature-hover');
    surface?.style.removeProperty('--signature-x');
    surface?.style.removeProperty('--signature-y');
    surface = null;
    bounds = null;
  }
  function cancelTap() {
    tapAnimation?.cancel();
    tapAnimation = null;
    tap?.remove();
    tap = null;
    press = null;
  }
  function resetDrift() {
    clearTimeout(driftTimer);
    circle?.style.removeProperty('--signature-drift');
  }
  function reset() {
    clearTimeout(scrollTimer);
    hideCursor();
    cancelInspection();
    resetLight();
    mousePressed = false;
    ringAnimation?.cancel();
    cancelTap();
    resetSurface();
    resetDrift();
    target = null;
    mouse = false;
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function render() {
    frame = 0;
    renders++;
    if (navDirty && navigation) {
      navDirty = false;
      const active = navigation.querySelector('.nav-link.is-current');
      const navBox = navigation.getBoundingClientRect();
      navLine.hidden = !active || !navBox.width;
      if (active && navBox.width) {
        const activeBox = active.getBoundingClientRect();
        navLine.style.width = `${activeBox.width}px`;
        navLine.style.transform = `translate3d(${activeBox.left - navBox.left}px,${activeBox.bottom - navBox.top + 13}px,0)`;
      }
    }
    const selection = getSelection();
    if (blocked() || !mouse || !eligible(target) || (selection && !selection.isCollapsed)) {
      hideCursor();
      cancelInspection();
      resetLight();
      resetSurface();
      return;
    }
    if (lightSurface && lightBounds) {
      lightSurface.classList.add('signature-light-on');
      lightSurface.style.setProperty('--signature-light-x', `${(x - lightBounds.left) / lightBounds.width * 100}%`);
      lightSurface.style.setProperty('--signature-light-y', `${(y - lightBounds.top) / lightBounds.height * 100}%`);
    }
    if (inspected && previewBounds && !opticalActive) {
      const visual = inspected.closest('.project-visual');
      visual.style.setProperty('--signature-depth-x', `${Math.max(-2, Math.min(2, (x - previewBounds.left) / previewBounds.width * 4 - 2))}px`);
      visual.style.setProperty('--signature-depth-y', `${Math.max(-2, Math.min(2, (y - previewBounds.top) / previewBounds.height * 4 - 2))}px`);
    }
    const control = target.closest(controls);
    const rail = target.closest('.timeline-rail');
    const draggable = rail && rail.scrollWidth > rail.clientWidth;
    // Keep the native I-beam and text selection free of a decorative ring.
    const text = !control && !draggable && target.closest('p,h1,h2,h3,h4,li,dt,dd,span');
    if (text) { hideCursor(); return; }
    cursor.hidden = false;
    if (nativeTarget !== target) {
      restoreNative();
      nativeTarget = target;
      nativeTarget.classList.add('signature-native-hidden');
    }
    position.style.transform = `translate3d(${x}px,${y}px,0)`;
    const external = control?.matches('a[href^="http"]') && control.origin !== location.origin;
    const mode = draggable && !control ? 'drag' : mousePressed ? 'press' : opticalActive ? 'optical' : control?.matches('.project-visual') ? 'view' : external ? 'external' : control ? 'control' : 'point';
    cursor.dataset.mode = mode;
    cursor.dataset.tone = target.closest('.project-visual') ? 'image' : target.closest('.button-light,.section-light,.timeline-section,.archive-section,.recognition-section,.contact-section') ? 'ivory' : 'dark';
    label.textContent = mode === 'view' ? 'VIEW' : mode === 'drag' ? '↔ DRAG' : mode === 'external' ? '↗' : '';
    if (opticalActive && optics) drawOptics();
    if (surface && bounds) {
      const dx = Math.max(-1, Math.min(1, (x - bounds.left) / bounds.width * 2 - 1));
      const dy = Math.max(-1, Math.min(1, (y - bounds.top) / bounds.height * 2 - 1));
      surface.style.setProperty('--signature-x', `${dx * 3}px`);
      surface.style.setProperty('--signature-y', `${dy * 2}px`);
      surface.classList.add('signature-hover');
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function move(event) {
    clearTimeout(scrollTimer);
    if (press && (event.pointerId !== press.id || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8)) cancelTap();
    // Actual pointer type handles a mouse attached to a primarily touch device.
    // Touch compatibility MouseEvents never enter these PointerEvent handlers.
    mouse = event.pointerType === 'mouse';
    target = event.target;
    x = event.clientX;
    y = event.clientY;
    position.style.transform = `translate3d(${x}px,${y}px,0)`;
    if (!mouse || blocked() || !eligible(target) || event.buttons && !target.closest('.timeline-rail')) {
      hideCursor();
      cancelInspection();
      resetLight();
      resetSurface();
      return;
    }
    prepareInspection();
    const nextLight = target.closest('.signature-lit');
    if (nextLight !== lightSurface) {
      resetLight();
      if (lights.has(nextLight)) { lightSurface = nextLight; lightBounds = nextLight.getBoundingClientRect(); }
    }
    const next = eligible(target) ? target.closest('.signature-surface') : null;
    if (next !== surface) {
      resetSurface();
      if (surfaces.has(next)) { surface = next; bounds = next.getBoundingClientRect(); }
    }
    schedule();
  }
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerover', move, { passive: true, capture: true });
  document.addEventListener('pointerdown', event => {
    cancelTap();
    cancelInspection();
    if (event.pointerType !== 'mouse') { mouse = false; hideCursor(); resetLight(); resetSurface(); }
    if (blocked() || event.button !== 0 || !event.isPrimary || !eligible(event.target)) return;
    if (event.pointerType === 'mouse') {
      if (!event.target.closest(controls + ',.timeline-rail')) { hideCursor(); return; }
      mousePressed = true;
      schedule();
      ringAnimation?.cancel();
      ringAnimation = ring.animate([{ scale: 1 }, { scale: .82 }], { duration: 100, fill: 'forwards' });
      return;
    }
    const control = event.target.closest(controls);
    if (!control || control.matches(existingPulse)) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY };
    tap = document.createElement('span');
    tap.className = 'signature-tap';
    tap.setAttribute('aria-hidden', 'true');
    tap.style.left = `${event.clientX}px`;
    tap.style.top = `${event.clientY}px`;
    document.body.append(tap);
  }, { passive: true });
  document.addEventListener('pointerup', event => {
    if (event.pointerType === 'mouse') {
      mousePressed = false;
      schedule();
      ringAnimation?.cancel();
      if (!blocked()) ringAnimation = ring.animate([{ scale: .82 }, { scale: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
    if (!press || event.pointerId !== press.id || !tap) return;
    const node = tap;
    press = null;
    tapAnimation = node.animate([{ opacity: .5, scale: .8 }, { opacity: 0, scale: 1.35 }], { duration: 320, easing: 'ease-out' });
    tapAnimation.finished.then(() => { if (tap === node) cancelTap(); }, () => {});
  }, { passive: true });
  document.addEventListener('pointercancel', reset, { passive: true });
  document.addEventListener('selectstart', reset);
  document.addEventListener('keydown', reset);
  document.addEventListener('focusin', () => {
    if (blocked()) reset();
    else if (!mouse) { hideCursor(); resetSurface(); }
  });
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) reset(); }, { passive: true });
  window.addEventListener('blur', reset);
  window.addEventListener('pagehide', reset);
  window.addEventListener('resize', () => { reset(); scheduleNav(); }, { passive: true });
  document.addEventListener('visibilitychange', reset);
  document.addEventListener('portfolio:motion', reset);
  reduced.addEventListener('change', reset);
  forced.addEventListener('change', reset);
  document.addEventListener('load', event => {
    if (event.target === inspected) cancelInspection();
  }, true);
  window.addEventListener('scroll', () => {
    cancelTap();
    cancelInspection();
    resetLight();
    cancelAnimationFrame(frame);
    frame = 0;
    hideCursor();
    resetSurface();
    clearTimeout(scrollTimer);
    if (mouse && !blocked()) scrollTimer = setTimeout(() => {
      target = document.elementFromPoint(x, y);
      if (!eligible(target)) return;
      const next = eligible(target) ? target.closest('.signature-surface') : null;
      if (surfaces.has(next)) { surface = next; bounds = next.getBoundingClientRect(); }
      const nextLight = target.closest('.signature-lit');
      if (lights.has(nextLight)) { lightSurface = nextLight; lightBounds = nextLight.getBoundingClientRect(); }
      schedule();
    }, 120);
    const now = performance.now();
    const velocity = (scrollY - previousScroll) / Math.max(16, now - previousTime);
    previousScroll = scrollY;
    previousTime = now;
    if (!circleVisible || blocked() || !mouse) { resetDrift(); return; }
    circle.style.setProperty('--signature-drift', `${Math.max(-3, Math.min(3, velocity * 1.5))}px`);
    clearTimeout(driftTimer);
    driftTimer = setTimeout(resetDrift, 120);
  }, { passive: true });
  const observer = new MutationObserver(() => { if (blocked()) reset(); });
  observer.observe(root, { attributes: true, attributeFilter: ['class'] });
  document.querySelectorAll('dialog,#caseOverlay,#commandPalette,#mobileMenu').forEach(node => {
    observer.observe(node, { attributes: true, attributeFilter: ['hidden', 'open'] });
  });
  window.__portfolioInteractions = {
    getState: () => ({ renders, visible: !cursor.hidden, tap: !!tap, pressed: !!press, mode: cursor.dataset.mode, pending: !!frame, dwell: !!dwellTimer, optical: opticalActive, optics }),
  };
  root.classList.add('signature-operational');
  scheduleNav();
})();
