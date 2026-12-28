# PRD-37: nâng cấp 10 phần theo video (id `home-upgrade-10`)

Nguồn: `Desktop/test-iphone 8 plus themes/Cập nhật lại 10 phần của trang home__desktop.mp4` (208 s) và `…__mobiles.mp4` (150 s). Tờ khung hình lead đã tách: `tools/qa/.state/video10/` (`d-*` desktop, `m-*` mobile, `z-*` phóng to); tách thêm bằng `tools/qa/video-sheet.cjs`. Lấy TÍNH NĂNG và bố cục; chữ, màu, khoảng cách theo token của theme. File này thay luôn spec.

## 0. Biên bản chốt
- 2026-12-28, người dùng gửi 10 mục kèm hai video và lệnh: "Thực hiện làm trước và hoàn thiện các công việc này để có bản demo cho sếp review trước". Lead coi mục tiêu là đã chốt; mặc định ở mục 2 do lead chọn, dễ đổi lại, báo người dùng cùng lượt.
- **Đổi quyết định cũ:** (a) slideshow dọc trước đây cố ý không cuộn (`snippets/carousel.liquid`, luật `.carousel--controls-end:defined .carousel__track { overflow: hidden }`), nay cuộn được; (b) ô tìm nước chỉ hiện từ 8 lựa chọn (`search_threshold`), nay luôn hiện như video; (c) section `video` bỏ bộ điều khiển gốc sau khi phát; (d) ngăn tìm kiếm bên phải thành bảng thả từ trên xuống.
- 2026-12-28, người dùng xác nhận cả ba điểm: không có mục 8; "logo và số lượng sản phẩm" là icon móc áo kèm số sản phẩm (4, 3, 1, 2); hover vào slideshow là DỪNG tự chạy.

## 1. Yêu cầu của người dùng (giữ sát lời)
**Chung:** mobile ẩn một số nút next/prev, thay bằng vuốt. Dùng luôn logo và số lượng sản phẩm như video.
1. Ô chọn ngôn ngữ/quốc gia: bỏ chữ "Country/region", thiết kế lại như video.
2. Ô tìm kiếm: tính năng tương tự video.
3. Slideshow: ngoài nút bấm còn cuộn bằng chuột; hover thì "dùng auto chuyển động" (lead hiểu: DỪNG tự chạy; hiện đã vậy); cuộn thì lướt giữa các slide, tới slide cuối thì cuộn xuống phần tiếp theo.
4. New in: ngoài nút, giữ chuột trái kéo được sang hai bên.
5. Shop the bags: một bên ảnh, một bên sản phẩm; sản phẩm cuộn trong khung cao bằng ảnh bên cạnh, cuộn hết mới cuộn tiếp trang.
6. Complete the outfit: như "Just dropped outfit"; đổi sản phẩm không được nhảy layout.
7. Video: bỏ hết bộ điều khiển, chỉ MỘT nút play/pause ở giữa; setting bật/tắt tự phát.
9. Shop by category: giữ chuột trái kéo được, ngoài hai nút.
10. Shop our favorite looks: như "Styled on you": theo bộ, có cả video; bấm vào thì xem nhanh cả bộ.

