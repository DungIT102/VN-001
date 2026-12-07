# site-footer — kế hoạch task (PRD-12b)
Nguồn: `docs/specs/site-footer.md`, `docs/plans/site-footer.md` (ĐÃ CHỐT 2026-12-06, A + 3 mặc định). 2026-12-06, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** đầy đủ. (1) có JS → vi phạm; (2) sửa `newsletter-popup`, `localization-form`, `footer-group.json` → vi phạm; (3) 18 setting, ≥ 4 trạng thái (accordion, lỗi, thành công, rỗng) → vi phạm; (4) không ảnh LCP; (5) không product.
**Rủi ro perf:** (a) không: cuối trang, SVG inline 38×24, cờ 20×15 · (b) CÓ: `footer-accordion.js` defer chạy lúc tải · (c) CÓ: desktop đặt `open` lúc tải, `/cart` rỗng để footer trong viewport · (d) CÓ: footer-group và CSS 3 file nạp mọi trang → perf-auditor cấp block: **có**.
Ước tính 4,5–5,5 ngày, ban đầu, chưa hiệu chỉnh. **Tách 01/02** (gộp ~1,75 và ~1,5 ngày): Được: diff hồi quy popup riêng. Mất: +2 nhánh, +2 lượt review. **Đề xuất: tách.**

| Task | Áp dụng | Agent | File (chủ) | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 01a Tách form | có | liquid-builder | newsletter-form, popup | 0,5–0,75 | `dev` @05f24b0 | `feat/PRD-12b-site-footer-t01a-newsletter-form` |
| 01b Khung | có | liquid-builder | site-footer, social-icons, localization, group | 0,75–1 | 01a | `…-t01b-frame` |
| 02a Style form | có | css-builder | CSS form, popup | 0,5 | 01b | `…-t02a-form-style` |
| 02b Style footer | có | css-builder | CSS footer, social, localization | 0,75–1 | 02a | `…-t02b-content-style` |
| 03 Hành vi | có | js-builder | `footer-accordion.js` | 0,5 | 02b | `…-t03-behavior` |
| 04 Trạng thái | có | css-builder | CSS lỗi/thành công, accordion | 0,5 | 03 | `…-t04-states` |
| 05 i18n | có | liquid-builder | locale | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block | perf-auditor | — | 0,25 | 05 | `perf/PRD-12b-site-footer-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,5 | 05 | `a11y/PRD-12b-site-footer-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 vị trí, cột, hàng dưới | T01b-N1, T01b-N2, T02a-N2, T02b-N1, T02b-N2 | N |
| 2 form, không JS, hai form | T01a-N2, T01b-N3, T04-N1, T04-A1 | N |
| 3 hồi quy popup, header | T01a-N1, T01b-N4, T02a-N1, T04-R1 | N |
| 4 axe, nav/label/list, tương phản, chạm | T01b-A1, T02a-A1, T02b-A1, T05-A1, T07-A1, T07-A3 | A |
| 5 bàn phím, accordion, selector | T03-N1, T03-A1, T07-A2 | A |
| 6 JS, CLS, CSS, DOM | T01b-P1, T02a-P1, T02b-P1, T02b-P2, T03-P1, T04-P1, T06-P1, T06-P2 | P |
| 7 check, validate, preset, base.css, upload | T01a-R1, T01b-R1, T01b-R2, T02a-R1, T02b-R1, T03-R1, T04-R1, T05-R1 | R |
Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
01a → 01b → 02a → 02b → 03 → 04 → 05 → 06 ∥ 07. Không phụ thuộc block chưa merge (`<footer>` ở `layout/theme.liquid:22`, `footer_color_scheme`, trust-icons đã ở `dev`). KHÔNG sửa: `layout/*`, `config/*`, `base.css`, `css-variables`, `text-style-presets`, `overlay-dialog`, `icon`, `assets/*.svg`. Ngoại lệ duy nhất: `assets/newsletter-popup.js` chỉ được sửa ở Task.03b (Biên bản 2026-12-06 "chốt cách 1"); mọi task khác không đụng.
**Fixture** `templates/index.qa-site-footer.json` (Câu hỏi 1), T01b tạo: A preset · B Links 12 mục, không collapse · C 4 block, 2 Links collapse · D Text rỗng + Links không menu · E 0 block, tắt hết hàng dưới. Chỉ 1 instance bật logo (R3).
**Storefront** (§13): ≤ 2 AC hoặc 1 trình duyệt mỗi lượt, trần ~22–24; đặt `localStorage['stf-newsletter-dismissed']` trước khi tải `/`, trừ AC đo popup. Sau `git switch`: `node qa/theme-dev-resync.cjs --log <log> --urls "/,/cart,/?view=qa-site-footer"`.
**MCP (2026-12-06):** `payment_type_svg_tag` in `svg` 38×24 + `<title id="pi-<type>">`; Theme Store cấm đổi màu nút Follow on Shop. Chưa tra được: `posted_successfully?` với hai form, điều kiện "Shop Pay bật", `limit` section, filter trong tham số `render`.

## 3. Chi tiết từng task

