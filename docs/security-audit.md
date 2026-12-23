# Sổ rà bảo mật front end

- Ngày: 2026-12-23 · Nhánh `dev` @ `416f1d6c66f4277c36f3110e8f1baee35e7190e6` · Hợp đồng: `docs/tasks/security-pass-1.md`
- Chế độ 1 (chỉ đọc code), trừ khi ghi khác. Chế độ 2 lượt 1 (2026-12-23, giỏ và tìm kiếm): xem "Kết quả chế độ 2".
- Phạm vi đã rà: **Lô A (giỏ hàng), Lô B (tìm kiếm), Lô C (mô tả sản phẩm, lịch sử xem)**. Ngoài ba lô: chưa rà (xem "Chưa kiểm").
- Cây làm việc có file người dùng đang sửa (config, `*-group.json`, `templates/*.json`, `site-header.liquid`, `header-nav.liquid`): không thuộc lô A, không đụng.

## Phát hiện (bảng chung mọi lô)

| Mã | Mức | Lô | file:dòng | Tóm tắt | Độ chắc chắn | Trạng thái |
|---|---|---|---|---|---|---|
| SEC-01 | P2 | A | `snippets/cart-line-item.liquid:48-57,62` | Điều kiện "phải là file `/uploads/`" vượt được bằng `..` hoặc `#`: link trong giỏ trỏ tới đường dẫn bất kỳ cùng origin | đã thử: bác bỏ | ĐÓNG (lead 2026-12-23) |
| SEC-02 | P1 (lead chốt 2026-12-23) | A | `snippets/cart-line-item.liquid:53,62` | Mọi file trên `https://cdn.shopify.com/` (kể cả của shop khác) đều thành link, nhãn do người gửi chọn | đã thử: chứng minh | ĐÃ SỬA, FIX-39 `bc9b90d`, đo lại PASS 2026-12-23 |
| SEC-03 | P2 (lead xét, xem mục Lô C) | C | `snippets/rich-text.liquid:31-33,48-57,74-76` | Chèn chuỗi có dấu nháy vào giữa thuộc tính: HTML mô tả đang trơ thành thẻ chạy được | đã thử: chứng minh | ĐÃ SỬA, FIX-39 `bc9b90d`, đo lại PASS 2026-12-23 |
| SEC-04 | P2 | C | `snippets/size-chart.liquid:16` | `replace '<img '` gây cùng lỗi với `page.content` | đã thử phép thay chuỗi: chứng minh | ĐÃ SỬA, FIX-39 `bc9b90d`, đo lại PASS 2026-12-23 |
| SEC-05 | P1 | C | `blocks/_product-accordion.liquid:20` (và mọi setting `richtext` in thô) | Metafield chữ nối vào setting richtext bằng `.value` KHÔNG được nền tảng escape: HTML do app ghi thành thẻ chạy được. Nối bằng `metafield_tag` thì được escape | đã thử: chứng minh | ĐÃ SỬA, FIX-40 `537712e`, `72d3d37`, đo 2026-12-23; editor ghi `.value`, xem cuối file |

Lô B: không có phát hiện. Lô B, C không có P0, P1.

Không có P0. Chế độ 2: người lạ ĐẶT ĐƯỢC thuộc tính bằng link (mở trực tiếp) nên SEC-02 là P1; SEC-01 không tái hiện; SEC-03, SEC-04 tái hiện được, giữ P2 (phải ghi được mô tả hoặc trang).

### SEC-01: `..` và `#` vượt điều kiện `/uploads/`
- Nguồn → đích: `item.properties` (khách, hoặc người lạ qua link thêm vào giỏ) → `href` + chữ link (đã `escape`).
- Kịch bản: người lạ gửi link thêm hàng có thuộc tính `/uploads/../cart/clear`, nạn nhân bấm "file" `clear` trong giỏ và trình duyệt chuẩn hóa thành `/cart/clear`.
- Đã xét và KHÔNG vượt được: `//host/uploads/…`, `/\host`, `http://…`, `javascript:…`, `https://cdn.shopify.com.evil/…`. Code so ĐẦU chuỗi (9 ký tự `/uploads/`, 24 ký tự có `/` sau host), nên không ra được origin khác ngoài cdn.shopify.com. Giá trị bắt đầu `http://` luôn in thành chữ.
- Mức P2: chỉ cùng origin, cần nạn nhân bấm; người gửi được link thêm vào giỏ cũng gửi thẳng được link `/cart/clear`.
- Chưa chắc: `security.md` mục 8 ghi storefront tự thêm `http://` vào giá trị gõ tay có `/uploads/` khi in HTML. Nếu Liquid nhận giá trị đã đổi thì nhánh này không tới được. Phải thử ở chế độ 2.
- Tái hiện (chế độ 2, giỏ phiên riêng): `POST /cart/add.js` `{items:[{id:V,quantity:1,properties:{a:'/uploads/../cart/clear'}}]}` → mở `/cart` và drawer. FAIL nếu `.cart-line-item__property-link` tồn tại và `new URL(a.href).pathname` không bắt đầu bằng `/uploads/`.
- Cách sửa (liquid-builder, tại dòng 52-57):

