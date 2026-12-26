# search-result-card.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/search-result-card.liquid`
Liên quan: [search-drawer-liquid.md](search-drawer-liquid.md) · [predictive-search-liquid.md](predictive-search-liquid.md) · [main-search-liquid.md](main-search-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/search-drawer.md`

Snippet thẻ sản phẩm GỌN (ảnh 4:5, tên, giá) dùng cho search. **Tạm thời: PRD-08 `product-card` sẽ thay snippet này** (Biên bản §0, "ok" 2026-12-03: swatch và hover hoãn sang PRD-08). Viết tay, render một `<li>`.

## 0. Trước khi sửa tay
- **CSS KHÔNG nằm trong file này** mà trong `{% stylesheet %}` của `sections/search-drawer.liquid` (mục 3). Sửa hình dạng thẻ: sửa ở đó.
- Khi PRD-08 thay: đổi 3 nơi gọi (mục 2), chuyển CSS, xóa các luật `.search-result-card__*` ở search-drawer và `main-search`.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | Có | — | Sản phẩm cần hiện |
Đầu ra: `<li class="search-result-card"><a class="search-result-card__link">` (ảnh `__media` + `__body` gồm `__title`, `__price`). Đặt trong `<ul role="list">`. Ảnh `alt=""` (trang trí; tên sản phẩm nằm ngay trong link).
Ảnh: `image_url: width: 510`, `width: 255`, `height: 318` (4:5), `widths: '165, 255, 330, 510'`, `sizes: '(min-width: 600px) 255px, 50vw'`. Sản phẩm không có ảnh, chỉ có mô hình 3D hoặc video, thì dùng `featured_media.preview_image` (FIX-67). Không có cả hai thì không in thẻ `img` (ô 4:5 vẫn giữ chỗ bằng `aspect-ratio`).

**Giá theo đơn vị (FIX-37).** Sau `__price`, ngoài span giá (span đó viết hoa), có `render 'unit-price', product: product`. Dòng vẫn nằm trong `<a>` nên được đọc trong tên link. CSS của dòng nằm trong chính `snippets/unit-price.liquid` ([unit-price-liquid.md](unit-price-liquid.md)), không ở search-drawer. Không có số đo thì không in gì.

## 2. Nơi gọi (Grep `render 'search-result-card'` ngày 2026-12-26)
| File | Ngữ cảnh |
|---|---|
| `sections/search-drawer.liquid` | Featured products (≤ 4) |
| `sections/predictive-search.liquid` (2 lời gọi) | tab Products (≤ 8); gợi ý khi không có kết quả (≤ 4, từ `search_empty_collection`, xem [predictive-search-liquid.md](predictive-search-liquid.md)) |
| `sections/main-search.liquid` | kết quả sản phẩm của `/search`. Gợi ý khi không có kết quả ở trang này dùng `product-card`, không dùng snippet này |
(Dòng trong `{% doc %}` của snippet không tính.)

## 3. Vì sao CSS ở search-drawer
- **Vấn đề.** Theo kiến trúc, snippet render markup sở hữu CSS (tầng 3). Nhưng Shopify lọc `styles.css` theo cây render; drawer chỉ render thẻ khi có featured products, và fragment `/search/suggest` không mang stylesheet → thẻ chèn bằng JS có thể thiếu CSS (code-reviewer T02 P1, tài liệu Shopify xác nhận).
- **Giải pháp** (lead, Biên bản §0 "T02 code-reviewer P1"): chuyển sang tầng 4 trong search-drawer (có mặt mọi trang). Byte không đổi.
- **Nhược:** vi phạm quy tắc "snippet sở hữu CSS"; `main-search` kế thừa nhờ search-drawer có mặt mọi trang, không phải do tự khai. Nếu bỏ `search-drawer` khỏi `overlay-group`, thẻ ở `/search` mất style.
- **Cách khác:** CSS trong snippet (loại, lý do trên).
**Bẫy:** `title`/`price` dùng `text-transform: uppercase`; giá `--stf-scheme-text-secondary`; nền thân `--stf-scheme-bg-secondary` (FR-SD-1 chờ token cho #ECEBE9).

## 4. Hiệu năng và a11y
Ảnh luôn `loading="lazy"` (viết cứng; tham số `loading` đã gỡ ở FIX-59 vì không nơi nào truyền); ảnh Featured 0 request trước khi mở drawer (T06-P2). Thẻ `/search` luôn lazy: chỉ sửa nếu đo thấy LCP (P2 T01, chưa phát sinh). Vùng chạm cả thẻ là một link.

## 5. Tự kiểm tra
1. Drawer có 4 featured: 4 `li.search-result-card`, ảnh 4:5 (ở 1440 rộng ≈ 255 → cao ≈ 318).
2. 375/320: 2 cột, 0 cuộn ngang.
3. Tên 1,5× dài: không đè, không tràn.
4. `/search?q=a`: thẻ có style đầy đủ.
5. Grep nơi gọi vẫn là 3 file trên.
6. Tìm `qa-unit-price`: thẻ có đúng 1 `.unit-price` chứa `24.000₫/100ml`.

## Câu hỏi mở
Hover đổi giữa 2 ảnh đầu: người dùng chốt làm ở PRD-08; chưa có ở đây.

Cập nhật tài liệu này khi: PRD-08 thay thẻ, đổi tham số, hoặc thêm nơi gọi.