### Task.01a — Tách `newsletter-form`
- **Mục tiêu:** form `customer` của popup thành snippet dùng chung; popup không đổi. **Agent:** liquid-builder · 0,5–0,75. **Đầu vào:** kế hoạch §2, §5; `newsletter-popup.liquid:27–73, 103–111`.
- **Làm:** snippet có `{% doc %}`, tham số `id_prefix`, `variant` (`popup`|`inline`), nhãn nút; nhánh lỗi/thành công trong snippet; popup gọi snippet.
- **KHÔNG làm:** CSS, `newsletter-popup.js`, footer.
- **File được phép sửa:** `snippets/newsletter-form.liquid` (mới), `sections/newsletter-popup.liquid` (ngoài CSS), `locales/en.default.json` (chỉ `newsletter_form.*`), `docs/specs/site-footer.md`, `docs/plans/site-footer.md`, `docs/tasks/site-footer.md`.
- **LƯU Ý riêng:**
  1. Bản chuẩn: lead giao functional-qa chụp outerHTML popup 3 trạng thái (mặc định, `?customer_posted=true`, lỗi email) trên `dev` TRƯỚC khi sửa → `docs/reports/site-footer-popup-before/`.
  2. `render` cô lập phạm vi: `popup_posted` không về section → mất `data-posted` (:108), hợp đồng của `newsletter-popup.js:13–28`. Mặc định: `capture` snippet + `contains` một dấu; cách khác báo lead kèm Được/Mất.
  3. Giữ id, thuộc tính, `autofocus` khi lỗi, `contact[tags]`, khóa `newsletter_popup.*`; class cũ giữ, chỉ THÊM `newsletter-form*` (Câu hỏi 2). Filter trong tham số `render`: `assign` trước.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01a-N1 | N | Hồi quy popup: outerHTML 3 trạng thái so bản chuẩn: 0 khác id, thuộc tính, chữ, cấu trúc, `data-posted`; chỉ thêm class `newsletter-form*` | `qa/preview.cjs` 3 trạng thái, diff chuẩn hóa | functional-qa | 3 diff | AC-3 |
| AC-T01a-N2 | N | JS tắt: gửi email lỗi ở popup → trang về có `aria-invalid="true"`, `aria-describedby` trỏ id có thật | Playwright `javaScriptEnabled:false` | functional-qa | HTML | AC-2 |
| AC-T01a-R1 | R | Diff ⊆ danh sách; `newsletter-popup.js` 0 dòng đổi; 0 `<script>` mới; theme check 0 error; `validate_theme` sạch (lỗi MCP = nợ); upload 200; lặp tầng thấp: 0 (không CSS) | lệnh, log | code-reviewer | log | AC-7 |
Nhóm P: 0 `<script>` nằm ở R1. Nhóm A: aria popup không đổi, nằm ở N1/N2. **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md mục 9) đạt, cổng lead qua. **Lượt:** functional-qa, code-reviewer. **Đầu ra:** tham số snippet, class `newsletter-form__*`, cách suy `data-posted`.

### Task.01b — Khung
- **Mục tiêu:** section, 3 local block, hàng dưới, group theo hợp đồng DOM §5. **Agent:** liquid-builder · 0,75–1. **Đầu vào:** T01a; kế hoạch §0, §3–5.
- **Làm:** schema §3–4; chữ mẫu đặt ở `default`, preset chỉ khai giá trị khác default; group: trust-icons rồi site-footer; nhánh `location: 'footer'`; `social-icons`; khóa `t:` tối thiểu; fixture.
- **KHÔNG làm:** CSS, JS, nhánh header/drawer của localization.
- **File được phép sửa:** `sections/site-footer.liquid` (mới, ngoài CSS), `snippets/social-icons.liquid` (mới, ngoài CSS), `snippets/localization-form.liquid` (chỉ nhánh footer), `sections/footer-group.json`, `locales/en.default.json`, `locales/en.default.schema.json`, `templates/index.qa-site-footer.json` (không stage).
- **LƯU Ý riêng:**
  1. Hai form `customer`: kiểm thật (N3); chéo → báo lead ≥ 2 cách (`return_to`/anchor, tag) kèm Được/Mất, KHÔNG tự chọn (kế hoạch §10–12).
  2. `localization-form.liquid:41–47` ép `location` ≠ drawer thành header: thêm nhánh `footer`, cờ `lazy`.
  3. `social_snapchat_link` ↔ `assets/Snap-chat.svg`: ánh xạ tường minh; link rỗng không in.
  5. (P2 dời từ T01a review) `snippets/newsletter-form.liquid:49-50`: xóa nhánh `{% if nf_state == 'success' %}` thừa bên trong `{% form %}` (code chết, bản success thật in ngoài capture :96-98); giữ gán `nf_state` trong form. Sau sửa chụp lại popup default/success (`qa/newsletter-popup-snapshot.cjs`) phải vẫn khớp chuẩn. Được phép sửa snippet này CHỈ cho mục này và lời gọi inline.
  6. (P2 T01a) lỗi ở footer `autofocus` khi tải trang như popup: ghi trong bảng N3 nếu cả hai cùng autofocus.
  4. Màu chỉ qua `color-{{ settings.footer_color_scheme.id }}`; `<h2 class="heading-md">`, chữ `body-md` (bài học trust-icons); `body-sm` chỉ ô/nút. Follow on Shop: không đổi màu nút.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01b-N1 | N | `/`, `/cart`, `/search`: 200; 1 `.site-footer` trong `<footer>` sau `.trust-icons`; block Newsletter, Links, Text; hàng dưới: `© <năm> - <shop>`, Powered by, số logo = `enabled_payment_types`, toggle | `qa/preview.cjs` | code-reviewer | HTML | AC-1 |
