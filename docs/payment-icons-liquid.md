# payment-icons.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/payment-icons.liquid`
Liên quan: [site-footer-liquid.md](site-footer-liquid.md) · [_cart-payment-icons-liquid.md](_cart-payment-icons-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/main-cart.md` · báo cáo `docs/reports/main-cart.md`

Snippet in một hàng logo thanh toán của shop (`ul.payment-icons > li > SVG`). Viết tay. Trách nhiệm duy nhất: in danh sách logo kèm CSS của chính nó (tầng 3). Được tách khỏi footer ở PRD-18 để footer và `/cart` dùng chung.

## 0. Trước khi sửa tay
Nguồn sự thật: code. Footer phải in HTML y hệt trước khi tách (AC T01a-N1: `outerHTML` SVG bằng baseline, lệch 0 px). Sửa snippet xong kiểm lại footer.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `label` | string | có | — | Tên truy cập của danh sách (đã dịch), vào `aria-label` |
| `class` | string | không | rỗng | Class thêm cho `ul` |
| `icon_class` | string | không | rỗng | Class cho từng SVG (giữ cho caller cần markup cũ, như footer) |
| `id_suffix` | string | không | rỗng | `pi-visa` thành `pi-<suffix>-visa` |

Đầu ra: không in gì khi `shop.enabled_payment_types.size == 0`.

## 2. Vì sao có `id_suffix`
- **Vấn đề.** `payment_type_svg_tag` sinh `id="pi-*"`, `aria-labelledby="pi-*"`, `url(#pi-paint*)`. Hai hàng logo cùng trang (footer và block `_cart-payment-icons`) trùng id ARIA, axe/Lighthouse báo `duplicate-id-aria`, tụt a11y 100 (Lịch sử task 12-15).
- **Giải pháp.** Snippet `replace` ba chuỗi `id="pi-`, `aria-labelledby="pi-`, `url(#pi-` bằng bản có hậu tố. Không truyền thì giữ `pi-`, nên footer không đổi byte.
- **Nhược.** **Phụ thuộc định dạng chuỗi Shopify sinh.** Nếu Shopify đổi tiền tố `pi-`, `replace` không khớp mà không báo lỗi, id trùng lại xuất hiện.
- **Cách khác.** Chưa được ghi nhận trong nguồn.

## 3. Nơi gọi (Grep)
| Nơi | Tham số |
|---|---|
| `sections/site-footer.liquid` | `label`, `class: 'site-footer__payment'`, `icon_class: 'site-footer__payment-icon'`; **không** `id_suffix` |
| `blocks/_cart-payment-icons.liquid` | `label`, `class: 'cart-payment__icons'`, `id_suffix: block.id` |

## 4. CSS (tầng 3)
| Luật | Ý |
|---|---|
| `.payment-icons` | flex, wrap, `gap: var(--stf-payment-icons-gap, var(--stf-space-8))` |
| `.payment-icons svg` | chỉ `block-size: var(--stf-size-24)`; rộng theo viewBox (logo 38x24) |

Gap là hook: footer đặt `--stf-payment-icons-gap: var(--stf-space-16)`, trang giỏ dùng mặc định 8 (spec §2.2f).

## 5. Bẫy
- Footer đặt luật icon riêng qua `icon_class`; đổi tên class làm footer lệch.
- Hai lần gọi cùng `id_suffix` trên một trang vẫn trùng id.

## 6. Tự kiểm tra
1. `tools/qa/payment-icons-footer.cjs` ở `/` 1440 và 375: số `li` và `outerHTML` SVG bằng baseline, lệch 0 px.
2. `/cart`: 0 id trùng giữa footer và block.
3. `node qa/css-size.cjs ../sections/site-footer.liquid ../snippets/payment-icons.liquid` ≤ 2.848 B min (T01a-P1).

Cập nhật tài liệu này khi thêm tham số hoặc thêm nơi gọi.
