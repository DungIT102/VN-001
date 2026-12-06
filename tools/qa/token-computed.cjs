/**
 * token-computed.cjs — FR-TOKENS Task.02 / AC-T02-N1: chụp computed trước/sau rồi so.
 * Chạy từ thư mục tools/ (env STORE_PASSWORD bắt buộc cho capture):
 *   STORE_PASSWORD=... node qa/token-computed.cjs capture <out.json> [chromium|firefox|webkit]
 *   node qa/token-computed.cjs compare <before.json> <after.json>
 * Đo ở 1440 và 375 trên /?view=qa-overlay-dialog và /?view=qa-carousel:
 *  - mỗi <dialog>: transition-duration/timing-function của .overlay-dialog__panel (mang --stf-od-motion) và của dialog,
 *    width panel, ::backdrop background-color + backdrop-filter (mở dialog bằng nút [command=show-modal] hoặc showModal()).
 *  - mỗi .carousel: ::before opacity chấm thường/hiện tại, color controls, nền nút prev/next/pause, nền dải chấm.
 * Màu chuẩn hóa thành [r,g,b,a] (rgba(), rgb(), color(srgb ...)); so rgb sai số <=1, alpha <=0.005. Chuỗi gốc vẫn lưu (khóa *_raw).
 * compare: in các khóa lệch; thoát mã 1 nếu có lệch.
 */
const fs = require('fs');

function parseColor(s) {
  if (!s) return null;
  let m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].replace('/', ' ').split(/[\s,]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  m = s.match(/^color\(srgb\s+([^)]+)\)$/);
  if (m) {
    const p = m[1].replace('/', ' ').split(/\s+/).filter(Boolean).map(Number);
    return [Math.round(p[0] * 255), Math.round(p[1] * 255), Math.round(p[2] * 255), p.length > 3 ? p[3] : 1];
  }
  return null;
}
const col = (s) => ({ rgba: parseColor(s), raw: s });

async function capture(out, browserName) {
  const { openPreview } = require('./preview.cjs');
  const result = {};
  for (const vw of [1440, 375]) {
    const viewport = { width: vw, height: vw === 1440 ? 900 : 812 };
    // dialogs
    {
      const { browser, page } = await openPreview({ path: '/?view=qa-overlay-dialog', browserName, viewport });
      const ids = await page.$$eval('dialog[id]', (d) => d.map((x) => x.id));
      for (const id of ids) {
        const btn = page.locator(`[commandfor="${id}"][command="show-modal"]`).first();
        if (await btn.count()) await btn.click(); else await page.evaluate((i) => document.getElementById(i).showModal(), id);
        await page.waitForTimeout(600);
        const r = await page.evaluate((i) => {
          const d = document.getElementById(i);
          const p = d.querySelector('.overlay-dialog__panel');
          const cs = getComputedStyle(d), cp = getComputedStyle(p), cb = getComputedStyle(d, '::backdrop');
          return {
            open: d.open && d.matches(':modal'), cls: d.className.split(' ').filter((c) => c.startsWith('overlay-dialog--')).join(' '),
            dialog_duration: cs.transitionDuration, dialog_timing: cs.transitionTimingFunction,
            panel_duration: cp.transitionDuration, panel_timing: cp.transitionTimingFunction,
            panel_width: cp.width, dialog_width: cs.width,
            backdrop_bg: cb.backgroundColor, backdrop_filter: cb.backdropFilter,
          };
        }, id);
        r.backdrop_bg = col(r.backdrop_bg);
        result[`dlg|${vw}|${id}`] = r;
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
      await browser.close();
    }
    // carousels
    {
      const { browser, page } = await openPreview({ path: '/?view=qa-carousel', browserName, viewport });
      const n = await page.locator('.carousel').count();
      for (let i = 0; i < n; i++) {
        const r = await page.evaluate((i) => {
          const c = document.querySelectorAll('.carousel')[i];
          const g = (el, pseudo, prop) => (el ? getComputedStyle(el, pseudo)[prop] : null);
          const dots = [...c.querySelectorAll('.carousel__dot')];
          const cur = dots.find((d) => d.getAttribute('aria-current') === 'true');
          const plain = dots.find((d) => d.getAttribute('aria-current') !== 'true');
          return {
            cls: c.className.replace(/\s+/g, ' ').trim(),
            dots: dots.length,
            dot_before_opacity: g(plain, '::before', 'opacity'),
            dot_current_before_opacity: g(cur, '::before', 'opacity'),
            controls_color: g(c.querySelector('.carousel__controls'), null, 'color'),
            prev_bg: g(c.querySelector('.carousel__prev'), null, 'backgroundColor'),
            next_bg: g(c.querySelector('.carousel__next'), null, 'backgroundColor'),
            pause_bg: g(c.querySelector('.carousel__pause'), null, 'backgroundColor'),
            dots_bg: g(c.querySelector('.carousel__dots'), null, 'backgroundColor'),
          };
        }, i);
        for (const k of ['controls_color', 'prev_bg', 'next_bg', 'pause_bg', 'dots_bg']) r[k] = col(r[k]);
        result[`car|${vw}|${i}`] = r;
      }
      await browser.close();
    }
  }
  fs.writeFileSync(out, JSON.stringify(result, null, 2));
  console.log('ghi', out, Object.keys(result).length, 'mục');
}

function same(a, b) {
  if (a && typeof a === 'object' && 'rgba' in a) {
    if (!a.rgba || !b.rgba) return a.raw === b.raw;
    return a.rgba.every((v, i) => Math.abs(v - b.rgba[i]) <= (i < 3 ? 1 : 0.005));
  }
  if (typeof a === 'string' && typeof b === 'string' && /^-?[\d.]+$/.test(a) && /^-?[\d.]+$/.test(b)) return Math.abs(a - b) <= 0.005;
  return a === b;
}

function compare(fa, fb) {
  const A = JSON.parse(fs.readFileSync(fa, 'utf8')), B = JSON.parse(fs.readFileSync(fb, 'utf8'));
  let diffs = 0, total = 0;
  for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) {
    if (!A[key] || !B[key]) { console.log('THIẾU', key); diffs++; continue; }
    for (const p of Object.keys(A[key])) {
      total++;
      if (!same(A[key][p], B[key][p])) { diffs++; console.log('LỆCH', key, p, JSON.stringify(A[key][p]), '->', JSON.stringify(B[key][p])); }
    }
  }
  console.log(`so ${total} giá trị, lệch ${diffs}`);
  process.exit(diffs ? 1 : 0);
}

const [mode, a, b] = process.argv.slice(2);
if (mode === 'capture') capture(a, b || 'chromium').catch((e) => { console.error(e); process.exit(1); });
else if (mode === 'compare') compare(a, b);
else { console.error('dùng: capture <out.json> [engine] | compare <before.json> <after.json>'); process.exit(2); }
