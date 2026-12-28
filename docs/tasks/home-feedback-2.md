# PRD-37 vòng 2: năm góp ý của người dùng trên bản review (id `home-feedback-2`)

> Người dùng gửi 2026-12-28 19:2x, là chỉ định rõ nên không trình lại phương án; chi tiết lead tự chọn ghi ở mục 0.2, dễ đổi lại.
> Hình mẫu: `C:/Users/Le Dung/Desktop/test-iphone 8 plus themes/` (`New In __Dot thiếu.png`, `complete the outfit__ Thiếu.png`, `video__button chưa hover.png`, `video__button khi hover.png`, `Shop our favorite looks__Đang bị thiếu.png`). Khung hình video: `tools/qa/.state/video10/` (`d-shop-01.jpg`, `z-shop-01.jpg`, `d-outfit-01.jpg`, `d-video-01.jpg`, `z-styled-01.jpg`), `tools/qa/.state/video10b/new-01.jpg`, `new-02.jpg`. Ảnh bản hiện tại: `<scratchpad>/live/fb-before-*.png`.
> Kế hoạch gốc: `docs/plans/home-upgrade-10.md`. Nháp: `C:/Users/Le Dung/Desktop/VN-003-home10` (các file dưới đây đã đồng bộ với `dev` faab8ca4).

## 0. Chung
### 0.1 Lời người dùng (nguyên văn)
1. "Mục New In thay dòng chữ View ALl ở dưới thành như dot sản phẩm hiệu ứng chuyển như video và hình minh họa"
2. "Shop the bags thì bỏ thanh scroll ẩn đi như trong video chứ. Hình ảnh bên cạnh thì cao full khối đó chứ còn text thì nằm trên hình như video chứ."
3. "Complete the outfit thì ảnh nền của các sản phầm phải đồng nhất như trong video chứ hay như hình trong thư mục. Ngoài ra bỏ border của nút select size sản phẩm khi hover chuột vào hiện icon kính núp để view sản phẩn nhanh"
4. "Video khi chuột chưa hover thì style khác, khi hover style khác. Sau khi bấm thì nút ẩn mất chỉ hiện khi bấm pause"
5. "Shop our favorite looks: Chỉ cho bộ sưu tập có từ 2 sản phẩm lên nhé. Bản xem nhanh chỉ có button Add to cart thôi nhé bỏ luôn view details đi nhé. 2 button di chuyển giữa các set đồ thì tăng khoảng cách giữa 2 button lên một chút nhé."

### 0.2 Quyết định của lead
| Mục | Quyết định | Mất |
|---|---|---|
| 1 | Một dấu cho mỗi vị trí thẻ (số thẻ − số thẻ thấy trọn + 1, đúng như video: 8 thẻ, thấy 4 → 5 dấu); vạch dài là vị trí hiện tại. `show_view_all` GIỮ `id`, đổi default thành `false`: ai đã lưu `true` vẫn có link | Không còn link tới bộ sưu tập ở dưới hàng, trừ khi bật lại |
| 2 | Khung vẫn cao tối đa bằng màn hình trừ header để thấy trọn ảnh; chữ nằm đáy ảnh trên lớp mờ tối dần (video không có lớp này, thêm để chữ đủ tương phản trên ảnh bất kỳ) | Không còn thanh cuộn báo hiệu còn hàng; thẻ bị cắt ở mép dưới là dấu hiệu |
| 3 | Setting màu `product_background` của section `outfits`, để trống thì dùng nền phụ của scheme như cũ; bản demo đặt `#f0f0f0` (màu nền ảnh sản phẩm) | Thêm một setting; merchant phải chọn màu khớp ảnh của mình |
| 4 | Setting màu `play_hover_color`, mặc định `#ff0000` như hình; icon luôn trắng. Chế độ tự phát (`auto`): nút dừng vẫn hiện khi rê chuột và trên màn cảm ứng (WCAG 2.2.2), chế độ bấm thì ẩn hẳn khi đang phát | Khách phải bấm vào hình để dừng, không có nút nhắc |
| 5 | Bộ có đúng 1 sản phẩm: link thẳng tới sản phẩm, không nhãn đếm, không cửa sổ, không tính trong nút lên/xuống. Cửa sổ xem bộ bỏ số lượng, "Buy it now", "View details". Quick view thường ở nơi khác KHÔNG đổi | Từ cửa sổ không còn đường tới trang sản phẩm |

