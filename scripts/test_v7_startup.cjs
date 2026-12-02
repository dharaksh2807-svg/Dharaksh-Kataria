'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const origin=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:4173';
const results=[];
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const width of [390,1440]){
      const page=await browser.newPage({viewport:{width,height:900}});
      await page.addInitScript(()=>{
        window.startupShifts=[];
        new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)startupShifts.push(entry.value);}).observe({type:'layout-shift',buffered:true});
      });
      await page.route('**/main.js?*',async route=>{
        const response=await route.fetch();
        await new Promise(resolve=>setTimeout(resolve,1000));
        await route.fulfill({response});
      });
      const navigation=page.goto(origin+'/',{waitUntil:'load'});
      await page.waitForFunction(()=>performance.getEntriesByType('paint').some(entry=>entry.name==='first-contentful-paint'));
      assert.equal(await page.locator('#top').evaluate(node=>node.getBoundingClientRect().top),0);
      assert(!(await page.locator('.content-fallback-links').isVisible()));
      assert.equal(await page.locator('.intro').evaluate(node=>getComputedStyle(node).display),'block');
      await navigation;
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(1200);
      const cls=await page.evaluate(()=>startupShifts.reduce((sum,value)=>sum+value,0));
      assert(cls<.02,`Cold startup CLS ${cls}`);
      results.push({width,cls,passed:true});
      await page.close();
    }
    for(const javaScriptEnabled of [false,true]){
      const page=await browser.newPage({javaScriptEnabled,viewport:{width:390,height:900}});
      if(javaScriptEnabled)await page.route('**/main.js?*',route=>route.abort());
      await page.goto(origin+'/');
      assert(await page.locator('.content-fallback-links').isVisible());
      assert.equal(await page.locator('.intro').isVisible(),false);
      assert.equal(await page.locator('.project-card').count(),6);
      await page.close();
      results.push({name:javaScriptEnabled?'failed-controller fallback':'no-JavaScript fallback',passed:true});
    }
  }finally{
    await browser.close();
    fs.mkdirSync('test-results/v7/startup',{recursive:true});
    fs.writeFileSync('test-results/v7/startup/results.json',JSON.stringify(results,null,2));
  }
  console.log(JSON.stringify(results,null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
