# back-to-top: kế hoạch task
Nguồn: `docs/plans/back-to-top.md` (2026-12-26), không có spec, không có Figma. Người lập: task-planner, 2026-12-26. Trạng thái: ĐÃ DUYỆT (lead).

## 0. Tóm tắt
**Đường:** đầy đủ, cỡ L: chạm `layout/theme.liquid` và `locales/` (`workflow.md` 12.5 mục 1b). Gộp MỘT task vì không JS, một snippet khoảng 60 dòng.
**Rủi ro perf:** (a) ảnh LCP: không, chỉ có icon SVG · (b) JS lúc tải: không, 0 JS · (c) trạng thái xê dịch: có, nút dính trong lúc cuộn và `body` đổi thành `relative` · (d) file nạp mọi trang: có, `layout/theme.liquid`, CSS vào bundle → perf-auditor: **có** (AC P1).

| Tầng | Áp dụng |
|---|---|
| 01 Liquid, 02 CSS, 04 trạng thái, 05 locale | gộp vào `t01-05` |
| 03 JS | N/A: hiện nút bằng CSS sticky, lên đầu trang bằng link `#top` |
| 06 Perf, 07 A11y | N/A cấp block: đo trong AC P1, A1–A3; điểm Lighthouse ở mốc template |

| Task | Agent | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|
| t01-05 | liquid-builder (viết luôn CSS) | ≤ 1 ngày, một lượt; chưa hiệu chỉnh | không block nào; mỗi lúc một luồng sửa `theme.liquid`, `locales/` | `feat/back-to-top-t01-05` |

## 1. Kiểm lại cách CSS sticky của kế hoạch
Hướng sticky ĐÚNG, giữ. Năm chi tiết phải đổi (cột phải là cái task này dùng):

| Kế hoạch ghi | Vấn đề | Dùng |
|---|---|---|
| Mép trên = 100svh + show_after; trang ngắn thì khung cao 0 | Khung cao 0 vẫn nằm DƯỚI đáy `body`; trình duyệt có thể tính nó vào vùng cuộn, trang dài thêm | `inset-block: min(100%, calc(100svh + <show-after>)) 0`: phần trăm tính theo chiều cao `body`, khung không bao giờ vượt đáy |
| `overflow: clip` | Sticky vẫn chạy (clip không tạo khung cuộn, `hidden` thì hỏng). Nhưng trang ngắn thì link bị cắt mà vẫn nhận Tab (2.4.7), và clip cắt viền focus | Bỏ clip. Khung `container-type: size`; `@container (height < 3rem)` thì link `display: none` (3rem = cỡ lớn nhất, `base.css:147`) |
| Đặt sau `<footer>` | Nội dung ngoài landmark: axe `region` (moderate) trượt; `gate.cjs` có chạy nhóm `best-practice` | Đặt TRONG `<footer>`, sau `{% sections 'footer-group' %}` (`layout/theme.liquid:29`). Thẻ này không có `position`, khung vẫn neo vào `body` |
| `#top` gốc làm Tab bắt đầu lại từ đầu | Chuẩn HTML chỉ cuộn, không dời điểm bắt đầu Tab khi không có phần tử nào mang id đó; Tab có thể đi tiếp từ cuối trang | Thêm `id="top"` vào `<html>`, chỉ khi setting bật (`layout/theme.liquid:2`); đặt ở `<body>` thì Firefox bỏ qua skip link. Đã Grep: chưa nơi nào dùng id `top` |
| z-index dưới `sticky-buy` | Dưới thôi thì thanh che mất nút | z-index `calc(var(--stf-z-header) - 2)` (thanh là -1, `sticky-buy.liquid:127`) VÀ `bottom` cộng `var(--stf-sticky-buy-space, 0rem)` |

