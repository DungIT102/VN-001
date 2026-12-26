# PRD-31 Trang 404, about, contact, FAQs và trang chính sách (F01 một phần)

## 0. Biên bản chốt
- **2026-12-25 tối, người dùng: "có"** cho đề xuất cách A của lead kèm ba mặc định dưới đây. Mở lại phạm vi trang tạm ngưng 25-12, CHỈ cho sáu trang này (blog, bài viết, mật khẩu, thẻ quà tặng vẫn tạm ngưng).
- Nguồn giao diện: 12 video `Desktop/test-iphone 8 plus themes` (404, about-us, Contact-us, FAQS, terms-of-service, shipping-policy; desktop và mobile). Không có Figma: giá trị lấy từ token của theme, không đo pixel từ video.
- **Ba mặc định đã duyệt:** (1) nhãn ô nhập hiện phía TRÊN ô (khác video, vì chữ mờ mất khi gõ); (2) xây SAU PRD-28, PRD-29, PRD-30; (3) người dùng tự tạo trang About, Contact, FAQs và hai chính sách trong admin khi lead báo tới lượt.
- Theme Store (đọc 2026-12-25): `404.json`, `page.json`, `page.contact.json` BẮT BUỘC; 404 có câu báo rõ và lối đi tiếp; page có `page.title`, `page.content`; phải có template riêng cho form liên hệ. Không thấy mục cấm.
- Trang chính sách: không có loại template `policy` (tài liệu Templates); `request.page_type` có giá trị `policy`. Shopify dựng nội dung qua `content_for_layout`; theme chỉ chỉnh kiểu.

| Cách | Được | Mất |
|-|-|-|
| **A. Dùng lại section có sẵn (chọn)** | Ít file, một bộ setting, phần mới dùng được ở mọi trang | Banner mang tên "Slideshow", kéo theo JS slideshow |
| B. Mỗi trang một section riêng | Tên khớp trang | Lặp code, đổi kiểu sửa nhiều nơi |

Điều khiến đổi hướng: đo thấy JS slideshow làm trang about/contact chậm rõ thì bàn tách section banner.

**Sửa sau khi task-planner tra code (lead, 2026-12-25, đã báo người dùng):** (a) `trust-icons` ĐÃ xếp dọc sẵn trên điện thoại, đúng kết quả mong muốn ở trang liên hệ: bỏ `mobile_layout`, không sửa file này; (b) slideshow một slide KHÔNG nạp JS slideshow, nên cái mất đã nêu ở cách A không còn; (c) một slide còn nhiễu trình đọc màn hình: sửa thuộc tính ở `snippets/carousel.liquid`, `snippets/slide-frame.liquid`; (d) hai form cùng trang phân biệt bằng CSS `:target`, `contact-form` không đặt được ở trang sản phẩm (trùng form báo có hàng); (e) khi gửi lỗi, Shopify chỉ bảo đảm trả lại email và lời nhắn.

## 1. Cấu trúc
| Template | Section theo thứ tự |
|-|-|
| `404.json` | `rich-text` (H1, câu báo, nút tới `/collections/all`; khoảng trống Lớn) |
| `page.json` | `main-page` |
| `page.about.json` | `slideshow` (một `_slide-video`, H1) → `image-with-text` (3 hàng, `alternate`) → `rich-text` → `contact-form` → `main-page` |
| `page.contact.json` | `slideshow` (một `_slide-image`, H1, thấp) → `trust-icons` (3 mục, xếp dọc trên điện thoại) → `contact-form` → `main-page` |
| `page.faq.json` | `faq` (tiêu đề là H1) → `main-page` |

Ở ba template sau, `main-page` tắt "Hiện tiêu đề" để chỉ có một H1; section không in gì khi trang trống nội dung và tiêu đề tắt.

