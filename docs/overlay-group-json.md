# overlay-group.json — lý do, giải pháp, ưu nhược điểm

File: `sections/overlay-group.json`
Liên quan: [cart-drawer-liquid.md](cart-drawer-liquid.md) · [theme-liquid.md](theme-liquid.md) · [header-group-json.md](header-group-json.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-drawer.md`

Section group (PRD-07) chứa các lớp phủ toàn trang. Hiện chỉ có `cart-drawer`. Layout render nó bằng `{% sections 'overlay-group' %}` cuối `<body>`.

## 0. Trước khi sửa tay
- Nguồn sự thật: file. **Editor có thể ghi đè** khi merchant thêm/xóa/sắp xếp section trong group: giữ bản git làm bản đối chiếu.
- Bẫy upload theme dev: xem [header-group-json.md](header-group-json.md) mục 3 (group có thể upload trước section nó tham chiếu → "Failed to upload"; `touch` file group rồi kiểm lại). Áp dụng cho file này (Biên bản kinh nghiệm CLAUDE.md §13, đã gặp ở header-group; **chưa xác minh riêng cho overlay-group**).

## 1. Nội dung
```json
{
  "type": "custom.overlay",
  "name": "t:cart_drawer.group_name",
  "sections": { "cart-drawer": { "type": "cart-drawer", "settings": {} } },
  "order": ["cart-drawer"]
}
```
| Khóa | Giá trị | Ý nghĩa |
|---|---|---|
| `type` | `custom.overlay` | Loại group tùy biến; `sections/cart-drawer.liquid` khai `enabled_on.groups: ["custom.overlay"]` — hai chỗ phải khớp |
| `name` | `t:cart_drawer.group_name` | Khóa schema "Overlay" trong `en.default.schema.json` |

## 2. Vì sao một group riêng
- **Vấn đề.** Drawer phải có mặt ở mọi trang, ngoài `<main>`.
- **Giải pháp** (Biên bản §0, Phương án A): section `cart-drawer` trong group mới `overlay-group` (`custom.overlay`).
- **Ưu:** drawer hiện trong editor như một section của group; không phải chép vào từng template. **Nhược:** thêm một group, thêm một lần render ở layout (R4).
- **Cách khác:** `render` section trực tiếp trong layout, hoặc đặt vào `header-group`. Lý do loại hai phương án này chưa được ghi nhận (Biên bản §0 chỉ ghi quyết định dùng group riêng); cần hỏi lead. Lưu ý đã biết: `site-header.js` cộng chiều cao mọi section đứng trước header trong group của nó ([site-header-js.md](site-header-js.md)), nên chèn drawer vào `header-group` sẽ chạm cơ chế đó; đây là nhận xét của người viết tài liệu, không phải lý do đã được ghi nhận.

## 3. Tự kiểm tra / Checklist khi sửa file này
1. Log theme dev: không "Failed … overlay-group.json".
2. Mọi template: đúng 1 `#CartDrawer` (một trang có drawer).
3. Editor: nhóm "Overlay" hiện, section "Cart drawer" hiện, không khóa thô `t:`.
4. `theme check --path .` → 0 error.

Cập nhật tài liệu này khi: thêm/bớt section trong group, đổi `type`, hoặc thêm lớp phủ khác (search, newsletter).
