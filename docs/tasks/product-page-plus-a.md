# product-page-plus-a: ảnh sản phẩm dạng lưới (PRD-19a)
Nguồn: `docs/plans/product-page-plus.md`, số đo video từ lead. Task-planner, 2026-12-22. ĐÃ DUYỆT G2a (lead, 2026-12-22).

## 0. Tóm tắt
**Đường:** đầy đủ; trượt 12.2 (1) có JS, (2) sửa `carousel`, (4) ảnh LCP, (5) dữ liệu biến thể.
**Rủi ro perf, CÓ cả 4:** (a) LCP: ảnh 1 to hơn · (b) JS lúc tải: `carousel-slider.js` · (c) xê dịch: đảo ảnh khi đổi biến thể · (d) file dùng rộng: `carousel` → có perf-auditor.

| Task (đều trong trần 1 ngày) | Agent | Nhánh `feat/prd-19a-product-media-grid-…` |
|---|---|---|
| B0 mốc, công cụ | functional-qa, perf-auditor | không; sau FIX-34 merge |
| T01 khung | liquid-builder | `t01-frame`, từ `dev` |
| T02 style | css-builder | `t02-content-style` |
| T03 hành vi | js-builder | `t03-behavior` |
| T06, T07 | perf-auditor, a11y-auditor | chỉ khi đổi file |

T04 N/A: không có trạng thái mới. T05 N/A: chỉ có `en`, khóa ở T01.

**AC block → AC task.** 19a lưới, cột dính: T02-N1, N3, N4 · mobile: T02-N2, T03-N3 · Trượt: T01-N1, T03-N4 · biến thể: T03-N1 · 19-P: mọi AC P · 19-A: mọi AC A, T03-N2.

## 1. Quy ước
- **CẤM ĐỤNG:** `config/*`, `templates/*.json` (trừ fixture `product.qa-*`), `sections/*-group.json`, `sections/site-header.liquid`, `snippets/header-nav.liquid`, `overlay-dialog`, vùng nền tảng.
- **M** = `tools/qa/prd19a-media.cjs <ca>` (B0 viết; thoát 0/1/2). **G<n>** = sản phẩm n ảnh, `?view=qa-media-grid`: 0 `qa-no-media`, 1 `qa-one-image`, 2 `qa-six-sizes`, 5 `long-satin-dress` (5 ảnh, sản phẩm trong video), G5m `qa-five-images` (5 ảnh, 3 màu gắn ảnh 1, 3, 5; dùng cho T03-N1, N3, P1), 12 `short-sequinned-strappy-dress`; **Gv** `qa-video`.
- **Đo:** gallery chính trong `.product-media`, sau `settle()`; mobile = `isMobile` + `hasTouch`. Không tính dialog zoom, header, banner, popup.
- **Bằng chứng:** N, P, A: lệnh + log, ảnh 375 và 1440. R: bảng file:dòng.
- **Bộ R:** `theme check --path .` 0 error; `validate_theme` sạch; `stylesheet-comments.cjs` thoát 0; `preset-dupes.cjs` = 0; §0.5 luật 1–5 không còn P1; 0 khai báo lặp `base.css` mục 7, 8 hay `carousel` (trừ có lý do); diff chỉ gồm file được phép.

### B0 (trước khi sửa)
1. functional-qa: lưu mốc `slideshow-controls-regress.cjs capture --parts H,C,T`, `product-media-follow.cjs`, `main-product-variant-change.cjs`.
2. functional-qa: `qa-five-images` do lead tạo; fixture `product.qa-media-grid.json` và `-off` (`enable_zoom: false`). Viết M; ca `base` chụp HTML + computed của gallery và 2 cột ở kiểu Trượt (`qa-main-product`, 375/768/1440).
3. perf-auditor: `lighthouse-store-cookie.mjs`, `BLOCK=theme`, mobile 5 lượt, sản phẩm 12 ảnh `?view=qa-main-product`.

**Xong khi:** `base` hai lần không khác; các ca lưới FAIL đúng lý do (U2).

