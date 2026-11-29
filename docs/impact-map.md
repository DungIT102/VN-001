# Impact map — bản đồ ảnh hưởng của file dùng chung

Liên quan: [carousel-liquid.md](carousel-liquid.md) · [carousel-slider-js.md](carousel-slider-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [theme-liquid.md](theme-liquid.md) · [en-default-json.md](en-default-json.md) · [foundation-requests.md](foundation-requests.md)

Mức: R0 chưa ai dùng · R1 một block · R2 vài block · R3 nhiều block/section · R4 mọi trang. Nơi gọi lấy bằng Grep ngày ghi.

| File | Nơi gọi (Grep) | Mức | Cần kiểm lại | PRD / ngày |
|---|---|---|---|---|
| `snippets/overlay-dialog.liquid` | Chỉ `sections/qa-overlay-dialog.liquid` (fixture gitignored) | R0 nay; R2 khi PRD-03, 05, 07, 09, 10 dùng | Mọi trang có dialog mở: luật `html:has(dialog[data-overlay-dialog]:modal){overflow:hidden;scrollbar-gutter:stable}` khóa cuộn và giữ gutter 15 px (thanh cuộn cổ điển). 4 biến thể × 1440/375 × scheme 1/2 | PRD-01 · 2026-11-29 |
| `assets/overlay-dialog.js` | `layout/theme.liquid` | R4 | Mọi trang: +1 request. Đổi tên `overlay:open`/`overlay:close` hoặc `detail.id` ảnh hưởng PRD-03/05/07/09/10 | PRD-01 · 2026-11-29 |
| `layout/theme.liquid` | Mọi template | R4 | +1 `<script defer>` cuối `<body>`; kiểm Lighthouse không chặn render | PRD-01 · 2026-11-29 |
| `snippets/icon.liquid` | Thêm nơi gọi `name: 'close'` trong `snippets/overlay-dialog.liquid` (tổng 5 chỗ `render 'icon'` ở snippets/sections/blocks/layout); đọc `assets/close.svg` | R3 (file có sẵn, PRD-01 chỉ thêm một nơi gọi, không sửa file) | Nếu `close.svg` đổi: nút đóng dialog đổi theo | PRD-01 · 2026-11-29 |
| `locales/en.default.json` | Khóa `accessibility.close` dùng ở `snippets/overlay-dialog.liquid` | R2 (+1 khóa) | Nút đóng có `aria-label="Close"` | PRD-01 · 2026-11-29 |
| `snippets/carousel.liquid` | Chỉ `sections/qa-carousel.liquid` (fixture gitignored) | R0 nay; R2 khi PRD-03 (`bar`), PRD-11 (`hero`) dùng | `bar` và `hero` × end/start/bottom × 1440/768/375; 1 slide; `autoplay` phải là boolean; nơi gọi tự khai `--stf-carousel-height`. Nếu đổi class `carousel__*` hoặc `data-*`: gãy `carousel-slider.js` | PRD-02 · 2026-11-29 |
| `assets/carousel-slider.js` | Nạp bằng `<script type="module">` do `snippets/carousel.liquid` in, chỉ khi `count > 1` (không nạp từ layout) | R1 (module, chỉ trang có carousel ≥ 2 slide; 0 request ở home) | Trang có carousel: +1 request dù n instance; editor thật (`shopify:block:select`) kiểm ở PRD-03 | PRD-02 · 2026-11-29 |
| `snippets/icon.liquid` (thêm) | Thêm 4 nơi gọi trong `snippets/carousel.liquid`: `arrow-left`, `arrow-right`, `pause`, `play` (Grep: tổng 9 chỗ `render 'icon'`, gồm cả ví dụ `{% doc %}` của icon). Đọc `assets/arrow-left.svg`, `arrow-right.svg`, `pause.svg`, `play.svg` | Giữ R3 (không sửa file) | Nếu đổi 4 svg: nút carousel đổi theo; luật `.icon:last-child` trong carousel phụ thuộc `display` đặt bằng `:where` của icon | PRD-02 · 2026-11-29 |
| `locales/en.default.json` (thêm) | 6 khóa `carousel.*` dùng ở `snippets/carousel.liquid` và slide do nơi gọi dựng | R2 (+6 khóa) | Nút/chấm/slide có tên đúng; nơi gọi PRD-03/11 dùng `carousel.slide_label` | PRD-02 · 2026-11-29 |
| `assets/base.css` (FR-CAR-1, FR-CAR-2) | Chưa áp | R4 nếu áp | Thêm `--stf-opacity-50`, `--stf-color-on-media`, `--stf-color-scrim`; rồi xóa 2 chú thích `MOVE→base.css` trong carousel. Văn bản FR-CAR-2 còn mô tả kiểu nút "c", code là "c1" | PRD-02 · chờ chủ dự án |
| `.theme-check.yml` | `shopify theme check` | R1 | Chạy `theme check --path .` | PRD-01 · 2026-11-29 |
| `assets/base.css`, `snippets/css-variables.liquid` | FR-OD-1..5 (chưa áp) | R4 nếu áp | Khi chủ dự án áp FR: xóa fallback `MOVE→base.css` trong snippet; kiểm mọi trang | PRD-01 · chờ chủ dự án |

Ghi chú: mức R của `snippets/icon.liquid` do doc-writer tự gán theo số nơi gọi; chưa có báo cáo code-reviewer "Cần cập nhật impact-map" để đối chiếu.

Cập nhật tài liệu này khi: block mới gọi/đổi snippet-asset-locale dùng chung, hoặc FR được áp dụng.
