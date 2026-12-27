# blog-article: lịch sử cũ (tách khỏi blog-article.md 2026-12-27 vì trần kích thước)

- 2026-12-27: lập lần đầu.
- 2026-12-27, lead: câu 1, 2, 5, 6 theo mặc định; câu 3 đã làm; câu 4 người dùng "Đồng ý" (bình luận thử, đổi chế độ bình luận, tạm ẩn bài; chỉ blog QA Journal). Chấp nhận file 22 KB vì gộp hai trang.
- 2026-12-27 15:0x, lead: BỎ `trust-icons` khỏi `article.json` vì `sections/footer-group.json` đã in dải này ở mọi trang (video cũng vậy). Câu hỏi cho security-engineer: link trong bình luận có cần `rel=nofollow ugc`, bình luận rất dài chạm giới hạn vòng lặp của `safe-rich-text`.
- 2026-12-27, code-reviewer 01a: 0 P0/P1, 5 P2. Lead: P2-1 bài nổi bật chỉ nhận khi thuộc blog đang xem; P2-3, P2-4 sửa; P2-2 chốt sau T00; P2-5 giữ, ghi nợ. Sửa chung một lượt sau T00.
- 2026-12-27, security-engineer (đọc code, 39/39 mẫu ngoài Shopify): 0 P0/P1, 3 P2. Lead nhận cả ba: (a) link trong bình luận thêm `rel="nofollow ugc noopener"`, chỉ ở `article-comments.liquid`; (b) bình luận quá 200 dấu `<` thì in `strip_html | escape`; (c) `gift_card.liquid` thêm `noindex, nofollow`. AC-T01c-N4 đọc là: 0 email của NGƯỜI KHÁC trong HTML (điền sẵn email của chính khách đăng nhập thì được). Còn: gửi thật, `&` không thành `&amp;amp;`.
- 2026-12-27, lead: trần CSS `main-article` và `article-comments` (ước tính, chốt sau lần đo đầu) đặt lại 2,4 KB mỗi file; số đo 2.302 và 1.986 B, chủ yếu do tên lớp dài và đủ trạng thái a11y. `nav` trùng tên khi hai section cùng trang: chỉ ở fixture, ghi nợ.
- 2026-12-27, liquid-builder sửa xong P2 (rel link bình luận, trần 200 dấu `<`, bài nổi bật đúng blog, trích đoạn, chú thích): 39/39 mẫu, theme check 0 error, validate VALID. Còn trên trang thật: dạng `article.handle` của bài chọn khác blog.
- 2026-12-27, code-reviewer 01b, 01c CSS: 0 P0/P1, 4 P2, lead nhận cả bốn. Ba P2 CSS giao css-builder. P2-4: thêm `info` cho setting `show_navigation` của `main_article`: "Includes the link back to the blog." (liquid-builder, chung lượt noindex trang thẻ).
- 2026-12-27, css-builder sửa ba P2 và một lỗi thật: 320 px chữ 200 %, hàng Prev/Next cuộn ngang 12 px; nay 0. main-article 2.324 B, article-comments 1.957 B.
- 2026-12-27, task-planner: Task.00 = B; viết lại Task.03, DOM §3, gỡ phần cách A; thêm câu 7–9. Chờ lead duyệt.
