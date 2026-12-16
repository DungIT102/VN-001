# collection-banner — kế hoạch task (PRD-15)
Nguồn: `docs/specs/collection-banner.md`, `docs/plans/collection-banner.md` (chốt 2026-12-10). 2026-12-10, task-planner. Trạng thái: ĐÃ DUYỆT G2a (lead 2026-12-10). Trả lời câu hỏi mở: (1) có ảnh = `all-dresses`, không ảnh = `best-sellers` (lead tra `/collections.json`); cửa hàng dev KHÔNG có collection nào có mô tả → AC cần mô tả thật: nhờ người dùng thêm mô tả cho `all-dresses`, chưa có thì CHƯA KIỂM/nợ; (2) `main-menu`; (3) ghi nợ kiểm đã cấp cả dự án (2026-11-29). Hiện `/collections/*` trả 404 vì chưa có `templates/collection.json`.

## 0. Tóm tắt
**Đường:** ĐẦY ĐỦ. 12.2: (1) 0 JS đạt; (2) không sửa file dùng chung đạt; (3) 10 setting > 5 TRƯỢT; (4) ảnh có thể là LCP TRƯỢT; (5) không product/variant đạt.
**Rủi ro perf:** (a) CÓ: ảnh đầu trang là ứng viên LCP (kế hoạch §8) · (b) không: 0 JS mới, header trong suốt dùng `site-header.js` đã nạp (§7) · (c) có thể: header bật `transparent` bằng IntersectionObserver sau tải (`site-header.js:15–20`) + khung ảnh theo ratio → đo CLS · (d) không: 0 file nạp mọi trang; `collection.json` mới chỉ chạm `/collections/<handle>` → perf-auditor cấp block: **có** (T06).
**Task.04 gộp vào 02:** 4 trạng thái (plain, có ảnh, header trong suốt, mô tả rỗng) là nhánh Liquid (T01) + CSS (T02), không đổi lúc chạy.
Gộp: được bớt 1 nhánh + 1 lượt kiểm cùng file; mất T02 sát trần 1 ngày (chấp nhận, §0.1-5). T04 riêng: kiểm lặp cùng file/fixture. Ước tính 2,75–3,5 ngày; ban đầu, chưa hiệu chỉnh.

