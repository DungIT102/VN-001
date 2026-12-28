# quick-view.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/quick-view.liquid`
Liên quan: [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) · [quick-view-js.md](quick-view-js.md) · [product-card-js.md](product-card-js.md) · [product-card-liquid.md](product-card-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [sale-label-liquid.md](sale-label-liquid.md) · [variant-options-liquid.md](variant-options-liquid.md) · [product-form-liquid.md](product-form-liquid.md) · [product-form-js.md](product-form-js.md) · [carousel-liquid.md](carousel-liquid.md) · [product-media-video-liquid.md](product-media-video-liquid.md) · [product-model-liquid.md](product-model-liquid.md) · [media-for-color-liquid.md](media-for-color-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/quick-view.md` · báo cáo `docs/reports/quick-view.md`

Section này KHÔNG nằm trong template nào. Nó là một "điểm cuối" (endpoint): `assets/quick-view.js` gọi `<url sản phẩm>?section_id=quick-view` (Section Rendering API, viết tắt SRA: Shopify trả về HTML của đúng một section, đã render với sản phẩm của URL đó) rồi chèn kết quả vào hộp thoại quick view. Viết tay. Người đọc nó là `quick-view.js` (qua `DOMParser`), không phải khách trực tiếp.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật + `docs/plans/quick-view.md` (Biên bản chốt 2026-12-10/11). Không có generator.
- **Hợp đồng ngầm (đổi là gãy mà không báo lỗi), từ PRD-17r chia hai nửa:**
  - Với `quick-view.js`: gốc `.quick-view[data-quick-view-content]`; tiêu đề có `id="QuickViewTitle-<product.id>"` (JS dùng `[id^="QuickViewTitle-"]`).
  - Với `product-form.js` (qua `bindProductForm`, xem [product-form-js.md](product-form-js.md) mục 2): `form[data-product-form]` (trước PRD-17r là `data-quick-view-form`), radio `input[data-option-input]` (trước là `name^="quick-view-option-"`), ô số `[data-quantity-field]`, nút `[data-quantity-action]`, vỏ `[data-quantity-input]`, nút Buy it now `name="return_to"`.
  - Với `look-view.js` (cửa sổ xem bộ, `home-feedback-2`): link "View details" mang `data-quick-view-details`. Xem mục 0c. Id radio `QuickView-<product.id>-<option.position>-<chỉ số>` do snippet `variant-options` sinh từ `id_prefix`; JS lấy lại focus bằng id này sau khi thay nội dung.
  - Section chỉ chịu trách nhiệm TRUYỀN đúng tham số cho 3 snippet (mục 3); markup, `name`, khóa dịch của chúng nằm ở [product-price-liquid.md](product-price-liquid.md), [variant-options-liquid.md](variant-options-liquid.md), [product-form-liquid.md](product-form-liquid.md).
- **Trần CSS: tài liệu lệch nhau.** Biên bản 12-11 (T02b) ghi trần 7 KB "raw"; chú thích trong CSS nhắc "cap 6144 B". Số đo 8.543 B raw (`wc -c`, 2026-12-11) là của khối stylesheet TRƯỚC PRD-17r; sau khi CSS giá/option/form chuyển sang snippet (T02) **chưa đo lại**. Xem "Câu hỏi mở".
- Tên dễ nhầm: class `quick-view-dialog` (đặt bởi snippet vỏ) khác class `quick-view` (gốc nội dung). Các luật `.quick-view-dialog …` trong stylesheet này tác động lên vỏ do [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) in.

## 0b. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section không preset, không block, schema chỉ có `name` (`t:quick_view.name`); không thêm được trong editor |
| Nơi dùng | Chỉ qua fetch của `quick-view.js` (`?section_id=quick-view`). Không có trong `templates/*.json` |
| Mã PRD | PRD-14 · PRD-19a (lọc màu) · PRD-29 T03b (video), T03c (mô hình 3D) |
| JS | Không có trong file; `quick-view.js` điều khiển ([quick-view-js.md](quick-view-js.md)) |
| Ngân sách | CSS: 0 B lúc tải trang collection (Biên bản 12-11); HTML fetch ≤ 30 KB (kế hoạch §8) |
| Snippet gọi (PRD-17r) | `product-price`, `variant-options`, `product-form` (+ `carousel`, `media-for-color`, `product-media-video` và `product-model` từ PRD-29); `quantity-input` gọi gián tiếp qua `product-form` |
| Setting | Không có setting riêng và không đọc `settings.*` (Grep 0 kết quả); phần giảm cạnh giá theo `badge_sale_in_price`, do `product-price` đọc; màu do vỏ quyết ([quick-view-dialog-liquid.md](quick-view-dialog-liquid.md)) |

## 0c. Cửa sổ xem bộ bỏ bớt ba phần (`home-feedback-2`)
**Vấn đề.** Người dùng muốn cửa sổ xem bộ chỉ có nút Add to cart, không "View details". Quick view thường ở nơi khác không được đổi.
**Giải pháp.** Section chỉ thêm thuộc tính `data-quick-view-details` vào link. `assets/look-view.js` (không phải section) gỡ, trước khi cột thông tin vào trang và mỗi lần đổi biến thể:

| Selector (`LEFT_OUT`) | Phần |
|---|---|
| `[data-quantity-input]` | ô số lượng; script để lại một ô ẩn số lượng 1 |
| `[name="return_to"]` | "Buy it now" |
| `[data-quick-view-details]` | "View details" |

**Được:** script không phải chọn theo class `quick-view__details` của file khác; HTML section giữ nguyên cho mọi nơi còn lại.
**Mất:** từ cửa sổ xem bộ không còn đường tới trang sản phẩm. **Bẫy:** bỏ hay đổi tên thuộc tính thì link hiện lại, không báo lỗi.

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
- **Giải pháp** (viết lại ở PRD-29 T03b, làm việc hoàn toàn trên `product.media`):
  1. `ordered_media`: media gắn biến thể (`featured_media`) lên đầu, phần còn lại giữ thứ tự của sản phẩm. Làm TRƯỚC khi đếm ảnh, nên media của biến thể không bị cắt dù nằm cuối.
  2. Gọi `media-for-color` ([media-for-color-liquid.md](media-for-color-liquid.md)) với `current_variant`. `has_matched_image` là `true` khi có ít nhất một ẢNH khớp màu. Chỉ video hay 3D khớp thì coi như không khớp và giữ mọi ảnh.
  3. `gallery_media`: duyệt 50 media đầu của `ordered_media`. Ảnh được lấy khi khớp màu (hoặc không ảnh nào khớp) và chưa đủ `max_images` = 8. Video (mục 1.4) và mô hình 3D (mục 1.6) luôn được lấy, không tính vào 8.
- Media đầu của gallery `eager`, còn lại `lazy`. Nhãn "i of N" đếm trên `gallery_media`.
- **Ưu.** Đổi biến thể không cần thêm JS để lọc: `quick-view.js` đã thay cả nội dung mỗi lần đổi.
- **Nhược.** Vòng dựng tập khớp lặp với `_product-media` (backlog). Khác gallery trang sản phẩm: ở đây có trần 8 ảnh, và mô hình 3D không lọc theo màu (mục 1.6).

### 1.4 Video trong xem nhanh (PRD-29 T03b, 2026-12-25)
- **Vấn đề.** Theme Store yêu cầu xem nhanh hiện rich media; trước đó section chỉ in ảnh.
- **Giải pháp.** Video tải lên, YouTube và Vimeo nằm cùng carousel với ảnh, theo thứ tự media của sản phẩm. Trình phát do [product-media-video-liquid.md](product-media-video-liquid.md) in, class `quick-view__video`. Slide video mang `data-media-type` (`video` hoặc `external_video`; slide 3D mang `model`, slide ảnh không có): `quick-view.js` cần nó để dừng video ([quick-view-js.md](quick-view-js.md) mục 2.10).
- Lead quyết định giữ MỌI video, kể cả video mang tên màu khác. Trần 8 chỉ tính ảnh (Lịch sử và mục 2 của `docs/tasks/product-3d-media.md`).
- Có video thì carousel nhận thêm class `quick-view__carousel--video`, để nút điều khiển không đè lên thanh phát:
| Bề rộng | Nút trước/sau và chấm |
|---|---|
| dưới 48em | nằm dưới khung ảnh, không đè lên trình phát |
| từ 48em | nổi, cách đáy 136 px (120 + lề 16): tránh thanh phát gốc 72 px và nút toàn màn hình của YouTube (mép trên cách đáy 128 px) |
- Vị trí này giữ nguyên ở mọi slide, kể cả slide ảnh, nên nút không nhảy dưới con trỏ. Chấm được xuống dòng, vì 8 ảnh cộng video có thể thành 12 chấm (288 px), rộng hơn khung ở màn hình 320 có thanh cuộn cổ điển.
- Khung video cùng cỡ với ảnh (`aspect-ratio: 1` ở bố cục một cột) và `object-fit: contain`. Focus: `padding` mở một dải nền dưới vòng focus, vì vòng ngoài bị track cắt và vòng vẽ trên trình phát tối sẽ không thấy.
- **Ưu.** Sản phẩm chỉ có ảnh không nhận class mới, nên giữ bố cục điều khiển cũ.
- **Nhược.** CSS và JS xem nhanh lớn hơn (mục 10 bước 7; [quick-view-js.md](quick-view-js.md) mục 5). 
- **Chuyển slide thì video dừng** (FIX-57, commit c02e5854). Việc này nằm ở `carousel-slider.js`, dùng chung với trang sản phẩm ([carousel-slider-js.md](carousel-slider-js.md) mục 16). Nợ: trên WebKit, mũi tên bên trong trình phát vẫn đổi slide; Vimeo thật chưa thử.
- **Cách khác đã cân nhắc.** Task chỉ ghi quyết định, không ghi phương án thay thế.

### 1.5 Đáy ảnh bị cắt ở cửa sổ thấp, và chữ 200 % (PRD-29 T03b)
- **Vấn đề.** Cửa sổ thấp hơn khoảng 704 px: hộp thoại chạm `max-height` và phần đáy của ảnh hay video bị cắt. Chữ 200 %: bố cục hai cột vẫn giữ trong khi mỗi cột đã quá hẹp, cắt mất ô số lượng và các nút.
- **Giải pháp.** (1) `.overlay-dialog__body` thành `grid` với hàng `minmax(0, 1fr)`. Phần tử bọc giữa body và `.quick-view` không có chiều cao riêng; hàng lưới này cho nó chiều cao nhìn thấy được, nhờ đó `height: 100%` của `.quick-view` mới có tác dụng. (2) `.overlay-dialog__panel` là container có tên (`container: quick-view / inline-size`). Hai cột chỉ bật khi đủ cả `@media (min-width: 48em)` và `@container quick-view (min-width: 37.5rem)`. `37.5rem` lớn theo cỡ chữ gốc của trang: 600 px ở cỡ thường, 1.200 px ở 200 %, nên panel hẹp quay về một cột cuộn được.
- **Ưu.** Ở cỡ chữ thường, từ 48em panel luôn rộng hơn 600 px nên bố cục không đổi.
- **Nhược.** Hai cột phụ thuộc HAI điều kiện. **Bẫy:** luật hai cột mới phải nằm trong cả hai khối, không thì nó chạy cả khi panel đã về một cột. **Bẫy thứ hai:** `@container` phải ghi tên `quick-view`. `product-model` cũng là container, nên truy vấn không tên sẽ hỏi khung 3D thay vì hỏi panel, và ảnh bìa 3D giữ hình vuông ở đầu một khung cao hơn.

### 1.6 Mô hình 3D trong xem nhanh (PRD-29 T03c, 2026-12-26)
- **Vấn đề.** Theme Store yêu cầu xem nhanh hiện rich media (task mục 8); trước T03c mô hình 3D không có slide.
- **Giải pháp.** Mỗi mô hình là một slide, theo thứ tự media. Slide in ảnh bìa và nút mở bằng `render 'product-model'` ([product-model-liquid.md](product-model-liquid.md)). Việc nạp khi bấm và gỡ khi đóng nằm ở JS: [quick-view-js.md](quick-view-js.md) mục 2.11.
- Lead quyết định: luôn hiện MỌI mô hình, không tính vào 8 ảnh; không in nút AR, vì điện thoại không mở được xem nhanh.

| Chi tiết trong code | Vì sao |
|---|---|
| Slide có `data-media-type="model"` và `data-media-id` | `product-model.js` tìm slide theo `data-media-id` để đóng mô hình khi đổi slide. **Bẫy:** mất thuộc tính này thì không báo lỗi |
| Mô hình không bật `has_video` | Nút của trình xem nằm ở hàng trên, nên nút carousel vẫn ở đáy như slide ảnh |
| Ảnh bìa `object-fit: contain` | Thấy trọn mô hình như trang sản phẩm; cùng khung nên mở 3D không xê dịch gì |
| `--stf-sn-product-model-controls-top` ở `.quick-view__media` | Một cột: nút đóng hộp đè góc trên của khung, nên hàng nút trình xem bắt đầu ở 16 + 36 + 4 = 56 px. Hai cột: nút đóng hộp nằm trên cột thông tin, nên đặt `initial` để snippet dùng lề riêng |
| `.overlay-dialog__header` dùng `inset-block`, `inset-inline` | Ở RTL nút đóng hộp sang trái, tránh nút đóng 3D |

- **Ưu.** Chưa bấm 3D thì 0 request 3D (AC C3-P1).
- **Nhược.** Không lọc mô hình theo màu như trang sản phẩm: sản phẩm có mô hình riêng cho từng màu sẽ hiện đủ mọi mô hình (P2, lead ghi nợ).
- **Cách khác đã cân nhắc.** Task không ghi phương án thay thế.

### 1.7 Câu báo tránh nút của mô hình đang mở (AC C3-A2, 2026-12-26)
- **Vấn đề.** Câu báo `[data-quick-view-status]` ("đang thêm", "thêm lỗi"…) nổi ở đầu khung ảnh, cách mép trên 16 px, nền đục. Khi 3D mở, nút phóng to, thu nhỏ, toàn màn hình cũng ở đó. Câu báo che nút đang có focus thì người dùng bàn phím không biết mình đang ở đâu (WCAG 2.4.11).
- **Giải pháp.** Chỉ khi focus ở TRONG mô hình đang mở, câu báo dời xuống dưới hàng nút:
```css
.quick-view-dialog:has(product-model[data-state='open']:focus-within) [data-quick-view-status] {
  translate: 0 calc(var(--stf-space-48) + var(--stf-size-44));
}
```
- **Cách tính.** Dời 48 + 44 = 92 px, cộng lề 16 px sẵn có: câu báo bắt đầu ở 108 px. Số này bằng 56 (đỉnh hàng nút ở một cột) + 44 (nút cao nhất) + 8 (khoảng hở, rộng hơn vòng focus). Hai cột có hàng nút cao hơn nên cùng số này vẫn đủ. Các biến tính bằng `rem`: chữ 200 % thì 108 thành 216 px.
- **Vì sao `translate`, không phải `inset`.** `translate` không tính là xê dịch bố cục: CLS 0, còn `inset` ra 0,0058 (css-builder đo).
- **Ưu.** Không đổi HTML và JS. Focus ở ngoài mô hình, hoặc 3D đóng, thì câu báo ở chỗ cũ.
- **Nhược.** Câu báo đổi chỗ khi khách Tab ra hoặc vào mô hình lúc nó đang hiện.
- **Cách khác đã cân nhắc** (Lịch sử `docs/tasks/product-3d-media.md`, 09:07 đến 11:07):

| Lựa chọn | Được | Mất | Kết luận |
|---|---|---|---|
| Dời khi focus ở trong mô hình | Nút trình xem đang focus không bị che; nút ngoài mô hình không bị câu báo đã dời che | Câu báo đổi chỗ khi Tab ra, vào | **Chọn** |
| Dời suốt lúc 3D mở | Câu báo đứng yên một chỗ | Che nút carousel (768, chữ 200 %, câu từ 70 ký tự, sản phẩm có cả video và 3D) | Đã thử, bỏ |
| Dời khi 3D mở, trừ lúc focus ở nút carousel | Nút carousel không bị che thêm | Che hết ô số lượng, nút tăng, "Buy it now" đang focus (768, chữ 200 %, cửa sổ cao từ 680 px trở xuống; câu dài: từ 768 px trở xuống) | Đã thử, bỏ |
| Dời hàng nút thay vì câu báo | — | Nút dịch chỗ; câu nhiều dòng vẫn che | Loại, chưa thử |
| Đổi chỗ câu báo ở mọi sản phẩm | — | Đổi cả sản phẩm không có 3D | Loại, chưa thử |

Kết quả đo (trang thật, Chromium, 768 và 1440, cửa sổ cao 600 đến 900, có RTL): 14/15 lượt không có nút nào bị che hết, CLS 0. Lượt trượt là lỗi có sẵn trước PRD-29, ghi ở "Đã biết" cuối trang.

## 2. Setting và tham số
Section **không có setting**: schema chỉ có `"name": "t:quick_view.name"`. Dữ liệu vào là `product` do URL `?section_id=` quyết định, cộng hai query:
| Query | Ý nghĩa | Ai gửi | Hiệu lực |
|---|---|---|---|
| `section_id=quick-view` | Chọn section này | `sectionUrl()` trong `quick-view.js` | Ngay |
| `option_values=<id,id>` | Id `product_option_value` đã chọn, Shopify chọn biến thể khớp | `changeVariant()` | Ngay |
| `variant=` (trong `href` thẻ, từ PRD-08b chọn màu) | JS xóa khi có `option_values` để option quyết định | `sectionUrl()` | Ngay |

Setting liên quan nằm ở nơi khác: `card_quick_view_show` (bật vỏ và `data-quick-view`), `card_quick_view_color_scheme` (màu hộp thoại), xem [main-collection-liquid.md](main-collection-liquid.md), [settings-schema-json.md](settings-schema-json.md). `card_quick_view_action` đã bị xóa (mục 6). `badge_sale_in_price` (phần giảm cạnh giá): [product-price-liquid.md](product-price-liquid.md) mục 5b.

## 3. Cấu trúc HTML
```
div.quick-view[data-quick-view-content]
├─ div.quick-view__media            (chỉ khi có ảnh, video hoặc mô hình 3D)
│   └─ snippet 'carousel' (variant hero, landmark false, autoplay false; class quick-view__carousel--video khi có video)
│       │  mỗi slide: role=group, aria-roledescription=slide, aria-label "i of N"   ← chỉ khi > 1 media (FIX-74)
│       ├─ .carousel__slide.quick-view__slide > img.quick-view__image            ×≤8 (đếm sau khi lọc màu)
│       ├─ .carousel__slide.quick-view__slide[data-media-type] > .quick-view__video   (mọi video, xen theo thứ tự media)
│       └─ .carousel__slide.quick-view__slide[data-media-type="model"][data-media-id] > product-model > img.quick-view__image   (mọi mô hình 3D; markup: product-model-liquid.md)
└─ div.quick-view__info
    ├─ p.quick-view__vendor         (nếu có vendor)
    ├─ h2#QuickViewTitle-<id>.quick-view__title
    ├─ [snippet 'product-price']    (giá; markup và khóa dịch: product-price-liquid.md)
    ├─ div.quick-view__purchase     (đường kẻ trên + padding đầu; chứa 2 snippet dưới)
    │   ├─ [snippet 'variant-options']  (fieldset radio, form="QuickViewForm-<id>")
    │   └─ [snippet 'product-form']     (form#QuickViewForm-<id>[data-product-form]: id ẩn, quantity-input, Add / Buy it now / Sold out)
    └─ a.quick-view__details[data-quick-view-details] href=current_variant.url
```
Ngoài ba lời gọi dưới đây, section gọi `render 'media-for-color'` (`product`, `variant: current_variant`) để lọc ảnh (mục 1.3), không in markup; `render 'product-media-video'` cho slide video (mục 1.4) và `render 'product-model'` cho slide 3D (`media`, `poster: image_html`, `name: image_alt`; `alt` trống thì tên là tên sản phẩm).

Ba lời gọi trong section (Grep `render 'product-price'|'variant-options'|'product-form'` ở `sections/quick-view.liquid`):
| Snippet | Tham số section truyền | Ghi chú |
|---|---|---|
| `product-price` | `product`, `variant: current_variant`, `show_saving: true` | `show_saving` in phần giảm ("-20%") sau giá gạch; mặc định của snippet là tắt, bỏ đi thì mất mà không báo lỗi. Biến `--stf-product-price-margin-end` đặt ở `.quick-view__info` (12 px) để cách giá 28 px (12 + gap 16) |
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
| 3 snippet | CSS của `carousel`, `quantity-input`, `product-model` (PRD-29), và (PRD-17r) `product-price`, `variant-options`, `product-form` | đi kèm phản hồi SRA |
| 4 `{% stylesheet %}` | chỉ còn: dialog (`.quick-view-dialog …`), bố cục (`.quick-view`, `__media`, `__image`, `__video`, `__info`, `__purchase`), điều khiển carousel khi có video (`.carousel.quick-view__carousel--video`, mục 1.4), `__vendor`, `__title`, `__details`, ảnh bìa 3D (`[data-media-type='model'] .quick-view__image`, mục 1.6), vùng status (`[data-quick-view-status]`, dời chỗ ở mục 1.7) và `[data-quick-view-content][aria-busy='true'] .quick-view__media` | file này |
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
- Ở bố cục hai cột (≥ 48em VÀ panel ≥ 37.5rem, mục 1.5) chỉ cột thông tin cuộn (`.quick-view__info { overflow-y: auto }`); ở một cột thì cả `.overlay-dialog__body` cuộn.
- `.carousel.quick-view__carousel--video` dùng hai class để thắng luật `.carousel--hero` của snippet bất kể thứ tự nạp. Luật con chạm `.carousel__dots`, `.carousel__controls`: đổi tên các class này trong `snippets/carousel.liquid` là gãy mà không báo lỗi.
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
| Video (PRD-29 T03b, AC C-A1) | đạt (Lịch sử `docs/tasks/product-3d-media.md`). **CHƯA KIỂM:** video không `alt` trên trang thật, Space dừng video ở WebKit, NVDA/VoiceOver, iPhone, theme editor (E31) |
| Mô hình 3D: bàn phím, axe (C3-A1) | Trang thật, Chromium 1440 và 768: đạt sau FIX-66, axe 0. WebKit, Firefox 1440: bàn phím đạt (axe chỉ chạy ở Chromium). Firefox trong Playwright không vòng Tab về nút X, một `<dialog>` trơn cũng vậy |
| Câu báo khi 3D mở (C3-A2) | Đạt cho phần của PRD-29, trang thật, Chromium (mục 1.7); WebKit, Firefox ở 768×600, chữ 200 %: che nhiều nhất 0,65 của một nút |
| Phần giảm cạnh giá (2026-12-26) | axe 0 ở 375 và 1440, trang thật, Chromium. Đổi biến thể thì số đổi đúng 4/4 bước, Chromium và Firefox. WebKit trang thật: chưa kiểm. Chi tiết: [product-price-liquid.md](product-price-liquid.md) mục 5b |
| Mô hình 3D và câu báo với NVDA/VoiceOver | **CHỜ NGƯỜI** |
Tên truy cập (giá trị swatch ẩn, " (Sold out)" ẩn, chữ ẩn "Sale price"/"Regular price") nay nằm ở snippet, xem tài liệu từng snippet. Mọi chuỗi qua `t` (mục 7).

## 7. Khóa locale dùng
Section tự dùng `quick_view.view_details` (Grep `sections/quick-view.liquid`) và `carousel.slide_label` (có sẵn); schema `quick_view.name`. Từ PRD-17r, chuỗi giá/option/nút nằm ở khóa `products.product.*` do 3 snippet dùng (6 khóa: `sale_price`, `regular_price`, `option_label`, `add_to_cart`, `buy_it_now`, `sold_out`); 6 khóa `quick_view.*` cũ tương ứng đã xóa. Phần giảm cạnh giá dùng khóa `product_card.*` ([sale-label-liquid.md](sale-label-liquid.md) mục 1). Chi tiết ở [en-default-json.md](en-default-json.md) mục 1p; schema ([en-default-schema-json.md](en-default-schema-json.md) mục 1k).

## 8. Trạng thái và nội dung biên
| Trạng thái | Hành vi (code) |
|---|---|
| Không ảnh, không video, không 3D | Không in `.quick-view__media`; ở hai cột `.quick-view__info:only-child` chiếm cả hàng |
| > 8 ảnh | Lọc màu trước, rồi giữ 8 ảnh (`max_images`) |
| > 8 ảnh kèm video | 8 ảnh và đủ video, video không tính vào trần (đọc code; **CHƯA KIỂM** trên sản phẩm thật) |
| Chỉ có mô hình 3D | Có khung ảnh: ảnh bìa và nút mở 3D (`qa-3d-only`, C3-N1 đạt ở Chromium 1440) |
| Mô hình 3D tải hỏng | Câu lỗi trong khung, bấm lại được; form vẫn chạy (C3-N3 đạt ở Chromium; [quick-view-js.md](quick-view-js.md) mục 2.11) |
| Hơn 50 media | Chỉ xét 50 media đầu |
| Có ảnh khớp màu | Chỉ ảnh khớp, nhãn "i of N" theo tập đó |
| Không ảnh nào khớp màu | Đủ ảnh sản phẩm như trước |
| Một biến thể | Không in fieldset option |
| Biến thể đang chọn hết hàng | Chỉ nút "Sold out" disabled, không Buy it now |
| Biến thể đang giảm giá | Giá, giá gạch, rồi phần giảm theo `badge_sale_in_price`; `off` thì không có phần giảm |
| Không có `current_variant` | Không in giá; `details_url` rơi về `product.url` |
| Vendor trống | Không in |
Nợ kiểm: biến thể hết hàng THẬT (store không có dữ liệu; đã mô phỏng, AC-T02a-N1 vế 3).

## 9. Phạm vi ảnh hưởng
| Đụng tới | Cần kiểm lại |
|---|---|
| `snippets/product-price`, `variant-options`, `product-form` | Đổi tên tham số (`form_id`, `id_prefix`, `name_prefix`) thì quick view gãy không báo lỗi; kiểm lại giá thường/giảm, sản phẩm 1 biến thể (0 fieldset), nhiều option, còn/hết hàng; xem [impact-map.md](impact-map.md) |
| `snippets/quantity-input.liquid` (gián tiếp qua `product-form`) | `name: 'quantity'` đổi thành `updates[]` thì form giỏ nhận sai tên; xem [impact-map.md](impact-map.md) |
| `snippets/product-media-video.liquid` | Dùng chung với trang sản phẩm: kiểm trình phát ở cả hai nơi |
| `snippets/product-model.liquid` | Dùng chung với trang sản phẩm. Đổi cỡ hoặc chỗ của hàng nút, `data-state`: tính lại 56 px (mục 1.6) và 108 px (mục 1.7) |
| `snippets/overlay-dialog.liquid` | Đổi cỡ `.overlay-dialog__close` (36 px): sửa `--stf-sn-product-model-controls-top` theo |
| `snippets/media-for-color.liquid` | Đổi luật khớp hoặc định dạng `,id,id,`: kiểm số ảnh theo từng màu |
| `assets/product-form.js` | Hợp đồng `data-product-form`, `data-option-input`, `data-quantity-*` ở mục 0 |
| `snippets/carousel.liquid` | Đổi class/tham số: carousel `hero` trong quick view; `landmark: false` bắt buộc (nhiều carousel/trang) |
| `assets/quick-view.js` | Hợp đồng ở mục 0 |
| `assets/look-view.js` | `data-quick-view-details`, `data-quantity-input`, `data-quantity-field`, nút `name="return_to"` (mục 0c): mở cửa sổ xem bộ và đổi biến thể, không thấy ba phần đó |
| Locale `quick_view.*` | Đổi khóa gãy chuỗi (Liquid in chuỗi thiếu dịch, không lỗi) |

## 10. Tự kiểm tra khi sửa
1. `curl -s "<store>/products/<handle>?section_id=quick-view"`: HTML có `.quick-view[data-quick-view-content]`, đúng 1 `h2[id^="QuickViewTitle-"]`, 1 `form[data-product-form]` có id `QuickViewForm-<product.id>`, 1 `.quick-view__purchase`; sản phẩm 1 biến thể: 0 `fieldset`.
2. Sản phẩm Color+Size: 2 `fieldset`; `?option_values=<id>` đổi giá và ảnh đầu khớp biến thể. `qa-unit-price`, setting mặc định: `500 ml` có 1 `.product-price__saving` là "-20%", `1 L` có 0.
3. Biến thể hết hàng: radio `disabled`; hết hàng hẳn: nút `quick-view__submit--sold-out` disabled và 0 nút Buy it now.
4. `shopify theme check --path .` → 0 error (kế hoạch DoD).
5. Mở dialog ở 1440 px: 2 cột 50/50, chỉ cột phải cuộn; 375 px: 1 cột, ảnh trên. 1440×600: đáy ảnh và thanh phát không bị cắt.
6. Preview ONLINE, giỏ rỗng: phản hồi SRA có `style[data-section-stylesheet]` (nợ AC-T03a-N3).
6b. Cửa sổ xem bộ: 0 ô số lượng nhìn thấy, 0 "Buy it now", 0 "View details"; đổi biến thể vẫn vậy; thêm giỏ gửi số lượng 1. Quick view từ thẻ sản phẩm vẫn đủ ba phần. Lead đã thử dữ liệu và thêm giỏ trên theme dev (`tools/qa/home-feedback-2.cjs`, FAIL=0); biến thể hết hàng trong cửa sổ bộ **CHƯA KIỂM**.
7. CSS: 3.194 B minified, 1.063 B gzip (`node tools/qa/css-size.cjs sections/quick-view.liquid`, 2026-12-26, sau PRD-29 T03c; sau T03b là 2.846 và 986 B). Số 8.543 B raw là của bản TRƯỚC PRD-17r.
8. `?section_id=quick-view&variant=<id>` của `strappy-back-midi-dress`: Red 6, Ivory 6, Black 5 ảnh; mở quick view rồi đổi màu: ảnh đổi đúng tập, focus ở ô màu vừa chọn, 0 lỗi console.
9. Sản phẩm có video (`qa-3d`, `qa-video`): thứ tự slide khớp thứ tự media (biến thể đứng đầu), nút điều khiển không đè lên thanh phát. Script: `tools/qa/quick-view-video.cjs` ca `order`, `frame`; `tools/qa/quick-view-video-a11y.cjs` ca `overlap`, `short`, `text200`; 0 dòng `FAIL`. **Lưu ý:** ca `order` của `quick-view-video.cjs` viết trước T03c, còn đòi 0 `product-model` trong hộp, nên không dùng để kết luận cho sản phẩm có 3D; dùng bước 10.
10. Sản phẩm có 3D (`qa-3d`, `qa-3d-only`): mỗi mô hình một slide, đúng thứ tự media, "i of N" tính cả mô hình; chưa bấm thì 0 request 3D. Script: `tools/qa/quick-view-3d.cjs` ca `order,same,idle,slide`; 0 dòng `FAIL`.
11. Câu báo khi 3D mở, ở 768 và 1440, mỗi bề rộng chạy HAI chiều cao cửa sổ `HEIGHT=600` và `HEIGHT=900`. Script (biến môi trường ở đầu file): `tools/qa/quick-view-3d-a11y.cjs`.

| Ca | Chữ | Mong đợi |
|---|---|---|
| `cover` | 100 % | Focus trong mô hình: câu báo cách mép trên 108 px. Không nút nào bị che hết |
| `cover200` | 200 % | Như trên, 216 px. Cao 600, câu 100 ký tự: còn trượt ở nút carousel, là nợ ghi ở dưới |
| `info200` | 200 % | Tab và Shift+Tab qua ô số lượng, nút mua: không control nào bị che hết |
| `shift` | 100 % | CLS 0; mỗi câu ghi vào vùng live đúng một lần |

Chạy thêm bản hỏng để chắc script còn bắt được lỗi: `BREAK=old` với `cover` và `BREAK=inset` với `shift` phải FAIL.

## Đã biết, ngoài phạm vi (người dùng chốt 2026-12-12; `docs/reports/product-form-core.md`)
- **Tràn ngang 7 px ở 320 px** trong dialog do `.carousel--hero .carousel__controls { width: max-content }` của `snippets/carousel.liquid`, có từ PRD-14 (WCAG 1.4.10). Xử lý ở FIX carousel riêng.
- **Long task khi mở quick view ~180–196 ms** (UpdateLayoutTree/Layout sau khi chèn HTML) và Add/cart drawer ~200–219 ms ở CPU×4, có sẵn ở baseline (A/B không hồi quy: mở 184,5 → 179,5 ms). Xử lý ở FIX perf riêng.

**Nợ P2 của xem nhanh ở chữ 200 % (ghi 2026-12-26, chờ một FIX riêng cho câu báo):**
- Cửa sổ cao 600, bề rộng 1440 và 768: câu báo dài che nút carousel. Đo trên trang thật ở 1440×600, câu 101 ký tự che hết 6 chấm và nút sang slide sau. Có sẵn trước PRD-29: tắt luật ở mục 1.7 thì kết quả y hệt. Câu tiếng Anh thật (40 ký tự) không che hết nút nào ở trang tĩnh.
- 768, sản phẩm có cả video và 3D: hàng chấm đè một phần nút mở 3D (3/9 điểm đo).
- 768: đệm trong suốt của header hộp phủ phần trên nút toàn màn hình của trình xem; phần còn bấm được là 76×52 px.

- Hai cột, thêm giỏ lỗi khi 3D đang mở: câu báo đè hàng nút 3D với người dùng chuột (bấm vẫn xuyên qua). Suy từ code.

**CHỜ NGƯỜI:** NVDA/VoiceOver, Safari máy thật.

Cập nhật tài liệu này khi: đổi id/class hợp đồng ở mục 0, đổi tham số gọi `product-price`/`variant-options`/`product-form`/`carousel`, đổi trần CSS, thêm setting, đổi chỗ câu báo hoặc hàng nút của `product-model` (mục 1.6, 1.7), có kết quả WebKit, Firefox cho 3D, hoặc PRD-08c đổi điểm mở quick view.

## Câu hỏi mở
- Trần CSS section: Biên bản T02b ghi 7 KB "raw", chú thích code ghi cap 6.144 B; số đo raw 8.543 B là trước PRD-17r; nay 3.194 B min, dưới cả hai con số. Cần lead/người dùng xác nhận "raw" nghĩa là minified hay không và con số trần chính thức.
- Lý do chọn thứ tự ảnh "biến thể đứng đầu" chỉ có ghi nhận là mặc định D9 spec; chưa có ghi lý do cân nhắc phương án khác.
- Designer chưa xác nhận D1–D11 (spec §13) và các lệch ở mục 4 (nút đóng tròn, in hoa cố định, viền ô size).
