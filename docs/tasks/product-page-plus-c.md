# product-page-plus-c: hỗ trợ mua (PRD-19c)
Nguồn: `docs/plans/product-page-plus.md`, khung video `d1`, `c1`, `c2`, `m2`. Task-planner, 2026-12-22. ĐÃ DUYỆT G2a 2026-12-22.

## 0. Tóm tắt
**Đường:** đầy đủ; trượt 12.2 (1) có JS, (2) sửa `variant-options`, (3) > 5 setting, (5) dữ liệu biến thể.
**Rủi ro perf:** (a) LCP: không đụng ảnh · (b) JS lúc tải: CÓ, `product-share.js` khi có block Share; form contact có thể kéo script captcha của Shopify · (c) xê dịch: CÓ, vùng mua 3 hàng ↔ 1 hàng, dòng pickup hiện/mất · (d) dùng rộng: CÓ, `variant-options`, CSS vào bundle mọi trang → có perf-auditor.

| Task (≤ 1 ngày; chưa hiệu chỉnh) | Agent | Nhánh `feat/prd-19c-product-support-…` |
|---|---|---|
| B0 dữ liệu, mốc, thử form | lead, functional-qa, người dùng | không |
| T01a size hết hàng, Notify me | liquid-builder | `t01a-notify-frame`, từ `dev` |
| T01b vùng kéo thả, 4 block | liquid-builder | `t01b-blocks-frame` |
| T02 style | css-builder | `t02-content-style` |
| T03 Share, vùng pickup | js-builder | `t03-behavior` |
| T06, T07 | perf-auditor, a11y-auditor | chỉ khi đổi file |

N/A: T04 (trạng thái gửi form ở T01a, sao chép link ở T03), T05 (chỉ có `en`; khóa thêm ngay ở T01a, T01b). C2: doc-writer. Fixture (F0 ở B0, Foff sau T01a, F và Fgrid sau T01b), README của `tools/qa`: lead.

| Vế AC block | AC task |
|---|---|
| 19c size hết hàng → Notify me thay Add to cart | T01a-N1, N2, T02-N1 |
| 19c gửi form báo thành công/lỗi | T01a-N3, N4, A1, N5 |
| 19c Share | T03-N1, A1 |
| 19c pickup theo dữ liệu thật của biến thể | T01b-N2, T03-N2, N3 |
| 19c ưu đãi, mục đóng/mở kéo thả được | T01b-N1, N3, T02-N2, T07-A3 |
| 19-P Perf, A11y; CLS | T06-P1; T02-P1, T06-P1 |
| 19-A axe; 320px; không chỉ màu | T07-A1; T02-A2; T02-A1 |

## 1. Quy ước
- **CẤM ĐỤNG:** mục 1 của `product-page-plus-a.md`, thêm `templates/product.json`, `sections/quick-view.liquid`, `snippets/product-form.liquid`, `assets/product-form.js`, `assets/main-product-loader.js`, `newsletter-form`, `footer-accordion.js`.
- **QN** = sản phẩm mới `qa-support` (B0). **F** = `?view=qa-support`: 3 static block mặc định, rồi Share, Pickup, Perks, 5 mục đóng/mở (mục 1 mở sẵn, mục 5 không nội dung). **Fgrid** = như F, `media_layout: grid`. **F0** = `?view=qa-support-none`: mặc định, 0 block kéo thả. **Foff** = F0 + `show_notify` tắt.
- **M** = `tools/qa/prd19c-support.cjs <ca>` (B0 viết, dùng `preview.cjs`, thoát 0/1/2). M KHÔNG gửi POST `/contact`.
- **Đo:** trong `.main-product__info`, sau `settle()`. Không tính header, popup, footer, gợi ý, log của script Shopify.
- **Bằng chứng, Bộ R, Storefront:** như mục 1 của `product-page-plus-b.md`.

### B0 (không đụng file theme có commit)
1. **Dữ liệu** (thêm vào `qa-products.mjs`, tag `qa-test`): QN, option Color × Size, mỗi biến thể có SKU: Black/S 10 · Black/M 0 DENY · Black/L KHÔNG tạo · Red/S 0 DENY · Red/M 10 · Red/L 0 DENY. `templateSuffix` = `qa-support`.
   Lý do: `main-product.js` gọi `product.url?section_id=…` không kèm `view`, nên sau khi đổi biến thể máy chủ trả block của template MẶC ĐỊNH, không phải của fixture. Suffix không tác dụng trên theme dev thì M dùng `page.route` thêm `view=qa-support` vào request đó.
