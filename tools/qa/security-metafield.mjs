// G6 (docs/security-audit.md): metafield chữ nối vào setting richtext của _product-accordion có được nền tảng escape không.
// Ghi TẠM đúng MỘT metafield (custom.model_info, đã có định nghĩa; metafield không định nghĩa thì Shopify từ chối template) vào sản phẩm qa-six-sizes (tag qa-test).
//
// Cách chạy (từ tools/), LUÔN kết thúc bằng delete:
//   node qa/security-metafield.mjs create --store dev-somehow.myshopify.com
//   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 node qa/security-metafield.mjs check
//   node qa/security-metafield.mjs delete --store dev-somehow.myshopify.com   → xóa rồi đọc lại, thoát 1 nếu còn
// Fixture: templates/product.qa-sec-metafield.json (gitignored). check thoát 0 PASS, 1 FAIL, 2 không đo được.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ALLOWED_STORE = 'dev-somehow.myshopify.com';
const HANDLE = 'qa-six-sizes';
const FIELD = { namespace: 'custom', key: 'model_info' };
// samples L1, A1, A3, A4, A14, A15 of the FIX-40 task file, on one line
const TEXT = 'A&B <3 "quoted" Đặng';
const PROBE = `${TEXT} <img src=x onerror=window.__sec=1 data-sec> <a href="javascript:window.__sec=1">x</a> <a href="javascript&#58;window.__sec=1">x</a> </div></div></section>x <strong><a href="https://example.invalid/">x`;
const WORK = join(dirname(fileURLToPath(import.meta.url)), '.state', 'security-metafield');

const QUERIES = {
  read: 'query SecProbeProduct { products(first: 1, query: "handle:qa-six-sizes tag:qa-test") { nodes { id handle tags metafield(namespace: "custom", key: "model_info") { id value } } } }',
  set: 'mutation SecProbeSet($metafields: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $metafields) { metafields { key } userErrors { field message code } } }',
  remove: 'mutation SecProbeDelete($metafields: [MetafieldIdentifierInput!]!) { metafieldsDelete(metafields: $metafields) { deletedMetafields { key namespace ownerId } userErrors { field message } } }',
};

