# mobile-real-device — kế hoạch task (FIX-34)
Nguồn: `docs/plans/mobile-real-device.md` (chốt 2026-12-22); không có spec Figma (phản hồi trên iPhone 8 Plus thật). Lập: task-planner, 2026-12-22. Trạng thái: ĐÃ DUYỆT (G2a, lead 2026-12-22).

## 0. Tóm tắt
**Đường:** đầy đủ. Trượt tiêu chí 12.2 (1) có JS và (2) sửa file dùng chung. Giữ gọn: mỗi phần một task, gộp các tầng 01–03.
**Rủi ro perf (4 điểm):** (a) ảnh LCP: không, không đổi thẻ ảnh/`loading`/`sizes` · (b) JS lúc tải: không, chỉ thêm một điều kiện trong hàm xử lý sự kiện · (c) xê dịch: thấp, thanh thấp hơn ngay từ lần vẽ đầu; icon/lưới size là lớp phủ · (d) file dùng rộng: CÓ (`carousel`, `product-card`, thanh ở mọi trang) → perf-auditor: có, một lần ở Task.06.

| Task | Phần | Agent (tuần tự) | File theme | Cỡ | Phụ thuộc | Nhánh (`fix/fix-34-mobile-real-device-…`) |
|---|---|---|---|---|---|---|
| B0 | Fixture + script đo | functional-qa, 2 lượt | không | 3 script | theme dev bật | không nhánh |
| T01 | Thanh thông báo | liquid → css | 2 | S | B0 | `…-t01-announcement`, từ `dev` |
| T02 | Dot dọc | css | 1 | XS | T01 đã snapshot | `…-t02-dots` |
| T03 | Thẻ sản phẩm | liquid → css → js | 4 | M | T02 đã snapshot | `…-t03-card` |
| T06/T07 | Rà soát | perf-auditor / a11y-auditor | không | — | T03 | không, nếu không đổi file |

Tầng 04: N/A, không thêm trạng thái (dòng lỗi thêm giỏ có sẵn, chỉ chỉnh vị trí ở T03). Tầng 05: N/A riêng, chỉ có `en`; khóa đi cùng task sở hữu.

## 1. AC của block → AC task
| AC block | AC task chứng minh |
|---|---|
| AC-F34-1 | T01-N1, T01-N4 |
| AC-F34-2 | T01-N2 |
| AC-F34-2b | T01-N2, T01-A1, T01-A2 |
| AC-F34-2c | T01-N3, T01-N4, T01-A3 |
| AC-F34-3 | T02-N1, T02-N2 |
| AC-F34-4 | T03-N1, T03-N2 |
| AC-F34-5 | T03-N3 |
| AC-F34-6 | T01-A1, T01-A2, T02-A1, T03-A1, T03-A2, T07-A1 |
| AC-F34-7 | T01-P1, T02-P1, T03-P1, T06-P1, T06-P2 |
| AC-F34-8 | T07-N1 (người dùng) |

## 2. Quy ước và thứ tự
**CẤM ĐỤNG (mọi task):** `sections/site-header.liquid`, `snippets/header-nav.liquid`, `config/*`, `sections/*-group.json`, `templates/*.json` của người dùng, vùng nền tảng. Đang có thay đổi chưa commit của người dùng: không sửa, không stage. Fixture `templates/index.qa-*.json` được tạo (gitignored).
**Chạy script:** từ `tools/`, `QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/<script>`. Mobile = `isMobile` + `hasTouch`; gọi `settle()` trước khi đo.
**[SF]** = cần storefront (theme dev 9239, người dùng bật/tắt). Mỗi lúc một agent, tối đa 2 AC mỗi lượt.
**Bộ lệnh R:** (1) `shopify theme check --path .` 0 error, cảnh báo ≤ 6; (2) `node tools/qa/stylesheet-comments.cjs` thoát 0; (3) `git diff --stat <nhánh trước>` chỉ có file được phép sửa. Không tính các file CẤM ĐỤNG đã bẩn sẵn; `validate_theme` chạy khi có MCP, lỗi thì ghi nợ.