2. **Thử form** (chưa chắc, tài liệu không nói rõ): lead tạo `sections/qa-contact.liquid` (gitignored) có 2 form `contact`, một form có `return_to: variant.url`, một form không. Người dùng gửi mỗi form một lần từ `…?variant=<Red/S>`, rồi một lần với email `a@b`; ghi URL cuối (còn `variant`? `contact_posted=true`? phần `#`?), `form.posted_successfully?`, `form.errors`. **Mặc định khi chưa thử được:** có `return_to: variant.url`, trạng thái thành công xem bằng `?contact_posted=true`.
   Đã biết: POST `/contact` bằng máy trên store dev trả 403 challenge (PRD-12b). Gửi thật = CHỜ NGƯỜI; KHÔNG tìm cách vượt captcha.
3. **Pickup:** lead in `store_availabilities` của QN trong section thử trên. Rỗng hoặc không điểm nào `pick_up_enabled` thì xem câu hỏi 1.
4. functional-qa **lượt 1** viết M; sửa `main-product-variant-change.cjs`, `main-product-variant-stress.cjs` để không chọn ô có class `--sold-out` (nay các ô đó bấm được). **Lượt 2** lưu mốc trên `dev`: `M base` = HTML vùng `info`, `picker`, `buy` và danh sách phần tử con của `.main-product__info`, template mặc định (riêng QN: F0, vì suffix), của QN (Black/S, Red/S), `qa-stock-states`, `qa-sold-out`, `strappy-back-midi-dress`; HTML quick view của 5 sản phẩm QV (đợt b).

**Xong khi:** `base` hai lần 0 khác; mỗi ca mới FAIL đúng lý do trên `dev` (U2); kết quả mục 2, 3 ghi vào Lịch sử.

