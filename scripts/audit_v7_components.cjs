'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium,firefox,webkit}=require('playwright');
const origin=process.env.PORTFOLIO_TEST_ORIGIN||'https://dharaksh-kataria-site.vercel.app';
const output=process.env.V7_OUTPUT||'test-results/v7/production-components';
const results=[];
const previous=process.env.V7_RETRY&&fs.existsSync(output+'/results.json')?JSON.parse(fs.readFileSync(output+'/results.json','utf8')).results:[];
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  for(const [engine,type]of Object.entries({chromium,firefox,webkit})){
    const browser=await type.launch();
    try{
      for(const width of [390,1440]){
        const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===390,reducedMotion:'reduce'});
        page.setDefaultTimeout(15000);
        const issues={console:[],errors:[],http:[]};
        page.on('console',m=>{if(m.type()==='error')issues.console.push(m.text());});
        page.on('pageerror',e=>issues.errors.push(e.message));
        page.on('response',r=>{if(r.status()>=400)issues.http.push({url:r.url(),status:r.status()});});
        async function check(name,action){
          const prior=previous.find(r=>r.engine===engine&&r.width===width&&r.name===name);
          if(prior?.passed){results.push(prior);return;}
          const result={engine,width,name};
          try{result.detail=await action();result.passed=true;}catch(e){result.passed=false;result.error=e.message;}
          results.push(result);console.log(result.passed?'PASS':'FAIL',engine,width,name,result.error||'');
          fs.writeFileSync(output+'/results.json',JSON.stringify({origin,results},null,2));
        }
        await check('navigation, search, Quick View and filters',async()=>{
          await page.goto(origin+'/#work',{waitUntil:'domcontentloaded'});
          await page.locator('#searchTrigger').click();
          await page.locator('#paletteInput').fill('SRM Smart');
          await page.locator('.palette-result').first().waitFor();
          await page.keyboard.press('Escape');
          assert.equal(await page.evaluate(()=>document.activeElement.id),'searchTrigger');
          if(width===390)await page.locator('#menuToggle').click();
          await page.locator(width===390?'.quick-view-mobile':'#quickViewTrigger').click();
          assert(await page.locator('#quickView').isVisible());
          await page.keyboard.press('Escape');
          await page.locator('[data-filter="research"]').click();
          assert.equal(await page.locator('.project-card:visible').count(),1);
          await page.locator('[data-filter="all"]').click();
          const project=page.locator('[data-project="kv"]');
          if(!(await project.locator('.project-xray').evaluate(node=>node.open)))await project.locator('.project-xray summary').click();
          await project.locator('[data-lens="evidence"]').click();
          assert(await page.locator('#xray-kv-evidence-panel').isVisible());
          await page.locator('#proofTabKv').click();
          assert.equal(await page.locator('#proofTabKv').getAttribute('aria-selected'),'true');
          await page.locator('#worldCanvasWrap').scrollIntoViewIfNeeded();
          await page.locator('[data-world-sector="1"]').click();
          assert.equal(await page.evaluate(()=>portfolioWorld.state.selected),1);
          await page.screenshot({path:`${output}/${engine}-${width}-universe.png`});
        });
        for(const file of fs.readdirSync('site/projects').filter(f=>f.endsWith('.html')))await check(file+' media and reading',async()=>{
          await page.goto(origin+'/projects/'+file,{waitUntil:'domcontentloaded'});
          for(const image of await page.locator('.cp-gallery img').all()){
            await image.scrollIntoViewIfNeeded();
            await page.waitForFunction(image=>image.complete&&image.naturalWidth>0,await image.elementHandle());
            await image.evaluate(image=>image.decode());
            assert(await image.evaluate(image=>image.naturalWidth>0));
          }
          const opener=page.locator('.cp-gallery-open').first();
          if(await opener.count()){
            await opener.click();await page.locator('dialog[open]').waitFor();
            await page.keyboard.press('Escape');
            assert(await opener.evaluate(node=>node===document.activeElement));
          }
          const walkthrough=page.locator('.cp-walkthrough summary');
          if(await walkthrough.count()){
            await walkthrough.click();
            await page.locator('[data-walk-step="1"]').click();
          }
          const load=page.getByRole('button',{name:'LOAD OPTIONAL VIDEO'});
          let video=null;
          if(await load.count()){
            await load.click();
            await page.waitForFunction(()=>{const v=document.querySelector('video');return v.readyState>=1||v.error;});
            video=await page.locator('video').evaluate(async v=>{const result={duration:v.duration,error:v.error?.code,codec:v.canPlayType('video/mp4')};try{await v.play();await new Promise(resolve=>setTimeout(resolve,180));result.time=v.currentTime;v.pause();}catch(e){result.playError=e.message;}return result;});
            assert(!video.error&&!video.playError,JSON.stringify(video));
          }
          const diagram=page.locator('.tg-inspect').first();
          if(await diagram.count()){
            await diagram.click();await page.locator('.cp-inspection-tools').waitFor();
            await page.keyboard.press('Escape');
            assert(await diagram.evaluate(node=>node===document.activeElement));
          }
          return {images:await page.locator('.cp-gallery img').count(),walkthrough:!!await walkthrough.count(),video};
        });
        await check('directory history, journal, résumé and contact link',async()=>{
          await page.goto(origin+'/projects.html');
          await page.locator('#directorySearch').fill('less memory');
          assert.equal(await page.locator('.directory-card:visible').count(),1);
          await page.locator('[data-clear-filters]').first().click();
          assert.equal(await page.locator('.directory-card:visible').count(),12);
          await page.goto(origin+'/projects/kv.html');await page.goBack();
          assert(new URL(page.url()).pathname.endsWith('/projects.html'));
          await page.goForward();assert(new URL(page.url()).pathname.endsWith('/projects/kv.html'));
          await page.goto(origin+'/journal.html');assert.equal(await page.locator('.journal-entry').count(),0);
          await page.goto(origin+'/profile.html');
          const download=page.waitForEvent('download');await page.locator('a[download]').first().click();
          const file=await download;assert.equal(await file.failure(),null);
          assert.equal(file.suggestedFilename(),'Dharaksh_Kataria_Resume.pdf');
          assert((await page.locator('a[href^="mailto:"]').first().getAttribute('href')).startsWith('mailto:dharaksh2807@gmail.com'));
        });
        results.push({engine,width,name:'console and network observation',...issues,passed:!issues.errors.length&&!issues.http.length&&!issues.console.length});
        fs.writeFileSync(output+'/results.json',JSON.stringify({origin,results},null,2));
        await page.close();
      }
    }finally{await browser.close();}
  }
  fs.writeFileSync(output+'/results.json',JSON.stringify({origin,results},null,2));
  if(results.some(r=>!r.passed))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
