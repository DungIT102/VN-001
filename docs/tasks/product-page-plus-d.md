# product-page-plus-d: video, Style it with, thanh mua dính (PRD-19d)
Nguồn: `docs/plans/product-page-plus.md`; video desktop, mobile, bổ sung. Task-planner, 2026-12-22. Lead DUYỆT 2026-12-22 (mục 3); câu hỏi mục 4: người dùng "ok" theo mặc định cả ba.

## 0. Tóm tắt
**Đường:** đầy đủ; trượt 12.2 (1) có JS, (2) sửa `main-product`, (3) > 3 trạng thái, (5) dữ liệu biến thể.
**Rủi ro perf:** (a) LCP: không, ảnh mới đều `lazy` · (b) JS lúc tải: CÓ, 3 file nhỏ · (c) xê dịch: CÓ, thanh hiện/ẩn, đổi biến thể · (d) dùng rộng: CÓ, CSS vào bundle mọi trang → có perf-auditor.

| Task (≤ 1 ngày; chưa hiệu chỉnh) | Agent | Nhánh `feat/prd-19d-product-action-…` |
|---|---|---|
| B0 dữ liệu, script, mốc | lead, functional-qa | không |
| T01a hai hàng cuộn, hộp thoại | liquid-builder | `t01a-rows-frame`, từ `dev` |
| T01b thanh dính | liquid-builder | `t01b-sticky-frame` |
| T02 style | css-builder | `t02-content-style` |
| T03a cuộn, video | js-builder | `t03a-rows-behavior` |
| T03b thanh dính | js-builder | `t03b-sticky-behavior` |
| T06, T07 | perf-auditor, a11y-auditor | chỉ khi đổi file |

N/A: T04 (nằm trong T01b, T03), T05 (chỉ `en`, khóa ở T01). C2: doc-writer.

| Vế AC block | AC task |
|---|---|
| Mở đúng video, toàn màn hình, trước/sau; 0 byte trước khi bấm | T03a-N1, T02-N2; T03a-P1 |
| Style it with dùng `product-card` | T01a-N1, T02-N1 |
| Thanh: lúc hiện; đúng biến thể; không che focus | T03b-N1; T01b-N1, T03b-N2; T03b-A1 |
| 19-P; 19-A | T06-P1, T02-P1; T07-A1, T03a-A1, T02-A2 |

## 1. Quy ước
- **CẤM ĐỤNG:** như mục 1 của `product-page-plus-c.md`, thêm `carousel`, `carousel-slider.js`, `overlay-dialog.*`, `product-card.*`, `notify-form`, `layout/theme.liquid`.
- **QN** = `qa-action` (biến thể như `qa-support`, mẫu trang mặc định `qa-action`: đổi biến thể không gửi kèm `view` nên máy chủ trả đúng block của Fd). Riêng ca `prd19c-support.cjs` vẫn dùng `qa-support`. **Q1** = `qa-one-image`: 1 video, 1 sản phẩm. **Q0** = `qa-stock-states`: không metafield mới.
- **Fd** = `?view=qa-action`: 3 static block mặc định, Share, 2 mục đóng/mở, videos, style-with, rồi section `product-recommendations`. **Fdgrid** = Fd, `media_layout: grid`. **Fdoff** = Fd, `show_sticky_bar` tắt. Lead tạo SAU T01b (block chưa có thì theme dev từ chối file).
- **M** = `tools/qa/prd19d-action.cjs <ca>` (B0; `preview.cjs`; thoát 0/1/2). Đo sau `settle()`; không tính header, popup, footer, log của Shopify.
- **Bộ R, Bằng chứng:** mục 1 của `product-page-plus-a.md`. **Storefront:** mỗi lúc một agent, tối đa 2 AC mỗi lượt; không POST `/contact`.

**Thấy trong video:**