## 2. Chi tiết
### Task.01a: size hết hàng chọn được, Notify me (không CSS)
- **File:** `snippets/variant-options.liquid`, `blocks/_product-buy-buttons.liquid`, `snippets/notify-form.liquid` (mới), `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/product-page-plus.md`, `docs/tasks/product-page-plus-c.md`.
- **Làm:** (1) `variant-options`, chỉ khi `variant: 'pdp'`: ô `disabled` khi `value.available` = false VÀ `value.variant` rỗng; còn lại chọn được. Class `--sold-out` và chữ "(Sold out)" giữ nguyên theo `value.available`. (2) `_product-buy-buttons`: setting `show_notify` (mặc định bật); bật, biến thể tồn tại và hết hàng → in `notify-form` THAY lời gọi `product-form` trong cùng `[data-product-region="buy"]`; mọi ca khác như cũ. (3) `notify-form` (`product`, `variant`, `form_id`): `<details>`, `<summary>` "Notify me", bên trong là câu dẫn "Leave your email and our team will contact you when this item is back.", nhãn và ô email (`required`, `autocomplete="email"`, điền sẵn `customer.email`), nút "Send". (4) Trường ẩn `contact[…]`: Product, Variant (bỏ khi chỉ có biến thể mặc định), SKU (bỏ khi rỗng), URL đầy đủ của biến thể. (5) Thành công: `details` mở, thông báo thay form. Lỗi: `details` mở, giữ email đã gõ, `aria-invalid`, `aria-describedby` tới câu lỗi.
- **LƯU Ý:** (1) `value.available` xét từ trên xuống (Color = còn hàng ở BẤT KỲ size nào), `value.variant` xét với các option đang chọn (tài liệu `product_option_value`). Chỉ dựa vào `value.variant` sẽ khóa màu còn hàng ở size khác. Không lặp `product.variants` (trần 250). (2) Vùng live không đọc nội dung có sẵn lúc tải trang, và trình duyệt bỏ qua `autofocus` khi URL có `#đích`: đặt đúng id của `#` lên phần tử nhận focus (thông báo thành công `tabindex="-1"`; khi lỗi, form `tabindex="-1"` có `aria-describedby` tới câu lỗi). Chốt cách theo URL đo ở B0.2. (3) Footer và popup dùng form `customer`: gửi chúng không được làm Notify me mở, và ngược lại. (4) Đổi biến thể khi đang gõ thì mất email: chấp nhận.
- **Thiếu dữ liệu:** không có biến thể (tổ hợp không tồn tại) → nút Sold out như cũ, không form.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T01a-N1 | M `select`, QN, F0, 1440: ở Black/S, ô M bấm được, có gạch và "(Sold out)"; ô L `disabled`; ô Red bấm được. Bấm M: URL `variant=<Black/M>`, 0 lần tải trang, focus ở ô M. `qa-three-options` và sản phẩm 260 biến thể: mọi ô `disabled` đúng với quy tắc ở "Làm (1)" so `/products/<h>.js` | functional-qa |
| T01a-N2 | M `notify`, F0: Black/M, Red/S và `qa-sold-out` có đúng 1 nút Notify me, 0 ô số lượng, 0 Add to cart, 0 nút ví; Black/S ngược lại; Black/L (mở bằng `option_values`) chỉ có nút Sold out. Foff ở Red/S: 0 Notify me, HTML vùng `buy` bằng mốc | functional-qa |
| T01a-N3 | M `posted`, F0, Red/S: `?contact_posted=true` → `details` mở, 1 thông báo thành công, 0 form; form footer và popup không ở trạng thái thành công. `?customer_posted=true` → `details` đóng, có form | functional-qa |
| T01a-N4 | Đọc code nhánh lỗi: email giữ lại và escape một lần; câu lỗi gắn `aria-describedby`; trường ẩn đủ 4 thông tin, bỏ đúng ca "Làm (4)"; `form 'contact'` không nằm trong form khác | code-reviewer |
| T01a-N5 | Trên F, sau T02: gửi thật 2 lần, (i) mở thẳng `?variant=<Red/S>`, (ii) mở Black/S rồi bấm M mới gửi. Trang quay về đúng biến thể, thấy thông báo; email cửa hàng nhận có tên, biến thể, SKU, URL | người dùng |
| T01a-N6 | M `base compare`: `info`, `buy` của biến thể CÒN hàng 0 khác; `picker` chỉ khác thuộc tính `disabled`; quick view 5 sản phẩm QV 0 khác (bỏ qua khoảng trắng) | functional-qa |
| T01a-A1 | F0, Red/S, `?contact_posted=true#<id đích>`, 375: `document.activeElement` là thông báo, có tên đọc được. Nhánh lỗi (chèn DOM đúng markup đã render): focus ở phần tử có mô tả là câu lỗi (3.3.1, 4.1.3) | a11y-auditor |
| T01a-R1 | Bộ R; `show_notify` đúng kế hoạch §4, nhãn và `info` nói rõ email tới CỬA HÀNG, không tự báo khách; không chuỗi nào hứa tự động báo | code-reviewer |

**Bàn giao:** `.notify-form` (`details`), `__toggle`, `__intro`, `__label`, `__input`, `__error`, `__success`, `__submit`.

### Task.01b: vùng kéo thả và 4 block (không CSS)
- **File:** `sections/main-product.liquid`, `blocks/_product-share.liquid`, `blocks/_product-pickup.liquid`, `blocks/_product-perks.liquid`, `blocks/_product-accordion.liquid` (4 file mới), hai file locale.
- **Làm:** (1) Section: `{% content_for 'blocks', closest.product: product %}` ngay sau `buy-buttons`, KHÔNG thẻ bọc; schema `"blocks"` liệt kê đúng 4 loại; không thêm vào `presets` của section. (2) Share: thẻ `<product-share data-share-url="{{ request.origin }}{{ variant.url }}" data-share-title>`, nút icon `share` + "Share", chỗ thông báo `role="status"` nhìn thấy được, mang sẵn câu thành công và câu lỗi trong `data-*`; script `type="module"`. (3) Pickup: thẻ gốc luôn in `data-product-region="pickup"`; bên trong là 0 hoặc 1 dòng theo bảng. (4) Perks: 4 cặp setting `icon_N` (select ~12 icon có sẵn trong `assets/`, tên dễ hiểu) + `text_N`; ô 1, 2 có `default` theo video, ô 3, 4 rỗng; `<ul>`. (5) Accordion: `heading`, `content` (`richtext`), `open_by_default`; `<summary>` chứa `<h2>`.