### B0. Dựng công cụ (functional-qa; trước T01, trên code CHƯA sửa)
Mỗi script thoát 0 = PASS, 1 = FAIL, 2 = lỗi công cụ. Nộp nguyên văn lệnh và kết quả; lead thêm dòng README. Script đi theo commit handoff, không vào commit của task.
- **Lượt B0a:** fixture `templates/index.qa-fix-34.json` có 3 section `announcement-bar`: `mix` (A Heading+Text+link · B chỉ Text · C trống cả hai · D chỉ Heading), `solo` (A Heading+Text+link · B chỉ Text), `zero` (chỉ một thông báo chỉ Text). Phải ghi rõ `"heading": ""`, vì bỏ khóa thì Shopify điền default. Script `fix34-announcement.cjs`, `fix34-dots.cjs` (env `FORCE_HTB=1`, `ENGINE`).
- **Lượt B0c (đổi hướng Phần 1; TRƯỚC khi builder sửa vòng 2, U2):** thêm vào fixture, đặt sau `zero`: `lone` (một thông báo, `"text": ""`), `long` (một thông báo, heading "Only Today Sale Up to 80%", có Text và link), `play` (`autoplay: true`; hai thông báo có Text, một cái heading dài như trên). Cập nhật `fix34-announcement.cjs`: đọc cả 6 section; đổi điều kiện cũ "`solo` 0 dialog" và thêm mọi số đo của T01-N2, N3, N4 (thêm viewport 320 cho phần đè/cắt chữ của A3). **Xong khi:** trên code vòng 1 script thoát 1, trượt đúng ở `solo`/`long` thiếu mũi tên, bảng và ở vị trí mũi tên dưới 48em; `lone`, `zero` PASS.
- **Lượt B0b:** `fix34-card.cjs <n1|n2|n3>`. Ghi luôn số liệu 768/1440 làm mốc so (`tools/qa/.state/fix34-card-base.json`).
- **Xong khi:** `fix34-announcement`, `fix34-dots` với `FORCE_HTB=1`, `fix34-card n1` và `n3` đều FAIL đúng lý do (U2); `FORCE_HTB=0` PASS.

