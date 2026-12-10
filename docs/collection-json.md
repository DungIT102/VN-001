# collection.json — lý do, giải pháp, ưu nhược điểm

File: `templates/collection.json`
Liên quan: [collection-banner-liquid.md](collection-banner-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [impact-map.md](impact-map.md)

Template của mọi trang `/collections/<handle>`. Viết tay, JSON. Shopify chọn template theo tên `collection`, nên file này thay template mặc định cho MỌI collection (không chỉ một collection).

## 0. Trước khi sửa tay
Nguồn sự thật: file. Hiện có hai section: `banner` (`type: collection-banner`, `settings: {}`) và `main` (`type: main-collection`, `settings: {}`, thêm ở PRD-16), `"order": ["banner", "main"]`. `settings` rỗng nên cả hai dùng mặc định schema (ví dụ `main-collection`: 24 sản phẩm/trang, 4 cột). Merchant đổi trong editor sẽ ghi đè vào file này.

## 1. Quyết định
- **Vấn đề.** Không có `collection.json` thì `/collections/*` dùng template mặc định của nền tảng, không có banner.
- **Giải pháp.** Template JSON đặt `collection-banner` đầu trang, `settings` rỗng (dùng mặc định schema).
- **Ưu.** Banner là section đầu trong `main`: đúng điều kiện cho header trong suốt (`main > .shopify-section:first-child`).
- **Nhược.** R3: ảnh hưởng mọi collection; nếu merchant xóa section ở editor, trang collection trống.
- **Cách khác.** Chưa có phương án nào được ghi nhận trong Biên bản chốt.

## 1b. Thêm `main-collection` (PRD-16, 2026-12-10)
- **Vấn đề.** Chỉ có banner thì trang collection không liệt kê sản phẩm.
- **Giải pháp.** Thêm section `main` sau `banner` (plan B8: "thêm section sau banner"). Thứ tự giữ banner đầu để header trong suốt vẫn hoạt động.
- **Ưu.** Một section chứa lưới, lọc, sắp xếp, phân trang ([main-collection-liquid.md](main-collection-liquid.md)).
- **Nhược.** R3: mọi `/collections/*` đổi. Banner `<h1>` và `main` cùng nằm trong `<main>`; `main-collection` cố ý không có `<h1>`. Merchant xóa section `main` ở editor thì trang chỉ còn banner.
- **Cách khác.** Chưa có phương án nào được ghi nhận riêng cho template (Biên bản chỉ chốt thêm section).

## 2. Tự kiểm tra
1. `shopify theme check --path .` → 0 error; theme dev upload 200.
2. `/collections/<handle>`: 1 `<h1>` (của banner), section đầu trong `main` là `collection-banner`, section thứ hai là `main-collection` (id `MainCollection-…`) với 24 thẻ sản phẩm nếu collection có > 24.
3. Tab đầu tiên = skip link "Skip to content", Enter đưa focus vào `#MainContent`.
4. Footer vẫn hiển thị; không có trang 404.

Cập nhật tài liệu này khi: thêm/bớt section khác, đổi thứ tự `order`, hoặc đổi `settings` mặc định của `main-collection`.
