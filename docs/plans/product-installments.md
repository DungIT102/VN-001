# PRD-27 Trả góp Shop Pay ở trang sản phẩm (F06)

## 0. Biên bản chốt
- 2026-12-25, người dùng: "ok" cho bốn mục trang sản phẩm theo thứ tự F06 → F07 → F10 → F12; sau đó "Hãy làm tất cả phần việc còn lại". Lead hiểu là được tự chọn cách làm cho F06, F07, F10 theo đề xuất, báo lại, đổi được. Người dùng chưa xem riêng bảng dưới đây.
- Theme Store: bắt buộc (`docs/plans/theme-store-gaps.md`, F06). Tài liệu: shopify.dev, Shop Pay Installments (đọc 2026-12-25).

| Cách | Được | Mất |
|-|-|-|
| **A. `{{ form \| payment_terms }}` trong form mua, ngay dưới các nút (chọn)** | Một form duy nhất, đi theo biến thể sẵn có, không JS | Không sát dòng giá |
| B. Form thứ hai cạnh giá (cách Shopify gợi ý khi giá nằm ngoài form) | Sát giá | Form này đứng TRƯỚC form mua trong DOM; app gói định kỳ tìm form đầu tiên có thể bám nhầm (cùng loại lỗi FIX-51; suy đoán, chưa thử) |
| C. Dời giá vào form | Sát giá, một form | Đổi cấu trúc trang, đụng F12 |

Đổi ý nếu: F12 dời giá và form lại gần nhau thì xét lại C.

**Quyết định khác**
- Không thêm setting: cửa hàng không đủ điều kiện thì Shopify không in gì; bật tắt nằm ở Shopify Payments.
- Chỉ ở trang sản phẩm. Xem nhanh là `<dialog>` ở lớp trên cùng: bảng chi tiết của Shopify có thể mở phía sau nó, và cửa hàng thử không đủ điều kiện để kiểm. Ghi nợ.
- Giỏ hàng có banner riêng (`payment_terms` trong form giỏ): ngoài mục F06, ghi backlog.
- Chữ do Shopify viết (có quy định pháp lý): theme không tự viết, không sửa.

## 1. AC của block
- N1 Tham số `show_payment_terms` bật: form in `payment_terms` khi biến thể còn hàng; hết hàng thì không in. Xem nhanh: HTML không đổi.
- N2 Cửa hàng không đủ điều kiện: 0 phần tử thừa chiếm chỗ, vị trí mọi phần tử của form không đổi so với trước.
- N3 Đổi biến thể: phần trả góp theo biến thể mới; form gốc của lần tải đầu vẫn giữ (FIX-51).
- A1 Màu, cỡ chữ thừa hưởng từ scheme; không bọc trong khối ẩn hay cắt tràn.
- P1 Đủ điều kiện: chỗ được giữ trước, CLS ≤ 0,01 (đo bằng thẻ giả). 0 JS mới.
- R1 theme check 0 error; validate_theme sạch; không sửa file ngoài mục 2.

## 2. File
`snippets/product-form.liquid` (tham số, markup, CSS), `blocks/_product-buy-buttons.liquid` (truyền tham số).

## 3. CSS
Tên cũ của file (`product-form__…`), theo §5.1 "file cũ giữ tên cũ". Trần ước tính 200 B min.
