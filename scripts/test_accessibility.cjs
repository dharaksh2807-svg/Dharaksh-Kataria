/* Focused browser assertions, not a formal WCAG conformance assessment. */
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const out = 'test-results/a11y';
fs.mkdirSync(out, { recursive: true });
const checks = [];
async function ignoredKey(page, selector, options) {
  return page.locator(selector).evaluate((node, options) => {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...options });
    node.dispatchEvent(event);
    return event.defaultPrevented;
  }, options);
}
async function assertNamedControls(page) {
  const session = await page.context().newCDPSession(page);
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  const unnamed = nodes.filter(node => !node.ignored && ['button','link','tab','textbox','combobox'].includes(node.role?.value) && !node.name?.value);
  assert.deepEqual(unnamed, []);
  await session.detach();
}
async function textContrast(page, selector, property = 'color') {
  return page.locator(selector).evaluateAll((nodes, property) => {
    const rgb = value => (value.match(/[\d.]+/g) || []).map(Number);
    const blend = (foreground, background) => foreground.slice(0,3).map((v,i) => v * (foreground[3] ?? 1) + background[i] * (1 - (foreground[3] ?? 1)));
    const luminance = color => color.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum,v,i) => sum + v * [.2126,.7152,.0722][i],0);
    return nodes.map(node => {
      const ancestors = [];
      for (let part = node; part; part = part.parentElement) ancestors.unshift(part);
      let background = [255,255,255];
      for (const part of ancestors) {
        // An offset outline is painted on its surrounding surface.
        if (property === 'outlineColor' && part === node) continue;
        background = blend(rgb(getComputedStyle(part).backgroundColor),background);
      }
      const style = getComputedStyle(node);
      const foreground = blend(rgb(style[property]),background);
      const a = luminance(foreground), b = luminance(background);
      return {text:node.textContent.trim().slice(0,60),ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
    });
  }, property);
}
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto('http://127.0.0.1:4173/');
    await page.waitForFunction(() => window.__riftDirector);
    assert.equal(await page.locator('#nameOpening').evaluate(node => node.inert), true);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'skip-link');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.getElementById('work').inert);
    await page.keyboard.press('Tab');
    assert.match(await page.evaluate(() => document.activeElement.className), /filter-button/);
    await page.locator('[data-filter="research"]').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#projectsGrid > article:visible').count(), 1);
    await page.locator('[data-project="kv"] .project-case-open').focus();
    assert(await page.locator('[data-project="kv"] .project-case-open').evaluate(node => node.matches(':focus-visible') && getComputedStyle(node).outlineStyle !== 'none'));
    await page.locator('[data-filter="all"]').focus();
    await page.keyboard.press('Enter');
    await assertNamedControls(page);
    checks.push('Fresh entry exposes skip link, excludes inactive name hero, and reaches filtering and visible project focus by keyboard');

    for (const [selector, key] of [['#worldCanvasWrap','-'],['#xray-srmedu-architecture','Home'],['#proofTabStudy','ArrowRight'],['#timelineRail','Home']]) {
      for (const modifier of [{ ctrlKey:true },{ metaKey:true },{ altKey:true },{ isComposing:true },{ keyCode:229 }]) {
        assert.equal(await ignoredKey(page, selector, { key, ...modifier }), false, selector + JSON.stringify(modifier));
      }
    }
    assert.equal(await ignoredKey(page, '#archiveSearch', { key:'g',altKey:true }), false);
    assert.equal(await ignoredKey(page, '#archiveSearch', { key:'g',altKey:true,isComposing:true }), false);
    assert.equal(await page.locator('#kioPanel').isVisible(), false);
    await page.locator('#searchTrigger').focus();
    await page.keyboard.press('Alt+g');
    assert(await page.locator('#kioPanel').isVisible());
    assert.equal(await ignoredKey(page, '#kioClose', { key:'Escape',isComposing:true }), false);
    assert(await page.locator('#kioPanel').isVisible());
    await page.keyboard.press('Escape');
    await page.locator('#kioPanel').waitFor({ state:'hidden' });
    assert.equal(await page.locator('#kioPanel').isVisible(), false);
    await page.locator('#proofTabStudy').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#proofTabMatch').getAttribute('aria-selected'), 'true');
    checks.push('World, X-Ray, Proof Lab, timeline and Kio preserve modifier/browser and IME keys while ordinary shortcuts still work');

    await page.locator('#searchTrigger').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement.id === 'paletteInput');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'paletteClose');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'paletteInput');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'searchTrigger');
    const searchHit = await page.locator('#searchTrigger').evaluate(node => ({ width:parseFloat(getComputedStyle(node,'::before').width),height:node.getBoundingClientRect().height }));
    assert(searchHit.width >= 24 && searchHit.height >= 24);
    checks.push('Search focus containment/restoration and a minimum 24px search hit area');

    await page.goto('http://127.0.0.1:4173/#dimensions');
    await page.locator('#dimensions details').evaluate(node => { node.open = true; });
    await page.locator('#dimensionFlip').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#dimensionFlip').getAttribute('aria-label'), 'Reset the core object');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#dimensionFlip').getAttribute('aria-label'), 'Flip the core object');
    checks.push('Spatial core accessible name follows its visible Flip/Reset label');

    await page.goto('http://127.0.0.1:4173/projects/srmedu.html');
    const opener = page.locator('.cp-gallery-open').first();
    await opener.focus(); await page.keyboard.press('Enter');
    const before = await page.locator('.cp-lightbox-count').innerText();
    assert.equal(await ignoredKey(page, '.cp-lightbox', { key:'End',ctrlKey:true,isComposing:true }), false);
    assert.equal(await page.locator('.cp-lightbox-count').innerText(), before);
    const close = page.locator('.cp-lightbox > button');
    await close.focus(); await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Next screenshot →');
    await page.keyboard.press('Tab');
    assert(await close.evaluate(node => node === document.activeElement));
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await page.locator('.cp-lightbox-count').innerText(), before);
    await page.keyboard.press('Escape');
    assert(await opener.evaluate(node => node === document.activeElement));
    assert(await page.locator('.cp-capture-provenance').first().innerText());
    await assertNamedControls(page);
    checks.push('Gallery native modality, focus wrapping/restoration, image descriptions/provenance and composition-safe navigation');
    const samples = [];
    for (const [route, selector] of [
      ['/#work','#archive .archive-summary,#archive .archive-kind,#timeline .timeline-date,#timeline .timeline-head > p'],
      ['/profile.html','.profile-kicker,.profile-story .impact-source'],
      ['/projects/srmedu.html','.cp-rail,.cp-concept-note,.cp-mini,.cp-bottom-actions .cp-action-primary,.cp-metrics span'],
      ['/projects/kv.html','.cp-rail,.cp-concept-note,.cp-mini,.cp-bottom-actions .cp-action-primary,.cp-metrics span']
    ]) {
      await page.goto('http://127.0.0.1:4173' + route);
      const measured = await textContrast(page, selector);
      assert(measured.length > 0);
      for (const sample of measured) assert(sample.ratio >= 4.5, route + ' ' + JSON.stringify(sample));
      samples.push({route,measured});
    }
    fs.writeFileSync(`${out}/contrast-regression.json`,JSON.stringify(samples,null,2));
    checks.push('Computed solid-background text contrast is at least 4.5:1 for repaired archive, timeline, profile and case labels/actions');
    for (const [route, selector] of [['/#archive','#archiveSearch'],['/projects/srmedu.html','.cp-bottom-actions .cp-action-primary']]) {
      await page.goto('http://127.0.0.1:4173' + route);
      await page.keyboard.press('Tab');
      await page.locator(selector).focus();
      const [focus] = await textContrast(page, selector, 'outlineColor');
      assert(focus.ratio >= 3, JSON.stringify(focus));
    }
    checks.push('Repaired focus indicators contrast at least 3:1 against the sampled light surfaces');
    await page.close();
  } finally { await browser.close(); }

  // Chromium's own tabs.setZoom changes browser zoom, unlike pinch emulation.
  // The temporary extension is a test probe, without runtime packages or network access.
  const extension = fs.mkdtempSync(path.join(os.tmpdir(), 'dk-a11y-zoom-'));
  let context;
  const zoomResults = [];
  try {
    fs.writeFileSync(path.join(extension,'manifest.json'), JSON.stringify({manifest_version:3,name:'Local zoom verification',version:'1.0',permissions:['tabs'],background:{service_worker:'zoom.js'}}));
    fs.writeFileSync(path.join(extension,'zoom.js'), 'chrome.runtime.onInstalled.addListener(() => {});');
    context = await chromium.launchPersistentContext('', { channel:'chromium', headless:true, args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`], viewport:{width:1280,height:900},reducedMotion:'reduce' });
    const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
    const page = await context.newPage();
    for (const route of ['/#work','/profile.html','/projects/srmedu.html','/projects/kv.html']) for (const zoom of [2,4]) {
      await page.goto('http://127.0.0.1:4173' + route);
      await worker.evaluate(async zoom => {
        const [tab] = await chrome.tabs.query({url:'http://127.0.0.1:4173/*'});
        await chrome.tabs.setZoom(tab.id,zoom);
      }, zoom);
      await page.evaluate(() => document.fonts.ready);
      const dimensions = await page.evaluate(() => ({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,dpr:devicePixelRatio}));
      assert.equal(dimensions.width,1280/zoom);
      assert.equal(dimensions.scrollWidth,dimensions.width);
      if (route === '/#work') {
        await page.locator('#searchTrigger').click();
        const bounds = await page.locator('.palette-dialog').boundingBox();
        assert(bounds.y >= 0 && bounds.y + bounds.height <= dimensions.height + 1);
        await page.locator('#paletteInput').fill('');
        await page.keyboard.press('ArrowUp');
        await page.waitForTimeout(100);
        const selected = await page.locator('.palette-result[aria-selected="true"]').boundingBox();
        const results = await page.locator('.palette-results').boundingBox();
        assert(selected.y >= results.y - 1 && selected.y + selected.height <= results.y + results.height + 1);
        await page.keyboard.press('Escape');
        await page.locator('#menuToggle').click();
        await page.locator('.quick-view-mobile').click();
        await page.keyboard.press('Shift+Tab');
        assert(await page.locator('#quickView').evaluate(node => node.contains(document.activeElement)));
        await page.keyboard.press('Escape');
      } else if (route.includes('srmedu')) {
        await page.locator('.cp-gallery-open').first().click();
        await page.keyboard.press('Shift+Tab');
        const target = await page.evaluate(() => { const n=document.activeElement,r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom,inDialog:!!n.closest('dialog[open]')}; });
        assert(target.inDialog && target.top>=0 && target.bottom<=dimensions.height);
        await page.keyboard.press('Escape');
      }
      zoomResults.push({route,zoom,...dimensions});
    }
    checks.push('Actual Chromium 200%/400% browser zoom, 320px reflow, usable search, Quick View and scrollable gallery controls');
  } finally {
    if (context) await context.close();
    fs.rmSync(extension,{recursive:true,force:true});
  }
  // Headless native-zoom screenshots can use an incorrect capture surface.
  // Capture matching CSS viewport sizes separately and label them explicitly.
  const captureBrowser = await chromium.launch();
  try {
    for (const factor of [2,4]) {
      const page = await captureBrowser.newPage({viewport:{width:1280/factor,height:900/factor},reducedMotion:'reduce'});
      await page.goto('http://127.0.0.1:4173/#work');
      await page.locator('#searchTrigger').click();
      await page.screenshot({path:`${out}/search-reflow-${factor*100}percent.png`});
      await page.keyboard.press('Escape');
      await page.locator('#menuToggle').click();
      await page.locator('.quick-view-mobile').click();
      await page.screenshot({path:`${out}/quick-view-reflow-${factor*100}percent.png`});
      await page.close();
    }
  } finally { await captureBrowser.close(); }
  fs.writeFileSync(`${out}/report.json`,JSON.stringify({checks,zoomResults,screenshotMethod:'Separate Chromium captures at equivalent CSS viewport sizes. Native zoom verified through tabs.setZoom, dimensions and keyboard behavior.'},null,2));
  console.log(JSON.stringify({checks},null,2));
})().catch(error => { console.error(error); process.exitCode=1; });
