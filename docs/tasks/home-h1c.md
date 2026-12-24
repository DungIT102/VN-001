# home-h1c: task (PRD-23)
Nguồn: `docs/plans/home-h1c.md` (ĐÃ CHỐT), 2026-12-24. G2a: lead duyệt 2026-12-24 (mục 7).

## 0. Đường ĐẦY ĐỦ (có JS, có ảnh LCP); gộp 01+02 và 03+04
**Rủi ro perf:** (a) ảnh LCP: có, khi `video` đứng đầu trang; (b) JS lúc tải: có, `defer`; (c) trạng thái xê dịch: có (hiện nút, phát, hết phim); (d) file nạp mọi trang: không → perf-auditor: CÓ (06).

|Task|Nhánh `feat/PRD-23-home-h1c-…`|Agent|Chờ|
|-|-|-|-|
|a khung, nội dung, style `video`|`t01-02-video`|liquid → css|viết ở nháp ngay; chép, commit sau H1a rồi H1b|
|b hành vi, trạng thái|`t03-04-video-player`|js → css|a|
|c `featured-collections` Beside|`t01-02b-collections-beside`|liquid → css|H1b commit (`text-link` đã sửa L1); sau b|
|06 perf|chỉ khi đổi file|perf-auditor|a, b, c|

05: N/A (chỉ có locale `en`, khóa thêm ngay ở a, c). 07: mốc template.
AC block → task: N1→b N1–N3; N2→b N5; N3→a N2, b N6; N4→a N3, b N4; N5→c N1–N3; A1→a A1, A2, b A1, c A1; P1→a P1, P2, b P1, 06; R1→a R1, b R1, c R1.

## 1. Quyết định (chờ lead duyệt)
**Ảnh bìa và `hidden`**
|Cách|Được|Mất|
|-|-|-|
|**A. `<img>` luôn hiện, DƯỚI `<video>`; chỉ NÚT mang `hidden` (chọn)**|Ảnh LCP không chờ JS, có `srcset`, tải một lần; JS hỏng vẫn thấy ảnh, thanh gốc|Cần `<video>` chưa tải là trong suốt: kiểm 3 trình duyệt|
|B. `poster`, lớp phủ (ảnh + nút) `hidden`|Đúng chữ kế hoạch|`poster` không có `srcset`, tải trùng ảnh; ảnh LCP chờ JS|

Vì A: KHÔNG in `poster`, không dùng `video_tag` (tự in `poster`). Nút nằm tuyệt đối: bỏ `hidden` không gây CLS. Chấp nhận: thanh gốc thoáng hiện trước JS. (Sửa 24-12: in `poster` là GIF trong suốt 1×1 dạng data URI, vì Chromium vẽ nền xám đặc khi không có poster; ảnh bìa vẫn KHÔNG đặt vào `poster`.)

|Chọn (bỏ)|Được|Mất|
|-|-|-|
|Thêm trạng thái `loading`: nút ở lại tới sự kiện `playing`|bấm đúp không dừng video; mạng chậm có phản hồi|thêm so với kế hoạch §4|
|Cover image dùng cho mọi cỡ; trống: ảnh của video ở cỡ đó (khác `_slide-video`)|đúng ảnh merchant chọn|ảnh ngang bị cắt trên điện thoại|
|Original, Square cao tối đa `80svh` từ 48em; Original điện thoại không cao hơn 4:5|vừa màn hình|hình bị cắt|
|Qua mốc 48em: `idle` thì `video.load()` chọn lại nguồn, đang phát thì giữ|không đứt phim|còn bản cũ|

