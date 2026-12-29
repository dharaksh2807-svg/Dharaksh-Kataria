'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = 'test-results/profile';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const checks = [];
  try {
    for (const width of [1440, 390, 320]) {
      const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width, height: 900 } });
      const requests = [];
      page.on('request', request => requests.push(request.url()));
      await page.goto('http://127.0.0.1:4173/profile.html');
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('canvas,iframe').count(), 0);
      assert.deepEqual(await page.locator('script[src]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('src').split('?')[0])), ['https://cdn.vercel-insights.com/v1/script.js','reading-documents.js','reading-tools.js','guide.js']);
      assert.equal(requests.some(url => /\.js(?:\?|$)/.test(url)), false);
      assert.deepEqual(await page.locator('.profile-story').evaluateAll(stories => stories.map(story => story.dataset.project)),
        ['srmedu', 'custodian', 'medibridge', 'projectmatch', 'kv']);
      assert.equal(await page.locator('h1').innerText(), 'Dharaksh\nKataria.');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      for (const story of await page.locator('.profile-story').all()) {
        assert(await story.locator('.profile-role').innerText());
        assert(await story.locator('.profile-stack').innerText());
        assert(await story.locator('.impact-source').getAttribute('href'));
        assert(await story.locator('.impact-limitation').innerText());
        const href = await story.locator('.profile-case').getAttribute('href');
        assert.equal((await page.request.get('http://127.0.0.1:4173/' + href)).status(), 200);
      }
      await page.screenshot({ path: `${out}/desktop-${width}.png`, fullPage: true });
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.className), 'skip-link');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('download')), '');
      const downloadEvent = page.waitForEvent('download');
      await page.keyboard.press('Enter');
      const download = await downloadEvent;
      assert.equal(download.suggestedFilename(), 'Dharaksh_Kataria_Resume.pdf');
      assert.equal(await download.failure(), null);
      await page.locator('.profile-case').first().click();
      await page.waitForURL('**/projects/srmedu.html');
      await page.close();
      checks.push(`${width}px no-JavaScript content, keyboard, PDF download, case links, no overflow or executed scripts`);
    }
    const print = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    await print.goto('http://127.0.0.1:4173/profile.html');
    await print.evaluate(() => document.fonts.ready);
    await print.emulateMedia({ media: 'print' });
    assert.equal(await print.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    for (const story of await print.locator('.profile-story').all()) {
      assert.equal(await story.evaluate(node => getComputedStyle(node).breakInside), 'avoid');
      assert(await story.isVisible());
    }
    await print.screenshot({ path: `${out}/print-layout.png`, fullPage: true });
    await print.pdf({ path: `${out}/profile-print.pdf`, preferCSSPageSize: true, printBackground: true });
    await print.close();
    checks.push('Print styles retain all five stories, avoid story splits and fit A4 width');
    const home = await browser.newPage();
    const errors = [];
    home.on('pageerror', error => errors.push(error.message));
    await home.goto('http://127.0.0.1:4173/#work');
    await home.locator('#quickViewTrigger').click();
    assert.equal(await home.locator('#quickViewProjects .quick-view-project').count(), 5);
    await home.locator('.quick-view-profile[href="profile.html"]').click();
    await home.waitForURL('**/profile.html');
    await home.locator('.profile-header a[href="index.html"]').last().click();
    await home.waitForURL('**/index.html');
    assert.deepEqual(errors, []);
    await home.close();
    checks.push('Quick View keeps five stories and links to profile, with a working cinematic return');
    fs.writeFileSync(`${out}/report.json`, JSON.stringify({ checks }, null, 2));
    console.log(JSON.stringify({ checks }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
