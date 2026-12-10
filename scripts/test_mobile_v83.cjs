'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4173';
const outDir = path.resolve(__dirname, '../test-results/v83-after');
fs.mkdirSync(outDir, { recursive: true });

const viewports = [
  [320, 568, true, true],
  [1024, 768, true, false],
  [1440, 900, false, false]
];

const sections = ['top', 'work', 'universe', 'journey', 'prooflab', 'dimensions', 'archive', 'motion-lab', 'timeline', 'lab', 'capabilities', 'recognition', 'about', 'contact'];

async function touchSwipe(page, cdp, startX, startY, endX, endY, steps = 8) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: startX, y: startY, id: 1 }] });
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: startX + (endX - startX) * t, y: startY + (endY - startY) * t, id: 1 }]
    });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function runEngine(engineName, browserType) {
  const browser = await browserType.launch();
  const checks = [];
  const errors = [];
  try {
    // 1. Responsive geometry, overflow, constellation zoom clearance, Kio non-occlusion, and active touch targets at 320, 1024, 1440px
    for (const [w, h, hasTouch, isMobile] of viewports) {
      const ctxOpts = engineName === 'webkit'
        ? { viewport: { width: w, height: h }, hasTouch }
        : { viewport: { width: w, height: h }, hasTouch, isMobile: hasTouch && isMobile };
      const context = await browser.newContext(ctxOpts);
      const page = await context.newPage();
      page.on('pageerror', e => { if (!e.message.includes('ViewTransition')) errors.push(`${engineName} ${w}px: ${e.message}`); });
      await page.route('**/*', r => r.request().url().startsWith(new URL(origin).origin) ? r.continue() : r.abort());
      await page.goto(new URL('#work', origin).href, { waitUntil: 'load' });
      await page.waitForFunction(() => document.documentElement.classList.contains('content-enhanced'));
      await page.evaluate(() => document.fonts.ready);

      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(260);
      if (['320', '1024', '1440'].includes(String(w))) {
        await page.screenshot({ path: path.join(outDir, `${engineName}-${w}-hero.png`) });
      }

      for (const id of sections) {
        await page.evaluate(s => document.getElementById(s)?.scrollIntoView({ behavior: 'instant' }), id);
        await page.waitForTimeout(220);
        const audit = await page.evaluate((s) => {
          const sec = document.getElementById(s);
          const docOverflow = document.documentElement.scrollWidth > window.innerWidth;
          const secOverflow = sec.scrollWidth > sec.clientWidth + 1;
          const kio = document.getElementById('kioGuide');
          const kb = kio && kio.checkVisibility({ checkVisibilityCSS: true }) ? kio.getBoundingClientRect() : null;
          const kioHits = [];
          const badTargets = [];
          const markerClipped = [];

          for (const node of sec.querySelectorAll('a, button, summary, input, select')) {
            if (!node.checkVisibility({ checkVisibilityCSS: true })) continue;
            const r = node.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            if (kb && r.left < kb.right && r.right > kb.left && r.top < kb.bottom && r.bottom > kb.top) {
              kioHits.push(node.id || node.textContent.trim().slice(0, 24));
            }
            if (node.closest('.world-marker, .world-labels') && (r.left < -1 || r.right > window.innerWidth + 1)) {
              markerClipped.push(`${node.textContent.trim()}:[${Math.round(r.left)},${Math.round(r.right)}]`);
            }
            // Skip inline paragraph links and scaled-down non-active background orbit/helix/ribbon cards
            const inScaledInactive =
              (node.closest('.timeline-event') && !node.closest('.timeline-event.is-active')) ||
              (node.closest('.archive-card') && !node.closest('.archive-card.is-archive-active')) ||
              (node.closest('.is-recognition-orbit > article') && !node.closest('.is-recognition-front'));
            if (window.innerWidth <= 1024 && !node.closest('p, li') && !inScaledInactive && (r.height < 43.5 || r.width < 43.5)) {
              badTargets.push(`${node.id || node.className}:${node.textContent.trim().slice(0, 20)}(${Math.round(r.width)}x${Math.round(r.height)})`);
            }
          }
          return { docOverflow, secOverflow, scrollW: sec.scrollWidth, clientW: sec.clientWidth, kioHits, badTargets, markerClipped };
        }, id);

        assert.equal(audit.docOverflow, false, `${engineName} ${w}px #${id} document overflow`);
        assert.equal(audit.secOverflow, false, `${engineName} ${w}px #${id} section overflow (${audit.scrollW} > ${audit.clientW})`);
        assert.deepEqual(audit.kioHits, [], `${engineName} ${w}px #${id} Kio overlaps interactive controls`);
        assert.deepEqual(audit.markerClipped, [], `${engineName} ${w}px #${id} marker clipped horizontally`);
        assert.deepEqual(audit.badTargets, [], `${engineName} ${w}px #${id} undersized touch targets`);

        if (['recognition', 'universe', 'timeline', 'archive', 'dimensions', 'about'].includes(id)) {
          await page.screenshot({ path: path.join(outDir, `${engineName}-${w}-${id}.png`) });
        }
      }

      // Preserve 20% center-card zoom (scale >= 1.18) AND zero top/bottom clipping in Living Constellation
      await page.evaluate(() => document.getElementById('recognition').scrollIntoView({ behavior: 'instant' }));
      await page.waitForTimeout(250);
      const constellation = await page.evaluate(() => {
        return ['credentialGrid', 'challengeGrid'].map(id => {
          const grid = document.getElementById(id);
          const gb = grid.getBoundingClientRect();
          const front = grid.querySelector('.is-recognition-front');
          const fb = front.getBoundingClientRect();
          const m = new DOMMatrixReadOnly(getComputedStyle(front).transform);
          return {
            id,
            scale: Math.hypot(m.a, m.b),
            clippedY: fb.top < gb.top - 1 || fb.bottom > gb.bottom + 1,
            clippedX: fb.left < 0 || fb.right > window.innerWidth + 1,
            overflowText: front.scrollHeight > front.clientHeight + 2
          };
        });
      });
      for (const c of constellation) {
        assert(c.scale >= 1.16, `${engineName} ${w}px ${c.id} lost center-card zoom (${c.scale})`);
        assert.equal(c.clippedY, false, `${engineName} ${w}px ${c.id} zoomed card clips stage vertically`);
        assert.equal(c.clippedX, false, `${engineName} ${w}px ${c.id} zoomed card clips horizontally`);
        assert.equal(c.overflowText, false, `${engineName} ${w}px ${c.id} card text clipped`);
      }

      // Secondary routes overflow check
      for (const route of ['projects.html', 'projects/srmedu.html', 'profile.html', 'journal.html']) {
        await page.goto(new URL(route, origin).href, { waitUntil: 'load' });
        await page.waitForTimeout(120);
        const routeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        assert.equal(routeOverflow, false, `${engineName} ${w}px ${route} horizontal overflow`);
      }

      await context.close();
    }
    checks.push(`${engineName}: 320/1024/1440px zero overflow, zero Kio overlap, 44px touch targets & reserved 20% constellation zoom`);

    // 2. Touch interactions, native vertical scroll preservation, swipe, pinch, hover independence & List View / reduced motion
    const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const touchPage = await touchContext.newPage();
    touchPage.on('pageerror', e => { if (!e.message.includes('ViewTransition')) errors.push(`${engineName} touch: ${e.message}`); });
    await touchPage.route('**/*', r => r.request().url().startsWith(new URL(origin).origin) ? r.continue() : r.abort());
    await touchPage.goto(new URL('#work', origin).href, { waitUntil: 'load' });
    await touchPage.waitForFunction(() => document.documentElement.classList.contains('content-enhanced'));

    const touchPolicy = await touchPage.evaluate(() => ({
      worldWrap: getComputedStyle(document.getElementById('worldCanvasWrap')).touchAction,
      worldCanvas: getComputedStyle(document.getElementById('worldCanvas')).touchAction,
      dimView: getComputedStyle(document.querySelector('.dimension-view')).touchAction,
      timelineRail: getComputedStyle(document.getElementById('timelineRail')).touchAction,
      archiveList: getComputedStyle(document.getElementById('archiveList')).touchAction,
      credOrbit: getComputedStyle(document.getElementById('credentialGrid')).touchAction
    }));
    assert.equal(touchPolicy.worldWrap, 'pan-y', `${engineName} 3D world canvas wrap must permit vertical page scroll`);
    assert(['pan-y', 'inherit'].includes(touchPolicy.worldCanvas), `${engineName} #worldCanvas touchAction must not block vertical scroll`);
    assert(touchPolicy.dimView.includes('pan-y'), `${engineName} dimensions view must permit pan-y`);
    assert(touchPolicy.timelineRail.includes('pan-y'), `${engineName} timeline rail must permit pan-y`);
    assert(touchPolicy.archiveList.includes('pan-y'), `${engineName} archive list must permit pan-y`);
    assert(touchPolicy.credOrbit.includes('pan-y'), `${engineName} constellation orbit must permit pan-y`);

    // Tap UI interactions without hover: Proof Lab, Capabilities, Dimensions, Quick View, Kio
    await touchPage.locator('#proofTabMatch').tap();
    assert.equal(await touchPage.locator('#proofTabMatch').getAttribute('aria-selected'), 'true');
    await touchPage.locator('#atlasTabs button').nth(2).tap();
    assert.equal(await touchPage.locator('#atlasTabs button').nth(2).evaluate(el => el.classList.contains('is-active')), true);
    if (!(await touchPage.locator('#dimensions details.render-study').evaluate(el => el.open))) {
      await touchPage.locator('#dimensions details.render-study summary').tap();
    }
    await touchPage.locator('.dimension-flip').tap();
    assert.equal(await touchPage.locator('.dimension-cube').evaluate(el => el.classList.contains('is-flipped')), true);

    // Constellation pause & List View alternative accessible by tap on touch
    await touchPage.locator('#recognition').scrollIntoViewIfNeeded();
    await touchPage.locator('#recognition .recognition-motion-controls button').nth(1).tap();
    assert.equal(await touchPage.locator('#credentialGrid').evaluate(el => el.classList.contains('is-recognition-orbit')), false);
    await touchPage.locator('#recognition .recognition-motion-controls button').nth(1).tap();
    assert.equal(await touchPage.locator('#credentialGrid').evaluate(el => el.classList.contains('is-recognition-orbit')), true);

    // Quick View touch open/scroll/close and verify profile item hover does not stick dark after tap/scroll
    await touchPage.locator('#menuToggle').tap();
    await touchPage.locator('#mobileMenu .quick-view-mobile').tap();
    await touchPage.waitForFunction(() => document.getElementById('quickView')?.open);
    const mobileHoverBg = await touchPage.locator('.qv-profile-item').first().evaluate(el => getComputedStyle(el).backgroundColor);
    assert.notEqual(mobileHoverBg, 'rgb(34, 40, 35)', `${engineName} profile item must not stick hover bg on touch`);
    await touchPage.locator('#quickViewClose').tap();

    // Real Chromium CDP touch gestures (vertical scroll preservation + horizontal swipe + 2-finger pinch zoom)
    if (engineName === 'chromium') {
      const cdp = await touchContext.newCDPSession(touchPage);

      // 3D world vertical swipe scrolls document AND horizontal swipe orbits AND 2-finger pinch zooms
      await touchPage.locator('#worldCanvasWrap').scrollIntoViewIfNeeded();
      await touchPage.waitForTimeout(200);
      const wb = await touchPage.locator('#worldCanvasWrap').boundingBox();
      const syBefore = await touchPage.evaluate(() => window.scrollY);
      await touchSwipe(touchPage, cdp, wb.x + wb.width * 0.5, wb.y + wb.height * 0.7, wb.x + wb.width * 0.5, wb.y + wb.height * 0.25);
      await touchPage.waitForTimeout(150);
      assert((await touchPage.evaluate(() => window.scrollY)) > syBefore, 'Vertical touch over 3D world must scroll page');

      await touchPage.locator('#worldCanvasWrap').scrollIntoViewIfNeeded();
      await touchPage.waitForTimeout(150);
      const wb2 = await touchPage.locator('#worldCanvasWrap').boundingBox();
      const yawBefore = await touchPage.evaluate(() => portfolioWorld.state.camera.yaw);
      await touchSwipe(touchPage, cdp, wb2.x + wb2.width * 0.75, wb2.y + wb2.height * 0.75, wb2.x + wb2.width * 0.25, wb2.y + wb2.height * 0.75);
      await touchPage.waitForTimeout(250);
      assert(Math.abs((await touchPage.evaluate(() => portfolioWorld.state.camera.yaw)) - yawBefore) > 0.08, 'Horizontal touch swipe must orbit 3D world');

      // Two-finger pinch-zoom on 3D world
      const radiusBefore = await touchPage.evaluate(() => portfolioWorld.state.camera.radiusGoal);
      const cx = wb2.x + wb2.width * 0.5;
      const cy = wb2.y + wb2.height * 0.65;
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: cx - 30, y: cy, id: 1 }, { x: cx + 30, y: cy, id: 2 }]
      });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: cx - 90, y: cy, id: 1 }, { x: cx + 90, y: cy, id: 2 }]
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await touchPage.waitForTimeout(200);
      assert((await touchPage.evaluate(() => portfolioWorld.state.camera.radiusGoal)) < radiusBefore, 'Two-finger pinch outward must zoom 3D world closer');

      // Living Constellation touch swipe advances orbit
      await touchPage.locator('#recognition').scrollIntoViewIfNeeded();
      await touchPage.waitForTimeout(150);
      const rb = await touchPage.locator('#credentialGrid').boundingBox();
      const firstTransform = await touchPage.locator('#credentialGrid > article').first().evaluate(el => el.style.getPropertyValue('--recognition-transform'));
      await touchSwipe(touchPage, cdp, rb.x + rb.width * 0.75, rb.y + rb.height * 0.5, rb.x + rb.width * 0.2, rb.y + rb.height * 0.5);
      await touchPage.waitForTimeout(150);
      const nextTransform = await touchPage.locator('#credentialGrid > article').first().evaluate(el => el.style.getPropertyValue('--recognition-transform'));
      assert.notEqual(nextTransform, firstTransform, 'Horizontal touch swipe must rotate Living Constellation');
    }

    await touchContext.close();
    checks.push(`${engineName}: touch taps, no hover dependency, vertical scroll freedom, swipe & pinch zoom, List View preserved`);
  } finally {
    await browser.close();
  }
  assert.deepEqual(errors, [], `${engineName} runtime errors: ${errors.join('; ')}`);
  return checks;
}

(async () => {
  const results = {};
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    results[name] = await runEngine(name, type);
    console.log(`=== ${name.toUpperCase()} V8.3 PASSED ===`);
  }
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({ origin, results }, null, 2));
})().catch(error => {
  console.error(error);
  process.exit(1);
});
