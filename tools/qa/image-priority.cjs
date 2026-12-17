/**
 * image-priority.cjs — FIX-23: mức ưu tiên ảnh theo vị trí section, đọc từ HTML thô (máy chủ render, không phải DOM sau JS).
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/image-priority.cjs
 * Cần fixture templates/index.qa-fix-23.json (4 slideshow) và collection.qa-fix-23.json (4 collection-banner).
 * In loading/fetchpriority của ảnh slide 1, slide 2 và ảnh banner theo từng section; mã thoát 1 khi lệch quy tắc.
 */
const { openPreview } = require('./preview.cjs');
const RULE = ['eager/high', 'eager/-', 'eager/-', 'lazy/-'];
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1] || '-';
const level = (tag) => `${attr(tag, 'loading')}/${attr(tag, 'fetchpriority')}`;

(async () => {
  let failed = false;
  const { browser, page } = await openPreview({ path: '/', noPopup: true });
  try {
    const read = async (path) => {
      const r = await page.goto((process.env.QA_BASE || '') + path, { waitUntil: 'domcontentloaded' });
      return { status: r.status(), html: await r.text() };
    };
    const sections = (html, cls) => {
      const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
      return main.split(/<(?:div|section)[^>]*id="shopify-section-/).slice(1)
        .map((s) => (s.match(/<img[^>]*>/g) || []).filter((t) => t.includes(cls)).map(level));
    };
    for (const [path, cls, strict] of [
      ['/?view=qa-fix-23', 'slide__image', true],
      ['/collections/all?view=qa-fix-23', 'collection-banner__image', true],
      ['/', 'slide__image', false],
      ['/collections/all', 'collection-banner__image', false],
      ['/?view=qa-slideshow', 'slide__image', false],
    ]) {
      const { status, html } = await read(path);
      const rows = sections(html, cls);
      const high = rows.flat().filter((v) => v.endsWith('/high')).length;
      let ok = status === 200 && !html.includes('Liquid error') && high <= 1;
      rows.forEach((imgs, i) => {
        if (imgs.length && strict && imgs[0] !== RULE[Math.min(i, 3)]) ok = false;
        if (imgs.slice(1).some((v) => v !== 'lazy/-')) ok = false;
      });
      if (strict && (rows.length !== 4 || rows.some((r) => !r.length))) ok = false;
      failed ||= !ok;
      console.log(JSON.stringify({ path, status, high, sections: rows, ok }));
    }
    const ids = (await read('/?view=qa-fix-23')).html.match(/shopify-section-(template--[^"]+)/g).map((s) => s.slice(16));
    const sra = await read(`/?view=qa-fix-23&sections=${ids[0]}`);
    const tags = (JSON.stringify(sra.html).match(/<img[^>]*slide__image[^>]*>/g) || []).map((t) => level(t.replace(/\\+/g, '')));
    const ok = sra.status === 200 && tags[0] === 'eager/-' && !tags.some((v) => v.endsWith('/high'));
    failed ||= !ok;
    console.log(JSON.stringify({ path: 'Section Rendering API', status: sra.status, images: tags, ok }));
  } finally { await browser.close(); }
  process.exitCode = failed ? 1 : 0;
})();
