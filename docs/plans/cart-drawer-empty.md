# PRD-36 cart-drawer-empty: gợi ý bộ sưu tập và sản phẩm khi ngăn giỏ rỗng

## Biên bản chốt
- 2026-12-27 20:21, người dùng: **"Đồng ý, chỉ tải gợi ý khi khách mở ngăn giỏ rỗng"** (cách A). Lead từng nêu "sắp mở hoặc mở"; câu chốt chỉ nói MỞ, nên KHÔNG tải trước khi rê chuột, focus hay lúc trang tải. Ngăn đang mở mà khách xóa món cuối cũng tính.
- Bố cục lead trình trong cùng đề xuất: bộ sưu tập là hàng gọn (tên trái, ảnh nhỏ phải); sản phẩm là lưới 2 cột dùng `product-card`, có xem nhanh và thêm nhanh; dùng chung setting với trang giỏ, 0 setting mới; chưa chọn gì thì như hiện nay.

Người dùng gửi 2026-12-27 19:58: hai video "Bổ sung tính năng cho cart-drawer khi giỏ hàng rỗng" (mobile 15,7 s, desktop 20,1 s, 1280×720; `Desktop/test-iphone 8 plus themes/`). Lấy TÍNH NĂNG, không sao chép giao diện của theme khác.

## 1. Video cho thấy (ước từ khung hình)
- Xóa món cuối: ngăn giỏ hiện câu rỗng, nút GO SHOPPING, 3 hàng bộ sưu tập (tên bên trái, ảnh nhỏ bên phải, nền xám), tiêu đề "You may also like", lưới 2 cột 9 sản phẩm. Cuộn trong ngăn; thanh tiêu đề và nút đóng đứng yên.
- Thẻ sản phẩm có đủ nhãn giảm giá, đổi ảnh, xem nhanh, "+" và lưới size khi rê chuột. Mobile cùng bố cục.

## 2. Đã có trong theme
- Setting `cart_empty_collections` (tối đa 8), `cart_empty_products` (tối đa 12), câu và nút rỗng: `settings_schema.json:1716-1742`. Cửa hàng thử đang chọn 2 bộ sưu tập, 4 sản phẩm.
- `sections/main-cart.liquid:110-172` in hai hàng cuộn ngang ở TRANG giỏ. `sections/cart-drawer.liquid:73-77` chỉ có câu và nút.
- Ngăn giỏ nằm trong `overlay-group`, có trên MỌI trang.

## 3. Số đo để chọn cách nạp (theme dev, 2026-12-27 20:0x)
Một thẻ sản phẩm gợi ý ở /cart: khoảng 8,6 KB HTML (4 thẻ 34.318 B, gzip 3.054 B). 12 thẻ: khoảng 103 KB HTML thêm vào mọi trang khi giỏ rỗng, trong khi trang chủ hiện 269 KB. LCP mobile đã 2,72 đến 2,92 s, vượt mức 2,5 s.

## 4. Lựa chọn
| | Được | Mất |
|---|---|---|
| A. Nạp khi khách mở ngăn giỏ rỗng (Section Rendering API), KHÔNG nạp trước | trang không nặng thêm; HTML do máy chủ in, dùng lại thẻ có sẵn | cần JS; mạng chậm thì gợi ý hiện sau câu rỗng |
| B. In sẵn ở mọi trang | hiện ngay, chạy cả khi tắt JS | tới 103 KB HTML mỗi trang, đi ngược mục tiêu Performance |
| C. Chỉ hàng bộ sưu tập in sẵn, sản phẩm nạp sau | hàng đầu hiện ngay, HTML thêm ít | hai cách nạp cho một vùng |

Chọn: **A**.

## 5. Kiến trúc
| Đơn vị | Trách nhiệm |
|---|---|
| `sections/cart-drawer-empty.liquid` (mới, chỉ gọi qua `section_id`, không preset) | in hàng bộ sưu tập, lưới sản phẩm và CSS của hai phần |
| `sections/cart-drawer.liquid` | in chỗ chứa rỗng dưới nút mua sắm, chỉ khi có ít nhất một setting |
| `assets/cart-drawer.js` hoặc module nạp khi cần | nạp một lần khi ngăn MỞ và giỏ rỗng, giữ lại cho lần sau; bỏ kết quả khi giỏ đã có món |
| `product-card`, `product-card.js`, `quick-view-dialog` | dùng lại, không sửa |

JS cần vì HTML/CSS không tự nạp nội dung khi `<dialog>` mở. Phần nạp nằm ở file nào: task-planner đề xuất kèm Được/Mất, ưu tiên không làm nặng `cart-drawer.js` (có ở mọi trang).

Dữ kiện (tra 20:22): khóa tiêu đề có sẵn `cart.page.empty_collections`, `cart.page.empty_products` · nhánh rỗng nằm trong `#CartDrawer-Content`, vùng bị thay khi giỏ đổi · `cart-drawer.js` `open()` gọi `showModal()` rồi `load()` · mẫu nạp thẻ: `assets/collection-tabs.js` (`section_id`), `data-product-card-src` ở `sections/collection-tabs.liquid:103`.

**Khung xem nhanh:** thẻ chỉ in nút xem nhanh khi nơi gọi truyền `quick_view` (`product-card.liquid:103`) và trang có khung `quick-view-dialog`; hiện chỉ `main-collection.liquid:215` in khung. Cần đúng MỘT khung trên trang, NGOÀI `dialog` của ngăn giỏ (WebKit: Tab rời hộp thoại lồng nhau); trang đã có thì dùng lại.

## 6. AC của block
| Mã | Đạt khi |
|---|---|
| B-N1 | Mở ngăn giỏ rỗng, hoặc xóa món cuối khi ngăn đang mở: hiện đủ bộ sưu tập, sản phẩm đã chọn, đúng thứ tự; phần nào chưa chọn thì không in; chưa chọn gì: 0 yêu cầu mạng, HTML như hiện nay |
| B-N2 | Thêm nhanh, chọn size từ thẻ trong ngăn: giỏ cập nhật tại chỗ, gợi ý biến mất, focus không rơi; xóa hết lại thì gợi ý hiện lại mà không tải lần hai |
| B-N3 | Xem nhanh mở trên ngăn giỏ, thêm được vào giỏ; Esc đóng xem nhanh, focus về đúng thẻ, ngăn còn mở; chạy ở trang chủ, collection, sản phẩm |
| B-N4 | Mất mạng, lỗi 500, treo: còn câu và nút, không khung trống; mở lại thì thử lại. Tắt JS: như hiện nay |
| B-A1 | Focus khi mở ngăn như hiện nay; trình đọc màn hình không đọc cả danh sách; tiêu đề đúng cấp, danh sách có tên; axe 0; Tab qua mọi thẻ ở ba trình duyệt; 320px và chữ 200 % không cuộn ngang; vùng chạm ≥ 24 |
| B-P1 | Trước khi mở ngăn: 0 yêu cầu mới, HTML thêm ≤ 300 B mỗi trang; ảnh `lazy`, đúng cỡ khung |
| B-P2 | Gợi ý hiện ra không đẩy câu và nút (CLS 0); mở ngăn không chờ mạng |
| B-R1 | `/cart` HTML 0 khác; 0 setting, 0 khóa locale mới; không sửa vùng nền tảng; Editor: đổi setting thấy đúng |

**Không làm:** tải trước, gợi ý khi giỏ còn món, setting riêng cho ngăn, đổi trang `/cart`.
