'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const origin = (process.env.PORTFOLIO_TEST_ORIGIN || 'https://dharaksh-kataria-site.vercel.app').replace(/\/$/, '');
const outDir = path.resolve(__dirname, process.env.BENCH_OUT || '../test-results/v84-baseline');
const runs = Number(process.env.BENCH_RUNS || 3);
fs.mkdirSync(outDir, { recursive: true });

function median(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Number(((s[m - 1] + s[m]) / 2).toFixed(2));
}

async function measurePageLoad(browser, url, opts) {
  const { width, height, hasTouch = false, mobile = false, throttle = false, warmContext = null } = opts;
  const ownContext = !warmContext;
  const context = warmContext || await browser.newContext({ viewport: { width, height }, hasTouch, isMobile: mobile });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Network.enable');
  if (throttle) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: Math.round((1.6 * 1024 * 1024) / 8),
      uploadThroughput: Math.round((750 * 1024) / 8)
    });
  }

  const reqs = new Map();
  cdp.on('Network.requestWillBeSent', e => {
    reqs.set(e.requestId, { url: e.request.url, type: e.type || 'Other', encoded: 0, decoded: 0, status: 0, fromDiskCache: false, cacheControl: '' });
  });
  cdp.on('Network.responseReceived', e => {
    const rec = reqs.get(e.requestId);
    if (!rec) return;
    rec.type = e.type || rec.type;
    rec.status = e.response.status;
    rec.fromDiskCache = !!e.response.fromDiskCache;
    rec.protocol = e.response.protocol;
    const hdrs = {};
    for (const [k, v] of Object.entries(e.response.headers || {})) hdrs[k.toLowerCase()] = v;
    rec.cacheControl = hdrs['cache-control'] || '';
  });
  cdp.on('Network.loadingFinished', e => {
    const rec = reqs.get(e.requestId);
    if (rec) rec.encoded = e.encodedDataLength || 0;
  });

  await page.addInitScript(() => {
    window.__v84 = { lcp: null, cls: 0, fcp: null, longTasks: [], rafCount: 0, rafLong: 0, rafLast: 0 };
    try {
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          window.__v84.lcp = {
            startTime: e.startTime,
            renderTime: e.renderTime,
            loadTime: e.loadTime,
            size: e.size,
            element: e.element ? `${e.element.tagName}${e.element.id ? '#' + e.element.id : ''}.${String(e.element.className).trim().split(/\s+/).slice(0, 2).join('.')}` : '',
            url: e.url || ''
          };
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.__v84.cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) if (e.name === 'first-contentful-paint') window.__v84.fcp = e.startTime;
      }).observe({ type: 'paint', buffered: true });
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) window.__v84.longTasks.push({ start: e.startTime, duration: e.duration });
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  });

  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1600);

  const webVitals = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource').map(r => ({
      name: r.name,
      initiator: r.initiatorType,
      duration: Number(r.duration.toFixed(1)),
      transferSize: r.transferSize,
      encodedBodySize: r.encodedBodySize,
      decodedBodySize: r.decodedBodySize,
      blocking: r.renderBlockingStatus || 'n/a'
    }));
    const fcp = window.__v84.fcp || 0;
    const loadPlus = (nav ? nav.loadEventEnd : 3000) + 1500;
    const tbt = window.__v84.longTasks
      .filter(t => t.start + t.duration > fcp && t.start < loadPlus)
      .reduce((sum, t) => sum + Math.max(0, t.duration - 50), 0);
    return {
      ttfb: nav ? Number(nav.responseStart.toFixed(1)) : 0,
      domInteractive: nav ? Number(nav.domInteractive.toFixed(1)) : 0,
      dcl: nav ? Number(nav.domContentLoadedEventEnd.toFixed(1)) : 0,
      load: nav ? Number(nav.loadEventEnd.toFixed(1)) : 0,
      fcp: Number(fcp.toFixed(1)),
      lcp: window.__v84.lcp ? { ...window.__v84.lcp, startTime: Number(window.__v84.lcp.startTime.toFixed(1)) } : null,
      cls: Number(window.__v84.cls.toFixed(4)),
      tbt: Number(tbt.toFixed(1)),
      longTaskCount: window.__v84.longTasks.length,
      maxLongTask: Number(Math.max(0, ...window.__v84.longTasks.map(t => t.duration)).toFixed(1)),
      fontsCount: document.fonts.size,
      domNodes: document.querySelectorAll('*').length,
      resources
    };
  });

  const cdpMetricsRaw = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(cdpMetricsRaw.metrics.map(x => [x.name, x.value]));

  const netList = [...reqs.values()];
  const byType = {};
  for (const r of netList) {
    byType[r.type] ||= { count: 0, encodedBytes: 0, cached: 0 };
    byType[r.type].count++;
    byType[r.type].encodedBytes += r.encoded;
    if (r.fromDiskCache) byType[r.type].cached++;
  }
  const topHeavy = [...netList].sort((a, b) => b.encoded - a.encoded).slice(0, 12).map(r => ({
    url: r.url.replace(origin, ''),
    type: r.type,
    encodedKB: Number((r.encoded / 1024).toFixed(1)),
    cacheControl: r.cacheControl,
    cached: r.fromDiskCache
  }));

  if (ownContext) await context.close();
  else await page.close();

  return {
    webVitals,
    cdp: {
      scriptMs: Number(((m.ScriptDuration || 0) * 1000).toFixed(1)),
      layoutMs: Number(((m.LayoutDuration || 0) * 1000).toFixed(1)),
      recalcStyleMs: Number(((m.RecalcStyleDuration || 0) * 1000).toFixed(1)),
      taskMs: Number(((m.TaskDuration || 0) * 1000).toFixed(1)),
      layoutCount: m.LayoutCount || 0,
      recalcCount: m.RecalcStyleCount || 0,
      jsHeapUsedMB: Number(((m.JSHeapUsedSize || 0) / 1048576).toFixed(2)),
      nodes: m.Nodes || 0
    },
    network: {
      totalRequests: netList.length,
      totalEncodedKB: Number((netList.reduce((s, r) => s + r.encoded, 0) / 1024).toFixed(1)),
      byType,
      topHeavy
    }
  };
}

