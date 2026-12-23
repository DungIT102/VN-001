# Kế hoạch: iPhone tự phóng to khi chạm ô nhập (FIX-41)

## 1. Biên bản chốt
- 2026-12-23, người dùng hỏi có nên xử lý luôn; lead đề xuất ba cách; người dùng: "ok" với **cách A**, gồm quyền sửa **một luật cỡ chữ ô nhập** trong `assets/base.css` (không phần nào khác của file).
- Thời điểm: bản sửa riêng, ngay sau khi merge PRD-20b, trước FIX-40.
- Loại: B (lặp luật ở bốn file, ô mới dễ quên); C (khóa phóng to toàn trang: chặn người mắt kém, hỏng A11y).
- Cái mất đã nhận: trên iPhone và iPad, chữ trong bốn ô thành 16px, to hơn chữ xung quanh.

## 2. Nguyên nhân (đọc code; chưa thử trên iPhone)
Safari iOS phóng to trang khi ô được focus có cỡ chữ dưới 16px. `assets/base.css:386` đã có `@supports (-webkit-touch-callout: none) { input, textarea, select { font-size: max(1em, 1rem) } }`, nhưng selector theo thẻ thua một class. Bốn ô mang `.body-md`/`.body-sm` nên còn 12px ở mobile: `sections/search-drawer.liquid:16`, `sections/main-search.liquid:10`, `snippets/newsletter-form.liquid:57`, `snippets/quantity-input.liquid:39`. `snippets/localization-form.liquid:375` đang tự lặp luật này.

## 3. Cách làm
- `assets/base.css`: tăng độ đặc hiệu của luật trên để thắng một class, ví dụ `:is(input, textarea, select):not([hidden])`. Không `!important`.
- `snippets/localization-form.liquid`: gỡ bản lặp và câu chú thích của nó.
- Không đổi Android và máy tính (luật nằm trong `@supports` riêng của Safari iOS).

## 4. AC
| ID | Tiêu chuẩn | Người kiểm |
|---|---|---|
| N1 | Mọi `input` chữ, `textarea`, `select` của theme: cỡ chữ ≥ 16px khi luật có hiệu lực, ở cả 4 preset chữ. Giả lập bằng cách bỏ điều kiện `@supports` trên bản CSS phục vụ cho phép đo | FQ, 375 |
| N2 | Ô số lượng (ngăn giỏ, trang giỏ, trang sản phẩm) hiện trọn số 4 chữ số ở 16px; 320 và 375 không cuộn ngang | FQ |
| N3 | Ngoài iOS: cỡ chữ các ô không đổi ở 375 và 1440 | FQ |
| A1 | Không thêm `maximum-scale` hay `user-scalable` vào viewport | CR |
| R1 | `git diff assets/base.css` chỉ đổi luật này; theme check 0 error; byte trước/sau | CR |
| N4 | Chạm lần lượt bốn ô trên iPhone: trang không phóng to | CHỜ NGƯỜI |
