# collection.json — lý do, giải pháp, ưu nhược điểm

File: `templates/collection.json`
Liên quan: [collection-banner-liquid.md](collection-banner-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [impact-map.md](impact-map.md)

Template của mọi trang `/collections/<handle>`. Viết tay, JSON. Shopify chọn template theo tên `collection`, nên file này thay template mặc định cho MỌI collection (không chỉ một collection).

## 0. Trước khi sửa tay
Nguồn sự thật: file. Hiện chỉ có một section `banner` (`type: collection-banner`, `settings: {}`) và `"order": ["banner"]`. PRD-16 sẽ thêm `main-collection` (lưới sản phẩm); chưa có, nên hiện trang collection chỉ có banner, chưa liệt kê sản phẩm.

## 1. Quyết định
- **Vấn đề.** Không có `collection.json` thì `/collections/*` dùng template mặc định của nền tảng, không có banner.
- **Giải pháp.** Template JSON đặt `collection-banner` đầu trang, `settings` rỗng (dùng mặc định schema).
- **Ưu.** Banner là section đầu trong `main`: đúng điều kiện cho header trong suốt (`main > .shopify-section:first-child`).
- **Nhược.** R3: ảnh hưởng mọi collection; nếu merchant xóa section ở editor, trang collection trống.
- **Cách khác.** Chưa có phương án nào được ghi nhận trong Biên bản chốt.

## 2. Tự kiểm tra
1. `shopify theme check --path .` → 0 error; theme dev upload 200.
2. `/collections/<handle>`: 1 `<h1>`, section đầu trong `main` là `collection-banner`.
3. Tab đầu tiên = skip link "Skip to content", Enter đưa focus vào `#MainContent`.
4. Footer vẫn hiển thị; không có trang 404.

Cập nhật tài liệu này khi: PRD-16 thêm `main-collection`, hoặc đổi thứ tự `order`.
