# Impact map — bản đồ ảnh hưởng của file dùng chung

Liên quan: [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [theme-liquid.md](theme-liquid.md) · [en-default-json.md](en-default-json.md) · [foundation-requests.md](foundation-requests.md)

Mức: R0 chưa ai dùng · R1 một block · R2 vài block · R3 nhiều block/section · R4 mọi trang. Nơi gọi lấy bằng Grep ngày ghi.

| File | Nơi gọi (Grep) | Mức | Cần kiểm lại | PRD / ngày |
|---|---|---|---|---|
| `snippets/overlay-dialog.liquid` | Chỉ `sections/qa-overlay-dialog.liquid` (fixture gitignored) | R0 nay; R2 khi PRD-03, 05, 07, 09, 10 dùng | Mọi trang có dialog mở: luật `html:has(dialog[data-overlay-dialog]:modal){overflow:hidden;scrollbar-gutter:stable}` khóa cuộn và giữ gutter 15 px (thanh cuộn cổ điển). 4 biến thể × 1440/375 × scheme 1/2 | PRD-01 · 2026-11-29 |
| `assets/overlay-dialog.js` | `layout/theme.liquid` | R4 | Mọi trang: +1 request. Đổi tên `overlay:open`/`overlay:close` hoặc `detail.id` ảnh hưởng PRD-03/05/07/09/10 | PRD-01 · 2026-11-29 |
| `layout/theme.liquid` | Mọi template | R4 | +1 `<script defer>` cuối `<body>`; kiểm Lighthouse không chặn render | PRD-01 · 2026-11-29 |
| `snippets/icon.liquid` | Thêm nơi gọi `name: 'close'` trong `snippets/overlay-dialog.liquid` (tổng 5 chỗ `render 'icon'` ở snippets/sections/blocks/layout); đọc `assets/close.svg` | R3 (file có sẵn, PRD-01 chỉ thêm một nơi gọi, không sửa file) | Nếu `close.svg` đổi: nút đóng dialog đổi theo | PRD-01 · 2026-11-29 |
| `locales/en.default.json` | Khóa `accessibility.close` dùng ở `snippets/overlay-dialog.liquid` | R2 (+1 khóa) | Nút đóng có `aria-label="Close"` | PRD-01 · 2026-11-29 |
| `.theme-check.yml` | `shopify theme check` | R1 | Chạy `theme check --path .` | PRD-01 · 2026-11-29 |
| `assets/base.css`, `snippets/css-variables.liquid` | FR-OD-1..5 (chưa áp) | R4 nếu áp | Khi chủ dự án áp FR: xóa fallback `MOVE→base.css` trong snippet; kiểm mọi trang | PRD-01 · chờ chủ dự án |

Ghi chú: mức R của `snippets/icon.liquid` do doc-writer tự gán theo số nơi gọi; chưa có báo cáo code-reviewer "Cần cập nhật impact-map" để đối chiếu.

Cập nhật tài liệu này khi: block mới gọi/đổi snippet-asset-locale dùng chung, hoặc FR được áp dụng.
