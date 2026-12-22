# unit-price — task (FIX-37)
Nguồn: `docs/plans/unit-price.md` (chốt 2026-12-23), không spec Figma. task-planner, 2026-12-23. **Lead duyệt G2a 2026-12-23.**

## 0. Tóm tắt
**Đường: đầy đủ** (không JS, 0 setting, không ảnh LCP; nhưng sửa file dùng chung và dùng dữ liệu variant).
**Rủi ro perf:** (a) LCP ảnh: không · (b) JS: không · (c) xê dịch: nhỏ, dòng hiện/mất khi người dùng đổi biến thể · (d) nạp mọi trang: nhỏ, CSS vào bundle chung, sửa snippet dùng rộng. perf-auditor: **không** (đề xuất; byte do code-reviewer, DOM do functional-qa).

- **t01-02** (gồm 05): liquid-builder, ≤ 0,5 ngày (chưa hiệu chỉnh), nhánh `fix/FIX-37-unit-price-t01-02`. Kiểm cần fixture.
- 03: N/A, HTML máy chủ đã thay vùng giá (kế hoạch §2). 04: N/A, không trạng thái mới, chỉ một nhánh Liquid.
- 06, 07: gộp vào P1, N4, A1, A2; Lighthouse, NVDA ở mốc template.

## 1. AC block → AC task (`AC-T0102-`)
AC-1: N1 · AC-2: N2 · AC-3: N4, R1 · AC-4: N3 · AC-5: A1, A2 · AC-6: P1, N4, R1

## 2. Thứ tự
Code → code-reviewer (P1, R1–R3) → storefront, mỗi lúc một agent: functional-qa (N1, N4) → functional-qa (N2, N3) → a11y-auditor (A1, A2) → snapshot → doc-writer (`docs/FIX-37-unit-price`): `docs/unit-price-liquid.md` (mới), `docs/{product-price,product-card,search-result-card,cart-line-item}-liquid.md`, `docs/impact-map.md`.

**Fixture** (lead tạo, tag `qa-test`): `qa-unit-price`, Size theo THỨ TỰ `1 L`, `500 ml`, `Sample`; giá `500 ml` < `1 L` < `Sample`; `1 L` 200.000₫ → 200.000₫ mỗi 1 l; `500 ml` 120.000₫ (so sánh 150.000₫) → 24.000₫ mỗi 100 ml; `Sample` 250.000₫ không số đo; còn hàng. ĐÃ TẠO (gid 15671980917032). Đối chứng: một sản phẩm không số đo.

## 3. Task t01-02 — snippet, nơi gọi, CSS, locale
**Vào:** kế hoạch §2.
**Làm:**
- `unit-price.liquid`: `{% doc %}` (`item` HOẶC `product`; chữ `body-xs`, không có `text_class`); số đo khác blank thì in `<span class="unit-price …">` = nhãn `visually-hidden` + chuỗi filter.
- `product-price`: render TRONG `<p class="product-price">`. `product-card`: trong `.product-card__price` (đã nằm trong `if settings.card_show_price`).
- `search-result-card`: trong `.search-result-card__body`, NGOÀI span giá (span uppercase). `cart-line-item`: trong `div.cart-line-item__price`, truyền `item`.
- Khóa `products.product.unit_price` = "Unit price".

liquid-builder làm cả CSS; css-builder CHỈ khi QA thấy vỡ bố cục cần luật ở nơi gọi.
**KHÔNG:** JS, schema, `base.css`, sửa luật có sẵn.
**File được phép sửa:** `snippets/unit-price.liquid` (mới), `snippets/product-price.liquid`, `snippets/product-card.liquid`, `snippets/search-result-card.liquid`, `snippets/cart-line-item.liquid`, `locales/en.default.json`, `docs/plans/unit-price.md`, `docs/tasks/unit-price.md`.

**LƯU Ý:**
1. `{% stylesheet %}`: không Liquid, không chú thích (đặt ở `{% comment %}` ngay trên; CLAUDE §3). Chỉ dùng `<span>`: nằm trong `<p>` và trong `<a>` thẻ tìm kiếm.
2. Dòng riêng: `display: block; flex-basis: 100%`. Thẻ căn giữa: `.product-card__info` đã có `text-align`, span kế thừa; không thêm luật, phải đo ở thẻ căn giữa (N3).
3. `where` trên `product.variants` KHÔNG chạy (đo 12-23, trả rỗng). Thẻ gọi `render unit-price, product: product`; snippet tự chọn: `selected_or_first_available_variant`, nếu giá của nó khác `product.price` thì `product.variants | sort: price | first` (`product.price` là giá thấp nhất). `variants` cắt ở 250.
4. `item.unit_price | unit_price_with_measurement: item.unit_price_measurement`: filter tự định dạng tiền (HTML without currency), không thêm `money`, không `escape` (shopify.dev `/storefronts/themes/pricing-payments/unit-pricing`).
5. Không số đo: không in gì, kể cả thẻ bọc; `render` gọn `{%- -%}`. Theme dev phải upload được cả 5 snippet.

