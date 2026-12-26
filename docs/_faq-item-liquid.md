# _faq-item.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_faq-item.liquid`
Liên quan: [faq-liquid.md](faq-liquid.md) · [safe-rich-text-liquid.md](safe-rich-text-liquid.md) · [_product-accordion-liquid.md](_product-accordion-liquid.md) · kế hoạch `docs/plans/home-h1.md`, task `docs/tasks/home-h1.md` (PRD-23)

Block riêng tư: một câu hỏi và một câu trả lời. Chỉ section [`faq`](faq-liquid.md) khai nó. Viết tay, 0 JS. Giao diện công khai: hai setting, thuộc tính `data-faq-item`, và cặp dấu quanh câu hỏi (`data-faq-question`, `<!--/faq-question-->`).

## 0. Trước khi sửa tay
- Nguồn sự thật là file này; không có generator.
- **Giữ `data-faq-item` đứng trước mọi chữ của merchant.** Section dựa vào đó để mở câu đầu ([faq-liquid.md](faq-liquid.md) mục 3).
- **Giữ nguyên từng ký tự `<h2 data-faq-question` và `</h2><!--/faq-question-->`.** Section thay đúng hai chuỗi này để đổi cấp tiêu đề (mục 3a của tài liệu đó). Ví dụ đặt `class` trước `data-faq-question` thì section không tìm thấy, và không có lỗi nào báo.
- **Không viết chú thích trong `{% stylesheet %}`**; phần "vì sao" nằm ở `{% comment %}` phía trên.

## 1. Vì sao dùng `<details>`, không JS
**Vấn đề.** Mở/đóng bằng JS thì khi JS tắt hoặc lỗi, khách không đọc được câu trả lời.
**Giải pháp.** `<details>` + `<summary>`: trình duyệt tự xử lý chuột, Enter, Space và trạng thái mở. Theme ưu tiên HTML trước JS (`CLAUDE.md` §7).
**Ưu.** 0 byte JS; chạy khi tắt JavaScript; nhiều instance không cần khởi tạo.
**Nhược.** Chuyển động mở chỉ có ở trình duyệt hỗ trợ `::details-content` và `interpolate-size`; nơi khác mở ngay. Chọn một câu ở sidebar theme editor thì câu đó không tự mở (đã ghi ở `docs/refactor-backlog.md`).

Không dùng thuộc tính `name`, nên mở nhiều câu cùng lúc được: khách so được hai câu trả lời, và trang không nhảy khi mở câu khác (kế hoạch mục 5).

## 2. Setting
| Setting | Kiểu | Mặc định | Cách in |
|---|---|---|---|
| `question` | `text` | "How long does shipping take?" | `strip`, rồi `escape` |
| `answer` | `richtext` | đoạn văn mẫu | qua `safe-rich-text` |

Thiếu câu hỏi **hoặc** chữ trả lời (`strip_html` rồi `strip`): ngoài editor không in gì; trong editor in khung nét đứt `b-faq-item--empty` với chuỗi `faq.editor_empty_item`, để merchant còn chỗ bấm chọn.

## 3. Cấu trúc HTML
```
details.b-faq-item [data-faq-item] {block.shopify_attributes}
├ summary.b-faq-item__summary
│  └ h2[data-faq-question].b-faq-item__question.heading-xl   (section có thể đổi thành h3)
└ div.b-faq-item__answer.body-base
```
**Vì sao tiêu đề nằm trong `summary`.** Kế hoạch mục 5 chốt `<summary>` chứa heading, và AC A1 đòi cấp tiêu đề đúng thứ tự (ví dụ section `h2`, câu `h3`). Cả vùng `summary` bấm được. Trình đọc màn hình đọc tiêu đề trong `summary` thế nào thì **chưa xác minh** (nợ kiểm).

**Cấp tiêu đề.** Block luôn in `h2`; section quyết định cấp cuối cùng, vì block không biết tiêu đề của section. Tiêu đề `h1` hoặc không có tiêu đề: câu hỏi là `h2`. Tiêu đề `h2` đến `h6`: câu hỏi là `h3`. Bảng đầy đủ: [faq-liquid.md](faq-liquid.md) mục 3a. **Còn lệch kế hoạch PRD-23** ("cấp dưới của tiêu đề section"): tiêu đề `h3` trở xuống thì câu hỏi vẫn là `h3`; task PRD-23 mục 4 câu 1 đã chấp nhận.

