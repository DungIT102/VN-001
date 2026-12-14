# main-product — kế hoạch task (PRD-17a)
Nguồn: `docs/plans/main-product.md` (chốt 12-13), `docs/plans/pre-order-product.md`, `docs/specs/pre-order-product.md` §2.1, 2.2, 4, 5. 2026-12-13, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** ĐẦY ĐỦ. 12.2 trượt (1) JS (`carousel-slider.js`); (2) sửa `snippets/carousel.liquid` (R2); (3) > 3 trạng thái (nhiều/1/0 media, zoom mở, slide video); (4) ảnh LCP.
**Rủi ro perf:** (a) CÓ: media đầu là LCP · (b) không file mới: zoom = `command` + `overlay-dialog.js` có sẵn; `carousel-slider.js` 1.912 B gzip +≤ 150 B · (c) CÓ: đổi slide, nhãn ZOOM, mở/đóng zoom, ẩn nút ở video · (d) CÓ: stylesheet carousel vào `styles.css` mọi trang (CLAUDE §3) → perf-auditor: **có** (T02-P2, T04-P1, T06).
**Zoom mở tại slide đang xem CẦN JS:** carousel trong dialog bắt đầu ở 0 (`carousel-slider.js:12`); HTML/CSS không biết slide của carousel khác.
J1 (đề xuất, kế hoạch §12): carousel-slider nhảy tới slide cùng `data-media-id` khi dialog cha phát `overlay:open`; được ≤ 150 B, 0 file mới; mất: hồi quy JS 3 nơi. J2 mỗi ảnh một dialog: 0 JS nhưng mất trước/sau (trượt A2) → loại. Carousel tách T01a để hồi quy chạy một lần.

| Task | Áp dụng | Agent | File (chủ) | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 00 Baseline | đo | design-fidelity-qa | sổ | 0,25 | `dev` @dd9036d | — |
| 01a Carousel | markup + CSS tầng 3 | liquid + css-builder | `snippets/carousel.liquid` | 0,75 | 00 | `feat/PRD-17a-main-product-t01a-frame` |
| 01b Khung | có | liquid-builder | section, block, template | 1 | 01a | `…-t01b-frame` |
| 02 Nội dung + style | có | css-builder | stylesheet section + block | 1 | 01b | `…-t02-content-style` |
| 03 Hành vi | có (J1) | js-builder | `carousel-slider.js` | 0,5 | 02 | `…-t03-behavior` |
| 04 Trạng thái | có | css-builder | block | 0,5 | 03 | `…-t04-states` |
| 05 i18n | có | liquid-builder | locale | 0,25 | 04 | `…-t05-i18n` |
| 06 / 07 | cấp block | perf- / a11y-auditor | — | 0,5 | 05 | `perf/`, `a11y/…-t06/07` nếu đổi file |
Tổng 4,75 ngày (ban đầu, chưa hiệu chỉnh).
**Fixture:** `templates/product.qa-main-product.json` + `product.qa-main-product-off.json` (2 setting = false); `/products/<h>?view=qa-main-product[-off]`. **P-multi** `short-sequinned-strappy-dress` (8 ảnh) · **P-many** `qa-ten-sizes` (10) · **P-one** `qa-one-image` · **P-none**, **P-video**: chưa có (Câu hỏi 1). T01a: `sections/qa-carousel.liquid` + `templates/index.qa-carousel.json`. Lượt storefront ≤ 2 AC hoặc 1 trình duyệt (CLAUDE §13).

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| A1 | T01a-N1, N2; T01b-N1; T02-N1 | N |
| A2 (= B3) | T01b-N2; T02-N2; T03-N1, A1; T04-N1 | N, A |
| A3 | T01a-P1; T01b-P1; T02-P1, P2; T03-P1; T04-P1; T06-P1, P1b, P2, R1 | P |
| A4 | T01a-A1; T01b-A1; T02-A1; T03-A1; T04-A1; T05-A1; T07-A1, A2 | A |
| A5 | T01a-N3, N4; T03-N2 | N |
| A6 | T01a-R1, R2; T01b-R1..R3; T05-N1 | R, N |
Lỗ hổng: không. Fidelity mobile: CHỜ NGƯỜI (chưa có thiết kế).

