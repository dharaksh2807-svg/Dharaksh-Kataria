'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium, firefox, webkit} = require('playwright');
const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4173';
const results = [];
(async () => {
  for (const [engine, type] of Object.entries({chromium, firefox, webkit})) {
    const browser = await type.launch();
    try {
      for (const width of [390, 1440]) {
        const context = await browser.newContext({viewport:{width,height:1000},hasTouch:true,reducedMotion:'reduce'});
        await context.route('https://**/*', route => route.abort());
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        async function check(name, action) {
          try { await action(); results.push({engine,width,name,status:'passed'}); }
          catch(error) { results.push({engine,width,name,status:'failed',error:error.message}); }
          console.log(JSON.stringify(results.at(-1)));
        }
        try {
          await check('search and Quick View modal restoration', async () => {
            await page.goto(origin+'/#work',{waitUntil:'domcontentloaded'});
            await page.locator('#searchTrigger').focus();
            await page.keyboard.press('Enter');
            await page.locator('#paletteInput').fill('SRM Smart Study Hub');
            await page.locator('.palette-result').first().waitFor();
            await page.keyboard.press('Escape');
            assert.equal(await page.evaluate(()=>document.activeElement.id),'searchTrigger');
            const mobile = width < 768;
            if (mobile) await page.locator('#menuToggle').click();
            const quick = page.locator(mobile ? '.quick-view-mobile' : '#quickViewTrigger');
            await quick.focus();
            await page.keyboard.press('Enter');
            assert(await page.locator('#quickView').isVisible());
            await page.keyboard.press('Escape');
            assert.equal(await page.evaluate(()=>document.activeElement.id),mobile ? 'menuToggle' : 'quickViewTrigger');
          });
          await check('touch gallery and technical diagram restoration', async () => {
            await page.goto(origin+'/projects/srmedu.html',{waitUntil:'domcontentloaded'});
            const gallery=page.locator('.cp-gallery-open').first();
            await gallery.tap();
            await page.locator('dialog[open]').waitFor();
            await page.keyboard.press('Escape');
            assert(await gallery.evaluate(el=>document.activeElement===el));
            const diagram=page.locator('.tg-inspect').first();
            await diagram.tap();
            await page.locator('.cp-inspection-tools').waitFor();
            await page.keyboard.press('Escape');
            assert(await diagram.evaluate(el=>document.activeElement===el));
          });
          await check('failed technical asset retains recovery links', async () => {
            await page.route('**/assets/graphics/*.svg', route=>route.abort());
            await page.goto(origin+'/projects/kv.html',{waitUntil:'domcontentloaded'});
            await page.locator('.tg-inspect').first().click();
            await page.locator('#cpLightboxCaption').filter({hasText:'could not be loaded'}).waitFor();
            assert(await page.locator('.cp-inspection-tools a').first().isVisible());
            await page.keyboard.press('Escape');
          });
        } finally { await context.close(); }
      }
    } finally { await browser.close(); }
  }
  fs.mkdirSync('test-results/v6-browser',{recursive:true});
  fs.writeFileSync('test-results/v6-browser/components.json',JSON.stringify({date:new Date().toISOString(),results},null,2));
  if(results.some(result=>result.status!=='passed'))process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