| Điểm nhận có `pick_up_enabled` | Dòng chữ | Icon |
|---|---|---|
| 0 điểm, hoặc không có biến thể | không in gì, thẻ gốc rỗng | không |
| ≥ 1 điểm có hàng | "Pickup available at <điểm đầu có hàng>. <pick_up_time>"; còn n điểm KHÁC có hàng thì thêm "and n more locations" (số nhiều) | `pickup-available` |
| Không điểm nào có hàng, chỉ 1 điểm | "Pickup currently unavailable at <tên>" | `pickup-unavailable` |
| Không điểm nào có hàng, n ≥ 2 điểm | "Pickup currently unavailable at n locations" | `pickup-unavailable` |

- **LƯU Ý:** (1) `store_availabilities` gồm cả điểm chỉ bán tại chỗ: lọc `pick_up_enabled` trước; `pick_up_time` có giá trị cả khi hết hàng, kiểm `available` trước khi in (tài liệu Shopify). (2) Theme block không có `max_blocks`: merchant thêm được 2 block cùng loại, nên id theo `block.id` và T03 phải thay mọi vùng pickup. (3) Tên điểm, chữ merchant: filter `t` tự escape, không escape lần hai.
- **Thiếu dữ liệu:** ô Perks không có chữ → bỏ ô; 0 ô → không in khung · Accordion thiếu tiêu đề hoặc nội dung rỗng (metafield trống, chỉ có thẻ rỗng sau `strip_html`) → không in · Share không có biến thể → dùng `product.url`.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T01b-N1 | M `blocks`, F, QN: đúng thứ tự sau nút mua là Share, Pickup, Perks (2 ô), 4 mục (mục 5 không in); chỉ mục 1 mở; 0 id trùng | functional-qa |
| T01b-N2 | Đọc code Pickup: đủ 4 ca của bảng; điểm không bật pickup không bao giờ được nêu tên; số n đếm đúng điểm KHÁC | code-reviewer |
| T01b-N3 | M `base compare` (0 block kéo thả): danh sách phần tử con của `.main-product__info` bằng mốc; `info`, `buy` (còn hàng) 0 khác | functional-qa |
| T01b-P1 | Đọc code: 0 `<script>` khi không có block Share; 0 ảnh bitmap; Perks ≤ 25 phần tử, mỗi mục ≤ 8 phần tử không tính nội dung merchant | code-reviewer |
| T01b-A1 | Cây trợ năng, F, QN: mỗi `summary` có tên = tiêu đề và trạng thái mở/đóng, đổi bằng Enter và Space (2.1.1, 4.1.2); heading không nhảy cấp từ `h1` (1.3.1); icon không được đọc | a11y-auditor |
| T01b-R1 | Bộ R; mọi setting mới có dòng lý do ở mục 3.4; mỗi block đứng riêng, thêm bằng giá trị mặc định là hiện đúng; theme dev nhận file, trang trả 200 | code-reviewer |

**Bàn giao:** `product-share`, `.product-share__button`, `[data-share-status]` (`data-copied`, `data-failed`); `.product-pickup`; `.product-perks__item`; `.product-accordion__summary`, `__content`.

