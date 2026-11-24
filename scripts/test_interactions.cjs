/* Signature input acceptance against the production HTTP entry point. */
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = 'test-results/interactions';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const checks = [];
  const errors = [];
  const latency = [];
  async function open(options = {}, hash = '#work') {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:4173/' + hash);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => window.__portfolioInteractions);
    return page;
  }
  const state = page => page.evaluate(() => window.__portfolioInteractions.getState());
  try {
    const page = await open();
    const preview = page.locator('.project-visual').first();
    async function hoverPreview() {
      await preview.hover();
      await page.waitForTimeout(150);
      const box = await preview.boundingBox();
      await page.mouse.move(box.x + box.width / 2 + 2, box.y + box.height / 2 + 2);
    }
    await hoverPreview();
    await page.waitForFunction(() => __portfolioInteractions.getState().mode === 'view' && __portfolioInteractions.getState().visible);
    await page.screenshot({ path: `${out}/desktop-view.png` });
    await page.evaluate(() => {
      window.signatureInputSamples = [];
      document.addEventListener('pointermove', event => {
        const start = performance.now();
        requestAnimationFrame(() => {
          const marker = document.querySelector('.signature-pointer-position');
          if (!window.__portfolioInteractions.getState().visible) return;
          const position = new DOMMatrixReadOnly(getComputedStyle(marker).transform);
          window.signatureInputSamples.push({ delay: performance.now() - start, error: Math.hypot(position.m41 - event.clientX, position.m42 - event.clientY) });
        });
      }, { passive: true });
    });
    const previewBox = await preview.boundingBox();
    for (let offset = 0; offset < 6; offset++) await page.mouse.move(previewBox.x + previewBox.width / 2 + offset, previewBox.y + previewBox.height / 2);
    await page.waitForTimeout(150);
    latency.push(...await page.evaluate(() => window.signatureInputSamples));
    assert(latency.length > 0);
    assert(latency.every(sample => sample.error < 1), 'Cursor reaches pointer position in the scheduled frame');
    // Dwell is a finite interaction. Measure idle work after it has completed.
    await page.waitForFunction(() => !__portfolioInteractions.getState().dwell);
    const before = (await state(page)).renders;
    await page.waitForTimeout(250);
    assert.equal((await state(page)).renders, before, 'No idle frame loop');
    assert.equal(await page.locator('.signature-pointer').evaluate(node => getComputedStyle(node).pointerEvents), 'none');
    await page.locator('[data-filter="research"]').hover();
    await page.waitForFunction(() => __portfolioInteractions.getState().mode === 'control');
    await page.mouse.down();
    await page.mouse.up();
    assert.equal(await page.locator('.project-card:visible').count(), 1);
    await page.locator('[data-filter="all"]').click();
    await page.locator('#quickViewTrigger').click();
    assert.equal((await state(page)).visible, false);
    await page.keyboard.press('Escape');
    await page.locator('#searchTrigger').click();
    assert.equal((await state(page)).visible, false);
    await page.keyboard.press('Escape');
    await page.locator('.project-xray summary').first().hover();
    assert.equal((await state(page)).visible, false);
    checks.push('VIEW, controls, native clicks, X-Ray and modal exclusions, idle scheduling');

    const button = page.locator('#about .button-light');
    await button.scrollIntoViewIfNeeded();
    const hitbox = await button.boundingBox();
    await button.hover({ position: { x: 12, y: 12 } });
    await page.waitForTimeout(200);
    // Existing hover styles may transform the button. Our layer only moves its inset.
    const hovered = await button.boundingBox();
    assert.equal(await button.evaluate(node => node.style.transform), '');
    assert.equal(await button.evaluate(node => node.style.translate), '');
    assert.equal(hovered.width, hitbox.width);
    assert.equal(await button.locator('.signature-accent').count(), 1);
    assert.notEqual(await button.evaluate(node => node.style.getPropertyValue('--signature-x')), '');
    await page.screenshot({ path: `${out}/desktop-magnetic.png` });
    await page.locator('#about .about-visual').scrollIntoViewIfNeeded();
    await page.locator('#about .about-visual').hover();
    await page.waitForTimeout(150);
    await page.evaluate(() => {
      window.signatureDriftSamples = [];
      const circle = document.querySelector('.signature-scroll-accent');
      new MutationObserver(() => {
        const value = circle.style.getPropertyValue('--signature-drift');
        if (value) window.signatureDriftSamples.push(parseFloat(value));
      }).observe(circle, { attributes: true, attributeFilter: ['style'] });
    });
    const nativeScroll = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 80);
    await page.waitForTimeout(300);
    assert((await page.evaluate(() => scrollY)) > nativeScroll);
    const drift = await page.evaluate(() => window.signatureDriftSamples);
    assert(drift.length > 0 && drift.every(value => Math.abs(value) <= 3));
    assert.equal(await page.locator('.signature-scroll-accent').evaluate(node => node.style.getPropertyValue('--signature-drift')), '');
    await button.focus();
    await page.keyboard.press('Tab');
    assert.equal((await state(page)).visible, false);
    await page.locator('#about .about-copy > p').first().evaluate(node => {
      const range = document.createRange();
      range.selectNodeContents(node);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    });
    await page.locator('#about .about-copy > p').first().hover();
    assert.equal((await state(page)).visible, false);
    assert((await page.evaluate(() => getSelection().toString())).length > 20);
    await page.evaluate(() => getSelection().removeAllRanges());
    checks.push('Magnetic decorative inset preserves hitbox, keyboard focus and text selection');

    const rail = page.locator('#timelineRail');
    await rail.scrollIntoViewIfNeeded();
    const box = await rail.boundingBox();
    await page.mouse.move(box.x + box.width * .7, box.y + 10);
    await page.waitForFunction(() => __portfolioInteractions.getState().mode === 'drag' && __portfolioInteractions.getState().visible);
    const scrollBefore = await rail.evaluate(node => node.scrollLeft);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .7 - 420, box.y + 10, { steps: 10 });
    assert.equal(await rail.evaluate(node => node.classList.contains('is-dragging')), true);
    await page.mouse.up();
    assert((await rail.evaluate(node => node.scrollLeft)) > scrollBefore);
    await page.screenshot({ path: `${out}/desktop-drag.png` });
    await page.locator('#archiveSearch').hover();
    assert.equal((await state(page)).visible, false);
    await page.locator('#motionSwitch').click();
    await hoverPreview();
    assert.equal((await state(page)).visible, false);
    await page.locator('#motionSwitch').click();
    await hoverPreview();
    await page.waitForFunction(() => __portfolioInteractions.getState().visible);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => !__portfolioInteractions.getState().visible);
    assert.equal((await state(page)).visible, false);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    checks.push('Real timeline drag, input exclusion, Motion OFF and live reduced motion');
    const scenes = await open({}, '');
    await scenes.waitForFunction(() => window.__riftDirector);
    await scenes.locator('.rift-stage').hover();
    assert.equal((await state(scenes)).visible, false);
    await scenes.close();
    const hero = await open({}, '#nameOpening');
    await hero.locator('#nameHeroTitle').hover();
    assert.equal((await state(hero)).visible, false);
    await hero.locator('#worldCanvas').scrollIntoViewIfNeeded();
    await hero.locator('#worldCanvas').hover();
    assert.equal((await state(hero)).visible, false);
    await hero.close();
    checks.push('Rift, name hero and WebGL remain native input regions');
    await page.close();

    const phone = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const link = phone.locator('#allProjectsButton');
    await link.scrollIntoViewIfNeeded();
    await phone.waitForTimeout(250);
    const touchBox = await link.boundingBox();
    const point = { x: touchBox.x + 30, y: touchBox.y + 15 };
    const client = await phone.context().newCDPSession(phone);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await phone.waitForFunction(() => __portfolioInteractions.getState().tap);
    assert.equal((await state(phone)).visible, false);
    await phone.screenshot({ path: `${out}/mobile-press.png` });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x, y: point.y - 35 }] });
    await phone.waitForFunction(() => !__portfolioInteractions.getState().tap);
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await phone.waitForTimeout(200);
    await link.scrollIntoViewIfNeeded();
    await link.tap();
    await phone.waitForTimeout(500);
    assert.equal((await state(phone)).tap, false);
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await client.send('Input.synthesizePinchGesture', { x: 195, y: 400, scaleFactor: 1.2, gestureSourceType: 'touch' });
    assert((await phone.evaluate(() => visualViewport.scale)) > 1);
    checks.push('Native touch press, scroll cancellation, release cleanup and no mobile overflow');
    await phone.close();
    const hybrid = await open({ hasTouch: true });
    const hybridPreview = hybrid.locator('.project-visual').first();
    await hybridPreview.hover();
    await hybrid.waitForFunction(() => __portfolioInteractions.getState().visible);
    const hybridBox = await hybridPreview.boundingBox();
    const hybridClient = await hybrid.context().newCDPSession(hybrid);
    await hybridClient.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: hybridBox.x + hybridBox.width / 2, y: hybridBox.y + hybridBox.height / 2 }] });
    assert.equal((await state(hybrid)).visible, false);
    await hybridClient.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    assert.equal((await state(hybrid)).tap, false);
    await hybrid.close();
    checks.push('Pinch zoom and hybrid mouse-to-touch cancellation preserve native behavior');
    await verifyV4(open, state, checks, browser);
    assert.deepEqual(errors, []);
    fs.writeFileSync(`${out}/report.json`, JSON.stringify({ checks, errors, latency }, null, 2));
    console.log(JSON.stringify({ checks, errors, latency }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

async function verifyV4(open, state, checks, browser) {
  const evidence = 'test-results/interaction-v4';
  fs.mkdirSync(evidence, { recursive: true });
  const page = await open();
  const preview = page.locator('.project-visual').first();
  async function pointAt(rx = .2, ry = .58) {
    await preview.hover();
    await page.waitForTimeout(150);
    const box = await preview.boundingBox();
    await page.mouse.move(box.x + box.width * rx, box.y + box.height * ry);
    return { x: box.x + box.width * rx, y: box.y + box.height * ry };
  }
  let point = await pointAt();
  await page.waitForFunction(() => __portfolioInteractions.getState().mode === 'view');
  assert.equal(await page.evaluate(({ x, y }) => getComputedStyle(document.elementFromPoint(x, y)).cursor, point), 'none');
  assert.equal(await page.locator('.signature-native-hidden').count(), 1);
  await page.screenshot({ path: `${evidence}/view.png` });
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${evidence}/dwell.png` });
  // Screenshots may consume the dwell interval. Start a fresh pending dwell
  // before testing movement cancellation, independently of capture timing.
  await page.mouse.move(1400, 850);
  point = await pointAt();
  await page.mouse.move(point.x + 20, point.y);
  await page.waitForTimeout(350);
  assert.equal((await state(page)).optical, false, 'Meaningful movement restarts dwell');
  await page.waitForFunction(() => __portfolioInteractions.getState().optical);
  const actual = await page.evaluate(() => {
    const lens = document.querySelector('.signature-lens');
    const clone = lens.querySelector('img');
    const image = document.querySelector('img[data-signature-optical]');
    const matrix = new DOMMatrixReadOnly(getComputedStyle(clone).transform);
    const rect = lens.getBoundingClientRect();
    return { optics: __portfolioInteractions.getState().optics, left: rect.left, top: rect.top, width: rect.width, tx: matrix.m41, ty: matrix.m42, imageWidth: parseFloat(clone.style.width), src: clone.src, original: image.currentSrc, scale: getComputedStyle(image).scale };
  });
  assert.equal(actual.src, actual.original);
  assert.equal(actual.width, 120);
  assert(Math.abs(actual.imageWidth - actual.optics.width * 1.5) < .01);
  assert.equal(actual.scale, '1', 'Depth is suspended during inspection');
  assert(Math.abs(actual.tx - (60 - (actual.left + 60 - actual.optics.left) * 1.5)) < .01);
  assert(Math.abs(actual.ty - (60 - (actual.top + 60 - actual.optics.top) * 1.5)) < .01);
  await page.screenshot({ path: `${evidence}/magnification.png` });
  const bounds = await preview.boundingBox();
  await page.mouse.move(bounds.x + 3, bounds.y + 3);
  await page.waitForTimeout(60);
  const boundary = await page.locator('.signature-lens').boundingBox();
  assert(boundary.x >= bounds.x && boundary.y >= bounds.y);
  await page.mouse.wheel(0, 20);
  await page.waitForFunction(() => !__portfolioInteractions.getState().optical);
  assert.equal(await page.locator('.signature-native-hidden').count(), 0);
  checks.push('V4 conditional native hiding, dwell jitter cancellation, real resource alignment and lens boundaries');

  // Exercise the production mapper with the real screenshot and supported CSS fits.
  for (const [fit, position] of [['contain', '25% 75%'], ['cover', 'right 10px bottom 20px'], ['fill', '50% 50%'], ['none', 'calc(100% - 10px) 25%'], ['scale-down', 'center']]) {
    await page.mouse.move(1400, 850);
    await preview.locator('img').evaluate((image, { fit, position }) => {
      image.style.height = '300px';
      image.style.objectFit = fit;
      image.style.objectPosition = position;
    }, { fit, position });
    await pointAt(.5, .5);
    await page.waitForFunction(() => __portfolioInteractions.getState().optical);
    const geometry = (await state(page)).optics;
    assert(Object.values(geometry.visible).every(Number.isFinite));
    assert.equal(geometry.zoom, 1.5);
    if (fit === 'contain') assert(Math.abs(geometry.height - 300) < .01);
    if (fit === 'cover') {
      const box = await preview.locator('img').boundingBox();
      assert(Math.abs(geometry.left - (box.x + box.width - geometry.width - 10)) < .05);
      assert(Math.abs(geometry.top - (box.y + box.height - geometry.height - 20)) < .05);
    }
  }
  await preview.locator('img').evaluate(image => image.removeAttribute('style'));
  await page.mouse.move(1400, 850);
  const conceptual = page.locator('[data-project="kv"] .project-visual');
  await conceptual.hover();
  await page.waitForTimeout(700);
  assert.equal((await state(page)).optical, false);
  checks.push('V4 contain, cover, fill, none, scale-down, object-position and conceptual-media exclusion');

  await page.locator('#about .about-social').first().hover();
  await page.waitForFunction(() => __portfolioInteractions.getState().mode === 'external');
  await page.screenshot({ path: `${evidence}/dark-external.png` });
  await page.locator('#about .about-visual').hover();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#about .about-visual').evaluate(node => node.classList.contains('signature-light-on')), true);
  await page.screenshot({ path: `${evidence}/spotlight-border.png` });
  await page.locator('#about .button-light').hover();
  await page.mouse.down();
  await page.screenshot({ path: `${evidence}/kinetic-press.png` });
  await page.mouse.move(4, 200);
  await page.mouse.up();
  await page.locator('#contact .contact-resume').hover();
  await page.waitForFunction(() => document.querySelector('.signature-pointer').dataset.tone === 'ivory');
  await page.screenshot({ path: `${evidence}/ivory-control.png` });
  await page.emulateMedia({ forcedColors: 'active' });
  await page.waitForFunction(() => !__portfolioInteractions.getState().visible);
  assert.equal(await page.locator('.signature-native-hidden').count(), 0);
  await page.screenshot({ path: `${evidence}/native-fallback.png` });
  await page.emulateMedia({ forcedColors: 'none' });
  await page.locator('#motionSwitch').click();
  await page.locator('#about .button-light').hover();
  assert.equal(await page.locator('#about .signature-action-arrow').evaluate(node => getComputedStyle(node).translate), 'none');
  await page.locator('#motionSwitch').click();
  checks.push('V4 adaptive contrast, external arrow, localized spotlight/border and forced-colour fallback');

  await page.locator('#copyEmail').scrollIntoViewIfNeeded();
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.signatureCopied = text; } } }));
  const copy = page.locator('#copyEmail');
  await copy.focus();
  const before = await copy.boundingBox();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('copyEmail').classList.contains('signature-copied'));
  assert.equal(await page.evaluate(() => window.signatureCopied), 'dharaksh2807@gmail.com');
  const after = await copy.boundingBox();
  assert.equal(before.width, after.width);
  assert.equal(before.height, after.height);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'copyEmail');
  assert.match(await page.locator('#toast').innerText(), /COPIED/);
  await page.screenshot({ path: `${evidence}/copied.png` });
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('Denied'); } } });
    document.execCommand = () => false;
  });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('toast').textContent.startsWith('COPY FAILED'));
  assert.equal(await copy.evaluate(node => node.classList.contains('signature-copied')), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'copyEmail');
  checks.push('V4 clipboard success/failure, stable dimensions, focus and accessible status');

  await page.locator('.nav-link[href="#work"]').click();
  await page.waitForTimeout(800);
  const nav = await page.evaluate(() => {
    const active = document.querySelector('.nav-link.is-current');
    const line = document.querySelector('.signature-nav-line');
    return { count: document.querySelectorAll('.signature-nav-line').length, hidden: line.hidden, active: active?.getBoundingClientRect().toJSON(), line: line.getBoundingClientRect().toJSON() };
  });
  assert.equal(nav.count, 1);
  assert.equal(nav.hidden, false);
  assert(Math.abs(nav.line.left - nav.active.left) < 1);
  assert(Math.abs(nav.line.width - nav.active.width) < 1);
  await page.waitForFunction(() => !document.getElementById('toast').classList.contains('show'));
  await page.screenshot({ path: `${evidence}/navigation.png` });
  assert.equal(await page.locator('.cp-chapters-progress').count(), 0);
  await page.close();
  const casePage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const caseErrors = [];
  casePage.on('pageerror', error => caseErrors.push(error.message));
  await casePage.goto('http://127.0.0.1:4173/projects/srmedu.html');
  await casePage.waitForSelector('.cp-chapters-progress', { state: 'attached' });
  assert.equal(await casePage.locator('.cp-chapters-progress').count(), 1);
  await casePage.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => {
      image.loading = 'eager';
      return image.decode().catch(() => {});
    }));
  });
  await casePage.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await casePage.waitForTimeout(150);
  const reading = await casePage.locator('.cp-chapters-progress').evaluate(node => ({ width: parseFloat(node.style.width), bounds: node.parentElement.getBoundingClientRect().toJSON() }));
  assert.equal(reading.width, 100);
  assert(reading.bounds.top >= 0 && reading.bounds.bottom <= 900);
  await casePage.screenshot({ path: `${evidence}/reading-progress.png` });
  await casePage.setViewportSize({ width: 768, height: 1024 });
  await casePage.waitForTimeout(100);
  assert.equal(await casePage.locator('.cp-chapters-progress').count(), 1);
  await casePage.evaluate(() => {
    const image = document.createElement('img');
    image.id = 'signature-test-load';
    image.style.cssText = 'display:block;width:300px;height:450px';
    image.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450"/>';
    document.getElementById('cpMain').append(image);
  });
  await casePage.waitForFunction(() => {
    const expected = (scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100).toFixed(1);
    return parseFloat(document.querySelector('.cp-chapters-progress').style.width) === Number(expected);
  });
  await casePage.evaluate(() => document.getElementById('signature-test-load').remove());
  await casePage.goto('http://127.0.0.1:4173/#work');
  await casePage.goBack();
  await casePage.waitForSelector('.cp-chapters-progress', { state: 'attached' });
  await casePage.waitForTimeout(100);
  await casePage.waitForFunction(() => parseFloat(document.querySelector('.cp-chapters-progress').style.width) === Number((scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100).toFixed(1)));
  assert.deepEqual(caseErrors, []);
  await casePage.close();
  checks.push('V4 one fluid navigation indicator and reused case reading progress through scroll/resize');

  for (const [width, height] of [[768, 1024], [390, 844], [844, 390]]) {
    const responsive = await open({ viewport: { width, height }, hasTouch: true, isMobile: width === 390 });
    await responsive.locator('#allProjectsButton').scrollIntoViewIfNeeded();
    await responsive.waitForTimeout(200);
    assert.equal(await responsive.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await responsive.touchscreen.tap(4, 200);
    assert.equal((await state(responsive)).visible, false);
    await responsive.screenshot({ path: `${evidence}/touch-${width}.png` });
    await responsive.close();
  }
  checks.push('V4 tablet, mobile and short landscape retain native touch and viewport bounds');
  const navigationPage = await open();
  const inspectedPreview = navigationPage.locator('.project-visual').first();
  await inspectedPreview.hover();
  await navigationPage.waitForTimeout(150);
  const inspectedBox = await inspectedPreview.boundingBox();
  await navigationPage.mouse.move(inspectedBox.x + inspectedBox.width / 2 + 2, inspectedBox.y + inspectedBox.height / 2 + 2);
  await navigationPage.waitForFunction(() => __portfolioInteractions.getState().optical);
  await inspectedPreview.click();
  await navigationPage.waitForURL('**/projects/srmedu.html');
  await navigationPage.goBack();
  await navigationPage.waitForFunction(() => window.__portfolioInteractions);
  assert.equal((await state(navigationPage)).optical, false);
  assert.equal(await navigationPage.locator('.signature-native-hidden').count(), 0);
  await navigationPage.close();
  checks.push('V4 active lens preserves real project navigation and Back cleanup');
  const fallback = await browser.newPage();
  await fallback.route('**/interaction-system.css*', route => route.abort());
  await fallback.goto('http://127.0.0.1:4173/#work');
  await fallback.locator('[data-filter="research"]').click();
  assert.equal(await fallback.locator('.project-card:visible').count(), 1);
  assert.equal(await fallback.locator('.signature-native-hidden').count(), 0);
  assert.equal(await fallback.locator('.signature-pointer').count(), 0);
  await fallback.close();
  checks.push('V4 stylesheet failure retains native cursor and normal controls');
}
