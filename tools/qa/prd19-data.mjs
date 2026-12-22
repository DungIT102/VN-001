// Dữ liệu mẫu đợt b, d của PRD-19 trên store DEV: 6 định nghĩa metafield, Page "QA size chart", giá trị cho sản phẩm tag qa-test.
// Video đợt d: chỉ GẮN file người dùng đã tải lên (tên Video-inaction…, kiểu Video, READY), không tải lên, không xóa.
//
// Cách chạy (từ tools/, sau `node qa/qa-products.mjs create --only qa-stock-states …`):
//   node qa/prd19-data.mjs plan
//   node qa/prd19-data.mjs create --store dev-somehow.myshopify.com   → chạy lại được: cái gì có rồi thì bỏ qua
//   node qa/prd19-data.mjs delete --store dev-somehow.myshopify.com   → xóa Page mẫu; GIỮ định nghĩa metafield (giá trị mất cùng sản phẩm thử)
// Cần scope write_products, write_content (pageCreate), read_files. Chỉ ghi vào sản phẩm tag qa-test; dừng nếu handle không mang tag đó.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ALLOWED_STORE = 'dev-somehow.myshopify.com';
const PAGE_HANDLE = 'qa-size-chart';
const WORK = join(dirname(fileURLToPath(import.meta.url)), '.state', 'prd19-data');

const FIT_RANGE = [{ name: 'min', value: '1' }, { name: 'max', value: '5' }];
const DEFINITIONS = [
  { ownerType: 'PRODUCT', key: 'size_chart', name: 'Size chart', type: 'page_reference', description: 'Page shown in the Size chart panel.' },
  { ownerType: 'PRODUCT', key: 'fit_guide', name: 'Fit guide', type: 'number_integer', description: '1 = Small, 3 = True to size, 5 = Large.', validations: FIT_RANGE },
  { ownerType: 'PRODUCT', key: 'model_info', name: 'Model', type: 'single_line_text_field', description: 'Example: 173 cm tall / Size S' },
  { ownerType: 'PRODUCTVARIANT', key: 'model_info', name: 'Model', type: 'single_line_text_field', description: 'Overrides the product value for this variant.' },
  { ownerType: 'PRODUCT', key: 'action_videos', name: 'See it in action videos', type: 'list.file_reference', description: 'Videos shown as circles on the product page.', validations: [{ name: 'file_type_options', value: '["Video"]' }] },
  { ownerType: 'PRODUCT', key: 'style_with', name: 'Style it with', type: 'list.product_reference', description: 'Products to wear with this one.' },
];

const PAGE_VALUE = Symbol('page');
const VIDEO_QUERY = 'Video-inaction';
const videos = (count = Infinity) => ({ videos: count });
const refs = (...handles) => ({ refs: handles });
const PRODUCT_VALUES = {
  'qa-stock-states': { size_chart: PAGE_VALUE, fit_guide: '3', model_info: '173 cm tall / Size S' },
  'qa-one-image': { size_chart: PAGE_VALUE, action_videos: videos(1), style_with: refs('platform-heel-sandals') },
  'qa-six-sizes': { fit_guide: '1' },
  'qa-three-options': { model_info: '178 cm tall / Size M' },
  // Sản phẩm tham chiếu chỉ được TRỎ TỚI, không bị sửa
  'qa-action': { action_videos: videos(), style_with: refs('platform-heel-sandals', 'qa-ten-sizes', 'qa-sold-out', 'ruched-short-dress-black') },
};
const VARIANT_VALUES = [{ handle: 'qa-stock-states', title: 'S', key: 'model_info', value: '165 cm tall / Size S' }];

const COLUMNS = ['Size', 'Bust (cm)', 'Waist (cm)', 'Hips (cm)', 'US', 'UK', 'EU', 'International'];
const ROWS = Array.from({ length: 10 }, (_, i) => [`${i + 1}`, `${74 + i * 4}-${77 + i * 4}`, `${58 + i * 4}-${61 + i * 4}`, `${80 + i * 4}-${83 + i * 4}`, `${i * 2}`, `${i * 2 + 4}`, `${32 + i * 2}`, ['XXS', 'XS', 'XS', 'S', 'S', 'M', 'M', 'L', 'XL', 'XXL'][i]]);
const IMAGE = 'https://cdn.shopify.com/s/files/1/0941/6605/7256/files/product-01-01-01-Short_sequinned_strappy_dress.jpg';
const PAGE_BODY = [
  '<h2>Womenswear sizing</h2>',
  '<p>Measure yourself and compare the numbers with the table.</p>',
  `<table><thead><tr>${COLUMNS.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>`,
  `<tbody>${ROWS.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table>`,
  '<h2>How to measure</h2>',
  `<img src="${IMAGE}" alt="Where to measure bust, waist and hips" width="600" height="800">`,
  '<p><strong>Bust</strong>: measure at the fullest part of your bust, keeping the tape level.</p>',
].join('');