Đã xét, không có vấn đề: thanh cuộn (`scrollbar-gutter: stable`, `base.css:318`; khung nằm trong `body` nên không chui dưới thanh cuộn) · khóa cuộn khi mở dialog đặt ở `html` (`overlay-dialog.liquid:285`), sticky vẫn theo viewport · `padding-block-end` của `body` khi có `sticky-buy` (dòng 120) nằm trong khung · 100svh trên điện thoại: khi thanh địa chỉ thu lại, nút vào sớm hơn đúng phần chênh svh/lvh, chấp nhận · bấm `#top` bắn `popstate`: `collection-facets.js:153-155` đã bỏ qua phần `#`; `section-tabs.js:78` không khớp tab nào.
Những điều trên suy từ chuẩn và code, CHƯA chạy trình duyệt; AC N1, N2, N4 kiểm trên ba trình duyệt.

## 2. AC của block → AC task
| Kế hoạch | AC task |
|---|---|
| B1 | N1, N2 |
| B2 | N4 |
| B3 | N3 |
| B4 | N2, A1, A2, A3 |
| B5 | P1 |
| Ràng buộc mục 3 kế hoạch | N5, R1 |

## 3. Task.01-05 (gộp)
**Mục tiêu:** 8 setting `back_to_top_*` có tác dụng thật; tắt thì HTML như cũ.
**Đầu vào:** `settings_schema.json:145-219`; `css-variables.liquid:306-308`; icon `chevron-up` có sẵn trong assets (không có `arrow-up`), gọi qua `{% render 'icon' %}`.

**File được sửa**
- `snippets/back-to-top.liquid` (mới) · `layout/theme.liquid` (đúng hai chỗ: `id` ở dòng 2, `render` có điều kiện sau dòng 29)
- `locales/en.default.json`: MỘT khóa **`accessibility.back_to_top`** = "Back to top", đặt ngay sau `accessibility.close`
- `tools/qa/back-to-top.cjs` (mới, script kiểm N1, N2, N4, A3) · `docs/plans/back-to-top.md`, `docs/tasks/back-to-top.md`

**Làm**
1. `theme.liquid` giữ điều kiện `settings.back_to_top_enable`; snippet nhận tham số khai trong `{% doc %}`: `scheme`, `position`, `show_after`, `show_mobile`.
2. Khung `div.sn-back-to-top` + `a.sn-back-to-top__link` (`href="#top"`, `.visually-hidden` chứa khóa dịch, icon). Biến thể `--left`, `--desktop-only`. `show_after` đi qua `style="--stf-sn-back-to-top-show-after: …px"` (cách của `product-card.liquid:577`).
3. CSS trong `{% stylesheet %}`: `body:has(> footer > .sn-back-to-top)` đặt `position: relative`; khung `absolute`, rộng bằng `--stf-back-to-top-size`, `pointer-events: none`; link căn đáy khung, `position: sticky`, `pointer-events: auto`.

**Hiệu ứng, tất cả bằng CSS**
| Hiệu ứng | Cách làm |
|---|---|
| Nút vào màn hình | trượt theo cuộn nhờ sticky; không transition, không keyframes |
| Hover | đổi màu trong `@media (hover: hover)`, `transition` màu bằng `--stf-duration-base`; reduced-motion đã có ở `base.css:476` |
| Lên đầu trang | nhảy ngay; KHÔNG thêm `scroll-behavior: smooth` (đổi mọi link neo của trang) |
| Nhường chỗ khi dùng bàn phím | `opacity: 0` + `pointer-events: none` khi `:focus-visible` ở nơi khác (Lưu ý 4) |

**Thao tác:** bấm, Enter (N2) · bấm lần hai khi URL đã có `#top` (N2) · Tab qua trang (A3) · Back về chỗ cũ: ngoài phạm vi, hành vi trình duyệt.

