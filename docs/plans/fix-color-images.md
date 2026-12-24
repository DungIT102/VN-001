# FIX-54: ảnh thẻ sản phẩm và dòng giỏ theo đúng màu (ĐÃ CHỐT 2026-12-24)

## 0. Biên bản chốt
- 2026-12-24, người dùng: "Hãy làm luôn 3 đề xuất với Opus đi" (đề xuất 2).
- Hiện trạng: lọc collection theo Black, ô màu trên thẻ chọn đen nhưng ảnh là `product.featured_image` (váy vàng). Giỏ: "Color: Black" mà ảnh vàng khi biến thể chưa gán ảnh.
- Luật: màu nhận theo alt hoặc tên file như `media-for-color.liquid` (đang dùng ở trang sản phẩm, quick view, thanh mua dính).
  - Thẻ: ảnh đầu (và ảnh thứ hai khi hover) thuộc màu của ô ĐANG ĐƯỢC CHỌN sẵn. Không ô nào chọn sẵn, hoặc màu đó không có ảnh khớp: giữ ảnh như cũ.
  - Giỏ: biến thể có ảnh riêng thì dùng ảnh đó; không thì ảnh khớp màu đầu tiên; không có thì `item.image` như cũ.
- Mất: ảnh đầu của thẻ có thể khác ảnh chính merchant đặt khi màu mặc định hết hàng (ô chọn sẵn đổi sang màu khác). Chấp nhận, vì ảnh khớp ô màu; phải đo lại LCP.
- 2026-12-24, lead chốt (theo luật trên): màu chọn sẵn chỉ có một ảnh khớp thì thẻ không đổi ảnh khi hover, để không hiện ảnh màu khác; giống lúc bấm ô màu.
- **Ràng buộc:** từ 24-12 Shopify từ chối tải lên file có `<form action>` viết tay; `product-card.liquid` có form này. Nên đổi form của RIÊNG file này sang `{% form 'product', product %}` theo FIX-49 (người dùng chốt phương án B). Các file còn lại của FIX-49 làm sau.

## 1. Phạm vi
`snippets/product-card.liquid`, `snippets/cart-line-item.liquid`. JS, CSS: không đổi. Lưu ý form: docs/plans/fix-form-tag.md mục 2 (id duy nhất, class cũ, `novalidate`, `data-product-card-form`).

## 2. AC
- N1 `/collections/all?filter.v.t.shopify.color-pattern=gid%3A%2F%2Fshopify%2FTaxonomyValue%2F1 (tham số lọc thật của store; option.color không lọc gì)`: mọi thẻ có ô Black chọn sẵn và có ảnh khớp hiện ảnh khớp; ô màu, ảnh, link, lưới cỡ cùng một màu. Không khớp: ảnh cũ.
- N2 Không lọc: ghi danh sách thẻ đổi ảnh so với bản cũ và lý do từng thẻ. Thẻ một màu, thẻ không ô màu: ảnh như cũ.
- N3 Bấm đổi màu qua lại, hover ảnh hai, vùng hover (zones): như cũ; quay về màu đầu thì đúng ảnh đầu.
- N4 Giỏ và ngăn giỏ: Gathered knot midi dress Black / L hiện ảnh đen; biến thể có ảnh riêng, sản phẩm không có màu, sản phẩm không ảnh: như cũ.
- N5 Thêm nhanh từ thẻ (dấu "+", lưới cỡ): đúng biến thể, 1 POST; tắt JS vẫn thêm được.
- A1 0 `id` trùng khi một sản phẩm hiện nhiều lần; alt đúng quy tắc cũ; axe 0 ở collection, `/cart`.
- P1 Ảnh LCP vẫn `eager` + `fetchpriority` như cũ, 0 ảnh tải thừa; LCP và CLS collection mobile không tăng quá nhiễu (BLOCK=theme, 5 lượt, trước và sau); ghi byte HTML; 0 lỗi "memory/complexity" của Liquid ở trang 24 thẻ.
- R1 theme check 0 error, `validate_theme` sạch; diff chỉ hai file.