const Q = {
  state: `query Prd19State {
    productDefinitions: metafieldDefinitions(first: 50, ownerType: PRODUCT, namespace: "custom") { nodes { key type { name } } }
    variantDefinitions: metafieldDefinitions(first: 50, ownerType: PRODUCTVARIANT, namespace: "custom") { nodes { key type { name } } }
    products(first: 50, query: "tag:qa-test") { nodes { id handle tags variants(first: 20) { nodes { id title } } } }
    shop { taxesIncluded currencyCode }
  }`,
  page: `query Prd19Page { pages(first: 1, query: "handle:${PAGE_HANDLE}") { nodes { id handle isPublished } } }`,
  videos: `query Prd19Videos { files(first: 30, query: "filename:${VIDEO_QUERY}*") { nodes { __typename id fileStatus ... on Video { filename } } } }`,
  refs: 'query Prd19Refs { products(first: 100, query: "status:active") { nodes { id handle } } }',
  define: 'mutation Prd19Define($definition: MetafieldDefinitionInput!) { metafieldDefinitionCreate(definition: $definition) { createdDefinition { id key } userErrors { field message code } } }',
  pageCreate: 'mutation Prd19PageCreate($page: PageCreateInput!) { pageCreate(page: $page) { page { id handle } userErrors { field message code } } }',
  pageDelete: 'mutation Prd19PageDelete($id: ID!) { pageDelete(id: $id) { deletedPageId userErrors { field message code } } }',
  set: 'mutation Prd19Set($metafields: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $metafields) { metafields { key } userErrors { field message code } } }',
};

