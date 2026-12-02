# localization — kế hoạch task (PRD-06)
Nguồn: `docs/specs/localization.md`, `docs/plans/localization.md` (ĐÃ CHỐT 2026-12-01, phương án A). 2026-12-01, task-planner. Trạng thái: ĐÃ DUYỆT (lead G2a, 2026-12-01).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) 0 JS mới → đạt; (2) sửa `sections/site-header.liquid` + `snippets/menu-drawer.liquid` (mọi trang) → VI PHẠM; (3) 4 setting đạt, trạng thái hiển thị: đóng/mở dialog, mục đang chọn, ẩn cụm (1 market), có/không cờ, có/không tên, có/không ngôn ngữ → > 3, VI PHẠM; (4) cờ nhỏ, không LCP → đạt; (5) dữ liệu Markets (không product/variant) → đạt.
**Rủi ro perf:** (a) không: cờ 20×15 trong header/danh sách, logo vẫn là ứng viên LCP · (b) không: 0 JS mới, `overlay-dialog.js` đã nạp mọi trang · (c) có: lớp phủ dialog mở/đóng (một dialog, mở từ header hoặc chồng trên drawer), nút header đổi bề rộng theo mã/tên nước · (d) có: site-header + menu-drawer render mọi trang, danh sách in 1 lần → perf-auditor cấp block: **có**.
Ước tính 2,75–3,5 ngày; ban đầu, chưa hiệu chỉnh (sổ không ghi giờ).

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | snippet (markup), site-header (render + schema), menu-drawer (render), 2 locale, fixture | 0,75–1 | `dev` @5116eca; market thứ 2 (người dùng) | `feat/PRD-06-localization-t01-frame` |
| 02 Style | có | css-builder | `{% stylesheet %}` snippet | 0,5–0,75 | 01 | `…-t02-content-style` |
| 03 Hành vi | N/A: 0 JS mới (kế hoạch §7); mở/đóng/focus do `overlay-dialog.js`, đổi nước = submit gốc. Không JS: Invoker Commands native đã chạy cả 3 engine (`docs/reports/menu-drawer.md:10`), T01-N3 xác minh | — | — | — | — | — |
| 04 Trạng thái | có | css-builder | `{% stylesheet %}` snippet | 0,5 | 02 | `…-t04-states` |
| 05 i18n | có | liquid-builder | 2 locale, thẻ `t` | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (c, d) | perf-auditor | — | 0,25 | 05 | `perf/PRD-06-localization-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25–0,5 | 05 | `a11y/PRD-06-localization-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 ≥ 2 market, đổi nước → tiền tệ mới | T01-N1, T01-N2 | N |
| 2 toggle 2 nơi; tắt/1 market → 0 node | T01-N4, T02-N1, T04-N1, T04-N4 | N |
| 3 không JS vẫn đổi nước | T01-N3 | N |
| 4 a11y | T01-A1, T01-A2, T02-A1, T02-A2, T04-A1, T05-A1, T07-A1, T07-A2 | A |
| 5 perf | T01-P1, T02-P1, T04-P1, T04-R1, T06-P1 | P |
| 6 editor, 0 id trùng | T01-A1 (id), T01-N4, T04-N2 (CHỜ NGƯỜI) | N |
Lỗ hổng: không. AC-1 cần market thứ 2 (người dùng thêm trước T01); nhánh hiện bộ chọn ngôn ngữ CHƯA KIỂM (Biên bản: không thêm ngôn ngữ thứ 2).