## 2. Hợp đồng
```
div.s-video.color-{id}[--page][--square|--original]
  [div.s-video__heading > header-text id "heading"]
  video-player.s-video__player[data-mode="click|auto"]   (data-state: JS đặt)
    [picture > source] img.s-video__image[alt=""]
    video.s-video__media[controls playsinline preload="none" aria-label] (auto: + muted loop)
      [source media="(max-width: 47.99em)"] source[type="video/mp4"]
    click: button.s-video__cover[data-video-cover][hidden][aria-label] > span.s-video__icon > icon play
    auto:  button.s-video__toggle[data-video-toggle][hidden][aria-label][data-label-play][data-label-pause] > icon pause, play
```
- `video-source` `{% doc %}`: `video`, `max_short_side`; in một URL mp4 (lớn nhất ≤ ngưỡng, không có thì nhỏ nhất) hoặc rỗng.
- `__cover` phủ kín khung; `__icon` là đĩa tròn, focus vẽ trên đĩa.
- Mô tả = `description`, trống thì `video.alt`. Tên nút `Play video: <mô tả>` hoặc `Play video`; `aria-label` của video: mô tả hoặc `Video`.
- Khung: Wide 5/2 từ 48em, 1/1 dưới; Square 1/1; Original: `{% style %}` đặt biến tỉ lệ ở `#shopify-section-{{ section.id }}` (điện thoại theo `mobile_video`, `at_least: 0.8`).
- `sizes`: Full `(min-width: 48em) 100vw, 75vw` (H3); Page thêm `(min-width: Npx) Npx, ` ở đầu, N = `settings.page_width`.

**Chế độ `click`**
|Sự kiện|Kết quả|
|-|-|
|JS gắn|`idle`: hiện nút, gỡ `controls`, video `visibility:hidden`; khách đã phát bằng thanh gốc: `playing`, không hiện nút|
|Bấm nút, Enter, Space|`loading`, gọi `play()` ngay trong handler; bấm nữa: bỏ qua|
|`playing`|thêm `controls`, ẩn nút; focus ở nút thì chuyển vào video, ở nơi khác để yên|
|`pause` chưa hết phim|`paused`, giữ thanh gốc|
|`play()` lỗi|`AbortError`: về `idle`; lỗi khác (bị chặn, mp4 hỏng): `paused`, hiện thanh gốc (J2)|
|`ended`|focus trong video thì về nút, `idle`; đang toàn màn hình: chờ thoát rồi mới `idle`|
|`video-player:play` từ player khác|`pause()`. Sự kiện phát ra ở `play` của video, chỉ chế độ `click`|
|`pagehide`|`pause()`; Back (bfcache): `paused` hoặc `idle`, không tự kêu|

**Chế độ `auto`:** gỡ `controls`, hiện `__toggle`. Phát khi giao với màn hình, tab hiện, không bị giữ. Giữ = khách bấm dừng, `play()` bị từ chối (trừ `AbortError`), hoặc reduced motion mà khách chưa bấm phát. Reduced motion đổi: xóa lựa chọn của khách, tính lại; `pageshow`: tính lại.

## 3. Schema, khóa, fixture
- Theo kế hoạch §3; `disabled_on` như `media-columns`. `info` của `video`: có lời nói thì chọn bản có phụ đề in sẵn; của `shape`: Wide cắt mép trên dưới (cả phụ đề), Original giữ trọn hình nhất.
- Khóa storefront: `video.{play,play_described,pause,pause_described,label,editor_empty}`.
- Preset: chỉ static `heading` với `heading, subheading, description` = "".
- **Video mẫu:** `"video": "shopify://files/videos/demo-home.mp4"`, dạng theo `index.qa-slideshow-video.json` dòng 34, 35 (`hero-video.mp4`, bản dọc `hero-video-mobile.mp4`). HTML thiếu `<source>` thì lead đọc tên thật bằng `files(query: "filename:demo-home*")` (chỉ đọc, mẫu `prd19-data.mjs`), không có thì dùng `hero-video.mp4`. Không tải file lên.
- Fixture `templates/index.qa-home-h1c.json` (gitignored), thứ tự: `v1` (mặc định, `description` 200 ký tự có `"` và `<b>`); `v2` (Page, Original, `mobile_video`, có tiêu đề); `v3` (auto, `mobile_video`); `v4` (không video, có tiêu đề); `v5` (Square, ảnh bìa riêng). `…-h1c-fc.json`: Beside đủ chữ; Beside chữ dài, 6 thẻ; Beside trống chữ; Above có `text`, `link`.