## 3. Chi tiết
### Task.01 — Thanh thông báo
- **Mục tiêu:** dưới 48em thanh chỉ hiện Heading, mũi tên cố định ở mép phải mở bảng đầy đủ (thanh đơn: chỉ khi có Text); thông báo trống Heading không render ở đâu.
- **Đầu vào:** B0a, B0c; code vòng 1 trong file (chưa commit). **File được phép sửa:** `sections/announcement-bar.liquid`, `locales/en.default.schema.json`, `docs/plans/mobile-real-device.md`, `docs/tasks/mobile-real-device.md`.
- **Đã có từ vòng 1, GIỮ:** ba vòng lặp chỉ xét Heading; `info` của `heading` và khóa locale; CSS ẩn `.announcement-bar__text`, lề Heading 0 dưới 48em.
- **Làm:** (liquid) đưa `capture bar_list` và lời gọi `overlay-dialog` ra dùng chung cho hai dạng, render khi `bar_count > 1` hoặc thông báo duy nhất có Text; nút `.announcement-bar__more` viết MỘT lần (capture) cho cả hai dạng. (css) dưới 48em lưới ba cột đối xứng (rộng mũi tên | chữ | mũi tên) cho slide và thanh đơn có mũi tên; từ 48em ẩn mũi tên của thanh đơn; cập nhật CSS notes.
- **KHÔNG làm:** không chép danh sách/lời gọi dialog lần hai; không sửa `carousel`, `overlay-dialog`; không JS, setting hay khóa locale mới; không đổi font Heading.
- **LƯU Ý:**
  1. `bar_list` đang nằm trong nhánh `elsif`: chép sang nhánh đơn là sai, phải đưa ra ngoài. Ba vòng lặp và điều kiện render dialog cùng một định nghĩa "hợp lệ".
  2. Dialog là anh em của `<p>`, không nằm trong `<p>` (`ul`, `h2` làm trình phân tích đóng `<p>`). Giữ nó trong `.announcement-bar` (thanh đơn: trong `role="region"`, chữ cùng kiểu với thanh nhiều); id giữ `announcement-{{ section.id }}`, chỉ một nhánh render.
  3. Thanh đơn không Text không có nút: lưới áp vô điều kiện sẽ đẩy `<p>` vào cột 24px. Chỉ áp khi có nút (`:has(> .announcement-bar__more)`).
  4. Ẩn mũi tên từ 48em chỉ bằng selector con `.announcement-bar > .announcement-bar__more`; ẩn cả class sẽ mất mũi tên của slide. Lưới chỉ nằm trong `(width < 48em)`: từ 48em slide giữ `p` inline, nút sau chữ. `margin-inline-start: 8px` của nút phải về 0 dưới 48em, nếu không nút lệch khỏi cột.
  5. Cột chữ là `minmax(0, 1fr)`: track cắt phần tràn, heading dài phải xuống dòng. Slide vẫn cần canh giữa theo chiều dọc (đang có `align-content: center`); vòng focus vẽ bên trong nút (giữ luật hiện có).

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| T01-N1 [SF] | Text trên thanh ẩn dưới 48em, hiện từ 48em; Heading luôn hiện | `fix34-announcement.cjs`: mọi `.announcement-bar__text` trong 6 section fixture `display: none` ở 375, 414, 767, khác `none` ở 768, 1440; mọi Heading của slide/thanh đơn cao > 0. Mở bảng `mix` ở 375: `.announcement-bar__list-text` hiện. Không tính header group | functional-qa | log 5 viewport | F34-1 |
| T01-N2 [SF] | Số slide, mũi tên, dialog, mục bảng đúng theo dữ liệu | Cùng script, 375 và 1440, đếm trong DOM của từng section: `mix` 2 slide, 2 mũi tên, 1 dialog 2 mục, nhãn đếm 2; `solo`, `long` 0 `carousel-slider`, 1 mũi tên, 1 dialog 1 mục đủ Heading, Text, link; `lone` 0 mũi tên, 0 dialog; `zero` 0 `.announcement-bar` | functional-qa | log số đếm | F34-2, 2b |
| T01-N3 [SF] | Dưới 48em mũi tên cùng một chỗ ở mép phải, Heading ở giữa | Cùng script, 375, 414, 767, đo so với slide chứa nút (hoặc thanh đơn), không cần chạy slide: `mix`, `play` mọi slide mép phải nút = mép phải slide (±0,5px); trong `play` mép đó ≤ mép trái nút tạm dừng + 0,5px; `solo`, `long`: mép phải nút = mép phải thanh trừ 36px (±0,5px), tức cùng hoành độ với `mix`. Tâm ngang span Heading lệch tâm thanh ≤ 1px | design-fidelity-qa | số đo + ảnh 375 | F34-2c |
| T01-N4 [SF] | Từ 48em như trước: slide giữ mũi tên, thanh đơn không | Cùng script, 768, 1440: `mix`, `play` nút `display` khác `none`, `p` của slide `display: inline`, mép phải Text → mép trái glyph slide đầu 12–20px; `solo`, `long` nút `display: none`, tâm cụm Heading+Text lệch tâm thanh ≤ 1px | design-fidelity-qa | số đo + ảnh 1440 | F34-1, 2c |
| T01-A1 [SF] | axe 0 vi phạm mọi mức; tên link không mất | axe từng thanh của fixture, 375 và 1440; thêm bảng mở của `mix` và `solo` ở 375; ở 375 tên link slide 1 `mix` = Heading. Không tính `landmark-unique` do nhiều thanh trên fixture | a11y-auditor | JSON axe, tên AX | F34-2b, 6 |
| T01-A2 [SF] | Mũi tên thanh đơn dùng được bằng phím và chạm, từ 48em không nhận Tab | `solo` 375: Tab tới nút ngay sau link; tên = chuỗi `announcement_bar.view_all`; hộp ≥ 24×36; Enter và chạm đều mở dialog; Escape đóng, focus về nút (2.1.1, 2.4.3, 4.1.2). 768, 1440: Tab qua `solo` 0 lần dừng ở nút. `lone` 375: 0 lần dừng ở nút | a11y-auditor | danh sách Tab, log | F34-2b, 6 |
| T01-A3 [SF] | 320px heading dài không bị cắt, không đè mũi tên | 320, `long` và slide heading dài của `play`: `scrollWidth` ≤ `clientWidth` ở trang, `p` và slide; rect chữ Heading (Range, mọi dòng) giao rect nút = 0, nằm trong thanh. Được xuống dòng (1.4.10) | a11y-auditor | số đo + ảnh 320 | F34-2c |
| T01-P1 | CSS tăng ≤ 650 B min so với HEAD (trần ước tính, chốt sau lần đo đầu; vòng 1 đã +104); 0 JS, `{% style %}`, request mới | `css-size.cjs` trên file và trên bản HEAD chép ra scratchpad + đọc diff | code-reviewer | số byte | F34-7 |
| T01-R1 | Bộ lệnh R sạch | mục 2 | code-reviewer | log | DoD |
| T01-R2 | §0.5 không còn P1; markup dùng chung không chép đôi; 0 khai báo lặp `base.css`; 0 setting mới, preset trùng default 0 | Grep trong section: `render 'overlay-dialog'` = 1, `<ul class="announcement-bar__list"` = 1, `class="announcement-bar__more"` = 1; bảng khai báo ↔ dòng `base.css`; đọc schema | code-reviewer | file:dòng, bảng | DoD, kế hoạch §3, §4 |

