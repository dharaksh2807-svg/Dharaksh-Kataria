'use strict';
// Start the local site server, then run node scripts/test_kio_visibility.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, firefox, webkit } = require('playwright');

const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4173';
const output = path.resolve(__dirname, '../test-results/kio-restoration');
const results = [];

async function layout(page) {
  return page.evaluate(() => ({
    scrollX,
    scrollY,
    scrollWidth: document.documentElement.scrollWidth,
    nodes: [...document.querySelectorAll('body,main,#siteHeader,header nav,main>section,.project-card,#projectFilters,.intro,.hero-content')].map(node => {
      const box = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return {
        x: box.x, y: box.y + scrollY, width: box.width, height: box.height,
        padding: style.padding, margin: style.margin, fontSize: style.fontSize,
        background: style.backgroundColor
      };
    })
  }));
}

async function characterGeometry(page) {
  return page.evaluate(() => {
    const host = document.getElementById('kioGuide');
    const launcher = document.getElementById('kioLaunch');
    const person = launcher.querySelector('svg');
    const selectors = ['.kio-head', '.kio-torso', '.kio-arm-left', '.kio-arm-right', '.kio-hand', '.kio-leg-back', '.kio-leg-front'];
    const clipped = [];
    for (const selector of selectors) {
      const part = person.querySelector(selector);
      // Rotated nested SVG groups can report an inflated union of empty corners.
      // Measure each painted leaf, including its stroke, in screen coordinates.
      const shapes = [...part.querySelectorAll('path,ellipse,circle,rect')].map(shape => {
        const bounds = shape.getBoundingClientRect();
        const matrix = shape.getScreenCTM();
        const style = getComputedStyle(shape);
        const stroke = style.stroke === 'none' ? 0 : parseFloat(style.strokeWidth) / 2;
        const padX = stroke * Math.hypot(matrix.a, matrix.c);
        const padY = stroke * Math.hypot(matrix.b, matrix.d);
        return { left: bounds.left - padX, right: bounds.right + padX, top: bounds.top - padY, bottom: bounds.bottom + padY };
      });
      const box = {
        left: Math.min(...shapes.map(shape => shape.left)),
        right: Math.max(...shapes.map(shape => shape.right)),
        top: Math.min(...shapes.map(shape => shape.top)),
        bottom: Math.max(...shapes.map(shape => shape.bottom))
      };
      box.width = box.right - box.left;
      box.height = box.bottom - box.top;
      if (!box.width || !box.height || box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) {
        clipped.push(`${selector} outside viewport`);
      }
      for (let parent = part.parentElement; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        const clip = parent.getBoundingClientRect();
        if (style.visibility !== 'visible' || style.display === 'none' || Number(style.opacity) === 0) clipped.push(`${selector} hidden`);
        if (/(hidden|clip|auto|scroll)/.test(style.overflowX) && (box.left < clip.left - 1 || box.right > clip.right + 1)) clipped.push(`${selector} clipped horizontally by ${parent.className}`);
        if (/(hidden|clip|auto|scroll)/.test(style.overflowY) && (box.top < clip.top - 1 || box.bottom > clip.bottom + 1)) clipped.push(`${selector} clipped vertically by ${parent.className}`);
      }
    }
    const style = getComputedStyle(launcher);
    const label = launcher.querySelector('.kio-launch-label');
    const feet = ['.kio-leg-back', '.kio-leg-front'].map(selector => person.querySelector(selector).getBoundingClientRect().bottom);
    // Pixel coordinates follow the actual SVG transform, including its viewBox.
    const samples = [
      { name: 'back shoe', x: 90, y: 260, rgb: [30, 41, 40] },
      { name: 'front shoe', x: 138, y: 260, rgb: [35, 48, 46] },
      { name: 'left sleeve', x: 75, y: 184, rgb: [45, 74, 61] }
    ].map(sample => {
      const point = new DOMPoint(sample.x, sample.y).matrixTransform(person.getScreenCTM());
      return { ...sample, x: point.x, y: point.y };
    });
    return {
      clipped, samples, opened: host.classList.contains('kio-open'),
      silhouette: person.querySelector('.kio-figure').getBoundingClientRect().toJSON(),
      label: label.getBoundingClientRect().toJSON(), feet,
      overflow: style.overflow, radius: style.borderRadius, background: style.backgroundColor,
      position: getComputedStyle(host).position,
      scrollWidth: document.documentElement.scrollWidth, width: innerWidth,
      labelText: label.textContent
    };
  });
}

