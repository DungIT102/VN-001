# quick-view-dialog.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/quick-view-dialog.liquid`
Liên quan: [quick-view-liquid.md](quick-view-liquid.md) · [quick-view-js.md](quick-view-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [main-collection-liquid.md](main-collection-liquid.md) · [product-card-js.md](product-card-js.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/quick-view.md`

Snippet in "vỏ" quick view MỘT lần mỗi trang: một `<div data-quick-view-root>` chứa một `overlay-dialog` rỗng và một vùng thông báo `role="status"`. Nó không có CSS (CSS ở [quick-view-liquid.md](quick-view-liquid.md)) và không có JS; chỉ mang URL của `quick-view.js` để loader trong `product-card.js` nạp lười. Viết tay. Người đọc: `product-card.js` (đọc `data-quick-view-src`) và `quick-view.js` (đọc dialog, vùng nội dung, vùng trạng thái).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator.
- **Hợp đồng ngầm (đổi là gãy mà không báo lỗi):** `[data-quick-view-root]`, `data-quick-view-src`, `data-product-form-src` (17b), `dialog` bên trong, `[data-quick-view-content]`, `[data-quick-view-status]`, `data-loading|error|adding|added|failed`, id dialog `quick-view-dialog` (id tiêu đề tạm = `quick-view-dialog-title`, JS khôi phục `aria-labelledby` về chuỗi này khi đóng).
- **`data-added` là DỰ PHÒNG.** `quick-view.js` không đọc nó hôm nay, vì sau khi thêm giỏ thành công hộp thoại đóng ngay. Giữ để hợp đồng trạng thái đủ bộ (chú thích trong `{% doc %}`; commit `b5421a9`). Xóa nó không đổi hành vi nhưng sẽ phải thêm lại nếu sau này giữ hộp thoại mở sau khi thêm.

## 1. Tham số `render` (khớp khối `{% doc %}`)
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `scheme` | string | không | trống → dùng scheme modal mặc định của `overlay-dialog` (`settings.modal_color_scheme`) | Id color scheme, ví dụ `scheme-2` |

Đầu ra: `div[data-quick-view-root][data-quick-view-src="<asset_url của quick-view.js>"][data-product-form-src="<asset_url của product-form.js>"]` (thuộc tính thứ hai thêm ở PRD-17b, 2026-12-14) bọc `overlay-dialog` (`id: 'quick-view-dialog'`, `variant: 'modal'`, `title_hidden: true`, `class: 'quick-view-dialog'`, `title` = khóa `quick_view.title`). Tham số `variant` đã BỎ ngày 2026-12-11 (Biên bản: quick view luôn là modal); nơi gọi cũ truyền `variant` sẽ bị bỏ qua, không báo lỗi.

Nơi gọi (Grep `render 'quick-view-dialog'` ngày 2026-12-11): `sections/main-collection.liquid` (một lần, trong `if settings.card_quick_view_show`, ngay sau `</ul>` lưới sản phẩm; truyền `scheme: settings.card_quick_view_color_scheme.id`). Ví dụ `{% doc %}` trong chính file không tính.
```liquid
{%- render 'quick-view-dialog', scheme: settings.card_quick_view_color_scheme.id -%}
```

## 2. Quyết định
### 2.1 Vỏ rỗng in sẵn, nội dung nạp lười
- **Vấn đề:** hộp thoại phải nằm sẵn trong trang để `showModal()` có chỗ mở; nhưng nội dung sản phẩm thì không thể in sẵn cho mọi thẻ (DOM nhân lên, Biên bản loại cứng).
- **Giải pháp:** in MỘT vỏ rỗng; `quick-view.js` đổ nội dung từ SRA vào `[data-quick-view-content]`. Vỏ ≤ 20 node (kế hoạch §8).
- **Ưu:** DOM vỏ cố định; mở dialog đo CLS 0 (T04-P1); không in vỏ khi setting tắt.
- **Nhược:** vỏ phải đi cùng `product-card.js`; không có vỏ thì loader không làm gì (đúng thiết kế, AC B6).
- **Cách khác:** dùng lại hộp thoại `overlay-dialog` do JS tạo khi cần (loại: `CLAUDE.md` §0.5 cấm JS dựng markup mà máy chủ render được).

### 2.2 `data-quick-view-src` thay vì import cứng
URL `quick-view.js` đi qua `asset_url` (có hash/CDN đúng). `product-card.js` đọc nó bằng `dataset.quickViewSrc` rồi `import(src)`. Nhờ đó không file JS nào hard-code đường dẫn asset và 0 B quick view lúc tải trang.

### 2.3 Chuỗi trạng thái nằm trong `data-*` của vùng status
- **Vấn đề:** JS không được chứa chuỗi cứng (mọi chuỗi qua `t`).
- **Giải pháp:** máy chủ in chuỗi đã dịch vào `data-loading` (`quick_view.loading`), `data-error` (`quick_view.error`), `data-adding` / `data-added` / `data-failed` (`product_card.adding` / `added` / `add_error`, dùng lại khóa của thẻ). JS chỉ đặt `textContent` từ `dataset[key]` (hoặc `error.description` của giỏ khi thêm thất bại).
- **Ưu:** dịch ở một nơi, `aria-live="polite"` thông báo mọi thay đổi.
- **Nhược:** hai khóa dùng chung với `product_card.*`: đổi nghĩa ở đó đổi cả quick view.

### 2.4 `data-product-form-src` (PRD-17b, 2026-12-14)
- **Vấn đề:** `quick-view.js` từng import tĩnh `./product-form.js` (đường tương đối, không `?v=`). Trang sản phẩm cũng nạp module này bằng URL `asset_url`; hai URL khác nhau thì trình duyệt chạy hai bản module.
- **Giải pháp:** root mang `data-product-form-src="{{ 'product-form.js' | asset_url }}"`; `quick-view.js` đọc `dataset.productFormSrc` rồi `import(src)`. Cùng URL với `sections/main-product.liquid` nên một bản module. Đo T03b-P1: `product-form.js` request đúng 1 lần, 1 URL (`docs/reports/product-info.md`, AC-6).
- **Ưu:** có `?v=`; JS không hard-code đường dẫn (cùng lý do mục 2.2).
- **Nhược:** thêm một hợp đồng ngầm; thiếu thuộc tính thì `quick-view.js` reject "product-form src missing" và quick view quay về theo link.
- **Cách khác:** import tĩnh tương đối (cũ): loại vì khác URL. Xem [quick-view-js.md](quick-view-js.md) mục 2.9.

## 3. Cấu trúc và truy cập
Vỏ dùng `<dialog>` của [overlay-dialog-liquid.md](overlay-dialog-liquid.md): modal thật (`showModal()`), nhốt focus, Esc đóng, nút đóng có sẵn. Tên dialog: `title_hidden: true` (ẩn bằng CSS nhưng đọc được), tên tạm "Quick view" cho tới khi JS đặt `aria-labelledby` trỏ tiêu đề sản phẩm (`QuickViewTitle-<id>`). Vùng status `role="status" aria-live="polite"` luôn có trong DOM (rỗng thì không thông báo).

## 4. Phạm vi ảnh hưởng
| Đụng tới | Cần kiểm lại |
|---|---|
| `snippets/overlay-dialog.liquid` | Đổi tên tham số `variant`/`class`/`title_hidden`/`scheme`/`content` làm gãy vỏ; xem [impact-map.md](impact-map.md) |
| `sections/main-product.liquid` | In `data-product-form-src` cùng URL `asset_url`; lệch URL là hai bản module |
| `assets/overlay-dialog.js` | Sự kiện `overlay:close` mà `quick-view.js` nghe để trả focus |
| `sections/main-collection.liquid` | Nơi gọi duy nhất |

## 5. Tự kiểm tra khi sửa
1. `/collections/all` với `card_quick_view_show` bật: đúng 1 `[data-quick-view-root]` và 1 `dialog#quick-view-dialog`; tắt setting: 0.
2. `data-quick-view-src` kết thúc bằng `quick-view.js` (kèm query version của Shopify); (17b) `data-product-form-src` kết thúc bằng `product-form.js`.
3. Vùng status có đủ 5 thuộc tính `data-loading/error/adding/added/failed`, mỗi cái khác rỗng (en: `Loading…`, `Couldn't load this product. Please try again.`, `Adding to cart…`, `Added to cart`, `Could not add to cart. Please try again.`).
4. Lúc tải trang (chưa hover): 0 request tới `quick-view.js`.
5. Dialog mở: tên truy cập = tiêu đề sản phẩm; đóng: trả về "Quick view".

Cập nhật tài liệu này khi: đổi hợp đồng `data-quick-view-*` hoặc `data-product-form-src`, đổi tham số, bỏ hoặc dùng `data-added`, hoặc đổi cách `overlay-dialog` nhận `variant`/`class`.

## Câu hỏi mở
- Lý do dùng lại khóa `product_card.*` thay vì khóa `quick_view.*` riêng cho adding/added/failed chưa được ghi nhận; báo cáo chỉ ghi 3 khóa `quick_view.sale_price/regular_price/sold_out` trùng nghĩa `product_card.*` "giữ để độc lập" (P2). Cần lead/chủ dự án quyết nhất quán.
