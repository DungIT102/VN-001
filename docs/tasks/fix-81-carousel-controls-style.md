# fix-81-carousel-controls-style: kế hoạch task (FIX-81)
Nguồn: `docs/plans/fix-81-carousel-controls-style.md` (chốt phương án B, 2026-12-27). Lập 2026-12-27, task-planner. Trạng thái: DỰ THẢO. Đầu vào: đủ.
Số dòng dưới đây đọc ở thư mục chính ngày lập.

## 0. Tóm tắt
**Đường:** đầy đủ (cỡ L, sửa snippet dùng chung). **Nhánh:** `fix/FIX-81-carousel-controls-style`.
**Rủi ro perf:** (a) LCP: ảnh đầu gallery, không đổi thuộc tính ảnh · (b) JS: không thêm · (c) xê dịch: đổi slide, đổi biến thể · (d) `carousel.liquid` dùng rộng: có. perf-auditor cấp block: không, vì (c), (d) đo đủ bằng CLS fixture và byte; Lighthouse ở mốc template.

| Task | Agent | Ước tính (chưa hiệu chỉnh) | Phụ thuộc |
|---|---|---|---|
| t01-02 | liquid-builder, rồi css-builder | ≤ 1 ngày | - |
| 03, 04 | N/A: không JS, không trạng thái mới | - | - |
| 05 | N/A: không chuỗi mới | - | - |
| 06, 07 | mốc template | - | - |

## 1. AC block → AC task
| Block | AC task |
|---|---|
| B-N1 | N1 |
| B-N2 | N2 |
| B-N3 | N3 |
| B-A1 | A1 |
| B-A2 | A2 |
| B-P1 | P1, P2 |
| B-R1 | R1 |

## 2. Task t01-02
**Mục tiêu:** xem nhanh và gallery (không phải lưới) dùng kiểu `minimal`; ảnh nhỏ từ 48em, slideshow, zoom, announcement-bar, lưới giữ nguyên.

**File được phép sửa** (viết ở nháp `../VN-003-blog`, không theme dev, không commit):
- `snippets/carousel.liquid`, `sections/quick-view.liquid` (nháp = chính về số byte)
- `blocks/_product-media.liquid`: nháp có thêm PRD-34 (dòng 6, 11, 16, 71-73, 116-122). Sang chính: Edit đúng từng đoạn FIX-81, KHÔNG chép đè file.
- `tools/qa/fix81-minimal.cjs` (mới, thư mục chính)
- `docs/carousel-liquid.md`, `docs/quick-view-liquid.md`, `docs/_product-media-liquid.md`, `docs/impact-map.md` (dòng `carousel.liquid`), `docs/plans/…` và `docs/tasks/fix-81-…md`

**Chỉ đọc:** `snippets/product-model.liquid`, `snippets/product-media-video.liquid`, `sections/slideshow.liquid`, `sections/announcement-bar.liquid`, `assets/base.css`, `assets/*.js`.

### 2.1 liquid-builder
1. `carousel.liquid:66`: thay `thumbnails == blank` bằng `(thumbnails trống HOẶC carousel_pos == 'bottom')`; Liquid không có ngoặc nên tách `assign`. Sửa `{% doc %}` dòng 24 và dòng 32 (`--stf-carousel-dim` cũng là nền của minimal, mặc định trong suốt).
2. `quick-view.liquid:116-126`: thêm `controls_style: 'minimal'`.
3. `_product-media.liquid:170-182`: truyền `'minimal'` khi `is_grid == false`, lưới truyền `'default'` (B-N2: lưới 0 khác). Zoom (`:203-213`) không đổi.

