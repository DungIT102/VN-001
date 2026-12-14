# product.json — lý do, giải pháp, ưu nhược điểm

File: `templates/product.json`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [_product-media-liquid.md](_product-media-liquid.md) · [collection-json.md](collection-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/main-product.md` §2

Template của mọi trang `/products/<handle>` (Shopify chọn theo tên `product`). Viết tay, JSON. Thay template mặc định của nền tảng cho MỌI sản phẩm.

## 0. Trước khi sửa tay
Nguồn sự thật: file. Nội dung hiện tại: một section `main` (`type: main-product`, `settings: {}`), `"order": ["main"]`. `settings` rỗng nên dùng mặc định schema (`color_scheme` = `scheme-1`). Merchant lưu thay đổi trong editor sẽ ghi đè file này. Block `media` là static block (khai trong preset của section), không xuất hiện trong JSON template.

## 1. Quyết định
- **Vấn đề.** Không có `product.json` thì trang sản phẩm dùng template nền tảng, không có gallery.
- **Giải pháp.** Template đặt section `main-product` (Task T01a/T01b của PRD-17a; kế hoạch §2 giao "đặt `main-product`").
- **Ưu.** Một section, mặc định đủ dùng ngay khi thêm. Thêm 17b/17c chỉ cần thêm block vào section.
- **Nhược.** R3: ảnh hưởng mọi trang sản phẩm. Merchant xóa section `main` ở editor thì trang trống (như `collection.json`).
- **Cách khác.** Chưa có phương án nào được ghi nhận riêng cho template.

**Lưu ý:** template mới KHÔNG kèm section "Related products" hay vùng thông tin (17b/17c). Trang hiện chỉ có gallery.

## 2. Tự kiểm tra
1. `shopify theme check --path .` → 0 error; theme dev upload 200.
2. `/products/<handle>` (không `?view`) → 200, 0 chuỗi "Liquid error" trong HTML (C1 lead: 12 ô thumbnail với sản phẩm 12 ảnh).
3. Có đúng một section `#shopify-section-…` chứa `.main-product`.
4. Sản phẩm 0 media và 1 ảnh vẫn render (placeholder / không điều khiển).

Cập nhật tài liệu này khi: thêm section khác vào template, đổi `order`, hoặc đổi `settings` mặc định của `main-product`.

## Câu hỏi mở
- Fixture `product.qa-main-product*.json` (gitignored) và sản phẩm thử `qa-no-media`, `qa-video` (tag `qa-test`) cần xóa trước dev → staging (báo cáo nghiệm thu). Ai xóa: chủ dự án.
