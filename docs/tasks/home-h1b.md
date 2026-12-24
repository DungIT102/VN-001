# home-h1b: task (PRD-23)
Nguồn: `docs/plans/home-h1b.md` (ĐÃ CHỐT), 2026-12-24. G2a: lead duyệt 2026-12-24 (mục 6).

## 0. Đường ĐẦY ĐỦ (ảnh có thể là LCP), gộp 01+02
Gộp: bớt một lượt kiểm; mất diff riêng từng tầng.
**Rủi ro perf:** (a) có ảnh LCP; (b) 0 JS; (c) không trạng thái xê dịch; (d) không file nạp mọi trang → perf-auditor: CÓ.

|Task|Nhánh `feat/PRD-23-home-h1b-…`|Agent, ngày (chưa hiệu chỉnh)|
|-|-|-|
|a `media-columns`|`t01-02-media-columns`|liquid → css; 0,75; sau commit H1a|
|b `image-with-text`|`t01-02b-image-text`|liquid → css; 0,5; sau a|
|06 perf|chỉ khi đổi file|perf-auditor|

03–05: N/A (0 JS, chỉ `en`, rỗng làm ở a, b). 07: mốc template.
AC block → task: N1→a N1,N2; N2→b N1,N2; N3→a N3, b N3; N4→a N4, b N4; A1→AC A*; P1→AC P*, 06; R1→AC R*.

## 1. Quyết định
|Chọn (bỏ)|Được|Mất|
|-|-|-|
|`media-columns`: `header-text` có tiêu đề thì mục h2→h3; `image-with-text` luôn h2 (bỏ luôn h3: nhảy cấp)|đúng thứ tự, 0 setting|dựa marker|
|Mục đầu, `sizes`: block in token, section thay. **Truyền `index` như `featured-collections` chỉ được với static block** (bỏ `section.blocks.first`: chưa kiểm)|đúng cả khi mục đầu thiếu ảnh|dựa chuỗi|
|Luôn `ul`/`li`, `"tag": null`|đúng ngữ nghĩa|1 mục vẫn là list|
|`text-link` nhận `class`, `::after` trên đó. **`::after` trên khung bọc (kế hoạch §5) bấm không đi đâu**|0 sửa `text-link`|chữ khó bôi chọn|
|Link thiếu nhãn: tiêu đề thành link; thiếu cả hai: nhãn fallback|một tên, không lặp chữ|mất nhãn gạch chân|
|Khung cuộn `tabindex="0"`; từ 48em khung `visibility:hidden`, `ul` `visible` (bỏ tabindex thường)|bàn phím, 0 Tab thừa desktop, 0 JS|mẹo CSS, kiểm 3 trình duyệt|
|GIỮ `sticky_image`: `::after` cao `20svh` dưới ảnh (bỏ: xóa setting)|ảnh trượt ≥ 20svh, trắng ≤ 1/5 màn|hiệu ứng nhỏ khi chữ ngắn|

