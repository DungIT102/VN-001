# cart-tools-b — kế hoạch task (PRD-20b: mã giảm giá, sau khi thêm vào giỏ)
Nguồn: `docs/plans/cart-tools.md` (ĐÃ CHỐT 2026-12-23), không có Figma/spec; code `dev` @ ca9b28a. 2026-12-23, task-planner. Trạng thái: ĐÃ DUYỆT (G2a, lead, 2026-12-23).

## 0. Tóm tắt
**Đường:** đầy đủ. 12.2: có JS (1), sửa file dùng chung (2), trạng thái > 3 (3), dữ liệu động (5).
**Rủi ro perf:** (a) ảnh LCP: không đụng · (b) JS lúc tải: có, `product-card.js`, `cart-page.js` dài thêm · (c) xê dịch: có, mở ô, vẽ lại giỏ · (d) CSS mọi trang: có, `cart-drawer`, `product-card` → perf-auditor cấp block: **không**; functional-qa đo request, CLS; LCP ở mốc cuối G2 (kế hoạch P1).

| Task | Việc | Agent | Cỡ | Phụ thuộc | Nhánh `feat/PRD-20b-cart-discount-…` |
|-|-|-|-|-|-|
| 01-02a | Hàng công cụ, ô mã (markup + CSS) | liquid → css-builder | M | – | `t01-02a-tools` |
| 01-02b | Markup + CSS cho "sau khi thêm" | liquid → css-builder | S | 02a | `t01-02b-after-add` |
| 03a | Hàng đợi, mã giảm giá | js-builder | M | 02a | `t03a-discount` |
| 03b | Hành vi sau khi thêm | js-builder | M | 02b, 03a | `t03b-after-add` |
| 07 | Rà soát a11y | a11y-auditor | S | 03b | chỉ khi đổi file |

Task.04 N/A: trạng thái nằm trong 02a–03b. Task.05 N/A: chỉ có locale `en`, khóa thêm ở 02a, 02b. Task.06 N/A: chạy một lần sau 20d. Mỗi task ≤ 1 ngày, vượt thì báo.

## 1. AC của block → AC task
| AC block | AC task (20b) | Để sau |
|-|-|-|
| N1 | T03a-N1, N2, N3 | |
| N2 | T02b-N1, T03b-N1, N2, N3, N4 | |
| N3 · N4 | | 20c · 20d |
| N5 | T02a-N1, N2, T03a-N5 | setting vận chuyển: 20c |
| N6 | T03a-N4 | ô vận chuyển: 20c |
| A1 | T07-A1 | hộp thoại: 20d |
| A2 | T02a-A1, T03a-A1, T03b-A1, T07-A2, A4 | Esc với hộp thoại chồng: 20d |
| A3 | T07-A3 | |
| P1 | T03a-P1, T03b-P1 | LCP: mốc cuối G2 |
| P2 | T02a-P1, T02b-P1, T03a-R1, T03b-R1 | |
| R1, R2 | R1 của 02a, 02b, 03a, 03b | |
| S1 | T03a-S1 | địa chỉ: 20c |

## 2. Hợp đồng DOM/JS (cần đổi thì báo lead)
**H1. Công cụ.** Hai nơi in `<details data-cart-tool="note|discount">`; ở ngăn giỏ có thêm `name="CartDrawer-Tools"`. `cart-discount.liquid` in PHẦN RUỘT, nhận `id_prefix` (P) và `form_id`:

| | Ngăn giỏ (`cart-tools`) | Trang giỏ (`_cart-discount`) |
|-|-|-|
| P | `CartDrawer-Discount` | `CartPage-Discount-{{ block.id }}` |
| `form_id` | `CartDrawer-DiscountForm` | `CartPage-DiscountForm-{{ section.id }}` |
| Form rỗng đặt ở | `drawer_body`, cạnh `#CartDrawer-Live` (`cart-drawer.liquid:38`) | `<cart-page>`, cạnh `[data-cart-live]` (`main-cart.liquid:63`) |

- Gốc `[data-cart-discount]`: `data-cart-tool-src` (URL `cart-discount.js`) và `data-text-applied|replaced|removed|remove|empty|duplicate|invalid|network`, chỗ điền `[code]`, `[old]`.
- Con: `input#P-Code[data-discount-code][form]`, KHÔNG `name`, có `<label>`, `aria-describedby="P-Error"`; nút submit `#P-Apply[data-discount-apply][form]` (snippet `button`: `form_id`, `attributes`); `p#P-Error[data-discount-error][role=alert]` rỗng; `ul[data-discount-list][hidden]` có tên; `<template data-discount-item>` = `li` > `[data-discount-name]` + `button[type=button][data-discount-remove]` (JS đặt id `P-Remove-<n>`). `<summary>` có id `P-Summary`, `CartDrawer-Note-Summary`.
- Form rỗng: `<form id method="get" action="{{ routes.cart_url }}" data-cart-tool-form>`, NGOÀI vùng bị thay (`cart-drawer-update.js:94,123`), TRONG host để lưới chặn submit bắt được (`cart-drawer.js:46`, `cart-page.js:32`). In khi `cart_discounts` bật, KỂ CẢ giỏ trống.
- `#CartDrawer-Note` giữ nguyên id và `form`.

