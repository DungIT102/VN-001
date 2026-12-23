# _product-accordion.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-accordion.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [footer-accordion-js.md](footer-accordion-js.md) · [impact-map.md](impact-map.md)

Block riêng tư viết tay (PRD-19c): một mục đóng/mở (chăm sóc, giao hàng...) bằng `<details>` gốc. Mỗi mục là một block nên merchant kéo thả, đổi thứ tự được. Setting `content` nối được metafield.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Nơi dùng | `blocks` của `main-product` (ngoài `presets`) |
| JS | không |
| Setting | `heading`, `content`, `open_by_default` |

## 1. Vì sao `<details>`, không dùng `footer-accordion`
| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| `<details>` gốc (chọn) | 0 JS | một ít CSS riêng | có |
| `footer-accordion` | dùng lại file | JS ép luôn mở và khóa bấm từ 48em, trái video | không |

## 2. Setting
| id | Kiểu | Mặc định | Ghi |
|---|---|---|---|
| `heading` | text | "Details" | tiêu đề trong `<h2>` |
| `content` | richtext | đoạn chữ mẫu | nối metafield được |
| `open_by_default` | checkbox | **tắt** | thêm thuộc tính `open` |

`content` in qua `safe-rich-text`: metafield nối vào ô này không chạy được script, HTML lạ hiện thành chữ (SEC-05, FIX-40). Xem [safe-rich-text-liquid.md](safe-rich-text-liquid.md).

Khóa dịch: `product_accordion.*`.

## 3. Cấu trúc HTML
`details.product-accordion#ProductAccordion-<block.id>` → `summary` → `h2.product-accordion__title`; rồi `div.product-accordion__content`. `h2` giữ dàn bài tiêu đề của trang, nhưng trình bày như nhãn nhỏ.

**Không in gì** khi thiếu tiêu đề, hoặc nội dung không còn chữ sau `strip_html` (metafield trống, chỉ có thẻ rỗng). Hệ quả suy từ code: nội dung chỉ có ảnh hoặc video cũng bị ẩn.

## 4. CSS (tầng 4)
- Dấu + / − là hai đường viền (còn thấy ở forced colors); đường dọc xoay ngang khi mở.
- Hai mục liền nhau chung một đường kẻ (`.product-accordion + .product-accordion`).
- base.css xóa mọi margin nên đoạn và danh sách trong nội dung được trả nhịp ở đây; heading trong richtext không được lớn hơn tiêu đề mục.

## 8. Giới hạn: nội dung cao trên khoảng 650px
Xảy ra khi đủ cả: kiểu Lưới trên desktop, ảnh rất cao, khách đã cuộn sâu. Cột thông tin dính theo mép dưới, nên mở một mục thì tiêu đề nhảy lên đúng bằng chiều cao nội dung. Đo ở 1440×900, ảnh giả cao 3000px, tiêu đề đang ở vị trí 729:

| Nội dung cao | Tiêu đề sau khi mở |
|---|---|
| 276 | 453 |
| 540 | 189 |
| 1068 | -339 (khuất) |

Ảnh thật của sản phẩm thử (cao 1247) chỉ làm nhảy tối đa 235px. CSS không sửa được (cần JS đo chiều cao lúc mở); quyết sau, xem `docs/refactor-backlog.md`.

## 10. Tự kiểm tra khi sửa
1. 4 mục, mục 1 bật `open_by_default`: chỉ mục 1 mở.
2. Xóa nội dung một mục: mục đó biến mất, không để thẻ rỗng.
3. Enter và Space đóng/mở; heading không nhảy cấp từ `h1`.
4. 320px, tiêu đề 60 ký tự: không cuộn ngang.

Cập nhật tài liệu này khi: đổi setting, đổi điều kiện in, hoặc sửa giới hạn 650px.
