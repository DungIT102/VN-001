# Kế hoạch đã chốt: trang sản phẩm mở rộng (cụm PRD-19)

Nguồn thiết kế: 3 video ở `C:\Users\Le Dung\Desktop\Sources` (desktop, mobile, bổ sung). Không có Figma. Nền có sẵn: cụm PRD-17 (`docs/plans/pre-order-product.md`).

## 0. Biên bản chốt
- **2026-12-22, người dùng "Oke chốt"**: phương án A, 5 đợt, 3 mặc định, cho phép tạo 6 metafield + dữ liệu mẫu trên `dev-somehow`.
- **A: giữ 3 static block (info, picker, buy-buttons), thêm vùng block kéo thả bên dưới nút mua.** Được: không mất cài đặt cũ, ít rủi ro cho luồng đổi biến thể. Mất (chấp nhận): tồn kho và fit guide chỉ bật/tắt, không đổi vị trí. Loại B (mọi phần kéo thả): dễ hỏng luồng mua.
- Phạm vi: thêm MỘT kiểu ảnh (giữ kiểu cũ); mọi phần trong video TRỪ bức hình dưới Buy it now.
- Mặc định đã chốt: (1) Notify me = form liên hệ của Shopify, email tới CỬA HÀNG, không tự báo khách. (2) Size chart = Page của Shopify, trỏ bằng metafield. (3) Metafield tạo trên store dev kèm hướng dẫn cho store khác.
- Lead tự quyết khi viết kế hoạch, sẽ báo người dùng: size hết hàng ở trang sản phẩm phải CHỌN ĐƯỢC (nay `disabled` nên Notify me không bao giờ hiện); bộ chọn trên thanh mua dính là nút đưa về phần chọn biến thể, không phải bộ chọn thứ hai.
- 2026-12-22, người dùng: video See it in action ĐÃ có trong Content > Files của Shopify, tên bắt đầu bằng `Video-inaction`. Đợt d gắn các file này vào `action_videos`, KHÔNG tải lên lại.
- Kiểu lưới thay quyết định PRD-17a (loại Grid, cố định cột 47%) CHỈ khi chọn kiểu lưới; ảnh sát header, ô 4/5 theo video. `carousel-slider.js` bắt buộc sửa.
- **2026-12-22, người dùng (đang làm 19a):** "phần ảnh đi với các màu thì lọc qua tên ảnh hoặc alt do người dùng cung cấp khi thêm ảnh"; "Chỉ cần kiểm tra là trong alt và tên ảnh có chứa màu đó không thôi". Thay vế "ảnh của biến thể lên đầu lưới" của AC-19a: chọn màu nào thì gallery chỉ hiện ảnh có alt hoặc tên file chứa tên màu đó (cùng luật với `snippets/product-card.liquid`: handleize, khớp theo từ); không ảnh nào khớp thì hiện đủ ảnh. Người dùng cùng ngày: "Có, áp dụng cả kiểu Trượt". Mất (chấp nhận): kiểu Trượt khác trước ở sản phẩm có ảnh khớp màu; tên màu phải có ĐỦ trong alt hoặc tên file ("brown" không khớp "Chocolate Brown"). Người dùng cùng ngày: "làm luôn quick view lọc theo màu nhé" ⇒ Task.03b, `sections/quick-view.liquid`.
- 2026-12-22, lead (đợt b, theo khung video): nhãn đặt trên tên sản phẩm, Sold out và giảm giá hiện cùng lúc; tồn kho ghi "In stock", chỉ in số khi dưới mức `stock_full_at` ("Only 3 left").
- 2026-12-22, người dùng "Làm cả 2" (LCP đợt d, sau phép tách nguyên nhân ở docs/reports/product-page-plus-d.md): (1) tiêu đề mặc định của hàng video bỏ in nghiêng "@stylist"; mất: khác chữ nghiêng mặc định cũ, merchant vẫn tự in nghiêng được và khi đó phông nghiêng 32 KB lại tải. (2) Thẻ sản phẩm (`product-card`, dùng chung) không tải ảnh hover ở màn hình cảm ứng; mất: chạm vào thẻ không còn thoáng hiện ảnh thứ hai
- **2026-12-22, người dùng (đợt b):** "Giữ như hiện tại": hàng nhãn không chừa chỗ sẵn. Mất (chấp nhận): phần chọn size dịch 38px khi đổi giữa size có nhãn và không nhãn.
- **2026-12-22, FIX-35 (đợt a):** ảnh thứ hai của lưới bỏ `eager`, thêm mức ảnh 750 px, vì LCP mobile 2,9 s vượt 2,5 s. Thay câu "ảnh hai `eager`" ở §5.
- **2026-12-22, lead (đợt c; video không cho thấy form Notify me):** form mở ngay dưới nút bằng `<details>`, gửi bằng tải trang, không JS. Được: không phụ thuộc JS, captcha của Shopify chạy bình thường. Mất: trang tải lại khi gửi. Perks là một block tối đa 4 ô; mỗi mục đóng/mở là một block.
- **2026-12-22, lead (đợt d):** hai hàng cuộn dùng `snippets/scroll-row.liquid` + `assets/scroll-row.js` mới. Được: hiện nhiều mục cùng lúc, tắt JS vẫn cuộn, đợt e dùng lại. Mất: thêm 2 file ngoài §3 (`carousel` chỉ đúng khi mỗi lần hiện một slide). Thanh mua dính chỉ hiện khi khách đã cuộn QUA nút mua, theo video.
- **2026-12-22, người dùng "ok" (đợt d):** thanh mua dính không có ô màu và ô số lượng (chữ "Rust Brown / M", số lượng lấy ở phần mua); không chừa chỗ cho nút chat; video chỉ gắn vào sản phẩm thử. Mất (chấp nhận): khác video desktop, đổi số lượng phải cuộn lên.
- **2026-12-23, lead (đợt e; phạm vi người dùng đã chốt 12-22, đây là cách làm; người dùng ngủ, sẽ báo sáng):**
  - **Thấy trong video:** hai tab căn giữa, chữ hoa, tab đang chọn gạch chân; thẻ trên MỘT hàng vuốt ngang, mũi tên trái/phải nằm đè hai mép giữa ảnh; desktop 4 thẻ, mobile 1 thẻ + một phần thẻ kế; mobile hàng tab dài hơn màn hình thì cuộn ngang. "Shop more": tiêu đề căn giữa, 3 ảnh bộ sưu tập dọc cạnh nhau, tên dưới ảnh căn giữa, rê chuột gạch chân; mobile 1 ô + một phần ô kế, vuốt ngang.
  - **Hàng thẻ:** `product-recommendations` đổi từ lưới sang hàng cuộn (dùng `scroll-row.js`, hợp đồng `data-row-*`). Được: đúng video, đủ chỗ cho tới 10 thẻ. Mất: mobile không còn xếp dọc như trước. `columns_desktop`, `columns_mobile` giữ id và nghĩa "số thẻ thấy cùng lúc".
  - **Tab:** chỉ hiện khi bật `show_recently_viewed` VÀ trình duyệt có lịch sử (trừ sản phẩm đang xem); không có thì giữ tiêu đề (block `header`) như cũ. Tên tab là setting; mặc định "You may also like" và "Recently viewed", KHÔNG dùng "Customers also bought" vì dữ liệu là gợi ý liên quan của Shopify, không phải lịch sử mua (tránh nói sai với khách; merchant tự đổi được).
  - **Đã xem gần đây:** lưu id sản phẩm trong `localStorage` của trình duyệt (tối đa 10, mới nhất trước), không gửi đi đâu, lỗi/không cho lưu thì coi như không có. Thẻ lấy bằng MỘT request `/search?q=id:A OR id:B&type=product&section_id=recently-viewed` tới section tĩnh mới (chỉ in `<li>` + `product-card`), JS xếp lại theo thứ tự xem. Đo 12-23: 4 id trả đúng 4 sản phẩm.