**H2. Hàng đợi.** `attach()` trả thêm `enqueue(job)` và `say(text)` (hàm có sẵn, :50). `job: ({ post, sectionId }) => Promise<{ isChanged, html }>` chạy khi không có request ghi nào khác; `isChanged` thì áp `html` (hoặc `load()`) và phát `cart:updated` một lần. `enqueue` xong SAU khi giỏ đã vẽ lại. Job lỗi: `enqueue` reject, hàng đợi làm mới giỏ rồi chạy tiếp, KHÔNG gọi `say(errorNetwork)` (:212) để lỗi không đọc hai lần.

**H3. Nạp lười.** `cart-drawer-update.js` nghe `toggle` ở host bằng `capture` (không nổi bọt); ô mở thì `import()` URL `data-cart-tool-src` trong ô, một lần mỗi URL, gọi `attach(host, api, signal)`. Lúc gắn cũng quét ô đang mở. Submit của `[data-cart-tool-form]` chờ module xong. Nạp lỗi: ghi `data-text-network` vào `#P-Error`. `cart-page.js`: `toggle` của `[data-cart-tool]` cũng gọi `load()`; submit sớm thì giữ MỘT lần rồi phát lại (như `held`, :69).

**H4. Vẽ lại không mất gì.** `apply()` nhớ trước: công cụ đang mở; chữ trong mọi ô của công cụ và `scope.note`; `id` + vùng chọn của phần tử đang focus (content HOẶC footer; :118 nay chỉ xét content). Thay xong: mở lại ô → trả chữ → phát `cart-tools:swap` trên host (`cart-discount.js` vẽ danh sách từ bộ nhớ NGAY) → focus theo `id`. `focusTarget` của dòng hàng vẫn ưu tiên.

**H5. Mã giảm giá** (`cart-discount.js`, export `attach`). Đọc `/cart.js` khi ô mở, chỉ giữ mã `applicable:true`. Gửi `POST cart/update.js { discount: "A,B", sections: [sectionId], sections_url }`. Response có mã `applicable:false` thì gửi lại chỉ các mã dùng được. Mã mới không dùng được → `isChanged:false`, báo `invalid`, giữ chữ. Thành công → xóa ô nhập trước khi vẽ lại.

**H6. Sau khi thêm.** `<cart-drawer data-after-add="none|drawer|page|checkout|custom" data-after-add-url>`; Liquid đổi `custom` trống thành `drawer`; URL chỉ in cho ba giá trị chuyển trang. `productCardQuickAdd.add()` giữ chữ ký, đọc thuộc tính sau khi POST thành công, resolve ra `outcome`:

| outcome | Khi | `add()` | Nơi gọi |
|-|-|-|-|
| `drawer` | `drawer` | như nay (`beforeOpen` → mở → `announce`) | như nay |
| `stay` | `none`; `page` khi trang có `<cart-page>` | làm mới ngăn giỏ, phát `cart:updated` với `detail.outcome`; không mở, `beforeOpen` hay `announce` | gỡ `data-loading`, báo `added` |
| `leave` | `page`, `checkout`, `custom` còn lại | `location.assign(url)`; resolve khi `pageshow` `persisted` hoặc hết 8 s | gỡ `data-loading`, xóa chữ trạng thái |

BFCache (chưa file nào xử lý): khi `leave`, nghe `pageshow` một lần; `persisted` thì phát `cart:refresh` và `cart:updated`.

**H7. Mỗi kết quả một nơi đọc.**
| Kết quả | Nơi đọc duy nhất |
|-|-|
| Áp, thay, gỡ mã thành công | vùng live của giỏ đang thao tác, qua `api.say` |
| Lỗi mã (rỗng, trùng, sai, mạng) | `#P-Error`; không dời focus, không ghi vùng live |
| `stay`: thẻ | `.product-card__status` (đã có `data-added`, `product-card.liquid:464`) |
| `stay`: thẻ TRONG `<cart-page>` | `[data-cart-live]` qua `announce('added')`; thẻ im lặng vì sắp bị thay |
| `stay`: quick view | `[data-quick-view-status]` (đã có `data-added`, `quick-view-dialog.liquid:16`) |
| `stay`: trang sản phẩm | `[data-status]`, THÊM `data-added` (`main-product.liquid:21–30` chưa có) |

`drawer`: hai nơi cùng ghi là nợ từ 20a.

**H8. Chữ nhìn thấy.** Trạng thái ở thẻ và trang sản phẩm đang ẩn khỏi mắt (`product-card.liquid:984`, `main-product.liquid:22`), mà Biên bản 3 đòi "hiện cạnh nút"; quick view đã hiện sẵn. Thẻ: JS đặt `data-success` trên `.product-card__action`, CSS hiện như `data-error`, tới lần thêm kế hoặc đổi màu. Trang sản phẩm: `p[data-product-form-added][aria-hidden=true][hidden]` cạnh nút trong `product-form.liquid`, in khi có `show_added_note` (chỉ `_product-buy-buttons` truyền); `product-form.js` bật/tắt `hidden`.

