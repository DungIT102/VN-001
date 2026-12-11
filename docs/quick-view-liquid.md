# quick-view.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/quick-view.liquid`
Liên quan: [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) · [quick-view-js.md](quick-view-js.md) · [product-card-js.md](product-card-js.md) · [product-card-liquid.md](product-card-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [carousel-liquid.md](carousel-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/quick-view.md` · báo cáo `docs/reports/quick-view.md`

Section này KHÔNG nằm trong template nào. Nó là một "điểm cuối" (endpoint): `assets/quick-view.js` gọi `<url sản phẩm>?section_id=quick-view` (Section Rendering API, viết tắt SRA: Shopify trả về HTML của đúng một section, đã render với sản phẩm của URL đó) rồi chèn kết quả vào hộp thoại quick view. Viết tay. Người đọc nó là `quick-view.js` (qua `DOMParser`), không phải khách trực tiếp.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật + `docs/plans/quick-view.md` (Biên bản chốt 2026-12-10/11). Không có generator.
- **Hợp đồng ngầm với `quick-view.js` (đổi là gãy mà không báo lỗi):** gốc `.quick-view[data-quick-view-content]`; tiêu đề có `id="QuickViewTitle-<product.id>"` (JS dùng `[id^="QuickViewTitle-"]`); `form[data-quick-view-form]`; radio `input[name^="quick-view-option-"]`; ô số `[data-quantity-field]`, nút `[data-quantity-action]`, vỏ `[data-quantity-input]` (từ snippet `quantity-input`); nút Buy it now có `name="return_to"`; id radio theo vị trí (`QuickView-<product.id>-<option.position>-<chỉ số>`), JS lấy lại focus bằng id này sau khi thay nội dung.
- **Trần CSS: tài liệu lệch nhau.** Biên bản 12-11 (T02b) ghi trần 7 KB "raw"; chú thích trong CSS nhắc "cap 6144 B". Số đo thật của khối `{% stylesheet %}`: 8.543 B raw (có thụt lề và chú thích, `wc -c`, 2026-12-11); số minified chưa đo. Xem "Câu hỏi mở".
- Tên dễ nhầm: class `quick-view-dialog` (đặt bởi snippet vỏ) khác class `quick-view` (gốc nội dung). Các luật `.quick-view-dialog …` trong stylesheet này tác động lên vỏ do [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) in.

## 0b. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section không preset, không block, schema chỉ có `name` (`t:quick_view.name`); không thêm được trong editor |
| Nơi dùng | Chỉ qua fetch của `quick-view.js` (`?section_id=quick-view`). Không có trong `templates/*.json` |
| Mã PRD | PRD-14 |
| JS | Không có trong file; `quick-view.js` điều khiển ([quick-view-js.md](quick-view-js.md)) |
| Ngân sách | CSS: 0 B lúc tải trang collection (Biên bản 12-11); HTML fetch ≤ 30 KB (kế hoạch §8) |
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

### 1.3 Thứ tự ảnh: ảnh của biến thể đang chọn đứng đầu
Hai lượt `for pass in (1..2)` trong `capture carousel_slides`: lượt 1 chỉ lấy ảnh có `id == first_image_id` (ảnh `featured_image` của biến thể đang chọn, rơi về ảnh đầu sản phẩm), lượt 2 lấy phần còn lại; tối đa 8 ảnh. Nhờ đó đổi màu thì ảnh màu đó lên đầu (D9 spec, máy chủ render). Ảnh đầu `loading="eager"`, còn lại `lazy`.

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
│   └─ snippet 'carousel' (variant hero, landmark false, autoplay false) → .carousel__slide.quick-view__slide ×≤8
└─ div.quick-view__info
    ├─ p.quick-view__vendor         (nếu có vendor)
    ├─ h2#QuickViewTitle-<id>.quick-view__title
    ├─ p.quick-view__price          (giá hiện tại; giá gạch + chữ ẩn "Sale price"/"Regular price" khi giảm)
    ├─ form[data-quick-view-form] action=routes.cart_add_url
    │   ├─ fieldset.quick-view__option > legend + (input radio.visually-hidden + label) ×n   (chỉ khi has_choice)
    │   ├─ input[hidden name=id]  + snippet 'quantity-input' (name 'quantity') + div.quick-view__actions (Add to cart, Buy it now)   (còn hàng)
    │   └─ nút "Sold out" disabled                                                           (hết hàng)
    └─ a.quick-view__details href=current_variant.url
```
| Chọn thẻ | Lý do (đã ghi nhận) |
|---|---|
| `fieldset` + `legend` + radio cho mỗi option | AC B5 của kế hoạch: Color/Size là fieldset+legend radio |
| `<h2 id="QuickViewTitle-…">` | `quick-view.js` đặt `aria-labelledby` của dialog trỏ tới id này (kế hoạch §5) |
| `<form action="{{ routes.cart_add_url }}">` thường | Không JS vẫn thêm giỏ được; Buy it now là submit thường với `return_to` = checkout (Biên bản mặc định 3, không dùng `payment_button`) |
| Nút Add và Buy it now là hai `submit` trong một form | Buy it now: `JS bỏ qua khi `submitter.name == 'return_to'` |
| Radio hết hàng `disabled` + gạch ngang | Mặc định D6 của Biên bản |
| Một biến thể: `has_choice = false` ẩn Color/Size; hết hàng hẳn: chỉ nút "Sold out" disabled, ẩn Buy it now | Mặc định D11 |
| Gọi `quantity-input` với `name: 'quantity'`, `min: 1`, `stepper: true` | Dùng lại snippet; tham số `name` thêm cho block này ([quantity-input-liquid.md](quantity-input-liquid.md)) |
Ô màu: `value.swatch.color` hoặc `swatch.image` thì label thành ô màu (biến `--stf-qv-swatch` / `--stf-qv-swatch-image` đặt inline trên `<label>`, chữ giá trị thành `visually-hidden`); không có swatch thì ô chữ (Biên bản T02b).

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung | Ở đâu |
|---|---|---|
| 1 `base.css` | `visually-hidden`, focus ring | dùng, không sửa |
| 2a/2b | token màu, chữ (`body-xs`, `body-2xl`…) | dùng class preset trong markup |
| 3 snippet | CSS của `carousel`, `quantity-input` | đi kèm phản hồi SRA |
| 4 `{% stylesheet %}` | toàn bộ luật `.quick-view*` và các luật `.quick-view-dialog …` | file này |
| 5 `{% style %}` | **không có** | — |
Biến động duy nhất là `--stf-qv-swatch` / `--stf-qv-swatch-image` đặt bằng `style=""` trên label (không phải `{% style %}`): giá trị khác nhau theo từng ô màu.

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
| Vùng chạm | View details cao tối thiểu `--stf-size-36`; ô size cao `--stf-size-36`; ô swatch cao `--stf-size-24` (vùng min WCAG 2.2) |
Tên truy cập: giá trị swatch nằm trong `visually-hidden`; ô hết hàng thêm " (Sold out)" ẩn; giá giảm có chữ ẩn "Sale price"/"Regular price". Mọi chuỗi qua `t` (mục 7).

## 7. Khóa locale dùng
Khối `quick_view.*` ở [en-default-json.md](en-default-json.md) mục 1p; `carousel.slide_label` (có sẵn); schema `quick_view.name` ([en-default-schema-json.md](en-default-schema-json.md) mục 1k).

## 8. Trạng thái và nội dung biên
| Trạng thái | Hành vi (code) |
|---|---|
| Không ảnh | Không in `.quick-view__media`; ≥ 48em `.quick-view__info:only-child` chiếm cả hàng |
| > 8 ảnh | Cắt ở 8 (`limit: 8`, `media_count`) |
| Một biến thể | Không in fieldset option |
| Biến thể đang chọn hết hàng | Chỉ nút "Sold out" disabled, không Buy it now |
| Không có `current_variant` | Không in giá; `details_url` rơi về `product.url` |
| Vendor trống | Không in |
Nợ kiểm: biến thể hết hàng THẬT (store không có dữ liệu; đã mô phỏng, AC-T02a-N1 vế 3).

## 9. Phạm vi ảnh hưởng
| Đụng tới | Cần kiểm lại |
|---|---|
| `snippets/quantity-input.liquid` | `name: 'quantity'` đổi thành `updates[]` thì form giỏ nhận sai tên; xem [impact-map.md](impact-map.md) |
| `snippets/carousel.liquid` | Đổi class/tham số: carousel `hero` trong quick view; `landmark: false` bắt buộc (nhiều carousel/trang) |
| `assets/quick-view.js` | Hợp đồng ở mục 0 |
| Locale `quick_view.*` | Đổi khóa gãy chuỗi (Liquid in chuỗi thiếu dịch, không lỗi) |

## 10. Tự kiểm tra khi sửa
1. `curl -s "<store>/products/<handle>?section_id=quick-view"`: HTML có `.quick-view[data-quick-view-content]`, đúng 1 `h2[id^="QuickViewTitle-"]`, 1 `form[data-quick-view-form]`; sản phẩm 1 biến thể: 0 `fieldset`.
2. Sản phẩm Color+Size: 2 `fieldset`; `?option_values=<id>` đổi giá và ảnh đầu khớp biến thể.
3. Biến thể hết hàng: radio `disabled`; hết hàng hẳn: nút `quick-view__submit--sold-out` disabled và 0 nút Buy it now.
4. `shopify theme check --path .` → 0 error (kế hoạch DoD).
5. Mở dialog ở 1440 px: 2 cột 50/50, chỉ cột phải cuộn; 375 px: 1 cột, ảnh trên.
6. Preview ONLINE, giỏ rỗng: phản hồi SRA có `style[data-section-stylesheet]` (nợ AC-T03a-N3).
7. CSS: `wc -c` khối stylesheet hiện 8.543 B raw; min chưa đo.

Cập nhật tài liệu này khi: đổi id/class hợp đồng ở mục 0, đổi tham số gọi `quantity-input`/`carousel`, đổi trần CSS, thêm setting, hoặc PRD-08c đổi điểm mở quick view.

## Câu hỏi mở
- Trần CSS section: Biên bản T02b ghi 7 KB "raw", chú thích code ghi cap 6.144 B; số đo raw thật 8.543 B. Cần lead/người dùng xác nhận "raw" nghĩa là minified hay không và con số trần chính thức.
- Lý do chọn thứ tự ảnh "biến thể đứng đầu" chỉ có ghi nhận là mặc định D9 spec; chưa có ghi lý do cân nhắc phương án khác.
- Designer chưa xác nhận D1–D11 (spec §13) và các lệch ở mục 4 (nút đóng tròn, in hoa cố định, viền ô size).
