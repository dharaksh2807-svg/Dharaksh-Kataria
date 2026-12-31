'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');
const {spawnSync} = require('node:child_process');
const {chromium} = require('playwright');
const origin = 'http://127.0.0.1:4173';
const out = 'test-results/graphics';
fs.mkdirSync(out,{recursive:true});
const context = {window:{}};
for (const file of ['projects.js','content-extra.js']) vm.runInNewContext(fs.readFileSync('site/'+file,'utf8'),context);
const featured = context.window.PORTFOLIO.projects;
const evidence = JSON.parse(fs.readFileSync('site/evidence-records.json','utf8'));
const registry = require('../content/graphics.cjs');
const checks = [];

async function touch(session, type, points) {
  await session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((point,id)=>({id,x:point.x,y:point.y}))});
}
async function overflow(page) {
  return page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
}
(async () => {
  const marks = [];
  for (const project of featured) {
    const record = evidence.projects.find(item=>item.id===project.id);
    assert(record.graphics);
    marks.push(fs.readFileSync('site/'+record.graphics.identity.file,'utf8'));
    if (project.id === 'metro') {
      assert.equal(record.graphics.blueprint,null);assert(record.graphics.deferred);
      assert.equal(record.records.filter(source=>source.source).length,0);
      continue;
    }
    const blueprint = record.graphics.blueprint;
    assert.deepEqual(blueprint.nodes.map(node=>node.projectNodeId),registry[project.id].nodes);
    for (const edge of blueprint.edges) {
      const from=blueprint.nodes.find(node=>node.id===edge.from);
      const to=blueprint.nodes.find(node=>node.id===edge.to);
      assert(project.systemFlow.nodes[from.projectNodeIndex].connects.includes(to.projectNodeIndex));
    }
    for (const ref of blueprint.evidenceRefs) assert(record.records.some(source=>source.id===ref && source.source?.href));
    for (const chart of record.graphics.charts) {
      assert.equal(record.records.find(source=>source.id===chart.evidenceRefs[0]).kind,project.id==='kv'?'documented-experiment':'local-test-result');
      assert(!['srmedu','oodp'].includes(project.id));
    }
    if (project.id==='kv') for (const chart of record.graphics.charts) {
      const metric=record.records.find(source=>source.id==='kv-impact').metrics.find(metric=>metric.id===chart.id);
      assert.deepEqual(chart.rows.map(row=>row.value),[metric.comparison.baseline,metric.comparison.compressed]);
    }
  }
  assert.equal(new Set(marks).size,featured.length);
  const svgCheck=spawnSync('python3',['-c',String.raw`
from pathlib import Path
import xml.etree.ElementTree as ET
import re
files=list(Path('site/assets/graphics').glob('*.svg'))
assert len(files)==21
for file in files:
 root=ET.fromstring(file.read_text())
 ns={'s':'http://www.w3.org/2000/svg'}
 assert root.find('s:title',ns).text and root.find('s:desc',ns).text
 assert not any(root.findall('.//s:'+tag,ns) for tag in ['script','filter','foreignObject','animate','animateTransform'])
 for edge in root.findall('.//s:path[@data-flow-from]',ns):
  values=[float(x) for x in re.findall(r'-?\d+(?:\.\d+)?',edge.attrib['d'])]
  assert len(values) in (3,5) and all(v >= 0 for v in values), 'Orthogonal connectors require valid positive geometry'
  if len(values)==5: assert values[-1]>values[1], 'Vertical edges must progress downward'
print('17 small complete SVGs parsed, with supported arrow directions and semantic hooks.')
`],{encoding:'utf8'});
  assert.equal(svgCheck.status,0,svgCheck.stderr);
  checks.push('Canonical project/evidence references, five source-scoped blueprints, six distinct decorative identities, three measured charts and valid static SVG geometry');
  const browser = await chromium.launch();
  try {
    for (const width of [1440,390,320]) {
      const page = await browser.newPage({javaScriptEnabled:false,viewport:{width,height:900}});
      for (const project of featured) {
        await page.goto(`${origin}/projects/${project.id}.html#cp-architecture-flow`);
        assert.equal(await page.locator('.tg-identity').count(),1);
        assert.equal(await page.locator('.tg-identity').getAttribute('alt'),'');
        assert.equal(await page.locator('.tg-inspect').count(),0);
        assert.equal(await overflow(page),false,project.id+' '+width);
        const record = evidence.projects.find(item=>item.id===project.id);
        if (record.graphics.blueprint) {
          for (const node of record.graphics.blueprint.nodes) {
            assert((await page.locator(`[data-node-ref="${node.id}"]`).innerText()).includes(project.systemFlow.nodes[node.projectNodeIndex].name));
          }
        }
        for (const link of await page.locator('[data-technical-src]').all()) assert.equal((await page.request.get(new URL(await link.getAttribute('href'),page.url()).href)).status(),200);
        for (const chart of record.graphics.charts) {
          const table=page.locator(`#cp-data-${chart.id}`);
          assert(await table.isVisible());
          for (const row of chart.rows) assert.equal(Number.parseFloat(await table.locator(`[data-chart-value="${row.id}"]`).innerText()),row.value);
          if (width<640) {
            const plot=page.locator(`[data-chart-metric="${chart.id}"] .tg-scroll`);
            await plot.scrollIntoViewIfNeeded();
            await page.waitForFunction(id=>document.querySelector(`[data-chart-metric="${id}"] img`).naturalWidth>0,chart.id);
            assert.equal(await plot.evaluate(node=>node.scrollWidth>node.clientWidth),false,'Portrait charts must fit narrow reading surfaces');
            assert((await plot.locator('img').evaluate(node=>node.currentSrc)).endsWith('-portrait.svg'));
          }
        }
        const ids=await page.locator('[id]').evaluateAll(nodes=>nodes.map(node=>node.id));
        assert.equal(new Set(ids).size,ids.length);
      }
      await page.close();
    }
    checks.push('All six featured pages retain original/text links, real data tables, decorative labels and complete no-JavaScript content at 1440/390/320px without document overflow');

    for (const width of [1440,390]) {
      const page = await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      await page.goto(origin+'/projects/kv.html#cp-architecture-flow');await page.evaluate(()=>document.fonts.ready);
      const contrast=await page.locator('.tg-actions a,.tg-chart td,.tg-figure figcaption,.tg-inspect').evaluateAll(nodes=>{
        function luminance(color) {
          const channels=color.match(/[\d.]+/g).slice(0,3).map(Number).map(value=>{const channel=value/255;return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;});
          return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
        }
        return nodes.map(node=>{
          let element=node,background='rgb(238,238,230)';
          while(element){const color=getComputedStyle(element).backgroundColor;if(!color.startsWith('rgba')&&color!=='transparent'){background=color;break;}element=element.parentElement;}
          const ink=luminance(getComputedStyle(node).color),paper=luminance(background);
          return (Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05);
        });
      });
      assert(contrast.length && contrast.every(value=>value>=4.5),'Rendered graphic labels, tables and actions need 4.5:1 contrast');
      assert.equal(await page.locator('dialog.cp-lightbox').count(),1);
      const opener=page.locator('.tg-inspect').first();
      await opener.focus();await page.keyboard.press('Enter');
      const dialog=page.getByRole('dialog',{name:'Technical figure inspector'});
      const viewport=page.locator('.cp-inspection-viewport');
      await page.locator('.cp-inspection-tools output').waitFor();
      await page.waitForFunction(()=>document.querySelector('.cp-inspection-stage img').naturalWidth>0);
      assert.equal(await page.locator('.cp-inspection-tools output').innerText(),'100% fit');
      assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Close figure inspector ×');
      await page.keyboard.press('Shift+Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Next figure →');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Close figure inspector ×');
      await page.getByRole('button',{name:'Zoom in',exact:true}).click();
      await page.getByRole('button',{name:'Zoom in',exact:true}).click();
      assert.equal(await page.locator('.cp-inspection-tools output').innerText(),'225% fit');
      await page.getByRole('button',{name:'Pan right',exact:true}).click();
      const before=await viewport.evaluate(node=>node.scrollTop);
      await viewport.focus();await page.keyboard.press('ArrowDown');
      assert(await viewport.evaluate(node=>node.scrollTop)>before);
      const native=await viewport.evaluate(node=>{const event=new KeyboardEvent('keydown',{key:'+',ctrlKey:true,bubbles:true,cancelable:true});node.dispatchEvent(event);return event.defaultPrevented;});
      assert.equal(native,false);
      await page.screenshot({path:`${out}/inspection-${width}.png`});
      await page.keyboard.press('PageDown');
      assert.match(await page.locator('.cp-lightbox-count').innerText(),/Figure 2 of 3/);
      await page.getByRole('button',{name:'Reset view',exact:true}).click();
      assert.equal(await page.locator('.cp-inspection-tools output').innerText(),'100% fit');
      assert((await page.locator('.cp-inspection-tools a').first().getAttribute('href')).includes('kv-retained-kv-memory.svg'));
      await page.keyboard.press('Escape');assert(await opener.evaluate(node=>node===document.activeElement));
      assert.equal(await page.locator('html').evaluate(node=>node.classList.contains('cp-viewing-image')),false);
      await page.locator('#cp-architecture-flow').evaluate(node=>scrollTo({top:scrollY+node.getBoundingClientRect().top-130,behavior:'instant'}));
      await page.screenshot({path:`${out}/diagram-${width}.png`});
      await page.locator('#cp-research-charts').evaluate(node=>scrollTo({top:scrollY+node.getBoundingClientRect().top-130,behavior:'instant'}));
      await page.screenshot({path:`${out}/research-chart-${width}.png`});
      await page.getByRole('button',{name:'Accuracy (%)',exact:true}).click();
      assert.equal(await page.locator('[data-chart-metric="all-facts-recall"] .tg-scroll').isVisible(),true);
      assert.equal(await page.locator('[data-chart-metric="retained-kv-memory"] .tg-scroll').isVisible(),false);
      assert.equal(await page.locator('.tg-chart table:visible').count(),2);
      assert.deepEqual(errors,[]);
      await page.goto(origin+'/projects/srmedu.html');
      const gallery=page.locator('.cp-gallery-open').first();await gallery.click();
      assert(await page.getByRole('dialog',{name:'Project screenshot viewer'}).isVisible());
      assert.equal(await viewport.isVisible(),false);
      await page.keyboard.press('ArrowRight');assert.match(await page.locator('.cp-lightbox-count').innerText(),/Screenshot 2/);
      await page.keyboard.press('Escape');assert(await gallery.evaluate(node=>node===document.activeElement));
      await page.locator('.tg-inspect').first().click();
      await page.locator('.cp-inspection-tools a').nth(1).click();
      assert.equal(await page.locator('dialog[open]').count(),0);
      assert.equal(new URL(page.url()).hash,'#cp-architecture-text');
      assert(await page.locator('#cp-architecture-text').evaluate(node=>node.getBoundingClientRect().top>=0));
      await page.close();
    }
    checks.push('One shared screenshot/figure dialog preserves keyboard containment, Escape/restoration, fit/zoom/pan/reset, source access, text navigation, native zoom shortcuts and KV metric controls');

    const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    await mobile.goto(origin+'/projects/kv.html');await mobile.locator('.tg-inspect').first().click();
    const viewport=mobile.locator('.cp-inspection-viewport');
    await viewport.scrollIntoViewIfNeeded();
    const session=await mobile.context().newCDPSession(mobile);
    const box=await viewport.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    await touch(session,'touchStart',[{x:x-25,y},{x:x+25,y}]);
    await touch(session,'touchMove',[{x:x-65,y},{x:x+65,y}]);
    await touch(session,'touchEnd',[]);
    assert(Number.parseInt(await mobile.locator('.cp-inspection-tools output').innerText())>100);
    const before=await viewport.evaluate(node=>node.scrollTop);
    await touch(session,'touchStart',[{x,y:y+50}]);await touch(session,'touchMove',[{x,y:y-50}]);await touch(session,'touchEnd',[]);
    assert(await viewport.evaluate(node=>node.scrollTop)>before);
    await session.detach();
    await mobile.keyboard.press('Escape');
    assert.equal(await mobile.locator('body').evaluate(node=>getComputedStyle(node).touchAction),'auto');
    assert(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1/.test(await mobile.locator('meta[name="viewport"]').getAttribute('content')));
    await mobile.close();
    checks.push('Emulated multi-touch pinch and single-finger panning work inside the inspector; page touch behavior and viewport browser zoom remain available outside it');

    const fallback=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    await fallback.route('**/kv-blueprint.svg',route=>route.abort());
    await fallback.goto(origin+'/projects/kv.html');
    await fallback.locator('.tg-inspect').first().click();
    await fallback.locator('#cpLightboxCaption').filter({hasText:'could not be loaded'}).waitFor();
    assert.equal(await fallback.locator('dialog').evaluate(node=>node.getAnimations({subtree:true}).filter(animation=>animation.effect.getComputedTiming().iterations===Infinity).length),0);
    assert(await fallback.locator('.cp-inspection-tools a').first().isVisible());
    await fallback.keyboard.press('Escape');
    await fallback.emulateMedia({forcedColors:'active'});
    await fallback.locator('.tg-inspect').first().focus();
    assert.equal(await fallback.locator('.tg-inspect').first().evaluate(node=>getComputedStyle(node).outlineStyle),'solid');
    await fallback.close();
    const board=await browser.newPage({viewport:{width:1000,height:520}});
    await board.setContent('<main style="background:#eee8dc;color:#292722;font:16px Arial;padding:32px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px"><h1 style="grid-column:1/-1;font-size:22px">Decorative project identities</h1></main>');
    await board.evaluate(({featured,origin})=>{for(const project of featured){const figure=document.createElement('figure'),image=document.createElement('img'),caption=document.createElement('figcaption');image.src=origin+'/assets/graphics/'+project.id+'-identity.svg';image.width=image.height=96;image.alt='';caption.textContent=project.title;figure.append(image,caption);document.querySelector('main').append(figure);}},{featured:Array.from(featured,({id,title})=>({id,title})),origin});
    await board.waitForFunction(()=>[...document.images].every(image=>image.complete&&image.naturalWidth));
    await board.screenshot({path:`${out}/identities.png`,fullPage:true});await board.close();
    checks.push('Failed SVG access retains source/text recovery, forced-colour focus remains visible, reduced-motion inspection adds no continuous animation, and six decorative identity assets render');
  } finally {await browser.close();}
  fs.writeFileSync(`${out}/report.json`,JSON.stringify({checks,limitations:['Metro blueprint and SRM document/tutor path await supporting source evidence.','Owner-reported usage analytics are excluded from new charts.','Source-reported experiments and local tests were not independently rerun.','Physical device, screen reader and Safari checks remain owner review items.']},null,2)+'\n');
  console.log(JSON.stringify({checks},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
