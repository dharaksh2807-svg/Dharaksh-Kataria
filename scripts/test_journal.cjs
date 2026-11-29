'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const crypto = require('node:crypto');
const {spawnSync} = require('node:child_process');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const out = path.join(root,'test-results/journal');
const siteOrigin = 'http://127.0.0.1:4173';
const articles = require('../content/journal.cjs');
const templates = require('./render_journal.cjs');
const checks = [];
const sourceChecks = new Map();
fs.mkdirSync(out,{recursive:true});

function run(args, cwd = root) {
  return spawnSync(args[0],args.slice(1),{cwd,encoding:'utf8'});
}
function pass(result) {
  assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
}
async function checkLink(request, href) {
  if (sourceChecks.has(href)) return;
  const response = await request.get(href);
  const result = {url:href,status:response.status()};
  if (result.status !== 200 && new URL(href).hostname === 'github.com') {
    const raw = href.replace('https://github.com/','https://raw.githubusercontent.com/').replace('/blob/','/').split('#')[0];
    const fallback = await request.get(raw);
    result.immutableSourceURL=raw;result.immutableSourceStatus=fallback.status();
    assert.equal(fallback.status(),200,raw);
  } else assert.equal(result.status,200,href);
  sourceChecks.set(href,result);
}
async function serve(folder) {
  const server = http.createServer((request,response) => {
    const file = path.resolve(folder,'.'+decodeURIComponent(new URL(request.url,'http://localhost').pathname));
    if (!file.startsWith(folder+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404);response.end();return;
    }
    const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
    response.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
    response.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  return {origin:`http://127.0.0.1:${server.address().port}`,close:()=>new Promise(resolve=>server.close(resolve))};
}
function fixture() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(),'dk-journal-'));
  for (const directory of ['scripts','content','site']) fs.cpSync(path.join(root,directory),path.join(folder,directory),{recursive:true,filter:file=>!file.endsWith('.DS_Store')});
  fs.copyFileSync(path.join(root,'QA_REPORT.md'),path.join(folder,'QA_REPORT.md'));
  return folder;
}
function setFixtureArticles(folder, value) {
  fs.writeFileSync(path.join(folder,'content/journal.cjs'),'module.exports = '+JSON.stringify(value,null,2)+';\n');
}