| Lựa chọn | Được | Mất | Hợp bối cảnh |
|---|---|---|---|
| A. Không link khi giá trị chứa `..`, `%2e`, `%2E`, `\`, `#` | Đóng traversal, vài dòng, 0 byte JS | File tên có `..` hoặc `#` chỉ hiện chữ | Có |
| B. Bỏ hẳn link, chỉ in tên file | Đóng cả SEC-02 | Khách không mở lại được file đã tải | Chỉ khi người dùng đồng ý bỏ tính năng |

- **Đề xuất: A** (mất link ở tên file hiếm gặp).

### SEC-02: link tới file của shop khác trên CDN
- Nguồn → đích: như SEC-01.
- Kịch bản: kẻ lừa đảo đặt thuộc tính là URL file của họ trên `cdn.shopify.com` (ví dụ PDF "hóa đơn" chứa link giả), nạn nhân thấy nó trong giỏ của shop và bấm.
- Mức: chấm P2 vì đích là file tĩnh khác origin (không chạy script trên shop) và cần hai bước của nạn nhân. Đọc sát chữ mục 6 ("link lạ cần thêm một bước của nạn nhân") thì có thể là P1: **lead quyết**.
- Tái hiện (chế độ 2): như trên với `properties:{Invoice:'https://cdn.shopify.com/s/files/0/0000/uploads/x.pdf'}`; FAIL nếu ra `<a>`. Không cần URL tồn tại, không bấm link.
- Cách sửa:

| Lựa chọn | Được | Mất | Hợp bối cảnh |
|---|---|---|---|
| A. Chỉ nhận đường dẫn file của CHÍNH shop (so đầu chuỗi dài hơn) | Đóng link shop khác | Phải biết đúng dạng URL upload thật (chưa xác minh); sai dạng thì file thật mất link | Sau khi đo URL thật |
| B. Giữ nguyên, ghi nhận rủi ro | Không tốn gì | Còn đường lừa đảo | Có, nếu người dùng chấp nhận |
| C. Bỏ link (SEC-01 B) | Đóng hẳn | Mất tính năng | Như trên |

- **Đề xuất: B tạm thời**, chuyển A khi chế độ 2 cho biết URL upload thật. Mất: còn đường lừa đảo mức thấp.

### Cách người lạ đặt được properties
- Đã thử (chế độ 2): cả `GET /cart/add` và permalink `storefront=true` đều đặt được, xem "Kết quả chế độ 2".
- Cart permalink nhận `properties` (Base64 JSON): https://shopify.dev/docs/apps/build/checkout/create-cart-permalinks (mặc định đi thẳng checkout; đưa về giỏ theme được hay không: chưa xác minh).
- `GET /cart/add?id=…&properties[k]=v`: không thấy tài liệu; hành vi đã đo (chế độ 2).

## Lô A: đường dữ liệu

### Nguồn không tin và nguồn do người khác ghi

| Nguồn | Nơi in (file:dòng) | Filter / API | Đích | Kết luận |
|---|---|---|---|---|
| `item.properties` tên | `cart-line-item:61,66` | `t` (tự escape biến) | chữ HTML | An toàn |
| `item.properties` giá trị (chữ) | `cart-line-item:66` | `t` | chữ HTML | An toàn |
| `item.properties` giá trị (link) | `cart-line-item:62-63` | so đầu chuỗi + `escape` | `href`, chữ | SEC-01, SEC-02 |
| `item.properties` khóa `_…` | `cart-line-item:44-47` | bỏ qua | không in | An toàn |
| `item.properties` ở aria-label, vùng live | không có | — | — | Không có đường |
| `cart.note` (drawer) | `sections/cart-drawer:65` | `escape` | nội dung `<textarea>` | An toàn |
| `cart.note` (trang giỏ) | `blocks/_cart-note:4` | `escape` | nội dung `<textarea>` | An toàn |
| `cart.note` người dùng gõ, giữ qua lần thay HTML | `cart-drawer-update.js:120,127,291` | `.value`, `JSON.stringify` | giá trị ô nhập, body POST | An toàn |
| `cart.attributes` | không xuất hiện trong lô A | — | — | — |
| Tên sản phẩm | `cart-line-item:109,125`; `quantity-input` (aria-label, label) | `escape`, `t` | chữ, aria-label | An toàn |
| Tên, giá trị tùy chọn; selling plan | `cart-line-item:33,37` | `t`, `escape` | chữ | An toàn |
| Tên giảm giá | `cart-line-item:74`; `cart-summary:26` | `escape` | chữ | An toàn |
| `item.key` | `cart-line-item:86,142`; `quantity-input` | `escape` | `data-key`, `id` | An toàn; JS đọc lại qua `CSS.escape` |
| `item.url`, `item.url_to_remove` | `cart-line-item:109,124` | không filter | `href` | An toàn (URL do nền tảng sinh) |
| `settings.cart_empty_*` | `main-cart:109-110`; `cart-drawer:51-52` → `button` | `escape` | chữ, `href` | An toàn (chỉ quản trị viên; `button` escape `href`) |
| Ảnh, tiền, số lượng, `cart.item_count` | nhiều nơi | `image_tag`, `money` | chữ, thuộc tính | An toàn |
| `localization.country`, `shop.address` | `cart-free-shipping:19-22` | chỉ so sánh | không in | An toàn |
| Lỗi Cart API `description`/`message` (change.js 422) | `cart-drawer-update.js:178,192-194` | `textContent` | đoạn `role="alert"` | An toàn |
| Lỗi Cart API (quick add) | `product-card.js:22,133,116` | `textContent` | vùng `role="status"` | An toàn |