### Task.02: style
- **File** (chỉ stylesheet, CSS notes): `variant-options`, `notify-form`, 4 block của T01b, `sections/main-product.liquid`.
- **Làm:** Notify me viền đen, hết bề rộng cột, cao bằng nút Add to cart; Share icon + chữ hoa gạch chân; Pickup icon + chữ; Perks khung nền nhạt, 2 cột ở mọi bề rộng; mục đóng/mở chữ hoa, đường kẻ dưới, dấu + khi đóng, − khi mở.
- **LƯU Ý:** (1) Ô hết hàng nay KHÔNG còn `disabled` nên hết được miễn tương phản: chữ, viền phải đạt như ô thường; `cursor: not-allowed` chỉ giữ cho ô `disabled`. Chỉ thêm luật dưới `--pdp`. (2) Pickup rỗng không được chừa khoảng trống: khoảng cách đặt trên phần tử con. (3) Fgrid: cột thông tin dính theo MÉP DƯỚI; mở một mục khi đang cuộn giữa cột có thể đẩy tiêu đề vừa bấm lên khỏi màn hình (chưa chắc, T02-N3 đo). Trượt thì báo lead, không tự bỏ kiểu dính (AC-19a). (4) Ẩn Share khi `@media (scripting: none)`.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T02-N1 | M `layout`, F, Red/S, 375/1440: Notify me rộng bằng cột ±1px, cao bằng Add to cart của Black/S ±1px; mở ra: ô email và nút Send nằm ngay dưới, 0 giao nhau. So `d1`, `c2`: 0 lệch P0/P1 | design-fidelity-qa |
| T02-N2 | F, QN, 375/768/1440, so `c1`, `m2`: Share có gạch chân; Perks 2 cột bằng nhau ±1px; dấu + / − sát mép phải cột ±1px; giữa hai mục có đúng 1 đường kẻ; pickup rỗng: khoảng cách Share → Perks bằng khi không có block Pickup ±1px. 0 lệch P0/P1 | design-fidelity-qa |
| T02-N3 | Fgrid, 1440×900, đóng cả 4 mục, cuộn để mục 2 ở giữa màn hình, bấm mở mục 2 rồi mục 3; làm lại với Notify me ở Red/S: tiêu đề vừa bấm còn nằm trọn dưới header và trong viewport | design-fidelity-qa |
| T02-P1 | M `shift`, F, 375/1440, chặn font, Black/S→Black/M→Black/S→Red/S→Red/M: tổng MỌI `layout-shift` trong `.main-product` ≤ 0,1 mỗi lần đổi | perf-auditor |
| T02-P2 | `css-size.cjs` 7 file so `dev`: thêm ≤ 4.800 B min (trần ước tính, chốt sau lần đo đầu; đợt b thật 4.190 B so ước 2.100) | code-reviewer |
| T02-A1 | Công thức, scheme-1 và 2: chữ ô hết hàng (nghỉ, đang chọn), câu lỗi, thông báo, chữ trên khung Perks ≥ 4,5:1 (1.4.3); viền ô email, vòng focus, dấu + / − ≥ 3:1 (1.4.11); Share, `summary`, Send cao ≥ 24px (2.5.8); lỗi có chữ | a11y-auditor |
| T02-A2 | F, 320px, Perks 60 ký tự mỗi ô, tiêu đề mục 60 ký tự, tên điểm nhận 40 ký tự (sửa DOM): trang không cuộn ngang, 0 chữ đè nhau (1.4.10); forced-colors: viền Notify me, dấu + / − còn thấy | a11y-auditor |
| T02-R1 | Bộ R; HTML và style tính được của ô hết hàng trong quick view không đổi (diff chỉ thêm luật `--pdp`); 0 hard-code màu, cỡ | code-reviewer |

### Task.03: hành vi
- **File:** `assets/product-share.js` (mới), `assets/main-product.js`.
- **Làm:** (1) `product-share`: bấm → dựng URL từ `data-share-url`, thay `variant` bằng `variant` của địa chỉ trang nếu có; có `navigator.share` thì gọi, không thì `navigator.clipboard.writeText` và ghi `data-copied`. (2) `main-product.js`: thêm vùng `pickup`, tùy chọn như `buy`, thay TẤT CẢ thẻ pickup theo thứ tự.
- **LƯU Ý:** (1) Không lấy biến thể từ `event.detail.variantId` của `product-form:variant-change`: nó đọc `[name=id]`, không có khi hết hàng. Địa chỉ trang thì đúng cả khi hết hàng. (2) Không sao chép nguyên `location.href` (có thể mang `contact_posted`, `view`, `#`). (3) Người dùng đóng bảng chia sẻ → `AbortError`: im lặng, không sao chép; lỗi khác → sao chép; sao chép hỏng → `data-failed`. (4) `swapRegions` đang ném lỗi khi thiếu vùng, trừ `buy`: `pickup` cũng phải được miễn.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T03-N1 | M `share`, F, QN, mở kèm `?contact_posted=true`, giả lập API bằng `addInitScript`: có `navigator.share` → gọi 1 lần, URL = `<gốc>/products/qa-support?variant=<id>` không tham số khác; sau khi đổi sang Black/M là id Black/M; `AbortError` → 0 lần sao chép, 0 thông báo; không có API → clipboard đúng URL, hiện "Link copied"; clipboard lỗi → câu lỗi | functional-qa |
| T03-N2 | M `pickup`, F, chặn phản hồi `section_id` và chèn nội dung giả: có → rỗng → có, với 1 và 2 block Pickup: mọi vùng đổi đúng, 0 lỗi console; phản hồi thiếu vùng pickup: `info`, `picker`, `buy` vẫn đổi | functional-qa |
| T03-N3 | F, QN, store đã bật pickup: Black/S, Black/M đúng dữ liệu admin khi mở thẳng và khi bấm. Store chưa bật: CHƯA KIỂM, nợ kiểm | functional-qa |
| T03-P1 | F, 1440, cache tắt, tới load + 2 s, chưa tương tác: thêm đúng 1 request JS của theme so F0 (`product-share.js`); ghi byte gzip | perf-auditor |
| T03-A1 | F, 375, chỉ bàn phím: Enter ở Share → vùng `role="status"` của block đổi đúng 1 lần, bấm lần hai được đọc lại, focus ở nguyên nút (4.1.3); tắt JS: 0 nút Share, Notify me và các mục vẫn mở được | a11y-auditor |
| T03-R1 | Bộ R; `disconnectedCallback` gỡ hết listener; `customElements.define` có chốt khi script chạy hai lần | code-reviewer |