- **2026-12-23, người dùng "Ok":** Shop more trên trang sản phẩm tải ảnh trễ (ngoại lệ ghi ở CLAUDE §7). Được: LCP mobile không tăng. Mất: cuộn rất nhanh có thể thấy ảnh hiện chậm một nhịp. Lead đã nêu các mặc định và giữ nguyên: tab đã xem bật sẵn, gợi ý rỗng thì ẩn cả section, mobile vuốt ngang, tắt setting không xóa lịch sử cũ.

  | Lựa chọn | Được | Mất |
  |---|---|---|
  | **A. `/search` + section tĩnh** (chọn) | một request; thẻ do Liquid in, giống mọi nơi; đúng tài liệu Section Rendering | thêm 1 file section; section tĩnh không đọc được setting của section cha |
  | B. Mỗi sản phẩm một request | không cần tìm kiếm | tới 10 request |
  | C. Gọi `/search` với id động của section cha | dùng được setting | tài liệu Shopify nói không chạy ở trang khác (thử thì chạy, nhưng không dựa vào) |
  - **Perf:** không tải gì trước khi section gần màn hình; thẻ "đã xem" chỉ tải khi tab được chọn lần đầu. Ghi lịch sử sau `load`.
  - **Shop more:** section `featured-collections` mới, setting `collection_list` (tối đa 6), dùng lại block `_collection-card` và `scroll-row`. Dùng được ở mọi trang.
