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
- 2026-12-11, người dùng "ok" (FIX-11, lỗi người dùng tự kiểm): (1) SỬA hover: sau khi bấm chuột vào ô màu, `.product-card:focus-within .product-card__image--secondary` (product-card.liquid ~914) giữ ảnh 2 luôn hiện → đổi sang chỉ khi focus bàn phím (`:has(:focus-visible)`), soát luật tương tự ~908; (2) ĐỔI "chỉ ảnh 1–2" thành **mỗi màu tối đa 5 ảnh khớp, ≥ 3 ảnh thì carousel như màu mặc định** (phương án B; MẤT: HTML thẻ nhiều màu +~2–3 KB raw, ảnh vẫn lazy, không thêm JS lúc tải); (3) GIỮ cách lọc ảnh theo alt/tên file; dữ liệu store (tên màu trong alt, hoặc gán ảnh biến thể) do người dùng sửa trong admin. Hướng thay đổi ở mục Hành vi chọn trên bị thay bởi dòng này.
- **Vùng chạm:** giữ kích thước nhìn `card_swatch_width`; vùng bấm vô hình ≥ 24×24 (WCAG 2.5.8). Kiểu "đã chọn": viền 2 px bằng token có sẵn, chờ designer xác nhận.

## 1. AC của block (sơ bộ; task-planner hoàn thiện)
> Từ 2026-12-11: AC-B1 vế "chỉ ảnh 1/2, ẩn mũi tên carousel" bị thay bởi FIX-11 (mục cuối, F1–F6).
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

> 2026-12-11 (sau): FIX-11 HỦY, người dùng "ok" gộp vào block mới PRD-08c product-card-hover (thiết kế thẻ mới: vùng hover ≤5 ảnh, icon quick view/thêm giỏ, lưới size). Mục dưới giữ để tham khảo.

## FIX-11 (2026-12-11): kiến trúc thay đổi (theo Biên bản dòng FIX-11)
- **Đơn vị:** sửa tại chỗ `snippets/product-card.liquid` (markup + `{% stylesheet %}`), có thể `assets/product-card.js`; không file mới, không setting mới (§0.2: dùng lại `card_secondary_image_hover`, `carousel` snippet).
- **Markup:** vòng lọc ảnh màu ngắt ở 5 thay vì 2 (giữ ngắt khi `has_secondary == false` → 1 ảnh). Mỗi `<template data-swatch-images>` bọc nội dung trong MỘT phần tử gốc (vd `.product-card__swatch-media`) để JS gỡ/chèn một phần tử; 1–2 ảnh: như cũ (ảnh 1 + ảnh 2 hover); ≥ 3 ảnh: render `carousel` (id riêng theo radio, tối đa 5 slide, nhãn slide qua `t`) giống carousel mặc định của thẻ. Ảnh trong template giữ lazy, `sizes` như ảnh thẻ.
- **CSS:** luật ẩn khi `[data-swatch-selected]` (~915) không được ẩn carousel của màu; luật hover/ảnh 2 (~904/~914): `:focus-within` → chỉ khi focus bàn phím (`:has(:focus-visible)`) để chuột bấm ô màu không ghim ảnh 2. Không lặp luật carousel: dùng lại selector carousel thẻ (`.product-card__carousel`).
- **JS (chỉ nếu cần):** đổi selector gỡ ảnh màu cũ sang phần tử gốc mới; script `carousel-slider.js` phải chạy khi carousel màu được chèn (custom element tự nâng cấp; thẻ không có carousel mặc định thì script phải có mặt). Ngân sách: `product-card.js` trên nhánh quick-view chỉ còn 10 B → FIX-11 mục tiêu +0 B; vượt thì báo lead (không tự nới).
- **Ngân sách:** CSS trần 10.650 B min (nới phải hỏi người dùng); HTML thẻ nhiều màu +~2–3 KB raw chấp nhận (Biên bản).
- **AC block FIX-11:** F1 chọn màu có ≥3 ảnh khớp → carousel của màu (≤5 slide, mũi tên/vuốt), không còn ảnh/carousel gốc; F2 màu 1–2 ảnh: hover chuột đổi 1↔2 SAU khi bấm ô màu (bug người dùng); F3 bàn phím Tab vào thẻ vẫn thấy ảnh 2/điều khiển; F4 (a11y) axe 0, slide có nhãn, Tab order không thừa; F5 (perf) 0 ảnh màu tải trước khi chọn, 0 CLS khi chọn, JS +0 B lúc tải; F6 hồi quy: thẻ 1 màu/không swatch/quick view (`quick_view` tham số trên nhánh quick-view) không đổi.