async function measureRuntimeAndInteractions(browser, url, isHomepage) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);

  // Measure idle ScriptDuration / TaskDuration at hero (#top) for 2s
  async function sampleWindow(ms) {
    const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
    await page.evaluate(() => {
      window.__rafSamples = [];
      let prev = performance.now();
      window.__rafStop = false;
      function tick(now) {
        window.__rafSamples.push(now - prev);
        prev = now;
        if (!window.__rafStop) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    await page.waitForTimeout(ms);
    const raf = await page.evaluate(() => {
      window.__rafStop = true;
      const s = window.__rafSamples.slice(1);
      const sorted = [...s].sort((a, b) => a - b);
      const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 0;
      const slowFrames = s.filter(x => x > 22).length;
      return { frames: s.length, p95ms: Number(p95.toFixed(1)), slowFrames };
    });
    const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
    return {
      scriptMs: Number((((m1.ScriptDuration || 0) - (m0.ScriptDuration || 0)) * 1000).toFixed(1)),
      taskMs: Number((((m1.TaskDuration || 0) - (m0.TaskDuration || 0)) * 1000).toFixed(1)),
      layoutCount: (m1.LayoutCount || 0) - (m0.LayoutCount || 0),
      jsHeapMB: Number(((m1.JSHeapUsedSize || 0) / 1048576).toFixed(2)),
      raf
    };
  }

  async function measureClickLatency(selector) {
    const t = await page.evaluate(sel => {
      return new Promise(resolve => {
        const el = document.querySelector(sel);
        if (!el) { resolve(null); return; }
        el.scrollIntoView({ behavior: 'instant', block: 'center' });
        const start = performance.now();
        requestAnimationFrame(() => requestAnimationFrame(() => {
          // baseline settle
        }));
        const clickStart = performance.now();
        el.click();
        requestAnimationFrame(() => resolve(Number((performance.now() - clickStart).toFixed(2))));
      });
    }, selector);
    return t;
  }

  const heroIdle = await sampleWindow(2000);
  const interactions = {};
  let sectionIdle = {};
  let memoryAfterLoop = {};

  if (isHomepage) {
    await page.evaluate(() => document.getElementById('work').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(400);
    sectionIdle.workOffscreenAll = await sampleWindow(2000);

    await page.evaluate(() => document.getElementById('universe').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(400);
    sectionIdle.universeActive3D = await sampleWindow(2000);

    await page.evaluate(() => document.getElementById('about').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(400);
    sectionIdle.aboutCalm = await sampleWindow(2000);

    interactions.workFilterClickMs = await measureClickLatency('#work .filter-button:nth-child(2)');
    interactions.quickViewOpenMs = await measureClickLatency('.site-header .quick-view-trigger');
    await page.waitForTimeout(150);
    interactions.quickViewCloseMs = await measureClickLatency('#quickViewClose');
    interactions.proofTabClickMs = await measureClickLatency('#proofTabMatch');
    interactions.worldSectorClickMs = await measureClickLatency('.world-sector:nth-child(2)');

    const heapBefore = (await cdp.send('Performance.getMetrics')).metrics.find(x => x.name === 'JSHeapUsedSize').value;
    for (let i = 0; i < 6; i++) {
      await page.click('.site-header .quick-view-trigger');
      await page.click('#quickViewClose');
      await page.click('#proofTabMatch');
      await page.click('#proofTabKv');
      await page.click('#proofTabStudy');
    }
    const heapAfter = (await cdp.send('Performance.getMetrics')).metrics.find(x => x.name === 'JSHeapUsedSize').value;
    memoryAfterLoop = {
      heapBeforeMB: Number((heapBefore / 1048576).toFixed(2)),
      heapAfterMB: Number((heapAfter / 1048576).toFixed(2)),
      deltaMB: Number(((heapAfter - heapBefore) / 1048576).toFixed(2))
    };
  } else {
    interactions.hotspotToggleMs = await measureClickLatency('.cp-hotspot-toggle');
    interactions.pause3DMs = await measureClickLatency('#cpPauseArt');
    sectionIdle.caseHero = heroIdle;
  }

  await ctx.close();
  return { heroIdle, sectionIdle, interactions, memoryAfterLoop };
}

async function runSuite() {
  const browser = await chromium.launch();
  const scenarios = [
    { name: 'home_desktop_1440', url: `${origin}/`, width: 1440, height: 900, hasTouch: false, mobile: false, throttle: false },
    { name: 'home_mobile_390', url: `${origin}/`, width: 390, height: 844, hasTouch: true, mobile: true, throttle: false },
    { name: 'home_mobile_throttled', url: `${origin}/`, width: 390, height: 844, hasTouch: true, mobile: true, throttle: true },
    { name: 'case_desktop_1440', url: `${origin}/projects/srmedu.html`, width: 1440, height: 900, hasTouch: false, mobile: false, throttle: false },
    { name: 'case_mobile_390', url: `${origin}/projects/srmedu.html`, width: 390, height: 844, hasTouch: true, mobile: true, throttle: false }
  ];

  const report = {
    measuredAt: new Date().toISOString(),
    origin,
    note: 'Laboratory measurements only (Playwright Chromium CDP). Field INP and real-user CrUX metrics are not available.',
    coldRuns: {},
    warmCacheRun: {},
    runtimeAndInteractions: {},
    webkitCheck: {}
  };

  for (const s of scenarios) {
    const samples = [];
    for (let i = 0; i < runs; i++) samples.push(await measurePageLoad(browser, s.url, s));
    report.coldRuns[s.name] = {
      runs: samples.length,
      medians: {
        lcpMs: median(samples.map(x => x.webVitals.lcp?.startTime || 0)),
        lcpElement: samples[0].webVitals.lcp?.element || '',
        fcpMs: median(samples.map(x => x.webVitals.fcp)),
        cls: median(samples.map(x => x.webVitals.cls)),
        tbtMs: median(samples.map(x => x.webVitals.tbt)),
        ttfbMs: median(samples.map(x => x.webVitals.ttfb)),
        dclMs: median(samples.map(x => x.webVitals.dcl)),
        loadMs: median(samples.map(x => x.webVitals.load)),
        scriptMs: median(samples.map(x => x.cdp.scriptMs)),
        layoutMs: median(samples.map(x => x.cdp.layoutMs)),
        recalcStyleMs: median(samples.map(x => x.cdp.recalcStyleMs)),
        layoutCount: median(samples.map(x => x.cdp.layoutCount)),
        jsHeapMB: median(samples.map(x => x.cdp.jsHeapUsedMB)),
        nodes: median(samples.map(x => x.cdp.nodes)),
        totalRequests: samples[0].network.totalRequests,
        totalEncodedKB: median(samples.map(x => x.network.totalEncodedKB)),
        byType: samples[0].network.byType
      },
      topHeavy: samples[0].network.topHeavy,
      rawRuns: samples.map(x => ({
        lcp: x.webVitals.lcp?.startTime,
        fcp: x.webVitals.fcp,
        cls: x.webVitals.cls,
        tbt: x.webVitals.tbt,
        load: x.webVitals.load,
        requests: x.network.totalRequests,
        kb: x.network.totalEncodedKB
      }))
    };
  }

  // Warm cache check for homepage
  const warmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await measurePageLoad(browser, `${origin}/`, { width: 1440, height: 900, warmContext: warmCtx });
  report.warmCacheRun.home_desktop_1440 = await measurePageLoad(browser, `${origin}/`, { width: 1440, height: 900, warmContext: warmCtx });
  await warmCtx.close();

  report.runtimeAndInteractions.home = await measureRuntimeAndInteractions(browser, `${origin}/`, true);
  report.runtimeAndInteractions.case_srmedu = await measureRuntimeAndInteractions(browser, `${origin}/projects/srmedu.html`, false);
  await browser.close();

  // Quick WebKit sanity load check
  const wb = await webkit.launch();
  for (const [label, w, h, hasTouch] of [['desktop', 1440, 900, false], ['mobile', 390, 844, true]]) {
    const page = await wb.newPage({ viewport: { width: w, height: h }, hasTouch });
    await page.goto(`${origin}/`, { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    report.webkitCheck[label] = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      return {
        dclMs: nav ? Number(nav.domContentLoadedEventEnd.toFixed(1)) : 0,
        loadMs: nav ? Number(nav.loadEventEnd.toFixed(1)) : 0,
        resources: performance.getEntriesByType('resource').length
      };
    });
    await page.close();
  }
  await wb.close();

  const outFile = path.join(outDir, 'report.json');
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
  console.log('Saved V8.4 report ->', outFile);
  console.log('\n=== SUMMARY (' + origin + ') ===');
  for (const [k, v] of Object.entries(report.coldRuns)) {
    console.log(k, JSON.stringify({
      lcp: v.medians.lcpMs, fcp: v.medians.fcpMs, cls: v.medians.cls, tbt: v.medians.tbtMs,
      load: v.medians.loadMs, scriptMs: v.medians.scriptMs, heapMB: v.medians.jsHeapMB,
      reqs: v.medians.totalRequests, kb: v.medians.totalEncodedKB, lcpEl: v.medians.lcpElement
    }));
  }
  console.log('WARM_CACHE home_desktop cachedReqs:',
    Object.values(report.warmCacheRun.home_desktop_1440.network.byType).reduce((s, t) => s + t.cached, 0),
    '/', report.warmCacheRun.home_desktop_1440.network.totalRequests,
    'encodedKB:', report.warmCacheRun.home_desktop_1440.network.totalEncodedKB);
  console.log('RUNTIME home:', JSON.stringify(report.runtimeAndInteractions.home));
  console.log('RUNTIME case:', JSON.stringify(report.runtimeAndInteractions.case_srmedu));
  console.log('WEBKIT:', JSON.stringify(report.webkitCheck));
}

runSuite().catch(e => { console.error(e); process.exit(1); });