| AC-T01b-N2 | N | B: 12 `<li>`; C: 2 `<footer-accordion>`; D: 0 `<nav>`, 0 thẻ rỗng; E: 0 `.site-footer__blocks`, 0 social/logo/powered/toggle; 1 thị trường → 0 toggle; 0 id trùng | HTML A–E | code-reviewer | bảng | AC-1 |
| AC-T01b-N3 | N | `/`: gửi hợp lệ rồi lỗi ở footer và popup (≤ 4 POST) → bảng footer, popup, `data-posted`, `localStorage`. ĐẠT: 0 chéo hoặc người dùng chấp nhận (Biên bản). Captcha → CHƯA KIỂM | Playwright | functional-qa | bảng | AC-2 |
| AC-T01b-N4 | N | outerHTML localization header + drawer (`/`, 1440/375) giống `dev` @05f24b0 | diff | code-reviewer | diff | AC-3 |
| AC-T01b-P1 | P | A: DOM `.site-footer` ≤ 120 node; 0 `<script>`; cờ có width/height + `lazy` | đếm node | code-reviewer | số | AC-6 |
| AC-T01b-A1 | A | A 1440, `/` 375: 3 heading cấp 2; `nav` tên = tiêu đề menu; ô có `<label for>`; list logo, `svg`, link social có tên (1.3.1, 1.1.1, 4.1.2); axe 0 vi phạm trong `.site-footer` | CDP AX + axe | a11y-auditor | JSON | AC-4 |
| AC-T01b-R1 | R | Diff ⊆ danh sách; theme check 0 error; `validate_theme` sạch; upload 200; `shopify_attributes` mỗi block; group khớp preset. Preset trùng default: 0 (`node tools/qa/preset-dupes.cjs sections/site-footer.liquid`) | lệnh, log | code-reviewer | log | AC-7 |
| AC-T01b-R2 | R | Setting mới có lý do (kế hoạch §4); 0 trùng nghĩa `settings_schema.json`; nhãn/`info` khớp ảnh; thêm section ra 3 block | bảng setting → toàn cục | code-reviewer | bảng | DoD 01 |
**Task xong khi:** như T01a. **Lượt:** code-reviewer; functional-qa (N3); a11y-auditor. **Đầu ra:** class `site-footer__*`, id `Footer-<section.id>`, `localization-form__trigger--footer`, fixture.

### Task.02a — Style form
- **Mục tiêu:** dời CSS form chung sang snippet; biến thể `inline` đảo màu (Biên bản mặc định 1). **Agent:** css-builder · 0,5. **Đầu vào:** class T01a.
- **Làm:** luật chung vào `newsletter-form`; popup giữ bố cục riêng; inline: ô + nút một hàng, nền ô `--stf-scheme-text`, chữ `--stf-scheme-bg`.
- **KHÔNG làm:** markup, CSS trạng thái inline (T04), CSS footer.
- **File được phép sửa:** `snippets/newsletter-form.liquid`, `sections/newsletter-popup.liquid` (chỉ `{% stylesheet %}`), `docs/foundation-requests.md`.
- **LƯU Ý riêng:** 1. Luật dời giữ độ đặc hiệu, không dựa thứ tự cascade (CLAUDE §3). 2. Không lặp màu/nền `.color-scheme-N` (`base.css:289–295`). 3. FR-NP-1 (viền scheme-3 < 3:1): inline tính ranh giới bằng nền ô so nền footer.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02a-N1 | N | Popup 1440×900, 375×812, 3 trạng thái: computed ô/nút/lỗi/thành công trùng bản chuẩn; ảnh khác ≤ 0,5% pixel | `newsletter-popup-t04-fid.cjs` | design-fidelity-qa | bảng, ảnh | AC-3 |
| AC-T02a-N2 | N | A 1440 và `/`: ô + nút một hàng, gap `--stf-space-12`, cao `--stf-bh-md`; tỉ lệ rộng ô:nút ≈ 2:1 (form tạm `max-width: 28rem` → ô 291 ±3, nút 145 ±3), nút ≥ bề rộng nội dung; 320: 0 tràn | rect/computed qua `qa/newsletter-form-t02a-fid.cjs` | design-fidelity-qa | bảng | AC-1 |
| AC-T02a-P1 | P | `newsletter-form` ≤ 1,3 KB min (1 KB = 1024 B; người dùng nâng 2026-12-07 ở T04, đo 1198 B); popup + snippet tăng ≤ 0,45 KB (người dùng chốt 2026-12-07 sau lần đo đầu 360 B) | `qa/css-size.cjs` | code-reviewer | byte | AC-6 |
| AC-T02a-A1 | A | Inline scheme-1..4: chữ/placeholder ≥ 4.5:1 (1.4.3); nền ô, nút so nền footer ≥ 3:1; focus ≥ 3:1 (1.4.11) | đổi class, công thức WCAG | a11y-auditor | bảng số | AC-4 |
| AC-T02a-R1 | R | Lặp tầng thấp: 0 khai báo lặp base.css (mục 7 Reset, 8 Kiểu chữ) hoặc `button.liquid`, trừ khai báo có chú thích lý do; 0 hex/px thô; 0 Liquid trong stylesheet | bảng khai báo ↔ dòng base.css | code-reviewer | bảng | AC-7 |
**Task xong khi:** như T01a. **Lượt:** code-reviewer; design-fidelity-qa; a11y-auditor. **Đầu ra:** class biến thể, byte.