### Task.06, 07: rà soát (không đổi file: không nhóm R)
| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T06-P1 | `lighthouse-store-cookie.mjs`, `BLOCK=theme`, mobile, trung vị 5: QN ở F (Black/S), QN ở F `&variant=<Red/S>` (có form contact), `short-sequinned-strappy-dress` ở F: Perf ≥ 91, A11y = 100, CLS ≤ 0,1. Desktop, LCP, script captcha: ghi tham khảo | perf-auditor |
| T06-N1 | Hồi quy: `main-product-variant-change.cjs`, `prd19b-info.cjs` (`stock`, `badges`, `meta`, `dialog`), `prd19b-tab.cjs`, `quick-view-t03b-func.cjs` (tham số theo README 12-22): đạt, 0 lỗi console của theme. Chia 2 lượt | functional-qa |
| T07-A1 | axe mọi mức, F, 375/1440, vị trí nghỉ: Black/S; Red/S đóng, mở, `?contact_posted=true`, lỗi (chèn DOM); 4 mục mở; "Link copied": 0 vi phạm | a11y-auditor |
| T07-A2 | Fgrid, Red/S, 1440×500, Tab hết cột thông tin: đúng thứ tự nhìn, focus không bị header che (2.4.11); 375 làm lại với F | a11y-auditor |
| T07-A3 | NVDA/VoiceOver: Notify me, kết quả gửi, Share. Theme editor: thêm, kéo đổi chỗ, xóa 4 block; nối metafield vào nội dung mục; bảng chia sẻ thật trên điện thoại | người dùng |

## 3. Quyết định của lead (2026-12-22)
1. Notify me, Share, Pickup, Perks: như phần "Làm" của từng task.
2. Size hết hàng vẫn gạch dù video không gạch; `show_notify` tắt vẫn chọn được.
3. Mỗi mục đóng/mở là một block, `<details>` gốc:

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| `<details>` gốc | 0 JS | một ít CSS riêng | có |
| Dùng `footer-accordion` | dùng lại file | JS ép luôn mở và khóa bấm từ 48em, trái video | không |

4. Setting mới, vì sao không dùng setting toàn cục: `show_notify` (kế hoạch §4); `icon_N`, `text_N`, `heading`, `content`, `open_by_default` là nội dung khác nhau giữa từng block. Share, Pickup: 0 setting.
5. 4 block nằm ngoài `presets` của section: chưa thêm thì trang như cũ.

**Task-planner đề xuất, lead duyệt ở G2a:** không sửa `product-form.liquid` (kế hoạch §3 có liệt kê; không cần); màu còn hàng ở size khác vẫn chọn được dù tổ hợp hiện tại không tồn tại (như nay); câu pickup khi nhiều điểm đều hết; `show_notify` bật sẵn.