| Task | Áp dụng | Agent | File | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section (ngoài CSS), template, locale, fixture | 0,75–1 | `dev` @a92bcdb | `feat/PRD-15-collection-banner-t01-frame` |
| 02 Nội dung+style (gồm 04) | có | css-builder | thẻ CSS của section | 0,75–1 | 01 | `…-t02-content-style` |
| 03 Hành vi | N/A: 0 JS (Biên bản, kế hoạch §7) | — | — | — | — | — |
| 04 Trạng thái | N/A: gộp vào 02 | — | — | — | — | — |
| 05 i18n | có | liquid-builder | locale | 0,25 | 02 | `…-t05-i18n` |
| 06 Perf | cấp block (a, c) | perf-auditor | — | 0,25 | 05 | `perf/PRD-15-collection-banner-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25 | 05 | `a11y/PRD-15-collection-banner-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| B1 ảnh, h1, mô tả, lớp phủ | T01-N1, T02-N1, T02-N2 | N |
| B2 plain, 0 `<img>` | T01-N1, T02-N2 | N |
| B3 eager, CLS, CSS, 0 JS | T01-P1, T02-P1, T06-P1, T06-P2, T06-P3 | P |
| B4 h1, tương phản, nav, 24 px, axe, reflow | T01-A1, T02-A1, T02-A2, T05-A1, T07-A1..A3 | A |
| B5 header trong suốt | T01-N2, T02-N3, T07-A3 | N |
| B6 9 vị trí, cỡ tiêu đề | T01-N3, T02-N3 | N |
| B7 template, check, upload, khóa thô | T01-R1..R3, T02-R2, T05-N1 | R |
Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
01 → 02 → 05 → 06 ∥ 07. Không phụ thuộc block chưa merge; FR-CB-1 (CHỜ) không chặn. KHÔNG sửa: `site-header.*`, slideshow, `slide-frame`, base.css, css-variables, config/*, layout/*.
**Fixture:** `templates/collection.qa-collection-banner.json` (gitignored, không stage) → `/collections/<handle>?view=qa-collection-banner`; cần 1 collection có ảnh, 1 không ảnh (Câu hỏi 1); biến thể đổi trong fixture. `/collections/<handle>` = template thật.
**Lượt storefront** (§13): ≤ 2 AC hoặc 1 trình duyệt/lượt, trần ~22–24 lượt; mở qua `tools/qa/preview.cjs`; axe/computed sau `settle(page, '#CollectionBanner-…')`, vị trí nghỉ (`scrollIntoView({block:'center'})`). Sau `git switch`: `node qa/theme-dev-resync.cjs --log <log> --urls "<URL fixture>"`.
**Tương phản trên ảnh:** axe chỉ báo incomplete (kế hoạch §12) → công thức WCAG: nền hiệu dụng = `scheme-bg`×0,6 + ảnh×0,4 với ảnh #FFFFFF và #000000, so `scheme-text`.

## 3. Chi tiết từng task
### Task.01 — Khung
- **Mục tiêu:** section đúng schema §4, DOM §5, ảnh §8; template + fixture. **Agent:** liquid-builder · 0,75–1. **Đầu vào:** kế hoạch §0, §3–5, §8; spec §10.
- **Làm:** 10 setting đúng id/type/default; `enabled_on` collection; preset chỉ `name`; layout hiệu dụng = plain khi chọn plain hoặc không có `section.settings.image` lẫn `collection.image`; h1, mô tả (khi bật và không rỗng), nav (khi menu có link); khóa `t:` tối thiểu.
- **KHÔNG làm:** CSS (kể cả `{% style %}`), JS, header.
- **File được phép sửa:** `sections/collection-banner.liquid` (ngoài thẻ CSS), `templates/collection.json`, `locales/en.default.schema.json`, `locales/en.default.json`, `docs/specs/collection-banner.md`, `docs/plans/collection-banner.md`, `docs/tasks/collection-banner.md`; fixture `templates/collection.qa-collection-banner.json` (không stage).
- **LƯU Ý riêng:**
  1. LCP theo `image_priority`, KHÔNG `section.index` (CLAUDE §7): bật → eager + `fetchpriority: 'high'`; tắt → lazy, không fetchpriority.
  2. `data-transparent-header-ready` chỉ khi có ảnh VÀ `transparent_header`; "section đầu" do `site-header.js:15` tự xét (`main > .shopify-section:first-child`), banner không tự kiểm (mẫu `slideshow.liquid:20–21`).
  3. `collection.description` richtext merchant có thể chứa `<h1>` → 2 h1 (spec §12): không lọc, báo lead nếu fixture gặp.
  4. Plain: 0 `__media`, 0 `<img>`, 0 giữ chỗ; menu trống → 0 `<nav>`.
  5. Không `range`; option vị trí dùng lại khóa `t:` của slide nếu có; template chỉ `type`, không khai giá trị = default.
  6. `alt` = `image.alt` hoặc `""` (spec Q6), không dùng tên collection (lặp h1).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Có ảnh + layout ảnh: 1 `img` trong `__media`, `__overlay[aria-hidden=true]`, `--background_image`; không ảnh hoặc plain ép: `--plain`, 0 `img`, 0 `__media`; mô tả tắt/rỗng → 0 `__description` | `node qa/preview.cjs` 3 biến thể, đếm HTML | code-reviewer | HTML trích | B1, B2 |
| AC-T01-N2 | N | `data-transparent-header-ready` có khi ảnh + bật; 0 khi plain hoặc tắt | HTML 3 tổ hợp | code-reviewer | HTML trích | B5 |
| AC-T01-N3 | N | `--pos-*` khớp setting (3 vị trí); h1 có `.heading-5xl`/`.heading-6xl`/`.display-7xl` theo medium/large/x_large; 2 instance → 2 id khác | HTML fixture | code-reviewer | bảng setting → class | B6 |
| AC-T01-P1 | P | 0 `<script>`; `img` có width/height/`sizes="100vw"`/srcset 8 mốc §8; bật → `eager`+`fetchpriority="high"`, tắt → `lazy`; DOM ≤ 30 + số link | grep + đếm node | code-reviewer | số, file:dòng | B3 |
| AC-T01-A1 | A | Đúng 1 `<h1>`/trang (3 biến thể); `nav[aria-label]`>`ul`>`li`>`a`; 0 id trùng (1.3.1, 4.1.2) | đếm HTML | code-reviewer | HTML trích | B4 |
| AC-T01-R1 | R | Diff ⊆ danh sách; `theme check --path .` 0 error; `validate_theme` sạch (lỗi MCP = nợ); log theme dev 0 "Failed" cho section + `collection.json`; 2 URL HTTP 200 | lệnh, log | code-reviewer | log | B7 |
| AC-T01-R2 | R | Preset trùng default: 0 (`node tools/qa/preset-dupes.cjs sections/collection-banner.liquid`); template 0 khóa = default; 0 khai báo CSS | lệnh, đọc | code-reviewer | log | B7 |
| AC-T01-R3 | R | 10 setting có lý do ở kế hoạch §4; 0 trùng nghĩa `settings_schema.json`; nhãn/`info` không từ kỹ thuật; 0 `range` < 3 bước (CLAUDE §13) | bảng setting → toàn cục gần nhất | code-reviewer | bảng | B7 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9) đạt, cổng lead qua. **Lượt:** code-reviewer. **Đầu ra:** class §5, `id="CollectionBanner-{{ section.id }}"`, cờ có ảnh cho `{% style %}`, số DOM, 2 handle.

### Task.02 — Nội dung + style (gồm Task.04)
- **Mục tiêu:** CSS tầng 4/5 theo §6 cho plain, có ảnh, header trong suốt, mô tả rỗng. **Agent:** css-builder · 0,75–1. **Đầu vào:** đầu ra T01; spec §3–4, §11; kế hoạch §6, §9.
- **Làm:** grid một ô chồng media/overlay/content; padding `--stf-space-48`, gap `--stf-space-40`; 9 vị trí bằng `justify/align-self`; `aspect-ratio` qua biến; nav tự xuống dòng.
- **KHÔNG làm:** markup/schema (lỗi → quay lại T01, §12.3), JS, header, base.css.
- **File được phép sửa:** `sections/collection-banner.liquid` (CHỈ trong `{% stylesheet %}`, `{% style %}`); `docs/foundation-requests.md` (chỉ FR-CB-1).
- **LƯU Ý riêng:**
  1. Lớp phủ `background: var(--stf-scheme-bg); opacity: 0.6` và rộng mô tả `36rem`: tầng 4 tạm, kèm `/* MOVE→base.css */` (chờ FR-CB-1). Không 0,5 (3.55:1 trượt). Scheme nền trong suốt → lớp phủ tự vô hình, không nhánh riêng.
  2. Không đặt font-size/line-height/weight/text-transform cho h1 (`.heading-*`, `.display-7xl`, `--stf-tt-heading` ở base.css:532–725); mô tả không ép in hoa.
  3. `{% style %}` chỉ `--stf-collection-banner-ratio`, neo `#CollectionBanner-{{ section.id }}`, chỉ khi có ảnh; 16:9/21:9 là modifier tĩnh.
  4. Header trong suốt đè banner: vị trí `top_*` chừa `--stf-sh-height` (do `site-header.js` đặt) để chữ không nằm dưới header.
  5. Tiêu đề 56/42 px dài ở 320 px: `overflow-wrap: anywhere` (spec §12).
  6. Link mô tả (`.rte` không có luật ở base.css, grep 0) và nav: gạch chân (không chỉ màu), vùng chạm ≥ 24 px bằng padding.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Plain 1440, scheme-1, không ảnh: padding dọc 48 ±2, h1→mô tả 40 ±2, mô tả ≤ 576 px căn giữa; so spec ảnh 01: 0 lệch P0/P1 | fixture, computed + ảnh | design-fidelity-qa | bảng số + ảnh | B1, B2 |
