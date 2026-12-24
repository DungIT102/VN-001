# Gỡ ô nhập mã giảm giá khỏi giỏ hàng (2026-12-24)

**Biên bản:** 2026-12-24, người dùng: bỏ phần mã giảm giá ở **ngăn giỏ** (DUYỆT). Sau khi được giải thích quy định, "ok" gỡ cả ở **trang giỏ** và bỏ setting `cart_discounts` trong `config/settings_schema.json` (quyền chạm vùng nền tảng CHỈ cho việc này). **ĐÃ CHỐT phương án A.** Làm chung nhánh đầu của PRD-20c.

**Vì sao:** theme sẽ nộp Theme Store (người dùng 2026-12-24). Theme Store requirements mục 8 "Consistency and functionality" (tra 2026-12-24) cấm tính năng giống ứng dụng và nêu đích danh "cart-level discount codes". Ô nhập mã (PRD-20b) đã merge vào `dev`, chưa phát hành.

**Lead đã sót:** báo cáo `theme-store-audit-20261223.md` F03 ghi "Không làm ô nhập mã", kế hoạch `cart-tools.md` không đối chiếu.

## Phương án
| | Được | Mất |
|---|---|---|
| **A. Gỡ hẳn (đề xuất)** | Đúng quy định; ngăn giỏ gọn hơn; bớt khoảng 16 KB mã nguồn phải bảo trì | Khách chỉ nhập mã ở bước thanh toán. Bỏ phần đã làm (còn trong lịch sử Git) |
| B. Giữ code, tắt mặc định | Bật lại nhanh | Vẫn nằm trong theme nên vẫn vi phạm |
| C. Để khối ứng dụng lo | Merchant cần thì cài app vào vùng app ở giỏ (PRD-21a đã có) | Phụ thuộc app của merchant |

Đề xuất A; vùng app của PRD-21a tự đáp ứng C, không phải làm thêm.

## Phạm vi khi được duyệt
- Bỏ file: `blocks/_cart-discount.liquid`, `snippets/cart-discount.liquid`, `assets/cart-discount.js`, `docs/` tương ứng.
- Sửa: `snippets/cart-tools.liquid` (bỏ ô Discount), `sections/cart-drawer.liquid` và `sections/main-cart.liquid` (bỏ form rỗng, bỏ type khỏi schema), khóa locale `cart_discount.*` và `main_cart.blocks.discount`.
- `config/settings_schema.json`: bỏ setting `cart_discounts` (vùng nền tảng, xin quyền cùng lần duyệt này). Giá trị đã lưu trong `settings_data.json` của người dùng: không sửa.
- `templates/cart.json` của người dùng KHÔNG có khối này (đã Grep 2026-12-24); hai fixture `cart.qa-*` phải sửa.
- GIỮ: hiển thị giảm giá đã áp dụng (tên, số tiền theo dòng và theo đơn), vì Theme Store bắt buộc; hàng đợi ghi giỏ và cơ chế nạp công cụ trong `cart-drawer-update.js` nếu PRD-20c, 20d còn dùng.
- Setting "sau khi thêm vào giỏ" của PRD-20b không bị ảnh hưởng.

## AC
| Mã | Ngưỡng | Kiểm |
|---|---|---|
| N1 | Ngăn giỏ và `/cart`: không còn ô nhập mã; mã đã áp ở nơi khác (link giảm giá) vẫn hiện tên và số tiền đúng | functional-qa |
| N2 | Số lượng, xóa, ghi chú, Checkout, vùng app như trước; hàng công cụ chỉ còn Ghi chú thì vẫn đúng bố cục ở 320, 375, 1440 | functional-qa |
| A1 | axe 0 mọi mức ở ngăn giỏ và `/cart`; focus không mất | a11y-auditor |
| R1 | Grep `cart-discount`, `cart_discount`, `cart_discounts`, `data-discount` trong theme ra 0; theme check 0 error; validate_theme sạch | code-reviewer |

## Thứ tự
Sau FIX-44 và merge chuỗi PRD-21a (cùng file giỏ), trước PRD-20c.

## Các tính năng khác có rủi ro (chưa quyết)
| Tính năng | Quy định nói gì | Đề xuất |
|---|---|---|
| Báo khi có hàng lại (`notify-form`) | Không nêu tên; "bản thay thế hạn chế của một ứng dụng" là điều bị cấm | Rủi ro. compliance-auditor soi trước khi nộp |
| Ước tính vận chuyển (PRD-20c, chưa làm) | Không nêu tên | RỦI RO (tra 2026-12-24), chờ người dùng: xem dòng cuối `cart-tools.md` |
| Đếm ngược | Cấm đếm ngược giả | Đang dùng ngày thật, không tự đặt lại (báo cáo 12-23): được |
| Đã xem gần đây, bảng cỡ, thanh mua dính | Không nêu tên | Rủi ro thấp hơn, soi cùng lượt |
