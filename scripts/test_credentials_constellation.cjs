/* Design references: 33082c7 opposite orbits, 60fff53 six-second steps,
   30d1b7a center emphasis, 908b70c sharp text, 1f99427/39faa5d rounding. */
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const origin = process.env.PORTFOLIO_TEST_ORIGIN || 'http://127.0.0.1:4173';
const checks = [];
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 768, 1024, 1440, 1920]) {
      const page = await browser.newPage({viewport:{width,height:1000}});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => {
        const nativeFrame = window.requestAnimationFrame;
        const nativeCancel = window.cancelAnimationFrame;
        const frames = new Map();
        let nextId = -1;
        window.requestAnimationFrame = callback => {
          if (!new Error().stack.includes('credentials-constellation.js')) return nativeFrame(callback);
          const id = nextId--;
          frames.set(id, callback);
          return id;
        };
        window.cancelAnimationFrame = id => id < 0 ? frames.delete(id) : nativeCancel(id);
        window.credentialClock = {
          pending: () => frames.size,
          step(time) {
            const pending = [...frames.values()];
            frames.clear();
            pending.forEach(callback => callback(time));
          }
        };
      });
      await page.goto(origin + '/#recognition');
      await page.locator('#credentialGrid').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => credentialClock.pending() > 0);
      const controls = page.locator('.recognition-motion-controls button');
      await controls.first().click();
      async function compare(phase) {
        for (const [id, direction] of [['credentialGrid',1],['challengeGrid',-1]]) {
          const actual = await page.locator('#'+id).evaluate(stage => ({
            width:stage.clientWidth,
            cardWidth:stage.firstElementChild.offsetWidth,
            direction:stage.dataset.orbitDirection,
            cards:[...stage.children].map(card => ({
              transform:card.style.getPropertyValue('--recognition-transform'),
              opacity:card.style.getPropertyValue('--recognition-opacity'),
              radius:getComputedStyle(card).borderRadius,
              filter:getComputedStyle(card).filter,
              links:[...card.querySelectorAll('a')].map(link => link.getAttribute('href'))
            }))
          }));
          assert.equal(actual.direction,direction===1?'clockwise':'anticlockwise');
          assert(actual.cards.length > 0);
          const count = actual.cards.length;
          for (const [index, card] of actual.cards.entries()) {
            const offset = ((index+direction*phase+count/2)%count+count)%count-count/2;
            const angle = offset*2*Math.PI/Math.min(count,5);
            const radius = Math.max(12,(actual.width-actual.cardWidth)/2-24);
            const scale = .89+.11*Math.cos(angle)+.20*Math.exp(-8*offset*offset);
            const expected = `translate(${(Math.sin(angle)*radius).toFixed(2)}px,${(-Math.cos(angle)*(actual.width<540?60:100)).toFixed(2)}px) scale(${scale.toFixed(4)})`;
            assert.equal(card.transform.replaceAll('-0.00px','0.00px'),expected.replaceAll('-0.00px','0.00px'),`${width}px ${id} card ${index} phase ${phase}`);
            assert.equal(Number(card.opacity),count>5?Math.max(0,Math.min(1,(2.5-Math.abs(offset))/.35)):1);
            assert.equal(card.radius,'14px');
            assert.equal(card.filter,'none');
            assert(card.links.every(href => href && !href.startsWith('javascript:')));
          }
        }
      }
      await compare(0);
      await controls.first().click();
      await page.evaluate(() => {for(let time=50;time<=6050;time+=50)credentialClock.step(time);});
      await controls.first().click();
      await compare(1);
      await controls.first().click();
      const before = await page.locator('#credentialGrid > article').first().getAttribute('style');
      await page.locator('#credentialGrid > article').first().focus();
      await page.evaluate(() => credentialClock.step(6100));
      assert.equal(await page.locator('#credentialGrid > article').first().getAttribute('style'),before);
      await controls.nth(1).click();
      assert.equal(await page.locator('.is-recognition-orbit').count(),0);
      assert(await controls.first().isDisabled());
      for(const card of await page.locator('#credentialGrid > article, #challengeGrid > article').all()) assert(await card.isVisible());
      await controls.nth(1).click();
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(() => !document.querySelector('.is-recognition-orbit'));
      assert.equal(await page.locator('.is-recognition-orbit').count(),0);
      assert.deepEqual(errors,[]);
      checks.push(`${width}px independent transforms, opposite directions, six-second clock, zoom, rounding, focus pause, List View and reduced motion`);
      await page.close();
    }
  } finally {await browser.close();}
  fs.mkdirSync('test-results/reconciliation',{recursive:true});
  fs.writeFileSync('test-results/reconciliation/credentials.json',JSON.stringify({checks},null,2)+'\n');
  console.log(checks.join('\n'));
})().catch(error => {console.error(error);process.exitCode=1;});
