# search-result-card.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/search-result-card.liquid`
Liên quan: [search-drawer-liquid.md](search-drawer-liquid.md) · [predictive-search-liquid.md](predictive-search-liquid.md) · [main-search-liquid.md](main-search-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/search-drawer.md`

Snippet thẻ sản phẩm GỌN (ảnh 4:5, tên, giá) dùng cho search. **Tạm thời: PRD-08 `product-card` sẽ thay snippet này** (Biên bản §0, "ok" 2026-12-03: swatch và hover hoãn sang PRD-08). Viết tay, render một `<li>`.

## 0. Trước khi sửa tay
- **CSS KHÔNG nằm trong file này** mà trong `{% stylesheet %}` của `sections/search-drawer.liquid` (mục 3). Sửa hình dạng thẻ: sửa ở đó.
- Khi PRD-08 thay: đổi mọi nơi gọi (mục 2), chuyển CSS, xóa các luật `.search-result-card__*` ở search-drawer.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | Có | — | Sản phẩm cần hiện |
| `loading` | string | Không | `'lazy'` | `'lazy'` hoặc `'eager'`, chuyển thẳng vào ảnh |
| `fetchpriority` | string | Không | không in | Chỉ `'high'` được in; giá trị khác bị bỏ |
| `sizes` | string | Không | `'(min-width: 600px) 255px, 50vw'` | `sizes` của ảnh cho thẻ lớn hơn; truyền vào thì thêm cỡ ảnh tới 1000 |
| `show_sale` | boolean | Không | tắt | In giá bằng `product-price`: đang giảm thì có giá gạch và mức giảm |

Đầu ra: `<li class="search-result-card"><a class="search-result-card__link">` (ảnh `__media` + `__body` gồm `__title`, `__price`). Đặt trong `<ul role="list">`. Ảnh `alt=""` (trang trí; tên sản phẩm nằm ngay trong link).
Ảnh: `width: 255`, `height: 318` (4:5); mặc định `image_url: width: 510`, `widths: '165, 255, 330, 510'`; khi có `sizes` thì `width: 1000`, `widths: '165, 330, 510, 750, 1000'`. Không truyền `sizes` và `show_sale` thì HTML như cũ (nhờ vậy `/search` không đổi).

**Giá khi `show_sale` (PRD-37).**
- **Vấn đề.** `product.price` là giá thấp nhất, còn `product-price` định giá một biến thể; biến thể đang chọn có thể không phải biến thể rẻ nhất.
- **Giải pháp.** Lấy `card_variant = product.variants | where: 'price', product.price | first` rồi truyền vào `product-price` (`text_class: 'body-xs'`, `compare_class: 'body-xs'`, `show_saving: true`) ([product-price-liquid.md](product-price-liquid.md)).
- **Bẫy:** `product-price` in `<p>`, `<span>` không chứa được `<p>`. Vì thế `__body` là `<div>` khi `show_sale`, là `<span>` khi không.
- **Nhược:** hai dạng markup cho một thẻ; CSS chỉ được bám class, đừng bám tên thẻ. Sản phẩm không có ảnh, chỉ có mô hình 3D hoặc video, thì dùng `featured_media.preview_image` (FIX-67). Không có cả hai thì không in thẻ `img` (ô 4:5 vẫn giữ chỗ bằng `aspect-ratio`).

**Giá theo đơn vị (FIX-37).** Khi không có `show_sale`: sau `__price`, ngoài span giá (span đó viết hoa), có `render 'unit-price', product: product`. Khi có `show_sale`, `product-price` tự gọi `unit-price` (bằng `item: price_variant`) bên trong khối giá. Dòng vẫn nằm trong `<a>` nên được đọc trong tên link. CSS của dòng nằm trong chính `snippets/unit-price.liquid` ([unit-price-liquid.md](unit-price-liquid.md)), không ở search-drawer. Không có số đo thì không in gì.

## 2. Nơi gọi (Grep `render 'search-result-card'` ngày 2026-12-28)
| File | Ngữ cảnh | Tham số thêm |
|---|---|---|
| `sections/search-drawer.liquid` | Featured products (≤ 4) | `sizes`, `show_sale: true` |
| `sections/predictive-search.liquid` (2 lời gọi) | tab Products (≤ 8); gợi ý khi không có kết quả (≤ 4) ([predictive-search-liquid.md](predictive-search-liquid.md)) | `sizes`, `show_sale: true` |
| `sections/main-search.liquid` | kết quả sản phẩm của `/search` (gợi ý ở trang này dùng `product-card`) | `loading`, `fetchpriority`: sản phẩm đầu `eager` + `high` |

(Dòng trong `{% doc %}` của snippet không tính.)

## 3. Vì sao CSS ở search-drawer
- **Vấn đề.** Theo kiến trúc, snippet render markup sở hữu CSS (tầng 3). Nhưng Shopify lọc `styles.css` theo cây render; drawer chỉ render thẻ khi có featured products, và fragment `/search/suggest` không mang stylesheet → thẻ chèn bằng JS có thể thiếu CSS (code-reviewer T02 P1, tài liệu Shopify xác nhận).
- **Giải pháp** (lead, Biên bản §0 "T02 code-reviewer P1"): chuyển sang tầng 4 trong search-drawer (có mặt mọi trang). Byte không đổi.
- **Nhược:** vi phạm quy tắc "snippet sở hữu CSS"; `main-search` kế thừa nhờ search-drawer có mặt mọi trang, không phải do tự khai. Nếu bỏ `search-drawer` khỏi `overlay-group`, thẻ ở `/search` mất style.
- **Cách khác:** CSS trong snippet (loại, lý do trên).
**Bẫy:** `title`/`price` dùng `text-transform: uppercase`; giá `--stf-scheme-text-secondary`; nền thân `--stf-scheme-bg-secondary` (FR-SD-1 chờ token cho #ECEBE9).

## 4. Hiệu năng và a11y
- **Vấn đề.** Trên `/search`, ảnh sản phẩm đầu có thể là LCP (ảnh lớn đầu màn hình); `lazy` làm nó hiện trễ. Ở ngăn tìm kiếm thì ảnh phải chờ tới khi mở.
- **Giải pháp.** Mặc định `lazy`; nơi gọi tự xin `eager` + `high`. `main-search` chỉ xin cho **sản phẩm** đầu, không phải mục đầu danh sách ([main-search-liquid.md](main-search-liquid.md) mục 2.5).
- **Nhược.** Truyền `eager` ở ngăn đang đóng sẽ tải ảnh khi khách chưa mở.

**Nợ P2: vòng focus bị đè cạnh trên và dưới** (10-A1, PRD-37, theme dev). Thẻ trong kết quả tìm khi focus bàn phím mất hai cạnh của vòng focus. Hướng sửa đã ghi, CHƯA làm: `outline-offset` âm cho link thẻ. CSS của link thẻ nằm ở `sections/search-drawer.liquid` (mục 3), còn ghi chú nợ trỏ vào dòng của snippet này.

Bảng tìm canh giữa chữ trong thẻ (`.search-drawer__grid`, `.predictive-search__grid`); thẻ ở `/search` không bị luật canh giữa này.

Vùng chạm cả thẻ là một link. **CHƯA KIỂM:** Perf (LCP) của `/search`; HTML ngăn tìm kiếm so với mốc (AC-T01b-N4).

## 5. Tự kiểm tra
1. Bảng tìm có 4 featured: 4 `li.search-result-card`, ảnh tỉ lệ 4:5.
2. 375/320: ô trống và "không có kết quả" 2 cột; tab Products 1 cột; 0 cuộn ngang. Sản phẩm đang giảm trong bảng tìm có giá gạch; ở `/search` không đổi.
3. Tên 1,5× dài: không đè, không tràn.
4. `/search?q=a`: thẻ có style đầy đủ.
5. Grep nơi gọi vẫn là 3 file, 4 lời gọi trên. `/search?q=qa`: đúng 1 ảnh thẻ `fetchpriority="high"`; ngăn tìm kiếm: 0.
6. Tìm `qa-unit-price`: thẻ có đúng 1 `.unit-price` chứa `24.000₫/100ml`.

## Câu hỏi mở
1. Hover đổi giữa 2 ảnh đầu: người dùng chốt làm ở PRD-08; chưa có ở đây.
2. CSS của `product-price` và `unit-price` nằm ở snippet của chúng; fragment `/search/suggest` không mang stylesheet. Trên theme dev giá gạch đã hiện đúng (10-N2); trên theme đã xuất bản (CSS lọc theo cây render): chưa xác minh.

Cập nhật tài liệu này khi: PRD-08 thay thẻ, đổi tham số, hoặc thêm nơi gọi.
