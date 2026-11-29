/* Route-wide axe checks complement the keyboard, contrast and native zoom suite. */
'use strict';
const fs = require('node:fs');
const { chromium } = require('playwright');
const output = 'test-results/v6-accessibility';
const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4173';
(async () => {
  const browser = await chromium.launch();
  const results = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.route('https://**/*', route => route.abort());
    const routes = ['index.html', 'profile.html', 'projects.html', ...fs.readdirSync('site/projects').filter(file => file.endsWith('.html')).map(file => 'projects/' + file)];
    async function scan(name) {
      await page.waitForTimeout(350);
      await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
      const result = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }));
      results.push({ name, violations: result.violations, incomplete: result.incomplete });
      console.log(name, result.violations.map(item => item.id + ':' + item.nodes.length).join(', ') || 'no violations');
    }
    for (const route of routes) {
      await page.goto(origin + '/' + route, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);
      await scan(route);
    }
    await page.goto(origin + '/#work', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);
    for (const [name, selector] of [['search', '#searchTrigger'], ['quick-view', '#quickViewTrigger'], ['kio', '#v6GuideToggle']]) {
      await page.locator(selector).click();
      await scan(name);
      await page.keyboard.press('Escape');
    }
    await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
    await page.setViewportSize({ width: 320, height: 800 });
    for (const route of ['index.html#work', 'profile.html', 'projects.html', 'projects/srmedu.html']) {
      await page.goto(origin + '/' + route, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(500);
      await scan('forced-colors-reduced-motion-320/' + route);
    }
  } finally {
    fs.mkdirSync(output, { recursive: true });
    fs.writeFileSync(output + '/axe-results.json', JSON.stringify({ date: new Date().toISOString(), axeVersion: require('axe-core/package.json').version, results }, null, 2));
    await browser.close();
  }
  // A skip link precedes main intentionally. Retain this advisory in the raw report.
  const actionable = results.flatMap(result => result.violations).filter(violation =>
    !(violation.id === 'region' && violation.nodes.every(node => node.target.length === 1 && node.target[0] === '.skip-link')));
  if (actionable.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
