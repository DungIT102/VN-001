# faq.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/faq.liquid`
Liên quan: [_faq-item-liquid.md](_faq-item-liquid.md) · [rich-text-section-liquid.md](rich-text-section-liquid.md) · [header-text-liquid.md](header-text-liquid.md) · kế hoạch `docs/plans/home-h1.md`, task `docs/tasks/home-h1.md` (PRD-23, lô H1a)

Section "Câu hỏi thường gặp". Nó chỉ lo bố cục: một tiêu đề (static block `header-text`, id `heading`) và danh sách block [`_faq-item`](_faq-item-liquid.md). Viết tay. Merchant thêm nó trong theme editor; `page.faq.json` (PRD-31) đặt sẵn nó ở đầu trang với tiêu đề `h1`.

**Cho merchant:** FAQ không có tiêu đề thì câu hỏi là `h2`, nên không còn phải đặt nó sau một section có tiêu đề. Câu hỏi vẫn mở và đóng được khi trình duyệt tắt JavaScript.

## 0. Trước khi sửa tay
- Nguồn sự thật là file này. Không có generator. Quyết định: `docs/tasks/home-h1.md` mục 1 và 5 (mục 5 thắng khi khác mục trên).
- Ba chuỗi là **hợp đồng** giữa section và block: `data-faq-item` (mục 3), `<h2 data-faq-question` và `</h2><!--/faq-question-->` (mục 3a). Hai file phải đi cùng nhau.

| Đơn vị | Nơi dùng | Mã | JS | Ngân sách |
|---|---|---|---|---|
| Section + static block + theme block | trang chủ, trang nội dung, `page.faq.json`; `disabled_on`: `header`, `footer`, `custom.overlay` | PRD-23, PRD-31 | Không | CSS 494 B min (`minify-stylesheet.cjs`, 2026-12-26). Trần ba file H1a 3.050 B là của đợt PRD-23, lúc đó đo 3.049 B |

## 1. Vì sao tiêu đề là static block
**Vấn đề.** Bố cục "tiêu đề bên trái" cần biết đâu là tiêu đề, đâu là câu hỏi.
**Giải pháp.** `{% content_for 'block', type: 'header-text', id: 'heading' %}` cho tiêu đề, `{% content_for 'blocks' %}` cho câu hỏi.
**Ưu.** Hai cột làm bằng CSS grid; tiêu đề luôn đứng đầu DOM.
**Nhược.** Merchant không kéo tiêu đề xuống dưới câu hỏi (chỉ tắt được).
**Cách khác.** `header-text` là block thường trộn với câu hỏi: kéo thả tự do, nhưng bố cục hai cột vỡ khi thứ tự lạ.

## 2. Setting
| Setting | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng | Hiệu lực |
|---|---|---|---|---|
| `layout` | Vị trí tiêu đề | **`centered`** / `split` | class `s-faq--split` | Ngay |
| `open_first` | Mở sẵn câu đầu | **tắt** | thêm `open` vào `<details>` đầu | Ngay |
| `color_scheme` | Bảng màu | **`scheme-1`** | class `color-<scheme>` | Ngay |

Giá trị scheme rỗng thì code lùi về `scheme-1`.

Preset: tiêu đề "Frequently asked questions" (`subheading`, `description` rỗng) và 4 câu `item_1` đến `item_4`. Câu 2–4 lấy câu hỏi mẫu từ `t:faq.presets.question_2` … `question_4`; câu 1 dùng default của block.

## 3. `open_first`: thay chuỗi trong HTML đã gom
**Vấn đề.** Muốn câu đầu mở sẵn, nhưng `content_for 'blocks'` chỉ truyền được `closest.*`, không truyền tham số tự do (task mục 1), và theme block không đọc setting của cha.
**Giải pháp.** Section `capture` cả danh sách rồi:
```liquid
assign list_html = list_html | replace_first: 'data-faq-item', 'data-faq-item open'
```
**Ưu.** 0 JS. Block trống không in marker, nên lần khớp đầu là câu đầu **có nội dung**.
**Nhược.** **Đổi tên `data-faq-item` ở block mà quên section thì không có lỗi nào, chỉ là không câu nào mở.** Nếu trong block, chữ của merchant đứng trước marker, chữ đó có thể bị thay nhầm.
**Cách khác.** Checkbox "Open" ở từng câu: không phải thay chuỗi, nhưng đổi setting đã chốt.

## 3a. Cấp tiêu đề của câu hỏi (PRD-31)
**Vấn đề.** Câu hỏi từng là `h3` cố định. Ở `page.faq.json` tiêu đề là `h1`, nên trang nhảy từ `h1` sang `h3`, thiếu `h2`.
**Giải pháp.** Block luôn in `h2` kèm dấu. Section đọc HTML của tiêu đề rồi đổi sang `h3` khi cần:

| Tiêu đề của section | Câu hỏi | Ghi chú |
|---|---|---|
| `h1` | `h2` | trường hợp của `page.faq.json` |
| `h2` (mặc định) | `h3` | như trước |
| `h3` đến `h6` | `h3` | như trước; câu hỏi không nằm dưới tiêu đề một cấp |
| Không có, hoặc bị tắt | `h2` | **trước đây là `h3`** |

