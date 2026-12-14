# main-product.js — lý do, giải pháp, ưu nhược điểm

File: `assets/main-product.js`
Liên quan: [main-product-loader-js.md](main-product-loader-js.md) · [main-product-liquid.md](main-product-liquid.md) · [_product-info-liquid.md](_product-info-liquid.md) · [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [product-form-js.md](product-form-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · kế hoạch `docs/plans/product-info.md` §6b, §7

Host lười của trang sản phẩm: ES module do loader nạp khi khách chạm vào picker. Nó gắn `bindProductForm` (từ `product-form.js`) vào mỗi `[data-main-product]`, thay vùng info/picker bằng HTML của Section Rendering API (SRA), cập nhật URL và cuộn gallery. Không custom element.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Trách nhiệm | Nối `product-form.js` với DOM của PDP; không tự đổi biến thể |
| Nạp | `import()` từ loader; không có thẻ `<script>` |
| Đầu vào | `data-section-url`, `data-product-form-src` trên `[data-main-product]`; `.main-product__info`, `[data-status]` |
| Byte | 924 B gzip (minified+gzip, báo cáo T03a-P1); `product-form.js` 1.050 B gzip nạp cùng. Nguồn có chú thích: 3.841 B raw, 1.542 B gzip (tôi đo) |
| Ngân sách | ≤ 1,5 KB gzip, tính riêng (không cộng vào trần lúc tải) |

**Trước khi sửa tay.** Code là nguồn sự thật. Tên `data-*` và `data-product-region` khớp [main-product-liquid.md](main-product-liquid.md); đổi một nơi mà quên nơi kia thì `swapRegions` ném lỗi.

## 1. Quyết định
### 1.1 Thay vùng, không thay section
- **Vấn đề.** Thay cả section làm gallery nạp lại: ảnh LCP nhấp nháy, CLS.
- **Giải pháp.** Gọi SRA `…?section_id=<id>&option_values=a,b`, parse bằng `DOMParser` (inert), thay chỉ `[data-product-region="info"]` và `"picker"` bằng `document.importNode`. Thiếu vùng ở bản cũ hoặc mới thì ném lỗi, `product-form.js` giữ trạng thái cũ và báo lỗi.
- **Ưu.** Ảnh không nạp lại, CLS ≤ 0,01 (T03a-P3, T02-P2).
- **Nhược.** SRA trả cả section kèm gallery: 40–45 KB raw, 3,7–3,8 KB gzip mỗi lần đổi (báo cáo). P2: giảm ở 17c hoặc mốc template nếu Perf cần.
- **Cách khác.** (Biên bản chốt) Loại: thay cả section (LCP, CLS, tải lại trang).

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
| | `data-product-region` | `info`, `picker` (17c thêm `buy`) |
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
- Top-level `await import(productFormSrc)` rồi `document.querySelectorAll(ROOT).forEach(bind)`.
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
6. Kích thước: bản minified ≈ 924 B gzip (≤ 1.500).

Cập nhật tài liệu này khi: thêm vùng `buy` (17c), đổi tên `data-*`, đổi cách cuộn gallery, hoặc `product-form.js` đổi chữ ký `bindProductForm`.

## Câu hỏi mở
- Chọn `replaceState` thay vì `pushState`: lý do chưa ghi riêng, hỏi lead.
- Có giảm payload SRA (chỉ vùng cần) ở 17c không: chưa quyết định.
