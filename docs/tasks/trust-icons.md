# trust-icons — kế hoạch task (PRD-12a)
Nguồn: `docs/specs/trust-icons.md`, `docs/plans/trust-icons.md` (ĐÃ CHỐT 2026-12-06, phương án A + 3 mặc định). 2026-12-06, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** đầy đủ. (1) không JS → đạt; (2) sửa `layout/theme.liquid`, `config/settings_schema.json`, `config/settings_data.json` (nạp mọi trang) → VI PHẠM; (3) 7 setting (section 1 + Item 6) → VI PHẠM; trạng thái hiển thị 2 (0 Item, có/không icon) → đạt; (4) không ảnh LCP → đạt; (5) không product → đạt.
**Rủi ro perf:** (a) không: dải cuối trang, chỉ icon ≤ 64 px lazy · (b) không: 0 JS (kế hoạch §7) · (c) không: nội dung tĩnh, không trạng thái động · (d) CÓ: `layout/theme.liquid` + footer group render mọi template, CSS section vào bundle mọi trang → perf-auditor cấp block: **có**, gọn (T06: chi phí Liquid + byte bundle); điểm Lighthouse ở mốc template.
Ước tính 2–2,75 ngày; ban đầu, chưa hiệu chỉnh (sổ không ghi giờ).

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section (markup, schema), footer-group, theme.liquid, config, locale schema | 0,75–1 | `dev` @708ba39 | `feat/PRD-12a-trust-icons-t01-frame` |
| 02 Style | có | css-builder | `{% stylesheet %}`, `{% style %}` | 0,5–0,75 | 01 | `…-t02-content-style` |
| 03 Hành vi | N/A: 0 JS, không tương tác (kế hoạch §7, Biên bản "Item không link") | — | — | — | — | — |
| 04 Trạng thái | N/A: không trạng thái động; 0 Item, thiếu icon/ảnh, thiếu chữ là nhánh Liquid (T01-N2) + style (T02-N2) | — | — | — | — | — |
| 05 i18n | có | liquid-builder | locale schema, chuỗi `t:` | 0,25 | 02 | `…-t05-i18n` |
| 06 Perf | cấp block (d) | perf-auditor | — | 0,25 | 05 | `perf/PRD-12a-trust-icons-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25 | 05 | `a11y/PRD-12a-trust-icons-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 mọi template, vị trí, cột, kẻ | T01-N1, T02-N1 | N |
| 2 icon/ảnh/none, rộng theo setting | T01-N2, T02-N2 | N |
| 3 scheme, heading_style, 0 Item | T01-N2, T02-N2, T02-A1 | N |
| 4 axe, heading-order, icon ẩn | T01-A1, T07-A1, T07-A2 | A |
| 5 tương phản 4 scheme, reflow, forced-colors | T02-A1, T02-A2 | A |
| 6 JS 0, CSS, ảnh, CLS, LCP | T01-P1, T02-P1, T02-P2, T06-P1, T06-P2 | P |
| 7 theme check, upload, base.css, preset, không `{% javascript %}` | T01-R1, T01-R2, T02-R1, T05-R1 | R |
Lỗ hổng: không. AC-4: landmark đã quyết (mục 5.1).