## 2. Quan sát từ video và giải pháp
| Mục | Trong video | Giải pháp | File |
|---|---|---|---|
| 1 | Bảng nhỏ thả dưới nút cờ + tiền tệ: ô Search trên cùng, danh sách cờ, tên nước, mã tiền bên phải; nước đang chọn nền xám; không tiêu đề | Tiêu đề hộp thoại và tiêu đề nhóm nước ẩn bằng mắt, trình đọc màn hình vẫn đọc; ô tìm luôn hiện khi có từ 2 lựa chọn; mục đang chọn có nền. Có cả ngôn ngữ thì nhóm ngôn ngữ giữ tiêu đề "Language". Dưới 48em vẫn là ngăn kéo | `snippets/localization-form.liquid`, `assets/localization-search.js` |
| 2 | Bảng trắng thả từ trên, ngang cả trang, nền sau tối đi. Hàng đầu: kính lúp, ô nhập, "Clear" (khi có chữ), nút đóng tròn. Dưới: cột trái "Suggestions" (phần khớp được tô), bên phải tab Products / Collections, lưới 3 cột cuộn trong khung, nút "View all search results" luôn thấy ở đáy khung; Collections là thẻ ảnh. Mobile: gợi ý nằm một hàng, lưới 1 cột | Biến thể mới `drawer-top` của `overlay-dialog`; gợi ý từ khóa lấy từ `predictive_search.resources.queries` (`resources[type]` thêm `query`), phần khớp tô bằng màu của scheme; giữ tab Pages, popular searches và sản phẩm gợi ý khi ô trống (dữ liệu merchant). KHÔNG làm mờ nền (nặng trên điện thoại, đã quyết 2026-12-23) | `snippets/overlay-dialog.liquid` (dùng chung), `sections/search-drawer.liquid`, `sections/predictive-search.liquid`, `snippets/search-result-card.liquid`, `assets/search-drawer-results.js` |
| 3 | Slide dọc; một nấc cuộn sang một slide; slide cuối thì trang cuộn tiếp, cuộn ngược lên thì về lại từng slide; mobile vuốt dọc tương tự | Thử NỀN TẢNG trước: track `overflow-y: auto`, `overscroll-behavior-y: auto`, `scroll-snap-stop: always`, ẩn thanh cuộn. Chỉ khi một nấc chuột bị snap kéo về mới thêm JS (`wheel` không passive CHỈ trên slideshow dọc; ở slide đầu/cuối không `preventDefault`). Chỉ áp khi có từ hai slide | `snippets/carousel.liquid` (dùng chung), `assets/carousel-slider.js`, `sections/slideshow.liquid` |
| 4, 9 | Con trỏ kéo hàng thẻ, thả ra dừng ở mép thẻ; mũi tên hai bên; mobile không mũi tên | `scroll-row.js`: kéo bằng chuột (`pointerType === 'mouse'`, nút trái), quá 5 px mới tính là kéo và chặn đúng cú click ngay sau đó; không chặn chuột phải; tắt snap khi kéo. Cảm ứng dùng cuộn sẵn có của trình duyệt. Mũi tên ẩn dưới 48em trên màn cảm ứng. Tác dụng cho mọi hàng `scroll-row` | `snippets/scroll-row.liquid`, `assets/scroll-row.js` |
| 5 | Desktop: 2 cột sản phẩm cạnh ảnh cao; sản phẩm lướt trong khi ảnh giữ chỗ. Mobile: ảnh trên, một thẻ lớn vuốt ngang | Chỉ CSS. Từ 48em: khung sản phẩm cao đúng bằng ảnh, `overflow-y: auto`, `overscroll-behavior-y: auto` (hết thì trang cuộn tiếp), không snap; ảnh cao tối đa `100svh` trừ header. Dưới 48em: lưới thành hàng vuốt ngang, 1 thẻ và một phần thẻ sau. Bỏ `--follow`. Khung cuộn không cắt vòng focus | `sections/shop-the-image.liquid` |
| 6 | Tab tên bộ; ảnh lớn; khung sản phẩm đang chọn (ảnh, tên, giá, ô chọn biến thể); cột ảnh nhỏ bên phải, mục đang chọn gạch chân; "Add all to cart" dưới khung. Mobile: cùng bố cục, ảnh lớn ở trên | Snippet mới `outfit-set`: một form gửi MỌI sản phẩm của bộ; mọi khung sản phẩm chồng lên CÙNG một ô lưới nên cao bằng khung cao nhất (CLS 0); cột ảnh nhỏ là tab (`product-tabs.js` có sẵn). Dùng `<select>` gốc thay ô thả tự chế. Dùng lại hook `data-set-*` của `product-set.js`. Không JS: sản phẩm xếp dọc, vẫn mua được | `snippets/outfit-set.liquid` (mới), `blocks/_outfit.liquid`, `sections/outfits.liquid`, `assets/product-set.js` khi thật cần |
| 7 | Chỉ một nút tròn ở giữa; bấm vào hình là phát/dừng; đang phát thì nút ẩn, rê chuột vào hiện lại | Bỏ `controls` khi JS chạy (không JS vẫn có bộ gốc). Một `<button>` phủ cả khung ở cả hai chế độ; biểu tượng hiện khi dừng, khi hover, khi focus bàn phím; màn cảm ứng luôn hiện khi đang TỰ phát (WCAG 2.2.2). Setting `playback` có sẵn (`click`/`auto`) chính là bật/tắt tự phát: giữ `id` và giá trị, chỉ viết lại nhãn | `sections/video.liquid`, `assets/video-player.js` |
| 10 | 4 ảnh/video tràn viền, sát nhau; góc phải dưới có ô trắng "icon móc áo + số"; video có nút play mờ, rê chuột thì phát. Bấm: hộp thoại, trái là ảnh/video có nút lên/xuống sang bộ khác, phải là hàng ảnh nhỏ sản phẩm (gạch chân mục đang chọn), tên, giá, màu, cỡ, Add to cart. Mobile: hàng vuốt ngang ló thẻ sau; hộp thoại toàn màn hình, ảnh trên, sản phẩm dưới | Block `_gallery-image` thêm setting `video` (không đổi `id` cũ). Bộ nào có sản phẩm cũng mở hộp thoại, kể cả một sản phẩm; không JS thì là link tới sản phẩm. MỘT hộp thoại cho cả section. Phần chọn biến thể lấy từ section `quick-view` có sẵn qua Section Rendering API (`productSectionUrl`, `bindProductForm` của `product-form.js`), bỏ phần ảnh của nó. Video lưới không tiếng, `preload="none"`, phát khi hover, dừng khi rời; cảm ứng chỉ hiện ảnh bìa. Icon `cloth-hanger` có sẵn | `sections/shoppable-gallery.liquid`, `blocks/_gallery-image.liquid`, `assets/look-view.js` (mới, nạp khi bấm) |

