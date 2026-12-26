# home-h4a: task `press-quotes` (PRD-26)
Nguồn: `docs/plans/home-h4.md` (H4a, phương án A), 2026-12-25. Trạng thái: ĐÃ DUYỆT (lead, 2026-12-25; D1 cách A là ngoại lệ `!important` duy nhất; bốn câu hỏi mở theo mặc định).

## 0. Tóm tắt
**ĐẦY ĐỦ**, một nhánh `feat/PRD-26-press-quotes-t01-05`: trượt 12.2 (1) có tab. Gộp vì không viết JS mới; mất: diff lớn.
**Rủi ro perf:** (a) ảnh LCP: không, logo nhỏ; (b) JS lúc tải: có, `section-tabs.js` + `product-tabs.js` (1,7 KB gzip), chỉ khi ≥ 2 trích dẫn; (c) xê dịch: có, đổi trích dẫn; (d) file mọi trang: không → perf-auditor: P2, chung lượt Task.06 của PRD-25.
**Lượt:** liquid-builder (0,25 ngày) → css-builder (0,25) → kiểm (0,5); chưa hiệu chỉnh. js-builder: N/A. 07: mốc template.
**Chờ:** không (`section-tabs.js` đã commit 96160c86). Hai locale `en` TRÙNG PRD-25, PRD-28: ghép khóa, không chép đè.
AC block → task: N1→N1, N2; N4→N3; A1→A1; P1→P1, P2; R1→R1. Phần blog (N2, N3, S1): TẠM NGƯNG.

## 1. Lệch kế hoạch
**D1.** `section-tabs.js` đặt `hidden`, `base.css` biến thành `display: none !important`: ô lưới co theo trích dẫn đang mở, trái P1.
|Cách|Được|Mất|
|-|-|-|
|**A. Section ghi đè panel `[hidden]` của mình: `display: block !important; visibility: hidden` (chọn)**|Không đụng JS; trang không dời; trình đọc, phím Tab vẫn bỏ qua|Một ngoại lệ `!important`|
|B. Thêm tham số vào hai file tab|Không `!important`|Kiểm lại `outfits`, trang sản phẩm|

**D2.** Section không đọc được setting của block: block in logo có dấu, section chuyển logo lên tab (cách của `outfits`). **D3.** `max_blocks` 6, bằng `outfits`.

## 2. Hợp đồng DOM
```
section-tabs.s-press-quotes.color-{id}[data-tabs-src]
  [div.__tabs[role=group][aria-label][data-section-tabs]     (≥ 2 trích dẫn)
     > a.__tab[id][href=#{panel}][aria-current ở tab 1] > logo + tên visually-hidden | chữ tên]
  div.__panels > div.b-press-quote#PressQuote-{section.id}-{block.id}
     [data-section-tab-panel][data-press-name][shopify_attributes]
       [div.__logo[data-press-logo] > img[alt=""]]           (≥ 2: chuyển lên tab, bỏ khung)
       figure > blockquote + [figcaption: tác giả, tên báo]
       [a.__link: "Read the article" + tên báo visually-hidden]
script[type=module][src=section-tabs.js]                     (≥ 2 trích dẫn)
```
- Tên báo: `title`, trống thì `logo.alt`; vẫn trống thì tab ghi "Quote {số}", figcaption bỏ tên. Không tác giả, không tên: không figcaption.
- Khối trống = `quote` bỏ thẻ và khoảng trắng còn rỗng, kể cả có logo: chỉ in hướng dẫn trong editor. Không còn khối nào: khách không thấy section.
- Chưa có JS: panel 1 hiện, `:target` mở panel khác, đều bằng `visibility`.
- Cỡ chữ: block tự đọc `section.settings.text_size`, không chèn class bằng `replace` (lead chốt 12-25).

