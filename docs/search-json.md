# search.json — lý do, giải pháp, ưu nhược điểm

File: `templates/search.json`
Liên quan: [main-search-liquid.md](main-search-liquid.md) · [search-drawer-liquid.md](search-drawer-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/search-drawer.md`

Template JSON của trang `/search`. Nội dung (trích file thật):
```json
{
  "sections": { "main": { "type": "main-search", "settings": {} } },
  "order": ["main"]
}
```

## 0. Trước khi sửa tay
Editor có thể ghi đè khi merchant thêm section. Giữ bản git làm đối chiếu. Template chỉ được sửa khi kế hoạch nêu (CLAUDE.md §2).

## 1. Vì sao có
Theme chưa có template search và Theme Store bắt buộc (Biên bản PRD-09 §0). Một section `main-search` là đủ cho bản tối thiểu. Khóa `main` là tên chuẩn của section chính.
**Nhược:** chỉ một section, chưa có vị trí cho block/section trang trí. Thiết kế đầy đủ chờ designer.

## 2. Tự kiểm tra
1. `/search` trả 200 và có `#MainSearch-<id>`.
2. Editor: trang Search hiện section "Search page", không khóa thô.
3. `theme check --path .` → 0 error.

Cập nhật tài liệu này khi: thêm section vào template hoặc đổi `type`.
