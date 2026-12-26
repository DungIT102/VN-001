# Kế hoạch: reveal-on-scroll (nối animations_enable, animations_reveal_on_scroll)

## 0. Biên bản
- 2026-12-26, người dùng: "Đồng ý làm 5 nhóm theo đề xuất. Còn 6 setting chưa dùng tạm thời giữ lại". Làm: animations_enable (công tắc chung), animations_reveal_on_scroll. `animations_style`, `animations_page_transition` GIỮ trong schema, KHÔNG làm. Không sửa `config/`.
- Hai setting mặc định BẬT, nên hiệu ứng có ngay trên mọi cửa hàng. Không có thiết kế Figma.
- 2026-12-26: người dùng chốt: trượt 24 px, chấp nhận dải nền; bốn section có cột dính hoặc hộp thoại đứng yên.

## 1. Giải pháp (đã chỉnh ở `docs/tasks/reveal-on-scroll.md` mục 1, 2; khác nhau thì theo task)
Chỉ CSS, không JS: `animation-timeline: view()` trong `@supports`; trình duyệt không hỗ trợ thì nội dung hiện bình thường. Chỉ khi cả hai setting bật và `prefers-reduced-motion: no-preference`.
- **Chỉ trượt nhẹ lên bằng transform, KHÔNG mờ dần.** Chữ đang mờ có thể trượt tương phản khi axe, Lighthouse chấm; a11y là ưu tiên 1.
- Bỏ qua các section đầu trang (ảnh LCP) và mọi section có phần tử `position: fixed` hoặc `sticky` bên trong: transform trên cha làm hỏng fixed (đã biết: `snippets/sticky-buy.liquid:125`, `snippets/cart-sheet.liquid:57`; sticky ở main-product, image-with-text, shop-the-image, shoppable-gallery, product-set). task-planner lập danh sách đủ và chọn cách nhắm an toàn.

| Lựa chọn | Được | Mất |
|---|---|---|
| **CSS view() chỉ trượt (chọn)** | 0 JS, không chạm LCP, không giảm tương phản | trình duyệt cũ không có hiệu ứng; hiệu ứng nhẹ |
| CSS view() mờ + trượt | rõ hơn | rủi ro điểm a11y |
| JS IntersectionObserver | mọi trình duyệt | JS trên mọi trang; JS lỗi thì nội dung có thể ẩn |

## 2. File
Mới: một snippet (tên theo quy ước), gọi một dòng trong `layout/theme.liquid` (block back-to-top cũng thêm một dòng ở đó: lead gộp). Không sửa `base.css`. Cỡ L, thư mục nháp.

## 3. AC của block
- B1 bật cả hai: section dưới màn hình đầu trượt vào; tắt một trong hai: HTML và CSS không có gì thêm.
- B2 reduced-motion hoặc không hỗ trợ: nội dung hiện đủ, không dịch chuyển.
- B3 thanh mua dính, sheet giỏ, cột dính, dialog, neo liên kết chạy như trước.
- B4 (a11y) axe 0 ở đầu, giữa, cuối trang; Lighthouse a11y 100. B5 (perf) LCP không chậm hơn quá 0,1 s, CLS không tăng, không cuộn ngang.