### 0.3 AC chung (mọi task)
| Mã | Tiêu chuẩn | Cách kiểm |
|---|---|---|
| R1 | `shopify theme check --path <nháp>` 0 lỗi; `validate_theme` file đã sửa sạch; `node --check` | lệnh |
| R2 | Không đổi `id` setting, không bỏ giá trị cũ; file dùng chung (`scroll-row`) không tham số mới thì ra HTML và CSS tính được y như trước | diff HTML, đo |
| A1 | Mọi nút ≥ 24×24, focus thấy rõ, tên truy cập đúng; forced-colors còn thấy; 320 px và chữ 200 % không cuộn ngang, không mất chữ | script, code |
| A2 | `prefers-reduced-motion`: không chuyển động mới | script |

## Task.01: markup, schema, locale (liquid-builder)
File: `locales/en.default.json`, `locales/en.default.schema.json`, `snippets/scroll-row.liquid`, `sections/collection-tabs.liquid`, `snippets/outfit-set.liquid`, `sections/outfits.liquid`, `sections/video.liquid`, `sections/shoppable-gallery.liquid`, `blocks/_gallery-image.liquid`. Chỉ markup, schema, locale; CSS và JS để Task.02, 03.

| Mã | Tiêu chuẩn |
|---|---|
| T01-N1 | `scroll-row` thêm tham số `dots` (mặc định không): in khung chứa dấu, rỗng, ẩn khi không JS, nằm sau danh sách; nhãn từng nút dấu lấy từ khóa locale có chỗ thay số (JS điền), tên nhóm có nhãn. Không truyền `dots` thì HTML không đổi một ký tự |
| T01-N2 | `collection-tabs` truyền `dots` ở cả hàng thật và hàng trong `<template>`; default `show_view_all` thành `false` |
| T01-N3 | `outfit-set`: link kính lúp trên ảnh, `data-quick-view`, href tới sản phẩm, tên truy cập có tên sản phẩm (khóa quick view có sẵn của `product-card`), chỉ in khi trang có khung quick view; ô chọn có phần tử mũi tên để bỏ khung gốc của trình duyệt |
| T01-N4 | `outfits` in `quick-view-dialog` MỘT lần mỗi trang dù có nhiều section outfits hoặc ngăn giỏ rỗng cũng nạp một khung (`sections/cart-drawer-empty.liquid:58`): không trùng `id`. Nêu cách làm; không chắc thì HỎI LEAD |
| T01-N5 | `outfits` setting `product_background` (color, không default), in thành biến CSS chỉ khi có giá trị; `video` setting `play_hover_color` (color, default `#ff0000`), in biến chỉ khi khác default |
| T01-N6 | `_gallery-image`: 1 sản phẩm → link thường, không `data-look-open`, không nhãn đếm, không `<template>`; tên link nêu tên sản phẩm; video khi rê chuột vẫn chạy. Từ 2 sản phẩm như cũ. Nút lên/xuống dùng mũi tên như hình nếu bộ icon có, không thì giữ chevron |

## Task.02: CSS (css-builder)
File: vùng `{% stylesheet %}` của `snippets/scroll-row.liquid`, `sections/collection-tabs.liquid`, `sections/shop-the-image.liquid`, `snippets/outfit-set.liquid`, `sections/video.liquid`, `sections/shoppable-gallery.liquid`.

