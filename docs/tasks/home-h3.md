# home-h3: task (PRD-25)
Nguồn: `docs/plans/home-h3.md`, 2026-12-24, task-planner. Trạng thái: ĐÃ DUYỆT 2026-12-24 (lead), D1–D11 theo Đề xuất.

## 0. Tóm tắt
**ĐẦY ĐỦ** cả hai: trượt 12.2 (1), (4), (5).
**Rủi ro perf:** (a) ảnh LCP: có, khi đứng đầu; (b) JS lúc tải: có; (c) xê dịch: có, đổi tab, câu báo; (d) file mọi trang: không → perf-auditor ở Task.06.

|Task|Nhánh `feat/PRD-25-home-h3-…`|Agent|Chờ|
|-|-|-|-|
|a `product-set` + `outfits`, chưa JS|`t01-02-outfits`|liquid → css|duyệt mục 1, 5|
|b hành vi, trạng thái|`t03-04-outfits`|js → css|a|
|c `shoppable-gallery`|`t01-02b-shoppable-gallery`|liquid → css|b|
|06 perf chung|chỉ khi đổi file|perf-auditor|c|

03–04 của gallery: N/A, dùng `overlay-dialog` và `product-set.js` của b. 05: gộp a, c. 07: mốc template. Mỗi task ≤ 1 ngày.
AC block → task: N1→a N1, b N1; N2→a N2, b N1; N3→b N3; N4→a N3, b N5, c N3; N5→c N1, N2; N6→b N4, c N2; A1, P1, R1→AC cùng nhóm của a, b, c; P1→thêm 06.

## 1. Lệch kế hoạch (task viết theo Đề xuất)
|#|Kế hoạch|Sự thật|Đề xuất|
|-|-|-|-|
|D1|Tab: `hidden` + `<noscript>`|`base.css` ẩn `[hidden]` bằng `!important`, `:target` không mở lại được|Bảng dưới, cách A|
|D2|Section in hàng tab|Section không đọc được setting của block|Block in `data-outfit-label`, `id`; section capture, `split` (như `collection-tabs`). Ảnh dùng token của `media-tokens`|
|D3|N5 "thêm từng món"|Không JS thì form gộp không gửi riêng một món|Mỗi dòng có nút "Add", `visibility: hidden` tới khi JS sẵn. Được: mua lẻ tại chỗ. Mất: thêm nút, trạng thái|
|D4|JS đổi giá theo biến thể|Không JS thì giá đứng yên, sai|`price_varies`: chữ option kèm giá; JS vẫn đổi dòng giá|
|D5|`productCardQuickAdd` có sẵn|`product-card.js` không nạp ở mọi trang|Hai section tự in thẻ script|
|D6|Báo lỗi trong form|Đổi tab, đóng hộp thoại thì vùng báo bị ẩn (A5)|`[data-product-set-notice]` ngay dưới hàng tab, trước `__panels`; form đang ẩn thì ghi vào đó kèm tên bộ|
|D7|Trên 50 biến thể thành link|`product.variants` tối đa 250|Xét `variants_count`; `requires_selling_plan` cũng vậy|
|D8|CSS 1.800 / 1.500 / 1.500 B|Thêm nút, notice, `:target`|2.400 / 1.700 / 1.500 B, trần ước tính|
|D9|Không giới hạn số bộ, ảnh|Mỗi bộ tới 6 × 50 option|`max_blocks`: 6 bộ, 12 ảnh|
|D11|422 thì giỏ không đổi|SAI. Lead thử thật: `items[n][id]` chạy ở cả `/cart/add` (302 tới giỏ) và `/cart/add.js` (200); món vượt kho → 422 nhưng món khác VẪN được thêm, câu lỗi không nêu tên; món hết hẳn → 422, không thêm gì, câu có tên|Thêm nhiều món gặp 422: câu Shopify + "Some items may already be in your cart.", bắn `cart:refresh`, link giỏ. Thêm một món: chỉ câu Shopify|
|D12|Chữ nút khi có món không gửi được|"Add all" sai sự thật khi có món hết hàng hoặc phải chọn ở trang sản phẩm|"Add {n} items to cart"; mọi món gửi được: "Add all to cart"; chỉ 1 món: "Add to cart"|
|D10|`outfits.js`|File trùng tên custom element, phải có gạch nối (CLAUDE §5)|`section-tabs.js`, phần tử `section-tabs`, dùng chung với `press-quotes`|

**D1: tab khi JS tắt hoặc hỏng**
|Cách|Được|Mất|
|-|-|-|
|**A. Tab là link `#id`; CSS ẩn bộ 2 trở đi, `:target` mở bộ đó; JS xong mới đặt `hidden`, `data-upgraded` (chọn)**|Một cơ chế cho cả tắt lẫn hỏng; nâng cấp không đổi hình|Không JS: trang cuộn tới bộ, thêm mục lịch sử, gạch chân chỉ đúng ở tab đầu|
|B. In hết, JS ẩn|Không cần `:target`|Trang co mạnh khi nâng cấp|

**Đã kiểm:** `add()` nhận FormData, tự làm theo setting "sau khi thêm". Tài liệu Shopify chỉ có `items` dạng JSON, không nói dạng form; lead đã thử thật: chạy (D11).