### Task.02b — Style footer
- **Mục tiêu:** lưới 3/2/1 cột, kẻ tràn, hàng dưới, social, toggle, accordion tĩnh. **Agent:** css-builder · 0,75–1. **Đầu vào:** DOM T01b; kế hoạch §6; spec §4–6.
- **Làm:** mobile-first `48em`/`75em`; logo 38×24, cờ 20×15 cố định; ≥ 48em hiện danh sách Links cả khi `<details>` đóng (R1).
- **KHÔNG làm:** markup, JS, hover/lỗi/thành công, `text-transform`.
- **File được phép sửa:** `sections/site-footer.liquid`, `snippets/social-icons.liquid`, `snippets/localization-form.liquid` (chỉ luật `--footer`), cả ba chỉ `{% stylesheet %}`; `docs/foundation-requests.md`.
- **LƯU Ý riêng:** 1. Lệch đã chấp nhận (Biên bản): nền #111, chú thích `--stf-scheme-text-secondary`, không in hoa ép. 2. Không lặp màu/nền `.color-scheme-N`, không đặt font-size/line-height (bài học trust-icons T02). 3. 33/27/20/44 → token gần nhất; 78/82 → `--stf-space-80`. 4. Kẻ full-bleed không gây cuộn ngang.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02b-N1 | N | A: 3 cột 1440/1200, 2 cột 1024/768, 1 cột 375/320; kẻ 1 px `--stf-scheme-border` tràn; hàng dưới ≥ 48em quốc gia trái, © + logo phải, < 48em dọc; 1440 so `Footer-Trust icons_01.png` 0 lệch P0/P1; form newsletter 1440 rộng 448 ±2 (ô 287/nút 149 ±4, theo lưới 2fr/1fr) do cột footer giới hạn | rect/computed, ảnh | design-fidelity-qa | bảng, ảnh | AC-1 |
| AC-T02b-N2 | N | B, C, E, chữ 1,5× (DOM tạm) ở 1440/768/320: 0 tràn, 0 chồng | rect, ảnh | design-fidelity-qa | bảng | AC-1 |
| AC-T02b-P1 | P | site-footer ≤ 2,8 KB min (1 KB = 1024 B) (người dùng chốt 2026-12-07 sau lần đo đầu 2676 B), social-icons ≤ 0,3 KB, localization tăng ≤ 0,3 KB (trần ước tính, chốt sau lần đo đầu); 0 animate layout | `qa/css-size.cjs` | code-reviewer | byte | AC-6 |
| AC-T02b-P2 | P | CLS `.site-footer` = 0 lúc tải (chặn font), 1440/375, `/cart` rỗng + A; 0 ứng viên LCP là ảnh/media trong footer (chữ chấp nhận khi footer trong viewport đầu, trang ngắn; Biên bản 2026-12-07) | `qa/site-footer-cls.cjs` (đã có; mẫu `trust-icons-cls.cjs`) | design-fidelity-qa | JSON | AC-6 |
| AC-T02b-A1 | A | Chữ, link, ©, chú thích ≥ 4.5:1 scheme-1..4 (1.4.3); chạm link/social/toggle ≥ 24×24 (2.5.8); 320×568, 320×256: 0 cuộn ngang (1.4.10); focus ≥ 3:1 (1.4.11) | đổi class, rect | a11y-auditor | bảng số | AC-4 |
| AC-T02b-R1 | R | Lặp tầng thấp: 0 khai báo lặp base.css (mục 6 Color Scheme, 7 Reset, 8 Kiểu chữ) hoặc snippet tầng 3, trừ khai báo có chú thích lý do; 0 hex/px thô; luật social/localization đúng snippet | bảng khai báo ↔ dòng base.css | code-reviewer | bảng | AC-7 |
**Task xong khi:** như T01a. **Lượt:** code-reviewer; design-fidelity-qa 2 lượt (N1+N2, P2); a11y-auditor. **Đầu ra:** byte, script CLS, cách hiện danh sách desktop.