| Mã | Tiêu chuẩn |
|---|---|
| T02-N1 | Dấu: chấm nhỏ, dấu hiện tại là vạch dài (theo hình `New In __Dot thiếu.png`), đổi chỗ bằng chuyển động mượt chỉ dùng `transform`/`opacity`; hộp bấm ≥ 24×24; 12 dấu vẫn vừa ở 320 px; chừa sẵn chỗ nên CLS 0; tương phản dấu ≥ 3:1 |
| T02-N2 | `shop-the-image`: không thấy thanh cuộn ở khung sản phẩm (≥ 48em) và hàng vuốt (< 48em), vẫn cuộn bằng chuột, chạm, phím; ảnh cao đúng bằng khung sản phẩm (± 1 px) ở 1440×900, 1024×768; chữ và link nằm trong ảnh, ở đáy, tương phản ≥ 4,5:1 trên ảnh trắng tinh; vòng focus của link không bị cắt; không có ảnh thì chữ như cũ; ảnh hai bên trái, phải đều đúng |
| T02-N3 | `outfit-set`: nền khung, nền ảnh nhỏ cùng một màu từ biến của `product_background`; với `#f0f0f0` không thấy mép ảnh; ô chọn không viền, có mũi tên, cao ≥ 44, vẫn có vòng focus, chữ dài không đè mũi tên; kính lúp ở góc phải dưới ảnh, ẩn, hiện khi rê chuột vào khung hoặc khi có focus, luôn hiện trên màn cảm ứng; đổi sản phẩm CLS 0 |
| T02-N4 | `video`: chưa rê: đĩa tối mờ khoảng 56 px, tam giác trắng; rê chuột vào khung: đĩa đổi màu `play_hover_color`; icon ≥ 3:1 so với đĩa trên ảnh trắng tinh. Chế độ bấm: đang phát thì ẩn cả khi rê chuột, dừng thì hiện lại; focus bàn phím luôn thấy. Chế độ tự phát như mục 0.2 |
| T02-N5 | Hai nút lên/xuống cách nhau 16 px (đang 4 px), không đè nút đóng ở 320×568 và chữ 200 % |

## Task.03: JavaScript (js-builder)
File: `assets/scroll-row.js`, `assets/collection-tabs.js` (nếu cần), `assets/look-view.js`, `assets/outfit-set.js` (nếu cần).

| Mã | Tiêu chuẩn |
|---|---|
| T03-N1 | Dấu dựng theo số vị trí thật, dựng lại khi đổi bề rộng hoặc đổi tab; bấm dấu thì hàng lướt tới đúng thẻ; cuộn, kéo, vuốt, mũi tên đều cập nhật dấu, không đọc layout trong lúc cuộn liên tục; 1 vị trí thì ẩn dấu, vẫn giữ chỗ; RTL đúng; `aria-current` ở dấu hiện tại; dựng lại không làm mất focus. Hàng không có `dots`: không thêm việc |
| T03-N2 | `look-view`: bỏ khỏi cửa sổ phần số lượng, "Buy it now", "View details" TRƯỚC khi gắn vào trang, mỗi lần đổi biến thể cũng vậy; thêm giỏ vẫn gửi số lượng 1, đúng biến thể; danh sách bộ chỉ gồm bộ có `<template>` (bộ 1 sản phẩm không làm hỏng nút lên/xuống, số "x of y" đúng) |
| T03-N3 | Kính lúp mở quick view, Esc đóng, focus về kính lúp; thêm giỏ từ đó được |

## Task.04: demo và kiểm (lead)
- `templates/index.json`: bộ 3 thêm `mule-high-heel-sandals`, `cracked-shoulder-bag` (thành 3 sản phẩm); `review_outfits.settings.product_background` = `#f0f0f0`.
- Code-reviewer rà; thử trên cửa hàng 1440 và 375, ba trình duyệt; axe trang chủ và ba cửa sổ; CLS; tải lên theme review; Lighthouse.