## 2. Hợp đồng DOM/JS
```
section-tabs.s-outfits.color-{id}[data-tabs-src]
  [div.__heading > header-text "heading"]
  [div.__tabs[role=group][aria-label][data-section-tabs] > a.__tab[id][href="#Outfit-…"]]   (≥ 2 bộ)
  [p.__notice[role=status][data-product-set-notice][data-text-named]]   (có product-set)
  div.__panels > div.b-outfit#Outfit-{section.id}-{block.id}[data-section-tab-panel][data-outfit-label][shopify_attributes]
    ảnh + product-set
form[data-product-set][data-set-name][data-text-adding|added|failed|partial]
  ul > li[data-set-item] > ảnh, link tên, [data-set-price], select | input ẩn, [button.__add[type=button][data-set-add-one][aria-label]]   (≥ 2 món gửi được)
  [p: tên món hết hàng]  button[type=submit]  p[role=status][data-set-status]
  [template[data-set-cart-link] > a.__cart-link]   (≥ 2 món gửi được)
```
- `product-set` nhận `products`, `id_prefix`, `set_name`. `n` chỉ đếm món gửi được. Option hết hàng `disabled`; chọn sẵn `selected_or_first_available_variant`. Option mang `data-price`, `data-compare-price`, `data-unit-price` (chữ đã định dạng). Móc cho JS trong `[data-set-price]`: `data-set-price-current`, `data-set-sale-label`, `data-set-price-compare` (bật tắt `hidden`) > `data-set-price-compare-value`, `data-set-price-unit` (bật tắt `hidden`) > `data-set-price-unit-value`; chỉ có mặt khi một biến thể cần tới.
- Nút tắt "Sold out" chỉ khi MỌI món hết hàng; còn món dạng link thì không in nút.
- `product-set.js`: listener `submit`, `click`, `change` ở `document`. Form: `data-ready` khi dùng được; `data-loading`, `data-error`, `data-success`. Nút đã bấm: `data-loading`; mọi nút của form đang gửi: `aria-disabled`.
- Trong dialog: `beforeOpen` đóng nó, `opener` là nút `[command="show-modal"][commandfor]` của nó. Ngoài dialog: `opener` là nút đã bấm; nút đó đã ẩn thì trình duyệt tự trả focus về phần tử có focus lúc ngăn giỏ mở.
- Một dialog khác đang mở lúc có kết quả: báo sau khi nó đóng.
- `section-tabs.js`: `import(data-tabs-src)` → ARIA, `hidden` → `connectTabs` → `data-upgraded`. Tab đầu theo `location.hash` nếu trùng một bộ của section. Nghe `hashchange`: link khác trong trang trỏ tới một bộ thì mở và cuộn tới bộ đó, mọi lần bấm (URL đã mang đúng hash thì không có `hashchange`, nên nghe thêm `click` của link cùng trang).
- `product-set.js` phát `cart:refresh` và `cart:updated` (`detail.source` = `product-set`) khi giỏ có thể đã đổi mà không có câu trả lời nói rõ (422 nhiều món, quay lại trang). Notice mang `data-form-id` của form đã ghi vào nó, do JS đặt.

### Mọi thao tác quanh nút thêm và ô chọn
|Thao tác, tình huống|Kết quả|
|-|-|
|T1 Bấm đôi; bấm nút khác cùng form khi đang gửi|1 request; nút giữ focus (`aria-disabled`)|
|T2 Đổi ô chọn lúc đang gửi|Giỏ nhận lựa chọn lúc bấm; ô không khóa|
|T3 Đổi ô sau kết quả|Câu báo cũ mất|
|T4 Đổi tab, đóng hộp thoại lúc đang gửi|Vẫn thêm; thành công làm theo setting; lỗi hiện ở notice và còn trong form|
|T5 Bấm trước khi JS gắn; file JS hỏng; không có ngăn giỏ|Form gửi thường, tới trang giỏ|
|T6 Mạng chậm|"Adding…" ngay, nút bận tới khi xong|
|T7 Mất mạng, 429, 500|Câu lỗi chung; không tự gửi lại; bấm lại được|
|T8 422|Nguyên văn `description` nếu là chuỗi; gửi nhiều món: thêm câu D11, giỏ (ngăn, số trên biểu tượng) được làm mới, link tới giỏ|
|T9 Rời trang khi đang gửi rồi Back|Không câu lỗi, nút hết bận (J8)|
|T10 Back, Forward, tải lại|Giá khớp ô chọn được giữ (đồng bộ ở `pageshow`)|
|T11 Editor nạp lại, dời section, chọn `_outfit`|0 listener lặp; giữ hoặc mở đúng tab (J9). Chọn `_gallery-image`: không mở hộp thoại|
|T12 Tab: Ctrl + bấm, mũi tên, Home, End, Space|Như `collection-tabs`|

## 3. Fixture (gitignored)
`I1..I3` = `shopify://shop_images/hero-background_01..03.jpg` (ngang), `P` = `…/product-56-03-Long_dress_with_dots.jpg` (dọc).
`index.qa-home-h3-outfits.json`:
```
o1 a "Weekend" P [heeled-sandals, qa-ten-sizes, qa-price-range-rating, qa-one-image]
   b "Evening & <b>late</b>" I1 [qa-sold-out, qa-unit-price, qa-three-options]
   c "" I2 [qa-sold-out]
o2 image_side right; a "Only one" I1 [qa-stock-states, qa-over-250, qa-no-media, qa-one-image, qa-ten-sizes, heeled-sandals]
o3 z {} ; a "A very long outfit name that needs more room than a phone has" (không ảnh) [heeled-sandals]
   b "Two" I3 [qa-one-image] ; c "Three" I3 (không món)
```
`index.qa-home-h3-gallery.json`:
```
g1 (mặc định) I1 [] ; P [heeled-sandals] ; I2 [qa-one-image, qa-sold-out, qa-ten-sizes] ; P [6 món của o2]
g2 columns 3, square: I1 [qa-sold-out] ; không ảnh [qa-one-image, heeled-sandals] ; I3 [qa-over-250, qa-one-image]
g3 columns 5: 7 ảnh, đều []
```
`qa-ten-sizes` 20 biến thể (Chocolate/M hết); `qa-price-range-rating` S/M/L khác giá; `qa-stock-states` size S còn 3.

