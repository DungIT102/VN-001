/**
 * newsletter-popup-t01-a11y.cjs — PRD-10 AC-T01-A1: showModal() #NewsletterPopup tren "/", AX dialog/input (CDP), label/type/autocomplete/required,
 * id trung toan trang, so h2 + thu tu heading, axe (toan trang + gioi han dialog) 1440/375, anh alt.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t01-a11y.cjs <out.json> [chromium|firefox]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const axe = async (page, include) => { let b = new AxeBuilder({ page }).withTags(TAGS); if (include) b = b.include(include); EXC.forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 160)) })); };
(async () => {
  const out = {}; const bn = process.argv[3] || 'chromium';
  for (const w of [1440, 375]) {
    const o = (out['w' + w] = {});
    const { browser, context, page } = await openPreview({ path: '/', browserName: bn, viewport: { width: w, height: w === 375 ? 812 : 900 } });
    try {
      await sleep(800);
      o.exists = await page.evaluate(() => { const d = document.getElementById('NewsletterPopup'); return d ? { tag: d.tagName, open: d.open, ariaLabelledby: d.getAttribute('aria-labelledby'), ariaLabel: d.getAttribute('aria-label') } : null; });
      o.axeClosed = await axe(page);
      await page.evaluate(() => document.getElementById('NewsletterPopup').showModal()); await sleep(600);
      o.state = await page.evaluate(() => {
        const d = document.getElementById('NewsletterPopup'); const i = d.querySelector('input[type=email], input[name="contact[email]"]');
        const ids = {}; document.querySelectorAll('[id]').forEach((e) => (ids[e.id] = (ids[e.id] || 0) + 1));
        return {
          open: d.open, active: document.activeElement.tagName + '#' + document.activeElement.id,
          dupIds: Object.entries(ids).filter(([, c]) => c > 1),
          h2Count: d.querySelectorAll('h2').length, headingsInDialog: [...d.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => h.tagName + ':' + h.textContent.trim()),
          headingsPage: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => h.tagName + ':' + h.textContent.trim().slice(0, 40) + (d.contains(h) ? ' [popup]' : '')),
          input: i && { type: i.type, autocomplete: i.autocomplete, required: i.required, id: i.id, labels: [...i.labels].map((l) => ({ text: l.textContent.trim(), cls: l.className })), ariaLabel: i.getAttribute('aria-label'), placeholder: i.placeholder },
          imgs: [...d.querySelectorAll('img')].map((m) => ({ alt: m.getAttribute('alt'), src: m.currentSrc.slice(-50) })),
          html: d.outerHTML.slice(0, 2500),
        };
      });
      if (bn === 'chromium') {
        const cdp = await context.newCDPSession(page); await cdp.send('Accessibility.enable');
        const { nodes } = await cdp.send('Accessibility.getFullAXTree');
        o.ax = nodes.filter((n) => n.role && ['dialog', 'textbox', 'button', 'heading', 'img'].includes(n.role.value) && !n.ignored && /newsletter|email|sign|subscribe|close|dialog|^$/i.test((n.name && n.name.value) || '') ).map((n) => ({ role: n.role.value, name: n.name && n.name.value, props: (n.properties || []).map((p) => p.name + '=' + JSON.stringify(p.value.value)) })).slice(0, 15);
      }
      o.ariaSnap = await page.locator('#NewsletterPopup').ariaSnapshot();
      o.axeOpenPage = await axe(page);
      o.axeOpenDialog = await axe(page, '#NewsletterPopup');
      await page.screenshot({ path: process.argv[2].replace(/\.json$/, '') + '-' + bn + '-' + w + '.png' });
    } catch (e) { o.error = String(e); console.error(e); }
    await browser.close();
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, (k, v) => (k === 'html' ? undefined : v), 1));
})();
