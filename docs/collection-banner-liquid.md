# collection-banner.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/collection-banner.liquid` (đặt vào trang qua `templates/collection.json`)
Liên quan: [collection-json.md](collection-json.md) · [main-list-collections-liquid.md](main-list-collections-liquid.md) · [slideshow-liquid.md](slideshow-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [site-header-js.md](site-header-js.md) · [base-css.md](base-css.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Section đầu trang `/collections/<handle>` (PRD-15): in `<h1>` là tên collection, mô tả, hàng link "Quick navigation", và ảnh nền tùy chọn. Viết tay, 0 JS. Dữ liệu lấy từ object `collection` và setting của section. Người đọc: `templates/collection.json`, editor, và `assets/site-header.js` (đọc thuộc tính `data-transparent-header-ready`).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | một section nguyên khối, không block (phương án A) |
| Nơi dùng | `templates/collection.json` (`enabled_on.templates = ["collection"]`) |
| Mã PRD | PRD-15 · đường đầy đủ |
| JS | không (header trong suốt dùng lại `site-header.js`) |
| Ngân sách | CSS ≤ 2,9 KB min · DOM ≤ 30 node + số link · CLS ≤ 0,01 |
| Số đo | CSS 2298 B min / 689 B gzip; DOM 32 node khi 12 link; CLS ≤ 0,0016 (xem mục 7) |

## 0b. Trước khi sửa tay
Nguồn sự thật: file thật. **Tên khóa `t:slide.positions.*` thuộc slideshow**; section này mượn (xem mục 2), đổi khóa đó là đổi cả hai. Hai khai báo `MOVE→base.css` (mục 4.3) chờ FR-CB-1; khi chủ dự án thêm token vào base.css thì thay giá trị thô bằng token.

## 1. Quyết định kiến trúc (Biên bản chốt 2026-12-10, "chốt")
- **Vấn đề.** Trang collection cần banner có dữ liệu collection (tên, mô tả, ảnh) và tùy chỉnh trong editor.
- **Giải pháp.** Section nguyên khối, 9 setting (từ FIX-23; trước đó 10), không block, không JS.

| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| **A. Section nguyên khối** (chọn) | Ít DOM, CSS, file; 0 JS | Mất thứ tự cố định các phần tử (chấp nhận) | Có |
| B. Section + theme block | Merchant xếp lại thứ tự | Nặng thêm ~40%, +1–2 task | Kém |
| Dùng lại slideshow (loại hẳn) | Có sẵn | Không có dữ liệu collection, kéo JS | Không |
| Tách `slide-frame` (loại hẳn) | Dùng lại khung | Snippet gắn `block.settings` | Không |

- **Ưu.** Không JS; một file. **Nhược.** Thứ tự phần tử cố định; nav chưa có menu con và ảnh (chờ designer).

## 2. Setting và tham số
Hiệu lực = nơi đọc trong code. Section không đọc setting toàn cục nào ngoài `color_schemes` (qua picker) và `type_heading_uppercase` (qua preset chữ).
| id | Kiểu · mặc định | Ảnh hưởng | Hiệu lực |
|---|---|---|---|
| `layout` | select `background_image`/`plain` · **background_image** | `cb_layout`: plain khi chọn plain hoặc không có ảnh nào | Ngay |
| `image` | image_picker · trống | trống thì dùng `collection.image` | Ngay |
| `image_ratio` | select `adapt`/`landscape_16_9`/`wide_21_9` · **adapt** | class `--ratio-*`; `adapt` phát `--stf-collection-banner-ratio` | Ngay |
| ~~`image_priority`~~ | (đã bỏ ở FIX-23) | thay bằng snippet `image-loading`: vị trí 1 → `eager` + `fetchpriority: high`; 2–3 và `nil` → `eager`; > 3 → `lazy` | — |
| `transparent_header` | checkbox · **bật** | thuộc tính `data-transparent-header-ready` (điều kiện ở mục 4.5) | Ngay |
| `show_description` | checkbox · **bật** | in `.collection-banner__description` | Ngay |
| `heading_size` | select `medium`/`large`/`x_large` · **x_large** | class `heading-5xl` / `heading-6xl` / `display-7xl` | Ngay |
| `content_position` | select 9 vị trí · **middle_center** | class `--pos-*`, khóa `t:slide.positions.*` (mượn của slideshow) | Ngay |
| `color_scheme` | color_scheme · **scheme-1** | class `color-<id>`; độ sáng chữ quyết lớp phủ và header | Ngay |
| `menu` | link_list · trống | in `<nav>` khi có ≥ 1 link | Ngay |

Ảnh ưu tiên không còn là setting (người dùng chốt 2026-12-17): code `capture` kết quả `render 'image-loading', index: section.index` rồi `strip`; nếu là `high` thì đổi thành `loading: 'eager'` + `fetchpriority: 'high'` (biến `cb_loading`, `cb_fetchpriority`), còn lại truyền thẳng. Chi tiết: [image-loading-liquid.md](image-loading-liquid.md). Các setting khác: "theo instance" (Biên bản §4).

## 3. Cấu trúc HTML
```
div#CollectionBanner-<section.id>.collection-banner.collection-banner--{background_image|plain}
    .collection-banner--pos-<vị trí>.color-<scheme>[.collection-banner--ratio-<tỉ lệ>][data-transparent-header-ready]
├─ div.collection-banner__media            (chỉ khi background_image)
│  ├─ img.collection-banner__image
│  └─ div.collection-banner__overlay[aria-hidden]
└─ div.collection-banner__content
   ├─ h1.collection-banner__heading.<heading-5xl|heading-6xl|display-7xl>
   ├─ div.collection-banner__description.rte     (khi bật và mô tả không rỗng)
   └─ nav.collection-banner__nav[aria-label] > ul > li > a.collection-banner__link
```
Hợp đồng: `<h1>` duy nhất (`collection.title | escape`); `<nav aria-label>` + `<ul>` vì là danh sách link điều hướng; link hiện tại có `aria-current="page"`. id theo `section.id` nên nhiều instance không trùng.

### 3.1 Logic `alt`
`cb_alt = cb_image.alt`; nếu bằng `collection.title` thì đặt `''` (ảnh trang trí, tránh đọc trùng với h1). Lý do ghi nhận: Biên bản T05 ("alt rỗng cho ảnh collection"). **Bẫy / P2:** so sánh phân biệt hoa thường, alt "T-Shirts" khác title "T-shirts" thì vẫn bị đọc.

**Bẫy (FIX-46, commit `3ec8237`):** ảnh chưa nhập alt thì `image.alt` là `nil`, và `image_tag` bỏ hẳn thuộc tính `alt` (axe `image-alt`). Vì vậy code gán `cb_alt = cb_image.alt | default: ''` để luôn in `alt=""`.

## 4. CSS: nhà của từng quy tắc
### 4.1 Tầng
Tầng 1/2: dùng sẵn `color-*`, `.display-7xl`/`.heading-*`, `.rte`, token `--stf-space-*`. Tầng 3: không. Tầng 4 `{% stylesheet %}`: lưới một ô, tỉ lệ, 9 vị trí, lớp phủ, nav (2298 B min). Tầng 5 `{% style %}`: 2 biến, neo `#CollectionBanner-<id>`, chỉ khi `background_image`.

### 4.2 Biến tầng 5
| Biến | Khi nào phát | Giá trị | Đọc ở |
|---|---|---|---|
| `--stf-collection-banner-ratio` | `image_ratio == adapt` | `cb_image.aspect_ratio | round: 4` | `.collection-banner--ratio-adapt { aspect-ratio }` |
| `--stf-collection-banner-overlay` | chữ scheme tối (`color_brightness <= 125`) | `var(--stf-color-on-media)` (trắng) | `.collection-banner__overlay`, mặc định `var(--stf-color-overlay)` (đen) |

### 4.3 Lớp phủ trung tính và hai khai báo tạm
Chữ scheme sáng (brightness > 125) → lớp phủ đen; chữ tối → lớp phủ trắng; `opacity: 0.6`. Lý do (Biên bản 2026-12-10 đổi a): lớp phủ theo màu NỀN scheme trượt ở scheme-3/4 (ảnh trắng: 2,62 / 4,09:1). Mất: ánh màu của scheme.
| Khai báo tạm | Chờ | Thay bằng |
|---|---|---|
| `opacity: 0.6` ở `.collection-banner__overlay` | FR-CB-1 | `--stf-opacity-60` |
| `max-width: 36rem` ở `.collection-banner__description` | FR-CB-1 | `--stf-measure-narrow` |
Cả hai có chú thích `MOVE→base.css` trong code. Lưu ý: kế hoạch ghi rộng ~570 px, code dùng 36rem; lý do chọn 36rem chưa được ghi nhận (mục 10).

### 4.4 Chiều cao
`.collection-banner--background_image` có `max-height: 100svh`; tỉ lệ ảnh là chiều cao TỐI THIỂU: nội dung dài (mobile 16:9/21:9) thì banner cao lên (Biên bản 2026-12-10 đổi, tránh cắt chữ, WCAG 1.4.10). `width`/`max-width: 100%` chặn `aspect-ratio` làm rộng quá 320 px.

### 4.5 Điều kiện header trong suốt
`data-transparent-header-ready` chỉ phát khi đủ cả ba: `layout` hiệu dụng = background_image **và** `transparent_header` bật **và** `cb_text_brightness > 125` (chữ sáng, lớp phủ đen). Lý do (Biên bản 2026-12-10, T07-A3 P0): header chữ trắng trên lớp phủ trắng đo 1,00 và 2,85:1. Khi phát, `padding-block-start` = `var(--stf-sh-height, 0px)` + `--stf-space-48` để nội dung không chui dưới header. Bên đọc: `site-header.js` (`main > .shopify-section:first-child [data-transparent-header-ready]`) và CSS `body:has(...)` ở `site-header.liquid`. **Bẫy:** banner phải là section ĐẦU trong `main`.

## 5. JavaScript
Không. Hành vi duy nhất (header trong suốt) do `site-header.js` làm, không sửa.

## 6. Khả năng truy cập
| Hạng mục | Kết quả (nguồn: báo cáo T02, T05, T07) |
|---|---|
| Tương phản thấp nhất | 5,74:1 (scheme 1–4 trên ảnh trắng/đen, T02-A1) |
| axe, vị trí nghỉ | 0 vi phạm; reflow 320 px không cuộn ngang (T02-A2) |
| Trang thật | Tab: skip link → header → banner → newsletter (T07-A1) |
| Ghi chú T07-A1 | `region` ở `#shop-hcaptcha-badge-container`: Shopify chèn, không thuộc theme |
| Vùng chạm link | cao 38–40 px (≥ 24, dưới khuyến nghị 44: P2) |
| CHỜ NGƯỜI | NVDA/VoiceOver đọc h1 và tên nav "Quick links"; forced-colors |

## 7. Hiệu năng (Chromium, theme dev, báo cáo 2026-12-10)
| Chỉ số | Ngân sách | Đo |
|---|---|---|
| CSS | ≤ 2,9 KB min | 2298 B min / 689 B gzip |
| JS | 0 | 0 |
| DOM | ≤ 30 + số link (= 42 với 12 link) | 32 node khi 12 link |
| LCP | ảnh, High | ứng viên LCP là ảnh, ưu tiên High, 1 request |
| CLS | ≤ 0,01 | ≤ 0,0016 |
| Resource hint | ≤ 2 | 0 |
Ảnh: `widths: 375…2500`, `sizes: (min-width: 48em) 100vw, 75vw` (biến `cb_image_sizes`, dùng cho cả nhánh eager và lazy). Viewport từng số: xem `docs/reports/collection-banner.md`.

**Vì sao 75vw dưới 48em (FIX-21, người dùng chốt 2026-12-16).** Ảnh banner là LCP của trang collection. Với `100vw`, điện thoại 412 px DPR 1,75 tải bản 750 px (best-sellers 103 KB); `75vw` cho bản 550 px (59 KB). Lighthouse mobile phần theme, trung vị 5 lượt, theme dev qua `qa/gzip-proxy.mjs` (HTTP/2, TTFB mô phỏng 300 ms):

| Trang | Perf trước → sau | LCP trước → sau | A11y |
|---|---|---|---|
| /collections/best-sellers | 89 → 94 | 3.477 → 2.658 ms | 100 |
| /collections/all | 92 → 94 | 2.940 → 2.756 ms | 100 |

**Mất (chấp nhận):** ảnh kém nét hơn một bậc trên điện thoại. **Nợ:** LCP mobile vẫn trên 2.500 ms. Từ 48em trở lên không đổi (1440 px vẫn tải bản 1500).

## 8. Trạng thái biên
| Trạng thái | Kết quả |
|---|---|
| Collection không ảnh, hoặc `layout = plain` | plain: 0 `<img>`, cao theo nội dung, không phát `data-transparent-header-ready` |
| Mô tả rỗng hoặc tắt | không in `.collection-banner__description` |
| Menu rỗng hoặc 0 link | không in `<nav>` |
| Tiêu đề dài | `overflow-wrap: anywhere`, không cuộn ngang ở 320 px |
| Ảnh dọc cao (2137 px) với `adapt` | giới hạn `100svh`, `object-fit: cover` |

## 9. Phạm vi ảnh hưởng
Không sửa file dùng chung; mượn `t:slide.positions.*` và hook `data-transparent-header-ready`. Chi tiết: [impact-map.md](impact-map.md) mục PRD-15.

### P2 còn lại
Link nav cao 38–40 px; `alt` so sánh phân biệt hoa thường; nhãn "Adapt to image" dễ nhầm slideshow; scheme resolve 2 lần; ảnh `all-dresses` rộng 768 px (nội dung merchant).

### Nợ kiểm (trả ở mốc template, trước dev → staging)
Mô tả collection thật (store chưa có); editor không còn khóa thô; Firefox/WebKit; Lighthouse sau PRD-16. CHỜ NGƯỜI: NVDA/VoiceOver, forced-colors.

## 10. Câu hỏi mở
| # | Câu hỏi | Ai trả lời |
|---|---|---|
| 1 | Lý do chọn `max-width: 36rem` (spec đo ~570 px, CHƯA ÁNH XẠ #2) chưa được ghi nhận | chủ dự án / designer |
| 2 | Spec §14 D1 (mobile/tablet), D2 (overlay), D3 (heading size), D4 (chữ hoa), D5 (7 scheme so với 4), D6 (alt), D7 (Quick navigation, hover/focus): giá trị hiện tại là mặc định tạm của Biên bản, chưa designer nào xác nhận | designer |
| 3 | Padding `--stf-space-48` và khoảng `--stf-space-40` (spec đo ~50 và ~38): xấp xỉ | designer |
| 4 | FR-CB-1 (`--stf-opacity-60`, `--stf-measure-narrow`) | chủ dự án |

## 11. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error.
2. `/collections/<handle>?view=…` có ảnh, scheme-1: `.collection-banner__overlay` nền trắng, opacity 0,6; đúng 1 `<h1>`; khi banner là section 1, `<img>` có `fetchpriority="high"` và `loading="eager"`; ở vị trí > 3 là `lazy`.
3. Đổi sang scheme-3: lớp phủ đen; `data-transparent-header-ready` có mặt; header trong suốt. Scheme-1: thuộc tính vắng, header đặc.
4. `layout = plain`: 0 `<img>`, 0 `data-transparent-header-ready`.
5. Menu 12 link: DOM banner = 32 node.
6. 320 px, tiêu đề dài: `scrollWidth <= clientWidth`.
7. CSS min = 2298 B (trần 2,9 KB); JS = 0; tương phản thấp nhất ≥ 5,74:1.

Cập nhật tài liệu này khi: đổi setting hoặc class, FR-CB-1 được áp (xóa hai `MOVE→base.css`), đổi điều kiện header trong suốt, hoặc có số đo mới (Lighthouse sau PRD-16).
