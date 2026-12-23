# cart-discount.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/cart-discount.liquid`
Liên quan: [cart-discount-js.md](cart-discount-js.md) · [cart-tools-liquid.md](cart-tools-liquid.md) · [_cart-discount-liquid.md](_cart-discount-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · `docs/plans/cart-tools.md`

Snippet in PHẦN RUỘT của công cụ mã giảm giá: ô nhập, nút Apply, dòng lỗi, danh sách mã (rỗng, do JS điền). Nơi gọi tự in `<details>`/`<summary>` và một form rỗng. Snippet sở hữu CSS của nó (tầng 3). Viết tay.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. `data-*` ở đây là hợp đồng với `cart-discount.js` và `cart-drawer-update.js`.
- **Không lồng `<form>`.** Ở trang giỏ, công cụ nằm TRONG form giỏ. Ô và nút gắn vào form rỗng bằng thuộc tính `form="…"`.
- **Ô nhập không có `name`**, để mã không lọt vào dữ liệu gửi của form nào.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id_prefix` | string | có | không | tiền tố duy nhất cho mọi id |
| `form_id` | string | có | không | id của form rỗng ngoài form giỏ |

```liquid
{%- render 'cart-discount', id_prefix: 'CartDrawer-Discount', form_id: 'CartDrawer-DiscountForm' -%}
```
| Nơi gọi (Grep 2026-12-23) | `id_prefix` | `form_id` | Form rỗng nằm ở |
|---|---|---|---|
| `snippets/cart-tools.liquid` | `CartDrawer-Discount` | `CartDrawer-DiscountForm` | `sections/cart-drawer.liquid` |
| `blocks/_cart-discount.liquid` | `CartPage-Discount-<block.id>` | `CartPage-DiscountForm-<section.id>` | `sections/main-cart.liquid` |

## 2. Đầu ra
```
div.sn-cart-discount[data-cart-discount][data-cart-tool-src][data-text-*]
  label[for=<P>-Code]
  div.sn-cart-discount__row
    input#<P>-Code[form][data-discount-code][aria-describedby=<P>-Error]
    button#<P>-Apply[type=submit][form][data-discount-apply]     (render 'button', outline)
  p#<P>-Error[role=alert][data-discount-error]                   (rỗng)
  ul[role=list][aria-label][data-discount-list][hidden]
  template[data-discount-item] > li > span[data-discount-name] + button[data-discount-remove]
```

| Thuộc tính | Khóa dịch |
|---|---|
| `data-text-applied` | `cart_discount.applied` (chứa `[code]`) |
| `data-text-replaced` | `cart_discount.replaced` (`[code]`, `[old]`) |
| `data-text-removed` | `cart_discount.removed` |
| `data-text-remove` | `cart_discount.remove` (tên của nút gỡ, JS đặt `aria-label`) |
| `data-text-empty` / `duplicate` / `invalid` | `cart_discount.empty` / `duplicate` / `invalid` |
| `data-text-network` | `cart_drawer.error_network` |

Chữ nhìn thấy: `cart_discount.label`, `cart_discount.apply`, `cart_discount.list_label`. Chỗ điền dùng `[code]` chứ không dùng `{{ }}` vì JS điền lúc chạy.

## 3. Quyết định

### 3.1 Form rỗng ngoài form giỏ
- **Vấn đề.** Form lồng nhau không hợp lệ. Enter trong một ô của form giỏ sẽ kích nút mặc định, tức Checkout.
- **Giải pháp.** `<form method="get" action="{{ routes.cart_url }}" data-cart-tool-form>` nằm ngoài vùng bị vẽ lại; `cart-drawer-update.js` chặn `submit` của nó.
- **Ưu.** Enter trong ô mã không bao giờ tới Checkout; form không bị thay khi giỏ vẽ lại.
- **Nhược.** Hợp đồng ba nơi (snippet, section, JS). Quên in form thì ô và nút không gửi gì và không báo lỗi. Hai block trên cùng trang chung một form nên Enter kích nút Apply đầu tiên; JS phải chọn bản theo ô đang focus.

### 3.2 Nút gỡ nằm trong `<template>`
- **Vấn đề.** JS không được dựng chuỗi markup máy chủ render được (CLAUDE §0.5).
- **Giải pháp.** Máy chủ in mẫu `li` kèm icon `close-small`; JS chỉ nhân bản, điền tên, đặt id `<P>-Remove-<n>` và `aria-label`.
- **Nhược.** Nút trong mẫu chưa có tên; nó chỉ có tên sau khi JS đặt.

## 4. CSS (lý do ở `{% comment %}` trên `{% stylesheet %}`)
| Quy tắc | Vì sao |
|---|---|
| Khoảng cách bằng `margin`, không `gap` của grid | dòng lỗi rỗng không chiếm chỗ nhưng vẫn nằm trong cây truy cập |
| `.sn-cart-discount__input` `flex: 1 1 var(--stf-size-148)`, `width: 100%`, `min-width: 0`, viền `--stf-input-border` | hẹp hoặc chữ to thì nút xuống dòng; `width: 100%` bỏ bề rộng mặc định của ô khỏi min-content của các cột trang giỏ (chữ phóng to) |
| `.sn-cart-discount__apply` `min-height: var(--stf-size-44)` | vùng chạm 44 |
| Chữ lỗi theo màu chữ thường | `status_error` không đạt 4,5:1 ở vài scheme |
| `.sn-cart-discount__list` `display: flex` | `[hidden]` vẫn có tác dụng nhờ `base.css` |
| `.sn-cart-discount__remove` 32×32 | vùng chạm quanh icon 20 |

## 5. Khả năng truy cập
Ô có `<label>`; lỗi gắn bằng `aria-describedby` và `role="alert"`; `aria-invalid` do JS đặt; danh sách có tên. axe 0 vi phạm với ô mở, có mã, đang lỗi (T07-A1, Chromium 1440 và 375, 2026-12-23). NVDA/VoiceOver: **CHỜ NGƯỜI**.

## 6. Checklist khi sửa
1. `shopify theme check --path .`: 0 error. `node tools/qa/stylesheet-comments.cjs`: 0 chú thích.
2. Ngăn giỏ và `/cart`: đúng 1 ô mỗi bản, 0 id trùng, 0 `<form>` lồng nhau.
3. Enter trong ô mã: URL không đổi sang checkout.
4. Nút Apply cao ≥ 44 px, nút gỡ ≥ 24 px.
5. `theme check` không báo khóa `cart_discount.*` thiếu (11 khóa).

Cập nhật tài liệu này khi: đổi tham số, `data-*`, khóa `cart_discount.*`, hoặc thêm nơi gọi.

## Câu hỏi mở
- Không có Figma cho công cụ này (Biên bản: theo video và style giỏ). Kích thước 32/44/148 chưa có designer xác nhận.