## 2. Hợp đồng
```
div.s-media-columns.color-{id}.s-media-columns--{portrait|square|landscape}.s-media-columns--cols-{1..4}[--gap][--swipe]
  [div.s-media-columns__heading > header-text id "heading"]
  div.s-media-columns__scroller [tabindex="0" role="group" aria-label]
    ul.s-media-columns__list[role=list]
li.b-media-column[data-media-item] {shopify_attributes}
  [div.b-media-column__media > img.b-media-column__image]
  [div.sn-media-caption
    [p.sn-media-caption__subheading]
    [<h2 data-media-title class="sn-media-caption__title heading-xl">[a.sn-media-caption__link[data-media-link]]</h2><!--/media-title-->]
    [p.sn-media-caption__text.body-base] [a.text-link.sn-media-caption__link[data-media-link]]]
div.s-image-with-text.color-{id}[--right|--alternate][--sticky] > ul.s-image-with-text__list[role=list]
li.b-image-text-row > div.b-image-text-row__media > div.b-image-text-row__frame > img.b-image-text-row__image
                    + div.b-image-text-row__content > sn-media-caption
```
- `media-caption` `{% doc %}`: `subheading, heading, text, link_label, link`; nơi gọi đặt `position:relative` trên `li`.
- Token: `image_tag` nhận `loading: 'media-loading'`, `sizes: 'media-sizes'`. Theo `image-loading` (strip): `high` → `replace_first` thành `loading="eager" fetchpriority="high"`; `eager` → `replace_first` thành `loading="eager"`; phần còn lại (và `lazy`) → `loading="lazy"`.
- `sizes` = `(min-width: 48em) X, 75vw` (75vw theo H3, kể cả Stack). X: `media-columns` 1/2/3/4 cột = `100vw`/`50vw`/`33.34vw`/`25vw`; `image-with-text` = `50vw`. `widths: '360, 550, 750, 900, 1100, 1500, 1800, 2200'`, `image_url: width: 2200`.
- n = số `data-media-item`; `--cols` = min(n,4); `--swipe` khi chọn Swipe và n ≥ 2; `tabindex` khi `--swipe` và không có `data-media-link`.
- CSS `media-columns`: mép tới mép, gap `space-8`; khung 3/4, 1, 4/3 + `cover` (block đọc `--stf-b-media-column-ratio`); Swipe: mục `(100% - gap)/1.2`, snap; focus khung cuộn `outline-offset` âm; `--stf-parent-align:center`.
- CSS `image-with-text`: từ 48em hai cột 1fr, ảnh sát mép, chữ giữa; ảnh `width:100%; height:auto; max-block-size:80svh; object-fit:cover`. Section đặt `--stf-b-image-text-row-media-{order,position,room,max}`; sticky `top: calc(size-56 + space-16)`, max `calc(100svh - size-56 - space-32)`.
- Hover chỉ `li:has([data-media-link])`, `scale` ảnh, trong `(hover:hover)` và `no-preference`; dùng `overflow:clip` (`hidden` phá sticky).

## 3. Schema, fixture
- Setting theo kế hoạch §4. Block: `image, heading, text` (**textarea**, tránh link lồng), `link_label` (không default), `link`; hàng thêm `subheading`. `disabled_on` như `faq`.
- Khóa schema: `name` + `settings.<id>.label` cho `media_columns, media_column, image_with_text, image_text_row`; `options.*` cho select, `info` cho `link_label, sticky_image`, `default` cho `heading, text`. Storefront: `media_columns.{scroll_label,editor_empty}`, `image_with_text.editor_empty`, `media_caption.link_fallback`.
- Preset `media-columns`: static `heading` (`heading, subheading, description` = "") + 2 mục không settings. `image-with-text`: 1 hàng.
- Fixture `templates/index.qa-home-h1b.json` (không commit): `mc2` (preset); `mc1`; `mc3` (heading, link, gap, square); `mc5` (không link: 5 mục + 1 trống; 1 thiếu ảnh, chữ 200 ký tự liền, ảnh dọc + ngang); `mc_link` (thiếu nhãn có/không tiêu đề; nhãn không link; heading `<img src=x onerror=alert(1)>`; link `?a=1&b=2`); `mc_stack`; `iwt_alt` (ảnh ngang: 2 hàng đủ, 1 thiếu ảnh, 1 trống); `iwt_sticky_short`; `iwt_sticky_long` (Right, ảnh 2:3, chữ > 1500 px).

## 4. Task
**Chung.** Code ở `../VN-003-home` sau commit H1a; lead chép về, locale chỉ chép khóa mới. **Ai:** CR = code-reviewer (Nháp; lệnh, file:dòng); FQ = design-fidelity-qa, AA = a11y-auditor (thư mục chính, `/?view=qa-home-h1b`; số đo, ảnh, log). Lượt CR → FQ → AA, ≤ 2 AC/lượt storefront, trần 22. Xong: AC ĐẠT + DoD CLAUDE §9.
**Bài học:** L1, L3, L4, L5, C1, C2, C3, H2, H3, A2, K2, K3.
**LƯU Ý**
1. Chữ merchant `escape` (L5); `alt` gán từ `image.alt`, không `escape` lần nữa.
2. `text-link` chỉ gọi khi `link != blank`.
3. Không `{% style %}`, không chú thích trong `stylesheet`; `minmax(0,1fr)` (C3).
4. Header hai dòng có thể che mép ảnh sticky: ghi backlog, không đọc biến của `site-header`.

