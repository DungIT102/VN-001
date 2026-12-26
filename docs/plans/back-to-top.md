# Kế hoạch: back-to-top (nối 5 setting chưa có tác dụng)

## 0. Biên bản
- 2026-12-26: người dùng yêu cầu làm luôn các setting không có tác dụng, song song nếu được. Giải pháp dưới đây do LEAD chọn theo đúng nhãn setting; người dùng chưa duyệt từng chi tiết. Không có thiết kế Figma cho nút này.
- Lợi: setting có sẵn hoạt động thật. Mặc định của setting là TẮT, nên cửa hàng hiện tại không đổi gì.
- 2026-12-26: người dùng chốt: chevron-up, lật bên khi RTL, tự ẩn khi dùng bàn phím ở nơi khác.

## 1. Giải pháp (năm chi tiết đã đổi ở `docs/tasks/back-to-top.md` mục 1; khác nhau thì theo task)
Snippet mới `snippets/back-to-top.liquid`, gọi MỘT dòng trong `layout/theme.liquid` sau `<footer>`, chỉ in khi `settings.back_to_top_enable`. Không JS.
- Phần tử: `<a href="#top">` có tên truy cập, icon mũi tên lên (tìm icon có sẵn trong assets trước). `#top` là hành vi gốc của trình duyệt: lên đầu trang, thứ tự Tab bắt đầu lại từ đầu.
- Hiện sau khi cuộn, chỉ bằng CSS: khung bọc `position: absolute`, mép trên = 100svh + `back_to_top_show_after`, mép dưới = cuối trang, `overflow: clip`, `pointer-events: none`; nút bên trong `position: sticky` ở đáy, `pointer-events: auto`. Trang ngắn thì khung cao 0 nên nút không hiện và trang không dài thêm.

| Lựa chọn | Được | Mất |
|---|---|---|
| **CSS sticky (chọn)** | 0 JS, mọi trình duyệt | nút trượt vào theo cuộn thay vì mờ dần; body cần position: relative |
| JS nghe cuộn hoặc IntersectionObserver | mờ dần được | thêm JS trên mọi trang |
| scroll-driven animation | mờ dần, 0 JS | phải kiểm hỗ trợ của Firefox |

## 2. Setting (đều có sẵn, KHÔNG sửa config/)
back_to_top_enable · _color_scheme · _position (left, right) · _show_after (100–1200 px) · _show_mobile. Ba setting size, bottom_offset, side_offset đã in sẵn biến ở `css-variables.liquid:306-308` (`--stf-back-to-top-size`, `-bottom-offset`, `-side-offset`): dùng các biến đó.

## 3. Ràng buộc
- Không sửa vùng nền tảng (CLAUDE.md §4). Quy tắc `body` đặt trong `{% stylesheet %}` của snippet, giới hạn bằng `:has()` hoặc cách khác không ảnh hưởng khi setting tắt.
- z-index dưới header, drawer, dialog và thanh `sticky-buy` (`snippets/sticky-buy.liquid:125-127`, position fixed ở đáy). Không che thanh này: nêu cách tránh trong task.
- Vùng chạm ≥ 24×24 (cỡ nhỏ nhất 44 khi hợp), viền focus rõ, forced-colors, RTL (logical properties), chữ 200 %.
- Dưới 48em: ẩn hẳn khi `_show_mobile` tắt.

## 4. File
Mới: `snippets/back-to-top.liquid`. Sửa: `layout/theme.liquid` (một dòng), `locales/en.default.json` (một khóa). Cỡ L (file dùng chung), làm ở thư mục nháp.

## 5. AC của block
- B1 bật setting, trang dài: nút ẩn khi chưa cuộn quá mức, hiện khi vượt; bấm thì scrollY = 0.
- B2 tắt setting: HTML trang không có gì thêm. Trang ngắn: chiều cao trang không đổi.
- B3 đủ 8 setting đổi được kết quả nhìn thấy.
- B4 (a11y) axe 0; bàn phím dùng được; sau khi bấm, Tab kế tiếp ở đầu trang. B5 (perf) 0 JS, CLS không đổi.
