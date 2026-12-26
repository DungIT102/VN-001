# _gallery-image.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_gallery-image.liquid`
Liên quan: [shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) · [product-set-liquid.md](product-set-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [media-tokens-liquid.md](media-tokens-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md` · task `docs/tasks/home-h3.md`

Một ảnh của section `shoppable-gallery`, in thành một `li`. Tùy số sản phẩm, nó là ảnh thường, là link, hoặc có nút mở ngăn kéo mua hàng. Viết tay. Tên file bắt đầu bằng `_` nên đây là block riêng tư: chỉ section khai đích danh mới thêm được, hiện chỉ có `sections/shoppable-gallery.liquid`.

**Trách nhiệm duy nhất:** một ảnh và cách đi từ ảnh tới sản phẩm. Danh sách mua do `product-set` in, hộp thoại do `overlay-dialog` in, `loading` và `sizes` do section lo.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư, `"tag": null` |
| Nơi dùng | `sections/shoppable-gallery.liquid`, tối đa 12 block mỗi section |
| Yêu cầu | PRD-25, Task.01-02b |
| JS | Không có JS riêng |
| CSS | 988 B minified; cộng section là 1.989 B, trần 2.120 B (`tools/qa/css-size.cjs`, 2026-12-26, sau FIX-64) |

**Trước khi sửa tay:** nguồn sự thật là file thật. Giữ nguyên văn ba token `media-sizes`, `media-sizes-landscape`, `media-loading`: section tìm đúng các chữ này để thay. Sai một chữ thì ảnh mang thuộc tính không hợp lệ mà không báo lỗi.

## 1. Quyết định

### 1.1 Ba dạng theo số sản phẩm
| Số sản phẩm hiển thị được | In ra | Lý do |
|---|---|---|
| 0 | Chỉ ảnh | Không có gì để mở |
| 1 | Cả ảnh là link tới sản phẩm | Kế hoạch: một món thì không mở hộp thoại |
| Từ 2 | Ảnh, nút "Shop N products", ngăn kéo `drawer-end` chứa `product-set` | Xem [shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) mục 1.1 |

- N đếm **cả món hết hàng**. Sản phẩm nháp hoặc bị ẩn vẫn nằm trong danh sách dưới dạng phần tử trống, nên block bỏ qua khi `handle == blank`. `product-set` bỏ qua cùng điều kiện, nhờ vậy số trên nút khớp với số dòng.
- **Bẫy:** đừng thay vòng lặp đếm bằng `products.size`, vì sẽ đếm cả phần tử trống.

### 1.2 Tên của nút kèm tên các món
- **Vấn đề:** một lưới có nhiều nút cùng chữ "Shop 3 products". Người dùng trình đọc màn hình không phân biệt được.
- **Giải pháp:** `aria-label` là "Shop 3 products: A, B, C" (khóa `shop_products_named`). Tên bắt đầu bằng đúng chữ nhìn thấy trên nút.
- **Cách khác:** task ban đầu ghi thêm tên món bằng chữ `visually-hidden` trong nút. Loại, vì snippet `button` escape nhãn nên không nhận markup.
- Với ảnh là link, `alt` để rỗng và tên link là tên sản phẩm (chữ `visually-hidden`), để tên chỉ gồm tên sản phẩm.

### 1.3 Không có JS vẫn tới được sản phẩm
- **Vấn đề:** tắt JS ở trình duyệt cũ thì `command="show-modal"` không chạy, ngăn kéo không mở được.
- **Giải pháp:** `<noscript>` in danh sách link tới từng sản phẩm, dưới ảnh.
- **Nhược điểm:** danh sách tên được lặp vòng thêm một lần trong HTML.

### 1.4 Nút và ảnh chung một ô lưới
- **Vấn đề:** ở chữ 200 % nhãn nút xuống nhiều dòng, nút có thể cao hơn ảnh.
- **Giải pháp:** ảnh và nút cùng `grid-area: 1 / 1`. Nút cao hơn ảnh thì khung cao theo.
- Từ FIX-64, việc xuống dòng và chiều cao co giãn là của gốc `.button` ([impact-map.md](impact-map.md), mục FIX-64). Block chỉ đặt `--stf-sn-button-min-height: var(--stf-size-44)` để nút cao ít nhất 44 px. Lề (`margin`) và đệm hai bên (`padding-inline`) dùng `min(…, 4%)` để nhỏ lại ở điện thoại chữ 200 %, nhờ vậy chữ "products" nằm trọn một dòng.

### 1.5 Ảnh in token thay vì giá trị thật
Block không biết vị trí section và số cột, nên in token cho section thay. Ảnh có tỉ lệ trên 0,9 dùng `media-sizes-landscape`: khung là 4:5 (0,8) hoặc vuông, từ khoảng ảnh vuông trở lên ảnh bị cắt nên cần nguồn rộng hơn cột. **Nhược điểm:** block chỉ chạy đúng trong section có gọi `media-tokens`.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Image · `image` | Ảnh | **trống** → block ẩn ngoài editor | `.b-gallery-image__image` | Ngay |
| Products in this image · `products` | Sản phẩm trong ảnh | **trống**, tối đa 6 | Dạng in ra (mục 1.1) | Ngay |

`info` của `products` nói rõ: một sản phẩm thì ảnh là link, nhiều hơn thì có nút mở danh sách.

**Khóa locale:**
| File | Khóa |
|---|---|
| `en.default.json` | `shoppable_gallery.shop_products` (`one`, `other`), `.shop_products_named`, `.editor_empty_item` |
| `en.default.schema.json` | `shoppable_gallery.image_block.name`, `.settings.image.label`, `.settings.products.label`, `.settings.products.info` (cùng nhóm `image_block`) |

## 3. Cấu trúc HTML
```
li.b-gallery-image[shopify_attributes]
  0 món:   img.b-gallery-image__image
  1 món:   a.b-gallery-image__link > img[alt=""] + span.visually-hidden (tên sản phẩm)
  ≥ 2 món: div.b-gallery-image__media > img + button.b-gallery-image__button[command][commandfor][aria-haspopup][aria-label]
           noscript > ul.b-gallery-image__products > li > a.b-gallery-image__product
           overlay-dialog#GalleryDialog-<section.id>-<block.id> (drawer-end) > product-set
  chưa có ảnh (chỉ trong editor): p.b-gallery-image__hint
```
- Ảnh không nằm trong nút: nút là một viên riêng có nền, đặt trên ảnh.
- `alt` lấy từ ảnh, thiếu thì là chuỗi rỗng. Truyền `nil` thì `image_tag` bỏ luôn thuộc tính và axe báo lỗi.
- `product-set` nhận `id_prefix` = `<section.id>-<block.id>`, nên `id` không trùng khi có nhiều section. Block **không** truyền `set_name`, vì ảnh không có tên.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 4 | Luật `.b-gallery-image…` trong `{% stylesheet %}` |
| 5 | Không có `{% style %}` |

| Nút chỉnh công khai | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-b-gallery-image-ratio` | `aspect-ratio` của ảnh và khung gợi ý | `4 / 5` | `sections/shoppable-gallery.liquid`, class `s-shoppable-gallery--square`, giá trị `1` |

Block **đặt** `--stf-sn-button-min-height: var(--stf-size-44)` (chủ là `snippets/button.liquid`, mặc định `0px`; chiều cao tối thiểu thật là số lớn hơn giữa nó và `--stf-bh`).

**Bẫy:**
- `scroll-margin-block-start: calc(var(--stf-size-200) + var(--stf-space-32))` = 12,5 + 2 = 14,5rem, có ở cả link và nút, để Shift+Tab tới chúng không bị câu báo dính của section che trọn (WCAG 2.4.11). Mức thấp hơn trước đó không đủ: ở Firefox 375 px, chữ 200 %, câu báo dài che trọn link đang focus. Giải thích đầy đủ: [product-set-liquid.md](product-set-liquid.md) mục 5. **Sửa thì sửa cho cả link và nút.**
- Luật của nút dùng hai class để thắng `.button` bất kể thứ tự trong bundle.
- Vòng focus của nút nằm trên ảnh chụp, nên có thêm một dải nền (`box-shadow`) bên trong để vòng có nền đã biết màu.

## 5. JavaScript
Không cần JS riêng. Mở và đóng ngăn kéo: `command` của HTML và [overlay-dialog-js.md](overlay-dialog-js.md). Mua hàng: [product-set-js.md](product-set-js.md). Kế hoạch ghi: chọn block trong editor **không** tự mở ngăn kéo.

## 6. Khả năng truy cập
**AC A1 ĐẠT ở vòng 2 (2026-12-25), số đo ở Lịch sử `docs/tasks/home-h3.md`.** Ca khó nhất đã kiểm: 375, chữ 200 %, câu báo 422 dài đang dính, Shift+Tab từ nút "Shop 3 products" về ảnh 2. Focus vào link ở WebKit, NVDA, VoiceOver, iPhone: **CHƯA KIỂM**.

## 7. Hiệu năng
- Nguồn ảnh tối đa 1800 px, 9 cỡ trong `widths`. Khung có `aspect-ratio` nên ảnh có chỗ sẵn trước khi tải.
- Danh sách mua in sẵn trong HTML kể cả khi ngăn kéo đóng; ảnh món là `lazy`. "0 request ảnh món khi đóng" và CLS: **chưa đo** (AC P1).

## 8. Trạng thái và nội dung biên
| Tình huống | Trang khách | Theme editor |
|---|---|---|
| Chưa có ảnh | Không in, kể cả đã chọn sản phẩm | "Choose an image to show it here." |
| Mọi sản phẩm đang nháp hoặc bị ẩn | Chỉ ảnh (đọc code, chưa thử) | Như trang khách |
| 3 món, 1 món hết hàng | "Shop 3 products"; món đó ghi "Sold out" trong ngăn kéo | Như trang khách |
| Tên sản phẩm có `<` hoặc `&` | Link in qua `escape`; `aria-label` in qua filter `t` | Như trang khách |

## 9. Phạm vi ảnh hưởng
Chỉ section `shoppable-gallery`. Đổi `product-set`, `overlay-dialog`, `button` hoặc `media-tokens` thì kiểm lại block này; xem [impact-map.md](impact-map.md), mục PRD-25.

## 10. Tự kiểm tra khi sửa file này
Fixture: `/?view=qa-home-h3-gallery`.
1. `node tools/qa/naming.cjs check blocks/_gallery-image.liquid`: `FAIL=0`.
2. `g1`: ảnh 1 không có nút; ảnh 2 là link; ảnh 3 "Shop 3 products"; ảnh 4 "Shop 6 products". Ngăn kéo có đúng món, đúng thứ tự.
3. `g2` in 2 ảnh: block thứ hai chưa có ảnh nên bị ẩn.
4. `g1` khung 4:5, `g2` khung vuông (rộng bằng cao, ±1 px).
5. Nút cao ít nhất 44 px. 375, chữ 200 %: nút không tràn khỏi ảnh.
6. `node tools/qa/gallery-cart.cjs chromium 1440 ids`: 0 `id` trùng, 0 dòng `FAIL`.
7. Theme editor: thêm, sửa, xóa ảnh, 0 khóa dịch thô. Bước này đang là nợ **E27** (`docs/tasks/editor-debts.md`).

Cập nhật tài liệu này khi: đổi setting, token ảnh, nút chỉnh công khai, cách đặt tên nút; có kết quả AC A1; hoặc trả xong nợ E27.

## Câu hỏi mở
- Vì sao tối đa 6 sản phẩm mỗi ảnh? Kế hoạch chỉ ghi con số. Cần lead xác nhận.
- Các cỡ ảnh trong `widths` (180 đến 1800) chọn theo căn cứ nào? Chưa được ghi nhận, cần hỏi lead.