function run(store, label, variables) {
  mkdirSync(WORK, { recursive: true });
  const queryFile = join(WORK, `${label}.graphql`);
  writeFileSync(queryFile, Q[label]);
  const args = ['store', 'execute', '--store', store, '--query-file', `"${queryFile}"`, '--json', '--no-input'];
  if (variables) {
    const variableFile = join(WORK, `${label}.vars.json`);
    writeFileSync(variableFile, JSON.stringify(variables));
    args.push('--variable-file', `"${variableFile}"`);
  }
  if (Q[label].startsWith('mutation')) args.push('--allow-mutations');
  const res = spawnSync('shopify', args, { shell: true, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  const out = (res.stdout || '').trim();
  let json = null;
  try { json = JSON.parse(out.slice(out.indexOf('{'))); } catch { /* báo ở dưới */ }
  if (!json || json.error || !json.data) throw new Error(`${label}: ${json && json.error ? json.error.message : (res.stderr || out).slice(0, 600)}`);
  const payload = Object.values(json.data)[0];
  if (payload && payload.userErrors && payload.userErrors.length) throw new Error(`${label}: ${JSON.stringify(payload.userErrors)}`);
  return json.data;
}

function readVideos(store) {
  const files = run(store, 'videos').files.nodes.filter((f) => f.__typename === 'Video');
  const waiting = files.filter((f) => f.fileStatus !== 'READY');
  if (!files.length || waiting.length) throw new Error(`Video ${VIDEO_QUERY}*: ${files.length} file, chưa READY: ${waiting.map((f) => f.filename).join(', ') || 'không có'}`);
  files.sort((a, b) => a.filename.localeCompare(b.filename, 'en', { numeric: true }));
  console.log(`INFO ${files.length} video: ${files.map((f) => f.filename).join(', ')}`);
  return files;
}

function create(store) {
  const state = run(store, 'state');
  console.log(`INFO taxesIncluded=${state.shop.taxesIncluded} currency=${state.shop.currencyCode}`);
  const products = new Map(state.products.nodes.filter((p) => p.tags.includes('qa-test')).map((p) => [p.handle, p]));
  const missing = [...Object.keys(PRODUCT_VALUES), ...VARIANT_VALUES.map((v) => v.handle)].filter((h) => !products.has(h));
  if (missing.length) throw new Error(`Thiếu sản phẩm thử: ${[...new Set(missing)].join(', ')} (chạy qa-products.mjs create --only … trước)`);

  for (const d of DEFINITIONS) {
    const known = (d.ownerType === 'PRODUCT' ? state.productDefinitions : state.variantDefinitions).nodes.find((n) => n.key === d.key);
    if (known && known.type.name !== d.type) throw new Error(`custom.${d.key} (${d.ownerType}) đã có với kiểu ${known.type.name}, cần ${d.type}: không tự đổi`);
    if (known) { console.log(`SKIP định nghĩa ${d.ownerType} custom.${d.key}`); continue; }
    run(store, 'define', { definition: { namespace: 'custom', pin: true, ...d } });
    console.log(`OK định nghĩa ${d.ownerType} custom.${d.key}`);
  }

  let page = run(store, 'page').pages.nodes.find((n) => n.handle === PAGE_HANDLE);
  if (page) console.log(`SKIP page ${page.id}`);
  else {
    page = run(store, 'pageCreate', { page: { title: 'QA size chart', handle: PAGE_HANDLE, body: PAGE_BODY, isPublished: true } }).pageCreate.page;
    console.log(`OK page ${page.id}`);
  }

  const actionVideos = readVideos(store);
  const ids = new Map(run(store, 'refs').products.nodes.map((n) => [n.handle, n.id]));
  const resolve = (value) => {
    if (value === PAGE_VALUE) return page.id;
    if (value.videos) return JSON.stringify(actionVideos.slice(0, value.videos).map((v) => v.id));
    if (!value.refs) return value;
    const unknown = value.refs.filter((h) => !ids.has(h));
    if (unknown.length) throw new Error(`Không thấy sản phẩm: ${unknown.join(', ')}`);
    return JSON.stringify(value.refs.map((h) => ids.get(h)));
  };
  const typeOf = Object.fromEntries(DEFINITIONS.map((d) => [d.key, d.type]));
  const metafields = Object.entries(PRODUCT_VALUES).flatMap(([handle, values]) => Object.entries(values).map(([key, value]) => (
    { ownerId: products.get(handle).id, namespace: 'custom', key, type: typeOf[key], value: resolve(value) })));
  for (const v of VARIANT_VALUES) {
    const variant = products.get(v.handle).variants.nodes.find((n) => n.title === v.title);
    if (!variant) throw new Error(`Không thấy biến thể ${v.handle} / ${v.title}`);
    metafields.push({ ownerId: variant.id, namespace: 'custom', key: v.key, type: typeOf[v.key], value: v.value });
  }
  run(store, 'set', { metafields });
  console.log(`OK ${metafields.length} giá trị metafield`);
}

function remove(store) {
  const page = run(store, 'page').pages.nodes.find((n) => n.handle === PAGE_HANDLE);
  if (!page) { console.log('SKIP page (không có)'); return; }
  run(store, 'pageDelete', { id: page.id });
  console.log('DELETED page qa-size-chart');
}

const [mode] = process.argv.slice(2);
const storeIndex = process.argv.indexOf('--store');
const store = storeIndex > 0 ? process.argv[storeIndex + 1] : '';
try {
  if (mode === 'plan') {
    DEFINITIONS.forEach((d) => console.log(`định nghĩa ${d.ownerType} custom.${d.key} (${d.type})`));
    console.log(`page /pages/${PAGE_HANDLE}: ${COLUMNS.length} cột × ${ROWS.length} hàng, 1 ảnh`);
    Object.entries(PRODUCT_VALUES).forEach(([h, v]) => console.log(`${h}: ${Object.keys(v).join(', ')}`));
    VARIANT_VALUES.forEach((v) => console.log(`${v.handle} / ${v.title}: ${v.key}`));
  } else if ((mode === 'create' || mode === 'delete') && store === ALLOWED_STORE) {
    (mode === 'create' ? create : remove)(store);
  } else {
    console.error(`Dùng: node qa/prd19-data.mjs plan | create --store ${ALLOWED_STORE} | delete --store ${ALLOWED_STORE}`);
    process.exit(2);
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