## 2. Thứ tự và phụ thuộc
00 → 01a → 01b → 02 → 03 → 04 → 05 → (06 ∥ 07). Chỉ cần `dev` @dd9036d.
**Task.00:** từ `tools/`: `node qa/carousel-controls-rects.cjs docs/reports/main-product-baseline/rects.json <imgDir>` (10 ô FIX-17); lưu HTML slideshow, announcement-bar, `/products/short-sequinned-strappy-dress?section_id=quick-view`; tìm P-video qua `media_type` ở `/products/<h>.js`.

## 3. Chi tiết từng task

### Task.01a — Carousel: `thumbnails`, `follow`, `sides`
- **Mục tiêu:** snippet nhận thumbnail và móc zoom; nơi gọi cũ giữ nguyên HTML. liquid + css-builder · 0,75. **Đầu vào:** T00.
- **Làm:** `@param {array} [thumbnails]` (media theo thứ tự slide): ô CHÍNH LÀ `.carousel__dot` + `carousel__dot--thumb`, có ảnh, `data-media-type` (JS cũ lo click/`aria-current`); `[follow]` → `data-carousel-follow`; `controls_position: 'sides'`; CSS: ô đè đáy (≥ 48em), gạch chân ô chọn, < 48em ẩn ảnh hiện chấm, > 8 ô cuộn ngang.
- **KHÔNG làm:** JS, block/section, đổi class/`data-*` có sẵn, luật hero/bar hiện có.
- **File được phép sửa:** `snippets/carousel.liquid`, `locales/en.default.json`, `docs/specs/pre-order-product.md`, `docs/plans/main-product.md`, `docs/tasks/main-product.md`. Fixture không stage.
- **LƯU Ý:** (1) Không render 2 bộ nút: `carousel-slider.js:11` gom mọi `.carousel__dot`, `show()` đặt `aria-current` theo 0..N-1. (2) Ảnh ô: `image_tag` đủ width/height/`sizes`/`widths` (~58 px × 2 DPR), `lazy`, `alt=""`; `display:none` < 48em để không tải. (3) Không chú thích trong `{% stylesheet %}`. (4) CM16 (58×72) chưa ánh xạ → token gần nhất, FR ở T02.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01a-N1 | N | qa-carousel 5 slide + `thumbnails`: 5 `.carousel__dot--thumb` đúng thứ tự, 0 chấm thường, ô 1 `aria-current="true"` | đọc HTML `?view=qa-carousel` | code-reviewer | HTML | A1 |
| AC-T01a-N2 | N | 1440: click/Enter ô 3 → slide 3, ô 3 `aria-current`; Next ×2 → ô theo; 375: chấm 24×24, 0 request ảnh ô | Playwright (mẫu `carousel-behavior.cjs`) + log mạng | functional-qa | log | A1 |
| AC-T01a-N3 | N | 10 ô FIX-17 lệch ≤ 1 px so T00; 320: `scrollWidth ≤ clientWidth` | `carousel-controls-rects.cjs` so T00 | design-fidelity-qa | JSON | A5 |
| AC-T01a-N4 | N | HTML slideshow, announcement-bar, quick view = T00 (bỏ `?v=`) | `curl` + `diff` | code-reviewer | log | A5 |
| AC-T01a-P1 | P | CSS carousel ≤ 4.950 B min / 1.360 B gzip (người dùng chốt 12-13 sau lần đo đầu; ước tính cũ 1.250) | `node qa/css-size.cjs ../snippets/carousel.liquid` (từ `tools/`) | code-reviewer | số | A3 |
| AC-T01a-A1 | A | Ô ≥ 24×24 (2.5.8); focus ≥ 3:1 (1.4.11); forced-colors: ô chọn thấy được; axe 0 mọi mức 1440/375 | `axe-carousel-frame.cjs` + `settle`, ảnh forced-colors, công thức | a11y-auditor | JSON, ảnh | A4 |
| AC-T01a-R1 | R | Diff ⊆ danh sách; 0 khai báo lặp base.css (§7, §8) trừ có lý do; `node tools/qa/stylesheet-comments.cjs` 0; theme check `--path .` 0 error; validate_theme sạch | lệnh, bảng ↔ dòng base.css | code-reviewer | log, bảng | A6 |
| AC-T01a-R2 | R | §0.5 luật 1–5 không còn P1 (0 bản sao logic chấm) | bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | A6 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9), cổng lead qua. **Lượt kiểm:** code-reviewer, functional-qa, design-fidelity-qa, a11y-auditor. **Đầu ra:** 3 tham số, `carousel__dot--thumb`, `data-media-type`, `data-carousel-follow`.

