# main-product.js — lý do, giải pháp, ưu nhược điểm

File: `assets/main-product.js`
Liên quan: [main-product-loader-js.md](main-product-loader-js.md) · [main-product-liquid.md](main-product-liquid.md) · [_product-info-liquid.md](_product-info-liquid.md) · [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [product-form-js.md](product-form-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · kế hoạch `docs/plans/product-info.md` §6b, §7

Host lười của trang sản phẩm: ES module do loader nạp khi khách chạm vào vùng chọn biến thể hoặc vùng nút mua. Nó nạp `product-card.js` (đường thêm giỏ nhanh, từ 17c), gắn `bindProductForm` (từ `product-form.js`) vào mỗi `[data-main-product]`, thay vùng info/picker/buy bằng HTML của Section Rendering API (SRA), cập nhật URL và cuộn gallery. Không custom element.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Trách nhiệm | Nối `product-form.js` với DOM của PDP; không tự đổi biến thể |
| Nạp | `import()` từ loader; không có thẻ `<script>` |
| Đầu vào | `data-section-url`, `data-product-form-src`, `data-product-card-src` trên `[data-main-product]`; `.main-product__info`, `[data-status]` |
| Byte (đo 2026-12-14, `js-size.cjs`, báo cáo T06) | **2.178 B minified / 1.003 B gzip** (lười, ghi riêng, không cộng vào trần lúc tải); `product-form.js` 1.106 B gzip và `product-card.js` 1.283 B gzip nạp cùng. Nguồn có chú thích: 4.527 B raw, 1.796 B gzip (tôi đo bằng `wc -c`/`gzip -c`) |
| Ngân sách | ≤ 1,5 KB gzip, tính riêng (không cộng vào trần lúc tải) |

**Trước khi sửa tay.** Code là nguồn sự thật. Tên `data-*` và `data-product-region` khớp [main-product-liquid.md](main-product-liquid.md); đổi một nơi mà quên nơi kia thì `swapRegions` ném lỗi (riêng vùng `buy`: vắng thì bỏ qua, xem 1.1).

## 1. Quyết định
### 1.1 Thay vùng, không thay section
- **Vấn đề.** Thay cả section làm gallery nạp lại: ảnh LCP nhấp nháy, CLS.
- **Giải pháp.** Gọi SRA `…?section_id=<id>&option_values=a,b`, parse bằng `DOMParser` (inert), thay chỉ `[data-product-region="info"]` và `"picker"` bằng `document.importNode`. Thiếu vùng ở bản cũ hoặc mới thì ném lỗi, `product-form.js` giữ trạng thái cũ và báo lỗi.
- **Ưu.** Ảnh không nạp lại, CLS ≤ 0,01 (T03a-P3, T02-P2).
- **Nhược.** SRA trả cả section kèm gallery: 40–45 KB raw, 3,7–3,8 KB gzip mỗi lần đổi (báo cáo). P2: giảm ở 17c hoặc mốc template nếu Perf cần.
- **Cách khác.** (Biên bản chốt) Loại: thay cả section (LCP, CLS, tải lại trang).

**17c: thêm vùng `buy`, tùy chọn.** `REGIONS = ['info', 'picker', 'buy']`; `swapRegions` chỉ ném lỗi khi thiếu `info`/`picker`; `buy` vắng ở trang hiện tại hoặc ở phản hồi (ví dụ ẩn trong editor) thì bỏ qua. Nút ví (`.shopify-payment-button`) trong vùng thay được nâng cấp lại nhờ `document.importNode(next, true)` (chú thích trong code). Lý do vùng `buy` tùy chọn: chỉ có trong chú thích code; Biên bản không ghi riêng, hỏi lead nếu cần trích.

### 1.1b Nạp `product-card.js` trước khi submit (17c)
- **Vấn đề.** Add to cart trên PDP đi qua `window.productCardQuickAdd` (do `product-card.js` đặt, xem [product-form-js.md](product-form-js.md)). Trang sản phẩm không nạp `product-card.js` lúc tải (ngân sách), nên lần Add đầu thiếu đường thêm giỏ nhanh và rơi về POST thường (tải lại trang).
- **Giải pháp.** Khi module chạy: `quickAddReady = window.productCardQuickAdd ? null : import(firstRoot.dataset.productCardSrc).catch(() => {})`, chạy song song với `import(productFormSrc)`, rồi `await quickAddReady` trước khi bind. URL cùng `asset_url` với thẻ script của card nên là MỘT bản module. Import lỗi: `catch` nuốt, `bindProductForm` thấy không có `productCardQuickAdd` và để submit thường (POST `/cart/add`).
- **Ưu.** Thêm giỏ nhanh trên PDP không thêm JS lúc tải (1.283 B gzip nằm ở nhánh lười, người dùng chốt Biên bản 12-14: lười không cộng vào trần).
- **Nhược.** Lần chạm đầu chờ thêm một file; hai import song song nhưng host chờ cả hai. Lỗi mạng ở `product-card.js` bị nuốt âm thầm (theo thiết kế: fallback POST thường).
- **Cách khác.** Nạp `product-card.js` lúc tải trang: vi phạm trần JS lúc tải (7.220). Kế hoạch ghi hợp đồng "host, khi `productCardQuickAdd` chưa có, `import()` lười URL `data-product-card-src` trước khi submit; import lỗi → submit thường"; các phương án khác không được trình trong Biên bản.

### 1.2 Gallery theo biến thể qua `go()`
Host không chạm DOM carousel: tìm `carousel-slider` đầu tiên không nằm trong `dialog`, tìm slide có `data-media-id` bằng `data-featured-media-id` của picker, gọi `gallery.go(index)` nếu khác `gallery.index`. Không truyền `behavior`: carousel tự tôn trọng reduced-motion. Slide chưa định nghĩa hoặc < 2 slide thì bỏ qua. Lý do dùng hook công khai: hợp đồng §6b.

### 1.3 URL
`history.replaceState(history.state, '', url)` đặt `?variant=<id>`, giữ tham số khác. Dùng `replace` (không `push`) để nút Back không phải lùi qua từng lần chọn; lý do này suy ra từ cách dùng, Biên bản chỉ ghi "`?variant=` bằng `history.replaceState`".

## 2. Giao diện
| Loại | Tên | Chi tiết |
|---|---|---|
| Thuộc tính đọc | `data-main-product` | gốc, selector `ROOT` |
| | `data-section-url` | `<product.url>?section_id=<section.id>`; host thêm `option_values` |
| | `data-product-form-src` | URL `product-form.js`, cùng `asset_url` với quick view → một instance module |
| | `data-product-card-src` | URL `product-card.js` (17c), cùng `asset_url` với thẻ script của card nên một instance |
| | `data-product-region` | `info`, `picker`, `buy` (17c; `buy` tùy chọn) |
| | `data-variant-id`, `data-featured-media-id` | trên picker sau khi thay |
| | `[data-status]` + `data-loading/-error/-adding/-failed` | vùng `role="status"`, host truyền `say` |
| | `data-media-id` | trên slide carousel |
| Sự kiện nhận | `product-form:variant-change` | bubbles từ `.main-product__info`, `detail.variantId` |
| | `shopify:section:load` / `unload` | bind lại / gỡ |
| Phương thức gọi | `bindProductForm(scope, { signal, sectionUrl, render, say })` | |
| | `carousel-slider.go(index)`, `.slides`, `.index` | |
| Sự kiện phát | không | |

`scope = .main-product__info`: gallery không bao giờ `aria-busy`.

## 3. Vòng đời và dọn dẹp
- Top-level: bắt đầu `import(productCardSrc)` (nếu thiếu `productCardQuickAdd`), `await import(productFormSrc)`, `await quickAddReady`, rồi `document.querySelectorAll(ROOT).forEach(bind)`. Chỉ `firstRoot` (root đầu tiên) cung cấp hai URL.
- `bind`: abort controller cũ của root (nếu có), tạo `AbortController` mới lưu trong `WeakMap`; `bindProductForm` và listener `variant-change` cùng `signal`.
- `shopify:section:load`: bind lại root trong section. `shopify:section:unload`: `abort()` + xóa khỏi map.
- Đổi nhanh nhiều lần: `product-form.js` hủy request cũ, chỉ áp kết quả cuối (T03a-N2: 3 đổi nhanh → 1 render). Lỗi mạng → radio về giá trị cũ.
- Focus: sau thay, `activeElement` vẫn là radio (T03a-A1), do `product-form.js` xử lý.

## 4. Hạn chế / nợ
| Mục | Trạng thái |
|---|---|
| Focus ở radio chưa checked khi request lỗi | P2 → 17c (`product-form.js`) |
| `sayInto` lặp với `quick-view.js` | P2 → 17c |
| AC-T07-A2 NVDA/VoiceOver (status, legend) | CHỜ NGƯỜI |
| AC-T01-N2 vế tổ hợp không tồn tại | NỢ KIỂM → mốc template |
| SRA trả cả gallery | P2, xem 1.1 |
| `showMedia` chỉ tìm carousel đầu không nằm trong `dialog` | nếu gallery đổi cấu trúc cần sửa selector |

## 5. Tự kiểm tra
1. Bấm radio ở `/products/<nhiều biến thể>`: giá đổi, trang không tải lại, URL có `?variant=<id>`, tham số khác giữ nguyên.
2. Biến thể có featured media khác: gallery chuyển slide tương ứng; bật reduced-motion thì không animate.
3. 3 lần bấm nhanh: Network chỉ áp 1 render cuối; ảnh LCP không nạp lại; CLS ≤ 0,01.
4. Network giả lỗi: radio về giá trị cũ, `[data-status]` đọc `data-error`.
5. Editor: đổi cài đặt section (nạp lại) rồi chọn biến thể: vẫn hoạt động, 1 listener (không lặp request).
6. Kích thước: bản minified ≈ 1.003 B gzip (≤ 1.500; đo 2026-12-14).
7. Bấm Add ở tương tác đầu: 1 request `product-card.js` và 1 `product-form.js`, 1 POST `/cart/add.js`, drawer mở. Chặn `product-card.js`: Add vẫn thêm giỏ bằng POST thường, 0 lỗi chặn trang.
8. Đổi biến thể: vùng `buy` được thay (nút Add/ví đúng biến thể mới); ẩn block buy-buttons trong editor: không ném lỗi.

Cập nhật tài liệu này khi: đổi vùng thay (`REGIONS`), đổi tên `data-*`, đổi cách cuộn gallery, hoặc `product-form.js` đổi chữ ký `bindProductForm`.

## Câu hỏi mở
- Chọn `replaceState` thay vì `pushState`: lý do chưa ghi riêng, hỏi lead.
- Có giảm payload SRA (chỉ vùng cần) ở 17c không: chưa quyết định.
