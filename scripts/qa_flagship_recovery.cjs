'use strict';
// Start the existing site/ preview on port 4173 before running this check.
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:4173';
const out = 'screenshots/flagship-recovery/after';

(async () => {
  const browser = await chromium.launch();
  const report = [];
  fs.mkdirSync(out, { recursive: true });
  try {
    for (const width of [320, 390, 768, 1440]) {
      for (const id of ['custodian', 'medibridge', 'kv']) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(`${origin}/projects/${id}.html`);
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        if (id !== 'kv') {
          for (let index = 0; index < 3; index++) {
            await page.locator(`[data-domain-step="${index}"]`).focus();
            await page.keyboard.press('Enter');
            assert.equal(await page.locator(`[data-domain-panel="${index}"]`).isVisible(), true);
          }
          await page.locator('[data-domain-step="0"]').click();
          assert.equal(await page.locator('.domain-pulse').evaluate(node => getComputedStyle(node).animationName), 'none');
          await page.emulateMedia({ reducedMotion: 'no-preference' });
          await page.goto(`${origin}/projects/${id}.html?motion=off`);
          await page.waitForFunction(() => document.documentElement.classList.contains('motion-off'));
          assert.equal(await page.locator('.domain-pulse').evaluate(node => getComputedStyle(node).animationName), 'none');
          await page.emulateMedia({ reducedMotion: 'reduce' });
          await page.goto(`${origin}/projects/${id}.html`);
          await page.locator('.cp-gallery-open').first().scrollIntoViewIfNeeded();
          await page.locator('.cp-gallery-open').first().focus();
          await page.keyboard.press('Enter');
          assert.equal(await page.locator('dialog[open]').count(), 1);
          await page.keyboard.press('Escape');
          assert.equal(await page.locator('dialog[open]').count(), 0);
          for (const href of await page.locator('.cp-gallery-open').evaluateAll(nodes => nodes.map(node => node.href))) {
            assert.equal((await page.request.get(href)).status(), 200);
          }
        }
        // Ensure each genuine gallery/chart image has decoded before full-page capture.
        for (const image of await page.locator('.tg-chart img,.cp-gallery img').all()) {
          await image.evaluate(node => { node.loading = 'eager'; return node.decode(); });
        }
        await page.addScriptTag({ path: require.resolve('axe-core') });
        const audit = await page.evaluate(async () => axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] } }));
        report.push({ id, width, errors, contrast: audit.violations.map(violation => ({
          id: violation.id, nodes: violation.nodes.map(node => ({ target: node.target, summary: node.failureSummary }))
        })) });
        assert.equal(audit.violations.length, 0, `${id} ${width}: contrast violations`);
        await page.locator('#cp-chapter-cp-results').scrollIntoViewIfNeeded();
        assert.equal(await page.locator('.cp-chapters').evaluate(node => getComputedStyle(node).position), 'sticky');
        if ([390, 1440].includes(width)) {
          await page.screenshot({ path: `${out}/${id}-${width}-results.png` });
          await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
          await page.screenshot({ path: `${out}/${id}-${width}-hero.png` });
          await page.screenshot({ path: `${out}/${id}-${width}-full.png`, fullPage: true });
          if (id !== 'kv') {
            await page.locator('.cp-gallery').scrollIntoViewIfNeeded();
            await page.screenshot({ path: `${out}/${id}-${width}-gallery.png` });
          }
        }
        assert.deepEqual(errors, []);
        await page.close();
      }
    }
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await page.goto(`${origin}/index.html`);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${out}/home-${width}.png` });
      for (const id of ['custodian', 'medibridge']) {
        const visual = page.locator(`[data-project="${id}"] .project-visual`).first();
        assert(await visual.evaluate(node => {
          const outer = node.getBoundingClientRect(), inner = node.querySelector('.domain-board').getBoundingClientRect();
          return inner.top >= outer.top && inner.bottom <= outer.bottom;
        }), `${id} ${width}: cropped domain board`);
      }
      await page.locator('[data-project="custodian"] .project-visual').first().scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${out}/selected-work-${width}.png` });
      await page.goto(`${origin}/profile.html`);
      await page.screenshot({ path: `${out}/profile-${width}.png` });
      await page.close();
    }
    fs.writeFileSync('screenshots/flagship-recovery/verification.json', JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