## 3. Cách kiểm chung
**ENV** (từ `tools/`): `QA_BASE` theo sổ, `STORE_PASSWORD`, `CART_VARIANT_IDS`, `QA_NO_POPUP=1`, `MSYS_NO_PATHCONV=1`; `settle()` trước khi đo. Cột Kiểm: **CR** = code-reviewer; **FQ** = functional-qa, mỗi lượt ≤ 2 AC, script mới có lượt dựng riêng.
- **FD:** ngăn giỏ mở ở `/`, giỏ 2 dòng. **FP:** `/cart?view=qa-cart-tools`, giỏ 2 dòng, `main-cart` là section đầu, block: totals, note, discount, checkout, payment. Liquid-builder tạo `templates/cart.qa-cart-tools.json` ở 02a (gitignored, KHÔNG stage).
- **Setting:** đặt thuộc tính H6 bằng `page.evaluate`; setting tắt: `page.route` gỡ markup khỏi HTML, nhánh `if` thật kiểm bằng đọc code.
- **Script mới:** `cart-discount.cjs` (FQ, T03a), `cart-after-add.cjs` (FQ, T03b), `cart-tools-a11y.cjs` (a11y-auditor, T07). Lượt dựng T03a cũng đổi selector `.cart-drawer__note` sang `[data-cart-tool="note"]` trong `cart-drawer-t02-a11y`, `-t03b-n1`, `-t05-a11y`, `settings-audit-g46-measure`.
- **Không tính (mọi AC):** request, log của script nền tảng Shopify; giỏ không được AC nêu tên.

**RC (ranh giới chung):** `git diff` chỉ có file của task, 0 file trong 12 file của người dùng; `shopify theme check --path .` 0 error; `validate_theme` sạch; `node tools/qa/stylesheet-comments.cjs` 0; `node tools/qa/naming.cjs check <file mới>` FAIL=0, file cũ không tăng; 0 chuỗi cứng; 0 khai báo lặp `base.css` (mục 7, 8) hoặc snippet tầng 3 (trừ khi ghi lý do); §0.5 luật 1–5 hết P1; 0 setting mới.

## 4. Chi tiết task
### Task.01-02a — Hàng công cụ và ô mã giảm giá
- **Làm:** H1 (ghi chú chuyển từ `cart-drawer.liquid:61–67`), thêm `_cart-discount` vào schema `main-cart`, khóa locale, FP. **KHÔNG:** JS; nút Shipping.
- **File được phép sửa:** `snippets/cart-tools.liquid`, `snippets/cart-discount.liquid`, `blocks/_cart-discount.liquid`, `sections/cart-drawer.liquid`, `sections/main-cart.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/cart-tools.md`, `docs/tasks/cart-tools-b.md`.
- **LƯU Ý:**
  1. `[open] ~ .cart-drawer__actions` (`cart-drawer.liquid:212`) hết khớp khi `<details>` lồng sâu hơn: đổi sang `:has([open])` để hàng nút dính không che ô đang gõ (2.4.11).
  2. Bảng mở theo kế hoạch §2, đúng với 1 và 2 cột, thêm được cột thứ ba (20c).
  3. Tắt JS: ẩn ô mã bằng `@media (scripting: none)` (như `main-cart.liquid:390`); ghi chú vẫn dùng được.
  4. `cart_discounts` tắt: block vẫn in phần tử gốc `hidden` như `_cart-note.liquid:1`.
  5. Chân ngăn giỏ đã tự cuộn (`:164`): không thêm vùng cuộn thứ hai.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Kiểm | Bằng chứng |
|-|-|-|-|-|
| AC-T02a-N1 | FD: Note, Discount cùng hàng; mở ô này thì ô kia đóng; bảng rộng bằng hàng. FP: một ô Discount, mở được | 1440, 375; rect lệch ≤ 1 px | FQ | JSON, ảnh |
| AC-T02a-N2 | FD, tắt note hoặc discount: không in nút đó, cột còn lại rộng hết hàng; tắt cả hai: 0 hàng công cụ | đọc nhánh `if`; rect sau khi gỡ markup, lệch ≤ 1 px | FQ | file:dòng, rect |
| AC-T02a-A1 | Mỗi ô có tên; nút chính ≥ 44 px, nút gỡ ≥ 24 px (2.5.8); chữ ≥ 4,5:1, viền ô ≥ 3:1 mọi scheme (1.4.3, 1.4.11) | đọc code, tính từ `settings_data.json` | CR | bảng số |
| AC-T02a-P1 | CSS `cart-drawer` + `main-cart` + 3 file mới tăng ≤ 2500 B min so `dev`; 0 `<script>` mới | `css-size.cjs`; trần ước tính, chốt sau lần đo đầu | CR | số đo |
| AC-T02a-R1 | RC; tên và vị trí theo H1, ô mã không `name`, 0 `<form>` lồng; preset trùng default: 0; `/`, `/cart`, FP trả 200 | `preset-dupes.cjs`; `curl` | CR | log, bảng H1 → file:dòng |

- **Bàn giao:** H1, FP. Ô ghi chú tự đóng khi vẽ lại cho tới T03a: chưa tính lỗi.

### Task.01-02b — Markup và CSS cho "sau khi thêm"
- **Làm:** thuộc tính H6; `data-live-added` ở `main-cart` (như `cart-drawer.liquid:28,32`); `data-added` ở `main-product`; H8; sửa chữ "spare" ở `quick-view-dialog.liquid:3`. **KHÔNG:** JS.
- **File được phép sửa:** `sections/cart-drawer.liquid`, `sections/main-cart.liquid`, `sections/main-product.liquid`, `snippets/product-card.liquid`, `snippets/product-form.liquid`, `blocks/_product-buy-buttons.liquid`, `snippets/quick-view-dialog.liquid`, `locales/en.default.json`.
- **LƯU Ý:**
  1. URL checkout: `root_url` không có `/` ở cuối thì thêm `/` (`product-form.liquid:24` không xét; chỉ báo lead).
  2. Hàng icon của thẻ ẩn khi hết hover (`product-card.liquid:939`): thêm `[data-success]` vào `:has(…)` để câu báo không ẩn theo.
  3. File cũ giữ kiểu tên cũ (§5.1). Link tùy chỉnh in qua `escape`.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Kiểm | Bằng chứng |