- **Lượt kiểm:** code-reviewer (P1, R1, R2) · functional-qa (N1, N2) · design-fidelity-qa (N3, N4) · a11y-auditor lượt 1 (A1), lượt 2 (A2, A3). Builder chạy lại lệnh B0c, PASS trước khi bàn giao. **Bàn giao:** nhánh t01 để T02 chụp baseline.

### Task.02 — Dot slideshow dọc
- **Mục tiêu:** vạch dot nằm dọc kể cả khi trình duyệt ép `button` về chiều ngang.
- **Đầu vào:** nhánh t01, `fix34-dots.cjs`. **File được phép sửa:** `snippets/carousel.liquid`.
- **Làm:** thêm một luật `.carousel--controls-end .carousel__dot::before, …::after { writing-mode: vertical-lr; }` cạnh các luật `controls-end` (dòng 348–354), kèm một dòng CSS notes nêu vì sao.
- **KHÔNG làm:** không đổi `clip-path`, `translate`, `scale`, keyframes, markup, JS.
- **LƯU Ý:**
  1. Đặt `writing-mode` lên `button` là vô ích: Safari cũ ép giá trị ở đó (kế hoạch §0). Phải đặt trên pseudo-element.
  2. Chụp baseline hồi quy SAU khi T01 snapshot, TRƯỚC khi sửa: trang chủ có thanh thông báo cũng dùng `carousel`, chụp sớm hơn sẽ báo khác giả.
  3. Slideshow dùng kiểu `minimal` (vạch 56×4); `controls-end` thường (`#qa-car-hero-end`) dùng vạch 20×4 chỉ có `::before`. Luật phải đúng cho cả hai.
  4. WebKit của Playwright là bản mới, không tự lộ lỗi: PASS mà không có `FORCE_HTB=1` thì không chứng minh gì.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| T02-N1 [SF] | Cho `button` bị ép ngang, khi ở Right thì vạch vẫn dọc và không tràn | `FORCE_HTB=1 node qa/fix34-dots.cjs` (chèn `.carousel__dot{writing-mode:horizontal-tb!important}`), Chromium và WebKit, 375, 414, 1440. `/?view=qa-slideshow-controls` section 0: `::before` và `::after` mọi dot rộng 4, cao 56px (±0,5); `/?view=qa-carousel` `#qa-car-hero-end`: `::before` 4×20. Hộp vạch nằm trong rect `.carousel__controls`; rộng/cao/top/left lệch bản không ép ≤ 0,5px. FAIL trước (B0), PASS sau | functional-qa | log trước/sau + ảnh 375 | F34-3 |