### 2.2 css-builder: `carousel.liquid`
**(a) Ảnh nhỏ từ 48em.** Luật minimal chạm `.carousel__dot--thumb`: `filter` của dải (:534-537), `transition` (:555-558), `translate` 52px cho ảnh sau ảnh đang chọn (:560-562), vạch `::before`/`::after` (:564-596; `::after` hiện thành vạch trắng trên ảnh), nền forced (:673-676, đã bị luật ảnh nhỏ :439 đặc hiệu cao hơn đè nền). Giữ nguyên bằng MỘT khối `@media (min-width: 48em)` đặt sau :612, ba luật:
- `.carousel--controls-minimal .carousel__dots:has(> .carousel__dot--thumb)`: `filter: none`
- `.carousel--controls-minimal .carousel__dots .carousel__dot.carousel__dot--thumb`: `translate: none; transition: none`
- `.carousel--controls-minimal .carousel__dots .carousel__dot--thumb::after`: `content: none`

**(b) Một hàng, co theo khung** (chữ 100 %, chấm 24, nút 36, khe 8; hàng = 88 + 24n + dịch chuyển):

| Hàng (px) nếu chỉ bật minimal | n=2 | n=6 | n=12 |
|---|---|---|---|
| 100 %, 320 và 375 | 188 | 284 | 428 |
| 200 %, 320 (375 thêm khoảng 3) | 360 | 552 | 840 |

Khung gallery ước tính 280/335 (100 %), 240/295 (200 %): tràn hoặc nút rớt dòng. Sửa:
- FIX-60 (:337, :342, :347): thay `:not(.carousel--controls-minimal)` bằng `:not(:where(.carousel--controls-minimal[data-autoplay]))`, hai luật sau thêm tiền tố `.carousel` để GIỮ đặc hiệu 0,3,0 (thấp hơn thì luật 48em :421 đè; cao hơn thì đè hàng ảnh nhỏ :427).
- Một luật mới cho `.carousel.carousel--controls-bottom.carousel--controls-minimal:not([data-autoplay])`: `--stf-carousel-bar-travel: min(var(--stf-size-56) - var(--stf-size-4), max(var(--stf-container-xs) * 0.075, 100cqi - var(--stf-carousel-controls-end, 0px) - var(--stf-container-xs) * 0.775))`.
- :564-576: `inline-size: calc(var(--stf-carousel-bar-travel) + var(--stf-size-4))`; `inset-inline-start: calc((var(--stf-carousel-dot-size, var(--stf-size-24)) - var(--stf-size-4)) / 2)` (bằng 56px và 10px như cũ khi đủ chỗ).

| Công thức | Được | Mất |
|---|---|---|
| Theo `cqi` (chọn) | không Liquid mới; 6 chấm vừa một dòng ở 280 (dịch chuyển 32) | khung < 300px: vạch ngắn hơn slideshow kể cả khi ít ảnh |
| Theo số ảnh (biến in từ Liquid) | chỉ co khi thật sự thiếu chỗ | thêm thuộc tính style, công thức phụ thuộc số nút |

Sau sửa: 100 % n=6 một dòng, n=12 hai dòng chấm; 200 % ở 320: n=2 một dòng, n=6 hai, n=12 ba dòng chấm. Nút luôn cùng hàng hai bên cụm chấm.

**(c) Nền tối khi xem nhanh có video, < 48em.** :534 đổi `transparent` thành `var(--stf-carousel-dim, transparent)`. Trong `quick-view.liquid` (cạnh :237-249), `@media (width < 48em)` trên `.carousel.quick-view__carousel--video`: `--stf-carousel-dim: var(--stf-color-scrim); --stf-carousel-shadow: transparent`.

| Cách | Được | Mất |
|---|---|---|
| Biến CSS (chọn) | kiểu mới ở mọi nơi, nền tối đúng ca cần | thêm 1 luật |
| Liquid chỉ truyền minimal khi không video | 0 CSS | sản phẩm có video mất kiểu mới cả trên desktop |

**Zoom, 3D (`_product-media.liquid:258-260, 410`):** KHÔNG đổi. Chỗ chừa tính theo cỡ nút zoom, không theo nút carousel; hàng vẫn cao 36px. Chỉ đo lại (N3).