## 4. Câu hỏi mở (người dùng)
1. Bật Pickup cho một địa điểm của `dev-somehow` (Settings > Shipping and delivery)? Mặc định: chưa bật thì T03-N3 là nợ kiểm.
2. Gửi thử form ở B0.2 và T01a-N5 (captcha chặn máy)? Mặc định: chưa gửi thì làm theo mặc định B0.2, T01a-N5 CHỜ NGƯỜI, không merge `staging` trước khi có kết quả.

## 5. Lịch sử
- 2026-12-22: lập. Đã tra shopify.dev. Tài liệu `form` không nói `return_to` có giữ trạng thái gửi thành công với `contact` hay không.
- 2026-12-22 (lead, G2a): duyệt cả 5 đề xuất (a)–(e), trần CSS 4.800 B min là ước tính. Người dùng đã bật pickup trên dev-somehow ("Đã bật pickup ở shop local") ⇒ T03-N3 phải kiểm thật. Câu hỏi 2 đã chuyển cho người dùng.
- 2026-12-22 (lead, B0): tạo xong `qa-support` (15671507845416, 5 biến thể), fixture `product.qa-support-none` (F0), `product.qa-support` (tạm = F0, thêm block sau T01b), `product.qa-contact` + `sections/qa-contact.liquid`. Còn: bật theme dev, thử form (người dùng), M, mốc.
- 2026-12-22 (lead, B0.3): admin đã bật pickup cho "Shop location" (24 giờ) nhưng `store_availabilities` vẫn RỖNG ở mọi sản phẩm trên theme dev. Giả thuyết CHƯA kiểm: địa chỉ điểm nhận chỉ có quốc gia, thiếu thành phố/mã bưu chính, hoặc dữ liệu chậm cập nhật. Đo lại bằng `?view=qa-contact` › `[data-qa-pickup]`.
- 2026-12-22 (lead, B0 xong): mốc `tools/qa/.state/prd19c-base` (dev 854f994). `templateSuffix` có tác dụng, không cần `page.route`. Cách hiểu AC: T01a-N2 ở Black/L ô số lượng vẫn còn như hiện nay (AC chỉ cấm Notify me và Add to cart); T03-N1 `<gốc>` = origin đang chạy. Kết quả thử form: chưa có, T01a làm theo mặc định B0.2.
- 2026-12-22 (người dùng gửi thử 3 lần trên 127.0.0.1:9239): cả 3 dừng ở `/contact#<id form>` với "Your connection needs to be verified before you can proceed". Theme dev cục bộ KHÔNG gửi được form contact kể cả bằng tay ⇒ N5 thử trên domain thật, `?preview_theme_id=193003979048`. Biết thêm: `#` = id của form.
- 2026-12-22 (lead, B0.3): người dùng điền địa chỉ điểm nhận ⇒ `store_availabilities` có dữ liệu ở Black/S (enabled, available, "Usually ready in 24 hours"); Red/M (còn 10) và 3 biến thể hết hàng vẫn rỗng, đo lại sau (có thể đang cập nhật).
- 2026-12-22 (người dùng gửi thử trên domain thật, từ `?variant=<Red/S>`; ảnh ở Desktop/test-iphone 8 plus themes): hợp lệ, có hay không có `return_to` đều về `/products/qa-support?contact_posted=true#<id form>`, MẤT `variant` (trang mở Black/S còn hàng); email `a@b` về `?contact[Product]=…&form_type=contact#<id form>`, cũng mất `variant`. Chưa thấy được `form.errors` vì trang về dùng template mặc định.
- 2026-12-22 (lead quyết, sửa T01a vòng 1): bỏ `return_to`. Kết quả gửi phải hiện ở MỌI biến thể: `show_notify` bật thì luôn đánh giá form contact; gửi xong → khung thông báo mang id của `#` in TRÊN phần mua, kể cả khi biến thể đang mở còn hàng; lỗi mà biến thể còn hàng → khung lỗi nhắc chọn lại size và kiểm email. Được: không JS, khách luôn thấy kết quả. Mất (chấp nhận, báo người dùng): trang về size mặc định, không về size đã chọn. T01a-N5, N3 đổi theo: "quay về đúng biến thể" → "thấy thông báo ở biến thể trang mở ra".
- 2026-12-22 (lead, thêm vào T01b và T03, từ a11y P2 của T01a): đổi sang biến thể hết hàng phải báo qua `[data-status]` (4.1.3). T01a in `data-sold-out` trên vùng `buy` khi biến thể hết hàng hoặc không tồn tại; T01b thêm `data-soldout="Sold out"` (khóa dịch có sẵn) vào `[data-status]` ở `main-product.liquid`; T03 chỉ sửa `main-product.js` (hàm `say` truyền cho `bindProductForm`), KHÔNG sửa `product-form.js`. **T03-A2:** F0, đổi Black/S → Red/S: `[data-status]` kết thúc bằng "Sold out", đổi về Black/S: rỗng (a11y-auditor).
- 2026-12-22 (lead, T02): `.notify-form` và khung kết quả cần `scroll-margin` để không nằm dưới header dính khi nhảy tới `#`.
- 2026-12-22 (lead, T01a vòng 1 xong): `form.errors` CÓ giá trị ở URL lỗi thật. N2 vế Foff "bằng mốc" bỏ qua `data-sold-out`; N3 đổi thành: ở Red/S và Black/S có đúng 1 khung thành công nhận focus, 0 form contact. Class thêm: `.notify-form__failure` (T02 làm cùng `__success`, cả hai nằm ngoài `details`).
- 2026-12-22 (lead, B0.3 xong): `store_availabilities` chỉ có dữ liệu ở biến thể ĐANG CHỌN (đo từng URL `?variant=`): Black/S, Red/M `available true`; Red/S, Black/M `available false`, `pick_up_time` vẫn "Usually ready in 24 hours". Block đọc biến thể đang chọn nên đủ dùng, cả ca "unavailable". Không phải độ trễ.
- 2026-12-22 (lead, T01b): T03 thêm `blocks/_product-share.liquid` vào file được sửa, để gỡ hai dòng `theme-check-disable` MissingAsset khi có `product-share.js`. "and n more locations" đứng ngay sau tên điểm, trước `pick_up_time` (chấp nhận). P1 đếm phần tử HTML, không tính nét bên trong SVG.
- 2026-12-22 (lead, T01b vòng 1, từ code-reviewer): thêm `{ "type": "@app" }` vào `blocks` của `main-product` (Theme Store yêu cầu trang sản phẩm nhận app block; danh sách "đúng 4 loại" thành 4 loại + `@app`); Pickup có `paragraph` nói cần bật nhận tại cửa hàng; `info` của mục đóng/mở nói thiếu tiêu đề hoặc nội dung thì ẩn. T02 không style app block, chỉ giữ khoảng cách chung.
- 2026-12-22 (lead, T02): trần CSS thêm nâng 4.800 → 5.400 B min (cỡ chữ, màu lỗi, heading trong richtext, nhịp dọc). N3 ĐẠT với fixture; giới hạn khi thư viện ảnh rất cao và nội dung mục trên ~650px đã ghi `docs/refactor-backlog.md` kèm số đo. Khung `__failure` không có nền phụ (scheme-2 chỉ đạt 4,16).
- 2026-12-22 (T02 xong): N1, N2, N3, P1, P2 (5.399 B min), A1, A2, R1 ĐẠT. axe 0 vi phạm Chromium và Firefox.
- 2026-12-22 (lead, T03): T03-A1 "đổi đúng 1 lần" chỉ áp cho ca sao chép hoặc lỗi; có bảng chia sẻ của máy và thành công thì không ghi gì. Vòng 1 từ code-reviewer: thẻ pickup không có thẻ tương ứng trong phản hồi thì làm rỗng (không giữ dữ liệu biến thể cũ); `product-share` chỉ nhận `variant` toàn chữ số.
- 2026-12-22 (T03 xong): N1, N2, N3, A1, A2, R1 ĐẠT; P1 đo ở T06. Gzip: `product-share.js` 586 B, `main-product.js` 1.088 B (+109).
- 2026-12-22 (T06 xong, lead chạy, trung vị 5, BLOCK=theme): Perf/A11y/LCP: qa-support Black/S mobile 95/100/2578 (một lượt lẻ 86), Red/S có form mobile 95/100/2567, short-sequinned mobile 96/100/2456, desktop 98/100/1009; CLS ≤ 0,015. T03-P1 ĐẠT: đúng 1 script theme thêm (`product-share.js`); không thấy script captcha trước khi tương tác. T06-N1 ĐẠT.