### Task.03 — Hành vi
- **Mục tiêu:** `footer-accordion` giữ mở, bỏ summary khỏi focus ở desktop. **Agent:** js-builder · 0,5. **Đầu vào:** markup T01b, CSS T02b.
- **Làm:** custom element, `matchMedia('(min-width: 48em)')`, `AbortController`; `<script defer>` chỉ khi có Links collapse.
- **KHÔNG làm:** CSS, markup ngoài thẻ script, tự quản `aria-expanded`.
- **File được phép sửa:** `assets/footer-accordion.js` (mới), `sections/site-footer.liquid` (chỉ thẻ `<script>`).
- **LƯU Ý riêng:** 1. `inert` trên summary làm `<h2>` mất khỏi cây AX. 2. Mỗi instance một listener; editor nạp lại không nhân đôi. 3. Chỉ ghi DOM khi media đổi. 4. JS đặt `open` ở ≥ 48em (Firefox/Safari cũ không hỗ trợ `::details-content`); CSS T02b đã hiện danh sách ≥ 48em bằng `.site-footer__details::details-content` và ẩn chevron; summary desktop nên ra khỏi thứ tự Tab hoặc vô hiệu (quyết trong T03, báo lead nếu cần Được/Mất) → đã quyết A (Biên bản 2026-12-07): tabindex=-1, không role. 5. (P2 dời từ a11y T02b, 2026-12-07) Hiện tại 1440 summary vẫn là điểm dừng Tab, cao 20, AX `DisclosureTriangle expanded=false` trong khi danh sách đang hiện (4.1.2) → T03 phải xử lý (AC-T03-N1/A1) → đã quyết A (Biên bản 2026-12-07): tabindex=-1, không role; bằng chứng `docs/reports/site-footer-t02b/a11y/a11y.json`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | C: 1440 mọi `details` mở, summary 0 lần nhận Tab; 375 đóng, click/Enter/Space mở; resize đúng; 2 accordion độc lập; Section Rendering ×5: 1 listener/instance, 0 lỗi console | Playwright Chromium + Firefox, CDP | functional-qa | log | AC-5 |
| AC-T03-P1 | P | JS ≤ 0,5 KB gzip; tổng theme ≤ 12,49 KB; C: 1 thẻ `defer`, B/E: 0 | `qa/js-size.cjs`, grep | code-reviewer | số | AC-6 |
| AC-T03-A1 | A | 1440: summary 0 lần nhận Tab (tabindex=-1), trạng thái expanded=true khớp danh sách đang hiện, 3 heading cấp 2 trong cây AX, axe .site-footer 0 vi phạm mới (4.1.2); 375: summary là nút có trạng thái, Enter/Space (2.1.1), 0 bẫy (2.1.2) | CDP AX, bàn phím | a11y-auditor | cây AX | AC-5 |
| AC-T03-R1 | R | `disconnectedCallback` gọi `abort()`; 0 `{% javascript %}`; diff ⊆ danh sách; theme check 0 error | đọc code | code-reviewer | file:dòng | AC-7 |
**Task xong khi:** như T01a. **Lượt:** code-reviewer; functional-qa; a11y-auditor. **Đầu ra:** element, điều kiện nạp, byte.

### Task.03b — Popup bỏ qua trạng thái gửi từ form khác (FIX thiếu từ T03)
- **Mục tiêu:** `?customer_posted=true` hay lỗi sau khi gửi ở form footer không bật modal popup (Biên bản 2026-12-06 dòng 31). **Agent:** js-builder · 0,25. **Đầu vào:** `assets/newsletter-popup.js:13–28`, id form footer. **Nhánh:** `fix/PRD-12b-site-footer-popup-hash` xếp chồng trên `feat/PRD-12b-site-footer-t05-i18n` @1dd4038 (CLAUDE.md §12.3 quy tắc 1).
- **Làm:** trong `connectedCallback`, trước khối `if (posted)`: nếu `location.hash` khác rỗng VÀ ≠ `#NewsletterPopup-Form` thì coi là gửi từ form khác: vẫn `posted == 'success' && nlStore('subscribed', 1)`, KHÔNG `showModal()`, BẮT BUỘC `removeAttribute('open')` (Liquid in `<dialog open>` khi posted: `sections/newsletter-popup.liquid:91,93`; lead sửa 2026-12-07); giữ `return` trước hẹn giờ mở (không bật popup theo giờ ngay sau khi gửi footer); `return` trước cả listener `close` (dialog không mở nên `close` không bắn; lead sửa chữ 2026-12-07 theo review P2-1).
- **KHÔNG làm:** sửa `sections/newsletter-popup.liquid`, snippet, CSS, `footer-accordion.js`; thêm `fetch`; đổi nhánh `designMode`.
- **File được phép sửa:** `assets/newsletter-popup.js` (duy nhất).
- **LƯU Ý riêng:**
  1. Kiểm hash (Grep): `sections/site-footer.liquid:3` `sf_form_prefix = 'Footer-' | append: section.id`, `:26–30` truyền cho `newsletter-form`; `snippets/newsletter-form.liquid:31,39` `nf_form_id = id_prefix + '-Form'` và `{% form 'customer', id: nf_form_id %}`. Vậy hash footer = `#Footer-<section.id>-Form`, popup = `#NewsletterPopup-Form`. Shopify `{% form %}` thêm `#<id>` vào action (Biên bản dòng 31 đã đo thật); chưa kiểm lại bằng trình duyệt: AC-N1 là phép đo thật.
  2. Biên bản chữ "≠ `#NewsletterPopup-Form`" nếu hiểu thô thì hash rỗng cũng bị bỏ qua, trái dòng 199 ("hash rỗng coi như popup"). Làm theo dòng 199: chỉ bỏ qua khi hash KHÔNG rỗng. Lead xác nhận (Câu hỏi bên dưới).
  3. So sánh đúng chuỗi, không so tiền tố `Footer-`: id section có thể đổi; popup là bên so với hash của chính nó.
  4. Editor (`data-design-mode="true"`) return trước khối này: giữ nguyên, không đưa logic hash vào nhánh đó.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03b-N1 | N | Cho `dismissed` đã xóa, khi tải `/?customer_posted=true#Footer-<section.id>-Form`: popup KHÔNG `:modal`, không thuộc tính `open`, `localStorage['stf-newsletter-subscribed']='1'`. Tải `/?customer_posted=true#NewsletterPopup-Form` và `/?customer_posted=true` (không hash): popup `:modal` như bản chuẩn. Nhánh lỗi: tải `/?form_type=customer&utf8=%E2%9C%93#Footer-<section.id>-Form` hoặc gửi email sai ở footer thật (không captcha) → popup không `:modal`; không giả lập được thì ghi CHƯA KIỂM kèm cách thử | Playwright qua `qa/preview.cjs`, `document.querySelector('newsletter-popup dialog').matches(':modal')`; 1440 và 375 | functional-qa | bảng 3–4 URL × (modal, open, subscribed) | AC-2, AC-3 |
