'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const out='test-results/project-discovery';
fs.mkdirSync(out,{recursive:true});
const context={window:{}};
for(const file of ['projects.js','content-extra.js'])vm.runInNewContext(fs.readFileSync('site/'+file,'utf8'),context);
const evidence=JSON.parse(fs.readFileSync('site/evidence-records.json','utf8'));
const build=require('./project_discovery.cjs');
const model=build(context.window.PORTFOLIO,evidence.projects);
const origin='http://127.0.0.1:4173';
const checks=[];
(async()=>{
  assert.equal(model.projects.length,14);
  assert.deepEqual(model,build(context.window.PORTFOLIO,evidence.projects),'Discovery and relationships must be deterministic');
  for(const project of model.projects){
    assert(project.related.length<=3);
    assert.equal(new Set(project.related.map(p=>p.id)).size,project.related.length);
    for(const related of project.related){
      assert.notEqual(related.id,project.id);
      const target=model.projects.find(p=>p.id===related.id);
      assert(target && related.reason);
      for(const technology of related.sharedTechnologies)assert(project.technologies.includes(technology)&&target.technologies.includes(technology));
      for(const domain of related.sharedDomains)assert(project.domains.includes(domain)&&target.domains.includes(domain));
      for(const capability of related.sharedCapabilities)assert(project.capabilities.includes(capability)&&target.capabilities.includes(capability));
      assert(related.sharedTechnologies.length || related.sharedDomains.length || related.sharedCapabilities.length);
    }
  }
  assert.deepEqual(build.related({id:'isolated-fixture',technologies:['Unshared fixture'],domains:[],capabilities:[]},model.projects,model.capabilities),[]);
  for(const capability of model.capabilities)for(const project of capability.projects){
    const record=model.projects.find(p=>p.id===project.id);
    assert(record.dnaEligible && project.technologies.length);
    assert(project.technologies.every(technology=>record.technologies.includes(technology)));
  }
  checks.push('Single derived model, deterministic explained relationships, at most three matches, no self-links or arbitrary fallback, evidence-linked DNA membership');
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(origin+'/projects.html');
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('.directory-card').count(),14);
    assert.deepEqual(await page.locator('.directory-card').evaluateAll(cards => cards.slice(0,5).map(card => card.dataset.project)),
      ['srmedu', 'custodian', 'medibridge', 'projectmatch', 'kv']);
    assert.equal(await page.locator('.directory-card:visible').count(),14);
    await page.locator('#directorySearch').fill('less memory');
    assert.equal(await page.locator('.directory-card:visible').count(),1);
    assert.equal(await page.locator('.directory-card:visible').getAttribute('data-project'),'kv');
    await page.locator('[data-clear-filters]').first().click();
    await page.locator('#directorySearch').fill('team');
    for(const [name,value] of [['tech','PostgreSQL'],['domain','FULL STACK'],['status','LIVE DEMO'],['evidence','repository-fact']])await page.locator(`select[name="${name}"]`).selectOption(value);
    assert.equal(await page.locator('.directory-card:visible').count(),1);
    assert.equal(await page.locator('.directory-card:visible').getAttribute('data-project'),'projectmatch');
    const shared=page.url();
    await page.reload();
    assert.equal(await page.locator('.directory-card:visible').count(),1);
    assert.equal(await page.locator('select[name="tech"]').inputValue(),'PostgreSQL');
    assert.equal(page.url(),shared);
    await page.locator('#directorySearch').fill('no-matching-record-7391');
    assert.equal(await page.locator('.directory-card:visible').count(),0);
    assert(await page.locator('#directoryEmpty').isVisible());
    assert.match(await page.locator('#directoryCount').innerText(),/^0 of 14/);
    await page.locator('#directoryEmpty button').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.directory-card:visible').count(),14);
    assert.equal(await page.evaluate(()=>document.activeElement.id),'directorySearch');
    checks.push('Search across titles/descriptions/technologies, combined filters, shareable reload, result counts and keyboard empty-state recovery');

    await page.locator('select[name="tech"]').selectOption('Python');
    await page.locator('select[name="status"]').selectOption('RESEARCH PROTOTYPE');
    assert.equal(await page.locator('.directory-card:visible').count(),1);
    await page.goBack();
    assert.equal(await page.locator('select[name="status"]').inputValue(),'');
    assert.equal(await page.locator('select[name="tech"]').inputValue(),'Python');
    assert.equal(await page.locator('.directory-card:visible').count(),model.projects.filter(project=>project.technologies.includes('Python')).length);
    await page.goForward();
    assert.equal(await page.locator('select[name="status"]').inputValue(),'RESEARCH PROTOTYPE');
    assert.equal(await page.locator('.directory-card:visible').count(),1);
    await page.goto(origin+'/projects.html?tech=UnavailableFixture&utm_source=fixture');
    assert.equal(await page.locator('.directory-card:visible').count(),0);
    assert.equal(await page.locator('select[name="tech"]').inputValue(),'UnavailableFixture');
    await page.locator('[data-clear-filters]').first().click();
    assert.equal(new URL(page.url()).searchParams.get('utm_source'),'fixture');
    assert.equal(await page.locator('.directory-card:visible').count(),14);
    checks.push('Native back/forward restores filters without extra history entries; unknown shared filters show an honest empty result and unrelated URL parameters survive');

    await page.locator('#directorySearch').evaluate(node=>{
      node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
      node.value='memory';
      node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
    });
    assert.equal(await page.locator('.directory-card:visible').count(),14);
    await page.locator('#directorySearch').evaluate(node=>node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
    assert.equal(await page.locator('.directory-card:visible').count(),model.projects.filter(project=>project.search.includes('memory')).length);
    const ignored=await page.locator('#directorySearch').evaluate(node=>{const event=new KeyboardEvent('keydown',{key:'f',ctrlKey:true,bubbles:true,cancelable:true});node.dispatchEvent(event);return event.defaultPrevented});
    assert.equal(ignored,false);
    const capability=model.capabilities.find(c=>c.id==='llm-retrieval');
    const details=page.locator('#dna-llm-retrieval');
    await details.locator('summary').focus();await page.keyboard.press('Enter');
    assert(await details.evaluate(node=>node.open));
    await details.locator('[data-capability-filter]').focus();await page.keyboard.press('Enter');
    assert.equal(await page.locator('.directory-card:visible').count(),capability.projects.length);
    assert.equal(await page.locator('select[name="capability"]').inputValue(),'llm-retrieval');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'project-results');
    assert.equal(new URL(page.url()).hash,'#project-results');
    assert.equal(await page.locator('.dna-edges path').count(),model.capabilities.reduce((sum,c)=>sum+c.projects.length,0));
    const beforeCase=page.url();
    await page.locator('.directory-card:visible h3 a').first().focus();await page.keyboard.press('Enter');
    await page.waitForURL(/\/projects\/[^/]+\.html$/);
    assert.match(page.url(),/\/projects\/[^/]+\.html$/);
    await page.goBack();
    await page.waitForURL(beforeCase);
    assert.equal(await page.locator('select[name="capability"]').inputValue(),'llm-retrieval');
    assert.equal(await page.locator('.directory-card:visible').count(),capability.projects.length);
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'auto');
    assert.deepEqual(errors,[]);
    await page.close();
    checks.push('IME composition and browser shortcuts remain native; keyboard DNA controls filter the same records, move focus to results and preserve working case navigation');

    for(const width of [1440,390,320]){
      const responsive=await browser.newPage({viewport:{width,height:900},hasTouch:true,reducedMotion:'no-preference'});
      await responsive.goto(origin+'/projects.html');await responsive.evaluate(()=>document.fonts.ready);
      assert.equal(await responsive.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${width}px reflow at ${responsive.url()}`);
      assert.equal(await responsive.locator('canvas,iframe').count(),0);
      const expanded=await responsive.locator('#directoryFilterDetails').evaluate(node=>node.open);
      await responsive.locator('#directoryFilterDetails').evaluate(node=>{node.open=true;});
      for(const control of await responsive.locator('#project-filters input,#project-filters select,#project-filters button').all())assert((await control.boundingBox()).height>=44);
      await responsive.locator('#directoryFilterDetails').evaluate((node,open)=>{node.open=open;},expanded);
      await responsive.screenshot({path:`${out}/directory-${width}.png`});
      await responsive.locator('#project-results').evaluate(node=>scrollTo({top:scrollY+node.getBoundingClientRect().top-24,behavior:'instant'}));
      await responsive.screenshot({path:`${out}/records-${width}.png`});
      await responsive.locator('#technical-dna').scrollIntoViewIfNeeded();
      await responsive.screenshot({path:`${out}/dna-${width}.png`});
      if (width === 390) {
        const group=responsive.locator('#dna-data-authorization');
        await group.locator('summary').scrollIntoViewIfNeeded();
        let box=await group.locator('summary').boundingBox();
        await responsive.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
        assert(await group.evaluate(node=>node.open));
        const link=group.locator('[data-capability-filter]');
        await link.scrollIntoViewIfNeeded();box=await link.boundingBox();
        await responsive.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
        assert.equal(await responsive.locator('.directory-card:visible').count(),model.capabilities.find(c=>c.id==='data-authorization').projects.length);
      }
      await responsive.goto(origin+'/projects/kv.html#cp-related-projects');await responsive.evaluate(()=>document.fonts.ready);
      await responsive.locator('#cpLoading').waitFor({state:'hidden'});
      await responsive.waitForFunction(() => {
        const top=document.getElementById('cp-related-projects').getBoundingClientRect().top;
        const bottom=document.querySelector('.cp-chapters').getBoundingClientRect().bottom;
        return top>=Math.max(0,bottom) && top<innerHeight;
      });
      await responsive.waitForTimeout(1000);
      assert(await responsive.locator('#cp-related-projects').evaluate(node=>node.getBoundingClientRect().top >= document.querySelector('.cp-chapters').getBoundingClientRect().bottom));
      await responsive.screenshot({path:`${out}/related-${width}.png`});
      assert.equal(await responsive.locator('.cp-related li').count(),model.projects.find(p=>p.id==='kv').related.length);
      assert.equal(await responsive.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${width}px reflow at ${responsive.url()}`);
      await responsive.close();
    }
    checks.push('Desktop/mobile/narrow layouts at 1440/390/320px, 44px form controls, native touch DNA controls, local map scrolling, no document overflow and static related-project layouts');

    const noJS=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
    await noJS.goto(origin+'/projects.html?q=memory');
    assert.equal(await noJS.locator('.directory-card:visible').count(),14);
    assert.equal(await noJS.locator('#project-filters').isVisible(),false);
    assert(await noJS.locator('.directory-fallback').isVisible());
    for(const project of model.projects){
      assert.equal((await noJS.request.get(origin+'/'+project.route)).status(),200);
      const html=await (await noJS.request.get(origin+'/'+project.route)).text();
      assert(html.includes('id="cp-implementation"'));
      for(const relation of project.related)assert(html.includes(`href="${relation.id}.html"`));
    }
    const nativeDNA=noJS.locator('#dna-data-authorization');
    await nativeDNA.locator('summary').focus();await noJS.keyboard.press('Enter');
    assert(await nativeDNA.evaluate(node=>node.open));
    assert.equal(await nativeDNA.locator('[data-capability-filter]').isVisible(),false);
    assert(await nativeDNA.locator('a[href$="#cp-implementation"]').count()>0);
    await noJS.locator('.directory-card h3 a').first().click();await noJS.waitForURL('**/projects/srmedu.html');
    assert.equal(await noJS.locator('.cp-related li').count(),model.projects.find(p=>p.id==='srmedu').related.length);
    await noJS.close();
    checks.push('No-JavaScript browsing keeps all twelve records, native DNA details, direct evidence/case links and related recommendations');
  }finally{await browser.close();}
  fs.writeFileSync(`${out}/report.json`,JSON.stringify({checks},null,2));
  console.log(JSON.stringify({checks},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