| Phần | Mobile (393) | Desktop |
|---|---|---|
| Hàng video | 3 tròn + một phần cái thứ tư, mờ dần ở mép; mũi tên trái mờ khi ở đầu | đủ 5 tròn, không mũi tên |
| Hộp thoại | không thấy | nền tối kín màn hình, thanh điều khiển gốc, TẮT TIẾNG, mũi tên hai bên, X góc phải, ảnh nhỏ dưới, ô đang xem có viền |
| Style it with | thẻ rộng ~78% cột | thẻ ~44% cột, có mũi tên |
| Thanh dính | ảnh, "Rust Brown / XXS" + mũi xuống, nút vuông đen icon thư. Lúc còn hàng: không thấy | ảnh, tên, giá \| ô màu, "Size: M" + mũi xuống, ô số lượng, ADD TO CART đen; hết hàng: NOTIFY ME |
| Lúc mới tải, nút mua còn ở DƯỚI màn hình | không có thanh (0 s, 5 s) | |

### B0 (không đụng file theme có commit)
1. **Lead**, `prd19-data.mjs`: thêm định nghĩa `action_videos` (chỉ nhận Video), `style_with` theo kế hoạch §2; đọc file bằng `files(query: "filename:Video-inaction*")`, lấy kiểu Video đã `READY`, sắp theo tên (so số). QN: mọi video (đã kiểm: 5 file `Video-inaction-styles-01…05.mp4`, READY; 01 là video ngang 1920×1080, 02–05 dọc 606×1080) + 4 sản phẩm theo thứ tự `platform-heel-sandals` (giảm giá), `qa-ten-sizes`, `qa-sold-out`, `ruched-short-dress-black`. Q1: 1 + 1. 0 file khớp hoặc chưa `READY` thì DỪNG, in danh sách. Không `fileCreate`.
2. **functional-qa lượt 1** viết M, ca: `rows`, `dialog`, `network`, `bar`, `barvariant`, `barnotify`, `layout`, `shift`, `focus`. **Lượt 2:** `prd19c-support.cjs base` trên `dev`.

**Xong khi:** `create` chạy hai lần không lỗi, in số video và thứ tự; ca mới FAIL đúng lý do (U2).

## 2. Chi tiết
### Task.01a: hai hàng cuộn và hộp thoại video (không CSS, không JS)
- **File:** `snippets/scroll-row.liquid`, `blocks/_product-videos.liquid`, `blocks/_product-style-with.liquid` (3 mới), `sections/main-product.liquid` (chỉ `blocks` của schema), `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/product-page-plus.md`, `docs/tasks/product-page-plus-d.md`.
- **Làm:** (1) `scroll-row` (`id`, `heading`, `label`, `items`, `class`): `<scroll-row>` gồm `<h2>`, hai nút mũi tên tên "Previous: <label>", "Next: <label>", `<ul role="list">`. (2) Videos: setting `heading` (`inline_richtext`, mặc định `See it in action <em>@stylist</em>`); mỗi video một nút tròn tên "Play video i of n", `command="show-modal"`, ảnh `preview_image`. (3) Hộp thoại: `overlay-dialog` (`modal`, `title_hidden`), trong có khung phát, nút trước/sau, hàng nút ảnh nhỏ, `role="status"`; mỗi video một `<template data-video-index>` chứa `video_tag` có `controls`, `preload: 'none'`. (4) Style with: `heading` (`text`), thẻ `product-card` với `id_prefix: block.id`, `lazy`, `sizes` khớp 78% / 44% cột.
- **LƯU Ý:** (1) Độ dài danh sách là `.value.count`, không phải `size`; đếm video HỢP LỆ (`media_type == 'video'`, có `preview_image`) trước khi in "of n". (2) `video_tag` mặc định `preload="metadata"`, poster cỡ `small`: đặt lại cả hai. (3) `heading` có HTML: `label` dùng `strip_html`. (4) KHÔNG in thẻ `<script>` (MissingAsset như đợt c); T03a thêm. (5) Không truyền `quick_view` cho `product-card`, giống `product-recommendations`. (6) Có thể có 2 block cùng loại: id theo `block.id`.
- **Thiếu dữ liệu:** 0 mục hợp lệ → không in gì; 1 video → không nút trước/sau, không ảnh nhỏ. Sản phẩm ngừng bán còn trong `.value` không: chưa tra được, bỏ mục rỗng.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T01a-N1 | M `rows`, Fd. QN: số nút tròn = số video B0 in ra, đúng thứ tự; 4 thẻ đúng thứ tự metafield. Q1: 1 và 1. Q0: 0 phần tử của hai block. 0 id trùng | functional-qa |
| T01a-P1 | HTML máy chủ, QN: 0 `<video>` ngoài `<template>`; 100% ảnh mới `lazy`, có `width`/`height`; ảnh tròn, ảnh nhỏ: mức lớn nhất ≤ 300 px | code-reviewer |
| T01a-A1 | Cây trợ năng, QN: tên nút đúng "Play video i of n"; heading `h2`; ảnh trong nút `alt=""`; hộp thoại có tên (1.1.1, 1.3.1, 4.1.2) | a11y-auditor |
| T01a-R1 | Bộ R; setting có lý do ở 3.6, preset trùng default = 0; `info` hai block nói cần thêm metafield nào, ở đâu (CLAUDE §0.2); trang trả 200 | code-reviewer |

