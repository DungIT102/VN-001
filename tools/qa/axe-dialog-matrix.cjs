// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/axe-dialog-matrix.cjs "/?view=qa-<id>" "qa-od-1,qa-od-2,qa-od-3,qa-od-4" [chromium|firefox|webkit] [probe]
// Ma trận axe trạng thái mở: mỗi dialog × scheme-1/2 (đổi class color-scheme-N trên chính dialog hoặc tổ tiên có class đó, trước khi mở) × 1440/375.
// axe giới hạn #id; vi phạm ngoài (#PBarNextFrame) không tính. In JSON tóm tắt. "probe" chỉ in class/ cha của dialog.
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

(async () => {
  const [, , path = '/', ids = '', browserName = 'chromium', mode = ''] = process.argv;
  const out = [];
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { browser, page } = await openPreview({ path, browserName, viewport: vp });
    if (mode === 'probe') {
      console.log(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('dialog')].map((d) => ({ id: d.id, cls: d.className, parent: d.parentElement.className, opener: !!document.querySelector('[commandfor="' + d.id + '"]') }))), null, 1));
      await browser.close(); return;
    }
    for (const id of ids.split(',').filter(Boolean)) {
      for (const scheme of [1, 2]) {
        const applied = await page.evaluate(({ id, scheme }) => {
          const d = document.getElementById(id);
          let el = d; const log = [];
          while (el && el !== document.documentElement) {
            const cs = [...el.classList].filter((c) => /^color-scheme-\d+$/.test(c));
            if (cs.length) { cs.forEach((c) => el.classList.remove(c)); el.classList.add('color-scheme-' + scheme); log.push(el.tagName + '.' + cs.join(',') + '->' + scheme); break; }
            el = el.parentElement;
          }
          if (!log.length) { d.classList.add('color-scheme-' + scheme); log.push('added on dialog'); }
          return log.join(';');
        }, { id, scheme });
        await page.locator(`[commandfor="${id}"][command="show-modal"]`).first().click();
        await page.waitForTimeout(500);
        const state = await page.locator('#' + id).evaluate((d) => ({ open: d.open, modal: d.matches(':modal'), bg: getComputedStyle(d.querySelector('.overlay-dialog__panel') || d).backgroundColor }));
        const res = await new AxeBuilder({ page }).include('#' + id).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
        const full = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
        out.push({
          browserName, vp: vp.width, id, scheme, applied, state,
          violations: res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ')) })),
          incomplete: res.incomplete.map((v) => v.id),
          outside: full.violations.filter((v) => v.nodes.some((n) => !n.target.join(' ').includes(id))).map((v) => v.id + ':' + v.nodes.map((n) => n.target.join(' ')).join('|')),
        });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
      }
    }
    await browser.close();
  }
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