## 4. Task
**Chung.** Viết ở `../VN-003-home`; lead chép về, locale chỉ THÊM khóa. **Ai:** CR = code-reviewer (nháp; file:dòng); FQ = design-fidelity-qa, FN = functional-qa, AA = a11y-auditor (thư mục chính, `/?view=qa-home-h1c`, task c thêm `-fc`; số đo, ảnh, log). ≤ 2 AC mỗi lượt, trần 22, `settle()` trước khi đo. Xong: mọi AC ĐẠT + DoD CLAUDE §9.
**Bài học:** L1, L3, L5, L6, C1, C2, C5, C8, H2, H3, J1, J2, J3, J5, K2.
**R chung** (mọi AC R1): theme check 0 error; `validate_theme` sạch; `preset-dupes.cjs`, `stylesheet-comments.cjs` 0 dòng của file; 0 khai báo lặp `base.css`; setting có lý do (kế hoạch §3), đạt §0.2; §0.5 không P1; diff đúng "File".

### Task.01-02a `video`
**File:** `sections/video.liquid`, `snippets/video-source.liquid`, hai file `locales/en.default*.json`, `docs/plans/home-h1c.md`, `docs/tasks/home-h1c.md`; fixture. **Không làm:** `<script>`, `data-state`, sửa `_slide-video`. **Ra:** DOM §2.
**LƯU Ý**
1. Khung có `aspect-ratio` + `max-block-size` phải kèm `width:100%` (P0 của H1b).
2. `:fullscreen` trả `object-fit: contain`, nếu không `cover` cắt hình.
3. `description` in bằng `escape`; qua filter `t` thì không `escape` thêm (CLAUDE §13).

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|`v1` 1440×900 rộng bằng vùng nội dung, 5:2; 375 vuông; `v2` 1440 trong page-width; `v5` 1440 rộng đủ, cao 720 (±1). JS tắt: `v1`, `v3` thấy ảnh bìa và thanh gốc, bấm phát chạy; Chromium, Firefox, WebKit|rect; ảnh|FQ|
|N2|Nguồn máy tính cạnh ngắn ≤ 1080, điện thoại ≤ 720; `v2`, `v3` nguồn điện thoại là `mobile_video`; `v2` có `picture`, `v5` chỉ ảnh riêng|curl, đọc `source`|FQ|
|N3|`v4` in 0 phần tử, kể cả tiêu đề (không tính vỏ `div.shopify-section`)|curl|FQ|
|A1|JS tắt: axe 0 mọi mức (include `.s-video`), 375 và 1440; 320 px và zoom 400% không cuộn ngang|axe|AA|
|A2|Mọi bảng màu của `settings_data.json`: biểu tượng/đĩa ≥ 3:1, cả lúc hover; đĩa ≥ 44×44 px|công thức, nêu số|CR|
|P1|Section 1: ảnh `eager`+`high`; 2, 3 `eager`; ≥ 4 `lazy`; `sizes` đúng §2; `poster` chỉ là GIF trong suốt dạng data URI, 0 request; mỗi section tải 1 ảnh bìa ở 375, 1440|HTML thô, log mạng|FQ|
|P2|Tải trang, không chạm video: 0 request mp4; CLS ≤ 0,01 (chặn font, 375, 1440)|log mạng, đo|FQ|
|R1|R chung; thiếu video thì có khung chờ khi `design_mode`; `naming.cjs check` 2 file FAIL=0; CSS ≤ 2.200 B min (ước tính)|lệnh, bảng|CR|