- Thứ tự: bắt đầu code SAU khi FIX-34 merge vào `dev`. Mỗi đợt là một block theo CLAUDE §12.5, có `docs/tasks/product-page-plus-<a…e>.md` riêng, merge xong mới mở đợt kế.

## 1. AC của cụm
- **AC-19a (ảnh lưới).** Cho section đặt kiểu "Lưới 2 cột", khi xem từ 48em: ảnh 2 cột, sát mép trái, ảnh lẻ cuối chiếm cả hàng, cột thông tin dính khi cuộn; dưới 48em: vuốt ngang, có số "i/N". Kiểu "Trượt" (mặc định) giống hệt trước khi sửa ở sản phẩm không có ảnh khớp màu. Cả hai kiểu: chọn màu nào thì gallery (kèm thumbnail, dialog zoom, số đếm) chỉ hiện ảnh có alt hoặc tên file chứa tên màu đó; không ảnh nào khớp thì hiện đủ; trang không tự cuộn.
- **AC-19b (thông tin).** Nhãn giảm giá và Sold out, dòng thuế + link Shipping, tồn kho đổi theo biến thể. Thanh tồn kho dựa trên số THẬT; biến thể không theo dõi tồn kho thì chỉ có chữ, không có thanh. Size chart mở bảng bên phải, chỉ khi metafield có Page. Fit guide, model chỉ hiện khi có dữ liệu.
- **AC-19c (hỗ trợ mua).** Chọn size hết hàng → nút Notify me thay Add to cart; gửi form có thông báo thành công/lỗi. Share: bảng chia sẻ của máy, không có thì sao chép link. Nhận tại cửa hàng theo dữ liệu thật của biến thể. Khung ưu đãi và mục đóng/mở kéo thả được.
- **AC-19d.** Video tròn mở toàn màn hình đúng video đã bấm, chuyển trước/sau, 0 byte video tải trước khi bấm. Style it with dùng `product-card`. Thanh mua dính hiện khi nút mua chính ra khỏi màn hình, luôn đúng biến thể đang chọn, không che phần tử đang focus (2.4.11).
- **AC-19e.** Hai tab gợi ý / đã xem thao tác bằng phím mũi tên; chưa có lịch sử thì không hiện tab đã xem. Shop more: merchant chọn bộ sưu tập.
- **AC-19-P.** Mỗi đợt: Lighthouse mobile trang sản phẩm Perf ≥ 91 (`BLOCK=theme`), A11y = 100, CLS ≤ 0,1. Đo mốc trang sản phẩm TRƯỚC đợt a.
- **AC-19-A.** axe 0 vi phạm ở 375 và 1440, mọi hộp thoại mở/đóng trả focus đúng, 320px không cuộn ngang (bảng size cuộn trong khung riêng), không phụ thuộc màu (tồn kho luôn có chữ).

## 2. Metafield (namespace `custom`; theme không tự tạo được, khai trong admin)
| Chủ | Key | Kiểu | Dùng cho |
|---|---|---|---|
| Product | `size_chart` | page_reference | Size chart |
| Product | `fit_guide` | number_integer, 1–5 | Fit guide (1 = Small, 3 = True to size, 5 = Large) |
| Product | `model_info` | single_line_text_field | dòng Model, dự phòng |
| Variant | `model_info` | single_line_text_field | dòng Model, ưu tiên |
| Product | `action_videos` | list.file_reference (video) | See it in action |
| Product | `style_with` | list.product_reference | Style it with |

Mục đóng/mở: setting `richtext`, nối metafield bất kỳ bằng nguồn dữ liệu động.

## 3. File
| Đợt | Mới | Sửa |
|---|---|---|
| a | — | `sections/main-product.liquid`, `blocks/_product-media.liquid`, `snippets/carousel.liquid` (số đếm i/N), `assets/main-product.js`, có thể `assets/carousel-slider.js` |
| b | `snippets/product-badges.liquid`, `snippets/product-stock.liquid`, `snippets/product-fit.liquid`, `snippets/size-chart.liquid` | `blocks/_product-info.liquid`, `blocks/_product-variant-picker.liquid`, `snippets/variant-options.liquid` (chỗ đặt link Size chart) |
| c | `snippets/notify-form.liquid`, `blocks/_product-share.liquid`, `blocks/_product-pickup.liquid`, `blocks/_product-perks.liquid`, `blocks/_product-accordion.liquid`, `assets/product-share.js` | `sections/main-product.liquid` (vùng `content_for 'blocks'`), `blocks/_product-buy-buttons.liquid`, `snippets/product-form.liquid`, `snippets/variant-options.liquid`, `assets/main-product.js` |
| d | `blocks/_product-videos.liquid`, `blocks/_product-style-with.liquid`, `snippets/sticky-buy.liquid`, `assets/product-videos.js`, `assets/sticky-buy.js` | `sections/main-product.liquid`, `assets/main-product.js` |
| e | `sections/featured-collections.liquid`, `sections/recently-viewed.liquid`, `assets/recently-viewed.js`, tab: `assets/product-tabs.js` (nếu cần) | `sections/product-recommendations.liquid`, `assets/product-recommendations.js` |