## 2. Thứ tự và phụ thuộc
01 → 02 → 04 → 05 → 06 ∥ 07. Tách từ `dev` @5116eca (đã gồm PRD-05b, PRD-05c). Dùng lại, KHÔNG sửa: `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js`, `snippets/icon.liquid`, `assets/chevron-down-small.svg`, `assets/base.css`, `snippets/css-variables.liquid`, stylesheet của `site-header`/`menu-drawer`.
**Fixture:** `templates/index.qa-localization.json` (gitignored, `?view=qa-localization`), liquid-builder tạo ở T01: có một section hiện giá sản phẩm (kiểm tiền tệ sau khi đổi nước). Header/drawer đến từ `header-group.json`: đổi toggle/kiểu drawer bằng cách sửa TẠM group và trả lại trong `finally` (mẫu `qa/menu-drawer-t04-n1-both.cjs`); ép 1 market bằng thay DOM hoặc store, không sửa code.
**Script:** dùng lại `preview.cjs`, `minify-stylesheet.cjs`, `menu-drawer-dom-count.cjs`, `site-header-cls.cjs`/`menu-drawer-styles-cls.cjs`, `menu-drawer-a11y.cjs`, `site-header-a11y.cjs`, `liquid-profile-file.cjs`, `lighthouse-ab.mjs`; mới lưu `tools/qa/localization-*.cjs` + một dòng README.
**Tra MCP (2026-12-01, Shopify Dev MCP, liquid):** (a) cờ: `country | image_url: width: 40 | image_tag` hợp lệ, cờ là SVG CDN chuẩn hóa 4:3 (shopify.dev/docs/api/liquid/objects/country); `image_tag` mặc định `alt` = tên nước → PHẢI truyền `alt: ''`. (b) `{% form 'localization' %}` tự in `id="localization_form"` + hidden `form_type`, `utf8`, `_method=put`, `return_to` (shopify.dev/docs/api/liquid/tags/form); bộ chọn nước gửi `name="country_code"` (`country.iso_code`), ngôn ngữ `name="language_code"` (`language.iso_code`, tên `endonym_name`); chỉ in bộ chọn ngôn ngữ khi `available_languages.size > 1`. `country.currency.iso_code`/`.symbol`/`.name` có. (c) Số market store dev: MCP tài liệu không truy vấn store → chưa tra được; T01 ghi `localization.available_countries.size` thật.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** 1 form + 1 dialog/trang, 2 nút mở (Biên bản dòng 2026-12-01 "ok"). **Agent:** liquid-builder · 0,75–1 · **Đầu vào:** kế hoạch §0–5, mục 2.
- **Làm:** MỘT snippet `snippets/localization-form.liquid`, `{%- doc -%}` @param `part: 'toggle' | 'dialog'`, `section_id`, `location` (toggle), 4 cờ. Lý do một file: một `{% stylesheet %}` tầng 3 cho cả nút lẫn danh sách, chung biến nước hiện hành. `dialog_id = 'Localization-' | append: section_id`.
  - `part:'dialog'`: in trong site-header SAU `</site-header>` (dòng 94), ngoài `render 'menu-drawer'`; `render 'overlay-dialog'` (id = dialog_id) chứa `{% form 'localization' %}` + nút submit `country_code`, ngôn ngữ `language_code` khi > 1.
  - `part:'toggle'`: `<button type="button" command="show-modal" commandfor="{dialog_id}" aria-haspopup="dialog">`: header (dòng ~77, + vạch `aria-hidden`), menu-drawer sau nav account (truyền `section_id` sẵn có).
  - Schema: 2 `header` (info `/admin/settings/markets`, `/admin/settings/languages`) + 4 checkbox §4; khóa `t` tối thiểu; fixture.
