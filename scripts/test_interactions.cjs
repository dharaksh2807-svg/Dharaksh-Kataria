/* Signature input acceptance against the production HTTP entry point. */
'use strict';
const { chromium, firefox, webkit } = require('playwright');
const browserName = process.env.PORTFOLIO_BROWSER || 'chromium';
const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4173';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = 'test-results/interactions';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await ({ chromium, firefox, webkit })[browserName].launch({ executablePath: process.env.PORTFOLIO_BROWSER_EXECUTABLE_PATH || undefined });
  const checks = [];
  const errors = [];
  const latency = [];
  async function open(options = {}, hash = '#work') {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/' + hash);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => window.__portfolioInteractions);
    return page;
  }
  const state = page => page.evaluate(() => window.__portfolioInteractions.getState());
  try {
    await verifyRootCause(open, state, checks, browser);
    if (process.env.PORTFOLIO_ROOT_CAUSE_ONLY) {
      assert.deepEqual(errors, []);
      fs.writeFileSync(`${out}/root-cause-${browserName}.json`, JSON.stringify({ checks, errors }, null, 2));
      console.log(JSON.stringify({ checks, errors }, null, 2));
      return;
    }
    if (browserName !== 'chromium' || process.env.PORTFOLIO_TARGETED_ONLY) {
      await verifyTargeted(open, state, checks, browser);
      assert.deepEqual(errors, []);
      fs.writeFileSync(`${out}/targeted-${browserName}.json`, JSON.stringify({ checks, errors }, null, 2));
      console.log(JSON.stringify({ checks, errors }, null, 2));
      return;
    }
    const page = await open();
    // Sample idle cursor work after the finite first-visit Kio greeting settles.
    await page.waitForFunction(() => {
      if (!document.getElementById('kioLaunchHint')) return true;
      const prefs = JSON.parse(localStorage.getItem('dk-kio-preferences-v6') || '{}');
      return prefs.greeted && !document.getElementById('kioGuide').classList.contains('kio-welcome');
    });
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
    await page.waitForFunction(() => {
      const current = __portfolioInteractions.getState();
      return !current.dwell && !current.pending;
    });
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
    await verifySelected(open, state, checks, browser);
    await verifyIntegration(open, state, checks, browser);
    await verifyTargeted(open, state, checks, browser);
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
  const boundary = await page.locator('.signature-lens').evaluate(node => {
    const box = node.getBoundingClientRect();
    return { x: box.x, y: box.y, clip: getComputedStyle(node).clipPath.match(/[\d.]+/g).map(Number) };
  });
  assert(Math.abs(boundary.x + 60 - (bounds.x + 3)) < .05);
  assert(Math.abs(boundary.y + 60 - (bounds.y + 3)) < .05);
  assert(boundary.x + boundary.clip[3] >= bounds.x - .05 && boundary.y + boundary.clip[0] >= bounds.y - .05);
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
  await casePage.goto(origin + '/projects/srmedu.html');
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
  await casePage.goto(origin + '/#work');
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
  await fallback.goto(origin + '/#work');
  await fallback.locator('[data-filter="research"]').click();
  assert.equal(await fallback.locator('.project-card:visible').count(), 1);
  assert.equal(await fallback.locator('.signature-native-hidden').count(), 0);
  assert.equal(await fallback.locator('.signature-pointer').count(), 0);
  await fallback.close();
  checks.push('V4 stylesheet failure retains native cursor and normal controls');
}

