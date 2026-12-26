/**
 * section-snap.cjs — PRD-31 (00-N1, A-N1): chụp HTML máy chủ và ảnh của section rich-text, slideshow, trust-icons
 * trước và sau khi sửa code, rồi so hai mốc.
 *
 * Cách chạy (từ thư mục gốc dự án; mật khẩu chỉ lấy từ biến môi trường STORE_PASSWORD, qua preview.cjs):
 *   node tools/qa/section-snap.cjs before         chụp code cũ             → <dir>/before
 *   node tools/qa/section-snap.cjs before again   chụp code cũ lần hai     → <dir>/before-again
 *   node tools/qa/section-snap.cjs diff again     so before, before-again  (00-N1)
 *   node tools/qa/section-snap.cjs after          chụp code mới            → <dir>/after
 *   node tools/qa/section-snap.cjs diff           so before, after         (A-N1)
 * Tham số:
 *   --dir=<thư mục>        mặc định tools/qa/.state/prd31-before; script chỉ ghi vào ba thư mục con ở trên
 *   --only=<trang>         một trang: "/" hoặc tên view, ví dụ qa-slideshow-2
 *   --force                cho phép ghi đè mốc before đã có (mất mốc này là không chụp lại được sau khi đổi code)
 *   --templates=<thư mục>  nơi đọc index.json, index.<view>.json; mặc định templates/ của dự án
 * Env của preview.cjs: QA_BASE, STORE_URL, PREVIEW_THEME_ID. Hai mốc phải chụp cùng một địa chỉ gốc.
 * Mã thoát: 0 không khác (hoặc chụp xong) · 1 có khác · 2 lỗi môi trường, thiếu dữ liệu, sai tham số.
 *
 * LUẬT CHUẨN HÓA (áp cho cả hai bên lúc so; file .html lưu trên đĩa là bản gốc):
 *   1. template--<số>__ → template--N__ : Shopify cấp số cho template, đổi khi template được tải lên lại.
 *   2. ?v=<số> của URL có /assets/ → ?v=V : mã phiên bản Shopify gắn khi tải asset lên. KHÔNG áp cho ảnh
 *      trong /files/: ở đó v đổi nghĩa là file ảnh đã đổi.
 *   3. nonce="…" → nonce="N" : sinh mới ở mỗi phản hồi.
 *   4. value của input authenticity_token → "T" : mã chống giả mạo sinh mới ở mỗi phản hồi.
 *   5. Khoảng trắng GIỮA các thuộc tính trong một thẻ → một dấu cách: trình duyệt bỏ qua. Thiếu hẳn dấu cách vẫn là khác.
 * KHÔNG chuẩn hóa: thứ tự thuộc tính, khoảng trắng trong chữ và trong giá trị thuộc tính, id của block, tham số ảnh.
 * BỎ QUA CÓ ĐẾM: role, tabindex, aria-* của section slideshow khi cả hai bên chỉ có một slide (A-N1).
 *
 * Để ảnh lặp lại được: reduced motion, ẩn mọi thứ ngoài section (header dính, thanh xem trước), nạp và giải mã hết ảnh,
 * video dừng ở khung đầu, chỉ nhận khi hai lần chụp liền nhau giống hệt. Không đạt thì thoát 2.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, STORE, THEME_ID, QA_BASE } = require('./preview.cjs');
// playwright-core bundles pngjs, so no new package is needed
const { PNG } = require('../node_modules/playwright-core/lib/utilsBundle.js');

const REPO = path.resolve(__dirname, '../..');
const WIDTHS = { 375: 812, 1440: 900 };
const TYPES = ['rich-text', 'slideshow', 'trust-icons'];
// qa-rich-text renders the rich-text SNIPPET through its own test section, not sections/rich-text.liquid
const TARGET_TYPES = [...TYPES, 'qa-rich-text'];
const PAGES = [
  '/', 'qa-rich-text', 'qa-slideshow', 'qa-slideshow-2', 'qa-slideshow-6',
  'qa-slideshow-adapt-video', 'qa-slideshow-video-1', 'qa-trust-icons',
  // The only template that contains sections/rich-text.liquid
  'qa-home-h1',
];
const MEDIA_TIMEOUT_MS = 20000;
const STABLE_TRIES = 8;
const STABLE_GAP_MS = 250;
const MAX_DIFF_LINES = 20;
const MAX_LINE_CHARS = 220;
const MAX_LCS_CELLS = 4e6;

const EXIT_SAME = 0;
const EXIT_DIFFERENT = 1;
const EXIT_ENVIRONMENT = 2;

const pageFileName = (name) => (name === '/' ? 'index' : name);
const pagePath = (name) => (name === '/' ? '/' : `/?view=${name}`);

// ---------- Tham số ----------

function parseArgs(argv) {
  const options = { dir: path.join(__dirname, '.state', 'prd31-before'), templates: path.join(REPO, 'templates'), pages: PAGES, force: false };
  const words = [];
  for (const arg of argv) {
    const [, key, value] = arg.match(/^--(dir|only|templates)=(.+)$/) || [];
    if (key === 'only') options.pages = [value === 'index' ? '/' : value];
    else if (key) options[key] = path.resolve(value);
    else if (arg === '--force') options.force = true;
    else words.push(arg);
  }
  const command = words.join(' ');
  if (!['before', 'before again', 'after', 'diff', 'diff again'].includes(command)) {
    throw new Error(`Lệnh không hợp lệ: "${argv.join(' ')}". Dùng: before | before again | after | diff | diff again [--dir=] [--only=] [--force]`);
  }
  const unknown = options.pages.filter((name) => !PAGES.includes(name));
  if (unknown.length) throw new Error(`Không có trang "${unknown}". Các trang: ${PAGES.join(', ')}`);
  return { ...options, command };
}

// ---------- Template: section nào phải có trên trang ----------

function readTemplate(dir, name) {
  const file = path.join(dir, name === '/' ? 'index.json' : `index.${name}.json`);
  if (!fs.existsSync(file)) throw new Error(`THIẾU TEMPLATE ${file} (trang ${name})`);
  const json = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
  return json.order
    .filter((key) => !json.sections[key].disabled)
    .map((key) => ({ key, type: json.sections[key].type }));
}

function readTemplates({ templates, pages }) {
  const expected = new Map(pages.map((name) => [name, readTemplate(templates, name)]));
  for (const [name, sections] of expected) {
    if (!sections.some(({ type }) => TARGET_TYPES.includes(type))) throw new Error(`Trang ${name}: template có 0 section cần chụp`);
  }
  const found = new Set([...expected.values()].flat().map(({ type }) => type));
  const uncovered = TYPES.filter((type) => !found.has(type));
  if (pages.length === PAGES.length && uncovered.length) throw new Error(`Không trang nào có section: ${uncovered.join(', ')}`);
  return expected;
}

// ---------- Đọc HTML ----------

/** Splits HTML into tags, text, comments and raw script/style content; joining every `raw` gives the input back. */
function tokenize(html) {
  const pattern = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b(?:"[^"]*"|'[^']*'|[^>"'])*>|<(\/?)([a-zA-Z][^\s\/>]*)(?:"[^"]*"|'[^']*'|[^>"'])*>/gi;
  const tokens = [];
  let position = 0;
  const pushText = (end) => { if (end > position) tokens.push({ kind: 'text', raw: html.slice(position, end), start: position }); };
  for (let match = pattern.exec(html); match; match = pattern.exec(html)) {
    const [raw, rawElement, slash, name] = match;
    pushText(match.index);
    const kind = raw.startsWith('<!--') ? 'comment' : slash ? 'close' : 'open';
    tokens.push({ kind, raw, start: match.index, name: (rawElement || name || '').toLowerCase() });
    position = pattern.lastIndex;
    if (!rawElement) continue;
    // Raw text runs up to its own closing tag, whatever "<" it contains
    const rest = html.slice(position).search(new RegExp(`</${rawElement}`, 'i'));
    const end = rest < 0 ? html.length : position + rest;
    pushText(end);
    position = end;
    pattern.lastIndex = end;
  }
  pushText(html.length);
  return tokens;
}

/** Server HTML of every template section, keyed by its key in the template file. */
function extractSections(html) {
  const tokens = tokenize(html);
  const sections = new Map();
  tokens.forEach((token, index) => {
    const [, id, key] = (token.kind === 'open' && token.raw.match(/\sid="(shopify-section-template--\d+__([^"]+))"/)) || [];
    if (!id) return;
    let depth = 0;
    const last = tokens.slice(index).find(({ kind, name }) => {
      if (name === token.name) depth += { open: 1, close: -1 }[kind] || 0;
      return depth === 0;
    });
    if (!last) throw new Error(`Section ${key}: không tìm thấy thẻ đóng trong HTML máy chủ`);
    sections.set(key, { id, html: html.slice(token.start, last.start + last.raw.length) });
  });
  return sections;
}

// ---------- Chụp ----------

/** Makes every picture and video of the section show one fixed state; returns what could not be loaded. */
async function freezeMedia(section, timeout) {
  const limit = (promise, label) => Promise.race([
    promise.then(() => null, () => label),
    new Promise((resolve) => setTimeout(resolve, timeout, label)),
  ]);
  const once = (target, type) => new Promise((resolve) => target.addEventListener(type, resolve, { once: true }));
  const freezeVideo = async (video) => {
    const loads = video.autoplay || video.preload !== 'none' || video.readyState > 0;
    video.autoplay = false;
    video.pause();
    video.addEventListener('play', () => video.pause());
    // preload="none" and never played: only the poster is visible, there is no frame to seek
    if (!loads) return;
    if (video.readyState < 2) await once(video, 'loadeddata');
    const seeked = once(video, 'seeked');
    video.currentTime = 0;
    await seeked;
  };
  const images = [...section.querySelectorAll('img')].filter((img) => img.currentSrc || img.src || img.srcset);
  images.forEach((img) => { img.loading = 'eager'; });
  const failed = await Promise.all([
    limit(document.fonts.ready, 'font'),
    ...images.map((img) => limit(img.decode(), `ảnh ${img.currentSrc || img.src}`)),
    ...[...section.querySelectorAll('video')].map((video) => limit(freezeVideo(video), `video ${video.currentSrc}`)),
  ]);
  return failed.filter(Boolean);
}

/** Hides everything outside the section without moving it, so a sticky header or a preview bar cannot enter the picture. */
function isolateSection(section) {
  const mark = 'data-section-snap-hidden';
  document.querySelectorAll(`[${mark}]`).forEach((el) => el.removeAttribute(mark));
  if (!document.getElementById('section-snap-style')) {
    const style = document.createElement('style');
    style.id = 'section-snap-style';
    style.textContent = `[${mark}] { opacity: 0 !important; transition: none !important; animation: none !important; }`;
    document.head.append(style);
  }
  for (let el = section; el !== document.body; el = el.parentElement) {
    [...el.parentElement.children].filter((sibling) => sibling !== el).forEach((sibling) => sibling.setAttribute(mark, ''));
  }
  // The top layer ignores the opacity of its ancestors
  document.querySelectorAll('dialog[open], [popover]').forEach((el) => { if (!section.contains(el)) el.setAttribute(mark, ''); });
}

async function shootSection(page, id, label) {
  const section = page.locator(`[id="${id}"]`);
  if ((await section.count()) !== 1) throw new Error(`${label}: DOM có ${await section.count()} phần tử #${id}`);
  const box = await section.boundingBox();
  if (!box || box.width < 1 || box.height < 1) return null;
  await section.scrollIntoViewIfNeeded();
  // A data: image is inside the HTML: a broken one (fixture qa-rich-text) is broken in every run and still enters the picture
  const failed = (await section.evaluate(freezeMedia, MEDIA_TIMEOUT_MS)).filter((name) => !name.startsWith('ảnh data:'));
  if (failed.length) throw new Error(`${label}: chưa tải xong ${failed.join(', ')}`);
  await section.evaluate(isolateSection);
  await settle(page);
  let previous = await section.screenshot({ animations: 'disabled' });
  for (let attempt = 0; attempt < STABLE_TRIES; attempt += 1) {
    await page.waitForTimeout(STABLE_GAP_MS);
    const current = await section.screenshot({ animations: 'disabled' });
    if (current.equals(previous)) return current;
    previous = current;
  }
  throw new Error(`${label}: ảnh vẫn đổi sau ${STABLE_TRIES} lần chụp`);
}

/** Opens the page and returns the HTML the server sent, before any script ran. */
async function loadServerHtml(page, name) {
  const target = pagePath(name);
  const url = QA_BASE ? STORE + target : `${STORE}${target}${target.includes('?') ? '&' : '?'}preview_theme_id=${THEME_ID}`;
  const response = await safeGoto(page, url, { waitUntil: 'domcontentloaded' });
  if (new URL(page.url()).pathname.startsWith('/password')) throw new Error(`Trang ${name}: bị đẩy về trang mật khẩu`);
  if (!response || response.status() !== 200) throw new Error(`Trang ${name}: mã ${response ? response.status() : 'không có phản hồi'}`);
  const html = await response.text();
  await page.waitForLoadState('load');
  return html;
}

function assertSections(name, sections, expected) {
  const found = [...sections.keys()].join(', ');
  const wanted = expected.map(({ key }) => key).join(', ');
  if (!sections.size) throw new Error(`Trang ${name}: 0 section tìm thấy`);
  if (found !== wanted) throw new Error(`Trang ${name}: section trên trang [${found}] khác template [${wanted}] (template chưa lên theme?)`);
}

async function snapPage(page, name, width, expected, outDir) {
  await page.setViewportSize({ width: Number(width), height: WIDTHS[width] });
  const sections = extractSections(await loadServerHtml(page, name));
  assertSections(name, sections, expected);
  const entries = [];
  for (const { key, type } of expected.filter((section) => TARGET_TYPES.includes(section.type))) {
    const { id, html } = sections.get(key);
    const image = await shootSection(page, id, `Trang ${name}, ${width}, section ${key}`);
    const base = `${pageFileName(name)}.${width}.${key}`;
    fs.writeFileSync(path.join(outDir, `${base}.html`), html);
    if (image) fs.writeFileSync(path.join(outDir, `${base}.png`), image);
    entries.push({ key, type, html: `${base}.html`, image: image ? `${base}.png` : null });
  }
  return entries;
}

const manifestFile = (dir) => path.join(dir, 'manifest.json');
const readManifest = (dir) => (fs.existsSync(manifestFile(dir)) ? JSON.parse(fs.readFileSync(manifestFile(dir), 'utf8')) : null);

/** Drops the pages about to be taken from an earlier snapshot, so an interrupted run never leaves old and new mixed. */
function prepareManifest(outDir, { pages, command, force }) {
  const old = readManifest(outDir);
  const taken = old ? pages.filter((name) => old.pages[name]) : [];
  if (command === 'before' && taken.length && !force) {
    throw new Error(`${outDir} đã có mốc của ${taken.join(', ')}. Chụp code cũ lần hai: "before again". Thay mốc: thêm --force`);
  }
  if (old && old.base !== STORE && taken.length < Object.keys(old.pages).length) {
    throw new Error(`${outDir} chụp ở ${old.base}, lần này là ${STORE}: chụp lại đủ trang hoặc dùng --dir khác`);
  }
  for (const name of taken) {
    Object.values(old.pages[name]).flat().flatMap(({ html, image }) => [html, image]).filter(Boolean)
      .forEach((file) => fs.rmSync(path.join(outDir, file), { force: true }));
    delete old.pages[name];
  }
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = { base: STORE, pages: old ? old.pages : {} };
  fs.writeFileSync(manifestFile(outDir), JSON.stringify(manifest, null, 1));
  return manifest;
}

async function snap(options) {
  const expected = readTemplates(options);
  const outDir = path.join(options.dir, options.command.replace(' ', '-'));
  const manifest = prepareManifest(outDir, options);
  const { browser, page } = await openPreview({
    path: pagePath(options.pages[0]),
    viewport: { width: 1440, height: WIDTHS[1440] },
    contextOptions: { reducedMotion: 'reduce', deviceScaleFactor: 1 },
    noPopup: true,
  });
  let total = 0;
  try {
    for (const [name, sections] of expected) {
      const byWidth = {};
      for (const width of Object.keys(WIDTHS)) {
        byWidth[width] = await snapPage(page, name, width, sections, outDir);
        total += byWidth[width].length;
        const empty = byWidth[width].filter(({ image }) => !image).map(({ key }) => key);
        console.log(`chụp ${name} @${width}: ${byWidth[width].length} section${empty.length ? `, không có chiều cao: ${empty.join(', ')}` : ''}`);
      }
      manifest.pages[name] = byWidth;
      fs.writeFileSync(manifestFile(outDir), JSON.stringify(manifest, null, 1));
    }
  } finally {
    await browser.close();
  }
  console.log(`XONG ${options.command}: ${expected.size} trang × ${Object.keys(WIDTHS).length} cỡ, ${total} lượt section → ${outDir}`);
  return EXIT_SAME;
}

// ---------- So HTML ----------

function normalizeTag(raw) {
  let tag = raw
    .replace(/"[^"]*"|'[^']*'|\s+/g, (part) => (/^\s/.test(part) ? ' ' : part))
    .replace(/ (?=\/?>$)/, '')
    .replace(/ nonce="[^"]*"/, ' nonce="N"');
  if (/ name="authenticity_token"/.test(tag)) tag = tag.replace(/ value="[^"]*"/, ' value="T"');
  return tag;
}

/** One line per tag or text. With `skipAria`, role, tabindex and aria-* move from `text` to `skipped`. */
function toLines(html, skipAria) {
  const stable = html
    .replace(/template--\d+__/g, 'template--N__')
    .replace(/(\/assets\/[^"'\s?]+\?v=)\d+/g, '$1V');
  return tokenize(stable).map(({ kind, raw }) => {
    if (kind !== 'open') return { text: raw, skipped: new Map() };
    const skipped = new Map();
    let text = normalizeTag(raw);
    if (skipAria) {
      text = text.replace(/"[^"]*"|'[^']*'| (role|tabindex|aria-[\w-]+)(?:=("[^"]*"|'[^']*'|[^\s>]+))?(?=[ \/>])/gi, (part, name, value) => {
        if (!name) return part;
        skipped.set(name.toLowerCase(), value || '');
        return '';
      });
    }
    return { text, skipped };
  });
}

/** Pairs equal lines (longest common subsequence) and lists the rest as removed or added. */
function alignLines(a, b) {
  let head = 0;
  while (head < a.length && head < b.length && a[head].text === b[head].text) head += 1;
  let tail = 0;
  while (tail < Math.min(a.length, b.length) - head && a[a.length - 1 - tail].text === b[b.length - 1 - tail].text) tail += 1;
  const pairs = a.slice(0, head).map((line, i) => [line, b[i]]);
  for (let i = tail; i > 0; i -= 1) pairs.push([a[a.length - i], b[b.length - i]]);
  const left = a.slice(head, a.length - tail);
  const right = b.slice(head, b.length - tail);
  const changes = [];
  const drop = (line) => changes.push(`- ${line.text}`);
  const add = (line) => changes.push(`+ ${line.text}`);
  if (left.length * right.length > MAX_LCS_CELLS) {
    left.forEach(drop);
    right.forEach(add);
    return { pairs, changes };
  }
  const common = Array.from({ length: left.length + 1 }, () => new Uint32Array(right.length + 1));
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      common[i][j] = left[i].text === right[j].text ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && left[i].text === right[j].text) pairs.push([left[i++], right[j++]]);
    else if (j >= right.length || (i < left.length && common[i + 1][j] >= common[i][j + 1])) drop(left[i++]);
    else add(right[j++]);
  }
  return { pairs, changes };
}

