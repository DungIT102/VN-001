# Kế hoạch: fix-header-shadow (FIX-22)

## 0. Biên bản chốt
- 2026-12-17, góp ý test tay của người dùng (nguyên văn): "Bỏ border-bottom của header đi chỉ thêm box-shadow khi scroll and sticky". Lead trình một phương án khả thi, người dùng "Ok".
- Chốt: bỏ hẳn viền dưới `.site-header__bar`, kể cả header trong suốt trên slideshow. Bóng CHỈ hiện khi header đang dính VÀ trang đã cuộn; không bóng khi ở đầu trang, khi header trượt ẩn (`data-hidden`), khi đang trong suốt. Token bóng có sẵn; không setting mới.
- MẤT được chấp nhận: ở đầu trang, header trắng liền với nội dung trắng bên dưới.
- Thay quyết định cũ trong `docs/plans/site-header.md` (nền đặc + kẻ dưới).
- Loại: chỉ CSS (`animation-timeline: scroll()` hoặc container scroll-state): chưa đủ trình duyệt hỗ trợ, và không biết header đã dính hay chưa khi có announcement bar phía trên.

## 1. AC của block
- AC-B1 (N) Cho trước `sticky` bật, trang ở scrollY 0 – Thì `.site-header__bar` không có viền dưới và header không có bóng, ở cả trạng thái đặc và trong suốt.
- AC-B2 (N) Khi cuộn tới lúc header dính mép trên viewport (các section phía trên trong group đã trôi hết) và header đang hiện – Thì có bóng. Cuộn về đầu – Thì hết bóng. Đúng cả khi `hide_on_scroll` tắt.
- AC-B3 (N) Khi header có `data-hidden`, hoặc còn trong suốt trên section đầu – Thì không thấy bóng. Khi `sticky` tắt – Thì không bao giờ có bóng.
- AC-B4 (P) CLS 0 khi đổi trạng thái; không long task mới từ `site-header.js`; không đọc layout sau khi ghi trong cùng frame.
- AC-B5 (A) axe 0 vi phạm trên header ở vị trí nghỉ; forced-colors: header vẫn dùng được (bóng bị trình duyệt bỏ là chấp nhận được).
- AC-B6 (R) theme check 0 error; §0.5; không lặp base.css.

## 2. File
| File | Việc | Agent |
|---|---|---|
| `sections/site-header.liquid` | CHỈ `{% stylesheet %}` và `{% comment %}` ghi chú CSS ngay trên thẻ | css-builder |
| `assets/site-header.js` | đặt/gỡ thuộc tính trạng thái dính | js-builder |
Tài liệu C2: `docs/site-header-liquid.md`, `docs/site-header-js.md` (tên theo file đang có), `docs/impact-map.md`.

## 3. Hợp đồng DOM/JS
- Thuộc tính mới trên `<site-header>`: `data-stuck` (boolean) = header đang dính VÀ đã cuộn. Chỉ `site-header.js` ghi; chỉ CSS của site-header đọc.
- Hoạt động độc lập với `data-hide-on-scroll`. Dọn trong `disconnectedCallback`. Announcement bar hoặc countdown đổi cao, section phía trên bị thêm/gỡ trong editor: trạng thái vẫn đúng ở lần cuộn kế tiếp.
- js-builder chọn cơ chế rẻ nhất (dùng lại listener cuộn có rAF, hoặc IntersectionObserver) và nêu lý do.

## 4. CSS (tầng 4)
Xóa `border-bottom` và `border-color` của `.site-header__bar`. Bóng từ token `--stf-shadow-sm` (base.css:173). Kết hợp `data-stuck` với loại trừ `data-hidden` và trạng thái trong suốt. Chuyển bóng không animate, hoặc ngắn và tôn trọng reduced-motion. Header vẫn cao 56 px (`min-height`).

## 5. Ngân sách
CSS không tăng quá 60 B min. JS `site-header.js` tăng ≤ 150 B gz (trần ước tính, chốt sau lần đo đầu). DOM 0. Request 0.

## 6. Phạm vi ảnh hưởng
Header ở mọi trang. `--stf-sh-height` có thể đổi 1 px vì bỏ viền: kiểm nơi dùng (margin âm của header trong suốt; menu drawer kiểu "below", FIX-06).

## 6b. Module và trách nhiệm
`site-header.js`: chỉ trạng thái của header. CSS quyết định hình thức, JS không đặt style bóng.