## 4. Task
**Ai:** CR = code-reviewer; FQ = design-fidelity-qa; FN = functional-qa; AA = a11y-auditor. URL: a, b `/?view=qa-home-h3-outfits`; c `/?view=qa-home-h3-gallery`. ≤ 2 AC mỗi lượt, trần 22; `QA_NO_POPUP=1`; `settle()` trước khi đo; route giả lập in số lần khớp (K3); giỏ dọn trước mỗi ca.
**R chung:** theme check 0 error; `validate_theme` sạch; `preset-dupes.cjs`, `stylesheet-comments.cjs` 0 dòng của file; 0 khai báo lặp `base.css`; bảng lý do setting (§0.2); §0.5 không P1; `naming.cjs check` FAIL=0; diff đúng "File".
**Bài học:** a, c L3 L6 C1 C2 C9 C10 C11 C13 A7 A8 H2 H3 K2; b J2 J5 J8 J9 A1 A4 A5 C5 C8 K1 K3.

### Task.01-02a `product-set` + `outfits`
**File:** `sections/outfits.liquid`, `blocks/_outfit.liquid`, `snippets/product-set.liquid`, `snippets/button.liquid` (chỉ `white-space` của `.button__label`, Biên bản 24-12), hai locale `en`, `docs/plans/home-h3.md`, `docs/tasks/home-h3.md`; fixture.
**Làm:** DOM §2, luật `:target`, ô chọn, câu nêu món hết hàng. Bộ không ảnh, không món: chỉ in trong editor. Tên trống: "Look {số}". Preset chỉ khai tiêu đề và hai `_outfit`. **Không làm:** JS, CSS trạng thái gửi.
**LƯU Ý**
1. Tên bộ `escape` trong block; section in lại nguyên văn, không `escape` lần hai.
2. Section không định kiểu `.b-outfit`: chọn bằng `[data-section-tab-panel]`.
3. Bộ mở bằng `:target`: `scroll-margin-top` theo header dính.
4. Giá xuống dòng được ở chữ 200 % (FIX-48); ô chọn `max-width: 100%`.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|HTML thô: `o1` 3 tab (`<b>` hiện thành chữ, tab 3 "Look 3"); `o2` 0 tab; `o3` 3 tab, không có `z`; ô chọn `qa-ten-sizes` 20 option, 1 `disabled`|curl|FQ|
|N2|`o1` b: câu nêu "QA Sold out", form có đúng `items[0]`, `items[1]`; c: nút `disabled`, chữ "Sold out"; `o2`: `qa-over-250` là link, không trong `items`|curl|FQ|
|N3|JS tắt: bấm tab 2 của `o1` thấy bộ b, bộ a ẩn, đầu bộ b không bị header che; ở a chọn cỡ rồi gửi: trang giỏ có đúng 4 biến thể đã chọn, mỗi món 1|Chromium, WebKit; 1440, 375|FN|
|N4|1440: hai cột bằng nhau (±1 px), `o2` ảnh bên phải; 375: ảnh trên; 320: trang không cuộn ngang|rect; ba trình duyệt|FQ|
|A1|axe 0 mọi mức (include `.s-outfits`) 375, 1440; tên ô chọn chứa tên sản phẩm; tab, ô chọn, nút cao ≥ 44 px; chữ 200 % ở 375 không cắt giá; tương phản chữ ≥ 4,5:1 mọi bảng màu của `settings_data.json`|axe, rect, công thức|AA|
|P1|Ảnh lớn `o1` a `eager` + `high`, `o2` `eager`, mọi ảnh khác `lazy`; tệp ảnh lớn 0,9–1,5 lần bề rộng cần sau khi cắt (1440, DPR 1); CLS lúc tải ≤ 0,01 (chặn font)|HTML thô, log mạng|FQ|
|R1|R chung; CSS `product-set` ≤ 2.400 B, `outfits` + `_outfit` ≤ 2.600 B min|lệnh, bảng|CR|

