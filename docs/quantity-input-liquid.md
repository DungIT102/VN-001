# quantity-input.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/quantity-input.liquid`
Liên quan: [cart-line-item-liquid.md](cart-line-item-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [product-form-liquid.md](product-form-liquid.md) · [product-form-js.md](product-form-js.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet render ô số lượng: ô `<input type="number" name="updates[]">` (hoặc tên khác qua tham số `name`, PRD-14) và, tùy chọn, hai nút −/+. Viết tay, tầng 3. Được thiết kế để PRD-08 (trang sản phẩm) dùng lại (kế hoạch §2); nay `cart-line-item` và `sections/quick-view.liquid` gọi.

## 0. Trước khi sửa tay
Nguồn sự thật: file thật. `data-quantity-input`, `data-quantity-field`, `data-quantity-action` là hợp đồng với [cart-drawer-update-js.md](cart-drawer-update-js.md).

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `quantity` | number | có | — | Số lượng hiện tại (`value`) |
| `product_title` | string | có | — | Tên SP; nằm trong tên truy cập của ô và nút |
| `key` | string | có | — | `item.key`; làm id ô số duy nhất theo dòng |
| `id_prefix` | string | không | `'CartLine'` | Tiền tố id; id = `<prefix>-Quantity-<key>` |
| `stepper` | boolean | không | `false` | In nút −/+ (`type="button"`, không chức năng nếu không JS) |
| `min` | number | không | `0` | `min` của ô; 0 nghĩa là xóa dòng |
| `error_id` | string | không | — | Id đoạn lỗi; in `aria-describedby` |
| `name` | string | không | `'updates[]'` | PRD-14. `name` của ô số (`q_name`, được `escape`). Giữ mặc định cho form cập nhật giỏ; truyền `'quantity'` cho form thêm giỏ (`/cart/add`) |
| `mark_min` | boolean | không | `false` | PRD-17c. Cùng `stepper`: khi `quantity <= min` (`q_min`), nút "−" in `aria-disabled="true"` (**không** `disabled`, để vẫn nhận focus). Không truyền: markup byte-giống trước 17c |

**Đã gỡ (FIX-59, 2026-12-25):** tham số `max`, vì không nơi nào truyền. Truyền `max` bây giờ không báo lỗi, chỉ không có tác dụng. `assets/product-form.js` vẫn đọc `field.max`; ô không có `max` thì nó hiểu là không giới hạn.

**Cùng đầu ra khi không truyền `name`:** `assign q_name = name | default: 'updates[]'` nên cart-drawer, `/cart` và cart-line-item in byte-giống bản trước (AC T06-P2: quantity-input giống byte `dev`, CLS 0).
**Bẫy.** Quên truyền `name: 'quantity'` ở form thêm giỏ: ô gửi `updates[]` thay vì `quantity` tới `/cart/add`, nên số lượng người dùng chọn không tới được giỏ và không có lỗi (hành vi của `/cart/add` với `updates[]` chưa xác minh bằng thử; đây là suy ra từ tên trường).

## 2. Nơi gọi (Grep 2026-12-11)
- `snippets/cart-line-item.liquid` (truyền `quantity, product_title, key, id_prefix, stepper, error_id`; không truyền `min`, `name`) — dùng cho drawer và `/cart`.
- `snippets/product-form.liquid` (PRD-17r, Grep 2026-12-12): `quantity: 1, product_title: product.title, key: product.id, id_prefix: id_prefix, name: 'quantity', min: 1, stepper: true`, chỉ khi `show_quantity` bật và biến thể còn hàng. Nơi gọi `product-form`: hiện chỉ `sections/quick-view.liquid` (`id_prefix: 'QuickView'` → id `QuickView-Quantity-<product.id>`); trang product (17a–17d) sẽ thêm sau. Trước PRD-17r section quick view gọi thẳng snippet này (PRD-14). Nút −/+ do `assets/product-form.js` điều khiển (`stepQuantity`, đọc `data-quantity-*`), không phải `cart-drawer-update.js`.
- **PRD-17c (Grep 2026-12-14):** `snippets/product-form.liquid` gọi hai lần (nhánh còn hàng, nhánh hết hàng giữ stepper `keeps_stepper`), cả hai với `mark_min: use_payment_button`. Nghĩa là PDP (`use_payment_button: true`) có "−" `aria-disabled` ở min; quick view (`use_payment_button` không truyền) và giỏ không. `snippets/cart-line-item.liquid` (dòng `render 'quantity-input'`) **không truyền `mark_min`** nên drawer và `/cart` giữ markup cũ (AC-T04-N5). `sections/quick-view.liquid` không gọi trực tiếp snippet này, đi qua `product-form`.
Ví dụ (cart-line-item):
```liquid
{% render 'quantity-input', quantity: item.quantity, product_title: item.product.title, key: item.key, stepper: true %}
```

## 3. Hợp đồng DOM
| Phần tử | Thuộc tính |
|---|---|
| Gốc | `div.quantity-input[data-quantity-input]` |
| Nút − | `button[type=button].quantity-input__button--minus[data-quantity-action="decrease"]`, `aria-label` = `cart.line.decrease` kèm `product`; thêm `aria-disabled="true"` khi `mark_min` và `quantity <= min` |
| Ô số | `input#<prefix>-Quantity-<key>[type=number][name="updates[]"][inputmode=numeric][data-quantity-field]`, `min`, `value`, `aria-describedby` |
| Nút + | `data-quantity-action="increase"`, `aria-label` = `cart.line.increase` |
| Nhãn ô | `<label class="visually-hidden" for=…>` = `cart.line.quantity` kèm `product` |

## 4. Quyết định
### 4.1 Ô số có `name="updates[]"` nằm trong form giỏ
- **Vấn đề.** Đường không JS ở `/cart` cần gửi số lượng bằng form.
- **Giải pháp:** `updates[]` là cách form giỏ của Shopify nhận số lượng theo thứ tự dòng, đi với nút "Update cart" (Biên bản T01).
- **Ưu:** hoạt động không JS. **Nhược (bẫy):** `updates[]` theo THỨ TỰ dòng, nên thứ tự `<li>` phải khớp `cart.items`; JS thì dùng `key` chứ không dùng `updates[]`.
- **Cách khác:** `formaction` tới `routes.cart_change_url` cho từng nút −/+ (kế hoạch §5): không tìm được tài liệu Shopify → nút −/+ chỉ có ở drawer (JS).

### 4.2 −/+ là `type="button"`
Để Enter trong form không kích hoạt. `cart-drawer.js` chặn mọi `submit` trừ `name="checkout"`, và update.js chặn Enter trên ô số rồi tự commit (xem [cart-drawer-update-js.md](cart-drawer-update-js.md) mục 3).

### 4.3 `inputmode="numeric"` và `type="number"` cùng nhau
Bàn phím số trên điện thoại. Chưa có ghi nhận lý do riêng cho cặp này; hành vi spinner bị ẩn bằng CSS.

### 4.4 Nút "−" ở số lượng tối thiểu: `aria-disabled`, không `disabled` (PRD-17c)
**Vấn đề.** Thiết kế (spec 4) vẽ glyph "−" mờ khi số lượng = tối thiểu. Nếu dùng `disabled` thật, nút rời khỏi thứ tự Tab; khi người dùng đang focus "−" và bấm tới min, focus bị mất (WCAG 2.4.3).
**Giải pháp.** Biên bản chốt 2026-12-14 (phương án A): `aria-disabled="true"` + mờ, vẫn nhận focus. Trạng thái đầu in qua tham số `mark_min` (giỏ không truyền, không đổi); `assets/product-form.js` (`syncMinState`, nạp lười) cập nhật khi số đổi: `aria-disabled` chỉ được đồng bộ **nếu nút đã mang thuộc tính này từ server** (`hasAttribute`), nên giỏ và quick view không bao giờ bị đổi. Enter/Space trên nút "−" ở min không đổi số (đo T07: 1 → 1, focus giữ trên nút).
**Ưu.** Giữ focus (2.4.3); markup giỏ và quick view không đổi; không thêm JS lúc tải.
**Nhược.** (1) `aria-disabled` không chặn sự kiện: việc "bấm không đổi số" là do `stepQuantity` trong `product-form.js` kẹp giá trị bằng `Math.max(min, …)`, không phải trình duyệt và không đọc `aria-disabled`; **bẫy:** gọi snippet với `mark_min` ở nơi không nạp `product-form.js` thì "−" trông tắt mà không đồng bộ khi số đổi. (2) Glyph mờ bằng `--stf-opacity-50`, không phải màu #B9BBBF của spec (không có token, CM12): lệch có chủ đích. (3) NVDA/VoiceOver đọc trạng thái "unavailable" chưa kiểm (CHỜ NGƯỜI, AC-T07-A2 mục 2).
**Cách khác đã cân nhắc.** Biên bản chọn "phương án A" nhưng không liệt kê B/C; lý do loại `disabled` thật chỉ có ở trên (mất focus). Cần hỏi lead nếu muốn bảng Được/Mất đầy đủ.

## 5. CSS (tầng 3)
| Quy tắc | Vì sao |
|---|---|
| `.quantity-input` cao `--stf-size-32`, viền `--stf-border-thin` `--stf-input-border`; rộng = 32 + 40 + 32 + 2 = 106 (ở chữ 12px; khoảng 115 trên iOS, xem hàng ô số) | FR-CD-2: thiết kế 105 (không token) |
| `.quantity-input__button` 32 rộng, icon `--stf-icon-size: var(--stf-size-16)` | Vùng chạm ≥ 24×24 |
| `.quantity-input__field` rộng `max(var(--stf-size-40), 4.5ch)`, `background: transparent`, `appearance: textfield`, ẩn spin | Nền: base.css cho `input` nền đục. Rộng (FIX-41): xem đoạn dưới bảng |
| `scroll-margin-block: var(--stf-space-8)` | WCAG 2.4.7 trong vùng cuộn của overlay-dialog |
| Hover nền `--stf-scheme-bg-secondary` trong `@media (hover: hover)`, chỉ `.quantity-input__button:not([aria-disabled='true']):hover` | Hover chỉ trên thiết bị có hover; nút "tắt" không phản hồi hover |
| `.quantity-input__button[aria-disabled='true']` → `opacity: var(--stf-opacity-50)`, `cursor: not-allowed` | PRD-17c: glyph mờ gần nhất với #B9BBBF của spec (token không có). Điều khiển bị vô hiệu được miễn 1.4.11; trạng thái còn lộ qua `aria-disabled` và con trỏ; vòng focus từ base.css giữ nguyên. Cộng +119 B min vào `styles.css` (T06) |

**Vì sao ô rộng `max(var(--stf-size-40), 4.5ch)` (FIX-41).** Trên iOS, base.css đưa chữ ô nhập lên 16px ([base-css.md](base-css.md) mục 2.7). Khi đó "9999" cần 40,27 px (48,27 px nếu `letter-spacing` 2px), ô cứng 40 px không đủ. `ch` là bề rộng chữ số "0" của font nên ô tự nở theo cỡ chữ:

| Cỡ chữ ô | Ô số | Cụm |
|---|---|---|
| 12px | 40 px (`--stf-size-40` thắng) | 106 px, như cũ |
| 16px (iOS) | khoảng 49 px | khoảng 115 px |

Đủ 4 chữ số tới `letter-spacing` 2px (dư 0,73 px, đo ở font đang cấu hình). **Bẫy:** font có chữ số rộng hơn kèm `letter-spacing` 2px có thể vẫn thiếu. Đã thử `5ch`: ô 40,38 px ở chữ 12px, lệch cỡ thường nên loại. Đo trên Chromium giả lập luật iOS; CHƯA thử trên iPhone thật (chờ người dùng). Lead mở rộng phạm vi sửa sang snippet này, người dùng chưa chốt (Biên bản `docs/plans/fix-ios-input-zoom.md`).

**Lưu ý (cần designer xác nhận):** hover nền của nút −/+ do builder chọn. Nút −/+ 32×32 (< 44 khuyến nghị) chạm WCAG 2.5.8 (≥ 24).

## 6. Khả năng truy cập
Tên nút có tên sản phẩm (`t`), ô có nhãn ẩn, lỗi liên kết bằng `aria-describedby`; tab theo thứ tự −, ô, +, xóa. Axe 0 (T07-A1). Forced-colors: viền stepper thấy được (T04-A1).

## 7. Tự kiểm tra / Checklist khi sửa file này
1. Drawer: 3 dòng, mỗi dòng 2 nút `aria-label` có tên SP và 1 ô có `label`; id ô khác nhau.
2. `/cart` (không stepper): chỉ có ô số, KHÔNG có nút −/+.
3. Cụm số lượng rộng 106 px (ô số 40 px), cao 32 px ở 1440. Giả lập iOS (`node qa/ios-input-font.cjs n2`, 320 và 375): ô khoảng 49 px, "9999" hiện trọn, không cuộn ngang.
4. Gõ 0 + Enter ở drawer: dòng bị xóa, 1 request.
5. Không JS ở `/cart`: đổi số + "Update cart" → đúng.
6. CSS 3 file đường drawer ≤ 3.994 B min.

7. (PRD-14, PRD-17r: nay qua `product-form`) Quick view: ô số có `name="quantity"`, `min="1"`, id `QuickView-Quantity-<product.id>`; sau Add, `/cart.js` có đúng số lượng đã chọn. Drawer/`/cart` vẫn `name="updates[]"`.

8. (PRD-17c) PDP `/products/qa-three-options`, số lượng 1: "−" có `aria-disabled="true"`, opacity 0,5, Tab dừng ở "−" (thứ tự − → ô → + → Add), Enter/Space giữ số 1 và focus. Bấm "+" → số 2 và `aria-disabled` gỡ; gõ 1 vào ô → gắn lại.
9. (PRD-17c) Drawer và `/cart`: HTML nút "−" không có `aria-disabled` ở mọi dòng, kể cả dòng số lượng 1; quick view cũng không.
10. `mark_min` không đổi byte của giỏ: diff HTML `cart-line-item` trước/sau = 0.

Cập nhật tài liệu này khi: PRD-08 gọi snippet, đổi hoặc thêm tham số (như `mark_min`), đổi `data-quantity-*`, thêm tham số, hoặc FR-CD-2 áp (106 → 105).

## Câu hỏi mở
- Designer: hover nền, vùng chạm 32 px; ô số rộng tối thiểu 40 px, khoảng 49 px trên iOS.
- Designer (17c): glyph "−" ở min dùng `--stf-opacity-50` thay #B9BBBF của spec (không có token). Cần designer xác nhận, hoặc chủ dự án thêm token qua `docs/foundation-requests.md`.
- `mark_min` phụ thuộc `product-form.js` (lười) để đồng bộ: có cần ghi vào `{% doc %}` rằng "chỉ dùng ở nơi `product-form.js` được bind"? Chưa quyết.
- Trong PDP, khung stepper cao `--stf-bh` (ghi đè `--stf-size-32` bằng `.product-form .quantity-input`), xem [product-form-liquid.md](product-form-liquid.md) mục 3.
- Lý do dùng `inputmode` cùng `type=number` chưa ghi nhận (hỏi liquid-builder).
