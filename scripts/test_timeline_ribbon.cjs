/* Focused acceptance for the production chronology entry point. */
'use strict';
const {chromium, firefox, webkit} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4190';
const engine = process.env.PORTFOLIO_BROWSER || 'chromium';
const out = 'test-results/timeline-infinity-speed';
const screenshots = 'screenshots/timeline-infinity-speed';
fs.mkdirSync(out, {recursive: true});
fs.mkdirSync(screenshots, {recursive: true});
const checks = [];
const errors = [];
const geometryFailures = [];
const widths = [390, 768, 1024, 1440, 1920];
const expectedTitles = ['OODP Mastery', 'ProjectMatch', 'SRM Smart Study Hub', 'FairShift', 'KV-Cache Compression', 'Metro Runner 3D', 'MediBridge', 'Custodian'];
const sleep = (page, ms) => page.waitForTimeout(ms);
const transforms = page => page.locator('.timeline-event').evaluateAll(cards => cards.map(card => card.style.transform));
const activeTitle = page => page.locator('.timeline-event.is-active h3').textContent();
async function settled(page, title) {
  await page.waitForFunction(title => {
    const section = document.querySelector('#timeline');
    return !section.classList.contains('is-moving') && section.querySelector('.is-active h3')?.textContent === title;
  }, title);
}
async function park(page) {
  await page.locator('#timelinePlay').click();
  await page.locator('#timelineRail').press('Home');
  await settled(page, expectedTitles[0]);
}
async function controlHits(page) {
  await page.locator('#timeline .timeline-controls').scrollIntoViewIfNeeded();
  await sleep(page, 250);
  return page.locator('#timeline .timeline-controls button').evaluateAll(buttons => buttons.filter(button => !button.hidden).map(button => {
    const r = button.getBoundingClientRect();
    const points = [[.5,.5],[.15,.15],[.85,.15],[.15,.85],[.85,.85]];
    return {id:button.id, hits:points.map(([x,y]) => button.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)))};
  }));
}
(async () => {
  const browser = await ({chromium, firefox, webkit})[engine].launch();
  async function open(width = 1440, options = {}, suffix = '/#timeline') {
    const page = await browser.newPage({viewport:{width,height:width===390?844:1000}, ...options});
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.timelineWork = {frames:0,timers:0};
      const raf = window.requestAnimationFrame;
      window.requestAnimationFrame = function(callback) {
        const timeline = new Error().stack.includes('timeline-ribbon.js');
        return raf.call(window, time => { if (timeline) timelineWork.frames++; callback(time); });
      };
      const timeout = window.setTimeout;
      window.setTimeout = function(callback, delay, ...args) {
        const timeline = new Error().stack.includes('timeline-ribbon.js');
        return timeout.call(window, (...values) => { if (timeline) timelineWork.timers++; callback(...values); }, delay, ...args);
      };
    });
    await page.goto(origin + suffix);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#timelineRail').scrollIntoViewIfNeeded();
    return page;
  }
  try {
    for (const width of widths) {
      const page = await open(width);
      await park(page);
      assert.deepEqual(await page.locator('.timeline-event h3').allTextContents(), expectedTitles);
      const geometry = await page.locator('#timeline').evaluate(section => {
        const card = section.querySelector('.is-active');
        const r = card.getBoundingClientRect();
        const rail = section.querySelector('.timeline-rail').getBoundingClientRect();
        return {overflow:document.documentElement.scrollWidth>innerWidth, centered:Math.abs(r.x+r.width/2-innerWidth/2)<1, opacity:getComputedStyle(card).opacity, transform:card.style.transform, clipped:card.scrollHeight>card.clientHeight+1, fits:r.left>=0&&r.right<=innerWidth&&r.top>=rail.top&&r.bottom<=rail.bottom, links:[...section.querySelectorAll('.timeline-event')].map(c=>({inert:c.inert,tab:c.querySelector('a').tabIndex,pointer:getComputedStyle(c).pointerEvents}))};
      });
      assert(!geometry.overflow, `${width} no horizontal page overflow`);
      try {
        assert(geometry.centered && geometry.fits && !geometry.clipped, `${width} active card centered and fully readable`);
      } catch (error) {
        geometryFailures.push({width, geometry, message:error.message});
      }
      assert.equal(geometry.opacity, '1');
      assert.match(geometry.transform, /rotateZ\(0deg\) rotateY\(0deg\) rotateX\(0deg\) scale\(1\.2\)/);
      assert(geometry.links.slice(1).every(link=>link.inert && link.tab===-1 && link.pointer==='none'));
      const hits = await controlHits(page);
      assert(hits.every(button=>button.hits.every(Boolean)),`${width} Kio leaves every control point unobstructed ${JSON.stringify(hits)}`);
      // Full viewport evidence retains the fixed companion and real control placement.
      await page.evaluate(()=>document.activeElement.blur());
      await page.mouse.move(1,1);
      await page.screenshot({path:`${screenshots}/${engine}-${width}.png`});
      await page.setViewportSize({width,height:1300});
      await page.locator('#timeline').evaluate(section=>window.scrollTo({top:section.offsetTop-90,behavior:'instant'}));
      await page.locator('#timeline').screenshot({path:`${screenshots}/${engine}-${width}-section.png`});
      await page.setViewportSize({width,height:width===390?844:1000});
      await page.locator('#timeline .timeline-controls').scrollIntoViewIfNeeded();
      await page.evaluate(()=>document.querySelector('#timelineNext').addEventListener('click',async()=>{
        const start=performance.now();
        while(document.querySelector('#timeline').classList.contains('is-moving')||document.querySelector('.timeline-event.is-active h3')?.textContent!=='ProjectMatch') await new Promise(requestAnimationFrame);
        window.timelineManualMs=performance.now()-start;
      },{once:true}));
      await page.locator('#timelineNext').click();
      await sleep(page, 450);
      await page.screenshot({path:`${screenshots}/${engine}-${width}-transition.png`});
      await settled(page, expectedTitles[1]);
      await page.waitForFunction(()=>Number.isFinite(window.timelineManualMs));
      const manualMs=await page.evaluate(()=>timelineManualMs);
      assert(manualMs>=500&&manualMs<=700,`${width}px manual transition took ${manualMs}ms`);
      console.log(`${width}px manual transition ${manualMs.toFixed(1)}ms PASS`);
      await page.locator('#timelinePrev').click();
      await settled(page, expectedTitles[0]);
      checks.push(`${width}px centered readable card, spatial transition, next/previous, depth interaction isolation, no page overflow and Kio-safe controls`);
      await page.close();
    }
    const page = await open();
    await park(page);
    // Read the supplied reference as data. Its gallery controls are never reused.
    const referenceFile = '/Users/dharaksh/Downloads/Portfolio_25_3D_Timeline_Demos.html';
    if (fs.existsSync(referenceFile)) {
      const source = fs.readFileSync(referenceFile, 'utf8').split('<script>')[1].split('const tracks=')[0];
      const context = vm.createContext({});
      vm.runInContext(source+';this.infinity=modes[7][4];',context);
      const expected = Array.from({length:6}, (_,i) => {
        const q = ((i+3)%6)-3;
        const a = context.infinity(q);
        // caf6958 and 6005b4b add this emphasis to the independent demo path.
        const expectedScale = a.s + .20 * Math.exp(-8 * q * q);
        const z = a.z*1.3;
        return {transform:`translate3d(${(a.x*1.3).toFixed(3)}px,${(a.y*1.2).toFixed(3)}px,${z.toFixed(3)}px) rotateZ(${a.rz.toFixed(3)}deg) rotateY(${a.ry.toFixed(3)}deg) rotateX(${a.rx.toFixed(3)}deg) scale(${expectedScale.toFixed(4)})`,opacity:a.o.toFixed(3),zIndex:String(Math.round(300+z-Math.abs(q)*10))};
      });
      const actual = await page.locator('.timeline-event').evaluateAll(cards=>cards.map(card=>({transform:card.style.transform,opacity:Number(card.style.opacity).toFixed(3),zIndex:card.style.zIndex})));
      // Browsers normalize -0.000 and spaces when serializing CSS transform values.
      const canonical = await page.evaluate(values => values.map(value => { const node = document.createElement('div'); node.style.transform = value.transform; return {...value,transform:node.style.transform}; }),expected);
      assert.deepEqual(actual,canonical);
      assert.equal(await page.locator('#timelineRail').evaluate(rail=>getComputedStyle(rail).perspective),'1100px');
      checks.push('All six transforms, opacity, scale, rotation order, z-order and 1100px perspective match concept 08 with responsive distance multipliers');
      for (const width of widths) {
        await page.setViewportSize({width,height:1000});
        await page.locator('#timelineRail').scrollIntoViewIfNeeded();
        await page.locator('#timelineRail').press('Home');
        await settled(page,expectedTitles[0]);
        const box = await page.locator('#timelineRail').boundingBox();
        const divisor = Math.max(140, Math.min(300, width * .6));
        const start = width * .7;
        await page.mouse.move(start,box.y+25);
        await page.mouse.down();
        await page.mouse.move(start-divisor/2,box.y+25,{steps:8});
        const spatial = Math.min(1.3, Math.max(.46,width/1000));
        const vertical = Math.min(1.2, Math.max(.58,width/1000));
        const expected = Array.from({length:6},(_,i)=>{
          const q = ((i-.5+3)%6+6)%6-3;
          const a = context.infinity(q);
          // caf6958 and 6005b4b add this emphasis to the independent demo path.
          const expectedScale = a.s + .20 * Math.exp(-8 * q * q);
          const z = a.z*spatial;
          return {transform:`translate3d(${(a.x*spatial).toFixed(3)}px,${(a.y*vertical).toFixed(3)}px,${z.toFixed(3)}px) rotateZ(${a.rz.toFixed(3)}deg) rotateY(${a.ry.toFixed(3)}deg) rotateX(${a.rx.toFixed(3)}deg) scale(${expectedScale.toFixed(4)})`,opacity:a.o.toFixed(3),zIndex:String(Math.round(300+z-Math.abs(q)*10))};
        });
        const actual = await page.locator('.timeline-event').evaluateAll(cards=>cards.map(card=>({transform:card.style.transform,opacity:Number(card.style.opacity).toFixed(3),zIndex:card.style.zIndex})));
        const canonical = await page.evaluate(values=>values.map(value=>{const node=document.createElement('div');node.style.transform=value.transform;return {...value,transform:node.style.transform};}),expected);
        assert.deepEqual(actual,canonical,`${width}px intermediate figure-eight phase matches demo 08`);
        for (const fraction of [.6,.65,.7,.75,.8,.85,1]) {
          await page.mouse.move(start-divisor*fraction,box.y+25);
          const fits = await page.locator('#timelineRail').evaluate(rail=>{
            const bounds=rail.getBoundingClientRect();
            return [...rail.querySelectorAll('.timeline-event')].every(card=>{
              const r=card.getBoundingClientRect();
              return r.top>=bounds.top-.5 && r.bottom<=bounds.bottom+.5;
            });
          });
          assert(fits,`${width}px figure-eight vertical extremities fit at phase ${fraction}`);
        }
        await page.mouse.up();
        await settled(page,expectedTitles[1]);
      }
      await page.setViewportSize({width:1440,height:1000});
      await page.locator('#timelineRail').scrollIntoViewIfNeeded();
      await page.locator('#timelineRail').press('Home');
      await settled(page,expectedTitles[0]);
      checks.push('Intermediate phase 0.5 matches demo 08 exactly for every card at all five responsive widths, with unclipped vertical extremities throughout the transition');

    }
    await page.locator('#timelineRail').press('End');
    await settled(page, expectedTitles.at(-1));
    await page.locator('#timelineNext').click();
    await settled(page, expectedTitles[0]);
    await page.locator('#timelinePrev').click();
    await settled(page, expectedTitles.at(-1));
    await page.locator('#timelineRail').press('Home');
    await settled(page,expectedTitles[0]);
    await page.locator('#timelineRail').press('Control+ArrowRight');
    await sleep(page,100);
    assert.equal(await activeTitle(page),expectedTitles[0]);
    const beforeDrag = await transforms(page);
    const box = await page.locator('#timelineRail').boundingBox();
    await page.mouse.move(box.x+box.width*.7,box.y+25);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width*.7-240,box.y+25,{steps:10});
    assert.notDeepEqual(await transforms(page),beforeDrag);
    await page.mouse.up();
    await settled(page,expectedTitles[1]);
    assert.equal(await page.locator('#timelinePlay').textContent(),'Play');
    await sleep(page,5400);
    assert.equal(await activeTitle(page),expectedTitles[1]);
    checks.push('Final-to-first and reverse looping, Home/End, modifier-key preservation, live mouse dragging and persistent manual pause');

    // Measure actual painted transforms through more than two complete loops.
    await page.locator('#timelinePlay').click();
    await page.mouse.move(1,1);
    await page.evaluate(()=>document.activeElement.blur());
    const immediate=await transforms(page);await sleep(page,150);assert.notDeepEqual(await transforms(page),immediate,'Autoplay starts without a reading delay');
    const samples=await page.evaluate(async()=>{
      const started=performance.now(),samples=[];
      while(performance.now()-started<26000) {
        const cards=[...document.querySelectorAll('.timeline-event')];
        const transform=cards[0].style.transform;
        const rz=Number(transform.match(/rotateZ\(([-\d.]+)deg\)/)[1]);
        const opacity=Number(cards[0].style.opacity);
        // Opacity still encodes the reference cosine independently of center zoom.
        const cosine=2*(opacity-.18)/.82-1;
        const angle=Math.atan2(-rz/8,cosine);
        const phase=((-angle*6/(Math.PI*2)%6)+6)%6;
        samples.push({time:performance.now()-started,phase,cards:cards.map(card=>{
          const m=new DOMMatrixReadOnly(getComputedStyle(card).transform);
          return {x:m.m41,y:m.m42,z:m.m43,opacity:Number(getComputedStyle(card).opacity)};
        })});
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      return samples;
    });
    let distance=0,wraps=0;
    for(let i=1;i<samples.length;i++) {
      const current=samples[i],previous=samples[i-1];
      assert(current.cards.some((card,j)=>card.opacity>.5&&Math.abs(card.x-previous.cards[j].x)+Math.abs(card.y-previous.cards[j].y)+Math.abs(card.z-previous.cards[j].z)>.01),`Visible cards stopped at ${current.time}ms`);
      distance+=(current.phase-previous.phase+6)%6;
      if(current.phase<previous.phase-3)wraps++;
    }
    const duration=samples.at(-1).time-samples[0].time;
    const millisecondsPerProject=duration/distance;
    assert(duration>=25500&&wraps>=2);
    assert(millisecondsPerProject>=1200&&millisecondsPerProject<=1300,`Observed ${millisecondsPerProject}ms per project`);
    fs.writeFileSync(`${out}/playback-timing.json`,JSON.stringify({duration,sampleCount:samples.length,wraps,millisecondsPerProject,millisecondsPerLoop:millisecondsPerProject*6,samples},null,2)+'\n');
    assert.equal(page.url(),origin+'/#timeline');
    checks.push(`Continuous playback observed for ${(duration/1000).toFixed(1)}s, ${(millisecondsPerProject/1000).toFixed(3)}s per project and ${(millisecondsPerProject*6/1000).toFixed(3)}s per loop, without stationary samples or an initial hold`);
    const activeBox=await page.locator('.timeline-event.is-active').boundingBox();
    await page.mouse.move(activeBox.x+activeBox.width/2,activeBox.y+activeBox.height/2);
    const hovered=await transforms(page);await sleep(page,1000);assert.deepEqual(await transforms(page),hovered);
    await page.mouse.move(1,1);
    await page.locator('.timeline-event.is-active a').focus();
    const focused=await transforms(page);await sleep(page,1000);assert.deepEqual(await transforms(page),focused);
    checks.push('Existing hover and keyboard-focus pauses remain usable with continuous autoplay and 600ms manual transitions');
    await page.locator('#motionSwitch').click();
    await page.waitForFunction(()=>!document.querySelector('#timeline').classList.contains('is-ribbon'));
    assert.equal(await page.locator('.timeline-event[inert]').count(),0);
    assert.equal(await page.locator('#timelinePlay').isVisible(),false);
    await page.locator('#timelineRail').press('End');
    assert(await page.locator('#timelineRail').evaluate(rail=>rail.scrollLeft>0));
    await page.locator('#motionSwitch').click();
    await page.waitForFunction(()=>document.querySelector('#timeline').classList.contains('is-ribbon'));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>!document.querySelector('#timeline').classList.contains('is-ribbon'));
    assert.equal(await page.locator('.timeline-event[aria-hidden="true"]').count(),0);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForFunction(()=>document.querySelector('#timeline').classList.contains('is-ribbon'));
    checks.push('Live global Motion OFF and reduced motion restore all six static cards and native links, with usable static navigation');
    await page.evaluate(()=>document.activeElement.blur());
    await page.mouse.move(1,1);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await sleep(page,250);
    const work = await page.evaluate(()=>({...timelineWork}));
    const offscreen = await transforms(page);
    await sleep(page,6500);
    assert.deepEqual(await page.evaluate(()=>({...timelineWork})),work);
    assert.deepEqual(await transforms(page),offscreen);
    await page.locator('#timelineRail').scrollIntoViewIfNeeded();
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const hiddenWork = await page.evaluate(()=>({...timelineWork}));
    await sleep(page,6500);
    assert.deepEqual(await page.evaluate(()=>({...timelineWork})),hiddenWork);
    await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
    checks.push('Offscreen section and controlled document-hidden fixture suspend both timeline frame callbacks and hold timers');
    await page.locator('#timelinePlay').click();
    await page.locator('#timelineRail').press('Home');
    await settled(page,expectedTitles[0]);
    await page.locator('.timeline-event.is-active a').click();
    await page.waitForURL('**/projects/oodp.html');
    checks.push('The centered native case-study link navigates through its normal entry point');
    await page.close();

    for (const options of [{javaScriptEnabled:false},{reducedMotion:'reduce'},{}]) {
      const nojs = options.javaScriptEnabled===false;
      const suffix = nojs || options.reducedMotion ? '/#timeline' : '/?motion=off#timeline';
      const fallback = await open(390,options,suffix);
      assert.equal(await fallback.locator('.timeline-event').count(),expectedTitles.length);
      assert.equal(await fallback.locator('.timeline-event[inert],.timeline-event[aria-hidden="true"]').count(),0);
      assert.equal(await fallback.locator('#timeline').evaluate(s=>s.classList.contains('is-ribbon')),false);
      for (const link of await fallback.locator('.timeline-event a').all()) {
        await link.focus();
        assert(await link.isVisible());
        const href=await link.getAttribute('href');
        assert.equal((await fallback.request.get(origin+'/'+href)).status(),200);
      }
      await fallback.screenshot({path:`${screenshots}/${engine}-${nojs?'no-js':options.reducedMotion?'reduced-motion':'motion-off'}-390.png`});
      await fallback.close();
    }
    checks.push('No JavaScript, initial reduced motion and URL Motion OFF expose every project and working native link');

    // Native Chromium touch input exercises browser gesture arbitration and capture.
    if (engine === 'chromium') {
      const touch = await open(390,{hasTouch:true,isMobile:true});
      await park(touch);
      await touch.locator('#timelineRail').scrollIntoViewIfNeeded();
      const touchBox = await touch.locator('#timelineRail').boundingBox();
      const y = Math.max(90,touchBox.y+30);
      const cdp = await touch.context().newCDPSession(touch);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:310,y}]});
      for (let x=290;x>=100;x-=20) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+3}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await settled(touch,expectedTitles[1]);
      assert.equal(await touch.locator('#timelineRail').evaluate(rail=>getComputedStyle(rail).touchAction),'pan-y pinch-zoom');
      const scrollBefore = await touch.evaluate(()=>scrollY);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y}]});
      for (let offset=20;offset<=150;offset+=20) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:192,y:y-offset}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await sleep(touch,400);
      assert((await touch.evaluate(()=>scrollY))>scrollBefore,'Vertical touch scroll remains native');
      assert.equal(await activeTitle(touch),expectedTitles[1]);
      checks.push('Native touch swipe advances the compact ribbon and vertical touch scrolling moves the page');
      await touch.close();
    }
    fs.writeFileSync(`${out}/geometry-failures.json`,JSON.stringify(geometryFailures,null,2)+'\n');
    assert.deepEqual(geometryFailures,[], 'All active timeline cards must remain centered and fully readable');
    assert.deepEqual(errors,[]);
    fs.writeFileSync(`${out}/${engine}.json`,JSON.stringify({checks,errors,limitations:['Native Chromium emulated touch complements mouse playback. Physical touch-device review remains unverified.','Hidden-document suspension uses a controlled document.hidden fixture.']},null,2)+'\n');
    console.log(JSON.stringify({checks,errors},null,2));
  } finally {
    fs.writeFileSync(`${out}/geometry-failures.json`,JSON.stringify(geometryFailures,null,2)+'\n');
    fs.writeFileSync(`${out}/completed-checks.json`,JSON.stringify(checks,null,2)+'\n');
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