| AC-T02-N2 | N | Có ảnh: cao = max(ratio, nội dung), tức khung ≥ ratio (adapt/16:9/21:9, lệch ≤ 1% khi nội dung thấp hơn khung; adapt chặn 100svh), ảnh phủ kín khung, chữ không bị cắt, chữ trên lớp phủ; plain cao = nội dung; mô tả rỗng: padding dưới h1 = 48 ±2 | 375 + 1440, `getBoundingClientRect` | design-fidelity-qa | bảng số + ảnh | B1, B2 |
| AC-T02-N3 | N | `top_left`/`middle_center`/`bottom_right` đúng góc (lệch ≤ 2 px); header trong suốt bật: header đè ảnh, giao hộp header ∩ chữ `top_left` = 0 px ở 375, 1440 | đo hộp (lượt 2) | design-fidelity-qa | bảng + ảnh | B5, B6 |
| AC-T02-P1 | P | CSS section ≤ 2,9 KB minified (trần ước tính, chốt sau lần đo đầu); 0 transition/animation thuộc tính layout | `node qa/css-size.cjs` + đọc | code-reviewer | byte, file:dòng | B3 |
| AC-T02-A1 | A | Plain scheme 1–4 ≥ 4.5:1; ảnh scheme 1–4 trên #FFF và #000: mô tả + link ≥ 4.5:1, tiêu đề ≥ 3:1 (1.4.3); focus ≥ 3:1 (1.4.11) | computed + công thức (Node) | a11y-auditor | bảng 16 cặp | B4 |
| AC-T02-A2 | A | axe 0 vi phạm mọi mức, plain + ảnh, 375 + 1440, sau `settle()`, vị trí nghỉ; link nav ≥ 24×24 (2.5.8); 320 px, tiêu đề 60 ký tự: `scrollWidth ≤ clientWidth` (1.4.10) | Playwright Chromium + axe | a11y-auditor | JSON + số | B4 |
| AC-T02-R1 | R | Lặp tầng thấp: 0 khai báo lặp base.css (§7 Reset, §8 Kiểu chữ, `.heading-*`) trừ có chú thích; 0 hard-code (grep hex, px ngoài breakpoint/1px); đúng 2 khai báo `MOVE→base.css` | bảng khai báo ↔ dòng base.css | code-reviewer | bảng | DoD tầng |
| AC-T02-R2 | R | Diff chỉ trong 2 thẻ CSS; `{% style %}` chỉ custom property, 0 `:root`; `theme check --path .` 0 error | `git diff` + lệnh | code-reviewer | diff, log | B7 |
**Task xong khi:** như T01. **Lượt:** code-reviewer; design-fidelity-qa 2 lượt (N1+N2, N3); a11y-auditor 1 lượt (A1+A2). **Đầu ra:** biến ratio, byte CSS, ảnh 4 trạng thái.