## 2. Thứ tự và phụ thuộc
01 → 02 → 05 → 06 ∥ 07. Tách từ `dev` @708ba39; không phụ thuộc block chưa merge. KHÔNG sửa: `snippets/icon.liquid`, `assets/*.svg`, `assets/base.css`, `snippets/css-variables.liquid`, `snippets/text-style-presets.liquid`.
**Fixture:** `templates/index.qa-trust-icons.json` (gitignored, `http://127.0.0.1:9239/?view=qa-trust-icons`), T01 tạo: A 4 Item preset · B 3 Item (1 icon `delivery`, 1 custom image, 1 icon + width 40/16) · C 1 Item chữ dài 1,5× · D Item thiếu heading, Item thiếu content · E 0 Item · F `heading_style: subheading`.
**Lượt storefront** (§13): mỗi lượt ≤ 2 AC; design-fidelity-qa T02 chia 2 lượt (N1+N2, P2). Sau mỗi `git switch`: `node qa/theme-dev-resync.cjs --log <log> --urls "/,/?view=qa-trust-icons"` (group có thể upload trước section).
**Tra MCP (2026-12-06, liquid):** section group bắt buộc `type` (`footer`), `name` (≤ 50 ký tự), `sections`, `order`; `enabled_on.groups: ["footer"]` hợp lệ; `max_blocks` hợp lệ ở SECTION. Chưa tra được: template JSON có chấp nhận section chỉ `enabled_on.groups` không (thử ở T01, Câu hỏi 3).

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** section, group, điểm render, setting toàn cục; markup theo hợp đồng DOM. **Agent:** liquid-builder · 0,75–1. **Đầu vào:** kế hoạch §0, §3–5.
- **Làm:** schema §4 (`max_blocks: 4`, `enabled_on: { templates: ["*"], groups: ["footer"] }` (lead G2a), range 12–64 step 2); chữ mẫu Item 1 ở `default`, preset chỉ khai heading/content Item 2–4; group cùng nội dung; `{% sections 'footer-group' %}` giữa `layout/theme.liquid:20–21`; `footer_color_scheme` sau `slideshow_color_scheme` (`settings_schema.json:463`); khóa `t:` tối thiểu; fixture.
- **KHÔNG làm:** CSS, JS, sửa snippet/asset, setting config khác.
- **File được phép sửa:** `sections/trust-icons.liquid` (ngoài thẻ CSS), `sections/footer-group.json`, `layout/theme.liquid`, `config/settings_schema.json`, `config/settings_data.json`, `locales/en.default.schema.json`, `templates/index.qa-trust-icons.json` (không stage), `docs/specs/trust-icons.md`, `docs/plans/trust-icons.md`, `docs/tasks/trust-icons.md`.
- **LƯU Ý riêng:**
  1. `icon.liquid` rơi về `arrow-right` khi tên sai → chỉ render khi `icon != 'none'` và không có `custom_icon`.
  2. Scheme: `color-{{ settings.footer_color_scheme.id }}` (mẫu `countdown-timer.liquid:68`, khớp `base.css:288–296`).
  3. `<h2>` (Biên bản "Lead điều chỉnh"); Heading → class `heading-*` (Câu hỏi 2), Subheading → `trust-icons__heading--subheading` (base.css không có class subheading).
  4. `{% style %}` của T02 nằm TRONG `<li>`: `<ul>` chỉ chứa `<li>` (axe `list`).
  5. Group thiếu `name`/`order` → "Failed to upload"; fixture bị từ chối vì `enabled_on` → báo lead (Câu hỏi 3).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | `/`, `/collections/all`, `/products/<handle>`, `/cart`: 200; đúng 1 `.trust-icons`, sau `main#MainContent`, trước overlay-group; 4 `<li>` đúng thứ tự preset | `node qa/preview.cjs <path>` | code-reviewer | HTML trích | AC-1 |
