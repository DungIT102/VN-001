# quick-view.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/quick-view.liquid`
Liên quan: [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) · [quick-view-js.md](quick-view-js.md) · [product-card-js.md](product-card-js.md) · [product-card-liquid.md](product-card-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [variant-options-liquid.md](variant-options-liquid.md) · [product-form-liquid.md](product-form-liquid.md) · [product-form-js.md](product-form-js.md) · [carousel-liquid.md](carousel-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/quick-view.md` · báo cáo `docs/reports/quick-view.md`

Section này KHÔNG nằm trong template nào. Nó là một "điểm cuối" (endpoint): `assets/quick-view.js` gọi `<url sản phẩm>?section_id=quick-view` (Section Rendering API, viết tắt SRA: Shopify trả về HTML của đúng một section, đã render với sản phẩm của URL đó) rồi chèn kết quả vào hộp thoại quick view. Viết tay. Người đọc nó là `quick-view.js` (qua `DOMParser`), không phải khách trực tiếp.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật + `docs/plans/quick-view.md` (Biên bản chốt 2026-12-10/11). Không có generator.
- **Hợp đồng ngầm (đổi là gãy mà không báo lỗi), từ PRD-17r chia hai nửa:**
  - Với `quick-view.js`: gốc `.quick-view[data-quick-view-content]`; tiêu đề có `id="QuickViewTitle-<product.id>"` (JS dùng `[id^="QuickViewTitle-"]`).
  - Với `product-form.js` (qua `bindProductForm`, xem [product-form-js.md](product-form-js.md) mục 2): `form[data-product-form]` (trước PRD-17r là `data-quick-view-form`), radio `input[data-option-input]` (trước là `name^="quick-view-option-"`), ô số `[data-quantity-field]`, nút `[data-quantity-action]`, vỏ `[data-quantity-input]`, nút Buy it now `name="return_to"`. Id radio `QuickView-<product.id>-<option.position>-<chỉ số>` do snippet `variant-options` sinh từ `id_prefix`; JS lấy lại focus bằng id này sau khi thay nội dung.
  - Section chỉ chịu trách nhiệm TRUYỀN đúng tham số cho 3 snippet (mục 3); markup, `name`, khóa dịch của chúng nằm ở [product-price-liquid.md](product-price-liquid.md), [variant-options-liquid.md](variant-options-liquid.md), [product-form-liquid.md](product-form-liquid.md).
- **Trần CSS: tài liệu lệch nhau.** Biên bản 12-11 (T02b) ghi trần 7 KB "raw"; chú thích trong CSS nhắc "cap 6144 B". Số đo 8.543 B raw (`wc -c`, 2026-12-11) là của khối stylesheet TRƯỚC PRD-17r; sau khi CSS giá/option/form chuyển sang snippet (T02) **chưa đo lại**. Xem "Câu hỏi mở".
- Tên dễ nhầm: class `quick-view-dialog` (đặt bởi snippet vỏ) khác class `quick-view` (gốc nội dung). Các luật `.quick-view-dialog …` trong stylesheet này tác động lên vỏ do [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) in.

## 0b. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section không preset, không block, schema chỉ có `name` (`t:quick_view.name`); không thêm được trong editor |
| Nơi dùng | Chỉ qua fetch của `quick-view.js` (`?section_id=quick-view`). Không có trong `templates/*.json` |
| Mã PRD | PRD-14 |
| JS | Không có trong file; `quick-view.js` điều khiển ([quick-view-js.md](quick-view-js.md)) |
| Ngân sách | CSS: 0 B lúc tải trang collection (Biên bản 12-11); HTML fetch ≤ 30 KB (kế hoạch §8) |
| Snippet gọi (PRD-17r) | `product-price`, `variant-options`, `product-form` (+ `carousel`); `quantity-input` gọi gián tiếp qua `product-form` |
| Setting | Không có setting riêng và không đọc `settings.*` (Grep 0 kết quả); màu do vỏ quyết ([quick-view-dialog-liquid.md](quick-view-dialog-liquid.md)) |

## 1. Quyết định kiến trúc (Biên bản chốt `docs/plans/quick-view.md` §0)

### 1.1 Máy chủ render nội dung (Section Rendering API), không dựng DOM bằng JS
- **Vấn đề:** quick view cần giá, ảnh, tồn kho theo biến thể và tiền tệ của Markets. Nếu in sẵn markup mỗi thẻ thì DOM nhân lên (lưới 24 thẻ ≈ 1.720 node đã nặng). Nếu dựng từ JSON phía client thì phải tự tính giá và tiền tệ.
- **Giải pháp (Biên bản "A"):** một section `quick-view` render đúng một sản phẩm; JS chỉ lấy HTML và chèn. Đổi Color/Size cũng gọi lại cùng endpoint với `?option_values=<id,id>`.
- **Ưu:** 0 B JS lúc tải trang; giá, tồn kho, Markets luôn đúng vì do máy chủ tính; không dính trần 250 biến thể của `product.variants`.
- **Nhược (Biên bản):** mỗi lần đổi option chờ một request (~150–300 ms), nên cần trạng thái đang tải ([quick-view-js.md](quick-view-js.md) mục 4).
- **Cách khác đã cân nhắc (Biên bản):**
| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| A. SRA + JS nạp lười (chọn) | 0 B JS lúc tải; đúng giá/tồn kho/Markets; không trần 250 | mỗi đổi option 1 request | Có |
| B. JSON biến thể phía client | không chờ khi đổi option | +~2 KB JS, trần 250 biến thể | Loại: chạm trần JS 16 KB |
| Loại cứng: markup sẵn mỗi thẻ; dựng DOM từ `/products/x.js` | — | DOM × 24; tự tính giá | Loại |

### 1.2 CSS nằm trong `{% stylesheet %}` của section, JS chèn thẻ `data-section-stylesheet` (Biên bản 2026-12-11)
- **Vấn đề:** CSS quick view (~8,5 KB raw) mà để ở vỏ hay `base.css` thì mọi trang collection phải tải dù khách không mở.
- **Giải pháp:** toàn bộ CSS quick view ở `{% stylesheet %}` của file này (tầng 4). Phản hồi SRA của Shopify mang kèm thẻ `<style data-section-stylesheet>` gồm CSS của section và snippet nó render (`carousel`, `quantity-input`); `quick-view.js` (`installStyle`) chèn đúng một thẻ vào vỏ TRƯỚC `showModal()`.
- **Ưu:** 0 B CSS quick view lúc tải collection; CSS `quantity-input`/`carousel` đi kèm phản hồi.
- **Nhược (người dùng chấp nhận):** theme dev local không cắt bundle nên KHÔNG chứng minh được thẻ style có trong phản hồi; chỉ preview online chứng minh (AC-T03a-N3, nợ kiểm: "kiểm tay preview online khi giỏ rỗng"). Thẻ style không có trong phản hồi thì quick view mất style.
- **Cách khác:** CSS ở stylesheet của vỏ (đã chọn lúc đầu, rồi bỏ). Biên bản ghi: không có thẻ style thì "quay về vỏ (chỉ dời khối CSS)".

### 1.3 Ảnh: lọc theo màu, ảnh của biến thể đang chọn đứng đầu
- **Vấn đề.** Đổi màu mà còn ảnh màu khác thì khách phải tự tìm (PRD-19a, người dùng: "làm luôn quick view lọc theo màu nhé").
- **Giải pháp.** Gọi `media-for-color` ([media-for-color-liquid.md](media-for-color-liquid.md)) với `current_variant`. Snippet trả id MEDIA, khác id ảnh của `product.images`, nên section duyệt `product.media` (50 đầu) và chỉ lấy `media_type == 'image'`. Có ảnh khớp thì `images` là tập đó, ảnh gắn biến thể (`featured_media`) được đưa lên đầu TRƯỚC khi cắt còn 8. Không ảnh nào khớp (kể cả khi chỉ video/3D khớp) thì giữ `product.images` và `featured_image` như cũ.
- Hai lượt `for pass in (1..2)` trong `capture carousel_slides`: lượt 1 chỉ lấy `id == first_image_id`, lượt 2 lấy phần còn lại, trên `images`, `limit: 8`. Ảnh đầu `eager`, còn lại `lazy`.
- **Ưu.** Không thêm JS: `quick-view.js` đã thay cả nội dung mỗi lần đổi biến thể.
- **Nhược.** Vòng dựng tập khớp lặp với `_product-media` (backlog). Khác gallery trang sản phẩm: ở đây chỉ có ảnh.

## 2. Setting và tham số
Section **không có setting**: schema chỉ có `"name": "t:quick_view.name"`. Dữ liệu vào là `product` do URL `?section_id=` quyết định, cộng hai query:
| Query | Ý nghĩa | Ai gửi | Hiệu lực |
|---|---|---|---|
| `section_id=quick-view` | Chọn section này | `sectionUrl()` trong `quick-view.js` | Ngay |
| `option_values=<id,id>` | Id `product_option_value` đã chọn, Shopify chọn biến thể khớp | `changeVariant()` | Ngay |
| `variant=` (trong `href` thẻ, từ PRD-08b chọn màu) | JS xóa khi có `option_values` để option quyết định | `sectionUrl()` | Ngay |

Setting liên quan nằm ở nơi khác: `card_quick_view_show` (bật vỏ và `data-quick-view`), `card_quick_view_color_scheme` (màu hộp thoại), xem [main-collection-liquid.md](main-collection-liquid.md), [settings-schema-json.md](settings-schema-json.md). `card_quick_view_action` đã bị xóa (mục 6).

## 3. Cấu trúc HTML
```
div.quick-view[data-quick-view-content]
├─ div.quick-view__media            (chỉ khi có ảnh)
│   └─ snippet 'carousel' (variant hero, landmark false, autoplay false) → .carousel__slide.quick-view__slide ×≤8 (đếm sau khi lọc màu)
└─ div.quick-view__info
    ├─ p.quick-view__vendor         (nếu có vendor)
    ├─ h2#QuickViewTitle-<id>.quick-view__title
    ├─ [snippet 'product-price']    (giá; markup và khóa dịch: product-price-liquid.md)
    ├─ div.quick-view__purchase     (đường kẻ trên + padding đầu; chứa 2 snippet dưới)
    │   ├─ [snippet 'variant-options']  (fieldset radio, form="QuickViewForm-<id>")
    │   └─ [snippet 'product-form']     (form#QuickViewForm-<id>[data-product-form]: id ẩn, quantity-input, Add / Buy it now / Sold out)
    └─ a.quick-view__details href=current_variant.url
```
Ngoài ba lời gọi dưới đây, section gọi `render 'media-for-color'` (`product`, `variant: current_variant`) để lọc ảnh (mục 1.3), không in markup.

Ba lời gọi trong section (Grep `render 'product-price'|'variant-options'|'product-form'` ở `sections/quick-view.liquid`):
| Snippet | Tham số section truyền | Ghi chú |
|---|---|---|
| `product-price` | `product`, `variant: current_variant` | Biến `--stf-product-price-margin-end` đặt ở `.quick-view__info` (12 px) để cách giá 28 px (12 + gap 16) |
| `variant-options` | `product`, `form_id` = `QuickViewForm-<product.id>`, `id_prefix` = `QuickView-<product.id>`, `name_prefix: 'quick-view-option-'` | `form_id` PHẢI trùng id form của `product-form`: radio nằm ngoài `<form>` nên nối bằng thuộc tính `form=`; lệch thì chọn option không gửi gì, không báo lỗi. `name_prefix` khác mặc định `option-` của snippet |
| `product-form` | `product`, `variant: current_variant`, `show_quantity: true`, `show_dynamic: true`, `form_id` (cùng biến), `id_prefix: 'QuickView'` | `show_dynamic` in Buy it now; `id_prefix` ghép thành id ô số `QuickView-Quantity-<product.id>` |
| Chọn thẻ ở phần còn lại của section | Lý do (đã ghi nhận) |
|---|---|
| `<h2 id="QuickViewTitle-…">` | `quick-view.js` đặt `aria-labelledby` của dialog trỏ tới id này (kế hoạch §5) |
| `div.quick-view__purchase` bọc 2 snippet | Section sở hữu đường kẻ ngăn giá với khối mua (`border-top` + `padding-block-start: --stf-space-32`); snippet không biết ngữ cảnh đặt chúng (chú thích CSS trong file) |
Lý do chọn `fieldset`/`legend`, `<form>` thường, hai nút submit, radio hết hàng `disabled`, ô màu, và trạng thái một biến thể/hết hàng: xem [variant-options-liquid.md](variant-options-liquid.md) và [product-form-liquid.md](product-form-liquid.md) (các mục đó đã chuyển sang snippet ở PRD-17r, không lặp ở đây).

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung | Ở đâu |
|---|---|---|
| 1 `base.css` | `visually-hidden`, focus ring | dùng, không sửa |
| 2a/2b | token màu, chữ (`body-xs`, `body-2xl`…) | dùng class preset trong markup |
| 3 snippet | CSS của `carousel`, `quantity-input`, và (PRD-17r) `product-price`, `variant-options`, `product-form` | đi kèm phản hồi SRA |
| 4 `{% stylesheet %}` | chỉ còn: dialog (`.quick-view-dialog …`), bố cục (`.quick-view`, `__media`, `__image`, `__info`, `__purchase`), `__vendor`, `__title`, `__details`, vùng status (`[data-quick-view-status]`) và `[data-quick-view-content][aria-busy='true'] .quick-view__media` | file này |
| 5 `{% style %}` | **không có** | — |
Biến inline `--stf-variant-options-swatch` / `--stf-variant-options-swatch-image` (tên cũ `--stf-qv-swatch*`) nay do snippet `variant-options` đặt bằng `style=""` trên label; section không còn đặt biến động nào.

**Tên cũ → mới (PRD-17r).** Luật giá, option, nút mua đã chuyển sang snippet; 25 selector chết (Grep 0 kết quả trong `sections/ snippets/ assets/ blocks/`) đã gỡ khỏi stylesheet. Code viết tay theo tên cũ KHÔNG báo lỗi, chỉ không ăn style.
| Tên cũ trong section | Nay |
|---|---|
| `.quick-view__price`, `__option`, `__actions`, `__submit--sold-out` (các class mục 3 bản cũ) | class `product-price__*`, `variant-options__*`, `product-form__*` trong snippet tương ứng |
| `form[data-quick-view-form]` | `form[data-product-form]` |
| `--stf-qv-swatch`, `--stf-qv-swatch-image` | `--stf-variant-options-swatch`, `--stf-variant-options-swatch-image` |
Bảng tra từng luật CSS giá/option/form: xem mục CSS của [product-price-liquid.md](product-price-liquid.md), [variant-options-liquid.md](variant-options-liquid.md), [product-form-liquid.md](product-form-liquid.md); không chép lại ở đây.

**Bẫy.**
- `{% stylesheet %}` không render Liquid. Mọi giá trị đi qua `var(--stf-…)`.
- Thông báo trạng thái nổi (`[data-quick-view-status]`) nằm NGOÀI nội dung (trong vỏ) nhưng luật CSS của nó ở đây; không có thẻ style thì nó trần trụi.
- Ở ≥ 48em chỉ cột thông tin cuộn (`.quick-view__info { overflow-y: auto }`); dưới 48em cả `.overlay-dialog__body` cuộn.
- `z-index: 1` viết số thẳng (không token `--stf-z-raised`) vì dạng token làm CSS vượt trần byte (chú thích trong code; báo cáo P2).
- Lệch thiết kế đã được chấp nhận (Biên bản T02b): nút đóng tròn, font tiêu đề = heading theme, nút theo token nút toàn cục, viền ô size theo `--stf-input-border` (~3,3:1); vendor, tiêu đề, legend, View details luôn in hoa (ghi đè `--stf-tt-*` của merchant). Rộng modal giữ `--stf-size-1024` đến khi FR-QV-2 có token ~965.
- Trạng thái: `[data-quick-view-content][aria-busy='true']` làm ảnh mờ (`opacity` token 50%), chữ giữ nguyên độ tương phản; nút Add có `data-loading`.
- `forced-colors`: ô swatch giữ màu (`forced-color-adjust: none`), ô chọn có `outline` `Highlight`.

## 5. JavaScript
Không có JS trong file. Section chỉ in HTML; hành vi ở [quick-view-js.md](quick-view-js.md). `<script>` trong phản hồi (do `carousel`) không chạy khi chèn bằng `replaceChildren`; JS tự `import()` URL `carousel-slider` đọc từ `script[src*="carousel-slider"]` của phản hồi.

## 6. Khả năng truy cập
Nguồn: báo cáo `docs/reports/quick-view.md` (B5), chưa tự chạy lại.
| Mục | Kết quả |
|---|---|
| axe khi mở (Chromium + Firefox, 375/1440) | 0 vi phạm (T07-A1) |
| Bàn phím, 2.4.11 (không bị che), reflow 320 px, forced-colors | đạt (T07-A1) |
| Chuỗi 1,5× | đạt (T05-A1) |
| NVDA/VoiceOver | **CHỜ NGƯỜI** (AC-T07-A2) |
| Vùng chạm | View details cao tối thiểu `--stf-size-36` (còn ở section). Ô size/swatch và stepper do snippet sở hữu |
| Sau PRD-17r (báo cáo `docs/reports/product-form-core.md`, B6) | axe 0 vi phạm mọi mức ở nghỉ / Tab hết vòng / đổi biến thể / lỗi × 1440 và 375, và nghỉ ở 320×256; Tab 23 điểm dừng, vòng khép kín; stepper 40×42, radio màu 64×24, size 64×36, nút 44 cao. NVDA/VoiceOver vẫn CHỜ NGƯỜI |
Tên truy cập (giá trị swatch ẩn, " (Sold out)" ẩn, chữ ẩn "Sale price"/"Regular price") nay nằm ở snippet, xem tài liệu từng snippet. Mọi chuỗi qua `t` (mục 7).

## 7. Khóa locale dùng
Section tự dùng `quick_view.view_details` (Grep `sections/quick-view.liquid`) và `carousel.slide_label` (có sẵn); schema `quick_view.name`. Từ PRD-17r, chuỗi giá/option/nút nằm ở khóa `products.product.*` do 3 snippet dùng (6 khóa: `sale_price`, `regular_price`, `option_label`, `add_to_cart`, `buy_it_now`, `sold_out`); 6 khóa `quick_view.*` cũ tương ứng đã xóa. Chi tiết ở [en-default-json.md](en-default-json.md) mục 1p; schema ([en-default-schema-json.md](en-default-schema-json.md) mục 1k).

## 8. Trạng thái và nội dung biên
| Trạng thái | Hành vi (code) |
|---|---|
| Không ảnh | Không in `.quick-view__media`; ≥ 48em `.quick-view__info:only-child` chiếm cả hàng |
| > 8 ảnh | Lọc màu trước, rồi cắt ở 8 (`limit: 8`, `media_count`) |
| Có ảnh khớp màu | Chỉ ảnh khớp, nhãn "i of N" theo tập đó |
| Không ảnh nào khớp màu | Đủ ảnh sản phẩm như trước |
| Một biến thể | Không in fieldset option |
| Biến thể đang chọn hết hàng | Chỉ nút "Sold out" disabled, không Buy it now |
| Không có `current_variant` | Không in giá; `details_url` rơi về `product.url` |
| Vendor trống | Không in |
Nợ kiểm: biến thể hết hàng THẬT (store không có dữ liệu; đã mô phỏng, AC-T02a-N1 vế 3).

## 9. Phạm vi ảnh hưởng
| Đụng tới | Cần kiểm lại |
|---|---|
| `snippets/product-price`, `variant-options`, `product-form` | Đổi tên tham số (`form_id`, `id_prefix`, `name_prefix`) thì quick view gãy không báo lỗi; kiểm lại giá thường/giảm, sản phẩm 1 biến thể (0 fieldset), nhiều option, còn/hết hàng; xem [impact-map.md](impact-map.md) |
| `snippets/quantity-input.liquid` (gián tiếp qua `product-form`) | `name: 'quantity'` đổi thành `updates[]` thì form giỏ nhận sai tên; xem [impact-map.md](impact-map.md) |
| `snippets/media-for-color.liquid` | Đổi luật khớp hoặc định dạng `,id,id,`: kiểm số ảnh theo từng màu |
| `assets/product-form.js` | Hợp đồng `data-product-form`, `data-option-input`, `data-quantity-*` ở mục 0 |
| `snippets/carousel.liquid` | Đổi class/tham số: carousel `hero` trong quick view; `landmark: false` bắt buộc (nhiều carousel/trang) |
| `assets/quick-view.js` | Hợp đồng ở mục 0 |
| Locale `quick_view.*` | Đổi khóa gãy chuỗi (Liquid in chuỗi thiếu dịch, không lỗi) |

## 10. Tự kiểm tra khi sửa
1. `curl -s "<store>/products/<handle>?section_id=quick-view"`: HTML có `.quick-view[data-quick-view-content]`, đúng 1 `h2[id^="QuickViewTitle-"]`, 1 `form[data-product-form]` có id `QuickViewForm-<product.id>`, 1 `.quick-view__purchase`; sản phẩm 1 biến thể: 0 `fieldset`.
2. Sản phẩm Color+Size: 2 `fieldset`; `?option_values=<id>` đổi giá và ảnh đầu khớp biến thể.
3. Biến thể hết hàng: radio `disabled`; hết hàng hẳn: nút `quick-view__submit--sold-out` disabled và 0 nút Buy it now.
4. `shopify theme check --path .` → 0 error (kế hoạch DoD).
5. Mở dialog ở 1440 px: 2 cột 50/50, chỉ cột phải cuộn; 375 px: 1 cột, ảnh trên.
6. Preview ONLINE, giỏ rỗng: phản hồi SRA có `style[data-section-stylesheet]` (nợ AC-T03a-N3).
7. CSS: 8.543 B raw là số TRƯỚC PRD-17r; đo lại bằng `wc -c` khối stylesheet (kỳ vọng nhỏ hơn vì luật giá/option/form đã chuyển); min chưa đo.
8. `?section_id=quick-view&variant=<id>` của `strappy-back-midi-dress`: Red 6, Ivory 6, Black 5 ảnh; mở quick view rồi đổi màu: ảnh đổi đúng tập, focus ở ô màu vừa chọn, 0 lỗi console.

## Đã biết, ngoài phạm vi (người dùng chốt 2026-12-12; `docs/reports/product-form-core.md`)
- **Tràn ngang 7 px ở 320 px** trong dialog do `.carousel--hero .carousel__controls { width: max-content }` của `snippets/carousel.liquid`, có từ PRD-14 (WCAG 1.4.10). Xử lý ở FIX carousel riêng.
- **Long task khi mở quick view ~180–196 ms** (UpdateLayoutTree/Layout sau khi chèn HTML) và Add/cart drawer ~200–219 ms ở CPU×4, có sẵn ở baseline (A/B không hồi quy: mở 184,5 → 179,5 ms). Xử lý ở FIX perf riêng.

Cập nhật tài liệu này khi: đổi id/class hợp đồng ở mục 0, đổi tham số gọi `product-price`/`variant-options`/`product-form`/`carousel`, đổi trần CSS, thêm setting, hoặc PRD-08c đổi điểm mở quick view.

## Câu hỏi mở
- Trần CSS section: Biên bản T02b ghi 7 KB "raw", chú thích code ghi cap 6.144 B; số đo raw 8.543 B (trước PRD-17r, chưa đo lại sau khi CSS chuyển sang snippet). Cần lead/người dùng xác nhận "raw" nghĩa là minified hay không và con số trần chính thức.
- Lý do chọn thứ tự ảnh "biến thể đứng đầu" chỉ có ghi nhận là mặc định D9 spec; chưa có ghi lý do cân nhắc phương án khác.
- Designer chưa xác nhận D1–D11 (spec §13) và các lệch ở mục 4 (nút đóng tròn, in hoa cố định, viền ô size).
