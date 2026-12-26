# PRD-26 Trang chủ H4: `press-quotes`, `blog-posts` và trang blog (ĐÃ CHỐT 2026-12-25, người dùng được đổi lại)

## 0. Biên bản chốt
- 2026-12-23, người dùng chốt danh sách section: `press-quotes` (logo làm nút chuyển; khối `_press-quote`: logo, trích dẫn, tác giả, link; Text size Medium/**Large**), `blog-posts` đi sau trang blog (`docs/plans/reference-home-cart.md` mục 2, 3).
- 2026-12-25, lead chốt chi tiết theo quyền đêm 24-12 (hết hạn 07:00 25-12). Người dùng chưa xem bản này.
- **Theme Store (tra 25-12, trang requirements và checklist):** được phép. Checklist đặt "One blog post" lên trang chủ và cần template cho loại trang muốn hiện. Chữ mặc định phải hướng dẫn cách dùng, không lorem ipsum, không nội dung demo: khối mẫu KHÔNG in tên tờ báo hay lời khen giả.

- **2026-12-25, người dùng: tập trung home, collection, product, cart; section, block cần trang khác như blog thì TẠM NGƯNG, để phiên sau.** Còn làm: H4a `press-quotes` (không cần trang khác). Tạm ngưng: H4b (`article-card`, `main-blog`, `main-article`), H4c `blog-posts`, tạo bài blog mẫu. Chỉ mở lại khi người dùng nói.

- 2026-12-25, người dùng: "ok, cứ làm theo đề xuất nhé": H4a theo phương án A.

### Đổi trích dẫn
| Cách | Được | Mất |
|-|-|-|
| **A. Hàng logo là tab, dùng lại `section-tabs.js` của H3 (chọn)** | Đúng ý "logo làm nút chuyển"; không thêm file JS; tắt JS vẫn đọc được | Phải chờ H3 xong; mỗi lúc chỉ thấy một trích dẫn |
| B. Xếp mọi trích dẫn thành lưới, không JS | Nhẹ nhất, đọc hết ngay | Khác điều người dùng đã chốt |
| C. Carousel tự chạy | Có chuyển động | Chữ tự đổi khó đọc, cần nút dừng; nặng nhất |

Phản biện A: cần file tab không gắn với `outfits`. Đã giải quyết 2026-12-25 ở H3 Task.03: `assets/section-tabs.js` (phần tử `section-tabs`, móc `data-tabs-src`, `data-section-tabs`, `data-section-tab-panel`; tắt JS thì section tự lo CSS `:target`). Đổi đề xuất nếu hành vi hai bên khác nhau quá một tham số: khi đó tách file.
KHÔNG tự chuyển trích dẫn.

### Trang blog
| Cách | Được | Mất |
|-|-|-|
| **A. Làm `blog`, `article` cùng đợt rồi mới tới `blog-posts` (chọn)** | Link từ trang chủ dẫn tới trang có giao diện; trả hai mục của F01 | Đợt dài hơn |
| B. Chỉ làm section | Nhanh | Khách bấm vào bài thì gặp trang chưa có giao diện |

## 1. AC của block
- N1 `press-quotes`: ≥ 2 khối có hàng logo, bấm hoặc phím mũi tên đổi trích dẫn; 1 khối thì không in hàng nút; khối không có logo dùng chữ tên báo; khối trống không in ra ngoài editor.
- N2 `blog`: danh sách bài, phân trang, blog trống có câu báo. `article`: ảnh, tiêu đề, ngày, tác giả, nội dung qua `safe-rich-text`, thẻ, bình luận (gửi, lỗi, chờ duyệt, blog tắt bình luận).
- N3 `blog-posts`: đúng số bài mới nhất của blog đã chọn, ngày, trích đoạn, "View all" theo setting; chưa chọn blog hoặc blog trống: chỉ editor thấy hướng dẫn, khách không thấy section.
- N4 Tắt JS: đọc được mọi trích dẫn, mọi bài, gửi được bình luận.
- A1 Trích dẫn là `<blockquote>` + `<figcaption>`; nút logo có tên là tên báo; thẻ bài có MỘT link, tên là tiêu đề bài; axe 0; chữ 200 %, 320 px không cuộn ngang; ngày trong `<time datetime>`.
- P1 Hai section ở vị trí 3 trang chủ: LCP ≤ trang gốc + 0,15 s, Perf ≥ 91, CLS ≤ 0,01 khi đổi trích dẫn (các trích dẫn chung một ô lưới, cao bằng bản dài nhất). Trang bài viết: ảnh đầu là LCP, không lazy.
- S1 Bình luận, tên người gửi, thẻ in bằng `escape` hoặc filter của Shopify; form bằng `{% form 'new_comment', article %}`.
- R1 Không sửa nền tảng; theme check, `validate_theme` sạch.

## 2. File
| File | Trách nhiệm |
|-|-|
| `sections/press-quotes.liquid`, `blocks/_press-quote.liquid` | hàng logo, một trích dẫn |
| `sections/main-blog.liquid`, `templates/blog.json` | trang danh sách bài |
| `sections/main-article.liquid`, `templates/article.json` | trang bài viết, bình luận |
| `sections/blog-posts.liquid` | bài mới trên trang chủ |
| `snippets/article-card.liquid` | thẻ bài dùng chung cho trang blog và trang chủ |
| `locales/en.default.json`, `en.default.schema.json` | nhóm `press_quotes`, `blogs`, `blog_posts` |

Dùng lại: `header-text`, `scroll-row`, `pagination`, `safe-rich-text`, `image-loading`, `social-meta`.

## 3. Setting
- `press-quotes`: `text_size` Medium / **Large** · `color_scheme`. `_press-quote`: `title` (tên báo; chữ của nút khi thiếu logo) · `logo` · `quote` richtext · `author` · `link`.
- `blog-posts`: `blog` · `posts_to_show` 3–9, **6** · `show_date` · `show_excerpt` · `show_view_all` · `color_scheme`.
- `main-blog`: `show_date`, `show_author`, `show_excerpt`. `main-article`: `show_date`, `show_author`.

Lý do 7 setting của press-quotes: text_size (câu dài và ngắn cần cỡ khác nhau theo section, giá trị trỏ về preset chữ có sẵn); color_scheme (chọn màu từng section như các section khác); title, logo, quote, author, link (nội dung riêng của từng trích dẫn, không có setting toàn cục tương ứng).

## 4. Thứ tự
H3 xong → H4a `press-quotes` (t01-02, t03 nối tab) → H4b `article-card` + `main-blog` + `main-article` → H4c `blog-posts` → perf chung → tài liệu.
Cần ở store dev: một blog có 7 bài, có bài không ảnh, có bài bật bình luận. Tạo dữ liệu này là việc trên admin: hỏi người dùng trước.
