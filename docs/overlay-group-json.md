# overlay-group.json — lý do, giải pháp, ưu nhược điểm

File: `sections/overlay-group.json`
Liên quan: [cart-drawer-liquid.md](cart-drawer-liquid.md) · [search-drawer-liquid.md](search-drawer-liquid.md) · [newsletter-popup-liquid.md](newsletter-popup-liquid.md) · [theme-liquid.md](theme-liquid.md) · [header-group-json.md](header-group-json.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-drawer.md`

Section group (PRD-07) chứa các lớp phủ toàn trang. Hiện có `cart-drawer` (PRD-07), `search-drawer` (PRD-09) và `newsletter-popup` (PRD-10; tự mở ở `/`, nên script QA khác phải đặt `stf-newsletter-dismissed` trước khi tải trang). Layout render nó bằng `{% sections 'overlay-group' %}` cuối `<body>`.

## 0. Trước khi sửa tay
- Nguồn sự thật: file. **Editor có thể ghi đè** khi merchant thêm/xóa/sắp xếp section trong group: giữ bản git làm bản đối chiếu.
- Bẫy upload theme dev: xem [header-group-json.md](header-group-json.md) mục 3 (group có thể upload trước section nó tham chiếu → "Failed to upload"; `touch` file group rồi kiểm lại). Áp dụng cho file này (Biên bản kinh nghiệm CLAUDE.md §13, đã gặp ở header-group; **chưa xác minh riêng cho overlay-group**).

## 1. Nội dung
```json
{
  "type": "custom.overlay",
  "name": "t:overlay_group.name",
  "sections": {
    "cart-drawer": { "type": "cart-drawer", "settings": {} },
    "search-drawer": { "type": "search-drawer", "settings": {} },
    "newsletter-popup": { "type": "newsletter-popup", "settings": {} }
  },
  "order": ["cart-drawer", "search-drawer", "newsletter-popup"]
}
```
| Khóa | Giá trị | Ý nghĩa |
|---|---|---|
| `type` | `custom.overlay` | Loại group tùy biến; `sections/cart-drawer.liquid` khai `enabled_on.groups: ["custom.overlay"]` — hai chỗ phải khớp; `sections/search-drawer.liquid` cũng khai `enabled_on.groups: ["custom.overlay"]` |
| `sections.search-drawer.settings` | `{}` | **Mặc định trống**: Empty search không có menu/sản phẩm, vùng trắng như ảnh thiết kế 01. Merchant điền trong editor (4 setting: xem [search-drawer-liquid.md](search-drawer-liquid.md) mục 2) |
| `sections.newsletter-popup.settings` | `{}` | PRD-10: mọi setting lấy `default` trong schema (delay 5 s, chỉ trang chủ, ẩn khi đăng nhập...). Xem [newsletter-popup-liquid.md](newsletter-popup-liquid.md) |
| `order` | `["cart-drawer", "search-drawer", "newsletter-popup"]` | Thứ tự trong DOM cuối `<body>`; newsletter-popup xếp cuối theo kế hoạch PRD-10 §2 ("order cuối"); lý do thứ tự của hai section đầu chưa được ghi nhận |
| `name` | `t:overlay_group.name` | Khóa schema "Overlay" trong `en.default.schema.json`. **Tên cũ → mới:** `t:cart_drawer.group_name` → `t:overlay_group.name` (PRD-10 T05, bản đồ N15). Khóa cũ đã xóa: JSON viết tay theo tên cũ **không báo lỗi**, editor hiện khóa thô |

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
5. (PRD-09) Mọi template: đúng 1 `#SearchDrawer` và 1 `#CartDrawer`; 0 id trùng (T07-A1); log dev không "Failed" cho group sau khi đổi nhánh.
6. Editor: nhóm "Overlay" có "Cart drawer" và "Search drawer".
7. (PRD-10) Editor: nhóm có thêm "Newsletter popup"; tên group "Overlay" (không khóa thô `t:`). `/`: đúng 1 `#NewsletterPopup`; `/search`, `/cart`: 0. `sections/*.liquid` `enabled_on.groups` của section mới khớp `custom.overlay`.

Cập nhật tài liệu này khi: thêm/bớt section trong group, đổi `type`, hoặc thêm lớp phủ khác.
