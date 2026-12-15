/**
 * product-recommendations-a11y.cjs — PRD-17d AC-T02-A1 (dung lai T03-04/T07): chen tay phan hoi Section Rendering
 * (chua co JS) roi axe gioi han tung #ProductRecommendations-*, heading/landmark, scrollWidth.
 *
 * Chay tu thu muc tools/ (CHI Chromium):
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-recommendations-a11y.cjs <out.json> [path]
 * Moi viewport 1440x900, 375x812, 320x568: axe (wcag2a/aa/21aa/22aa/best-practice) tung section sau settle (firstPass).
 * Moi phan tu bi bao (node.target) duoc cuon CHINH NO ve giua viewport + settle, roi axe chi rule do tren phan tu do (reMeasured).
 * JSON: sections[].firstPass (co relatedNodes) va reMeasured[] (verdict artifact-do | VI-PHAM-O-VI-TRI-NGHI | khong-do-lai-duoc);
 * sections[].violations = cac vi pham con lai o vi tri nghi (AC tinh tren day). relatedNodes co inSection (false = ngoai section, vd .site-header).
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const VIEWPORTS = [[1440, 900], [375, 812], [320, 568]];

async function inject(page) {
  return page.evaluate(async () => {
    const out = [];
    for (const sec of document.querySelectorAll('[data-product-recommendations]')) {
      const wrapId = sec.closest('.shopify-section').id;
      const res = await fetch(sec.dataset.url);
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      const src = doc.getElementById(wrapId) || doc.querySelector('.shopify-section');
      const wrap = document.getElementById(wrapId);
      wrap.innerHTML = src ? src.innerHTML : '';
      const s = wrap.querySelector('[data-product-recommendations]');
      if (s) s.hidden = false;
      out.push({ wrapId, status: res.status, injected: !!s });
    }
    return out;
  });
}

const related = (n) => [...(n.any || []), ...(n.all || []), ...(n.none || [])]
  .flatMap((c) => (c.relatedNodes || []).map((r) => ({ target: r.target, html: (r.html || '').slice(0, 160) })));

const slim = (r) => r.violations.map((v) => ({
  id: v.id, impact: v.impact, help: v.help, tags: v.tags.filter((t) => /wcag|best/.test(t)),
  nodes: v.nodes.map((n) => ({
    target: n.target, html: n.html.slice(0, 300), summary: n.failureSummary && n.failureSummary.slice(0, 400),
    relatedNodes: related(n),
  })),
}));

async function centre(page, target) {
  if (target.length !== 1) return false;
  return page.evaluate((t) => { const el = document.querySelector(t); if (!el) return false; el.scrollIntoView({ block: 'center' }); return true; }, target[0]);
}

async function inSection(page, sel, target) {
  if (target.length !== 1) return null;
  return page.evaluate(([s, t]) => { const el = document.querySelector(t); return el ? document.querySelector(s).contains(el) : null; }, [sel, target[0]]);
}

async function reMeasure(page, sel, violations) {
  const out = [];
  for (const v of violations) {
    for (const n of v.nodes) {
      const ok = await centre(page, n.target);
      await settle(page, sel);
      let remaining = null;
      if (ok) {
        const r = await new AxeBuilder({ page }).include(n.target[0]).withRules([v.id]).analyze();
        remaining = r.violations.flatMap((x) => x.nodes.map((m) => ({ target: m.target, summary: m.failureSummary && m.failureSummary.slice(0, 300), relatedNodes: related(m) })));
      }
      const rel = [];
      for (const r of n.relatedNodes) rel.push({ ...r, inSection: await inSection(page, sel, r.target) });
      out.push({
        rule: v.id, impact: v.impact, target: n.target, relatedNodes: rel, scrolled: ok, remaining,
        verdict: !ok ? 'khong-do-lai-duoc' : remaining.length ? 'VI-PHAM-O-VI-TRI-NGHI' : 'artifact-do',
      });
    }
  }
  return out;
}

(async () => {
  const [outFile, pathArg] = process.argv.slice(2);
  const path = pathArg || '/products/qa-three-options?view=qa-product-recommendations';
  const report = {};
  for (const [w, h] of VIEWPORTS) {
    const { browser, page } = await openPreview({ path, browserName: 'chromium', viewport: { width: w, height: h } });
    const inj = await inject(page);
    await page.waitForTimeout(800);
    const entry = { injected: inj, sections: [] };
    const sels = await page.evaluate(() => [...document.querySelectorAll('[data-product-recommendations]')].map((s) => '#' + s.id));
    for (const sel of sels) {
      await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
      await settle(page, sel);
      const firstPass = slim(await new AxeBuilder({ page }).include(sel).withTags(TAGS).analyze());
      const reMeasured = firstPass.length ? await reMeasure(page, sel, firstPass) : [];
      const violations = reMeasured.filter((m) => m.verdict !== 'artifact-do');
      const info = await page.evaluate((s) => {
        const sec = document.querySelector(s);
        const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((x) => x.getClientRects().length)
          .map((x) => ({ tag: x.tagName, text: x.textContent.trim().slice(0, 50), inSection: sec.contains(x), inCard: !!x.closest('[data-product-card]') }));
        return {
          hidden: sec.hidden, tag: sec.tagName, ariaLabel: sec.getAttribute('aria-label'), role: sec.getAttribute('role'),
          cards: sec.querySelectorAll('[data-product-card]').length, className: sec.className,
          headingsPage: heads,
        };
      }, sel);
      entry.sections.push({ sel, info, firstPass, reMeasured, violations });
    }
    entry.scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    entry.innerWidth = await page.evaluate(() => innerWidth);
    report[w + 'x' + h] = entry;
    await browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(report, null, 1));
  for (const [k, e] of Object.entries(report)) {
    console.log(k, 'scrollWidth', e.scrollWidth, '/', e.innerWidth);
    for (const s of e.sections) {
      console.log(' ', s.sel, 'hidden=' + s.info.hidden, 'cards=' + s.info.cards, 'ariaLabel=' + s.info.ariaLabel,
        'firstPass=' + s.firstPass.length, 'rest=' + s.violations.length);
      for (const m of s.reMeasured) console.log('    ', m.rule, m.impact, m.target.join(' '), '=>', m.verdict, 'related:', m.relatedNodes.map((r) => r.target.join(' ') + '(in=' + r.inSection + ')').join(', '));
    }
  }
})().catch((e) => { console.error(e); process.exit(1); });
