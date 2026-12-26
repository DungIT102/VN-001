# press-quotes.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/press-quotes.liquid`
Liên quan: [_press-quote-liquid.md](_press-quote-liquid.md) · [section-tabs-js.md](section-tabs-js.md) · [product-tabs-js.md](product-tabs-js.md) · [outfits-liquid.md](outfits-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h4.md` · task `docs/tasks/home-h4a.md`

> **Trạng thái 2026-12-26:** code đã commit (3cd8be96). Các AC trong `docs/tasks/home-h4a.md` ĐẠT trên trang thật (mục Lịch sử, các dòng 2026-12-26). **CHỜ NGƯỜI:** NVDA/VoiceOver, máy cảm ứng thật, theme editor thật, logo SVG và PNG trong suốt.

Section in các trích dẫn mà báo chí viết về cửa hàng. Từ hai trích dẫn trở lên, một hàng logo làm nút chuyển. Viết tay. Merchant thêm section trong theme editor; chưa template chính thức nào đặt sẵn nó.

**Trách nhiệm duy nhất:** dựng hàng tab và xếp các trích dẫn vào cùng một ô. Nội dung từng trích dẫn thuộc block `_press-quote`; hành vi tab thuộc `section-tabs.js`.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, chỉ nhận block riêng tư `_press-quote`, tối đa 6 |
| Yêu cầu | PRD-26, phần H4a |
| JS | Không có file riêng. Dùng lại `section-tabs.js`, chỉ in khi có từ 2 trích dẫn |
| CSS | 1.914 B minified; cộng block là 2.599 B, trần 2.700 B |
| Không đặt được ở | nhóm header, footer, `custom.overlay` |

**Trước khi sửa tay:** nguồn sự thật là file thật. Section tìm dữ liệu trong HTML của block bằng **chuỗi chữ** (mục 1.2). Đổi thẻ mở trong `_press-quote` mà không đổi ở đây thì hàng tab hỏng, không báo lỗi.

```
_press-quote.liquid ──HTML──► press-quotes.liquid ──split──► hàng tab (logo, tên) + các khung
                                    │ có từ 2 trích dẫn
                                    ▼
                             section-tabs.js ──import(data-tabs-src)──► product-tabs.js
```

## 1. Quyết định

### 1.1 Hàng logo là tab
- **Vấn đề:** người dùng chốt "logo làm nút chuyển". Tắt JS vẫn phải đọc được mọi trích dẫn.
- **Giải pháp:** mỗi tab là link tới `id` của một khung. `section-tabs.js` nâng cấp các link thành tab. Trích dẫn **không** tự chuyển.

| Cách | Được | Mất |
|---|---|---|
| **A. Tab, dùng lại `section-tabs.js` (chọn)** | Đúng ý đã chốt; không thêm file JS; tắt JS vẫn đọc được | Mỗi lúc chỉ thấy một trích dẫn |
| B. Lưới, không JS | Nhẹ nhất, đọc hết ngay | Khác điều đã chốt |
| C. Carousel tự chạy | Có chuyển động | Chữ tự đổi khó đọc, cần nút dừng, nặng nhất |

### 1.2 Lấy logo và tên từ HTML của block
- **Vấn đề:** section không đọc được setting của block con, nhưng hàng tab cần logo và tên báo.
- **Giải pháp:** `capture` HTML của các block rồi cắt bằng `split`.

| Dấu | Dùng để |
|---|---|
| `<div class="b-press-quote"` | Tách từng khung và đếm số trích dẫn |
| `id="` đầu tiên trong khung | `href` và `id` của tab |
| `data-press-name="` | Tên của tab |
| `<div class="b-press-quote__logo" data-press-logo>` | Lấy logo, đưa lên tab rồi xóa khung logo cũ |

- **Ưu điểm:** merchant chỉ nhập một nơi. Chữ của merchant không giả được dấu, vì dấu bắt đầu bằng `<` kèm class của theme, còn `safe-rich-text` và `escape` không in ra chuỗi đó.
- **Nhược điểm:** hai file dính nhau. **Bẫy:** thêm class hoặc đổi thứ tự thuộc tính trên hai thẻ `div` đó là dấu không khớp nữa. Thêm một `<div>` bên trong khung logo thì logo bị cắt ở `</div>` đầu tiên.
- `tab_name` đã được escape ở block. **Bẫy:** escape lần hai ở section thì `&` hiện thành `&amp;`.

### 1.3 Mọi trích dẫn chung một ô lưới
- **Vấn đề:** `section-tabs.js` đặt `hidden`, mà `base.css` biến `[hidden]` thành `display: none !important`. Khung co theo trích dẫn đang mở, nên trang nhảy mỗi lần đổi.
- **Giải pháp:** các khung cùng `grid-area: 1 / 1`, ô cao bằng trích dẫn dài nhất. Khung đóng nhận `display: block !important; visibility: hidden`.

| Cách | Được | Mất |
|---|---|---|
| **A. Section ghi đè `[hidden]` của khung (chọn)** | Không đụng JS; trang không dời | Một ngoại lệ `!important` |
| B. Thêm tham số vào hai file tab | Không `!important` | Phải kiểm lại `outfits` và trang sản phẩm |

- `visibility: hidden` vẫn loại khung đóng khỏi phím Tab và trình đọc màn hình.
- **Nhược điểm:** một trích dẫn rất dài làm các trích dẫn ngắn có khoảng trống bên dưới.
- Luật xếp chồng nằm trong `@supports selector(:has(*))`. Trình duyệt không có `:has()` thì khi chưa có JS, các trích dẫn xếp dọc thay vì đè lên nhau.

### 1.4 Khi chưa có JS
`.s-press-quotes:not([data-upgraded])` cho hiện trích dẫn đầu, hoặc trích dẫn có `id` trên URL (`:target`). Dấu tab đi theo bằng các luật `:nth-child(2)` tới `:nth-child(6)`. **Bẫy:** tăng `max_blocks` quá 6 thì phải thêm luật cho tab thứ 7.

**Nhược điểm đã biết (P2, `docs/refactor-backlog.md`):** khi không có JS và URL trỏ tới trích dẫn thứ hai, dấu nhìn thấy nằm ở tab 2 nhưng `aria-current` vẫn ở tab 1, vì CSS không đổi được thuộc tính.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Quote text size · `text_size` | Cỡ chữ trích dẫn | `medium` / **`large`** | Block tự đọc: `large` là `heading-2xl`, `medium` là `heading-xl` | Ngay |
| `color_scheme` | Bảng màu | **`scheme-1`** | class `color-<id>` trên thẻ gốc | Ngay |

Lý do theo kế hoạch: câu dài và câu ngắn cần cỡ khác nhau theo từng section; bảng màu chọn theo section như các section khác. Preset có sẵn hai block `_press-quote`.

**Khóa locale của section:** `press_quotes.tabs_label`, `press_quotes.default_name`, `press_quotes.editor_empty` (`en.default.json`); `press_quotes.name`, `press_quotes.settings.text_size.*` (`en.default.schema.json`).

## 3. Cấu trúc HTML
```
section-tabs.s-press-quotes.color-{id}[data-tabs-src]
  [div.s-press-quotes__tabs[role=group][aria-label][data-section-tabs]        từ 2 trích dẫn
     > a.s-press-quotes__tab[id=PressTab-…][href=#PressQuote-…]
         > logo + tên visually-hidden, hoặc chữ tên báo]
  div.s-press-quotes__panels
     > các div.b-press-quote, hoặc p.s-press-quotes__hint (0 trích dẫn, chỉ trong editor)
[script type=module section-tabs.js]                                          từ 2 trích dẫn
```
Tab là `<a>` để chạy được khi không có JS. Tab đầu có `aria-current="true"`; script gỡ nó và đặt `role="tab"`, `aria-selected`.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 1, 2a, 2b | Token `--stf-space-…`, `--stf-size-44`, `--stf-size-120`, `--stf-container-sm`, `--stf-layout-padding`, `--stf-border-bold`, `--stf-border-thin`, `--stf-scheme-border`, `--stf-duration-base`, `--stf-ease-out`; class chữ `body-md` |
| 4 | Luật `.s-press-quotes…` trong `{% stylesheet %}` |
| 5 | Không có `{% style %}` |

Không có nút chỉnh công khai. Biến `--stf-local-s-press-quotes-mark` là nội bộ.

- Dấu của tab đang mở là `border` của `::after`, để còn thấy ở chế độ `forced-colors`. Logo không bị làm mờ.
- Hàng tab xuống dòng (`flex-wrap`), nên không logo nào nằm ngoài màn hình.
- `scroll-margin-top` của khung chừa chỗ để vẫn thấy hàng tab khi mở bằng link.

## 5. JavaScript
Không có JS mới. Giao diện của `section-tabs`: `data-tabs-src`, `data-section-tabs`, `data-section-tab-panel`, `data-upgraded`; xem [section-tabs-js.md](section-tabs-js.md). Một trích dẫn thì thẻ `section-tabs` vẫn in nhưng không nạp script.

| File | Raw | gzip, chưa minify |
|---|---|---|
| `section-tabs.js` | 5.150 B | 1.935 B |
| `product-tabs.js` (nạp bằng `import()`) | 2.701 B | 1.101 B |

## 6. Khả năng truy cập
Code đã làm: tên tab là tên báo; vùng chạm tối thiểu `--stf-size-44`; khung đóng không nhận Tab; `transition` chỉ dùng `opacity`.

**A1 ĐẠT** (a11y-auditor, trang thật, Chromium, 2026-12-26; `docs/tasks/home-h4a.md`, Lịch sử):

| Phép đo | Kết quả |
|---|---|
| axe, từng tab, 375 và 1440 | 0 vi phạm |
| Chiều cao tab | 56 px (ngưỡng 44) |
| Tương phản thấp nhất trên 4 scheme | 6,16:1 |
| Chữ 200 % ở 375 và 320 | không tràn trong section |
| `forced-colors`, `prefers-reduced-motion` | đã kiểm |

Bàn phím: N2 ĐẠT (bấm, mũi tên, Home, End, Space) ở Chromium 1440 và WebKit 375.

**Nợ (P2, backlog):** `product-tabs.js` không đặt `tabindex="0"` cho khung, nên trích dẫn không có link thì bàn phím không đưa focus vào khung được.

**CHỜ NGƯỜI:** NVDA, VoiceOver, máy cảm ứng thật, theme editor thật (E28 trong `docs/tasks/editor-debts.md`).

## 7. Hiệu năng
| Chỉ số | Đo được | Ngưỡng |
|---|---|---|
| CSS section + block | 1.914 + 685 = 2.599 B min (`tools/qa/css-size.cjs`, 2026-12-26) | 2.700 B |
| CLS khi đổi 3 tab và khi nâng cấp trễ 2 s (AC P1) | 0; mép trên section kế tiếp dời 0 px ở 375 và 1440, Chromium | ≤ 0,01 |
| Lighthouse ở vị trí 3 trang chủ (AC P2) | bảng dưới | LCP ≤ trang gốc + 0,15 s, Perf ≥ 91, Accessibility 100 |

P2, perf-auditor 2026-12-26 (`theme dev` qua proxy H2, `BLOCK=theme`, 3 vòng × 3 lượt, 9/9 lượt hợp lệ mỗi tổ hợp), trang gốc → trang có section:

| Thiết bị | Perf | LCP | CLS | Accessibility |
|---|---|---|---|---|
| Mobile | 92 → 93 | 2.910 → 2.835 ms | lớn nhất 0,0002 | 100 |
| Desktop | 93 → 94 | 1.437 → 1.388 ms | 0,0016 | 100 |

- Chênh LCP nằm trong nhiễu đo, không phải section làm trang nhanh hơn. LCP mobile trên 2,5 s có sẵn ở trang gốc.
- Khi **chặn font**, lúc tải trang ở 375 có một lần xô 0,016: chữ dự phòng làm trích dẫn thêm một dòng. Font tải bình thường thì 0.
- **Chưa đo:** section ở vị trí 1 hoặc 2.

## 8. Trạng thái và nội dung biên
Nguồn: N1 ĐẠT (HTML thô, trang thật, 2026-12-26) cho các dòng 0, 1, từ 2 trích dẫn và "Quote {số}". Riêng các dòng nói về editor là theo code, **CHƯA KIỂM** trong editor thật.

| Tình huống | Kết quả |
|---|---|
| 0 trích dẫn có chữ | Khách không thấy section; editor hiện "Add a press quote to show this section." nếu chưa có block nào |
| 1 trích dẫn | Không có hàng tab, logo nằm trên trích dẫn |
| Từ 2 trích dẫn | Logo chuyển lên hàng tab |
| Thiếu logo | Tab hiện tên báo |
| Thiếu cả tên báo và alt của logo | Tab ghi "Quote {số}" |
| Block trống, trong editor | Vẫn được tính là một khung, nên có tab của nó |

`tools/qa/press-quotes.cjs selftest` chạy trên **trang giả**: 14/14 bản cố ý làm hỏng đều bị bắt. Script không chạy Liquid, nên kết quả này không chứng minh section chạy đúng trên Shopify. Bằng chứng trên trang thật là các AC sau (2026-12-26):

| AC | Kết quả | Trình duyệt |
|---|---|---|
| N2 đổi trích dẫn, 60 s không tự đổi, nạp lại section | ĐẠT | Chromium 1440, WebKit 375; `n2early`, `n2cross` chỉ Chromium 1440 |
| N3 tắt JS, chặn từng file tab | ĐẠT | Chromium 1440, WebKit 375 |
| N4 không cuộn ngang, 4 logo cao 40 px | ĐẠT | Chromium 1440, 375, 320 |

**Bẫy:** không chạy `n3nojs` trên Firefox: trình duyệt sập và báo FAIL giả.

## 9. Phạm vi ảnh hưởng
Section dựa vào `section-tabs.js`, `product-tabs.js` và luật `[hidden]` của `base.css`. Đổi một trong ba thì kiểm lại section này và `outfits`. Bản đồ: [impact-map.md](impact-map.md), mục PRD-26.

Nợ đã ghi trong `docs/refactor-backlog.md`: CSS hàng tab và luật `:target` gần như bản sao của `outfits`.

## 10. Tự kiểm tra khi sửa file này
Fixture: `/?view=qa-home-h4a` (gitignored).
1. `shopify theme check --path .`: 0 error.
2. `node tools/qa/css-size.cjs sections/press-quotes.liquid blocks/_press-quote.liquid`: tổng ≤ 2.700 B min.
3. Đếm `!important` trong section: đúng 1 khai báo.
4. HTML thô: `p1` có 3 tab, tab 3 là "Quote 3"; `p2` 0 hàng tab; `p3` không in; `p4` 6 tab.
5. `node qa/press-quotes.cjs chromium 1440 n2` rồi `n3` (chạy từ `tools/`, biến môi trường ghi ở đầu script): `FAILED 0`.
6. Đổi `text_size` giữa Medium và Large trong editor: chữ trích dẫn đổi cỡ. Script không kiểm được bước này.

Cập nhật tài liệu này khi: có kết quả các mục CHỜ NGƯỜI, hoặc đổi dấu cắt chuỗi, setting, `max_blocks`, trần CSS.

## Câu hỏi mở
- Trần 6 trích dẫn: lead đã duyệt, lý do ghi lại chỉ là "bằng `outfits`" (task, D3).
- Cỡ Medium là 16/18 px (375/1440), Large là 18/20 px. Trước 2026-12-26 Medium dùng `heading-lg` 13/14 px, gần bằng dòng tác giả 12/13 px nên khó phân biệt.
- Section không có tiêu đề vì kế hoạch không nêu; lead duyệt theo mặc định. Chờ chủ dự án xác nhận.
- `press_quotes.*` mới có tiếng Anh. Thêm ngôn ngữ khác thì cần dịch.
