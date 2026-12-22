# unit-price.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/unit-price.liquid`
Liên quan: [product-price-liquid.md](product-price-liquid.md) · [product-card-liquid.md](product-card-liquid.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/unit-price.md`

Snippet in giá theo đơn vị (ví dụ `24.000₫/100ml`) trên một dòng riêng dưới giá (FIX-37). Viết tay, tầng 3. Một trách nhiệm: in giá đơn vị của một `variant` hoặc `line_item`. Danh sách kiểm Theme Store yêu cầu dòng này. Trang đơn hàng nằm ngoài phạm vi vì theme không có `templates/customers/`.

## 0. Trước khi sửa tay
Nguồn sự thật: file thật, không có script sinh. Số liệu do Shopify cấp (`unit_price`, `unit_price_measurement`); theme không tự chia.

**Cho chủ shop** ([Shopify Help Center](https://help.shopify.com/en/manual/products/details/product-pricing/unit-pricing)): Products → chọn sản phẩm (có biến thể thì chọn biến thể) → mục Price → **Unit price** → nhập Total amount và, nếu cần, Base measure → Done → Save. Theme tự hiện, không có setting nào phải bật. **Chỉ khi nhập bằng Admin API:** phải gửi kèm `showUnitPrice: true`; thiếu nó thì storefront không có `unit_price`, theme không in gì và không báo lỗi (đo 2026-12-23).

## 1. Tham số và nơi gọi
| Tham số `render` | Kiểu | Bắt buộc | Ý nghĩa |
|---|---|---|---|
| `item` | variant hoặc line_item | khi không truyền `product` | Đối tượng cần in; có `item` thì dùng `item` |
| `product` | product | khi không truyền `item` | Cho thẻ: snippet tự chọn biến thể khớp giá đang hiện |

| Nơi gọi | Truyền | Hiện ở |
|---|---|---|
| `snippets/product-price.liquid` | `item: price_variant` | trang sản phẩm, quick view, thanh mua dính |
| `snippets/product-card.liquid` | `product: product` | collection, gợi ý, Style it with |
| `snippets/search-result-card.liquid` | `product: product` | search drawer, predictive search, `/search` |
| `snippets/cart-line-item.liquid` | `item: item` | cart drawer, `/cart` |

Đầu ra: `<span class="unit-price body-xs">` gồm nhãn `visually-hidden` (khóa `products.product.unit_price` = "Unit price") và kết quả filter `unit_price_with_measurement`. Không có số đo thì không in gì, kể cả thẻ bọc. Chỉ dùng `<span>` vì nơi gọi đặt nó trong `<p>` hoặc `<a>`. Đổi biến thể hay số lượng không cần JS của snippet: máy chủ render lại vùng giá.

## 2. Quyết định
### 2.1 Một snippet chung (A), không chép vào từng nơi (B)
| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| **A. Snippet `unit-price`** | một nơi sửa | thêm 1 file | Có: CLAUDE §0.5 luật 4 |
| B. Chép vào từng nơi in giá | không thêm file | lặp ở 4 file | Không |

**Đề xuất: A** (người dùng chốt 2026-12-23). Cái mất được chấp nhận: thẻ và thanh mua dính cao thêm một dòng khi sản phẩm có số đo.

### 2.2 Chọn biến thể cho thẻ bằng `sort`, không bằng `where`
- **Vấn đề.** Thẻ in `product.price` (giá thấp nhất). Dòng đơn vị phải thuộc biến thể có đúng giá đó.
- **Giải pháp.** Lấy `selected_or_first_available_variant`. Giá của nó khác `product.price` thì lấy `product.variants | sort: 'price' | first`. Vẫn khác thì không in.
- **Vì sao không `where`.** Đo 2026-12-23: `where` trên `product.variants` trả rỗng.
- **Ưu.** Logic chỉ ở một file, hai loại thẻ không lặp. **Nhược.** Snippet có hai cách gọi; phải `sort` cả danh sách khi biến thể mặc định không phải rẻ nhất.

### 2.3 CSS
`.unit-price`: `display: block`, `flex-basis: 100%` (xuống dòng riêng trong hàng giá `flex`), màu `--stf-scheme-text-secondary`. Cỡ chữ lấy từ `body-xs`. Đo: 82 B minified, 0 byte JS.

## 3. Giới hạn (đã chấp nhận)
- **Hơn 250 biến thể** (`product.variants` bị cắt): không thấy biến thể có đúng giá đang hiện thì không in, thay vì in sai. Chưa có fixture để kiểm.
- **Nhiều biến thể cùng giá thấp nhất** mà cái được chọn không có số đo: không in, dù cái khác có.
- **Thanh mua dính trên điện thoại** ẩn giá nên không có dòng này.

## 4. Tự kiểm tra
Fixture: sản phẩm `qa-unit-price` (tag `qa-test`, xóa trước `dev` → `staging`): `1 L` 200.000₫ (200.000₫/L), `500 ml` 120.000₫ (24.000₫/100ml), `Sample` 250.000₫ (không số đo). Đối chứng: `qa-action`. Chạy từ `tools/`, theme dev đang bật, đặt biến môi trường `QA_BASE`, `STORE_PASSWORD`, `QA_NO_POPUP=1`.
1. `node qa/unit-price.cjs places`: 7 nơi, mỗi nơi đúng 1 dòng `24.000₫/100ml`.
2. `node qa/unit-price.cjs control`: 7 nơi, 0 dòng.
3. `node qa/unit-price.cjs switch`: `1 L` ra `200.000₫/L`, `Sample` 0 dòng, `500 ml` ra `24.000₫/100ml`; 0 lỗi console.
4. `node qa/unit-price.cjs card`: thẻ "From 120.000₫" kèm `24.000₫/100ml`.
5. `node qa/cart-price-wrap.cjs`: `/cart` ở 600, 768, 1024, 1440, mỗi chuỗi 1 dòng, mã thoát 0.
6. `shopify theme check --path .`: 0 error.

Nợ kiểm: Firefox, WebKit, NVDA/VoiceOver, hơn 250 biến thể, theme editor.

## Câu hỏi mở
- Không có. (CSS trong kết quả predictive search: `sections/search-drawer.liquid` có ở mọi trang và gọi `search-result-card`; axe ở drawer 375 và 1440 đo đúng màu của `.unit-price`, xem báo cáo A1.)

Cập nhật tài liệu này khi: đổi tham số, class, cách chọn biến thể, hoặc thêm/bớt nơi gọi.