### Task.03 — N/A: 0 JS (Biên bản, kế hoạch §7). Task.04: gộp vào 02.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện `collection_banner.*`, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25. **Đầu vào:** khóa T01.
- **Làm:** rà nhãn, `info`, 9 option vị trí, header "Overlay"/"Quick navigation", aria-label nav; `info` ảnh: trống thì dùng ảnh collection, scheme trong suốt cần ảnh đủ tương phản (Biên bản Q1).
- **KHÔNG làm:** markup, CSS, đổi setting id.
- **File được phép sửa:** `locales/en.default.schema.json`, `locales/en.default.json`, `sections/collection-banner.liquid` (chỉ chuỗi `t:`).
- **LƯU Ý riêng:** (1) chỉ có `en` (codebase-map §9), không tạo locale khác; (2) không đổi khóa đã dùng (mất nhãn editor); (3) aria-label nav không chứa chữ "navigation" (trình đọc đã đọc vai trò); hiện T01 là "Collection navigation" → sửa; (4) P2 dời từ T01 (code-reviewer 2026-12-10): `sections/collection-banner.liquid:45,47,49` `cb_alt = cb_image.alt | escape` → escape kép vì `image_tag` tự escape: bỏ `| escape`; (5) P2 dời từ T01: ảnh collection `all-dresses` có alt admin RỖNG (lead tra `/collections.json`) nhưng HTML ra `alt="All dresses"` (Shopify trả tên collection khi alt trống) → lặp h1, trái spec Q6: khi `cb_image.alt == collection.title` thì `alt=""`. Thêm AC kiểm: HTML `qa-collection-banner` có `alt=""`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | Mọi khóa `t:` và filter `t` có trong 2 file locale: thiếu 0; editor 0 khóa thô | script đối chiếu khóa | code-reviewer | log | B7 |
| AC-T05-A1 | A | aria-label nav qua `t`; 0 chuỗi hiển thị cứng (4.1.2) | grep markup | code-reviewer | grep | B4 |
| AC-T05-N2 | N | (lead thêm 2026-12-10, P2 dời từ T01) `cb_alt` không còn `\| escape`; `qa-collection-banner` (all-dresses, alt admin rỗng) ra `alt=""`; ảnh có alt riêng khác tên collection thì giữ alt đó | HTML + đọc code | code-reviewer | HTML trích | B4 |
| AC-T05-R1 | R | Diff ⊆ 3 file, section chỉ đổi chuỗi và logic `alt` (LƯU Ý 4–5); JSON hợp lệ; `theme check --path .` 0 error | `git diff` + lệnh | code-reviewer | diff, log | DoD tầng |
Nhóm P: không áp dụng (chỉ chuỗi). **Lượt:** code-reviewer. **Đầu ra:** danh sách khóa.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25; 2 lượt (P1+P2, P3). Không đổi file thì không nhánh.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Có ảnh + priority: LCP element = ảnh banner, priority High, không lazy; 1 request ảnh; 0 byte JS mới | trace `/collections/<có ảnh>` 375 + 1440, trung vị 3 lần | perf-auditor | JSON, số | B3 |
| AC-T06-P2 | P | CLS section ≤ 0.01 ở 375, 1440 (ảnh + header trong suốt; plain), font chặn bằng `page.route` | layout-shift theo nguồn | perf-auditor | số | B3 |
| AC-T06-P3 | P | DOM section ≤ 30 + số link (menu 3, 12); 0 resource hint mới | đếm node, grep preload | perf-auditor | số | B3 |
Lighthouse (Perf ≥ 91, A11y = 100): mốc template, sau PRD-16.

