'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const {chromium}=require('playwright');
const geometry=require('../site/image-geometry.js');
const registry=require('../content/walkthroughs.cjs');
const captures=require('../site/assets/media/captures.json');
const evidence=JSON.parse(fs.readFileSync('site/evidence-records.json','utf8'));
const render=require('./render_walkthroughs.cjs');
const origin='http://127.0.0.1:4173',out='test-results/walkthroughs';
const checks=[],measurements=[];
fs.mkdirSync(out,{recursive:true});
const close=(actual,expected,label)=>assert(Math.abs(actual-expected)<.75,`${label}: ${actual} versus ${expected}`);

async function point(page,label,x,y) {
  const button=page.locator('#cp-capture-srmedu-capture-01 [data-hotspot="0"]');
  await page.waitForFunction(({x,y})=>{
    const button=document.querySelector('#cp-capture-srmedu-capture-01 [data-hotspot="0"]');
    return !button.hidden && Math.abs(parseFloat(button.style.left)-x)<.7 && Math.abs(parseFloat(button.style.top)-y)<.7;
  },{x,y});
  const actual=await button.evaluate(node=>({left:parseFloat(node.style.left),top:parseFloat(node.style.top)}));
  close(actual.left,x,label+' horizontal');close(actual.top,y,label+' vertical');
  measurements.push({fixture:label,sourceImage:'srmedu-capture-01.webp',independentlyRecordedPixel:{x:240,y:390},expected:{x,y},actual});
}