### LƯU Ý
1. Biến `--stf-carousel-bar-shift` tham chiếu `travel` tại phần tử gốc: đặt `travel` mới ở CHÍNH `carousel-slider`, không ở `.carousel__dots`. Cột dọc (`end`) không được đổi.
2. `cqi` đo theo khung ở gallery (`.product-media__frame`), theo cả panel ở xem nhanh, theo viewport ở slideshow.
3. Chấm xuống dòng: các dòng sau chấm đang chọn lệch thêm đúng `travel` (nằm trong phần đệm sẵn). Chấp nhận, a11y-auditor xem ảnh. Không co chấm dưới 24px.
4. Gallery có video < 48em: nút nằm ĐÈ đáy khung (`position: absolute`, không có luật riêng như xem nhanh), đè thanh phát video. Lỗi có từ trước, không sửa ở đây (câu hỏi 3).
5. Ảnh gallery là `contain`: ảnh ngang để lộ dải nền sáng dưới nút; đó là ca nền trắng của A2.
6. `{% stylesheet %}` không chú thích; cập nhật ghi chú CSS :191-202 trong `{% comment %}`. `featured-product` (chỉ có ở nháp) render cùng block nên cũng đổi kiểu.

### AC
Lệnh chạy từ `tools/`, kèm `QA_BASE=… STORE_PASSWORD=$STORE_PASSWORD MSYS_NO_PATHCONV=1`. "F81" = `node qa/fix81-minimal.cjs <chế độ>`, css-builder viết, in PASS/FAIL, thoát 1 khi trượt. Số ảnh 2/6/12: bớt hoặc nhân `.carousel__dot` trong DOM từ `short-sequinned-strappy-dress` (chỉ đo bố cục). Chữ 200 % = `html` 32px.
Chụp baseline TRƯỚC khi đưa sang chính: `node qa/slideshow-controls-regress.cjs capture <scratchpad>/base81`.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| N1 | Prev/next, vạch của xem nhanh và gallery < 48em trùng slideshow `bottom`; không nút pause, không `data-progress` | F81 `style`: 375×812, so với `/?view=qa-slideshow-controls` section 1: color, background, filter, width, height, transition, clip-path của nút, chấm, `::before`/`::after`: 0 khác. Không tính: nút pause, animation. **U2: chạy trên bản hiện tại phải FAIL** | functional-qa | log FAIL trước, PASS sau |
| N2 | Ảnh nhỏ từ 48em, lưới, zoom, slideshow, announcement-bar không đổi | `slideshow-controls-regress.cjs capture <new>` rồi `compare <base81> <new>`: chỉ được khác ở khóa product, quickview; 0 khác ở fixture, home, qa-carousel. F81 `same` (baseline/mới) ở 768, 1440: dải ảnh nhỏ (gallery thường) và `?view=qa-media-grid` ở 375 (chuột), 1440: computed, rect 0 khác. Không tính: phần tử `display:none` | functional-qa | hai log |
| N3 | Prev, cụm chấm, next cùng một hàng, trong khung; không che nút khác | F81 `matrix`: {320, 375} × {100, 200 %} × n {2, 6, 12}, gallery và xem nhanh, LTR và RTL: tâm dọc prev = next (±1px), không ra ngoài khung, 0 cuộn ngang, 0 giao rect với zoom, nút 3D (`qa-3d`), play video (`qa-video`). Thêm 768, 1440 với `?view=qa-main-product-off` (chấm cạnh zoom) | functional-qa | bảng ô + ảnh ô 320/200 % |
| A1 | Vùng chạm, focus, forced-colors, reduced-motion đạt | F81 `a11y`: xem nhanh, gallery ở 375, 1440: tâm hai chấm kề ≥ 24, nút ≥ 24×24 (2.5.8); Tab qua mọi nút, vòng focus thấy trọn trên nền trắng, đen (2.4.7); forced-colors thấy mọi nút, chấm; reduced-motion transition ≈ 0; axe 0 vi phạm mọi mức | a11y-auditor | log axe, ảnh focus, forced |
| A2 | Mũi tên, vạch nghỉ, vạch chọn ≥ 3:1 với nền liền kề (1.4.11) | F81 `contrast`: pixel, DPR 2, ảnh ép trắng và đen ở 375, 1440; `qa-video` xem nhanh 375 với nền hộp thoại của cả ba scheme: nút, chấm có nền `--stf-color-scrim`; cùng sản phẩm ở 1440: nền trong suốt | a11y-auditor | bảng tỉ lệ |
| P1 | CLS của carousel = 0 | F81 `cls`: next ×3 (gallery, xem nhanh 375, 1440) và đổi biến thể trong xem nhanh; tính cả `hadRecentInput`; 0 entry có nguồn trong `.carousel` | functional-qa | log |
| P2 | Nhẹ, không đổi tải | `node qa/minify-stylesheet.cjs ../snippets/carousel.liquid`: ≤ 11.996 + 600 B; 0 request, 0 script mới; diff không chạm `loading`, `fetchpriority`, `sizes` | code-reviewer | số byte, diff |
| R1 | Sạch, đúng ranh giới | `shopify theme check --path .` 0 error; `validate_theme` hợp lệ; `node qa/stylesheet-comments.cjs` 0; `CLAUDE.md` §0.5 luật 1-5 không P1; 0 khai báo lặp base.css; 0 giá trị cứng thiếu lý do; chỉ file trong danh sách; `_product-media` ở chính còn đủ nội dung cũ | code-reviewer | output, bảng luật |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng 01-02 (`CLAUDE.md` §9) đạt.
**Lượt kiểm:** code-reviewer, functional-qa, a11y-auditor (mỗi lúc một agent mở trang). **Bàn giao:** kiểu mới bật bằng `controls_style: 'minimal'`; nút chỉnh nền `--stf-carousel-dim`.

