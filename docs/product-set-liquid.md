# product-set.liquid — đã thay bằng outfit-set.liquid

`snippets/product-set.liquid` **đã bị xóa** (quyết định H2 của `docs/plans/home-upgrade-10.md` và `docs/tasks/home-upgrade-10.md`, 2026-12-28, commit 7b7afcb4). Không còn nơi nào `render` nó.

| Trước | Nay |
|---|---|
| `snippets/product-set.liquid` | `snippets/outfit-set.liquid`: [outfit-set-liquid.md](outfit-set-liquid.md) |
| Danh sách mỗi món một dòng, có nút "Add" riêng | Một khung lớn và cột tab, một nút thêm cả bộ: [outfit-set-js.md](outfit-set-js.md) |
| Gọi từ `blocks/_outfit.liquid` và `blocks/_gallery-image.liquid` | `_outfit` gọi `outfit-set`; `_gallery-image` dùng hộp xem bộ: [look-view-js.md](look-view-js.md) |
| `class` `sn-product-set…`, `id` `ProductSetForm-…` | `sn-outfit-set…`, `OutfitSetForm-…` |

**`assets/product-set.js` vẫn dùng** cho form `[data-product-set]` của `outfit-set`: [product-set-js.md](product-set-js.md). Code viết tay theo tên class cũ không báo lỗi, chỉ không có kiểu.

Bản đầy đủ của tài liệu cũ xem trong lịch sử Git.