| T02-N2 [SF] | Khi không ép, Bottom và mọi nơi gọi `carousel` khác không đổi | `slideshow-controls-regress.cjs capture <dir> --parts H,C` trước sửa, `compare <dir> --parts H,C` sau sửa: thoát 0. Phủ `/`, `qa-carousel`, trang sản phẩm, quick view, `qa-slideshow-controls`. Không tính khác biệt do nội dung store đổi giữa hai lần (đo lại một lần) | design-fidelity-qa | log compare | F34-3 |
| T02-A1 [SF] | axe 0 vi phạm trên slideshow; dot vẫn đủ 24×24 | `slideshow-controls-a11y.cjs <outDir> axe` với `VW=375 TOUCH=1`, rồi `VW=1440`; phạm vi section, vị trí nghỉ | a11y-auditor | JSON | F34-6 |
| T02-P1 | CSS tăng ≤ 120 B min; diff không chạm `transition`, `animation`, `clip-path`, `translate`, `scale` | `css-size.cjs` + đọc diff | code-reviewer | số byte, diff | F34-7 |
| T02-R1 | Bộ lệnh R sạch | mục 2 | code-reviewer | log | DoD |
| T02-R2 | Diff chỉ gồm một luật và chú thích; §0.5 không còn P1; 0 khai báo lặp `base.css` | đọc diff | code-reviewer | file:dòng | DoD |

- **Lượt kiểm:** code-reviewer · functional-qa (N1) · design-fidelity-qa (N2, chụp trước và so sau) · a11y-auditor (A1).

### Task.03 — Thẻ sản phẩm
- **Mục tiêu:** dưới 48em bỏ quick view và lưới size, "+N" sang trang sản phẩm; gỡ code chết.
- **Đầu vào:** nhánh t02, `fix34-card.cjs` và số mốc B0b. **File được phép sửa:** `snippets/product-card.liquid`, `snippets/product-card-sizes.liquid`, `assets/product-card.js`, `locales/en.default.json`.
- **Làm:**
  - (liquid) gỡ `mobile_size_grid_max` và nhánh thêm `product-card--sizes-many` (dòng 209–213), biến `swatch_more_key` (214–217); "+N" dùng thẳng `product_card.swatch_more_view`; xóa khóa `swatch_more_quick_view`; sửa `{% doc %}` dòng 9–14.
  - (css) dưới 48em ẩn `.product-card__icon--quick-view` (trong `product-card`) và `.product-card__sizes` (trong `product-card-sizes`, thay chỗ luật 3 cột); gỡ hai luật `--sizes-many` và chú thích liên quan ở cả hai file; dòng lỗi theo câu hỏi 1.
  - (js) trong `qv`: sau khi tìm được link, dưới 48em thì trả về, trước mọi `preventDefault` và `import`.
- **KHÔNG làm:** không bỏ `data-quick-view` khỏi "+N", không đổi cách JS thay lưới theo swatch, không sửa `quick-view.js`.
- **LƯU Ý:**
  1. `.product-card__icon` khai `display: grid`: luật ẩn cùng độ đặc hiệu nên phải đứng SAU nó, trong khối `@media (width < 48em)` gần cuối file.
  2. Ẩn bằng class gốc của lưới, vì đổi swatch chèn bản sao từ `<template>` (`product-card.js:79`).
  3. `matchMedia` đọc lúc có sự kiện, cùng mốc `(min-width: 48em)` như `carousel-slider.js:38`; lưu kết quả lúc tải sẽ sai khi xoay máy.
  4. `a[data-quick-view]` còn được dùng để đổi `href` theo swatch (`product-card.js:74`): bỏ thuộc tính thì "+N" mất biến thể đang chọn.
  5. Dòng lỗi thêm giỏ đặt cao hơn nút 52px để chừa chỗ icon quick view (`product-card.liquid:1000`); icon ẩn thì thành khoảng trống.
  6. `size_value_count` vẫn dùng ở `has_size_grid`: không gỡ nhầm.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| T03-N1 [SF] | Dưới 48em không thẻ nào hiện quick view hay lưới size, kể cả sau khi chọn màu 2 | `fix34-card.cjs n1`, `/collections/qa-test`, mọi `[data-product-card]` ở 375, 414, 767: 0 phần tử `.product-card__icon--quick-view`, `.product-card__sizes` có rect > 0; lặp lại sau khi chọn màu 2 ở `qa-ten-sizes`. Ở 768, 1440: số phần tử và rect bằng mốc B0 (±0,5px) | functional-qa | log, ảnh 375 | F34-4 |