## 3. Script dùng thêm (đối chiếu, không thay AC)
| Lệnh | Dùng cho | Lưu ý |
|---|---|---|
| `node qa/carousel-controls-rects.cjs <out.json> <dir> --url "/collections/all?view=qa-quick-view&page=3" --qv short-sequinned-strappy-dress --vw 320 --vh 812` | N3 | rect, thứ tự Tab, ảnh |
| `node qa/quick-view-t05-reflow.cjs <dir> 320` | N3 | chuỗi dài |
| `node qa/product-media-zoom.cjs <out.json>` | N3 | nút Zoom mở, Esc đóng |
| `node qa/quick-view-video.cjs chromium 1440 order,frame` | video desktop | chỉ nhận ≥ 768, không phủ ca < 48em |
| `node qa/a11y-t02-product-media.cjs <dir> reflow` | A1 | phần `contrast` viết thời nền viên tối (chưa đọc hết): đọc trước khi tin |

## 4. Ca thử trên cửa hàng (theo trang)
- **Sản phẩm** `short-sequinned-strappy-dress`: ảnh nhỏ bật; `?view=qa-main-product-off` (tắt ảnh nhỏ); `?view=qa-media-grid`; hai instance `?view=qa-main-product-2x`; `qa-video`, `qa-3d` ở 320.
- **Xem nhanh** `/collections/all?view=qa-quick-view&page=3`: ảnh, video, 3D, đổi biến thể, chữ 200 %, RTL.
- **Trang chủ:** slideshow `bottom` và `end`, announcement-bar không đổi.
- **Người dùng (CHỜ NGƯỜI):** vuốt trên điện thoại thật; nhìn độ rõ của nút trên ảnh sản phẩm sáng.

