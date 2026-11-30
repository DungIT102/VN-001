# Kế hoạch announcement-bar (PRD-03) — ĐÃ CHỐT

Spec: `docs/specs/announcement-bar.md` (ảnh `Sources/`, không Figma). Nguyên liệu: `snippets/carousel.liquid` (bar), `snippets/overlay-dialog.liquid` (modal).

## 0. Biên bản chốt
- 2026-11-29, người dùng "chốt": **Phương án A**: section `announcement-bar` với section block `announcement`; ≥ 2 thông báo → `render 'carousel'` variant `bar` + chevron mỗi thông báo mở modal `render 'overlay-dialog'` variant `modal` (danh sách); 1 thông báo → V1 (không điều khiển, không chevron, không modal). Thêm `sections/header-group.json` + layout gọi group. Không JS mới, không sửa snippet.
- Loại: B theme block `blocks/announcement.liquid` (không nơi khác dùng; thêm file/preset; quyết định một chiều). C bỏ modal (lệch V3).
- Mặc định người dùng nhận ("chốt" theo đề xuất): (1) field Heading, Text, Link, Nhãn link (mặc định locale "Shop now"); thanh = Heading (hoa, đậm) + Text; modal = Heading + Text + link gạch chân. (2) Một setting `color_scheme`, mặc định `scheme-2`; hai nền nâu → FR (chờ hex thật từ designer). (3) < 48em: ẩn mũi tên, giữ chevron + pause; chữ xuống dòng; chiều cao thanh = thông báo dài nhất (chồng lưới, không CLS khi đổi); modal gần full có lề; tối đa 5 thông báo.
- 2026-11-30 (lead, sau task-planner; báo người dùng): sửa 2 chỗ xung đột hợp đồng snippet: (a) ≥ 2 thông báo thì gốc KHÔNG `role="region"`/`aria-label` (carousel đã là region) — tránh 2 landmark lồng trùng tên; (b) bỏ "chồng lưới": track flex của carousel đã cao bằng slide cao nhất; CLS 0 chứng minh bằng đo (T04-P1). Không khai `enabled_on`.
- 2026-11-30 (người dùng "ok", sau code-reviewer T01-P1): ngân sách DOM sửa thành ≤ 30 node cố định (carousel + dialog) + ≤ 14 node/thông báo, ≤ 100 với 5 thông báo đủ link (cũ ≤ 15/tb, ≤ 90 bỏ quên phần cố định).
- 2026-11-30 (người dùng "ok", sau code-reviewer T02 P2 #2): chữ dùng CLASS preset có sẵn trong markup (`body-lg` cho thanh, `heading-xl` cho tiêu đề modal, `body-md` cho link modal) thay khai báo token tay (tay bỏ qua setting line-height của merchant). Liquid-builder thêm class trong Task.02 (ngoại lệ "chỉ stylesheet"). FR-AB-3 thu hẹp còn preset cho Heading của thanh (hoa, đậm, ls rộng). Vòng focus chevron bị `overflow` track cắt → sửa trong T02.
- 2026-11-30 (người dùng "ok", nhánh fix P2 sau T02): ≥ 48em mũi tên prev/next đặt ở hai mép khung nội dung căn giữa rộng `var(--stf-page-width, var(--stf-container-xl))`; pause giữ sát mép phải viewport, cột trống đối xứng bên trái; viewport hẹp hơn khung thì như cũ. Chỉ CSS lưới (ảnh: mũi tên cách nhau ~1375px quanh tâm ở 1904, pause ngoài cặp mũi tên). Kèm dọn 2 P2 (grid-area track trùng carousel, underline trùng UA).
- 2026-11-30 (người dùng "ok", sau perf-auditor T04 đo bù T01-P1): ngân sách DOM phần cố định sửa thành ≤ 32 node (đo suy ra 31; cũ ≤ 30); giữ ≤ 14/thông báo và tổng ≤ 100 với 5 thông báo đủ link (đo suy ra 96). Hover gạch chân link thanh bọc `@media (hover: hover)` (focus-visible ngoài media).
- 2026-11-30 (người dùng "làm luôn", sau code-reviewer T05 P2-1): `default` của setting `heading`/`text` dùng khóa `t:` (`announcement_bar.block.heading.default`, `.text.default` trong `en.default.schema.json`) để merchant ngôn ngữ khác không thấy chữ mẫu tiếng Anh cứng. Đường siêu nhanh (CLAUDE 12.6).
- 2026-11-30 (người dùng "ok", sau perf-auditor T06 đo 10×2): AC-T06-P1 sửa thành "không hồi quy so baseline `dev` cùng điều kiện (≥ 10 lần/thiết bị, kiểm định không có ý nghĩa) + 0 long task từ file theme + CLS ≤ 0,1". Lý do: baseline chưa có block mobile trung vị 88,5 (TBT script Shopify wpm/perf-kit ~426 ms), nên "mobile ≥ 90" không chứng minh được ở cấp block. Mục tiêu dự án mobile ≥ 90 chuyển sang mốc template (3 trang), kèm ghi chú TBT ngoài theme trên cửa hàng dev.
- 2026-11-30 (người dùng "ok theo A", ĐỔI HƯỚNG — FIX-SCHEME): gỡ setting `color_scheme` của section; màu lấy từ Theme settings `announcement_color_scheme` (default `scheme-3`, nền nâu giữ nguyên). Chi tiết: Biên bản `docs/plans/site-header.md` cùng ngày.
- Còn mở (designer, không chặn): hex nâu, kiểu chuyển động (mặc định theo carousel), hover (mặc định focus ring toàn cục), preset chữ (mặc định preset nhỏ có sẵn gần nhất, ghi chưa ánh xạ).

## 1. AC của block
1. Cho trước 1 thông báo, Khi render, Thì chỉ có Heading + Text (+ `<a>` nếu có Link), 0 nút, 0 `<dialog>`, 0 script carousel.
2. Cho trước 2–5 thông báo, Khi render, Thì có carousel bar (trước/sau/pause, không chấm), mỗi slide có nút chevron `command="show-modal"` `aria-haspopup="dialog"` mở MỘT modal liệt kê đủ thông báo theo thứ tự; Esc/nút đóng trả focus về chevron.
3. (A11y) axe 0 vi phạm thanh + modal mở; bàn phím đủ; vùng chạm nút ≥ 24×24; link có dấu hiệu ngoài màu (gạch chân hover/focus trên thanh, luôn gạch ở modal); reflow 320px không cuộn ngang; reduced-motion không tự chạy.
4. (Perf) CLS do thanh = 0 khi chuyển thông báo và khi tải (chiều cao cố định theo mục dài nhất); JS mới 0 B; CSS section ≤ 1,4 KB min (ước tính, chốt sau lần đo đầu).
5. Theme editor thật: thêm/xóa/kéo block, chọn block → thanh hiện đúng slide; section render lại không lỗi (trả nợ editor PRD-01/02).
6. Header group: section nằm trong `header-group`, hiện trên mọi template; `theme check` 0 error; `validate_theme` sạch; theme dev upload OK.

Issue 5W1H: What thanh thông báo + modal · Why thay countdown · Who merchant/khách · Where header group · When PRD-03 · How section block + carousel bar + overlay-dialog.

## 2. File (đường dẫn · chủ · tầng)
Mới: `sections/announcement-bar.liquid` (liquid-builder markup/schema 01–02, 05; css-builder stylesheet 02, 04) · `sections/header-group.json` (liquid-builder 01).
Sửa: `layout/theme.liquid` (liquid-builder 01: `{% sections 'header-group' %}` đầu `<body>`, trước `<main>`) · `locales/en.default.json` (01 tối thiểu, 05 hoàn thiện) · `locales/en.default.schema.json` (01, 05).
Fixture (gitignored, không stage): `templates/index.qa-announcement-bar.json`, `sections/qa-announcement-bar.liquid` nếu cần (1 / 3 / 5 thông báo, chữ dài, 2 instance).
Không động: `snippets/carousel.liquid`, `snippets/overlay-dialog.liquid`, assets JS, base.css, css-variables, config.
Tài liệu (C2, doc-writer): `docs/announcement-bar-liquid.md`, `docs/header-group-json.md`, `docs/theme-liquid.md`, `docs/impact-map.md`.

## 3. Cây block
Section `announcement-bar` khai `blocks: [{ type: "announcement", ... }]`, `max_blocks: 5`. Preset section: 1 block announcement (không lặp default). `header-group.json`: type `header`, sections `{ "announcement-bar": { type: "announcement-bar", blocks: … } }` với 1 thông báo nội dung mặc định. Tên block trong editor = Heading.

## 4. Schema
Section: `color_scheme` (color_scheme, default `scheme-2`), `autoplay` (checkbox, true), `interval` (range 3–10 s, step 1, default 5). Block `announcement`: `heading` (inline_richtext hoặc text, default "Hassle-free returns"), `text` (text, default "30-day postage paid returns"), `link` (url), `link_label` (text, rỗng → `t: announcement_bar.shop_now`). Mọi nhãn `t:`; id ổn định. Kiểm `range` ≥ 3 bước (CLAUDE §13).

## 5. Hợp đồng DOM
Gốc: `<div class="announcement-bar color-{{ scheme }}">`; chỉ khi 1 thông báo thêm `role="region" aria-label="{{ 'announcement_bar.label' | t }}"`. 1 thông báo: `<p class="announcement-bar__item">` gồm `<span class="announcement-bar__heading">`, `<span class="announcement-bar__text">`; Link → bọc nội dung bằng `<a class="announcement-bar__link">`. Nhiều: slides là `.carousel__slide` theo hợp đồng carousel (role group, aria-roledescription slide, `aria-label` `carousel.slide_label`, `{{ block.shopify_attributes }}`), bên trong item như trên + `<button type="button" class="announcement-bar__more" command="show-modal" commandfor="announcement-{{ section.id }}" aria-haspopup="dialog" aria-label="{{ 'announcement_bar.view_all' | t }}">` icon chevron-down. carousel id `announcement-{{ section.id }}-carousel`, label `t: announcement_bar.label`. Modal: overlay-dialog id `announcement-{{ section.id }}`, variant `modal`, title `t: announcement_bar.all_title`, `title_hidden: true`, content `<ul class="announcement-bar__list">` mỗi `<li>`: `<p class="announcement-bar__list-heading">`, `<p>` text, `<a>` nhãn link (chỉ khi có Link). Không heading thật trong thanh/modal (chữ đoạn).

## 6. Hợp đồng CSS
| Nhóm | Tầng | Nhà |
|---|---|---|
| Bố cục item một dòng/căn giữa, heading hoa đậm + letter-spacing (preset có sẵn), chevron, gạch chân hover/focus, danh sách modal (cột 45rem, kẻ, nhịp), < 48em ẩn `.carousel__prev/next` trong section (chiều cao do track flex của carousel) | 4 | `{% stylesheet %}` section |
| Màu | class `color-<scheme>` có sẵn | — |
| Nền nâu, kẻ #EBEBEB, preset chữ thiếu | FR | `docs/foundation-requests.md` |
Không `{% style %}` (không biến theo instance ngoài scheme). Không lặp base.css/snippet. Override snippet chỉ qua selector có tiền tố `.announcement-bar`.

## 7. JS
Không mới. `carousel-slider.js` (module, chỉ khi count ≥ 2) và `overlay-dialog.js` (đã nạp mọi trang). `interval`/`autoplay` truyền qua tham số snippet.

## 8. Ảnh/asset
Không ảnh, không LCP ảnh. Icon `chevron-down` từ `assets/` theo cách carousel nạp icon (inline_asset_content). Không request mới ngoài JS carousel khi ≥ 2.

## 9. Ngân sách
CSS section ≤ 1,4 KB min (ước tính) · JS +0 B (toàn theme hiện ~11,4 KB thô) · DOM ≤ 30 cố định + ≤ 14/thông báo, ≤ 100 tổng · CLS 0.

## 10. Phạm vi ảnh hưởng
`layout/theme.liquid` (mọi trang): thêm một dòng group. Snippet carousel, overlay-dialog: lần đầu có nơi gọi production — hồi quy theo `docs/impact-map.md`. Không đổi snippet.

## 11. Kiểm thử
`?view=qa-announcement-bar` (1/3/5, chữ dài, 2 instance) + trang chủ; 1440/768/375/320; scheme-1/2; reduced-motion; forced-colors; 3 engine; editor thật.

## 12. Rủi ro
Nhiều chevron (mỗi slide một nút) cùng mở một modal: chấp nhận. Màu nâu chờ designer.