| T03-N2 [SF] | Nút giỏ của `qa-one-image` còn đúng góc và dùng được ở 375 | `fix34-card.cjs n2`: mép nút cách mép phải và mép dưới ảnh 12px (±0,5); chạm thì `/cart.js` `item_count` +1 và drawer mở; ép 422 bằng `page.route` thì dòng lỗi hiện, cách nút 8px (±1) | functional-qa | log, ảnh trạng thái lỗi | F34-4 |
| T03-N3 [SF] | "+N" của `qa-over-250`: dưới 48em sang trang sản phẩm, từ 48em mở quick view | `fix34-card.cjs n3`, `/collections/qa-test`. 375 × {chạm, Enter}: URL thành `/products/qa-over-250`, sau khi chọn màu 2 thì kèm `variant=` của màu đó; 0 `dialog[open]`; 0 request `quick-view.js` từ lúc mở trang đến lúc rời trang (gồm cả focus). 1440 × {click, Enter}: `dialog[open]` = 1, URL không đổi | functional-qa | log mạng, URL | F34-5 |
| T03-A1 [SF] | axe 0 vi phạm mọi mức trên lưới thẻ | `product-card-refine-t02-a11y.cjs <outDir> axe`, 375 và 1440; vi phạm `target-size`/tương phản đo lại ở vị trí nghỉ (CLAUDE §13) | a11y-auditor | JSON | F34-6 |
| T03-A2 [SF] | Tab không dừng ở phần tử ẩn; tên "+N" đúng ở cả hai viewport | Ở 375 Tab hết 3 thẻ (`qa-one-image`, `qa-ten-sizes`, `qa-over-250`): mọi điểm dừng có rect > 0, 0 điểm dừng ở quick view/nút size (2.4.3). Tên AX "+N" ở 375 và 1440 bắt đầu bằng "+", có "view" và tên sản phẩm, không có "quick view" (2.5.3, 4.1.2) | a11y-auditor | danh sách Tab, tên AX | F34-6 |
| T03-P1 | JS tăng < 100 B gzip; tổng CSS hai snippet không tăng; LiquidComplexity `product-card` ≤ 123; 0 request mới lúc tải | `js-size.cjs`, `css-size.cjs` trước/sau; `theme check`; đọc diff | code-reviewer | bảng số | F34-7 |
| T03-R1 | Code chết đã gỡ | `git grep -nE "sizes-many\|mobile_size_grid_max\|swatch_more_quick_view\|swatch_more_key" -- sections blocks snippets assets locales` = 0 dòng; `git grep -n "size-cols: 3" -- snippets` = 0 dòng. Không tính `docs/`, `tools/` | code-reviewer | log Grep | Kế hoạch §3 |
| T03-R2 | Bộ lệnh R sạch | mục 2 | code-reviewer | log | DoD |
| T03-R3 | §0.5 luật 1–5 không còn P1; 0 khai báo lặp `base.css`; JS không truy vấn class nội bộ để nhận ra "+N"; `{% doc %}` và CSS notes khớp code | bảng luật + bảng khai báo | code-reviewer | file:dòng | DoD, kế hoạch §6 |

- **Lượt kiểm:** code-reviewer · functional-qa lượt 1 (N1, N2), lượt 2 (N3) · a11y-auditor (A1, A2). **Bàn giao:** cả ba phần cho T06/T07.

### Task.06 — Rà soát Performance (perf-auditor, 2 lượt)
| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Bằng chứng | Chứng minh |
|---|---|---|---|---|
| T06-P1 [SF] | Lighthouse mobile `/` và `/collections/all`: Perf ≥ 91, A11y = 100 | `lighthouse-store-cookie.mjs "<path>" mobile 5 <outDir>`, `BLOCK=theme`, qua `gzip-proxy` 9242 (lệnh đầy đủ ở README); trung vị 5 lần | `summary-mobile.json` | F34-7 |
| T06-P2 [SF] | CLS = 0 từ ba phần, 375 và 1440 | `product-card-refine-cls.cjs`, `carousel-glide-cls.cjs`, `slideshow-controls-cls.cjs`: 0 shift có nguồn trong thanh, `.carousel__controls`, `[data-product-card]`. Không tính `hadRecentInput`, font swap | JSON | F34-7 |

