# FIX-42: module nạp lười không chạy trong theme editor

## Biên bản chốt
- 2026-12-23, người dùng báo (khi thử PRD-21a N4): trong theme editor, ngăn giỏ mở được nhưng không đổi được số lượng.
- 2026-12-23, lead tái hiện trong editor bằng Chrome: ĐÚNG LỖI. Có trước PRD-21a.
- 2026-12-23, người dùng: "Làm theo đề xuất" → cách A, 4 file JS, làm trước T03 của PRD-21a.
- Loại: B, thêm `https:` trong Liquid (theme dev dùng dạng địa chỉ khác, có thể hỏng); C, đổi 4 script sang `type="module"` (đổi cách nạp trên mọi trang, rủi ro lớn hơn).
- Cái mất đã nhận: phải kiểm lại giỏ, tìm kiếm, xem nhanh.

## Nguyên nhân
Editor nạp asset từ `cdn.shopify.com`, khác tên miền trang. Trong script thường (không phải module) khác tên miền, `import()` lấy URL gốc là `about:blank`, nên địa chỉ `//cdn.shopify.com/…` (kết quả của `asset_url`) không phân giải được. `.catch()` nuốt lỗi. Lỗi nguyên văn: Lịch sử `docs/tasks/app-blocks.md`.

## Sửa
Tại 4 chỗ gọi `import()` trong script thường, truyền URL đầy đủ: `import(new URL(src, location.href))`.

| File | Chỗ gọi |
|---|---|
| `assets/cart-drawer.js` | `load()` |
| `assets/cart-page.js` | `load()` |
| `assets/search-drawer.js` | mở ngăn tìm kiếm |
| `assets/product-card.js` | `qv` (xem nhanh) |

Không tách hàm chung: một biểu thức, thêm file hay biến toàn cục đắt hơn phần lặp. File `type="module"` và module được `import()` không đổi.
Mỗi file một câu trong chú thích đầu file nêu vì sao cần URL đầy đủ.

## AC
| ID | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| N1 | Asset khác tên miền trang: `/cart` bấm + đổi số lượng; ngăn giỏ bấm + đổi số lượng; ngăn tìm kiếm gõ "bag" ra ≥ 1 kết quả; xem nhanh mở được dialog (viewport 1440) | `node qa/cross-origin-import.cjs` (từ `tools/`): code cũ FAIL cả 4, code mới PASS cả 4 | js-builder (FAIL→PASS), functional-qa xác nhận |
| N2 | Trong theme editor thật: trang giỏ, ngăn giỏ, ngăn tìm kiếm chạy | Chrome, theme 193003979048 | lead |
| P1 | 0 request thêm lúc tải; ghi số byte `min` tăng của từng file (ghi nhận, không có trần) | đọc diff; `node qa/js-size.cjs` | code-reviewer |
| R1 | Asset cùng tên miền: 4 chức năng ở N1 vẫn chạy; diff chỉ gồm 4 biểu thức và chú thích; không còn `import()` nào khác trong script thường nhận URL `//…` | script N1 chế độ cùng tên miền; `git diff`; Grep | functional-qa, code-reviewer |
| R2 | theme check 0 error; `validate_theme` sạch | lệnh | js-builder |

## Nợ dự kiến
Firefox, WebKit.