## 5. Câu hỏi mở (lead; chưa trả lời thì làm theo mặc định)
1. B-N3 "một hàng nút" hiểu là gì khi 12 ảnh (12 × 24 = 288px không vừa cạnh hai nút ở 320)? Mặc định: prev, cụm chấm, next cùng một hàng; chấm được xuống dòng trong cụm, như FIX-60.
2. Slideshow tự chạy cũng rớt dòng ở khung hẹp; có áp phần co cho nó không? Mặc định: KHÔNG (slideshow tự chạy 0 khác); slideshow tắt tự chạy được co khi thiếu chỗ. Phần còn lại ghi backlog.
3. Nút gallery đè thanh phát video < 48em (có từ trước). Mặc định: ghi backlog, không làm trong FIX-81.

## Lịch sử
- 2026-12-27: tạo (task-planner).
- 2026-12-27 20:05, lead duyệt G2a. Câu 1, 2, 3: theo mặc định. Câu 3 (nút gallery đè thanh phát video dưới 48em, có từ trước) ghi backlog.
- 2026-12-27, liquid-builder xong mục 2.1 ở nháp: 1.318 phép kiểm tĩnh, 0 trượt; theme check 0 lỗi, validate_theme 3/3 hợp lệ. Xem nhanh, gallery có class minimal, không tự chạy, không nút dừng; lưới, zoom, slideshow, announcement-bar HTML không đổi. Giao css-builder mục 2.2.
- 2026-12-27 20:43, css-builder xong mục 2.2 ở nháp, tĩnh ba trình duyệt: N1 0/61 khác (bản cũ 28/61), N2 `same` 0 khác, N3 96/96, A1 phần cơ học 28/28, P1 0 entry, P2 12.581 B (trần 12.596), theme check 0 lỗi. **A2 KHÔNG ĐẠT** trên ảnh trắng: mũi tên 2,25:1, vạch nghỉ 1,21:1 (cần 3). Lead không nhận phương án "giữ nguyên" (a11y ưu tiên 1); giao `fix81-net` thử viền nét và đảo màu, có ảnh so sánh, rồi trình người dùng. CHƯA CHẠY: validate_theme; CHƯA KIỂM trên cửa hàng: N1, N3 video và 3D, A1, A2, đổi biến thể, `slideshow-controls-regress`.
- 2026-12-27 20:57, thử ba hướng (Chromium, trang tĩnh, chưa sửa theme); ảnh: `tools/qa/.state/resume-20261227/fix81-net/so-sanh.png`. Tương phản trên ảnh trắng, mũi tên / vạch nghỉ: hiện tại 2,25 / 1,21; H1 (trắng, viền đen nét) 10,6 / 5,32; H2 (đen, viền trắng) 17,0 / 3,95; H3 (viền 65 % và bóng) 2,64 / 1,75, TRƯỢT. H1, H2 đạt trên cả trắng, đen, #777.
  Byte: H1 +13 B; H2 +280 B ở `carousel`, +174 B, +117 B ở hai nơi gọi (vượt trần P2, lead cho phép nếu người dùng chọn). H2: vòng focus trên ảnh trắng yếu, PHẢI sửa cùng lượt.
  Lead đề xuất H2, chỉ ở xem nhanh và gallery; slideshow giữ nguyên, đo riêng tương phản của nó trên cửa hàng. CHỜ NGƯỜI DÙNG.
- 2026-12-27, **người dùng CHỐT H2** ("Đồng ý chọn H2"): nút và chấm đen, viền trắng, ở xem nhanh và gallery trang sản phẩm (dưới 48em). Slideshow GIỮ NGUYÊN hình hiện nay (người dùng đã được báo như vậy), nên không áp phần "slideshow thành H1" của bản thử.
  AC lượt áp H2 (luồng `fix81-h2`, css-builder, nháp):
  - H2-1: `fix81-minimal.cjs contrast` ≥ 3:1 mọi ô (mũi tên, vạch nghỉ, vạch chọn) trên trắng, đen, #777, ở 375 và 1440, ba trình duyệt; viền so với nền xa ≥ 3:1. Bản hiện tại FAIL.
  - H2-2: vòng focus ≥ 3:1 so với nền kề, thấy trọn, trên trắng, đen, #777, cho nút và chấm.
  - H2-3: khung video của xem nhanh dưới 48em (nền theo scheme): mọi ô ≥ 3:1 ở bốn scheme.
  - H2-4: slideshow 0 khác (`fix81-minimal.cjs same`, ảnh và computed); gallery có ảnh nhỏ từ 48em và carousel khác 0 khác.
  - H2-5: hover, forced-colors, reduced-motion đúng; axe 0.
  - H2-6: CSS thêm tổng ≤ 600 B minified ở ba file (lead nâng trần P2 vì người dùng chọn H2, đã báo khoảng 570 B); chỉ token; theme check 0 error; stylesheet-comments 0.