### Task.01b — Khung: section, block media, template
- **Mục tiêu:** `main-product` 2 cột + static `_product-media`. liquid-builder · 1. **Đầu vào:** T01a.
- **Làm:** section `color_scheme` + static `_product-media` id `media`; slide ảnh `image_tag`, video `media_tag`, 3D (Câu hỏi 4), mỗi slide `data-media-id`; `render 'carousel'` (`thumbnails` khi bật); nút zoom `command="show-modal" commandfor` + `aria-haspopup="dialog"`; `render 'overlay-dialog'` (`title_hidden`, `class`) chứa carousel ảnh `follow`, `sides`, `show_dots: false`; 0 media: `placeholder_svg_tag`; `templates/product.json`; khóa `t:` tối thiểu.
- **KHÔNG làm:** CSS, JS, info/form (17b/17c), sửa `overlay-dialog.liquid` (Câu hỏi 2).
- **File được phép sửa:** `sections/main-product.liquid`, `blocks/_product-media.liquid`, `templates/product.json`, `locales/en.default.json`, `locales/en.default.schema.json`. Fixture KHÔNG stage (Rủi ro 1).
- **LƯU Ý:** (1) Media đầu `eager` + `fetchpriority: 'high'` theo vị trí đầu main-product (không `section.index`); còn lại `lazy`; `sizes` 47% (≥ 48em, trần `--stf-page-width`) / 100vw. (2) Ảnh dialog `lazy` (dialog đóng không render → không tải). (3) Id theo `section.id`/`block.id`. (4) Preset chỉ ghi giá trị khác default; 2 checkbox default true. (5) `media_tag` video: `controls`, `preload="metadata"`, không autoplay (tra Shopify). (6) `t` không `| escape`.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01b-N1 | N | P-multi N slide = N ô; P-one 0 `.carousel__controls`, 0 script carousel-slider; P-none placeholder, 0 nút zoom; -off 0 ô (còn chấm), 0 nút zoom/dialog | đọc HTML 4 URL | code-reviewer | HTML | A1, A2 |
| AC-T01b-N2 | N | P-multi 1440: nút zoom → dialog `:modal`; Esc đóng; dialog 0 video | Playwright | functional-qa | log | A2 |
| AC-T01b-P1 | P | Đúng 1 `img` eager + `fetchpriority=high` (media đầu); mọi `img` khác `lazy`; mọi `img` có width/height; 0 script mới | grep HTML P-multi | code-reviewer | log | A3 |
| AC-T01b-A1 | A | 2 instance (fixture thêm section): 0 id trùng; nút zoom, ô có tên (4.1.2); 0 heading ngoài tiêu đề dialog ẩn | axe `duplicate-id*`, đọc HTML | a11y-auditor | JSON | A4 |
| AC-T01b-R1 | R | Đúng 2 setting mới có lý do kế hoạch, 0 trùng nghĩa `settings_schema.json`, nhãn không kỹ thuật; `node tools/qa/preset-dupes.cjs` "Preset trùng default: 0" | bảng setting → toàn cục → lý do | code-reviewer | bảng | A6 |
| AC-T01b-R2 | R | theme check `--path .` 0 error; validate_theme sạch; log theme dev 0 "Failed", `theme-dev-resync.cjs --urls` 4 URL < 400 | lệnh | code-reviewer | log | A6 |
| AC-T01b-R3 | R | §0.5 luật 1–5 không còn P1 (0 markup carousel chép tay); diff ⊆ danh sách | bảng, `git diff --stat` | code-reviewer | bảng | A6 |
Xong/DoD như T01a. **Lượt kiểm:** code-reviewer, functional-qa, a11y-auditor. **Đầu ra:** `product-media__*`, id, `data-media-id`.

