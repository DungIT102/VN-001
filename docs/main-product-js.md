# main-product.js — lý do, giải pháp, ưu nhược điểm

File: `assets/main-product.js`
Liên quan: [main-product-loader-js.md](main-product-loader-js.md) · [main-product-liquid.md](main-product-liquid.md) · [_product-info-liquid.md](_product-info-liquid.md) · [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [product-form-js.md](product-form-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · [sticky-buy-js.md](sticky-buy-js.md) · kế hoạch `docs/plans/product-info.md` §6b, §7

Host lười của trang sản phẩm: ES module do loader nạp khi khách chạm vào vùng chọn biến thể hoặc vùng nút mua. Nó nạp `product-card.js` (đường thêm giỏ nhanh, từ 17c), gắn `bindProductForm` (từ `product-form.js`) vào mỗi `[data-main-product]`, thay vùng info/picker/buy (và `pickup`, `sticky` nếu có) bằng HTML của Section Rendering API (SRA), thay cả gallery khi tập ảnh đổi, và cập nhật URL. Không custom element.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Trách nhiệm | Nối `product-form.js` với DOM của PDP; không tự đổi biến thể |
| Nạp | `import()` từ loader; không có thẻ `<script>` |
| Đầu vào | `data-section-url`, `data-product-form-src`, `data-product-card-src` trên `[data-main-product]`; `.main-product__info`, `[data-status]` |
| Byte (đo 2026-12-14, `js-size.cjs`, báo cáo T06) | **2.178 B minified / 1.003 B gzip** (lười, ghi riêng, không cộng vào trần lúc tải); `product-form.js` 1.106 B gzip và `product-card.js` 1.283 B gzip nạp cùng. Nguồn có chú thích: 4.527 B raw, 1.796 B gzip (tôi đo bằng `wc -c`/`gzip -c`) |
| Byte sau PRD-19a | gzip 902 → 868 B (mô tả PR T03) |
| Ngân sách | ≤ 1,5 KB gzip, tính riêng (không cộng vào trần lúc tải) |

**Trước khi sửa tay.** Code là nguồn sự thật. Tên `data-*` và `data-product-region` khớp [main-product-liquid.md](main-product-liquid.md); đổi một nơi mà quên nơi kia thì `swapRegions` ném lỗi (riêng vùng `buy` và `pickup`: vắng thì không ném, xem 1.1 và 1.4).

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

### 1.2 Gallery: thay cả khối khi `data-media-key` khác (PRD-19a)
- **Vấn đề.** Máy chủ lọc ảnh theo màu, nên đổi màu là đổi cả tập slide, số đếm, thumbnail và dialog zoom.
- **Giải pháp.** `swapGallery(root, doc)` chạy ngay sau khi thay các vùng, cùng một lượt. So `data-media-key` (id media đang hiện, theo thứ tự) của `.product-media` hiện tại và trong phản hồi. Khác thì `replaceWith(document.importNode(next, true))`; giống thì không chạm (đổi size cùng màu, khách đang ở ảnh 4 vẫn ở ảnh 4). Thiếu khối ở một trong hai bên thì bỏ qua. Host không đọc ruột carousel: `carousel-slider` mới tự dựng, cái cũ tự dọn trong `disconnectedCallback`.
- **Nạp carousel.** `<script>` trong markup chèn vào không chạy, và trang có thể bắt đầu với gallery 1 media (không có script). `loadCarousel` lấy `script[src*="carousel-slider"]` trong khối mới và `import()` nếu element chưa định nghĩa.
- **Ưu.** Một luật lọc duy nhất ở Liquid; host đơn giản.
- **Nhược.** Gallery dựng lại khi đổi màu. Khóa cũng đổi khi chỉ THỨ TỰ đổi (media của biến thể lên đầu), kể cả lúc không lọc. Bấm màu rồi mở zoom trước khi phản hồi về thì dialog bị đóng (backlog). Hàm nạp carousel lặp với `quick-view.js` (backlog).
- **Cách khác.** Giữ gallery, sắp lại slide hoặc gọi `go()` tới slide: thay bằng cách này khi gallery chuyển sang lọc ở máy chủ (Lịch sử `docs/tasks/product-page-plus-a.md`).

### 1.3 URL
`history.replaceState(history.state, '', url)` đặt `?variant=<id>`, giữ tham số khác. Dùng `replace` (không `push`) để nút Back không phải lùi qua từng lần chọn; lý do này suy ra từ cách dùng, Biên bản chỉ ghi "`?variant=` bằng `history.replaceState`".

### 1.4 PRD-19c: vùng `pickup` nhiều thẻ, báo "Sold out"
`REGIONS = ['info','picker','buy','pickup']`, `REQUIRED_REGIONS = ['info','picker']` (thay danh sách 3 vùng ở mục 1.1). `swapRegions` dùng `querySelectorAll` và ghép theo thứ tự. Thẻ `pickup` không có thẻ tương ứng trong phản hồi thì bị làm rỗng (giữ thẻ và thuộc tính), vì giữ câu trả lời của biến thể trước là sai. `buy` không có trong phản hồi thì giữ nguyên.

`say` nay nhận cả `scope` (`sayInto(scope)`): khi xóa trạng thái sau khi đổi xong mà vùng `buy` có `data-sold-out`, `[data-status]` đọc `data-soldout`. Lý do: nút Add biến mất mà không có gì khác báo (WCAG 4.1.3). Sửa ở host, không sửa `product-form.js`.

Phản hồi SRA lấy template mặc định (URL không có `view`), nên block phải nằm ở template sản phẩm đang dùng.

Byte: 1.088 B gzip, +109 (lịch sử task T03); file nguồn 5.705 B raw, 2.198 B gzip (`wc -c`, `gzip -c`, 2026-12-22).

Kiểm: đổi sang biến thể hết hàng thì `[data-status]` kết thúc bằng "Sold out", đổi về thì rỗng; hai block Pickup thì cả hai đổi theo biến thể.

### 1.5 PRD-19d: vùng `sticky` (thanh mua dính)
- **Vấn đề.** [Thanh mua dính](sticky-buy-liquid.md) in ảnh, giá, nút theo biến thể. Không thay thì nó giữ nội dung của biến thể cũ.
- **Giải pháp.** `REGIONS = ['info','picker','buy','pickup','sticky']`; `REQUIRED_REGIONS` vẫn chỉ `info`, `picker`. `sticky` tùy chọn như `buy`: thanh bị tắt (`show_sticky_bar`) hoặc block bị ẩn thì không có gì để thay; phản hồi không có vùng thì giữ nguyên. Chỉ `div` bên trong bị thay, thẻ `<sticky-buy>` và trạng thái `data-visible` còn lại.
- **Ưu.** Dùng lại cơ chế thay vùng, host không biết gì về ruột thanh.
- **Nhược.** Thêm một tên vùng là hợp đồng giữa snippet và host; gõ sai thì không báo lỗi, thanh đứng yên.

[sticky-buy.js](sticky-buy-js.md) cũng nghe `product-form:variant-change` trên `[data-main-product]` để quan sát lại vùng `buy` mới. Đổi tên sự kiện thì sửa cả ở đó. Nguồn file sau 19d: 5.781 B raw (`wc -c`); gzip và minified chưa đo lại.

## 2. Giao diện
| Loại | Tên | Chi tiết |
|---|---|---|
| Thuộc tính đọc | `data-main-product` | gốc, selector `ROOT` |
| | `data-section-url` | `<product.url>?section_id=<section.id>`; host thêm `option_values` |
| | `data-product-form-src` | URL `product-form.js`, cùng `asset_url` với quick view → một instance module |
| | `data-product-card-src` | URL `product-card.js` (17c), cùng `asset_url` với thẻ script của card nên một instance |
| | `data-product-region` | `info`, `picker`, `buy`, `pickup` (19c), `sticky` (19d); `buy`, `pickup`, `sticky` tùy chọn |
| | `data-sold-out` | trên vùng `buy` (19c) |
| | `data-variant-id` | trên picker sau khi thay (`data-featured-media-id` đã gỡ ở PRD-19b) |
| | `data-media-key` | trên `.product-media`, so trước khi thay |
| | `[data-status]` + `data-loading/-error/-adding/-failed/-soldout` | vùng `role="status"`, host truyền `say` |
| | `script[src*="carousel-slider"]` | trong gallery mới, để `import()` |
| Sự kiện nhận | `product-form:variant-change` | bubbles từ `.main-product__info`, `detail.variantId` |
| | `shopify:section:load` / `unload` | bind lại / gỡ |
| Phương thức gọi | `bindProductForm(scope, { signal, sectionUrl, render, say })` | |
| | `customElements.get('carousel-slider')` | kiểm đã định nghĩa chưa |
| Sự kiện phát | không | |

`scope = .main-product__info`: gallery không bao giờ `aria-busy`, dù nay có thể bị thay.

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
| Mở zoom trước khi phản hồi đổi màu về thì dialog đóng | backlog 2026-12-22 |

## 5. Tự kiểm tra
1. Bấm radio ở `/products/<nhiều biến thể>`: giá đổi, trang không tải lại, URL có `?variant=<id>`, tham số khác giữ nguyên.
2. Đổi sang màu có ảnh khớp: `.product-media` bị thay, `data-media-key` đổi, chỉ còn ảnh màu đó, trang không cuộn. Đổi size cùng màu: node `.product-media` giữ nguyên.
3. 3 lần bấm nhanh: Network chỉ áp 1 render cuối; ảnh LCP không nạp lại; CLS ≤ 0,01.
4. Network giả lỗi: radio về giá trị cũ, `[data-status]` đọc `data-error`.
5. Editor: đổi cài đặt section (nạp lại) rồi chọn biến thể: vẫn hoạt động, 1 listener (không lặp request).
6. Kích thước: bản minified ≈ 1.003 B gzip (≤ 1.500; đo 2026-12-14).
7. Bấm Add ở tương tác đầu: 1 request `product-card.js` và 1 `product-form.js`, 1 POST `/cart/add.js`, drawer mở. Chặn `product-card.js`: Add vẫn thêm giỏ bằng POST thường, 0 lỗi chặn trang.
8. Đổi biến thể: vùng `buy` được thay (nút Add/ví đúng biến thể mới); ẩn block buy-buttons trong editor: không ném lỗi.
9. Đổi biến thể khi thanh dính bật: chữ, giá, ảnh, nút của thanh khớp trang mở thẳng `?variant=<id>`. Tắt `show_sticky_bar`: 0 `sticky-buy`, đổi biến thể 0 lỗi console.

Cập nhật tài liệu này khi: đổi vùng thay (`REGIONS`), đổi tên `data-*`, đổi cách thay gallery (`data-media-key`), hoặc `product-form.js` đổi chữ ký `bindProductForm`.

## Câu hỏi mở
- Chọn `replaceState` thay vì `pushState`: lý do chưa ghi riêng, hỏi lead.
- Có giảm payload SRA (chỉ vùng cần) ở 17c không: chưa quyết định.