**Kết quả css-builder 12-24 (tự đo Chromium, CHƯA ai kiểm độc lập, CHƯA commit):** N3 phần hiển thị, N4, P1 CLS 0 đạt; axe 0 ở 375, 1440 (đo trước lần đổi padding ô chọn cuối, đo lại). CSS min: `product-set` 1.647 B, `outfits` + `_outfit` 2.509 B. Lead nới trần R1 của `outfits` + `_outfit` lên 2.600 B (giữ gạch chân đúng tab khi không JS, ~500 B ước lượng).
**Phải xử lý trước khi commit:**
1. Chữ 200 % ở 320: "Add 5 items to cart" bị cắt "…" vì `.button__label` `nowrap`; `snippets/button.liquid` là file dùng chung: cân nhắc nút chỉnh công khai, đối chiếu `docs/impact-map.md`.
2. Tab 2 dòng ở 375 không JS: dòng tab đầu nằm sau header sau cú nhảy `:target`.
3. Theme dev từng báo "Invalid request" (500) khi padding ô chọn là `min(var(--stf-space-12), 5%)`, về giá trị thường thì 200; chưa rõ nguyên nhân.
4. Giao diện để FQ xét: 1440 cột danh sách 520 px cạnh ảnh 831 px; món không ảnh là ô xám nhạt; ô chọn ở chữ 200 % cắt giá trị đang chọn (mở ra vẫn đủ).
**Chưa kiểm:** Firefox, WebKit, tương phản mọi bảng màu, P1 tệp ảnh, sản phẩm nháp trong bộ. Cuộn ngang ở chữ 200 % thuộc announcement bar, không thuộc section.
**Cho js-builder:** `connectTabs` không gỡ `aria-current`: gỡ khi nâng cấp và chặn điều hướng link tab; nút "Add" từng món chưa có markup lẫn CSS.

### Task.03-04 `product-set.js`, `section-tabs.js`
**File:** `assets/product-set.js`, `assets/section-tabs.js`, `sections/outfits.liquid` (thẻ script, notice), `blocks/_outfit.liquid`, `snippets/product-set.liquid` (CSS trạng thái), `locales/en.default.json`, `docs/tasks/home-h3.md`.
**Làm:** đủ T1–T12. **Không làm:** sửa file dùng chung (cần thì DỪNG); thêm vào giỏ ngoài `add()`.
**LƯU Ý**
1. Dựng FormData trước khi đổi trạng thái. "Add" một món: FormData mới chỉ có `items[0][…]`.
2. `leave` trả lời muộn: nút giữ bận, không ghi "Added". `stay`: ghi "Added" tại form.
3. Chọn nơi báo lúc GHI (A5).
4. `pagehide` khi đang gửi: không báo lỗi giả, không hủy request.
5. (lead, 2026-12-24, thử editor thật) Đổi id thiết lập `label` của `_outfit` thành `title` (cả khóa locale và fixture): sidebar chỉ hiện tên khối khi id là heading, title hoặc text; hiện mọi bộ đều ghi Outfit. Chưa phát hành nên không mất dữ liệu.
6. (lead, 2026-12-24) Chọn khối Outfit trong editor phải mở đúng tab của nó (T11, `shopify:block:select`): hiện chưa đổi tab vì chưa có JS.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|`o1` a: đổi 2 ô chọn, thêm tất cả: `/cart.js` đúng 4 biến thể, mỗi món 1; b: đúng 2 món; "Add" ở dòng 2 của a: chỉ món đó. Đổi ô `qa-price-range-rating`: dòng giá khớp option. Đổi tab: URL không đổi|ba trình duyệt; `/cart.js`|FN|
|N2|T1–T4 (trễ 2 s): mỗi ca đúng 1 POST `/cart/add.js`; T4 chạy cả thành công lẫn lỗi 500, lỗi thấy ở notice có tên bộ|`page.route`|FN|
|N3|T7 từng loại: có câu lỗi, 5 s sau 0 POST mới, bỏ chặn bấm lại thì thêm được. T8 thật: giỏ có sẵn 3 cái `qa-stock-states` S; `o2` chọn S, thêm tất cả: câu của Shopify + câu D11, số trên biểu tượng giỏ khớp `/cart.js`; "Add" riêng món đó: chỉ câu Shopify|`page.route`; `/cart.js`|FN|
|N4|Setting drawer, none, page, checkout, custom (đặt thuộc tính trên `cart-drawer`): đúng từng cái; ngăn giỏ có món mới, Esc trả focus về nút đã bấm. Section trên trang giỏ: danh sách giỏ tự có món mới|Chromium; khuôn `cart-after-add.cjs`|FN|
|N5|T5: chặn từng file `product-set.js`, `product-card.js`, `section-tabs.js`, `product-tabs.js`, và bấm trước khi JS gắn: vẫn mua được, đổi được bộ; 0 nút "Add" nhìn thấy mà bấm không chạy|`page.route`|FN|
|N6|T9, T10 (Back thật; `pageshow` `persisted` giả lập); T11 (thay `outerHTML` 3 lần: 1 bấm = 1 POST; bắn `shopify:block:select` trước và sau khi nối); mở với `#Outfit-…` của bộ b: b được chọn; link khác trong trang trỏ tới bộ b: mở b và cuộn tới. T9 thử cả hai thứ tự: request bị hủy TRƯỚC `pagehide` (Safari, Firefox) và còn treo lúc `pagehide` (Chromium): quay lại thì giỏ được làm mới, không câu lỗi giả|ba trình duyệt; T11 Chromium, thêm ca khác tên miền (K1)|FN|
|A1|T12 đúng ở Chromium, Firefox; Tab từ tab đang chọn vào panel đang hiện; axe 0 ở nghỉ, đang gửi, lỗi, xong; `role=status` nhận "Adding" rồi "Added" (none) hoặc câu lỗi; focus không về `body` ở T1–T4|axe, `MutationObserver`|AA|
|P1|CLS ≤ 0,01 lúc nâng cấp (trễ `section-tabs.js` 2 s) và khi đổi tab, tính cả `hadRecentInput`; không tính phần dưới section dời do bộ cao thấp khác nhau: ghi số. Trang không có section: 0 request hai file. Ghi byte gzip|375, 1440; `js-size.cjs`|FQ|
|R1|R chung; CSS trạng thái ≤ 1.200 B min (nâng 2026-12-25, xem Lịch sử); JS 0 truy vấn class, 0 `innerHTML`, 0 `style`; `catch` theo J2|đọc diff|CR|

