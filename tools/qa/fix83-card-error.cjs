// fix83-card-error.cjs — FIX-83 "Sửa 2": trên trang chỉ giữ MỘT lỗi thêm nhanh (F83-N2, F83-A1 cơ học, F83-R1 so bản cũ).
// D-1, D-2: mỗi action[data-error] có đúng MỘT dòng .product-card__error (con đầu của .product-card__info, aria-hidden, cùng chữ
// với status), ngoài ra không còn dòng nào; lệch thì shown() thêm "!dòng" nên mọi ca so với "A" / "B" / "" đều trượt.
// Cart API luôn bị giả (route cart/add.js): script quyết thời điểm và kết quả từng lần thêm, không ghi giỏ thật.
// Chạy (từ tools/):
//   Trang tĩnh:  node qa/fix83-card-error.cjs [chromium|firefox|webkit|all]
//     QA_JS=<product-card.js cần kiểm> (mặc định ../../VN-003-blog/assets/product-card.js; bản cũ: ../assets/product-card.js)
//     QA_CSS_LIQUID=<product-card.liquid để lấy {% stylesheet %}> (mặc định bản đứng yên trong tools/qa/.state)
//     QA_CASE=<lọc theo tên ca>. QA_LOG=1 in nhật ký vùng live của các ca "r1-*" (để diff hai bản).
//   Trang thật:  QA_BASE=https://127.0.0.1:9242 STORE_PASSWORD=… QA_NO_POPUP=1 node qa/fix83-card-error.cjs  [QA_PATH=…]
//     (ca trang giỏ chỉ có ở trang tĩnh; đặt QA_JS để thay file JS trên trang)
const fs = require('fs');
const path = require('path');
const playwright = require('playwright');

const REAL = !!process.env.QA_BASE;
const tools = path.resolve(__dirname, '..');
const root = path.resolve(tools, '..');
const jsFile = process.env.QA_JS || (REAL ? '' : path.resolve(root, '../VN-003-blog/assets/product-card.js'));
const liquidFile = process.env.QA_CSS_LIQUID || path.join(__dirname, '.state/resume-20261227/session-2112/draft/snippets/product-card.liquid');
const engines = !process.argv[2] ? ['chromium'] : process.argv[2] === 'all' ? ['chromium', 'firefox', 'webkit'] : [process.argv[2]];
const ERR = { A: 'Lỗi A: sản phẩm đã hết', B: 'Lỗi B: chỉ còn 1 món' };
let failures = 0;

