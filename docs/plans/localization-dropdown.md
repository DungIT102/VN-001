# Kế hoạch: localization-dropdown (PRD-06b)

## 0. Biên bản chốt
- 2026-12-17, góp ý test tay của người dùng (nguyên văn): "Phần chọn ngôn ngữ thì làm một cái dropdown (có phần tìm kiếm nha) luôn không làm drawer ở rìa ra nữa. Khi ở mobile thì ẩn luôn và sử dụng lựa chọn ở phần menu. Bỏ đơn vị đ và các đơn vị của các ngôn ngữ khác tương tự nha". Người dùng "Ok" phương án A và ba mặc định.
- **A (chọn): một danh sách dùng chung.** Giữ `<dialog>` của `localization-form`; từ 48em hiện thành dropdown neo dưới nút; dưới 48em mở từ menu như hiện tại.
  - Được: không nhân đôi danh sách; giữ Esc, bấm ngoài để đóng, trả focus của `overlay-dialog`.
  - Mất (chấp nhận): trang khóa cuộn khi dropdown mở; trình duyệt không hỗ trợ CSS anchor positioning vẫn thấy drawer cũ.
- B (loại): popover riêng cho header. Danh sách in hai lần ở mọi trang (~170 node với 29 nước, tăng theo số nước).
- Ba mặc định đã nhận: (1) bỏ ký hiệu tiền CHỈ trong bộ chọn ("VND ₫" → "VND"), giá sản phẩm giữ theo cài đặt cửa hàng; (2) bộ chọn ở footer đổi theo: desktop là dropdown, tự mở lên trên khi thiếu chỗ; (3) ô tìm kiếm hiện khi có ≥ 8 lựa chọn.
- Đã nói với người dùng: mobile ẩn nút ở header, trừ khi cửa hàng không gán menu nào (`always_visible`); desktop bỏ nút trùng trong menu drawer.
- 2026-12-17, lead duyệt G2a (chi tiết kỹ thuật trong phạm vi phương án A, chưa phải lời chốt riêng của người dùng; báo người dùng ở nghiệm thu), D1–D6 của `docs/tasks/localization-dropdown.md`: ô tìm kiếm nằm ngoài `<form>`; script `type="module"` (tối đa 1 request, HTML có thể có 2 thẻ); hộp có ô tìm kiếm cao CỐ ĐỊNH thay cho "cao tối đa" ở §4 (để không nhảy chỗ khi lọc); JS đặt thêm `autofocus` cho ô tìm kiếm khi dùng chuột (mở rộng "chỉ lọc" ở §6b), cảm ứng thì focus ở nút đóng; tiêu đề và nút đóng vẫn hiện, gọn một hàng.
- 2026-12-17, người dùng "Đồng ý": nâng trần CSS của `localization-form` từ 4.400 (ước tính) lên 4.700 B min sau lần đo đầu (4.548 B), giữ luật chống iPhone tự phóng to ở ô tìm kiếm.
- 2026-12-17, người dùng (test tay, nguyên văn): "Lựa chọn khu vực ở menu ở desktop vẫn giữ lại nhé. Chưa có tìm kiếm. Ở mobile ẩn menu chữ đi nữa nhé". Hệ quả: (a) BỎ việc ẩn nút trong menu drawer từ 48em (thay D3 và vế cuối AC-B3); trên desktop nút trong menu hiện như cũ, hộp mở neo vào chính nút đó; (b) ô tìm kiếm: làm ở t03-04 như kế hoạch; (c) chữ "Menu" cạnh icon ở header ẩn dưới 48em, nút vẫn có tên cho trình đọc màn hình: task nhỏ `t02b` trong cùng block (thêm file `sections/site-header.liquid`).
- Thay quyết định 2026-12-01 của `docs/plans/localization.md` (drawer phải, chưa có tìm kiếm, "mã + ký hiệu", 0 JS).