### Task.01-02b `shoppable-gallery`
**File:** `sections/shoppable-gallery.liquid`, `blocks/_gallery-image.liquid`, hai locale `en`, `docs/tasks/home-h3.md`; `assets/product-set.js` chỉ khi N2 lộ lỗi; fixture.
**Làm:** `ul` lưới, mỗi `li` một ảnh: 0 món = ảnh; 1 = cả ảnh là link (tên = tên sản phẩm); ≥ 2 = nút "Shop N products" + `overlay-dialog` `drawer-end` chứa `product-set`. N đếm cả món hết hàng. Không ảnh: chỉ in trong editor. Thẻ script, notice như `outfits`. **Không làm:** JS mới.
**LƯU Ý**
1. Nhiều nút cùng chữ: thêm tên các món dạng `visually-hidden`.
2. Nút là viên riêng trên ảnh, có nền; ảnh không phải nút (A8).
3. Tắt JS ở trình duyệt cũ thì `command` không chạy: in `<noscript>` danh sách link sản phẩm.
4. Ảnh 1: đầu trang `eager` + `high`; trang sản phẩm (không đứng đầu) hoặc vị trí > 3 `lazy`; còn lại `eager`. Ảnh khác `lazy`.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|`g1`: ảnh 1 không nút, ảnh 2 là link `heeled-sandals`, rồi "Shop 3 products", "Shop 6 products"; hộp thoại đúng món, đúng thứ tự; `g2` 2 ảnh; số cột ở 1440: 4, 3, 5; ở 375: 2; 320 trang không cuộn ngang|curl, rect|FQ|
|N2|Hộp thoại 3 món: "Add" một món, thêm tất cả: giỏ đúng. Drawer: hộp thoại đóng rồi ngăn giỏ mở, Esc trả focus về nút "Shop 3 products"; none: hộp thoại còn, có "Added"; đóng lúc đang gửi rồi lỗi 500: notice thấy được, form còn câu lỗi|ba trình duyệt; `/cart.js`|FN|
|N3|JS tắt: mọi sản phẩm của `g1`, `g2` có link bấm được; chặn `product-set.js`: form trong hộp thoại gửi tới trang giỏ|Chromium, WebKit|FN|
|A1|axe 0 mọi mức (include `.s-shoppable-gallery`; và khi hộp thoại mở) 375, 1440; nút ≥ 44 px, chữ ≥ 4,5:1 trên nền nút; chữ 200 % ở 375 nút không tràn ảnh; Tab ở Firefox luôn thấy focus|axe, rect|AA|
|P1|`g1` ảnh 1 `eager` + `high`, `g2` ảnh 1 `eager`, còn lại `lazy`; 0 request ảnh món khi hộp thoại đóng; CLS lúc tải và mở, đóng hộp thoại ≤ 0,01; ghi số phần tử DOM của `g1`|HTML thô, log mạng|FQ|
|R1|R chung; CSS ≤ 1.500 B min; 0 `id` trùng trong hai section; 0 file JS mới|lệnh, bảng|CR|

### Task.06 perf chung (perf-auditor)
Lượt 1 dựng `index.qa-home-h3-{base,outfits3rd,gallery3rd,outfits1st,gallery1st}.json` (`base` = bản sao `index.json`; bản khác chèn `o1` hoặc `g1` ở vị trí ghi), chạy thử. Lượt 2: `lighthouse-interleave.cjs`, `BLOCK=theme`, 3 vòng × 3 lượt, mobile và desktop.
- **P1** `outfits3rd`, `gallery3rd`: LCP ≤ `base` + 0,15 s, Perf ≥ 91, CLS ≤ 0,01, Accessibility 100.
- **P2** `outfits1st`, `gallery1st`: ghi phần tử LCP, LCP; > 2,5 s ghi nợ refactor.

CHỜ NGƯỜI (07): NVDA/VoiceOver, iPhone, editor thật.

## 5. Câu hỏi mở (lead; mặc định)
1. Nút "Add" từng món ở cả hai section (D3)? Có, vì N5.
2. Notice là chữ thấy được (D6)? Có.
3. Trần 6 bộ, 12 ảnh (D9)? Có.
4. Shopify thêm dở: đã xử lý ở D11.
5. b P1: đổi tab làm phần dưới section dời vì bộ cao thấp khác nhau: chấp nhận như Grid của `collection-tabs`, chỉ ghi số.
6. T6 tính trong b N2 (trễ 2 s): "Adding" hiện trong 100 ms, nút bận tới khi xong.

