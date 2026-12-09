# main-list-collections — kế hoạch task (PRD-13)
Nguồn: `docs/specs/main-list-collections.md`, `docs/plans/main-list-collections.md` (ĐÃ CHỐT 2026-12-09 "chốt a"). 2026-12-09, task-planner. Trạng thái: ĐÃ DUYỆT (lead G2a 2026-12-09: câu hỏi 1, 3, 4, 5 theo mặc định; câu 2 hỏi người dùng, thiếu dữ liệu = nợ kiểm).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) 0 JS → đạt; (2) tạo snippet dùng chung `pagination` (PRD-16 dùng) → VI PHẠM; (3) 8 setting (section 6 + card 2) > 5; trạng thái hiển thị: rỗng, không ảnh, Inside/Outside, có/không phân trang → VI PHẠM; (4) ảnh hàng đầu có thể là LCP → VI PHẠM; (5) không product/variant → đạt.
**Rủi ro perf:** (a) CÓ: ảnh thẻ hàng đầu là ứng viên LCP (spec §7) · (b) không: 0 JS (kế hoạch §7) · (c) không: không đổi trạng thái lúc chạy; hover chỉ `transform`/`background-size` · (d) không: 0 file nạp mọi trang; CSS phân trang tầng 3 chỉ vào bundle trang có snippet → perf-auditor cấp block: **có** (T06, LCP + Lighthouse `/collections`).
**Task.04 gộp:** mọi trạng thái là nhánh Liquid (T01) + CSS (T02), không đổi lúc chạy.
| Lựa chọn | Được | Mất | Hợp? |
|---|---|---|---|
| Gộp 01/02 | bớt 1 nhánh, 1 lượt | T02 dày | có (§0.1-5) |
| T04 riêng | nhánh nhỏ | kiểm lặp cùng file | không |
Đề xuất: gộp; MẤT chấp nhận: T02 ~1 ngày (R1).
Ước tính 3–3,75 ngày; ban đầu, chưa hiệu chỉnh (sổ không ghi giờ).

