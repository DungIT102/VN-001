# _product-perks.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-perks.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Block riêng tư viết tay (PRD-19c): tối đa 4 ô ưu đãi ngắn, icon tùy chọn, khung nền nhạt 2 cột.

**Lưu ý:** chữ mặc định ("Free delivery on all orders", "20% student discount") là **lời hứa với khách**, lấy theo video thiết kế, không phải dữ liệu store. Merchant phải sửa hoặc xóa cho đúng chính sách của mình; `info` của ô chữ có nhắc điều này.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Nơi dùng | `blocks` của `main-product` (ngoài `presets`) |
| JS | không |
| Setting | 4 cặp `icon_N` + `text_N` |

## 1. Vì sao một block 4 ô
Lead chốt (đợt c): "Perks là một block tối đa 4 ô". Setting ở cấp block vì nội dung khác nhau giữa các instance, setting toàn cục không biểu diễn được.

## 2. Setting
| id | Kiểu | Mặc định | Hiệu lực |
|---|---|---|---|
| `icon_1` … `icon_4` | select: `none`, `basket`, `bag`, `delivery`, `returns`, `discount-percent`, `tag`, `warranty`, `payment`, `store`, `location`, `phone`, `email` | **`basket`** | Ngay |
| `text_1`, `text_2` | text | chữ mẫu ở trên | Ngay |
| `text_3`, `text_4` | text | rỗng | Ngay |

Giá trị icon là tên file `assets/<tên>.svg`; `snippets/icon.liquid` rơi về `arrow-right` nếu tên sai, không báo lỗi. Nhãn option dùng lại `options.*` và `trust_icons.blocks.item.settings.icon.options.*`; khóa riêng là `product_perks.*`.

## 3. Cấu trúc HTML
`ul.product-perks[role=list]` → `li.product-perks__item` (icon `aria-hidden` + `span`). Ô không chữ bị bỏ; không ô nào có chữ thì không in gì. Chữ được `escape`.

## 4. CSS (tầng 4)
Lưới 2 cột ở mọi bề rộng; nền `--stf-scheme-bg-secondary`; từ 48em nhịp dọc rộng hơn. Selector là `.product-perks[role='list']` để thắng reset list của base.css (reset sẽ xóa padding).

## 8. Nội dung biên
Chữ dài: `min-width: 0` và `overflow-wrap: anywhere` (320px không cuộn ngang, T02-A2 ĐẠT).

## 10. Tự kiểm tra khi sửa
1. Thêm block mới: 2 ô, icon giỏ.
2. Xóa hết chữ: 0 `ul.product-perks`.
3. 320px, 60 ký tự mỗi ô: không cuộn ngang.
4. Tương phản chữ trên nền phụ ≥ 4,5:1 ở scheme 1 và 2.

Cập nhật tài liệu này khi: đổi số ô, danh sách icon hoặc chữ mặc định.

## Câu hỏi mở
- Chủ dự án xác nhận có giữ chữ mẫu không (nhất là lời hứa giảm giá sinh viên).
