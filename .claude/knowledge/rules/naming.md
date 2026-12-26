# Luật đặt tên

> Tách nguyên văn khỏi `CLAUDE.md` 2026-12-26; số mục giữ nguyên. Ai đặt tên file, class, biến, khóa.

## 5. Quy ước đặt tên

| Đối tượng | Quy tắc |
|---|---|
| File section/block | kebab-case, danh từ: `main-product.liquid`, `product-price.liquid` |
| Snippet | kebab-case `<vai trò>-<đối tượng>`: `responsive-image.liquid` |
| Asset JS | trùng tên custom element: `product-form.js` |
| Asset CSS | chỉ khi có lý do ngoại lệ (xem mục 3); trùng tên section/block |
| Custom element | kebab-case `<domain>-<component>`, bắt buộc có dấu gạch ngang |
| CSS class | BEM có tiền tố loại file, xem §5.1: `sn-product-form__submit--sold-out` |
| CSS custom property | toàn cục `--stf-<nhóm>-<tên>`; riêng của một file `--stf-<danh tính>-<tên>` theo §5.1: `--stf-sn-carousel-height` |
| Setting id (schema) | snake_case |
| Khóa dịch | phân cấp bằng dấu chấm, mỗi cấp snake_case: `products.product.add_to_cart` |
| Biến JS | camelCase; boolean bắt đầu bằng `is`/`has` |

### 5.1 Tên biến CSS và class: nhìn tên biết ngay của ai (người dùng yêu cầu 2026-12-23)
**Một danh tính cho mỗi file:** `<tiền tố loại>-<tên file>` (bỏ `_` đầu tên block). Class bắt đầu bằng danh tính đó; MỌI biến bắt đầu bằng `--stf-` (tiền tố dự án, người dùng chốt 2026-12-23), biến riêng thêm danh tính ngay sau. Viết đủ tên, không viết tắt (`sh`, `od`, `lc`).

| Thuộc về | Class | Biến | Ví dụ |
|---|---|---|---|
| Toàn cục (`base.css`, `css-variables`, `text-style-presets`) | không tiền tố | `--stf-<nhóm>-<tên>` | `.heading-5xl`, `--stf-space-md` |
| Section | `s-` | `--stf-s-…` | `.s-main-cart__row`, `--stf-s-main-cart-gap` |
| Block | `b-` | `--stf-b-…` | `.b-product-media__zoom` |
| Snippet | `sn-` | `--stf-sn-…` | `.sn-carousel__dot`, `--stf-sn-carousel-height` |
| Nội bộ một file | — | `--stf-local-<danh tính>-…` | `--stf-local-sn-carousel-bar-from` |

1. **Class** tuân thủ BEM (người dùng chốt 2026-12-23): `khối__phần-tử--biến-thể`, khối = danh tính file; tối đa một `__` (không `khối__a__b`); biến thể luôn đi kèm class gốc (`sn-button sn-button--solid`), không đứng một mình; phần tử chỉ nằm trong khối của nó; selector một class, không theo thẻ hay lồng sâu. `--biến-thể` là kiểu cố định do máy chủ in; TRẠNG THÁI (mở, đang tải, hết hàng) dùng `aria-*`/`data-*` (§6), không tạo class mới.
2. **Biến toàn cục chỉ khai ở file toàn cục.** File khác chỉ đọc; muốn khác đi thì đặt biến riêng rồi lấy biến toàn cục làm mặc định. Không đặt nhóm toàn cục tên `s`, `b`, `sn`, `local`.
2b. **Id của Shopify (`#shopify-section-{{ section.id }}`, id theo `block.id`) chỉ để gắn GIÁ TRỊ cho từng instance trong `{% style %}`**, không dùng làm selector cho luật chung: id đổi theo template và instance, `{% stylesheet %}` không chạy Liquid, snippet không có id.
3. **Biến không có `local` là nút chỉnh công khai:** file ngoài được ĐẶT, chỉ file chủ ĐỌC, và file chủ luôn có giá trị mặc định. Ghi trong `{% comment %}` trên `{% stylesheet %}`. **Biến `--stf-local-` là nội bộ:** file khác không đặt, không đọc (trừ JS của chính thành phần đó).
4. **Không định kiểu class của file khác.** Cần chỉnh thành phần con: đặt nút chỉnh công khai, dùng biến thể của nó, hoặc bọc bằng phần tử của mình.
5. Giá trị nhiều file cùng đọc (ví dụ chiều cao header) là biến toàn cục: đề xuất qua `docs/foundation-requests.md` (§4).
6. JS chọn phần tử bằng `data-*`, không bằng class (§0.5). `shopify-*`, `--shopify-*` do Shopify đặt: giữ nguyên.
7. **Đuôi tên biến** (sau danh tính file) tối đa 3 từ, theo thứ tự phần → thuộc tính → trạng thái: `--stf-s-main-cart-row-gap` (người dùng chốt 2026-12-23).
7b. **Từ viết tắt và đuôi dài xét theo NGỮ CẢNH, không để máy tự kết luận** (người dùng 2026-12-23): `naming.cjs` in dòng `REVIEW`; người viết và code-reviewer đọc chỗ dùng rồi quyết theo `docs/naming-glossary.md`. Vẫn hiểu được hai cách: lead gom lại hỏi người dùng một lần (tên, chỗ dùng, đề xuất), ghi kết quả vào bảng để không hỏi lại.
8. **Tên class và nút chỉnh công khai cố định sau khi phát hành theme** (người dùng chốt 2026-12-23): merchant có thể đã viết CSS riêng dựa vào chúng. Đổi hết trước khi nộp Theme Store; sau đó muốn đổi phải hỏi người dùng.

**Hiệu lực:** file MỚI theo chuẩn này ngay. File cũ giữ tên cũ, chỉ đổi trong đợt refactor toàn bộ, trọn cụm một lần; không đổi lẻ, không để một file có hai kiểu tên. Setting id, khóa locale KHÔNG đổi. Tên file cũ KHÔNG đổi. Đợt refactor TẠO FILE MỚI mang tên chuẩn (theo Shopify, §5, tham khảo `README.md` III.1) trong thư mục riêng (mặc định `refactor-project`, hỏi người dùng trước khi tạo), được thêm hoặc bớt file so với theme cũ, theo bảng file người dùng duyệt SAU khi đã chốt phương án tối ưu (README khác file này thì theo file này) (người dùng 2026-12-24; `.claude/knowledge/refactor.md` 8c); không ghi đè theme cũ. Máy kiểm: `node tools/qa/naming.cjs check <đường dẫn>` → `FAIL=0`.
