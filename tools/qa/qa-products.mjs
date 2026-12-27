// Tạo / xóa bộ sản phẩm thử (tag `qa-test`) trên store dev để trả nợ kiểm dữ liệu
// (PRD-08c, PRD-14). Chạy qua Shopify CLI `shopify store execute` (Admin GraphQL 2026-10).
//
// Cách chạy (từ tools/):
//   node qa/qa-products.mjs plan                 → in danh sách sản phẩm sẽ tạo, KHÔNG gọi store
//   node qa/qa-products.mjs create --store <x>.myshopify.com
//   node qa/qa-products.mjs delete --store <x>.myshopify.com   → xóa mọi sản phẩm tag qa-test + collection qa-test
//   thêm --only qa-ten-sizes,qa-over-250 để (handle: qa-one-image, qa-ten-sizes, qa-eleven-sizes, qa-six-sizes, qa-seven-sizes, qa-three-options, qa-sold-out, qa-over-250, qa-no-media, qa-video, qa-unit-price, qa-price-range-rating, qa-five-images, qa-stock-states, qa-support, qa-action, qa-3d, qa-3d-only)
//    chỉ tạo/xóa các handle đó (xóa --only giữ collection)
//   node qa/qa-products.mjs status --store <x> --only qa-3d   → in loại và trạng thái từng media, chờ READY (hỏi tối đa 6 lần)
//   delete … --plan  → chỉ in thứ sẽ xóa, KHÔNG xóa
// Mô hình 3D và video tải lên (qa-3d, qa-3d-only): file mẫu CC0 tự tải về thư mục tạm, rồi gửi lên qua stagedUploadsCreate.
// Trước đó người dùng xác thực MỘT lần (mở trình duyệt):
//   shopify store auth --store <x>.myshopify.com --scopes read_products,write_products,read_locations,read_inventory,write_inventory,read_publications,write_publications,read_markets_home
// File tạm ghi vào tools/qa/.state/qa-products/ (gitignored). Không ghi bí mật.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TAG = 'qa-test';
const PRICE = '50.00';
const IN_STOCK = 10;
const CDN = 'https://cdn.shopify.com/s/files/1/0941/6605/7256/files/';
const DRESS = (color, n) => `${CDN}product-01-0${color}-0${n}-Short_sequinned_strappy_dress.jpg`;
const BAG = (n) => `${CDN}product-30-0${n}-Beadedhandbag.jpg`;
const DRESS_CATEGORY = 'gid://shopify/TaxonomyCategory/aa-1-4';
const SIZES_10 = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
const WORK = join(dirname(fileURLToPath(import.meta.url)), '.state', 'qa-products');