### Task.03-04 `video-player`
**File:** `assets/video-player.js`, `sections/video.liquid` (thẻ `<script defer>`, CSS trạng thái), `docs/tasks/home-h1c.md`. **Ra:** `data-state`, sự kiện `video-player:play`.
**LƯU Ý**
1. Không `await` trước `play()` (Safari); chuyển focus SAU khi video `visible` và có `controls`; `visibility` không `transition`.
2. Script thường: khai báo nằm trong `if (!customElements.get(…))`, không `import()` (J1, J3).
3. Editor kéo section: gỡ thì `pause()` và dọn.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|`v1`, bấm bằng chuột, Enter, Space (mỗi cách một trang mới): trước bấm 0 mp4 của `v1`; sau bấm `playing`, `muted` false, nút ẩn, `activeElement` là video; hết phim: `idle`, nút hiện, focus về nút|tua gần cuối; Chromium, Firefox|FN|
|N2|mp4 trễ 2 s: `loading` ≤ 100 ms sau bấm, ảnh bìa còn thấy; bấm 3 lần vẫn phát; khách Tab đi thì focus không bị kéo về. `video-player.js` trễ 3 s, bấm thanh gốc trước: vẫn phát khi JS gắn, nút không hiện|`page.route`|FN|
|N3|`play()` bị `NotAllowedError`; mp4 trả 404: đều `paused`, có `controls`, nút ẩn, 0 `unhandledrejection` (không tính log 404). Chặn file JS: như a-N1|`addInitScript`, `page.route`|FN|
|N4|`v1` đang phát, bấm `v2`: `v1` dừng, giữ thanh gốc; `v3` không dừng và không làm `v1` dừng; `v1` đang `loading` thì bấm `v2`: `v1` về `idle`. Hết phim khi toàn màn hình: thoát mới thấy nút; `object-fit` là `contain`|Chromium|FN|
|N5|`v3`: 0 mp4 khi ngoài màn hình; thấy ≥ 25% thì phát, khuất hẳn thì dừng (khoảng giữa không tính); `document.hidden` giả lập: dừng, hiện lại thì phát; bấm dừng rồi cuộn đi, về: vẫn dừng; reduced motion: 0 mp4, nút "Play", bấm thì phát; bật giữa chừng: dừng|`emulateMedia`|FN|
|N6|`v2` 375 → 1440 khi `idle` rồi phát: `currentSrc` là bản máy tính; đổi cỡ khi đang phát: không đổi nguồn, không dừng. `pagehide`/`pageshow` `persisted`: dừng, không tự phát, còn bấm được. Thay `outerHTML` section 3 lần: bấm vẫn phát, listener `document` không tăng|Chromium, CDP|FN|
|A1|axe 0 mọi mức (include `.s-video`) ở `idle`, `playing`, `paused`, 375 và 1440; tên nút đúng §2, đổi theo trạng thái; focus rõ trên ảnh sáng, ảnh tối, `forced-colors`; `idle`: Tab không vào video; `__toggle` ≥ 44×44|axe, ảnh, tên truy cập|AA|
|P1|CLS ≤ 0,01 từng pha: JS gắn, bấm, phát, hết phim, chân trang nằm trong màn hình (tính cả shift có `hadRecentInput`); trang không có `video`: 0 request `video-player.js`; ghi byte gzip|đo, `js-size.cjs`|FQ|
|R1|R chung; `naming.cjs check` file JS FAIL=0; `AbortController`, observer dọn hết; JS 0 `style` inline, 0 truy vấn class; hiệu ứng nằm trong CSS; CSS cả file ≤ 2.200 B min (ước tính)|đọc diff, lệnh|CR|

### Task.01-02b `featured-collections` Beside
**File:** `sections/featured-collections.liquid`, hai locale, `docs/tasks/home-h1c.md`; fixture. **Không làm:** sửa snippet, block khác; đổi id setting cũ.
**Làm:** `heading_position` (`above|beside`, mặc định `above`); `text` (textarea, `escape | newline_to_br`), `link_label`, `link`, mỗi cái `"visible_if": "{{ section.settings.heading_position == 'beside' }}"`. Beside: thêm `--beside`, `div.featured-collections__intro` (h2 → `p` → `text-link`), rồi `scroll-row`. Từ 75em grid `minmax(0,1fr) minmax(0,3fr)`, gap `space-32`, căn giữa dọc; dưới 75em xếp dọc, căn giữa.
**LƯU Ý**
1. `visible_if` chỉ ẩn ô nhập: Liquid tự kiểm `== 'beside'`; thiếu khóa thì ra Above.
2. Nhánh mới dùng `{%- -%}`: Above không thêm khoảng trắng. Giữ kiểu tên cũ của file (`--stf-fc-…`, §5.1).
3. `sizes` Beside từ 75em: `calc((100vw - 96px) / 4)`; `__heading + __row` không khớp khi có `__intro`.
4. Cả ba ô chữ trống: in như Above.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|`/?view=qa-featured-collections` (section a, c, d): HTML từ `<section class="featured-collections` tới `</section>` giống từng byte trước và sau. Lead lưu 2 bản TRƯỚC khi chép; chỗ hai bản đó đã khác nhau: không tính. Fixture Above có `text`, `link`: không in|curl, so file|FQ|
|N2|Beside 1440: chữ trái, hàng phải, 3 thẻ thấy trọn; 1199 và 375: chữ trên hàng, căn giữa, thẻ rộng như Above (±1); chữ dài không tràn; Beside trống chữ: 0 `__intro`|rect|FQ|
|N3|DOM: h2 → chữ → link → hàng; thiếu `link` hoặc nhãn: 0 thẻ `a` trong `__intro`; `<b>` hiện thành chữ|DOM|FQ|
|A1|axe 0 mọi mức (include `.featured-collections`) 375, 1440; Tab: link → mũi tên → thẻ; 320 px và zoom 400% không cuộn ngang|axe, Tab|AA|
|P1|Beside: `loading`, `fetchpriority` từng thẻ như Above cùng vị trí; ảnh tải ≤ 1,5× cần ở 1440; CLS ≤ 0,01 lúc tải|HTML thô, log mạng|FQ|
|R1|R chung; CSS thêm ≤ 700 B min (ước tính), chỉ selector `--beside`, `__intro`|lệnh, diff|CR|