function run(store, label, variables) {
  mkdirSync(WORK, { recursive: true });
  const queryFile = join(WORK, `${label}.graphql`);
  writeFileSync(queryFile, QUERIES[label]);
  const args = ['store', 'execute', '--store', store, '--query-file', `"${queryFile}"`, '--json', '--no-input'];
  if (variables) {
    const variableFile = join(WORK, `${label}.vars.json`);
    writeFileSync(variableFile, JSON.stringify(variables));
    args.push('--variable-file', `"${variableFile}"`);
  }
  if (QUERIES[label].startsWith('mutation')) args.push('--allow-mutations');
  const res = spawnSync('shopify', args, { shell: true, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  const out = (res.stdout || '').trim();
  let json = null;
  try { json = JSON.parse(out.slice(out.indexOf('{'))); } catch { /* báo ở dưới */ }
  if (!json || json.error || !json.data) throw new Error(`${label}: ${json?.error ? json.error.message : (res.stderr || out).slice(0, 600)}`);
  const errors = Object.values(json.data)[0]?.userErrors;
  if (errors?.length) throw new Error(`${label}: ${JSON.stringify(errors)}`);
  return json.data;
}

function readProduct(store) {
  const product = run(store, 'read').products.nodes[0];
  if (!product || product.handle !== HANDLE || !product.tags.includes('qa-test')) throw new Error(`Không thấy ${HANDLE} mang tag qa-test: không ghi gì`);
  return product;
}

function create(store) {
  const product = readProduct(store);
  if (product.metafield && product.metafield.value !== PROBE) throw new Error('custom.model_info đã có giá trị khác: không ghi đè');
  run(store, 'set', { metafields: [{ ownerId: product.id, ...FIELD, type: 'single_line_text_field', value: PROBE }] });
  console.log(`OK đã ghi custom.model_info vào ${HANDLE}`);
}

function remove(store) {
  const product = readProduct(store);
  if (product.metafield && product.metafield.value !== PROBE) throw new Error('custom.model_info không phải mẫu thử: không xóa');
  if (product.metafield) run(store, 'remove', { metafields: [{ ownerId: product.id, ...FIELD }] });
  if (readProduct(store).metafield) throw new Error('custom.model_info VẪN CÒN sau khi xóa');
  console.log('DELETED custom.model_info (đã đọc lại: không còn)');
}

async function check() {
  const { openPreview } = createRequire(import.meta.url)('./preview.cjs');
  const { browser, page } = await openPreview({ path: `/products/${HANDLE}?view=qa-sec-metafield`, browserName: 'chromium', viewport: { width: 1280, height: 900 } });
  try {
    await page.waitForTimeout(1500);
    const result = await page.evaluate(() => {
      const items = [...document.querySelectorAll('.product-accordion')];
      const contents = items.map((el) => el.querySelector('.product-accordion__content'));
      const footer = document.querySelector('.site-footer');
      return {
        flag: window.__sec ?? null,
        live: document.querySelectorAll('[data-sec]').length,
        scriptLinks: contents.flatMap((el) => [...el.querySelectorAll('a')]).filter((a) => a.protocol === 'javascript:').length,
        // theme frame: the accordions stay siblings, none inside another, and the footer stays outside <main>
        sameParent: items.every((el) => el.parentElement === items[0]?.parentElement),
        contentIsLastChild: items.every((el, i) => el.children.length === 2 && el.lastElementChild === contents[i]),
        footerOutsideMain: Boolean(footer) && !footer.closest('main, .product-accordion'),
        items: items.map((el, i) => ({
          title: el.querySelector('.product-accordion__title').textContent.trim(),
          length: contents[i].textContent.trim().length,
          text: contents[i].textContent.trim(),
          html: contents[i].innerHTML.trim(),
        })),
      };
    });
    console.log(JSON.stringify(result, null, 1));
    const editorItem = result.items.find((item) => item.title === 'Probe closest');
    if (!editorItem || !editorItem.text.includes('A&B')) {
      console.log(`CHƯA KIỂM: accordion closest.product không hiện metafield (độ dài chữ ${editorItem?.length ?? 'không render'})`);
      return 2;
    }
    console.log('độ dài chữ thấy được (closest.product) =', editorItem.length);
    const safe = result.flag === null && result.live === 0 && result.scriptLinks === 0 && editorItem.text.includes(TEXT)
      && result.sameParent && result.contentIsLastChild && result.footerOutsideMain;
    console.log(safe ? 'PASS metafield thật qua bộ lọc không thành thẻ chạy được' : 'FAIL metafield thật vượt bộ lọc hoặc vỡ khung');
    // control: the same server bytes, unfiltered, have to run once parsed; otherwise the PASS above proves nothing
    const control = await page.evaluate(async () => {
      const raw = document.querySelector('template[data-raw-probe]');
      if (!raw) return { raw: null, flag: null };
      const host = document.body.appendChild(document.createElement('div'));
      host.innerHTML = raw.innerHTML;
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const flag = window.__sec ?? null;
      host.remove();
      delete window.__sec;
      return { raw: raw.innerHTML.trim(), flag };
    });
    console.log('đối chứng in thô:', JSON.stringify(control));
    if (control.flag !== 1) {
      console.log('CHƯA KIỂM: đối chứng in thô không chạy, phép thử không chứng minh được gì');
      return 2;
    }
    return safe ? 0 : 1;
  } finally {
    await browser.close();
  }
}

const [mode] = process.argv.slice(2);
const storeIndex = process.argv.indexOf('--store');
const store = storeIndex > 0 ? process.argv[storeIndex + 1] : '';
try {
  if (mode === 'check') process.exitCode = await check();
  else if ((mode === 'create' || mode === 'delete') && store === ALLOWED_STORE) (mode === 'create' ? create : remove)(store);
  else {
    console.error(`Dùng: node qa/security-metafield.mjs create | delete --store ${ALLOWED_STORE}, hoặc check`);
    process.exitCode = 2;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
