'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = 'test-results/static-content';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const checks = [];
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('http://127.0.0.1:4173/#work');
      await page.evaluate(() => document.fonts.ready);
      await page.locator('#archive').scrollIntoViewIfNeeded();
      await page.locator('#work').scrollIntoViewIfNeeded();
      await page.waitForTimeout(1800);
      await page.mouse.move(1, 1);
      await page.screenshot({ path: `${out}/after-${width}.png` });
      assert.equal(await page.locator('#projectsGrid > article').count(), 8);
      assert.equal(await page.locator('#archiveList > article').count(), 6);
      assert.equal(await page.locator('.content-fallback-links').isVisible(), false);
      await page.locator('[data-filter="research"]').click();
      assert.equal(await page.locator('#projectsGrid > article:visible').count(), 1);
      await page.locator('[data-filter="all"]').click();
      assert.equal(await page.locator('#projectsGrid > article:visible').count(), 8);
      await page.locator('#archiveSearch').fill('RegulaStream');
      assert.equal(await page.locator('#archiveList > article:visible').count(), 1);
      await page.locator('#archiveSearch').fill('');
      await page.locator('[data-project="srmedu"] .xray-toolbar [data-lens="evidence"]').click();
      assert.equal(await page.locator('#xray-srmedu-evidence-panel').isVisible(), true);
      assert.deepEqual(errors, []);
      await page.close();
      checks.push(`${width}px normal rendering, eight selected and six archive cards, filters, inspector, zero page errors`);
    }
    for (const scenario of ['no-js', 'main-failed', 'animation-failed', 'animation-threw']) {
      const page = await browser.newPage({ javaScriptEnabled: scenario !== 'no-js', viewport: { width: 390, height: 844 } });
      if (scenario === 'main-failed') await page.route('**/main.js?*', route => route.abort());
      if (scenario === 'animation-failed') {
        await page.route('**/rift-directors-cut.js?*', route => route.abort());
        await page.route('**/v8.js?*', route => route.abort());
        await page.route('**/v4-motion.js?*', route => route.abort());
      }
      if (scenario === 'animation-threw') await page.route('**/rift-directors-cut.js?*', route => route.fulfill({
        contentType: 'text/javascript',
        body: `document.documentElement.classList.add('js-active'); const work = document.querySelector('#work'); work.inert = true; work.style.pointerEvents = 'none'; document.documentElement.style.setProperty('--work-visibility', 'hidden'); throw new Error('Simulated cinematic initialization failure');`
      }));
      await page.goto('http://127.0.0.1:4173/');
      await page.waitForLoadState('load');
      const links = await page.locator('#projectsGrid .project-case-open, #archiveList .archive-open').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
      assert.equal(links.length, 14);
      assert.equal(new Set(links).size, 14);
      for (const href of links) assert.equal((await page.request.get('http://127.0.0.1:4173/' + href)).status(), 200);
      await page.locator('#work').scrollIntoViewIfNeeded();
      for (const card of await page.locator('#projectsGrid > article').all()) assert(await card.isVisible());
      await page.screenshot({ path: `${out}/${scenario}.png` });
      await page.locator('#archive').scrollIntoViewIfNeeded();
      assert.equal(await page.locator('#archiveList > article').count(), 6);
      assert.equal(await page.locator('#archive.is-helix').count(), 0, `${scenario} retains the static archive`);
      assert.equal(await page.locator('#archiveList > article[inert], #archiveList > article[aria-hidden="true"]').count(), 0);
      for (const card of await page.locator('#archiveList > article').all()) {
        assert(await card.isVisible());
        assert.equal(await card.evaluate(node => getComputedStyle(node).opacity), '1');
        for (const link of await card.locator('a').all()) {
          assert(await link.isVisible());
          await link.focus();
          assert(await link.evaluate(node => node === document.activeElement));
          const href = await link.getAttribute('href');
          if (href.startsWith('projects/')) assert.equal((await page.request.get(new URL(href, page.url()).href)).status(), 200);
        }
      }
      const resume = page.locator('a[download][href$=".pdf"]').first();
      assert.equal((await page.request.get('http://127.0.0.1:4173/' + await resume.getAttribute('href'))).status(), 200);
      assert(await page.locator('a[href^="mailto:"]').count() > 0);
      assert(await page.locator('a[href="https://github.com/dharaksh2807-svg"]').count() > 0);
      await page.locator('#projectsGrid .project-case-open').first().click();
      await page.waitForURL('**/projects/srmedu.html');
      await page.close();
      checks.push(`${scenario} visible static projects, 14 working routes, résumé/contact/GitHub and native case navigation`);
    }
    const fresh = await browser.newPage();
    await fresh.goto('http://127.0.0.1:4173/');
    await fresh.waitForFunction(() => window.__riftDirector && window.__portfolioOpening);
    assert.equal(await fresh.locator('html.content-fallback').count(), 0);
    assert(await fresh.locator('.rift-home .intro').isVisible());
    await fresh.close();
    checks.push('Fresh homepage retains cinematic Rift entry');
    fs.writeFileSync(`${out}/report.json`, JSON.stringify({ checks }, null, 2));
    console.log(JSON.stringify({ checks }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