|-|-|-|-|-|
| AC-T02b-N1 | 5 giá trị setting và `custom` trống ra đúng thuộc tính H6; `main-product` có `data-added`, `main-cart` có `data-live-added` | đọc nhánh Liquid; `curl` `/`, một trang sản phẩm, FP | CR | bảng 6 ca |
| AC-T02b-A1 | "Added to cart" trên thẻ và trang sản phẩm ≥ 4,5:1 mọi scheme; bản nhìn thấy ở trang sản phẩm có `aria-hidden="true"` | tính số; đọc code | CR | bảng số |
| AC-T02b-P1 | CSS `product-card` + `product-form` tăng ≤ 400 B min (ước tính) | `css-size.cjs` | CR | số đo |
| AC-T02b-R1 | RC; quick view không truyền `show_added_note` | Grep | CR | log, bảng |

- **Bàn giao:** H6, H8, `data-added` cho 03b.

### Task.03a — Hàng đợi và mã giảm giá
- **Làm:** H2–H4 trong `cart-drawer-update.js`; H5 trong file mới; tín hiệu mở công cụ trong `cart-page.js`. **KHÔNG:** H6.
- **File được phép sửa:** `assets/cart-drawer-update.js`, `assets/cart-discount.js`, `assets/cart-page.js`, `snippets/cart-discount.liquid` (CHỈ gỡ hai dòng tắt `MissingAsset`).
- **LƯU Ý:**
  1. `open = true` sau khi vẽ lại vẫn phát `toggle`: mã không đổi thì không vẽ lại danh sách (mất focus ở nút gỡ).
  2. Chỉ trả chữ ghi chú khi `value !== defaultValue`: :127 luôn trả chữ cũ, có thể đè ghi chú vừa lưu ở trang giỏ. Chữ trả vào ô mới không sinh `change`: lưu thêm ở `focusout`.
  3. Hai block `_cart-discount` chung form: Enter luôn kích nút Apply ĐẦU TIÊN. Chọn gốc theo `document.activeElement`, rồi mới tới `event.submitter`.
  4. Mã có dấu phẩy thành nhiều mã: báo `invalid`, không gửi. So trùng sau `trim`, bỏ qua hoa thường.
  5. Điền `[code]` bằng hàm (`replace('[code]', () => code)`) vì mã có thể chứa `$&`. Chỉ `textContent`.
  6. Không vẽ lại lỗi sau `cart-tools:swap` (đọc lần hai). Gỡ mã xong: focus về ô nhập.
  7. Nút gỡ trong `<template>` chưa có tên: JS đặt `aria-label` từ `data-text-remove`.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Kiểm | Bằng chứng |
|-|-|-|-|-|
| AC-T03a-N1 | FD và FP: `QA-ORDER` đúng, sai, trùng (`qa-order`), rỗng, có phẩy, gỡ. Tổng hiện = `total_price`; danh sách = mã `applicable:true`; 0 mã `applicable:false`; ca sai giữ chữ. Số POST `update.js`: đúng 1, sai 2, gỡ 1, còn lại 0 | `cart-discount.cjs apply`; so `/cart.js`, lệch 0 | FQ | bảng 12 ca |
| AC-T03a-N2 | FP, `update.js` giả lập: mã mới làm mã cũ `applicable:false` → câu báo nêu cả hai mã, POST thứ hai chỉ chứa mã mới; mạng lỗi → câu lỗi mạng, giỏ khớp server | `cart-discount.cjs replace,network` | FQ | body POST |
| AC-T03a-N3 | FD và FP, hai mã THẬT dùng chung được: áp cả hai, gỡ từng mã, tổng khớp `/cart.js`. Mã thứ hai: `QA-ORDER-2` (−10.000₫) | `cart-discount.cjs two` | FQ | JSON |
| AC-T03a-N4 | Đang gõ dở ở ô mã, rồi ở ghi chú; phát `cart:refresh` (FD) hoặc `cart:updated` nguồn khác (FP): công cụ vẫn mở, chữ và con trỏ nguyên, `activeElement` cùng `id`; Tab khỏi ghi chú thì `note` ở `/cart.js` = chữ đã gõ | `cart-discount.cjs keep`; Chromium, WebKit | FQ | JSON |
| AC-T03a-N5 | Hồi quy +, −, xóa, 422, lỗi mạng, ghi chú, đồng bộ hai giỏ; mã áp ở ngăn giỏ khi đứng ở FP hiện ở cả hai giỏ | `cart-drawer-t03b-n1.cjs … main`, `main-cart-func.cjs … main`, `… sync`, `main-cart-states.cjs … 422,network`; 0 FAIL | FQ | log |
| AC-T03a-A1 | Theo H7: Enter trong ô mã không bao giờ gửi Checkout; lỗi đặt `aria-invalid="true"`, sửa chữ thì gỡ; mỗi kết quả ghi một nơi | đọc từng nhánh | CR | bảng H7 → file:dòng |
| AC-T03a-S1 | FD, FP: nhập `<img src=x onerror=…>`, và `/cart.js` giả lập trả mã đó `applicable:true`: 0 lần chạy, 0 `img` mới trong giỏ, chữ hiện nguyên văn | `cart-discount.cjs xss` | FQ | JSON |
| AC-T03a-P1 | `/` và FP, lúc tải + 5 s: 0 request `cart-discount.js`; mở Discount lần đầu 1, mở lại 0. Module bị làm chậm 2 s, Enter trước khi xong: đúng 1 POST. CLS toàn viewport khi mở, áp, gỡ ≤ 0,1 (bỏ `hadRecentInput`) | `cart-discount.cjs perf`; 1440, 375 | FQ | request, số đo |
| AC-T03a-R1 | RC, kèm byte JS min + gzip trước/sau (không có trần); H2–H5 đúng tên; mọi listener gắn `signal`; `cart-discount.js` chỉ POST qua `enqueue` | `js-size.cjs`; đọc diff | CR | bảng |

