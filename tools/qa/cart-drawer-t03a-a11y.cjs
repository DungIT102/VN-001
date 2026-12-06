/**
 * cart-drawer-t03a-a11y.cjs — PRD-07 AC-T03a-A1: mo drawer bang thao tac that tu icon gio header (Enter, Space, click),
 * dong bang Esc/nut X/backdrop, focus tra ve icon, focus trap (Tab/Shift+Tab), AX icon (CDP), axe (dong/mo), ring focus sau click.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/cart-drawer-t03a-a11y.cjs <out.json>
 * Chi chromium.
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const axe = async (page) => { let b = new AxeBuilder({ page }).withTags(TAGS); EXC.forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) })); };
const ae = (page) => page.evaluate(() => { const a = document.activeElement; const d = document.querySelector('cart-drawer dialog'); return { tag: a.tagName, cls: (typeof a.className === 'string' ? a.className : '').slice(0, 50), label: a.getAttribute('aria-label'), trigger: a.hasAttribute('data-cart-drawer-trigger'), inDialog: !!(d && d.contains(a)), open: !!(d && d.open), scrollY: Math.round(scrollY) }; });
(async () => {
  const out = { steps: [] }; const log = (s, v) => { out.steps.push({ s, ...v }); console.log(s, JSON.stringify(v)); };
  const { browser, context, page } = await openPreview({ path: '/?view=qa-cart-drawer', viewport: { width: 1440, height: 900 } });
  try {
    await seedCart(page, { lines: 2 });
    await page.reload({ waitUntil: 'load' }); await sleep(800);
    const trig = page.locator('[data-cart-drawer-trigger]').first();
    out.attrs = await trig.evaluate((e) => ({ role: e.getAttribute('role'), hp: e.getAttribute('aria-haspopup'), html: e.outerHTML.slice(0, 400) }));
    const cdp = await context.newCDPSession(page); await cdp.send('Accessibility.enable');
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    out.ax = nodes.filter((n) => n.name && /cart/i.test(n.name.value || '') && n.role && n.role.value !== 'StaticText' && n.role.value !== 'InlineTextBox').slice(0, 4).map((n) => ({ role: n.role.value, name: n.name.value, props: (n.properties || []).map((p) => p.name + '=' + JSON.stringify(p.value.value)) }));
    console.log('AX', JSON.stringify(out.ax));
    out.axeClosed = await axe(page); console.log('axe closed', JSON.stringify(out.axeClosed));
    const dlg = page.locator('cart-drawer dialog[open]');
    const focusIcon = async () => { await trig.focus(); };
    // 1 Enter
    await focusIcon(); await page.keyboard.press('Enter'); await sleep(500); log('enter-open', await ae(page));
    out.axeOpen = await axe(page); console.log('axe open', JSON.stringify(out.axeOpen));
    // focus trap
    const seq = []; for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); const a = await ae(page); seq.push(a.inDialog ? 'in:' + a.tag + '.' + a.cls.split(' ')[0] : 'OUT:' + a.tag); }
    log('tab-forward', { seq, escaped: seq.some((x) => x.startsWith('OUT')) });
    const seq2 = []; for (let i = 0; i < 25; i++) { await page.keyboard.press('Shift+Tab'); const a = await ae(page); seq2.push(a.inDialog ? 'in' : 'OUT:' + a.tag); }
    log('tab-backward', { escaped: seq2.some((x) => x.startsWith('OUT')) });
    await page.keyboard.press('Escape'); await sleep(500); log('esc-close', await ae(page));
    // 2 Space
    await focusIcon(); const y0 = await page.evaluate(() => scrollY); await page.keyboard.press('Space'); await sleep(500); log('space-open', await ae(page));
    const a1 = await page.evaluate(() => scrollY); out.spaceScroll = [y0, a1];
    await page.locator('cart-drawer dialog[open] .overlay-dialog__close').click(); await sleep(500); log('x-close(mouse)', { ...(await ae(page)), focusVisible: await page.evaluate(() => document.activeElement.matches(':focus-visible')) });
    // 3 click open, backdrop close
    await trig.click(); await sleep(500); log('click-open', await ae(page));
    await page.mouse.click(30, 450); await sleep(500); log('backdrop-close', { ...(await ae(page)), focusVisible: await page.evaluate(() => document.activeElement.matches(':focus-visible')) });
    // ring after mouse close
    out.ringAfterMouse = await page.evaluate(() => { const cs = getComputedStyle(document.activeElement); return { outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, fv: document.activeElement.matches(':focus-visible') }; });
    // keyboard-opened then X by keyboard
    await focusIcon(); await page.keyboard.press('Enter'); await sleep(500);
    await page.evaluate(() => document.querySelector('cart-drawer dialog[open] .overlay-dialog__close').focus()); await page.keyboard.press('Enter'); await sleep(500);
    log('x-close(keyboard)', { ...(await ae(page)), focusVisible: await page.evaluate(() => document.activeElement.matches(':focus-visible')) });
    // no duplicate ids / still works 2nd cycle
    await page.keyboard.press('Enter'); await sleep(500); log('reopen-enter', await ae(page)); await page.keyboard.press('Escape'); await sleep(400); log('reclose', await ae(page));
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(process.argv[2] || 'cart-drawer-t03a.json', JSON.stringify(out, null, 1));
  await browser.close();
})();
