# social-meta.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/social-meta.liquid`
Liên quan: [theme-liquid.md](theme-liquid.md) · [impact-map.md](impact-map.md)

Snippet viết tay, in meta description, Open Graph và Twitter card (thẻ để ứng dụng dựng khung xem trước khi chia sẻ link). Chỉ `layout/theme.liquid` gọi nó, trong `<head>`, ngay sau `<title>`. Trách nhiệm duy nhất: in các thẻ này. Không CSS, JS hay setting (FIX-36).

## 0. Trước khi sửa tay
Nguồn sự thật: file thật và `docs/tasks/fix-36-social-meta.md`. Không có generator ghi đè.

## 1. Tham số, nơi gọi
`{% render 'social-meta' %}`: không có tham số, chỉ đọc đối tượng toàn cục. Nơi gọi (Grep 2026-12-22): `layout/theme.liquid`.

## 2. Thẻ in ra
| Thẻ | Giá trị | Điều kiện in |
|---|---|---|
| `meta name="description"` | `page_description` (sau chuẩn hóa `&amp;`) | khi không trống |
| `og:site_name` | `shop.name` | luôn in |
| `og:url` | `canonical_url` | luôn in |
| `og:title` | `page_title`, trống thì `shop.name` | luôn in |
| `og:type` | `product` (trang sản phẩm), `article` (trang bài viết), còn lại `website` | luôn in |
| `og:description` | như `description`, trống thì `shop.description` | khi một trong hai có chữ |
| `twitter:card` | `summary_large_image` nếu có `page_image`, không thì `summary` | luôn in |

Mọi giá trị chữ đi qua `escape_once`. `og:type` là chuỗi cố định nên không cần.

## 3. Không in `og:image` và `canonical`
- **Vấn đề.** Trước FIX-36 trang đã có `og:image*` và `canonical` do Shopify tự thêm (đo khi lập task), nhưng thiếu mô tả, `og:title`, `og:url`, `og:type`.
- **Giải pháp.** Chỉ in phần còn thiếu. In thêm hai thẻ kia là bị trùng.
- **Nhược.** Theme không chọn được ảnh chia sẻ; phụ thuộc hành vi của Shopify.

## 4. Đổi `&amp;` thành `&` trước `escape_once`
- **Vấn đề.** `page_description` lấy từ mô tả sản phẩm đến theme với thực thể đã bị escape thêm một lần (`&amp;amp;`). `escape_once` giữ nguyên thực thể có sẵn, nên khung xem trước hiện chữ `&amp;`.
- **Giải pháp.** `replace: '&amp;', '&'` rồi mới `escape_once`. Áp cho `page_title`, `page_description` và `shop.description`; thẻ `<title>` ở `layout/theme.liquid` dùng cùng cách.
- **Ưu.** `&` được escape đúng một lần.
- **Nhược.** Mô tả cố ý viết chuỗi `&amp;` sẽ thành `&`. Chỉ `&amp;` được đổi. Tên cửa hàng (`shop.name`) không qua bước này, chưa đo với tên có `&`.
- **Cách đã bỏ.** Tự rút từ `product.description` (nhánh này đã gỡ ở vòng 1, xem Lịch sử của task).

## 5. Giới hạn
| Giới hạn | Hệ quả |
|---|---|
| Mô tả Shopify tự tạo từ mô tả sản phẩm dính chữ giữa các đoạn | Nhập mô tả SEO riêng cho sản phẩm trong admin nếu cần câu sạch (chưa kiểm) |
| `og:url` = `canonical_url`, không mang biến thể | Khung xem trước và `og:url` trỏ sản phẩm, không trỏ biến thể đang chọn |
| Cửa hàng khóa mật khẩu | Ứng dụng không đọc được trang, chưa thấy khung xem trước |
| Trang 404 chưa có mẫu `templates/404` | Shopify trả trang mặc định, không qua layout, nên không có thẻ (ghi ở `docs/refactor-backlog.md`) |

## 6. Kiểm khung xem trước khi cửa hàng đã mở
**Chưa kiểm trên ứng dụng thật nào** (iMessage, Zalo, Facebook, Messenger, X).
1. Tắt khóa mật khẩu của cửa hàng.
2. Mở link sản phẩm bằng công cụ debug của nền tảng (ví dụ Facebook Sharing Debugger) và bấm thu thập lại, vì nền tảng có thể giữ bản cũ.
3. Gửi link trong iMessage hoặc Zalo trên điện thoại: mong đợi thấy 1 khung có ảnh, tên sản phẩm và mô tả; `&` hiện là `&`.

## 7. Tự kiểm tra khi sửa
1. View source `/`, 2 trang sản phẩm, `/collections/all`, `/cart`: `og:site_name`, `og:url`, `og:title`, `og:type`, `twitter:card` mỗi thẻ đúng 1.
2. `og:url` trùng `href` của `canonical`; `og:image` và `canonical` không bị lặp.
3. Trang sản phẩm: `og:type` = `product`.
4. Mô tả trống: 0 thẻ `meta name="description"`; không thẻ nào có `content=""`.
5. Mô tả có `&`: mã nguồn có đúng `&amp;`, 0 `&amp;amp;`.
6. `shopify theme check --path .`: 0 error.

Kết quả các bước này chưa được tài liệu này đo lại.

Cập nhật tài liệu này khi: đổi thẻ hoặc điều kiện in, thêm mẫu 404 hay layout khác gọi snippet, hoặc đã kiểm trên ứng dụng thật.