- Lượt FQ: dựng · N1+S1 · N2+P1 · N4+N5 · N3. **Bàn giao:** `enqueue`, `say`, `cart-tools:swap` (20c dùng lại).

### Task.03b — Hành vi sau khi thêm
- **Làm:** H6, H7 (`stay`), H8 (JS). `cart-page.js`: `stay` mà thẻ đã bấm bị thay thì `announce('added')` sau `refresh()`. `quick-view.js`: xóa `cache` khi có `cart:updated` (`onAdded` :125 không chạy ở `stay`). **KHÔNG:** đổi "Buy it now".
- **File được phép sửa:** `assets/product-card.js`, `assets/product-form.js`, `assets/quick-view.js`, `assets/cart-page.js`.
- **LƯU Ý:**
  1. `onAdded` chính là `beforeOpen` (`product-form.js:87`), với quick view là đóng hộp thoại: chỉ gọi khi `drawer`.
  2. Khi `leave`, giữ `data-loading` tới lúc trang đi để không thêm hai lần; 8 s (hằng có tên) phòng khi chuyển trang hỏng.
  3. POST đã thành công thì lỗi về sau không báo `failed`.
  4. Đổi biến thể gọi `say()` rỗng: ẩn luôn dòng H8.
  5. Đầu mỗi lần thêm và khi đổi màu: gỡ cả `data-success` lẫn `data-error` trên `.product-card__action`, nếu không chữ "Adding…" hiện ra mắt.
  6. `data-after-add-url` chỉ được đi tới khi là `http:`, `https:` hoặc đường dẫn tương đối (dựng bằng `new URL(url, location)`); khác thì xử lý như `drawer`.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Kiểm | Bằng chứng |
|-|-|-|-|-|
| AC-T03b-N1 | `none` × thẻ, quick view, trang sản phẩm: 1 POST `add.js`, 0 `dialog[open]` mới, quick view còn mở, số giỏ = `item_count`, thấy "Added to cart", nút hết `data-loading`, URL không đổi | `cart-after-add.cjs stay`; 1440, 375 (375 không có quick view) | FQ | JSON, ảnh |
| AC-T03b-N2 | `page`, `checkout`, `custom` × 3 nơi: 1 POST rồi điều hướng tới `data-after-add-url` (chỉ tính URL điều hướng đầu tiên); `drawer` × 3 nơi: ngăn giỏ mở như trước | `cart-after-add.cjs leave,drawer`; 1440 | FQ | bảng 12 ca |
| AC-T03b-N3 | `/cart` trống, thêm từ thẻ gợi ý, `page` và `none`: 0 điều hướng, trang giỏ có 1 dòng, focus ở `[data-cart-items]`. Chưa chọn sản phẩm gợi ý trong setting: CHƯA KIỂM | `cart-after-add.cjs cart`; 1440, 375 | FQ | JSON |
| AC-T03b-N4 | 422 giả lập × 5 giá trị, ở thẻ và trang sản phẩm: 0 điều hướng, câu lỗi có ở vùng trạng thái, bấm lại được. `page` rồi Back: nút hết `data-loading`, số giỏ = `/cart.js`; `pageshow.persisted` = `false` thì vế này CHƯA KIỂM | `cart-after-add.cjs error,back`; Back ở Chromium, WebKit | FQ | JSON |
| AC-T03b-A1 | Theo H7 (`stay`): mỗi lần thêm chỉ một vùng live nhận câu "added" | đọc từng nhánh | CR | bảng H7 → file:dòng |
| AC-T03b-P1 | `/`, một bộ sưu tập, một trang sản phẩm: danh sách request theme lúc tải + 5 s bằng `dev` (không tính byte). CLS toàn viewport khi hiện "Added to cart" ≤ 0,1 | `theme-requests-ab.cjs`; `cart-after-add.cjs cls`; 1440, 375 | FQ | danh sách, số đo |
| AC-T03b-R1 | RC, kèm byte JS trước/sau; `add()` giữ chữ ký; "Buy it now" và nhánh không có ngăn giỏ (`product-form.js:101`, `product-card.js:107`) không đổi | `js-size.cjs`; đọc diff | CR | bảng |

- Lượt FQ: dựng · N1+N3 · N2+P1 · N4. **Bàn giao:** `outcome` cho T07, 20d.