**Bàn giao:** `scroll-row`, `[data-row-prev]`, `[data-row-next]`, `[data-row-list]`; `.product-videos__button[data-index]`; trong dialog `[data-video-stage]`, `[data-video-prev]`, `[data-video-next]`, `[data-video-thumb]`, `[data-video-status]`.

### Task.01b: khung thanh dính (như trên)
- **File:** `snippets/sticky-buy.liquid` (mới), `blocks/_product-buy-buttons.liquid`, hai file locale.
- **Làm:** (1) Setting `show_sticky_bar` (bật sẵn). (2) Bật thì in NGAY SAU thẻ vùng `buy`: `<sticky-buy>` bọc `<div data-product-region="sticky">`; đổi biến thể chỉ thay vùng trong. (3) Trong vùng: ảnh, tên + giá (`product-price`), nút chọn (chữ = các giá trị đang chọn nối " / ", chữ ẩn "Change options"), nút mua có cả icon lẫn chữ. (4) Nút mua theo bảng.

| Biến thể | Nút | Việc |
|---|---|---|
| còn hàng | Add to cart, icon giỏ | `type="submit"`, `form="ProductForm-<section.id>"` |
| hết hàng, `show_notify` bật | Notify me, icon `email` | `type="button"`, `data-notify-target="NotifyForm-<section.id>"` |
| hết hàng, `show_notify` tắt; hoặc tổ hợp không tồn tại | Sold out | `disabled` |

- **LƯU Ý:** (1) Thanh nằm trong block vì section không đọc được `show_notify`, `show_sticky_bar`. (2) Tổ hợp không tồn tại thì không có `variant`: lấy chữ từ `options_with_values` › `selected_value`. (3) Ảnh: ảnh của biến thể → ảnh đầu khớp màu (`media-for-color`) → ảnh đầu. (4) Không thêm ô `[data-quantity-field]`: `product-form.js` lấy ô ĐẦU TIÊN trong cột. (5) Nút của thanh nằm ngoài form nên không có `data-loading`: chấp nhận, `isAdding` đã chặn bấm hai lần.
- **Thiếu dữ liệu:** chỉ có biến thể mặc định → bỏ nút chọn; không ảnh → bỏ ô ảnh.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T01b-N1 | HTML máy chủ, Fd, QN mở thẳng Black/S, Red/S, Black/L (qua `option_values`): nút, chữ, giá đúng bảng; ảnh của Red/S khớp màu Red nếu QN có ảnh Red. Q1: không nút chọn. Fdoff: 0 `sticky-buy` | functional-qa |
| T01b-N2 | `prd19c-support.cjs base compare`: `info`, `picker`, `buy` 0 khác; danh sách con của `.main-product__info` chỉ thêm đúng 1 `sticky-buy` | functional-qa |
| T01b-P1 | Đọc code: vùng sticky ≤ 30 phần tử HTML (không tính nét trong SVG); 1 ảnh `lazy`, mức lớn nhất ≤ 200 px | code-reviewer |
| T01b-A1 | Cây trợ năng (gắn tạm `data-visible`): nhóm có tên; tên nút chọn chứa chữ nhìn thấy; nút mua ở 375 vẫn có tên chữ (2.5.3, 4.1.2) | a11y-auditor |
| T01b-R1 | Bộ R; id form truyền vào snippet, không tính lại | code-reviewer |