### Task.07 — A11y (cấp block)
a11y-auditor · 0,25; 1 trình duyệt/lượt. Không đổi file thì không nhánh.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | `/collections/<handle>`: axe 0 vi phạm mọi mức (`settle()`, vị trí nghỉ); Tab: skip link → link mô tả → nav đúng thứ tự, focus không bị header che (2.4.3, 2.4.7, 2.4.11); 400% không cuộn ngang | Playwright 1440 + 375 | a11y-auditor | JSON + ảnh | B4 |
| AC-T07-A2 | A | forced-colors: chữ/link đọc được; NVDA/VoiceOver đọc h1, nav có tên | emulate + nghe | người dùng | ảnh, ghi chú | B4 (CHỜ NGƯỜI) |
| AC-T07-A3 | A | Header trong suốt trên ảnh: chữ header ≥ 4.5:1, icon ≥ 3:1 với nền hiệu dụng #FFF/#000 dưới lớp phủ scheme 1–4; trượt → nguyên nhân gốc §12.3, không vá ở banner | computed + công thức | a11y-auditor | bảng số | B4, B5 |

### FIX-21 — ảnh banner nhẹ hơn trên điện thoại (2026-12-16; nhánh `fix/FIX-21-collection-banner-mobile-image` từ dev)
- **Làm:** liquid-builder đổi `sizes` của CẢ HAI nhánh `image_tag` (eager, lazy) trong `sections/collection-banner.liquid` thành `(min-width: 48em) 100vw, 75vw`, khai một lần bằng `assign`. **File được phép sửa:** chỉ file đó. **KHÔNG:** widths, loading, fetchpriority, CSS, schema.
| ID | Nhóm | Tiêu chuẩn | Kiểm + ngưỡng | Người kiểm | Bằng chứng |
|---|---|---|---|---|---|
| FX21-N1 | N | Ở 412 px DPR 1,75 ảnh banner chọn `width=550`; ở 1440 px DPR 1 vẫn `width=1500` | `currentSrc` trên /collections/best-sellers | lead | log |
| FX21-P1 | P | /collections/best-sellers và /collections/all mobile: Perf trung vị 5 lượt ≥ 91 (THEME, gzip-proxy H2 + TTFB 300). LCP ghi số, không phải cổng (nợ) | `qa/lighthouse-store-cookie.mjs` | lead | summary JSON |
| FX21-A1 | A | A11y = 100 ở hai trang trên; `alt` không đổi | cùng lượt P1 | lead | JSON |
| FX21-R1 | R | Diff chỉ phục vụ N1; chuỗi sizes không lặp; theme check 0 error; validate_theme sạch | git diff, theme check | code-reviewer | log |