## 3. Fixture (gitignored)
`I1..I3`, `P` như `home-h3.md` §3, thay cho logo. `index.qa-home-h4a.json`:
```
p1 a "The Daily Example" I1, câu ngắn, tác giả, link /collections/all
   b "Evening & <b>late</b>", 600 ký tự có <em> ; c "" 1 câu ; d "Empty" P, "<p> </p>"
p2 medium, scheme-4: một khối P, tác giả, link
p3 một khối trống
p4 6 khối: logo I1, P, I2, I3 xen tên dài 40 ký tự
```
`index.qa-home-h4a-base.json` = bản sao `index.json` lúc đo; `…-3rd.json` = bản đó chèn `p1` ở vị trí 3. Hai bản này cần section `qa-product-card-hover` (thư mục chính có).

## 4. Task.01-05
**File:** `sections/press-quotes.liquid`, `blocks/_press-quote.liquid` (mới), `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/home-h4.md`, `docs/tasks/home-h4a.md`.
**Làm:** §1, §2; setting theo kế hoạch §3. Chữ mẫu ở `default`, preset chỉ khai hai `_press-quote`. `quote` mẫu: "Paste a sentence that a magazine or website wrote about your store."; `title`, `author` trống.
**Không làm:** sửa hai file tab, `outfits`, `base.css` (cần thì DỪNG); tự chuyển trích dẫn; blog.
**Bài học:** L1 L3 L5 C1 C2 C5 C8 C10 A7 J9 J11 K1 K2.
**LƯU Ý**
1. Xếp chồng và D1 nằm trong `@supports selector(:has(*))`: không có `:has` mà tắt JS thì hai trích dẫn đè lên nhau.
2. `quote` in qua `safe-rich-text`, không vào thuộc tính. `title`, `author`, `link` qua `escape` ở block; section không `escape` lần hai.
3. Logo: khung cao cố định, `contain`, `sizes` theo tỉ lệ ảnh, `loading="lazy"`.
4. Tab đang chọn: gạch chân hoặc viền, không làm mờ logo (C8). Chọn panel bằng `[data-section-tab-panel]`.
5. Cỡ chữ: Large `heading-2xl`, Medium `heading-lg` (đề xuất).

**Ai:** CR code-reviewer; FQ design-fidelity-qa; FN functional-qa; AA a11y-auditor; PA perf-auditor. `/?view=qa-home-h4a`; ≤ 2 AC mỗi lượt; `QA_NO_POPUP=1`; `settle()`.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|HTML thô: `p1` 3 tab, `<b>` thành chữ, tab 3 "Quote 3", không có `d`; `p2` 0 hàng tab, logo trong panel; `p3` không in; `p4` 6 tab|curl|FQ|
|N2|`p1`: bấm, mũi tên, Home, End, Space mở đúng một trích dẫn, URL không đổi; Ctrl + bấm: tab này không đổi; mở bằng `#PressQuote-…` của b: b hiện; 60 s để yên: không đổi. Thay `outerHTML` section 3 lần, bắn `shopify:block:select` vào b: mở b|`press-quotes.cjs n2,n2idle` Chromium 1440, WebKit 375; `n2early,n2cross` Chromium 1440|FN|
|N3|Tắt JS; chặn `section-tabs.js`; chặn `product-tabs.js`: đọc được cả 3 trích dẫn `p1`, mỗi lúc đúng 1 cái nhìn thấy, đầu trích dẫn không bị header che|`press-quotes.cjs n3`, Chromium 1440, WebKit 375; không chạy `n3nojs` trên Firefox (sập, FAIL giả)|FN|
|N4|1440, 375, 320: trang không cuộn ngang, chữ không tràn; `p4` logo lệch tỉ lệ ≤ 1 %, cao bằng nhau ±1 px|rect|FQ|
|A1|axe 0 mọi mức (include `.s-press-quotes`) 375, 1440, từng tab; `blockquote` trong `figure`; tên tab = tên báo; tab ≥ 44 px; panel ẩn không nhận Tab, không trong cây trợ năng; chữ 200 % ở 375 không cắt; chữ ≥ 4,5:1, dấu tab chọn ≥ 3:1 trên 4 scheme|axe, rect, công thức|AA|
|P1|Đổi cả 3 tab `p1`, và lúc nâng cấp (trễ `section-tabs.js` 2 s): mép trên `p2` dời 0 px, CLS ≤ 0,01 tính cả `hadRecentInput`, chặn font. Thẻ script `section-tabs.js` chỉ ở `p1`, `p4`|375, 1440; HTML thô|FQ|
|P2|`3rd` so `base`: LCP ≤ base + 0,15 s, Perf ≥ 91, Accessibility 100, CLS ≤ 0,01|`lighthouse-interleave.cjs`, `BLOCK=theme`, 3 vòng × 3 lượt, mobile, desktop|PA|
|R1|theme check 0 error; `validate_theme` sạch; `naming.cjs` FAIL=0; `preset-dupes`, `stylesheet-comments` 0 dòng; 0 lặp `base.css`; đúng 1 `!important`; CSS hai file ≤ 2.700 B min (lead chốt 12-25, đo 2.605); bảng lý do 7 setting; chữ mẫu không tên báo, lời khen, lorem ipsum; §0.5 không P1; diff đúng "File"|lệnh, bảng|CR|