function staticHtml() {
  const liquid = fs.readFileSync(liquidFile, 'utf8');
  const css = [...liquid.matchAll(/{%-?\s*stylesheet\s*-?%}([\s\S]*?){%-?\s*endstylesheet\s*-?%}/g)].map((m) => m[1]).join('\n');
  const base = fs.readFileSync(path.join(root, 'assets/base.css'), 'utf8');
  const status = '<div class="product-card__status" role="status" aria-live="polite" data-adding="Đang thêm" data-added="Đã thêm" data-failed="Không thêm được"></div>';
  const sizes = `<form class="product-card__sizes" action="/cart/add" method="post" data-product-card-form>
        <button type="submit" name="id" value="1">S</button><button type="submit" name="id" value="2">M</button>
      </form>`;
  const plus = `<form class="product-card__form" action="/cart/add" method="post" data-product-card-form>
        <input type="hidden" name="id" value="3"><button type="submit">+</button>
      </form>`;
  const card = (id, form) => `<div class="product-card" data-product-card style="width:260px">
    <div class="product-card__media" style="height:320px;background:#ddd"></div>
    <input type="radio" id="color-${id}" data-swatch-url="/products/x" aria-label="Màu ${id}">
    <div class="product-card__action">
      ${form}${status}
    </div>
    <div class="product-card__info"><a href="/products/x">Sản phẩm ${id}</a></div></div>`;
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>${base}\n${css}</style></head><body>
    <div class="shopify-section" id="s1">${card('a', sizes)}</div><div class="shopify-section" id="s2">${card('b', plus)}</div>
    <footer style="height:100px">chân trang</footer><cart-drawer></cart-drawer>
    <script>customElements.define('cart-drawer', class extends HTMLElement {
      open() { this.dataset.opened = '1'; }
      load() { return Promise.resolve({ refresh: () => Promise.resolve(), announce() {} }); }
    });</script>
    <script src="/product-card.js" defer></script></body></html>`;
}

async function openPage(engine) {
  let page, browser;
  const held = [];
  if (REAL) {
    const { openPreview } = require('./preview.cjs');
    ({ page, browser } = await openPreview({ path: process.env.QA_PATH || '/?view=qa-product-card', browserName: engine, noPopup: true, viewport: { width: 1440, height: 900 } }));
  } else {
    browser = await playwright[engine].launch();
    page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.route('https://qa.local/**', (route) =>
      route.request().url().endsWith('.js')
        ? route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(jsFile) })
        : route.fulfill({ contentType: 'text/html; charset=utf-8', body: staticHtml() }));
  }
  await page.route('**/cart/add.js', (route) => held.push(route));
  if (REAL && jsFile) await page.route('**/product-card.js*', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(jsFile) }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 150)));
  if (REAL && jsFile) await page.reload(); else if (!REAL) await page.goto('https://qa.local/');
  await page.waitForFunction(() => window.productCardQuickAdd?.drawer());
  return { page, browser, held, errors };
}

// đánh dấu thẻ A và B (khác section nếu có), rồi ghi mọi lần chữ được THÊM / XÓA trong hai vùng live
const prepare = (page) =>
  page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-product-card]')].filter((card) => {
      const button = card.querySelector('[data-product-card-form] [type="submit"]:not([disabled])');
      return button && card.querySelector('.product-card__status') && button.getClientRects().length;
    });
    const a = cards[0];
    const b = cards.find((card) => card.closest('.shopify-section') !== a?.closest('.shopify-section')) || cards[1];
    if (!a || !b) return null;
    window.qaLog = [];
    [['A', a], ['B', b]].forEach(([name, card]) => {
      card.dataset.qa = name;
      new MutationObserver((records) =>
        records.forEach((record) => {
          record.addedNodes.forEach((node) => node.textContent && window.qaLog.push(name + ' +' + node.textContent));
          record.removedNodes.forEach((node) => node.textContent && window.qaLog.push(name + ' -' + node.textContent));
        }),
      ).observe(card.querySelector('.product-card__status'), { childList: true });
    });
    return { sections: a.closest('.shopify-section') !== b.closest('.shopify-section') };
  });

function driver({ page, held }) {
  const pause = () => page.waitForTimeout(120);
  let sent = 0;
  return {
    // bấm bằng bàn phím; trả về số thứ tự request của lần bấm này
    async press(name, nth = 0) {
      await page.locator(`[data-qa="${name}"] [data-product-card-form] [type="submit"]:not([disabled])`).nth(nth).focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(80);
      sent += 1;
      if (held.length < sent) throw new Error('lần bấm ' + name + ' không gửi request');
      return sent - 1;
    },
    // kind: 'message' (422 có câu), 'no-message' (422 không câu), 'offline' (mất mạng)
    async answer(request, kind, message) {
      if (kind === 'offline') await held[request].abort();
      else await held[request].fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify(kind === 'message' ? { description: message } : {}) });
      await pause();
    },
    failedText: (name) => page.evaluate((qa) => document.querySelector(`[data-qa="${qa}"] .product-card__status`).dataset.failed, name),
    async fail(request, name) {
      await held[request].fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ description: ERR[name] }) });
      await pause();
    },
    async ok(request) {
      await held[request].fulfill({ contentType: 'application/json', body: '{"id":1}' });
      await page.waitForTimeout(400);
    },
    mode: (value) => page.evaluate((after) => { document.querySelector('cart-drawer').dataset.afterAdd = after; }, value),
    // thẻ đang hiện lỗi: "A", "B", "AB" hoặc ""
    shown: () => page.evaluate(() => {
      const failed = [...document.querySelectorAll('[data-qa]')].filter((card) => card.querySelector('.product-card__action[data-error]'));
      const isRight = (card) => {
        const line = card.querySelector('.product-card__info > .product-card__error:first-child');
        return !!line && line.matches('p[aria-hidden="true"]') && line.textContent === card.querySelector('.product-card__status').textContent;
      };
      const isConsistent = failed.every(isRight) && document.querySelectorAll('.product-card__error').length === failed.length;
      return failed.map((card) => card.dataset.qa).sort().join('') + (isConsistent ? '' : '!dòng');
    }),
    text: (name) => page.evaluate((qa) => document.querySelector(`[data-qa="${qa}"] .product-card__status`).textContent, name),
    log: () => page.evaluate(() => window.qaLog.splice(0)),
    focusOn: (name, nth = 0) => page.evaluate(([qa, index]) =>
      document.activeElement === document.querySelectorAll(`[data-qa="${qa}"] [data-product-card-form] [type="submit"]:not([disabled])`)[index], [name, nth]),
  };
}

const cases = {
  // F83-N2 + A1: lỗi A, bấm B
  async 'n2-b-fail'(d, check) {
    const a = await d.press('A');
    await d.log();
    await d.fail(a, 'A');
    check('lỗi A hiện, ghi đúng 1 câu', (await d.shown()) === 'A' && JSON.stringify((await d.log()).filter((l) => l.startsWith('A +'))) === JSON.stringify(['A +' + ERR.A]));
    const b = await d.press('B');
    check('bấm B: lỗi A mất ngay', (await d.shown()) === '' && (await d.text('A')) === '', await d.shown());
    const cleared = await d.log();
    check('dọn A chỉ xóa chữ', !cleared.some((l) => l.startsWith('A +')), cleared);
    check('focus ở nút B', await d.focusOn('B'));
    await d.fail(b, 'B');
    const after = await d.log();
    check('B lỗi: chỉ B, ghi đúng 1 câu', (await d.shown()) === 'B' && after.filter((l) => l.includes(' +')).join() === 'B +' + ERR.B, after);
    check('focus giữ ở nút B', await d.focusOn('B'));
  },
  async 'n2-b-stay'(d, check) {
    await d.mode('none');
    await d.fail(await d.press('A'), 'A');
    await d.ok(await d.press('B'));
    check('B thành công (stay): không thẻ nào còn lỗi', (await d.shown()) === '' && (await d.text('A')) === '', await d.shown());
  },
  async 'n2-b-drawer'(d, check) {
    await d.mode('drawer');
    await d.fail(await d.press('A'), 'A');
    await d.ok(await d.press('B'));
    check('B thành công (drawer): không thẻ nào còn lỗi', (await d.shown()) === '' && (await d.text('A')) === '', await d.shown());
  },
  // D-1: ba đường lỗi, từ ô size (A) và từ "+" (B), nối tiếp nhau trên cùng trang
  async 'd1-paths'(d, check) {
    for (const name of ['A', 'B']) {
      for (const kind of ['message', 'no-message', 'offline']) {
        const request = await d.press(name);
        await d.log();
        await d.answer(request, kind, ERR[name]);
        const expected = kind === 'message' ? ERR[name] : await d.failedText(name);
        const added = (await d.log()).filter((line) => line.includes(' +'));
        check(`${name} ${kind}: một dòng đúng thẻ, cùng chữ`, (await d.shown()) === name && (await d.text(name)) === expected, await d.shown());
        check(`${name} ${kind}: đọc đúng 1 câu`, added.join() === name + ' +' + expected, added);
        check(`${name} ${kind}: focus không đổi`, await d.focusOn(name));
      }
    }
  },
  // thẻ A bị vẽ lại (thay bằng bản sao) khi đang gửi: thẻ mới sạch, lỗi B còn
  async 'a-redrawn'(d, check, page) {
    const a = await d.press('A');
    await d.fail(await d.press('B'), 'B');
    await page.evaluate(() => {
      const card = document.querySelector('[data-qa="A"]');
      card.replaceWith(card.cloneNode(true));
    });
    await d.fail(a, 'A');
    check('A vẽ lại: chỉ còn lỗi B', (await d.shown()) === 'B', await d.shown());
  },
  // markup không có .product-card__info: không ném lỗi, vẫn đặt data-error và chữ
  async 'no-info'(d, check, page) {
    await page.evaluate(() => document.querySelector('[data-qa="A"] .product-card__info')?.remove());
    await d.fail(await d.press('A'), 'A');
    const hasError = await page.evaluate(() => !!document.querySelector('[data-qa="A"] .product-card__action[data-error]'));
    check('không có info: data-error và chữ vẫn đặt', hasError && (await d.text('A')) === ERR.A);
  },
  // A còn đang gửi, khách bấm B, A lỗi muộn
  async 'late-a-b-pending-b-ok'(d, check) {
    await d.mode('none');
    const a = await d.press('A');
    const b = await d.press('B');
    await d.log();
    await d.fail(a, 'A');
    check('A lỗi muộn khi B đang gửi: chỉ A', (await d.shown()) === 'A', await d.shown());
    check('ghi đúng 1 câu, focus ở B', (await d.log()).filter((l) => l.includes(' +')).join() === 'A +' + ERR.A && (await d.focusOn('B')));
    await d.ok(b);
    check('B xong: lỗi A còn (A không vào giỏ)', (await d.shown()) === 'A', await d.shown());
  },
  async 'late-a-then-b-fail'(d, check) {
    const a = await d.press('A');
    const b = await d.press('B');
    await d.fail(a, 'A');
    await d.fail(b, 'B');
    check('B lỗi sau: chỉ B', (await d.shown()) === 'B' && (await d.text('A')) === '', await d.shown());
  },
  async 'b-fail-then-late-a'(d, check) {
    const a = await d.press('A');
    await d.fail(await d.press('B'), 'B');
    await d.log();
    await d.fail(a, 'A');
    check('A lỗi sau B: chỉ A', (await d.shown()) === 'A' && (await d.text('B')) === '', await d.shown());
    check('chỉ ghi câu A', (await d.log()).filter((l) => l.includes(' +')).join() === 'A +' + ERR.A);
  },
  async 'b-ok-then-late-a'(d, check) {
    await d.mode('none');
    const a = await d.press('A');
    await d.ok(await d.press('B'));
    await d.fail(a, 'A');
    check('A lỗi sau khi B xong: chỉ A', (await d.shown()) === 'A', await d.shown());
  },
  // thẻ A bị vẽ lại trong lúc đang gửi: lỗi B đang hiện phải ở lại
  async 'a-removed'(d, check, page) {
    const a = await d.press('A');
    await d.fail(await d.press('B'), 'B');
    await page.evaluate(() => document.querySelector('[data-qa="A"]').remove());
    await d.fail(a, 'A');
    check('A đã rời DOM: lỗi B còn', (await d.shown()) === 'B' && (await d.text('B')) === ERR.B, await d.shown());
  },
  async 'a-again'(d, check) {
    await d.fail(await d.press('A'), 'A');
    const again = await d.press('A');
    check('bấm lại ở A: lỗi cũ mất', (await d.shown()) === '' && (await d.text('A')) !== ERR.A, await d.text('A'));
    await d.fail(again, 'A');
    check('lỗi lại: chỉ A', (await d.shown()) === 'A');
  },
  async 'other-size'(d, check) {
    await d.fail(await d.press('A'), 'A');
    await d.press('A', 1);
    check('ô size khác cùng thẻ: lỗi cũ mất', (await d.shown()) === '', await d.shown());
  },
  async 'color-change'(d, check, page) {
    await d.fail(await d.press('A'), 'A');
    const hasSwatch = await page.evaluate(() => {
      const radio = document.querySelector('[data-qa="A"] [data-swatch-url]');
      radio?.dispatchEvent(new Event('change', { bubbles: true }));
      return !!radio;
    });
    check('đổi màu ở A: lỗi mất' + (hasSwatch ? '' : ' (N/A: thẻ không có swatch)'), !hasSwatch || ((await d.shown()) === '' && (await d.text('A')) === ''));
  },
  // F83-R1: nhật ký hai bản phải giống nhau (chạy QA_LOG=1 với từng bản rồi so)
  async 'r1-none'(d, check) { await r1(d, check, 'none'); },
  async 'r1-drawer'(d, check) { await r1(d, check, 'drawer'); },
  async 'r1-cart-page'(d, check, page) {
    if (REAL) return check('N/A trên trang thật', true);
    await page.evaluate(() => {
      customElements.define('cart-page', class extends HTMLElement {});
      const wrap = document.createElement('cart-page');
      const section = document.querySelector('#s1');
      section.before(wrap);
      wrap.append(section);
      window.qaOutcomes = [];
      document.addEventListener('cart:updated', (event) => window.qaOutcomes.push(event.detail.outcome));
    });
    await r1(d, check, 'page');
  },
};

async function r1(d, check, mode) {
  await d.mode(mode);
  await d.ok(await d.press('A'));
  const log = await d.log();
  const shown = await d.shown();
  check('thêm thành công: không lỗi', shown === '', shown);
  if (process.env.QA_LOG) console.log('LOG', mode, JSON.stringify(log));
}

(async () => {
  for (const engine of engines) {
    for (const [name, run] of Object.entries(cases)) {
      if (process.env.QA_CASE && !name.includes(process.env.QA_CASE)) continue;
      const context = await openPage(engine);
      const { page, browser, errors } = context;
      const bad = [];
      let count = 0;
      const check = (label, ok, info) => { count += 1; if (!ok) bad.push(label + (info === undefined ? '' : ' ' + JSON.stringify(info))); };
      try {
        const cards = await prepare(page);
        if (!cards) throw new Error('trang không có đủ 2 thẻ thêm nhanh');
        if (name === 'n2-b-fail') console.log('INFO', engine, 'A và B khác section:', cards.sections);
        await page.evaluate(() => {
          window.qaCls = 0;
          try {
            new PerformanceObserver((list) => list.getEntries().forEach((e) => { window.qaCls += e.value; })).observe({ type: 'layout-shift' });
          } catch { window.qaCls = null; /* Firefox, WebKit không có layout-shift: CLS chỉ đo ở Chromium */ }
        });
        // đổi màu và xóa thẻ là thao tác của ca, không phải lỗi CLS của câu báo
        const top = () => page.evaluate(() => document.querySelector('footer')?.offsetTop ?? null);
        const before = await top();
        await run(driver(context), check, page);
        // dòng lỗi dưới ảnh làm thẻ cao thêm (người dùng chọn A): chỉ đòi chân trang đứng yên khi kết thúc không còn dòng nào
        const moves = ['a-removed', 'color-change', 'no-info', 'r1-cart-page'].includes(name) || (await page.$('.product-card__error'));
        if (!moves) check('chân trang không xê dịch', (await top()) === before);
        if (name === 'n2-b-fail' && engine === 'chromium') console.log('INFO', engine, 'CLS khi báo lỗi:', await page.evaluate(() => window.qaCls));
        check('không lỗi JS', errors.length === 0, errors);
      } catch (error) {
        bad.push('LỖI: ' + error.message.split('\n')[0]);
      }
      if (bad.length) failures += 1;
      console.log(bad.length ? 'FAIL' : 'PASS', engine, name, bad.length ? bad.join(' | ') : `(${count} kiểm)`);
      await browser.close();
    }
  }
  console.log(failures ? `${failures} ca trượt` : 'Tất cả ĐẠT');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI CÔNG CỤ', e.message.split('\n')[0]); process.exit(2); });