## 1. AC của block
- AC-B1 (N) Ở 1440, bấm nút ở header – Thì danh sách mở thành dropdown sát dưới nút, nằm trọn trong viewport, không phủ nền tối; chọn nước hoặc ngôn ngữ thì form submit như cũ.
- AC-B2 (N) Ở 1440, nút ở footer mở dropdown, tự lật lên khi thiếu chỗ bên dưới.
- AC-B3 (N) Ở 375, header không có nút (trừ `always_visible`); nút trong menu mở danh sách như trước. Từ 48em, nút trong menu vẫn có và mở dropdown neo vào chính nó (đổi 2026-12-17).
- AC-B4 (N) Nút và danh sách chỉ in mã tiền tệ, không ký hiệu, kể cả chữ cho trình đọc màn hình.
- AC-B5 (N) ≥ 8 lựa chọn (nước + ngôn ngữ) thì có ô tìm kiếm. Gõ tên nước, mã tiền tệ hoặc tên ngôn ngữ: lọc ngay, không phân biệt hoa thường và dấu. Không khớp: hiện thông báo. Đóng rồi mở lại: danh sách đầy đủ. Enter trong ô tìm kiếm KHÔNG submit form.
- AC-B6 (A) Ô tìm kiếm có nhãn; số kết quả hoặc "không có kết quả" báo qua live region; Tab, Esc, trả focus đúng; axe 0; vùng chạm ≥ 24×24; dùng được ở 320 px và zoom 400%.
- AC-B7 (P) JS tìm kiếm ≤ 0,6 KB gz (trần ước tính, chốt sau lần đo đầu); không tăng số lần in danh sách; CLS 0.
- AC-B8 (A/P) Không JS: danh sách vẫn mở được như hiện tại và không hiện ô tìm kiếm.

## 2. File
| File | Việc | Agent |
|---|---|---|
| `snippets/localization-form.liquid` | markup, ô tìm kiếm, thẻ nạp JS | liquid-builder; css-builder chỉ `{% stylesheet %}` và ghi chú CSS |
| `assets/localization-search.js` | mới: custom element lọc danh sách | js-builder |
| `locales/en.default.json` | chuỗi tìm kiếm; bỏ `symbol` khỏi `currency`, `toggle_label` | liquid-builder |
| `snippets/menu-drawer.liquid` | chỉ khi không thể ẩn nút desktop từ snippet localization (có luật `:has(> .localization-form__trigger--drawer)`) | css-builder |
KHÔNG sửa `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js`, base.css. Không setting mới.

## 3. Hợp đồng DOM/JS
- Mỗi nút có `anchor-name` riêng theo `section_id`; dialog cùng `section_id` neo vào đó. Giá trị theo instance đi qua custom property (tầng 5).
- `<localization-search>` bọc ô tìm kiếm và danh sách; lọc bằng thuộc tính `hidden` trên `<li>`; reset khi nhận `overlay:close`. Không truy vấn class nội bộ: dùng `data-*`.
- Ô tìm kiếm ẩn mặc định, JS bật lên. Dọn bằng `AbortController`.

## 4. CSS (tầng 3, trong snippet)
Dropdown nằm trong `@media (min-width: 48em)` và `@supports` anchor positioning; ngoài đó giữ giao diện hiện tại. Rộng cố định theo token, cao tối đa + cuộn trong danh sách, nền theo scheme, bóng token, backdrop trong suốt. Danh sách không được thừa hưởng màu chữ trong suốt của header. Không `!important`: kiểm độ đặc hiệu so với `.overlay-dialog--drawer-end`.

**Đã thử thật (lead, 2026-12-17, trang HTML rời, Chromium 159, Firefox 159, WebKit 27.2):** `<dialog>` mở bằng `showModal()`, `position: fixed; inset: auto; margin: 0; position-area: block-end span-inline-start` + `position-anchor` trỏ `anchor-name` của nút trong header sticky: cả 3 engine đặt hộp sát dưới nút, thẳng mép phải, đúng cả khi header đã dính. Nút ở cuối trang: `position-try-fallbacks: flip-block` lật lên đúng.
Bẫy thấy được: nút sát lề TRÁI (footer) với `span-inline-start` bị bóp còn ~46 px vì `max-width` mặc định của dialog co theo vùng neo, nên `flip-inline` không kích hoạt. Phải có chiều rộng không co (overlay-dialog đã đặt `max-width: none`) hoặc chọn hướng theo vị trí nút; AC phải đo chiều rộng thật của hộp ở footer. Ngoài ra `--stf-od-from: translateX(100%)` của drawer phải đổi cho dropdown.

## 5. Phạm vi ảnh hưởng
Header, footer, menu drawer ở mọi trang. Kiểm: header trong suốt/đặc, drawer Sidebar và Below, footer, 4 scheme, `always_visible`.

## 6. Kiểm thử
Chromium, Firefox, WebKit ở 1440/768/375/320. Xác minh hỗ trợ anchor positioning trên bản trình duyệt trong `tools/`; engine không hỗ trợ phải ra giao diện dự phòng. Store dev có 29 nước, 1 ngôn ngữ: nhánh nhiều ngôn ngữ là CHƯA KIỂM nếu không thêm ngôn ngữ.

## 6b. Module và trách nhiệm
`localization-form`: markup và hình thức bộ chọn. `localization-search.js`: chỉ lọc. `overlay-dialog`: mở/đóng/focus, dùng nguyên trạng.
