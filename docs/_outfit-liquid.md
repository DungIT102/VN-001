# _outfit.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_outfit.liquid`
Liên quan: [outfits-liquid.md](outfits-liquid.md) · [product-set-liquid.md](product-set-liquid.md) · [section-tabs-js.md](section-tabs-js.md) · [media-tokens-liquid.md](media-tokens-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md` · task `docs/tasks/home-h3.md`

Một bộ đồ của section `outfits`: một ảnh và danh sách sản phẩm mua cùng nhau. Viết tay. Tên file bắt đầu bằng `_` nên đây là block riêng tư: chỉ section khai đích danh mới thêm được, hiện chỉ có `sections/outfits.liquid`.

**Trách nhiệm duy nhất:** bố cục của một bộ. Danh sách mua do snippet `product-set` in. Tab, `loading` và `sizes` do section lo.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư |
| Nơi dùng | `sections/outfits.liquid`, tối đa 6 block mỗi section |
| Yêu cầu | PRD-25, commit 96160c86 |
| JS | Không có JS riêng |
| CSS | Tính chung với section: 2.740 B minified, trần 2.800 B |

**Trước khi sửa tay:** thẻ gốc là hợp đồng bằng chuỗi với section. **Giữ `data-outfit-label` đứng trước `id`**, và giữ hai token `media-sizes`, `media-loading` nguyên văn. Đổi một trong các thứ này thì tab hoặc ảnh sai mà không có lỗi nào.

## 1. Quyết định

### 1.1 Mỗi bộ là một block
- **Vấn đề:** merchant cần thêm, xóa và kéo đổi thứ tự các bộ.
- **Giải pháp:** mỗi bộ một block, in **một** khung có `id="Outfit-<section.id>-<block.id>"`.
- **Ưu điểm:** nơi khác trong trang có thể trỏ link tới đúng bộ bằng `id` này.
- **Nhược điểm:** section không đọc được setting của block, nên phải đọc tên từ HTML ([outfits-liquid.md](outfits-liquid.md) mục 1.2). `id` chứa `block.id` do Shopify sinh, nên merchant phải tự lấy khi muốn đặt link.

### 1.2 Setting tên có id là `title`, không phải `label`
- **Vấn đề:** với id `label`, thanh bên của theme editor hiện mọi bộ đều là "Outfit".
- **Giải pháp:** đổi thành `title`. Lead thử editor thật ngày 2026-12-24: thanh bên chỉ lấy tên từ id `heading`, `title` hoặc `text`.
- **Nhược điểm:** không có lúc này, vì block chưa phát hành. **Sau khi phát hành, đổi id là mất dữ liệu merchant đã nhập.**

| Tên cũ | Tên mới |
|---|---|
| setting `label` | setting `title` |
| `data-outfit-panel` | `data-section-tab-panel` |

Code viết theo tên cũ **không báo lỗi**, chỉ ra kết quả rỗng.

### 1.3 Ảnh in token thay vì giá trị thật
- **Vấn đề:** block không biết section đứng thứ mấy trong trang, nên không biết ảnh có cần tải sớm không.
- **Giải pháp:** in `sizes="media-sizes"` và `loading="media-loading"`. Section thay bằng giá trị thật qua `media-tokens`.
- Ảnh có tỉ lệ trên 0,9 dùng token `media-sizes-landscape`. Khung là 4:5 (0,8), nên từ khoảng ảnh vuông trở lên ảnh bị cắt hai bên và cần nguồn rộng hơn cột.
- **Nhược điểm:** block chỉ chạy đúng trong section có thay token. Dùng ở section khác thì ảnh mang `sizes` và `loading` không hợp lệ.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Outfit name · `title` | Chữ trên tab | **trống** → "Look 1", "Look 2"… | Tab, câu báo khi bộ đang ẩn, thanh bên của editor | Ngay |
| Image · `image` | Ảnh của bộ | **trống** | `.b-outfit__media` | Ngay |
| Products · `products` | Sản phẩm trong bộ | **trống**, tối đa 6 | Danh sách mua | Ngay |

## 3. Cấu trúc HTML
```
div.b-outfit[.b-outfit--single][data-section-tab-panel][data-outfit-label][id][shopify_attributes]
  [div.b-outfit__media > img.b-outfit__image]
  [div.b-outfit__products > product-set]   hoặc   [p.b-outfit__hint]  (chỉ trong editor)
```
- `"tag": null` để Shopify không bọc thêm thẻ. Nhờ vậy các khung là anh em trực tiếp, và selector `~`, `:nth-child` của section mới đúng.
- `alt` lấy từ ảnh, thiếu thì là chuỗi rỗng. Nếu truyền `nil`, `image_tag` bỏ luôn thuộc tính và axe báo lỗi.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 4 | Luật `.b-outfit…` trong `{% stylesheet %}` |
| 5 | Không có `{% style %}` |

| Nút chỉnh công khai | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-b-outfit-media-order` | `order` của ảnh; đặt `1` thì ảnh đứng sau danh sách | `0` | `sections/outfits.liquid`, class `s-outfits--image-right`, từ 48em |

- Dưới 48em: một cột, ảnh ở trên. Từ 48em: hai cột bằng nhau.
- `.b-outfit--single` (chỉ có ảnh hoặc chỉ có danh sách) rộng tối đa `--stf-size-560` và nằm giữa. **Bẫy:** luật này phải đứng **sau** khối `@media`, nếu không từ 48em nó thua và khung lại chia hai cột.

## 5. JavaScript
Block không cần JS riêng. Đổi bộ do [section-tabs-js.md](section-tabs-js.md), mua hàng do [product-set-js.md](product-set-js.md).

## 6. Khả năng truy cập
axe 0 vi phạm ở 375 và 1440 (đo cả section). Khi JS chạy, khung nhận `role="tabpanel"` và tên từ tab của nó. Ảnh nằm trước danh sách trong HTML; `image_side` = Right chỉ đổi thứ tự **nhìn thấy**, và ảnh không nhận focus nên thứ tự Tab không đổi. **CHƯA KIỂM:** NVDA, VoiceOver, iPhone.

## 7. Hiệu năng
Ảnh lấy nguồn tối đa 2200 px, 8 cỡ trong `widths`. `sizes` với ảnh ngang **CHƯA KIỂM** trên ảnh thật: lượt T01-02a ghi nợ vì store chưa có ảnh phù hợp. Khung có `aspect-ratio: 4 / 5` nên ảnh có chỗ sẵn; CLS lúc tải đo được là 0.

## 8. Trạng thái và nội dung biên
| Tình huống | Trang khách | Theme editor |
|---|---|---|
| Có ảnh và sản phẩm | Hai cột từ 48em | Như trang khách |
| Chỉ một trong hai | Một khung, rộng tối đa 560 px | Như trang khách |
| Không có cả hai | Không in, không có tab | "Add an image or products to show this outfit." |
| Mọi sản phẩm đang nháp hoặc bị ẩn | Coi như không có sản phẩm (đọc code, chưa thử) | Như trên |

## 9. Phạm vi ảnh hưởng
Chỉ section `outfits`. Đổi `product-set` hoặc `media-tokens` thì kiểm lại block này; xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa file này
1. `node tools/qa/naming.cjs check blocks/_outfit.liquid`: `FAIL=0`.
2. HTML của fixture `/?view=qa-home-h3-outfits`: mỗi khung có `data-outfit-label` rồi mới tới `id="Outfit-…"`; số khung bằng số tab.
3. 1440: hai cột bằng nhau (±1 px). 375: ảnh trên, danh sách dưới.
4. Bộ chỉ có danh sách ở 1440: khung rộng tối đa 560 px, nằm giữa.
5. Trong theme editor: thanh bên hiện tên bộ; chọn block thì mở đúng tab; kéo đổi thứ tự thì tab đổi theo. Bước này đang là nợ **E27** (`docs/tasks/editor-debts.md`).

Cập nhật tài liệu này khi: đổi setting, thứ tự thuộc tính ở thẻ gốc, tỉ lệ khung, nút chỉnh công khai, hoặc trả xong nợ E27.

## Câu hỏi mở
- Có cần chỉ cho merchant cách lấy `id` của bộ để đặt link "shop the look" không? Nguồn nói đây là cách dùng thường gặp, nhưng `info` của setting chưa nhắc tới. Cần lead hoặc chủ dự án quyết.
