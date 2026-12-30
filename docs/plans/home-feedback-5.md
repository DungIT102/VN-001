# PRD-37 vòng 5: điều khiển slideshow theo setting, video bộ đồ nhanh hơn, hoãn JS trang chủ (ĐÃ CHỐT 2026-12-29)

## 0. Biên bản chốt
Lời người dùng 29-12: "Chốt B" (JS trang chủ) · "1. Slideshow điện thoại theo đúng setting nhưng vuốt thì đúng theo chiều của casuol__control. dọc thì vuốt dọc mà ngang thì vuốt ngang. 2. theo đề xuất. 3. Trên điện thoại và desktop tạm thời để khác nhau, có gì tôi góp ý sau nhé".

| Phần | Chốt | Mất đã chấp nhận | Loại |
|---|---|---|---|
| S. Slideshow | Dưới 48em, Right = cột dọc bên phải + vuốt DỌC; Bottom = hàng ngang + vuốt NGANG. Thay quyết định "Right hiện như Bottom" của vòng 4 | Vuốt để cuộn trang thì đi qua hết các slide trước; chữ hẹp hơn vì chừa cột | Right + vuốt ngang (lead đề xuất); giữ vòng 4 |
| V. Video bộ đồ | Khi phần này gần màn hình: tải trước hai file JS và phần ĐẦU của video; bỏ qua khi khách bật tiết kiệm dữ liệu | Khách lướt qua vẫn tốn một phần dữ liệu | Tải trọn video như trang tham khảo (9 MB) |
| P. JS trang chủ | Cách B: hoãn tới sau `load`, tải ngay khi khách chạm hoặc bấm phím lần đầu, giữ lượt bấm sớm; chỉ trang chủ. Không thấy lợi rõ trên theme review thì bỏ | Thêm đoạn JS nhỏ; mạng chậm thì lượt bấm đầu phải chờ | A: hoãn đơn giản |
| Màu dấu | GIỮ KHÁC NHAU: điện thoại có đĩa tối, dấu trắng đặc; desktop như cũ | Dấu desktop mờ trên ảnh sáng | — |

## 1. AC của block
- **S1** Cho slideshow từ 2 slide ở 320, 375, 767 px, khi đặt Right thì dấu và nút dừng là cột dọc bên phải, vuốt dọc đổi slide, vuốt ngang không đổi; khi đặt Bottom thì y như bản 1958d50a.
- **S2** Khi vuốt tiếp ở slide cuối (hoặc lên ở slide đầu) thì trang cuộn đi, không kẹt. Từ 48em: computed style không đổi.
- **S3** (a11y) 320 và 375 px, cao 600 và 812, chữ 100 và 200 %, bốn cỡ khung, slide ảnh và video: nút video, nút dừng, dấu và chữ không đè nhau; chữ không bị cắt; không cuộn ngang; dấu ≥ 3:1. `slide-video-controls.cjs` FAIL=0.
- **V1** 375 px, mạng 9 Mbps, trễ 80 ms: từ chạm tới khung hình video đầu tiên giảm rõ so với bản trước, hai khoảng đo tách hẳn; ghi cả hai số.
- **V2** Lúc tải trang: 0 request video, 0 request `look-view.js`, `video-player.js` của phần này; Perf, LCP không kém. Bật tiết kiệm dữ liệu: không tải trước. Dữ liệu tải trước mỗi video: ghi số.
- **P1** Trang chủ mobile trên theme review, đo xen kẽ bản trước và sau ≥ 5 lượt: LCP giảm, hai khoảng tách hẳn; A11y 100; CLS ≤ 0,1.
- **P2** Bấm "Add to cart" ở thẻ sản phẩm và ở bộ đồ, bấm xem nhanh, bấm ảnh bộ đồ, đổi tab, TRƯỚC khi file về: kết quả giống lúc file đã có, đúng một lần. File lỗi: form gửi thường, link đi tới sản phẩm.
- **P3** Theme editor: thêm, sửa, sắp xếp lại section thì JS của section đó chạy. Trang khác trang chủ: HTML thẻ script không đổi.

## 2. Dữ kiện và cách làm
### S (css-builder; liquid-builder cho một chuỗi locale)
File: `snippets/carousel.liquid`, `sections/slideshow.liquid`, `snippets/slide-frame.liquid`, `blocks/_slide-video.liquid`, `locales/en.default.schema.json` (`slideshow.settings.controls_position.info`).
- Bản vòng 3 của các luật này: `git show 99b8bd76^:snippets/carousel.liquid` (và ba file kia). Khôi phục HÀNH VI, không chép đè: các sửa a11y của vòng 4 (Task.05, 06 trong `docs/tasks/home-feedback-4.md`) phải còn.
- `carousel-slider.js:2` đọc trục từ `scroll-snap-type`, đọc lại ở mốc 48em: không cần sửa JS. next/prev vẫn ẩn dưới 48em.
- Track dọc cần chiều cao xác định nên không tự lớn theo chữ: phải giải bằng chiều cao sàn theo rem hoặc cách khác, đạt S3. Không đạt được thì HỎI LEAD, không nới S3.
- Vòng 3 đo ở 375 (Chromium, chạm giả lập): vuốt dọc đổi slide rồi trang cuộn tiếp.
- `carousel` là file dùng chung; chỉ `slideshow` dùng `end` (`fixture qa-carousel` cũng có).

