# Lộ trình các phần còn thiếu so với Theme Store (ĐỀ XUẤT, chờ người dùng duyệt thứ tự)

Nguồn: 29 mục ở cuối `docs/refactor-backlog.md`. Người dùng chốt 2026-12-23: làm đủ → test, sửa cho chuẩn → refactor chỉ khi người dùng ra lệnh. Mỗi đợt vẫn bàn và chốt thiết kế riêng trước khi xây; file mới theo chuẩn tên `CLAUDE.md` §5.1.

| Đợt | Nội dung (mã) | Vì sao ở vị trí này | Cần người dùng |
|---|---|---|---|
| 0 (đang làm) | Video (F23 a, c), mô tả sản phẩm (F08) | Lỗi khách đang gặp | — |
| 1 Giỏ hàng | Nút ví, giảm giá, tên gói mua định kỳ, thuế, tên tùy chọn (F02–F05, F21) | Ảnh hưởng tiền khách trả; một cụm file, không phụ thuộc đợt khác | Tạo mã giảm giá và gói định kỳ thử |
| 2 Trang sản phẩm | Tách khối sắp xếp được (F12), trả góp (F06), mua kèm (F07), 3D và video (F10), dữ liệu cho Google (F15), form thẻ quà tặng (F20), nhận tại cửa hàng (F24) | F12 là nền cho featured product ở đợt 4 | Quyết: giữ "Style it with" hay thay bằng gợi ý của Shopify; một sản phẩm có 3D và video tải lên |
| 3 Loại trang | 404, trang, liên hệ, blog, bài viết, mật khẩu, thẻ quà tặng (F01) | Dùng lại `rich-text` của đợt 0 | Thiết kế, hoặc đồng ý để lead đề xuất giao diện |
| 4 Section | Custom Liquid (F11), featured product (F13), lưới sản phẩm, ảnh kèm chữ, chữ, đăng ký nhận tin, blog, video (F25) | Cần khối sản phẩm của đợt 2 và thẻ bài viết của đợt 3 | Thiết kế như đợt 3 |
| 5 Tìm kiếm, setting, trợ năng nhỏ | Bộ lọc tìm kiếm (F09), 28 setting không tác dụng (F22), menu mặc định, chữ nghiêng, nhãn, canonical (F17–F19, F27, F28), swatch nhỏ, nút đè chữ (F23 b, d) | Nhiều sửa nhỏ, gom một lượt | Quyết từng setting: làm cho chạy hay bỏ |
| 6 Kiểm tổng | Đo Lighthouse mọi trang, bàn phím, Firefox và Safari, rà Theme Store lại, sửa hết lỗi | Đúng bước "test, sửa cho chuẩn" | iPhone, NVDA/VoiceOver, theme editor |
| Trước khi nộp | URL hỗ trợ (F14), tên preset và `listings/` (F16), F29, gỡ section thử ở trang chủ (F26) | Sau refactor | URL thật, tên theme |

**Phản biện của lead:** đợt 1–4 thêm nhiều file trước refactor, nên refactor sẽ lớn hơn. Đổi lại, refactor có đủ tính năng để thiết kế cấu trúc một lần. Để giảm phần làm lại: F12 thiết kế ngay theo cấu trúc đích, file mới dùng chuẩn tên mới, và không tối ưu LCP riêng lẻ ở các đợt này.

**Cập nhật 2026-12-23 (người dùng chốt `reference-home-cart.md`):** đợt 1 thành G1 + G2; đợt 4 thành H1–H4 (H4 đi sau trang blog của đợt 3). Thứ tự đợt 2, 3, 5 so với H1–H3 chưa được duyệt riêng.

**Rà lại trang sản phẩm 2026-12-25 (lead đọc code, tra trang requirements cùng ngày), người dùng "ok" làm cả bốn mục theo thứ tự dưới, sau trang chủ, mỗi mục vẫn chốt cách làm riêng:** đã có F08 (mô tả), F20 (thẻ quà tặng), F24 (nhận tại cửa hàng), video tải lên và YouTube/Vimeo. Còn thiếu, đều là yêu cầu của Theme Store: F06 trả góp (`payment_terms`, phải nằm trong form sản phẩm); F07 mua kèm theo gợi ý bổ sung của Shopify (hiện chỉ có metafield `custom.style_with`); F10 mô hình 3D (hiện in ảnh xem trước; xem nhanh chỉ in ảnh, thiếu cả video); F12 vendor, tiêu đề, giá phải là khối riêng (hiện gộp trong `_product-info`, khối tĩnh). F15 dữ liệu cho Google (`structured_data`): không thấy trong code, chưa xác nhận là bắt buộc. Đề xuất thứ tự: F06 → F07 → F10 → F12.

**Cập nhật 2026-12-25 (người dùng):** trước mắt chỉ làm home, collection, product, cart. Đợt 3 (404, trang, liên hệ, blog, bài viết, mật khẩu, thẻ quà tặng) và mọi section, block cần các trang đó TẠM NGƯNG tới khi người dùng mở lại.
