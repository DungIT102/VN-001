# FIX-74: một ảnh thì không báo là "slide 1 of 1"

Cỡ S. Mức P2, `docs/refactor-backlog.md` ngày 2026-12-26 14:45 mục (1) và (1b). Lead lập theo quyền tự nhận đề xuất (người dùng, 22:24 2026-12-26, tới 07:00 27-12).

## Dữ kiện
- `snippets/carousel.liquid:10, 99`: khi `count <= 1` thì gốc không có `aria-roledescription="carousel"`, không nút, không script.
- Slide bên trong vẫn in `role="group" aria-roledescription="slide" aria-label="1 of 1"`: `blocks/_product-media.liquid:106-112` (chỉ bố cục lưới đã bỏ `aria-roledescription`, còn nhãn "1 of 1") và `:153-154` (hộp phóng to), `sections/quick-view.liquid:80, 94`.
- `snippets/slide-frame.liquid` đã xử lý khi `slide_count` là 1; dùng làm mẫu.
- `snippets/carousel.liquid:98`: gốc có `role="region"` trừ khi `landmark: false`. `sections/slideshow.liquid` không truyền `landmark`, nên banner một ảnh vẫn là vùng tên "Slideshow".

**Điều phối (viết):** Sửa: `blocks/_product-media.liquid`, `sections/quick-view.liquid`, `sections/slideshow.liquid` ở nháp · Đọc: `snippets/carousel.liquid`, `snippets/slide-frame.liquid`, `assets/carousel-slider.js` · Trang thật: không · Chờ: -
**Điều phối (đo):** cùng file ở thư mục chính · Trang thật: có · Chờ: phần viết

## AC
| Mã | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| N1 | 1 media: slide không có `role`, `aria-roledescription`, `aria-label`; các thuộc tính `data-*` và class giữ nguyên. Áp cho trang sản phẩm (trượt, lưới), hộp phóng to, xem nhanh | HTML trên trang thật | liquid-builder |
| N2 | ≥ 2 media: HTML của ba nơi giống hệt bản cũ (`dev` c3a5b281) | so chuỗi trước, sau trên cùng sản phẩm | liquid-builder |
| A1 | 1 media: tên ảnh lấy từ `alt`, nút phóng to vẫn có tên; axe 0 vi phạm mọi mức trong vùng media và trong xem nhanh | axe, Chromium, 375 và 1440 | a11y-auditor |
| A2 | Slideshow 1 slide: gốc không phải landmark (`role="group"`, còn tên "Slideshow" thì được); trang có thêm một slideshow khác thì axe `landmark-unique` không báo. ≥ 2 slide: giữ `region` | axe trên trang thử | a11y-auditor |
| A3 | Đổi biến thể từ nhiều ảnh sang 1 ảnh rồi ngược lại: nhãn đúng theo số ảnh mỗi lần, focus không đổi | trang thật | a11y-auditor |
| P1 | 0 byte JS, 0 byte CSS thêm | git diff | code-reviewer |
| R1 | theme check 0 lỗi, không tăng cảnh báo LiquidComplexity; không đổi `carousel.liquid`, JS, locale | theme check, git diff | code-reviewer |

## Lịch sử
- 2026-12-26 23:34: Lead chốt A2: đạt khi gốc không phải landmark và landmark-unique sạch; tên trên role=group là hợp lệ, không sửa carousel.liquid. Đo trang thật, Chromium, 375 và 1440: N1 (qa-one-image: trượt, lưới, hộp phóng to, xem nhanh), N2 (qa-eleven-sizes, 15 thẻ slide giống bản cũ), A1 axe 0, A2 (index.qa-banner: bản cũ axe báo landmark-unique, bản mới 0) ĐẠT. theme check 0 lỗi, validate_theme 3 file VALID. A3 CHƯA KIỂM: store không có sản phẩm mà một màu có 1 ảnh, màu khác nhiều ảnh. MIXED (1 ảnh kèm video) SKIP.
- 2026-12-26 23:35: code-reviewer: 0 P0, 0 P1, 3 P2; R1 đến R4 ĐẠT. P2-1: đã sửa câu A2 cho một nghĩa. P2-2 (nhãn nút 'Zoom image 1 of 1', 'Play video 1 of 1' cần khóa locale không số) và P2-3 (slideshow rỗng vẫn là region) ghi backlog.
- 2026-12-26 23:37: Tài liệu xong (6 file). XONG-NỢ-KIỂM: A3, 1 ảnh kèm video, Firefox, WebKit, NVDA/VoiceOver.