## Lịch sử
- 2026-12-28 19:4x: lead viết từ góp ý, năm hình mới và khung hình video.
- Task.01 (liquid-builder): N1–N3, N5, N6, R1, R2 ĐẠT (tĩnh; `validate_theme` 9/9, theme check 0 lỗi); N4 CHƯA KIỂM tới khi có Task.03: khung quick view nằm trong `<template data-quick-view-template>` của `outfits`, `outfit-set.js` gắn vào trang khi chưa có. Khóa locale mới ở storefront: `scroll_row.positions`.
- Lead quyết: kính lúp ẩn dưới 48em như thẻ sản phẩm (quick view không mở ở đó); biểu tượng theo setting `card_quick_view_icon` . Người dùng "Có, đổi sang kính lúp trơn nhé" (20:0x): `config/settings_data.json` `expand` → `magnifier`, đúng một dòng, trên máy và theme review; sao lưu `review-backup/settings_data.before-icon.json`.
- Task.02 (luồng `v2-css`) và Task.03 (`v2-js`) giao song song.
- Task.02 (css-builder tự đo, trang tĩnh, ba trình duyệt): N1–N5, C1–C4, R1, R2, A1, A2 ĐẠT; CHƯA KIỂM: `validate_theme`, CLS khi đổi sản phẩm ở `outfit-set` bằng JS thật, kiểu tiêu đề thật ở `shop-the-image`. CSS 6 file 4.276 → 5.053 B gzip. Đang rà độc lập (luồng `v2-ra-css`).
- Lead xem ảnh: lớp tối ở `shop-the-image` đặc 0,7 (8,45:1 trên ảnh trắng), nặng hơn cần thiết. Việc sửa sau lượt rà: làm nhạt và chuyển mềm hơn, vẫn ≥ 4,5:1 trên ảnh trắng tinh (0,55 → khoảng 4,8:1).
- Lead so hình mẫu, thêm vào cùng lượt chỉnh CSS: (a) kính lúp ở `outfit-set` nằm sát góc phải KHUNG (cách mép khoảng 27 px, ngang đáy ảnh), không nền trắng khi khung một màu; bản đang làm nằm ở góc ảnh, có ô trắng. Bỏ nền thì icon vẫn phải ≥ 3:1 trên `product_background` bất kỳ, không bảo đảm được thì giữ nền. (b) chữ trên ảnh `shop-the-image`: mẫu là chữ hoa, không gạch chân; soi trên cửa hàng trước vì trang tĩnh thiếu preset chữ.
- Trong video, ảnh `shop-the-image` cao hơn một màn hình; bản này giữ trần một màn hình (mục 0.2). Nói rõ với người dùng khi gửi link.
- Task.03 (js-builder tự đo, trang tĩnh, ba trình duyệt): N1–N3, J1–J5, R1 (`validate_theme` 3/3), A1, A2 phần JS ĐẠT; +837 B gzip ba file. Khung quick view gắn trong `connectedCallback` của `outfit-set`, không ở cấp module; cửa sổ xem bộ dùng ô ẩn `quantity=1`. CHƯA KIỂM trên cửa hàng: đổi tab, vuốt 375, thêm giỏ và đổi biến thể thật, kính lúp + ngăn giỏ rỗng, theme editor. Đang rà độc lập (luồng `v2-ra-js`).
- Rà markup + CSS (code-reviewer, chỉ đọc): FAIL, P0=0 P1=2 P2=5; `validate_theme` 10/10, theme check 0 lỗi. Lead quyết, sửa vòng 1:
  - F1 (P1-1): `outfits` có `product_background` thì Liquid chọn màu chữ trắng hoặc gần đen, màu nào tương phản cao hơn với nền đó (`color_contrast`), in thành biến; chữ, giá, ô chọn, mũi tên, kính lúp trong khung đọc biến này. Để trống: màu scheme như cũ.
  - F2 (P1-2): `shop-the-image` bọc chữ trong `.s-shop-the-image__caption` (không in khi rỗng), CSS không nhắm class của `media-caption` nữa.
  - F3 (P2-1, P2-2): `video` luôn in biến màu hover; icon khi hover là trắng, tự đổi sang gần đen khi trắng < 3:1 trên màu đã chọn. CSS không còn `#ff0000`.
  - F4 (P2-5): icon nút lên/xuống nhận class riêng qua tham số `class`.
  - F5: kính lúp ra góc phải khung, bỏ ô nền, dùng màu của F1; vì vậy `card_quick_view_color_scheme` không áp cho chỗ này.
  - F6: lớp tối ở `shop-the-image` nhạt và mềm hơn, ≥ 4,5:1 trên ảnh trắng tinh.
  - Chấp nhận: P2-3 (hàng vuốt < 48em không kéo được bằng chuột; vẫn chạm, trackpad, Shift+lăn, Tab), P2-4 (ảnh cao bằng khung chỉ áp cho dạng lưới).