## Lịch sử
- **2026-12-25, js-builder xong phần JS và markup của Task.03-04** (chưa kiểm độc lập, chưa có CSS). Khác D3: bộ chỉ có 1 món gửi được không in nút "Add" riêng (trùng việc với "Add to cart"). `data-section-tab-panel` thay hẳn `data-outfit-panel`: `tools/qa/outfits-nojs.cjs` cần đổi theo.
- **2026-12-25, lead chốt trước Task.03-04** (chi tiết kỹ thuật, quyền 25-12). (a) `outfit-tabs.js` → `assets/section-tabs.js`, phần tử `section-tabs`, để `press-quotes` (H4a) dùng lại; thay tên ở D10, §2, Task.03-04 (File, N5, P1). Được: một file cho hai section. Mất: đổi vài móc đã có ở T01-02a. Móc chung: `data-tabs-src` (URL của `product-tabs.js`), `data-section-tabs` (hàng tab), `data-section-tab-panel` (bộ); section vẫn đọc `data-outfit-label`. File không biết gì về sản phẩm hay giỏ. (b) Nền: `dev` e055465f (T01-02a đã merge). (c) Chia lượt: js-builder làm JS, markup nút "Add", notice, đổi `label` → `title`; css-builder làm kiểu nút "Add", notice, trạng thái.
- **2026-12-25, FN lượt 1:** N1 ĐẠT (Chromium 375, WebKit 375 và 1440, Firefox 1440), N2 ĐẠT (Chromium 375, WebKit 1440); script `tools/qa/outfits-cart.cjs`. Cách hiểu T4 (lead quyết): lỗi phải NHÌN THẤY mà không cuộn khi khách còn ở hàng tab. Notice cuối section cách tab 1.198 px (375) và 924 px (1440), nên chuyển `[data-product-set-notice]` lên ngay dưới hàng tab, trước `__panels`; thay chữ "cuối section" ở D6, §2. Được: thấy ngay. Mất: khi có lỗi (hiếm), bộ bị đẩy xuống bằng chiều cao câu báo. CR: 0 P0/P1; sửa P2 1 đến 3.
- **2026-12-25, FN lượt 2:** N3 ĐẠT (Chromium 375, WebKit 1440, gồm 422 thật); N4 ĐẠT Chromium 1440 và trang giỏ; WebKit bấm chuột rồi Esc thì focus ở `main`: lỗi có sẵn của `cart-drawer.js` (thẻ sản phẩm cũng vậy, backlog), xử lý ở bước rà bốn trang. Script `tools/qa/outfits-errors.cjs`, fixture `templates/cart.qa-home-h3.json`. **F1, lead quyết:** kết quả phải thấy được mà không cuộn với MỌI nút của form (trước đó 5/9 nút ở 375, 2/9 ở 1440 không thấy, xa tới 888 px). Cách: `[data-set-status]` khi có lỗi hoặc thành công thì `position: sticky` ở đáy màn hình, nền đặc. Loại: một vùng báo mỗi dòng (nhiều vùng live, đẩy bố cục). Được: không thêm markup, JS; dùng được trong hộp thoại của `shoppable-gallery`. Mất: che khoảng 50 đến 90 px đáy màn hình tới khi khách đổi ô chọn hoặc thêm lại; control phải có `scroll-margin` để focus không bị che (2.4.11).
- **2026-12-25, vòng sửa 2 (tự đo, chờ kiểm lại):** câu báo thấy trọn ở 11/11 nút (Chromium 375, 1440, 375 chữ 200 %, WebKit 375); Tab, Shift+Tab: 0 phần tử bị che. Khi có câu báo, nội dung dưới form dời bằng câu báo cộng lề 8 px (375: 86 px), lead chấp nhận. `product-set` 3.938 B min, trần nâng lên 3.950 B. `product-set.js` 1.839 B gzip.
- **2026-12-25, FN lượt 3:** N5 ĐẠT (Chromium 375, WebKit 1440); N6 ĐẠT ba trình duyệt trừ một ca: link tới bộ b bấm lần hai không mở (lead từng ghi "chấp nhận", đổi thành SỬA: nút "shop the look" ở đầu trang là cách dùng thường gặp). BFCache thật không có trong Playwright: N6a chỉ chứng minh trang tải lại, trang giữ nguyên mới có bằng chứng giả lập → CHỜ NGƯỜI. Script `tools/qa/outfits-resilience.cjs`.
- **2026-12-25, Task.01-02b, phần Liquid xong.** Lead duyệt: tên các món nằm trong `aria-label` của nút ("Shop 3 products: A, B, C") vì `button` escape nhãn; câu báo không kèm tên bộ vì ảnh không có tên; notice giữa tiêu đề và lưới, bám dưới header khi có chữ; từ 48em tới mốc desktop tối đa 4 cột như `collection-tabs` (5 cột ở 768 px chỉ còn 144 px mỗi ảnh). DOM `g1` 209, `g2` 49, `g3` 19 phần tử.
- **2026-12-25, vòng sửa 3 và 4, QUA CỔNG:** link tới một bộ mở đúng ở mọi lần bấm (ba trình duyệt; `section-tabs.js` 1.057 B gzip). Trên trang sản phẩm câu báo nằm ngay trên thanh mua (trước 0/5 điểm thấy được, sau 5/5, 375 và 1440 Chromium); mặc định là `env(safe-area-inset-bottom)` thay cho `0` (lead duyệt). Hộp câu báo lúc ẩn 18×18 → 1×1 px. `product-set` 3.992 B min. Theme check 0 error, `validate_theme` 7/7, `naming.cjs` FAIL=0. Còn lỗi ngoài task: chữ 200 % ở 375 thanh mua cao khoảng 230 px trong khi biến chỉ 161 px nên vẫn che câu báo (FIX-56, sửa ở `sticky-buy.liquid`).
  **Nợ:** theme editor (E27), BFCache thật, NVDA/VoiceOver, iPhone, focus sau Esc ở WebKit (`cart-drawer.js`, lỗi có sẵn), câu báo trên thanh mua ở WebKit và Firefox.
