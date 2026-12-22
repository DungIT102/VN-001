# _product-pickup.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-pickup.liquid`
Liên quan: [main-product-js.md](main-product-js.md) · [main-product-liquid.md](main-product-liquid.md) · [impact-map.md](impact-map.md)

Block riêng tư viết tay (PRD-19c): một dòng "nhận tại cửa hàng" của **biến thể đang chọn**, lấy từ `store_availabilities` thật. Merchant thêm vào vùng block của `main-product`.

## 0. Trước khi sửa tay: điều kiện dữ liệu
| Điều kiện (đo trên store dev) | Thiếu thì |
|---|---|
| Local pickup bật cho một địa điểm (Settings > Shipping and delivery) | không in gì |
| **Địa chỉ điểm nhận đầy đủ** (chỉ có quốc gia thì danh sách rỗng) | không in gì |
| Dữ liệu đọc từ **biến thể đang chọn**; biến thể khác trả rỗng | không dùng được cho biến thể khác |

Không JS trong block. `data-product-region="pickup"` là hợp đồng với `main-product.js`. Không setting; schema chỉ có một đoạn `paragraph` nhắc bật pickup.

## 1. Bảng 4 ca (chỉ tính điểm có `pick_up_enabled`)
| Điểm nhận bật pickup | Dòng chữ (khóa `products.pickup.*`) | Icon |
|---|---|---|
| 0 điểm, hoặc không có biến thể | không in gì, thẻ gốc rỗng | không |
| ≥ 1 điểm `available` | `available`: "Pickup available at <điểm đầu có hàng>. <pick_up_time>"; còn n điểm khác có hàng thì `available_more`: "... and n more location(s). <pick_up_time>" | `pickup-available` |
| Không điểm nào có hàng, đúng 1 điểm | `unavailable`: "Pickup currently unavailable at <tên>" | `pickup-unavailable` |
| Không điểm nào có hàng, ≥ 2 điểm | `unavailable_count`: "Pickup currently unavailable at n locations" | `pickup-unavailable` |

n đếm điểm có hàng **khác** điểm đã nêu tên. `pick_up_time` có giá trị cả khi hết hàng, nên chỉ in ở ca có hàng.

## 2. Quyết định: luôn in thẻ gốc, có thể rỗng
**Vấn đề.** Khi đổi biến thể, `main-product.js` cần một chỗ để thay, kể cả khi biến thể trước không có gì để nói.
**Giải pháp.** `div.product-pickup#ProductPickup-<block.id>[data-product-region="pickup"]` luôn in. Khoảng cách đặt trên `.product-pickup__line` nên thẻ rỗng không chừa chỗ.
**Ưu.** Đổi giữa có và không có dòng mà không cần logic thêm.
**Nhược.** Dòng xuất hiện hoặc biến mất làm phần bên dưới dịch.

`id` lấy theo `block.id` vì theme block không có `max_blocks`: merchant có thể thêm hai block Pickup, JS thay theo thứ tự. Tên điểm đi qua filter `t` đã được escape; không escape lần hai.

## 3. HTML và CSS
`p.product-pickup__line` gồm icon (`aria-hidden`) và `span.product-pickup__text`. `overflow-wrap: anywhere` cho tên dài.

## 6. Khả năng truy cập
Chữ nói rõ có hay không, không chỉ dựa vào icon. Đổi biến thể không có thông báo riêng cho dòng này.

## 8. Chưa kiểm
Nhiều điểm nhận mới đọc code (store thử chỉ có một điểm). WebKit.

## 10. Tự kiểm tra khi sửa
1. Biến thể có hàng: "Pickup available at <điểm>. <thời gian theo admin>".
2. Biến thể hết hàng: "Pickup currently unavailable at <điểm>".
3. Tắt pickup ở admin: thẻ rỗng, 0 khoảng trống.
4. Đổi biến thể: dòng đổi theo, không tải lại trang.

Cập nhật tài liệu này khi: đổi 4 ca, đổi khóa dịch, hoặc store có nhiều điểm nhận để trả nợ kiểm.