### Task.06 perf (perf-auditor)
Lượt 1 dựng `index.qa-home-h1c-{base,v1st,v3rd,auto3rd}.json` (`base` = bản sao `index.json`, bản khác chèn `video` ở vị trí ghi), chạy thử, nộp lệnh; lượt sau đo. `lighthouse-store-cookie.mjs`, `BLOCK=theme`, 5 lượt, trung vị, so `base` cùng phiên, mobile và desktop.

|ID|Đạt khi|
|-|-|
|P1|`v3rd`, `auto3rd`: LCP ≤ `base` + 0,15 s, Perf ≥ 91, CLS ≤ 0,01|
|P2|`v1st`: phần tử LCP là `img.s-video__image`; ghi LCP, bốn phần thời gian; > 2,5 s ghi nợ refactor|

## 5. Câu hỏi mở (lead; mặc định)
1. Nhận `loading`; trần `80svh`; Original điện thoại 4:5; Beside căn giữa dọc? Có.
2. Có cả Cover image và Video for phones: điện thoại hiện ảnh nào? Cover image.
3. Chỉ có Video for phones? Dùng video đó cho mọi cỡ (lead đổi, mục 7).
4. Đổi tab, cuộn khuất khi đang phát có tiếng? Phát tiếp.
5. iPhone Safari (tiếng, toàn màn hình, Low Power Mode, Back): CHỜ NGƯỜI ở mốc template.

## 6. Lệch với kế hoạch (lead quyết)
- §4 `[data-video-cover]`: ở đây chỉ là NÚT, ảnh bìa không ẩn.
- §0 "phụ đề": theme không in `<track>`, chỉ có phụ đề in sẵn.
- §6: `templates/index.json` trên máy không có `featured-collections`.