| AC-T01-N2 | N | Fixture: icon → 1 `span.icon`; custom → 1 `img` thay icon; none → 0 icon; chữ rỗng → bỏ `<h2>`/`<p>`; E → 0 `.trust-icons`; F có modifier subheading; class `color-<id>` = setting | HTML A–F | code-reviewer | bảng A–F | AC-2, AC-3 |
| AC-T01-P1 | P | 0 `<script>`/`{% javascript %}`; DOM A ≤ 30 node (ghi cả B); `img`: width=height=2×icon_width, `widths` ×1/×2, `sizes`, `lazy`, `alt=""` | grep, đếm node | code-reviewer | số, file:dòng | AC-6 |
| AC-T01-A1 | A | Fixture A 1440: 1 list 4 listitem, 4 heading cấp 2, icon/ảnh không vào cây AX, 0 id trùng (1.3.1, 1.1.1, 4.1.2); axe (có best-practice) 0 vi phạm ở fixture và `/`, ghi riêng rule `region` | CDP AX + axe, Chromium | a11y-auditor | cây AX, JSON | AC-4 |
| AC-T01-R1 | R | Diff ⊆ danh sách; `theme check --path .` 0 error; `validate_theme` sạch (lỗi MCP = nợ); log theme dev 0 "Failed", upload 200; config diff CHỈ `footer_color_scheme` = `scheme-2` | lệnh, log, diff | code-reviewer | log | AC-7 |
| AC-T01-R2 | R | Preset trùng default: 0 (`node tools/qa/preset-dupes.cjs sections/trust-icons.liquid`); group khớp preset; `shopify_attributes` mỗi `<li>`; lặp tầng thấp: 0 (0 khai báo CSS ở T01) | lệnh, đối chiếu | code-reviewer | log | AC-7 |
| AC-T01-R3 | R | 6 setting mới có lý do ở kế hoạch §4; 0 trùng nghĩa `settings_schema.json`; nhãn/`info` không từ kỹ thuật; thêm section mới ra 4 Item | bảng setting → toàn cục gần nhất → lý do | code-reviewer | bảng | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md mục 9) đạt, cổng lead qua. **Lượt:** code-reviewer, a11y-auditor. **Đầu ra:** class `trust-icons__list/__item/__icon/__heading(--subheading)/__text`, id `trust-icons-item-<block.id>`, số DOM, fixture A–F.

### Task.02 — Style
- **Mục tiêu:** bố cục 1/2/4 cột, kẻ, nhịp, cỡ icon theo setting, chỉ bằng token. **Agent:** css-builder · 0,5–0,75. **Đầu vào:** hợp đồng DOM T01, kế hoạch §6.
- **Làm:** `{% stylesheet %}`: grid mobile-first, ≥ 768 2 cột, ≥ 1200 `grid-auto-flow: column; grid-auto-columns: 1fr`; kẻ `border` giữa Item kề nhau + đáy, không kẻ mép ngoài; `{% style %}` phát `--stf-ti-icon-w`/`--stf-ti-icon-w-mobile` chỉ khi ≠ 24/20, neo `#trust-icons-item-{{ block.id }}`.
- **KHÔNG làm:** markup, schema, base.css; `text-transform`; màu ngoài biến scheme.
- **File được phép sửa:** `sections/trust-icons.liquid` (chỉ `{% stylesheet %}`, `{% style %}`), `docs/foundation-requests.md` (nếu thiếu token).
- **LƯU Ý riêng:**
  1. Mô tả dùng `--stf-scheme-text-secondary`, KHÔNG mờ 60% (scheme-3 3,37:1). Nền scheme-2 thay #1c1c1c, chữ 80%, không ép in hoa: lệch ĐÃ CHẤP NHẬN (Biên bản), không tính P0/P1.
  2. In hoa chỉ qua `--stf-tt-*` của preset; Subheading theo mẫu `blocks/header-text.liquid:84–90`.
  3. Gán `--stf-icon-size` trên `.trust-icons__icon` = `var(--stf-ti-icon-w-mobile, var(--stf-size-20))`, ≥ 768 `var(--stf-ti-icon-w, var(--stf-size-24))` (`icon.liquid` dùng `:where`); `img` cùng cỡ.
  4. `<style>` là anh em trong `<li>` → không `:nth-child` (CLAUDE §13).
  5. Đệm ~64 px → `--stf-space-64`; giá trị "Chưa ánh xạ" (spec §12) → token gần nhất hoặc FR; breakpoint 768/1200 (`base.css:55,57`).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Fixture A: 4 cột 1440, 2 cột 1024/768, 1 cột 375/320, cột bằng nhau ±1 px; B ≥ 1200 chia 3 đều; kẻ 1 px = computed `--stf-scheme-border` giữa Item kề nhau + đáy, 0 kẻ mép trái/phải; 1440 so `Footer-Trust icons_01.png` 0 lệch P0/P1 | rect/computed, ảnh | design-fidelity-qa | bảng, ảnh | AC-1 |