### Task.02 — Nội dung + style
- **Mục tiêu:** khớp P01/P06 desktop. css-builder · 1. **Đầu vào:** T01b.
- **Làm:** 2 cột (media 47%); khung nền `--stf-scheme-bg-secondary` (CM2), `aspect-ratio` giữ chỗ; nút zoom góc phải dưới; dialog toàn màn hình (lớp riêng), ảnh zoom cuộn dọc trong `.overlay-dialog__body`; FR CM2, CM13, CM14, CM16, CM19.
- **KHÔNG làm:** markup, JS, CSS carousel, hover/video (T04).
- **File được phép sửa:** `sections/main-product.liquid`, `blocks/_product-media.liquid` (chỉ `{% stylesheet %}` + `{% comment %}` trên nó), `docs/foundation-requests.md`.
- **LƯU Ý:** (1) Ghi đè `.overlay-dialog--modal`: thứ tự bundle không chắc → selector 2 lớp có lý do, không `!important`. (2) Không `tabindex` từng slide zoom; ảnh rộng ≤ khung để ←/→ thuộc carousel, ↑/↓ cuộn body. (3) Block chỉ chạm `--stf-carousel-*`, không `.carousel__*` (§0.5 luật 3). (4) (lead 12-13, P2 code-reviewer T01a) gạch chân ô thumb chọn = `var(--stf-scheme-text)` nằm đè lên đáy ảnh: AC-T02-A1 đo thêm tương phản gạch chân trên ảnh media TỐI (vd ảnh 3 của short-sequinned-strappy-dress) ≥ 3:1; trượt → css-builder thêm nền/viền sáng cho dải thumb (sửa trong carousel.liquid, ghi lệch file). (5) (P2 code-reviewer T01b) `sizes` ảnh chính dùng 47% (`_product-media.liquid:33-34`): cột media CSS phải đúng 47% ≥ 48em; đổi tỷ lệ thì sửa cả hai (liquid-builder T05 đặt tên `media_column_percent`). (6) (lead 12-13, B2 vòng 1) Hợp đồng CSS chấp nhận (code-reviewer #1 phương án A): `.product-media__dialog` được chạm `.carousel` (position static) và `.overlay-dialog__panel|__header|__close|__body` — tên class gốc ổn định; đổi tên ở carousel/overlay-dialog phải sửa block. (7) P2 #2: thêm lý do `height:100%` ghi đè base.css:342 vào `{% comment %}` khối ảnh. (8) **Người dùng "đồng ý" phương án A 12-13; trần carousel ~5.250 B min** (design-fidelity-qa vòng 1, N1/N2 KHÔNG ĐẠT, 3 P1): (a) 12 media: hàng điều khiển đáy (prev + thumb + next, `max-inline-size:100%`) tràn đủ rộng, nút next dưới nút zoom (chồng ~33×27); P01 không có prev/next, thumb canh trái cách mép ~28; (b) ô thumb 56×84 (P01 56×72), khe 8 (P01 10), đáy cách 18 (P01 ~27); (c) zoom: nút trước/sau 36 tối `--stf-carousel-dim` (P06 48, nền xám nhạt, mũi tên tối, cách mép ~30). Cả 3 nằm ở CSS carousel (`carousel.liquid:181-189, 238-278, 355-391`). Phương án lead đề xuất: biến thể thumbnails ≥ 48em trong carousel (hàng canh trái, ẩn prev/next vì ô thumb thay thế, chừa chỗ nút zoom bằng `--stf-carousel-controls-end`, sửa kích thước ô) + `--stf-carousel-button-size` cho dialog; block đặt `--stf-carousel-fg/dim` sáng cho dialog. Ước +200–250 B min carousel → cần nâng trần ~5.250 B. (9) (lead 12-14, code-reviewer B2 vòng 2, P2) #3 `_product-media.liquid:198-208` bỏ biến trung gian `--stf-product-media-zoom-width` (đặt `width` trực tiếp, −60–80 B); #4 `:198` `--stf-od-inset: 0px` → `var(--stf-size-0)` nếu overlay-dialog không dùng trong `calc()` cần đơn vị. Làm trong vòng sửa T02 nếu có, không thì dời T04. #1 zoom-label lặp `.visually-hidden` → T04 LƯU Ý 4; #2 biến công khai `--stf-carousel-fg/dim/button-size/sides-inset/controls-end` vào `{% doc %}` carousel → T05. (10) (lead 12-14, a11y-auditor B2) axe `page-has-heading-one` (moderate, `html`) trên fixture `product.qa-main-product*` là ngoại lệ đã ghi: h1 tiêu đề sản phẩm thuộc 17b (block info); trong `.main-product` 0 vi phạm. 17b PHẢI có AC h1 duy nhất; T07 17a kiểm lại khi 17b đã có trên template. (11) (lead 12-14) <48em nút zoom ở góc TRÊN phải khung (tránh đè chấm, WCAG 2.5.8; chưa có thiết kế mobile) → hỏi designer khi có ảnh mobile.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | 1440×900 P-multi: khung/ô/nút zoom lệch P01 ≤ 8 px vị trí, ≤ 4 px kích thước (ảnh ước lượng, spec Q1); 0 lệch P0/P1 | `preview.cjs` + `settle`, rect, ảnh cặp với `C:/Users/Le Dung/Desktop/sources/pre-order-01.png` (P06: `-06-zoom.png`) | design-fidelity-qa | ảnh, bảng | A1 |
| AC-T02-N2 | N | Zoom mở 1440 so P06 0 lệch P0/P1; ảnh cuộn được bằng bánh xe và ↓ khi body focus (`scrollTop` > 0) | ảnh + `scrollTop` | design-fidelity-qa | ảnh, số | A2 |
| AC-T02-P1 | P | Section ≤ 450 B, block ≤ 1.800 B min (trần ước tính, chốt sau lần đo đầu) | `node qa/css-size.cjs ../sections/main-product.liquid ../blocks/_product-media.liquid` | code-reviewer | số | A3 |
| AC-T02-P2 | P | CLS tải ≤ 0.1 (mục tiêu 0 trong `.main-product`), chặn font, 1440/375 × P-multi/P-one/P-none; LCP = `img` media đầu | script mới `tools/qa/main-product-cls.cjs` (mẫu `cls-carousel.cjs`) | perf-auditor | JSON | A3 |
| AC-T02-A1 | A | Nút zoom/trước/sau/đóng ≥ 3:1 với nền (1.4.11), focus ≥ 3:1 (2.4.7); 320 px, 400%: 0 cuộn ngang (1.4.10); axe 0 mọi mức nghỉ + dialog mở 1440/375 | axe + `settle`, công thức, `scrollWidth` | a11y-auditor | JSON, số | A4 |
| AC-T02-R1 | R | 0 khai báo lặp base.css (§7, §8) hoặc luật carousel/overlay-dialog, trừ có lý do; `stylesheet-comments.cjs` 0; 0 hard-code (grep) | bảng ↔ dòng | code-reviewer | bảng | DoD |
| AC-T02-R2 | R | §0.5 không còn P1; diff ⊆ 3 file; theme check 0 error | bảng, lệnh | code-reviewer | bảng | DoD |
**Lượt kiểm:** design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** `--stf-product-media-*`, FR.

### Task.03 — Hành vi: zoom mở tại slide đang xem (J1)
- **Mục tiêu/Làm:** carousel có `data-carousel-follow` nghe `overlay:open` trên `closest('dialog')` (`signal` có sẵn) → `go(i, 'instant')` tới slide trùng `data-media-id` của nguồn; không khớp → 0. js-builder · 0,5. **Đầu vào:** T01a, T01b.
- **KHÔNG làm:** đồng bộ ngược, phóng 3x, file mới, đổi hợp đồng cũ.
- **File được phép sửa:** `assets/carousel-slider.js`.
- **LƯU Ý:** (1) `overlay:open` phát cả đường gốc lẫn fallback, đã khử trùng (`overlay-dialog.js:16–21`). (2) IntersectionObserver có thể báo slide 0 khi dialog vừa hiện → không được kéo về 0. (3) Khớp theo `data-media-id`, không theo số (video lệch chỉ số). (4) (lead 12-14, nợ P2 sau vòng sửa 1, không chặn) code-reviewer: #1 Home/End/PageUp/PageDown cuộn native trong 1 s sau `go()` bị bỏ → `index` kẹt (sửa: gỡ `until` khi keydown, ~10 B); #2 `go()` instant lúc carousel chưa có layout (ẩn) → index lệch trong 1 s (sửa: chỉ mở cửa sổ khi `track.clientWidth`, ~15 B; chưa thấy ca thật); #3 `connectedCallback` ~57 dòng (nợ cũ, §0.5 luật 5); P2 #2 lượt 1 `[command="show-modal"]` bỏ vì 2.067 > trần. Dư byte còn 12 B (2.050/2.062) → gom vào một FIX carousel nếu người dùng nâng trần; T07 kiểm lại quick view mở rồi Next ngay.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | P-multi: ô 5 → zoom → ảnh 5 (sau `settle`); Next → 6; đóng, ô 2, mở → 2; Chromium + Firefox | Playwright | functional-qa | log | A2 |
| AC-T03-N2 | N | Slideshow (autoplay, Pause), announcement-bar, quick view: Next/chấm/mũi tên như T00 | `carousel-behavior.cjs`, `carousel-autoplay.cjs` | functional-qa | log | A5 |
| AC-T03-P1 | P | `carousel-slider.js` ≤ 2.062 B gzip; JS lúc tải product ≤ 16 KB | `node qa/js-size.cjs ../assets/carousel-slider.js` | code-reviewer | số | A3 |
| AC-T03-A1 | A | Mở: focus trong dialog; Esc/nút đóng → focus nút zoom (2.4.3); trước/sau Enter/Space (2.1.1); status đọc "i of N" (4.1.3) | `activeElement`, axe + `settle` | a11y-auditor | JSON | A2, A4 |
| AC-T03-R1 | R | `shopify:section:load` ×3 + mở ×5: listener không tăng; §0.5 không còn P1 (hàm ≤ ~40 dòng); diff ⊆ 1 file | CDP `getEventListeners`, bảng | code-reviewer | log, bảng | DoD |
Xong/DoD như T01a. **Lượt kiểm:** functional-qa (2 lượt), a11y-auditor, code-reviewer. **Đầu ra:** byte JS.

### Task.04 — Trạng thái
- **Mục tiêu:** trạng thái nút zoom/dialog không xê dịch. css-builder · 0,5. **Đầu vào:** T02, T03.
- **Làm:** nhãn "ZOOM" khi hover/focus-visible (tuyệt đối, `opacity`/`transform`); ẩn nút zoom khi ô `aria-current` có `data-media-type` video/external_video/model (`:has`); reduced-motion; forced-colors.
- **KHÔNG làm:** markup, JS, CSS carousel. **File được phép sửa:** `blocks/_product-media.liquid` (stylesheet + comment).
- **LƯU Ý:** (1) Chữ "ZOOM" nằm trong tên truy cập (2.5.3). (2) Nút đang focus bị ẩn khi tới video → focus không rơi về `body`. (3) Chỉ dựa `aria-current` + `data-media-type`. (4) (P2 code-reviewer T02 #3) `.product-media__zoom-label` đang chép `.visually-hidden` (base.css:487) trong block: liquid-builder thêm `class="visually-hidden"` vào markup (cần mở file cho liquid-builder ở T04 hoặc T05), css-builder xóa luật chép, hover chỉ ghi đè phần cần đổi. (5) (lead 12-14, kết quả T04) LƯU Ý 4 đổi hướng ở vòng sửa 2: `.visually-hidden` 1×1 → hộp 59×44 khi hover gây layout-shift (0.00035/0.00265) → nhãn luôn ở hộp cuối absolute, `opacity` 0/1 + `pointer-events:none`, KHÔNG dùng `visually-hidden`; span dùng class `body-sm`. Nợ P2: `text-transform: uppercase` thắng `.body-sm` nhờ thứ tự bundle (cùng độ đặc hiệu, +25 B nếu sửa, block đang = trần 2.300); `:has` trên frame; focus rơi body khi đóng zoom rồi vuốt sang video (gom FIX carousel); T07: iframe YouTube có vi phạm axe trong DOM player (bên thứ ba; `.main-product` trừ iframe 0), kiểm Lighthouse trang có video.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | P-video: slide video 0 nút zoom thấy được, ảnh thì có; hover: nhãn hiện, rect nút Δ 0 px | Playwright `mouse.move` + rect | functional-qa | log | A2 |
| AC-T04-P1 | P | CLS = 0 (tách `hadRecentInput`): hover ×3, mở/đóng ×3, Next ×3 qua video; 1440/375; chặn font | `main-product-cls.cjs` thêm pha (mẫu `cls-dialog-toggle.cjs`) | perf-auditor | JSON | A3 |
| AC-T04-A1 | A | axe 0 mọi mức: hover, focus nút zoom, slide video; forced-colors nút có viền; reduced-motion 0 transition > 0 s | axe + `settle`, `emulateMedia` | a11y-auditor | JSON, ảnh | A4 |
| AC-T04-R1 | R | 0 lặp base.css/carousel; `stylesheet-comments.cjs` 0; block ≤ 1.800 B; §0.5 không P1; theme check 0 error | lệnh | code-reviewer | bảng | DoD |
**Lượt kiểm:** functional-qa, perf-auditor, a11y-auditor, code-reviewer.

### Task.05 — i18n
- liquid-builder · 0,25. **Làm:** hoàn thiện khóa nhãn thumbnail/zoom/trước/sau, tên block/section/setting (chỉ `en.default*.json`). **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/main-product.liquid`, `blocks/_product-media.liquid`, `snippets/carousel.liquid` (chỉ chuỗi cứng). **LƯU Ý:** dùng lại `carousel.*`, `accessibility.close`; `t` không `| escape` kép. (lead 12-13, dời từ T01a) thêm vào `{% doc %}` của `snippets/carousel.liquid`: `thumbnails` chỉ dùng với `controls_position: 'bottom'` (với 'end'/'start' cột dọc tràn khung: đo 1440 controls cao 400 > khung 320). (P2 T01b) sửa `info` của `show_thumbnails` ("below the main image" → thumbnail đè đáy khung ảnh); `assign media_column_percent = 47` thay số 47 trong `sizes`.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (kể cả `aria-label`); mọi khóa có; 0 khóa mồ côi | grep + bảng khóa; theme check | code-reviewer | bảng | A6 |
| AC-T05-A1 | A | Nhãn ×1,5 ở 320 px: 0 cuộn ngang (1.4.10) | đổi text bằng DOM, `scrollWidth` | a11y-auditor | số | A4 |
| AC-T05-R1 | R | Diff ⊆ danh sách; JSON hợp lệ; §0.5 không còn P1 | lệnh | code-reviewer | log | DoD |
Nhóm P: không áp dụng (chỉ chuỗi).

### Task.06 — Perf (Lighthouse thật ở mốc template sau 17c)
**File được phép sửa:** `blocks/_product-media.liquid` (chỉ dòng `main_sizes`, ~36). Nhánh `perf/PRD-17a-main-product-t06`. Nguồn: Biên bản 2026-12-14 "A" (T06): slide 2+ giữ `loading=lazy`, trình duyệt tải sớm slide kề trong track ngang được chấp nhận.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Markup: ảnh media đầu `loading=eager` + `fetchpriority=high`; slide 2+ và mọi thumbnail `loading=lazy`. Mạng: 0 ảnh dialog zoom trước khi mở | `img-requests.cjs` + đọc thuộc tính `<img>` trên trang sp `qa-*` có ≥ 6 media; cache tắt, không cuộn; thuộc tính khớp 100% | perf-auditor | JSON `docs/perf/` (thuộc tính từng img, danh sách request) | A3 |
| AC-T06-P1b | P | Tải + 2 s số ảnh media không vượt mốc đo: 375 DPR3 ≤ 6 ảnh media; 1440 DPR1 ≤ 4 ảnh media + ≤ 12 thumbnail | `img-requests.cjs`, cache tắt, không cuộn, mỗi viewport 1 lần đo; đếm theo URL ảnh duy nhất | perf-auditor | JSON (số đếm + URL) | A3 |
| AC-T06-P2 | P | `currentSrc` media đầu ≥ rect × DPR và ≤ bước `widths` kế: 375 DPR3 = 1080, 1440 DPR1 = 720 (sau sửa `sizes`); JS lúc tải trang product ≤ 16 KB gzip | Playwright (`currentSrc`, `getBoundingClientRect`) + `js-size.cjs` | perf-auditor | JSON `docs/perf/` | A3 |
| AC-T06-R1 | R | `main_sizes` nhánh mobile = `calc(100vw - 40px)`; nhánh `(min-width: 48em)` không đổi; chú thích `#` cạnh code nêu 40 = 2 × `--stf-space-20` (lề mobile `--stf-layout-padding`, assets/base.css:140,188), đổi cùng nhau; diff chỉ chạm `blocks/_product-media.liquid`; `shopify theme check --path .` 0 error | `git diff perf/…-t06 ^nhánh-trước --stat` + đọc dòng ~36 + theme check | code-reviewer | diff, file:dòng, log theme check | A3, DoD |

### Task.07 — A11y
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe 0 mọi mức: nghỉ, Tab hết vòng (track → ô → nút zoom), dialog mở; 1440/375; 400% 0 cuộn ngang | axe + `settle` | a11y-auditor | JSON | A4 |
| AC-T07-A2 | A | NVDA + VoiceOver: ô đọc tên + current; dialog có tên | mốc template | người dùng | ghi chú | A4 |

## 4. Rủi ro và điểm cần người quyết
1. `.gitignore` thiếu `templates/product.qa*.json`. Mặc định: lead thêm ở `chore/handoff`; stage theo danh sách nên không lọt.
2. Lệch kế hoạch §2: T01a thêm `follow`, `sides` để zoom không chọc class carousel (§0.5 luật 3); T02 sửa `docs/foundation-requests.md` (§5–7 yêu cầu, §2 không liệt kê).

## 5. Câu hỏi mở
1. (người dùng) Tạo sp `qa-no-media`, `qa-video` bằng `qa-products.mjs` (ghi store)? Mặc định: có, trước T01b; không thì vế đó CHƯA KIỂM.
2. (lead) Dialog toàn màn hình ghi đè trong block, không sửa `overlay-dialog.liquid`? Mặc định: có.
3. (người dùng) Trần CSS carousel 3.550 → 4.950 B min (vào `styles.css` mọi trang)? Mặc định: có, chốt sau lần đo đầu.
4. (người dùng) 3D: `model_viewer_tag` cần thư viện JS → mặc định `preview_image` bằng `image_tag`, 0 JS.
5. (lead) Media của biến thể đang chọn lên đầu (như quick view)? Mặc định: có.
6. (lead) > 8 media: hiện hết, hàng ô cuộn ngang? Mặc định: có.

## Lịch sử
- 2026-12-13: bản đầu.
- 2026-12-13 (lead): AC-T01a-P1 trần gzip 1.250 → 1.360 (người dùng "ok"); Câu hỏi 1, 3, 4 = mặc định (người dùng "ok"); 2, 5, 6 = mặc định (lead); T02 LƯU Ý 4, T05 LƯU Ý doc thumbnails+bottom.
- 2026-12-13 (lead, người dùng "ok"): trần CSS carousel → 5.000 B min / 1.360 gzip (T02 sửa carousel.liquid theo LƯU Ý 4); áp cho mọi AC đo carousel từ T02.
- 2026-12-14 (task-planner, Biên bản `docs/plans/main-product.md` mục 0 "2026-12-14 người dùng A (T06)"): Task.06 nay CÓ đổi file (`blocks/_product-media.liquid` `sizes` mobile `100vw` → `calc(100vw - 40px)`); AC-T06-P1 viết lại theo markup + mốc đo (tách P1b) cho khớp AC-A3; P2 chốt 1080/720; thêm AC-T06-R1.
