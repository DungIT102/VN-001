# _product-share.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-share.liquid`
Liên quan: [product-share-js.md](product-share-js.md) · [main-product-liquid.md](main-product-liquid.md) · [impact-map.md](impact-map.md)

Block riêng tư viết tay (PRD-19c): nút "Share" của trang sản phẩm. Merchant thêm nó vào vùng block dưới nút mua của section `main-product`. Trách nhiệm: in markup và thẻ script; hành vi nằm ở `product-share.js`.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Nơi dùng | `blocks` của `sections/main-product.liquid`; không có trong `presets` của section, chưa thêm thì trang như cũ |
| JS | `assets/product-share.js` (`type="module"`), chỉ tải khi có block |
| Setting | 0 |

## 1. Vì sao là block
Kế hoạch đợt c: Share, Pickup, Perks, mục đóng/mở là các block kéo thả dưới nút mua. Share không có setting (nội dung lấy từ sản phẩm).

## 2. Setting và khóa dịch
Không setting. Schema: `product_share.name`. Chữ: `products.share.button`, `.copied`, `.failed`.

## 3. Cấu trúc HTML
```
product-share#ProductShare-<block.id>[data-share-url][data-share-title]  (+ block.shopify_attributes)
├─ button[type=button].product-share__button → icon "share" (assets/share.svg) + span "Share"
├─ p.product-share__status[role=status][data-share-status][data-copied][data-failed]
└─ script type=module
```
`data-share-url` = `request.origin` + `variant.url` (dự phòng `product.url`).

## 4. CSS (tầng 4)
- Gạch chân là viền dưới của nút; `::before` nới vùng bấm thêm 12px trên và dưới mà không dời gạch.
- Dòng trạng thái luôn ở trong cây (vùng live), chỉ chiếm chỗ khi có chữ.
- `@media (scripting: none)` ẩn cả block: không JS thì nút không làm gì.

## 6. Khả năng truy cập
Nút thật, icon `aria-hidden`, kết quả qua `role="status"`. T02-A1 và T03-A1 ĐẠT theo lịch sử task. NVDA/VoiceOver: CHỜ NGƯỜI.

## 9. Phạm vi ảnh hưởng
`snippets/icon.liquid` (dùng chung), `assets/product-share.js`. Xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. Thêm block: nút hiện dưới Buy buttons, trang trả 200.
2. Trang có block: đúng 1 request `product-share.js`; không có block: 0.
3. Tắt JS: 0 nút Share.
4. Bấm trên trình duyệt không có Web Share: hiện "Link copied".

Cập nhật tài liệu này khi: đổi markup, `data-*` hoặc icon.