- 2026-12-27 22:27, css-builder xong H2 ở nháp (tĩnh, ba trình duyệt; ảnh và log: `tools/qa/.state/resume-20261227/fix81-h2/`): tương phản 136/136 (trước H2 104/136), thấp nhất 3,81; vòng focus, hover, forced-colors 64/64, axe 0; `same` 12/12 (slideshow, ảnh nhỏ từ 48em, zoom, thanh thông báo 0 khác); `matrix` 96/96, `cls` 16/16; +597 B (trần 600); theme check 0 lỗi. Lead đã xem ảnh 375.
  Lead chốt chữ AC: **H2-1** tính tương phản hiệu dụng (dấu với nền xa ≥ 3:1, hoặc dấu với viền VÀ viền với nền xa đều ≥ 3:1), vì viền trắng trên ảnh trắng luôn là 1:1. **N1** cũ (0 khác slideshow) hết hiệu lực ở màu, `filter`, `background-color` do người dùng chọn H2; kích thước, transition, clip-path vẫn phải 0 khác (đang đạt), nên `style` 2/4 FAIL là do ngưỡng cũ.
  Còn: rà code (`ra-81`), validate_theme, cửa hàng (N1, N3 video và 3D, A1, A2, đổi biến thể trong xem nhanh, `slideshow-controls-regress`).
- 2026-12-27 22:3x, code-reviewer (`ra-81`, rà đủ): 0 P0/P1; validate_theme 3/3 hợp lệ; theme check 0 lỗi. P2-1, P2-2 (chú thích `carousel.liquid:199, 201`, LiquidDoc `:30-36`) giao `fix81-cmt`. P2-3 (skin khai ở hai nơi gọi) chấp nhận, ghi nợ. Trần P2 cũ 12.596 B hết hiệu lực, thay bằng H2-6 (+600 B so với trước H2; hiện 12.920 B).
  Điểm mù mới: slideshow TẮT tự chạy không có `data-progress` nên khớp luật co `carousel.liquid:346-360` (G2a câu 2 cho phép đổi). AC `fix81-cmt`: CM-1 chú thích, LiquidDoc đúng code, CSS sinh ra 0 byte khác. CM-2 slideshow tắt tự chạy, `bottom`, 320, 375, 1440 × chữ 100, 200 % × 2, 6, 12 slide, so với bản `dev`: chữ 100 % vừa một dòng thì 0 khác; các ca khác: không tràn ngang, không cắt, mọi nút ≥ 24×24, liệt kê ca đổi kèm ảnh.
  **Ghép sang chính:** `carousel.liquid`, `quick-view.liquid` chép cả file. `_product-media.liquid` chỉ Edit 5 đoạn (dòng nháp 94, 97, 182, 252, 276-280, chèn sau dòng chính 91, 93, 175, 244, 267); phần PRD-34 không ghép: 6, 11, 16, 72-73, 120-125. Sau khi ghép chạy `naming.cjs`, `stylesheet-comments.cjs`. C2: `docs/carousel-liquid.md:249` còn nhắc `--stf-carousel-shadow`; impact-map thêm dòng `carousel.liquid` mức R3.
