'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium, webkit } = require('playwright');

const origin = process.env.QUICK_VIEW_URL || 'http://127.0.0.1:4173/';
const output = path.resolve(__dirname, '../test-results/quick-view-v82');
fs.mkdirSync(output, { recursive: true });

const context = vm.createContext({ window: {} });
for (const file of ['projects.js', 'content-extra.js']) {
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../site', file), 'utf8'), context);
}
const canonical = context.window.PORTFOLIO;
const expectedCounts = {
  projects: canonical.projects.length + canonical.archive.length,
  credentials: canonical.credentials.length,
  hackathons: canonical.hackathons.length,
  research: canonical.research.length
};

const widths = [
  [320, 568],
  [360, 640],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080]
];

function parseRgb(color) {
  const m = color.match(/[\d.]+/g);
  return m ? m.slice(0, 4).map(Number) : [0, 0, 0, 1];
}
function luminance([r, g, b]) {
  return [r, g, b]
    .map(v => v / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
}
function contrastRatio(fg, bg) {
  const a = luminance(fg);
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function openQuickView(page, width) {
  if (width <= 760) {
    await page.locator('#menuToggle').click();
    await page.locator('#mobileMenu [data-quick-view]').click();
  } else {
    await page.locator('#quickViewTrigger').click();
  }
  await page.waitForFunction(() => document.getElementById('quickView')?.open);
}

async function runEngineSuite(engineName, browserType) {
  const browser = await browserType.launch();
  const checks = [];
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', error => {
      if (!error.message.includes('ViewTransition')) errors.push(`${engineName}: ${error.message}`);
    });
    await page.route('**/*', route =>
      route.request().url().startsWith(new URL(origin).origin) ? route.continue() : route.abort()
    );
    await page.goto(new URL('#work', origin).href, { waitUntil: 'load' });
    await page.waitForFunction(() => document.documentElement.classList.contains('content-enhanced'));

    // 1. Navigation highlight & header layout across all 8 widths
    for (const [width, height] of widths) {
      await page.mouse.move(0, 0);
      await page.setViewportSize({ width, height });
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.activeElement?.blur?.());
      await page.waitForFunction(() => getComputedStyle(document.getElementById('quickViewTrigger')).backgroundColor === 'rgb(226, 194, 156)', { timeout: 1500 });
      const headerAudit = await page.evaluate(() => {
        const header = document.getElementById('siteHeader');
        const trigger = document.getElementById('quickViewTrigger');
        const desktopVisible = getComputedStyle(trigger).display !== 'none';
        const items = [...header.querySelectorAll('.logo-mark, .nav-links a, .nav-actions > button, .nav-actions > a')]
          .filter(el => getComputedStyle(el).display !== 'none');
        const rects = items.map(el => ({
          id: el.id || el.className,
          rect: el.getBoundingClientRect().toJSON()
        }));
        let overlap = false;
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i].rect;
            const b = rects[j].rect;
            if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) {
              overlap = `${rects[i].id} overlaps ${rects[j].id}`;
            }
          }
        }
        const style = getComputedStyle(trigger);
        const afterStyle = getComputedStyle(trigger, '::after');
        const icon = trigger.querySelector('svg');
        return {
          docOverflow: document.documentElement.scrollWidth > window.innerWidth,
          headerOverflow: header.scrollWidth > header.clientWidth,
          headerHeight: header.getBoundingClientRect().height,
          overlap,
          desktopVisible,
          text: trigger.textContent.replace(/\s+/g, ' ').trim(),
          hasIcon: Boolean(icon),
          bg: style.backgroundColor,
          color: style.color,
          radius: parseFloat(style.borderRadius),
          height: trigger.getBoundingClientRect().height,
          afterContent: afterStyle.content,
          afterHeight: parseFloat(afterStyle.height) || 0
        };
      });
      assert.equal(headerAudit.docOverflow, false, `${engineName} ${width}px doc overflow`);
      assert.equal(headerAudit.headerOverflow, false, `${engineName} ${width}px header overflow`);
      assert.equal(headerAudit.overlap, false, `${engineName} ${width}px header overlap: ${headerAudit.overlap}`);
      assert(headerAudit.headerHeight <= 92, `${engineName} ${width}px header wrapped: ${headerAudit.headerHeight}`);

      if (width > 760) {
        assert.equal(headerAudit.desktopVisible, true, `${engineName} ${width}px trigger visible`);
        assert.equal(headerAudit.text, 'Quick View');
        assert.equal(headerAudit.hasIcon, true, `${engineName} ${width}px trigger icon`);
        assert.equal(headerAudit.bg, 'rgb(226, 194, 156)', `${engineName} trigger bg`);
        assert.equal(headerAudit.color, 'rgb(34, 40, 35)', `${engineName} trigger ink`);
        assert(headerAudit.radius >= 6 && headerAudit.radius <= 8, `${engineName} trigger radius ${headerAudit.radius}`);
        assert(headerAudit.height >= 44, `${engineName} trigger height ${headerAudit.height}`);
        assert(headerAudit.afterContent === 'none' || headerAudit.afterHeight === 0, `${engineName} old underline removed`);

        await page.locator('#quickViewTrigger').hover();
        await page.waitForFunction(() => getComputedStyle(document.getElementById('quickViewTrigger')).backgroundColor === 'rgb(240, 215, 184)', { timeout: 1500 });
        const hoverBg = await page.locator('#quickViewTrigger').evaluate(el => getComputedStyle(el).backgroundColor);
        assert.equal(hoverBg, 'rgb(240, 215, 184)', `${engineName} hover bg`);
        await page.mouse.move(0, 0);

        await page.locator('#quickViewTrigger').focus();
        const focusStyle = await page.locator('#quickViewTrigger').evaluate(el => ({
          visible: el.matches(':focus-visible'),
          outlineColor: getComputedStyle(el).outlineColor,
          outlineStyle: getComputedStyle(el).outlineStyle
        }));
        if (focusStyle.visible) {
          assert.equal(focusStyle.outlineColor, 'rgb(245, 240, 230)');
          assert.notEqual(focusStyle.outlineStyle, 'none');
        }
      } else {
        await page.locator('#menuToggle').click();
        const mobileBtn = page.locator('#mobileMenu .quick-view-mobile');
        assert.equal(await mobileBtn.isVisible(), true);
        const mob = await mobileBtn.evaluate(el => {
          const s = getComputedStyle(el);
          return {
            text: el.textContent.replace(/\s+/g, ' ').trim(),
            hasIcon: Boolean(el.querySelector('svg')),
            bg: s.backgroundColor,
            color: s.color,
            radius: parseFloat(s.borderRadius),
            height: el.getBoundingClientRect().height
          };
        });
        assert.equal(mob.text, 'Quick View');
        assert.equal(mob.hasIcon, true);
        assert.equal(mob.bg, 'rgb(226, 194, 156)');
        assert.equal(mob.color, 'rgb(34, 40, 35)');
        assert(mob.radius >= 6 && mob.radius <= 8);
        assert(mob.height >= 44);
        await page.keyboard.press('Escape');
      }

      // Open Quick View and check drawer geometry and horizontal overflow at each width
      await openQuickView(page, width);
      await page.waitForTimeout(250);
      const drawerGeo = await page.locator('.quick-view-scroll').evaluate(el => ({
        overflow: el.scrollWidth > el.clientWidth + 1,
        closeBottom: document.getElementById('quickViewClose').getBoundingClientRect().bottom,
        viewportHeight: window.innerHeight
      }));
      assert.equal(drawerGeo.overflow, false, `${engineName} ${width}px drawer overflow`);
      assert(drawerGeo.closeBottom <= drawerGeo.viewportHeight, `${engineName} ${width}px close clipped`);
      if (engineName === 'chromium' && [1440, 1280, 1024, 768, 390, 360, 320].includes(width)) {
        await page.screenshot({ path: path.join(output, `qv-${width}x${height}.png`) });
      }
      await page.locator('#quickViewClose').click();
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        width <= 760 ? 'menuToggle' : 'quickViewTrigger',
        `${engineName} ${width}px focus restoration`
      );
    }
    checks.push(`${engineName}: 8-viewport header highlight, mobile nav prominence, zero overlap/overflow, open/close & focus restoration`);

    // 2. Desktop full content, counts, expandable sections, filters, evidence & contrast
    await page.setViewportSize({ width: 1440, height: 900 });
    await openQuickView(page, 1440);
    await page.waitForTimeout(200);

    // Verify dynamic Portfolio at a Glance counts
    const glanceCounts = await page.evaluate(() => ({
      projects: Number(document.querySelector('[data-qv-count="projects"]')?.textContent.trim()),
      credentials: Number(document.querySelector('[data-qv-count="credentials"]')?.textContent.trim()),
      hackathons: Number(document.querySelector('[data-qv-count="hackathons"]')?.textContent.trim()),
      research: Number(document.querySelector('[data-qv-count="research"]')?.textContent.trim())
    }));
    assert.deepEqual(glanceCounts, expectedCounts, `${engineName} glance counts mismatch`);

    // Verify all immediate professional actions exist and resolve
    assert.equal(await page.locator('#quickView [data-resume-preview]').isVisible(), true);
    assert.equal(await page.locator('#quickView [data-resume-download]').isVisible(), true);
    assert.equal(await page.locator('#quickViewEmail').isVisible(), true);
    assert.equal(await page.locator('#quickView .quick-view-profile[href="profile.html"]').isVisible(), true);
    assert.equal(await page.locator('#quickViewProjects .quick-view-project').count(), 3);

    // Verify all expandable sections open/close and cover every canonical record
    const directory = page.locator('#qvSectionDirectory');
    assert.equal(await directory.evaluate(el => el.open), false, 'Detailed sections collapsed by default');
    await directory.locator('summary').click();
    assert.equal(await directory.evaluate(el => el.open), true);
    assert.equal(await directory.locator('.qv-dir-item').count(), expectedCounts.projects);

    for (const project of [...canonical.projects, ...canonical.archive]) {
      const item = directory.locator(`.qv-dir-item[data-qv-project="${project.id}"]`);
      assert.equal(await item.count(), 1, `Missing project ${project.id} in directory`);
      const text = await item.innerText();
      assert(text.includes(project.status), `Missing status for ${project.id}`);
      if (!project.link && !project.live && !project.source) {
        assert.equal(await item.locator('a[target="_blank"]').count(), 0, `${project.id} must not invent external links`);
      }
    }

    // Lightweight directory filter test
    await directory.locator('[data-qv-filter="research"]').click();
    assert.equal(await directory.locator('.qv-dir-item:visible').count(), 2); // kv + regula
    await directory.locator('[data-qv-filter="all"]').click();
    assert.equal(await directory.locator('.qv-dir-item:visible').count(), expectedCounts.projects);

    // Skills
    const skills = page.locator('#qvSectionSkills');
    await skills.locator('summary').click();
    assert.equal(await skills.evaluate(el => el.open), true);
    assert(await skills.locator('.qv-skill-group').count() >= canonical.capabilities.length);
    assert((await skills.locator('.qv-skill-evidence a').count()) > 0, 'Skills linked to project evidence');
    assert.equal((await skills.innerText()).includes('%'), false, 'No invented proficiency percentages');

    // Credentials
    const creds = page.locator('#qvSectionCredentials');
    await creds.locator('summary').click();
    assert.equal(await creds.locator('.qv-record-card').count(), expectedCounts.credentials);
    for (const cred of canonical.credentials) {
      assert((await creds.innerText()).includes(cred.name), `Missing credential ${cred.name}`);
      assert((await creds.innerText()).includes(cred.date), `Missing credential date ${cred.date}`);
    }

    // Hackathons & Challenges
    const hackathons = page.locator('#qvSectionHackathons');
    await hackathons.locator('summary').click();
    assert.equal(await hackathons.locator('.qv-record-card').count(), expectedCounts.hackathons);
    const hackText = await hackathons.innerText();
    assert.equal(/\bwinner\b|\bwon\b|\b1st\b/i.test(hackText), false, 'Never misrepresent participation as winning');
    for (const h of canonical.hackathons) assert(hackText.includes(h.name));

    // Research & Writing
    const research = page.locator('#qvSectionResearch');
    await research.locator('summary').click();
    assert.equal(await research.locator('.qv-record-card').count(), expectedCounts.research);
    assert((await research.innerText()).toLowerCase().includes('not presented as peer-reviewed'));

    // Education & Experience
    const background = page.locator('#qvSectionBackground');
    await background.locator('summary').click();
    const bgText = await background.innerText();
    assert(bgText.includes('SRM Institute of Science and Technology'));
    assert(bgText.includes('2025 — 2029'));
    assert(bgText.includes('Chennai, India'));

    // Coding & Professional Profiles (bottom)
    const profiles = page.locator('#quickViewProfiles');
    for (const label of ['GitHub', 'LinkedIn', 'LeetCode', 'HackerRank', 'Engineering profile', 'Email', 'Résumé']) {
      assert(await profiles.locator(`a, button`).filter({ hasText: label }).count() >= 1, `Missing profile ${label}`);
    }

    // Verify all local links inside Quick View return HTTP 200
    for (const link of await page.locator('#quickView a[href]').all()) {
      const href = await link.getAttribute('href');
      if (!href.startsWith('https:') && !href.startsWith('mailto:') && !href.startsWith('#')) {
        const res = await page.request.get(new URL(href, origin).href);
        assert.equal(res.status(), 200, `Broken Quick View link ${href}`);
      }
    }

    // Verify WCAG AA contrast on dark header, dark featured cards, and ivory sections
    const contrastSamples = await page.evaluate(() => {
      const pick = sel => [...document.querySelectorAll(sel)].filter(el => el.checkVisibility()).slice(0, 6);
      const getBg = el => {
        for (let p = el; p; p = p.parentElement) {
          const bg = getComputedStyle(p).backgroundColor;
          const m = bg.match(/[\d.]+/g);
          if (m && (m.length < 4 || Number(m[3]) >= 0.95)) return bg;
        }
        return 'rgb(34, 40, 35)';
      };
      return [
        ...pick('#quickViewSummary, .quick-view-focus, .qv-glance-grid dt, .qv-glance-grid dd, .qv-btn-primary, .qv-btn-ghost'),
        ...pick('.quick-view-project h4 a, .quick-view-project p, .quick-view-case'),
        ...pick('.qv-section-kicker, .qv-disclosure summary, .qv-dir-item h4 a, .qv-record-card h4, .qv-record-card p')
      ].map(el => ({
        text: el.textContent.trim().slice(0, 40),
        color: getComputedStyle(el).color,
        bg: getBg(el),
        fontSize: parseFloat(getComputedStyle(el).fontSize)
      }));
    });
    for (const s of contrastSamples) {
      const ratio = contrastRatio(parseRgb(s.color), parseRgb(s.bg));
      const min = s.fontSize >= 24 ? 3 : 4.5;
      assert(ratio >= min, `${engineName} contrast ${ratio.toFixed(2)} < ${min} for "${s.text}" (${s.color} on ${s.bg})`);
    }

    if (engineName === 'chromium') {
      await page.screenshot({ path: path.join(output, 'qv-desktop-expanded.png') });
      await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
      const axe = await page.evaluate(() =>
        axe.run(document.getElementById('quickView'), {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }
        })
      );
      assert.deepEqual(axe.violations, [], `Axe violations in Quick View: ${JSON.stringify(axe.violations)}`);
    }

    // Résumé preview dialog inside Quick View
    await page.locator('#quickView [data-resume-preview]').click();
    assert.equal(await page.locator('dialog[open]').count(), 2);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('#quickView [data-resume-preview]'));
    assert.equal(await page.locator('#quickView').evaluate(el => el.open), true);

    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#quickView').evaluate(el => el.open), false);
    checks.push(`${engineName}: canonical records, dynamic counts, expandable sections, filters, links, WCAG AA contrast, axe & résumé dialog`);

    // 3. Homepage integration: Living Constellation + View all records shortcut
    await page.goto(new URL('#recognition', origin).href, { waitUntil: 'load' });
    await page.locator('#recognition').scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    const shortcut = page.locator('#recognitionRecordsShortcut');
    assert.equal(await shortcut.isVisible(), true);
    assert.equal(await page.locator('#credentialGrid').getAttribute('data-orbit-direction'), 'clockwise');
    assert.equal(await page.locator('#challengeGrid').getAttribute('data-orbit-direction'), 'anticlockwise');
    assert.equal(await page.locator('#credentialGrid > article').first().evaluate(el => getComputedStyle(el).borderRadius), '14px');
    await shortcut.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('quickView')?.open);
    assert.equal(await page.locator('#qvSectionCredentials').evaluate(el => el.open), true);
    assert.equal(await page.locator('#qvSectionHackathons').evaluate(el => el.open), true);
    assert.equal(await page.locator('#qvSectionResearch').evaluate(el => el.open), true);
    assert.equal(
      await page.evaluate(() => document.getElementById('quickView').contains(document.activeElement)),
      true
    );
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'recognitionRecordsShortcut');
    checks.push(`${engineName}: Living Constellation preserved & View all records shortcut opens, expands, focuses, and restores focus`);

    // 4. Mobile touch scroll & reduced motion & no-JS / fallback
    await page.close();
    const mobilePage = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: 'reduce'
    });
    mobilePage.on('pageerror', e => errors.push(`${engineName} mobile: ${e.message}`));
    await mobilePage.route('**/*', route =>
      route.request().url().startsWith(new URL(origin).origin) ? route.continue() : route.abort()
    );
    await mobilePage.goto(new URL('#work', origin).href, { waitUntil: 'load' });
    await openQuickView(mobilePage, 390);
    assert.equal(await mobilePage.locator('.quick-view-shell').evaluate(el => getComputedStyle(el).animationName), 'none');
    await mobilePage.locator('#qvSectionDirectory summary').click();
    await mobilePage.locator('#quickViewProfiles').scrollIntoViewIfNeeded();
    const scrollPos = await mobilePage.locator('.quick-view-scroll').evaluate(el => el.scrollTop);
    assert(scrollPos > 0, `${engineName} mobile quick view did not scroll`);
    if (engineName === 'chromium') {
      await mobilePage.screenshot({ path: path.join(output, 'qv-mobile-390.png') });
    }
    await mobilePage.locator('#quickViewClose').click();
    assert.equal(await mobilePage.evaluate(() => document.activeElement.id), 'menuToggle');
    await mobilePage.close();

    // Dynamic scalability fixture check
    const scaled = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await scaled.route('**/content-extra.js?*', async route => {
      const response = await route.fetch();
      let body = await response.text();
      body += `\n;window.PORTFOLIO.credentials.push({issuer:'Test Issuer',name:'Future Scalable Credential',date:'Dec 2026',url:'https://example.com',code:'TST / 04'});window.PORTFOLIO.research.push({name:'Future Research Note',detail:'Scalability fixture',url:null});`;
      await route.fulfill({ response, body });
    });
    await scaled.goto(new URL('#work', origin).href, { waitUntil: 'load' });
    await openQuickView(scaled, 1280);
    assert.equal(
      Number(await scaled.locator('[data-qv-count="credentials"]').innerText()),
      expectedCounts.credentials + 1
    );
    assert.equal(
      Number(await scaled.locator('[data-qv-count="research"]').innerText()),
      expectedCounts.research + 1
    );
    await scaled.locator('#qvSectionCredentials summary').click();
    assert((await scaled.locator('#qvSectionCredentials').innerText()).includes('Future Scalable Credential'));
    await scaled.close();

    // No-JS & init-failure static alternatives
    for (const mode of ['no-js', 'main-failed']) {
      for (const width of [1440, 390]) {
        const fallback = await browser.newPage({
          viewport: { width, height: 844 },
          javaScriptEnabled: mode !== 'no-js'
        });
        if (mode === 'main-failed') await fallback.route('**/main.js?*', r => r.abort());
        await fallback.goto(origin, { waitUntil: 'load' });
        assert.equal(await fallback.locator('.content-fallback-links a[href="profile.html"]').isVisible(), true, `${mode} ${width}px fallback profile link`);
        if (width > 760) {
          assert.equal(await fallback.locator('.quick-view-fallback-link[href="profile.html"]').isVisible(), true, `${mode} ${width}px header fallback link`);
        }
        assert.equal(await fallback.locator('#quickViewTrigger').isVisible(), false, `${mode} ${width}px hides non-working JS trigger`);
        assert.equal(await fallback.locator('#recognitionRecordsShortcut').isVisible(), false, `${mode} ${width}px hides non-working shortcut`);
        await fallback.close();
      }
    }
    checks.push(`${engineName}: mobile scrolling, reduced motion, dynamic scalability and no-JS/init-failure alternatives`);
  } finally {
    await browser.close();
  }
  assert.deepEqual(errors, [], `${engineName} page errors: ${errors.join('; ')}`);
  return checks;
}

(async () => {
  const results = {};
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    results[name] = await runEngineSuite(name, type);
    console.log(`=== ${name.toUpperCase()} PASSED (${results[name].length} groups) ===`);
  }
  fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify({ origin, results }, null, 2));
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
