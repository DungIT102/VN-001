# header-group.json — lý do, giải pháp, ưu nhược điểm

File: `sections/header-group.json`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [site-header-js.md](site-header-js.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [theme-liquid.md](theme-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/announcement-bar.md`

Section group (nhóm section dùng chung mọi trang) tên `header`. Hiện chứa hai section theo thứ tự: `announcement-bar` (kèm một thông báo mặc định) rồi `site-header` (PRD-04). Viết tay (JSON). `layout/theme.liquid` gọi nó bằng `{% sections 'header-group' %}`; merchant sắp xếp lại trong theme editor và editor ghi đè nội dung file này.

## 0. Trước khi sửa tay
- Nguồn sự thật: file. **Editor có thể ghi đè** file này khi merchant đổi group (thêm, xóa, sắp xếp section): giữ bản git làm bản đối chiếu.
- Chạy `shopify theme push`/dev upload có thể thay nội dung merchant đã sửa trên theme đang chạy. Chưa xác minh hành vi chính xác của dev store: hỏi người dùng trước khi đẩy lên theme thật.

## 1. Nội dung
```json
{
  "type": "header",
  "name": "t:announcement_bar.group_name",
  "sections": {
    "announcement-bar": { "type": "announcement-bar", "settings": { "color_scheme": "scheme-3" }, "blocks": { "announcement-1": { "type": "announcement" } }, "block_order": ["announcement-1"] },
    "site-header": { "type": "site-header", "settings": {} }
  },
  "order": ["announcement-bar", "site-header"]
}
```
| Khóa | Giá trị | Ý nghĩa |
|---|---|---|
| `type` | `header` | Loại group do Shopify định sẵn (ràng buộc nền tảng) |
| `name` | `t:announcement_bar.group_name` = "Header" | Tên hiện trong editor; khóa nằm trong `locales/en.default.schema.json` |
| `sections.announcement-bar.type` | `announcement-bar` | Phải trùng tên file `sections/announcement-bar.liquid` |
| `sections.announcement-bar.settings.color_scheme` | `scheme-3` | Nền nâu #785c43 (thanh 1 thông báo), thêm ở FR-AB-1 (@f158e6b). Màu xem [settings-data-json.md](settings-data-json.md). **Lưu ý:** file chỉ có một giá trị; thanh nhiều thông báo muốn `scheme-4` thì merchant chọn tay (chưa thấy cơ chế tự đổi, chưa xác minh) |
| `blocks.announcement-1` | block `announcement` không có `settings` | Dùng `default` của schema (`t:` heading/text), nên 0 chuỗi cứng trong JSON |
| `sections.site-header.type` | `site-header` | Phải trùng tên file `sections/site-header.liquid` (PRD-04) |
| `sections.site-header.settings` | `{}` | Mọi setting dùng `default` của schema (sticky, ẩn khi cuộn, `scheme-1`…) |
| `order` | `["announcement-bar", "site-header"]` | Thanh thông báo trước, header sau. Thứ tự này quyết định ngưỡng ẩn của header: JS cộng chiều cao mọi section đứng trước nó trong group ([site-header-js.md](site-header-js.md) mục 2.3) |
Preset section có 1 block `announcement` (Biên bản); group cũng có đúng 1, nên không lặp quá mức.

## 2. Vì sao header group
**Vấn đề.** Thanh thông báo hiện trên mọi trang, nhưng nằm trong template thì phải chép vào từng `templates/*.json`. **Giải pháp (Biên bản 2026-11-29).** Dùng section group + một dòng trong layout. **Ưu:** một nơi sửa; merchant thay đổi thứ tự section header được. **Nhược:** layout (mọi trang) phụ thuộc file này tồn tại (mục 3). **Cách khác:** đặt thanh trong từng template — không được chọn; lý do chi tiết ngoài Biên bản chưa ghi nhận.

## 3. Bẫy: thứ tự upload lên theme dev
Shopify từ chối `sections/header-group.json` nếu nó được tải **trước** `sections/announcement-bar.liquid` (group tham chiếu section chưa có). Triệu chứng đã gặp (ghi sổ 2026-11-30): `header-group.json` upload lỗi. Cách xử lý đã dùng: tải lại sau khi section có mặt, bằng `touch sections/header-group.json` để dev server nhận thay đổi và upload lại (OK). Lỗi này thuộc nền tảng và công cụ, không phải sai file.
Nếu `header-group.json` không có mặt thì `{% sections 'header-group' %}` không in gì; chưa xác minh hành vi chính xác khi group thiếu, hỏi lại nếu cần.

## 4. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error.
2. Upload dev: `sections/header-group.json` HTTP 200/302; nếu lỗi, `touch` lại sau khi `announcement-bar.liquid` đã lên.
3. Mở `/`: đúng 1 `.announcement-bar` nằm trước `<main>`.
4. Mở trang khác (collection, product): vẫn có thanh (mọi template).
5. Editor: mục "Header" liệt kê "Announcement bar" với 1 block "Announcement", rồi "Header" (site-header).
6. Sau khi đổi nhánh: log theme dev không có "Failed to upload file sections/header-group.json"; `site-header.liquid` cũng phải lên trước group (cùng bẫy mục 3).
7. `/`: `<site-header>` nằm ngay sau `.announcement-bar`, cả hai trước `<main>`.

Cập nhật tài liệu này khi: thêm section vào group, đổi tên group hoặc khóa dịch, đổi tên `announcement-bar` hoặc `site-header`.