### Task.07 — Rà soát A11y (a11y-auditor; lượt 1 dựng script, lượt sau ≤ 2 AC)
Không sửa file; lỗi trả về task sở hữu, sửa xong chạy lại theme check.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Bằng chứng |
|-|-|-|-|
| AC-T07-A1 | axe 0 mọi mức, FD và FP: ô ghi chú mở, ô mã mở, có mã, đang lỗi; thẻ và trang sản phẩm sau `none` | 1440, 375, ở vị trí nghỉ | JSON |
| AC-T07-A2 | Chỉ bàn phím: mở ô, nhập, Enter, gỡ, Esc; focus thấy được, không bị che (2.4.7, 2.4.11). Mỗi kết quả H7 ghi đúng 1 chuỗi ở 1 vùng (4.1.3). Không tính: chuỗi "Adding…", ca `drawer` | 1440; `MutationObserver` mọi vùng live, từ lúc bấm tới 3 s sau response | log |
| AC-T07-A3 | FD, FP ở 320×640, 375×667, và 375×667 chữ 200 %: 0 cuộn ngang; mở từng ô vẫn cuộn tới và bấm được Checkout; danh sách hàng còn cuộn được (1.4.4, 1.4.10) | rect, `scrollWidth` | số đo, ảnh |
| AC-T07-A4 | NVDA hoặc VoiceOver: áp, sai, gỡ mã; `none` ở 3 nơi: mỗi kết quả nghe một lần | người dùng; CHỜ NGƯỜI | xác nhận |

## 5. Đã quyết (lead, 2026-12-23)
1. Mã thứ hai `QA-ORDER-2` đã tạo theo lời người dùng, dùng chung được với `QA-ORDER` (đã thử: 1.400.000 → 1.370.000).
2. Cho sửa 6 file ngoài kế hoạch §3 (5 Liquid ở 02b, `quick-view.js` ở 03b).
3. Trang sản phẩm: cách A, dòng chữ riêng cạnh nút (Biên bản 3 đã chốt "cạnh nút").
4. Thêm từ thanh mua dính với `none`: ghi backlog, không làm ở 20b.