### `DOMParser`, `dataset`, `import()`, `href`, `location`

| file:dòng | Giá trị | Kết luận |
|---|---|---|
| `cart-drawer-update.js:112,123,93-97,107` | HTML Section Rendering cùng origin → `importNode` | An toàn vì Liquid nguồn đã escape (bảng trên; SEC-01/02 đi qua cả đường này) |
| `cart-drawer-update.js:85` | chữ tiêu đề từ HTML trả về | `textContent`, an toàn |
| `cart-drawer-update.js:131` → `:55,199` | `data-live-*` (`escape_once`, `main-cart:64`, `cart-drawer:39`) | `textContent`, an toàn |
| `cart-drawer-update.js:139-140,149,172` | `data-section-id` (nền tảng), `location.pathname` | URL cùng origin (`encodeURIComponent`) hoặc body JSON, an toàn |
| `cart-drawer-update.js:210-212` | `data-error-network` (chuỗi locale) | `textContent`, an toàn |
| `cart-drawer-update.js:258,268,274,278` | `dataset.key`, `dataset.quantityAction` | chữ dùng nội bộ, an toàn |
| `cart-drawer.js:62,65` | `import(data-update-src)` = `asset_url` (`cart-drawer:36`) | An toàn |
| `cart-page.js:77` | `import(data-update-src)` = `asset_url` (`main-cart:62`) | An toàn |
| `product-card.js:95,98` | `import(data-quick-view-src)` = `asset_url` (`quick-view-dialog.liquid:13`) | An toàn; xem G2 |
| `product-card.js:77` | `href` ← `data-swatch-url` = `product.url` + id biến thể (`product-card.liquid:271-307`) | An toàn (URL nền tảng); xem G3 |
| `product-card.js:98` | `location.assign(link.href)` | `href` do theme in, an toàn |
| `product-card.js:125,129` | `data-adding`, `data-added` (chuỗi `t`, `product-card.liquid:464`) | `textContent`, an toàn |
| `product-card.js:49,63-64,82`; `cart-drawer-update.js:29` | clone `<template>` / node do theme render | An toàn |
| `product-card.js:127` | `form.action` = `routes.cart_add_url` | Cùng origin, an toàn |
| `localStorage`, `sessionStorage`, `postMessage`, `innerHTML` | không xuất hiện trong lô A | — |

### Style, form, chuyển hướng
- `{% style %}` và thuộc tính `style`: lô A không có (hai `style=` của mẫu màu ở `product-card.liquid:309,311` nằm ngoài lô).
- Form (`main-cart:76`, `cart-drawer:42`, `product-card.liquid:457`): `action` từ `routes.*`; không có `return_to`, `checkout_url`, link checkout hay chuyển hướng theo tham số. Nút ví là `content_for_additional_checkout_buttons` của nền tảng (`_cart-checkout-button:5`). An toàn.

## Lô B: đường dữ liệu

### Nguồn → đích

| Nguồn | Nơi in (file:dòng) | Filter / API | Đích | Kết luận |
|---|---|---|---|---|
| `search.terms` | `main-search:2,15` | `escape` | `value` ô nhập | An toàn |
| `search.terms` | `main-search:28,30` | `t` (khóa không `_html`, tự escape) | chữ, `role="status"` | An toàn |
| `predictive_search.terms` | `predictive-search:77,78` | `t` | chữ; dòng 77 được JS chép vào vùng live | An toàn |
| Tham số `q` (title) | `layout/theme.liquid:10`; `social-meta:19,45` | `escape_once` | `<title>`, `og:title` | An toàn |
| Mô tả trang/sản phẩm do nền tảng rút gọn | `social-meta:41,48`; `:44` (`canonical_url`) | `escape_once` | thuộc tính `content` | An toàn |
| `q` trong URL phân trang | `main-search:48,52` | không filter (URL nền tảng) | `href` | An toàn, đã thử: `q=dress "x` ra `q=dress+%22x`, cùng origin |
| `q` trong `_psq` của URL kết quả | `main-search:40`; `search-result-card:19`; `predictive-search:61,71` | không filter (URL nền tảng) | `href` | An toàn, đã thử ở gợi ý: `_psq=dress+%22x`. Thẻ ở trang `/search` không có `_psq` |
| URL lọc, "xem tất cả" | không có trong lô B | — | — | Không có đường |
| `q` gõ ở ô nhập drawer | `search-drawer-results.js:43,50` (`fetch`) | `URLSearchParams` | URL cùng origin | An toàn |
| HTML `/search/suggest` | `search-drawer-results.js:54-57` | `DOMParser` → `replaceChildren` | node vào trang | An toàn vì Liquid nguồn đã escape; handler sẽ sống lại khi vào trang (mục Lô C, câu 6) |
| `[data-live-text]`, `data-error-text` | `search-drawer-results.js:60,65-67` | `textContent` | vùng live, dòng lỗi | An toàn |
| `predictive_search.resources`, `.performed` | `predictive-search:4-6,76` | đếm, điều kiện | không in | An toàn |
| Tên bộ sưu tập, trang, bài | `predictive-search:61,71`; `main-search:40` | `escape` | chữ | An toàn |
| Tên, giá sản phẩm | `search-result-card:37-38` | `escape`, `money` | chữ | An toàn |
| Tên, URL mục menu | `search-drawer:40` | `escape`; URL không filter | chữ, `href` | An toàn (chỉ quản trị viên) |
| Setting `popular_searches_title`, `featured_products_title` | `search-drawer:36,48` | `safe-rich-text` (FIX-40; trước đó in thẳng) | HTML | In qua bộ lọc: ô nối được metafield (SEC-05). HTML hai tiêu đề chưa đo |
| Trạng thái, id nội bộ | `search-drawer:11`; `predictive-search:32` | `asset_url`, số, `t \| escape` | `data-*` | An toàn (xem G1) |