async function verifyCharacter(page, screenshotPath) {
  const geometry = await characterGeometry(page);
  assert.deepEqual(geometry.clipped, [], 'Every anatomical part must survive viewport and ancestor clipping');
  assert.equal(geometry.overflow, 'visible', 'The launcher must expose the entire original SVG');
  assert.equal(geometry.background, 'rgba(0, 0, 0, 0)');
  assert.equal(geometry.position, 'fixed');
  assert(geometry.scrollWidth <= geometry.width, 'No horizontal page overflow');
  if (!geometry.opened) {
    assert.equal(geometry.radius, '0px', 'No circular or rounded avatar crop');
    assert(geometry.feet.every(bottom => bottom < geometry.label.top), 'Both feet must clear the pill');
    assert.match(geometry.labelText, /KIO.*SITE GUIDE/);
    assert(geometry.label.width > geometry.label.height * 3, 'The label stays horizontal');
    assert(geometry.silhouette.height > 110, 'The painted full-body character has the intended scale');
  }
  const screenshot = await page.screenshot(screenshotPath ? { path: screenshotPath } : {});
  const pixels = await page.evaluate(async ({ png, samples }) => {
    const picture = new Image();
    picture.src = `data:image/png;base64,${png}`;
    await picture.decode();
    const canvas = document.createElement('canvas');
    canvas.width = picture.width;
    canvas.height = picture.height;
    const context = canvas.getContext('2d');
    context.drawImage(picture, 0, 0);
    return samples.map(sample => {
      const pixel = [...context.getImageData(Math.floor(sample.x), Math.floor(sample.y), 1, 1).data];
      return { name: sample.name, pixel, expected: sample.rgb };
    });
  }, { png: screenshot.toString('base64'), samples: geometry.samples });
  for (const sample of pixels) {
    assert(sample.expected.every((value, index) => Math.abs(value - sample.pixel[index]) <= 6),
      `${sample.name} must be painted in the browser screenshot, got ${sample.pixel}`);
  }
  return { silhouette: geometry.silhouette, label: geometry.label, pixels };
}