- Rà JS (code-reviewer, chỉ đọc, không chạy script): PASS, P0=0 P1=0 P2=2. Sửa cả hai: F7 thêm `data-quick-view-details` ở `sections/quick-view.liquid` (lead mở thêm file này, chỉ một thuộc tính) để `look-view.js` không chọn theo class của file khác; F8 chú thích đầu `outfit-set.js`. Ca phải thử trên cửa hàng: đổi tab New in, vuốt 375, thêm giỏ và đổi biến thể trong cửa sổ bộ, biến thể hết hàng, kính lúp (chuột, phím, Esc, thêm giỏ), ngăn giỏ rỗng theo cả hai thứ tự (đúng một `#quick-view-dialog`), theme editor thêm/nạp lại `outfits`.
- Sửa vòng 1, phần Liquid (liquid-builder tự đo): F1–F5, R1 ĐẠT tĩnh; `validate_theme` hợp lệ cả 5 file và locale. Chữ tối dùng `#000000` (với `#121212`, nền xám giữa chỉ còn khoảng 4,3:1). CHƯA KIỂM: giá trị `color_contrast` thật trên cửa hàng. Phần CSS F1–F6 giao luồng `v2-sua-css`.
- F7, F8 (js-builder tự đo): ĐẠT, `validate_theme` 3/3; ca đối chứng bỏ thuộc tính thì FAIL đúng. Có lượt Chromium không thấy dấu sau 300 ms; lead đang chạy lặp 10 lần với script chờ dấu xuất hiện (`scratchpad/v2js/t-wait.cjs`) để phân biệt script chờ ngắn hay lỗi thật.
- Sửa vòng 1, phần CSS (css-builder tự đo, ba trình duyệt, bốn cỡ): F1–F6, R2 ĐẠT; chữ trên ảnh trắng thấp nhất 4,88:1; kính lúp 44×44, icon cách mép khung 26 px, có quầng mềm cùng màu khung để vẫn rõ khi lấn lên ảnh. CSS 6 file 5.187 B gzip. Lead đã xem ảnh, khớp hình mẫu. Đang rà lại (luồng `v2-ra-lai`), kèm câu hỏi kiểu chữ hoa, không gạch chân ở `shop-the-image`.
- Rà lại (code-reviewer, chỉ đọc): FAIL, P0=0 P1=1 P2=0; `validate_theme` 8/8, theme check 0 lỗi; P1-2 đã hết. Lead chốt sửa vòng 2 (luồng `v2-sua-2`):
  - F9 (P1-A): nền khung bộ đồ in màu đặc đã trộn, vì màu có alpha chồng hai lớp ở ô chọn làm chữ còn khoảng 2:1. Mất: nền trong suốt không nhìn xuyên xuống scheme.
  - F10: chữ trên ảnh `shop-the-image` viết hoa, không gạch chân lúc nghỉ, gạch chân lại khi rê chuột hoặc focus, đúng video mẫu. Mất: chữ hoa ở đây không theo `type_heading_uppercase`; màn cảm ứng không có gạch chân.