(async () => {
  templates.validate(articles);
  assert.equal(articles.length,3);
  for (const article of articles) {
    assert.equal(article.status,'draft');assert.equal(article.approved,false);
    assert.equal(article.publishedAt,null);assert.equal(article.author,null);
    assert.deepEqual(article.sections.map(section=>section.id),['problem','approach','decisions','trade-offs','evidence','limitations','lessons']);
  }
  const publicHTML = fs.readFileSync(path.join(root,'site/journal.html'),'utf8');
  for (const article of articles) {
    assert(!publicHTML.includes(article.title));
    assert(!fs.existsSync(path.join(root,'site/journal',article.id+'.html')));
  }
  assert(!fs.existsSync(path.join(root,'site/content/journal.cjs')));
  pass(run([process.execPath,'scripts/generate_home.cjs','--preview-journal']));
  const preview = await serve(path.join(root,'test-results/journal-preview'));
  const browser = await chromium.launch();
  try {
    const publicPage = await browser.newPage({javaScriptEnabled:false,viewport:{width:1440,height:900}});
    await publicPage.goto(siteOrigin+'/journal.html');await publicPage.evaluate(()=>document.fonts.ready);
    assert.equal(await publicPage.locator('article').count(),0);
    assert.match(await publicPage.locator('.journal-empty').innerText(),/awaiting editorial approval/);
    assert.equal(await publicPage.locator('h1').count(),1);
    assert.equal(await publicPage.locator('script,canvas,iframe').count(),0);
    await publicPage.screenshot({path:path.join(out,'index-1440.png'),fullPage:true});
    await publicPage.keyboard.press('Tab');
    assert.equal(await publicPage.evaluate(()=>document.activeElement.className),'journal-skip');
    await publicPage.keyboard.press('Enter');
    assert.equal(new URL(publicPage.url()).hash,'#journal-main');
    await publicPage.locator('.journal-empty a').click();await publicPage.waitForURL('**/projects.html');
    await publicPage.locator('.directory-footer a[href="journal.html"]').click();await publicPage.waitForURL('**/journal.html');
    await publicPage.setViewportSize({width:390,height:844});
    assert.equal(await publicPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await publicPage.screenshot({path:path.join(out,'index-390.png'),fullPage:true});
    await publicPage.setViewportSize({width:320,height:844});
    assert.equal(await publicPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await publicPage.close();
    checks.push('Public static index has an honest empty state, native project/journal navigation and no unapproved titles or article output');

    for (const width of [1440,390,320]) {
      const page = await browser.newPage({javaScriptEnabled:false,viewport:{width,height:900}});
      const errors = [];page.on('pageerror',error=>errors.push(error.message));
      for (const article of articles) {
        await page.goto(`${preview.origin}/journal/${article.id}.html`);await page.evaluate(()=>document.fonts.ready);
        assert.equal(await page.locator('canvas,iframe').count(),0);
        assert.deepEqual(await page.locator('script[src]').evaluateAll(nodes=>nodes.map(node=>new URL(node.src).pathname.split('/').pop())),['reading-documents.js','reading-tools.js']);
        assert.equal(await page.locator('h1').innerText(),article.title);
        assert.match(await page.locator('.journal-review').innerText(),/Unapproved editorial draft/);
        assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex,nofollow,noarchive');
        assert.equal(await page.locator('time').count(),0);
        assert.equal(await page.locator('.journal-section').count(),8);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${article.id} ${width}`);
        assert(Number.parseFloat(await page.locator('.journal-prose').evaluate(node=>getComputedStyle(node).fontSize))>=16);
        const ids = await page.locator('[id]').evaluateAll(nodes=>nodes.map(node=>node.id));
        assert.equal(new Set(ids).size,ids.length);
        for (const href of await page.locator('a[href^="#"]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')))) assert(ids.includes(href.slice(1)),href);
        for (const href of await page.locator('.journal-related a, .journal-sources a, .journal-relationship a').evaluateAll(nodes=>nodes.map(node=>node.href))) await checkLink(page.request,href);
        await page.locator('.journal-toc a[href="#evidence"]').focus();
        await page.keyboard.press('Enter');
        assert.equal(new URL(page.url()).hash,'#evidence');
        assert(await page.locator('#evidence').evaluate(node=>node.getBoundingClientRect().top>=0 && node.getBoundingClientRect().top<innerHeight));
        await page.goBack();assert.equal(new URL(page.url()).hash,'');
        if (article.id === 'kv-cache-retention') {
          const evidence = JSON.parse(fs.readFileSync(path.join(root,'site/evidence-records.json'))).projects.find(project=>project.id==='kv').records.find(record=>record.id==='kv-impact');
          for (const metric of evidence.metrics) assert.equal(await page.locator(`[data-metric-id="${metric.id}"] dd`).innerText(),metric.value);
          assert(await page.locator('.journal-sources').innerText().then(text=>text.includes(evidence.sourceRevision)));
        }
        if (width !== 320) {
          await page.evaluate(()=>scrollTo(0,0));
          await page.screenshot({path:path.join(out,`${article.id}-${width}.png`)});
        }
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
    checks.push('All three review drafts read without JavaScript at 1440/390/320px, retain stable TOC/history, unique IDs, 16px body text, source links and canonical metric values');

    const reading = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
    await reading.goto(`${preview.origin}/journal/portfolio-static-content.html#decisions`);
    assert(await reading.locator('#decisions').evaluate(node=>node.getBoundingClientRect().top>=0));
    await reading.locator('.journal-code pre').first().focus();
    assert.equal(await reading.locator('.journal-code pre').first().evaluate(node=>getComputedStyle(node).outlineStyle),'solid');
    const contrast = await reading.evaluate(() => {
      const luminance = color => {
        const channels = color.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(value => {
          const s = value/255;return s<=.04045 ? s/12.92 : ((s+.055)/1.055)**2.4;
        });
        return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
      };
      const paper = luminance(getComputedStyle(document.body).backgroundColor);
      return ['.journal-prose','.journal-kicker','.journal-citation','.journal-meta'].map(selector => {
        const ink = luminance(getComputedStyle(document.querySelector(selector)).color);
        return (Math.max(paper,ink)+.05)/(Math.min(paper,ink)+.05);
      });
    });
    assert(contrast.every(ratio=>ratio>=4.5),'Rendered text colours must meet 4.5:1');
    await reading.emulateMedia({forcedColors:'active'});
    assert.equal(await reading.locator('.journal-code pre').first().evaluate(node=>getComputedStyle(node).outlineStyle),'solid');
    await reading.emulateMedia({forcedColors:'none',media:'print'});
    await reading.setViewportSize({width:794,height:1123});
    assert.equal(await reading.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.equal(await reading.locator('.journal-code pre').first().evaluate(node=>getComputedStyle(node).whiteSpace),'pre-wrap');
    assert.equal(await reading.locator('.journal-toc').isVisible(),false);
    assert.equal(await reading.locator('#limitations').isVisible(),true);
    await reading.screenshot({path:path.join(out,'article-print.png'),fullPage:true});
    await reading.close();
    checks.push('Native direct section entry, scrollable keyboard code blocks, forced-colour focus and print reflow preserve complete reading content');

    const temp = fixture();
    let publishedServer;
    try {
      const generate = () => run([process.execPath,'scripts/generate_home.cjs'],temp);
      const check = () => run([process.execPath,'scripts/generate_home.cjs','--check'],temp);
      pass(check());
      const fixtureArticles = JSON.parse(JSON.stringify(articles));
      fixtureArticles[0].status='published';
      setFixtureArticles(temp,fixtureArticles);
      assert.notEqual(generate().status,0,'Unapproved publication must fail');
      fixtureArticles[0].approved=true;
      fixtureArticles[0].publishedAt='2000-02-31';
      setFixtureArticles(temp,fixtureArticles);
      assert.notEqual(generate().status,0,'An impossible date must fail');
      fixtureArticles[0].publishedAt='2000-01-02'; // Isolated test fixture only.
      setFixtureArticles(temp,fixtureArticles);pass(generate());pass(check());
      const fixtureArticle = path.join(temp,'site/journal/kv-cache-retention.html');
      assert(fs.existsSync(fixtureArticle));
      publishedServer = await serve(path.join(temp,'site'));
      const published = await browser.newPage({javaScriptEnabled:false});
      await published.goto(publishedServer.origin+'/journal.html');
      assert.equal(await published.locator('.journal-entry').count(),1);
      await published.locator('.journal-entry h3 a').click();
      await published.waitForURL('**/journal/kv-cache-retention.html');
      assert.equal(await published.locator('time').getAttribute('datetime'),'2000-01-02');
      assert.equal(await published.locator('.journal-review').count(),0);
      await published.locator('.journal-back').click();await published.waitForURL('**/journal.html');
      await published.close();
      const readingArticle = await browser.newPage();
      await readingArticle.addInitScript(()=>localStorage.setItem('dk-reading-enabled','true'));
      await readingArticle.goto(publishedServer.origin+'/journal/kv-cache-retention.html#evidence');
      await readingArticle.waitForFunction(()=>localStorage.getItem('dk-reading-v1:journal%3Akv-cache-retention'));
      assert.equal(await readingArticle.evaluate(()=>JSON.parse(localStorage.getItem('dk-reading-v1:journal%3Akv-cache-retention')).section),'evidence');
      await readingArticle.close();
      const deploy = run(['python3','scripts/prepare_deploy.py','--origin','https://metadata-test.invalid'],temp);
      pass(deploy);pass(check());
      const sitemap = fs.readFileSync(path.join(temp,'site/sitemap.xml'),'utf8');
      assert(sitemap.includes('/journal.html')&&sitemap.includes('/journal/kv-cache-retention.html'));
      assert(!sitemap.includes('projectmatch-system-design')&&!sitemap.includes('portfolio-static-content'));
      fixtureArticles[0].status='draft';fixtureArticles[0].approved=false;fixtureArticles[0].publishedAt=null;
      setFixtureArticles(temp,fixtureArticles);
      assert.notEqual(check().status,0,'Revoked output must be detected');
      assert.notEqual(run(['python3','scripts/prepare_deploy.py','--origin','https://metadata-test.invalid'],temp).status,0,'Release metadata must reject stale draft output');
      pass(generate());assert(!fs.existsSync(fixtureArticle));pass(check());
      assert(!fs.readFileSync(path.join(temp,'site/reading-documents.js'),'utf8').includes('journal:kv-cache-retention'));
      const source = path.join(temp,'site/projects.js');
      fs.writeFileSync(source,fs.readFileSync(source,'utf8').replace("42.53 → 7.11 MiB","42.53 → 7.12 MiB"));
      assert.notEqual(check().status,0);pass(generate());
      fixtureArticles[0].status='published';fixtureArticles[0].approved=true;fixtureArticles[0].publishedAt='2000-01-02';
      setFixtureArticles(temp,fixtureArticles);pass(generate());
      assert(fs.readFileSync(fixtureArticle,'utf8').includes('42.53 → 7.12 MiB'),'Article must resolve metrics from the updated project record');
      fs.writeFileSync(path.join(temp,'site/journal/owner-work.html'),'<p>Preserve owner work.</p>');
      assert.notEqual(generate().status,0);assert(fs.existsSync(path.join(temp,'site/journal/owner-work.html')));
    } finally {
      if (publishedServer) await publishedServer.close();
      fs.rmSync(temp,{recursive:true,force:true});
    }
    checks.push('Isolated publication fixture verifies approval/date gates, static article navigation, metadata, draft revocation cleanup, stale rejection, metric regeneration and preservation of unexpected owner files');
  } finally {
    await browser.close();await preview.close();
  }
  const files = ['content/journal.cjs','scripts/generate_journal.cjs','scripts/render_journal.cjs','scripts/test_journal.cjs','site/journal.html','site/journal.css','scripts/generate_home.cjs','scripts/render_project_index.cjs','scripts/prepare_deploy.py','scripts/test_evidence.cjs','package.json','README.md','site/projects.html'];
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,sourceChecks:[...sourceChecks.values()],files:Object.fromEntries(files.map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')])),publication:'All real articles remain unapproved drafts outside site/.',limitations:['Owner editorial/visual approval pending.','Physical screen-reader/device and print pagination review pending.','Task 01 quality gate remains deferred.']},null,2)+'\n');
  console.log(JSON.stringify({checks},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