### Task.01-02a `media-columns`
**File:** `sections/media-columns.liquid`, `blocks/_media-column.liquid`, `snippets/media-caption.liquid`, hai file `locales/en.default*.json`, `templates/index.qa-home-h1b*.json` (không commit), `docs/plans/home-h1b.md`, `docs/tasks/home-h1b.md`. **Ra:** `media-caption`, token.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|1440: `mc1/2/3` có 1/2/3 mục bằng nhau một hàng (±1); `mc5` 4 mục hàng đầu, mục 5 xuống hàng; `mc2` sát hai mép (không tính scrollbar); gap `mc2` 0, `mc3` 8; khung `mc2` 3/4, `mc3` 1|rect|FQ|
|N2|375: `mc2` mục rộng (W−8 nếu gap)/1,2 ±2, snap tới mục cuối; `mc_stack` xếp dọc; `mc1` không cuộn|rect, `scrollLeft`|FQ|
|N3|`mc_link`, `mc3`, `mc5`: có link thì bấm giữa ảnh tới đúng href, 1 `<a>` (thiếu nhãn: tên = tiêu đề hoặc fallback); không link thì 0 `<a>`, hover không đổi `transform`; heading `<img…>` hiện thành chữ|`elementFromPoint`, đếm `a`|FQ|
|N4|Ngoài editor: mục trống không có `li`, mục thiếu ảnh không có `__media`; code có placeholder editor + `shopify_attributes`|DOM `mc5`; đọc code|FQ|
|A1|axe 0 mọi mức (include `.s-media-columns`) 375, 1440; `mc3` h2 rồi mục h3; `mc2` mục h2; 320 px trang không cuộn ngang|axe + `settle()`|AA|
|A2|Bàn phím: 375 Tab tới khung `mc5`, phím phải cuộn, focus khung và link thấy đủ 4 cạnh (cả `forced-colors`); 1440 Tab không dừng ở khung, `ul` còn trong cây a11y; Chromium, Firefox, WebKit|Playwright, ảnh, ariaSnapshot|AA|
|P1|HTML thô: 0 `media-loading`/`media-sizes`; section đầu trang: chỉ ảnh 1 `eager`+`high`, còn lại `lazy`; `sizes` đúng §2 cho 1–4 cột|curl, đọc `img`|FQ|
|P2|0 JS; ≤ 15 phần tử mỗi `li`; CLS ≤ 0,01 lúc tải (chặn font, 375, 1440)|đếm DOM, PerformanceObserver|FQ|
|R1|theme check 0 error; `validate_theme` sạch; `naming.cjs check` 3 file FAIL=0; `preset-dupes.cjs` 0; `stylesheet-comments.cjs` 0; CSS 3 file ≤ 2.300 B min (ước tính)|lệnh; `minify-stylesheet.cjs`|CR|
|R2|Diff đúng "File" và §2; 0 lặp `base.css`; §0.5 không P1; `media-caption` chỉ đọc tham số trong `{% doc %}`; setting mới có lý do (kế hoạch §4), đạt §0.2|đọc diff|CR|

### Task.01-02b `image-with-text`
**File:** `sections/image-with-text.liquid`, `blocks/_image-text-row.liquid`, hai locale, fixture, `docs/tasks/home-h1b.md`. Không sửa `media-caption` (thiếu gì báo lead). **Vào:** task a.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|1440: `iwt_alt` hàng 1 ảnh trái, hàng 2 phải, mỗi cột nửa rộng (±1); `iwt_sticky_long` ảnh phải|rect|FQ|
|N2|375: mọi hàng ảnh trên chữ; DOM ảnh trước chữ kể cả Right|rect, DOM|FQ|
|N3|Hàng có link (thêm vào fixture): bấm ảnh và chữ đều tới href, 1 `<a>`; không link: 0 `<a>`|`elementFromPoint`|FQ|
|N4|`iwt_alt`: hàng trống không in; thiếu ảnh: không khung ảnh, chữ giữ một cột nửa|DOM, rect|FQ|
|N5|1440×900, `iwt_sticky_short` và `_long`: ảnh đứng ở `top` 72 trong ≥ 170 px cuộn; `__media::after` cao 180; setting tắt hoặc 375: không sticky|cuộn từng 50 px|FQ|
|A1|axe 0 mọi mức (include `.s-image-with-text`) 375, 1440; tiêu đề h2; 320 px và 1280 zoom 400% không cuộn ngang; focus link thấy đủ|axe + `settle()`|AA|
|P1|Fixture `iwt1st` (dựng ở task này): chỉ ảnh hàng 1 `eager`+`high`; 0 token; CLS ≤ 0,01; ≤ 15 phần tử mỗi `li`|HTML thô, đo|FQ|
|R1|Như a-R1, a-R2 cho 2 file; CSS 5 file ≤ 3.580 B min; section chỉ đặt 4 biến `media-*`, không định kiểu class của block|lệnh, diff|CR|