**Nơi đặt và va chạm** (mọi trang, một instance)
| Nơi | Va chạm | AC |
|---|---|---|
| Trang sản phẩm | thanh `sticky-buy` ở đáy | N5 |
| Trang có popup bản tin mở KHÔNG modal (`newsletter-popup.liquid:92,94`) | z-index của nút cao hơn popup; cách tránh đề xuất: ẩn link khi `body:has(dialog[open]:not(:modal))` | N5 |
| Trang ngắn (`/search` chưa nhập từ khóa) | trang dài thêm, link vô hình | N4 |
| Cuối trang, trên footer | che link đang focus | A3 |

**Lưu ý**
1. Class scheme (`color-…`) đặt trên LINK, không trên khung: `base.css:289` tô nền cho mọi phần tử có class này, khung sẽ thành một cột màu dài.
2. Viền focus mặc định (`base.css:467`) nằm NGOÀI nút 2px và lấy màu chữ của scheme nút: scheme tối trên trang sáng thì viền trắng trên nền trắng. Đặt `outline-offset` âm để viền nằm trên nền của nút.
3. Khoảng `--stf-sticky-buy-space` cộng cố định khi trang CÓ thanh, không theo `data-visible`: theo trạng thái thì nút nhảy khoảng 80px giữa lúc cuộn. Sticky không tính `scroll-padding`.
4. Nút nổi có thể che trọn một control cỡ 44px đang focus (WCAG 2.4.11). Cách đề xuất, vì nút nằm trong `<footer>` và chỉ là một phần tử: `body:has(:focus-visible:not(:read-write, select))` thì link chưa focus có `opacity: 0`; Tab tới thì hiện lại.
5. `body` thành `relative` đổi mốc của phần tử `absolute` không có cha định vị; N4 so vị trí để bắt.
6. `{% stylesheet %}` không chạy Liquid, không chú thích; ghi lý do trong `{% comment %}` phía trên (`rules/css.md` mục 3).

**KHÔNG làm:** không sửa `config/`, `base.css`, `css-variables.liquid`, `sticky-buy.liquid`; không JS; không thêm setting.

**Cách dựng trạng thái:** builder dùng trang tĩnh trong scratchpad. Trang thật: lead đẩy setting thử lên theme unpublished bằng `tools/qa/settings-audit-push.cjs`, không sửa `settings_data.json` của người dùng. "Mặc định" = show_after 400, size medium, hai offset 24, bên phải.

