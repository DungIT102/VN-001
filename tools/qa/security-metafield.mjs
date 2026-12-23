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
const PROBE = 'A&B <3 "quoted" Đặng <img src=x onerror=window.__sec=1 data-sec>';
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
    const result = await page.evaluate(() => ({
      flag: window.__sec ?? null,
      live: document.querySelectorAll('[data-sec]').length,
      items: [...document.querySelectorAll('.product-accordion')].map((el) => ({
        title: el.querySelector('.product-accordion__title').textContent.trim(),
        html: el.querySelector('.product-accordion__content').innerHTML.trim(),
        text: el.querySelector('.product-accordion__content').textContent.trim(),
      })),
    }));
    console.log(JSON.stringify(result, null, 1));
    if (!result.items.some((item) => item.text.includes('A&B'))) {
      console.log('CHƯA KIỂM: metafield không hiện trong accordion');
      return 2;
    }
    const safe = result.flag === null && result.live === 0;
    console.log(safe ? 'PASS metafield chữ được escape' : 'FAIL metafield chữ thành thẻ chạy được');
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