- Ca dấu chập chờn: do script. 8 lượt đầu có log đều 48/48; dấu hiện sau 975 ms ở lượt trình duyệt mở nguội, 26–105 ms ở các lượt sau, script cũ chỉ chờ 300 ms.
- F9, F10 (css-builder tự đo, ba trình duyệt): ĐẠT tĩnh; giá trị `color_mix` với màu có alpha CHƯA KIỂM trên cửa hàng.
- 20:12 GHÉP 14 file từ nháp vào thư mục chính (bản chính không file nào đang sửa dở); `theme check` 0 lỗi, `validate_theme` 6/6. Demo trong `templates/index.json`: `product_background` `#f0f0f0`, `look_3` thành 3 sản phẩm; sao lưu `review-backup/index.before-feedback-2.json`.
- Lead thử trên theme dev bằng `tools/qa/home-feedback-2.cjs` (dữ liệu, thêm giỏ thật): FAIL=0 ở Chromium 1440 và 375, Firefox 1440, WebKit 1440 và 375. Hai ca trượt lần đầu là do chuột nằm trên phần đang đo, đã sửa script. CHƯA KIỂM: video trên WebKit (bản Windows không phát), biến thể hết hàng, giỏ rỗng mở trước kính lúp, theme editor. Lead đã xem ảnh 1440, khớp hình mẫu. Đang kiểm a11y độc lập (luồng `v2-a11y`).
- A11y (a11y-auditor, theme dev, Chromium 1440/375 + bàn phím Firefox): PASS, P0=0 P1=0 P2=3; axe 0 vi phạm ở trang chủ và các cửa sổ; chữ trên ảnh thật ≥ 6,80:1; 320×256 và chữ 200 % không cuộn ngang. Bằng chứng `scratchpad/aa-v2/`. Nợ P2: (1) cửa sổ xem bộ ở 320×256, nút đóng đè nút lên 7 px; (2) chữ 200 %: tên trên thẻ sản phẩm bị cắt theo giới hạn dòng (`product-card.liquid:932`, có từ trước); (3) Firefox: khung cuộn Shop the bags là điểm Tab không tên. CHỜ NGƯỜI: NVDA/VoiceOver, vuốt trên máy thật.
- 20:38 TẢI LÊN theme review 193390805288 (unpublished) 15 file; trước đó kéo về, không ai chỉnh; sau đó kéo về, khớp toàn bộ. Bản trước ở `scratchpad/rv-before`.
- Lead thử lại trên theme review: 1440 FAIL=0; 375 đạt ba ca đầu của New in rồi DỪNG ở ca đổi tab (sau 3 giây chưa có hàng), lượt chạy lại bị 429. Theme dev cùng code thì 375 đạt. 20:59 lặp lại đúng chỗ đó; 21:00 lại 429 ngay lần mở đầu. Theme dev: đổi tab xong sau 0,9 s. Theo `collection-tabs.js`, không còn hàng nào hiện nghĩa là yêu cầu `section_id=collection-tab-cards` thất bại và khách thấy thông báo kèm link; cùng yêu cầu chạy được ở 1440 trên theme review. Nghi do 429, CHƯA chứng minh: chạy `scratchpad/live/tab.cjs 375` khi hết chặn (in mã trả về). **ĐÓNG 21:24: ĐẠT** (200, 8 thẻ sau 321 ms, 1 lượt).
- `v3-docs-b` xong: `collection-tabs`, `video`, `shop-the-image`, `quick-view`, `outfits`, D1–D4 ĐẠT. Mục 0.2 ghi "icon luôn trắng" đã được F3 thay: đổi sang gần đen khi trắng < 3:1.
- Nợ P2: cửa sổ xem bộ ở 568×320 với chữ 200 %, nút lên đè nút đóng (ngoài ngưỡng 320×568 của N5; builder suy từ CSS cũ là đã có từ trước, chưa đo).
