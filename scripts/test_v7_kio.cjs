'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, firefox, webkit } = require('playwright');
const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4173';
const output = 'test-results/v7/kio';
const results = [];
const sections = ['top','work','universe','journey','prooflab','dimensions','archive','recognition','about','motion-lab','timeline','lab','capabilities','contact'];
async function geometry(page) {
  return page.evaluate(() => {
    const host = document.getElementById('kioGuide');
    const box = host.getBoundingClientRect();
    const collisions = [];
    for (const node of document.querySelectorAll('main :is(a,button,input,select,textarea,summary,canvas,img,video,iframe)')) {
      const bounds = node.getBoundingClientRect();
      const r = {left:bounds.left,right:bounds.right,top:bounds.top,bottom:bounds.bottom,width:bounds.width,height:bounds.height};
      // Scroll rails contain offscreen controls. Compare their painted bounds.
      for (let parent=node.parentElement;parent;parent=parent.parentElement) {
        const style=getComputedStyle(parent), clip=parent.getBoundingClientRect();
        if (/(auto|scroll|hidden|clip)/.test(style.overflowX)) {
          r.left=Math.max(r.left,clip.left);r.right=Math.min(r.right,clip.right);
        }
        if (/(auto|scroll|hidden|clip)/.test(style.overflowY)) {
          r.top=Math.max(r.top,clip.top);r.bottom=Math.min(r.bottom,clip.bottom);
        }
      }
      if(r.right<=r.left||r.bottom<=r.top)continue;
      if (!node.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}) || !r.width || !r.height) continue;
      if (r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top) collisions.push(node.id || node.className || node.tagName);
    }
    return { dock: host.dataset.dock, visible: host.checkVisibility({checkVisibilityCSS:true}), box: box.toJSON(), collisions, header: document.getElementById('v6GuideToggle').checkVisibility({checkVisibilityCSS:true}) };
  });
}
(async () => {
  fs.mkdirSync(output, {recursive:true});
  for (const [engine, type] of Object.entries({chromium,firefox,webkit})) {
    const browser = await type.launch();
    try {
      for (const width of [320,390,768,1024,1440,1920]) for (const height of [900,480]) {
        const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<1024});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        const result = {engine,width,height,sections:[]};
        try {
          await page.goto(origin+'/#work');
          await page.evaluate(()=>document.fonts.ready);
          for (const section of sections) {
            await page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),section);
            await page.waitForTimeout(100);
            const state = await geometry(page);
            result.sections.push({section,...state});
            assert(state.header);
            assert(['full','compact','header'].includes(state.dock));
            if (state.visible) {
              assert(state.box.left >= 0 && state.box.top >= 68 && state.box.right <= width && state.box.bottom <= height);
              assert.deepEqual(state.collisions, [], `${section} collisions`);
              assert(await page.locator('.kio-launch-label').isVisible());
            } else assert.equal(state.dock,'header');
          }
          await page.locator('#v6GuideToggle').click();
          assert.equal(await page.locator('#kioJump option').count(),14);
          const panel=await page.locator('#kioPanel').boundingBox();
          assert(panel.x>=0&&panel.y>=68&&panel.x+panel.width<=width&&panel.y+panel.height<=height);
          await page.screenshot({path:`${output}/${engine}-${width}-${height}-panel.png`});
          await page.keyboard.press('Escape');
          assert.equal(await page.evaluate(()=>document.activeElement.id),'v6GuideToggle');
          await page.reload();
          assert.notEqual(await page.evaluate(()=>portfolioGuide.state.dock),'full','Saved minimize must persist');
          assert(!(await page.locator('#kioPanel').isVisible()));
          await page.locator('#v6GuideToggle').click();
          await page.locator('#kioHide').click();
          await page.reload();
          assert(!(await page.locator('#kioGuide').isVisible()));
          await page.locator('#v6GuideToggle').click();
          assert(await page.locator('#kioPanel').isVisible());
          await page.keyboard.press('Escape');
          await page.locator('#searchTrigger').click();
          assert(!(await page.locator('#kioGuide').isVisible()));
          await page.keyboard.press('Escape');
          assert.deepEqual(errors,[]);
          result.passed=true;
        } catch(e) {result.passed=false;result.error=e.message;}
        results.push(result);
        console.log(result.passed?'PASS':'FAIL',engine,width,height,result.error||'');
        await page.close();
      }
      const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
      try {
        await page.goto(origin+'/#work');
        await page.locator('#v6GuideToggle').click();
        for(const section of sections){
          await page.locator('#kioOptions').evaluate(node=>node.open=true);
          await page.locator('#kioJump').selectOption(section);
          assert.equal(await page.evaluate(()=>portfolioGuide.state.step),section);
          await page.locator('#kioExpand').click();
        }
        await page.keyboard.press('Escape');
        await page.goto(origin+'/profile.html');
        assert.equal(await page.locator('script[src*="guide.js"]').count(),1);
        await page.locator('a[href*="?guide=about"]').click();
        await page.waitForFunction(()=>window.portfolioGuide?.state.step==='about');
        assert(await page.locator('#kioPanel').isVisible());
        assert.equal(await page.evaluate(()=>portfolioGuide.state.step),'about');
        for(const file of fs.readdirSync('site/projects').filter(file=>file.endsWith('.html'))){
          await page.goto(origin+'/projects/'+file);
          assert.equal(await page.locator('script[src*="guide.js"]').count(),1);
          await page.locator('a[href*="?guide="]').click();
          await page.waitForFunction(file=>document.getElementById('kioGo')?.getAttribute('href')==='projects/'+file,file);
          assert(await page.locator('#kioPanel').isVisible());
          assert(!(await page.locator('#kioMessage').innerText()).includes('undefined'));
          assert.equal(await page.locator('#kioGo').getAttribute('href'),'projects/'+file);
        }
        results.push({engine,name:'14 tour stops and 13 contextual return links',passed:true});
      } catch(e){results.push({engine,name:'tour and context',passed:false,error:e.message});}
      finally {await page.close();}
      const greetingPage=await browser.newPage({viewport:{width:1440,height:900}});
      try{
        await greetingPage.goto(origin+'/',{waitUntil:'domcontentloaded'});
        await greetingPage.waitForFunction(()=>window.__portfolioOpening);
        await greetingPage.waitForTimeout(1200);
        assert(await greetingPage.locator('#kioLaunch').isVisible());
        assert(!(await greetingPage.locator('.kio-welcome').count()),'Greeting waits for the opening');
        await greetingPage.locator('#nameOpeningSkip').click();
        const focused=await greetingPage.evaluate(()=>document.activeElement.id);
        await greetingPage.waitForFunction(()=>document.getElementById('kioGuide').classList.contains('kio-welcome'));
        assert(!(await greetingPage.locator('#kioPanel').isVisible()));
        assert.equal(await greetingPage.evaluate(()=>document.activeElement.id),focused);
        await greetingPage.reload();
        if(await greetingPage.locator('#nameOpeningSkip').isVisible())await greetingPage.locator('#nameOpeningSkip').click();
        await greetingPage.waitForTimeout(1400);
        assert.equal(await greetingPage.locator('.kio-welcome').count(),0);
        for(const preference of [{hidden:true},{minimized:true},{completed:true},{resumeStepId:'work'}]){
          await greetingPage.evaluate(pref=>localStorage.setItem('dk-kio-preferences-v6',JSON.stringify(pref)),preference);
          await greetingPage.goto(origin+'/#work');
          await greetingPage.waitForTimeout(1200);
          assert.equal(await greetingPage.locator('.kio-welcome').count(),0);
        }
        results.push({engine,name:'one post-opening greeting, focus preservation and saved preferences',passed:true});
      }catch(e){results.push({engine,name:'greeting',passed:false,error:e.message});}
      finally{await greetingPage.close();}
    } finally {await browser.close();}
  }
  fs.writeFileSync(output+'/results.json',JSON.stringify(results,null,2));
  if(results.some(r=>!r.passed))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