**Bàn giao:** `sticky-buy[data-visible]`; `[data-sticky-options]`; `[data-notify-target]`; `.sticky-buy__bar`, `__media`, `__info`, `__options`, `__button`.

### Task.02: style
- **File** (chỉ stylesheet, CSS notes): `scroll-row`, `_product-videos`, `_product-style-with`, `sticky-buy`, `sections/main-product.liquid`.
- **Làm:** theo bảng "Thấy trong video"; mốc mobile/desktop của thanh là 48em. Hiện/ẩn bằng `transform` + `visibility`.
- **LƯU Ý:** (1) **Fdgrid:** cột thông tin `sticky` tạo ngữ cảnh xếp lớp nên thẻ gợi ý (đứng sau) vẽ đè lên thanh. Cho cột đó `z-index: var(--stf-z-raised)`; thanh dùng `--stf-z-header`. (2) Thanh ẩn phải `visibility: hidden` (nếu không vẫn nhận Tab); giữ hiện khi có `:focus-visible` bên trong. (3) Chừa chỗ cuối trang bằng `padding` cố định khi trang CÓ `sticky-buy`, không theo `data-visible`: không xê dịch, footer không bị che. (4) `scroll-padding-bottom` ở gốc khi thanh hiện (2.4.11); nó làm trang tự cuộn khi Tab TRONG thanh (như FIX-24): bù bằng `scroll-margin-bottom` âm. (5) `overflow` của hàng cắt vòng focus: thêm padding và margin âm bằng nhau (như `carousel`). (6) `scripting: none`: ẩn thanh, mũi tên, cả khối video.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T02-N1 | M `layout`, QN. Fd 375: hàng video thấy trọn 3 hình tròn (rộng = cao ±1px) và một phần hình thứ tư; thẻ rộng 78% cột ±2 điểm %. Fdgrid 1440: 5 hình trọn trong cột, thẻ 44% ±2. 0 lệch P0/P1 | design-fidelity-qa |
| T02-N2 | Hộp thoại (chèn video từ `<template>` bằng DOM), 375/1440: phủ kín viewport ±1px; video ngang và dọc nằm trọn, không méo (tỉ lệ ±1%), không đè X, mũi tên, ảnh nhỏ | design-fidelity-qa |
| T02-N3 | Thanh (gắn `data-visible`), Black/S và Red/S, 375/768/1440: sát đáy, hết bề ngang, đúng bảng video trừ các điểm ở 3.5. Fdgrid 1440 cuộn tới gợi ý: `elementFromPoint` ở 5 điểm trên thanh đều thuộc thanh. Cuối trang: dòng cuối footer không bị che | design-fidelity-qa |
| T02-P1 | M `shift`, Fd và Fdgrid, 375/1440, chặn font: gắn/gỡ `data-visible` 3 lần: `layout-shift` = 0 | perf-auditor |
| T02-P2 | `css-size.cjs` 5 file so `dev`: thêm ≤ 6.000 B min (ước tính, chốt sau lần đo đầu) | code-reviewer |
| T02-A1 | Công thức, scheme-1 và 2: chữ thanh, chữ nút ≥ 4,5:1; icon, viền ô đang xem, vòng focus (cả trên nền tối của hộp thoại) ≥ 3:1 (1.4.3, 1.4.11); mọi nút ≥ 24×24px, nút của thanh ≥ 44 cao (2.5.8) | a11y-auditor |
| T02-A2 | 320px, tên sản phẩm và giá trị 40 ký tự (sửa DOM): trang không cuộn ngang, nút mua còn trọn (1.4.10); 1280×256 (zoom 400%): thanh cao ≤ 35% viewport; forced-colors: thấy viền thanh, mũi tên, ô đang xem | a11y-auditor |
| T02-R1 | Bộ R; 0 hard-code màu, cỡ; chỉ animate `transform`/`opacity`; `overlay-dialog` nơi khác không đổi | code-reviewer |