Mọi đợt: `locales/en.default.json`, `en.default.schema.json`. `templates/product.json` có thay đổi chưa commit của người dùng: không sửa, không stage; block mới người dùng thêm trong theme editor hoặc kiểm bằng fixture `product.qa-*.json`. Tài liệu: C2 mỗi đợt.

## 4. Setting mới (lý do: chưa có setting toàn cục nào biểu diễn được)
- Section `main-product`: `media_layout` (select: `carousel` mặc định, `grid`).
- `_product-info`: `show_badges`, `show_tax_note`, `show_stock` (checkbox); `stock_full_at` (range 5–100, bước 5, mặc định 20: từ mức này thanh đầy). `_product-variant-picker`: `show_size_chart`, `show_fit_guide`.
- `_product-buy-buttons`: `show_notify`, `show_sticky_bar`. Block kéo thả: tiêu đề/chữ/biểu tượng của chính nó. `product-recommendations`: tiêu đề hai tab, `show_recently_viewed`.
- Dùng lại: `badge_sale_*`, `badge_soldout_*`, color scheme.

## 5. Hợp đồng
- **DOM/CSS a:** lớp gốc `main-product--grid`; block media đọc kiểu từ section, một bộ markup cho hai kiểu (không in ảnh hai lần). Bề rộng cột và `sizes` phải khớp ở cả hai kiểu; hai ảnh đầu lưới là ứng viên LCP: ảnh đầu `eager` + `fetchpriority="high"`, từ ảnh hai `lazy` (FIX-35).
- **JS:** `main-product.js` giữ cơ chế thay vùng `data-product-region`; thêm tên vùng `pickup`, `sticky` (tùy chọn như `buy`). Tồn kho nằm trong vùng `info`; fit guide, model nằm trong `picker`, nên tự đổi theo biến thể. Nút trên thanh dính gửi chính form gốc qua thuộc tính `form`.
- **Lọc ảnh theo màu:** `snippets/media-for-color.liquid` (nhận `product`, `variant`; in `,id,id,`) dùng ở `_product-media` và `quick-view`. Gốc `.product-media` mang `data-media-key` (id media đang hiện); `main-product.js` thay cả khối khi khóa đổi, không đọc ruột carousel.
- **Biến thể hết hàng:** `variant-options` bật chọn khi biến thể TỒN TẠI nhưng hết hàng và caller là `pdp`; tổ hợp không tồn tại vẫn `disabled`. Quick view giữ nguyên.
- **Nạp:** hộp thoại dùng `overlay-dialog`; video trong `<template>`, chỉ gắn khi bấm; mục đóng/mở là `<details>`; đã xem gần đây: lưu id trong `localStorage`, lấy thẻ bằng MỘT request, chỉ khi tab được mở.
- **Thanh mua dính (đợt d):** `sticky-buy` chỉ ghi `data-visible` trên chính nó. Đọc: vùng `buy` và ô đang chọn trong vùng `picker` của cùng `[data-main-product]`; `[data-sticky-options]`; `data-notify-target` = id form; chiều cao `site-header[data-sticky]`; nghe `product-form:variant-change`. Đổi một trong các tên này thì sửa `assets/sticky-buy.js`.

## 6. Module và trách nhiệm
Mỗi snippet/block một mảnh nội dung, nhận `product`/`variant` qua tham số `{% doc %}`; mỗi file JS một hành vi, chỉ nạp khi trang có block đó.

## 7. Phạm vi ảnh hưởng và kiểm thử
- `carousel`: slideshow, thanh thông báo, quick view. `variant-options`, `product-form`: quick view. `product-card`: collection, gợi ý.
- Tổ hợp: 375, 768, 1440 (320 cho reflow); còn hàng, hết hàng, tổ hợp không tồn tại, không theo dõi tồn kho; 0, 1, 2, 5, 6 ảnh; thiếu từng metafield; sản phẩm > 250 biến thể; hai kiểu ảnh.

## 8. Rủi ro
Lưới tải nhiều ảnh hơn: từ ảnh thứ 3 `lazy`, trượt Perf thì xử lý ngay trong đợt a. Đã xem gần đây: tôn trọng lựa chọn quyền riêng tư của Shopify nếu store bật.
