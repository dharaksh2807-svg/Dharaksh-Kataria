'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const {chromium, webkit, firefox} = require('playwright');
const origin = 'http://127.0.0.1:4173';
const out = 'test-results/reading-tools';
const checks = [];
const engines = [];
fs.mkdirSync(out,{recursive:true});
const context = {window:{}};
vm.runInNewContext(fs.readFileSync('site/reading-documents.js','utf8'),context);
const catalog = context.window.PORTFOLIO_READING;
const key = id => 'dk-reading-v1:' + encodeURIComponent(id);
const sha = buffer => crypto.createHash('sha256').update(buffer).digest('hex');
async function pageFor(browser, options = {}) {
  const page = await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce',...options});
  await page.addInitScript(()=>{
    window.readingNavigationSettled=true;
    addEventListener('pagereveal',event=>{
      if(event.viewTransition){window.readingNavigationSettled=false;event.viewTransition.finished.finally(()=>{window.readingNavigationSettled=true;}).catch(()=>{});}
    });
  });
  page.scriptsEnabled = options.javaScriptEnabled !== false;
  page.errors = [];
  page.on('pageerror',error=>page.errors.push(error.message));
  await page.route('**/*',route=>route.request().url().startsWith(origin)||route.request().url().startsWith('http://127.0.0.1:4174')?route.continue():route.abort());
  return page;
}
async function goto(page, route) {
  await page.goto(origin+'/'+route);
  if(page.scriptsEnabled) await page.waitForFunction(()=>window.readingNavigationSettled!==false);
}
(async()=>{
  assert.equal(catalog.documents.length,12,'Only actual public cases, no unapproved journal drafts');
  assert.equal(sha(fs.readFileSync('site/'+catalog.resume)),'dd45a5bb4d75d5a027ab00422d1d02f9597afb37d16abd130c790b1d4adc4e4a');
  for (const record of catalog.documents) {
    const html = fs.readFileSync('site/'+record.route,'utf8');
    assert.equal(new Set(record.sections.map(section=>section.id)).size,record.sections.length);
    for (const section of record.sections) assert(html.includes(`id="${section.id}"`));
  }
  checks.push('Generated catalog owns routes and stable sections, excludes all three unapproved drafts, approved PDF SHA-256 unchanged');
  for (const [name,type] of Object.entries({chromium,webkit,firefox})) {
    const browser = await type.launch();
    try {
      const page = await pageFor(browser);
      await page.addInitScript(()=>Object.defineProperty(navigator,'pdfViewerEnabled',{configurable:true,get:()=>true}));
      await goto(page,'profile.html');
      const preview = page.locator('[data-resume-preview]');
      await preview.focus(); await page.keyboard.press('Enter');
      assert(await page.locator('.resume-dialog').isVisible());
      assert.equal(await page.locator('.resume-embed object').count(),0,'No compulsory PDF plugin loading');
      assert.equal(await page.locator('[data-resume-original]').getAttribute('href'),origin+'/'+catalog.resume);
      assert.equal(await page.locator('[data-resume-download]').getAttribute('href'),origin+'/'+catalog.resume);
      const downloadEvent = page.waitForEvent('download');
      await page.locator('[data-resume-download]').click();
      const download = await downloadEvent;
      assert.equal(download.suggestedFilename(),'Dharaksh_Kataria_Resume.pdf');
      assert.equal(await download.failure(),null);
      assert.equal(sha(fs.readFileSync(await download.path())),sha(fs.readFileSync('site/'+catalog.resume)));
      await page.locator('[data-resume-load]').click();
      assert.equal(await page.locator('.resume-embed object').getAttribute('data'),origin+'/'+catalog.resume);
      assert(await page.locator('.resume-fallback').isVisible());
      assert.equal(await page.evaluate(()=>document.activeElement.hasAttribute('data-resume-close')),true,'Loading an embed preserves modal keyboard focus');
      await page.locator('[data-resume-close]').focus();
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>document.activeElement.matches('[data-resume-preview]'));
      assert.equal(await page.locator('.resume-dialog[open]').count(),0);
      await page.waitForFunction(()=>!document.querySelector('.resume-embed object'));
      assert.equal(await page.locator('.resume-embed object').count(),0);
      // A native link still owns modified activation.
      assert.equal(await preview.evaluate(node=>{
        const event=new MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true,button:0});
        let prevented;
        document.addEventListener('click',event=>{prevented=event.defaultPrevented;event.preventDefault();},{once:true});
        node.dispatchEvent(event);
        return prevented;
      }),false);
      await page.setViewportSize({width:390,height:844});
      await preview.click();
      assert.equal(await page.locator('[data-resume-load]').isVisible(),false);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await page.locator('[data-resume-close]').click();
      await page.setViewportSize({width:1440,height:1000});
      await page.evaluate(()=>Object.defineProperty(navigator,'pdfViewerEnabled',{configurable:true,get:()=>false}));
      await preview.click();
      assert.equal(await page.locator('[data-resume-load]').isVisible(),false);
      await page.locator('[data-resume-close]').click();
      await goto(page,'projects/kv.html#cp-experiment');
      await page.waitForTimeout(1200);
      assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('dk-reading-v1:')).length),0);
      await goto(page,'projects.html#continue-reading');
      await page.locator('[data-reading-opt-in]').check();
      await goto(page,'projects/kv.html#cp-experiment');
      await page.waitForFunction(()=>localStorage.getItem('dk-reading-v1:case%3Akv'));
      const saved = await page.evaluate(()=>JSON.parse(localStorage.getItem('dk-reading-v1:case%3Akv')));
      assert.deepEqual(Object.keys(saved).sort(),['id','progress','section','updatedAt']);
      assert.equal(saved.section,'cp-experiment');
      const progress = await page.locator('.cp-chapters-progress').evaluate(node=>parseFloat(node.style.width));
      assert(Math.abs(saved.progress-progress)<1,'Existing chapter progress remains authoritative');
      assert.equal(await page.locator('.cp-chapters-progress').count(),1);
      await goto(page,'projects.html#continue-reading');
      assert.equal(await page.locator('[data-reading-list] li').count(),1);
      await page.locator('[data-reading-list] a').click();
      await page.waitForURL('**/projects/kv.html#cp-experiment');
      assert((await page.locator('#cp-experiment').boundingBox()).y>=0);
      await goto(page,'projects.html#continue-reading');
      // Invalid values, unknown documents, obsolete anchors and malicious titles never become arbitrary links.
      await page.evaluate(records=>{
        localStorage.setItem('dk-reading-v1:case%3Akv',JSON.stringify({id:'case:kv',section:'removed-anchor',progress:50,updatedAt:Date.now()}));
        localStorage.setItem('dk-reading-v1:unknown','{"id":"unknown"}');
        localStorage.setItem('dk-reading-v1:broken','{');
        localStorage.setItem('dk-reading-v1:case%3Ametro',JSON.stringify({id:'case:metro',section:'x',progress:1000,updatedAt:Date.now()}));
        for(const record of records.slice(0,10))if(record.id!=='case:kv')localStorage.setItem('dk-reading-v1:'+encodeURIComponent(record.id),JSON.stringify({id:record.id,section:record.sections[0].id,progress:1,updatedAt:Date.now()-1000}));
      },catalog.documents);
      await page.reload();
      assert.equal(await page.locator('[data-reading-list] li').count(),8);
      const fallback = page.locator('[data-reading-list] a[href*="kv.html"]');
      assert((await fallback.getAttribute('href')).endsWith('#'+catalog.documents.find(record=>record.id==='case:kv').sections[0].id));
      assert.equal(await page.evaluate(()=>localStorage.getItem('dk-reading-v1:unknown')),null);
      await page.locator('[data-reading-list] button').first().click();
      assert.equal(await page.locator('[data-reading-list] li').count(),7);
      await page.locator('[data-reading-clear]').click();
      assert.equal(await page.locator('[data-reading-list] li').count(),0);
      await page.locator('[data-reading-opt-in]').uncheck();
      assert.equal(await page.evaluate(()=>localStorage.getItem('dk-reading-enabled')),'false');
      assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('dk-reading-v1:')).length),0);
      await page.close();
      const blocked = await pageFor(browser);
      await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError');}}));
      await goto(blocked,'projects.html#continue-reading');
      assert(await blocked.locator('[data-reading-status]').innerText().then(text=>text.includes('unavailable')));
      assert(await blocked.locator('[data-reading-opt-in]').isDisabled());
      assert.equal(await blocked.locator('.directory-card').count(),12);
      assert.deepEqual(blocked.errors,[]);
      await blocked.close();
      const nojs = await pageFor(browser,{javaScriptEnabled:false,viewport:{width:390,height:844}});
      await goto(nojs,'projects/srmedu.html#cp-provenance');
      await nojs.emulateMedia({media:'print'});
      assert(await nojs.locator('#evidence-srmedu-impact').isVisible(),'Collapsed evidence prints without JavaScript');
      assert.equal(await nojs.locator('.cp-capture:visible').count(),await nojs.locator('.cp-capture').count());
      assert.equal(await nojs.locator('[data-print-document]:visible').count(),0);
      assert.equal(await nojs.locator('.cp-hero-art:visible').count(),0);
      await nojs.close();
      engines.push({name,result:page.errors.length?'FAIL':'PASS',unexpectedPageErrors:page.errors.length,errors:page.errors});
    } finally { await browser.close(); }
  }
  checks.push('Chromium/WebKit/Firefox exact PDF open/download/hash, capability-fixture embed construction, unsupported/mobile fallback, Escape from dialog controls/restored focus and modified links');
  checks.push('All three engines opt-in-only bounded local records, stable resume, unchanged chapter progress, validation, obsolete anchors, remove/clear/disable and blocked storage');
  checks.push('All three engines no-JavaScript print exposes collapsed sources and every screenshot, hides decorative hero and controls');
  const browser = await chromium.launch();
  const integrationErrors = [];
  try {
    const page = await pageFor(browser);
    await goto(page,'index.html#work');
    await page.locator('#quickViewTrigger').click();
    await page.locator('#quickView [data-resume-preview]').click();
    assert.equal(await page.locator('dialog[open]').count(),2);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement.matches('#quickView [data-resume-preview]'));
    assert(await page.locator('#quickView').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog[open]').count(),0);
    await page.evaluate(()=>{window.printCalls=0;window.print=()=>window.printCalls++;});
    await goto(page,'projects/kv.html');
    await page.evaluate(()=>{window.printCalls=0;window.print=()=>window.printCalls++;});
    await page.locator('[data-print-document]').click();
    assert.equal(await page.evaluate(()=>window.printCalls),1);
    checks.push('Existing Quick View remains open under native résumé dialog and receives restored focus, each Escape closes only the top dialog');
    const quota = await pageFor(browser);
    await quota.addInitScript(()=>{
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){if(key.startsWith('dk-reading'))throw new DOMException('Quota exceeded','QuotaExceededError');return set.call(this,key,value);};
    });
    await goto(quota,'projects.html#continue-reading');
    await quota.locator('[data-reading-opt-in]').click();
    assert(await quota.locator('[data-reading-opt-in]').isDisabled());
    assert((await quota.locator('[data-reading-status]').innerText()).includes('unavailable'));
    assert.deepEqual(quota.errors,[]);
    await quota.close();
    const sharedContext = await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
    const shared = await pageFor(sharedContext);
    await goto(shared,'projects.html#continue-reading');
    await shared.locator('[data-reading-opt-in]').check();
    const first = await shared.context().newPage();
    const second = await shared.context().newPage();
    await first.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
    await second.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
    await first.goto(origin+'/projects/kv.html#cp-experiment');
    await first.waitForFunction(()=>localStorage.getItem('dk-reading-v1:case%3Akv'));
    await second.goto(origin+'/projects/projectmatch.html#cp-limitations');
    await shared.waitForFunction(()=>document.querySelectorAll('[data-reading-list] li').length===2);
    // Clear in another tab cancels older pending writes before either document exits.
    await first.evaluate(()=>dispatchEvent(new Event('scroll')));
    await second.evaluate(()=>dispatchEvent(new Event('scroll')));
    await shared.locator('[data-reading-clear]').click();
    await first.waitForTimeout(1100);
    assert.equal(await shared.locator('[data-reading-list] li').count(),0);
    await first.close(); await second.close();
    assert.equal(await shared.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('dk-reading-v1:')).length),0);
    await shared.locator('[data-reading-opt-in]').uncheck();
    await shared.close();
    await sharedContext.close();
    checks.push('Quota failure remains readable, concurrent documents retain separate bounded records, cross-tab clear cancels stale pending saves, native print control invokes window.print');
    await goto(page,'projects/kv.html#cp-provenance');
    const initial = await page.locator('details').evaluateAll(nodes=>nodes.map(node=>node.open));
    await page.emulateMedia({media:'print'});
    assert(await page.locator('#evidence-kv-impact').isVisible());
    assert.equal(await page.locator('.tg-chart table:visible').count(),2);
    await page.pdf({path:out+'/kv-case-print.pdf',preferCSSPageSize:true,printBackground:true,tagged:true});
    await page.emulateMedia({media:'screen'});
    assert.deepEqual(await page.locator('details').evaluateAll(nodes=>nodes.map(node=>node.open)),initial);
    await page.goto('http://127.0.0.1:4174/journal/kv-cache-retention.html');
    assert(await page.locator('.journal-review').isVisible());
    await page.emulateMedia({media:'print'});
    assert(await page.locator('#sources').isVisible());
    await page.pdf({path:out+'/unapproved-journal-draft-print.pdf',preferCSSPageSize:true,printBackground:true,tagged:true});
    assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('dk-reading-v1:')).length),0);
    checks.push('Native case and owner-only journal draft PDFs preserve sources, tables and draft status, collapsed details restore after print, drafts remain outside history');
    integrationErrors.push(...page.errors);
    await page.close();
  } finally { await browser.close(); }
  fs.writeFileSync(out+'/report.json',JSON.stringify({checks,engines,integrationErrors},null,2));
  console.log(JSON.stringify({checks,engines,integrationErrors},null,2));
  assert.deepEqual([...engines.flatMap(engine=>engine.errors),...integrationErrors],[],'Strict reading gate retains every unexpected browser error');
})().catch(error=>{console.error(error);process.exitCode=1;});
