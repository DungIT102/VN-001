# FIX-52: chọn slide trong theme editor mà khung xem trước không nhảy tới slide đó

## 0. Biên bản
- 2026-12-24, lead tìm ra khi trả nợ kiểm bằng Chrome (editor-debts E10). **ĐÚNG LỖI, có từ PRD-11.** Trang chủ, slideshow 3 khối Image: bấm khối 2 hoặc 3 ở danh sách bên trái, khung xem trước đứng yên ở slide 1. Thanh thông báo không bị.
- **Nguyên nhân gốc:** slide của slideshow là theme block, Shopify bọc mỗi khối trong `div.shopify-block` và bắn `shopify:block:select` vào thẻ bọc. `carousel-slider.js` chỉ tìm slide CHỨA thẻ nhận sự kiện, nên không khớp. Ca thử cũ bắn sự kiện vào chính slide nên đạt giả.
- Lead chốt theo quyền trong ngày 24-12. Chỉ một cách hợp lý: nhận thêm trường hợp thẻ nhận sự kiện bọc slide. Bỏ thẻ bọc (`"tag": null`) thì phải sửa markup và CSS của slideshow, không được gì hơn.

## 1. Phạm vi
`assets/carousel-slider.js`, một điều kiện trong nhánh `shopify:block:select`. File dùng chung, nhưng sự kiện này chỉ có trong theme editor: khách không bị ảnh hưởng.

## 2. AC và kết quả (2026-12-24)
- N1 Chọn khối slide i → carousel ở slide i, với thẻ bọc, chính slide, khối con trong slide; chọn khối ngoài carousel thì đứng yên. `tools/qa/carousel-editor-select.cjs /`: bản cũ FAIL (thoát 1), bản mới PASS ở Chromium, Firefox, WebKit. **ĐẠT**
- N2 Editor thật: chọn khối 2; khối chữ trong slide 3; khối 1: đúng slide. Đổi vị trí điều khiển rồi Next, Play: chạy. **ĐẠT**
- N3 Không hồi quy: `carousel-autoplay.cjs` 28/28 (script trước đó nhắm nhầm thanh thông báo thật, trượt y hệt với file cũ); `announcement-bar-t04.cjs` 46 đạt, 3 trượt giống hệt với file cũ (chưa tìm nguyên nhân). **ĐẠT**
- R1 theme check 0 error, `validate_theme` sạch, code-reviewer (Haiku, rà nhỏ) 0 P0/P1; P2 không làm: thẻ bọc nhiều slide, không có trong theme. **ĐẠT**