## 4. Rủi ro và điểm cần người quyết
1. Mô tả chứa `<h1>` → 2 h1. Mặc định: không lọc, báo người dùng nếu gặp.
2. CSS vượt 2,9 KB ≤ 20% sau đo đầu: lead chốt lại một câu (CLAUDE §14).
3. FR-CB-1 duyệt tên khác → nhánh `fix/` thay 2 khai báo tạm. Quick navigation có ảnh, designer D1–D7: nhánh `fix/` sau.

## 5. Câu hỏi mở
1. Handle collection có ảnh/không ảnh? (lead) Mặc định: liquid-builder tự tìm qua `/collections.json`; không có collection có ảnh → setting `image` trong fixture với ảnh có sẵn ở Files; vẫn không có → AC ảnh CHƯA KIỂM, xin nợ kiểm.
2. Menu 3/12 link cho fixture? (người dùng) Mặc định: `main-menu` có sẵn; thiếu 12 link → kiểm phần 12 bằng đọc code.
3. Cho ghi nợ kiểm AC storefront nếu theme dev hỏng? (người dùng) Mặc định: hỏi một lần cho cả block.

## Lịch sử thay đổi
- 2026-12-10 (lead, người dùng "đồng ý"): FIX sau T07-A3 (P0): nhánh `fix/PRD-15-collection-banner-transparent-header` trên t05, liquid-builder. AC-FX-N1: `data-transparent-header-ready` chỉ khi ảnh + bật + `color_brightness` chữ scheme > 125 (scheme 2/3/4 có, scheme 1 không). AC-FX-N2: `info` của `transparent_header` nêu điều kiện, khóa locale có. AC-FX-R1: diff chỉ section (Liquid điều kiện) + `locales/en.default.schema.json`; theme check 0 error; upload 0 Failed. Kiểm lại: code-reviewer + a11y-auditor AC-T07-A3.
- 2026-12-10 (lead, người dùng "Đồng ý"): AC-T02-N2 đổi "khung đúng ratio" → "cao = max(ratio, nội dung)" (Biên bản dòng đổi thứ 2); số đo dfqa lượt 1 đã đủ để chấm lại.
- 2026-12-10 (lead, Biên bản dòng "đổi"): T02 vòng 2: lớp phủ trung tính theo màu chữ scheme (`--stf-color-overlay` đen khi chữ sáng; `--stf-color-on-media` trắng khi chữ tối; opacity 0,6) qua biến tầng 5 `--stf-collection-banner-overlay`; banner có ảnh `max-height: 100svh` + ảnh `object-fit: cover`. AC-T02-A1 giữ nguyên ngưỡng. T05 thêm: `info` của `image_ratio` nói ảnh cao hơn màn hình sẽ bị cắt; `info` scheme bỏ câu nhắc tự chọn ảnh tương phản nếu đã có.
- 2026-12-10 (lead): T01 thêm class `collection-banner--ratio-{adapt|landscape_16_9|wide_21_9}` (chỉ khi có ảnh) vào hợp đồng DOM §5 để CSS chọn tỉ lệ; lead duyệt.
- 2026-12-10: DỰ THẢO (lượt 2).
- 2026-12-16 (lead): thêm FIX-21 (người dùng chốt A ở mốc template).
- 2026-12-16 (lead, FIX-21): FX21-N1 ĐẠT (412 → 550, 1440 → 1500); FX21-P1 ĐẠT (best-sellers 94 [93–95], all 94 [93–96]; LCP 2.658 / 2.756 ms, nợ > 2.500); FX21-A1 ĐẠT (100, alt không đổi); FX21-R1 ĐẠT (code-reviewer 0 phát hiện).
