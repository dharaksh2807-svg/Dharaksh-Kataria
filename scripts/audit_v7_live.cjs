'use strict';
const fs = require('node:fs');
const { chromium, firefox, webkit } = require('playwright');
const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'https://dharaksh-kataria-site.vercel.app';
const output = process.env.V7_OUTPUT || 'test-results/v7/production';
const routes = ['/#work', '/projects.html', '/profile.html', '/journal.html', ...fs.readdirSync('site/projects').filter(file => file.endsWith('.html')).map(file => '/projects/' + file)];
const widths = [320, 390, 768, 1024, 1440, 1920];
const results = [];
const previous = process.env.V7_RETRY && fs.existsSync(output+'/matrix.json') ? JSON.parse(fs.readFileSync(output+'/matrix.json','utf8')).results : [];
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const versions = {};
  for (const [engine, type] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await type.launch();
    versions[engine] = browser.version();
    try {
      for (const width of widths) for (const height of [900, 480]) {
        const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: width < 1024 });
        const page = await context.newPage();
        page.setDefaultTimeout(12000);
        for (const route of routes) {
          const prior = previous.find(r=>r.engine===engine&&r.width===width&&r.height===height&&r.route===route);
          if(prior?.passed){results.push(prior);continue;}
          const result = { engine, width, height, route, errors: [], failedRequests: [], httpErrors: [] };
          if(prior)result.previousAttempt={failure:prior.failure,errors:prior.errors,httpErrors:prior.httpErrors};
          const error = e => result.errors.push(e.message);
          const failed = r => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') result.failedRequests.push({ url: r.url(), error: r.failure()?.errorText }); };
          const response = r => { if (r.status() >= 400) result.httpErrors.push({ url: r.url(), status: r.status() }); };
          page.on('pageerror', error).on('requestfailed', failed).on('response', response);
          try {
            const start = Date.now();
            const navigation = await page.goto(origin + route, { waitUntil: 'load', timeout: 45000 });
            await page.evaluate(() => document.fonts.ready);
            await page.waitForTimeout(150);
            result.status = navigation.status();
            result.loadMs = Date.now() - start;
            result.top = await page.evaluate(() => ({ main: !!document.querySelector('main'), h1: document.querySelector('h1')?.textContent.trim(), overflow: document.documentElement.scrollWidth - innerWidth, canonical: document.querySelector('[rel=canonical]')?.href, og: document.querySelector('[property="og:image"]')?.content, nav: performance.getEntriesByType('navigation')[0]?.toJSON() }));
            const slug = route.replace(/[^a-z0-9]+/gi, '-');
            await page.screenshot({ path: `${output}/${engine}-${width}-${height}${slug}.jpg`, type: 'jpeg', quality: 65 });
            result.sections = await page.evaluate(async () => {
              const positions = [0, .25, .5, .75, 1];
              const values = [];
              for (const position of positions) {
                scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * position, behavior: 'instant' });
                await new Promise(resolve => setTimeout(resolve, 60));
                values.push({ position, overflow: document.documentElement.scrollWidth - innerWidth });
              }
              return values;
            });
            result.assets = await page.evaluate(() => ({ brokenImages: [...document.images].filter(i => i.currentSrc && i.complete && !i.naturalWidth).map(i => i.currentSrc), videos: [...document.querySelectorAll('video')].map(v => ({ src: v.currentSrc, error: v.error?.code, readyState: v.readyState })), dialogs: document.querySelectorAll('dialog').length }));
            result.passed = result.status === 200 && result.top.main && !!result.top.h1 && result.sections.every(s => s.overflow <= 1) && !result.errors.length && !result.assets.brokenImages.length;
          } catch (e) { result.passed = false; result.failure = e.message; }
          page.off('pageerror', error).off('requestfailed', failed).off('response', response);
          results.push(result);
          fs.writeFileSync(output + '/matrix.json', JSON.stringify({ origin, date: new Date().toISOString(), versions, results }, null, 2));
          console.log(result.passed ? 'PASS' : 'FAIL', engine, width, height, route, result.failure || result.errors.join(' '));
        }
        await context.close();
      }
    } finally { await browser.close(); }
  }
  fs.writeFileSync(output + '/matrix.json', JSON.stringify({ origin, date: new Date().toISOString(), versions, results }, null, 2));
  if (results.some(r => !r.passed)) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
