/**
 * card-text-zoom.cjs — chữ của thẻ sản phẩm khi phóng chữ gốc (FIX-48, F48-1/2/4).
 *
 * Chạy từ tools/ (QA_BASE, STORE_PASSWORD, QA_NO_POPUP=1, MSYS_NO_PATHCONV=1):
 *   node qa/card-text-zoom.cjs zoom [--vw=320,375,1440] [--shots=<thư mục>]
 *       chữ gốc 200 %: Range của chữ giá, giá gốc, đơn giá so với mép .product-card__price và mép thẻ.
 *       FAIL (thoát 1) khi vượt > 1 px. Nút cỡ (F48-4) chỉ in số bị cắt, không tính vào mã thoát.
 *   node qa/card-text-zoom.cjs base --file=<json> [--vw=320,375,768,1440]
 *       chữ 100 %: chiều cao, số dòng, rect của .product-card__price và chiều cao thẻ; kèm ca thử chèn chữ dài
 *       vào thẻ hẹp nhất. File chưa có: ghi mốc. Đã có: so, khác thì thoát 1. Từ bị gãy giữa chừng cũng thoát 1.
 *   --pages=/a,/b để đổi danh sách trang; --browser=firefox|webkit (webkit: QA_BASE là proxy HTTPS).
 * Thoát 2: lỗi môi trường hoặc trang không có thẻ.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const mode = process.argv[2];
const opt = Object.fromEntries(process.argv.slice(3).map((a) => a.replace(/^--/, '').split('=')).map(([k, ...v]) => [k, v.join('=')]));
const PAGES = (opt.pages || '/collections/sale,/?view=qa-home-h2-tabs,/collections/qa-test,/cart,/products/qa-unit-price').split(',');
const WIDTHS = (opt.vw || (mode === 'zoom' ? '320,375,1440' : '320,375,768,1440')).split(',').map(Number);

function measure() {
  const round = (n) => Math.round(n * 10) / 10;
  const rangeRects = (node, start, end) => {
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, end);
    return [...range.getClientRects()].filter((r) => r.width > 0);
  };
  const texts = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const found = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.textContent.trim() && !n.parentElement.closest('.visually-hidden, template')) found.push(n);
    }
    return found;
  };
  const cards = [...document.querySelectorAll('.product-card')].filter((c) => c.getBoundingClientRect().width > 0);
  return cards.map((card, index) => {
    const box = card.getBoundingClientRect();
    const price = card.querySelector('.product-card__price');
    const out = { index, cardW: round(box.width), cardH: round(box.height), over: [], broken: [], cut: [], unit: false, range: false };
    if (price) {
      const p = price.getBoundingClientRect();
      const tops = [];
      for (const node of texts(price)) {
        const label = node.textContent.trim().replace(/\s+/g, ' ').slice(0, 24);
        for (const r of rangeRects(node, 0, node.length)) {
          if (!tops.some((t) => Math.abs(t - r.top) < r.height / 2)) tops.push(r.top);
          const overPrice = Math.max(r.right - p.right, p.left - r.left);
          const overCard = Math.max(r.right - box.right, box.left - r.left);
          if (overPrice > 1 || overCard > 1) out.over.push({ text: label, price: Math.round(overPrice), card: Math.round(overCard) });
        }
        for (const word of node.textContent.matchAll(/\S+/g)) {
          if (rangeRects(node, word.index, word.index + word[0].length).length > 1) out.broken.push(word[0]);
        }
      }
      out.price = { x: round(p.left - box.left), y: round(p.top - box.top), w: round(p.width), h: round(p.height), lines: tops.length };
      out.unit = !!price.querySelector('.unit-price');
      out.range = /^from\b/i.test(price.textContent.trim());
    }
    for (const b of card.querySelectorAll('.product-card__size')) {
      if (b.getBoundingClientRect().width && b.scrollWidth > b.clientWidth + 1) out.cut.push(`${b.textContent.trim()} +${b.scrollWidth - b.clientWidth}`);
    }
    return out;
  });
}

// Ca thử dữ liệu dài: chèn vào thẻ hẹp nhất, đo, rồi trả chữ cũ.
function inject() {
  const cards = [...document.querySelectorAll('.product-card')].filter((c) => c.getBoundingClientRect().width > 0 && c.querySelector('.product-card__price'));
  if (!cards.length) return null;
  const card = cards.reduce((a, b) => (b.getBoundingClientRect().width < a.getBoundingClientRect().width ? b : a));
  const price = card.querySelector('.product-card__price');
  const original = price.innerHTML;
  const cases = {
    from: '<span class="product-card__price-current">From 12.500.000₫</span>',
    pair: '<span class="product-card__price-current">1.250.000₫</span><s class="product-card__price-compare">12.500.000₫</s>',
  };
  const result = {};
  for (const [name, html] of Object.entries(cases)) {
    price.innerHTML = html;
    const broken = [];
    const tops = [];
    for (const el of price.children) {
      const node = el.firstChild;
      for (const word of node.textContent.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        if (range.getClientRects().length > 1) broken.push(word[0]);
      }
      tops.push(Math.round(el.getBoundingClientRect().top - price.getBoundingClientRect().top));
    }
    result[name] = { cardW: Math.round(card.getBoundingClientRect().width), tops, h: Math.round(price.getBoundingClientRect().height), broken };
  }
  price.innerHTML = original;
  return result;
}

(async () => {
  if (!['zoom', 'base'].includes(mode) || (mode === 'base' && !opt.file)) throw new Error('Cách dùng: xem đầu file');
  const { browser, page } = await openPreview({ path: PAGES[0], viewport: { width: WIDTHS[0], height: 900 }, browserName: opt.browser || 'chromium' });
  const data = {};
  let failed = 0;
  try {
    for (const vw of WIDTHS) {
      await page.setViewportSize({ width: vw, height: 900 });
      for (const url of PAGES) {
        await safeGoto(page, `${STORE}${url}`, { waitUntil: 'load' });
        if (page.url().includes('/password')) throw new Error('Bị đẩy về /password');
        if (mode === 'zoom') await page.addStyleTag({ content: 'html{font-size:200%!important}' });
        // Cuộn hết trang để phần gợi ý nạp lười hiện ra.
        for (let y = 0; y < 8; y += 1) { await page.mouse.wheel(0, 1200); await page.waitForTimeout(150); }
        await page.evaluate(() => document.fonts.ready);
        await settle(page);
        await page.waitForTimeout(500);
        const cards = await page.evaluate(measure);
        const key = `${url} @${vw}`;
        if (mode === 'zoom') {
          const over = cards.flatMap((c) => c.over.map((o) => ({ card: c.index, cardW: c.cardW, ...o })));
          const cut = cards.flatMap((c) => c.cut);
          failed += over.length;
          console.log(`${over.length ? 'FAIL' : 'PASS'} ${key} thẻ=${cards.length} đơnGiá=${cards.filter((c) => c.unit).length} From=${cards.filter((c) => c.range).length} tràn=${over.length} maxThẻ=${Math.max(0, ...over.map((o) => o.card))}px gãyTrongTừ=${cards.reduce((n, c) => n + c.broken.length, 0)} nútCỡBịCắt=${cut.length}`);
          if (over.length) console.log('     ' + JSON.stringify(over.slice(0, 3)));
          if (cut.length) console.log('     nút: ' + cut.slice(0, 4).join(', '));
          if (opt.shots && vw < 768 && cards.length) {
            const worst = cards.find((c) => c.unit) || cards.reduce((a, b) => ((b.price?.h || 0) > (a.price?.h || 0) ? b : a));
            const all = page.locator('.product-card:visible');
            await all.nth(worst.index).screenshot({ path: path.join(opt.shots, `zoom-${vw}-${url.replace(/[^a-z0-9]+/gi, '_')}.png`) });
          }
        } else {
          data[key] = { cards: cards.map((c) => ({ cardW: c.cardW, cardH: c.cardH, price: c.price, broken: c.broken })), probe: await page.evaluate(inject) };
          const broken = [...cards.flatMap((c) => c.broken), ...Object.values(data[key].probe || {}).flatMap((p) => p.broken)];
          failed += broken.length;
          console.log(`${key} thẻ=${cards.length} gãyTrongTừ=${broken.length} ca=${JSON.stringify(data[key].probe)}`);
        }
        if (!cards.length) throw new Error(`Không có thẻ nào để đo: ${key}`);
      }
    }
  } finally {
    await browser.close();
  }
  if (mode === 'base') {
    if (!fs.existsSync(opt.file)) {
      fs.writeFileSync(opt.file, JSON.stringify(data, null, 1));
      console.log(`Đã ghi mốc: ${opt.file}`);
    } else {
      const before = JSON.parse(fs.readFileSync(opt.file, 'utf8'));
      const diff = Object.keys(data).filter((k) => JSON.stringify(data[k]) !== JSON.stringify(before[k]));
      failed += diff.length;
      console.log(`So với mốc: ${Object.keys(data).length} tổ hợp, ${Object.values(data).reduce((n, d) => n + d.cards.length, 0)} thẻ, khác ${diff.length} ${diff.join(' | ')}`);
    }
  }
  console.log(failed ? `KẾT QUẢ: FAIL (${failed})` : 'KẾT QUẢ: PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