**AC.** Đo bằng `tools/qa/preview.cjs`, `QA_NO_POPUP=1`, `settle()`, 1440×900 nếu không nêu. "Dòng" = `.unit-price`. "7 nơi": (i) `/products/qa-unit-price`; (ii) quick view mở từ thẻ ở `/collections/qa-test`; (iii) thanh mua dính; (iv) thẻ ở collection đó; (v) search drawer từ khóa `qa-unit-price` và `/search?q=qa-unit-price`; (vi) cart drawer; (vii) `/cart`.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| N1 | Với `500 ml` (giỏ số lượng 2), mỗi nơi trong 7 nơi có đúng 1 dòng | Đếm trong khối của sản phẩm; chuỗi bằng nhau mọi nơi, chứa số 24.000 (theo định dạng tiền của store) và đơn vị 100ml. Không tính: nhãn ẩn, khoảng trắng, trang đơn hàng | functional-qa | bảng nơi, số dòng, chuỗi |
| N2 | Ở trang, quick view, thanh dính: `1 L` thì dòng chứa số 200.000 và đơn vị l; `Sample` thì 0 dòng; lại `500 ml` thì 1 dòng; 0 lỗi console từ theme | Chờ vùng thay xong. Không tính: log script Shopify, extension | functional-qa | bảng chuỗi, log |
| N3 | Thẻ collection hiện giá `500 ml` thì dòng chứa 24.000 và 100ml, không phải 200.000 của `1 L` (biến thể đầu) | Đọc giá và dòng cùng thẻ | functional-qa | ảnh, chuỗi |
| N4 | Sản phẩm đối chứng: 0 `.unit-price` ở 7 nơi | Đếm trong khối sản phẩm đó, không cả trang | functional-qa | bảng nơi → 0 |
| P1 | 0 byte JS thêm; CSS thêm (snippet + nơi gọi) ≤ 400 B min (ước tính, chốt sau lần đo đầu) | `git diff --stat -- assets` rỗng; `node qa/css-size.cjs` trước/sau. Không tính: chú thích Liquid | code-reviewer | số byte |
| A1 | axe 0 vi phạm mọi mức trong khối giá (trang, collection, search drawer, `/cart`); tương phản dòng ≥ 4,5:1 ở scheme-1, scheme-2, trên `bg` và `bg-secondary` (thẻ tìm kiếm) | axe ở vị trí nghỉ; tính công thức từ token. Không tính: vi phạm ngoài khối giá (ghi riêng) | a11y-auditor | kết quả axe, 4 tỷ số |
| A2 | "Unit price" được đọc giữa giá và giá đơn vị (cả tên link thẻ tìm kiếm); ở 320px trang (cả thanh dính), collection, search drawer, cart drawer, `/cart` không cuộn ngang, dòng không bị cắt (1.3.1, 1.4.10) | snapshot ARIA; `scrollWidth ≤ clientWidth` | a11y-auditor | snapshot, số đo, ảnh |
| R1 | Chỉ file được phép; nơi gọi chỉ thêm `render`/`assign`/luật nhắm `.unit-price`, không thẻ bọc; `card_show_price` = false không in dòng; khóa `t` có trong locale; theme check 0 error; upload không lỗi | diff, `theme check --path .`, log theme dev | code-reviewer | file:dòng, log |
| R2 | §0.5 luật 1–5: 0 phát hiện P1 (markup dòng chỉ ở `unit-price`) | bảng luật → kết quả | code-reviewer | bảng |
| R3 | Lặp tầng thấp: 0 khai báo lặp base.css/preset trừ có lý do; 0 chú thích trong stylesheet | đối chiếu; `node tools/qa/stylesheet-comments.cjs` | code-reviewer | bảng, log |

Preset trùng default: N/A, không đụng `{% schema %}`.
**Task xong khi:** 10 AC ĐẠT kèm bằng chứng, DoD CLAUDE §9 (gồm `validate_theme`), 0 P0/P1. AC trượt: nộp lệnh tái hiện (U2).
**Bàn giao:** `.unit-price`, tham số `item`/`product`, khóa locale, danh sách nơi gọi.

## 4. Rủi ro và câu hỏi mở
- `where` không lọc được: mặc định xin duyệt một vòng `for` chỉ cho sản phẩm có số đo.
1. ĐÃ ĐÓNG: store nhận số đo; phải bật thêm `showUnitPrice` ở biến thể.
2. ĐÃ ĐÓNG: lead đồng ý không gọi perf-auditor (0 JS, 0 ảnh, CSS ≤ 400 B).

## 5. Lịch sử
- 2026-12-23, lead (G2a): N1–N3 theo số đo thật của fixture; LƯU Ý 3 thêm cách tránh dò biến thể.
- 2026-12-23, lead (vòng 1): `where` không chạy → chọn biến thể bằng `sort` ngay trong `unit-price` (tham số `product`) để không lặp ở 2 thẻ; bỏ `text_class` (không ai truyền); fixture collection đổi sang `/collections/qa-test`.
