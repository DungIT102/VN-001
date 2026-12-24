# home-h1: task lô H1a (PRD-23)
Nguồn: `docs/plans/home-h1.md`; task-planner, 2026-12-24. G2a: lead duyệt 2026-12-24, đọc mục 5 TRƯỚC (có thay đổi).

## 0. Đường NHANH, một nhánh `feat/PRD-23-home-h1a-t01-02-frame-style`
12.2: (1) 0 JS; (2) chỉ thêm khóa locale, snippet/block chỉ gọi; (3) mỗi file ≤ 3 setting, ≤ 3 trạng thái (đóng, mở, rỗng); (4) không ảnh; (5) không dữ liệu product.
**Rủi ro perf:** (a) không ảnh LCP; (b) không JS; (c) mở câu do khách bấm, không tính CLS; (d) không sửa file nạp mọi trang. perf-auditor: không.

| Task | Agent, ước tính |
|-|-|
| 01-02 | liquid-builder → css-builder; 0,5–0,75 ngày (chưa hiệu chỉnh) |
| 03, 04 | N/A: `<details>`, không JS; rỗng làm ở 01-02 |
| 05 | N/A: chỉ có locale `en`, khóa đủ ở 01-02 |
| 06, 07 | mốc template |

AC block → AC task: N1→N1; N2→N2; N3→N1, N3; N4→N4, R2; A1→A1, A2, N5; P1→P1, R1; R1→R1.

## 1. Quyết định
| `open_first` (`content_for 'blocks'` chỉ truyền `closest.*`; tham số tự do chỉ cho static block) | Được | Mất |
|-|-|-|
| **Chọn: section `capture` câu hỏi rồi `replace_first: 'data-faq-item', 'data-faq-item open'`** | đúng setting, 0 JS; block trống không có marker | section dựa vào marker (hợp đồng) |
| Checkbox "Open" ở từng câu | không thay chuỗi | đổi setting đã chốt |

| Căn giữa (`--stf-parent-align` đặt ở file mới bị naming N4) | Được | Mất |
|-|-|-|
| **Chọn: preset `alignment: center` cho `header-text`, `header-button`** | 0 CSS, merchant sửa được | block thêm sau (inherit) căn trái; `faq` split giữ tiêu đề giữa tới khi chọn Left |
| Đặt `--stf-parent-align` | tự đúng | naming FAIL, cần ngoại lệ |

**`header-text` ẩn/trống:** section `capture` static block; `strip` trống thì không in `s-faq__heading`, không thêm `s-faq--split`, danh sách chiếm một cột. Trong editor, header trống vẫn in khung nên cột còn.

## 2. Hợp đồng DOM
```
<div class="s-rich-text color-{id} [s-rich-text--narrow|--wide] [s-rich-text--highlight-background|--highlight-underline]">
  <div class="s-rich-text__inner">blocks</div>
<div class="s-faq color-{id} [s-faq--split]"><div class="s-faq__inner">
  [<div class="s-faq__heading">header-text, id "heading"</div>]
  [<div class="s-faq__list">câu hỏi</div>]
<details class="b-faq-item" data-faq-item {shopify_attributes}>
  <summary class="b-faq-item__summary"><h3 class="b-faq-item__question heading-lg">{question|escape}</h3></summary>
  <div class="b-faq-item__answer body-base">{safe-rich-text}</div>
editor, thiếu question hoặc answer:
<div class="b-faq-item b-faq-item--empty" {shopify_attributes}><p class="b-faq-item__hint body-md">{'faq.editor_empty_item'|t}</p></div>
```
- Gốc section chỉ in khi nội dung capture khác trống hoặc `request.design_mode`.
- CSS (chỉ `{% stylesheet %}`): gốc `padding: space-64 layout-padding`; `__inner` giữa trang, `rich-text` max `container-sm`/`md`(mặc định)/`xl`, grid một cột `minmax(0,1fr)`, `gap space-24`, `text-align:center`; `faq` max `container-md`, split max `page-width` và từ 75em hai cột 1fr/2fr.
- Tô: `.s-rich-text--highlight-background :where(h1,h2,h3,h4,h5,h6) em` đảo `scheme-bg`/`scheme-text`, `box-decoration-break: clone` (kèm `-webkit-`); underline: `text-decoration` dày `border-bold`.
- `b-faq-item`: chép khuôn +/−, đường kẻ, cao `size-56`, nhịp chữ trả lời từ `_product-accordion` (không sửa file đó; không lấy uppercase).

## 3. Task.01-02
**File:** `sections/rich-text.liquid`, `sections/faq.liquid`, `blocks/_faq-item.liquid`, `locales/en.default.schema.json`, `locales/en.default.json`, `templates/index.qa-home-h1.json` (không commit), `docs/plans/home-h1.md`, `docs/tasks/home-h1.md`.
**Làm:** schema theo kế hoạch §4 (thứ tự: bố cục → kiểu → `color_scheme`; value `narrow|medium|wide`, `none|background|underline`, `centered|split`); `disabled_on` như `featured-collections`; preset `rich-text` = `header-text` + `header-button` chứa 1 `button`; preset `faq` = static `heading` (heading "Frequently asked questions", `subheading`/`description` rỗng) + 4 câu (câu 1 dùng default).

