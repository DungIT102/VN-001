# PRD-28 Mua kèm theo gợi ý của Shopify (F07)

## 0. Biên bản chốt
- 2026-12-25, người dùng "ok": làm F07 sau F06, giữ danh sách nhập tay (`custom.style_with`) làm ưu tiên, trống thì dùng gợi ý của Shopify. Sau đó "Hãy làm tất cả phần việc còn lại": lead tự chọn cách làm dưới đây, báo lại, đổi được.
- Theme Store: bắt buộc (complementary product recommendations). Tài liệu shopify.dev đọc 2026-12-25: gợi ý mua kèm KHÔNG tự sinh, người bán chọn trong app Search & Discovery.

| Cách | Được | Mất |
|-|-|-|
| **A. Khối "Style it with" có sẵn, thêm một section chỉ trả thẻ và một file JS nhỏ, chỉ in khi danh sách tay trống (chọn)** | Dữ liệu cũ giữ nguyên; trang có danh sách tay không thêm byte JS hay request | 1 request khi khách cuộn tới; thêm 2 file |
| B. Khối mới riêng "Complementary products" | Tách bạch | Hai khối cùng việc, người bán dễ thêm cả hai |
| C. Mở rộng `product-recommendations.js` | Không thêm file | File đó đã lo hai tab và lịch sử xem; gắn chặt vào cấu trúc section riêng của nó (§0.5) |

Đổi ý nếu: Shopify cho in gợi ý mua kèm ngay ở máy chủ mà không cần request.

**Đổi cách, 2026-12-26 (lead, theo quyền "lead tự chọn"; người dùng "ok" cho ghi giá trị thử).** Cách A TRƯỢT P1: CLS 0,139–0,482 khi khối đang trong màn hình lúc chèn. Chuyển sang **D: khối tự đọc metafield `shopify--discovery--product_recommendation.complementary_products` ở máy chủ**; mục 2, 3 dưới đây (section, file JS, chỗ chờ) hết hiệu lực.
| Cách D | Được | Mất |
|-|-|-|
| Liquid đọc thẳng metafield | 0 JS, 0 request, CLS 0, chạy cả khi tắt JS | shopify.dev không mô tả cách này cho theme (chỉ mô tả API gợi ý qua JS): Shopify đổi nơi lưu thì hàng thẻ biến mất. API tự bỏ món hết hàng, giá 0, thẻ quà tặng, món đã trong giỏ; metafield thì không |

Điều kiện chốt hẳn: Liquid đọc được giá trị thử, đúng thứ tự. App Search & Discovery thật có ghi vào metafield này: CHƯA CHỨNG MINH, nợ kiểm. Không đạt thì trình lại người dùng.

Với cách D, trong mục 1: vế lỗi mạng của N3, vế request của P1 và S1 hết đối tượng; tắt JS thì thẻ VẪN hiện. Bảng AC đang dùng: `docs/tasks/product-complementary.md`.

## 1. AC của block
- N1 Có danh sách tay: HTML y như trước, 0 request gợi ý.
- N2 Danh sách tay trống, Shopify trả ≥ 1 món: hiện hàng thẻ với tiêu đề của khối, đúng thứ tự người bán chọn, tối đa 10; thêm nhanh và nút mũi tên chạy.
- N3 Trả rỗng, lỗi 404/429/500, mất mạng, JS tắt: không hiện gì, không khung trống, không lỗi console do theme.
- N4 Theme editor (giả lập): thêm, xóa, nạp lại khối; hai khối cùng trang không trùng `id`.
- A1 axe 0; tiêu đề là `h2` như hàng nhập tay; chèn thẻ không làm mất focus, không đọc bất ngờ.
- P1 Request chỉ đi sau `window.load` và khi khối gần khung nhìn; LCP trang sản phẩm không tăng quá nhiễu; CLS ghi số, ≤ 0,1.
- S1 Không dùng `innerHTML`; URL lấy từ `routes.product_recommendations_url`.
- R1 `info` của khối nói cả hai cách chọn sản phẩm, không từ kỹ thuật thừa; theme check, validate_theme sạch.

## 2. File
| File | Trách nhiệm |
|-|-|
| `blocks/_product-style-with.liquid` | in hàng thẻ (tay), hoặc chỗ chờ kèm `<template>` hàng trống |
| `sections/complementary-products.liquid` | chỉ in `<li>` thẻ từ `recommendations.products`; không preset (mẫu: `recently-viewed`) |
| `assets/complementary-products.js` | tải khi gần khung nhìn, đổ thẻ vào hàng rồi đưa hàng vào trang |
| `locales/en.default.schema.json` | `info` mới, tên section |

## 3. Hợp đồng
- Chỗ chờ: `[data-complementary]` với `data-url` (có `intent=complementary`, `limit=10`, `section_id=complementary-products`), `data-product-card-src`, `data-scroll-row-src`; bên trong `<template>` chứa `scroll-row` rỗng. Hàng chỉ vào trang khi đã có thẻ, vì `scroll-row` bỏ cuộc khi danh sách rỗng lúc nối.
- JS chép `sizes` của khối lên ảnh trước khi chèn (section không biết bố cục cột).
- Script là module, chịu được `shopify:section:load/unload`, listener gỡ bằng `AbortController`.

## 4. Kiểm thử
Store thử có thể chưa có app Search & Discovery: dùng trả lời giả (route) dựng từ thẻ thật; hỏi người dùng nếu muốn cài app để thử thật.