### Task.07 — Rà soát A11y và máy thật
| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| T07-A1 [SF] | Cả ba phần chạy chung: axe 0 vi phạm; 320px không cuộn ngang | axe cả trang `/` và `/collections/qa-test`, 375 và 1440; ở 320 `scrollWidth` ≤ `clientWidth` (1.4.10) | a11y-auditor | JSON | F34-6 |
| T07-N1 | iPhone 8 Plus thật: thanh một dòng chỉ Heading, mũi tên cố định bên phải mở được bảng; dot Right dọc; thẻ không có quick view/size, "+N" sang trang sản phẩm | người dùng xem ba phần | người dùng (CHỜ NGƯỜI) | ảnh chụp | F34-8 |

Nhóm không áp dụng: T06 không có N/A/R và T07 không có P/R vì chỉ rà soát, không đổi file.

## 4. Rủi ro
- `product-card-refine-t02-func.cjs` (ca 375), `product-card-size-add.cjs` và `product-card-refine-t02-fid.cjs` ở 375 sẽ FAIL theo thiết kế mới: không coi là hồi quy, không dùng làm bằng chứng.
- Collection mobile đo 2026-12-20 chỉ ở mức 92, gần ngưỡng 91: T06-P1 trượt thì so với `dev` trước khi quy cho FIX-34.
- `dev` có file bẩn của người dùng: git-branch-manager chỉ stage đúng danh sách từng task.

## 5. Câu hỏi mở
1. (lead) Dòng lỗi thêm giỏ ở mobile sẽ hở 52px khi icon quick view ẩn; kế hoạch chưa nêu. Mặc định: thêm một khai báo dưới 48em để cách nút 8px (T03-N2 đo theo mức này).
2. (lead) Luật ẩn `.product-card__sizes`: kế hoạch §2 chỉ giao `product-card-sizes` việc gỡ luật, §5 đòi luật nằm ở file sở hữu markup. Mặc định: theo §5.
3. (người dùng) Có thêm `info` cho setting Text ("ẩn trên điện thoại") không? Mặc định: không, vì kế hoạch chỉ chốt `info` của Heading.