**Khóa** (schema): `rich_text.name`, `rich_text.settings.{text_width.{label,options.{narrow,medium,wide}},highlight.{label,info,options.{none,background,underline}}}`, `faq.name`, `faq.settings.{layout.{label,info,options.{centered,split}},open_first.label}`, `faq_item.name`, `faq_item.settings.{question,answer}.{label,default}`; màu dùng `t:settings.color_scheme`. Storefront: `faq.editor_empty_item`.

**Fixture** (`/?view=qa-home-h1`, theo thứ tự): `rt_medium` (như preset, background, tiêu đề có `<em>`); `rt_narrow` (underline, `<em>` dài xuống dòng, description có link + list, `text-link`); `rt_wide` (none, `custom-liquid`); `rt_empty` (0 block); `faq_center` (1 câu, `open_first` tắt); `faq_split` (`open_first`; câu 1 question rỗng + 12 câu, gồm 200 ký tự liền và question `<img src=x onerror=alert(1)>`); `faq_nohead` (split, header `disabled`, 1 câu); `faq_empty` (header `disabled`, 0 câu).

**LƯU Ý**
- Draft tách từ `dev`, locale khác nhánh PRD-20c: chỉ chép KHÓA MỚI, không đè file.
- Marker đúng chuỗi `data-faq-item`, đứng trước chữ merchant. `::details-content` + `interpolate-size` đặt trong `@media (prefers-reduced-motion: no-preference)`: luật `*` của `base.css` không chạm pseudo này.
- L5: question `escape`, answer `safe-rich-text`. L1: attribute theo điều kiện giữ dấu cách. C1–C3: không lặp reset, `summary{cursor}`, focus ring; không `max-content`/`nowrap`.
- Preset static dạng object `"static": true` + `block_order`; upload thử giá trị rỗng trong preset.

**AC.** Nháp = kiểm ở `../VN-003-home`; Trang = sau khi lead chép sang thư mục chính. FQ = design-fidelity-qa. Bằng chứng: số đo/ảnh; lệnh, file:dòng.

| ID | Đạt khi | Cách kiểm | Người, nơi |
|-|-|-|-|
| AC-T0102-N1 | `rt_medium` có heading, đoạn chữ, 1 nút; `__inner` 1440: narrow 720, medium 960, wide > 960 (±1); `faq_split`: hai cột ở 1440, một cột ở 1199; `faq_nohead` một cột ở 1440 | đo rect trên fixture | FQ, Trang |
| AC-T0102-N2 | Chỉ `em` trong tiêu đề có nền (`rt_medium`)/gạch (`rt_narrow`); `em` xuống dòng có đệm ở mỗi dòng; none chỉ nghiêng; tương phản chữ/nền tô ≥ 4,5:1 (≥ 3:1 chữ lớn) ở scheme-1…4 | computed style; đổi class `color-scheme-N` trên trang; Chromium, WebKit, Firefox | FQ, Trang |
| AC-T0102-N3 | Mỗi `summary` đóng/mở bằng chuột, Enter, Space, cả khi tắt JS; 2 câu mở cùng lúc được; khi tải `details[open]`: `faq_split` 1 (câu đầu có nội dung), `faq_center` 0 | Playwright, `javaScriptEnabled:false` | FQ, Trang |
| AC-T0102-N4 | Ngoài editor có đúng 3 `.s-rich-text`, 3 `.s-faq`; câu rỗng không in. Không tính: `header-button` 0 nút | đếm DOM | FQ, Trang |
| AC-T0102-N5 | 320, 375, 768: `scrollWidth ≤ clientWidth`; question `<img…>` hiện thành chữ, 0 dialog; 12 câu đủ 12 `details` | fixture | FQ, Trang |
| AC-T0102-A1 | axe 0 vi phạm mọi mức (include `.s-rich-text,.s-faq`, trừ ruột `.b-custom-liquid`), khi đóng và mở; `summary` có tên, cao ≥ 44 px, focus thấy được; tiêu đề `faq` h2, câu h3 | `preview.cjs` + axe + `settle()`, 375 và 1440 | a11y-auditor, Trang |
| AC-T0102-A2 | `forced-colors`: +/−, focus còn thấy, chữ tô đọc được; `reduce`: thời lượng của `::details-content` và icon ≤ 0,01 ms hoặc 0 | emulate + computed | a11y-auditor, Trang |
| AC-T0102-P1 | CLS khi tải ≤ 0,01 (chặn font, 375 và 1440); mỗi `details` ≤ 12 phần tử, không tính con của `__answer` | PerformanceObserver; đếm DOM | FQ, Trang |
| AC-T0102-R1 | theme check 0 error; `validate_theme` sạch; `naming.cjs check sections/rich-text sections/faq blocks/_faq-item` FAIL=0; `preset-dupes.cjs` (3 file) = 0; `stylesheet-comments.cjs` 0; 0 JS; CSS 3 file ≤ 2.560 B min (trần ước tính) | chạy ở gốc draft; byte: `minify-stylesheet.cjs` từ `tools/` thư mục chính trỏ file draft | code-reviewer, Nháp |
| AC-T0102-R2 | Diff đúng "File"; 0 khai báo lặp `base.css`; đúng §2 (gồm nhánh editor có `shopify_attributes`); §0.5 không P1; mỗi setting mới có lý do (kế hoạch §4), không trùng setting toàn cục; đạt 6 điểm "Setting thân thiện" §0.2 (bảng từng điểm) | đọc diff | code-reviewer, Nháp |