| AC-T03b-P1 | P | `newsletter-popup.js` tăng ≤ 120 B min so @1dd4038; tổng JS theme ≤ 12,49 KB gzip (hiện 12,09 KB) | `node qa/js-size.cjs` trước/sau | code-reviewer | hai số byte | AC-6 |
| AC-T03b-A1 | A | Sau khi gửi ở footer (URL footer của N1), `document.activeElement` không nằm trong `newsletter-popup dialog` và `document.querySelector('dialog:modal')` là null; trang không có bẫy focus (2.4.3, 2.1.2) | Playwright đọc `activeElement` sau `load` | functional-qa | log giá trị | AC-4 |
| AC-T03b-R1 | R | Diff của nhánh chỉ gồm `assets/newsletter-popup.js`; `shopify theme check --path .` 0 error; 0 `addEventListener` mới không có `{ signal }`; `data-design-mode="true"` giữ hành vi cũ (select mở, deselect đóng, không đọc hash) | `git diff --stat`, đọc code, theme check | code-reviewer | log, file:dòng | AC-7 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md mục 9) đạt, cổng lead qua. **Lượt:** functional-qa (N1 + A1, MỘT lượt, ≤ 2 AC); code-reviewer (P1 + R1). **Đầu ra:** điều kiện bỏ qua theo hash; byte mới của `newsletter-popup.js`.

