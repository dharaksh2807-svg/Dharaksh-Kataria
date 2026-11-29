'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium, firefox, webkit } = require('playwright');
const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4173';
const output = 'test-results/v6-browser';
const results = [];
const versions = {};
const widths = [320, 390, 768, 1024, 1440, 1920];
const routes = ['index.html#work', 'profile.html', 'projects.html', ...fs.readdirSync('site/projects').filter(file => file.endsWith('.html')).map(file => 'projects/' + file)];
async function check(engine, name, callback) {
  try {
    const detail = await callback();
    results.push({ engine, name, status: 'passed', detail });
    console.log('PASS', engine, name);
  } catch (error) {
    results.push({ engine, name, status: 'failed', error: error.message });
    console.error('FAIL', engine, name, error.message);
  }
}
(async () => {
  fs.mkdirSync(output, { recursive: true });
  for (const [engine, type] of Object.entries({ chromium, firefox, webkit })) {
    let browser;
    try { browser = await type.launch(); } catch (error) {
      results.push({ engine, name: 'launch', status: 'blocked', error: error.message });
      continue;
    }
    versions[engine] = browser.version();
    try {
      for (const width of widths) {
        const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce', hasTouch: true });
        await context.route('https://**/*', route => route.abort());
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        for (const route of routes) await check(engine, `${width}px ${route}`, async () => {
          const response = await page.goto(origin + '/' + route, { waitUntil: 'domcontentloaded' });
          assert.equal(response.status(), 200);
          await page.waitForTimeout(150);
          assert(await page.locator('main').isVisible());
          assert(await page.locator('h1').count());
          const size = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
          assert(size.scroll <= size.width + 1, JSON.stringify(size));
          return size;
        });
        await check(engine, `${width}px discovery and touch`, async () => {
          await page.goto(origin + '/projects.html', { waitUntil: 'domcontentloaded' });
          await page.locator('#directorySearch').fill('less memory');
          assert.equal(await page.locator('.directory-card:visible').count(), 1);
          await page.locator('[data-clear-filters]').first().tap();
          assert.equal(await page.locator('.directory-card:visible').count(), 12);
        });
        await context.close();
      }
      for (const mode of ['native', 'software', 'unavailable']) await check(engine, `Universe ${mode}`, async () => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true });
        try {
          await context.route('https://**/*', route => route.abort());
          await context.addInitScript(mode => {
            const original = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function(type, ...args) {
              if (this.id === 'worldCanvas' && (mode === 'unavailable' || mode === 'software' && type === 'webgl2')) return null;
              return original.call(this, type, ...args);
            };
          }, mode);
          const page = await context.newPage();
          await page.goto(origin + '/#universe', { waitUntil: 'domcontentloaded' });
          await page.waitForFunction(() => !!window.portfolioWorld);
          await page.locator('#worldCanvasWrap').scrollIntoViewIfNeeded();
          await page.waitForFunction(() => portfolioWorld.state.performance.frames > 0 || portfolioWorld.state.performance.renderer === 'unavailable');
          const renderer = await page.evaluate(() => portfolioWorld.state.performance.renderer);
          if (mode !== 'native') assert.equal(renderer, mode);
          assert.equal(await page.locator('.world-sector-story').count(), 4);
          await page.locator('#v6GuideToggle').tap();
          assert(await page.locator('#kioPanel').isVisible());
          return { requested: mode, observed: renderer };
        } finally { await context.close(); }
      });
      await check(engine, 'history and BFCache observation', async () => {
        // No request interception in this probe, so routing cannot disable HTTP caching.
        const context = await browser.newContext({ reducedMotion: 'reduce' });
        try {
          await context.addInitScript(() => addEventListener('pageshow', event => { window.lastPageShowPersisted = event.persisted; }));
          const page = await context.newPage();
          await page.goto(origin + '/projects.html');
          await page.goto(origin + '/projects/kv.html');
          await page.goBack();
          assert(new URL(page.url()).pathname.endsWith('/projects.html'));
          const persisted = await page.evaluate(() => window.lastPageShowPersisted);
          await page.goForward();
          assert(new URL(page.url()).pathname.endsWith('/projects/kv.html'));
          return { restoredFromBFCache: persisted === true };
        } finally { await context.close(); }
      });
    } finally { await browser.close(); }
  }
  fs.writeFileSync(output + '/matrix.json', JSON.stringify({ date: new Date().toISOString(), platform: process.platform, versions, widths, results }, null, 2));
  if (results.some(result => result.status !== 'passed')) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