- **KHÔNG làm:** CSS (02/04), JS, sửa overlay-dialog/icon, `config/*`, `<details>` dự phòng.
- **File được phép sửa:** `snippets/localization-form.liquid` (ngoài `{% stylesheet %}`), `sections/site-header.liquid` (render + schema), `snippets/menu-drawer.liquid` (chỉ dòng render), `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/localization.md`, `docs/plans/localization.md`, `docs/tasks/localization.md`.
- **LƯU Ý riêng:**
  1. Dialog TRONG `<site-header>`/`dialog.menu-drawer` dính luật cha (site-header:129, 253; menu-drawer:299–409): giữ dialog ngoài cả hai, không sửa CSS cha.
  2. Không thêm `return_to` (form tag tự in; Biên bản). Nút submit nằm trong form, không cần thuộc tính `form`.
  3. Nút trong drawer mở modal thứ 2 chồng lên drawer modal: Esc chỉ đóng dialog trên cùng, focus về nút mở trong drawer (AC A2).
  4. Cờ `alt: ''`, `width: 20, height: 15`, danh sách `loading: 'lazy'`; đang chọn so `iso_code`; ngôn ngữ có `lang`/`hreflang`; 0 chuỗi tiền tệ/cờ cứng.
  5. Selector tắt hoặc ≤ 1 nước VÀ ≤ 1 ngôn ngữ: 0 node cho cả toggle, vạch, dialog (không `hidden`).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | ≥ 2 market (ghi `available_countries.size`): nút hiện cờ `flags/<iso>`, mã + ký hiệu của `localization.country`; grep 0 "VND"/"₫"/"USD"/"flags/vn" cứng | `preview.cjs` mỗi market + grep | code-reviewer | HTML, grep | AC-1 |
| AC-T01-N2 | N | Cho trước market X, Khi mở từ header rồi từ drawer và bấm Y, Thì tải lại cùng đường dẫn, nút = Y, giá fixture theo tiền tệ Y; 3 engine | Playwright | functional-qa | log, ảnh | AC-1 |
| AC-T01-N3 | N | JS tắt, 3 engine: cả 2 nút mở dialog (native `command`), bấm nước → đổi market; engine nào không mở → KHÔNG ĐẠT, báo lead | Playwright | functional-qa | log | AC-3 |
| AC-T01-N4 | N | Mỗi trang đúng 1 form `id="LocalizationForm-{section.id}"` (không dùng `localization_form` mặc định) + 1 dialog bộ chọn; 2 nút cùng `commandfor` = id dialog; 4 toggle đổi cả 2 nút; tắt/1 nước + 1 ngôn ngữ → 0 node; 2 kiểu drawer | sửa tạm group, `querySelectorAll` | code-reviewer | bảng | AC-2, 6 |
| AC-T01-P1 | P | 0 `<script>` mới; cờ có `width`/`height`, cờ danh sách `lazy`; DOM cụm cả trang ≤ 12 + 6 × số nước (Biên bản lead T01; mỗi dòng: li, nút, cờ, 2 span; ghi số) | đếm DOM | code-reviewer | số | AC-5 |
| AC-T01-A1 | A | 0 id trùng; tên nút = nước + tiền tệ kể cả khi tắt tên; cờ `alt=""`; `aria-current="true"`; dialog có tiêu đề (1.1.1, 1.3.1, 4.1.2) | CDP AX | a11y-auditor | cây AX | AC-4, 6 |
| AC-T01-A2 | A | Menu → nút bộ chọn → Esc → Esc: focus về nút bộ chọn trong drawer rồi nút Menu, drawer không đóng ở Esc đầu; 3 engine (2.4.3) | bàn phím | a11y-auditor | log | AC-4 |
| AC-T01-R1 | R | File ⊆ danh sách; theme check 0; `validate_theme` sạch; upload 200/302; preset trùng default 0 (4 khóa mới); id/kiểu/default đúng §4; 1 `return_to`; dialog không có tổ tiên `site-header` hay `dialog.menu-drawer` (`closest`) | lệnh, bảng | code-reviewer | log, bảng | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua. **Lượt:** code-reviewer, functional-qa, a11y-auditor. **Đầu ra:** class `localization-form__*`, `dialog_id`, `--header`/`--drawer`, số nước, DOM, fixture.

