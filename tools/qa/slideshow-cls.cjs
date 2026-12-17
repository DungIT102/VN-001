// Cách chạy (từ tools/): STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 node qa/slideshow-cls.cjs [runs=2] [outFile.json] [fixtures=qa-slideshow-video,qa-slideshow-6]
// AC-T04-P1 (slideshow, có JS thật): với mỗi fixture × image_size (fit_screen, adapt; transparent_header=true) × 1440/375 × overlay/classic scrollbar:
// chặn webfont, module carousel-slider.js + slide-video.js nạp trễ 2 s (route), rồi chuyển 3 slide (next x3, chờ 1,2 s mỗi lần),
// bấm Pause rồi Play (nếu có), cuộn 3000px chèn cuối body. Ghi mọi entry layout-shift (tổng / không-input / có-input), nguồn, pha.
// Sửa TẠM templates/index.<fixture>.json (settings của section "main"), chờ upload, probe class slideshow--<mode>, TRẢ LẠI nguyên byte trong finally.
const fs = require('fs');
const nodePath = require('path');
const { openPreview } = require('./preview.cjs');

const OBS = () => {
  window.__ls = { entries: [], marks: [] };
  const desc = (n) => { if (!n || n.nodeType !== 1) return n ? '#text(' + (n.parentElement ? n.parentElement.tagName.toLowerCase() : '') + ')' : null; const c = typeof n.className === 'string' ? n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (c ? '.' + c : ''); };
  const rc = (r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    window.__ls.entries.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => ({ node: desc(s.node), prev: rc(s.previousRect), cur: rc(s.currentRect) })) });
  } }).observe({ type: 'layout-shift', buffered: true });
};
const r5 = (n) => +n.toFixed(5);

(async () => {
  const [, , runsArg = '2', outFile = '', fixArg = 'qa-slideshow-video,qa-slideshow-6'] = process.argv;
  const runs = +runsArg;
  const out = { summary: [], sources: [], fixtureRestored: {} };
  for (const fx of fixArg.split(',')) {
    const file = nodePath.join(__dirname, '..', '..', 'templates', 'index.' + fx + '.json');
    const orig = fs.readFileSync(file);
    try {
      for (const sizeMode of ['fit_screen', 'adapt']) {
        const j = JSON.parse(orig.toString('utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
        j.sections.main.settings = Object.assign({}, j.sections.main.settings, { transparent_header: true, image_size: sizeMode });
        fs.writeFileSync(file, JSON.stringify(j, null, 2));
        await new Promise((r) => setTimeout(r, 7000));
        for (const mode of ['overlay', 'classic']) {
          const launchOptions = mode === 'classic' ? { ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--disable-features=OverlayScrollbar'] } : {};
          for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
            for (let run = 1; run <= runs; run++) {
              const path = '/?view=' + fx;
              const { browser, context, page } = await openPreview({ path, viewport, launchOptions });
              await page.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', '1'); } catch (e) {} });
              await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
              await context.route(/(carousel-slider|slide-video)\.js/, async (r) => { await new Promise((x) => setTimeout(x, 2000)); r.continue().catch(() => {}); });
              await page.addInitScript(OBS);
              await page.reload({ waitUntil: 'load' });
              await page.waitForTimeout(3000); // modules nạp trễ xong
              const probe = await page.evaluate(() => ({ cls: (document.querySelector('.slideshow') || {}).className || null, def: !!customElements.get('carousel-slider'), hasPause: !!document.querySelector('.slideshow .carousel__pause'), videos: document.querySelectorAll('video').length, pbar: !!document.querySelector('#PBarNextFrameWrapper') }));
              await page.addStyleTag({ content: '#PBarNextFrameWrapper{display:none!important}' });
              await page.keyboard.press('Escape');
              if (!probe.cls || !probe.cls.includes('slideshow--' + sizeMode)) throw new Error('fixture chưa áp ' + sizeMode + ': ' + JSON.stringify(probe));
              await page.evaluate(() => { const s = document.createElement('div'); s.style.height = '3000px'; document.body.appendChild(s); window.scrollTo(0, 0); });
              await page.waitForTimeout(300);
              const mark = (l) => page.evaluate((x) => window.__ls.marks.push({ label: x, t: performance.now() }), l);
              for (let i = 1; i <= 3; i++) { await mark('next' + i); await page.locator('.slideshow .carousel__next').first().click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(1200); }
              const vid = await page.evaluate(() => [...document.querySelectorAll('video')].map((v) => ({ paused: v.paused, t: +v.currentTime.toFixed(2) })));
              const hasPause = probe.hasPause;
              if (hasPause) {
                await mark('pause'); await page.locator('.slideshow .carousel__pause').first().click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(500);
                await mark('play'); await page.locator('.slideshow .carousel__pause').first().click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(500);
              }
              await mark('end');
              const { entries, marks } = await page.evaluate(() => ({ entries: window.__ls.entries, marks: window.__ls.marks }));
              const phases = {};
              for (const e of entries) {
                let phase = 'load', ms = 0;
                for (const m of marks) if (e.t >= m.t) { phase = m.label; ms = Math.round(e.t - m.t); }
                if (phase === 'end') phase = 'after-end';
                phases[phase] = phases[phase] || { all: 0, noInput: 0, input: 0, n: 0 };
                phases[phase].all += e.v; phases[phase].n++; e.input ? (phases[phase].input += e.v) : (phases[phase].noInput += e.v);
                out.sources.push({ fx, sizeMode, mode, vw: viewport.width, run, phase, ms, v: r5(e.v), hadRecentInput: e.input, src: e.src });
              }
              for (const k of Object.keys(phases)) for (const q of ['all', 'noInput', 'input']) phases[k][q] = r5(phases[k][q]);
              out.summary.push({ fx, sizeMode, mode, vw: viewport.width, run, total: r5(entries.reduce((a, e) => a + e.v, 0)), noInput: r5(entries.filter((e) => !e.input).reduce((a, e) => a + e.v, 0)), withInput: r5(entries.filter((e) => e.input).reduce((a, e) => a + e.v, 0)), count: entries.length, videos: vid, hasPause, def: probe.def, phases });
              await browser.close();
            }
          }
        }
      }
    } finally {
      fs.writeFileSync(file, orig);
      out.fixtureRestored[fx] = Buffer.compare(fs.readFileSync(file), orig) === 0;
    }
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(out)); else console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