```liquid
if heading_text contains '</h'
  unless heading_text contains '</h1>'
```
**Ưu.** Không thêm setting. Class `heading-xl` giữ nguyên nên giao diện không đổi theo cấp.
**Nhược.** **Đổi một dấu ở block mà quên section thì không có lỗi nào, câu hỏi chỉ đứng yên ở `h2`.** Hai dấu đều có ký tự `<`; chữ merchant đã được escape nên không giả được dấu.
**Bẫy.** Section tìm trong cả khối `header-text`, gồm phần mô tả. Merchant gõ một `h1` trong mô tả thì section hiểu là tiêu đề `h1`; tắt tiêu đề mà mô tả có `h2` đến `h6` thì câu hỏi thành `h3`. Hiếm, đã ghi ở `docs/refactor-backlog.md`.

`validate_theme` và `theme check` sạch, code-reviewer 0 P0/P1. Trên trang thật (AC C-A1, 2026-12-26): axe 0 vi phạm trong `main` ở 320 và 1440, gồm `heading-order` ở `page.faq` và `?view=qa-home-h1`.

## 4. Cấu trúc HTML
```
div.s-faq.color-<scheme>[.s-faq--split]
└ div.s-faq__inner
  ├ div.s-faq__heading   (chỉ khi tiêu đề có nội dung)
  └ div.s-faq__list      (chỉ khi có câu hỏi)
    └ details.b-faq-item …
```
- Gốc chỉ in khi tiêu đề hoặc danh sách có nội dung, hoặc đang ở theme editor.
- `s-faq--split` chỉ thêm khi `layout` là `split` **và** tiêu đề không trống, nên tắt tiêu đề thì danh sách chiếm một cột.
- Trong editor, `header-text` trống vẫn in khung nên cột tiêu đề vẫn còn.

## 5. CSS
Toàn bộ ở tầng 4 (`{% stylesheet %}`); không có `{% style %}`.

| Biến | Vai trò | Giá trị |
|---|---|---|
| `--stf-parent-align` | hợp đồng có sẵn: `header-text` căn lề "inherit" đọc biến này | `center`; `start` khi split từ `75em` |
| `--stf-local-s-faq-columns` | cột của `__inner` | `minmax(0, 1fr)`; split: `minmax(0, 1fr) minmax(0, 2fr)` |
| `--stf-local-s-faq-max` | bề rộng tối đa | `--stf-container-md` (960px); split: `--stf-page-width` (setting `page_width`, mặc định 1410px) |

File này không có nút chỉnh công khai riêng.

**Bẫy:** hai cột chỉ bật từ `75em` (1200px ở cỡ chữ gốc 16px). Ở 1199px vẫn một cột, tiêu đề căn giữa. Đó là chủ ý.

JavaScript: không có. Lý do dùng `<details>`: [_faq-item-liquid.md](_faq-item-liquid.md) mục 1.

## 6. Kiểm chứng đã ghi và nợ kiểm
Theo `docs/tasks/home-h1.md` mục 5 (2026-12-24, trang thật): a11y-auditor đạt N3, A1, A2 trên Chromium và WebKit ở 375 và 1440, axe 0 vi phạm khi đóng và mở. design-fidelity-qa đạt N1, N2, N4, N5, P1. Các kết quả này đo **trước** mục 3a.

**Nợ kiểm:** Tab hết trang FAQ và `forced-colors` (AC A7) · theme editor · NVDA/VoiceOver đọc tiêu đề nằm trong `summary` (chờ người) · Firefox cho A1/A2 · thứ tự Tab tới link trên WebKit.

## 7. Phạm vi ảnh hưởng
Chỉ file này khai `_faq-item`. Nó dùng `header-text` làm static block; sửa `header-text` thì kiểm cả FAQ.

## 8. Tự kiểm tra khi sửa
Fixture `templates/index.qa-home-h1.json` (không commit, có thể không có trên máy bạn), mở `/?view=qa-home-h1`: `faq_center`, `faq_split`, `faq_nohead`, `faq_empty`.
1. Đếm `.s-faq`: đúng 3 ngoài editor (`faq_empty` không in).
2. `details[open]` khi tải trang: `faq_split` có 1 (câu đầu có nội dung), `faq_center` có 0.
3. `faq_split`: ở 1440 hai cột, tiêu đề căn trái; ở 1199 một cột; ở 375 tiêu đề căn giữa.
4. `faq_nohead`: một cột ở 1440.
5. Tắt JavaScript: mỗi câu vẫn mở bằng chuột, Enter, Space; 2 câu mở cùng lúc được.
6. 320, 375, 768: `scrollWidth ≤ clientWidth`.
7. `theme check --path .`: 0 error. `node tools/qa/naming.cjs check sections/faq`: `FAIL=0`.
8. Cấp tiêu đề: `faq_center`, `faq_split` có câu hỏi `h3`; `faq_nohead` có `h2`; trang dùng `page.faq.json` có 1 `h1` và câu hỏi `h2`.

Cập nhật tài liệu này khi: đổi setting, preset, một trong ba dấu ở mục 0, breakpoint split, hoặc template dùng section.
