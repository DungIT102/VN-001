# _product-buy-buttons.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-buy-buttons.liquid`
Liên quan: [product-form-liquid.md](product-form-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [main-product-loader-js.md](main-product-loader-js.md) · [product-form-js.md](product-form-js.md) · [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [sticky-buy-liquid.md](sticky-buy-liquid.md) · [sticky-buy-js.md](sticky-buy-js.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-buy-buttons.md` · spec `docs/specs/product-buy-buttons.md`

Block riêng tư (tên bắt đầu bằng `_`), viết tay, PRD-17c. Nó là vùng "mua hàng" của trang sản phẩm: số lượng, "Add to cart", nút thanh toán nhanh (ví) và form người nhận gift card. Block **không tự dựng form**: nó đọc 5 setting rồi gọi `render 'product-form'` và, từ PRD-19c, [`render 'notify-form'`](notify-form-liquid.md) (mục 1b), và từ PRD-19d, `render 'sticky-buy'` (mục 1c). Chỉ `sections/main-product.liquid` gọi nó (khối thường `buy_buttons` từ PRD-30, trước đó là static block `buy-buttons`). Khi khách đổi biến thể, `main-product.js` thay cả phần tử `data-product-region="buy"` bằng bản mới lấy từ Section Rendering API.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư, kéo được (PRD-30; trước là static), không block con |
| Nơi dùng | `sections/main-product.liquid` → `templates/product.json` (mọi `/products/*`) |
| Mã PRD | PRD-17c · 19c · 19d · 27 |
| JS | Không trong block. Hành vi ở `assets/main-product.js` (thay vùng `buy`), `assets/product-form.js` (Add, +/−), `assets/main-product-loader.js` (nạp lúc có ý định) |
| CSS | Block KHÔNG có `{% stylesheet %}`/`{% style %}` (đo T06: đóng góp 0 B). Toàn bộ nằm ở `{% stylesheet %}` của `snippets/product-form.liquid` (tầng 3) |
| Setting | 5 checkbox (19c thêm `show_notify`, 19d thêm `show_sticky_bar`) |
| Ngân sách (Biên bản §0, 2026-12-14) | JS lúc tải ≤ 7.220 B gzip (đo 7.211); CSS tăng ≤ 2.050 B min (đo +1.988); DOM block ≤ 20 node, không tính node Shopify sinh và `quantity-input` (đo T01: 26 tổng, ~8 tự viết) |

**Trách nhiệm duy nhất:** đọc setting của merchant, chọn biến thể mặc định, đặt id form và id prefix, đặt gốc `data-product-region="buy"`. Mọi markup mua hàng thuộc về `product-form`.

## 0b. Trước khi sửa tay
- Nguồn sự thật: file thật. Ba tên là hợp đồng: `data-product-region="buy"` (host tìm để thay), id form `ProductForm-<section.id>` (radio của [picker](_product-variant-picker-liquid.md) trỏ `form=` tới đúng id này), và 5 setting id (mục 2).
- **Bẫy:** đổi chuỗi `'ProductForm-'` ở block mà quên picker: radio không còn thuộc form, chọn biến thể xong Add vẫn gửi biến thể cũ, không báo lỗi.
- Đổi tên `data-product-region="buy"`: host bỏ qua vùng thiếu (không ném lỗi), nên đổi biến thể xong khu mua không cập nhật mà trang không báo gì.

## 1. Vì sao chọn static block + `product-form` dùng lại
**PRD-30 (2026-12-26):** khối nay kéo, ẩn, xóa được; phần "static" dưới đây là lịch sử, phần dùng lại `product-form` vẫn đúng. Cả vùng `buy` lẫn thanh mua dính nằm giữa hai dấu `<!-- main-product:buy -->`: thêm khối hai lần thì section chỉ giữ bản đầu, vì id và form chỉ dành cho một bản. **Đổi dấu phải đổi cả bốn file**, xem [main-product-liquid.md](main-product-liquid.md) mục 3.6.

Chép từ Biên bản chốt 2026-12-14 (`docs/plans/product-buy-buttons.md` §0); không thêm suy diễn.

**Vấn đề.** PDP chưa có nút mua. Yêu cầu Theme Store: "Buy it now" trên trang sản phẩm phải dùng `payment_button`, và tài liệu Shopify chỉ cho `payment_button` trên `form` của product form (tag `{% form 'product' %}`). Form thô `<form>` của quick view không đáp ứng.
**Giải pháp.** Phương án A: static block `_product-buy-buttons` trong `main-product`, render lại `snippets/product-form.liquid`; snippet đổi sang `{% form 'product', product, id: form_id, … %}` và có tham số `use_payment_button` (PDP: `payment_button`; quick view: nút `return_to` như cũ).
**Ưu.** Qua yêu cầu Theme Store; một snippet form cho cả quick view và PDP; JS lúc tải gần như không đổi (chỉ loader, +191 B so với 7.020: xem mục 7).
**Nhược.** Sửa file dùng chung nên phải kiểm hồi quy quick view (đã kiểm AC-T04-N3, AC-T02-N2). Script ví của Shopify làm tụt điểm Lighthouse "gần store thật" mobile (85; điểm cổng đã chặn script đó). Kiểu nút ví chỉ chỉnh được một phần nên hơi lệch ảnh thiết kế.
**Cách khác đã cân nhắc** (Biên bản chốt, bảng Được/Mất):
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A (chọn): block + snippet dùng lại | qua Theme Store, một snippet form | sửa file dùng chung, kiểm hồi quy quick view | Có |
| Form riêng trong block | không đụng quick view | lặp markup/logic (§0.5 luật 4, P1) | Không |
| Nút "Buy it now" tự dựng trên PDP | không script ví | trái Biên bản 12-12 và yêu cầu Theme Store | Không |

## 1b. PRD-19c (2026-12-22): Notify me và `data-sold-out`
| Ca (`show_notify` bật) | Trong vùng `buy` |
|---|---|
| Biến thể tồn tại và hết hàng | Khách thấy chỉ `notify-form`. `product-form` vẫn được in, nằm trong `<div hidden>` (từ FIX-51, mục 1d); không ví |
| Còn hàng | `product-form`; phía trên là khung kết quả nếu URL là trang quay về sau khi gửi |
| Tổ hợp không tồn tại (`variant` rỗng) | `product-form` như cũ (Sold out), không nút Notify me; vẫn có thể hiện khung kết quả |

Tắt `show_notify`: như trước 19c. Vùng mang `data-sold-out` khi biến thể hết hàng hoặc không tồn tại (không phụ thuộc `show_notify`); `main-product.js` đọc nó để báo "Sold out". Id form Notify: `NotifyForm-<section.id>`.

Từ FIX-51, form `ProductForm-<section.id>` luôn có trong trang, nên radio của picker (`form=`) luôn có form chủ, kể cả khi hết hàng.

## 1c. PRD-19d: thanh mua dính
- **Vấn đề.** Cuộn qua nút mua thì khách không còn chỗ bấm mua. Thanh cần `show_notify` và `show_sticky_bar`, mà section không đọc được setting của block.
- **Giải pháp.** Khi `show_sticky_bar` bật, block `render` [`sticky-buy`](sticky-buy-liquid.md) NGAY SAU phần tử vùng `buy` (không nằm trong vùng đó), truyền `buy_product`, `buy_variant`, `block.settings.show_notify`, `buy_form_id`, `notify_form_id`.
- **Ưu.** Thanh dùng đúng form và id của block; vùng `buy` và vùng `sticky` được thay độc lập.
- **Nhược.** Ẩn block thì mất cả thanh. Block nay làm thêm việc gọi thanh mua (xem Câu hỏi mở).
- **Cách khác.** Đặt ở section: loại vì lý do setting ở trên (task T01b, LƯU Ý 1).

## 1d. FIX-51 (2026-12-24): form mua luôn được in, ẩn khi Notify me thay chỗ
- **Vấn đề.** App gói định kỳ gắn vào form mua đúng một lần, lúc trang tải. Mở thẳng link biến thể hết hàng thì trước đây trang không có form (`show_notify` bật) hoặc form không có ô `id` (tắt). App ném lỗi, khối app đứng ở cỡ cũ, giỏ nhận hàng mua một lần. Đã tái hiện trên Chromium (`docs/plans/fix-sold-out-entry.md`).
- **Giải pháp.** Block luôn render `product-form`, bọc trong một `<div>`; `div` này có `hidden` khi `notify_replaces_form`. Phần ô `id` nằm ở [product-form-liquid.md](product-form-liquid.md) mục 4.6.
- **Bẫy: đừng đặt `hidden` lên `<form>`.** `main-product.js` giữ phần tử `<form>` của lần tải đầu và không chép thuộc tính mới sang, nên `hidden` trên form sẽ dính lại khi khách đổi sang biến thể còn hàng. `div` bọc thì được thay cùng vùng `buy`.
- **Ưu.** Sửa được cả hai trường hợp, không đổi logic JS. Số lượng khách đã chọn được giữ khi đi qua biến thể hết hàng (trước đây về 1 khi `show_notify` bật).
- **Nhược.** Thêm ít DOM ẩn khi hết hàng. Script đếm nút hay form trong vùng `buy` phải loại phần nằm trong `[hidden]`.
- **Cách khác.** Hướng ban đầu là in một form ẩn riêng chỉ để app gắn vào; lead thay bằng cách trên vì sửa được cả khi `show_notify` tắt.
- **Đã kiểm:** `product-app-sold-entry.cjs`, `show_notify` bật và tắt, Chromium, Firefox, WebKit. Phần ẩn không vào thứ tự Tab, axe 0, 0 `id` trùng (Chromium).
- **CHƯA KIỂM:** app Subscriptions thật trong theme editor (E24, `docs/tasks/editor-debts.md`); thanh mua dính và Buy it now sau khi sửa; đo riêng số request.

## 2. Setting
Lý do thêm 3 setting cấp block đầu tiên (PRD-17c: `show_quantity`, `show_dynamic_checkout`, `show_gift_card_recipient`) (CLAUDE §0.2): bật/tắt theo từng trang sản phẩm, setting toàn cục không biểu diễn được (kế hoạch §4). Bỏ có chủ đích (Biên bản §0 mục 1): "Add spacing around selector" (khoảng cố định `--stf-space-8`), "Button style Outline/Solid" và 4 ô màu (màu theo color scheme).

| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `show_quantity` | Hiện ô số lượng với nút −/+ | **bật**/tắt | truyền `show_quantity` cho `product-form`; ẩn tự động khi sản phẩm hết hàng hoàn toàn (`product.available` false) | Ngay |
| `show_dynamic_checkout` | Hiện nút thanh toán nhanh (Shop Pay, v.v.) | **bật**/tắt | truyền `show_dynamic`; cùng `use_payment_button: true` thì in `{{ form \| payment_button }}` | Ngay |
| `show_gift_card_recipient` | Form người nhận cho gift card | **bật**/tắt | truyền `show_gift_card_recipient`; chỉ có tác dụng khi `product.gift_card?`; bật thì KHÔNG in nút ví (form người nhận không hỗ trợ ví, tài liệu Shopify) | Ngay |
| `show_notify` | "Notify me" cho biến thể hết hàng; email tới cửa hàng, không tự báo khách | **bật**/tắt | gọi `notify-form`; khi hết hàng thì `product-form` bị ẩn (mục 1d) | Ngay |
| `show_sticky_bar` | Thanh mua dính ở đáy màn hình, hiện sau khi cuộn qua nút mua ("Show sticky buy bar") | **bật**/tắt | gọi `sticky-buy` | Ngay |

Lý do `show_sticky_bar` (kế hoạch §4, task mục 3.6): setting mới, bật sẵn nên cửa hàng cập nhật theme là thấy thanh. Khóa dịch: `product_buy_buttons.settings.show_sticky_bar.{label,info}`.

Tham số cứng block truyền (không phải setting): `use_payment_button: true`, `show_variant_fallback: true`, `show_added_note: true` (PRD-20b: dòng "Added to cart" cạnh nút, xem [product-form-liquid.md](product-form-liquid.md)), `show_payment_terms: true` (banner trả góp, xem ngay dưới), `form_id: 'ProductForm-<section.id>'`, `id_prefix: 'MainProduct-<section.id>'`.

**`show_payment_terms` là tham số, không phải setting** (PRD-27, 2026-12-25). Merchant không thấy nó trong theme editor. Block luôn truyền `true`; mặc định của `product-form` là `false` và quick view không truyền, nên quick view không có banner.

| Câu hỏi | Trả lời |
|---|---|
| In gì | `<div class="product-form__terms">{{ form \| payment_terms }}</div>`: banner trả góp Shop Pay, dưới các nút, trong form mua |
| Khi nào in | Chỉ khi biến thể còn hàng. Cửa hàng hay mức giá không đủ điều kiện thì Shopify không in thẻ `shopify-payment-terms`, và CSS ẩn khối rỗng |
| Vì sao không có setting | Shopify tự không in gì khi không đủ điều kiện; bật tắt nằm ở Shopify Payments (`docs/plans/product-installments.md`) |
| Vì sao đặt trong form mua, CSS, số đo | [product-form-liquid.md](product-form-liquid.md) mục 4.7 |

**CHỜ NGƯỜI:** banner thật và bảng chi tiết thật. Cửa hàng thử không đủ điều kiện, nên mới kiểm bằng thẻ giả.

Khóa dịch schema: `product_buy_buttons.name`, `product_buy_buttons.settings.{show_quantity,show_dynamic_checkout,show_gift_card_recipient}.{label,info}` (trong `locales/en.default.schema.json`). Chỉ có `en.default*`.

## 3. Cấu trúc HTML
```
div.product-buy-buttons[data-product-region="buy"]  (+ block.shopify_attributes)
├─ render 'notify-form'   (khi show_notify bật; có thể không in gì)
└─ div  (có hidden khi Notify me thay thế) > render 'product-form'
     └─ form#ProductForm-<section.id>.product-form[data-product-form]   (do {% form 'product' %})
          ├─ input[name=id] ẩn · (noscript > select[name=id])
          ├─ (quantity-input) · (fieldset gift card)
          ├─ .product-form__actions → button[name=add] · .product-form__added · (.product-form__payment)
          └─ .product-form__terms   (banner trả góp, mục 2)
sticky-buy.sticky-buy   (anh em của div.product-buy-buttons; chỉ khi show_sticky_bar bật)
├─ div[data-product-region="sticky"] > div.sticky-buy__bar[role="group"]
│    ├─ (img.sticky-buy__media) · .sticky-buy__info · (button.sticky-buy__options)
│    └─ button.sticky-buy__button   (còn hàng: form="ProductForm-<section.id>")
└─ script[type="module"]   (sticky-buy.js)
```
- Ruột form ở trên là lúc biến thể còn hàng; phần trong ngoặc tròn chỉ in khi đủ điều kiện. Hết hàng thì form chỉ còn ô `id` bị `disabled`, `quantity-input` (nếu giữ) và nút "Sold out". Nguồn: file block này, `snippets/product-form.liquid`, `snippets/sticky-buy.liquid`.
- Gốc là `div`, không phải `section`/`aside`: vùng này không phải landmark, chỉ là mốc để host thay.
- Class `product-buy-buttons` hiện **không có luật CSS** nào (Grep trong `blocks/`, `snippets/`, `assets/base.css`): nó chỉ là móc nhận biết. Khoảng cách giữa picker và vùng mua đến từ bố cục của `main-product`. Chưa xác minh bằng ảnh ở mọi viewport (design-fidelity-qa kiểm khoảng ở T02).

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung | Nhà |
|---|---|---|
| 1 base.css | focus ring `:focus-visible` 2px offset 2, reset input/fieldset | `assets/base.css` |
| 2a | `--stf-bh`, `--stf-button-*`, `--stf-ff-button`… | `snippets/css-variables.liquid` |
| 3 | lưới form, nút, ví, Sold out, gift card | `snippets/product-form.liquid` (xem [product-form-liquid.md](product-form-liquid.md) mục 3) |
| 4 / 5 | không có | block không khai |

**Vì sao không có CSS ở block:** kế hoạch §6 xếp "lưới stepper + ADD + hàng mua ngay, giữ chỗ payment button, Sold out, focus" vào tầng 3 (snippet sở hữu markup thì sở hữu CSS). Mục "khoảng cách block trong cột (tầng 4)" của kế hoạch cuối cùng không cần luật: T06 đo block đóng góp 0 B.

## 5. JavaScript
Block không có JS. Ba file JS dùng chung chạm vào vùng này:
| File | Việc với vùng `buy` | Ghi |
|---|---|---|
| `assets/main-product-loader.js` | nghe `pointerdown`/`focusin`/`change` trong `picker` và `buy`; giữ submit và phát lại cú +/− cuối trong lúc host nạp | nạp cho mọi sản phẩm (đã bỏ điều kiện `has_only_default_variant`) |
| `assets/main-product.js` | `REGIONS = ['info','picker','buy']`; `buy` tùy chọn (vùng thiếu thì bỏ qua); nạp `product-card.js` lười nếu thiếu `window.productCardQuickAdd` | |
| `assets/product-form.js` | Add, +/−, `syncMinState` | dùng chung với quick view |

Vì sao `buy` tùy chọn: block có thể bị ẩn trong theme editor, hoặc phản hồi SRA có thể không có vùng; khi đó picker vẫn phải chạy (kế hoạch T03 LƯU Ý 3).

Byte (gzip, báo cáo T06, `js-size.cjs` 2026-12-14): lúc tải 7.211 B / trần 7.220 (loader 933 B min, 503 B gz). Nạp lười, ghi riêng, không cộng trần: `main-product.js` 2.178 min / 1.003 gz; `product-form.js` 2.302 / 1.106; `product-card.js` 3.303 / 1.283.

## 6. Khả năng truy cập
Nguồn: báo cáo T07 (a11y-auditor 2026-12-14). Điều kiện: Chromium, Playwright + axe-core (wcag2a/2aa/21aa/22aa + best-practice), `settle()` trước axe, trang `/products/qa-three-options` và `/products/qa-sold-out`.
| Trạng thái | axe vùng mua | axe cả trang |
|---|---|---|
| Nghỉ 1440 / 375 | 0 / 0 | 0 / 0 |
| Focus ở Add (sau Tab) 1440 / 375 | 0 / 0 | 0 / 0 |
| Sold out 1440 / 375 | 0 / 0 | 0 / 0 |
| 320×568 và 320×256 (≈ 400 % của 1280) | 0 | 0, không cuộn ngang (scrollWidth 305/320) |

- Thứ tự Tab: − (aria-disabled, vẫn focus được) → ô số → + → Add to cart → Buy it now → ra khỏi vùng. Vòng focus 2px solid rgb(17,17,17).
- Vùng chạm đo: 1440 −/ô/+ 40×42, Add 519×44, Buy now 649×44; 375: −/ô/+ 40×38, Add 190×40. Đạt 2.5.8 (≥ 24). **P2:** dưới 44×44 khuyến nghị (theo `--stf-bh`), dời backlog.
- Sold out dùng `disabled` gốc nên không nằm trong thứ tự Tab; trạng thái là chữ, không chỉ màu (1.4.1).
- **CHƯA KIỂM:** gift card (store chưa có sản phẩm gift card; AC-T04-A2 nợ kiểm), forced-colors thật, Firefox/WebKit. **CHỜ NGƯỜI:** NVDA/VoiceOver (AC-T07-A2, danh sách 8 mục trong báo cáo).

## 7. Hiệu năng
Nguồn: báo cáo T06. Điều kiện: `/products/qa-three-options`, theme 192303628584, Lighthouse 13.6.0, Chromium headless 159, mobile mặc định và desktop, chạy lạnh tuần tự, trung vị 3 lượt; "THEME" = chặn script nền tảng Shopify (CLAUDE §1).
| Cấu hình | Thiết bị | Perf | A11y | LCP (ms) | TBT (ms) | CLS |
|---|---|---|---|---|---|---|
| THEME | mobile | 100 | 100 | 1503 | 0 | 0 (max 0,0005) |
| THEME | desktop | 100 | 100 | 405 | 0 | 0,0004 |
| Gần store thật (tham khảo, không phải cổng) | mobile | 85 | 100 | 1041 | 583 | 0 |
| Gần store thật (tham khảo) | desktop | 100 | 100 | 453 | 31 | 0,0002 |

| Ngân sách | Trần | Đo |
|---|---|---|
| JS lúc tải gzip | ≤ 7.220 B | 7.211 B |
| CSS tăng so `dev` (min, tổng T02+T04) | ≤ 2.050 B | +1.988 B (product-form +2.245, quantity-input +119, picker −376, block 0) |
| Liquid mỗi file (`shopify theme profile`) | ≤ 10 ms | block 4,17 / 1,11 / 1,15 ms (3 lượt; lượt lạnh đầu cao nhất) |

- Mobile "gần thật" 85 do TBT 583 ms từ script Shopify (shop-js, wpm, web-pixels), ngoài tầm theme (CLAUDE §1).
- Lượt lạnh đầu mobile LCP 2,7–3,0 s do cache CDN lạnh; LCP là ảnh sản phẩm, không liên quan nút mua.
- **CHƯA KIỂM:** CLS khi nút ví THẬT (Shop Pay/PayPal) đã hydrate: store dev chưa bật cổng thanh toán, chỉ xác nhận container + skeleton `shopify-payment-button` và `accelerated-checkout.css`.
- Loader: 7.020 → 7.211 B (+191). Biên bản đã nới trần hai lần (+120 → +140 → ≤ 7.220) vì loader phải giữ cơ chế thử lại và phát lại cú bấm +/− đầu (lỗi lộ ở T03).

## 8. Trạng thái và nội dung biên
| Trạng thái | Kết quả | Nguồn |
|---|---|---|
| Biến thể đang chọn hết hàng, `show_notify` bật (19c) | Khách chỉ thấy Notify me; form mua nằm trong `div[hidden]`, ô `id` bị `disabled` | T01a-N2; FIX-51 N2 |
| Biến thể đang chọn hết hàng, sản phẩm còn, `show_notify` tắt | stepper giữ, "Sold out" `disabled` cùng kích thước nút Add (chênh 0 px), không ví | AC-T04-N1 ĐẠT |
| Sản phẩm hết hàng hoàn toàn | `show_notify` bật: Notify me; tắt: không stepper, chỉ "Sold out" | AC-T04-N2 (qua `qa-sold-out`) |
| Sản phẩm 1 biến thể | không in `noscript` select (`has_only_default_variant`) | `product-form` |
| Gift card + `show_gift_card_recipient` bật | form người nhận, **không** ví | AC-T04-N4: NỢ KIỂM |
| Tắt `show_quantity` / `show_dynamic_checkout` | không in stepper / không ví | AC-T01-N3 |
| Block ẩn trong editor | host bỏ qua vùng `buy`, picker chạy | AC-T03-N3 |
| `show_sticky_bar` tắt (19d) | 0 `sticky-buy`, không tải `sticky-buy.js` | T01b-N1, T03b-P1 |
| Store chưa bật cổng thanh toán | ví không hiện thật; kiểm bằng có/không phần tử `.shopify-payment-button` | kế hoạch §12 |
| Không JS | form POST `/cart/add`; select noscript nằm SAU input `id` ẩn nên thắng (trường `id` cuối) | AC-T01-N2 / mục 7 của task |

## 9. Phạm vi ảnh hưởng
19d: block gọi thêm `snippets/sticky-buy.liquid` (nơi gọi duy nhất), snippet này nạp `assets/sticky-buy.js`.

Block chỉ có `main-product` gọi (Grep `_product-buy-buttons`: `sections/main-product.liquid`, khai trong `blocks` và preset). Nó kéo theo `snippets/product-form.liquid` và `snippets/quantity-input.liquid`, dùng chung với quick view và giỏ: xem [impact-map.md](impact-map.md) mục PRD-17c. Template `product.json` ảnh hưởng mọi `/products/*`.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error. Theme dev tải block lên không "Failed to upload".
2. `/products/<nhiều biến thể>`: đúng 1 `form#ProductForm-<section.id>[data-product-form]`; mọi radio của picker có `form` = id đó; 1 `input[name=id]` ẩn.
3. Bật `show_quantity` và `show_dynamic_checkout`, sản phẩm không phải gift card, biến thể còn hàng: có stepper, Add, `.shopify-payment-button` trong form; tắt `show_dynamic_checkout`: 0 phần tử ví; 0 `button[name=return_to]` trên PDP.
4. Đổi biến thể: URL có `?variant=<id>`, `input[name=id]` = biến thể mới, khu mua đổi không tải lại; số lượng giữ lại.
5. `/products/qa-sold-out` ở 1440 và 375: `show_notify` bật: 1 nút Notify me, 0 nút mua nhìn thấy, 1 `form[data-product-form]` trong `div[hidden]`; tắt: "Sold out" `disabled`, 0 stepper, 0 `div[hidden]` bọc form. Cả hai: `input[name=id]` có `disabled`. Axe 0 vi phạm ở cả hai viewport.
6. Tắt JS, chọn biến thể ≠ mặc định ở select noscript, qty 2, Add: `/cart.js` có đúng biến thể, qty 2.
7. `node tools/qa/js-size.cjs`: JS lúc tải ≤ 7.220 B gzip. CSS tăng ≤ 2.050 B min. `node tools/qa/stylesheet-comments.cjs`: 0 chú thích.
8. Quick view mở từ trang collection: vẫn có nút `return_to`, 0 `.shopify-payment-button` (hồi quy).
9. `show_sticky_bar` bật: đúng 1 `sticky-buy`, nút "Add to cart" của nó có `form` = `ProductForm-<section.id>`. Tắt: 0 `sticky-buy`.
10. (FIX-51) `node qa/product-app-sold-entry.cjs <app-block.js>` (từ `tools/`; cách lấy `app-block.js` ghi trong `tools/qa/README.md`): mã thoát 0.
11. (PRD-27) HTML thô của biến thể còn hàng: đúng 1 `product-form__terms` trong `[data-product-form]`. Biến thể hết hàng: 0. `/products/<handle>?section_id=quick-view`: 0.

Cập nhật tài liệu này khi: đổi setting id hoặc mặc định, đổi id form hoặc `data-product-region`, block được thêm stylesheet, store có sản phẩm gift card để trả nợ kiểm, hoặc ví thật đã bật để đo CLS.

## Câu hỏi mở
- Designer (spec mục 14, mặc định đã dùng, chưa xác nhận): mobile (Q1), chữ dài (Q2), khoảng 8 giữa các phần tử (Q4), IN HOA bằng CSS (Q5), chuyển động (Q6), focus 2px offset 2 (Q8), hình disabled/loading/lỗi (Q9), stepper ẩn khi mọi biến thể hết (Q11).
- Lệch có chủ đích so với ảnh (người dùng "ok" 2026-12-14): bo góc nút 6px, chữ nút thường/Regular, viền stepper theo scheme. Designer chưa xác nhận hình ví Shopify (Q3).
- Class `product-buy-buttons` chưa có luật CSS nào: có cần giữ chỉ làm móc? Lý do chưa được ghi nhận; hỏi liquid-builder.
- Block có `{% doc %}` ghi "id matches the one the variant picker points to": ràng buộc id hai nơi (block và picker) chưa có test tự động.
- 19d: block vừa dựng vùng mua vừa gọi thanh mua dính. Có cần tách không? Hỏi lead/code-reviewer.