function listSkipped(pairs) {
  return pairs.flatMap(([before, after]) => [...new Set([...before.skipped.keys(), ...after.skipped.keys()])]
    .filter((name) => before.skipped.get(name) !== after.skipped.get(name))
    .map((name) => `${name}: ${before.skipped.get(name) ?? '(không có)'} → ${after.skipped.get(name) ?? '(không có)'}  ở ${before.text}`));
}

const countSlides = (html) => tokenize(html)
  .filter(({ kind, raw }) => kind === 'open' && /\sclass="(?:[^"]*\s)?carousel__slide(?:\s[^"]*)?"/.test(raw)).length;

function compareHtml(type, before, after) {
  const skipAria = type === 'slideshow' && countSlides(before) === 1 && countSlides(after) === 1;
  const { pairs, changes } = alignLines(toLines(before, skipAria), toLines(after, skipAria));
  return { changes, skipped: listSkipped(pairs) };
}

// ---------- So ảnh ----------

function compareImages(fileBefore, fileAfter) {
  if (!fileBefore && !fileAfter) return null;
  if (!fileBefore || !fileAfter) return `section ${fileBefore ? 'mất' : 'có thêm'} chiều cao, không còn so được ảnh`;
  const before = PNG.sync.read(fs.readFileSync(fileBefore));
  const after = PNG.sync.read(fs.readFileSync(fileAfter));
  const width = Math.max(before.width, after.width);
  const height = Math.max(before.height, after.height);
  let points = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const isShared = x < before.width && x < after.width && y < before.height && y < after.height;
      const isSame = isShared && before.data.readUInt32BE((y * before.width + x) * 4) === after.data.readUInt32BE((y * after.width + x) * 4);
      if (!isSame) points += 1;
    }
  }
  if (!points) return null;
  const size = (image) => `${image.width}×${image.height}`;
  const resized = size(before) === size(after) ? '' : `, kích thước ${size(before)} → ${size(after)}`;
  return `${points} điểm khác (${((points / (width * height)) * 100).toFixed(4)}%)${resized}`;
}