### Task.06 perf (perf-auditor, Trang)
Lượt 1 dựng `index.qa-home-h1b-{base,mc1st,mc3rd,iwt1st,iwt3rd}.json` (`base` = bản sao `index.json`, các bản kia chèn section ở vị trí ghi), chạy thử, nộp lệnh; sau đó ≤ 2 AC/lượt. `lighthouse-store-cookie.mjs`, `BLOCK=theme`, 5 lượt, trung vị; mốc so: `base` cùng phiên.

|ID|Đạt khi|Bằng chứng|
|-|-|-|
|P1|`mc3rd`, mobile và desktop: LCP ≤ `base` + 0,15 s, Perf ≥ 91|summary|
|P2|`iwt3rd`: như P1|summary|
|P3|`mc1st`, `iwt1st`: ghi LCP, phần tử, bốn phần thời gian; > 2,5 s ghi nợ refactor|summary|
|P4|`mc1st`, `iwt1st`: ảnh tải ≤ 1,5× cần ở 375 DPR 2 và 1440|`img-requests.cjs`|
|P5|`mc3rd`, `iwt3rd`: CLS ≤ 0,01, mobile và desktop|summary|

## 5. Câu hỏi mở (lead; mặc định)
1. Chữ `media-columns` dưới ảnh hay đè lên? Dưới ảnh.
2. Đệm sticky 20svh? Nhận.
3. Thiếu nhãn thì tiêu đề là link? Có.