### Task.03a: hành vi cuộn và video
- **File:** `assets/scroll-row.js`, `assets/product-videos.js` (mới); `snippets/scroll-row.liquid`, `blocks/_product-videos.liquid` (chỉ thêm thẻ script `type="module"`, thuộc tính `data-*`).
- **Làm:** (1) `scroll-row`: mũi tên cuộn gần một khung; `IntersectionObserver` trên mục đầu/cuối đặt `aria-disabled` hai đầu; thấy đủ mọi mục thì ẩn cả hai. (2) `product-videos`: bấm hình i → đưa bản sao `<template>` i vào khung, `muted`, `play()`; trước/sau/ảnh nhỏ → gỡ video cũ, gắn video mới, ghi "Video i of n" vào `[data-video-status]`, `aria-current` ở ảnh nhỏ; hết danh sách thì quay vòng. `overlay:close` → gỡ video.
- **LƯU Ý:** (1) Dùng `aria-disabled`, không `disabled` (mất focus). (2) `prefers-reduced-motion`: không gọi `play()`, cuộn tức thì. (3) Gỡ video phải `pause()` và bỏ nguồn để ngừng tải. (4) `play()` bị từ chối: im lặng. (5) Không gắn phím mũi tên trong hộp thoại: trùng phím tua của video. (6) Mở, đóng, trả focus do `overlay-dialog.js` lo.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T03a-N1 | M `dialog`, Fd, QN, 1440: bấm hình 3 → nguồn đúng video 3, `muted`, đang chạy (`currentTime` tăng trong 5 s; máy thiếu codec: CHƯA KIỂM); Next ×3 → 4, 5, 1 (khi n = 5); Prev → 5; ảnh nhỏ 2 → 2; mỗi lúc đúng 1 `<video>`; đóng → 0. Q1: không nút trước/sau. 0 lỗi console | functional-qa |
| T03a-N2 | M `rows`, Fd, QN, 375: đầu hàng Prev `aria-disabled`; bấm Next tới cuối: Next `aria-disabled`, mục cuối thấy trọn. Fdgrid 1440: hàng video ẩn mũi tên, Style it with có. 2 block videos: độc lập. Thay HTML section: một lần bấm = một lần chuyển | functional-qa |
| T03a-P1 | M `network`, Fd, QN, cache tắt, cuộn hết trang rồi về đầu, CHƯA bấm: 0 request `.mp4`, `.m3u8`, `.mov`, `/videos/`. Bấm hình 1: chỉ request của video 1 | functional-qa |
| T03a-A1 | Bàn phím, Fd, 375 và 1440: Tab vào hình ngoài khung → hình cuộn vào, thấy trọn vòng focus (2.4.7); Enter mở; Tab tới được nút tạm dừng của video (2.2.2), trước/sau, ảnh nhỏ, X, không kẹt (2.1.2); đổi video: focus giữ nguyên nút, vùng status đổi đúng 1 lần (4.1.3); Esc và X trả focus về ĐÚNG hình đã bấm (2.4.3). Reduced motion: video đứng yên | a11y-auditor |
| T03a-R1 | Bộ R; `disconnectedCallback` gỡ hết listener, observer; có chốt `customElements.get`; không đọc layout khi cuộn; hai file độc lập | code-reviewer |