- **2026-12-25, AA:** A1a–A1e, P1 ĐẠT (`tools/qa/outfits-a11y.cjs`, 11 đối chứng). CLS nâng cấp 0, đổi tab 0 trong section. P2 lead chấp nhận: đổi tab lúc đang gửi rồi quay lại thì câu lỗi có ở cả notice và form; chờ nghe thử bằng NVDA/VoiceOver mới sửa. Ghi nhận: notice hiện làm phần dưới dời 0,029 (1440), 0,043 (375).
- **2026-12-25, CR vòng 2, 3:** R1, R2, R4 ĐẠT; R3 1 P1: trên trang sản phẩm thanh mua dính che câu báo bám đáy. Lead quyết: `inset-block-end: var(--stf-sticky-buy-space, 0)` (biến đã khai ở `:root` của trang có thanh). Loại: nút chỉnh riêng đặt từ `sticky-buy.liquid` (sửa thêm file dùng chung). Mất: ngoại lệ §5.1 luật 3 (đọc biến do file khác khai), và câu báo nổi cao hơn đáy khoảng 81 px cả khi thanh đang ẩn; đợt refactor chuyển biến này thành biến toàn cục (backlog). Cùng lượt: bỏ đệm, viền của câu báo lúc ẩn; trần `product-set` 4.000 B.
- **2026-12-25, trần CSS sau lần đo đầu (lead chốt, báo người dùng cùng lượt; đo lại ở Task.06):** trạng thái 1.200 B, `product-set` 3.800 B, `outfits` + `_outfit` 2.800 B (đo 1.173 / 3.699 / 2.740). Được: phân biệt nút đang gửi với nút khóa, forced-colors, notice có khung, không xê dịch. Mất: khoảng 0,4 KB gzip ở mọi trang. Chấp nhận: bấm lại khi còn câu kết quả thì phần dưới co rồi phình 26–50 px (theo thao tác của khách); điện thoại mỗi dòng cao thêm khoảng 50 px vì ô chọn cần đủ tên cỡ; bộ chỉ có 1 món gửi được không in nút "Add" riêng.
- 2026-12-24 19:40, **T01-02a qua cổng GT.** F1, F2, F3 ĐẠT (đo lại WebKit 360/375/390/768; lead đọc diff). A1 ĐẠT: axe 0 ở 375, 1440 × 5 trạng thái; ô chọn, tab, nút 44 px; chữ 200 % ở 375, 320: 0 giá, 0 nhãn nút bị cắt. Lead đo lại sau sửa: CLS 0 ở 1440, 375, 320; cột 665/665; 0 cuộn ngang; ảnh lớn `o1` eager + high, `o2` eager, còn lại lazy. **Lead chốt cách hiểu 1.4.11:** ô chọn chỉ cần nhận ra được (nền ô 3,07 ở scheme-3; viền so với nền trong ô 3,82 ở scheme-4); viền so với nền trang 1,25 và 2,99 là nợ token FR-MC-1. Ô chọn cắt tên dài ở chữ 200 %: P2, không vi phạm 1.4.4 (mở danh sách ra đủ chữ), chấp nhận. Nợ: Firefox tắt JS (Playwright crash), `sizes` với ảnh ngang (store chưa có), NVDA/VO, iPhone, editor. Firefox Shift+Tab: header che một phần ô chọn (20/44 px), lỗi của header, ghi backlog.
- 2026-12-24 19:00, lead chốt ngưỡng ô chọn **19em** (quyền 24-12). Đo WebKit, chữ `select` 16 px: ở 17em, 375 và 390 cắt tên cỡ dài ("…Sequin / X…"), 360 đã xuống dòng; ở 19em cả 360, 375, 390, 768 hiện đủ. Được: khách luôn thấy cỡ đang chọn. Mất: danh sách dài hơn ở điện thoại và ở 768. Sửa lượt này, AC: **F1** `sizes` = bề rộng ảnh sau khi cắt `cover` (cao 100 px × tỉ lệ, ít nhất 80), nguồn tới 480; **F2** khối `@container` nằm trong `@supports selector(:has(*))`, ngưỡng 19em, chú thích khớp; **F3** `product-set` ≤ 2.400 B min, theme check 0 error, 0 đoạn diff khác.
- 2026-12-24, CR lượt 1 (0 P0, 0 P1, 9 P2): sửa nút "Sold out" sai ở bộ trộn hết hàng + link, ngưỡng ảnh 0,9 (ảnh vuông), thực thể tiền tệ trong option; fixture thêm `o4` một bộ [qa-sold-out, qa-over-250]: không nút, có link. Chấp nhận: không JS thì `aria-current` vẫn ở tab 1 khi mở bộ khác (CSS không đổi được ARIA; có JS thì đúng); selector hai class của nút submit; `button.liquid` có hai kiểu tên biến tới đợt refactor.
- 2026-12-24 18:50, FN: **N3 ĐẠT** Chromium, WebKit × 1440, 375 (bộ b cách đáy header 120 px; giỏ đúng 4 biến thể); **N4 ĐẠT** Firefox, WebKit (1440 cột 672/672, 320 không cuộn ngang; 0 ô chọn đè giá, ảnh ở 4 bề rộng). Mục 2 "Phải xử lý" (tab 2 dòng bị header che) không còn tái hiện: dòng đầu y = 68, header 56. CHƯA KIỂM: Firefox tắt JS (Playwright crash). **P2 mới (giả lập, chờ iPhone thật):** iOS ép chữ `select` 16 px nên ở 375 tên cỡ dài mất "XXS"; FN đề xuất ngưỡng `19em`. **Lead phải quyết ngưỡng:** CR đề xuất giữ `17em`, FN đề xuất nâng `19em` (768 cũng đổi bố cục); hai agent dựa trên hai điều kiện khác nhau, đo 360, 375, 390, 768 với chữ `select` 16 px rồi chọn. Script: `tools/qa/outfits-nojs.cjs`; `n4.cjs`, `ios.cjs`, `ios-375.png` ở `tools/qa/.state/resume-20261224/h3c/`. Đề xuất bài học (chưa xét): ngưỡng `@container` theo `em` không tính chữ 16 px của `select`.
- 2026-12-24 18:40, CR rà CSS ô chọn (R1a, R1b, R1c, R1e ĐẠT; `product-set` 2.192 B, `outfits` + `_outfit` 2.510 B; `validate_theme` sạch). CHƯA SỬA: **P1** `product-set.liquid:126` `sizes: '80px'` thiếu phần bị `cover` cắt (C11): tính `aspect_ratio × 100`, `at_least: 80`, `image_url: width: 480`, `widths` thêm 320, 480 (liquid-builder). **P2** dòng 326–336: `@container` có mà `:has` không (Firefox 110–120) thì ô chọn đè ảnh: bọc khối trong `@supports selector(:has(*))` như `product-form.liquid:213` (css-builder). **P2** ngưỡng `17em`: ước tính máy 360 đã xuống dòng ở chữ 100 %, 375 thì chưa; CR đề xuất giữ, ghi vào comment, đo thêm 360. C2: thêm vào impact-map `button.liquid` (`--stf-sn-button-label-wrap`) và `product-set.liquid`; glossary thêm `was`, `out`. Task c: `li` có `container-type: inline-size` nên khung chứa trong hộp thoại phải có bề rộng xác định. Đề xuất bài học (lead chưa xét): luật `:has` và lề âm phụ thuộc nhau phải bọc chung `@supports`.
- 2026-12-24: bản đầu; lead duyệt, thêm D11 sau khi thử thật, câu hỏi 1–3: Có.
- **2026-12-25 tối, gallery (Shopify nhận lại file, đã lên trang thật):** CR 0 P0/P1, 2 P2: link ảnh một món thiếu scroll-margin (ĐÃ SỬA, CSS 2.043/2.050 B), khung câu báo lặp với outfits (backlog). S5 XONG: trong hộp thoại, câu báo và scroll-margin bỏ khoảng 161 px của thanh mua (biến --stf-local-sn-product-set-bottom). Lead chốt: giữ 16 px đệm của overlay-dialog dưới câu báo; trần CSS product-set 4.000 → 4.200 B (đo 4.173). Ca cho AA: 375, chữ 200 %, câu báo 422 dài ở notice, Shift+Tab từ Shop 3 products về ảnh 2. Còn: FQ N1, P1; FN N2, N3; AA A1; validate_theme product-set.
- **2026-12-25 tối, gallery FN:** N2 ĐẠT (Chromium 1440, 375; Firefox, WebKit 1440), N3 ĐẠT (Chromium, WebKit 1440; script tools/qa/gallery-cart.cjs). Lead chốt cách hiểu N3: mọi sản phẩm KHÁCH THẤY; khối chưa có ảnh bị ẩn ngoài editor là chủ ý. validate_theme sạch (product-set, section, block, hai locale). Đang chạy: AA A1. Còn: FQ N1, P1.
- **2026-12-25 tối, gallery A1 vòng 1:** a, b, c, d, f ĐẠT; e KHÔNG ĐẠT (P0): Firefox 375, chữ 200 %, câu lỗi 125 ký tự cao 422 px che trọn link đang focus. Lead quyết: tăng `scroll-margin-block-start` của link và nút ảnh lên 14,5rem (token), không giới hạn chiều cao câu báo vì sẽ giấu nội dung lỗi; trần CSS 2.050 → 2.120 B. Vế lố đáy của `notice-shown` không tính (ngoài A1). Nợ P2: 320 + chữ 200 %, chữ trên nút gãy giữa từ. CHỜ: link ở WebKit, NVDA/VO.
- **2026-12-25 tối, gallery A1 vòng 2 ĐẠT:** scroll-margin 14,5rem; Firefox 375 chữ 200 % 0 FAIL (tệ nhất 33 %, trước 0 %), Chromium 100 %, Firefox 1440 56 %. Lead chấp nhận 33 % (WCAG 2.4.11 AA: không bị che trọn; hai ca do mép dưới màn hình). CSS 2.073/2.120 B.
- **2026-12-25 tối, gallery N1, P1 ĐẠT** (Chromium 1440, 375, 320; CLS lúc tải ≤ 0,0058 cache tắt, mở và đóng hộp thoại 0; 0 request ảnh món khi đóng; DOM g1 209). Lead chốt cách hiểu P1: ảnh 1 của section ở vị trí ≤ 3 là eager (LƯU Ý 4), nên g3 eager là đúng. MỌI AC của T01-02b ĐẠT: CHỜ COMMIT (hoãn tới 21:40 theo lời người dùng). Đề xuất bài học: đo CLS lúc tải phải tắt cache.
- **2026-12-25 21:45, T01-02b ĐÃ COMMIT 6e41f206** (feat/PRD-25-home-h3-t01-02b-shoppable-gallery). validate_theme bản cuối _gallery-image: SUCCESS (trả nợ Unverified trong commit). Nợ: focus link ở WebKit, NVDA/VO, theme editor, Lighthouse (Task.06). Tài liệu ở nhánh C2.