## 2. Chi tiết
### Task.01: khung (không CSS, JS)
- **File:** `sections/main-product.liquid`, `blocks/_product-media.liquid`, `snippets/carousel.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/product-page-plus.md`, `docs/tasks/product-page-plus-a.md`.
- **Làm:** (1) setting `media_layout`, lớp `main-product--grid`, truyền `media_layout` cho block qua `content_for` (khai `@param`). (2) `carousel` thêm `static_wide` (lớp `carousel--static-wide`, `data-static-wide`) và `counter` (`data-carousel-counter`, `aria-hidden`, "1/N", chỉ khi > 1). (3) Lưới: `show_dots: false`, không thumbnail; mỗi slide ảnh có `<button class="product-media__open">` mở zoom, thay nút của khung. (4) `sizes`, `loading`. (5) Khóa `product_media.zoom_image` ("Zoom image i of N"); `info` của `show_thumbnails`: chỉ dùng cho kiểu Trượt.
- **LƯU Ý:** số trong tên nút là thứ tự trong dialog (chỉ ảnh). `static_wide` với 1 ảnh: bỏ `tabindex` của track vì không có script gỡ.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T01-N1 | Trượt và mọi nơi dùng `carousel` giữ nguyên HTML: regress `compare --parts H`, M `base`: 0 khác, bỏ qua khoảng trắng, id instance | functional-qa |
| T01-P1 | G5: ảnh 1 eager + high, 2 eager, 3–5 lazy. `sizes` nửa cột `(min-width: 75em) 35vw, (min-width: 48em) 27.5vw, 100vw`; hàng lẻ 70vw, 55vw, 100vw | code-reviewer |
| T01-A1 | HTML G5: 5 nút tên khác nhau (4.1.2); Gv: 0 nút ở video; `-off`: 0 nút, 0 dialog; 0 id trùng | a11y-auditor |
| T01-R1 | Bộ R; setting mới có lý do (kế hoạch §4), nhãn không từ kỹ thuật | code-reviewer |

### Task.02: style (không đổi luật kiểu Trượt)
- **File:** `sections/main-product.liquid`, `blocks/_product-media.liquid`, `snippets/carousel.liquid` (stylesheet, CSS notes).
- **Làm:** từ 48em: ẩn điều khiển, số đếm; track thành lưới 2 cột, khe `--stf-size-2`, ô 4/5 (đo video 535×667), slide cuối lẻ chiếm 2 cột; section bỏ `max-width` và khoảng đệm trên (ảnh sát ngay dưới header), cột thông tin tự có đệm trên `--stf-space-16`; cột ảnh 55%, từ 75em 70%; cột thông tin dính. Dưới 48em: ảnh tràn mép, prev/next chỉ khi `(hover: hover) and (pointer: fine)`. Nút ảnh `cursor: zoom-in`.
- **LƯU Ý:** (1) 70% ở 768 chừa ~180px cho form nên dùng 55%; đổi % thì đổi `sizes`. (2) `top` cố định giấu phần cuối của cột cao. Dùng `sticky; bottom: 0; align-self: end; min-height: calc(100svh - var(--stf-size-56))`. (3) Từ 48em gỡ `container-type: size`, `overflow: hidden` của khung, không thì cắt lưới. (4) Track `overflow-anchor: none` để đảo ảnh không kéo trang.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T02-N1 | M `grid`, G5, 768/1280/1440: mép trái ảnh 1 = 0; cột ảnh 55%/70% section ±1px; khe 2px; mép trên ảnh 1 = đáy header ±1px; ô thường tỷ lệ 4/5 ±1%; hàng 2+2+1, ảnh 5 trọn hàng; điều khiển và số đếm đều ẩn | design-fidelity-qa |
| T02-N2 | M `mobile`, G5, 320/375/767: slide rộng bằng trang ±1px; "1/5" góc dưới phải; 0 chấm; prev/next ẩn khi chạm, hiện khi dùng chuột | design-fidelity-qa |
| T02-N3 | M `sticky`, G12, 1440×900 và 1440×500, giữa gallery: cột ngắn mép trên = chiều cao header đang dính (`--stf-sh-height`, dự phòng 56px) ±1; cột dài mép dưới = đáy viewport ±1, cuộn từ đầu thấy đủ mọi phần | functional-qa |
| T02-N4 | M `edge`, 375/1440: G0 ô giữ chỗ; G1 trọn hàng, không số đếm; G2 một hàng; Gv video bấm phát được | functional-qa |
| T02-P1 | `main-product-cls.cjs` G5, chặn font, 3 lượt: CLS trong `.main-product` = 0. CSS thêm ≤ 2.100 B min cả 3 file (lead chốt sau lần đo đầu 1.978 B) | perf-auditor |
| T02-A1 | Vòng focus ≥ 3:1 trên ảnh sáng và tối (1.4.11), còn ở forced-colors; số đếm ≥ 4,5:1 trên nền trắng; 320px không cuộn ngang (1.4.10) | a11y-auditor |
| T02-R1 | Bộ R | code-reviewer |