**Bàn giao:** `docs/impact-map.md` (`section-tabs.js`). Khi commit code: gỡ khối Trạng thái ở hai doc, chữ "ở nháp" trong impact-map.

## 5. Câu hỏi mở (lead; mặc định Có)
1. D1 cách A? 2. Chữ link cố định "Read the article", không thêm setting? 3. Trần 6 khối? 4. Section không có tiêu đề (kế hoạch không nêu)?

## CÒN PHẢI THỬ TRÊN TRANG THẬT
`/?view=qa-home-h4a` (§3); code đã xong ở nháp.
- N1 (HTML thô), N4, P1: FQ. N2, N3 (`press-quotes.cjs`): FN. A1: AA.
- P2: `index.qa-home-h4a-base` và `-3rd`: PA.
- Xem một lần `text_size` medium và large (script không chạy Liquid); chưa ghi người kiểm, đề xuất FQ.
- Người dùng, khi trình: section có cần tiêu đề; cỡ Medium (13/14 px, đề xuất `heading-xl` 16/18); logo trên nền tối.
- CHỜ NGƯỜI: NVDA/VoiceOver; iPhone; editor thật; logo SVG, PNG trong suốt.

## Lịch sử
- 2026-12-25: bản đầu.
- 2026-12-25 tối, code-reviewer lượt 2: 0 P0/P1; validate_theme 4/4; section-tabs.js ở nháp giống bản commit. Lead chốt: trần CSS 2.700 B (đo 2.605). Sẽ sửa: block tự đọc section.settings.text_size thay cho chèn class bằng replace (chờ luồng viết script trả file). Hỏi người dùng khi trình trang thật: cỡ Medium 13/14 px gần bằng dòng tác giả 12/13 px, đề xuất heading-xl 16/18 px. Fixture home-h4a-base, -3rd cần section qa-product-card-hover (thư mục chính có).
- 2026-12-25 22:41, script tools/qa/press-quotes.cjs XONG (14/14 bản hỏng FAIL). Lệnh: chromium 1440 n2; n2idle; n3; n2early,n2cross; webkit 375 n2,n2idle,n3 (cùng tiền tố với PRD-28). Không chạy n3nojs trên Firefox (sập trình duyệt, báo FAIL giả). Đang sửa: khối tự đọc cỡ chữ.
- 2026-12-25 22:46, P2 ĐÃ SỬA ở nháp: khối tự đọc section.settings.text_size; validate_theme 2/2, theme check 0 error, selftest 14/14 bản hỏng FAIL. CODE XONG, chờ trang thật; xem một lần với text_size medium và large (script không chạy Liquid nên không chứng minh được).
- 2026-12-25 22:52, tài liệu press-quotes, _press-quote và impact-map (PRD-26, PRD-31, section-tabs, product-tabs) ĐÃ VIẾT. Khi commit code: gỡ khối Trạng thái ở hai doc, chữ ở nháp trong impact-map. Hỏi người dùng khi trình: section có cần tiêu đề không; cỡ Medium; logo trên nền tối.
- 2026-12-26, task-planner: đưa các chốt vào AC, LƯU Ý; thêm mục thử trang thật.
- 2026-12-26 04:15, code-reviewer rà phần sửa text_size và R1: PASS, 0 phát hiện; validate_theme 4/4, CSS 2.604 B. Cỡ chữ: medium 13/14 px, large 18/20 px (375/1440). Chép sang thư mục chính: 2 file mới + ghép khóa press_quotes, press_quote ở hai locale en (KHÔNG chép đè); phụ thuộc đều giống. Còn: trang thật.
- 2026-12-26 04:48: code đã chép vào thư mục chính (2 file, ghép khóa locale), theme check 268 file 0 lỗi. Trang thật, HTML thô: N1 ĐẠT (p1 3 tab, <b> thành chữ, Quote 3, không có d; p2 0 hàng tab, logo trong panel; p3 trống; p4 6 tab); section-tabs.js chỉ ở p1, p4 (P1 phần thẻ script); text_size: heading-2xl và heading-lg ra đúng. Đang chạy N2, N3.
- 2026-12-26 04:51, trang thật: N2 (n2, n2idle 60 s) và N3 ĐẠT ở Chromium 1440, WebKit 375; n2early, n2cross ĐẠT Chromium 1440; mọi nhóm FAILED 0. Còn N4, P1 (FI), A1 (AA), P2 (PA).
- 2026-12-26 ~04:56, a11y-auditor, trang thật Chromium: A1 ĐẠT (axe 0 từng tab 375/1440, tab cao 56 px, tương phản thấp nhất 6,16:1 trên 4 scheme, chữ 200 % ở 375/320 không tràn trong section, forced-colors, reduced-motion). 2 P2 ghi backlog. CHỜ NGƯỜI: NVDA/VoiceOver, máy cảm ứng thật, editor, logo SVG/PNG trong suốt.
- 2026-12-26 04:57, trang thật Chromium: N4 ĐẠT (1440, 375, 320 không cuộn ngang, 0 phần tử tràn, 4 logo cao 40 px, contain). P1 ĐẠT: đổi cả 3 tab và nâng cấp trễ 2 s, mép trên p2 dời 0 px ở 375, 1440, CLS của hai việc đó 0. Ghi chú: khi CHẶN font, lúc tải trang có một lần xô 0,016 ở 375 (chữ sang font dự phòng, trích dẫn thêm một dòng, trước tab và nâng cấp); font tải bình thường thì 0 lần xô.
- 2026-12-26 07:14, perf-auditor: P2 ĐẠT, valid 9/9 mỗi tổ hợp (theme dev, proxy H2, BLOCK=theme, 3 vòng x 3 lượt). base → 3rd: mobile Perf 92 → 93, LCP 2.910 → 2.835 ms, CLS lớn nhất 0,0002; desktop Perf 93 → 94, LCP 1.437 → 1.388 ms, CLS 0,0016; A11y 100 mọi lượt. Chênh LCP trong nhiễu. LCP mobile > 2,5 s có sẵn ở base: đợt refactor. MỌI AC ĐẠT; theme check 0, validate_theme 4/4. CHỜ NGƯỜI: NVDA/VoiceOver, máy cảm ứng thật, editor thật, logo SVG/PNG trong suốt. Chưa thử: section ở vị trí 1-2.
- 2026-12-26 08:48, người dùng đồng ý đề xuất: Medium `heading-lg` → `heading-xl` (16/18 px theo token), KHÔNG thêm tiêu đề. liquid-builder sửa một dòng ở nháp (`_press-quote.liquid:21`): theme check 0 lỗi, validate_theme sạch. CÒN: chép sang thư mục chính, trang thật (`/?view=qa-home-h4a`, p2 Medium: cỡ đo được 16/18 ở 375/1440, 320 không tràn, CLS không tăng), code-reviewer, commit `fix/PRD-26-…`; sửa `docs/press-quotes-liquid.md:78,195`, `docs/_press-quote-liquid.md:38,111`.
- 2026-12-26, trang thật Chromium: Medium 16 px (320, 375), 18 px (1440), Large 18/20 px, 0 tràn ngang; code-reviewer 0 P0/P1; editor thật E28 ĐẠT; tài liệu đã sửa; commit bb10ed05. CLS lúc tải sau khi đổi cỡ: CHƯA KIỂM riêng.