### Task.04 — Trạng thái
- **Mục tiêu:** lỗi/thành công inline, accordion, hover. **Agent:** css-builder · 0,5. **Đầu vào:** T02a, T03; trạng thái theo popup (Biên bản).
- **Làm:** CSS lỗi/thành công inline; chevron theo `[open]`; hover; reduced-motion, forced-colors.
- **KHÔNG làm:** Liquid, CSS trạng thái popup, JS.
- **File được phép sửa:** `snippets/newsletter-form.liquid`, `sections/site-footer.liquid` (chỉ `{% stylesheet %}`), `docs/foundation-requests.md`.
- **LƯU Ý riêng:** 1. Chữ lỗi trên nền tối (FR-CD-6): trượt → FR, không hard-code. 2. `autofocus` khi lỗi kéo trang tới footer: đúng. 3. Không animate `height`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | 1440/375 scheme-2: lỗi (dưới hàng ô, không chồng), thành công (thay form), hover, accordion mở/đóng: ảnh từng trạng thái, 0 lệch P0/P1 | Playwright, POST lỗi | design-fidelity-qa | ảnh | AC-2 |
| AC-T04-P1 | P | CLS không do input = 0 khi mở/đóng accordion ×3 ở 375 | script CLS T02b | design-fidelity-qa | JSON | AC-6 |
| AC-T04-A1 | A | Lỗi có chữ (1.4.1); chữ lỗi/thành công ≥ 4.5:1 scheme-1..4 (1.4.3); reduced-motion 0 transition; forced-colors thấy chevron, ô lỗi | đổi class, emulateMedia | a11y-auditor | bảng, ảnh | AC-2, AC-4 |
| AC-T04-R1 | R | Lặp tầng thấp: 0 khai báo lặp base.css (mục 7, 8) hoặc snippet tầng 3, trừ khai báo có chú thích; CSS trạng thái popup 0 dòng đổi | bảng, diff | code-reviewer | bảng | AC-3, AC-7 |
**Task xong khi:** như T01a. **Lượt:** code-reviewer; design-fidelity-qa; a11y-auditor. **Đầu ra:** selector trạng thái.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, rà chuỗi cứng. **Agent:** liquid-builder · 0,25. **Đầu vào:** khóa T01a/b. **Làm:** nhãn/`info`/option dùng `t:`; chuỗi khách qua `t`; chỉ có `en.default*.json`. **KHÔNG làm:** CSS, markup.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, và chỉ chuỗi trong `sections/site-footer.liquid`, `snippets/newsletter-form.liquid`, `snippets/social-icons.liquid`, `snippets/localization-form.liquid`.
- **LƯU Ý riêng:** 1. Tiêu đề, nội dung, chú thích là nội dung merchant. 2. Giữ `newsletter_popup.*`. 3. `t` tự escape (CLAUDE §13). 4. (P2 dời từ T02a, code-reviewer 2026-12-07) Lưới inline `minmax(0,2fr) minmax(max-content,1fr)` (`newsletter-form.liquid:103`): nhãn nút dài 1,5× ở 320 có thể bóp ô email về ~34 px (không cuộn ngang). Đo trong AC chuỗi dài; trượt → css-builder xuống 1 cột ở hẹp (`@container`/`@media`), báo lead nếu vượt trần P1. Chú thích :130 ghi (0,2,0) cho cả `::placeholder` (thực 0,2,1): sửa chữ nếu tiện.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi thô trong 4 file; mọi khóa có trong locale | grep + đối chiếu | code-reviewer | bảng | AC-7 |
| AC-T05-N2 | N | Editor (section + 3 block): 0 khóa thô | ảnh | người dùng | ảnh | AC-7 (CHỜ NGƯỜI) |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320/375: 0 cuộn ngang; tên AX nav/list/social/nút theo khóa | Playwright | a11y-auditor | ariaSnapshot | AC-4 |
| AC-T05-R1 | R | Diff ⊆ danh sách; theme check 0 error (`TranslationKeyExists`) | lệnh | code-reviewer | log | AC-7 |
Nhóm P: không áp dụng (chỉ chuỗi). **Lượt:** code-reviewer, a11y-auditor. **Đầu ra:** danh sách khóa.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25 · `/`, `/cart`, mobile.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Bundle CSS tăng ≤ P1 T02a+T02b + 10%; +1 request JS chỉ khi có collapse; long task `footer-accordion` ≥ 50 ms lúc tải: 0 (CPU ×4) | so `dev`, trace | perf-auditor | bảng | AC-6 |
| AC-T06-P2 | P | Liquid site-footer + snippet, trung vị 5 lần ≤ 6 ms (người dùng chốt 2026-12-07, Biên bản; trước: 3 ms đề xuất) | `qa/liquid-profile-file.cjs` | perf-auditor | JSON | AC-6 |
Lighthouse (Performance ≥ 91, Accessibility = 100) ở mốc template.

### Task.07 — A11y (cấp block)
a11y-auditor · 0,5 · mỗi AC một lượt.
- **LƯU Ý riêng:** NVDA/VoiceOver duyệt con trỏ ảo ở desktop sẽ nghe "nút, đã mở" ở tiêu đề Links (phương án A, T03): người dùng đánh giá chấp nhận được không; không chấp nhận thì chuyển C1 (Biên bản).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe (gồm best-practice) 0 vi phạm mọi mức toàn trang `/`, `/cart`, `/search` × 375/1440 × scheme-1..4 | axe Chromium | a11y-auditor | JSON | AC-4 |
| AC-T07-A2 | A | Tab theo thị giác 375/1440; toggle footer Enter mở dialog, Esc đóng, focus về toggle FOOTER; 0 bẫy (2.1.1, 2.1.2, 2.4.3) | Playwright | a11y-auditor | log | AC-5 |
| AC-T07-A3 | A | NVDA/VoiceOver: heading, nav, nhãn ô, lỗi, list logo | người dùng | người dùng | ghi chú | AC-4 (CHỜ NGƯỜI) |

## 4. Rủi ro (kèm mặc định)
- R1 CLS desktop: `defer` đặt `open` sau lần vẽ đầu. Mặc định: CSS ≥ 48em hiện danh sách khi đóng, JS chỉ đồng bộ. Chặn: T02b-P2.
- R2 `data-posted` (T01a LƯU Ý 2): buộc sửa `newsletter-popup.js` → bàn lại kế hoạch §2.
- R3 `pi-<type>` cố định: 2 instance trùng id. Lead xét `limit: 1`.
- R4 POST `customer` bị captcha/429 → CHƯA KIỂM, người dùng thử tay.

## 5. Câu hỏi mở
1. (lead) Kế hoạch §3 chỉ `enabled_on.groups` → fixture template có thể bị từ chối. Mặc định: như trust-icons G2a thêm `templates: ["*"]`; không thì sửa TẠM `footer-group.json`, trả trong `finally`.
2. (lead) Popup "giống hệt" có cho thêm class `newsletter-form*`? Mặc định: cho; cấm đổi/bớt id, thuộc tính, class cũ.
3. (lead) Ngưỡng Liquid T06. Mặc định ≤ 3 ms (trust-icons 2 ms).