// File ảnh DÙNG CHUNG với sản phẩm thật: alt gửi ở đây ghi đè alt của họ (lỗi 2026-12-22), nên luôn gửi đúng alt gốc.
const ORIGINAL_ALT = [[/product-01-01-/, 'Short sequinned strappy dress chocolate'], [/product-01-02-/, 'Short sequinned strappy dress black'], [/product-30-/, '']];
const image = (url) => {
  const known = ORIGINAL_ALT.find(([pattern]) => pattern.test(url));
  if (!known) throw new Error('Thiếu alt gốc cho ' + url);
  return { originalSource: url, alt: known[1], contentType: 'IMAGE' };
};
const VIDEO_URL = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
// File mẫu, đều CC0: Khronos glTF-Sample-Assets (Models/WaterBottle/LICENSE.md), mdn/interactive-examples (LICENSE).
const SAMPLES = {
  model: { file: 'WaterBottle.glb', mimeType: 'model/gltf-binary', resource: 'MODEL_3D',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/WaterBottle/glTF-Binary/WaterBottle.glb' },
  video: { file: 'flower.mp4', mimeType: 'video/mp4', resource: 'VIDEO',
    url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4' },
};
// Mục media là chuỗi (ảnh), { video: url } (EXTERNAL_VIDEO) hoặc { sample: 'model' | 'video', alt } (file tải lên; không có alt thì để trống).
const mediaFile = (m, alt, uploads) => {
  if (typeof m === 'string') return image(m);
  if (m.sample) return { originalSource: uploads.get(m), contentType: SAMPLES[m.sample].resource, ...(m.alt ? { alt: m.alt } : {}) };
  return { originalSource: m.video, alt, contentType: 'EXTERNAL_VIDEO' };
};
const MEDIA_POLLS = 6;
const MEDIA_POLL_MS = 30000;

// Mỗi mục: nợ kiểm mà sản phẩm phục vụ, option, ảnh, tồn kho theo biến thể.
const PRODUCTS = [
  { handle: 'qa-one-image', title: 'QA One image', proves: 'PRD-08c AC-T02a-N1 (1 ảnh, không chia vùng; 1 biến thể → nút "+")',
    options: [], images: [BAG(1)], stock: () => IN_STOCK },
  { handle: 'qa-ten-sizes', title: 'QA Ten sizes', proves: 'PRD-08c AC-T01b-N1/AC-T02b-N2 (lưới đủ 10 size); PRD-14 AC-T02a-N1 (hết hàng một phần: Chocolate/M = 0)',
    linkedColor: true, options: [['Color', ['Chocolate Floral Sequin', 'Black']], ['Size', SIZES_10]],
    images: [1, 2, 3, 4, 5].map((n) => DRESS(1, n)).concat([1, 2, 3, 4, 5].map((n) => DRESS(2, n))),
    variantImage: (v) => DRESS(v[0] === 'Black' ? 2 : 1, 1),
    stock: (v) => (v[0] === 'Chocolate Floral Sequin' && v[1] === 'M' ? 0 : IN_STOCK) },
  { handle: 'qa-eleven-sizes', title: 'QA Eleven sizes', proves: 'PRD-08c (>10 size → chỉ icon quick view)',
    options: [['Size', SIZES_10.concat(['6XL'])]], images: [1, 2, 3].map((n) => DRESS(1, n)), stock: () => IN_STOCK },
  { handle: 'qa-six-sizes', title: 'QA Six sizes', proves: 'PRD-08d AC-T02-N1 (dưới 48em: 6 size = trần, lưới 3×2 hiện; nhãn dài 2XL)',
    options: [['Size', SIZES_10.slice(1, 7)]], images: [1, 2].map((n) => DRESS(1, n)), stock: () => IN_STOCK },
  { handle: 'qa-seven-sizes', title: 'QA Seven sizes', proves: 'PRD-08d AC-T02-N1 (dưới 48em: 7 size > trần → ẩn lưới, chỉ quick view; ≥ 48em lưới hiện)',
    options: [['Size', SIZES_10.slice(1, 8)]], images: [1, 2].map((n) => DRESS(2, n)), stock: () => IN_STOCK },
  { handle: 'qa-three-options', title: 'QA Three options', proves: 'PRD-08c (3 option → chỉ icon quick view)',
    options: [['Color', ['Chocolate', 'Black']], ['Size', ['S', 'M']], ['Material', ['Cotton', 'Linen']]],
    images: [1, 2].map((n) => DRESS(2, n)), stock: () => IN_STOCK },
  // exclude: tổ hợp KHÔNG tạo biến thể (khác hết hàng: biến thể không tồn tại)
  { handle: 'qa-missing-combo', title: 'QA Missing combo', proves: 'PRD-17b AC-T01-N2 vế tổ hợp không tồn tại; PRD-14 AC-T02a-N1 ca 3 (Black/L không có biến thể)',
    options: [['Color', ['Chocolate', 'Black']], ['Size', ['S', 'M', 'L']]], exclude: (v) => v[0] === 'Black' && v[1] === 'L',
    images: [1, 2].map((n) => DRESS(2, n)), stock: () => IN_STOCK },
  { handle: 'qa-sold-out', title: 'QA Sold out', proves: 'PRD-08c + PRD-14 (hết hàng toàn bộ: ẩn "+"/lưới, giữ badge)',
    options: [['Size', ['S', 'M', 'L']]], images: [2, 3].map((n) => BAG(n)), stock: () => 0 },
  { handle: 'qa-over-250', title: 'QA Over 250 variants', proves: 'PRD-08c (>250 biến thể: đổi màu → ẩn lưới, mua qua quick view)',
    linkedColor: true, options: [['Color', 26], ['Size', SIZES_10]],
    images: [1, 2].map((n) => DRESS(1, n)), stock: () => IN_STOCK },
  { handle: 'qa-price-range-rating', title: 'QA Price range rating', proves: 'FIX-32 card_show_price_range (giá biến thể khác nhau → "From") + card_show_rating (metafield reviews.rating 4.5/5, rating_count 12)',
    options: [['Size', ['S', 'M', 'L']]], images: [BAG(3)], stock: () => IN_STOCK,
    price: (v) => ({ S: '200000', M: '250000', L: '300000' })[v[0]],
    metafields: [
      { namespace: 'reviews', key: 'rating', type: 'rating', value: JSON.stringify({ value: '4.5', scale_min: '1.0', scale_max: '5.0' }) },
      { namespace: 'reviews', key: 'rating_count', type: 'number_integer', value: '12' },
    ] },
  { handle: 'qa-five-images', title: 'QA Five images', proves: 'PRD-19a T03-N1/N3 (5 ảnh, 3 màu gắn ảnh 1, 3, 5: đảo ảnh lưới có ô lẻ cuối)',
    options: [['Color', ['Rust', 'Black', 'Sand']]], images: [1, 2, 3, 4, 5].map((n) => DRESS(1, n)),
    variantImage: (v) => DRESS(1, { Rust: 1, Black: 3, Sand: 5 }[v[0]]), stock: () => IN_STOCK },
  { handle: 'qa-stock-states', title: 'QA Stock states', proves: 'PRD-19b T01a (tồn kho 50 / 3 / 0 / không theo dõi / 0 cho bán tiếp / 20; S và M có giá so sánh)',
    options: [['Size', ['XS', 'S', 'M', 'L', 'XL', '2XL']]], images: [DRESS(1, 1)],
    stock: (v) => ({ XS: 50, S: 3, M: 0, L: 0, XL: 0, '2XL': 20 })[v[0]],
    untracked: (v) => v[0] === 'L', oversell: (v) => v[0] === 'XL',
    compareAt: (v) => (['S', 'M'].includes(v[0]) ? '69.00' : null) },
  // Gói định kỳ gắn riêng sau khi tạo (nhóm gói "QA subscription" của app Shopify Subscriptions), script này không gắn
  { handle: 'qa-plan-sold-out', title: 'QA Plan sold out', proves: 'E24, FIX-51 (vừa có gói định kỳ vừa có cỡ hết hàng: S hết, M và L còn)',
    options: [['Size', ['S', 'M', 'L']]], images: [DRESS(1, 1)], stock: (v) => (v[0] === 'S' ? 0 : IN_STOCK) },
  // Đổi biến thể gọi section_id không kèm view: templateSuffix để máy chủ trả đúng block của templates/product.qa-support.json
  { handle: 'qa-support', title: 'QA Support', proves: 'PRD-19c (hết hàng chọn được, tổ hợp không tồn tại Black/L, SKU, pickup)',
    options: [['Color', ['Black', 'Red']], ['Size', ['S', 'M', 'L']]], exclude: (v) => v[0] === 'Black' && v[1] === 'L',
    images: [DRESS(2, 1)], stock: (v) => (['Black/S', 'Red/M'].includes(v.join('/')) ? IN_STOCK : 0),
    sku: (v) => ('QA-SUP-' + v.join('-')).toUpperCase(), templateSuffix: 'qa-support' },
  // Cùng biến thể với qa-support, mẫu trang khác (templates/product.qa-action.json); ảnh chỉ khớp màu Black
  { handle: 'qa-action', title: 'QA Action', proves: 'PRD-19d (See it in action, Style it with, thanh mua dính)',
    options: [['Color', ['Black', 'Red']], ['Size', ['S', 'M', 'L']]], exclude: (v) => v[0] === 'Black' && v[1] === 'L',
    images: [DRESS(2, 1), DRESS(2, 2)], stock: (v) => (['Black/S', 'Red/M'].includes(v.join('/')) ? IN_STOCK : 0),
    sku: (v) => ('QA-ACT-' + v.join('-')).toUpperCase(), templateSuffix: 'qa-action' },
  // Biến thể ĐẦU (1 L) không phải giá thấp nhất: thẻ phải in đơn vị của 500 ml, giá đang hiện
  { handle: 'qa-unit-price', title: 'QA Unit price', proves: 'FIX-37 (giá theo đơn vị: hai số đo khác nhau, một biến thể không có số đo)',
    options: [['Size', ['1 L', '500 ml', 'Sample']]], images: [BAG(2)], stock: () => IN_STOCK,
    price: (v) => ({ '1 L': '200000', '500 ml': '120000', Sample: '250000' })[v[0]],
    compareAt: (v) => (v[0] === '500 ml' ? '150000' : null),
    unitPrice: (v) => ({ '1 L': { quantityValue: 1, quantityUnit: 'L', referenceValue: 1, referenceUnit: 'L' }, '500 ml': { quantityValue: 500, quantityUnit: 'ML', referenceValue: 100, referenceUnit: 'ML' } })[v[0]] },
  { handle: 'qa-no-media', title: 'QA No media', proves: 'PRD-17a main-product (0 ảnh/0 media, 1 biến thể, có hàng)',
    options: [], images: [], stock: () => IN_STOCK },
  { handle: 'qa-video', title: 'QA Video', proves: 'PRD-17a main-product (media: ảnh, video ngoài, ảnh; slide video ở giữa)',
    options: [], images: [BAG(1), { video: VIDEO_URL }, BAG(2)], stock: () => IN_STOCK },
  { handle: 'qa-3d', title: 'QA 3D', proves: 'product-3d-media (ảnh, 3D có alt, ảnh, YouTube, 3D không alt, video tải lên)',
    options: [], images: [BAG(1), { sample: 'model', alt: 'Water bottle' }, BAG(2), { video: VIDEO_URL }, { sample: 'model' }, { sample: 'video', alt: 'Flower' }],
    stock: () => IN_STOCK },
  { handle: 'qa-3d-only', title: 'QA 3D only', proves: 'product-3d-media (media duy nhất là mô hình 3D)',
    options: [], images: [{ sample: 'model', alt: 'Water bottle' }], stock: () => IN_STOCK },
];

const combos = (options) => options.reduce((acc, [, values]) => acc.flatMap((a) => values.map((v) => a.concat([v]))), [[]]);

// Màu có swatch: theme nhận option màu theo swatch (product-card.liquid), nên Color phải gắn metafield
// shopify.color-pattern. Dùng lại metaobject màu mà sản phẩm thật của store đã dùng (colors: Map tên → gid).
function resolveOptions(p, colors) {
  const opts = p.options.length ? p.options : [['Title', ['Default Title']]];
  if (!p.linkedColor) return opts;
  const names = [...colors.keys()];
  return opts.map(([name, values]) => {
    if (name !== 'Color') return [name, values];
    const picked = typeof values === 'number' ? names.slice(0, values) : values;
    if (picked.some((v) => !colors.has(v))) throw new Error(`${p.handle}: thiếu metaobject màu cho ${picked.join(', ')}`);
    return [name, picked];
  });
}

function productInput(p, locationId, colors, uploads) {
  const opts = resolveOptions(p, colors);
  const linked = (optionName) => p.linkedColor && optionName === 'Color';
  return {
    title: p.title, handle: p.handle, tags: [TAG], status: 'ACTIVE',
    ...(p.metafields ? { metafields: p.metafields } : {}),
    ...(p.templateSuffix ? { templateSuffix: p.templateSuffix } : {}),
    ...(p.linkedColor ? { category: DRESS_CATEGORY } : {}),
    productOptions: opts.map(([name, values]) => (linked(name)
      ? { name, linkedMetafield: { namespace: 'shopify', key: 'color-pattern', values: values.map((v) => colors.get(v)) } }
      : { name, values: values.map((v) => ({ name: v })) })),
    files: p.images.map((m, i) => mediaFile(m, `${p.title} ${i + 1}`, uploads)),
    variants: combos(opts).filter((v) => !(p.exclude && p.exclude(v))).map((v) => {
      const isUntracked = Boolean(p.untracked && p.untracked(v));
      const variant = {
        optionValues: v.map((name, i) => (linked(opts[i][0])
          ? { optionName: opts[i][0], linkedMetafieldValue: colors.get(name) }
          : { optionName: opts[i][0], name })),
        price: p.price ? p.price(v) : PRICE,
        inventoryPolicy: p.oversell && p.oversell(v) ? 'CONTINUE' : 'DENY',
        inventoryItem: { tracked: !isUntracked, ...(p.sku ? { sku: p.sku(v) } : {}) },
        ...(isUntracked ? {} : { inventoryQuantities: [{ locationId, name: 'available', quantity: p.stock(v) }] }),
        ...(p.compareAt && p.compareAt(v) ? { compareAtPrice: p.compareAt(v) } : {}),
        ...(p.unitPrice && p.unitPrice(v) ? { showUnitPrice: true, unitPriceMeasurement: p.unitPrice(v) } : {}),
      };
      if (p.variantImage) variant.file = image(p.variantImage(v));
      return variant;
    }),
  };
}

function run(store, query, variables, label) {
  mkdirSync(WORK, { recursive: true });
  const qf = join(WORK, `${label}.graphql`);
  writeFileSync(qf, query);
  const args = ['store', 'execute', '--store', store, '--query-file', `"${qf}"`, '--json', '--no-input'];
  if (variables) {
    const vf = join(WORK, `${label}.vars.json`);
    writeFileSync(vf, JSON.stringify(variables));
    args.push('--variable-file', `"${vf}"`);
  }
  if (/^\s*mutation/.test(query)) args.push('--allow-mutations');
  const res = spawnSync('shopify', args, { shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const out = (res.stdout || '').trim();
  let json;
  try { json = JSON.parse(out.slice(out.indexOf('{'))); } catch { json = null; }
  if (!json || json.error || !json.data) {
    throw new Error(`${label}: ${json && json.error ? json.error.message : (res.stderr || out).slice(0, 600)}`);
  }
  return json.data;
}

const Q = {
  stagedUploads: 'mutation QaStagedUploads($input: [StagedUploadInput!]!) { stagedUploadsCreate(input: $input) { stagedTargets { url resourceUrl parameters { name value } } userErrors { field message } } }',
  media: 'query QaMedia($ids: [ID!]!) { nodes(ids: $ids) { ... on Product { id handle status resourcePublications(first: 10) { nodes { isPublished publication { catalog { title } } } } media(first: 20) { nodes { id alt mediaContentType status mediaErrors { code message } } } } } }',
  setup: 'query QaSetup { locations(first: 5) { nodes { id name isActive } } publications(first: 10) { nodes { id catalog { title } } } collections(first: 1, query: "handle:qa-test") { nodes { id } } }',
  metafieldsSet: 'mutation QaMetafields($metafields: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $metafields) { metafields { key } userErrors { field message code } } }',
  productSet: 'mutation QaProductSet($input: ProductSetInput!) { productSet(input: $input, synchronous: true) { product { id handle variantsCount { count } } userErrors { field message code } } }',
  publish: 'mutation QaPublish($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { field message } } }',
  collection: 'mutation QaCollection($input: CollectionInput!) { collectionCreate(input: $input) { collection { id handle } userErrors { field message } } }',
  colors: 'query QaColors { products(first: 100, query: "-tag:qa-test") { nodes { options { linkedMetafield { key } optionValues { name linkedMetafieldValue swatch { color } } } } } }',
  find: 'query QaFind { products(first: 50, query: "tag:qa-test") { nodes { id handle } } collections(first: 1, query: "handle:qa-test") { nodes { id } } }',
  productDelete: 'mutation QaDelete($input: ProductDeleteInput!) { productDelete(input: $input) { deletedProductId userErrors { field message } } }',
  collectionDelete: 'mutation QaCollectionDelete($input: CollectionDeleteInput!) { collectionDelete(input: $input) { deletedCollectionId userErrors { field message } } }',
};

function assertNoErrors(label, userErrors) {
  if (userErrors && userErrors.length) throw new Error(`${label}: ${JSON.stringify(userErrors)}`);
}

async function sampleBytes(sample) {
  mkdirSync(WORK, { recursive: true });
  const path = join(WORK, sample.file);
  if (!existsSync(path)) {
    const res = await fetch(sample.url);
    if (!res.ok) throw new Error(`Tải ${sample.file}: HTTP ${res.status}`);
    writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  }
  return readFileSync(path);
}

// Trả Map: mục media → resourceUrl. Mỗi mục tải riêng vì alt thuộc về file, không thuộc về sản phẩm.
// Không in url/parameters: chúng chứa chữ ký tải lên.
async function uploadSamples(store, p) {
  const items = p.images.filter((m) => m.sample);
  const uploads = new Map();
  if (!items.length) return uploads;
  const bytes = [];
  for (const m of items) bytes.push(await sampleBytes(SAMPLES[m.sample]));
  const input = items.map((m, i) => {
    const { file, mimeType, resource } = SAMPLES[m.sample];
    return { filename: file, mimeType, resource, fileSize: String(bytes[i].length), httpMethod: 'POST' };
  });
  const staged = run(store, Q.stagedUploads, { input }, `${p.handle}-staged`).stagedUploadsCreate;
  assertNoErrors(`${p.handle}-staged`, staged.userErrors);
  for (const [i, target] of staged.stagedTargets.entries()) {
    const form = new FormData();
    for (const { name, value } of target.parameters) form.append(name, value);
    form.append('file', new Blob([bytes[i]], { type: input[i].mimeType }), input[i].filename);
    const res = await fetch(target.url, { method: 'POST', body: form });
    if (!res.ok) throw new Error(`${p.handle}: gửi ${input[i].filename} lỗi HTTP ${res.status}`);
    uploads.set(items[i], target.resourceUrl);
  }
  return uploads;
}

const isSettled = (m) => m.status === 'READY' || m.status === 'FAILED';

async function reportMedia(store, ids) {
  let products = [];
  for (let poll = 1; poll <= MEDIA_POLLS; poll += 1) {
    products = run(store, Q.media, { ids }, 'media').nodes;
    if (products.every((p) => p.media.nodes.every(isSettled))) break;
    if (poll < MEDIA_POLLS) await new Promise((resolve) => { setTimeout(resolve, MEDIA_POLL_MS); });
  }
  for (const p of products) {
    // Không dùng onlineStoreUrl: store dev trả null cho cả sản phẩm đã đăng
    const isOnline = p.resourcePublications.nodes.some((n) => n.isPublished && n.publication.catalog && /online store/i.test(n.publication.catalog.title));
    console.log(`${p.handle} ${p.id} ${p.status} Online Store: ${isOnline ? 'có' : 'KHÔNG'}`);
    for (const m of p.media.nodes) {
      console.log(`  ${m.mediaContentType} ${m.status} alt=${JSON.stringify(m.alt)} ${m.id}${m.mediaErrors.length ? ' ' + JSON.stringify(m.mediaErrors) : ''}`);
    }
  }
  if (!products.every((p) => p.media.nodes.every((m) => m.status === 'READY'))) process.exitCode = 1;
}

async function status(store) {
  const found = run(store, Q.find, null, 'find').products.nodes;
  console.log(`Sản phẩm tag ${TAG} trên store: ${found.length}`);
  const ids = found.filter(selected).map((p) => p.id);
  if (ids.length) await reportMedia(store, ids);
}

async function create(store) {
  const setup = run(store, Q.setup, null, 'setup');
  const location = setup.locations.nodes.find((l) => l.isActive);
  const online = setup.publications.nodes.find((p) => p.catalog && /online store/i.test(p.catalog.title));
  if (!location || !online) throw new Error('Không tìm thấy location đang hoạt động hoặc kênh Online Store');
  const publish = (id, label) => assertNoErrors(label, run(store, Q.publish, { id, input: [{ publicationId: online.id }] }, label).publishablePublish.userErrors);
  const colors = new Map();
  for (const prod of run(store, Q.colors, null, 'colors').products.nodes) {
    for (const o of prod.options) {
      if (!o.linkedMetafield || o.linkedMetafield.key !== 'color-pattern') continue;
      for (const v of o.optionValues) if (v.swatch && !colors.has(v.name)) colors.set(v.name, v.linkedMetafieldValue);
    }
  }
  const existing = new Set(run(store, Q.find, null, 'find').products.nodes.map((n) => n.handle));
  const withUploads = [];
  for (const p of PRODUCTS.filter(selected)) {
    if (existing.has(p.handle)) { console.log(`SKIP ${p.handle} (đã có)`); continue; }
    const uploads = await uploadSamples(store, p);
    const data = run(store, Q.productSet, { input: productInput(p, location.id, colors, uploads) }, p.handle).productSet;
    assertNoErrors(p.handle, data.userErrors);
    publish(data.product.id, `${p.handle}-publish`);
    // 12-18: productSet trả OK nhưng không lưu metafield reviews.* → đặt lại bằng metafieldsSet
    if (p.metafields) assertNoErrors(`${p.handle}-metafields`, run(store, Q.metafieldsSet, { metafields: p.metafields.map((m) => ({ ...m, ownerId: data.product.id })) }, `${p.handle}-metafields`).metafieldsSet.userErrors);
    console.log(`OK ${p.handle} ${data.product.id} variants=${data.product.variantsCount.count}`);
    if (uploads.size) withUploads.push(data.product.id);
  }
  if (withUploads.length) await reportMedia(store, withUploads);
  // --only: chỉ đụng đúng các sản phẩm được nêu, không tạo collection
  if (!ONLY && !setup.collections.nodes.length) {
    // Dùng input + ruleSet (deprecated nhưng còn chạy ở 2026-10): CollectionCreateInput không có ruleSet.
      const rule = { appliedDisjunctively: false, rules: [{ column: 'TAG', relation: 'EQUALS', condition: TAG }] };
    const c = run(store, Q.collection, { input: { title: 'QA test', handle: 'qa-test', ruleSet: rule } }, 'collection').collectionCreate;
    assertNoErrors('collection', c.userErrors);
    publish(c.collection.id, 'collection-publish');
    console.log(`OK collection /collections/qa-test ${c.collection.id}`);
  }
}

function remove(store) {
  const found = run(store, Q.find, null, 'find');
  if (process.argv.includes('--plan')) {
    for (const p of found.products.nodes.filter(selected)) console.log(`SẼ XÓA ${p.handle} ${p.id}`);
    for (const c of ONLY ? [] : found.collections.nodes) console.log(`SẼ XÓA collection qa-test ${c.id}`);
    return;
  }
  for (const p of found.products.nodes.filter(selected)) {
    assertNoErrors(p.handle, run(store, Q.productDelete, { input: { id: p.id } }, `del-${p.handle}`).productDelete.userErrors);
    console.log(`DELETED ${p.handle}`);
  }
  for (const c of ONLY ? [] : found.collections.nodes) {
    assertNoErrors('collection', run(store, Q.collectionDelete, { input: { id: c.id } }, 'del-collection').collectionDelete.userErrors);
    console.log('DELETED collection qa-test');
  }
}

const [mode] = process.argv.slice(2);
const onlyIdx = process.argv.indexOf('--only');
const ONLY = onlyIdx > 0 ? new Set(process.argv[onlyIdx + 1].split(',')) : null;
function selected(p) { return !ONLY || ONLY.has(p.handle); }
const storeIdx = process.argv.indexOf('--store');
const store = storeIdx > 0 ? process.argv[storeIdx + 1] : '';
if (mode === 'plan') {
  for (const p of PRODUCTS.filter(selected)) {
    const shape = (p.options.length ? p.options : [['Title', ['x']]]).map(([k, v]) => [k, typeof v === 'number' ? Array(v).fill(k) : v]);
    const n = combos(shape).filter((v) => !(p.exclude && p.exclude(v))).length;
    console.log(`${p.handle}: ${n} biến thể, ${p.images.length} media — ${p.proves}`);
  }
} else if (['create', 'status', 'delete'].includes(mode) && /\.myshopify\.com$/.test(store)) {
  await { create, status, delete: remove }[mode](store);
} else {
  console.error('Dùng: node qa/qa-products.mjs plan | create | status | delete [--plan] --store <x>.myshopify.com [--only a,b]');
  process.exit(2);
}