### Task.03: hành vi
- **File:** `assets/carousel-slider.js`, `assets/main-product.js`.
- **Làm:** (1) `isStatic` = có `data-static-wide` và ≥ 48em. Khi tĩnh: ngắt IntersectionObserver, bỏ qua mũi tên và `go()`, gỡ `tabindex` track và `aria-roledescription`; dưới 48em khôi phục. (2) `show()` cập nhật số đếm. (3) `promote(index)`: trả slide đã dời về chỗ cũ, đưa slide mới lên đầu track. (4) `followSource` theo nút đã mở dialog. (5) `showMedia`: tĩnh thì `promote`, không thì `go`.
- **KHÔNG làm:** CSS `order` (lệch Tab, 2.4.3); `main-product.js` sửa DOM carousel.
- **LƯU Ý:** (1) Không ngắt observer: status đọc số slide ngay khi tải. (2) `followSource` lấy `[commandfor]` ĐẦU TIÊN nên lưới mở sai ảnh. Ghi nút bằng click pha capture trên `document`, lọc `[command="show-modal"]`; nút ngoài slide: cách cũ. (3) `slides` giữ thứ tự gốc; dưới 48em trả DOM về gốc. (4) Dời ảnh cuối lẻ: chép `sizes` của nó cho slide cuối mới. (5) Chỉ dời một node: dời iframe làm video tải lại.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T03-N1 | M `variant`, G5m, 1440, scrollY 0 và 600, màu 1→3→2→1: slide đầu = `data-featured-media-id`, còn lại thứ tự gốc, scrollY lệch ≤ 1px, `sizes` slide cuối là bản hàng lẻ. 375: DOM không đổi, track tới đúng ảnh | functional-qa |
| T03-N2 | M `zoom`, G12, mọi nút, chuột và Enter, 375/1440, Chromium + Firefox: dialog mở đúng `data-media-id`; Esc và nút đóng trả focus về nút đó | functional-qa |
| T03-N3 | M `resize`, G5m: 1440 chọn màu 3 → 375 → 1440: ở 375 DOM thứ tự gốc, số đếm khớp slide hiện, vuốt thì đổi; 0 lỗi console | functional-qa |
| T03-N4 | Regress `compare --parts H,C,T`, M `base`, 2 script còn lại của B0.1: bằng mốc. Không tính chấm đang chuyển động | functional-qa |
| T03-P1 | M `variant`, G5m, 1440: tổng `layout-shift` có `hadRecentInput` = false trong `.product-media` ≤ 0,1 mỗi lần đổi. Ghi byte gzip JS (không trần) | perf-auditor |
| T03-A1 | G5, 1440, sau tải 2 s: 0 `aria-roledescription`, track không nhận Tab, status rỗng, Tab qua 5 nút theo thứ tự nhìn. 375: mũi tên đổi slide (2.1.1) | a11y-auditor |
| T03-R1 | Bộ R; hai file chỉ nối qua `isStatic`, `promote`, `go`, `index`, `slides`; gỡ hết listener | code-reviewer |

### Task.06, 07: rà soát
| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T06-P1 | Lệnh B0.3 cho G12 và kiểu Trượt, mobile + desktop, trung vị 5: Perf ≥ 91, A11y = 100, CLS ≤ 0,1. `product-media-requests.cjs` G12: 0 ảnh dialog tải trước khi mở | perf-auditor |
| T07-A1 | axe G5, Gv, 375/1440, nghỉ và dialog mở: 0 vi phạm mọi mức; focus không bị header che (2.4.11) | a11y-auditor |
| T07-A2 | iPhone thật, NVDA/VoiceOver, đổi kiểu trong theme editor | người dùng |

## 3. Lịch sử
- 2026-12-22 (lead, G2a): ba câu hỏi mở trả lời bằng video, theo quyết định "tham khảo cách hiển thị hình ảnh" của người dùng: (1) ảnh lấp đầy ô; (2) mũi tên mobile ẩn khi chạm, giữ khi dùng chuột; (3) ảnh sát header, không giữ 24px. Tỷ lệ ô đổi 5/6 → 4/5 theo video, dùng cho cả mobile ở kiểu lưới. PRD-17a từng loại kiểu Grid và cố định cột 47%: thay thế CHỈ cho kiểu lưới; kiểu Trượt giữ 47%. Nếu T03-P1 trượt vì đảo ảnh, dừng và bàn lại, không nới ngưỡng.
- 2026-12-22 (lead, sau review T02): sửa 5 P2 trong T02. Lớp `product-media__frame--grid` do Liquid in thay `:has()` (Safari < 15.4 cắt mất lưới), nên T02 được sửa thêm markup của `_product-media` đúng một lớp và `@param static_wide` của `carousel`. Cột dính theo `--stf-sh-height`. Chỉ ẩn prev/next khi cảm ứng.
- 2026-12-22 (lead, cách hiểu T02-P1): đo được 0,0005–0,0008 trong `.main-product` ở cả 6 lượt; mọi nguồn trong đó là chữ của cột thông tin (h1, giá, nhãn) đổi font, 0 nguồn thuộc gallery hay cột. AC tính trên phần lưới gây ra nên ĐẠT; việc script chặn font mà vẫn đổi font để T06 xem lại.