- 2026-12-27 22:4x, css-builder xong `fix81-cmt`: **CM-1 ĐẠT** (CSS 0 byte khác, 12.920 B). **CM-2:** slideshow tắt tự chạy, 27 ca: không ca nào xấu hơn `dev`; `dev` ở 320, 375 với chữ 200 % bị cắt tới 6 nút, tràn tới 257 px, bản mới cắt 0, đè 0, nút nhỏ nhất 24 px. Chữ 100 % vừa một dòng: ảnh và rect 0 khác, computed khác 4 thuộc tính của luật `nowrap` đã duyệt: lead đổi ngưỡng thành "ảnh và rect 0 khác" → ĐẠT. Còn 375, chữ 200 %, 12 slide cuộn ngang 19 px (`dev` 229 px), do hộp `::before`, `::after` đã dịch.
  Lead: KHÔNG thêm CSS lúc này; kiểm trên cửa hàng ở lượt FIX-81 (ca 375, chữ 200 %, 12 slide, tắt tự chạy: trang có cuộn ngang không). Có thì thử `overflow-x: clip` (khoảng 90 B), không cắt vòng focus. Chú thích `:focus-visible` "light outline + dark halo" sai với màu H2: sửa kèm khi ghép.
- 2026-12-28 07:37, lead chụp mốc TRƯỚC khi ghép (theme dev, code `fix/PRD-35`): `tools/qa/.state/resume-20261228/fix81-moc/`: `regress/` (H, C, T) và `same-chromium|firefox|webkit.json`. So sau khi ghép: chromium, firefox qua `http://127.0.0.1:9239`; webkit PHẢI qua `https://127.0.0.1:9242` như lúc chụp (script: `fix81-moc.ps1`, `fix81-moc-webkit.ps1`; phần webkit trong file đầu dùng 9239 nên hết giờ, bỏ qua). Chưa chụp phần A (tự chạy). Template `qa-quick-view-video` không có trên theme: ca N3 video trong xem nhanh cần chỉ link khác qua `QA_QV_VIDEO`.
- 2026-12-28 11:0x đến 11:36, lead ghép ba file vào chính (hai file chép nguyên; `_product-media.liquid` năm đoạn, phần còn lại khác nháp chỉ là PRD-34) và chạy trên cửa hàng (`resume-20261228/fix81-sau/`; theme check 0 lỗi, preflight FAIL=0):
  - **Slideshow, thanh thông báo, ảnh nhỏ, lưới:** H chỉ thêm class ở gallery và xem nhanh; C chỉ khác luật co đã duyệt của slideshow tắt tự chạy, rect 0 khác; tự chạy 28/28 như mốc; `same` 0 khác ở Chromium, Firefox; WebKit 7/8, ca lưới do ảnh cuối trong MỐC chưa tải xong (đã xem ảnh).
  - **N3** `matrix` 113/113 (gồm `qa-3d`, `qa-video` ở 320, 375). **A2, H2-1, H2-3** `contrast` 126/126 Chromium (video: `QA_QV_VIDEO="/collections/qa-test?view=qa-quick-view&page=2"`), WebKit đạt phần ảnh. **P1** 0 nguồn layout-shift trong carousel.
  - **A1** 61/64 ở Chromium và WebKit: 3 ca trượt là vòng focus của một ảnh nhỏ bị cắt, có sẵn. `cls` 14/16: 2 ca trượt là hộp thoại xem nhanh cao thêm 79 px ở ảnh thứ ba, có sẵn (gỡ kiểu mới vẫn vậy). Slideshow tắt tự chạy, chữ 200 %: trang thử cuộn ngang 51 px (trước 229). Cả ba: backlog.
  - `style` (N1 cũ) không chạy được, ngưỡng đã hết hiệu lực từ H2.
  **XONG-NỢ-KIỂM.** Nợ: WebKit phần video của `contrast`; vuốt trên điện thoại thật và nhìn nút trên ảnh thật (CHỜ NGƯỜI).