## Lịch sử
- 2026-12-22: tạo bản đầu.
- 2026-12-22: lead duyệt G2a; câu hỏi mở 1, 2, 3 theo mặc định (dòng lỗi cách nút 8px dưới 48em; luật ẩn lưới size nằm ở product-card-sizes; không thêm info cho Text).
- 2026-12-22: B0a xong (script FAIL đúng lý do trên code cũ). Cách hiểu AC (lead): T02-N1 đo hộp layout của pseudo-element, vị trí so với button của nó (dời cả button do T02-N2 bắt); T01-N1 Text đo bằng computed display, Heading đo thêm chiều cao > 0. B0b dời sang sau T01, trước khi sửa T03 (T01 không chạm thẻ sản phẩm).
- 2026-12-22: code-reviewer T01 đạt P1, R1, R2, R3, U3 (0 P0/P1). P2 cú pháp `(width < 48em)` cần Safari 16.4+: GIỮ (lead), vì ảnh 2.jpg cho thấy lưới 10 cỡ đã ẩn ở mobile bằng chính cú pháp này nên iPhone đó hỗ trợ; T07-N1 xác nhận trên máy thật. P2 hai dòng markup link + Heading + Text giống nhau (có từ trước): ghi nợ refactor-backlog. C2: sửa docs/announcement-bar-liquid.md dòng 33, 59, 61, 122, 170, 172, 192.
- 2026-12-22: T01 đạt mọi AC. a11y-auditor nêu ngoài AC: thanh đơn (1 thông báo hợp lệ) ẩn Text dưới 48em mà không có bảng, nên Text không đọc được ở mobile và ở desktop zoom 200% (WCAG 1.4.10, 1.4.4, tùy nội dung). Chờ người dùng quyết; snapshot T01 tạm giữ.
- 2026-12-22: B0b xong. Cách hiểu AC (lead): T03-N1 rect so theo khung ảnh của thẻ; từ 48em so số phần tử trong DOM và rect, dưới 48em đếm phần tử có rect > 0; đo trước và sau khi chọn màu 2 ở mọi viewport; T03-N3 đo cả hai luồng (có và không chọn màu 2). `n2` có lần thoát 2 "Không thấy thẻ qa-one-image" (1/4): chạy lại một lần.
- 2026-12-22: Phần 1 đổi hướng (Biên bản, AC-F34-2b, 2c; trả lời mục a11y ở trên). Viết lại Task.01, thêm B0c, sửa bảng mục 1; T01-N, A, P, R của vòng 1 hết hiệu lực, kiểm lại theo bảng mới.
- 2026-12-22: lead duyệt AC T01 vòng 2. Thanh đơn chừa lề hai bên 36px (`--stf-size-36`, bằng cột nút tạm dừng) để mũi tên cùng hoành độ với thanh nhiều, không sát mép màn hình. Chấp nhận file vượt 20 KB.
- 2026-12-22: B0c xong, script FAIL 51 điều kiện đúng lý do. Cách hiểu AC (lead): N4 `solo`/`long` phải CÓ nút trong DOM và computed display none (thiếu nút = FAIL); A3 đo ngang theo slide hoặc thanh đơn, dọc theo thanh; scrollWidth của `p` chỉ tính khi `p` không inline.
- 2026-12-22: lead duyệt 2 lệch của css-builder T01 vòng 2: thanh đơn dưới 48em `padding-block` space-4 (space-8 ra 37px); lưới áp cho mọi thanh đơn (`:has(> .announcement-bar__item)`) kèm `min-height` 36px để `lone` cũng cao 36px, chữ gán cột 2 rõ ràng (thay LƯU Ý 3). N1–N4 cùng một script nên giao một lượt functional-qa.
- 2026-12-22: T01 vòng 2: code-reviewer đạt P1, R1, U3; R2 chỉ thiếu 2 dòng CSS notes (sửa ngay). functional-qa đạt N1–N4. C2: docs/announcement-bar-liquid.md dòng 17, 28–33, 58–61, 65–68, 72–88, 96, 108–125, 157–161, 170–172, 187–192; impact-map: overlay-dialog có thêm nơi gọi khi 1 thông báo có Text, thanh đổi chiều cao ở mobile (site-header.js).
- 2026-12-22: T01 vòng 2 qua cổng: mọi AC ĐẠT (R2 đóng sau khi sửa 2 dòng notes; A1–A3 Chromium). Chưa kiểm, chờ người: iPhone thật (T07-N1), trình đọc màn hình, theme editor.
- 2026-12-22: T02 qua cổng. N1: fix34-dots FORCE_HTB=1 và 0 thoát 0 trên Chromium (375/414/1440) và WebKit (qua proxy HTTPS 9242); FORCE_HTB=0 Chromium do builder chạy. N2: lead chạy; script compare thoát 1 nhưng không phải hồi quy: HTML (H) giống hệt khi chuẩn hóa ID instance và khoảng trắng (theme dev khởi động lại giữa hai lần chụp, CRLF); computed (C) chỉ khác clip-path, opacity, translate, scale, rect y của dot đang chuyển động, và đối chứng chụp hai lần cùng một code ra đúng các loại khác biệt đó. A1: lead chạy slideshow-controls-a11y.cjs axe 375 (chạm) và 1440, 0 vi phạm, dot 24×24. code-reviewer 0 P0/P1; P2 chú thích dòng 148 đã sửa. C2: docs/carousel-liquid.md dòng 116.
- 2026-12-22: T03 qua cổng. N1, N2, N3: lead chạy fix34-card.cjs, thoát 0 trên Chromium (n3 3/3 lần; lượt đầu của js-builder có 1 FAIL ở luồng 375 Enter không chọn màu, không tái hiện, nguyên nhân chưa chứng minh). WebKit: n2, n3 thoát 0; n1 đạt ở 375/414/767, trượt ở 768/1440 vì mốc chụp bằng Chromium có thanh cuộn 15px (lệch 3,75px = 15/4 cột), số phần tử không đổi. A1, A2: a11y-auditor, Chromium, 0 vi phạm; tên AX +N giống nhau ở 375 và 1440. code-reviewer 0 P0/P1/P2; CSS -6 B min, JS +28 B gzip. Chấp nhận: dòng lỗi thêm size còn hiện nếu lỗi xảy ra từ 48em rồi thu cửa sổ xuống dưới 48em. C2: product-card-liquid.md, product-card-sizes-liquid.md, product-card-js.md, en-default-json.md, impact-map (main-collection, product-recommendations).
