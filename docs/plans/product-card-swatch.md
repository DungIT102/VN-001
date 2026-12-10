# Kế hoạch: product-card-swatch (PRD-08b, tạm; người dùng có mã thật thì thay)

Nối tiếp PRD-08 product-card: ô màu trên thẻ bấm được, chọn màu thì thẻ chỉ đổi qua lại ảnh 1 và 2 của màu đó. Không có Figma riêng (yêu cầu của người dùng 2026-12-09); kiểu "đã chọn" chờ designer xác nhận.

## 0. Biên bản chốt
- 2026-12-09, người dùng "ok" theo đề xuất (sau "ok" cách A của C1-FIX2):
- **Cách 1:** ô màu là nhóm radio gốc (`<input type="radio">` + `<label>`, `fieldset`/`legend` = tên option), 1 điểm Tab mỗi thẻ, mũi tên đổi màu. Cặp ảnh của mỗi màu nằm trong `<template>` (như slide 3..5 ở PRD-08 T06a); `product-card.js` chèn vào khi chọn. Loại 2 (CSS `:has(:checked)` in sẵn mọi ảnh: 24 thẻ × 5 màu ≈ 240 `<img>`, hại perf); loại 3 (link tới trang sản phẩm: không đáp ứng yêu cầu). MẤT: JS +300–500 B gzip (trần `product-card.js` vẫn 1 KB), thêm task hành vi + a11y.
- **Lọc ảnh:** ảnh thuộc màu khi `alt` HOẶC tên file chứa tên màu (so dạng `handleize`, không phân biệt hoa thường, có dấu/khoảng trắng); lấy 2 ảnh khớp đầu tiên theo thứ tự media. Không ảnh nào khớp → giữ ảnh hiện tại.
- **Thứ tự:** làm SAU khi PRD-08 merge `dev` (C1-FIX2, C2, merge), trước PRD-14. MẤT: tính năng vào `dev` chậm một block; ĐƯỢC: PRD-08 đóng sạch.
- **Hành vi chọn:** chỉ còn ảnh 1–2 của màu (hover/focus-within đổi 1↔2), ẩn mũi tên carousel; link tiêu đề và "Choose options" trỏ `?variant=` của biến thể đầu tiên có màu đó (ưu tiên còn hàng). Trước khi chọn: giữ hành vi PRD-08.
- 2026-12-09, người dùng "ok, đồng ý mặc định và nâng trần" (G2a): (1) trần `product-card.js` nâng **1.280 B gzip** (từ 1.024; JS theme vẫn ≤ 16 KB; MẤT: bớt chỗ cho PRD-14); (5) ô màu < 24 px thì khoảng cách tăng để bước ≥ 24 px (đạt 2.5.8, giữ cỡ ô; MẤT: hàng ô màu rộng hơn); (8) khớp tên màu THEO TỪ: handleize cả hai phía, bọc `-…-` rồi so chứa (`-red-`), không khớp "bored"/"redwood" (MẤT: tên file dính liền "shirtred" không khớp); câu 2,3,4,6,7 trong tasks theo mặc định.
- 2026-12-10, người dùng "ok" (T02): trần CSS `product-card.liquid` nâng **10.400 B min** (từ 10.250; đo T02 = 10.363 B, +1,1%, do vùng bấm 24×24 + ring focus + viền chọn). MẤT: +113 B chỉ ở trang có thẻ; vẫn cắt nếu code-reviewer chỉ ra khai báo thừa.
- 2026-12-10, người dùng "A" (T04): trần CSS nâng **10.650 B min** (đo T04 = 10.616 B, +216 B do luật ẩn carousel/ảnh gốc khi đã chọn + giữ ảnh 1 ở `hover:none`). MẤT: ~43 B gzip ở trang có thẻ; loại phương án rút CSS PRD-08 vì phải kiểm lại phần đã nghiệm thu.
- 2026-12-10, người dùng "ok" phương án A (T07): link `.product-card__title` có hộp ≥ 24 px (css-builder, nhánh a11y t07) để hết `target-size`/`target-offset` khi thẻ cuộn dưới header dính (lỗi có từ PRD-08). MẤT: mọi thẻ cao thêm ≤ ~6 px, CSS +~30 B (trần 10.650 giữ nguyên); kiểm lại fidelity + CLS. Loại B (nới AC) và C (tách FIX) vì trái ưu tiên a11y 100.
- 2026-12-10, người dùng "ok" phương án 1 (T07, AC-T07-A1 trượt lần 2): giữ fix A (bỏ `display:block` thừa, link là flex item), AC-T07-A1 đo axe ở vị trí nghỉ (không bị header dính che, phần tử focus trong viewport); 2 vi phạm còn lại là artifact đo (tiêu đề dưới header dính; S4 prev lệch do script gỡ qa-probe). MẤT: thẻ +4 px (1440) / +6 px (375) so thiết kế, designer xác nhận cùng AC-T07-A3. Loại: bỏ fix A (biên an toàn mỏng), giữ AC nguyên văn (phải sửa header PRD-04).
- 2026-12-10, làm rõ (lead, T03; đã báo người dùng, mặc định nếu không phản đối): "giữ ảnh hiện tại" = ảnh gốc của sản phẩm. Trường hợp hỗn hợp (đã chọn màu A có ảnh, rồi chọn màu B không ảnh khớp): bỏ ảnh màu A, về ảnh gốc, link theo B. MẤT: 0 B đáng kể; ĐƯỢC: ảnh không lệch link.
- **Vùng chạm:** giữ kích thước nhìn `card_swatch_width`; vùng bấm vô hình ≥ 24×24 (WCAG 2.5.8). Kiểu "đã chọn": viền 2 px bằng token có sẵn, chờ designer xác nhận.

## 1. AC của block (sơ bộ; task-planner hoàn thiện)
- AC-B1: chọn màu (chuột, chạm, bàn phím mũi tên) → ảnh 1/2 của màu hiện, ảnh màu khác không tải trước khi chọn; mũi tên carousel ẩn; link trỏ `?variant=`.
- AC-B2: không ảnh khớp → ảnh giữ nguyên, không lỗi console.
- AC-B3 (a11y): axe 0 vi phạm; nhóm radio có tên; trạng thái chọn đọc được; vùng chạm ≥ 24×24; ≤ 6 điểm Tab/thẻ (5 hiện tại + 1); tương phản viền chọn ≥ 3:1.
- AC-B4 (perf): `product-card.js` ≤ 1.280 B gzip (nâng 12-09); DOM thẻ không tăng ảnh ngoài template; CLS do đổi ảnh = 0; JS toàn theme ≤ 16 KB gzip.
- AC-B5: không JS → swatch vẫn hiển thị, thẻ vẫn dùng được (link sản phẩm).

## 2. File (dự kiến)
`snippets/product-card.liquid` (markup radio + template + CSS tầng 3), `assets/product-card.js`, `locales/en.default.json` (nếu cần chuỗi). Không sửa `carousel.liquid`, config (trừ khi task-planner thấy cần → hỏi lại).

## 3. Câu hỏi mở
- Designer: kiểu ô màu đã chọn (Figma). Mặc định: viền 2 px token.
- Ngân sách CSS product-card hiện 9.085/9.100 B: phần CSS radio sẽ vượt trần → chốt lại trần sau lần đo đầu (CLAUDE §14).