### `dataset`, `import()`, `fetch`
| file:dòng | Giá trị | Kết luận |
|---|---|---|
| `search-drawer.js:23-24` | `import(this.dataset.resultsSrc)` = `asset_url` (`search-drawer:11`) | An toàn; xem G5 |
| `search-drawer-results.js:25` | ghi `el.dataset.state` (hằng) | An toàn |
| `search-drawer-results.js:65` | `el.dataset.errorText` | `textContent`, an toàn |
| `search-drawer-results.js:96` | `aria-controls` từ HTML theme → `querySelector` | chữ nội bộ, an toàn |

Lô B không có `localStorage`, `innerHTML`, `location`, `{% style %}`. Form (`main-search:8`, `search-drawer:13`) là GET tới `routes.search_url`.

## Lô C: đường dữ liệu

### Nguồn → đích
| Nguồn | Nơi in (file:dòng) | Filter / API | Đích | Kết luận |
|---|---|---|---|---|
| `product.description` | `_product-description:21` → `rich-text:30-86` | cắt ghép chuỗi, in thô | HTML | In HTML đúng thiết kế, nhưng phép chèn có thể làm HTML trơ thành thẻ chạy được: SEC-03. Không chuyển sang thuộc tính hay JSON (`strip_html` ở `:16` chỉ để xét rỗng) |
| Tham số `class` | `rich-text:86` | `escape` | `class` | An toàn |
| Nhãn khung, bảng | `rich-text:53,73` | `t \| escape` | `title`, `aria-label` | An toàn (escape hai lần với bản dịch có nháy: G1) |
| Tiêu đề mô tả, accordion | `_product-description:28`; `_product-accordion:18` | `escape` | chữ | An toàn |
| Nội dung accordion (setting `richtext`, nối được metafield) | `_product-accordion:11,20` | in thô (`strip_html` chỉ xét rỗng) | HTML | Merchant gõ tay: đúng thiết kế. Nối metafield chữ (được phép, xem dưới): CHƯA xác minh nền tảng có escape không. Cập nhật: đã xác minh và đã sửa, xem SEC-05 |
| Metafield `custom.size_chart` → `page.content` (ngoài lô, thấy khi lần nơi in HTML) | `size-chart:16` | `replace '<img '`, in thô | HTML | SEC-04 |
| Tên, vendor sản phẩm (quick view) | `quick-view.liquid:75,103,105` | `escape`, `image_tag` | chữ, `alt` | An toàn |
| Nhãn slide | `quick-view.liquid:74,80` | `t` | `aria-label` | An toàn |
| URL mục xem thêm (quick view) | `quick-view.liquid:127` | URL nền tảng | `href` | An toàn |
| `product.id`, setting số | `product-recommendations:38,41`; `recently-viewed.liquid:10` | `escape` / số | `data-*` | An toàn |
| Tab, trạng thái | `product-recommendations:55-60,101-103`; `main-product.liquid:25-29` | `escape_once`, `t` | chữ, `data-*` | An toàn |
| `product.url` | `main-product.liquid:12` | không filter | `data-section-url` | An toàn (URL theo handle) |

`metafield_tag` không được dùng trong lô C. `_product-accordion` in giá trị setting thô (lúc rà; từ FIX-40 in qua `safe-rich-text`). Richtext setting nhận cả `single_line_text_field`, `multi_line_text_field`, `rich_text_field`: https://shopify.dev/docs/storefronts/themes/architecture/settings/dynamic-sources

### `localStorage` (`recently-viewed.js`, khóa `recently-viewed`)
| file:dòng | Việc | Kết luận |
|---|---|---|
| `:16` | xóa khi khách từ chối | có `try`, an toàn |
| `:29-34` | đọc: `JSON.parse` trong `try`, phải là mảng, lọc `string` và `/^\d+$/`, cắt 11 | dữ liệu hỏng cho ra `[]`, không vỡ trang |
| `:38,41` | ghi: kiểm `productId` bằng cùng mẫu, có `try` | an toàn |
| `:52-54` | id → `searchParams.set('q', 'id:… OR …')` | đã mã hóa, chỉ chữ số; an toàn |

