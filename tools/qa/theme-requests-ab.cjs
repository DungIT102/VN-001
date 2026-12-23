// theme-requests-ab.cjs — danh sách file theme tải lúc mở trang, so giữa 2 theme cùng store (chưa tương tác, chờ 3 s sau load).
// Chạy (từ tools/): STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/theme-requests-ab.cjs <themeA> <themeB> "/,/products/x" [width=1440]
// Mỗi vế là id theme HOẶC địa chỉ theme dev (http://127.0.0.1:9250). Dùng theme dev: gọi thẳng store hay bị 429 (docs/progress.md, Lỗi lặp).
// So theo tên file (bỏ số theme và ?v=); bỏ script nền tảng Shopify, ảnh và font. Thoát 0 nếu B không có file nào ngoài A, 1 nếu có, 2 nếu lỗi.
const { spawnSync } = require('child_process');
const [, , themeA, themeB, pathList, width = '1440'] = process.argv;

async function collect(paths, viewportWidth) {
  const { openPreview, safeGoto, STORE, THEME_ID } = require('./preview.cjs');
  const result = {};
  for (const path of paths) {
    const { browser, page } = await openPreview({ path, viewport: { width: +viewportWidth, height: 900 } });
    const files = [];
    page.on('request', (request) => {
      if (!['script', 'stylesheet', 'fetch', 'xhr'].includes(request.resourceType())) return;
      const url = new URL(request.url());
      const sections = url.searchParams.get('sections') || url.searchParams.get('section_id');
      if (/\/t\/\d+\/(assets|compiled_assets)\//.test(url.pathname)) files.push(url.pathname.split('/').pop());
      else if (sections) files.push(`sections:${sections}`);
    });
    await safeGoto(page, process.env.QA_BASE ? STORE + path : `${STORE}${path}?preview_theme_id=${THEME_ID}&pb=0`, { waitUntil: 'load' });
    await page.waitForTimeout(3000);
    const themeId = await page.evaluate(() => window.Shopify?.theme?.id);
    if (!process.env.QA_BASE && String(themeId) !== String(THEME_ID)) throw new Error(`${path}: theme ${themeId}, cần ${THEME_ID}`);
    result[path] = files.sort();
    await browser.close();
  }
  return result;
}

function run(theme) {
  const child = spawnSync(process.execPath, [__filename, '--collect', pathList, width], {
    encoding: 'utf8',
    env: { ...process.env, ...(theme.startsWith('http') ? { QA_BASE: theme } : { QA_BASE: '', PREVIEW_THEME_ID: theme }) },
  });
  const line = (child.stdout || '').split('\n').find((text) => text.startsWith('RESULT'));
  if (!line) {
    console.error(child.stderr);
    process.exit(2);
  }
  return JSON.parse(line.slice(6));
}

function compare() {
  const before = run(themeA);
  const after = run(themeB);
  let hasNew = false;
  for (const path of Object.keys(after)) {
    const rest = [...before[path]];
    const added = after[path].filter((file) => {
      const index = rest.indexOf(file);
      if (index < 0) return true;
      rest.splice(index, 1);
      return false;
    });
    if (added.length) hasNew = true;
    console.log(`${path} A ${before[path].length} B ${after[path].length} thêm [${added}] bớt [${rest}]`);
    console.log(`  B: ${after[path].join(', ')}`);
  }
  process.exit(hasNew ? 1 : 0);
}

if (themeA === '--collect') {
  collect(themeB.split(','), pathList)
    .then((result) => console.log(`RESULT${JSON.stringify(result)}`))
    .catch((error) => {
      console.error(error.message);
      process.exit(2);
    });
} else compare();
