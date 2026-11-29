'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const out = 'test-results/evidence-foundation';
fs.mkdirSync(out, { recursive:true });
const origin = 'http://127.0.0.1:4173';
const model = JSON.parse(fs.readFileSync('site/evidence-records.json','utf8'));
const context = { window:{} };
for (const file of ['projects.js','content-extra.js']) vm.runInNewContext(fs.readFileSync('site/'+file,'utf8'),context);
const projects = [...context.window.PORTFOLIO.projects,...context.window.PORTFOLIO.archive];
const checks = [];
(async () => {
  assert.equal(model.projects.length,12);
  const recordIds = [];
  for (const entry of model.projects) {
    const project = projects.find(p => p.id === entry.id);
    for (const record of entry.records) {
      recordIds.push(record.id);
      assert(model.kinds[record.kind]);
      if (record.metrics) assert.deepEqual(record.metrics.map(({id,value,label})=>({id,value,label})), Array.from(project.impact.metrics,({id,value,label})=>({id,value,label})));
      if (record.sourceRevision) assert(record.source.href.includes(record.sourceRevision));
      if (record.kind === 'reviewed-capture') {
        assert(record.review.approved && record.review.privacyReviewed && record.sha256.length === 64);
        assert.equal(crypto.createHash('sha256').update(fs.readFileSync('site/'+record.file)).digest('hex'),record.sha256);
      }
      if (record.kind === 'independently-verified') assert(record.verifiedBy && record.verifiedAt && record.source, 'Independent verification needs explicit attribution and evidence');
    }
  }
  assert.equal(new Set(recordIds).size,recordIds.length);
  assert.equal(model.projects.find(p=>p.id==='metro').records.filter(r=>r.source).length,0);
  checks.push('Unique evidence/metric references, authoritative values, exact recorded revisions, honest evidence classes and Metro privacy');
  const browser = await chromium.launch();
  try {
    const noJS = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
    for (const project of model.projects) {
      await noJS.goto(`${origin}/${project.route}#cp-limitations`);
      await noJS.evaluate(()=>document.fonts.ready);
      // Native smooth anchor scrolling still runs with page scripts disabled.
      // Poll from the test process because page-side RAF polling is disabled.
      let lastScroll = null, stable = 0;
      for (let poll=0; poll<30 && stable<4; poll++) {
        await noJS.waitForTimeout(100);
        const position = await noJS.evaluate(() => ({y:scrollY,top:document.getElementById('cp-limitations').getBoundingClientRect().top}));
        stable = position.y === lastScroll && position.top >= 0 && position.top < 844 ? stable+1 : 0;
        lastScroll = position.y;
      }
      assert(stable >= 4, `Native hash scroll did not settle for ${project.id}`);
      const target = noJS.locator('#cp-limitations');
      assert(await target.isVisible());
      const box = await target.boundingBox();
      assert(box.y >= 0 && box.y < 844,project.id);
      assert.equal(await noJS.locator('.cp-copy-section').count(),0);
      const ids = await noJS.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id));
      assert.equal(ids.length,new Set(ids).size);
      for (const record of project.records) assert(ids.includes(record.section));
      await noJS.locator('#cp-provenance > summary').focus();
      await noJS.keyboard.press('Enter');
      assert(await noJS.locator('#cp-provenance').evaluate(node=>node.open));
      assert.equal(await noJS.locator('[data-evidence-id]').count(),project.records.length);
      assert.equal(await noJS.evaluate(()=>document.documentElement.scrollWidth > innerWidth),false);
      for (const url of await noJS.locator('#cp-provenance a[href^="../assets/"]').evaluateAll(nodes=>nodes.map(n=>n.href))) assert.equal((await noJS.request.get(url)).status(),200);
    }
    await noJS.goto(`${origin}/projects/kv.html#evidence-kv-impact`);
    await noJS.evaluate(()=>document.fonts.ready);
    await noJS.waitForTimeout(1200);
    assert(await noJS.locator('#cp-provenance').evaluate(node=>node.open),'Native fragment entry expands source details');
    const sourceBox=await noJS.locator('#evidence-kv-impact').boundingBox();
    assert(sourceBox.y>=0 && sourceBox.y<844);
    await noJS.goto(`${origin}/projects/kv.html#cp-experiment`);
    await noJS.waitForTimeout(1200);
    assert(await noJS.locator('#cp-experiment').isVisible());
    await noJS.screenshot({path:`${out}/no-js-experiment.png`});
    await noJS.close();
    checks.push('All 12 no-JavaScript case routes retain direct limitations entry, unique anchors, native expandable sources and working local references');

    for (const width of [1440,390]) {
      const page = await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      for (const hash of ['cpStory','cp-chapter-cp-engineering','cp-experiment','cp-limitations']) {
        await page.goto(`${origin}/projects/kv.html#${hash}`);
        await page.evaluate(()=>document.fonts.ready);
        await page.waitForFunction(hash => {
          const top=document.getElementById(hash).getBoundingClientRect().top;
          const previous=window.linkScrollSample;
          window.linkScrollSample={y:scrollY,stable:previous?.y===scrollY ? previous.stable+1 : 0};
          return window.linkScrollSample.stable>=4 && top>=Math.max(0,document.querySelector('.cp-chapters').getBoundingClientRect().bottom)-1 && top<innerHeight;
        },hash);
        const position=await page.locator('#'+hash).evaluate(node=>({top:node.getBoundingClientRect().top,nav:document.querySelector('.cp-chapters').getBoundingClientRect().bottom}));
        assert(position.top >= Math.max(0,position.nav)-1 && position.top<900,`${width} ${hash} ${JSON.stringify(position)}`);
        assert.equal(await page.locator('.cp-chapters-link').count(),7);
        assert.equal(await page.locator('.cp-chapters-progress').count(),1);
      }
      await page.locator('.cp-chapters-link').filter({hasText:'Architecture'}).click();
      await page.waitForURL('**/kv.html#cp-chapter-cp-engineering');
      await page.goBack();assert.equal(new URL(page.url()).hash,'#cp-limitations');
      await page.goForward();assert.equal(new URL(page.url()).hash,'#cp-chapter-cp-engineering');
      await page.locator('#cp-provenance > summary').click();
      // CSSOM omits the trailing .0 for integral percentages.
      await page.waitForFunction(()=>parseFloat(document.querySelector('.cp-chapters-progress').style.width)===Number((scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*100).toFixed(1)));
      await page.locator('#cp-provenance').evaluate(node=>scrollTo({top:scrollY+node.getBoundingClientRect().top-parseFloat(getComputedStyle(node).scrollMarginTop),behavior:'instant'}));
      await page.screenshot({path:`${out}/sources-${width}.png`});
      assert.deepEqual(errors,[]);
      await page.close();
    }
    checks.push('Desktop/mobile direct chapter/experiment/limitations entry clears sticky navigation; native back/forward and one reading-progress indicator remain functional');

    for (const mode of ['success','fallback','failure']) {
      const page=await browser.newPage({reducedMotion:'reduce'});
      await page.addInitScript(mode=>{
        window.copied=[];
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{if(mode==='success')window.copied.push(text);else throw new Error('Denied for focused test')}}});
        document.execCommand = command => {
          if(mode==='fallback' && command==='copy'){window.copied.push(document.activeElement.value);return true;}
          return false;
        };
      },mode);
      await page.goto(`${origin}/projects/kv.html?review=1#cp-experiment`);
      const button=page.locator('[data-section-link="cp-limitations"] .cp-copy-section');
      await button.focus();await page.keyboard.press('Enter');
      const expected=`${origin}/projects/kv.html?review=1#cp-limitations`;
      if(mode==='failure') {
        await page.waitForFunction(()=>document.querySelector('.cp-section-link-status[role="status"]')?.textContent.includes('Copy failed'));
        assert.equal(await page.locator('.cp-section-link-status a').getAttribute('href'),expected);
      } else {
        await page.waitForFunction(()=>document.querySelector('.cp-section-link-status')?.textContent==='Section link copied.');
        assert.deepEqual(await page.evaluate(()=>window.copied),[expected]);
      }
      assert(await button.evaluate(node=>node===document.activeElement));
      assert.equal(new URL(page.url()).hash,'#cp-experiment','Copying must not navigate or add history');
      if (mode === 'success') {
        await page.locator('.cp-media .cp-copy-section').focus();
        assert.equal(await page.locator('.cp-media .cp-copy-section').evaluate(node=>getComputedStyle(node).outlineColor),'rgb(215, 182, 138)');
      }
      await page.close();
    }
    checks.push('Keyboard clipboard success, native copy fallback and complete failure feedback preserve focus, query, current hash and history');
    const unavailable=await browser.newPage({reducedMotion:'reduce'});
    await unavailable.route('**/clipboard.js', route=>route.abort());
    await unavailable.goto(`${origin}/projects/kv.html#cp-limitations`);
    assert.equal(await unavailable.locator('.cp-copy-section').count(),0);
    assert(await unavailable.locator('[data-section-link="cp-limitations"] a').isVisible());
    await unavailable.goto(`${origin}/#contact`);
    await unavailable.locator('#copyEmail').click();
    assert.match(await unavailable.locator('#toast').innerText(),/COPY FAILED/);
    await unavailable.close();
    checks.push('Clipboard-helper load failure preserves native section links and email failure feedback');
  } finally {await browser.close();}

  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'dk-evidence-stale-'));
  try {
    for(const dir of ['site/projects','site/assets/media','scripts','content'])fs.mkdirSync(path.join(temp,dir),{recursive:true});
    for(const file of ['content/journal.cjs','scripts/generate_journal.cjs','scripts/render_journal.cjs','site/journal.html','site/content-resilience.js','scripts/test_static_content.cjs','QA_REPORT.md'])fs.copyFileSync(file,path.join(temp,file));
    for(const file of ['content/graphics.cjs','scripts/technical_graphics.cjs'])fs.copyFileSync(file,path.join(temp,file));
    for(const file of ['content/walkthroughs.cjs','scripts/render_walkthroughs.cjs'])fs.copyFileSync(file,path.join(temp,file));
    for(const walkthrough of Object.values(require('../content/walkthroughs.cjs')))for(const step of walkthrough.steps)fs.copyFileSync('site/assets/media/'+step.media,path.join(temp,'site/assets/media',step.media));
    fs.cpSync('site/assets/graphics',path.join(temp,'site/assets/graphics'),{recursive:true});
    for(const file of ['site/index.html','site/profile.html','site/projects.js','site/content-extra.js','site/project-renderer.js','site/evidence-records.json','site/assets/media/captures.json','scripts/generate_home.cjs','scripts/reading_tools.cjs','site/reading-documents.js','site/assets/Dharaksh_Kataria_Resume.pdf','scripts/generate_cases.cjs','scripts/evidence_model.cjs','scripts/render_profile.cjs','scripts/project_discovery.cjs','scripts/render_project_index.cjs','site/projects.html',...model.projects.map(p=>'site/'+p.route)])fs.copyFileSync(file,path.join(temp,file));
    const run=()=>spawnSync(process.execPath,[path.join(temp,'scripts/generate_home.cjs'),'--check'],{encoding:'utf8'});
    assert.equal(run().status,0);
    const file=path.join(temp,'site/projects.js');fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace("value: '802'","value: '803'"));
    assert.equal(run().status,1,'Stale evidence records and generated cards must be rejected');
    const generated=spawnSync(process.execPath,[path.join(temp,'scripts/generate_home.cjs')],{encoding:'utf8'});
    assert.equal(generated.status,0);
    const updated=fs.readFileSync(path.join(temp,'site/projects/srmedu.html'),'utf8');
    assert.match(updated, /data-metric-ref="srmedu\/active-users"><strong>803<\/strong>/);
    assert.match(updated, /Reported 803 active users/);
    assert.equal(run().status,0);
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('42.53 → 7.11 MiB','42.53 → 7.12 MiB'));
    assert.equal(run().status,1,'Chart output must become stale when its authoritative measurement changes');
    const chartBuild=spawnSync(process.execPath,[path.join(temp,'scripts/generate_home.cjs')],{encoding:'utf8'});
    assert.equal(chartBuild.status,0,chartBuild.stderr);
    assert(fs.readFileSync(path.join(temp,'site/assets/graphics/kv-retained-kv-memory.svg'),'utf8').includes('7.12 MiB'));
    assert(fs.readFileSync(path.join(temp,'site/projects/kv.html'),'utf8').includes('7.12 MiB'));
    assert.equal(run().status,0);
    const walkthroughFile=path.join(temp,'content/walkthroughs.cjs');
    fs.writeFileSync(walkthroughFile,fs.readFileSync(walkthroughFile,'utf8').replace('Semester grouping','Semester grouping fixture'));
    assert.equal(run().status,1,'Authoritative annotation edits must invalidate static media output');
    const walkthroughBuild=spawnSync(process.execPath,[path.join(temp,'scripts/generate_home.cjs')],{encoding:'utf8'});
    assert.equal(walkthroughBuild.status,0,walkthroughBuild.stderr);
    assert(fs.readFileSync(path.join(temp,'site/projects/srmedu.html'),'utf8').includes('Semester grouping fixture'));
    assert.equal(run().status,0);
    const remainingWalkthroughs=require(walkthroughFile);
    delete remainingWalkthroughs.postpro;
    fs.writeFileSync(walkthroughFile,'module.exports = '+JSON.stringify(remainingWalkthroughs)+';\n');
    assert.equal(run().status,1,'Removed walkthroughs must invalidate their generated output');
    const removalBuild=spawnSync(process.execPath,[path.join(temp,'scripts/generate_home.cjs')],{encoding:'utf8'});
    assert.equal(removalBuild.status,0,removalBuild.stderr);
    assert(!fs.readFileSync(path.join(temp,'site/projects/postpro.html'),'utf8').includes('GENERATED WALKTHROUGH START'));
    assert.equal(run().status,0);
  } finally {fs.rmSync(temp,{recursive:true,force:true});}
  checks.push('Generated-content check rejects an authoritative metric change in an isolated fixture');
  fs.writeFileSync(`${out}/report.json`,JSON.stringify({checks},null,2));
  console.log(JSON.stringify({checks},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