| Task | Áp dụng | Agent | File (chủ) | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section, card, pagination (ngoài CSS), template, locale | 0,75–1 | `dev` @f98ce83 | `feat/PRD-13-main-list-collections-t01-frame` |
| 02 Nội dung+style | có (gồm trạng thái) | css-builder | 3 thẻ `{% stylesheet %}`/`{% style %}` | 0,75–1 | 01 | `…-t02-content-style` |
| 03 Hành vi | N/A: 0 JS (kế hoạch §7, Biên bản "0 JS") | — | — | — | — | — |
| 04 Trạng thái | N/A: gộp 01/02 (bảng trên) | — | — | — | — | — |
| 05 i18n | có | liquid-builder | locale, chuỗi | 0,25 | 02 | `…-t05-i18n` |
| 06 Perf | cấp block (a) | perf-auditor | — | 0,25 | 05 | `perf/PRD-13-main-list-collections-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25 | 05 | `a11y/PRD-13-main-list-collections-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| B1 số thẻ/trang, Trước/Sau | T01-N1, T02-N1 | N |
| B2 thẻ = 1 link, không ảnh, rỗng | T01-N2, T02-N1 | N |
| B3 hover/focus, reduced-motion | T02-N2, T02-A2 | N |
| B4 axe, h1, nav, 24×24, reflow, forced-colors | T01-A1, T02-A1, T02-A2, T07-A1, T07-A2 | A |
| B5 0 JS, CSS, ảnh, CLS, eager | T01-P1, T02-P1, T02-P2, T06-P1, T06-P2 | P |
| B6 setting cấm, nền tảng, check, upload, preset, base.css | T01-R1, T01-R2, T01-R3, T02-R1, T05-R1 | R |
Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
01 → 02 → 05 → 06 ∥ 07. Không phụ thuộc block chưa merge. KHÔNG sửa: base.css, css-variables, text-style-presets, config/*, layout/*, `sections/main-search.liquid`, `snippets/icon.liquid`, `assets/*.svg`.
**Fixture** (không dùng `index.qa-*`: cần template list-collections): `/collections` = `templates/list-collections.json` (Outside, rows 4); T01 tạo `templates/list-collections.qa.json` → `/collections?view=qa` (Inside, overlay 40, rows 1, cols 3) và `templates/list-collections.qa-dense.json` → `?view=qa-dense` (Outside, cols 5, rows 10, mobile 2, square). Không stage (Câu hỏi 1). `?page=2` / trang cuối để kiểm trang giữa/cuối.
**Lượt storefront** (§13): ≤ 2 AC/lượt; sau `git switch`: `node qa/theme-dev-resync.cjs --log <log> --urls "/collections,/collections?view=qa"`.
**Tra MCP 2026-12-09:** `visible_if` của theme block được đọc `section.settings.<id>` (ValidVisibleIf, Theme Check không kiểm); static block render được trong `for`, cần `{% doc %}`; `paginate` 1–250; Theme Store: Collection list PHẢI dùng `collection.featured_image`, `collection.title` không cắt.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** section + static card + pagination + template, đúng hợp đồng DOM §5. **Agent:** liquid-builder · 0,75–1. **Đầu vào:** kế hoạch §0, §3–5, §8.
- **Làm:** page size = rows × columns_desktop, `paginate collections by` biến đó; vòng `content_for 'block'` theo kế hoạch §0 + tham số index, position; `image_tag` theo §8; pagination khi `paginate.pages > 1`; chữ mẫu đặt ở `default`, preset chỉ khai static block `collection-card` (`_collection-card`, `static: true`), không khai settings; khóa `t:` tối thiểu; 2 fixture.
- **KHÔNG làm:** CSS, JS, asset.
- **File được phép sửa:** `sections/main-list-collections.liquid`, `blocks/_collection-card.liquid`, `snippets/pagination.liquid` (ngoài thẻ CSS), `templates/list-collections.json`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/main-list-collections.md`, `docs/plans/main-list-collections.md`, `docs/tasks/main-list-collections.md`; fixture `templates/list-collections.qa*.json` (không stage).
- **LƯU Ý riêng:**
  1. Static block trong vòng: mọi thẻ chung `block.id` và settings → KHÔNG đặt `id` theo `block.id` (duplicate-id); `{% style %}` card chỉ phát ở thẻ đầu (tham số index), neo `#shopify-section-{{ section.id }}`.
  2. `overlay_opacity`: `visible_if: "{{ section.settings.content_position == 'inside' }}"` (hợp lệ theo tài liệu, chưa thử editor); không chạy → dự phòng Biên bản: chuyển lên section, báo lead.
  3. Ảnh `collection.featured_image` (Theme Store), `alt=""`; không ảnh → khung `aria-hidden` giữ ratio. Tên KHÔNG cắt (Theme Store), không phải heading.
  4. Không có `chevron-right.svg`; `icon.liquid` tên sai lặng lẽ rơi về `arrow-right` (Câu hỏi 3).
  5. Khóa trung tính `pagination.*`, không dùng `main_search.*` (PRD-16 dùng chung).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | `?view=qa` trang 1: 3 `<li>`, có Sau, 0 Trước; `?page=2` có cả hai; trang cuối = phần dư, 0 Sau, `aria-current` đúng số; `/collections` (≤ 12 collection) 0 `nav.pagination` | `node qa/preview.cjs <path>`, đếm HTML | code-reviewer | HTML trích 4 URL | B1 |
| AC-T01-N2 | N | Mỗi `<li>` 1 `a.collection-card` href = `collection.url`; modifier = setting; không ảnh → khung; 0 collection → "No collections", 0 `<ul>` (đọc code nếu store thiếu dữ liệu) | HTML + file:dòng | code-reviewer | bảng | B2 |
| AC-T01-N3 | N | Editor: Outside → ẩn `overlay_opacity`, Inside → hiện; chọn card không lỗi; đổi setting section không nhân đôi thẻ | panel editor `?view=qa` | người dùng | ảnh | B6 (CHỜ NGƯỜI) |
| AC-T01-P1 | P | 0 `<script>`/`{% javascript %}`; mọi `img` có width/height/`sizes`/`widths: 240…1440`; eager đúng `index ≤ columns_desktop`, đúng 1 `fetchpriority="high"`, còn lại `lazy`; DOM ≤ 10 node/thẻ, ghi số `?view=qa-dense` | grep + đếm node | code-reviewer | số, file:dòng | B5 |
| AC-T01-A1 | A | 1 `<h1>`; `ul[role=list]` > `li`; tên link = tên collection; nav có `aria-label`, `aria-current="page"`, Trước/Sau có tên, icon `aria-hidden`; 0 id trùng (1.3.1, 4.1.2); axe 0 vi phạm mọi mức, 2 fixture, 1440 | axe Chromium + ariaSnapshot | a11y-auditor | JSON | B4 |
| AC-T01-R1 | R | Diff ⊆ danh sách; `theme check --path .` 0 error; `validate_theme` sạch (lỗi MCP = nợ); log theme dev 0 "Failed", `/collections` 200; 0 khai báo CSS | lệnh, log | code-reviewer | log | B6 |
| AC-T01-R2 | R | Preset trùng default: 0 (`node tools/qa/preset-dupes.cjs sections/main-list-collections.liquid`); template JSON không khai giá trị = default; `{% doc %}` ở card, pagination | lệnh, đối chiếu | code-reviewer | log | B6 |
| AC-T01-R3 | R | 8 setting có lý do ở kế hoạch §4; 0 trùng nghĩa `settings_schema.json`; 0 setting scheme/collection/image/button; nhãn không từ kỹ thuật | bảng setting → toàn cục gần nhất → lý do | code-reviewer | bảng | B6 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md mục 9) đạt, cổng lead qua. **Lượt:** code-reviewer, a11y-auditor, người dùng. **Đầu ra:** class theo hợp đồng DOM §5, tham số card, số DOM.

### Task.02 — Nội dung + style (gồm trạng thái)
- **Mục tiêu:** lưới, thẻ, hover, phân trang bằng token. **Agent:** css-builder · 0,75–1. **Đầu vào:** đầu ra T01, kế hoạch §0, §6.
- **Làm:** section: grid `--stf-lc-cols-m/-d`, gap `--stf-product-grid-gap`, lề `--stf-layout-padding`; card: ratio, overlay, zoom `scale(1.05)`, gạch chân `background-size` 0→100%, khung không ảnh `--stf-scheme-bg-secondary`; pagination tầng 3; `{% style %}` chỉ phát biến khác default.
- **KHÔNG làm:** markup, schema, base.css; chặn số dòng tên.
- **File được phép sửa:** 3 file theme của T01 (chỉ `{% stylesheet %}`, `{% style %}`), `docs/foundation-requests.md` (nếu thiếu token).
- **LƯU Ý riêng:**
  0. (dời từ review T01, 2026-12-09) a) nút Sau dùng `chevron-left` + `.pagination__icon--next`: PHẢI có luật lật (`scaleX(-1)`), xét `:dir(rtl)` hoặc ghi nợ RTL; b) static block lặp sinh `<div class="shopify-block">` giữa `li` và `a` → selector không dùng `li > a`.
  0c. (2026-12-09, người dùng "ok" theo a11y A1) overlay Inside: min/default 45% (range 45–80), fallback CSS 0.45; 40% trượt 2,85:1 trên ảnh trắng.
  1. Chữ Inside `--stf-color-on-media`, overlay `--stf-color-overlay` (base.css:273–275).
  2. Gạch chân trên span `inline` (chạy qua 2 dòng); hover trong `@media (hover: hover)`.
  3. Reduced-motion có sẵn base.css:474 → không viết lại.
  4. Ring focus trên `a`, không bị `overflow: hidden` của `__media` cắt.
  5. Inside cỡ tên < 24 px cần 4,5:1.
  6. Ngân sách CSS (§14, trần ước tính, chốt sau lần đo đầu): section 0,6 + card 1,5 + pagination 0,8 = 2,9 KB min. **Đổi 2026-12-09 (người dùng "ok", đo lần đầu 3372 B, +16%): trần mới section 0,6 · card 1,8 · pagination 1,05 = 3,45 KB min.**
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | 1440 so `Collection-list-03` (Outside) và `-01` (`?view=qa`) 0 lệch P0/P1; cột bằng nhau ±1 px, gap = computed `--stf-product-grid-gap`; 375: 1 cột (qa-dense 2); ratio = setting; khung không ảnh cùng ratio; ô phân trang 40×40, cách 8; tên 1,5× ở 320 không tràn | rect/computed, ảnh | design-fidelity-qa | bảng, ảnh | B1, B2 |
| AC-T02-N2 | N | Hover và focus-visible: img `transform` = scale(1.05), `background-size` gạch chân cuối = 100% trên mọi dòng (tên 2 dòng, thay DOM); transition dùng `--stf-duration-base`/`--stf-ease-out` | computed + ảnh | design-fidelity-qa | bảng | B3 |
| AC-T02-P1 | P | CSS min ≤ 2,9 KB tổng (từng file ≤ trần LƯU Ý 6); 0 animate thuộc tính layout; `{% style %}` chỉ custom property, ≤ 1 thẻ mỗi section | `node qa/css-size.cjs ../sections/main-list-collections.liquid ../blocks/_collection-card.liquid ../snippets/pagination.liquid`; đếm `<style>` | code-reviewer | byte, số | B5 |
| AC-T02-P2 | P | CLS nguồn trong `.list-collections` = 0 lúc tải (chặn font), 1440/375, 2 fixture | script mới `tools/qa/list-collections-cls.cjs` (mẫu `trust-icons-cls.cjs`) | design-fidelity-qa | JSON | B5 |
| AC-T02-A1 | A | Tên ngoài ảnh, số trang ≥ 4,5:1; Inside overlay 40 trên ảnh store ≥ 3:1 (≥ 4,5 nếu < 24 px) (1.4.3); viền ô ≥ 3:1 (1.4.11); ring focus không bị cắt (2.4.7); ô ≥ 24×24 (2.5.8) | công thức WCAG, `contrast-slideshow-overlay.cjs` làm mẫu | a11y-auditor | bảng số | B4 |
| AC-T02-A2 | A | 320×568, 320×256: 0 cuộn ngang (1.4.10); forced-colors còn viền ô và trang hiện tại khác ô thường; reduce → `transition-duration` ≤ 0,01 ms | Playwright Chromium | a11y-auditor | số, ảnh | B3, B4 |
| AC-T02-R1 | R | 0 hex/px thô ngoài §6; 0 Liquid trong `{% stylesheet %}`; 0 khai báo lặp base.css (mục 7 Reset, 8 Kiểu chữ) hoặc `icon.liquid`, trừ có chú thích lý do; CSS phân trang chỉ trong snippet | grep, bảng khai báo ↔ dòng base.css | code-reviewer | bảng | B6 |
**Task xong khi:** như T01. **Lượt:** code-reviewer; design-fidelity-qa 2 lượt (N1+N2, P2); a11y-auditor. **Đầu ra:** biến `--stf-lc-*`, byte CSS, bảng tương phản.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, rà chuỗi cứng. **Agent:** liquid-builder · 0,25. **Đầu vào:** schema/markup T01. **Làm:** mọi `name`/`label`/`info`/option dùng `t:`; khóa `pagination.*`, `list_collections.*`; chỉ có `en` (`ls locales/`). **KHÔNG làm:** CSS, markup ngoài chuỗi, khóa `main_search.*`.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, 3 file theme T01 (chỉ chuỗi).
- **LƯU Ý riêng:** 1. Tên collection là dữ liệu admin, không qua `t`. 2. Giữ id setting (đổi id mất dữ liệu). 3. "All collections" in hoa bằng CSS, không viết hoa trong locale. 4. Nhãn số trang dùng `t: number:` (filter tự escape, §13).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi thô schema; mọi khóa `t:`/`t` có trong locale; 0 chuỗi cứng trong 3 file | grep + đối chiếu | code-reviewer | bảng | B6 |
| AC-T05-N2 | N | Editor section + card: 0 khóa thô | ảnh panel `?view=qa` | người dùng | ảnh | B6 (CHỜ NGƯỜI) |
| AC-T05-A1 | A | `aria-label` nav, Trước, Sau qua `t` (4.1.2); nhãn 1,5× ở 320 không vỡ ô | grep + thay DOM | a11y-auditor | ảnh | B4 |
| AC-T05-R1 | R | Diff ⊆ danh sách; theme check 0 error (gồm `TranslationKeyExists`) | lệnh | code-reviewer | log | B6 |
Nhóm P: không áp dụng (chỉ chuỗi). **Lượt:** code-reviewer, a11y-auditor, người dùng. **Đầu ra:** danh sách khóa.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25 · `/collections` là cả template list-collections nên đo Lighthouse ở đây.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Ảnh LCP 375/1440 là ảnh thẻ hàng đầu: không lazy (eager); chỉ ảnh thẻ 1 có `fetchpriority=high` (Biên bản 12-09, phương án B: LCP 1440 là thẻ khác vẫn đạt nếu eager); `currentSrc` ≤ 1 bậc `widths` trên rect × DPR; 0 request JS mới so `dev` | Playwright | perf-auditor | JSON | B5 |
| AC-T06-P2 | P | Lighthouse `/collections` mobile/desktop trung vị 3 lần: Performance ≥ 91, Accessibility = 100, CLS ≤ 0,1 | lighthouse 13.6 | perf-auditor | JSON | B5 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,25.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe 0 vi phạm mọi mức: 1440/375 × Outside/Inside × trang 1/cuối; Tab thẻ → phân trang đúng thứ tự (2.4.3), ring thấy rõ, 400% không cuộn ngang | axe + Tab, Chromium | a11y-auditor | JSON | B4 |
| AC-T07-A2 | A | NVDA/VoiceOver đọc h1, danh sách n mục, tên link, "trang hiện tại" | người dùng | người dùng | ghi chú | B4 (CHỜ NGƯỜI) |

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
- R1: T02 vượt 1 ngày → tách `t02a` (section+card) / `t02b` (pagination).
- R2: `pagination` dùng ở PRD-16: đổi tham số sau merge phải sửa cả nơi gọi.
- R3 (lệch kế hoạch): §9 CSS ≈ 2,5 KB vs §14 ra 2,9 KB; §2 fixture `index.qa-*` → alternate template; §4 thiếu lý do `heading_size`, `overlay_opacity` (T01-R3).

## 5. Câu hỏi mở
1. (lead) `.gitignore` chỉ có `templates/index.qa*.json` → thêm `templates/list-collections.qa*.json` ở chore handoff; mặc định: thêm, đến lúc đó không stage.
2. (người dùng) Store có collection không ảnh, tên dài, đủ ≥ 7 collection? Mặc định: người dùng tạo 2 collection QA; không thì AC liên quan CHƯA KIỂM (nợ).
3. (lead) Icon Sau: mặc định `chevron-left` lật bằng CSS, không thêm asset.
4. (lead) `heading_size` 3 lựa chọn và default? Mặc định chọn class `heading-*` gần nhất theo đo T02.
5. (lead) Thêm `enabled_on: { templates: ["list-collections"] }`? Mặc định: có.

Lịch sử: 2026-12-09 lập (DỰ THẢO).
- 2026-12-09: AC-T06-P1 sửa theo Biên bản (người dùng chọn B) — bỏ yêu cầu ảnh LCP phải có fetchpriority=high; chỉ ảnh thẻ 1 high, LCP phải eager.