**Section mới**
- `main-page` (chỉ template `page`): `page.title` (H1), `page.content` qua snippet `rich-text`. Setting: `show_title` (bật), `text_width` (Hẹp / Vừa / Rộng, cùng giá trị với section `rich-text`), `color_scheme`. `info` của `show_title` nhắc trang vẫn cần một tiêu đề chính.
- `contact-form` (mọi template trừ `product`, không ở header/footer/overlay): khối `header-text` static cho tiêu đề và mô tả; form `contact`: tên, email (bắt buộc), điện thoại, lời nhắn. Setting: `show_phone` (bật), `button_label` (trống thì dùng chữ có sẵn), `terms` (richtext, dòng dưới nút, trống thì ẩn), `color_scheme`. Không cho xóa ô email: Shopify bắt buộc.
- `policy-styles` (snippet, chỉ CSS): layout render khi `request.page_type == 'policy'`.

**Bổ sung vào section có sẵn (không đổi id, không đổi mặc định cũ)**
- `rich-text`: `spacing` select Nhỏ / Vừa / Lớn; mặc định đúng khoảng cách hiện tại.
- `slideshow`: `image_size` thêm `medium`, `small`; preset thứ hai "Banner" có một slide, tắt tự chạy.

## 2. AC của block
- N1 Mỗi template mở được, đúng thứ tự section, mỗi trang đúng MỘT `h1` (gồm cả khi có và không có `page.content`).
- N2 Form: gửi đúng → câu thành công; sai hoặc thiếu email → câu lỗi, giữ lại email và lời nhắn (tên, điện thoại nếu Shopify trả lại); hai form cùng trang không trùng id và chỉ form đã gửi báo trạng thái; ô điện thoại ẩn/hiện theo setting; chữ khách gõ được escape khi in lại.
- N3 Section cũ (`rich-text`, `slideshow`, `trust-icons`) với dữ liệu đã lưu: giao diện 0 khác.
- N4 Trang chính sách: tiêu đề giữa, cột nội dung hẹp, bảng rộng không làm trang cuộn ngang ở 320 px.
- A1 axe 0 mọi mức; nhãn luôn hiện, `autocomplete` đúng (name, email, tel); lỗi gắn `aria-describedby`, `aria-invalid`; sau khi gửi, trạng thái được đọc và focus tới đúng chỗ; chữ trên banner đạt tương phản với lớp phủ mặc định.
- P1 0 file JS mới; CLS ≤ 0,1; LCP ≤ 2,5 s (mobile, `BLOCK=theme`, trung vị 5 lượt) ở about, contact, 404; ảnh/poster banner không lazy.
- R1 theme check 0 error; `validate_theme` sạch; `naming.cjs` FAIL=0; chuỗi đủ ở hai locale en.

## 3. File
Mới: `sections/main-page.liquid`, `sections/contact-form.liquid`, `snippets/policy-styles.liquid`, `templates/404.json`, `templates/page.json`, `templates/page.about.json`, `templates/page.contact.json`, `templates/page.faq.json`. Sửa: `layout/theme.liquid` (một dòng render), `sections/rich-text.liquid`, `sections/slideshow.liquid`, `snippets/carousel.liquid`, `snippets/slide-frame.liquid`, hai locale en.

## 4. Module và trách nhiệm
- `contact-form` không dùng chung code với `newsletter-form` (loại form khác); cách xử lý trạng thái theo cùng khuôn. Trùng đoạn markup thật thì task-planner nêu, không tự tách.
- `main-page` chỉ in nội dung trang; làm sạch HTML merchant thuộc snippet `rich-text`.

## 5. Rủi ro cần task-planner tra
- Tên class Shopify in ở trang chính sách (`shopify-policy__…`): ngoài chuẩn tên, chưa xác nhận bằng trang thật vì cửa hàng thử chưa có chính sách; thử khi người dùng tạo xong.
- CSS trong `{% stylesheet %}` vào bundle của mọi trang: `policy-styles` phải nhỏ.
- Slideshow một slide: không nút, không chấm, không tự chạy, không vai trò carousel gây nhiễu trình đọc màn hình. Kiểm code hiện tại.
- `_image-text-row` dùng `textarea`: đoạn văn nhiều dòng ở about có xuống dòng không.
- Shopify chống spam có thể chuyển sang trang captcha khi gửi form: phần gửi thật có thể phải người dùng thử.