async function checkViewport(browser, engine, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem('dk-kio-preferences-v6')) localStorage.setItem('dk-kio-preferences-v6', JSON.stringify({ greeted: true }));
  });
  const result = { engine, width };
  try {
    await page.goto(`${origin}/#top`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    result.home = await verifyCharacter(page, `${output}/${engine}-${width}-home.png`);
    await page.evaluate(() => document.getElementById('work').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(250);
    result.work = await verifyCharacter(page, `${output}/${engine}-${width}-work.png`);
    const underlying = await layout(page);
    await page.locator('#kioLaunch').focus();
    await page.keyboard.press('Enter');
    assert(await page.locator('#kioPanel').isVisible());
    assert.equal(await page.locator('.kio-person').count(), 1, 'One character through the existing lifecycle');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'kioClose');
    result.panel = await verifyCharacter(page, `${output}/${engine}-${width}-guide.png`);
    assert.deepEqual(await layout(page), underlying, 'Opening the overlay cannot reflow content');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'kioLaunch');
    await verifyCharacter(page, `${output}/${engine}-${width}-minimized.png`);
    assert.deepEqual(await layout(page), underlying, 'Minimizing cannot reflow content');
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('dk-kio-preferences-v6')).minimized), true);
    await verifyCharacter(page);
    const beforeHide = await layout(page);
    await page.locator('#v6GuideToggle').click();
    await page.locator('#kioHide').click();
    assert(!(await page.locator('#kioGuide').isVisible()));
    assert.deepEqual(await layout(page), beforeHide, 'Hiding cannot create or remove a page gutter');
    await page.reload();
    assert(!(await page.locator('#kioGuide').isVisible()), 'Hidden preference persists');
    await page.locator('#v6GuideToggle').click();
    assert(await page.locator('#kioPanel').isVisible());
    await page.locator('#kioHello').click();
    assert.equal(await page.locator('#kioPanelTitle').innerText(), 'Well, hello.');
    assert.equal(await page.locator('#kioGuide').getAttribute('data-view'), 'hello');
    await page.locator('#kioGreet').click();
    assert.equal(await page.locator('#kioPanelTitle').innerText(), 'Up here!');
    assert.equal(await page.locator('#kioGuide').getAttribute('data-view'), 'highfive');
    assert.equal(await page.locator('#kioGuide').evaluate(node => node.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running').length), 0, 'Reduced motion suppresses character animations');
    assert.equal(await page.locator('#kioJump option').count(), 14);
    await page.locator('[data-kio-jump="work"]').click();
    assert.equal(await page.evaluate(() => portfolioGuide.state.step), 'work');
    await page.locator('#kioNext').click();
    const resume = await page.evaluate(() => portfolioGuide.state.step);
    assert.notEqual(resume, 'work');
    await page.locator('#kioLater').click();
    await page.reload();
    await page.locator('#v6GuideToggle').click();
    assert.equal(await page.evaluate(() => portfolioGuide.state.step), resume, 'Tour progress persists');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Alt+g');
    assert(await page.locator('#kioPanel').isVisible());
    await page.keyboard.press('Escape');

    // Prove the assertion rejects the reported crop even in a large outer box.
    await page.evaluate(() => document.getElementById('work').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(100);
    const crop = await page.addStyleTag({ content: '#kioGuide:not(.kio-open) .kio-launch{overflow:hidden!important;border-radius:50%!important;height:56px!important} #kioGuide:not(.kio-open) .kio-person{height:164px!important;top:-8px!important}' });
    await assert.rejects(() => verifyCharacter(page), /clipping|entire original SVG|crop/);
    await crop.evaluate(node => node.remove());
    await verifyCharacter(page);
    assert.deepEqual(errors, []);
    result.passed = true;
  } catch (error) {
    result.passed = false;
    result.error = error.stack;
  } finally {
    await page.close();
  }
  console.log(result.passed ? 'PASS' : 'FAIL', engine, width, result.error || '');
  return result;
}

async function checkAnimation(browser, engine, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const result = { engine, width, name: 'greeting and animated silhouette' };
  try {
    await page.goto(`${origin}/#work`);
    const focused = await page.evaluate(() => document.activeElement.id);
    await page.waitForFunction(() => document.getElementById('kioGuide').classList.contains('kio-welcome'));
    assert(!(await page.locator('#kioPanel').isVisible()), 'The greeting keeps the guide closed');
    assert.equal(await page.evaluate(() => document.activeElement.id), focused, 'The greeting preserves focus');
    await page.mouse.move(1, 1);
    for (const delay of [100, 200, 250, 400]) {
      await page.waitForTimeout(delay);
      assert.deepEqual((await characterGeometry(page)).clipped, [], 'Waving limbs stay visible throughout the gesture');
    }
    await page.locator('#v6GuideToggle').click();
    await page.waitForTimeout(500);
    await page.locator('#kioGreet').click();
    assert.equal(await page.evaluate(() => portfolioGuide.state.character), 'happy');
    assert(await page.locator('.kio-hand').evaluate(node => node.getAnimations().some(animation => animation.playState === 'running')));
    await page.waitForTimeout(250);
    assert.deepEqual((await characterGeometry(page)).clipped, [], 'The high-five retains the full silhouette');
    await page.screenshot({ path: `${output}/${engine}-${width}-highfive.png` });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    assert.deepEqual((await characterGeometry(page)).clipped, []);
    await page.reload();
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('.kio-welcome').count(), 0, 'The greeting preference persists');
    result.passed = true;
  } catch (error) {
    result.passed = false;
    result.error = error.stack;
  } finally {
    await page.close();
  }
  console.log(result.passed ? 'PASS' : 'FAIL', engine, width, result.name, result.error || '');
  return result;
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  for (const [engine, type] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await type.launch();
    try {
      for (const width of [1024, 1440, 1920, 390]) results.push(await checkViewport(browser, engine, width));
      for (const width of [1440, 390]) results.push(await checkAnimation(browser, engine, width));
    } finally {
      await browser.close();
    }
  }
  fs.writeFileSync(`${output}/visibility-results.json`, JSON.stringify(results, null, 2));
  if (results.some(result => !result.passed)) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
