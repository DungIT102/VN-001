# FIX-28: header có nền khi mở menu kiểu "Below"

## Biên bản chốt
- 2026-12-17, người dùng góp ý: chọn "Below" rồi bấm icon menu thì nền header hiện lại, kể cả khi đã bật Transparent header ở slideshow. Hình mẫu: `Desktop/Sources/Drop-down menus style-below-01.png`, `-02.png` (cả thanh header nền đặc).
- Hiện trạng đo 2026-12-17: header vẫn `rgba(0,0,0,0)`, chữ trắng; chỉ ô menu bên trái có nền.
- Cách làm: chỉ CSS. Luật trong suốt trong `sections/site-header.liquid` không áp dụng khi dialog `.menu-drawer--below` đang `[open]`. Không JS, không setting. Kiểu "Sidebar" giữ nguyên.

## AC
| AC | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| F28-N1 | Trang chủ, y=0, 1440 và 375, kiểu Below: mở menu → nền header alpha 1, chữ, icon, logo theo màu scheme, logo thường thay logo trong suốt; đóng (Esc, X, bấm ngoài) → alpha 0 trở lại | `tools/qa/header-below-solid.cjs` (đổi HTML sang Below qua route) | lead |
| F28-N2 | Kiểu Sidebar: mở menu → header vẫn alpha 0 | cùng script | lead |
| F28-P1 | Chiều cao header không đổi, CLS 0 khi mở/đóng; chuyển màu dùng transition sẵn có | cùng script | lead |
| F28-A1 | Axe 0 vi phạm khi menu mở; forced-colors không đổi | cùng script | lead |
| F28-R1 | Chỉ đổi `sections/site-header.liquid`; theme check và validate_theme sạch; 0 chú thích trong stylesheet | lệnh | builder, lead |

## Kết quả 2026-12-17
- N1, N2, P1, A1 ĐẠT: header-below-solid.cjs Chromium và WebKit, 1440 và 375 (nền alpha 0 → 1 → 0, cao 56 không đổi, CLS 0, axe 0). Chưa chạy Firefox.
- R1 ĐẠT: diff 1 selector + 1 ghi chú; theme check và stylesheet-comments sạch.