## 4. CSS (tầng 4) và bẫy
**Vì sao câu hỏi chữ lớn hơn câu trả lời.** Bản đầu dùng `heading-lg`: 14px, nhỏ hơn câu trả lời 16px (task mục 5). Nên đổi sang `heading-xl` (`--stf-fs-xl`, hệ số 1 / 1.125, so với 0.875 / 1 của `--stf-fs-base` mà `body-base` dùng). **Bẫy: đừng hạ về `heading-lg`.** Task mục 2 vẫn ghi `heading-lg`; code và mục 5 mới đúng.

| Quy tắc | Vì sao |
|---|---|
| Dấu +/− là hai đường `border` (`::before`, `::after`) | còn thấy trong `forced-colors`; mở thì đường đứng quay thành nằm ngang |
| `display: flex` trên `summary` + `::-webkit-details-marker` | bỏ tam giác mặc định, kể cả Safari |
| `min-height: var(--stf-size-56)` | vùng bấm 56px (AC đòi ≥ 44px) |
| `overflow-wrap: anywhere` ở câu hỏi và câu trả lời | chuỗi dài không dấu cách vẫn co được trong grid |
| `> * + *` và `padding-inline-start` cho `ul, ol` | `base.css` bỏ hết margin, phải trả lại nhịp đoạn |
| heading trong câu trả lời: `font-size: inherit` | tiêu đề merchant gõ không lấn câu hỏi |
| `padding-block` trên của `__answer` | vòng focus của link ở dòng đầu không bị cắt |
| `::details-content` trong `@media (prefers-reduced-motion: no-preference)` | giảm chuyển động thì không animate; chỉ cắt trục dọc (`overflow-y: clip`) để vòng focus hai bên còn nguyên |

Thời lượng và easing: `--stf-duration-base`, `--stf-ease-out`. Animate `height` là ngoại lệ so với luật "chỉ `transform`/`opacity`"; kế hoạch mục 6 chọn làm nâng cấp dần.

## 5. Trạng thái biên và số đo
Trạng thái: đóng, mở, rỗng. DOM: ≤ 12 phần tử mỗi `details`, không tính con của câu trả lời (AC P1, đạt). Vòng focus 6,16–18,88:1; 320×256, chữ 200%, giãn chữ đạt (a11y-auditor, Chromium và WebKit, 375 và 1440).

Cấp tiêu đề mới: axe `heading-order` đạt trên trang thật (AC C-A1 của PRD-31, 2026-12-26).

**Nợ kiểm:** theme editor · NVDA/VoiceOver đọc tiêu đề trong `summary` · Firefox cho A1/A2 · thứ tự Tab tới link trên WebKit.

Trùng lặp đã biết: khuôn +/− và nhịp chữ giống `_product-accordion`; backlog đề xuất tách snippet `accordion-item`. Sửa một bên thì xem bên kia.

## 6. Tự kiểm tra khi sửa
Fixture `templates/index.qa-home-h1.json` (không commit), mở `/?view=qa-home-h1`.
1. `faq_split`: câu 1 (câu hỏi rỗng) không in; còn đúng 12 `details`.
2. Câu `<img src=x onerror=alert(1)>` hiện thành chữ, 0 hộp thoại.
3. Cỡ chữ tính toán của câu hỏi lớn hơn của câu trả lời.
4. `summary` cao ≥ 44px; axe 0 vi phạm khi đóng và khi mở (chờ `settle()`).
5. Giả lập `forced-colors`: thấy +/−. Giả lập `reduce`: không có chuyển động mở.
6. `node tools/qa/naming.cjs check blocks/_faq-item`: `FAIL=0`; `theme check --path .`: 0 error.
7. Cấp tiêu đề: câu hỏi ở `faq_split` là `h3`, ở `faq_nohead` là `h2`.

Cập nhật tài liệu này khi: đổi setting, cấp tiêu đề, class kiểu chữ, marker, hoặc tách snippet accordion chung.