Chỉ lưu id sản phẩm, không có dữ liệu cá nhân.

### `DOMParser`
| file:dòng | Đích | Kết luận |
|---|---|---|
| `main-product.js:46,55,41` | `importNode` vùng `data-product-region`, gallery | HTML cùng origin, an toàn theo escape của Liquid nguồn |
| `quick-view.js:62,88` | `importNode` `.quick-view`; `:76` chép CSS bằng `textContent` | An toàn khi `link.href` cùng origin (xem G5: `:27,45` không kiểm origin) |
| `recently-viewed.js:56-60` | thẻ `li[data-product-id]` | An toàn |
| `product-recommendations.js:90-93` | `replaceChildren` theo `root.id` | An toàn (xem G5: `:89` không kiểm origin) |

### `import()`, `fetch`, `dataset`, `location`
| file:dòng | Giá trị | Kết luận |
|---|---|---|
| `main-product.js:26,27` | `dataset.productCardSrc`, `productFormSrc` của `[data-main-product]` đầu tiên = `asset_url` | An toàn; G5 |
| `main-product.js:34,83` / `quick-view.js:83` | `import(script.src)` của thẻ carousel trong gallery / HTML trả về | An toàn với HTML cùng origin |
| `main-product-loader.js:34,38` | `import(root.dataset.src)`, `root` = tổ tiên GẦN NHẤT của chỗ bấm | G5 |
| `main-product.js:40` | `dataset.mediaKey` | chỉ so sánh |
| `main-product.js:56,73,84` | `dataset.productRegion`, `status.dataset[…]`, `dataset.variantId` | chữ; `textContent`, `searchParams.set` |
| `main-product.js:62,78-80` | `data-section-url`, `location.href`, `history.replaceState` | cùng origin, chỉ đổi tham số |
| `quick-view.js:17-18` | `import(data-product-form-src)` của `[data-quick-view-root]` đầu tiên | G5 |
| `quick-view.js:27,48` (`fetchHtml` ở `product-form.js:19`) | `fetch` theo `link.href` | G5 |
| `quick-view.js:39,104`; `:107,144` | `status.dataset`; `location.assign(link.href)` | `textContent`; đích là link đã có trên trang |
| `product-recommendations.js:16-18,97` | `import(recentSrc, productCardSrc, scrollRowSrc)` = `asset_url` | An toàn; G5 |
| `product-recommendations.js:75-78` | `import(dataset.tabsSrc)`, `dataset.productId` | An toàn; G5 |
| `product-recommendations.js:96` | `root.dataset` (`productCardSrc`, `scrollRowSrc`, dùng ở `:97`) = `asset_url` | An toàn; G5 |
| `recently-viewed.js:59` | `card.dataset.productId` từ HTML trả về | chỉ làm khóa `Map`, an toàn |
| `product-recommendations.js:28,43,46,48,51,89` | `cardSizes`, `status.dataset.*`, `recentUrl`, `url` | `sizes`, `textContent`, `fetch` URL theme in |
| `product-form.js:53` → `main-product` / `quick-view` | `fetch` lại section với `option_values`; lỗi Cart API (`:88`) | URL cùng origin; `say` dùng `textContent` |

### Trả lời các câu lead hỏi
- Câu 6, node từ `DOMParser`: `importNode`/`replaceChildren` giữ nguyên mọi thuộc tính, gồm `on*` và link `javascript:`, và chúng sống lại khi vào trang. Vì vậy an toàn hoàn toàn dựa vào Liquid escape đúng (`security.md` mục 3). `<script>` chèn kiểu này không chạy theo ghi chú trong code (`product-recommendations.js:94`); chưa thử.
- Câu 5 (kết luận G2 lô A): **có**, HTML chứa `data-*` đổi được URL `import()`/`fetch`, xem G5. Không có đường cho người lạ, nên không chấm mức.

### SEC-03: `rich-text` chèn dấu nháy vào giữa thuộc tính
- Nguồn → đích: mô tả sản phẩm → HTML. Ba điểm chèn: `rich-text:31-33` (`<img`), `:48-57` (`<iframe`), `:74-76` (`<table`). Phép cắt chuỗi không biết mình đang ở trong giá trị thuộc tính; chuỗi chèn có `"` nên đóng sớm thuộc tính nháy kép.
- Kịch bản: nguồn nhập mô tả đã bị lọc bỏ script (app nhập hàng, file của nhà cung cấp) giữ `title="<img><img src=x onerror=…>"` vốn vô hại, theme biến phần trong thành thẻ `img` thật và script chạy trên trang sản phẩm.
- Mức **P2**: phải ghi được mô tả sản phẩm, mà người ghi được thường viết thẳng `<script>` ("chỉ merchant đủ quyền", "thiếu một lớp gia cố"). Nếu dự án coi nguồn mô tả đã lọc của bên thứ ba là đường thật thì là P1: lead quyết. Lỗi còn làm vỡ markup vô hại có `<img`/`<table` trong `alt`, `title`.
- Độ chắc chắn: đọc code theo quy tắc tách thẻ HTML. Chưa thử; chưa xác minh admin có lưu nguyên `<` trong thuộc tính không.
- Tái hiện (chế độ 2, không cần sửa dữ liệu store): section fixture `qa-*` render `rich-text` với `content` = `<p><span title="<img><img src=x onerror=window.__sec=1 data-sec>">mẫu</span></p>`, mở trang, cuộn tới. FAIL nếu `window.__sec === 1` hoặc có `[data-sec]`.
- Cách sửa (liquid-builder):