**Xong khi:** mọi AC ĐẠT, DoD CLAUDE §9. Lượt: code-reviewer (Nháp) → FQ → a11y-auditor.
**Bàn giao:** doc-writer; nợ: tách CSS accordion chung.

## 4. Câu hỏi mở (người dùng; mặc định)
1. Tiêu đề `faq` ẩn/đổi cấp, câu vẫn h3: nhận? Có.
2. `header-button` 0 nút vẫn chiếm khung: nhận? Có.
3. Muốn inherit tự căn giữa (ngoại lệ naming)? Không.

## 5. Lead duyệt G2a, 2026-12-24 (quyền tự chốt 24-12); thắng các mục trên khi khác nhau
- Câu 1, 2: theo mặc định. **Câu 3: ĐỔI thành Có.** Căn giữa bằng `--stf-parent-align` (hợp đồng có sẵn: `blocks/header.liquid`, `slide-frame`; `naming.cjs` đã miễn đúng biến này), KHÔNG khai `alignment` ở preset. `s-rich-text` đặt `center`; `s-faq` đặt `center`, `s-faq--split` từ 75em đặt `start`. Được: chọn "Heading on the left" là tiêu đề tự căn trái, block thêm sau tự căn giữa. Mất: thêm một ngoại lệ trong công cụ, dọn khi refactor.
- N1 thêm vế: `faq_split` ở 1440 tiêu đề căn trái, ở 375 căn giữa; block `header-text` thêm vào `rich-text` với `alignment` mặc định thì căn giữa.
- Nháp tách từ 18cde6a (nhánh PRD-20c), không phải `dev`; khi chép về vẫn chỉ thêm khóa locale mới.
- Fixture bổ sung: `<em>` đứng đầu và cuối tiêu đề (kiểm đệm ở mép).
- Sau lượt CSS (lead chốt 2026-12-24): câu hỏi dùng `heading-xl` thay `heading-lg` (14 px nhỏ hơn câu trả lời 16 px); `em` được tô dùng font của setting toàn cục "Highlighted heading" (có sẵn, trước đó không nơi nào dùng; §0.2; None thì giữ font tiêu đề); trần CSS 2.560 → 3.050 B min; duyệt các selector phần tử trong `s-rich-text__inner` và `__answer` (nội dung merchant nhập). Khóa thêm: `faq.presets.*`; `info` của `layout` đổi thành "On smaller screens, the heading sits above the questions."
- code-reviewer 2026-12-24: 0 P0/P1, được chép về. Lead sửa P2: `em` được tô dùng nét thẳng (`font-style: normal`, font tô chỉ nạp nét thẳng), `info` của `highlight` chỉ chỗ đổi font, chú thích `anywhere`. Giữ: chọn một câu trong editor không tự mở câu (giống `_product-accordion`; đề xuất chung ở backlog).
- 2026-12-24, trang thật: design-fidelity-qa ĐẠT N1, N2, N4, N5, P1 (Chromium; N1, N2 thêm WebKit, Firefox), 0 P0/P1. P2-1 (dấu đầu dòng lệch nhau trong chữ căn giữa): lead sửa, danh sách thành `inline-block` đi theo căn lề của khối, đo Chromium và Firefox 1440/375/320: lệch tâm 0, dấu cùng cột, cách đoạn trên 16 px. CSS 3 file 3.049 B (trần 3.050). P2-2 (CLS 0,036 ở 320 khi đổi font, chuỗi thử rất dài): do font (FR-21), theo dõi ở mốc template. P2-3 (khe 1–3 px giữa các dòng chữ tô): giữ.
- 2026-12-24, a11y-auditor ĐẠT N3, A1, A2 (Chromium, WebKit × 375, 1440; axe 0 vi phạm đóng và mở; focus 6,16–18,88:1; 320×256, chữ 200 %, giãn chữ đạt). Không làm: gạch chân riêng cho chữ tô ở forced-colors (chữ vẫn đọc được, `em` vẫn còn trong cây). Ghi vào tài liệu: `faq` không tiêu đề nên đứng sau section có tiêu đề. CHỜ NGƯỜI: NVDA/VoiceOver đọc tiêu đề nằm trong `summary`. Nợ: theme editor, WebKit thứ tự Tab tới link, Firefox cho A1/A2.