### AC
| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T01-N1 | Cho trang chủ, setting bật, mặc định; khi cuộn tới S; thì nút ẩn ở S ≤ 400 và hiện trọn ở S ≥ 400 + cỡ nút + offset đáy | `back-to-top.cjs show`, 375×812 và 1440×900, ba trình duyệt. S = 0 và 400: `rect.top ≥ innerHeight`. S = 500: `innerHeight − rect.bottom` = 24 ± 1 px | functional-qa | số đo từng S | B1 |
| AC-T01-N2 | Khi bấm chuột, hoặc focus rồi Enter; thì về đầu trang và Tab kế tiếp vào `.skip-link` | `back-to-top.cjs press`, trang chủ, ba trình duyệt (WebKit dùng Alt+Tab nếu Tab bỏ qua link): `scrollY` = 0, `document.activeElement` sau MỘT lần Tab là `.skip-link`; lặp lần hai khi URL đã có `#top`, kết quả y hệt | functional-qa | log hai lần × ba trình duyệt | B1, B4 |
| AC-T01-N3 | Mỗi setting trong 8 setting đổi được kết quả đo được | trang chủ 1440 và 375, đổi từng setting: enable (có/không phần tử) · color_scheme (màu nền computed đổi) · position (rect sát mép trái/phải) · size (40/44/48 px) · show_after 100 và 1200 (S bắt đầu hiện đổi theo) · show_mobile tắt (`display: none` ở 767, hiện ở 768) · bottom_offset, side_offset 8 và 120 (khoảng tới mép ± 1 px, trừ rãnh thanh cuộn) | functional-qa | bảng 8 dòng: giá trị → số đo | B3 |
| AC-T01-N4 | (i) Tắt: HTML trong `<body>` giống bản trước. (ii) Bật, trang ngắn: chiều cao trang không đổi, link không Tab tới được. (iii) Bật, trang dài: phần tử khác không dịch | (i) so chuỗi HTML trang chủ, bỏ khoảng trắng giữa thẻ và `?v=`: 0 khác biệt. (ii) `/search` ở 1440×1400, ba trình duyệt: `scrollHeight` bật = tắt; link `display: none`. (iii) trang chủ, collection, product ở 375 và 1440, S = 0: rect mọi phần tử `position: absolute` đang hiển thị ngoài khung nút, bật so với tắt, lệch ≤ 0,5 px | functional-qa | ba kết quả của `back-to-top.cjs still` | B2 |
| AC-T01-N5 | Nút không giao với thanh mua dính, không nằm trên popup | trang sản phẩm có `sticky-buy[data-visible]`, 375 và 1440: nút đã hiện trọn thì hai rect cách nhau ≥ 8 px. Popup mở không modal (gửi form lỗi, tắt JS), 375: `elementFromPoint` tại tâm vùng giao thuộc popup; không có vùng giao thì đạt | design-fidelity-qa | rect + ảnh | kế hoạch mục 3 |
| AC-T01-P1 | 0 JS mới, không thêm CLS, LCP giữ nguyên phần tử | trang chủ và product, 375 và 1440, bật so với tắt: số thẻ `script` bằng nhau; tổng `layout-shift` khi cuộn từ đầu tới cuối trang rồi về, chênh ≤ 0,01; phần tử LCP giống nhau (Q0, QC1) | perf-auditor | bảng bật/tắt | B5 |
| AC-T01-A1 | Có tên, nằm trong landmark, axe sạch | trang chủ, S = 500: axe toàn trang (wcag2a, 2aa, 21aa, 22aa, best-practice) bật so với tắt thêm 0 vi phạm, và 0 vi phạm trên `.sn-back-to-top`; tên truy cập = "Back to top"; 0 id trùng (QH7) | a11y-auditor | JSON axe | B4 |
| AC-T01-A2 | Nút nhìn rõ, đủ to ở mọi scheme | mọi color scheme của theme: icon so với nền nút ≥ 3:1, viền focus so với nền nút ≥ 3:1 (1.4.11); forced-colors: icon và viền focus còn thấy; vùng chạm ≥ 40×40 ở cỡ small; 320 px và chữ 200 % ở 375: 0 cuộn ngang (QC2, QC3, QC5) | a11y-auditor | bảng scheme → tỉ lệ, ảnh forced-colors | B4 |
| AC-T01-A3 | Nút không che trọn phần tử đang focus (2.4.11) | `back-to-top.cjs focus`: Tab từ đầu tới cuối trang collection, trang chủ và một trang sản phẩm có radio chọn biến thể, 375×812 và 1440×900, Chromium và Firefox. Mỗi phần tử nhận focus: `elementFromPoint` tại 5 điểm (tâm, 4 góc lùi 2 px), ≥ 1 điểm thuộc chính nó. Không tính `.skip-link` và chính nút | a11y-auditor | số phần tử, số bị che trọn = 0 | B4 |
| AC-T01-R1 | Code sạch, đúng phạm vi | chỉ file trong danh sách; `theme check --path .` 0 error; `validate_theme` sạch; `naming.cjs check`, `stylesheet-comments.cjs` FAIL=0 cho file mới; 0 giá trị thô ngoài danh sách `rules/css.md` mục 6; 0 khai báo lặp `base.css` mục 7, 8 hoặc snippet `icon` trừ khi có lý do trong `{% comment %}`; luật §0.5 1–5 không còn P1; CSS ≤ 1.400 byte minified (`css-size.cjs`) | code-reviewer | bảng đối chiếu khai báo, log lệnh | kế hoạch mục 3, DoD tầng |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng theo `rules/plan.md`.
**Lượt kiểm:** code-reviewer → functional-qa → a11y-auditor + design-fidelity-qa → perf-auditor (chờ máy hết đo Lighthouse).
**Bàn giao:** `docs/back-to-top.md` và `docs/impact-map.md` do doc-writer viết sau.