### Task.03b: hành vi thanh dính
- **File:** `assets/sticky-buy.js` (mới), `assets/main-product.js`, `snippets/sticky-buy.liquid` (chỉ thẻ script, `data-*`).
- **Làm:** (1) `main-product.js`: thêm `sticky` vào `REGIONS`, tùy chọn như `buy`. (2) `sticky-buy`: theo dõi vùng `buy` cùng section, đặt/gỡ `data-visible` khi vùng đã trôi HẾT lên trên mép dưới header dính. (3) Nút chọn: cuộn tới vùng `picker`, focus ô đang chọn. (4) Notify me: mở `<details>` chứa phần tử mang id đích, cuộn tới, focus ô email; không có `<details>` (vừa gửi xong) thì focus phần tử mang id đó.
- **LƯU Ý:** (1) Phím End nhảy qua vùng `buy` thì `isIntersecting` không đổi, observer im lặng. Đặt `rootMargin` đáy rất lớn để "còn ở dưới" cũng là giao; hết giao = đã qua. (2) Đổi biến thể thay thẻ `buy`, observer cũ hỏng. Nghe `product-form:variant-change` trên `[data-main-product]` rồi quan sát lại. (3) Loader chỉ đón sớm `picker` và `buy`; bấm Add trên thanh khi chưa chạm gì đi qua nhánh giữ `submit` (N3), không sửa loader. (4) Không đọc class `.notify-form__*`: dùng id đích, `closest('details')`, ô email theo `type`. (5) Hai section main-product cùng trang: mỗi lúc chỉ MỘT `sticky-buy` mang `data-visible` (thanh của vùng `buy` vừa cuộn qua gần nhất).

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T03b-N1 | M `bar`, Fd và Fdgrid, QN, 375/1440: mới tải ở đầu trang → ẩn; cuộn qua vùng `buy` → hiện; nhảy một bước tới cuối trang → hiện; cuộn về thấy lại ≥ 1px vùng `buy` dưới header → ẩn. Làm lại sau khi đổi Black/S → Red/S | functional-qa |
| T03b-N2 | M `barvariant`, Fd: Black/S → Red/S → Black/S → Red/M: chữ, giá, ảnh, nút của thanh bằng HTML mở thẳng `?variant=`; vùng sticky thiếu trong phản hồi: vùng khác vẫn đổi, 0 lỗi console | functional-qa |
| T03b-N3 | Fd, Black/S, trang mới tải, số lượng 2, việc ĐẦU TIÊN là bấm Add trên thanh: đúng 1 POST `/cart/add`, đúng id, số lượng 2, ngăn giỏ mở; đóng ngăn: focus về nút của thanh | functional-qa |
| T03b-N4 | M `barnotify`, Red/S, 375/1440: Notify me → `<details>` mở, ô email focus, nằm trọn trong viewport dưới header; 0 POST. `?contact_posted=true` ở Red/S: focus tới khung kết quả. Nút chọn → ô radio đang chọn có focus, thấy trọn | functional-qa |
| T03b-P1 | Fd so Fdoff, cache tắt, tải + 2 s, chưa tương tác: thêm đúng 1 file JS theme; ghi gzip | perf-auditor |
| T03b-A1 | M `focus`, Fd và Fdgrid, 375×667 và 1440×500: thanh ẩn thì Tab không vào thanh; thanh hiện thì Tab và Shift+Tab hết trang: mọi phần tử focus không bị thanh hay header che hết (2.4.11; ghi riêng ca bị che một phần), không kẹt (2.1.2); Tab giữa các nút trong thanh: `scrollY` đổi ≤ 1px | a11y-auditor |
| T03b-R1 | Bộ R; diff `main-product.js` chỉ thêm vùng `sticky` và chú thích; listener, observer được gỡ | code-reviewer |

