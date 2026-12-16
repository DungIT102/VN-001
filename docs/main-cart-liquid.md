# main-cart.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-cart.liquid`
Liên quan: [cart-page-js.md](cart-page-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [cart-json.md](cart-json.md) · [site-footer-liquid.md](site-footer-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/main-cart.md` · `docs/specs/main-cart.md`

Section của trang giỏ hàng `/cart`, viết tay. Bản đầu (PRD-07) là trang tối giản không JS; PRD-18 làm lại theo thiết kế: tiêu đề CART, bảng dòng sản phẩm, cột tóm tắt bên phải do **4 block riêng tư** in ra (`_cart-totals`, `_cart-note`, `_cart-checkout-button`, `_cart-payment-icons`; tài liệu của 4 block này do lô khác viết, chưa có link). Section đọc dữ liệu `cart`, in bằng snippet `cart-line-item`; gốc là custom element `<cart-page>` ([cart-page-js.md](cart-page-js.md)) để đổi số lượng không tải lại trang.

## 0. Tóm tắt
| Hạng mục | Giá trị |
|---|---|
| Đơn vị | Section trong `templates/cart.json` (khóa `main`) |
| Mã PRD | PRD-18 (thay bản PRD-07) |
| JS | Có, nạp lười: `cart-page.js` (loader, +766 B gz lúc tải) → `cart-drawer-update.js` (import khi có ý định tương tác) |
| Setting của section | Không (`settings: []`). Đọc setting toàn cục `settings.cart_empty_message`, `cart_empty_button_label`, `cart_empty_button_link`; ghi chú do block `_cart-note` quyết |
| Ngân sách CSS | ≤ 3.700 B min cho 5 file (section + 4 block); đo sau C1: 3.657 B (báo cáo FX-C1). Chỉ nạp ở `/cart` |
| Ngân sách JS lúc tải | loader ≤ 800 B gz; đo 766 (báo cáo T06-P1) |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: file thật, rồi `docs/plans/main-cart.md` mục 0 (Biên bản chốt). Không generator.
- **Bẫy hợp đồng.** Section phụ thuộc tên do snippet `cart-line-item`/`quantity-input` in ra (`data-key`, `data-quantity-field`, `data-quantity-action`, `.cart-line-item__remove`, `CartPage-Error-<key>`) và JS đọc lại theo tên: đổi một bên mà quên bên kia **không báo lỗi**, chỉ mất chức năng.
- Chú thích "vì sao" của CSS nằm trong `{% comment %}` ngay trên thẻ `{% stylesheet %}` (CLAUDE §3, FIX-12); không thêm chú thích vào trong thẻ.

## 1. Quyết định kiến trúc (Biên bản chốt 2026-12-15)

### 1.1 Cập nhật không tải lại: dùng chung một module với drawer
- **Vấn đề.** Thiết kế `/cart` có −/+/xóa; AC-18-2 đòi cập nhật tổng, bong bóng đếm, live region, focus mà không tải lại.
- **Giải pháp.** Phương án B: tổng quát hóa `cart-drawer-update.js` (thêm tham số phạm vi `scope`) và thêm loader nhỏ `cart-page.js`. Hai nơi dùng một logic. Section in `data-update-src`, `data-section-id`, `data-error-network` cho loader.
- **Ưu.** Một nguồn logic cho drawer và trang; đúng thiết kế; hành vi (hàng đợi, live, focus) giống drawer.
- **Nhược.** Sửa module dùng chung → phải kiểm hồi quy drawer; thêm task 03/04; +766 B gz JS lúc tải `/cart`.
- **Cách khác đã cân nhắc** (Biên bản chốt):

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A: 0 JS, tải lại, bỏ −/+ | Ít task, 0 JS | Lệch thiết kế | Không (người dùng chọn B) |
| **B: tổng quát hóa module chung + loader** | Đúng thiết kế, một nguồn logic | Hồi quy drawer; +≈0,5 KB gz (thực tế 766 B) | **Chọn** |
| Module cập nhật riêng cho trang | Không đụng drawer | Lặp logic (CLAUDE §0.5 luật 4) | Loại |

### 1.2 Giao diện trang RIÊNG, snippet dùng chung
- **Vấn đề.** Drawer (sidebar) và trang giỏ khác bố cục; người dùng nhắc sau khi chốt.
- **Giải pháp.** Người dùng "ok": CSS bố cục bảng viết đè ở tầng 4 của `main-cart`; chỉ dùng chung markup/dữ liệu dòng (`cart-line-item`, `quantity-input`) và logic. Selector đè dùng hai class (`.main-cart .cart-line-item`) vì thứ tự bundle không đảm bảo.
- **Nhược.** Sửa hai snippet chung thì phải kiểm lại cả drawer và `/cart`. Luật busy (`aria-busy`) trùng với drawer: đề xuất gộp vào `cart-line-item` đã ghi `docs/refactor-backlog.md`.

### 1.3 Không JS vẫn mua được
- Form `method="post"` tới `routes.cart_url`; khi `@media (scripting: none)` nút −/+ ẩn (không làm gì khi không script), ô số vẫn gõ được; nút **Update** hiện. Khi `@media (scripting: enabled)` Update ẩn vì stepper tự cập nhật.
- **Ưu.** Đúng AC-18-3. **Nhược.** Dựa vào media feature `scripting`; **WebKit cho đường không JS chưa kiểm** (nợ từ PRD-07).
- Chi tiết loader khi import lỗi (trả về form gốc): [cart-page-js.md](cart-page-js.md) mục 4.

### 1.4 `min-block-size: 100svh` (FX-C1)
- **Vấn đề.** Xóa dòng cuối thì `cart-drawer-update.js` thay vùng nội dung bằng trạng thái rỗng ngắn, trang co lại và footer nhảy lên: **CLS 0.108 ở 1440, 0.284 ở 375** (đo hri=false, ~0,6 s sau input; báo cáo C1).
- **Giải pháp.** `.main-cart { min-block-size: 100svh }`: sàn cao bằng màn hình giữ footer dưới màn hình đầu, không dịch chuyển. Sau sửa: CLS 0 / 0 (FX-N1), axe 0, không cuộn ngang ở 320/375/1440 giỏ 2 dòng và giỏ rỗng. Dùng `svh` để thanh địa chỉ mobile không đổi chiều cao; không có token đơn vị viewport (tiền lệ `slideshow.liquid`).
- **Ưu.** Chỉ CSS (+~22 B: 3.635 → 3.657 B), không sửa module chung. **Nhược (người dùng đã chấp nhận, 2026-12-15):** giỏ rỗng hoặc ít hàng có khoảng trống phía dưới nội dung trước khi tới footer.
- **Cách khác đã cân nhắc:** B = JS khóa chiều cao trong module chung (đụng drawer, thêm byte); C = chấp nhận CLS (vượt ngưỡng 0.1 của AC-18-5).

### 1.5 Chữ IN HOA cố định
- Tiêu đề "CART" dùng class `display-7xl` (không phải `heading-7xl`: base.css không có, Biên bản sửa 12-15) và `--stf-tt-heading: uppercase` trên `.main-cart__title`. Hàng tiêu đề cột dùng `--stf-tt-body: uppercase`. Totals (`--stf-tt-body: uppercase` trong `_cart-totals`) và Checkout (`--stf-tt-button: uppercase` trong `_cart-checkout-button`) in hoa bằng biến chữ ở block con. Dùng biến `--stf-tt-*` vì preset chữ đọc biến đó; `text-transform` đặt ở cha sẽ thua preset (chú thích trong `_cart-totals`).
- **Lý do chữ hoa là cố định, không do merchant chọn:** thiết kế vẽ chữ hoa; section không có setting (0 setting mới, kế hoạch mục 4). Dùng CSS thay vì viết hoa sẵn trong chuỗi dịch theo mặc định Q12 của spec.

### 1.6 Container query 35rem
- `.main-cart__lines` là `container-type: inline-size`; ở `@container (min-width: 35rem)` dòng đổi sang 4 cột (ảnh, tên, số lượng, tổng) và hàng tiêu đề cột hiện. Ngưỡng 35rem = đủ chỗ cho ảnh 88 + tên + cột số lượng 160 + cột tổng 100 + khoảng cách (chú thích trong code).
- **Vì sao theo container, không theo viewport:** ở 768 px bảng chỉ rộng ~276 px bên cạnh cột tóm tắt, nên viewport rộng không có nghĩa bảng rộng.
- Cột form hai cột từ `48em` (= 768 px, breakpoint token): tóm tắt `clamp(384px, 35%, 480px)` (thiết kế 416). Dưới 768 px một cột.

## 2. Cấu trúc HTML
```
cart-page.main-cart#MainCart-<section.id>   data-section-id data-update-src data-error-network
  p.visually-hidden[aria-live=polite][data-cart-live]
  h1.main-cart__title.display-7xl           "Cart" (cart.page.title)
  div.main-cart__content[data-cart-content] data-live-updated data-live-removed
    form.main-cart__form#MainCart-Form-<id> (giỏ có hàng)
      div.main-cart__lines
        div.main-cart__head[aria-hidden]    Product | Quantity | Total
        ul.main-cart__items[data-cart-items][tabindex=-1] > li.cart-line-item × n  (id_prefix 'CartPage', stepper true)
        button.main-cart__update            "Update" (render 'button', outline)
      aside.main-cart__summary[aria-labelledby]  h2.visually-hidden + {% content_for 'blocks' %}
    div.main-cart__empty (giỏ rỗng)         p.main-cart__empty-message[tabindex=-1] + render 'button' (a)
```
| Lựa chọn thẻ | Lý do (từ code/kế hoạch) |
|---|---|
| Một `<h1>` | Trang có đúng một tiêu đề trang |
| `div.main-cart__head[aria-hidden]` | Hàng tiêu đề cột chỉ để nhìn; AC-18-1 cho phép "ẩn với trình đọc màn hình". Mỗi dòng đã tự mang nhãn qua snippet |
| `<aside aria-labelledby>` + `h2.visually-hidden` | Cột tóm tắt có tên landmark; tên = `cart.page.summary` |
| `ul[role=list][tabindex=-1]` | `role="list"` giữ ngữ nghĩa dù CSS đổi list; `tabindex=-1` để JS đưa focus về đây khi xóa dòng |
| `p.main-cart__empty-message[tabindex=-1]` | Đích focus khi giỏ vừa thành rỗng |
| `p[aria-live=polite][data-cart-live]` | Vùng đọc "đã cập nhật/đã xóa" |
Id form `MainCart-Form-<section.id>` và `MainCart-Summary-<section.id>` theo `section.id`. Id dòng dùng tiền tố `CartPage` để không trùng id của drawer khi cùng trang (drawer có ở mọi trang kể cả `/cart`).
Giỏ rỗng: thông điệp/nhãn/link lấy từ `settings.cart_empty_*`, trống thì dùng khóa `cart_drawer.empty_message`, `cart_drawer.empty_button`, `routes.all_products_collection_url`. Dòng đầu `loading="eager"`, các dòng sau `lazy` (quyết bằng `forloop.first`, không `section.index`).

## 3. CSS: nhà của từng quy tắc
| Tầng | Quy tắc | Nhà |
|---|---|---|
| 3 | Dòng hàng, stepper | `cart-line-item`, `quantity-input` |
| 4 | Khung `width: min(100% - 2 * var(--stf-layout-padding), var(--stf-size-1200))`, `padding-block: 80/32`, `min-block-size: 100svh`, lưới form/lines/summary, đè dòng (`.main-cart .cart-line-item…`), container query 35rem, `@media (min-width: 48em)`, busy, `scripting` | `{% stylesheet %}` của file |
| 5 | Không có | Không `{% style %}` (0 setting) |
Biến cục bộ: `--stf-main-cart-qty-col: calc(var(--stf-size-120) + var(--stf-size-40))` (cột số lượng 160).
**Bẫy:**
- `.main-cart .cart-line-item__info { display: contents }` (từ 35rem) trao tên/biến thể/actions cho lưới dòng để cột Quantity và Total thẳng hàng. Đổi cấu trúc `cart-line-item__info` là vỡ lưới.
- Snippet tự đổi sang 3 cột ở `48em`; section phải viết lại bố cục hẹp (`grid-template-columns: var(--stf-cli-media) minmax(0, 1fr)`) để thắng.
- Busy: chỉ ảnh mờ `opacity: 0.6`, chữ giữ opacity 1 (tương phản), **không** `pointer-events: none` để bấm nhanh vẫn vào hàng đợi. Giá trị 0.6 do builder chọn, cùng giá trị drawer.
- Padding trên 80 / tiêu đề margin-dưới 56 để ra khoảng cách thiết kế 89/70 px đo tới nét chữ (line-height 56 cộng ~10 px mỗi bên).
- Viền ô nhập `--stf-input-border` (#8D8D8D, đạt 3:1, đã báo designer; Biên bản quyết định 3).

## 4. Khả năng truy cập và kiểm thử
| Hạng mục | Kết quả | Nguồn |
|---|---|---|
| Axe nghỉ/Tab/busy/422/lỗi mạng/drawer mở × 1440/375/320 | 0 vi phạm (18 ô) | T07-A1 |
| T07-A2 (vùng chạm, tương phản) | ĐẠT; link 18 px dòng (d) xem báo cáo | T07-A2 |
| Sau sửa C1 | axe 0; không cuộn ngang 320/375/1440 | FX-C1 |
| Lighthouse a11y 100 trên `/cart` | **Chưa kiểm** (mốc template) | báo cáo AC-18-6 |
| NVDA / VoiceOver | **CHỜ NGƯỜI** (giỏ 2 dòng, mở `/cart`) | báo cáo |
| Editor: thêm/xóa/kéo block, nạp lại section | **CHỜ NGƯỜI** (AC-T01b-N3) | báo cáo AC-18-7 |
Focus: sau thao tác về −/+/ô số tương ứng; xóa dòng về `[data-cart-items]` (hoặc `.main-cart__empty-message` khi rỗng) — logic ở [cart-drawer-update-js.md](cart-drawer-update-js.md).

## 5. Trạng thái và biên
| Trạng thái | Hiển thị |
|---|---|
| Giỏ ≥ 1 dòng | Form + bảng + tóm tắt |
| Giỏ rỗng (lúc tải hoặc sau khi xóa dòng cuối) | `.main-cart__empty`; JS thay vùng `[data-cart-content]` bằng HTML server |
| Busy | `aria-busy="true"` trên `[data-cart-content]`, ảnh mờ, `cursor: progress` |
| Lỗi 422 / mạng | Chữ trong `CartPage-Error-<key>` (snippet đã span cả hàng, section không cần luật); mạng không còn dòng thì đọc qua `[data-cart-live]` |
| Không JS | Nút Update hiện, −/+ ẩn |
| < 768 px | Một cột; từ 768 px hai cột (xem 1.6) |
| Ghi chú / thanh toán / checkout | Do block con; xóa được như nhau (người dùng "oke", checkout không khóa static) |
Estimate shipping **không** in: tách sang PRD-18b chờ designer vẽ trạng thái mở.

## 6. Phạm vi ảnh hưởng
Template `cart`. Dùng chung: `cart-line-item`, `quantity-input`, `button`, `payment-icons` (footer cũng dùng), khóa `cart_drawer.*`/`cart.page.*`, module `cart-drawer-update.js` (đổi nó là kiểm drawer + `/cart`). Cập nhật `docs/impact-map.md` thuộc lô khác/lead (chưa làm trong lượt này).

## 7. Tự kiểm tra / Checklist khi sửa file này
1. `/cart` giỏ 2 dòng, 1440 px: `h1` = "CART"; hàng PRODUCT/QUANTITY/TOTAL hiện; tóm tắt hai cột; 375 px một cột.
2. Bấm + một lần: đúng 1 `POST /cart/change.js`, không tải lại; `[data-cart-count]` header khớp `/cart.js`.
3. Xóa dòng cuối ở 1440 và 375: CLS toàn trang = 0 (trước sửa 0.108/0.284); footer không nhảy.
4. JS tắt: ô số + Update đổi được số lượng; −/+ ẩn; Update hiện.
5. Chạy theo `tools/qa/main-cart-a11y.cjs`: 0 vi phạm axe.
6. CSS 5 file ≤ 3.700 B min (sau C1: 3.657).
7. Chỉ có một `#MainCart-Form-…`; 0 id trùng với drawer.

Cập nhật tài liệu này khi: đổi `min-block-size`, ngưỡng 35rem/48em, tiền tố `CartPage`, thêm setting, đổi khóa `cart.page.*`, hoặc tìm được cách −/+ không JS.

## Câu hỏi mở
- Chữ in hoa (CSS `uppercase`) theo mặc định Q12 của `docs/specs/main-cart.md` (Lịch sử task 2026-12-15); designer chưa xác nhận.
- Bố cục desktop do builder chọn theo spec; 10 giá trị "chưa ánh xạ" (spec §13) lấy token gần nhất, cần designer xác nhận.
- WebKit cho đường không JS: nợ kiểm. Lighthouse a11y/perf `/cart`: chưa kiểm. NVDA/VoiceOver, editor: CHỜ NGƯỜI.