## 4. Rủi ro
- `container-type: size` trên khung chứa phần tử sticky: chưa có tiền lệ trong theme. N1 trượt ở một trình duyệt thì báo lead, không tự đổi sang JS.
- Shopify Inbox và thanh cookie nổi cùng góc: merchant tự chỉnh bằng hai setting offset, ngoài phạm vi.

## 5. Câu hỏi mở (lead trả lời; không trả lời thì dùng mặc định)
1. "Left/Right" trên trang RTL: giữ đúng bên vật lý hay lật? Mặc định: lật (logical properties, theo kế hoạch mục 3).
2. Chấp nhận nút ẩn khi khách đang dùng bàn phím ở nơi khác (Lưu ý 4)? Mặc định: có, vì a11y đứng trước (CLAUDE.md §0).
3. Icon: `chevron-up` hay thêm `arrow-up` mới? Mặc định: `chevron-up`, không thêm file.

## Lịch sử
- 2026-12-26: lập bản đầu; đổi năm chi tiết so với kế hoạch (mục 1).
- 2026-12-26 17:08: lead duyệt mục 1; câu hỏi mở 1, 2, 3 theo mặc định.
- 2026-12-26 17:19: builder xong ở nháp, L1–L4 đạt trên trang tĩnh ba trình duyệt; CSS đo 1.380 byte, lead nâng trần 1.300 → 1.400 (giữ luật tránh dialog và viền nút); id="top" chuyển sang `<html>`. WebKit trên Windows không Tab vào link: script gắn tabindex khi thử, Safari thật CHƯA KIỂM.
- 2026-12-26 17:22: code-reviewer vòng 1: 3 P1 (luật ẩn bỏ sót radio, checkbox; script `focus`, `compare` PASS giả). A3 thêm trang sản phẩm. P2 dialog của app làm nút ẩn: chấp nhận, ghi tài liệu. Vòng sửa 1.
- 2026-12-26 17:31: vòng sửa 1 xong ở nháp: radio, checkbox, range, submit focus thì nút ẩn (trước FAIL 12, sau 0, ba trình duyệt, trang tĩnh); script thoát 1 khi không có nút; CSS 1.377 byte. Cú pháp mới: `still compare --off|--on <trước> <sau>`. Chờ lượt trang thật sau search-empty-collection.
- 2026-12-26 17:39: code-reviewer rà nhỏ bản gộp (scratchpad/ready): 0 P0/P1, ba P1 vòng 1 đã sửa. LƯU Ý lượt trang thật: (1) Tab qua ô số lượng (input number) ở giỏ và trang sản phẩm, position left và right: nút không che trọn ô (2.4.11), bị che thì cho input number cũng làm nút ẩn; (2) luôn đặt BTT_PRODUCT, kiểm exit của `still capture`, vì `compare` không báo khi cả hai file thiếu trang sản phẩm.
- 2026-12-26 18:07: TẠM DỪNG theo yêu cầu người dùng trước lượt trang thật. Code đã rà, đã gộp: tools/qa/.state/drafts-20261226 (README trong đó).
- 2026-12-26 18:23: tài liệu và impact-map đã viết trước (trang thật, axe, Lighthouse ghi CHƯA KIỂM: cập nhật khi có số). Còn: en-default-json.md, codebase-map mục 2, N93.
- 2026-12-26: NGƯỜI DÙNG CHỐT theo mặc định câu 1, 2, 3: icon chevron-up, lật bên trên trang RTL, nút tự ẩn khi khách dùng bàn phím ở nơi khác. Không hỏi lại.
- 2026-12-26 18:36: functional-qa trên trang thật: N1 ĐẠT 18/18 ba trình duyệt; N2 ĐẠT Chromium, Firefox (WebKit 2/8, mất phiên /password); N4 (ii)(iii) ĐẠT Chromium. N4 (i): lead chấm ĐẠT cho phần của block này: HTML thô bản trước và bản tắt khác đúng 1 thẻ, thẻ main do reveal-on-scroll; so bằng HTML thô (curl), không bằng DOM, vì script Shopify tự chèn shop-cart-sync, PBarNextFrameWrapper. Chạy script luôn kèm QA_BASE (9239; WebKit 9242). Khi đo side_offset (N3) trừ rãnh thanh cuộn 15 px.
- 2026-12-26 18:42: lead chạy nốt script có sẵn: N2 WebKit 8/8, N4 (ii)(iii) Firefox và WebKit FAIL=0. N1, N2, N4 ĐẠT ba trình duyệt. Còn N3, N5, A1-A3, P1.
- 2026-12-26: functional-qa lượt 2 (Chromium): N3 ĐẠT 8/8 setting, offset lệch 0 px; N5 ĐẠT (cách thanh mua 24 px, 88 px ở chữ 200 %; popup không modal thì nút ẩn). Còn A1-A3 (đang chạy), P1. A2 so bật với tắt: header tự tràn 400/375 ở chữ 200 % (nợ có từ trước).
- 2026-12-26 19:10: a11y-auditor: A1, A2, A3 ĐẠT ở setting mặc định (Chromium; A3 thêm Firefox). P1 ngoài mặc định: position=left, side_offset=60, show_after=100, sản phẩm 375x600: nút 44 px che trọn ô số lượng 40 px đang focus (2.4.11), vì luật ẩn nút loại trừ mọi :read-write. Vòng sửa 2: css-builder thêm :not([type=number]). Tái hiện: SP/btta-check.cjs qty left chromium, ONLY=product. P2 không sửa: viền nút scheme-1 1,24:1 trên nền trắng, icon 18,88:1 đủ nhận ra.
- 2026-12-26 19:12: vòng sửa 2 xong ở nháp (scratchpad/btt-fix): thêm :not([type=number]), 1.396 byte; trang tĩnh ba trình duyệt bản cũ FAIL 6, bản mới 0. Cái mất: bấm vào ô số lượng thì nút tạm ẩn. Còn: thử lại trang thật (btta-check qty), theme check, validate_theme, code-reviewer rà nhỏ, P1 perf.
- 2026-12-26 19:30: P1 che ô số lượng ĐÃ HẾT trên trang thật (position=left, offset 60, show_after 100 và 400; 375x812, 375x600; Chromium, Firefox: 8/8 ca ô có 5/5 điểm, nút opacity 0). validate_theme 4/4. Còn: rà diff, P1 perf.
- 2026-12-26 19:39: code-reviewer rà diff :not([type=number]): 0 P0/P1; 15 loại phần tử × ba trình duyệt, chỉ input number đổi. Nút cũng ẩn khi ở hai ô giá của bộ lọc (facet-filters.liquid:123, 140). Còn: P1 perf.
- 2026-12-26 21:21: P1 ĐẠT (trang thật, Chromium, / và sản phẩm, 375 và 1440): số thẻ script bằng nhau, layout-shift khi cuộn đi và về 0 so với 0, phần tử LCP như nhau; / ở 1440 LCP dao động giữa ảnh và khung slide CẢ khi gỡ nút (12 lượt xen kẽ), không do nút. Mọi AC ĐẠT, chờ Lighthouse chung rồi commit.
- 2026-12-26 22:39: Lighthouse chung 4 block ĐẠT, số ở docs/tasks/reveal-on-scroll.md.
