'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium,webkit,firefox}=require('playwright');
const origin='http://127.0.0.1:4173',out='test-results/technical-motion';
const evidence=JSON.parse(fs.readFileSync('site/evidence-records.json','utf8'));
const checks=[],engines=[];
fs.mkdirSync(out,{recursive:true});
async function pageFor(browser,options={}) {
  const page=await browser.newPage({viewport:{width:1440,height:1000},...options});
  page.errors=[];page.transitionCancellations=[];page.interruptingTransition=false;
  page.on('pageerror',error=>{
    const knownCancellation=error.name==='InvalidStateError' && error.message==='Transition was aborted because of invalid state. ViewTransition opt-in disabled';
    if(page.interruptingTransition && knownCancellation) page.transitionCancellations.push({url:page.url(),name:error.name,message:error.message});
    else page.errors.push(error.message);
  });
  await page.route('**/*',async route=>{
    if(!route.request().url().startsWith(origin))return route.abort();
    // Exercise reveal before an external motion sheet can supply the opt-in or overrides.
    if(new URL(route.request().url()).pathname.endsWith('/motion-system.css'))await new Promise(resolve=>setTimeout(resolve,150));
    return route.continue();
  });
  return page;
}
async function ready(page) {
  await page.locator('[data-flow-toggle]').waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.querySelector('[data-flow-toggle]').disabled && document.querySelector('.tg-motion-status').textContent==='Diagram assembly complete.');
}
async function stableDiagram(page) {
  assert(await page.locator('.tg-blueprint [data-node-id]').evaluateAll(nodes=>nodes.every(node=>getComputedStyle(node).opacity==='1'&&getComputedStyle(node).transform==='none')));
}
(async()=>{
  for(const project of evidence.projects.filter(project=>project.graphics?.blueprint)){
    const diagram=project.graphics.blueprint;
    for(const edge of diagram.edges){
      const source=diagram.nodes.find(node=>node.id===edge.from),target=diagram.nodes.find(node=>node.id===edge.to);
      assert(source.assemblyStage<target.assemblyStage,'Assembly follows recorded dependency direction');
      assert(!/validation|evaluation|test-infrastructure/.test(target.projectNodeId),'Signals exclude separate validation');
    }
  }
  for(const [name,type]of Object.entries({chromium,webkit,firefox})){
    const browser=await type.launch();
    try{
      const page=await pageFor(browser);
      await page.addInitScript(()=>{
        window.motionAudit={reveals:[],revealSettled:false,animationCalls:[]};
        // BFCache restores this object. Discard observations from the previous visit.
        addEventListener('pagehide',()=>{motionAudit.reveals=[];motionAudit.revealSettled=false;});
        const animate=Element.prototype.animate;
        Element.prototype.animate=function(frames,timing){
          if(this.closest?.('.tg-blueprint')||this.matches?.('.cp-rail,.cp-media-head>span'))window.motionAudit.animationCalls.push({node:this.dataset.nodeId,edge:this.dataset.flowFrom,marker:this.matches('.cp-rail,.cp-media-head>span')?this.textContent:null,duration:timing.duration,delay:timing.delay||0});
          return animate.call(this,frames,timing);
        };
        addEventListener('pagereveal',event=>{
          const reveals=window.motionAudit.reveals=[];
          if(!event.viewTransition){reveals.push({result:'unsupported-or-no-transition'});motionAudit.revealSettled=true;return;}
          event.viewTransition.ready.then(()=>{
            reveals.push({result:'ready',names:[...document.querySelectorAll('[style]')].filter(node=>node.style.viewTransitionName&&getComputedStyle(node).viewTransitionName!=='none').map(node=>node.style.viewTransitionName),animations:document.getAnimations().filter(animation=>animation.effect?.pseudoElement).map(animation=>({pseudo:animation.effect.pseudoElement,duration:animation.effect.getTiming().duration}))});
          },()=>reveals.push({result:'skipped'})).then(()=>{motionAudit.revealSettled=true;});
        });
      });
      await page.goto(origin+'/projects/kv.html#cp-architecture-flow');
      await ready(page);await stableDiagram(page);
      const contrast=await page.locator('.tg-motion-controls button:not(:disabled),.tg-flow-caption,.cp-rail').evaluateAll(nodes=>{
        const luminance=color=>{
          const [r,g,b]=color.match(/[\d.]+/g).slice(0,3).map(Number).map(value=>{const channel=value/255;return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;});
          return .2126*r+.7152*g+.0722*b;
        };
        return nodes.map(node=>{
          let surface=node;
          while(surface&&getComputedStyle(surface).backgroundColor==='rgba(0, 0, 0, 0)')surface=surface.parentElement;
          const ink=luminance(getComputedStyle(node).color),paper=luminance(surface?getComputedStyle(surface).backgroundColor:'rgb(238, 238, 230)');
          return (Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05);
        });
      });
      assert(contrast.length>0&&contrast.every(ratio=>ratio>=4.5),'Motion controls and marker labels retain readable contrast');
      const count=await page.evaluate(()=>motionAudit.animationCalls.filter(call=>call.node||call.edge).length);
      await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
      await page.locator('#cp-architecture-flow').scrollIntoViewIfNeeded();
      await page.waitForTimeout(100);
      assert.equal(await page.evaluate(()=>motionAudit.animationCalls.filter(call=>call.node||call.edge).length),count,'Assembly and marker entry remain one-time');
      await page.locator('[data-assembly-replay]').click();
      const assembly=await page.locator('.tg-blueprint').evaluate(node=>node.getAnimations({subtree:true}).map(animation=>({duration:animation.effect.getTiming().duration,delay:animation.effect.getTiming().delay})));
      assert(assembly.length>=6);
      assert.equal(Math.max(...assembly.map(timing=>timing.duration+timing.delay)),1000);
      await ready(page);await stableDiagram(page);
      await page.locator('[data-flow-toggle]').focus();await page.keyboard.press('Enter');
      await page.waitForTimeout(100);
      assert.equal(await page.locator('.tg-flow-signal').count(),2);
      // Freeze native animations at a known time and compare their real SVG position to the source path.
      const mapping=await page.locator('.tg-blueprint').evaluate(svg=>{
        const signal=svg.querySelector('.tg-flow-signal'),animation=signal.getAnimations()[0];
        animation.pause();animation.currentTime=800;
        return new Promise(resolve=>requestAnimationFrame(()=>{
          const path=svg.querySelector('[data-flow-from]'),point=path.getPointAtLength(path.getTotalLength()/2);
          const expected=new DOMPoint(point.x,point.y).matrixTransform(svg.getScreenCTM()),box=signal.getBoundingClientRect();
          resolve({expected:{x:expected.x,y:expected.y},actual:{x:box.x+box.width/2,y:box.y+box.height/2}});
        }));
      });
      assert(Math.abs(mapping.actual.x-mapping.expected.x)<1&&Math.abs(mapping.actual.y-mapping.expected.y)<1,name+' signal stays on the documented SVG path');
      await page.locator('[data-flow-toggle]').click();
      assert.equal(await page.locator('[data-flow-toggle]').innerText(),'Resume explanatory flow');
      await page.locator('.tg-flow-signal').evaluateAll(nodes=>Promise.all(nodes.flatMap(node=>node.getAnimations().map(animation=>animation.ready))));
      const paused=await page.locator('.tg-flow-signal').evaluateAll(nodes=>nodes.flatMap(node=>node.getAnimations().map(animation=>animation.currentTime)));
      await page.waitForTimeout(150);
      assert.deepEqual(await page.locator('.tg-flow-signal').evaluateAll(nodes=>nodes.flatMap(node=>node.getAnimations().map(animation=>animation.currentTime))),paused);
      await page.locator('[data-flow-replay]').click();
      await page.waitForTimeout(100);
      await page.locator('.tg-inspect').first().click();
      assert(await page.locator('.tg-flow-signal').evaluateAll(nodes=>nodes.every(node=>node.getAnimations().every(animation=>animation.playState==='paused'))));
      await page.keyboard.press('Escape');
      assert(await page.locator('.tg-inspect').first().evaluate(node=>node===document.activeElement));
      await page.locator('#cp-architecture-flow').scrollIntoViewIfNeeded();
      await page.locator('[data-flow-replay]').click();
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      await page.waitForTimeout(100);
      assert(await page.locator('.tg-flow-signal').evaluateAll(nodes=>nodes.every(node=>node.getAnimations().every(animation=>animation.playState==='paused'))));
      await page.locator('#cp-architecture-flow').scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>document.querySelectorAll('.tg-flow-signal').length===0);
      await page.locator('[data-flow-toggle]').click();
      await page.emulateMedia({reducedMotion:'reduce'});await stableDiagram(page);
      await page.waitForFunction(()=>document.querySelector('[data-assembly-replay]').disabled);
      assert.equal(await page.locator('.tg-flow-signal').count(),0);
      assert(await page.locator('[data-assembly-replay]').isDisabled());
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.waitForFunction(()=>!document.querySelector('[data-assembly-replay]').disabled);
      assert.match(await page.locator('.tg-motion-status').innerText(),/Motion available/);
      await page.locator('[data-assembly-replay]').click();
      await page.emulateMedia({media:'print'});await stableDiagram(page);
      await page.setViewportSize({width:794,height:1123});
      assert(await page.locator('.tg-blueprint').evaluate(node=>node.getBoundingClientRect().width<=node.parentElement.getBoundingClientRect().width));
      assert.equal(await page.locator('.tg-motion-controls').isVisible(),false);
      assert.equal(await page.locator('.tg-flow-signal').count(),0);
      await page.emulateMedia({media:'screen'});
      await page.setViewportSize({width:1440,height:1000});
      assert.deepEqual(page.errors,[]);
      const markers=await page.evaluate(()=>motionAudit.animationCalls.filter(call=>call.marker));
      assert(markers.length>0&&markers.every(call=>call.duration===450));
      assert.equal(new Set(markers.map(call=>call.marker)).size,markers.length,'Chapter markers reveal once');
      await page.goto(origin+'/index.html#work');
      const title=page.locator('#projectsGrid [data-project="kv"] .project-title');
      const link=page.locator('#projectsGrid [data-project="kv"] .project-case-open');
      await title.scrollIntoViewIfNeeded();
      const titleBox=await title.boundingBox();
      assert(titleBox.y>=0&&titleBox.y+titleBox.height<=1000,'Eligible project heading is visible');
      assert.equal(await page.locator('[data-project="kv"] .project-visual').evaluate(node=>getComputedStyle(node).viewTransitionName),'none');
      const modified=await link.evaluate(node=>{
        let prevented;
        document.addEventListener('click',event=>{prevented=event.defaultPrevented;event.preventDefault();},{once:true});
        node.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true,metaKey:true,button:0}));
        return prevented;
      });
      assert.equal(modified,false,'Modifier activation remains native');
      const visual=page.locator('#projectsGrid [data-project="kv"] .project-visual');
      await visual.evaluate(node=>node.focus({preventScroll:true}));await page.keyboard.press('Enter');
      await page.waitForURL('**/projects/kv.html');
      await page.waitForTimeout(500);
      const transitions=await page.evaluate(()=>motionAudit.reveals);
      const confirmed=transitions.find(record=>record.result==='ready');
      console.log(name,'native navigation',JSON.stringify(transitions));
      if(confirmed){assert(confirmed.names.includes('project-title-kv'));assert(confirmed.animations.some(animation=>animation.duration===400));}
      await page.goBack();await page.waitForFunction(()=>document.activeElement?.classList.contains('project-visual'));
      assert.equal(new URL(page.url()).hash,'#work');
      page.interruptingTransition=true;
      await page.goForward();await page.waitForURL('**/projects/kv.html');
      await page.goBack();await page.waitForFunction(()=>document.activeElement?.classList.contains('project-visual'));
      page.interruptingTransition=false;
      await page.locator('#projectsGrid [data-project="kv"] .project-case-open').scrollIntoViewIfNeeded();
      assert((await page.locator('#projectsGrid [data-project="kv"] .project-title').boundingBox()).y<0);
      await page.locator('#projectsGrid [data-project="kv"] .project-case-open').click();
      await page.waitForURL('**/projects/kv.html');await page.waitForFunction(()=>window.portfolioMotion);
      if(await page.evaluate(()=> 'onpagereveal' in window))await page.waitForFunction(()=>motionAudit.revealSettled);
      const unpaired=await page.evaluate(()=>motionAudit.reveals);
      assert(unpaired.every(record=>record.result!=='ready'||record.names.length===0),'Off-screen source headings retain ordinary navigation');
      await page.goBack();await page.waitForFunction(()=>document.activeElement?.classList.contains('project-case-open'));
      await page.goto(origin+'/projects/projectmatch.html#cp-limitations');
      await page.waitForFunction(()=>{
        const top=document.getElementById('cp-limitations').getBoundingClientRect().top;
        const previous=window.entryAudit;
        window.entryAudit={y:scrollY,top,stable:previous&&previous.y===scrollY&&previous.top===top?previous.stable+1:0};
        return window.entryAudit.stable>=3&&top>=document.querySelector('.cp-chapters').getBoundingClientRect().bottom&&top<innerHeight;
      },null,{polling:100});
      page.interruptingTransition=false;
      const offset=await page.locator('#cp-limitations').evaluate(node=>node.getBoundingClientRect().top);
      assert(offset>=0&&offset<1000,'Direct limitation entry stays in the reading viewport');
      const context=page.context();
      await page.goto(origin+'/index.html#work');
      const popupPromise=context.waitForEvent('page');
      const newTabMethod=name==='webkit'?'Meta-click':'Middle-click';
      await page.locator('#projectsGrid [data-project="kv"] .project-case-open').click(name==='webkit'?{modifiers:['Meta']}:{button:'middle'});
      const popup=await popupPromise;await popup.waitForLoadState();
      assert(new URL(popup.url()).pathname.endsWith('/projects/kv.html'));
      assert.equal(new URL(page.url()).pathname,'/index.html');await popup.close();
      assert.deepEqual(page.errors,[]);
      engines.push({engine:name,version:browser.version(),crossDocumentEvents:await page.evaluate(()=>'onpagereveal' in window),nativeTransition:confirmed?'confirmed':'fallback',newTabMethod,observations:transitions,svgPathMapping:mapping,unexpectedErrors:[],transitionCancellations:page.transitionCancellations});
      await page.close();
      for(const width of [1440,390,320]){
        const staticPage=await pageFor(browser,{javaScriptEnabled:false,viewport:{width,height:900}});
        for(const project of evidence.projects.filter(project=>project.graphics?.blueprint)){
          await staticPage.goto(`${origin}/${project.route}#cp-architecture-flow`);
          await stableDiagram(staticPage);
          assert.equal(await staticPage.locator('.tg-motion-controls').isVisible(),false);
          assert.equal(await staticPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
          const ids=await staticPage.locator('[id]').evaluateAll(nodes=>nodes.map(node=>node.id));assert.equal(ids.length,new Set(ids).size);
          assert(await staticPage.locator('#cp-architecture-text').isVisible());
        }
        await staticPage.close();
      }
    }finally{await browser.close();}
  }
  assert(engines.some(engine=>engine.nativeTransition==='confirmed'),'Confirm an actual eligible native transition in an available supporting engine');
  checks.push('Five blueprints derive assembly stages and explanatory paths from canonical relationships, excluding separate validation traffic');
  checks.push('Chromium, WebKit and Firefox verify one-time entry, 1000ms assembly replay, 450ms markers, bounded native SVG flow, pause/replay and independent source-path geometry');
  checks.push('Overlay entry, viewport exit, reduced motion and print suspend or cancel motion while preserving complete diagrams and focus');
  checks.push('Actual cross-document navigation, native new-tab activation, modifiers, Back/Forward, restored project focus and direct limitations entry work in all three engines');
  checks.push('All five diagrams retain complete no-JavaScript SVG/text, unique anchors and 1440/390/320px reflow in all three engines');
  const browser=await chromium.launch();
  try{
    for(const mode of ['policy-failure','controller-failure','motion-off','hidden','no-flow-support']){
      const page=await pageFor(browser);
      if(mode==='policy-failure')await page.route('**/v8.js?*',route=>route.abort());
      if(mode==='controller-failure')await page.route('**/case-upgrades.js?*',route=>route.abort());
      if(mode==='no-flow-support')await page.addInitScript(()=>{const supports=CSS.supports.bind(CSS);CSS.supports=(property,...values)=>property==='offset-path'?false:supports(property,...values);});
      await page.goto(origin+'/projects/kv.html'+(mode==='motion-off'?'?motion=off':'')+'#cp-architecture-flow');
      if(mode==='motion-off'){assert(await page.locator('[data-assembly-replay]').isDisabled());assert.equal(await page.evaluate(()=>portfolioMotion.disabled),true);}
      if(mode==='no-flow-support'){
        await page.waitForFunction(()=>document.querySelector('.tg-motion-status').textContent==='Diagram assembly complete.');
        assert.equal(await page.locator('[data-flow-toggle]').isVisible(),false);
      }
      if(mode==='hidden'){
        await ready(page);await page.locator('[data-flow-toggle]').click();
        await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
        assert(await page.locator('.tg-flow-signal').evaluateAll(nodes=>nodes.every(node=>node.getAnimations().every(animation=>animation.playState==='paused'))));
        await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
        await page.waitForFunction(()=>document.querySelectorAll('.tg-flow-signal').length===0);
      }
      await stableDiagram(page);assert.deepEqual(page.errors,[]);await page.close();
    }
  }finally{await browser.close();}
  checks.push('Policy/controller load failure, URL Motion OFF and document visibility preserve static content and bounded animation work');
  fs.writeFileSync(out+'/report.json',JSON.stringify({checks,engines,limitations:['Visibility lifecycle uses a controlled document-hidden event fixture.','Native transition eligibility requires a visible matching heading at both ends. Screenshot-to-conceptual-hero morphing is excluded.','Deliberately interrupted native transitions are recorded separately during the explicit history stress phase. Ordinary navigation retains a strict unexpected-error assertion, including delayed motion stylesheet loading.','Physical-device and screen-reader review remain owner checks.']},null,2)+'\n');
  console.log(JSON.stringify({checks,engines},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
