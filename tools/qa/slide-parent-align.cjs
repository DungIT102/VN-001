/**
 * slide-parent-align.cjs (FIX-30) — --stf-parent-align / --stf-header-align của con .slide__content.
 * Chạy (từ tools/): STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/slide-parent-align.cjs <outFile.json> [path ...]
 * Mặc định path: "/?view=qa-slideshow-controls-all" và "/". Viewport 1440 và 375.
 * Mỗi .slide__content: slideX, parentAlign, các header-text/header-button con (headerAlign, textAlign, justifySelf, alignSelf, marginInline, khoảng cách tới mép).
 * Mã thoát 1 (FAIL) nếu có .slide__content mà parentAlign != slideX (kể cả rỗng). 0 = PASS, 2/3 = lỗi dùng/môi trường.
 * Cũng ghi block header ngoài slideshow (mốc không-đổi), không tính vào FAIL.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');

const out = process.argv[2];
const paths = process.argv.slice(3).length ? process.argv.slice(3) : ['/?view=qa-slideshow-controls-all', '/'];
if (!out) {
  console.error('usage: slide-parent-align.cjs <outFile> [path...]');
  process.exit(2);
}

function measure() {
  const cs = (e) => getComputedStyle(e);
  const pv = (e, p) => cs(e).getPropertyValue(p).trim();
  const kids = (root, box) =>
    [...root.querySelectorAll('[class*="header-text"],[class*="header-button"]')].map((k) => {
      const r = k.getBoundingClientRect();
      const s = cs(k);
      return {
        cls: k.className,
        headerAlign: pv(k, '--stf-header-align'),
        parentAlign: pv(k, '--stf-parent-align'),
        textAlign: s.textAlign,
        justifySelf: s.justifySelf,
        alignSelf: s.alignSelf,
        marginInline: s.marginInlineStart + ' / ' + s.marginInlineEnd,
        dLeft: Math.round(r.left - box.left),
        dRight: Math.round(box.right - r.right),
      };
    });
  const slides = [...document.querySelectorAll('.slideshow')].flatMap((ss) =>
    [...ss.querySelectorAll('.slide__content')].map((c, i) => {
      const b = c.getBoundingClientRect();
      const sec = c.closest('[id^="shopify-section-"]');
      return {
        section: sec && sec.id,
        index: i,
        dataPos: c.closest('[data-pos]') && c.closest('[data-pos]').dataset.pos,
        dataMpos: c.closest('[data-mpos]') && c.closest('[data-mpos]').dataset.mpos,
        slideX: pv(c, '--stf-slide-x'),
        parentAlign: pv(c, '--stf-parent-align'),
        textAlign: cs(c).textAlign,
        justifySelf: cs(c).justifySelf,
        children: kids(c, b),
      };
    })
  );
  const headers = [...document.querySelectorAll('.header')]
    .filter((h) => !h.closest('.slideshow'))
    .map((h) => ({ cls: h.className, parentAlign: pv(h, '--stf-parent-align'), children: kids(h, h.getBoundingClientRect()) }));
  return { slides, headers };
}

(async () => {
  const res = [];
  let fails = 0;
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 800 }]) {
    for (const p of paths) {
      const { browser, page } = await openPreview({ path: p, browserName: 'chromium', viewport: vp });
      await settle(page);
      const m = await page.evaluate(measure);
      await browser.close();
      for (const s of m.slides) {
        if (s.parentAlign !== s.slideX) {
          fails++;
          console.log('FAIL ' + vp.width + ' ' + p + ' ' + s.section + '#' + s.index + ' slideX="' + s.slideX + '" parentAlign="' + s.parentAlign + '"');
        }
      }
      res.push({ viewport: vp.width, path: p, ...m });
      console.log(vp.width + ' ' + p + ': ' + m.slides.length + ' slide__content, ' + m.headers.length + ' header ngoài slideshow');
    }
  }
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ date: new Date().toISOString(), fails, results: res }, null, 2));
  console.log(fails ? 'FAIL: ' + fails + ' slide có --stf-parent-align != --stf-slide-x' : 'PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e.message);
  process.exit(3);
});
