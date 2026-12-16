# Kế hoạch đã chốt: collection-banner (PRD-15)

Spec: `docs/specs/collection-banner.md` · Bản đồ: `docs/codebase-map.md` @a92bcdb · Đường: ĐẦY ĐỦ (9+ setting; ảnh có thể là LCP).

## 0. Biên bản chốt
- 2026-12-10, người dùng "chốt": **Phương án A**, section nguyên khối `sections/collection-banner.liquid`, không block, không JS.
- Được/Mất: A ít DOM/CSS/file, không JS; MẤT thứ tự cố định (chấp nhận). B (section + theme block) loại: nặng ~40%, +1–2 task. Loại hẳn: dùng lại slideshow (không dữ liệu collection, kéo JS); tách `slide-frame` (gắn `block.settings`).
- Mặc định người dùng "chốt" kèm theo:
  - Q1: "Background image scheme" là `color_scheme`, quyết màu chữ. Khi có ảnh, lớp phủ = màu nền của chính scheme đó, độ mờ cố định ~60% (tính ra 4.5:1 cho cả scheme tối #111/#FFF lẫn sáng trên ảnh xấu nhất; 50% thì trượt, 3.55:1). Không có setting độ mờ. Scheme có nền trong suốt thì không có lớp phủ; `info` nhắc merchant chọn ảnh đủ tương phản.
  - Q2: Quick navigation là hàng link chữ, tự xuống dòng, không menu con, CHƯA có ảnh. Phần ảnh làm ở nhánh `fix/` sau khi designer gửi giao diện.
  - Q3: mobile xếp dọc, căn giữa, token mobile sẵn có (fs-7xl mobile 42). Heading size: Medium = `.heading-5xl`, Large = `.heading-6xl`, X-Large = `.display-7xl` (mặc định). Content position 9 vị trí (như slide). Chữ hoa theo `type_heading_uppercase` (`--stf-tt-heading`, base.css:725 đã phủ `.display-7xl`).
- Quyết định của lead theo CLAUDE §7 (ảnh LCP quyết bằng setting): thêm `image_priority` (checkbox, mặc định bật), giống `slideshow.liquid:132`. Đây là setting thứ 10.
- Còn mở: designer D1–D7 (spec §14), không chặn.
- 2026-12-10 đổi (người dùng "Đồng ý", sau đo T02): (a) Q1 sai với scheme-3/4 (chữ trắng trên nền nâu: ảnh trắng 2,62 / 4,09:1) → lớp phủ TRUNG TÍNH theo màu chữ scheme: chữ sáng → `--stf-color-overlay` (đen), chữ tối → trắng, độ mờ 0,6; Liquid chọn bằng `color_brightness` của `scheme.settings.text` trong `{% style %}` (tầng 5, một biến `--stf-collection-banner-overlay`); đạt ≥ 5,7:1 mọi scheme/ảnh; mất ánh màu scheme. (b) `adapt` với ảnh dọc cao 2137 px → banner có ảnh `max-height: 100svh`, ảnh `object-fit: cover`; `info` của `image_ratio` nói rõ (T05).
- 2026-12-10 đổi (người dùng "Đồng ý", sau dfqa T02-N2): tỉ lệ ảnh là chiều cao TỐI THIỂU; nội dung dài hơn (mobile 16:9/21:9) thì banner cao lên, ảnh cover. Lý do: giữ tỉ lệ phải cắt chữ (1.4.10).
- 2026-12-10 đổi (người dùng "đồng ý", sau T07-A3 P0: header trong suốt chữ trắng cố định trên lớp phủ trắng scheme chữ tối = 1,00/2,85:1): banner CHỈ phát `data-transparent-header-ready` khi chữ scheme sáng (lớp phủ đen); scheme chữ tối → header giữ nền đặc. `info` của `transparent_header` nói rõ. AC-T07-A1: `region` ở `#shop-hcaptcha-badge-container` (Shopify chèn) = artifact nền tảng, ĐẠT có ghi chú.
- 2026-12-16 (FIX-21, mốc template) người dùng "Có" (chốt A): dưới 48em ảnh banner khai `sizes` 75vw thay 100vw (điện thoại tải 550 px thay 750 px). Được: best-sellers mobile Perf 89 → 93, LCP 3,5 → 2,9 s (đo thử qua proxy). MẤT (chấp nhận): ảnh kém nét hơn trên điện thoại; LCP vẫn > 2,5 s → ghi nợ. Loại B: giữ nguyên (dưới mục tiêu 91).

## 1. AC của block
- AC-B1: Collection có ảnh, layout = Background image → ảnh `collection.image` (hoặc ảnh merchant chọn) phủ banner, tiêu đề h1 = `collection.title`, mô tả = `collection.description` khi bật, lớp phủ màu nền scheme ~60%.
- AC-B2: Collection không ảnh, hoặc layout = Plain → banner nền trơn theo scheme, chiều cao theo nội dung; không phát thẻ `<img>`, không giữ chỗ ảnh.
- AC-B3 (perf): khi có ảnh và `image_priority` bật thì ảnh eager + `fetchpriority="high"`, có width/height/`sizes`/`widths`. CLS của section ≤ 0.01 ở 375 và 1440. CSS của section ≤ trần ước tính (§9). JS = 0 byte.
- AC-B4 (a11y): đúng một `<h1>` trong banner. Tương phản chữ ≥ 4.5:1 (tiêu đề ≥ 3:1) ở plain mọi scheme và ở chế độ ảnh với scheme 1–4 trên ảnh trắng và ảnh đen. Quick navigation là `<nav aria-label>` + `<ul>`, mỗi link có vùng chạm ≥ 24 px. axe 0 vi phạm ở vị trí nghỉ. Reflow 320 px không cuộn ngang; tiêu đề dài tự xuống dòng.
- AC-B5: bật `transparent_header` và banner là section đầu có ảnh → header trong suốt qua `data-transparent-header-ready` (không sửa header). Plain thì không phát thuộc tính này.
- AC-B6: Content position đổi vị trí khối chữ trên ảnh theo 9 vị trí; Heading size đổi class theo bảng Q3.
- AC-B7: `templates/collection.json` có section này; `theme check --path .` 0 error; theme dev upload 200; không khóa thô trong editor.
## 2. File và tầng task
| File | Loại | Chủ | Task |
|---|---|---|---|
| `sections/collection-banner.liquid` | mới | liquid-builder (markup/schema); css-builder (`{% stylesheet %}`, `{% style %}`) | 01, 02, 04 |
| `templates/collection.json` | mới (chỉ banner; PRD-16 thêm main-collection) | liquid-builder | 01 |
| `locales/en.default.schema.json` | sửa (khóa `collection_banner.*`) | liquid-builder | 01, 05 |
| `locales/en.default.json` | sửa (aria-label nav) | liquid-builder | 01, 05 |
| `templates/collection.qa-collection-banner.json` | fixture (gitignored) | liquid-builder | 01 |
| `docs/collection-banner-liquid.md`, `docs/impact-map.md` | tài liệu | doc-writer | C2 |
Không động tới: header, slideshow, slide-frame, base.css (token thiếu → FR-CB-1). Task.03 N/A (không JS).

## 3. Cây block
Section nguyên khối, không `blocks`. `enabled_on: { templates: ["collection"] }`. Preset: chỉ `name`, không lặp giá trị default.

## 4. Schema
Nhu cầu → setting có sẵn: scheme → kiểu `color_scheme` (nhóm `color_schemes` toàn cục); chữ hoa → `type_heading_uppercase`; bề rộng trang → `page_width`. Setting mới (cấp section, vì toàn cục không có setting banner):
| id | type | default | Lý do không dùng setting có sẵn |
|---|---|---|---|
| `transparent_header` | checkbox | true | theo instance; mẫu slideshow:139 |
| `layout` | select `background_image`/`plain` | `background_image` | buộc plain kể cả khi collection có ảnh |
| `show_description` | checkbox | true | theo instance |
| `heading_size` | select `medium`/`large`/`x_large` | `x_large` | theo instance |
| `content_position` | select 9 vị trí (khóa `t:` như slide) | `middle_center` | theo instance |
| `color_scheme` | color_scheme | `scheme-1` | theo instance (header "Overlay", nhãn "Background image scheme") |
| `image` | image_picker | — | `info`: trống thì dùng ảnh collection |
| `image_ratio` | select `adapt`/`landscape_16_9`/`wide_21_9` | `adapt` | `info` như ảnh panel |
| `image_priority` | checkbox | true | CLAUDE §7 |
| `menu` | link_list | — | header "Quick navigation" |

## 5. Hợp đồng DOM
`<div class="collection-banner collection-banner--{layout hiệu dụng} collection-banner--pos-{content_position} color-{scheme}" id="CollectionBanner-{{ section.id }}" [data-transparent-header-ready khi ảnh + setting]>`. Bên trong:
- `.collection-banner__media` chứa `image_tag` (alt: `image.alt` hoặc rỗng = trang trí) và `.collection-banner__overlay` (aria-hidden);
- `.collection-banner__content` gồm `h1.collection-banner__heading.<class cỡ>`, `.collection-banner__description.rte` và `nav.collection-banner__nav[aria-label=t]` > `ul` > `li` > `a`.

Layout hiệu dụng = plain khi `layout == plain` hoặc không có ảnh nào. Nhiều instance: id theo `section.id`.

## 6. Hợp đồng CSS
| Nhóm quy tắc | Tầng | Nhà |
|---|---|---|
| Lưới chồng ảnh/nội dung (grid một ô), padding `--stf-space-48`, khoảng cách `--stf-space-40`, rộng mô tả, 9 vị trí, nav | 4 | `{% stylesheet %}` |
| `--stf-collection-banner-ratio` (adapt = `image.aspect_ratio`) | 5 | `{% style %}` neo `#CollectionBanner-{{ section.id }}`, chỉ phát khi có ảnh |
| Màu chữ/nền | 2a có sẵn | class scheme |
| Lớp phủ: `background: var(--stf-scheme-bg)` + `opacity` 0.6 | 4, tạm `/* MOVE→base.css */` | chờ FR-CB-1 `--stf-opacity-60` |
| Rộng mô tả ~570 | 4, tạm `/* MOVE→base.css */` | FR-CB-1 |
Mô tả không ép in hoa. Không lặp reset/kiểu chữ của base.css.

## 7. JS: không. Header trong suốt dùng lại `site-header.js:15` và `site-header.liquid:276`.

## 8. Ảnh
`image_tag` với `widths: '375, 550, 750, 1100, 1500, 1800, 2200, 2500'`, `sizes: '100vw'` từ 48em, 75vw dưới 48em (FIX-21). Khi `image_priority` bật: `loading: 'eager'`, `fetchpriority: 'high'`; còn lại lazy. Khung có `aspect-ratio` nên không gây CLS. Không preload thêm.

## 9. Ngân sách
CSS ≤ 2,9 KB minified (ước 2,5 KB + 15%, chốt sau lần đo đầu) · JS 0 · DOM ≤ 30 node + số link menu · request mới: 1 ảnh khi có ảnh · CLS ≤ 0.01.

## 10. Phạm vi ảnh hưởng
Không sửa file dùng chung. `collection.json` mới thay template mặc định của `/collections/<handle>`: kiểm lại header, skip link, footer.

## 11. Kiểm thử
URL `/collections/<handle>?view=qa-collection-banner`. Ma trận: ảnh/không ảnh/plain ép · scheme 1–4 · 3 vị trí đại diện · 375/768/1440 · tiêu đề dài, mô tả rỗng/dài có link · menu 0/3/12 link · header trong suốt bật/tắt.

## 12. Rủi ro
Scheme trong suốt trên ảnh sáng: merchant chịu (`info`). axe chỉ báo "incomplete" với chữ trên ảnh → đo tay trên ảnh trắng/đen.