### Task.06a: giảm tải LCP (người dùng "Làm cả 2" 2026-12-22)
File được phép sửa: `locales/en.default.schema.json` (liquid-builder), `snippets/product-card.liquid` chỉ vùng `{% stylesheet %}` và chú thích CSS ngay trên nó (css-builder).
Làm: (1) `product_videos.settings.heading.default` thành `See it in action @stylist`. (2) Trong `@media (hover: none)` có sẵn: `.product-card .product-card__image--secondary { display: none; }`, THAY luật `opacity: 0` của `.product-card__image--swatch.product-card__image--secondary` (luật mới bao trùm); sửa chú thích tương ứng.
LƯU Ý: ảnh `loading="lazy"` không có hộp thì trình duyệt không tải. Không đổi máy có chuột (`hover: hover`), vùng ảnh `zones`, hay ảnh chính.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T06a-N1 | Fd, cảm ứng 375 (`isMobile`+`hasTouch`), tải trang rồi cuộn hết hàng Style it with: số request ảnh `--secondary` của thẻ = 0, ảnh chính của cả 4 thẻ hiện. Chọn một màu ở thẻ có ô màu: ảnh đúng màu hiện, không có ô trống. Đếm trong `.product-style-with`; Không tính: ảnh gallery cùng sản phẩm (width=720) | functional-qa |
| T06a-N2 | Hồi quy có chuột, 1440, Fd và một trang collection: rê chuột vào thẻ thì ảnh thứ hai hiện (opacity 1 sau `settle`), rời ra thì về ảnh một; Tab vào thẻ như trước khi sửa | functional-qa |
| T06a-P1 | Fd, cảm ứng: không request `dmsans_i4` khi tiêu đề dùng mặc định. LCP theo T06-P1, đo xen kẽ với `qa-action-none`, ≥ 9 lượt mỗi bên: chênh trung vị ≤ 100 ms | perf-auditor |
| T06a-A1 | axe mọi mức, Fd 375 cảm ứng, vị trí nghỉ, hàng Style it with và một thẻ sau khi chọn màu: 0 vi phạm | a11y-auditor |
| T06a-R1 | Bộ R; diff chỉ gồm hai chỗ trên; không luật thừa còn lại; chú thích khớp luật; `theme check` 0 lỗi, `stylesheet-comments.cjs` 0 | code-reviewer |

### Task.06, 07: rà soát (không đổi file: không nhóm R)
| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T06-P1 | `lighthouse-store-cookie.mjs`, `BLOCK=theme`, mobile, trung vị 5: QN ở Fd, QN ở Fdgrid: Perf ≥ 91, A11y = 100, CLS ≤ 0,1; LCP tăng ≤ 100 ms so mốc 2.578 ms (T06 đợt c; ngưỡng nhiễu đề xuất). LCP > 2,5 s: ghi số, không chặn trước đợt refactor (CLAUDE §1) | perf-auditor |
| T06-N1 | Hồi quy, 0 lỗi console của theme: `main-product-variant-change.cjs`, `prd19c-support.cjs` (`select`, `notify`, `pickup`), `quick-view-t03b-func.cjs`; thêm giỏ từ một thẻ Style it with → đúng sản phẩm của thẻ. Chia 2 lượt | functional-qa |
| T07-A1 | axe mọi mức, Fd, 375/1440, vị trí nghỉ: thanh ẩn, thanh hiện (Black/S, Red/S), hộp thoại video mở: 0 vi phạm | a11y-auditor |
| T07-A2 | iPhone thật: thanh không bị vạch Home, thanh công cụ Safari che; video chạy trong hộp thoại; banner cookie, nút chat (nếu có). NVDA/VoiceOver: video, thanh. Theme editor: thêm, kéo, xóa 2 block; tắt thanh | người dùng |

## 3. Quyết định (lead DUYỆT toàn bộ đề xuất 2026-12-22, gồm hai file `scroll-row` ngoài kế hoạch §3)
**3.1 Hàng cuộn**

| Lựa chọn | Được | Mất | Hợp? |
|---|---|---|---|
| `carousel` + `carousel-slider` | không thêm file | làm cho 1 slide mỗi khung: thấy nhiều slide thì chỉ số nhảy, đọc sai; sửa là chạm slideshow, quick view | không |
| CSS thuần, không mũi tên | 0 JS | trái video; khó cuộn bằng chuột | không |
| **Cuộn CSS + `scroll-row`** | tắt JS vẫn cuộn; dùng chung 2 hàng, cả 19e | thêm 2 file NGOÀI kế hoạch §3 | có |

**3.2 Hộp thoại video.** `overlay-dialog`: được trả focus, khóa cuộn, Esc có sẵn; mất: thêm một điểm dừng Tab. `<dialog>` riêng: được markup gọn; mất: lặp lại các hành vi đó. **Đề xuất `overlay-dialog`.**