## 7. Quyết định của lead (2026-12-24, quyền tự quyết trong ngày)
- Nhận mọi mặc định ở mục 1, 5, 6, TRỪ câu 3: chỉ có Video for phones thì dùng nó làm video chính. Được: merchant chọn nhầm ô vẫn thấy video, không phải một section biến mất. Mất: video dọc bị cắt trên máy tính, merchant tự thấy trong editor.
- a-N3 giữ nguyên (`v4` không có video nào).
- Task b: functional-qa chia hai lượt (N1–N3, rồi N4–N6).
- Biểu tượng nút: dùng màu của bảng màu trên đĩa nền đặc, không dùng `opacity` cho đĩa (C8).
- Task a, CSS (css-builder hết hạn mức sau khi viết xong, lead chạy bộ đo của nó): kích thước, trạng thái đạt ở 3 trình duyệt × 5 cỡ; tương phản biểu tượng/đĩa thấp nhất 6,16:1, hover 4,27:1. Lead sửa viền focus của đĩa (viền trắng dính liền đĩa trắng trên ảnh tối): viền trắng giữa hai quầng tối. CSS 3.812 B min (gzip 1.105): trần chốt lại 3.850 B, thay 2.200; phần thêm là 5 trạng thái, 3 dáng, viền focus hai màu, vòng đang tải, khung chờ.
- code-reviewer rà a và b trong MỘT lượt.
- 24-12, code-reviewer rà a + b (0 P0, 1 P1): lead chốt. (1) P1 ảnh bìa ngang bị cắt trong khung vuông trên điện thoại: sizes 110vw khi tỉ lệ ảnh > 1,1 và hình dạng không phải Original, cùng mức với media-columns; đo LCP ở Task.06, vượt 2,5 s so với mốc thì về 75vw. (2) Chế độ auto phải nghe play/pause của chính video (khách dừng bằng menu chuột phải): js-builder. (3) mp4 hỏng ở chế độ auto thì ẩn nút: js-builder. (4) info của Shape nói rõ điện thoại cắt hai bên và phụ đề. (5) Vòng dựng srcset lặp với slide-frame: backlog. (6) Bỏ hiệu ứng mờ dần của lớp phủ (kế hoạch §5): thêm CSS mà không giúp gì cho người xem.
- load() sau khi đổi mốc 48em hoãn tới lúc bấm phát: nhận (Chromium tải mp4 ngay sau load() dù preload none).
- 24-12, task c (nháp xong, code-reviewer 0 P0/P1): lead chốt (1) heading_position đứng ngay trước ba ô nó mở ra; (2) Beside chỉ có tác dụng khi có text, hoặc đủ cả link và link_label, thay LƯU Ý 4 (chỉ có một nửa link thì cột trái trống); (3) thêm class featured-collections__link vào danh sách selector được phép của R1, không chọn theo thẻ trong snippet khác; (4) chữ báo chưa chọn bộ sưu tập trong editor lệch tâm 8 px: để nguyên. CSS thêm 595 B min (757 lên 1.352). Đo tĩnh 3 trình duyệt × 6 cỡ: chỉ ca (4) lệch. Còn: so byte Above, N2, A1, P1 trên trang thật.
- naming.cjs: thêm --stf-icon-size vào ngoại lệ (nút chỉnh có sẵn của snippet icon, đặt tên trước chuẩn 5.1).
- 24-12, functional-qa lượt 1 (trang thật, mp4 thật): b-N1, N2, N3, N4, N6 ĐẠT ở Chromium; Firefox ĐẠT, N6 một phần; WebKit N1 và hai video ĐẠT, N2, N3, N6 CHƯA KIỂM (route không bắt được media). P2 WebKit: bấm thêm lúc đang tải làm focus rơi về main; lead sửa start() (focus lại nút ở mọi lần bấm), tái hiện bằng play() treo: trước FAIL, sau PASS ở 3 trình duyệt; 40/40 ca giả lập × 3 vẫn đạt. Nợ: bfcache thật, iPhone Safari.
- Shopify chỉ cấp MỘT mp4 đúng độ phân giải merchant tải lên (demo-home chỉ có 1920×1080): max_short_side không giúp được khi thiếu bản nhỏ; info của Video for phones khuyên tải bản 720p.
- 24-12, functional-qa lượt 2: b-N5 ĐẠT ở Chromium, Firefox × 1440, 375; WebKit đạt trừ phần lặp (Playwright WebKit dừng video loop ở cuối vòng kể cả khi chặn JS). CHỜ NGƯỜI trên iPhone: để video tự phát chạy hết một vòng; nếu dừng hẳn thì onNativePause cần bỏ qua lần dừng ở t = 0 (P1).
- 24-12, design-fidelity-qa trên trang thật: a-N1 (kích thước), N2, N3, P1, P2, b-P1 ĐẠT; P0 Chromium khi JS chưa chạy, video là khối xám che ảnh bìa: thêm poster GIF trong suốt 1×1 (AC a-P1 "0 poster" đổi thành "poster không gây request nào"); đo lại màu khung trùng ảnh bìa. info của Shape nói máy tính bị giới hạn chiều cao nên Square trông rộng hơn. Giữ: ảnh bìa ngang trong khung vuông 0,67-0,86 số pixel cần (máy tính bảng 0,80 ở DPR 1), biểu tượng pause mảnh (icon dùng chung 4 nơi, ghi backlog).
- 24-12, a11y-auditor: axe 0 ở mọi trạng thái đã đo; P0 Firefox không thấy focus khi đĩa ngoài màn hình: vòng focus vẽ thêm trên cả khung (lead sửa CSS, ảnh Tab và Shift+Tab ở Firefox thấy vòng; CSS 3.833 B, trần 3.850). js-builder đã bỏ điểm Tab thừa trên video tự phát (2.4.3) và thêm vùng status báo "Loading video" sau 500 ms (4.1.3); đo Chromium, Firefox ĐẠT; JS 1.688 B gzip. Giữ: tên mặc định trùng khi merchant không nhập mô tả; đĩa lấp kín khung ở 320 px chữ 200 %.
- 24-12, bản cuối: validate_theme 5/5, theme check 0 error, code-reviewer lượt nhỏ 0 P0/P1. Nợ kiểm: iPhone Safari (video tự phát lặp, toàn màn hình, tiết kiệm pin), theme editor, NVDA/VoiceOver (câu đang tải, video hỏng), Back từ bfcache thật, CLS và axe lúc phát trên Firefox/WebKit, JS tắt trên WebKit.
- 24-12, Task a+b commit 2240a19. Sau commit: a-A1 reflow khi TẮT JS (Chromium 320, 320×256, 1440) không cuộn ngang; WebKit chặn JS thấy ảnh bìa và nút gốc.
- 24-12, Task c chép vào thư mục chính: N1 ĐẠT (3 section Above giống từng byte trước và sau, 2 lượt); CSS section 757 → 1.352 B min.
- 24-12, Task c design-fidelity-qa: N2, P1 ĐẠT (thẻ 326,9 px ở 1440, tỉ số pixel 1,03, CLS 0); N3 đủ sau khi thêm b6 (có link, thiếu nhãn: 0 thẻ a). Sửa P2: hàng 1-2 thẻ bám cột chữ (justify start từ 75em), CSS 1.384 B. Giữ: chữ căn giữa theo cả hàng gồm tên thẻ; hover của text-link chưa có hiệu ứng (snippet dùng chung, backlog).
- 24-12, Task c code-reviewer bản cuối: 0 P0; một P1 (chữ dài trong p không ngắt) lead BÁC: base.css:398 khai overflow-wrap cho cả p, và design-fidelity-qa đo chuỗi 150 ký tự ở 1440, 1200, 375, 320 không tràn. validate_theme 2/2, theme check 0 error.
- 24-12, Task c a11y-auditor: A1 ĐẠT (axe 0 ở Chromium 375, 1200, 1440; 320 và 320×256 không cuộn ngang; chữ 200 % không tràn trong section; Tab và Shift+Tab Firefox luôn thấy vòng focus). Lead chốt cách hiểu: vòng focus còn thấy một phần là đạt (WCAG 2.4.7); Shift+Tab ở Firefox chỉ ló 21-30 % thẻ, có cả ở kiểu Above. Nợ kiểm: NVDA/VoiceOver, theme editor, cảm ứng thật, thứ tự loading trên trang sản phẩm (kiểu Beside).

### Kết quả Task.06 (lead chạy, 24-12, tools/qa/lighthouse-interleave.cjs, BLOCK=theme, 3 vòng × 3 lượt xen kẽ, trung vị 9 lượt)

|Trang|Mobile Perf / LCP (so base)|Desktop Perf / LCP (so base)|CLS lớn nhất|
|-|-|-|-|
|base|93 / 2.788 ms|94 / 1.324|0,001|
|v3rd (video bấm phát, vị trí 3)|93 / 2.833 (+45)|94 / 1.392 (+68)|0,001|
|auto3rd (video tự phát)|93 / 2.826 (+38)|94 / 1.382 (+58)|0,001|
|bs3rd (hàng Beside)|92 / 2.918 (+130, khoảng dao động trùng base)|95 / 1.292 (−32)|0,001|
|v1st (video đứng đầu)|92 / 2.912 (+124)|96 / 1.120 (−204)|0,001|

A11y 100 mọi trang. P1 ĐẠT. P2 ĐẠT: phần tử LCP là img.s-video__image; mobile vượt 2,5 s như base (nợ đợt refactor). Giữ sizes 110vw.