| AC-T02-N2 | N | B: icon/ảnh 40 px ≥ 768, 16 px < 768, mặc định 24/20; số `<style>` = số Item khác mặc định; F dùng `--stf-ff-subheading`; C (1,5×) 0 tràn ở 320 | computed, đếm | design-fidelity-qa | bảng | AC-2, AC-3 |
| AC-T02-P1 | P | CSS min ≤ 1,9 KB (người dùng nâng 2026-12-06 sau đo đầu 1.825 B; trước: 1,4 KB ước tính); 0 animate thuộc tính layout; `{% style %}` chỉ custom property | `node qa/css-size.cjs ../sections/trust-icons.liquid` (từ `tools/`) | code-reviewer | byte, file:dòng | AC-6 |
| AC-T02-P2 | P | CLS `.trust-icons` = 0 lúc tải (chặn font), 1440/375, fixture A + B; 0 ứng viên LCP trong section | `tools/qa/trust-icons-cls.cjs` mới (mẫu `slideshow-cls.cjs`) | design-fidelity-qa | JSON | AC-6 |
| AC-T02-A1 | A | Tiêu đề, mô tả ≥ 4.5:1 trên scheme-1..4 (đổi class trong DOM, công thức WCAG, 1.4.3); trượt → báo lead | bảng 8 cặp | a11y-auditor | bảng số | AC-3, AC-5 |
| AC-T02-A2 | A | 320×568 và 320×256: 0 cuộn ngang (1.4.10); `forced-colors` còn thấy kẻ | Playwright Chromium | a11y-auditor | số, ảnh | AC-5 |
| AC-T02-R1 | R | 0 hex/px thô ngoài ngoại lệ CLAUDE §6; 0 Liquid trong `{% stylesheet %}`; 0 khai báo lặp base.css (mục 7 Reset, 8 Kiểu chữ) hoặc `icon.liquid`, trừ khai báo có chú thích lý do; diff chỉ 2 thẻ CSS | grep, bảng khai báo ↔ dòng base.css | code-reviewer | bảng | AC-7 |
**Task xong khi:** như T01. **Lượt:** code-reviewer; design-fidelity-qa 2 lượt (N1+N2, P2); a11y-auditor. **Đầu ra:** `--stf-ti-icon-w(-mobile)`, byte CSS, bảng tương phản.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa schema, rà chuỗi cứng. **Agent:** liquid-builder · 0,25. **Đầu vào:** schema T01. **Làm:** mọi `name`/`label`/`info`/option dùng `t:`; khóa đủ; chỉ có `en.default*.json` (ls `locales/`). **KHÔNG làm:** CSS, markup ngoài chuỗi.
- **File được phép sửa:** `locales/en.default.schema.json`, `locales/en.default.json` (chỉ nếu có chuỗi khách), `sections/trust-icons.liquid` (chỉ chuỗi).
- **LƯU Ý riêng:** 1. Heading/content là nội dung merchant, không qua `t` (spec §8). 2. Tên block hiển thị lấy từ setting `heading`: giữ id `heading` (đổi id mất dữ liệu). 3. Khóa `footer_color_scheme` đặt cạnh `settings.slideshow_color_scheme`. 4. (P2 dời từ T01, code-reviewer) `sections/footer-group.json:3` `name` đang dùng khóa `trust_icons.group_name` → chuyển khóa trung tính `footer_group.name` (group dùng chung với PRD-12b). 5. (P2 dời từ T01) bỏ `limit: 4` thừa ở block `item` (`sections/trust-icons.liquid:79`), giữ `max_blocks: 4` của section; file được phép sửa thêm `sections/footer-group.json`, `sections/trust-icons.liquid` (chỉ schema).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi thô trong schema (mọi nhãn bắt đầu `t:`); mọi khóa `t:` có trong `en.default.schema.json`; 13 tùy chọn icon có nhãn | grep + đối chiếu khóa | code-reviewer | bảng | AC-7 |
| AC-T05-N2 | N | Trình soạn thảo (`?view=qa-trust-icons`, panel section + Item) hiện 0 khóa thô `t:`; `info` custom_icon nêu "128 × 128 px, .png hoặc .svg, thay icon" bằng tiếng Anh thường | ảnh panel editor | người dùng | ảnh | AC-7 (CHỜ NGƯỜI) |
| AC-T05-R1 | R | Diff ⊆ file được phép; theme check 0 error (gồm `TranslationKeyExists`) | lệnh | code-reviewer | log | AC-7 |
Nhóm P: không áp dụng (chỉ chuỗi, 0 byte khách). Nhóm A: không áp dụng (0 chuỗi giao diện khách, 0 `aria-label`; icon ẩn). **Task xong khi:** như T01. **Lượt:** code-reviewer. **Đầu ra:** danh sách khóa.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25 · `/` và `/products/<handle>`, mobile. DoD theo CLAUDE.md mục 9.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Bundle CSS mỗi trang tăng ≤ byte T02-P1 + 10%; 0 request JS mới so `dev` | so HTML + bundle 2 trang | perf-auditor | bảng byte | AC-6 |
| AC-T06-P2 | P | ms Liquid `trust-icons` trung vị 5 lần ≤ ngưỡng Câu hỏi 4 (đề xuất, chờ xác nhận) | `qa/liquid-profile-file.cjs` | perf-auditor | JSON | AC-6 |
Lighthouse (Performance ≥ 91, Accessibility = 100) ở mốc template.

