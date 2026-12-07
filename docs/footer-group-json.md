# footer-group.json — lý do, giải pháp, ưu nhược điểm

File: `sections/footer-group.json`
Liên quan: [trust-icons-liquid.md](trust-icons-liquid.md) · [theme-liquid.md](theme-liquid.md) · [header-group-json.md](header-group-json.md) · [overlay-group-json.md](overlay-group-json.md) · [settings-schema-json.md](settings-schema-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/trust-icons.md`

Section group (nhóm section dùng chung mọi trang) tên `footer`, thêm ở PRD-12a. Hiện chứa một section `trust-icons` với 4 Item. Viết tay (JSON). `layout/theme.liquid` gọi nó bằng `{% sections 'footer-group' %}` bên trong thẻ `<footer>`; PRD-12b sẽ thêm `site-footer` vào đây. Merchant sắp xếp trong theme editor và editor ghi đè nội dung file này.

## 0. Trước khi sửa tay
- Nguồn sự thật: file. **Editor có thể ghi đè** khi merchant đổi group hoặc nội dung Item: giữ bản git làm bản đối chiếu. Đẩy code lên theme đang chạy có thể thay nội dung merchant đã sửa; hỏi người dùng trước khi đẩy lên theme thật.
- Nội dung 4 Item phải khớp `presets` trong schema của `sections/trust-icons.liquid` (Biên bản: "`footer-group.json` có cùng nội dung").
- **Khóa tên group `footer_group.name` dùng chung với PRD-12b: đừng xóa hay đổi tên** (đổi thì editor hiện khóa thô, không có lỗi). Tên cũ `trust_icons.group_name` đã xóa ở T05.

## 1. Nội dung
```json
{
  "type": "footer",
  "name": "t:footer_group.name",
  "sections": {
    "trust-icons": {
      "type": "trust-icons",
      "blocks": { "item-1": { "type": "item" }, "item-2": { "type": "item", "settings": { "heading": "Fast shipping", "content": "Super fast shipping in 48 hours." } }, … },
      "block_order": ["item-1", "item-2", "item-3", "item-4"],
      "settings": {}
    }
  },
  "order": ["trust-icons"]
}
```
| Khóa | Giá trị | Ý nghĩa |
|---|---|---|
| `type` | `footer` | Loại group do Shopify định sẵn (ràng buộc nền tảng). Phải khớp `enabled_on.groups: ["footer"]` của section |
| `name` | `t:footer_group.name` = "Footer" | Tên trong editor; khóa ở `locales/en.default.schema.json` (≤ 50 ký tự theo MCP) |
| `sections.trust-icons.type` | `trust-icons` | Trùng tên file `sections/trust-icons.liquid` |
| `blocks.item-1` | `{ "type": "item" }` | Không `settings`: dùng `default` ("Worldwide delivery") |
| `blocks.item-2..4` | chỉ `heading`, `content` | Fast shipping / Customer service / Secure payment; nội dung merchant, không qua `t` |
| `settings` | `{}` | `heading_style` dùng default `heading`. Màu theo Theme setting `footer_color_scheme`, không nằm ở đây |
| `order` | `["trust-icons"]` | Thêm `site-footer` ở PRD-12b |

## 2. Vì sao footer group
**Vấn đề.** Dải niềm tin phải hiện ở chân mọi template; đặt trong từng `templates/*.json` là phải chép nhiều nơi. **Giải pháp (Biên bản 2026-12-06 và G2a).** Section group `footer` + một dòng trong layout, cùng khuôn `header-group` (PRD-03) và `overlay-group` (PRD-07). **Ưu:** một nơi sửa, merchant sắp lại được, `site-footer` (PRD-12b) dùng chung. **Nhược:** mọi trang phụ thuộc file này (R3); đổi tên/kiểu sau khi merge mất dữ liệu merchant (task R2). **Cách khác:** Item thẳng vào group đã loại (group chỉ chứa section); đặt section trong từng template: lý do loại chưa được ghi nhận riêng cho footer (chọn group theo khuôn header-group).

### 2.1 Thẻ `<footer>` ở layout, không ở section
**Vấn đề.** Dải không nằm trong landmark nào thì axe (best-practice) có thể báo `region`, trượt a11y 100 (task rủi ro R1). **Giải pháp (lead, G2a).** `layout/theme.liquid` bọc: `<footer>{% sections 'footer-group' %}</footer>`; section không tự là `<footer>`. **Ưu:** một landmark `contentinfo` cho cả footer (trust-icons rồi `site-footer`). **Nhược:** thẻ `<footer>` luôn có trong HTML kể cả khi group trống hoặc file thiếu (code không có điều kiện). **Cách khác:** `<footer>` ở trong từng section: không chọn; lý do loại chưa được ghi nhận (Biên bản chỉ ghi quyết định bọc ở layout).

### 2.2 PRD-12b: section `site-footer` trong group
Nguồn: `git diff dev..HEAD -- sections/footer-group.json`. Mục 1 ghi `order` = `["trust-icons"]` là bản PRD-12a; HEAD hiện là bản dưới (lệch có chủ đích, sửa bảng mục 1 khi bạn rà lại).

| Khóa | Giá trị | Ghi chú |
|---|---|---|
| `sections.site-footer.type` | `site-footer` | Khớp `sections/site-footer.liquid` |
| `blocks` | `newsletter`, `links`, `text` (mỗi cái `type` cùng tên, không `settings`) | Dùng mặc định trong schema; chi tiết block ở [site-footer-liquid.md](site-footer-liquid.md) |
| `block_order` | `["newsletter", "links", "text"]` | Thứ tự hiển thị mặc định |
| `settings` | `{}` | Mọi setting dùng default |
| `order` | `["trust-icons", "site-footer"]` | Dải niềm tin ở trên, footer chính ở dưới; cả hai nằm trong cùng một `<footer>` của layout |

**Bẫy.** Như mục 3: group có thể lên theme dev trước `sections/site-footer.liquid`; chạy resync. Chỉ có 1 block `links` mặc định: merchant thêm cột bằng editor. Câu hỏi mở 2 ở dưới đã được trả bằng code (trust-icons trước), chưa có ghi nhận người quyết.

## 3. Bẫy: thứ tự upload lên theme dev
Cùng bẫy `header-group.json` ([header-group-json.md](header-group-json.md) mục 3): group có thể được tải TRƯỚC `sections/trust-icons.liquid`, khi đó "Failed to upload file sections/footer-group.json … does not refer to an existing section file" và trang thiếu group. Sau mọi `git switch` hoặc merge: `node qa/theme-dev-resync.cjs --log <log theme dev> --urls "/,/?view=qa-trust-icons"` (từ `tools/`), mã thoát 0 mới đo. Thiếu file group thì `{% sections 'footer-group' %}` không in gì; chưa xác minh hành vi chính xác.

## 4. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error.
2. Upload dev: `sections/footer-group.json` HTTP 200/302, log 0 "Failed".
3. `/`, `/cart`, `/search`: đúng 1 `<footer>` chứa đúng 1 `.trust-icons` với 4 `<li>`, sau `</main>`, trước overlay-group.
4. Editor: nhóm "Footer" liệt kê "Trust icons" với 4 "Item"; không khóa thô (CHỜ NGƯỜI, nợ T05-N2).
5. Lấy một Item xóa/đổi chữ trong editor rồi so với git: file bị ghi đè là bình thường; đối chiếu với bản git trước khi commit.
6. Grep `footer_group.name` trong `locales/en.default.schema.json`: 1 kết quả = "Footer".

## Câu hỏi mở
1. **Chủ dự án:** lý do chọn group thay vì đặt section trong từng template, và lý do không để section tự là `<footer>`, chưa được ghi riêng cho footer.
2. **Chủ dự án:** khi PRD-12b thêm `site-footer`, thứ tự trong `order` (trust-icons trước hay sau) chưa được quyết.
3. **Người dùng:** editor hiện nhóm "Footer" đúng nhãn (T05-N2) chưa kiểm.

Cập nhật tài liệu này khi: PRD-12b thêm `site-footer` vào group, đổi `type`/`name`/khóa dịch, đổi thứ tự section, hoặc đổi cách layout bọc `<footer>`.
