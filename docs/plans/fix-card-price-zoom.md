# Kế hoạch: fix-card-price-zoom (FIX-48)

## Biên bản chốt
| Ngày | Quyết định | Lý do |
|---|---|---|
| 2026-12-24 | Lead chốt theo quyền người dùng cấp trong ngày 24-12: cho giá xuống dòng giữa chuỗi khi nó rộng hơn cả thẻ (`overflow-wrap: anywhere` trên `.product-card__price`). | Sửa ở nơi gây lỗi, một khai báo, cỡ chữ thường không đổi. Loại B: lưới về 1 cột khi chữ to (đẹp hơn, nhưng phải sửa mọi section có lưới thẻ; để đợt refactor). Loại C: thu nhỏ chữ giá (đi ngược ý khách phóng to chữ). |

**Mất được chấp nhận:** ở chữ 200 % trên điện thoại, một giá rất dài có thể gãy làm hai dòng giữa các chữ số. Vẫn đọc đủ, thay vì bị che.

## Bối cảnh lỗi
- Nguồn: a11y-auditor PRD-24 (P1, WCAG 1.4.4), có sẵn từ trước. Lưới 2 cột, 320 và 375 px, chữ 200 %: giá, giá gốc, đơn giá tràn khỏi thẻ tới 76 px và bị `overflow` của thẻ che.
- Nguyên nhân: giá là một chuỗi liền không có chỗ ngắt; `flex-wrap` chỉ tách giá và giá gốc.

## AC
- F48-1 (A): chữ gốc 200 %, 320 và 375, `/collections/sale` và `/?view=qa-home-h2-tabs`: 0 chữ giá, giá gốc, đơn giá nào vượt mép thẻ (dung sai 1 px). FAIL trước, PASS sau, cùng một lệnh. Kèm đơn giá và khoảng giá ("From …") nếu fixture có.
- F48-2 (hồi quy): chữ 100 %, 320, 375, 768, 1440: chiều cao và số dòng của giá mọi thẻ không đổi so với trước sửa; quick view, thẻ trong giỏ và gợi ý không đổi.
- F48-3 (R): diff chỉ ở `{% stylesheet %}` của `snippets/product-card.liquid` (và dòng chú thích); theme check 0 error; validate_theme sạch; 0 P0/P1.
- F48-4 (P2, đo rồi quyết): nút cỡ trong thẻ ở 1440, chữ 200 %: chữ không tràn khỏi nút; sửa nếu là một khai báo, không thì ghi backlog.

## Kiến trúc
- Tầng 4, `snippets/product-card.liquid` (css-builder). Không markup, JS, setting. CSS thêm ≤ 100 B min.
- Phạm vi ảnh hưởng: mọi nơi render `product-card`.
- Đường: rút gọn, một task; kiểm: a11y-auditor (F48-1, 2) + code-reviewer. Tài liệu: `docs/product-card-liquid.md`.