// ---------- So hai mốc ----------

const shorten = (line) => {
  const text = line.replace(/\r?\n/g, '\\n');
  return text.length > MAX_LINE_CHARS ? `${text.slice(0, MAX_LINE_CHARS)}…` : text;
};

function reportSection(label, html, image) {
  if (html.skipped.length) {
    console.log(`BỎ QUA ${label}: ${html.skipped.length} thuộc tính role/tabindex/aria-* (slideshow một slide)`);
    html.skipped.forEach((line) => console.log(`    ${shorten(line)}`));
  }
  if (html.changes.length) {
    console.log(`KHÁC HTML ${label}: ${html.changes.length} dòng`);
    html.changes.slice(0, MAX_DIFF_LINES).forEach((line) => console.log(`    ${shorten(line)}`));
    if (html.changes.length > MAX_DIFF_LINES) console.log(`    … còn ${html.changes.length - MAX_DIFF_LINES} dòng`);
  }
  if (image) console.log(`KHÁC ẢNH ${label}: ${image}`);
}

function loadPair({ dir, command, pages }) {
  const names = ['before', command === 'diff again' ? 'before-again' : 'after'];
  const [before, after] = names.map((name) => {
    const manifest = readManifest(path.join(dir, name));
    const missing = pages.filter((page) => !manifest?.pages[page]);
    if (missing.length) throw new Error(`Mốc ${path.join(dir, name)} thiếu trang: ${missing.join(', ')}`);
    return { ...manifest, dir: path.join(dir, name) };
  });
  if (before.base !== after.base) throw new Error(`Hai mốc chụp ở hai địa chỉ khác nhau: ${before.base}, ${after.base}`);
  return { before, after };
}

