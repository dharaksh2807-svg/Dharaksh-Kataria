'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, firefox, webkit } = require('playwright');
const results = [];
(async () => {
  for (const [engine, type] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await type.launch();
    try {
      for (const width of [390, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 1000 }, reducedMotion: 'reduce', hasTouch: true });
        page.setDefaultTimeout(10000);
        await page.route('https://**/*', route => route.abort());
        try {
          await page.goto('http://127.0.0.1:4173/');
          await page.locator('#v6GuideToggle').tap();
          assert(await page.locator('.kio-shortcuts').evaluate(node => {
            const routes = node.getBoundingClientRect(), body = node.parentElement.getBoundingClientRect();
            return routes.top >= body.top && routes.bottom <= body.bottom;
          }));
          await page.locator('[data-kio-jump="work"]').tap();
          assert.equal(await page.evaluate(() => portfolioGuide.state.step), 'work');
          await page.evaluate(() => document.dispatchEvent(new CustomEvent('portfolio:project-hover', {detail:{id:'srmedu'}})));
          assert.match(await page.locator('#kioProgressLabel').innerText(), /You’re here/);
          assert(await page.locator('.kio-copy').evaluate(node => {
            const copy = node.getBoundingClientRect(), body = node.parentElement.getBoundingClientRect();
            return copy.top >= body.top && copy.bottom <= body.bottom;
          }));
          await page.locator('#kioExpand').click();
          assert.equal(await page.evaluate(() => document.activeElement.id), 'kioClose');
          for (const size of [{width:320,height:568}, {width:1440,height:1000}, {width,height:844}]) {
            await page.setViewportSize(size);
            const bounds = await page.locator('#kioPanel').boundingBox();
            assert(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= size.width + 1 && bounds.y + bounds.height <= size.height + 1);
            await page.locator('[data-kio-jump="work"]').focus();
            await page.keyboard.press('Enter');
            await page.locator('#kioExpand').click();
          }
          await page.locator('#kioLater').click();
          await page.reload();
          assert.equal(await page.locator('#kioPanel').isVisible(), false);
          await page.locator('#v6GuideToggle').click();
          assert.equal(await page.evaluate(() => portfolioGuide.state.step), 'work');
          assert.match(await page.locator('#kioProgressLabel').innerText(), /where we left off/);
          assert.equal(await page.locator('#kioProgress').evaluate(node => node.value), await page.locator('#kioJump').evaluate(node => node.selectedIndex + 1));
          await page.keyboard.press('Escape');
          assert.equal(await page.evaluate(() => document.activeElement.id), 'v6GuideToggle');
          // Pointer-opened search must restore its actual opener in WebKit too.
          await page.locator('#searchTrigger').click();
          await page.locator('#paletteInput').fill('SRM');
          await page.locator('.palette-result').first().waitFor();
          await page.keyboard.press('Escape');
          assert.equal(await page.evaluate(() => document.activeElement.id), 'searchTrigger');
          results.push({ engine, width, status:'passed' });
        } catch (error) { results.push({engine,width,status:'failed',error:error.message}); }
        finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
  fs.mkdirSync('test-results/v6-kio-repair', {recursive:true});
  fs.writeFileSync('test-results/v6-kio-repair/focused.json', JSON.stringify(results,null,2));
  console.log(JSON.stringify(results,null,2));
  if(results.some(result=>result.status!=='passed'))process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