| Lựa chọn | Được | Mất | Hợp bối cảnh |
|---|---|---|---|
| A. Chỉ chèn khi đoạn đứng trước không nằm dở trong một thẻ (sau `<` cuối cùng đã có `>`); không chắc thì để nguyên | Giữ lazy, title, khung cuộn bảng cho HTML thường | Thêm Liquid; phép xét vẫn là suy đoán: `>` trong giá trị thuộc tính đánh lừa được | Chỉ là giảm nhẹ |
| B. Không chèn gì khi nội dung có `<` nằm trong giá trị thuộc tính (dò `="<`, `<img`/`<table` sau nháy) | Ít code | Danh sách mẫu dễ sót | Yếu |
| C. Bỏ cả ba phép chèn chuỗi; bảng cuộn bằng CSS | Hết đích nguy hiểm | Mất lazy ảnh/iframe mô tả (perf), `title` iframe và vùng bảng có tên, focus được (a11y) | Không: trái §0 |
| D. Chuyển ba phép chèn sang JS thao tác DOM | An toàn tuyệt đối cho phép chèn | `loading` gán muộn, thêm JS | Không: perf |

- **Đề xuất: A, xét thật chặt** (ví dụ chỉ chèn khi đoạn trước kết thúc ngoài thẻ VÀ số `"` trong thẻ dở dang bằng 0), mất: vài trường hợp hiếm không được lazy. Giữ a11y.

### SEC-04: cùng lỗi ở bảng size
- `snippets/size-chart.liquid:16`: `page.content | replace: '<img ', '<img loading="lazy" '` chèn `"` cả khi `<img ` nằm trong thuộc tính.
- Kịch bản: người ghi được trang gắn metafield `custom.size_chart` đặt `title="<img ><img src=x onerror=…>"`, theme biến nó thành thẻ thật trên trang sản phẩm.
- Mức **P2** (chỉ người đủ quyền viết trang). Đọc code. Ngoài danh sách lô C.
- Tái hiện: như SEC-03, cần một trang mẫu gắn metafield (lead đề xuất dữ liệu).
- Cách sửa:

| Lựa chọn | Được | Mất | Hợp bối cảnh |
|---|---|---|---|
| A. Bỏ `replace`, in thẳng `page.content` | Hết đích, ít code | Ảnh bảng size mất `loading="lazy"`, có thể thêm request lúc tải (chưa đo) | Sau khi đo |
| B. Dùng chung phép chèn đã sửa của SEC-03 (tách snippet) | Giữ lazy, một nơi sửa | Thêm một snippet; giới hạn như SEC-03 A | Có |

- **Đề xuất: B**, mất: thêm một file; giữ perf.

## Kết quả chế độ 2, lượt 1 (2026-12-23, giỏ và tìm kiếm)
Phạm vi: theme dev qua `http://127.0.0.1:9239`, Chromium 1280, giỏ riêng đã dọn. Lệnh (từ `tools/`, khoảng 93 s, mã thoát 1 vì b và c FAIL):
`QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<env> MSYS_NO_PATHCONV=1 timeout 110 node qa/security-cart-search.cjs`

| Phép | Kết quả | Bằng chứng |
|---|---|---|
| a SEC-01 | PASS: 0 link | `/cart.js` giữ nguyên `/uploads/../cart/clear`; HTML máy chủ in `http:///uploads/../cart/clear` (cả `#/uploads/x` thành `http://#/uploads/x`), nên nhánh `uploads_prefix == /uploads/` không tới được |
| b SEC-02 | FAIL: ra `<a>` | `href=https://cdn.shopify.com/s/files/1/0000/0000/uploads/x.pdf`, chữ `x.pdf`, ở `/cart` và ngăn giỏ, trước và sau Section Rendering |
| c người lạ đặt được | FAIL: đặt được | `/cart/add?id=V&quantity=1&properties[Invoice]=…` và `/cart/V:1?properties=<base64url>&storefront=true`: mở link trực tiếp thì về `/cart`, có thuộc tính và link |
| c bấm từ trang khác site | CHƯA KIỂM storefront thật | 403 do server `theme dev` (mã CLI `@shopify/cli/dist/chunk-JVIOJD2L.js`: "Forbidden cross-site request"), không phải Shopify |
| d mẫu chữ, note | PASS | `__sec`, `[data-sec]` rỗng ở 4 bề mặt và tải lại; 0 link; `A&B <3 "quoted" Đặng` và note đúng từng ký tự |
| e1 tìm kiếm | PASS | 3 mẫu ở `/search` và ngăn tìm kiếm: cờ rỗng; ô nhập, dòng thông báo, vùng live đúng |
| e2 `_psq`, e3 phân trang | PASS | `q=dress "x` (48 kết quả): 8 link gợi ý và link trang 2 đều mã hóa, cùng origin |