**3.3 Lúc hiện thanh.** `IntersectionObserver`: được chạy ở mọi trình duyệt; mất: một file JS nhỏ. CSS `animation-timeline: view()`: được 0 JS; mất: chưa có ở mọi trình duyệt. **Đề xuất observer.** Chỉ hiện khi đã cuộn QUA nút mua, không hiện khi nút còn ở dưới (video 0 s, 5 s): lead xác nhận cách hiểu AC-19d này.

**3.4 Chỗ đặt**

| Lựa chọn | Được | Mất | Hợp? |
|---|---|---|---|
| **Sát đáy, hết bề ngang, `fixed`** | đúng video; CLS 0 | banner cookie, nút chat của app có thể che thanh | có |
| Lớp trên cùng (`popover`) | không lo xếp lớp | che banner cookie: khách không trả lời được | không |

Vạch Home iPhone: `padding-bottom: max(…, env(safe-area-inset-bottom))`; chưa có `viewport-fit=cover` nên có thể bằng 0 (chưa chắc, T07-A2).

**3.5 Khác video:** câu hỏi 1. Mobile còn hàng: icon `cart` như header (video không cho thấy).
**3.6 Setting mới:** `show_sticky_bar` (kế hoạch §4), bật sẵn: cửa hàng cập nhật theme là thấy thanh; `heading` là nội dung từng block.
**3.7** Video tự chạy TẮT TIẾNG khi mở (như video tham khảo), hết danh sách thì quay vòng. Thẻ không có nút quick view.

## 4. Câu hỏi đã trả lời (người dùng "ok" 2026-12-22: theo mặc định cả ba)
1. Thanh dính desktop trong video có ô màu và ô số lượng. Mặc định: chữ "Rust Brown / M" như mobile thay ô màu; không có ô số lượng, dùng số đã chọn ở phần mua.
2. Cửa hàng có dùng nút chat (Shopify Inbox hoặc app) không? Mặc định: không chừa chỗ; nếu có, chỉnh vị trí trong app để không đè nút mua ở mobile.
3. Có cần gắn video vào sản phẩm thật nào không? Mặc định: chỉ sản phẩm thử.

## 5. Lịch sử
- 2026-12-23, lead (U1, T06-N1): "thêm giỏ từ một thẻ" hiểu là thêm ngay trên thẻ ở nơi thẻ có nút. Dưới 48em ô size ẩn theo thiết kế (`product-card-sizes.liquid:85`), khách chạm thẻ sang trang sản phẩm: ở 375 chỉ cần sang đúng trang. Nút "+" của thẻ một biến thể ở 375: hàng thử không có thẻ loại này, chưa kiểm trong đợt d.
- 2026-12-22, lead: thêm Task.06a sau khi tách nguyên nhân LCP; "T06 không đổi file" không còn đúng, nhánh `perf/…-t06`.
- 2026-12-22, T03a, 1 vòng sửa: `reveal` khi `ul` nhận focus (Firefox), hộp thoại mở trước khi module nạp, script trong phần tử gốc, `scroll-margin-top` cho mũi tên (header che vòng focus). `reveal` thêm ngoài mục "Làm" để đạt A1. Trần CSS 7.350 B min (đo khoảng 7.331).
- 2026-12-22, T02, 1 vòng sửa: axe `image-alt` ở ảnh dự phòng của `video_tag` (gốc: markup T01a); z-index thanh; tên một dòng. Tiêu đề hai hàng theo kiểu `.product-accordion__title` như video. Trần CSS chốt lại 7.300 B min (đo 7.294; ước tính 6.000): lead chấp nhận, T06 đo ảnh hưởng LCP.
- 2026-12-22, lead: T01b-N2 "thêm đúng 1 `sticky-buy`" đếm PHẦN TỬ CON CHÁU trong `.main-product__info` (thanh nằm trong khối buy-buttons), không phải con trực tiếp. T01b không merge riêng vào `dev`.
- 2026-12-22, lead: duyệt; QN đổi sang sản phẩm mới `qa-action`; mức LCP theo quyết định hai mức của người dùng.
- 2026-12-22: lập; đã tra shopify.dev (`.value.count`, `video_tag`, `files`).
