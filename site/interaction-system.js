/* Event-driven input accents. Existing controls retain ownership of gestures. */
(() => {
  'use strict';
  if (window.__portfolioInteractions) return;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = matchMedia('(forced-colors: active)');
  if (!window.PointerEvent || !Element.prototype.animate || !CSS.supports('cursor', 'none') || getComputedStyle(root).getPropertyValue('--signature-input-ready').trim() !== '1') return;
  const urlMotionOff = new URLSearchParams(location.search).get('motion') === 'off';
  const excluded = '.intro,#nameOpening,#journeySticky,#universe,#dimensions,#prooflab,#signalStage,canvas,#kioGuide,.project-xray,.cp-annotated-frame,dialog,[role="dialog"],[role="slider"],[role="combobox"],[draggable="true"],input,textarea,select,[contenteditable],summary,iframe,video,audio';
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
    image.closest('.project-media')?.classList.add('signature-optical-media');
  });

  // These surfaces move only a decorative inset or rule, preserving hitboxes.
  const surfaces = new Map();
  document.querySelectorAll('#about .button-light,.contact-resume,#allProjectsButton,#about .about-social,.contact-links .email-link,#work .project-case-open').forEach(node => {
    const accent = document.createElement('span');
    accent.className = 'signature-accent';
    accent.setAttribute('aria-hidden', 'true');
    node.classList.add('signature-surface');
    node.classList.toggle('signature-directional', node.matches('.about-social,.email-link'));
    node.append(accent);
    node.classList.add('signature-action');
    node.classList.toggle('signature-sweep', node.matches('.button-light,.contact-resume,.project-case-open'));
    node.closest('.project-card')?.classList.add('signature-stationary-card');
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
  // Artwork reuses its existing border pseudo-element and this input scheduler.
  document.querySelectorAll('#work .project-visual').forEach(node => {
    node.classList.add('signature-lit');
    lights.set(node, null);
  });
  const navigation = document.querySelector('.nav-links');
  const navLine = document.createElement('span');
  navLine.className = 'signature-nav-line';
  navLine.setAttribute('aria-hidden', 'true');
  navigation?.append(navLine);
  navigation?.classList.add('signature-fluid-nav');
  let navDirty = true;
  let scrollSurfaceDirty = true;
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
  let scrolling = false;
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
  let geometryDirty = false;
  const movingGeometry = new Map();
  let lightSurface = null;
  let lightBounds = null;
  const disabled = () => forced.matches || urlMotionOff || reduced.matches || root.classList.contains('motion-off') || window.portfolioMotion?.disabled;
  const blocked = () => disabled() || root.matches('.hero-exit-active,.name-intro-active,.name-hero-pending') || !!document.querySelector(modal);
  const eligible = node => node instanceof Element && node !== root && node.isConnected && !node.closest(excluded) && !node.closest('[hidden],[inert],[aria-disabled="true"],:disabled');

  // A caret hit alone can snap to text several pixels away. Only retain the
  // native I-beam when the point actually intersects selectable glyph geometry.
  function overSelectableText() {
    if (target.closest(controls + ',.timeline-rail') || getComputedStyle(target).userSelect === 'none') return false;
    if (!document.caretPositionFromPoint && !document.caretRangeFromPoint) return !!target.closest('p,h1,h2,h3,h4,h5,h6,li,dt,dd,span');
    const caret = document.caretPositionFromPoint?.(x, y);
    const legacy = !caret && document.caretRangeFromPoint?.(x, y);
    const node = caret?.offsetNode || legacy?.startContainer;
    const offset = caret?.offset ?? legacy?.startOffset;
    if (node?.nodeType !== Node.TEXT_NODE || !target.contains(node) || !node.textContent.trim()) return false;
    if (getComputedStyle(node.parentElement).userSelect === 'none') return false;
    const range = document.createRange();
    range.setStart(node, Math.max(0, offset - 1));
    range.setEnd(node, Math.min(node.length, offset + 1));
    return [...range.getClientRects()].some(box => x >= box.left - 1 && x <= box.right + 1 && y >= box.top && y <= box.bottom);
  }
  function cursorTone() {
    if (target.closest('img,picture,svg,.project-visual')) return 'image';
    for (let node = target; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== 'none') return 'image';
      const color = style.backgroundColor.match(/[\d.]+/g)?.map(Number);
      if (!color || color.length > 3 && color[3] < .9) continue;
      const [r, g, b] = color.slice(0, 3).map(value => {
        value /= 255;
        return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
      });
      return .2126 * r + .7152 * g + .0722 * b > .35 ? 'ivory' : 'dark';
    }
    return 'dark';
  }
  function syncCursor() {
    if (blocked() || !mouse || !eligible(target) || !getSelection()?.isCollapsed || overSelectableText()) {
      hideCursor();
      return false;
    }
    const control = target.closest(controls);
    const rail = target.closest('.timeline-rail');
    const draggable = rail && rail.scrollWidth > rail.clientWidth;
    const external = control?.matches('a[href^="http"]') && control.origin !== location.origin;
    const mode = draggable && !control ? 'drag' : mousePressed ? 'press' : opticalActive ? 'optical' : control?.matches('.project-visual') ? 'view' : external ? 'external' : control ? 'control' : 'point';
    // Commit the entire handoff within this event, before the browser can paint.
    position.style.transform = `translate3d(${x}px,${y}px,0)`;
    cursor.dataset.mode = mode;
    cursor.dataset.tone = cursorTone();
    label.textContent = mode === 'view' ? 'VIEW' : mode === 'drag' ? '↔ DRAG' : mode === 'external' ? '↗' : '';
    if (nativeTarget !== target) {
      restoreNative();
      nativeTarget = target;
      nativeTarget.classList.add('signature-native-hidden');
    }
    cursor.hidden = false;
    return true;
  }
  function restoreNative() {
    nativeTarget?.classList.remove('signature-native-hidden');
    nativeTarget = null;
  }
  function hideCursor() {
    cursor.hidden = true;
    cursor.removeAttribute('data-mode');
    restoreNative();
  }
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
    lightSurface?.style.removeProperty('--signature-light-x');
    lightSurface?.style.removeProperty('--signature-light-y');
    lightSurface = null;
    lightBounds = null;
  }
  // CSS object-position percentages resolve against the spare space, which
  // is negative for cover. Unsupported math falls back to the VIEW indicator.
  function measureOptics(image) {
    const visual = image.closest('.project-visual');
    visual.classList.add('signature-optical-active');
    const box = image.getBoundingClientRect();
    const clip = visual.getBoundingClientRect();
    const style = getComputedStyle(image);
    const object = window.portfolioImageGeometry?.objectRect(box.width,box.height,image.naturalWidth,image.naturalHeight,style.objectFit,style.objectPosition);
    if (!object) return null;
    const {offsetX,offsetY,width,height} = object;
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
    if ([...movingGeometry.keys()].some(node => node.contains(image))) { cancelInspection(); return; }
    inspected = image;
    const visual = image.closest('.project-visual');
    if (!previewBounds) {
      const box = visual.getBoundingClientRect();
      previewBounds = { left: box.left, top: box.top, width: box.width, height: box.height, imageWidth: image.offsetWidth, imageHeight: image.offsetHeight };
    }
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
    const { visible } = optics;
    if (x < visible.left || x > visible.right || y < visible.top || y > visible.bottom) {
      cancelInspection();
      return;
    }
    // The pointer remains the source coordinate, including at cropped edges.
    // Clip the lens to the inspectable region instead of moving its sample.
    const left = x - radius;
    const top = y - radius;
    lens.style.clipPath = `inset(${Math.max(0, visible.top - top)}px ${Math.max(0, left + optics.diameter - visible.right)}px ${Math.max(0, top + optics.diameter - visible.bottom)}px ${Math.max(0, visible.left - left)}px)`;
    lens.hidden = false;
    lens.style.transform = `translate3d(${left}px,${top}px,0)`;
    lensImage.style.transform = `translate3d(${radius - (x - optics.left) * optics.zoom}px,${radius - (y - optics.top) * optics.zoom}px,0)`;
  }

  function resetSurface() {
    surface?.classList.remove('signature-hover');
    surface?.style.removeProperty('--signature-x');
    surface?.style.removeProperty('--signature-y');
    surface = null;
    bounds = null;
  }
  function cancelTap(smooth = false) {
    press?.control.classList.remove('signature-pressed');
    if (smooth && tap) {
      const node = tap;
      press = null;
      tapAnimation?.cancel();
      tapAnimation = node.animate([{ opacity: 0, scale: .7 }], { duration: 120, easing: 'ease-out', fill: 'forwards' });
      tapAnimation.finished.then(() => { if (tap === node) cancelTap(); }, () => {});
      return;
    }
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
    scrolling = false;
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
    if (scrollSurfaceDirty) {
      scrollSurfaceDirty = false;
      const edge = document.elementFromPoint(Math.max(0, document.documentElement.clientWidth - 2), innerHeight / 2);
      root.dataset.scrollSurface = edge?.closest('.section-light,.timeline-section,.archive-section,.recognition-section,.contact-section') ? 'ivory' : 'dark';
    }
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
    if (geometryDirty) {
      geometryDirty = false;
      const current = document.elementFromPoint(x, y);
      if (current !== target) {
        cancelInspection();
        resetLight();
        resetSurface();
        target = current;
      }
      if (inspected) {
        const box = inspected.closest('.project-visual').getBoundingClientRect();
        previewBounds = { left: box.left, top: box.top, width: box.width, height: box.height, imageWidth: inspected.offsetWidth, imageHeight: inspected.offsetHeight };
        if (opticalActive) {
          optics = measureOptics(inspected);
          if (!optics) cancelInspection();
          else {
            lensImage.style.width = `${optics.width * optics.zoom}px`;
            lensImage.style.height = `${optics.height * optics.zoom}px`;
          }
        }
      }
      if (surface) bounds = surface.getBoundingClientRect();
      if (lightSurface) lightBounds = lightSurface.getBoundingClientRect();
      if (mouse && !scrolling && !blocked()) prepareInspection();
    }
    const selection = getSelection();
    if (scrolling || blocked() || !mouse || !eligible(target) || (selection && !selection.isCollapsed)) {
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
      const travelX = Math.max(0, Math.min(4, previewBounds.imageWidth * .0175 - 1));
      const travelY = Math.max(0, Math.min(4, previewBounds.imageHeight * .0175 - 1));
      visual.style.setProperty('--signature-depth-x', `${Math.max(-1, Math.min(1, (x - previewBounds.left) / previewBounds.width * 2 - 1)) * travelX}px`);
      visual.style.setProperty('--signature-depth-y', `${Math.max(-1, Math.min(1, (y - previewBounds.top) / previewBounds.height * 2 - 1)) * travelY}px`);
    }
    if (opticalActive && optics) drawOptics();
    if (!syncCursor()) return;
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
    scrolling = false;
    if (press && (event.pointerId !== press.id || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8)) cancelTap(true);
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
    geometryDirty = true;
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
    syncCursor();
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
      if (!event.target.closest(controls + ',.timeline-rail')) { reset(); return; }
      mousePressed = true;
      schedule();
      ringAnimation?.cancel();
      ringAnimation = ring.animate([{ scale: 1 }, { scale: .82 }], { duration: 100, fill: 'forwards' });
      return;
    }
    const control = event.target.closest(controls);
    if (!control) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, control };
    control.classList.add('signature-pressed');
    if (control.matches(existingPulse)) return;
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
    if (!press || event.pointerId !== press.id) return;
    press.control.classList.remove('signature-pressed');
    if (!tap) { press = null; return; }
    if (!press.control.contains(document.elementFromPoint(event.clientX, event.clientY))) { cancelTap(true); return; }
    const node = tap;
    press = null;
    tapAnimation = node.animate([{ opacity: .5, scale: .8 }, { opacity: 0, scale: 1.35 }], { duration: 320, easing: 'ease-out' });
    tapAnimation.finished.then(() => { if (tap === node) cancelTap(); }, () => {});
  }, { passive: true });
  document.addEventListener('pointercancel', reset, { passive: true });
  document.addEventListener('lostpointercapture', event => {
    if (press?.id === event.pointerId) cancelTap(true);
    if (event.pointerType === 'mouse') { mousePressed = false; ringAnimation?.cancel(); schedule(); }
  }, { passive: true });
  document.addEventListener('selectstart', reset);
  document.addEventListener('selectionchange', () => {
    if (!getSelection()?.isCollapsed) reset();
  });
  document.addEventListener('keydown', reset);
  document.addEventListener('dragstart', reset);
  document.addEventListener('contextmenu', reset);
  document.addEventListener('focusin', () => {
    resetLight();
    if (blocked()) reset();
    else if (!mouse) { hideCursor(); resetSurface(); }
  });
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) reset(); }, { passive: true });
  window.addEventListener('blur', reset);
  window.addEventListener('pagehide', reset);
  window.addEventListener('resize', () => { reset(); scrollSurfaceDirty = true; scheduleNav(); }, { passive: true });
  document.addEventListener('visibilitychange', reset);
  document.addEventListener('portfolio:motion', reset);
  reduced.addEventListener('change', reset);
  forced.addEventListener('change', reset);
  function invalidateGeometry() {
    if (!mouse) return;
    geometryDirty = true;
    schedule();
  }
  if ('ResizeObserver' in window) {
    const geometryObserver = new ResizeObserver(invalidateGeometry);
    document.querySelectorAll('body,main,section,.project-visual,img[data-signature-optical],#siteHeader').forEach(node => geometryObserver.observe(node));
  }
  // Ignore our decorative writes. Observe layout edits and late content even
  // when they move an unchanged target without resizing the document.
  const layoutValue = (value, attribute) => attribute === 'class'
    ? (value || '').split(/\s+/).filter(name => name && !name.startsWith('signature-')).sort().join(' ')
    : (value || '').replace(/--signature-[\w-]+\s*:[^;]+;?/g, '').replace(/\s+/g, '');
  new MutationObserver(records => {
    if (!mouse && !press && !tap) return;
    if (blocked()) { reset(); return; }
    if (!mouse) return;
    if (records.some(record => {
      const node = record.target;
      if (node.parentElement?.closest('.signature-pointer,.signature-lens') || node.matches?.('.signature-pointer,.signature-lens,.signature-accent,.signature-light,.signature-nav-line')) return false;
      return record.type !== 'attributes' || layoutValue(record.oldValue, record.attributeName) !== layoutValue(node.getAttribute(record.attributeName), record.attributeName);
    })) invalidateGeometry();
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'width', 'height', 'src', 'srcset', 'sizes'] });
  function invalidateTargetMotion(event) {
    const visual = inspected?.closest('.project-visual');
    if ([visual, surface, lightSurface].some(node => node && (node.contains(event.target) || event.target.contains(node)))) invalidateGeometry();
  }
  function trackGeometryMotion(event) {
    if (!event.target.querySelector?.('img[data-signature-optical]')) return;
    const property = event.propertyName || `animation:${event.animationName}`;
    const starting = event.type === 'transitionrun' || event.type === 'animationstart';
    if (starting) {
      const geometryProperty = /^(transform|translate|scale|width|height|margin.*|padding.*|top|left|right|bottom|flex.*|grid.*)$/;
      const changesGeometry = event.propertyName
        ? geometryProperty.test(event.propertyName)
        : event.target.getAnimations().some(animation =>
          animation.effect.getKeyframes().some(keyframe =>
            Object.keys(keyframe).some(key => geometryProperty.test(key))));
      if (!changesGeometry) return;
      if (!movingGeometry.has(event.target)) movingGeometry.set(event.target, new Set());
      movingGeometry.get(event.target).add(property);
      if (inspected && event.target.contains(inspected)) cancelInspection();
    } else {
      movingGeometry.get(event.target)?.delete(property);
      if (!movingGeometry.get(event.target)?.size) movingGeometry.delete(event.target);
    }
    invalidateGeometry();
  }
  for (const type of ['transitionrun', 'transitionend', 'transitioncancel', 'animationstart', 'animationend', 'animationcancel']) {
    document.addEventListener(type, trackGeometryMotion, true);
  }
  document.addEventListener('transitionend', invalidateTargetMotion, true);
  document.addEventListener('animationend', invalidateTargetMotion, true);
  document.addEventListener('load', event => {
    invalidateGeometry();
    if (event.target === inspected) cancelInspection();
    if (event.target.matches?.('img[data-signature-optical]') && mouse && !scrolling && !blocked()) {
      prepareInspection();
      schedule();
    }
  }, true);
  window.addEventListener('scroll', () => {
    scrolling = true;
    cancelTap();
    cancelInspection();
    resetLight();
    cancelAnimationFrame(frame);
    frame = 0;
    scrollSurfaceDirty = true;
    schedule();
    hideCursor();
    resetSurface();
    clearTimeout(scrollTimer);
    if (mouse && !blocked()) scrollTimer = setTimeout(() => {
      scrolling = false;
      target = document.elementFromPoint(x, y);
      if (!eligible(target)) return;
      prepareInspection();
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
  const observer = new MutationObserver(() => {
    if (blocked()) reset();
    else invalidateGeometry();
  });
  observer.observe(root, { attributes: true, attributeFilter: ['class', 'style'] });
  document.querySelectorAll('dialog,#caseOverlay,#commandPalette,#mobileMenu').forEach(node => {
    observer.observe(node, { attributes: true, attributeFilter: ['hidden', 'open'] });
  });
  window.__portfolioInteractions = {
    getState: () => ({ renders, visible: !cursor.hidden, tap: !!tap, pressed: !!press, mode: cursor.dataset.mode, pending: !!frame, dwell: !!dwellTimer, optical: opticalActive, optics }),
  };
  root.classList.add('signature-operational');
  scheduleNav();
})();