### Task.02 — Style
- **Mục tiêu:** nút, cờ, danh sách, vạch, chân drawer theo spec §2–4. **Agent:** css-builder · 0,5–0,75 · **Đầu vào:** class T01.
- **Làm:** tầng 3 `{% stylesheet %}`; cờ 20×15 bo nhẹ; chữ dùng preset có sẵn (class ở markup do liquid-builder); ẩn bản header < 48em; 9 giá trị chưa ánh xạ → token gần nhất (P2); thiếu token → `docs/foundation-requests.md`.
- **Ghi nhận:** gạch chân mục `aria-current` đã làm ở T02; T04 giữ/tinh chỉnh (không làm lại từ đầu).
- **KHÔNG làm:** hover/focus/forced-colors (04); `{% style %}`; luật cho overlay-dialog/site-header/menu-drawer.
- **File được phép sửa:** `snippets/localization-form.liquid` (`{% stylesheet %}`; class preset ở markup do liquid-builder), `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. Nút header cao ≥ 24 (hướng 44 như `.site-header__icon`, site-header:144) mà không đẩy hàng 56.
  2. Màu chữ/vạch dùng `currentColor`/`--stf-scheme-text` để header trong suốt tự đổi; không cứng trắng.
  3. Tên nước dài (bật name): `min-width:0` + cắt hoặc xuống dòng, không đẩy icon ra ngoài ở 768.
  4. Chân drawer: kẻ ngang/padding thuộc snippet bản `--drawer`, không sửa stylesheet menu-drawer.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | 1440 so `Header-01.1.png`/`sidebar-01.png`: cờ 20×15 ±1, khoảng cờ→chữ, chữ→chevron ±2 px; 375: header 0 bộ chọn, chân drawer có; bật tên "Bosnia and Herzegovina" ở 768 không tràn; 0 lệch P0/P1 | rect + ảnh | design-fidelity-qa | ảnh, bảng | AC-2 |
| AC-T02-P1 | P | CSS ≤ 2,1 KB min (Biên bản "ok" T02; đo 2.084 B); 0 transition thuộc tính layout | `minify-stylesheet.cjs` | code-reviewer | byte | AC-5 |
| AC-T02-A1 | A | Chữ nút ≥ 4,5:1 trên header đặc scheme 1–4 và chân drawer; danh sách trong dialog ≥ 4,5:1; chevron ≥ 3:1; ghi số (1.4.3, 1.4.11); header trong suốt trên hero theo quyết định PRD-04 | công thức WCAG | a11y-auditor | bảng | AC-4 |
| AC-T02-A2 | A | Nút mở và mỗi dòng danh sách ≥ 24×24 (ghi so 44) (2.5.8); 320 và 1280@400%: 0 cuộn ngang trong dialog (1.4.10) | rect, ảnh | a11y-auditor | ảnh | AC-4 |
| AC-T02-R1 | R | 0 hard-code (CLAUDE §6); 0 khai báo lặp base.css mục 7 Reset (295–516), mục 8 Kiểu chữ (517+), stylesheet `overlay-dialog.liquid` (58–205), `icon.liquid` (25–44), `menu-drawer.liquid` (172–468), `site-header.liquid` (114–295), trừ khai báo có chú thích | bảng đối chiếu | code-reviewer | bảng | DoD 02 |
**Task xong khi:** như T01. **Lượt:** code-reviewer, design-fidelity-qa, a11y-auditor. **Đầu ra:** byte CSS, chiều cao nút, FR (nếu có).

### Task.04 — Trạng thái
- **Mục tiêu:** hover, focus, mục đang chọn, header trong suốt, forced-colors, cờ tắt/tên bật. **Agent:** css-builder + liquid-builder (phần c) · 0,5 · **Đầu vào:** T02.
- **Làm:** hover trong `@media (hover: hover)` (gạch chân, không opacity); `[aria-current]` đánh dấu không chỉ bằng màu (icon check có sẵn hoặc đậm + gạch); forced-colors cho vạch/cờ/viền dòng; giữ/tinh chỉnh gạch chân `aria-current` từ T02.
  - Chân drawer dính đáy panel (như ảnh sidebar): `{% stylesheet %}` của `snippets/menu-drawer.liquid` (chỉ thẻ này), Sidebar và Below.
  - Vòng sửa (c): header không có drawer (3 menu rỗng) thì toggle header nhận `always_visible: true` → class `localization-form__trigger--always` hiện cả mobile (liquid-builder: markup + `{% doc %}` snippet, lời gọi render ở `site-header.liquid`; css-builder: một luật hiển thị trong stylesheet snippet). Có drawer thì nút header vẫn ẩn < 48em.
- **KHÔNG làm:** markup (trừ ngoại lệ mục (c): markup toggle + doc snippet, lời gọi render ở site-header), JS, xoay chevron (dialog che nút khi mở), sửa overlay-dialog; sửa phần ngoài `{% stylesheet %}` của menu-drawer.
- **File được phép sửa:** `snippets/localization-form.liquid` (`{% stylesheet %}`), `snippets/menu-drawer.liquid` (chỉ `{% stylesheet %}`, Biên bản "ok" T02), `sections/site-header.liquid` (chỉ khối liquid đầu file + lời gọi render toggle header, mục (c)), markup/doc toggle của `snippets/localization-form.liquid` (mục (c)).
- **LƯU Ý riêng:**
  1. Hover dùng `border`/`text-decoration` đã giữ chỗ (mẫu site-header:149) để không xê dịch.
  2. Reduced-motion đã có ở base.css:471, không viết lại; transition của dialog thuộc overlay-dialog.
  3. Không `!important`; thắng cascade bằng selector một class.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Ép từng trạng thái (hover, focus, `aria-current`, cờ tắt, tên bật, header trong suốt/đặc, Sidebar/Below) × 1440/375: ảnh đủ, 0 lệch P0/P1 | ảnh | design-fidelity-qa | ảnh | AC-2 |
| AC-T04-N2 | N | Editor thật: đổi 4 toggle → header và drawer render lại đúng, mở/đóng dialog vẫn chạy | kịch bản (functional-qa soạn) | người dùng (CHỜ NGƯỜI) | xác nhận | AC-6 |
| AC-T04-N3 | N | Cho trước menu dài hơn panel, Khi mở drawer kiểu Sidebar (và Below), Thì chân bộ chọn dính đáy panel, không che mục nav cuối (cuộn tới được, khoảng hở ≥ 0 px giữa mục cuối và chân), 0 cuộn ngang; 320 và 375 | rect + ảnh, menu 20+ mục | design-fidelity-qa | ảnh, bảng | AC-2 |
| AC-T04-N4 | N | Cho trước header 3 menu rỗng (không drawer), ở 375 và 320, Thì nút bộ chọn hiện ở header, vùng chạm ≥ 44×44, mở được dialog bằng Tab+Enter; khi có drawer nút header vẫn ẩn < 48em (không đổi) | rect + ảnh, 2 cấu hình header | functional-qa (hoặc design-fidelity-qa đo rect) | rect, ảnh | AC-2 |
| AC-T04-P1 | P | CLS = 0: tải (chặn font) + mở/đóng bộ chọn ×3 ở header và trong drawer, 1440/375 | mẫu `site-header-cls.cjs` | perf-auditor | JSON | AC-5 |
| AC-T04-A1 | A | Forced-colors: mục đang chọn, ring focus, vạch thấy TRÊN ẢNH; đang chọn không chỉ dựa màu (1.4.1, 2.4.7) | ảnh | a11y-auditor | ảnh | AC-4 |
| AC-T04-R1 | R | Lặp tầng thấp: 0 (như T02-R1); 0 `!important`; CSS snippet ≤ 2,8 KB min (Biên bản "ok" 2026-12-02, đo 2.747 B); `menu-drawer.liquid` chỉ đổi trong `{% stylesheet %}`; diff ⊆ danh sách | bảng, minify | code-reviewer | bảng | AC-5, DoD 04 |
**Task xong khi:** như T01 (N2 cần người dùng). **Lượt:** design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer; functional-qa soạn kịch bản N2.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 · **Đầu vào:** khóa T01.
- **Làm:** tên nút mở (nội suy nước + tiền tệ), tiêu đề dialog, nhãn nhóm Country/region, Language; nhãn/info schema nguyên văn ảnh panel.
- **KHÔNG làm:** class, markup ngoài `t`, CSS.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `snippets/localization-form.liquid`, `sections/site-header.liquid` (chỉ thẻ `t`/khóa schema).
- **LƯU Ý riêng:** chỉ có locale `en`; `t` tự escape nội suy, không `| escape` (CLAUDE §13); tên nước/ngôn ngữ lấy từ Shopify, không dịch.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (Liquid, `aria-label`, schema); 0 MissingTranslation; info khớp nguyên văn spec §5 | grep + theme check | code-reviewer | log | AC-4 |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320: 0 cuộn ngang, tên nút/dialog đúng (1.4.10, 4.1.2) | thay DOM + cây AX | a11y-auditor | ảnh | AC-4 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0; upload OK | lệnh | code-reviewer | log | DoD 05 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | A/B xen kẽ (`dev` vs t05), mobile ≥ 10 lần/chân: chênh trung vị ≤ 2 điểm, CLS ≤ 0,1; DOM trang tăng ghi số; `theme profile` ms site-header | `lighthouse-ab.mjs`, `liquid-profile-file.cjs` | perf-auditor | JSON | AC-5 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,25–0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | Header 1440 + drawer 2 kiểu × 1440/375, dialog mở: axe 0; Tab vòng trong dialog, Esc trả focus (2.1.1, 2.1.2, 2.4.3) | Playwright + axe | a11y-auditor | log | AC-4 |
| AC-T07-A2 | A | NVDA + VoiceOver: tên nút đủ nước + tiền tệ, dialog đọc tiêu đề, mục hiện hành "current" | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-4 |

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
- Dialog lồng, `return_to` trùng, DOM nhân 2: ĐÃ GIẢI bằng Biên bản 2026-12-01 "ok" (1 form + 1 dialog ngoài `<site-header>`/drawer, không thêm `return_to`).
- Modal chồng modal (nút trong drawer mở dialog thứ 2): Esc/focus phụ thuộc top layer của 3 engine → AC-T01-A2; trượt thì báo lead, không vá bằng JS.
- `command` không JS hỏng ở một engine → AC-T01-N3 KHÔNG ĐẠT, lead bàn lại (Biên bản không có dự phòng `<details>`).
- Market thứ 2 chưa thêm khi bắt đầu T01 → T01-N1/N2 CHƯA KIỂM, ghi nợ.

## 5. Câu hỏi mở
1–4: ĐÓNG theo Biên bản 2026-12-01 "ok": (1) người dùng thêm market thứ 2 trước T01; (2) không ngôn ngữ thứ 2, nhánh hiện CHƯA KIỂM; (3) không `<details>` nếu N3 ĐẠT 3 engine; (4) DOM tính cả trang, danh sách 1 lần + 2 nút.

## Lịch sử thay đổi
- 2026-12-01: lập bản đầu (task-planner).
- 2026-12-01: theo Biên bản T01/T02: T01-N4 id form, T01-P1 DOM 12+6n; T02-P1 trần 2,1 KB; T04 thêm chân drawer dính đáy (Làm, file `menu-drawer.liquid` chỉ stylesheet, AC-T04-N3, R1 ~2,6 KB), ghi nhận gạch chân `aria-current` từ T02 (task-planner).
- 2026-12-01: theo Biên bản "ok" sau G2a: T01 sang 1 snippet `part: toggle|dialog`, 1 form + 1 dialog/trang; gộp R1+R2 (bỏ so computed 2 nơi, thêm kiểm tổ tiên); A2 modal chồng modal; DOM cả trang; đóng câu 1–4; ĐÃ DUYỆT (task-planner).
- 2026-12-02: theo Biên bản T04 vòng sửa (c): T04 thêm Agent liquid-builder, Làm (c) `always_visible`, ngoại lệ KHÔNG làm, file `site-header.liquid` + markup/doc toggle, AC-T04-N4, R1 trần ~2,6 KB có thể vượt nhẹ (task-planner).
- 2026-12-02: R1 trần CSS snippet chốt 2,8 KB (người dùng "ok"; lead sửa tại chỗ, chỉ con số).