function diffPage(name, width, before, after) {
  const file = (side, entry, field) => entry[field] && path.join(side.dir, entry[field]);
  const listA = before.pages[name][width];
  const listB = after.pages[name][width];
  const describe = (list) => list.map(({ key, type }) => `${key}:${type}`).join(', ');
  if (describe(listA) !== describe(listB)) {
    console.log(`KHÁC trang ${name} @${width}: danh sách section [${describe(listA)}] → [${describe(listB)}]`);
    return { compared: 0, different: 1, skipped: 0 };
  }
  const total = { compared: listA.length, different: 0, skipped: 0 };
  listA.forEach((entry, index) => {
    const read = (side, item) => fs.readFileSync(file(side, item, 'html'), 'utf8');
    const html = compareHtml(entry.type, read(before, entry), read(after, listB[index]));
    const image = compareImages(file(before, entry, 'image'), file(after, listB[index], 'image'));
    reportSection(`trang ${name} @${width}, section ${entry.key} (${entry.type})`, html, image);
    total.skipped += html.skipped.length;
    if (html.changes.length || image) total.different += 1;
  });
  return total;
}

function diff(options) {
  const { before, after } = loadPair(options);
  const total = { compared: 0, different: 0, skipped: 0 };
  for (const name of options.pages) {
    for (const width of Object.keys(WIDTHS)) {
      const result = diffPage(name, width, before, after);
      Object.keys(total).forEach((key) => { total[key] += result[key]; });
    }
  }
  console.log(`${total.different ? 'CÓ KHÁC' : 'KHÔNG KHÁC'}: ${options.pages.length} trang × ${Object.keys(WIDTHS).length} cỡ, so ${total.compared} lượt section, ${total.different} khác, bỏ qua ${total.skipped} thuộc tính`);
  return total.different ? EXIT_DIFFERENT : EXIT_SAME;
}

// ---------- Chạy ----------

/** Playwright prints the typed value in the log of a failed fill, so the password is cut out of every message. */
function redact(message) {
  const password = process.env.STORE_PASSWORD;
  return password ? message.split(password).join('***') : message;
}

(async () => {
  const options = parseArgs(process.argv.slice(2));
  const code = options.command.startsWith('diff') ? diff(options) : await snap(options);
  // preview.cjs sets exitCode 2 when a local file could not be swapped in: keep it
  process.exitCode = process.exitCode || code;
})().catch((error) => {
  // openPreview can throw with its browser still open, which would keep this process alive: exit once the message is written
  process.stderr.write(`LỖI: ${redact(error.message)}\n`, () => process.exit(EXIT_ENVIRONMENT));
});