## 6. Lead duyệt G2a, 2026-12-24 (quyền tự chốt 24-12)
- Ba câu hỏi mở: theo mặc định. Kế hoạch §5 sửa theo mục 1: `::after` đặt trên chính `<a>`; mục đầu biết bằng token do section thay.
- Bắt đầu task a ở nháp TRƯỚC khi H1a commit: file không trùng, chỉ chung hai locale (chép theo nhóm khóa).
- Cách `visibility` cho khung cuộn trượt ở bất kỳ trình duyệt nào thì bỏ, để `tabindex` ở mọi cỡ (thừa một điểm Tab, vẫn đạt WCAG).
- 2026-12-24, sau phần Liquid của a: nhận các chỗ lệch (marker có `=""`, mục giữ h2 khi tiêu đề section là h1, 3 class placeholder, `newline_to_br`, fixture `mc_token`); P1 grep dạng `="media-loading"`. P2 "≤ 15 phần tử" không tính `<br>`. Thêm vào task a: `snippets/text-link.liquid` dòng 54–62 in `class="…"href=` dính nhau (L1, có từ trước), sửa dấu cắt khoảng trắng, HTML còn lại không đổi.
- 2026-12-24, sau CSS của a (lead chốt): từ 48em khung ảnh cao tối đa `80svh` (video gần vuông trên máy tính, dọc trên điện thoại; ảnh dọc hai cột cao 950 px, quá một màn hình). Được: thấy ảnh và chữ cùng lúc. Mất: ảnh bị cắt nhiều hơn trên màn hình thấp. N1 đo tỉ lệ 3/4 ở nơi chưa chạm trần (`mc5`), `mc2` ở 1440×900 cao 720. Bỏ class `--cols-N`, `--portrait` (không dùng). Trần CSS a 2.750 B, 5 file 4.000 B min. A2: cây trợ năng thật của Chromium ở 1440 còn 1 list, 5 listitem (`ariaSnapshot` của Playwright đếm sai khi cha `visibility: hidden`): đo bằng CDP `Accessibility.getFullAXTree`; Safari, Firefox: CHỜ NGƯỜI phần cây.
- 2026-12-24, sau phần Liquid của b (lead chốt): thêm `snippets/media-tokens.liquid` (thay token `loading`, `sizes`; hai section dùng chung) vào file của task a; đổi bên bằng `grid-column`/`grid-row` thay `order`; `sizes` điện thoại giữ 75vw. FQ so HTML `mc*` trên trang thật.
- 2026-12-24, sau CSS của b (lead chốt): từ 48em `image-with-text` nằm trong `page-width`, đệm trên dưới `space-64`, hàng cách `space-8` (như video; mục 2 ghi sát mép là sai), điện thoại vẫn sát mép. b-N1: mỗi cột bằng nửa khung (±1). Trần CSS 5 file 4.750 B min. Ảnh dọc bị cắt theo trần 80svh: nhận, như `media-columns`.
- 2026-12-24, code-reviewer lượt 1: 1 P0 do LEAD (thêm `max-height` vào khung có `aspect-ratio` mà không đo: khung hẹp lại 540/720). Đã sửa bằng `width: 100%`, đo 108 tổ hợp ở ba trình duyệt `failed=0`. P2 đã sửa: biến zoom chết, cỡ chữ subheading, `info` của `image_side`. P2 ghi nợ: hai block lặp ảnh/placeholder/hover (backlog); cấp tiêu đề mục khi tiêu đề section là h3–h6 (ghi vào tài liệu).
- 24-12, sau design-fidelity-qa trên trang thật (AC của FQ đạt; chưa kiểm: WebKit cuộn tới cuối hàng, bấm link, hover; ảnh thứ hai lazy khi media-columns đứng đầu trang): lead sửa F1 (P1, ảnh ngang bị cắt trong khung dọc/vuông nên mờ): block in token media-sizes-landscape khi tỉ lệ ảnh > 1,1, section điền 1,5 lần bề rộng cột, điện thoại 110vw. Pixel tải / pixel cần: khung 3/4 ở 1440 0,42-0,50 thành 0,64-0,77; khung vuông 0,65-0,77 thành 0,89-1,06; điện thoại DPR 2 khung 3/4 0,61-0,75, xếp dọc 0,53-0,63. Không lên 1,0 vì ảnh nặng gấp đôi trên điện thoại; LCP đo ở Task.06.
- F3: chữ ngắn căn giữa theo ảnh, không theo ảnh + 180 px đệm (min-height của __content); lệch 0 px ở 3 trình duyệt. F2 (75vw) và F4 (4 cột ở 768) giữ nguyên.
- Ảnh thử Millie-Halterneck… và REUNION_HERO không render: fixture đổi sang ảnh có thật.
- CSS 5 file 4.761 B min; trần chốt lại 4.800 (trước 4.750).
- 24-12, code-reviewer (bản cuối) và a11y-auditor trên trang thật: P0 ảnh chưa nhập alt mất hẳn thuộc tính alt (image_tag bỏ khi nhận nil): gán rỗng mặc định. P1 từ dài làm tràn cột do F3: __content khai grid-template-columns minmax(0, 1fr). Firefox có điểm dừng Tab thừa ở hàng vuốt có link: tabindex -1. Lead sửa, đo lại bằng tools/qa/media-sections.cjs ở Chromium, Firefox, WebKit × 1440, 768, 375, 320: failed=0 (axe 0, img thiếu alt 0). a-A1, a-A2, b-A1 ĐẠT.
- Ghi nợ: viền focus của hàng vuốt vẽ trên ảnh, có thể dưới 3:1 ở đoạn qua ảnh tối; hai mục chỉ có ảnh và link thì cùng tên View more (tài liệu khuyên nhập nhãn hoặc alt); NVDA/VoiceOver; Safari thật; theme editor; WebKit chưa thử bấm link, hover.
- CSS 5 file 4.797 B min (trần 4.800).

### Kết quả Task.06 (lead chạy, 24-12, lighthouse-store-cookie.mjs, BLOCK=theme)
Lượt 1 (5 lượt mỗi trang, máy có agent khác chạy) bị nhiễu: media-columns desktop +0,23 s. Lượt 2 xen kẽ 3 vòng × 3 lượt, máy rảnh, trung vị 9 lượt:

|Trang|Mobile Perf / LCP|Desktop Perf / LCP|CLS lớn nhất|
|-|-|-|-|
|base|93 / 2.839 ms|91 / 1.598|0,001|
|mc3rd|93 / 2.841|94 / 1.463|0,001|
|iwt3rd|93 / 2.842|93 / 1.442|0,001|
|mc3rd, ảnh lazy hết|93 / 2.839|94 / 1.333|0,001|

P1, P2, P5 ĐẠT (không vượt base + 0,15 s). Ảnh lazy hết không nhanh hơn ngoài nhiễu nên giữ quy tắc ảnh 1 eager. P4 ĐẠT (tải tối đa 1,17 lần cần). P3 (mobile, 5 lượt, chỉ có số lượt 1): mc1st 3.234 ms, iwt1st 3.367 ms, phần tử LCP là ảnh đầu: vượt 2,5 s, nợ cho đợt refactor; base cũng vượt (2,84 s).
