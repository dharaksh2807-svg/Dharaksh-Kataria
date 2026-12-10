/* Focused browser acceptance for the canonical supporting-work archive. */
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4190';
const out = 'test-results/archive-helix-continuous';
const screenshots = 'screenshots/archive-helix-continuous';
fs.mkdirSync(out, {recursive:true});
fs.mkdirSync(screenshots, {recursive:true});
const reference = '/Users/dharaksh/Downloads/Portfolio_25_3D_Timeline_Demos.html';
const source = fs.readFileSync(reference,'utf8').split('<script>')[1].split('const tracks=')[0];
const model = vm.createContext({});
vm.runInContext(source+';this.helix=modes[8][4];',model);
const ids = ['regula','revalue','postpro','micchami','alarm','toll'];
const widths = [390,768,1024,1440,1920];
const checks = [];
const errors = [];
const sleep = (page, ms) => page.waitForTimeout(ms);
const transforms = page => page.locator('#archive .archive-card').evaluateAll(cards=>cards.map(card=>card.style.transform));
async function settled(page,id) {
  await page.waitForFunction(id=>!document.querySelector('#archive').classList.contains('is-archive-moving')&&document.querySelector('#archive .is-archive-active')?.dataset.project===id,id);
}
async function park(page) {
  await page.locator('#archivePlay').click();
  await page.locator('#archiveList').scrollIntoViewIfNeeded();
  await page.locator('#archiveList').press('Home');
  await settled(page,ids[0]);
}
async function referencePhase(page, phase) {
  const width = await page.locator('#archiveList').evaluate(rail=>rail.clientWidth);
  const spatial = Math.min(1.55,Math.max(.5,width/900));
  const vertical = Math.min(1.65,Math.max(1.08,width/700));
  const expected = ids.map((_,i)=>{
    const q=((i-phase+3)%6+6)%6-3;
    const p=model.helix(q);
    const z=p.z*spatial;
    // Approved in caf6958 and 6005b4b. The supplied demo supplies the base path.
    const expectedScale = p.s + .20 * Math.exp(-8 * q * q);
    return {transform:`translate3d(${(p.x*spatial).toFixed(3)}px,${(p.y*vertical).toFixed(3)}px,${z.toFixed(3)}px) rotateZ(${p.rz.toFixed(3)}deg) rotateY(${p.ry.toFixed(3)}deg) rotateX(0deg) scale(${expectedScale.toFixed(4)})`,opacity:p.o.toFixed(3),zIndex:String(Math.round(300+z-Math.abs(q)*10)),visibility:p.o<.005?'hidden':'visible'};
  });
  const canonical=await page.evaluate(values=>values.map(value=>{const node=document.createElement('div');node.style.transform=value.transform;return {...value,transform:node.style.transform};}),expected);
  const actual=await page.locator('#archive .archive-card').evaluateAll(cards=>cards.map(card=>({transform:card.style.transform,opacity:Number(getComputedStyle(card).opacity).toFixed(3),zIndex:card.style.zIndex,visibility:getComputedStyle(card).visibility})));
  assert.deepEqual(actual,canonical,`${width}px phase ${phase} matches concept 09`);
  const perspective=await page.locator('#archiveList').evaluate(rail=>({perspective:getComputedStyle(rail).perspective,origin:getComputedStyle(rail).perspectiveOrigin,transformStyle:getComputedStyle(rail).transformStyle}));
  assert.equal(perspective.perspective,'1100px');
  assert.equal(perspective.transformStyle,'preserve-3d');
}
async function canonicalContent(page) {
  const content=await page.evaluate(()=>{
    const fields=node=>({number:node.querySelector('.archive-index').textContent,category:node.querySelector('.archive-kind').textContent,name:node.querySelector('h3').textContent,description:node.querySelector('.archive-summary').textContent,stack:node.querySelector('.archive-stack').textContent,status:node.querySelector('.archive-status').textContent,links:[...node.querySelectorAll('a')].map(a=>({text:a.textContent,href:a.getAttribute('href'),target:a.getAttribute('target'),rel:a.getAttribute('rel')}))});
    return PORTFOLIO.archive.map(project=>{const expected=document.createElement('div');expected.innerHTML=PORTFOLIO_RENDER.archiveCard(project);return {actual:fields(document.querySelector(`#archive [data-project="${project.id}"]`)),expected:fields(expected)};});
  });
  for(const row of content) assert.deepEqual(row.actual,row.expected);
  assert.deepEqual(content.map(row=>row.actual.number),['07','08','09','10','11','16']);
}
async function controlHits(page) {
  await page.locator('.archive-helix-controls').scrollIntoViewIfNeeded();
  const hits=await page.locator('.archive-helix-buttons button').evaluateAll(buttons=>buttons.map(button=>{
    const r=button.getBoundingClientRect();
    return {id:button.id,unobstructed:[[.5,.5],[.15,.15],[.85,.15],[.15,.85],[.85,.85]].every(([x,y])=>button.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)))};
  }));
  assert(hits.every(button=>button.unobstructed),JSON.stringify(hits));
}
(async()=>{
  const browser=await chromium.launch();
  async function open(width=1440,options={},suffix='/#archive') {
    const page=await browser.newPage({viewport:{width,height:width===390?844:1000},...options});
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      window.archiveWork={frames:0,timers:0};
      const raf=window.requestAnimationFrame,timeout=window.setTimeout;
      window.requestAnimationFrame=function(callback){const archive=new Error().stack.includes('archive-helix.js');return raf.call(window,time=>{if(archive)archiveWork.frames++;callback(time);});};
      window.setTimeout=function(callback,delay,...args){const archive=new Error().stack.includes('archive-helix.js');return timeout.call(window,(...values)=>{if(archive)archiveWork.timers++;callback(...values);},delay,...args);};
    });
    await page.goto(origin+suffix);
    await page.evaluate(()=>document.fonts.ready);
    await page.locator('#archiveList').scrollIntoViewIfNeeded();
    return page;
  }
  try {
    for(const width of widths) {
      const page=await open(width);
      await park(page);
      await canonicalContent(page);
      await referencePhase(page,0);
      for(let i=0;i<ids.length;i++) {
        const geometry=await page.locator('#archive .is-archive-active').evaluate(card=>{
          const r=card.getBoundingClientRect(),rail=card.parentElement.getBoundingClientRect();
          const rows=[...card.querySelectorAll('.archive-kind,h3,.archive-summary,.archive-status,.archive-stack,.archive-actions')].map(node=>node.getBoundingClientRect());
          return {overflow:document.documentElement.scrollWidth>innerWidth,center:Math.abs(r.x+r.width/2-innerWidth/2)<1,fit:r.left>=0&&r.right<=innerWidth&&r.top>=rail.top&&r.bottom<=rail.bottom,clip:card.scrollHeight>card.clientHeight+1,overlap:rows.some((row,index)=>index&&row.top<rows[index-1].bottom-.5),opacity:getComputedStyle(card).opacity,transform:card.style.transform};
        });
        assert(!geometry.overflow&&geometry.center&&geometry.fit&&!geometry.clip&&!geometry.overlap,`${width} ${ids[i]} ${JSON.stringify(geometry)}`);
        assert.equal(geometry.opacity,'1');
        assert.match(geometry.transform,/rotateZ\(0deg\) rotateY\(0deg\) rotateX\(0deg\) scale\(1\.2\)/);
        const isolation=await page.locator('#archive .archive-card:not(.is-archive-active)').evaluateAll(cards=>cards.every(card=>card.inert&&getComputedStyle(card).pointerEvents==='none'&&[...card.querySelectorAll('a')].every(a=>a.tabIndex===-1)));
        assert(isolation);
        await page.locator('#archiveNext').click();
        await settled(page,ids[(i+1)%ids.length]);
      }
      await controlHits(page);
      await page.evaluate(()=>document.activeElement.blur());
      await page.mouse.move(1,1);
      await page.screenshot({path:`${screenshots}/${width}-controls.png`});
      await page.setViewportSize({width,height:1600});
      await page.locator('#archive').evaluate(section=>window.scrollTo({top:section.offsetTop-90,behavior:'instant'}));
      await page.locator('#archive').screenshot({path:`${screenshots}/${width}-helix.png`});
      await page.locator('#archiveList').scrollIntoViewIfNeeded();
      const box=await page.locator('#archiveList').boundingBox(),divisor=Math.max(140,Math.min(300,box.width*.6)),start=box.x+box.width*.7;
      await page.mouse.move(start,box.y+30);
      await page.mouse.down();
      await page.mouse.move(start-divisor/2,box.y+30,{steps:8});
      await referencePhase(page,.5);
      await page.screenshot({path:`${screenshots}/${width}-transition.png`});
      for(const fraction of [.1,.25,.6,.75,.9,1]) {
        await page.mouse.move(start-divisor*fraction,box.y+30);
        const verticalFit=await page.locator('#archiveList').evaluate(rail=>{
          const r=rail.getBoundingClientRect();
          return [...rail.querySelectorAll('.archive-card')].filter(card=>parseFloat(card.style.opacity)>.01).every(card=>{const c=card.getBoundingClientRect();return c.top>=r.top-.5&&c.bottom<=r.bottom+.5;});
        });
        assert(verticalFit,`${width}px spiral stays within vertical bounds at phase ${fraction}`);
      }
      await page.mouse.up();
      await settled(page,ids[1]);
      await page.evaluate(()=>window.archiveNodes=[...document.querySelectorAll('#archive .archive-card')]);
      await page.locator('#archiveListView').click();
      assert.equal(await page.locator('#archive').evaluate(section=>section.classList.contains('is-helix')),false);
      assert.equal(await page.locator('#archive .archive-card[inert],#archive .archive-card[aria-hidden="true"]').count(),0);
      assert(await page.evaluate(()=>archiveNodes.every((node,index)=>node===document.querySelectorAll('#archive .archive-card')[index])));
      await canonicalContent(page);
      await page.locator('#archive').evaluate(section=>window.scrollTo({top:section.offsetTop-90,behavior:'instant'}));
      await page.locator('#archive').screenshot({path:`${screenshots}/${width}-list.png`});
      await page.locator('#archiveListView').click();
      await settled(page,ids[1]);
      assert.equal(await page.locator('#archivePlay').textContent(),'Play');
      console.log(`${width}px geometry, all six canonical cards, exact intermediate transforms, List View and Kio-safe controls PASS`);
      checks.push(`${width}px all projects readable, canonical fields and links preserved, exact concept 09 transforms at phases 0 and 0.5, unclipped vertical spiral, List View and Kio-safe controls`);
      await page.close();
    }

    const page=await open();
    await park(page);
    await page.locator('#archiveList').press('End');await settled(page,ids[5]);
    await page.locator('#archiveNext').click();await settled(page,ids[0]);
    await page.locator('#archivePrev').click();await settled(page,ids[5]);
    await page.locator('#archiveList').press('Home');await settled(page,ids[0]);
    await page.locator('#archiveList').press('ArrowDown');await settled(page,ids[1]);
    await page.locator('#archiveList').press('ArrowUp');await settled(page,ids[0]);
    await page.locator('#archiveList').press('Control+ArrowRight');
    await sleep(page,150);assert.equal(await page.locator('.is-archive-active').getAttribute('data-project'),ids[0]);
    await page.locator('#archiveSearch').fill('satire');
    await settled(page,ids[2]);assert.equal(await page.locator('#archiveCount').textContent(),'1 / 6 PROJECTS');
    assert(await page.locator('#archiveNext').isDisabled());
    await page.locator('#archiveSearch').fill('zz-no-matches');
    assert(await page.locator('.archive-helix-empty').isVisible());
    assert.equal(await page.locator('#archive .archive-card:not([hidden])').count(),0);
    await page.locator('#archiveSearch').fill('');
    await page.locator('#archiveList').scrollIntoViewIfNeeded();await settled(page,ids[0]);
    await page.locator('#archiveListView').click();
    await page.locator('#archiveSearch').fill('Python');
    assert.equal(await page.locator('#archive .archive-card:not([hidden])').count(),2);
    await page.locator('#archiveSearch').fill('');
    await page.locator('#archiveListView').click();
    await page.locator('#archiveList').scrollIntoViewIfNeeded();await settled(page,ids[0]);
    checks.push('Forward/reverse seamless wrapping, Home/End and vertical/horizontal keys, modifier preservation, canonical search, zero/single result states and List View search');
    await sleep(page,5300);await settled(page,ids[0]);
    await page.locator('#archivePlay').click();
    await page.mouse.move(1,1);await page.evaluate(()=>document.activeElement.blur());
    // The cursor stays inside the archive and Play retains focus throughout.
    // Every sample must show visible cards moving, rather than merely comparing
    // two static screenshots with a reading hold between them.
    const railBox=await page.locator('#archiveList').boundingBox();
    await page.mouse.move(railBox.x+railBox.width*.95,railBox.y+30);
    await page.locator('#archivePlay').focus();
    const samples=await page.evaluate(async()=>{
      const samples=[];
      const started=performance.now();
      while(performance.now()-started<40000) {
        const cards=[...document.querySelectorAll('#archive .archive-card')];
        const first=cards[0].style.transform;
        const q=Number(first.match(/rotateZ\(([-\d.]+)deg\)/)[1])/5;
        samples.push({time:performance.now()-started,phase:((-q%6)+6)%6,focused:document.activeElement.id,moving:document.querySelector('#archive').classList.contains('is-archive-moving'),cards:cards.map(card=>{
          const matrix=new DOMMatrixReadOnly(getComputedStyle(card).transform);
          return {x:matrix.m41,y:matrix.m42,z:matrix.m43,opacity:Number(getComputedStyle(card).opacity)};
        })});
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      return samples;
    });
    assert(samples.length>=300 && samples.at(-1).time>=39500);
    assert(samples.every(sample=>sample.moving&&sample.focused==='archivePlay'));
    let wraps=0;
    for(let i=1;i<samples.length;i++) {
      const current=samples[i],previous=samples[i-1];
      const visibleChange=current.cards.some((card,index)=>{
        const old=previous.cards[index];
        return card.opacity>.5 && Math.abs(card.x-old.x)+Math.abs(card.y-old.y)+Math.abs(card.z-old.z)>.01;
      });
      assert(visibleChange,`Visible cards stopped moving at ${current.time}ms`);
      if(current.phase<previous.phase-3)wraps++;
    }
    assert(wraps>=1,'The observation includes a complete automatic wrap');
    fs.writeFileSync(`${out}/continuous-40s.json`,JSON.stringify({duration:samples.at(-1).time,sampleCount:samples.length,wraps,samples},null,2)+'\n');
    assert.equal(page.url(),origin+'/#archive');
    await page.locator('#archiveList').focus();
    const railFocused=await transforms(page);await sleep(page,400);assert.notDeepEqual(await transforms(page),railFocused);
    const activeBox=await page.locator('#archive .is-archive-active').boundingBox();
    await page.mouse.move(activeBox.x+activeBox.width/2,activeBox.y+activeBox.height/2);
    const hovered=await transforms(page);await sleep(page,400);assert.deepEqual(await transforms(page),hovered);
    await page.locator('#archive .is-archive-active a').first().focus();
    const focused=await transforms(page);await sleep(page,1500);assert.deepEqual(await transforms(page),focused);
    assert.equal(await page.locator('#archivePlay').textContent(),'Play');
    await page.locator('#archivePlay').click();
    const resumed=await transforms(page);await sleep(page,400);assert.notDeepEqual(await transforms(page),resumed);
    await page.locator('#archivePlay').click();
    const paused=await transforms(page);await sleep(page,1500);assert.deepEqual(await transforms(page),paused);
    assert.equal(await page.evaluate(()=>archiveWork.timers),0);
    checks.push('40 seconds of uninterrupted motion with visible-card positions changing at every 100ms sample, a complete loop, the pointer inside the archive and Play retaining focus');
    checks.push('Rail focus allows playback. Card hover pauses it. Project-link focus and explicit Pause stop it. Play resumes immediately while retaining focus, with zero archive hold timers');
    await page.locator('#archivePlay').click();
    const edge=await page.locator('#archiveList').boundingBox();
    await page.mouse.move(edge.x+2,edge.y+30);
    await page.mouse.down();
    await page.mouse.move(edge.x-2,edge.y+30);
    await page.mouse.up();
    const leftStage=await transforms(page);await sleep(page,400);assert.notDeepEqual(await transforms(page),leftStage);
    await page.mouse.move(edge.x+10,edge.y+30);
    await page.mouse.down();
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
    await page.mouse.move(edge.x-10,edge.y+30);await page.mouse.up();
    await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
    const cancelled=await transforms(page);await sleep(page,400);assert.notDeepEqual(await transforms(page),cancelled);
    checks.push('Leaving the stage before drag activation and hiding the tab during a pending pointer gesture both release the animation-state gate');

    await page.locator('#archiveListView').click();
    const listWork=await page.evaluate(()=>({...archiveWork}));await sleep(page,6000);assert.deepEqual(await page.evaluate(()=>({...archiveWork})),listWork);
    await page.locator('#archiveListView').click();
    await page.locator('#archiveList').scrollIntoViewIfNeeded();
    await page.locator('#motionSwitch').click();
    await page.waitForFunction(()=>!document.querySelector('#archive').classList.contains('is-helix'));
    assert(await page.locator('#archiveListView').isDisabled());
    assert.equal(await page.locator('#archive .archive-card[inert]').count(),0);
    await page.locator('#motionSwitch').click();
    await page.waitForFunction(()=>document.querySelector('#archive').classList.contains('is-helix'));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>!document.querySelector('#archive').classList.contains('is-helix'));
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForFunction(()=>document.querySelector('#archive').classList.contains('is-helix'));
    await page.locator('#archiveList').scrollIntoViewIfNeeded();
    await page.locator('#archivePlay').click();
    await page.mouse.move(1,1);await page.evaluate(()=>document.activeElement.blur());
    await page.locator('#contact').scrollIntoViewIfNeeded();await sleep(page,250);
    const offscreenWork=await page.evaluate(()=>({...archiveWork}));const offscreen=await transforms(page);
    await sleep(page,6500);assert.deepEqual(await page.evaluate(()=>({...archiveWork})),offscreenWork);assert.deepEqual(await transforms(page),offscreen);
    await page.locator('#archiveList').scrollIntoViewIfNeeded();
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
    const hiddenWork=await page.evaluate(()=>({...archiveWork}));await sleep(page,6500);assert.deepEqual(await page.evaluate(()=>({...archiveWork})),hiddenWork);
    await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
    checks.push('List View, live global Motion OFF, live reduced motion, offscreen section and controlled document-hidden fixture stop archive frame and timer work');
    await page.locator('#archivePlay').click();
    await page.locator('#archiveList').press('Home');await settled(page,ids[0]);
    await page.locator('#archive .is-archive-active .archive-open').click();await page.waitForURL('**/projects/regula.html');
    await page.close();

    for(const options of [{javaScriptEnabled:false},{reducedMotion:'reduce'},{}]) {
      const nojs=options.javaScriptEnabled===false;
      const fallback=await open(390,options,nojs||options.reducedMotion?'/#archive':'/?motion=off#archive');
      assert.equal(await fallback.locator('#archive .archive-card').count(),6);
      assert.equal(await fallback.locator('#archive .archive-card[inert],#archive .archive-card[aria-hidden="true"]').count(),0);
      assert.equal(await fallback.locator('#archive').evaluate(section=>section.classList.contains('is-helix')),false);
      for(const link of await fallback.locator('#archive .archive-open').all()) {
        await link.focus();assert(await link.isVisible());
        assert.equal((await fallback.request.get(origin+'/'+await link.getAttribute('href'))).status(),200);
      }
      await fallback.screenshot({path:`${screenshots}/${nojs?'no-js':options.reducedMotion?'reduced-motion':'motion-off'}-390.png`});
      await fallback.close();
    }
    checks.push('No JavaScript, initial reduced motion and URL Motion OFF retain the original six native archive rows with working Story links');

    const touch=await open(390,{hasTouch:true,isMobile:true});await park(touch);
    const box=await touch.locator('#archiveList').boundingBox(),y=Math.max(90,box.y+30);
    const cdp=await touch.context().newCDPSession(touch);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:310,y}]});
    for(let x=290;x>=100;x-=20)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+3}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await settled(touch,ids[1]);
    assert.equal(await touch.locator('#archiveList').evaluate(rail=>getComputedStyle(rail).touchAction),'pan-y pinch-zoom');
    const scrollBefore=await touch.evaluate(()=>scrollY);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y}]});
    for(let offset=20;offset<=150;offset+=20)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:192,y:y-offset}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(touch,400);
    assert(await touch.evaluate(()=>scrollY)>scrollBefore);await settled(touch,ids[1]);await touch.close();
    checks.push('Native Chromium touch swipe advances the helix and vertical touch gesture scrolls the page');
    assert.deepEqual(errors,[]);
    fs.writeFileSync(`${out}/report.json`,JSON.stringify({checks,errors,limitations:['Touch is Chromium emulation, with physical-device testing pending.','Hidden-document suspension uses a controlled document.hidden fixture.','External Source/Website destinations are preserved exactly from canonical records, with new-tab behavior verified separately.']},null,2)+'\n');
    console.log(JSON.stringify({checks,errors},null,2));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
