'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium,firefox,webkit} = require('playwright');
const origin=process.env.PORTFOLIO_TEST_ORIGIN||'https://dharaksh-kataria-site.vercel.app';
const output=process.env.V7_OUTPUT||'test-results/v7/production-opening';
const results=[];
const previous=process.env.V7_RETRY&&fs.existsSync(output+'/results.json')?JSON.parse(fs.readFileSync(output+'/results.json','utf8')).results:[];
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  for(const [engine,type] of Object.entries({chromium,firefox,webkit})){
    const browser=await type.launch();
    try{
      for(const width of [320,390,768,1024,1440,1920])for(const height of [900,480]){
        const prior=previous.find(r=>r.engine===engine&&r.width===width&&r.height===height);
        if(prior?.passed){results.push(prior);continue;}
        const page=await browser.newPage({viewport:{width,height},hasTouch:width<1024});
        page.setDefaultTimeout(15000);
        const result={engine,width,height,modes:[],errors:[]};
        if(prior)result.previousAttempt={phase:prior.phase,failure:prior.failure};
        page.on('pageerror',e=>result.errors.push(e.message));
        try{
          result.phase='entry';
          await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:45000});
          await page.waitForFunction(()=>window.__riftDirector?.getState().webglReady);
          await page.evaluate(()=>document.fonts.ready);
          assert.equal(await page.evaluate(()=>__portfolioOpening.ready),false);
          for(const mode of ['director','kinetic','fracture','infinite','ascension']){
            await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
            if(width<=760)await page.locator('#riftModeSelect').selectOption(mode);
            else await page.locator(`button[data-rift-mode="${mode}"]`).click();
            await page.evaluate(()=>scrollTo({top:(document.querySelector('.intro').offsetHeight-innerHeight)*.45,behavior:'instant'}));
            await page.waitForTimeout(140);
            const state=await page.evaluate(()=>__riftDirector.getState());
            assert.equal(state.mode,mode);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
            await page.screenshot({path:`${output}/${engine}-${width}-${height}-${mode}.jpg`,type:'jpeg',quality:65});
            result.modes.push({mode,webglReady:state.webglReady,renderedFrames:state.renderedFrames});
          }
          result.phase='opening handoff';
          await page.evaluate(()=>scrollTo({top:(document.querySelector('.intro').offsetHeight-innerHeight)*(innerHeight<=500?1:.95),behavior:'instant'}));
          // The existing <=500px compact opening uses native fast travel.
          if(height<=500)await page.evaluate(()=>scrollTo({top:innerHeight*2,behavior:'instant'}));
          await page.waitForFunction(()=>__portfolioOpening.ready&&!__portfolioOpening.active);
          assert(await page.locator('#nameHeroTitle').isVisible());
          await page.screenshot({path:`${output}/${engine}-${width}-${height}-signature.jpg`,type:'jpeg',quality:65});
          result.phase='signature exit';
          await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
          await page.mouse.wheel(0,300);
          if(height>500)await page.waitForFunction(()=>__portfolioHeroExit.getState().active);
          else assert.equal(await page.evaluate(()=>__portfolioHeroExit.getState().active),false);
          await page.mouse.wheel(0,1200);
          await page.waitForFunction(()=>!__portfolioHeroExit.getState().active);
          const frames=await page.evaluate(()=>__riftDirector.getState().renderedFrames);
          await page.waitForTimeout(200);
          assert((await page.evaluate(()=>__riftDirector.getState().renderedFrames))<=frames+1);
          assert.deepEqual(result.errors,[]);
          result.passed=true;
        }catch(e){result.passed=false;result.failure=e.message;result.state=await page.evaluate(()=>({opening:window.__portfolioOpening?{ready:__portfolioOpening.ready,active:__portfolioOpening.active}:null,director:window.__riftDirector?.getState(),scrollY})).catch(()=>null);await page.screenshot({path:`${output}/${engine}-${width}-${height}-failure.jpg`,type:'jpeg',quality:75}).catch(()=>{});}
        results.push(result);
        fs.writeFileSync(output+'/results.json',JSON.stringify({origin,date:new Date().toISOString(),results},null,2));
        console.log(result.passed?'PASS':'FAIL',engine,width,height,result.failure||'');
        await page.close();
      }
    }finally{await browser.close();}
  }
  fs.writeFileSync(output+'/results.json',JSON.stringify({origin,date:new Date().toISOString(),results},null,2));
  if(results.some(r=>!r.passed))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
