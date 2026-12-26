# _press-quote.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_press-quote.liquid`
Liên quan: [press-quotes-liquid.md](press-quotes-liquid.md) · [safe-rich-text-liquid.md](safe-rich-text-liquid.md) · [section-tabs-js.md](section-tabs-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h4.md` · task `docs/tasks/home-h4a.md`

> **Trạng thái 2026-12-26:** code đã commit (3cd8be96). Các AC trong `docs/tasks/home-h4a.md` ĐẠT trên trang thật (mục Lịch sử, các dòng 2026-12-26). **CHỜ NGƯỜI:** NVDA/VoiceOver, máy cảm ứng thật, theme editor thật, logo SVG và PNG trong suốt.

Block in một trích dẫn: logo, câu trích, tác giả, tên báo và link tới bài viết. Viết tay. Chỉ section `press-quotes` nhận block này.

**Trách nhiệm duy nhất:** nội dung của một trích dẫn. Hàng tab và việc ẩn, hiện khung thuộc section.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Block riêng tư, `"tag": null` |
| Yêu cầu | PRD-26, phần H4a |
| JS | Không |
| CSS | 685 B minified; trần chung với section 2.700 B |

**Trước khi sửa tay:** section tìm thẻ gốc, khung logo và `data-press-name` bằng **chuỗi chữ**. Sửa ba chỗ đó thì sửa cùng lúc `sections/press-quotes.liquid` ([press-quotes-liquid.md](press-quotes-liquid.md) mục 1.2).

## 1. Quyết định

### 1.1 Logo có `alt=""`, tên báo luôn là chữ
Tên báo được in thành chữ cạnh logo: trong `figcaption`, và trong tab dưới dạng `visually-hidden`. Logo vì vậy là ảnh trang trí. Nếu logo cũng mang `alt` thì trình đọc màn hình đọc tên hai lần.

Tên lấy theo thứ tự: `title` → alt của logo → trống. Trống thì section đặt tên tab là "Quote {số}".

### 1.2 Logo cao cố định 40 px
- **Vấn đề:** logo các báo có tỉ lệ rất khác nhau, mà `sizes` phải biết bề rộng ảnh.
- **Giải pháp:** chiều cao cố định, bề rộng tính từ tỉ lệ ảnh. Ví dụ logo tỉ lệ 3,2: `3,2 × 40 = 128`, `sizes="128px"`.
- **Bẫy:** số 40 nằm ở hai chỗ: `logo_height` trong Liquid và `--stf-size-40` trong CSS. Đổi một chỗ thì logo vẫn hiện, nhưng trình duyệt tải sai cỡ.
- Kiểu đặt trên chính ảnh (`b-press-quote__logo-image`), vì section lấy ảnh ra khỏi khung để đưa lên tab.

### 1.3 Block tự đọc cỡ chữ của section
Block đọc `section.settings.text_size` để chọn class. Bản trước để section chèn class bằng `replace`; đã đổi ngày 2026-12-25 sau khi code-reviewer nêu. Giá trị khác `medium` đều ra `heading-2xl`. HTML thô trên trang thật ra đúng cả hai class (2026-12-26).

| `text_size` | Class | Cỡ ở 375 / 1440 (Lịch sử task) |
|---|---|---|
| `large` | `heading-2xl` | 18 / 20 px |
| `medium` | `heading-xl` | 16 / 18 px |

### 1.4 Trích dẫn trống không in ra ngoài editor
"Trống" là không còn chữ sau khi bỏ thẻ, khoảng trắng và `&nbsp;`. Có logo mà không có chữ vẫn là trống. Trong editor, block hiện câu hướng dẫn.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị mặc định | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Publication name · `title` | Tên báo | trống | `figcaption`, tên tab, tên link | Ngay |
| Logo · `logo` | Ảnh logo | trống | Trên trích dẫn, hoặc trên tab khi có từ 2 trích dẫn | Ngay |
| Quote · `quote` | Câu trích (`richtext`) | câu hướng dẫn dán trích dẫn | `blockquote` | Ngay |
| Author · `author` | Tác giả | trống | `figcaption` | Ngay |
| Article link · `link` | Link bài viết | trống | Link "Read the article" | Ngay |

Lý do theo kế hoạch: đây là nội dung riêng của từng trích dẫn, không có setting toàn cục tương ứng. Chữ mẫu không chứa tên báo hay lời khen giả, theo ghi chú về Theme Store trong Biên bản chốt.

**Khóa locale:** `press_quotes.read_article`, `press_quotes.editor_empty_item` (`en.default.json`); `press_quote.name`, `press_quote.settings.*` (`en.default.schema.json`). **Bẫy:** nhóm chữ khách thấy là `press_quotes` (có s), nhóm schema của block là `press_quote`.

## 3. Cấu trúc HTML
```
div.b-press-quote#PressQuote-{section.id}-{block.id}[data-section-tab-panel][data-press-name]
  [div.b-press-quote__logo[data-press-logo] > img.b-press-quote__logo-image[alt=""]]
  figure.b-press-quote__figure
    blockquote.b-press-quote__quote
    [figcaption.b-press-quote__caption > span.b-press-quote__author, span.b-press-quote__publication]
  [a.b-press-quote__link > "Read the article" + tên báo visually-hidden]
  hoặc p.b-press-quote__hint                          trích dẫn trống, chỉ trong editor
```
- `blockquote` trong `figure`, nguồn trong `figcaption`: AC A1 của kế hoạch yêu cầu.
- Link có thêm tên báo ẩn, để nhiều link "Read the article" không trùng tên nhau.
- `quote` in qua `safe-rich-text`; `title`, `author`, `link` in qua `escape`.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 1, 2a, 2b | Token `--stf-space-…`, `--stf-size-40`, `--stf-size-44`, `--stf-border-thin`, `--stf-scheme-border`; class chữ `heading-2xl`, `heading-xl`, `body-md` |
| 4 | Luật `.b-press-quote…` trong `{% stylesheet %}` |
| 5 | Không có `{% style %}` |

Không có nút chỉnh công khai. **Bẫy:** `.b-press-quote` phải giữ `display: block`, vì section trả đúng giá trị này cho khung đang đóng. Đổi sang `flex` hay `grid` thì khung đóng và khung mở có chiều cao khác nhau.

## 5. JavaScript
Không cần. Việc đổi trích dẫn do `section-tabs.js` của section lo.

## 6. Khả năng truy cập
Link cao tối thiểu `--stf-size-44`. AC A1 đo chung cho section và block: **ĐẠT** (a11y-auditor, Chromium, 2026-12-26): axe 0 vi phạm ở 375 và 1440, tương phản thấp nhất 6,16:1 trên 4 scheme, chữ 200 % không tràn. Chi tiết: [press-quotes-liquid.md](press-quotes-liquid.md) mục 6. **CHỜ NGƯỜI:** NVDA, VoiceOver.

## 7. Hiệu năng
CSS 685 B min (`tools/qa/css-size.cjs`, 2026-12-26). Logo luôn `loading="lazy"`; task ghi logo nhỏ nên không phải ảnh LCP. LCP và CLS đo ở mức section (P1, P2 ĐẠT): [press-quotes-liquid.md](press-quotes-liquid.md) mục 7.

## 8. Trạng thái và nội dung biên
Bảng dưới theo code. Trang thật đã xác nhận (2026-12-26): logo cao 40 px và không phần tử nào tràn ở 1440, 375, 320 (N4); chữ `<b>` trong tên báo hiện thành chữ, khối trống không in cho khách (N1). Các dòng còn lại không có phép đo riêng được ghi nhận.

| Tình huống | Kết quả |
|---|---|
| Không tác giả, không tên báo | Không in `figcaption` |
| Có cả hai | "Tác giả, Tên báo" |
| Không link | Không in link |
| Logo rộng hơn màn hình | `object-fit: contain` giữ tỉ lệ |
| Chữ rất dài không dấu cách | `overflow-wrap: anywhere` cho xuống dòng |

## 9. Phạm vi ảnh hưởng
Chỉ `sections/press-quotes.liquid` dùng block này. Block gọi `safe-rich-text`. Bản đồ: [impact-map.md](impact-map.md), mục PRD-26.

## 10. Tự kiểm tra khi sửa file này
Fixture: `/?view=qa-home-h4a` (gitignored).
1. `shopify theme check --path .`: 0 error.
2. Nếu sửa thẻ gốc, khung logo hoặc `data-press-name`: `p1` vẫn có 3 tab, `p4` vẫn có 6 tab.
3. Ở `p4`, mọi logo cao 40 px ±1 và lệch tỉ lệ ≤ 1 %.
4. `p1`: chữ `<b>` trong tên báo hiện thành chữ, không thành thẻ.
5. `p2` (một trích dẫn, Medium): logo nằm trong khung, chữ trích dùng `heading-xl`.

Cập nhật tài liệu này khi: có kết quả các mục CHỜ NGƯỜI, đổi setting, chiều cao logo hoặc một trong ba dấu cắt chuỗi.

## Câu hỏi mở
- Vì sao logo cao 40 px? Task chỉ ghi "khung cao cố định". Cần designer hoặc chủ dự án xác nhận.
- Logo SVG và PNG trong suốt trên các bảng màu tối: chờ người kiểm (task ghi CHỜ NGƯỜI).