async function verifySelected(open, state, checks, browser) {
  const evidence = 'test-results/selected-refinements';
  fs.mkdirSync(evidence, { recursive: true });
  const page = await open();
  const preview = page.locator('.project-visual').first();
  const image = preview.locator('img');
  await preview.scrollIntoViewIfNeeded();
  await page.mouse.move(4, 200);
  await page.waitForTimeout(650);
  const outer = await preview.boundingBox();
  const original = await image.boundingBox();
  await page.mouse.move(outer.x + outer.width * .06, outer.y + outer.height * .08);
  await page.waitForTimeout(450);
  const depth = await image.evaluate(node => ({ scale: parseFloat(getComputedStyle(node).scale), translate: getComputedStyle(node).translate, duration: getComputedStyle(node).transitionDuration }));
  assert(Math.abs(depth.scale - 1.035) < .001);
  assert.match(depth.duration, /0.42s/);
  const stationary = await preview.boundingBox();
  for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(stationary[key] - outer[key]) < .05);
  const enlarged = await image.boundingBox();
  assert(enlarged.x <= original.x && enlarged.y <= original.y);
  assert(enlarged.x + enlarged.width >= original.x + original.width);
  assert(enlarged.y + enlarged.height >= original.y + original.height);
  await page.screenshot({ path: `${evidence}/depth.png` });
  await page.waitForFunction(() => __portfolioInteractions.getState().optical);
  assert.equal(await image.evaluate(node => getComputedStyle(node).scale), '1');
  await page.mouse.move(4, 200);
  await page.waitForTimeout(650);
  const restored = await image.boundingBox();
  for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(restored[key] - original[key]) < .05);
  checks.push('Selected 6A image-only 1.035x depth, stationary bounds, safe edges, lens coordination and exact restoration');

  const primary = page.locator('#about .button-light');
  await primary.scrollIntoViewIfNeeded();
  await page.mouse.move(4, 200);
  await page.waitForTimeout(400);
  const hitbox = await primary.boundingBox();
  await primary.hover();
  await page.waitForTimeout(450);
  const swept = await primary.boundingBox();
  for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(swept[key] - hitbox[key]) < .05);
  assert.equal(await primary.locator('.signature-accent').count(), 1);
  const metal = await primary.locator('.signature-accent').evaluate(node => ({ matrix: new DOMMatrixReadOnly(getComputedStyle(node).transform).toString(), color: getComputedStyle(node.parentElement.querySelector('.signature-action-label')).color }));
  assert.equal(metal.color, 'rgb(23, 33, 28)');
  await page.screenshot({ path: `${evidence}/copper-sweep.png` });
  await page.mouse.down();
  const pressed = await primary.boundingBox();
  for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(pressed[key] - hitbox[key]) < .05);
  await page.mouse.move(4, 200);
  await page.mouse.up();
  await page.waitForTimeout(450);
  assert(await primary.locator('.signature-accent').evaluate(node => new DOMMatrixReadOnly(getComputedStyle(node).transform).m41 < -node.getBoundingClientRect().width));
  await page.keyboard.press('Tab');
  await primary.focus();
  assert.equal(await primary.evaluate(node => node.matches(':focus-visible')), true);
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${evidence}/keyboard-sweep.png` });
  await page.locator('#motionSwitch').click();
  await primary.focus();
  assert.equal(await primary.locator('.signature-accent').evaluate(node => getComputedStyle(node).display), 'none');
  await page.locator('#motionSwitch').click();
  checks.push('Selected 8B single metallic inset, fixed hover/press hitboxes, keyboard fill, retraction and motion fallback');

  await page.locator('#archiveSearch').focus();
  await page.keyboard.press('Control+k');
  assert.equal(await page.locator('#commandPalette').isVisible(), false);
  await page.locator('.project-xray summary').first().focus();
  await page.keyboard.press('Control+k');
  assert.equal(await page.locator('#commandPalette').isVisible(), false);
  await page.locator('#searchTrigger').focus();
  await page.keyboard.press('Control+Shift+k');
  assert.equal(await page.locator('#commandPalette').isVisible(), false);
  await page.keyboard.press('Control+k');
  await page.waitForFunction(() => document.activeElement.id === 'paletteInput');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#paletteInput').getAttribute('aria-activedescendant'), 'palette-result-1');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.locator('#paletteInput').getAttribute('aria-activedescendant'), 'palette-result-0');
  await page.locator('#paletteInput').fill('Live visualization');
  await page.evaluate(() => {
    window.signatureNativeKeys = [];
    document.addEventListener('keydown', event => {
      if (event.key === 'Home' || event.key === 'End') window.signatureNativeKeys.push({ key: event.key, prevented: event.defaultPrevented });
    });
  });
  await page.keyboard.press('Home');
  await page.keyboard.press('End');
  assert.deepEqual(await page.evaluate(() => window.signatureNativeKeys), [{ key: 'Home', prevented: false }, { key: 'End', prevented: false }]);
  assert.match(await page.locator('.palette-footer').innerText(), /SELECT/);
  assert.match(await page.locator('.palette-footer').innerText(), /Ctrl K/);
  await page.screenshot({ path: `${evidence}/search-shortcuts.png` });
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'searchTrigger');
  await page.keyboard.press('Meta+k');
  await page.locator('#paletteInput').fill('Live visualization');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#motion-lab details').evaluate(node => node.open), true);
  assert.equal(await page.locator('#commandPalette').isVisible(), false);
  checks.push('Selected 15 existing palette shortcuts/hints, result activation, native Home/End, modifier/field/inspector exclusions and focus restoration');

  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.scrollSurface), 'ivory');
  const native = await page.evaluate(() => ({ color: getComputedStyle(document.documentElement).scrollbarColor, width: getComputedStyle(document.documentElement).scrollbarWidth }));
  assert.match(native.color, /238, 232, 220/);
  assert.equal(native.width, 'auto');
  assert.equal(await page.locator('.cp-chapters-progress').count(), 0);
  await page.close();
  const casePage = await browser.newPage();
  await casePage.goto(origin + '/projects/srmedu.html');
  await casePage.waitForSelector('.cp-chapters-progress', { state: 'attached' });
  assert.equal(await casePage.locator('.cp-chapters-progress').count(), 1);
  assert.equal(await casePage.locator('.cp-chapters-progress').evaluate(node => getComputedStyle(node).height), '2px');
  assert.equal(await casePage.locator('.cp-chapters-progress').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(149, 97, 60)');
  await casePage.screenshot({ path: `${evidence}/case-progress.png` });
  await casePage.close();
  checks.push('Selected 10 native surface-aware scrollbar with unchanged width and one copper case progress bar');

  const touch = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const button = touch.locator('.project-case-open').first();
  await button.scrollIntoViewIfNeeded();
  await touch.waitForTimeout(200);
  const box = await button.boundingBox();
  const client = await touch.context().newCDPSession(touch);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] });
  await touch.waitForTimeout(200);
  await touch.screenshot({ path: `${evidence}/touch-sweep.png` });
  assert.equal((await state(touch)).visible, false);
  await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  assert.equal(await touch.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await touch.locator('#menuToggle').click();
  await touch.keyboard.press('Escape');
  await touch.close();

  // Playwright normally hides native scrollbar painting in headless mode.
  // Enable it and exercise the browser's thumb, without a DOM scroll helper.
  const nativeBrowser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  try {
    const nativePage = await nativeBrowser.newPage({ viewport: { width: 1440, height: 900 } });
    await nativePage.goto(origin + '/#nameOpening');
    await nativePage.mouse.wheel(0, 150);
    await nativePage.waitForTimeout(150);
    const beforeDrag = await nativePage.evaluate(() => scrollY);
    await nativePage.screenshot({ path: `${evidence}/native-scrollbar.png` });
    await nativePage.mouse.move(1437, 20);
    await nativePage.mouse.down();
    await nativePage.mouse.move(1437, 400, { steps: 12 });
    await nativePage.mouse.up();
    await nativePage.waitForTimeout(200);
    assert((await nativePage.evaluate(() => scrollY)) > beforeDrag + 100);
    await nativePage.close();
  } finally { await nativeBrowser.close(); }
  checks.push('Selected native Chromium scrollbar thumb dragging moves the document with overlay painting enabled');
}

async function verifyIntegration(open, state, checks, browser) {
  const evidence = 'test-results/integration-audit/after';
  fs.mkdirSync(evidence, { recursive: true });
  const page = await open();
  const preview = page.locator('.project-visual').first();
  await preview.hover({ position: { x: 60, y: 90 } });
  await page.waitForFunction(() => __portfolioInteractions.getState().mode === 'view' && document.querySelector('.project-visual.signature-light-on'));
  const light = await preview.evaluate(node => ({
    background: getComputedStyle(node, '::after').backgroundImage,
    x: node.style.getPropertyValue('--signature-light-x'),
    staleX: node.style.getPropertyValue('--light-x'),
    duplicate: node.querySelectorAll('.signature-light').length,
  }));
  assert.match(light.background, /radial-gradient/);
  assert.notEqual(light.x, '');
  assert.equal(light.staleX, '');
  assert.equal(light.duplicate, 0);
  await page.screenshot({ path: `${evidence}/spotlight.png` });
  await page.waitForFunction(() => __portfolioInteractions.getState().optical);
  await page.mouse.wheel(0, 20);
  await page.waitForFunction(() => !__portfolioInteractions.getState().optical);
  await page.waitForFunction(() => __portfolioInteractions.getState().optical);
  await page.mouse.move(4, 200);
  await page.route('**/*signature-late*', async route => {
    const response = await route.fetch();
    await new Promise(resolve => setTimeout(resolve, 250));
    await route.fulfill({ response });
  });
  await preview.locator('img').evaluate(node => { node.src = node.src + '?signature-late'; });
  await preview.hover({ position: { x: 60, y: 90 } });
  await page.waitForFunction(() => __portfolioInteractions.getState().optical);
  for (const mode of ['optical', 'view', 'drag']) {
    if (mode === 'view') {
      await page.mouse.move(4, 200);
      await preview.hover({ position: { x: 90, y: 110 } });
    }
    if (mode === 'drag') {
      const rail = page.locator('#timelineRail');
      await rail.scrollIntoViewIfNeeded();
      const box = await rail.boundingBox();
      await page.mouse.move(box.x + box.width * .7, box.y + 10);
    }
    await page.waitForFunction(mode => {
      const current = __portfolioInteractions.getState();
      return current.mode === mode && current.visible && !current.pending;
    }, mode);
    const pointer = await page.evaluate(() => {
      const root = document.querySelector('.signature-pointer');
      const ring = root.querySelector('.signature-pointer-ring');
      const dot = getComputedStyle(ring, '::before');
      const box = ring.getBoundingClientRect();
      const matrix = new DOMMatrixReadOnly(getComputedStyle(root.firstElementChild).transform);
      return { dot: dot.display, size: parseFloat(dot.width), error: Math.hypot(box.x + box.width / 2 - matrix.m41, box.y + box.height / 2 - matrix.m42), native: getComputedStyle(document.elementFromPoint(matrix.m41, matrix.m42)).cursor };
    });
    assert.notEqual(pointer.dot, 'none');
    assert(pointer.size >= 3);
    assert(pointer.error < .1);
    assert.equal(pointer.native, 'none');
  }
  const button = page.locator('#about .button-light');
  await button.hover();
  await page.waitForFunction(() => __portfolioInteractions.getState().visible);
  const handoff = await button.evaluate(node => {
    const child = node.querySelector('.signature-action-arrow');
    const box = child.getBoundingClientRect();
    child.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse', clientX: box.x + 1, clientY: box.y + 1 }));
    return { visible: !document.querySelector('.signature-pointer').hidden, native: getComputedStyle(child).cursor };
  });
  assert(handoff.visible === false || handoff.native === 'none', 'No frame contains both native and custom cursors during descendant handoff');
  await page.waitForFunction(() => __portfolioInteractions.getState().visible);
  await page.evaluate(() => {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector('#about .about-copy > p'));
    getSelection().addRange(range);
  });
  await page.waitForFunction(() => !__portfolioInteractions.getState().visible);
  assert.equal(await page.locator('.signature-native-hidden').count(), 0);
  await page.evaluate(() => getSelection().removeAllRanges());
  checks.push('Integration single computed artwork spotlight, scroll/lazy-load dwell recovery, exact VIEW/DRAG/optical center marker, descendant native handoff and immediate selection fallback');

  // Sample all four rectangle components throughout entry, press and retraction.
  // CSS foreground/background swaps are atomic, while only the inset animates.
  for (const target of await page.locator('.signature-sweep').all()) {
    await target.scrollIntoViewIfNeeded();
    await page.mouse.move(4, 200);
    await page.waitForTimeout(450);
    await target.evaluate(async node => {
      const animations = [];
      for (let part = node; part; part = part.parentElement) animations.push(...part.getAnimations());
      await Promise.all(animations.filter(animation => Number.isFinite(animation.effect.getTiming().iterations)).map(animation => animation.finished.catch(() => {})));
    });
    const before = await target.boundingBox();
    await target.hover();
    for (const delay of [20, 60, 120, 240]) {
      await page.waitForTimeout(delay);
      const sample = await target.boundingBox();
      for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(sample[key] - before[key]) < .1, `${await target.getAttribute('class')} sweep ${key}: ${before[key]} → ${sample[key]}`);
      const contrast = await renderedLabelContrast(page, target);
      assert(contrast.minimum >= 4.5, `Rendered sweep label contrast ${contrast.minimum}`);
    }
    await page.mouse.down();
    await page.waitForTimeout(120);
    const pressed = await target.boundingBox();
    for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(pressed[key] - before[key]) < .1, `${await target.getAttribute('class')} pressed ${key}: ${before[key]} → ${pressed[key]}`);
    assert.equal(await target.locator('.signature-action-label').evaluate(node => getComputedStyle(node).opacity), '1');
    await page.mouse.move(4, 200);
    await page.mouse.up();
    await page.waitForTimeout(450);
    const restored = await target.boundingBox();
    for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(restored[key] - before[key]) < .1);
  }
  checks.push('Integration all eight Copper Sweep targets preserve hover/press/release rectangles and at least 4.5:1 label contrast during the sweep');

  for (const selector of ['#archiveSearch', '.project-xray summary', '#proofTabStudy', '#timelineRail', '#nameBackToRift', '#worldReset', '#kioLaunch']) {
    const target = page.locator(selector).first();
    await target.focus();
    await page.keyboard.press('Control+k');
    assert.equal(await page.locator('#commandPalette').isVisible(), false, selector);
  }
  await page.locator('#searchTrigger').focus();
  const ignored = await page.locator('#searchTrigger').evaluate(node => [
    { key: 'k', ctrlKey: true, isComposing: true },
    { key: 'k', metaKey: true, keyCode: 229 },
    { key: 'k', ctrlKey: true, repeat: true },
  ].map(options => {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...options });
    node.dispatchEvent(event);
    return { prevented: event.defaultPrevented, open: !document.getElementById('commandPalette').hidden };
  }));
  assert(ignored.every(sample => !sample.prevented && !sample.open));
  await page.keyboard.press('Control+k');
  await page.waitForFunction(() => document.activeElement.id === 'paletteInput');
  const composition = await page.locator('#paletteInput').evaluate(node => ['ArrowDown', 'Enter', 'Escape'].map(key => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
    node.dispatchEvent(event);
    return { prevented: event.defaultPrevented, selected: node.getAttribute('aria-activedescendant'), open: !document.getElementById('commandPalette').hidden };
  }));
  assert(composition.every(sample => !sample.prevented && sample.open && sample.selected === 'palette-result-0'));
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'paletteClose');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'paletteInput');
  await page.keyboard.press('Escape');
  await page.emulateMedia({ forcedColors: 'active' });
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarColor), 'auto');
  await page.close();
  const protectedPage = await open({}, '#prooflab');
  await protectedPage.locator('#proofTabStudy').hover();
  assert.equal((await state(protectedPage)).visible, false);
  assert.equal(await protectedPage.locator('.signature-native-hidden').count(), 0);
  await protectedPage.close();
  checks.push('Integration protected scene shortcuts, IME/229/repeat handling, palette focus loop and forced-colour native scrollbar');

  const casePage = await browser.newPage();
  await casePage.goto(origin + '/projects/srmedu.html');
  await casePage.waitForSelector('.cp-chapters-progress', { state: 'attached' });
  await casePage.evaluate(() => scrollTo({ top: 800, behavior: 'instant' }));
  await casePage.waitForTimeout(150);
  const oldWidth = await casePage.locator('.cp-chapters-progress').evaluate(node => node.style.width);
  await casePage.evaluate(() => {
    const extra = document.createElement('div');
    extra.id = 'auditLateContent';
    extra.style.height = '2500px';
    document.body.append(extra);
  });
  await casePage.waitForFunction(old => {
    const width = document.querySelector('.cp-chapters-progress').style.width;
    const expected = Number((scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100).toFixed(1));
    return parseFloat(width) !== parseFloat(old) && parseFloat(width) === expected;
  }, oldWidth);
  await casePage.evaluate(() => document.getElementById('auditLateContent').remove());
  await casePage.waitForFunction(() => parseFloat(document.querySelector('.cp-chapters-progress').style.width) === Number((scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100).toFixed(1)));
  assert.equal(await casePage.locator('.cp-chapters-progress').count(), 1);
  await casePage.close();
  checks.push('Integration existing reading progress responds to document-height changes outside the article without scroll input');
}

// Hide glyphs for a background-only screenshot, then measure the pixels that
// actually sit under their rectangles. This includes ancestors and the moving inset.
async function renderedLabelContrast(page, target) {
  const sample = await target.evaluate(node => {
    const box = node.getBoundingClientRect();
    const labels = [...node.querySelectorAll('.signature-action-label')].map(label => {
      const range = document.createRange();
      range.selectNodeContents(label);
      let opacity = 1;
      for (let part = label; part; part = part.parentElement) opacity *= Number(getComputedStyle(part).opacity);
      return { color: getComputedStyle(label).color.match(/[\d.]+/g).slice(0, 3).map(Number), opacity, rects: [...range.getClientRects()].map(rect => ({ x: rect.x - box.x, y: rect.y - box.y, width: rect.width, height: rect.height })) };
    });
    let style = document.getElementById('signatureContrastCapture');
    if (!style) {
      style = document.createElement('style');
      style.id = 'signatureContrastCapture';
      style.textContent = '.signature-sweep > :not(.signature-accent),.signature-sweep::after { color:transparent!important;text-shadow:none!important } .signature-pointer { opacity:0!important }';
      document.head.append(style);
    }
    style.sheet.disabled = false;
    return { labels, clip: { x: box.x, y: box.y, width: box.width, height: box.height } };
  });
  const png = await page.screenshot({ clip: sample.clip });
  await page.evaluate(() => { document.getElementById('signatureContrastCapture').sheet.disabled = true; });
  return page.evaluate(async ({ png, labels, clip }) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + png;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const luminance = rgb => rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    let minimum = Infinity;
    let count = 0;
    const backgroundColors = new Set();
    const sx = canvas.width / clip.width;
    const sy = canvas.height / clip.height;
    for (const label of labels) for (const rect of label.rects) {
      for (let y = Math.max(0, Math.ceil(rect.y * sy)); y < Math.min(canvas.height, Math.floor((rect.y + rect.height) * sy)); y++) {
        for (let x = Math.max(0, Math.ceil(rect.x * sx)); x < Math.min(canvas.width, Math.floor((rect.x + rect.width) * sx)); x++) {
          const offset = (y * canvas.width + x) * 4;
          const background = [...pixels.slice(offset, offset + 3)];
          backgroundColors.add(background.join());
          const foreground = label.color.map((v, i) => v * label.opacity + background[i] * (1 - label.opacity));
          const a = luminance(background), b = luminance(foreground);
          minimum = Math.min(minimum, (Math.max(a, b) + .05) / (Math.min(a, b) + .05));
          count++;
        }
      }
    }
    return { minimum, count, backgroundColors: backgroundColors.size };
  }, { ...sample, png: png.toString('base64') });
}

async function verifyTargeted(open, state, checks, browser) {
  const evidence = `test-results/final-targeted/${browserName}`;
  fs.mkdirSync(evidence, { recursive: true });
  const page = await open();
  const preview = page.locator('.project-visual').first();
  const image = preview.locator('img').first();
  // An independently defined 800×600 coordinate grid. Each 20px cell encodes
  // its source x/y in red/green, allowing rendered pixels to catch a shifted sample.
  await image.evaluate(async node => {
    const canvas = document.createElement('canvas');
    canvas.width = 800; canvas.height = 600;
    const context = canvas.getContext('2d');
    for (let y = 0; y < 600; y += 20) for (let x = 0; x < 800; x += 20) {
      context.fillStyle = `rgb(${20 + x / 20 * 5},${20 + y / 20 * 7},80)`;
      context.fillRect(x, y, 20, 20);
    }
    node.src = canvas.toDataURL();
    node.style.cssText = 'width:100%;height:300px;object-fit:fill;object-position:0% 0%';
    await node.decode();
  });
  await preview.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await preview.hover({ position: { x: 120, y: 130 } });
  await page.waitForFunction(() => __portfolioInteractions.getState().optical);
  const sourceBox = await image.boundingBox();
  const visualBox = await preview.boundingBox();
  // Points within all four image edges, plus the centre.
  const left = Math.max(sourceBox.x, visualBox.x), top = Math.max(sourceBox.y, visualBox.y);
  const right = Math.min(sourceBox.x + sourceBox.width, visualBox.x + visualBox.width);
  const bottom = Math.min(sourceBox.y + sourceBox.height, visualBox.y + visualBox.height);
  for (const [name, x, y] of [
    ['left', left + 7, top + 137], ['right', right - 7, top + 137],
    ['top', left + 137, top + 7], ['bottom', left + 137, bottom - 7],
    ['centre', left + 173, top + 157],
  ]) {
    await page.mouse.move(x, y);
    await page.waitForFunction(() => __portfolioInteractions.getState().optical);
    const png = await page.screenshot();
    const pixel = await page.evaluate(async ({ png, x, y }) => {
      const image = new Image(); image.src = 'data:image/png;base64,' + png; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      const context = canvas.getContext('2d'); context.drawImage(image, 0, 0);
      // 5px from the reference avoids the 3px cursor dot and its 9px ring.
      return [...context.getImageData(Math.floor(x + 5), Math.floor(y + 2), 1, 1).data].slice(0, 3);
    }, { png: png.toString('base64'), x, y });
    const sx = (x + 5 / 1.5 - sourceBox.x) / sourceBox.width * 800;
    const sy = (y + 2 / 1.5 - sourceBox.y) / sourceBox.height * 600;
    const expected = [20 + Math.floor(sx / 20) * 5, 20 + Math.floor(sy / 20) * 7, 80];
    assert(pixel.every((v, i) => Math.abs(v - expected[i]) <= 2), `${name} source coordinate expected ${expected}, rendered ${pixel}`);
    if (name === 'left') fs.writeFileSync(`${evidence}/optical-boundary.png`, png);
  }
  // Layout shifts without scroll/resize input, including unchanged document height.
  for (const change of [
    node => { node.closest('.project-visual').style.translate = '24px 12px'; },
    node => { node.style.height = '260px'; },
    node => { node.closest('.project-card').style.marginTop = '31px'; },
    node => { const late = document.createElement('div'); late.style.height = '27px'; node.closest('.project-visual').before(late); },
  ]) {
    await image.evaluate(change);
    await page.waitForFunction(() => {
      const state = __portfolioInteractions.getState();
      if (!state.optical) return !document.querySelector('.signature-lens:not([hidden])');
      const box = document.querySelector('img[data-signature-optical]').getBoundingClientRect();
      return Math.abs(state.optics.left - box.left) < .1 && Math.abs(state.optics.top - box.top) < .1 && Math.abs(state.optics.height - box.height) < .1;
    });
  }
  await page.mouse.move(4, 200);
  await preview.hover({ position: { x: 90, y: 110 } });
  await page.waitForFunction(() => __portfolioInteractions.getState().mode === 'view');
  await preview.evaluate(node => { node.style.translate = '39px 18px'; });
  await page.waitForFunction(() => {
    const visual = document.querySelector('img[data-signature-optical]').closest('.project-visual');
    const image = visual.querySelector('img');
    const box = visual.getBoundingClientRect();
    const pointer = new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.signature-pointer-position')).transform);
    const travelX = Math.max(0, Math.min(4, image.offsetWidth * .0175 - 1));
    const travelY = Math.max(0, Math.min(4, image.offsetHeight * .0175 - 1));
    const dx = Math.max(-1, Math.min(1, (pointer.m41 - box.left) / box.width * 2 - 1)) * travelX;
    const dy = Math.max(-1, Math.min(1, (pointer.m42 - box.top) / box.height * 2 - 1)) * travelY;
    return Math.abs(parseFloat(visual.style.getPropertyValue('--signature-depth-x')) - dx) < .01 && Math.abs(parseFloat(visual.style.getPropertyValue('--signature-depth-y')) - dy) < .01;
  });
  assert.equal((await state(page)).optical, false);
  await page.waitForFunction(() => __portfolioInteractions.getState().optical);
  await preview.evaluate(node => {
    node.style.transition = 'translate 200ms linear';
    node.style.translate = '45px 20px';
  });
  await page.waitForFunction(() => !__portfolioInteractions.getState().optical);
  await page.waitForFunction(() => __portfolioInteractions.getState().optical);
  await preview.evaluate(node => { node.style.transition = 'none'; });
  await page.waitForFunction(() => !__portfolioInteractions.getState().pending);
  const idle = (await state(page)).renders;
  await page.waitForTimeout(700);
  assert.equal((await state(page)).renders, idle, 'Geometry observers perform no idle rendering');
  checks.push(`${browserName} independently encoded source pixels at four optical boundaries, layout/size/content/transform invalidation and idle rendering`);

  for (const mode of ['view', 'optical', 'external', 'control', 'press', 'point', 'drag']) {
    if (mode === 'view' || mode === 'optical') {
      await page.mouse.move(4, 200); await preview.hover({ position: { x: 90, y: 110 } });
    } else if (mode === 'external') await page.locator('#about .about-social').first().hover();
    else if (mode === 'control' || mode === 'press') {
      await page.locator('#about .button-light').hover();
      if (mode === 'press') await page.mouse.down();
    } else if (mode === 'point') await page.locator('#about').hover({ position: { x: 8, y: 20 } });
    else {
      const rail = page.locator('#timelineRail'); await rail.scrollIntoViewIfNeeded();
      const box = await rail.boundingBox(); await page.mouse.move(box.x + box.width * .7, box.y + 10);
    }
    await page.waitForFunction(mode => __portfolioInteractions.getState().mode === mode && __portfolioInteractions.getState().visible, mode);
    // Let the finite size transition settle before measuring its centre.
    await page.waitForTimeout(170);
    const marker = await page.locator('.signature-pointer-ring').evaluate(node => {
      const dot = getComputedStyle(node, '::before');
      const ring = node.getBoundingClientRect();
      const position = new DOMMatrixReadOnly(getComputedStyle(node.parentElement).transform);
      return { display: dot.display, width: parseFloat(dot.width), error: Math.hypot(ring.x + ring.width / 2 - position.m41, ring.y + ring.height / 2 - position.m42) };
    });
    assert.notEqual(marker.display, 'none', mode); assert(marker.width >= 3, mode); assert(marker.error < .1, mode);
    if (mode === 'external') await page.screenshot({ path: `${evidence}/external-precision.png` });
    if (mode === 'press') await page.mouse.up();
  }
  await page.locator('#archiveSearch').hover();
  assert.equal((await state(page)).visible, false);
  assert.equal(await page.locator('.signature-native-hidden').count(), 0);
  for (const preference of ['reduce', 'no-preference']) {
    await page.emulateMedia({ reducedMotion: preference });
    await page.locator('#about .button-light').hover();
    if (preference === 'reduce') {
      assert.equal((await state(page)).visible, false);
      assert.equal(await page.locator('.signature-native-hidden').count(), 0);
      await page.screenshot({ path: `${evidence}/reduced-motion.png` });
    }
  }
  await page.locator('.nav-link[href="#work"]').click(); await page.waitForTimeout(900);
  const inactive = page.locator('.nav-link:not(.is-current)').first();
  await inactive.hover(); await page.waitForTimeout(400);
  assert(await inactive.evaluate(node => parseFloat(getComputedStyle(node, '::after').width) > 10));
  await page.keyboard.press('Tab'); await inactive.focus();
  assert(await inactive.evaluate(node => node.matches(':focus-visible') && parseFloat(getComputedStyle(node).outlineWidth) > 0));
  assert.equal(await page.locator('.nav-link.is-current').evaluate(node => parseFloat(getComputedStyle(node, '::after').width)), 0);
  assert.equal(await page.locator('.signature-nav-line').count(), 1);
  await page.screenshot({ path: `${evidence}/navigation-focus.png` });
  await page.locator('#archiveSearch').focus();
  checks.push(`${browserName} all seven precise cursor states, immediate native/input/reduced-motion fallback and navigation hover/focus with one active indicator`);

  const contrasts = [];
  for (const target of await page.locator('.signature-sweep').all()) {
    await target.scrollIntoViewIfNeeded(); await page.mouse.move(4, 200); await page.waitForTimeout(700);
    await target.evaluate(async node => {
      const animations = [];
      for (let part = node; part; part = part.parentElement) animations.push(...part.getAnimations());
      await Promise.all(animations.filter(animation => Number.isFinite(animation.effect.getTiming().iterations)).map(animation => animation.finished.catch(() => {})));
    });
    const before = await target.boundingBox();
    const name = await target.getAttribute('class');
    const baseline = await renderedLabelContrast(page, target);
    assert(baseline.count > 0 && baseline.minimum >= 4.5, `${name} resting contrast ${baseline.minimum}`);
    for (const phase of ['entry', 'retraction']) {
      if (phase === 'entry') await target.hover();
      else await page.mouse.move(4, 200);
      await page.waitForFunction(() => !__portfolioInteractions.getState().pending);
      await target.evaluate(async node => {
        window.signatureSweepAnimations = node.getAnimations({ subtree: true }).filter(animation => Number.isFinite(animation.effect.getTiming().iterations));
        window.signatureSweepAnimations.forEach(animation => animation.pause());
        await new Promise(requestAnimationFrame);
      });
      for (const time of [0, 40, 100, 190, 280, 379, 450]) {
        await target.evaluate(async (node, time) => {
          window.signatureSweepAnimations.forEach(animation => { animation.currentTime = time; });
          // Commit the paused frame to WebKit's compositor before capturing pixels.
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
        }, time);
        const box = await target.boundingBox();
        for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(before[key] - box[key]) < .1, `${name} ${phase} ${time} ${key}`);
        const contrast = await renderedLabelContrast(page, target);
        contrasts.push({ name, phase, time, ...contrast });
        if (phase === 'entry' && time === 450) assert(contrast.backgroundColors > 16, `${name} metallic sweep must be painted beneath the label`);
        assert(contrast.count > 0 && contrast.minimum >= 4.5, `${name} ${phase} ${time} rendered contrast ${contrast.minimum}`);
        if (time === 190 && name.includes('contact-resume')) await page.screenshot({ path: `${evidence}/contact-resume-${phase}.png` });
      }
      await page.evaluate(() => window.signatureSweepAnimations.forEach(animation => animation.finish()));
    }
    await target.hover(); await page.mouse.down();
    const pressed = await target.boundingBox();
    for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(before[key] - pressed[key]) < .1, `${name} pressed ${key}`);
    await page.mouse.move(4, 200); await page.mouse.up();
  }
  fs.writeFileSync(`${evidence}/sweep-contrast.json`, JSON.stringify(contrasts, null, 2));
  checks.push(`${browserName} all eight sweep targets, actual background pixels throughout entry/retraction and all four stationary hitbox coordinates`);
  await page.close();

  for (const width of [1440, 390]) {
    const casePage = await browser.newPage({ viewport: { width, height: 900 } });
    await casePage.goto(origin + '/projects/srmedu.html');
    await casePage.evaluate(() => document.fonts.ready);
    await casePage.waitForSelector('.cp-chapters-progress', { state: 'attached' });
    for (const destination of ['.cp-header', '.cp-intro', '.cp-media']) {
      await casePage.locator(destination).scrollIntoViewIfNeeded(); await casePage.waitForTimeout(250);
      const geometry = await casePage.evaluate(() => {
        const track = document.querySelector('.cp-chapters-track').getBoundingClientRect();
        const chapter = document.querySelector('.cp-chapters').getBoundingClientRect();
        const header = document.querySelector('.cp-header').getBoundingClientRect();
        return { top: track.top, bottom: track.bottom, expected: Math.max(0, header.bottom - 2, chapter.top <= 0 ? chapter.bottom - 2 : 0), fill: getComputedStyle(document.querySelector('.cp-chapters-progress')).backgroundColor, track: getComputedStyle(document.querySelector('.cp-chapters-track')).backgroundColor };
      });
      assert(Math.abs(geometry.top - geometry.expected) < .1);
      assert.equal(geometry.fill, 'rgb(149, 97, 60)');
      assert.equal(await casePage.locator('.cp-chapters-progress').count(), 1);
    }
    const link = casePage.locator('.cp-chapters-link').filter({ hasText: 'Challenge' });
    await link.click();
    await casePage.waitForFunction(() => {
      const section = document.querySelector('.cp-intro');
      const chapter = document.querySelector('.cp-chapters').getBoundingClientRect();
      return Math.abs(section.getBoundingClientRect().top - parseFloat(getComputedStyle(section).scrollMarginTop)) < 3 && section.querySelector('h2').getBoundingClientRect().top > chapter.bottom;
    });
    assert.match(await link.getAttribute('aria-current'), /location/);
    await casePage.screenshot({ path: `${evidence}/reading-${width}.png` });
    const gallery = casePage.locator('.cp-gallery-open').first();
    await gallery.scrollIntoViewIfNeeded(); await gallery.click();
    await casePage.waitForSelector('dialog[open]');
    assert(await casePage.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('dialog') !== null));
    await casePage.screenshot({ path: `${evidence}/gallery-dialog-${width}.png` });
    await casePage.keyboard.press('Escape');
    await casePage.close();
  }
  const mobile = await open({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await mobile.locator('#contact .contact-resume').scrollIntoViewIfNeeded();
  await mobile.touchscreen.tap(4, 200);
  assert.equal((await state(mobile)).visible, false);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await mobile.screenshot({ path: `${evidence}/mobile-contact.png` });
  await mobile.close();
  checks.push(`${browserName} desktop/mobile copper progress placement, chapter navigation, top-layer gallery dialogs and native touch`);
}

async function verifyRootCause(open, state, checks, browser) {
  const evidence = `screenshots/v4_1/after/${browserName}`;
  fs.mkdirSync(evidence, { recursive: true });
  const hash = require('node:crypto').createHash('sha256');
  for (const asset of ['interaction-system.css', 'interaction-system.js']) hash.update(asset).update('\0').update(fs.readFileSync(`site/${asset}`)).update('\0');
  const version = hash.digest('hex').slice(0, 16);
  const html = fs.readFileSync('site/index.html', 'utf8');
  for (const extension of ['css', 'js']) assert(html.includes(`interaction-system.${extension}?v=${version}`), 'Input assets share a version derived from their deployed bytes');
  const page = await open({ hasTouch: true }, '#about');
  page.setDefaultTimeout(10000);
  await page.locator('#about .button-light').hover();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${evidence}/button.png` });
  await page.locator('#about h2').hover();
  await page.screenshot({ path: `${evidence}/text.png` });
  await page.locator('.project-visual').first().hover();
  await page.waitForTimeout(180);
  await page.screenshot({ path: `${evidence}/image.png` });
  await page.evaluate(() => {
    const fixture = document.createElement('section');
    fixture.id = 'cursorRepairFixture';
    fixture.style.cssText = 'position:fixed;left:160px;top:180px;width:400px;height:430px;z-index:900;background:#151b19;color:#f4ebdd;padding:20px;isolation:isolate';
    fixture.innerHTML = `<h2 style="font:24px/1.5 sans-serif;height:50px">Selectable heading</h2>
      <p style="font:18px/1.5 sans-serif;height:50px">Selectable paragraph</p>
      <span id="decorativeSpan" style="display:block;width:100%;height:25px;user-select:none">Decoration</span>
      <a id="repairLink" href="#about" style="display:block;padding:10px">Link <span>nested label</span></a>
      <button id="repairButton" style="display:block;width:260px;height:54px;background:#27382e;color:#f4ebdd">Press <span>label</span><svg width="20" height="20" aria-hidden="true"><path d="M1 1L19 10L1 19Z" stroke="currentColor"/></svg></button>
      <input aria-label="Cursor fixture input"><div contenteditable="true">Editable</div>
      <div id="repairSurface" style="position:absolute;right:10px;bottom:10px;width:70px;height:70px"></div>`;
    document.body.append(fixture);
  });
  const fixture = page.locator('#cursorRepairFixture');
  const surface = page.locator('#repairSurface');
  async function assertCursor(visible, mode) {
    const call = new Error(`Expected cursor ${visible} ${mode || ""}`);
    try {
      await page.waitForFunction(visible => __portfolioInteractions.getState().visible === visible, visible);
    } catch (error) {
      console.error(await page.evaluate(() => ({ state: __portfolioInteractions.getState(), target: document.querySelector(".signature-native-hidden")?.outerHTML, selection: getSelection().toString(), active: document.activeElement.outerHTML.slice(0, 200) })));
      throw call;
    }
    assert.equal(await page.locator('.signature-native-hidden').count(), visible ? 1 : 0);
    if (mode) assert.equal((await state(page)).mode, mode);
  }
  for (const selector of ['h2', 'p']) {
    const text = fixture.locator(selector);
    const glyph = await text.evaluate(node => {
      const range = document.createRange(); range.setStart(node.firstChild, 2); range.setEnd(node.firstChild, 3);
      const box = range.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
    await page.mouse.move(glyph.x, glyph.y); await assertCursor(false);
    const box = await text.boundingBox();
    await text.hover({ position: { x: box.width - 5, y: 20 } }); await assertCursor(true, 'point');
  }
  await page.locator('#decorativeSpan').hover(); await assertCursor(true, 'point');
  for (const selector of ['#repairLink', '#repairLink span', '#repairButton', '#repairButton span', '#repairButton svg', '#repairButton path']) {
    await page.locator(selector).hover(); await assertCursor(true, 'control');
  }
  // Sample inside the pointer event itself, before any scheduled animation frame.
  const handoffs = await page.evaluate(() => {
    const samples = [];
    for (const node of document.querySelectorAll('#repairButton span,#repairButton svg,#repairLink span,#repairSurface')) {
      const box = node.getBoundingClientRect();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      node.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse', clientX: x, clientY: y }));
      const matrix = new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.signature-pointer-position')).transform);
      samples.push({ visible: __portfolioInteractions.getState().visible, native: getComputedStyle(node).cursor, count: document.querySelectorAll('.signature-native-hidden').length, error: Math.hypot(matrix.m41 - x, matrix.m42 - y) });
    }
    return samples;
  });
  assert(handoffs.every(sample => sample.visible && sample.native === 'none' && sample.count === 1 && sample.error < .1), JSON.stringify(handoffs));
  for (const selector of ['input', '[contenteditable]']) {
    await fixture.locator(selector).hover(); await assertCursor(false);
  }
  const selectionBox = await fixture.locator('p').evaluate(node => {
    const range = document.createRange(); range.selectNodeContents(node);
    const box = range.getBoundingClientRect(); return { x: box.x, y: box.y, width: box.width, height: box.height };
  });
  await page.mouse.move(selectionBox.x + 2, selectionBox.y + selectionBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(selectionBox.x + selectionBox.width - 2, selectionBox.y + selectionBox.height / 2, { steps: 8 });
  await page.mouse.up();
  assert((await page.evaluate(() => getSelection().toString())).length > 10, 'Native mouse drag still selects page text');
  await assertCursor(false);
  await page.evaluate(() => getSelection().removeAllRanges());
  await fixture.locator('p').evaluate(node => {
    const range = document.createRange(); range.selectNodeContents(node); getSelection().addRange(range);
  });
  await surface.hover(); await assertCursor(false);
  assert.match(await page.evaluate(() => getSelection().toString()), /Selectable/);
  await page.evaluate(() => getSelection().removeAllRanges());
  await surface.hover(); await assertCursor(true);
  for (const event of ['blur', 'pagehide']) {
    await page.evaluate(event => window.dispatchEvent(new Event(event)), event);
    await assertCursor(false); await surface.hover(); await assertCursor(true);
  }
  await page.setViewportSize({ width: 1430, height: 900 }); await assertCursor(false);
  await surface.hover(); await assertCursor(true);
  await page.evaluate(() => { const dialog = document.createElement('dialog'); dialog.id = 'repairDialog'; dialog.innerHTML = '<button>Close</button>'; document.body.append(dialog); dialog.showModal(); });
  await assertCursor(false);
  await page.evaluate(() => { document.getElementById('repairDialog').close(); document.getElementById('repairDialog').remove(); });
  await surface.hover(); await assertCursor(true);
  checks.push(`${browserName} glyph/whitespace classification, links, nested labels/icons, synchronous zero-gap handoffs, fields, selection, blur/pagehide, resize and dynamic dialog recovery`);

  // Decode actual composited screenshots, including border antialiasing.
  async function pixelDifference(before, after) {
    return page.evaluate(async ({ before, after }) => {
      const arrays = [];
      for (const png of [before, after]) {
        const image = new Image(); image.src = `data:image/png;base64,${png}`; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const context = canvas.getContext('2d'); context.drawImage(image, 0, 0);
        arrays.push(context.getImageData(0, 0, image.width, image.height).data);
      }
      let changed = 0, peak = 0;
      for (let i = 0; i < arrays[0].length; i += 4) {
        const delta = Math.max(...[0, 1, 2].map(channel => Math.abs(arrays[0][i + channel] - arrays[1][i + channel])));
        if (delta > 8) changed++;
        peak = Math.max(peak, delta);
      }
      return { changed, peak };
    }, { before: before.toString('base64'), after: after.toString('base64') });
  }
  const contrast = [];
  for (const [name, background, expected] of [
    ['dark', '#151b19', 'dark'], ['ivory', '#f5f0e5', 'ivory'], ['copper', '#b37a50', 'dark'],
    ['bright-image', 'linear-gradient(90deg,#fff,#eee)', 'image'],
    ['complex-image', 'repeating-conic-gradient(#fff 0% 25%,#151b19 0% 50%) 0 / 12px 12px', 'image'],
  ]) {
    await surface.evaluate((node, background) => { node.style.background = background; }, background);
    await surface.hover(); await assertCursor(true, 'point'); await page.waitForTimeout(180);
    assert.equal(await page.locator('.signature-pointer').getAttribute('data-tone'), expected);
    const box = await surface.boundingBox();
    const clip = { x: box.x + box.width / 2 - 18, y: box.y + box.height / 2 - 18, width: 36, height: 36 };
    const painted = await page.screenshot({ clip });
    await page.locator('.signature-pointer').evaluate(node => { node.style.opacity = '0'; });
    const bare = await page.screenshot({ clip });
    await page.locator('.signature-pointer').evaluate(node => { node.style.removeProperty('opacity'); });
    const pixels = await pixelDifference(bare, painted);
    assert(pixels.changed > 35 && pixels.peak > 65, `${name} cursor visibly separates from rendered background ${JSON.stringify(pixels)}`);
    contrast.push({ name, expected, ...pixels });
    fs.writeFileSync(`${evidence}/contrast-${name}.png`, painted);
  }
  checks.push(`${browserName} rendered champagne marker visibility on dark, ivory, copper, bright and complex backgrounds`);
  const control = page.locator('#repairButton');
  const box = await control.boundingBox();
  const point = { x: box.x + 20, y: box.y + box.height / 2 };
  const clip = { x: point.x - 24, y: point.y - 24, width: 48, height: 48 };
  async function pointer(type, extra = {}) {
    return control.evaluate((node, { type, point, extra }) => {
      const event = new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 41, isPrimary: true, button: 0, clientX: point.x, clientY: point.y, ...extra });
      node.dispatchEvent(event); return event.defaultPrevented;
    }, { type, point, extra });
  }
  await page.mouse.move(5, 150);
  const rest = await page.screenshot({ clip });
  assert.equal(await pointer('pointerdown'), false);
  assert.equal((await state(page)).visible, false);
  const held = await page.screenshot({ clip });
  assert((await pixelDifference(rest, held)).changed > 25, 'Held touch ring is actually rendered');
  fs.writeFileSync(`${evidence}/touch-press.png`, held);
  assert.equal(await page.locator('.signature-tap,.interaction-pulse').count(), 1);
  await pointer('pointerup');
  await page.locator('.signature-tap').evaluate(node => { const animation = node.getAnimations()[0]; animation.pause(); animation.currentTime = 120; });
  const release = await page.screenshot({ clip });
  assert((await pixelDifference(held, release)).changed > 20, 'Release paints an expanding/fading ring');
  fs.writeFileSync(`${evidence}/touch-release.png`, release);
  await page.locator('.signature-tap').evaluate(node => node.getAnimations()[0].finish());
  await page.waitForFunction(() => !document.querySelector('.signature-tap'));
  assert.equal((await pixelDifference(rest, await page.screenshot({ clip }))).changed, 0, 'Release returns to original pixels');
  await pointer('pointerdown');
  await pointer('pointermove', { clientX: point.x + 12 });
  assert.equal((await state(page)).pressed, false);
  assert.equal(await page.locator('.signature-pressed').count(), 0);
  await page.locator('.signature-tap').evaluate(node => { const animation = node.getAnimations()[0]; animation.pause(); animation.currentTime = 60; });
  const cancelled = await page.screenshot({ clip });
  assert((await pixelDifference(held, cancelled)).changed > 20, 'Movement cancellation renders a restrained fade');
  fs.writeFileSync(`${evidence}/touch-movement-cancel.png`, cancelled);
  await page.locator('.signature-tap').evaluate(node => node.getAnimations()[0].finish());
  await page.waitForFunction(() => !document.querySelector('.signature-tap'));
  for (const event of ['pointercancel', 'lostpointercapture']) {
    await pointer('pointerdown'); await pointer(event);
    await page.waitForFunction(() => !document.querySelector('.signature-tap'));
    assert.equal((await state(page)).pressed, false);
    assert.equal(await page.locator('.signature-pressed').count(), 0);
  }
  await pointer('pointerdown'); await pointer('pointerdown', { pointerId: 42, isPrimary: false });
  assert.equal(await page.locator('.signature-tap').count(), 0, 'Second contact cancels the decoration for pinch');
  await pointer('pointerup');
  await control.hover(); await assertCursor(true);
  await pointer('pointerdown'); await assertCursor(false);
  await pointer('pointercancel');
  await control.hover(); await assertCursor(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pointer('pointerdown');
  assert.equal(await page.locator('.signature-tap').count(), 0);
  await assertCursor(false);
  assert.equal((await pixelDifference(rest, await page.screenshot({ clip }))).changed, 0, 'Reduced motion paints no touch ornament');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await fixture.evaluate(node => node.remove());
  const pulse = page.locator('[data-filter="all"]');
  await pulse.scrollIntoViewIfNeeded(); await page.waitForTimeout(250);
  await pulse.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 51, isPrimary: true, button: 0 });
  assert.equal(await page.locator('.signature-tap').count(), 0);
  await pulse.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 51, isPrimary: true, button: 0 });
  const pulseBox = await pulse.boundingBox();
  const pulseClip = { x: pulseBox.x, y: pulseBox.y, width: pulseBox.width, height: pulseBox.height };
  const noPulse = await page.screenshot({ clip: pulseClip });
  await pulse.evaluate(node => node.click());
  assert.equal(await page.locator('.interaction-pulse').count(), 1);
  await page.locator('.interaction-pulse').evaluate(async node => {
    const animation = node.getAnimations()[0]; animation.pause(); animation.currentTime = 40;
    await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
  });
  const pulsePixels = await page.screenshot({ clip: pulseClip });
  assert((await pixelDifference(noPulse, pulsePixels)).changed > 10, 'Existing click pulse remains rendered');
  fs.writeFileSync(`${evidence}/existing-click-pulse.png`, pulsePixels);
  await page.locator('.interaction-pulse').evaluate(node => node.getAnimations()[0].finish());
  assert.equal(await page.locator('.signature-tap').count(), 0);
  await page.waitForFunction(() => !document.querySelector('.interaction-pulse'));
  const idle = (await state(page)).renders; await page.waitForTimeout(250);
  assert.equal((await state(page)).renders, idle);
  assert.equal(await page.locator('.signature-pointer').count(), 1);
  checks.push(`${browserName} rendered touch hold/release/cancellation pixels, pointercancel/capture cleanup, second contact, hybrid switching, reduced motion, single existing click pulse and idle scheduling`);
  fs.writeFileSync(`${evidence}/rendered-contrast.json`, JSON.stringify(contrast, null, 2));
  await page.close();
  const native = await browser.newPage({ javaScriptEnabled: false });
  await native.goto(origin + '/#work');
  assert.equal(await native.locator('.signature-pointer,.signature-native-hidden,.signature-tap').count(), 0);
  assert.notEqual(await native.locator('a[href]').first().evaluate(node => getComputedStyle(node).cursor), 'none');
  await native.screenshot({ path: `${evidence}/no-javascript.png` });
  await native.close();
  checks.push(`${browserName} no-JavaScript native cursor/content fallback`);
  if (browserName === 'chromium') {
    const phone = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const link = phone.locator('#allProjectsButton');
    await link.scrollIntoViewIfNeeded(); await phone.waitForTimeout(250);
    const box = await link.boundingBox();
    const point = { x: box.x + 30, y: box.y + 15 };
    const client = await phone.context().newCDPSession(phone);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    assert.equal((await state(phone)).pressed, true);
    assert.equal(await phone.locator('.signature-tap').evaluate(node => getComputedStyle(node).display), 'block');
    assert.equal(await link.evaluate(node => node.classList.contains('signature-pressed')), true);
    await phone.waitForFunction(() => getComputedStyle(document.querySelector('#allProjectsButton .signature-action-label')).translate === '0px 1px');
    await phone.screenshot({ path: `${evidence}/native-touch-press.png` });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x, y: point.y - 60 }] });
    await phone.waitForFunction(() => !__portfolioInteractions.getState().tap);
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await client.send('Input.synthesizePinchGesture', { x: 195, y: 400, scaleFactor: 1.2, gestureSourceType: 'touch' });
    assert((await phone.evaluate(() => visualViewport.scale)) > 1);
    await phone.close();
    checks.push('chromium trusted emulated touch press with immediate existing label feedback, movement cleanup and native pinch zoom');
  }
}
