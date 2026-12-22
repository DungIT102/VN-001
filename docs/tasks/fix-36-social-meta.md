# FIX-36: thông tin cho mạng xã hội và mô tả trang (2026-12-22)

**Nguồn:** người dùng thử Share trên iPhone: đường dẫn đúng sản phẩm nhưng "theme thiếu thông tin cho mạng xã hội". Đo: trang chỉ có `og:image*` và `canonical` do Shopify tự thêm; không có mô tả, `og:title`, `og:url`, `og:type`.

**Quyết định (lead):** một snippet `snippets/social-meta.liquid`, gọi trong `<head>` của `layout/theme.liquid` ngay sau `<title>`. KHÔNG thêm `og:image` và `canonical` (Shopify đã tự thêm, thêm nữa là trùng). Không setting, không CSS/JS. Được: khung xem trước có tên, mô tả sản phẩm. Mất: vài trăm byte HTML mỗi trang.

**File:** `snippets/social-meta.liquid` (mới), `layout/theme.liquid` (một dòng render).

| AC | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| N1 | `/`, 2 trang sản phẩm, `/collections/all`, `/cart`, trang 404: mỗi thẻ `og:site_name`, `og:url`, `og:title`, `og:type`, `twitter:card` đúng 1; `og:url` = canonical; sản phẩm có `og:type` `product`; `og:image` và `canonical` không trùng | curl HTML, đếm trong `<head>` | builder, lead chạy lại |
| N2 | `page_description` trống thì không in `description`; không thẻ nào rỗng | như trên + đọc code | code-reviewer |
| R1 | Ký tự đặc biệt trong tên/mô tả escape đúng một lần; không vòng lặp; `content_for_header` nguyên vẹn; theme check 0 error, validate_theme sạch | đọc code + lệnh | code-reviewer |

## Lịch sử
- 2026-12-22 (lead): loại trang 404 khỏi N1: theme chưa có mẫu 404 nên Shopify trả trang mặc định, không qua layout (đã ghi `docs/refactor-backlog.md`).
- 2026-12-22 (lead, vòng 1): đo với mô tả thật ở `qa-support`: Shopify tự lấy mô tả sản phẩm làm `page_description` và đã escape sẵn trên chuỗi còn thực thể, nên `&` ra `&amp;amp;`. Bỏ nhánh rút `product.description`, chuẩn hóa trước `escape_once`.
- 2026-12-22 (lead, vòng 2): đo với tên `QA Support & "Co"`: `page_title` cũng bị escape hai lần, `<title>` có sẵn từ trước cũng sai. Áp cùng cách cho `og:title` và `<title>`. N1 (5 trang), N2, R1 ĐẠT.
