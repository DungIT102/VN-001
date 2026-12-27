# Blog, bài viết, mật khẩu, thẻ quà tặng (F01 phần còn lại) — ĐÃ CHỐT 2026-12-27

## 0. Biên bản chốt
- **2026-12-27, người dùng "ok"** cho cả hai câu: (1) cách làm và thứ tự ở mục 1–7, gồm phần làm thêm F09, F13, F15, F20, `blog-posts`; (2) lead tạo dữ liệu thử trên store dev: blog "QA Journal", 7 bài công khai, bật bình luận; XÓA trước staging. Chưa cho phép: F18, F19, F27 (vùng nền tảng hoặc cần bàn), F14, F16 (chờ người dùng cung cấp).
- 2026-12-27, người dùng mở lại phạm vi: "Hãy phân tích và dựa vào đó xây dựng đủ các phần việc còn lại Blog, bài viết, mật khẩu, thẻ quà tặng".
- Mẫu: 4 video 27-12 trong `Desktop/test-iphone 8 plus themes` (`blog_Bài viết__*`, `Đăng nhập__*`). KHÔNG có mẫu cho trang mật khẩu và thẻ quà tặng. Không đo pixel từ video, giá trị lấy từ token.
- Phần blog thay mục tương ứng của `home-h4.md` (H4b, H4c) khi được chốt.
- Theme Store (đọc requirements 2026-12-27): `article.json`, `blog.json`, `password.json`, `gift_card.liquid` BẮT BUỘC. Không thấy mục cấm với các phần dưới.

## 1. Video cho thấy gì
| Vùng | Video | Đề xuất |
|-|-|-|
| Trang blog | tiêu đề giữa; bài nổi bật (ảnh trái, chữ phải; điện thoại xếp dọc); hàng Oldest / Newest; lưới 3 cột, điện thoại 1 cột; mỗi thẻ có ảnh, tiêu đề, ngày, "Read more" | theo video, giữ hàng Oldest / Newest; thêm trích đoạn (Theme Store bắt buộc) và phân trang |
| Bài nổi bật | là bài 28-10 trong khi bài mới nhất là 19-11; bài đó lặp lại trong lưới | merchant chọn bài, để trống thì lấy bài mới nhất; chỉ hiện ở trang 1; không lặp trong lưới |
| Trang bài viết | tiêu đề và ngày ở giữa; ảnh tràn ngang; chữ cột hẹp; tác giả kèm ảnh; hàng Prev, lưới, Next; dải 3 biểu tượng | theo video; hết bài thì không in Prev hoặc Next (video vòng về "First"); thêm bình luận (bắt buộc, video không có) |
| Tài khoản | bảng `<shopify-account>`: đăng nhập, Orders, Profile, Blogs, Contact, About us; trang nhập mã, hồ sơ, đăng xuất do Shopify dựng | header đã có component (`sections/site-header.liquid:159`); không viết code; các mục menu do merchant đặt trong admin |

**Hàng Oldest / Newest: GIỮ** (người dùng 2026-12-27: "Nút Oldest và Newest là lọc bài viết mới và bài cũ thôi nhé"; "chỉ thay đổi bài viết ở dưới thôi chứ không load lại trang và nhảy lên đầu như trong video").

## 2. Cách làm nút Oldest / Newest
Hai link; JS chặn cú bấm, chỉ thay danh sách bài và phân trang, bài nổi bật và vị trí cuộn giữ nguyên, focus ở lại nút, vùng live báo thứ tự mới một lần, địa chỉ đổi theo để Back và chia sẻ link đúng. Cần JS vì CSS không lấy được bài ở trang khác. Tắt JS: link tải lại trang.
Nguồn dữ liệu, thử trên store trước khi viết (tài liệu object blog không ghi cách sắp xếp):
| Cách | Được | Mất |
|-|-|-|
| **A. Lấy lại section với ?sort_by (thử trước)** | Đúng thứ tự khi blog có nhiều trang; JS ít | Chưa biết Shopify có hỗ trợ |
| B. Lấy từ trang cuối rồi đảo bài và phân trang | Vẫn đúng thứ tự toàn blog | JS nhiều hơn; tắt JS chỉ có Newest; lượt đầu của Oldest có thể ít bài |
| C. Chỉ đảo các bài đang hiện | Dễ nhất | SAI thứ tự khi blog có từ 2 trang: loại |

AC thêm: bấm nút không có lượt tải trang; scrollY đổi 0 px; focus giữ ở nút; mạng lỗi thì đi theo link thường; bấm nhanh hai nút thì kết quả là lần bấm cuối.

## 3. File dự kiến
| File | Trách nhiệm |
|-|-|
| `snippets/article-card.liquid` | thẻ bài, dùng ở trang blog và trang chủ |
| `sections/main-blog.liquid`, `templates/blog.json` | danh sách bài, bài nổi bật, phân trang, blog trống |
| `sections/main-article.liquid`, `templates/article.json` | bài viết, tác giả, bài trước và sau, `structured_data` |
| `snippets/article-comments.liquid` | danh sách và form bình luận, phân trang |
| `sections/blog-posts.liquid` | bài mới trên trang chủ |
| `layout/password.liquid`, `sections/main-password.liquid`, `templates/password.json` | logo, thông báo của cửa hàng, đăng ký email, form mật khẩu trong `<details>` |
| `templates/gift_card.liquid` | số dư, mã, QR 120 px trở lên, Apple Wallet, hết hạn hoặc vô hiệu, nút chép mã và in; không header, footer |
| `locales/en.default.json`, `en.default.schema.json` | nhãn |