(async()=>{
  assert.equal(Object.keys(registry).length,7);
  let annotations=0;
  for(const [id,walk]of Object.entries(registry))for(const step of walk.steps){
    const image=captures[id].find(image=>image.file===step.media);
    assert(image.approved&&image.privacyReviewed&&image.type==='image');
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync('site/assets/media/'+image.file)).digest('hex'),step.reviewedSha256);
    annotations+=step.annotations.length;
    assert(evidence.projects.find(project=>project.id===id).walkthrough.steps.some(record=>record.id===step.id));
  }
  assert.equal(annotations,24);
  const invalid=structuredClone(registry);invalid.srmedu.steps[0].reviewedSha256='0'.repeat(64);
  assert.throws(()=>render('site',captures,structuredClone(evidence.projects),invalid),/needs review/);
  const invalidPosition=structuredClone(registry);invalidPosition.srmedu.steps[0].annotations[0].x=1.1;
  assert.throws(()=>render('site',captures,structuredClone(evidence.projects),invalidPosition),/Invalid annotation/);
  // These source pixels were recorded independently from the inspected approved frame.
  assert.equal(registry.srmedu.steps[0].annotations[0].x,240/1280);
  assert.equal(registry.srmedu.steps[0].annotations[0].y,390/800);
  assert.deepEqual(geometry.objectRect(300,300,1280,800,'cover','25% 50%'),{offsetX:-45,offsetY:0,width:480,height:300});
  assert.deepEqual(geometry.objectRect(300,300,1280,800,'contain','50% 50%'),{offsetX:0,offsetY:56.25,width:300,height:187.5});
  assert.deepEqual(geometry.objectRect(300,300,1280,800,'fill','50% 50%'),{offsetX:0,offsetY:0,width:300,height:300});
  assert.deepEqual(geometry.objectRect(300,300,200,100,'scale-down','50% 50%'),{offsetX:50,offsetY:100,width:200,height:100});
  assert.deepEqual(geometry.objectPosition('right 20px bottom 30px',-180,0),[-200,-30]);
  assert.deepEqual(geometry.objectPosition('calc(50% + 10px) calc(100% - 20px)',-180,0),[-80,-20]);
  assert.equal(geometry.objectRect(300,300,1280,800,'contain','unsupported 20%'),null);
  checks.push('Seven source-pinned walkthroughs, fourteen approved frames and twenty-four normalized annotations validate against genuine media hashes and evidence records; fit/position math has independent expected values');
  const browser=await chromium.launch();
  try{
    for(const width of [1440,390,320]){
      const page=await browser.newPage({javaScriptEnabled:false,viewport:{width,height:900}});
      for(const [id,walk]of Object.entries(registry)){
        await page.goto(`${origin}/projects/${id}.html#cp-chapter-cp-media`);
        assert.equal(await page.locator('.cp-gallery').count(),1);
        assert.equal(await page.locator('.cp-gallery-open').count(),2);
        assert.equal(await page.locator('.cp-hotspot-toggle:visible,.cp-hotspot:visible,.cp-walk-controls:visible').count(),0);
        await page.locator('.cp-walkthrough summary').focus();await page.keyboard.press('Enter');
        assert.equal(await page.locator('[data-walk-step]').count(),walk.steps.length);
        assert((await page.locator('.cp-walkthrough').innerText()).includes(walk.limitation));
        for(const figure of await page.locator('.cp-capture[data-media-file]').all()){
          const figureMedia=await figure.getAttribute('data-media-file');
          await figure.locator('.cp-capture-notes summary').focus();await page.keyboard.press('Enter');
          assert.equal(await figure.locator('[data-annotation-note]').count(),walk.steps.find(step=>step.media===figureMedia).annotations.length);
          const href=await figure.locator('.cp-gallery-open').getAttribute('href');
          assert.equal((await page.request.get(new URL(href,page.url()).href)).status(),200);
        }
        const ids=await page.locator('[id]').evaluateAll(nodes=>nodes.map(node=>node.id));
        assert.equal(ids.length,new Set(ids).size);
        const projectEvidence=evidence.projects.find(project=>project.id===id);
        const recordIds=new Set(projectEvidence.records.map(record=>record.id));
        for(const step of walk.steps){
          assert(recordIds.has(`${id}-${step.media.replace(/\.[^.]+$/,'')}`));
          for(const ref of step.evidenceRefs)assert(recordIds.has(ref));
          for(const note of step.annotations)for(const ref of note.evidenceRefs)assert(recordIds.has(ref));
        }
        for(const link of await page.locator('.cp-walk-sources a').evaluateAll(nodes=>nodes.map(node=>({hash:node.hash,href:node.href})))){
          assert(ids.includes(link.hash.slice(1)),`${id} missing rendered target ${link.hash}`);
          assert.equal((await page.request.get(link.href)).status(),200);
        }
        assert.equal(await page.locator('#cp-provenance').count(),1);
        assert.equal(await page.locator('#cp-chapter-cp-decisions').count(),0);
        assert.equal(await page.getByText('Sources & measurement details',{exact:false}).count(),1);
        if(id==='oodp')assert.equal(await page.getByText('Learning interface documentation',{exact:true}).count(),1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,id+' '+width);
      }
      await page.close();
    }
    checks.push('No-JavaScript reading retains every original frame, native annotations, actual actions, source references and direct image links at 1440/390/320px');

    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(origin+'/projects/srmedu.html#cp-chapter-cp-media');
    const figure=page.locator('#cp-capture-srmedu-capture-01');
    await figure.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('#cp-capture-srmedu-capture-01 img').naturalWidth===1280);
    await figure.locator('.cp-hotspot-toggle').click();
    await page.setViewportSize({width:390,height:900});
    await point(page,'Responsive 390px gallery',66.25,107.03125);
    await page.setViewportSize({width:320,height:900});
    await point(page,'Responsive 320px gallery',53.125,85.703125);
    await page.setViewportSize({width:1440,height:900});
    await figure.evaluate(figure=>{
      const frame=figure.querySelector('.cp-annotated-frame'),anchor=frame.querySelector('a'),image=frame.querySelector('img');
      frame.style.cssText='width:300px;height:300px';
      anchor.style.cssText='width:100%;height:100%;border:0';
      image.style.cssText='width:100%;height:100%!important;object-fit:cover;object-position:25% 50%;border:0;padding:0';
    });
    await point(page,'Cover with left crop',45,146.25);
    await figure.locator('.cp-annotated-frame').evaluate(node=>scrollTo({top:scrollY+node.getBoundingClientRect().top-140,behavior:'instant'}));
    await figure.locator('.cp-annotated-frame').screenshot({path:`${out}/crop-fixture.png`});
    const image=figure.locator('.cp-gallery-open img');
    await image.evaluate(image=>image.style.objectPosition='right 0px bottom 0px');
    await page.waitForFunction(()=>document.querySelector('#cp-capture-srmedu-capture-01 [data-hotspot="0"]').hidden);
    assert.equal(await figure.locator('[data-annotation-note]').count(),registry.srmedu.steps[0].annotations.length);
    await image.evaluate(image=>{image.style.objectFit='contain';image.style.objectPosition='50% 50%';});
    await point(page,'Contain with letterboxing',56.25,147.65625);
    await image.evaluate(image=>image.style.objectFit='fill');
    await point(page,'Non-uniform fill',56.25,146.25);
    await image.evaluate(image=>image.style.objectFit='scale-down');
    await point(page,'Scale-down fit',56.25,147.65625);
    await figure.evaluate(figure=>{
      const frame=figure.querySelector('.cp-annotated-frame'),image=frame.querySelector('img');
      frame.style.width='340px';frame.style.height='260px';
      image.style.cssText='width:100%;height:100%!important;object-fit:contain;object-position:right bottom;box-sizing:border-box;border:7px solid transparent;padding:11px';
    });
    await point(page,'Border and padding content box',75,144.625);
    await image.evaluate(image=>{image.style.transformOrigin='0 0';image.style.transform='scale(.8,1.1)';});
    await point(page,'Image scaling',60,159.0875);
    await figure.locator('.cp-annotated-frame').evaluate(frame=>{frame.style.transformOrigin='0 0';frame.style.transform='translate(12px,6px) scale(.75)';});
    await point(page,'Parent translation and scaling',60,159.0875);
    await figure.locator('.cp-annotated-frame').evaluate(frame=>{const banner=document.createElement('div');banner.style.height='35px';frame.prepend(banner);});
    await point(page,'Layout insertion inside a fixed frame',60,194.0875);
    await image.evaluate(image=>image.style.transform='rotate(10deg)');
    await page.waitForFunction(()=>document.querySelector('#cp-capture-srmedu-capture-01 [data-hotspot="0"]').hidden);
    assert.match(await figure.locator('.cp-hotspot-status').innerText(),/unavailable/);
    assert.deepEqual(errors,[]);
    await page.close();
    checks.push('Real source-pixel projections pass independent cover/crop, contain, fill, scale-down, border/padding and transformed-layout fixtures; unsupported rotation falls back to complete text');

    for(const width of [1440,390]){
      const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
      await page.goto(origin+'/projects/projectmatch.html#cp-chapter-cp-media');
      const guide=page.locator('.cp-walkthrough');await guide.locator('summary').click();
      await page.locator('[data-walk-step="0"]').click();
      assert.equal(await page.locator('.cp-gallery .cp-capture:visible').count(),1);
      assert(await page.locator('[data-walk-previous]').isDisabled());
      await page.locator('[data-walk-next]').click();
      assert(await page.locator('[data-walk-next]').isDisabled());
      assert.match(await page.locator('.cp-walk-progress').innerText(),/Step 2 of 2/);
      assert(await page.locator('[data-walk-previous]').evaluate(node=>node===document.activeElement));
      assert(await page.locator('[data-walk-previous]').evaluate(node=>{const box=node.getBoundingClientRect();return box.top>=0&&box.bottom<=innerHeight;}));
      await page.locator('[data-walk-step="0"]').click();await page.locator('[data-walk-step="1"]').click();
      await page.locator('.cp-gallery .cp-capture:visible .cp-gallery-open').focus();
      await page.goBack();assert.equal(await page.locator('[data-walk-step="0"]').getAttribute('aria-current'),'step');
      assert.equal(await page.evaluate(()=>!!document.activeElement.closest('[hidden]')),false);
      await page.keyboard.press('Tab');
      assert(await page.locator('.cp-gallery .cp-capture:visible .cp-gallery-open').evaluate(node=>node===document.activeElement));
      await page.goForward();assert.equal(await page.locator('[data-walk-step="1"]').getAttribute('aria-current'),'step');
      await page.locator('[data-walk-reset]').click();
      assert.equal(await page.locator('.cp-gallery .cp-capture:visible').count(),2);
      assert(await guide.locator('summary').evaluate(node=>node===document.activeElement));
      assert(await guide.locator('summary').evaluate(node=>{const box=node.getBoundingClientRect();return box.top>=document.querySelector('.cp-chapters').getBoundingClientRect().bottom && box.bottom<=innerHeight;}));
      const figure=page.locator('.cp-capture[data-media-file]').first();
      await figure.locator('.cp-hotspot-toggle').click();
      const buttons=figure.locator('.cp-hotspot');await buttons.first().waitFor({state:'visible'});await buttons.first().focus();await page.keyboard.press('Enter');
      assert.equal(await buttons.first().getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('dialog[open]').count(),0);
      await page.keyboard.press('Tab');assert(await buttons.nth(1).evaluate(node=>node===document.activeElement));
      await page.keyboard.press('Shift+Tab');assert(await buttons.first().evaluate(node=>node===document.activeElement));
      await page.keyboard.press('ArrowRight');
      assert.equal(await buttons.nth(1).getAttribute('aria-pressed'),'true');
      assert(await buttons.nth(1).evaluate(node=>node===document.activeElement));
      const ignored=await buttons.nth(1).evaluate(node=>{const event=new KeyboardEvent('keydown',{key:'ArrowLeft',ctrlKey:true,isComposing:true,bubbles:true,cancelable:true});node.dispatchEvent(event);return event.defaultPrevented;});
      assert.equal(ignored,false);
      await page.keyboard.press('Tab');assert(await figure.locator('.cp-capture-provenance a').evaluate(node=>node===document.activeElement));
      await page.keyboard.press('Tab');assert(await figure.locator('.cp-hotspot-toggle').evaluate(node=>node===document.activeElement));
      assert(await figure.locator('.cp-capture-notes').evaluate(node=>node.open));
      await figure.scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/annotations-${width}.png`});
      const original=figure.locator('.cp-gallery-open');await original.focus();await page.keyboard.press('Enter');
      assert(await page.getByRole('dialog',{name:'Project screenshot viewer'}).isVisible());
      assert.equal(await page.locator('dialog .cp-hotspot').count(),0);
      await page.keyboard.press('ArrowRight');assert.match(await page.locator('.cp-lightbox-count').innerText(),/Screenshot 2 of 2/);
      await page.keyboard.press('Escape');assert(await original.evaluate(node=>node===document.activeElement));
      await page.locator('[data-walk-step="0"]').click();await page.locator('[data-walk-step="1"]').click();
      const modalOpener=page.locator('.cp-gallery .cp-capture:visible .cp-gallery-open');await modalOpener.click();
      await page.goBack();
      assert(await page.getByRole('dialog',{name:'Project screenshot viewer'}).isVisible());
      assert(await page.locator('dialog').evaluate(node=>node.contains(document.activeElement)));
      assert.equal(await page.locator('[data-media-file="projectmatch-capture-02.webp"]').evaluate(node=>node.hidden),false);
      await page.keyboard.press('Escape');
      await page.locator('[data-walk-step="0"][aria-current="step"]').waitFor();
      assert.equal(await page.locator('[data-walk-step="0"]').getAttribute('aria-current'),'step');
      assert(await page.locator('.cp-gallery .cp-capture:visible .cp-gallery-open').evaluate(node=>node===document.activeElement));
      await page.locator('[data-walk-step="0"]').click();await page.locator('.cp-walkthrough').scrollIntoViewIfNeeded();
      await page.screenshot({path:`${out}/walkthrough-${width}.png`});
      await page.close();
    }
    checks.push('Optional step selection has bounded previous/next controls, progress, native hash history and reset focus; semantic hotspot navigation preserves gallery originals and dialog restoration');

    const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    await mobile.goto(origin+'/projects/oodp.html#cp-chapter-cp-media');
    const mobileFigure=mobile.locator('.cp-capture[data-media-file]').first();await mobileFigure.locator('.cp-hotspot-toggle').click();
    await mobileFigure.locator('.cp-annotated-frame').evaluate(node=>scrollTo({top:scrollY+node.getBoundingClientRect().top-140,behavior:'instant'}));
    await mobileFigure.locator('.cp-hotspot').first().waitFor({state:'visible'});
    const box=await mobileFigure.locator('.cp-hotspot').first().boundingBox();
    assert(box.width>=44&&box.height>=44);
    await mobile.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    assert.equal(await mobileFigure.locator('.cp-hotspot').first().getAttribute('aria-pressed'),'true');
    assert.equal(await mobile.locator('dialog[open]').count(),0);
    const session=await mobile.context().newCDPSession(mobile);
    const frameBox=await mobileFigure.locator('.cp-annotated-frame').boundingBox();
    await session.send('Input.synthesizePinchGesture',{x:frameBox.x+frameBox.width*.75,y:frameBox.y+70,scaleFactor:1.5,relativeSpeed:800,gestureSourceType:'touch'});
    assert(await mobile.evaluate(()=>visualViewport.scale)>1);
    assert.equal(await mobile.locator('dialog[open]').count(),0);
    await session.detach();await mobile.close();
    const narrow=await browser.newPage({viewport:{width:320,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    for(const id of Object.keys(registry)){
      await narrow.goto(`${origin}/projects/${id}.html#cp-chapter-cp-media`);
      for(const figure of await narrow.locator('.cp-capture[data-media-file]').all()){
        await figure.locator('.cp-hotspot-toggle').click();
        await figure.locator('.cp-hotspot').first().waitFor({state:'visible'});
        await figure.locator('.cp-annotated-frame').evaluate(node=>scrollTo({top:scrollY+node.getBoundingClientRect().top-140,behavior:'instant'}));
        const points=await figure.locator('.cp-hotspot').all();
        const boxes=await Promise.all(points.map(point=>point.boundingBox()));
        assert(boxes.every(box=>box.width>=44&&box.height>=44));
        for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
          const first=boxes[i],second=boxes[j];
          assert(first.x+first.width<=second.x || second.x+second.width<=first.x || first.y+first.height<=second.y || second.y+second.height<=first.y,'Marker hit areas must remain disjoint at 320px');
        }
        for(let index=0;index<points.length;index++){
          const box=boxes[index];await narrow.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
          assert.equal(await points[index].getAttribute('aria-pressed'),'true','The tapped source marker must receive its own selection');
        }
        assert.equal(await narrow.locator('dialog[open]').count(),0);
      }
    }
    await narrow.close();
    checks.push('All twenty-four 44px marker hit areas remain disjoint and select correctly by touch at 320px; native pinch zoom stays available on the annotated image');

    for(const failure of ['geometry','controller','media','image','stylesheet']){
      const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      const pattern={geometry:'**/image-geometry.js?*',controller:'**/case-walkthroughs.js?*',media:'**/case-media.js?*',image:'**/projectmatch-capture-01.webp',stylesheet:'**/case-walkthroughs.css?*'}[failure];
      await page.route(pattern,route=>route.abort());await page.goto(origin+'/projects/projectmatch.html#cp-chapter-cp-media');
      assert.equal(await page.locator('.cp-gallery-open').count(),2);
      assert.equal(await page.locator('[data-annotation-note]').count(),4);
      if(failure==='geometry'||failure==='stylesheet')assert.equal(await page.locator('.cp-hotspot-toggle:visible').count(),0);
      if(failure==='controller')assert.equal(await page.locator('.cp-hotspot-layer:visible').count(),0);
      if(failure==='image')assert.match(await page.locator('.cp-media-error').first().innerText(),/unavailable/);
      assert.deepEqual(errors,[]);await page.close();
    }
    checks.push('Geometry/controller/viewer/image failures retain static frames or recovery text, complete annotations and source links without runtime errors');
  }finally{await browser.close();}
  fs.writeFileSync(`${out}/geometry-verification.json`,JSON.stringify(measurements,null,2)+'\n');
  fs.writeFileSync(`${out}/report.json`,JSON.stringify({checks,limitations:['Hotspots enhance inline captures; the shared dialog displays original screenshots.','Rotated, reflected and perspective image geometry uses the text fallback.','Captured public frames provide no authenticated or successful transaction evidence.','Physical devices and assistive technology require owner checks.']},null,2)+'\n');
  console.log(JSON.stringify({checks},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