### Task.07 — A11y (cấp block)
a11y-auditor · 0,25 · DoD theo CLAUDE.md mục 9.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe (gồm best-practice) 0 vi phạm mọi mức trong `.trust-icons` + 0 `heading-order` cả trang: `/`, `/products/<handle>` × 375/1440 × scheme-1/2 (đổi class) | `tools/qa` axe, Chromium | a11y-auditor | JSON | AC-4 |
| AC-T07-A2 | A | NVDA/VoiceOver đọc 1 danh sách 4 mục, mỗi mục 1 heading cấp 2, không đọc icon | người dùng | người dùng | ghi chú | AC-4 (CHỜ NGƯỜI) |

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
- R1 (mâu thuẫn, báo lead): hợp đồng DOM không có landmark; script axe dự án bật `best-practice` → rule `region` có thể bắn với dải ngoài landmark, trượt AC-4. Mặc định: Câu hỏi 1.
- R2: PRD-12b dùng chung `footer_color_scheme` và `footer-group.json`; đổi tên/kiểu sau khi merge = mất dữ liệu merchant.

## 5. Đã quyết ở G2a (lead, 2026-12-06; Biên bản plan mục 0)
1. Landmark: `layout/theme.liquid` bọc `{% sections 'footer-group' %}` bằng `<footer>` (contentinfo); section KHÔNG tự là `<footer>`.
2. Chữ: tiêu đề `heading_style=heading` → class preset `heading-sm`; `subheading` → modifier `trust-icons__heading--subheading` đọc biến `--stf-ff/fs/fw/ls/tt-subheading` (khuôn `blocks/header-text.liquid:84–90`; không có class preset subheading). Mô tả `body-sm`. Cấp `-sm` là mặc định; css-builder đổi cấp khác chỉ khi design-fidelity-qa đo lệch, ghi lý do.
3. `enabled_on: { "templates": ["*"], "groups": ["footer"] }`: fixture `templates/index.qa-trust-icons.json` dùng được; merchant cũng thêm được vào trang (chấp nhận). Không cho vào header/aside.
4. T06: Liquid ≤ 2 ms trung vị (`shopify theme profile`).
6. T02 vòng 1 (lead 2026-12-06, theo design-fidelity-qa đo 1440 so ảnh ~13 px): tiêu đề `heading-sm` → `heading-md`, mô tả `body-sm` → `body-md` (md = 12 mobile / 13 desktop); liquid-builder đổi class (markup), css-builder chỉnh khoảng heading→mô tả cho tâm-tâm ~31 px ở 1440.
5. Trần 3 KB mỗi task: chấp nhận T01 ~4 KB, T02 ~3,7 KB (giữ AC R bắt buộc).

Lịch sử: 2026-12-06 lập (DỰ THẢO); 2026-12-06 lead duyệt G2a, chốt 5 điểm mục 5.; 2026-12-06 người dùng nâng trần CSS T02-P1 lên 1,9 KB.