## Lịch sử
- 2026-12-23: bản đầu.
- 2026-12-23: lead duyệt G2a, trả lời 4 câu hỏi mở.
- 2026-12-23: AC-T02a-A1, viền ô ở scheme-3: tính ranh giới ô theo nền ô (#111) so với nền scheme = 3,06:1, ĐẠT; riêng viền/nền scheme 2,35 là nợ màu có sẵn FR-NP-1 (vùng nền tảng). AC-T02a-P1: trần nâng 2500 → 2650 B vì thêm dấu mở/đóng.
- 2026-12-23: T01-02a qua cổng: N1, N2 (Chromium 1440, 375; WebKit chỉ ngăn giỏ 375), A1, P1 (+2647 B), R1 ĐẠT. Sửa P2 selector `::after`, trần P1 → 2700 B.
- 2026-12-23: lead mở rộng T01-02b: sửa URL checkout của "Buy it now" trong `snippets/product-form.liquid` (`root_url` là `/fr` thì ra `/frcheckout`), dùng cùng cách ghép với `cart-drawer`. Kiểm: đọc nhánh cho `/`, `/fr`, `/fr/`.
- 2026-12-23: code-reviewer T01-02b vòng 1, P0: `:has([data-added])` luôn khớp vì `.product-card__status` có sẵn thuộc tính chữ `data-added`. Gốc: hợp đồng H8 đặt tên trạng thái trùng tên thuộc tính chữ. Đổi trạng thái thành `data-success`. RC naming: `product-form__added` theo kiểu tên cũ của file cũ (§5.1), không tính là tăng FAIL.
- 2026-12-23: H3 làm rõ sau T03a: module nạp một lần theo PATHNAME (theme dev phát cùng file từ 3 origin); `attach()` của module công cụ trả `{ submit(controlId) }`.
- 2026-12-23: AC-T03a-P1, CLS: chấm theo định nghĩa chuẩn (không tính dịch chuyển có `hadRecentInput`); số tính cả hai loại ghi kèm để tham khảo.
- 2026-12-23: T03a qua cổng sau 1 vòng sửa (2 P2). Chromium 1440, 375: N1–N4, S1, P1 86/86 (trước vòng sửa), chạy lại N1–N3 46/46 sau sửa; WebKit N1, N3, N4 52/52; N5 hồi quy ĐẠT. CLS cao nhất 0,041. `cart-drawer-t03b-n1.cjs` cần 3 biến thể.
- 2026-12-23: thêm T03c (lead, lỗi có TỪ TRƯỚC, tái hiện ở cả HEAD): dòng có giảm giá tự động đổi `key` sau khi đổi số lượng, nên bấm "+" nhanh 5 lần chỉ lên 2 (`change.js` 400 "no valid id or line parameter"). Nhánh `fix/PRD-20b-cart-line-key`, làm trước T03b.
- 2026-12-23: T03c review: 0 P0, 1 P1, 4 P2. Vòng sửa 1 (js-builder, sau khi T03b xong): (P1) `matchKeys` khớp theo vị trí nhận mọi số lượng ở dòng vừa đổi → phải bằng số lượng đã gửi; đo server có giữ thứ tự dòng không với 2 dòng cùng biến thể khác property, ghi giả định vào chú thích. (P2) `key === null`: báo cho khách, không bỏ im lặng; GET `cart.js` sau 422 lỗi hoặc thiếu `items` vẫn phải hiện câu lỗi 422; `isUpdated` đặt trước `followCart`. Ghi nợ: dòng bị tách/gộp mà một phần giữ key cũ thì số lượng đang chờ có thể lệch.
- 2026-12-23: T03b review: 0 P0/P1, 4 P2; R1, A1, S1, B1 ĐẠT; nghi ngờ mất focus sau quick view ở /cart trống BÁC BỎ (thẻ gợi ý ở /cart không có quick view). Vòng sửa 1 (js-builder, sau T03c): P2-1 `cart-page.js` chỉ announce khi sự kiện đến từ thẻ trong `cart-page`; P2-2 vẽ lại /cart lỗi thì vẫn báo "added" đúng một lần; P2-4 `drawer?.dataset` để POST thành công không bị báo lỗi. Lead bổ sung H6 (P2-3): link không rời trang, hết 8 s thì mở khóa nút VÀ phát `cart:refresh` + `cart:updated` như nhánh `pageshow`. Bỏ `cache.clear()` thừa ở `quick-view.js:128`.
- 2026-12-23: T03c vòng sửa 1: F0–F6 ĐẠT. Thứ tự dòng: 23 lần ghi, 0 lần đổi thứ tự (2 và 3 dòng cùng biến thể, áp/gỡ mã). Lead chạy lại WebKit: bấm nhanh ở /cart 2/2, `cart-discount keep two` 14/14. Còn G1: thao tác đang chờ của dòng không nhận ra được phải báo khách (js-builder đang sửa cùng 4 P2 của T03b), rồi code-reviewer xác nhận cả hai.
- 2026-12-23: G1–G8 ĐẠT (js-builder, có trước/sau); BFCache thật và WebKit của T03b CHƯA KIỂM. H6 bổ sung: `cart:updated` thêm `detail.outcome`, và `detail.opener` khi `stay`; hết 8 s không rời trang thì phát `cart:refresh` + `cart:updated`; `cart-page` nghe thêm `cart-tools:swap`. Đang chạy: code-reviewer xác nhận hai commit; functional-qa dựng `cart-after-add.cjs`, N1 + N3.
- 2026-12-23: T03c QUA CỔNG (code-reviewer 0 P0/P1; K1–K9, F0–F6, G1 ĐẠT; giả định: server giữ thứ tự dòng). T03b review xác nhận 0 P0/P1; còn P2-b: ở /cart trống bấm thẻ A rồi B, POST B xong sau khi A đã vẽ lại thì lần thêm B không được đọc → tính chữ và `isInCartPage` lúc bấm, gửi trong `detail` (js-builder, gộp với lỗi functional-qa tìm ra).
- 2026-12-23: T03b N1, N3 ĐẠT: functional-qa trên Chromium (1440, 375) 9/9, lead chạy lại trên WebKit 9/9; "Added to cart" opacity 1, trong viewport, không bị che. T03c trên WebKit sau lần sửa cuối: `key-page` 2/2. js-builder đang sửa P2-b; còn N2, N4, P1.
- 2026-12-23: P2-b đã sửa ở `cart-page.js` (ghi câu "added" lúc bấm; giữ focus ở danh sách khi có lần vẽ lại sau): H1–H4 ĐẠT, có trước/sau. Đang chạy: functional-qa N2 + P1; code-reviewer xem đoạn sửa. Còn N4.
- 2026-12-23: T03b N2 ĐẠT 12/12 (Chromium 1440). P1: CLS ĐẠT, cao nhất 0,0112 (trang sản phẩm, 375; dòng "Added to cart" đẩy Buy it now 26 px); vế so request với `dev` CHƯA KIỂM (cần theme thứ hai chạy `dev`; bằng chứng phụ: diff 02b/03b không thêm chỗ nạp file nào) → nợ kiểm. Review đoạn P2-b: 0 P0/P1, 2 P2 (bỏ `opener` khi trang giỏ tự cập nhật; bỏ nhánh `a[href]`), js-builder đang sửa. Còn N4.
- 2026-12-23: 2 P2 cuối của `cart-page.js` đã sửa: J1 (WebKit, trước nhảy về danh sách, sau không), J2, J3 ĐẠT; lead đọc diff. functional-qa đang chạy N4.
- 2026-12-23: N4: vế lỗi ĐẠT 10/10; vế Back CHƯA KIỂM (`pageshow.persisted` = false 8/8 lượt, theme dev gửi `no-store`), số đo sau Back đúng, giả lập persisted=true ĐẠT 4/4 → nợ kiểm, người dùng thử tay trên trình duyệt thật. T03b QUA CỔNG với nợ: Back từ BFCache, P1 vế so request với `dev`, Firefox, cảm ứng, NVDA/VoiceOver; N2 và P1 mới chạy Chromium.
- 2026-12-23: validate_theme sạch 11/11 file trên bản cuối (c063e3a). T07-A1 ĐẠT 21/21, axe 0 vi phạm mọi mức (Chromium 1440, 375). Đang chạy: A2 (a11y-auditor), tài liệu C2 (doc-writer). Còn A3; A4 CHỜ NGƯỜI.
- 2026-12-23: tài liệu C2 đã viết (4 file mới, 16 file cập nhật gồm impact-map); lead soát tên trong code và điền số byte. H6 nói "nghe pageshow một lần", code gắn một listener cấp module sống suốt trang: chấp nhận theo code. Chưa commit, chờ kết quả T07 A2, A3.
- 2026-12-23: T07-A2 ĐẠT cho phần theme (Chromium 1440): mỗi kết quả H7 đúng 1 chuỗi ở 1 vùng, focus không rơi về body, mọi điểm Tab có chỉ báo. Lead quyết: A2 tính trên phần theme; 2 link hCaptcha (`#shop-hcaptcha-badge-container`, Shopify chèn) không tính. Lưu ghi chú không có câu thông báo (H7 không yêu cầu, như trước PRD-20b). CHƯA KIỂM: câu `replaced` (cần mã không dùng chung được), WebKit, Firefox, 375. Đang chạy A3.
- 2026-12-23: T07-A3: 320 và 375 ĐẠT 20/20; 375 chữ 200% KHÔNG ĐẠT 10/10. L1 (PRD-20b): mở ô mã làm cột trang giỏ phình, Checkout bị cắt mép phải. L2 (có từ trước, không khác `dev`): dòng giỏ tràn ngang 538. Lead quyết: sửa cả hai (AA), mỗi lỗi một commit, css-builder đang làm; "danh sách còn cuộn được" = đầu và đáy dòng cuối cuộn tới được, không đòi thấy trọn một lần.
- 2026-12-23: T07-A3 vòng sửa 1 (css-builder), CHƯA COMMIT, CHƯA REVIEW. L1 `cart-discount.liquid` (`width: 100%` cho ô mã): ĐẠT, Checkout mép phải 438 → 328, cỡ chữ thường lệch 0 px. L2 `cart-line-item.liquid` (`--stf-cli-media` co theo chỗ còn lại, `.cart-line-item__actions` xuống dòng): ngăn giỏ hết tràn (538 → 360); trang giỏ CHƯA ĐẠT.
  - Còn lại ở trang giỏ, chữ 200%: `.main-cart__form` (`sections/main-cart.liquid`) lấy min-content của phần tóm tắt. 375: cột 337 px thay vì vừa màn. 768: rộng 936 (như trước khi sửa), cột dòng hàng còn 32 px và ảnh co về 0 (trước cột 208) → L2 không được commit một mình.
  - Hướng sửa vòng 2 (mới thử bằng CSS tiêm, chưa đo cỡ thường), css-builder, file `sections/main-cart.liquid`: < 48em `grid-template-columns: minmax(0, 1fr)`; ≥ 48em `minmax(0, 1fr) clamp(min(var(--stf-size-384), 45%), 35%, var(--stf-size-480))`, `column-gap: min(var(--stf-size-60), 5%)`; tóm tắt `padding: min(var(--stf-space-24), 6%)`. Kết quả thử: 768 rộng 753, 375 cột dòng 280. Phải đo lại C2 (0 px ở cỡ thường, 320/375/768/1440).
  - Xem lại: ảnh sản phẩm ở ngăn giỏ 375 chữ 200% chỉ còn 38 px; phép tính trong `--stf-cli-media` lặp bề rộng của `quantity-input`. Cân nhắc cho dòng hàng xếp dọc thay vì co ảnh.
  - Vòng 2, lead chỉnh hướng trước khi giao: (a) bỏ `clamp` trong `--stf-cli-media`, để lưới tự co: cột ảnh `minmax(0, var(--stf-cli-media))`, cột chữ `minmax(min-content, 1fr)`, không phải lặp số đo của `quantity-input`; (b) 45% và 5% ở ≥ 48em làm đổi bố cục 768 cỡ thường (384 px là ~53% của ~720), nên css-builder chọn ngưỡng sao cho cỡ thường lệch 0 px. 768 chữ 200% ngoài AC-T07-A3, chỉ đòi không kém trước PRD-20b.
  - Vòng 2 xong (css-builder tự đo, CHƯA COMMIT): cỡ thường lệch 0 px ở 8 tổ hợp, so với mốc đo lại cùng giỏ (`t07-before-samecart.json`; mốc cũ `t07-before.json` dùng sản phẩm khác nên không so được). 375 x2: Checkout và ô mã nằm trong cột, 0 phần tử tràn, ảnh 38 px. 768 x2 trang giỏ: 936 → 753, ảnh co về 0 px (ngoài AC; trước đó cột chữ 0). Tóm tắt < 48em thêm `min(space-24, 10%)`. code-reviewer: 0 P0/P1, theme check 0 error, validate_theme 3/3 sạch. Đang chạy: a11y-auditor (a3), doc-writer (4 file docs).
  - Lead quyết phạm vi AC-T07-A3 (U1): đo phần giỏ (`cart-page`, `cart-drawer`); trang rộng 400 ở 375 x2 mà phần tử vượt mép nằm ở header thì không tính, vẫn ghi cả hai số. Một commit cho cả L1 và L2, vì cột form và cột dòng hàng phụ thuộc nhau. P2 `min-width: 0` thừa ở `.cart-line-item__info`: ghi backlog refactor.
  - AC-T07-A3 ĐẠT cho phần giỏ, 30/30 (Chromium; 320, 375, 375 chữ 200%). Theo cả trang: 20/30, 10 ca trượt đều ở chữ 200% vì `.site-header__icons` (224..400), có từ trước; script a3 trả FAIL vì thế. Lead kiểm thêm: Tab xuôi và ngược trong ngăn giỏ chữ 200%, khung dialog dịch 0 px, 0 điểm focus bị che, 0 crash. Auditor gặp 2 lần trang crash khi chạy dồn ba cỡ: chưa rõ nguyên nhân, không tái hiện ở các lượt sau. T07 QUA CỔNG, nợ: A4 (NVDA/VoiceOver), câu `replaced`, WebKit, Firefox, cảm ứng.
  - Trang rộng 400 ở 375 chữ 200% còn cả khi đã sửa cột, giống `/`: nghi header, không do giỏ (đã ở backlog).