**Lead trả lời G2a (2026-12-06):**
1. Đồng ý: `enabled_on: { templates: ["*"], groups: ["footer"] }`, như trust-icons.
2. Đồng ý: được thêm class `newsletter-form*`; cấm đổi hoặc bớt id, thuộc tính, class cũ.
3. Đồng ý: Liquid ≤ 3 ms.
4. R2: dùng mặc định capture + `contains`. Nếu buộc phải sửa JS thì dừng và báo lead.
5. R3: KHÔNG thêm `limit: 1`, vì fixture A–E cần nhiều instance.
   - Trên trang thật chỉ có 1 footer.
   - AC-T01b-N2 "0 id trùng" miễn cho id `pi-*` do `payment_type_svg_tag` sinh ra trong fixture nhiều instance. Ghi số lượng, không tính là trượt.
6. R1: dùng mặc định CSS ≥ 48em (`::details-content`, hoặc cách tương đương không gây xê dịch); JS chỉ đồng bộ `open`.
7. File 22,9 KB: chấp nhận.

**P2 dời từ T01b (a11y-auditor 2026-12-06):**
- T02b: `.site-footer__link` cao 16–17 px → vùng chạm ≥ 24 px (2.5.8; axe target-size bắt khi nhiều footer).
- T02b/T03: `<details>` đóng mặc định ở mọi viewport → danh sách link KHÔNG vào cây AX ở desktop khi chưa có JS/CSS. Desktop phải `open` (JS) và gỡ vai trò disclosure; không chỉ hiện bằng CSS mà để `details` đóng (AX vẫn ẩn). Kiểm bằng ariaSnapshot 1440.
- Schema (T05): `info` của Links nhắc đặt tiêu đề khác nhau khi có nhiều block Links (landmark-unique).
- Social chưa kiểm runtime (store không có link): T07 nhập thử 1 URL.

**Đổi kế hoạch 2026-12-06 (người dùng chốt cách 1, Biên bản §0):**
- T01b: `snippets/newsletter-form.liquid` chỉ in `autofocus` khi `variant == popup`.
- T03: thêm file được phép `assets/newsletter-popup.js` và AC-T03-N2: `/?customer_posted=true#Footer-<id>-Form` → popup KHÔNG :modal, không `open`, `localStorage stf-newsletter-subscribed`=1; `/?customer_posted=true#NewsletterPopup-Form` và không hash cũ (giữ hành vi cũ, hash rỗng coi như popup) → popup :modal như trước; JS popup tăng ≤ 120 B min. Người kiểm functional-qa.
- AC-T01b-P1: đếm node trừ cây con dialog localization và nội dung SVG.

Lịch sử:
- 2026-12-06 lập (DỰ THẢO).
- 2026-12-06 đổi: hai form (cách 1), P1 cách đếm.
- 2026-12-06 lead duyệt G2a, trả lời 5 câu hỏi/rủi ro ở trên → CHÍNH THỨC.
- 2026-12-07 thêm Task.03b (FIX): phần "T03: thêm file `assets/newsletter-popup.js` + AC-T03-N2" ở mục "Đổi kế hoạch 2026-12-06" chưa được đưa vào bảng Task.03 nên T03 @47f7a17 thiếu; lý do Biên bản `docs/plans/site-footer.md` dòng 31. AC-T03-N2 chuyển thành AC-T03b-N1; sửa dòng "KHÔNG sửa" mục 2 thành có ngoại lệ Task.03b. Không đổi AC khác.
- 2026-12-07 AC-T02a-P1: trần phần tăng popup + snippet 0,3 → 0,4 KB (người dùng "ok" sau lần đo đầu 360 B, CLAUDE §14; Biên bản); trần này được thay bằng 0,45 KB ở dòng dưới.
- 2026-12-07 AC-T02a-N2 tách độ rộng form sang AC-T02b-N1 (lỗi AC giao sai task, lead); AC-T02a-P1 trần 0,45 KB (người dùng 'b').
- 2026-12-07 AC-T02b-P1 trần site-footer 1,8 → 2,8 KB min (đo đầu 2676 B); AC-T02b-P2 vế LCP chỉ tính ảnh/media, script `site-footer-cls.cjs` đã có; thêm LƯU Ý 4 cho Task.03. Lý do: người dùng "ok" (T02b), Biên bản `docs/plans/site-footer.md`.
- 2026-12-07 AC-T03-A1 đổi câu chữ (bỏ "summary không là nút"; thêm tabindex=-1, expanded=true, axe 0 vi phạm mới) theo Biên bản "Chọn A" (T03); LƯU Ý 4–5 Task.03 và LƯU Ý Task.07 ghi chú tương ứng.
- 2026-12-07 AC-T02a-P1 trần newsletter-form 1,0 → 1,3 KB min; mọi trần CSS 1 KB = 1024 B. Lý do: T04 thêm lưới lỗi inline (đo 1198 B); người dùng "ok", Biên bản `docs/plans/site-footer.md`.
