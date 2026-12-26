# _product-description.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-description.liquid`
Liên quan: [rich-text-liquid.md](rich-text-liquid.md) · [main-product-liquid.md](main-product-liquid.md) · [_product-accordion-liquid.md](_product-accordion-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-description.md`

Block in mô tả sản phẩm (`closest.product.description`) trên trang sản phẩm, mặc định ngay sau nút mua. Viết tay. Nó chỉ lo tiêu đề và kiểu hiện sẵn/thu gọn; phần HTML giao cho snippet [`rich-text`](rich-text-liquid.md).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư, kéo được trong `main-product` (PRD-30; trước là block tĩnh) |
| Nơi dùng | Chỉ `sections/main-product.liquid`. Quick view không hiện mô tả |
| Mã PRD | PRD-19, F08. Theme Store bắt buộc in mô tả (requirements mục 7) |
| JS | Không; thu gọn dùng `<details>` |
| Ngân sách CSS | Cộng với `rich-text`: 2388 B minified, trần 2,4 KB (kế hoạch) |

## 1. Vì sao là static block
**PRD-30 (2026-12-26):** khối nay kéo, ẩn, xóa được, vì Theme Store đòi mô tả là khối riêng; mục này là lịch sử. `templates/product.json` phải có khối `description` thì mô tả mới hiện. Xem [main-product-liquid.md](main-product-liquid.md) mục 3.6.

**Vấn đề.** Trước đó `product.description` không được in ở đâu.

**Giải pháp.** Block tĩnh ngay sau `_product-buy-buttons`, trước các block merchant thêm.

| Lựa chọn (Biên bản 2026-12-23) | Được | Mất |
|---|---|---|
| **Block tĩnh (đã chọn)** | Mọi trang sản phẩm có mô tả ngay, không phải sửa `templates/product.json`; vẫn ẩn và chỉnh được trong editor | Chưa kéo đổi thứ tự được (F12 sẽ xử lý cùng các block chính khác) |
| Block thêm tay | Kéo thả ngay | Merchant phải tự thêm; quên là khách không thấy mô tả |

Theo kế hoạch (dẫn shopify.dev), block tĩnh không có trong `templates/product.json` vẫn render với giá trị mặc định.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `heading` | Tiêu đề trên mô tả | text, mặc định **"Description"** | thẻ `h2`; để trống thì không in tiêu đề (kiểu hiện sẵn) | Ngay |
| `display` | Cách hiện | **`open`** "Always visible" / `collapsed` "Collapsed, opens on click" | chọn markup `div` hay `details` | Ngay |

`heading` là chữ riêng của block nên không setting toàn cục nào thay được. `display` được thêm sau khi chốt (người dùng chọn B, 2026-12-23).

**Khi nào nên chọn thu gọn?** **Lưu ý:** đây là gợi ý của người viết tài liệu, suy từ bố cục, chưa được chủ dự án xác nhận. Mô tả dài đẩy các block phía dưới (chia sẻ, accordion…) ra xa; thu gọn giữ cột thông tin ngắn. Mô tả ngắn, hoặc là thông tin khách cần đọc trước khi mua, thì để "Always visible" vì khách không phải bấm.

Trang trí theo thu gọn: trông như một mục accordion (khoảng cách và đường kẻ dưới), đóng sẵn.

## 3. Cấu trúc HTML
```
open:       div.b-product-description            {{ block.shopify_attributes }}
            ├─ h2.b-product-description__heading   (chỉ khi có tiêu đề)
            └─ div.sn-rich-text                    (snippet rich-text)

collapsed:  details.b-product-description.b-product-description--collapsed
            ├─ summary.b-product-description__summary > h2.b-product-description__heading
            └─ div.b-product-description__content > div.sn-rich-text
```
- Schema có `"tag": null`: Shopify không bọc thêm thẻ, nên phần tử gốc tự mang `block.shopify_attributes`.
- `h2` giữ tiêu đề trong dàn ý trang, nhưng trông như tiêu đề accordion (thay preset heading).
- `<details>`/`<summary>`: mở bằng chuột, Enter, Space mà không cần JS.
- **Thu gọn mà tiêu đề trống** thì dùng khóa `products.description.title` ("Description"), vì `summary` không có chữ thì không có tên và không biết bấm vào đâu (AC N5).
- **Mô tả rỗng** (kể cả chỉ toàn thẻ trống) thì block không in gì, kể cả tiêu đề. Block `capture` đầu ra của `rich-text` rồi `strip` để biết.

## 4. CSS (tầng 4)
| Luật | Ý nghĩa |
|---|---|
| `.b-product-description` `margin-block-start: var(--stf-space-24)` | cùng khoảng với hàng chia sẻ phía sau |
| `.b-product-description__heading` | `h2` kiểu tiêu đề accordion |
| `.b-product-description--collapsed` | khoảng trên 16, từ 48em là 24; đường kẻ dưới |
| `__summary::before/::after` | dấu cộng/trừ vẽ bằng hai đường viền (còn thấy trong forced colors); `::after` xoay khi `[open]` |

Không `{% style %}`. Trạng thái mở dùng thuộc tính `[open]` của trình duyệt. `base.css` tắt transition khi reduced-motion.

**Nợ trùng lặp:** CSS `details/summary` giống `_product-accordion`; backlog ghi gộp thành một snippet ở đợt refactor.

## 5. JavaScript
Không có. `<details>` lo việc mở đóng. JS đổi biến thể chỉ thay các vùng `data-product-region`, block này đứng ngoài nên không mất và không nhân đôi.

## 6. Khả năng truy cập
| Mục | Kết quả (kế hoạch) |
|---|---|
| Bàn phím | Enter/Space mở được `summary` (N4) |
| axe | 0 vi phạm ở hai kiểu, đóng và mở, 375 và 1440 (A3) |
| Tên của `summary` | luôn có (N5) |
| NVDA/VoiceOver | CHỜ NGƯỜI |

Hạn chế đã ghi backlog: khi mục đang mở và có focus bàn phím, viền focus chạm dòng chữ đầu (accordion cũng vậy).

## 7. Hiệu năng
Nằm dưới màn hình đầu, 0 JS. Ảnh và iframe trong mô tả được `rich-text` đặt `lazy`. CLS của block khi tải: 0 (P1; không tính ảnh merchant thiếu kích thước).

## 8. Trạng thái và nội dung biên
| Trường hợp | Kết quả |
|---|---|
| Không có mô tả | 0 phần tử của block |
| Mô tả chỉ có ảnh hoặc video | vẫn in |
| Tiêu đề trống, hiện sẵn | chỉ nội dung, không `h2` |
| Tiêu đề trống, thu gọn | `summary` ghi "Description" |
| Từ rất dài, bảng rộng | [rich-text-liquid.md](rich-text-liquid.md) mục 4 |

## 9. Phạm vi ảnh hưởng
Gọi `rich-text`; khóa `products.description.title` (storefront) và `product_description.*` (schema). Xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error; `node tools/qa/naming.cjs check product-description` → `FAIL=0`.
2. Sản phẩm có mô tả (`/products/qa-support`): đúng 1 `.b-product-description`, nằm sau nút mua; đổi biến thể vẫn đúng 1.
3. Sản phẩm mô tả rỗng (`/products/qa-action`): 0 phần tử.
4. `display` = Collapsed: đóng sẵn; Tab tới `summary`, Enter mở, Space đóng. Fixture `templates/product.qa-description-collapsed.json`.
5. Collapsed + tiêu đề trống: `summary` ghi "Description" (`templates/product.qa-description-untitled.json`).
6. axe 0 vi phạm, 375 và 1440; 320px không cuộn ngang (`scrollWidth` ≤ 320).

Cập nhật tài liệu này khi: thêm setting, gộp CSS details với accordion, hoặc quick view hiện mô tả.

## Câu hỏi mở
- Chủ dự án xác nhận gợi ý "khi nào nên thu gọn" ở mục 2.
- Nợ kiểm còn mở (kế hoạch): Firefox, WebKit, đổi giá theo biến thể, NVDA/VoiceOver, iPhone, theme editor.