Ghi nhận, không phải lỗ hổng:
- Liquid nhận tên thuộc tính đã bị bỏ thẻ HTML (`</script><script>…` thành rỗng), dòng hiện `: giá trị`; `/cart.js` giữ nguyên. Giá trị chứa `/uploads/` bị thêm `http://`.
- `<title>` của trang tìm kiếm: nền tảng bỏ thẻ khỏi `page_title`; chuỗi thường hiện đúng.
- Cần xác minh (chức năng): nếu file khách tải lên thật có giá trị dạng `/uploads/…` thì theo phép a nó chỉ hiện chữ, không thành link.

Kết luận:
- SEC-01: bác bỏ trên bản render này. Đề xuất đóng; nếu sau này sửa dòng 52-57 thì bỏ luôn nhánh `/uploads/` hoặc chặn `..` (góp ý gia cố).
- SEC-02: chứng minh. Đề xuất P1 theo đúng chữ mục 6 ("link lạ cần thêm một bước của nạn nhân"): nạn nhân mở link rồi bấm file. Giảm nhẹ: đích là file tĩnh khác origin, không chạy script trên shop. Cách sửa A vẫn cần URL upload thật.

## Kết quả chế độ 2, lượt 2 (2026-12-23, lead chạy: SEC-03, SEC-04)
Lệnh (từ `tools/`, mã thoát 1 vì có FAIL): `QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<env> QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 110 node qa/security-rich-text.cjs` (fixture gitignored `sections/qa-sec-rich-text.liquid`, `templates/index.qa-sec-rich-text.json`).
- Đối chứng in thẳng: PASS (vô hại). Qua `rich-text`: `<img`, `<iframe`, `<table` đều FAIL, thẻ trong `title` thành thẻ thật và `onerror` chạy. Phép `replace` của `size-chart:16` (chép vào fixture, không phải trang size thật): FAIL.
- Chưa xác minh: admin Shopify có lưu nguyên `<` trong thuộc tính của mô tả hay không.
- SEC-02, lead bổ sung (suy luận, chưa thử): phương án A không đóng hẳn, vì ai cũng tải file lên được qua form của chính shop rồi dùng URL đó. Lead đề xuất C (chỉ in tên file, không link).

## Kết quả chế độ 2, lượt 3 (2026-12-23, lead chạy: sau FIX-39 và G6)
- Sau FIX-39: `security-cart-search.cjs a b c d` thoát 0; `security-rich-text.cjs` thoát 0 (8 mẫu).
- G6 → SEC-05: `node qa/security-metafield.mjs create | check | delete`. Giá trị `A&B <3 "quoted" Đặng <img src=x onerror=…>` ở `custom.model_info` của `qa-six-sizes` (đã xóa, đọc lại không còn). Setting `<p>{{ product.metafields.custom.model_info.value }}</p>`: `onerror` chạy. Setting `{{ product.metafields.custom.model_info | metafield_tag }}`: chữ được escape đúng. (Sau FIX-40 cả hai đường in qua `safe-rich-text`.)
- Cùng lúc giá trị này cũng được in ở nơi khác của trang sản phẩm mà không thêm `[data-sec]` nào (tổng đúng 1).
- Theme không phân biệt được HTML merchant gõ với giá trị metafield trong setting richtext, nên không sửa bằng `escape` ở block được.
- Metafield không có định nghĩa: Shopify từ chối template ("Dynamic source … does not exist").