`locales/en.default.json`, `en.default.schema.json`: MỘT lượt đầu tiên thêm hết khóa cho mọi nhóm; các luồng sau chỉ đọc.

## 3. AC của block
| Mã | Tiêu chuẩn |
|---|---|
| B1 | Mỗi mục 1–7, 9, 10 làm đúng cột "Trong video" ở 1440 và 375, đối chiếu khung hình; Chromium, Firefox, WebKit |
| B2 | Slideshow 3 slide, chuột trên khung, trang ở đầu: 1 nấc cuộn = đúng 1 slide; ở slide cuối nấc kế làm trang cuộn; cuộn ngược về lại từng slide; không bao giờ kẹt trang. Vuốt dọc ở 375 tương tự |
| B3 | Kéo chuột ≥ 60 px làm hàng dịch và KHÔNG mở sản phẩm; bấm thường vẫn mở; Tab, mũi tên, vuốt như cũ |
| B4 | `outfits`, đổi mọi sản phẩm: CLS 0, khung cao không đổi (± 1 px) trong một bộ; "Add all" gửi đủ sản phẩm với đúng biến thể đã chọn |
| B5 | Video tự phát luôn dừng được bằng chuột, chạm và bàn phím; `prefers-reduced-motion` thì không tự phát |
| B6 | axe 0 vi phạm ở trang chủ, bảng tìm kiếm có kết quả, hộp thoại bộ đồ; focus vào, Esc đóng, focus về nút mở; tương phản đạt trên mọi scheme; 320 px và chữ 200 % không cuộn ngang |
| B7 | CLS mỗi trang ≤ 0,1, mỗi phần tự gây ≤ 0,01; Lighthouse trang chủ A11y 100, Perf không thấp hơn mốc 2026-12-28 (mobile 79, desktop 95; LCP 2,61 / 1,28 s; TBT 494 ms) ngoài nhiễu đo |
| B8 | Dữ liệu merchant đã lưu còn nguyên: không đổi `id`, không bỏ giá trị setting cũ; `theme check` 0 lỗi |
| B9 | Tắt JavaScript: tìm kiếm gửi form, sản phẩm mua được, video phát được, mọi link dùng được |

## 4. Được và Mất
| Mục | Mất | Vì sao nhận |
|---|---|---|
| 3, 5 | Khách đang cuộn trang có thể "dừng" ở slideshow hoặc khung sản phẩm | Người dùng yêu cầu; ở hai đầu luôn nhả cuộn cho trang |
| 7 | Không còn tua, âm lượng, toàn màn hình, phụ đề | Người dùng yêu cầu. Video có lời nói cần chữ có sẵn trong hình: `info` nhắc merchant |
| 10 | Thêm một lần tải khi mở hộp thoại, phải chừa chỗ sẵn | Trang chủ không nặng thêm lúc tải |

## 5. Phạm vi ảnh hưởng
`scroll-row`: collection-tabs, featured-collections, main-cart, product-recommendations, shop-the-image, `_product-style-with`, `_product-videos`. `carousel` dọc: chỉ slideshow (và `qa-carousel`). `overlay-dialog`: thêm biến thể, biến thể cũ không đổi. `quick-view`, `product-form.js`: chỉ gọi, không sửa hành vi cũ. `product-set`: Grep nơi gọi trước khi bỏ.
Bản demo: `templates/index.json` (có quyền sửa) thêm 2 video có sẵn (`hero-video-mobile.mp4`, `demo-home.mp4`), số sản phẩm mỗi bộ 4, 3, 1, 2 như video; chỉ sản phẩm thật còn hàng.
Theme Store: đều là nâng cấp tính năng đã có trong bản rà trước; CHƯA tra lại riêng cho lượt này, tra ở lượt rà 29 mục.

## 6. Luồng (nháp `../VN-003-home10`, từ `dev` ba96d9be)
`khoa-chu` (locale) → song song tối đa 5: `slide-cuon` (3) · `keo-hang` (4, 9) · `khung-cuon` (5) · `bo-do` (6) · `video-nut` (7) · `quoc-gia` (1) · `tim-kiem` (2) · `xem-bo` (10) → ghép thư mục chính → kiểm trang thật → tải lên theme review 193390805288.