### V (js-builder)
File: `assets/shoppable-gallery.js`, `assets/look-view.js`; `blocks/_gallery-image.liquid` chỉ khi cần.
- Hiện nay chạm → `import(look-view.js)` (`shoppable-gallery.js:66`) → `showLook` chép `<template>` → `loadVideoPlayer` → `import(video-player.js)` → video `preload="none"`.
- Hướng: `IntersectionObserver` khi còn cách khoảng một màn hình; tải hai file JS; chuẩn bị sẵn phần tử `<video>` của bộ gần nhất, rồi DÙNG LẠI chính phần tử đó khi mở (không dựa vào cache HTTP của trình duyệt). Không tải khi `navigator.connection?.saveData`. iOS có thể không tải trước: ghi CHƯA KIỂM.
- **Mốc trước khi sửa (29-12 6:3x, theme dev, Chromium 412 px, 9 Mbps, trễ 80 ms, MỘT lượt mỗi ca):** chạm → chạy: bộ 2 1.322 ms, bộ 4 799 ms; khi video đã được tải sẵn: 335 và 305 ms. `video-player.js` không thấy trong lượt đo vì trang chủ đã nạp nó ở section Video. Cần ≥ 5 lượt mỗi ca khi nghiệm thu V1. Script: `tools/qa/look-video-start.cjs` (thêm `warm` để thử cận dưới).
- Bộ 2 dùng bản 7,2 Mbps, 13,3 MB; bộ 4 dùng bản 1,6 Mbps, 37,6 MB (cạnh ngắn ≤ 720 nên được `video-source` chọn). Tra danh sách bản của file trước; nếu có bản nhẹ hơn dùng được thì báo lead, `snippets/video-source.liquid` là file dùng chung nên chưa được sửa ở lượt này.

### P (liquid-builder, js-builder)
File: `layout/theme.liquid`, thẻ script ở `snippets/product-card.liquid:583`, `snippets/scroll-row.liquid:43`, `snippets/localization-form.liquid:208`, `sections/collection-tabs.liquid:168`, `sections/outfits.liquid:111-116`, `sections/shoppable-gallery.liquid:120`, `sections/video.liquid:175`, `sections/site-footer.liquid:158`, `sections/newsletter-popup.liquid:99`; một asset hoặc đoạn inline mới cho phần nạp.
- Chỉ khi `template.name == 'index'` và section không nằm ở hai vị trí đầu. Thẻ vẫn giữ `src` (đổi `type` để trình duyệt không tự chạy): `cart-drawer-empty.js:21` đọc `script[src]` của section nó tải về, `template.name` lúc đó cũng là `index`.
- Phần nạp: chạy một lần sau `load`, hoặc ở `pointerdown`/`keydown`/`touchstart` đầu tiên; giữ thứ tự module và defer; `shopify:section:load` nạp thẻ mới. Bắt `submit` và `click` sớm rồi phát lại sau khi file về; lỗi hoặc quá giờ thì để trình duyệt làm việc gốc.
- Số đo và vì sao phải hoãn cả `product-card.js`: `docs/plans/perf-mobile-home.md`, "Kết quả đợt 3, 4".

### Đính chính sau khi lập task (lead duyệt 29-12)
`section.index` đếm riêng từng nhóm, là `nil` trong editor: điều kiện hoãn theo `docs/tasks/home-feedback-5.md` 5.1, editor giữ thẻ gốc nên không cần `shopify:section:load`. P thêm hai file mới: `snippets/late-script.liquid`, `assets/late-scripts.js`. V2 không tính thẻ `video-player.js` của section Video. Bộ đồ không có nút "thêm một món". Mặc định của ba câu hỏi mở được duyệt, trừ theme thứ hai: chờ người dùng.

## 3. Trang thử, phạm vi ảnh hưởng
Trang chủ; `index.qa-slideshow`, `-video`, `-controls-all`; `index.qa-announcement-bar`, `collection.qa-quick-view`, `product.qa-main-product` (carousel không đổi); `index.qa-home-h1c`, `index.qa-home-h3-gallery` (video); `cart.qa-main-cart`, `index.qa-home-h2-tabs` (thẻ sản phẩm). CHỜ NGƯỜI: iPhone thật, NVDA/VoiceOver.

## 4. Module và trách nhiệm
| Module | Một việc | Ai gọi |
|---|---|---|
| CSS `carousel--controls-end` | trục và vị trí theo setting | slideshow |
| `shoppable-gallery.js` | lưới bộ đồ, tải trước khi gần màn hình | section |
| `look-view.js` | cửa sổ, dùng phần tử đã chuẩn bị | `shoppable-gallery.js` |
| phần nạp JS trễ | lúc nào chạy file, giữ lượt bấm sớm | layout, chỉ trang chủ |

## 5. Thứ tự
S, V, P không trùng file nên viết song song ở thư mục nháp; ghép và thử cửa hàng lần lượt S → V → P (P đo riêng để biết lợi thật).