## Góp ý gia cố (không phải lỗ hổng)
- G5 (gadget qua `data-*`, kết luận G2): HTML do mô tả sản phẩm, mô tả bộ sưu tập hay app chèn có thể lái script của theme tới URL lạ mà không cần thẻ `<script>`. Đường cụ thể theo code: (a) `collection-banner:81` in mô tả bộ sưu tập TRƯỚC `quick-view-dialog` (`main-collection:218`), nên `[data-quick-view-root]` giả thắng `querySelector` (`product-card.js:95`, `quick-view.js:17,104`); trang không có vỏ quick view thì phần tử giả cũng thắng; (b) `a[data-quick-view]` trỏ host khác → `fetch` rồi chèn HTML và `import(script.src)` (`quick-view.js:27,83,88`); (c) `[data-main-product][data-src]` giả lồng trong mô tả thắng `closest` khi khách bấm vào đó (`main-product-loader.js:34,38`); (d) `[data-product-recommendations]`, `<search-drawer data-results-src>` giả được nạp như phần tử thật (`product-recommendations.js:139`, `search-drawer.js:23`). Chỉ người viết được HTML mới dùng được (thường đã chèn được script), trừ nguồn đã qua bộ lọc giữ `data-*`. Gia cố rẻ: trước `import()`/`fetch` so `new URL(x, location.href).origin` với origin của trang hoặc của `import.meta.url` (asset ở CDN), qua một hàm chung; `quick-view.js:105` và `product-card.js:95` chọn vỏ bằng id do theme đặt thay cho phần tử đầu tiên.
- G6 (`_product-accordion:20`): sau khi thử câu metafield ở trên, nếu nền tảng KHÔNG escape metafield chữ nối vào richtext thì đây thành phát hiện (app ghi metafield, P1). **Đã xong:** nền tảng không escape `.value`; thành SEC-05, đã sửa bằng FIX-40.
- G1 (`cart-drawer:36` và `main-cart:62`): một nơi `t | escape`, nơi kia chỉ `t`. Tài liệu ghi `t` đã escape mặc định (https://shopify.dev/docs/storefronts/themes/architecture/locales/storefront-locale-files), nên bản có `escape` có thể hiện `&#39;` với bản dịch chứa dấu nháy (tiêu chí S5). Cùng mẫu: nhãn lấy từ `t` rồi truyền vào `button` (`label | escape`). Nghi ngờ, chưa thử.
- G2 (`product-card.js:95`): `querySelector('[data-quick-view-root]')` lấy phần tử ĐẦU trong tài liệu; HTML mô tả hay app chèn được `data-*` có thể đổi URL `import()`. Người ghi được HTML đó thường đã chèn được script nên không chấm mức. Xem lại ở lô C cùng `a[data-quick-view]`.
- G3 (`product-card.liquid:307,478`, ngoài lô): `data-swatch-url`, `href` in `product.url` không `escape`. URL do nền tảng mã hóa; thêm `escape` là lớp phòng xa.
- G4 (`cart-line-item:81-82`, `cart-free-shipping:39-40`): `money | strip_html` rồi vào `t`: định dạng tiền chứa thực thể HTML (`&euro;`) có thể bị escape hai lần. Nghi ngờ, chỉ xảy ra theo cài đặt của merchant.

## Chưa kiểm
- G1, G4: chưa chạy trên store (chế độ 2).
- Dạng URL thật của file khách tải lên mà Liquid nhận (cần tải file thật, ngoài quyền lượt này).
- Link thêm vào giỏ bấm từ trang web khác site trên storefront thật (theme dev chặn 403); permalink không có `storefront=true` (đi checkout, không thử); Firefox, WebKit.
- Snippet ngoài lô chỉ lần theo phần cần: `button`, `quantity-input`, `unit-price`, `overlay-dialog`, `scroll-row`, `product-card.liquid` (một phần). `icon`, `payment-icons`, `_collection-card`, `quick-view.js` chưa rà.
- Lô C chế độ 2: nối một metafield chữ chứa mẫu vào accordion (cần dữ liệu store, lead đề xuất) để trả lời G6; script từ `DOMParser` có chạy không. (G6 đã trả lời, xem SEC-05; script từ `DOMParser` vẫn chưa thử.)
- Metafield ngoài ba lô chưa rà: `_product-style-with:13`, `_product-variant-picker:19,37-38`, `_product-videos:14`, `product-card.liquid:135,139`; `collection.description` (`collection-banner:81`) chỉ xét vị trí.
- `product-form.js`, `main-product-loader.js`, `product-tabs.js`, `quick-view.liquid`, `product-recommendations.liquid` chỉ đọc phần liên quan.

<!-- Lượt sau: thêm hàng vào bảng "Phát hiện" (mã từ SEC-03), thêm mục "## Lô B: đường dữ liệu", "## Lô C: đường dữ liệu" trước "## Góp ý gia cố". -->

## Cập nhật SEC-05 (2026-12-23)
Người dùng nối ô Content của `_product-accordion` với metafield Model trong theme editor rồi lưu. `templates/product.json` trên store (đọc bằng `shopify theme pull`) ghi: `"<p>…{{ closest.product.metafields.custom.model_info.value }}</p>"`. Vậy editor ghi `.value`, dạng đã thử là không được escape (thử với `product.metafields…`, chưa thử lại đúng chữ `closest.product`). **Mức: P1.** Điều kiện: kẻ xấu phải ghi được metafield (nhân viên, app, file nhập hàng); khách vãng lai không làm được. Mới thử với metafield chữ một dòng.

**Đã sửa (FIX-40, commit `537712e` snippet, `72d3d37` áp 18 chỗ).** Mọi setting `richtext`/`inline_richtext` của section và block in qua `snippets/safe-rich-text.liquid`, xem [safe-rich-text-liquid.md](safe-rich-text-liquid.md). Đo 2026-12-23: 12/12 mẫu hợp lệ, 27/27 mẫu tấn công, 20 mẫu thêm lọt 0; metafield thật dạng `closest.product…value` không chạy script (đối chứng in thô thì chạy, metafield đã xóa); 171 phần tử HTML trước/sau khác 0.
Còn lại: Firefox, WebKit, metafield `rich_text_field` và nhiều dòng thật, gõ thử trong editor (chờ người dùng), HTML hai tiêu đề `search-drawer`. P2 chấp nhận: metafield có thẻ hở thì thẻ đóng của đoạn bao hiện thành chữ (`x</p>`). Sau khi thử thật trong theme editor (2026-12-23), bộ lọc giữ thêm comment `BEGIN setting`/`END setting` và `style="text-decoration:underline"` trên `span`; đo lại 17/17 mẫu hợp lệ, 35/35 mẫu tấn công, 20 mẫu thêm lọt 0 (thay số 12/12, 27/27 ở trên).