Dùng lại: `rich-text`, `safe-rich-text`, `pagination`, `image-loading`, `newsletter-form`, `trust-icons`, `button`, `icon`.
JS mới: một file nhỏ cho nút Oldest / Newest, chỉ nạp ở trang blog; nút chép mã và thư viện QR của Shopify ở trang thẻ quà tặng.

## 4. Setting dự kiến
- `main-blog`: `featured_article`, `show_featured`, `show_date`, `show_author`, `show_excerpt`, `color_scheme`.
- `main-article`: `show_date`, `show_author`, `show_navigation`, `color_scheme`.
- `blog-posts`: `blog`, `posts_to_show` (3–9, 6), `show_date`, `show_excerpt`, `show_view_all`, `color_scheme`.
- `main-password`: `heading`, `show_signup`, `color_scheme`. Thẻ quà tặng: không setting riêng.

## 5. AC khung
- N: đủ dữ liệu bắt buộc của Theme Store cho từng trang; bình luận gửi, lỗi, chờ duyệt, blog tắt bình luận; mật khẩu sai báo lỗi và giữ form mở; thẻ hết hạn, vô hiệu, còn số dư.
- P: trang blog và bài viết Perf ≥ 91, LCP ≤ 2,5 s, CLS ≤ 0,1, mobile và desktop; ảnh đầu không lazy.
- A: axe 0, Lighthouse A11y 100; đúng một H1; tên link là tiêu đề bài; bàn phím; 320 px và chữ 200 % không cuộn ngang.
- S: mọi chữ do khách nhập (bình luận, tên) đi qua `escape` hoặc filter của Shopify; security-engineer rà.
- R: không sửa vùng nền tảng (layout `password.liquid` là file mới, dùng lại `base.css`, `css-variables`).

## 6. Thứ tự và dữ liệu
FIX-78 xong → trang blog và bài viết → `blog-posts` → mật khẩu → thẻ quà tặng → kiểm chung → tài liệu.
Cần trên store thử: một blog có ít nhất 7 bài (một bài không ảnh), bình luận bật. `/blogs/news` hiện trả 404 vì theme thiếu `blog.json` hoặc store chưa có blog: CHƯA TRA là cái nào. Thẻ quà tặng xem bằng bản xem trước của theme editor.

## 7. Còn thiếu ngoài bốn trang (lead rà 2026-12-27, người dùng: "Còn thiếu gì thì tự phân tích và đề xuất thêm nhé")
Đối chiếu audit 23-12 với code hiện tại bằng Grep, chưa mở trang thật.
| Mã | Thiếu | Bằng chứng | Đề xuất |
|-|-|-|-|
| F09 | Bộ lọc ở trang tìm kiếm | sections/main-search.liquid không gọi facet-filters | làm, dùng lại bộ lọc của collection |
| F13 | Section Featured product, có @app | không section nào chọn sản phẩm nổi bật | làm, dùng lại khối của trang sản phẩm |
| F15 | Dữ liệu cho Google (structured_data) | 0 kết quả trong sections, snippets, blocks, layout | làm ngay cùng đợt, rất nhỏ |
| F20 | Form người nhận thẻ quà tặng không in lỗi | product-form.liquid không có form.errors | làm cùng trang thẻ quà tặng |
| F18 | drawer_menu, secondary_menu, customer_account_menu chưa có mặc định | sections/site-header.liquid:688-700 | bàn: đặt mặc định có thể làm menu hiện trùng |
| F19, F27 | 9 placeholder mạng xã hội; chữ nghiêng chỉ nạp cho font body | config/settings_schema.json; css-variables.liquid:218 | vùng nền tảng: cần người dùng cho phép |
| F14, F16 | URL hỗ trợ example.com; preset tên Preset 1-4, chưa có listings/ | settings_schema.json:7-8; settings_data.json:178 | trước khi nộp, cần người dùng cung cấp |

Thứ tự đề xuất: đợt 1 blog, bài viết, F15 · đợt 2 mật khẩu, thẻ quà tặng, F20 · đợt 3 blog-posts, F13 · đợt 4 F09 · kiểm tổng.

## Biên bản bổ sung 2026-12-27 (người dùng)
Nguyên văn: "Phần bài viết nào new và old trong setting cho setting số ngày đăng bài vượt quá thì là old và new nhé". Nối với lời trước: "Nút Oldest và Newest là lọc bài viết mới và bài cũ thôi nhé".
- **Newest / Oldest là BỘ LỌC theo tuổi bài**, thay cho sắp xếp: Newest = bài đăng trong N ngày; Oldest = bài đăng quá N ngày. Vẫn giữ: không tải lại trang, không nhảy lên đầu.
- Setting mới ở `main-blog`: số ngày N, `range` 5 đến 365, bước 5, mặc định 30.
- Mặc định của lead, đổi được: mở trang thì hiện mọi bài, chưa nút nào được chọn; bấm lại nút đang chọn thì về mọi bài; Newest xếp mới trước, Oldest xếp cũ trước; blog không có bài nào còn mới thì không in hai nút.
