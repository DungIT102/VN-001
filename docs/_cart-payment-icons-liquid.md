# _cart-payment-icons.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_cart-payment-icons.liquid`
Liên quan: [payment-icons-liquid.md](payment-icons-liquid.md) · [site-footer-liquid.md](site-footer-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [_cart-checkout-button-liquid.md](_cart-checkout-button-liquid.md) · [en-default-json.md](en-default-json.md) · kế hoạch `docs/plans/main-cart.md` · báo cáo `docs/reports/main-cart.md`

Block riêng tư in tiêu đề "We accept" và hàng logo thanh toán của shop. Viết tay, không JS. Phần vẽ logo thuộc snippet [payment-icons-liquid.md](payment-icons-liquid.md); block chỉ thêm tiêu đề và căn giữa.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Block riêng tư |
| Nơi dùng | Chỉ `main-cart` |
| PRD | PRD-18 |
| JS | Không |
| Setting | 0 (`"settings": []`): logo lấy từ `shop.enabled_payment_types` |

## 1. Setting và hành vi
- **Riêng tư**, chỉ `main-cart` thêm được; thứ tự do merchant kéo.
- Shop không bật phương thức thanh toán nào (`shop.enabled_payment_types.size == 0`): thẻ gốc có `hidden`, bên trong rỗng (P2 #4, Lịch sử task). Block vẫn có trong editor.
- Khóa: `cart.page.payment_title`, `site_footer.payment_methods` (nhãn danh sách, dùng chung footer), `main_cart.blocks.payment_icons.name`.

## 2. Vì sao truyền `id_suffix: block.id`
- **Vấn đề.** `payment_type_svg_tag` sinh `id="pi-*"`, `aria-labelledby="pi-*"`, `url(#pi-paint*)`. Trên `/cart` footer và block cùng in logo nên **id ARIA trùng** (`duplicate-id-aria`), tụt a11y 100 (Lịch sử task 12-15 mục a).
- **Giải pháp.** Block truyền `id_suffix: block.id`; footer không truyền nên HTML footer không đổi. Cơ chế ở [payment-icons-liquid.md](payment-icons-liquid.md).
- **Cách khác.** Chưa được ghi nhận trong nguồn.

## 3. HTML và CSS
```
div.cart-payment [hidden]
  p.cart-payment__title.body-sm
  ul.payment-icons.cart-payment__icons   (từ snippet)
```
CSS tầng 4: lưới căn giữa, tiêu đề `--stf-scheme-text-secondary` viết hoa, `justify-content: center` cho danh sách. Gap logo dùng mặc định 8 của snippet.

## 4. Phạm vi ảnh hưởng
Gọi `payment-icons` (footer cũng gọi): đổi tham số snippet làm đổi cả hai.

## 5. Tự kiểm tra
1. `/cart` 1440 px: tiêu đề và logo căn giữa; axe 0 vi phạm `duplicate-id-aria` (có footer và block).
2. Id logo trong block dạng `pi-<block.id>-…`; trong footer vẫn `pi-…`.
3. Shop không có phương thức thanh toán: `.cart-payment[hidden]`.
4. Editor thêm/xóa/kéo: CHƯA KIỂM (chờ người dùng).

## Câu hỏi mở
Editor: CHƯA KIỂM (chờ người dùng).

Cập nhật tài liệu này khi snippet đổi tham số hoặc footer bắt đầu truyền `id_suffix`.
