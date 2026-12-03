# newsletter-popup — kế hoạch task (PRD-10)
Nguồn: `docs/specs/newsletter-popup.md`, `docs/plans/newsletter-popup.md` (ĐÃ CHỐT 2026-12-03, PA A). 2026-12-03, task-planner. Trạng thái: ĐÃ DUYỆT (lead G2a 2026-12-03).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) có JS: vi phạm; (2) sửa `overlay-group.json` (mọi trang): vi phạm; (3) 10 setting, 4 trạng thái (đóng/mở, thành công, lỗi, có ảnh): vi phạm; (4) không LCP: đạt; (5) không product: đạt.
**Rủi ro perf:** (a) không: ảnh lazy, mở sau `load` + delay, ẩn < 48em · (b) có: `newsletter-popup.js` defer chạy lúc tải ở trang có popup · (c) có: mở modal khóa cuộn, thay form↔cảm ơn/lỗi trong popup · (d) có: `overlay-group.json` mọi trang; `{% stylesheet %}` section nằm trong cây render mọi trang dù Liquid thoát sớm (MCP subsetting: file được render thì CSS vào `styles.css`) → perf-auditor cấp block: **có**.
Ước tính 3,25–4,5 ngày, ban đầu, chưa hiệu chỉnh.

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section, group, 2 locale, fixture | 0,75–1 | `dev` @06a60bf | `feat/PRD-10-newsletter-popup-t01-frame` |
| 02 Style | có | css-builder | `{% stylesheet %}` | 0,5–0,75 | 01 | `…-t02-content-style` |
| 03 Hành vi | có | js-builder | `newsletter-popup.js`, thẻ script | 0,5–0,75 | 02 | `…-t03-behavior` |
| 04 Trạng thái | có | liquid → js → css | section, JS, locale | 0,5–0,75 | 03 | `…-t04-states` |
| 05 i18n + tên group | có | liquid-builder | 2 locale, group | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (b, c, d) | perf-auditor | — | 0,25–0,5 | 05 | `perf/…-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,5 | 05 | `a11y/…-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 tự mở, đóng, trả focus, nhớ 30 ngày | T01-A1, T03-N1, T03-N2, T03-A1 | N, A |
| 2 không thỏa → 0 byte HTML + script | T01-N1, T03-P1 | N, P |
| 3 gửi: cảm ơn/lỗi, live, không JS | T04-N1, T04-N2, T04-A1 | N, A |
| 4 editor | T03-N3, T03-N4 (CHỜ NGƯỜI) | N |
| 5 perf | T01-P1, T02-P1, T03-P1, T04-P1, T04-R1, T06-P1, T06-P2 | P |
| 6 a11y | T01-A1, T02-A1, T02-A2, T03-A1, T04-A1, T05-A1, T07-A1, T07-A2 | A |
Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
01 → 02 → 03 → 04 → 05 → 06 ∥ 07. t01 từ `dev` @06a60bf (PRD-07, PRD-09 đã merge). KHÔNG sửa: `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js`, `snippets/button.liquid`, base.css, `config/*` (cần → báo lead).
**Fixture:** `templates/index.qa-newsletter-popup.json` (gitignored, không stage): `template.name` = `index` nên thỏa "chỉ trang chủ"; có nội dung đủ cao để cuộn, một link và một ô nhập (kiểm trả focus, hoãn mở). Kiểm setting: sửa TẠM `overlay-group.json`, trả trong `finally` (mẫu `menu-drawer-styles-cls.cjs`), không stage. Storefront: `tools/qa/preview.cjs`, env `STORE_PASSWORD`, không ghi mật khẩu vào file; luật 429 CLAUDE §13.
**Tra MCP (2026-12-03):** (a) `{% form 'customer' %}` → `action="/contact#contact_form"`, `contact[email]` bắt buộc; `form.posted_successfully?` chỉ có trong thẻ form (liquid/tags/form, objects/form); (b) subsetting: CSS `{% stylesheet %}` vào `styles.css` khi file thuộc cây render. Chưa tra được: URL chuyển hướng sau gửi, cách trả lỗi.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** schema, điều kiện Liquid, markup + form, chạy không JS. **Agent:** liquid-builder · 0,75–1 · **Đầu vào:** kế hoạch §2–5, §8.
- **Làm:** schema 10 setting §4 (id nguyên văn, nhãn `t:`); điều kiện (bỏ qua khi `request.design_mode`); `<newsletter-popup data-delay data-show-once data-design-mode>` + overlay-dialog `popup`; form §5; group (order cuối); khóa `t` tối thiểu; fixture.
- **KHÔNG làm:** CSS, JS, `<script>` (MissingAsset), trạng thái thành công/lỗi, `data-posted` (04).
- **File được phép sửa:** `sections/newsletter-popup.liquid`, `sections/overlay-group.json`, `locales/en.default.json`, `locales/en.default.schema.json`, `templates/index.qa-newsletter-popup.json` (gitignored), `docs/specs/newsletter-popup.md`, `docs/plans/newsletter-popup.md`, `docs/tasks/newsletter-popup.md`.
- **LƯU Ý riêng:**
  1. `title` in thô vào `h2`, là tên dialog: `heading | strip_html`; trống → khóa `t` dự phòng (§5).
  2. Thoát sớm = một `if` bọc hết output; `{% stylesheet %}`/`{% schema %}` ngoài `if`.
  3. `form` chỉ đọc trong thẻ form: capture form trước để T04 gắn `data-posted` lên wrapper.
  4. Không preset (kế hoạch §3); chữ mẫu đặt ở `default`. `delay` range 0–30 step 1 (31 bước, §13). Group "Failed" → touch (§13).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | `/`: 1 `<newsletter-popup>`; `home_only` bật → `/search?q=a`, `/cart` (và collection/product khi có template): 0 phần tử `<newsletter-popup>`, 0 chuỗi `NewsletterPopup`, wrapper section Shopify rỗng chấp nhận (Shopify tự sinh, không tránh được); tắt → có; đăng nhập + `hide_for_customers` → 0 (đọc code nếu không có tài khoản, nợ kiểm) (CH 2) | curl + sửa tạm group | functional-qa | HTML | AC-2 |
| AC-T01-N2 | N | Setting mặc định: heading/nút/chữ phụ đúng chuỗi default; heading trống → dialog vẫn có tên; không ảnh → 0 `<img>` | curl fixture | functional-qa | HTML | AC-1 |
| AC-T01-P1 | P | 0 `<script>`, 0 `{% javascript %}`; ảnh `lazy`, width/height 3:2, widths 480/720/960, `sizes` §8 | đọc code + grep | code-reviewer | file:dòng | AC-5 |
| AC-T01-A1 | A | `showModal()` từ console: tên = tiêu đề; ô có `<label>` ẩn, `type=email`, `autocomplete=email`, `required`; 0 id trùng cart/search; 1 `h2` (1.3.1, 4.1.2); axe 0 1440/375 | CDP AX + axe | a11y-auditor | cây AX | AC-1, 6 |
| AC-T01-R1 | R | File ⊆ danh sách; theme check 0; `validate_theme` sạch; upload section + group 200; id khớp §4; mọi `t:` có khóa; Preset trùng default: 0 (0 preset) | lệnh + đọc schema | code-reviewer | log | DoD 01 |
| AC-T01-R2 | R | `overlay-group.json` diff chỉ thêm `newsletter-popup` (settings `{}`) + order cuối; HTML cart/search drawer trước/sau giống hệt | diff + curl | code-reviewer | diff | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9) đạt, cổng lead qua. **Lượt:** code-reviewer, functional-qa, a11y-auditor. **Đầu ra:** id, class BEM, `data-*`, khóa locale.

### Task.02 — Style
- **Mục tiêu:** bố cục nội dung theo spec §2–3. **Agent:** liquid-builder (class preset) → css-builder · 0,5–0,75 · **Đầu vào:** class T01.
- **Làm:** tầng 4: ảnh 3:2 (`aspect-ratio`, `object-fit`) ẩn < 48em; ô + nút đầy rộng cùng `--stf-bh-*` (CH 4); in hoa bằng `text-transform`; khoảng cách theo token.
- **KHÔNG làm:** khung/vị trí/backdrop/nút đóng của overlay-dialog, `{% style %}`, dòng lỗi/thành công (04).
- **File được phép sửa:** `sections/newsletter-popup.liquid` (`{% stylesheet %}` + class preset), `docs/foundation-requests.md`, `snippets/overlay-dialog.liquid` (CHỈ luật variant `--popup` trong `{% stylesheet %}`; Biên bản T02).
- **LƯU Ý riêng:**
  1. Lệch đã biết, không vá trong section: nút đóng 36 vs 28, padding `--stf-od-pad` vs 48, gutter 28/24 (spec §2, kế hoạch §6) → P2.
  2. Viền ô: đo `--stf-input-border` thật (settings_data scheme-1 `#8d8d8d`, tính sơ bộ ≈ 3,3:1; spec ghi #E8E8E8 theo token-map); scheme nâu (`#ffffff66` trên nền nâu) dễ trượt → FR (Biên bản 3).
  3. `::placeholder` đã có base.css:387; `visually-hidden` base.css:484: không viết lại.
  4. Chữ phụ `--stf-scheme-text-secondary` (spec Q5, không dùng #777).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | 1440 so `Newsletter Popup-01.png` (rộng 480, ô/nút 384, khe 12/24; ±2 px, trừ lệch LƯU Ý 1); 375 bottom sheet; có/không ảnh; chữ 3× dài; 0 lệch P0/P1 | rect + ảnh | design-fidelity-qa | ảnh, bảng | AC-6 |
| AC-T02-P1 | P | CSS ≤ 1,2 KB min (trần ước tính, chốt sau lần đo đầu); 0 transition thuộc tính layout | `css-size.cjs` + đọc | code-reviewer | byte | AC-5 |
| AC-T02-A1 | A | Chữ chính/phụ ≥ 4,5:1, viền ô và focus ≥ 3:1, mọi scheme current, ghi số (1.4.3, 1.4.11) | `contrast-dialog-matrix.cjs` mẫu | a11y-auditor | bảng | AC-6 |
| AC-T02-A2 | A | Ô, nút, X ≥ 24×24 (2.5.8); focus-visible ô/nút thấy được (2.4.7); 320 và 1280@400% 0 cuộn ngang (1.4.10) | rect + ảnh | a11y-auditor | ảnh | AC-6 |
| AC-T02-R1 | R | Lặp tầng thấp: 0 khai báo trùng base.css mục 7 Reset, mục 8 Kiểu chữ, stylesheet overlay-dialog/button, trừ khai báo có chú thích; 0 hard-code; 0 font-size/line-height | bảng + grep | code-reviewer | bảng đối chiếu dòng | DoD 02 |
**Task xong khi:** như T01. **Lượt:** design-fidelity-qa, a11y-auditor, code-reviewer. **Đầu ra:** byte CSS, FR (nếu có), class dòng trạng thái để trống chỗ.

### Task.03 — Hành vi
- **Mục tiêu:** custom element tự mở, nhớ, editor (kế hoạch §7, §12). **Agent:** js-builder · 0,5–0,75 · **Đầu vào:** `data-*` T01.
- **Làm:** delay từ `load` (đã `complete` → đếm ngay); localStorage `stf-newsletter-dismissed` (30 ngày)/`-subscribed`; `close` → ghi khi `show_once`; hoãn khi `dialog:modal` khác mở (chờ `overlay:close`) hoặc focus ở ô nhập (chờ `focusout`); editor select/deselect; `<script src defer>` trong `if`.
- **KHÔNG làm:** fetch, sửa overlay-dialog.js, luồng `data-posted` (04).
- **File được phép sửa:** `assets/newsletter-popup.js`, `sections/newsletter-popup.liquid` (CHỈ thẻ script).
- **LƯU Ý riêng:**
  1. Mở bằng code: overlay-dialog.js không có `opener`, trả focus nhờ trình duyệt; trượt ở engine nào → báo lead, không sửa overlay-dialog.js.
  2. Editor: không ghi localStorage; lọc `event.detail.sectionId`; nạp lại ×n → 1 timer, 1 bộ listener.
  3. localStorage ném lỗi (riêng tư) → bỏ qua nhớ, vẫn mở. Kiểm giờ bằng `page.clock`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | Kho trống: mở ở load + delay ±0,5 s (5 s, 0 s); X/Esc/nền đóng → hạn = now + 30 ngày ±1 phút; nạp lại → không mở 40 s; hạn quá khứ → mở; `show_once` tắt → 0 ghi; localStorage ném → mở, 0 lỗi; × 3 engine | Playwright + `page.clock` | functional-qa | log | AC-1 |
| AC-T03-N2 | N | Đến giờ khi cart drawer mở → không mở, đóng drawer → mở; focus ở ô nhập → mở sau `focusout`; mọi lúc ≤ 1 `dialog:modal` | Playwright | functional-qa | log | AC-1 |
| AC-T03-N3 | N | Phát `shopify:section:select/deselect` (sectionId đúng/sai) → mở/đóng/bỏ qua; thay element ×5 → 1 timer, listener không tăng (CDP) | Playwright + CDP | functional-qa | log | AC-4 |
| AC-T03-N4 | N | Editor thật: chọn/bỏ chọn, sửa setting khi đang mở, không ghi localStorage | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-4 |
| AC-T03-P1 | P | JS ≤ 1,3 KB min (người dùng chốt 2026-12-03); `defer`; `/search?q=a` (home_only; collection khi có template) 0 request `newsletter-popup.js`; 0 request ảnh trước mở; 375 sau mở 0 | `js-size.cjs` + network | perf-auditor | JSON | AC-2, 5 |
| AC-T03-A1 | A | Tự mở: focus trong dialog; Esc/X/nền trả focus về link đã focus trước; Tab/Shift+Tab vòng trong dialog; 3 engine (2.1.1, 2.1.2, 2.4.3) | bàn phím | a11y-auditor | log | AC-1, 6 |
| AC-T03-R1 | R | `disconnectedCallback` abort + clearTimeout; 0 fetch; 0 đọc-ghi layout xen kẽ; section diff = 1 thẻ script trong `if` | đọc code + diff | code-reviewer | file:dòng | DoD 03 |
**Task xong khi:** như T01. **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** hàm mở ngay (bỏ delay) cho T04, khóa localStorage.

### Task.04 — Trạng thái
- **Mục tiêu:** thành công/lỗi sau gửi form (kế hoạch §1 AC-3, Biên bản 3). **Agent:** liquid-builder → js-builder → css-builder · 0,5–0,75 · **Đầu vào:** T03.
- **Làm:** Liquid: `data-posted`, thay form bằng dòng cảm ơn, lỗi `#NewsletterPopup-Error` + `aria-invalid` + `aria-describedby`, không JS `open`; JS: posted → mở ngay, thành công ghi `-subscribed`, lỗi focus ô qua `autofocus`; thông báo qua `aria-describedby` (Biên bản "b. ok", không live region); CSS dòng trạng thái.
- **KHÔNG làm:** fetch, spinner, tự đóng.
- **File được phép sửa:** `sections/newsletter-popup.liquid`, `assets/newsletter-popup.js`, `locales/en.default.json`, `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. Shopify hCaptcha chặn submit form customer trong trình duyệt tự động (Enter → api.hcaptcha.com/checksiteconfig, không có POST /contact); người dùng đồng ý: agent KHÔNG gửi form thật. Thành công kiểm bằng tải `/?customer_posted=true` (tham số Shopify dùng cho `form.posted_successfully?`; liquid-builder xác minh khác thì ghi lại). Lỗi kiểm bằng đọc code + tiêm DOM theo đúng markup lỗi (`form.errors` không giả lập được nếu không POST). Người dùng tự gửi thật 1 lần (ẩn danh, `qa+…@example.com`) cho cả thành công và lỗi (AC-T04-N4). Trần JS 1,3 KB do người dùng chốt (T03 hiện 1.290 B): T04 thêm posted/subscribed mà vượt thì báo lead hỏi người dùng, không tự nới.
  2. Dialog render sẵn `open` (không JS) → `showModal()` ném `InvalidStateError`: JS `removeAttribute('open')` trước (không phát `close`, không ghi dismissed thừa).
  3. (Thay theo Biên bản "b. ok") Không live region: success → dialog `aria-describedby="NewsletterPopup-Success"`; lỗi → ô `aria-describedby="NewsletterPopup-Error"` + `autofocus`.
  4. Lỗi: `autofocus` trên ô (showModal tôn trọng) hơn `focus()` tay. Màu lỗi: FR-CD-6 → tạm `--stf-scheme-text`, không chỉ dựa màu.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Tải `/?customer_posted=true` (kho trống và kho có `-dismissed` còn hạn): popup mở ≤ 1 s sau load (bỏ delay, bỏ qua dismissed), form thay bằng cảm ơn, `-subscribed` ghi; nạp lại không tham số → không mở 40 s; 0 POST thật | Playwright (theo dõi request: 0 POST /contact) | functional-qa | log, URL | AC-3 |
| AC-T04-N2 | N | Lỗi kiểm bằng tiêm DOM theo markup Liquid (dòng lỗi dưới ô, `aria-invalid=true`, `aria-describedby` đúng, focus ô) + đọc code nhánh `form.errors`; JS tắt với `?customer_posted=true`: cảm ơn hiện, dialog `open` | Playwright + đọc code | functional-qa | log, ảnh, file:dòng | AC-3 |
| AC-T04-N4 | N | Người dùng gửi thật 1 email hợp lệ và 1 email sai trên Chrome ẩn danh: URL chuyển hướng đúng, popup mở với cảm ơn / lỗi, khách có tag newsletter trong admin | thủ công (hCaptcha chặn tự động) | người dùng | xác nhận của người dùng | AC-3 |
| AC-T04-N3 | N | Cảm ơn/lỗi × 1440/375 khớp mặc định Biên bản 3; 0 lệch P0/P1 | ảnh | design-fidelity-qa | ảnh | AC-3 |
| AC-T04-P1 | P | CLS = 0 (ghi riêng `hadRecentInput`): tải chặn font → tự mở → đóng; mở thành công; mở lỗi; 1440/375 | mẫu `cart-drawer-t04-cls.cjs` | perf-auditor | JSON | AC-5 |
| AC-T04-A1 | A | Thành công: dialog mở có AX description = câu cảm ơn; lỗi: ô được focus có AX description = câu lỗi (4.1.3 qua aria-describedby); lỗi không chỉ bằng màu (1.4.1), chữ lỗi ≥ 4,5:1 mọi scheme; forced-colors thấy viền ô lỗi | log live + ảnh | a11y-auditor | log, ảnh | AC-3, 6 |
| AC-T04-R1 | R | Lặp tầng thấp: 0 (như T02-R1); 0 `!important`; CSS ≤ 1,2 KB, JS ≤ 1,4 KB min (người dùng chốt T04 "b. ok"); chữ vào DOM bằng `textContent` | bảng, `css-size`/`js-size` | code-reviewer | bảng, byte | AC-5, DoD 04 |
**Task xong khi:** như T01. **Lượt:** functional-qa, design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** khóa chuỗi trạng thái.

### Task.05 — i18n + tên group
- **Mục tiêu:** hoàn thiện khóa, 0 chuỗi cứng; sửa tên overlay-group (bản đồ N15). **Agent:** liquid-builder · 0,25 · **Đầu vào:** khóa T01, T04.
- **Làm:** group `name` `t:cart_drawer.group_name` → khóa chung (CH 7); xóa khóa cũ nếu Grep 0 nơi dùng.
- **KHÔNG làm:** markup ngoài `t`, CSS, JS.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/newsletter-popup.liquid` (chỉ `t`), `sections/overlay-group.json` (chỉ `name`).
- **LƯU Ý riêng:** chỉ có locale `en`; chuỗi giữ sentence case (in hoa bằng CSS); `t` nội suy tự escape (§13).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (Liquid, `aria-label`, schema); 0 MissingTranslation; group `name` trỏ khóa mới, 0 nơi còn dùng khóa cũ | grep + theme check | code-reviewer | log | AC-6 |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320: 0 cuộn ngang, tên dialog/nhãn ô đủ (1.4.10, 4.1.2) | thay DOM + AX | a11y-auditor | ảnh | AC-6 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0; upload group 200 | lệnh | code-reviewer | log | DoD 05 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25–0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | A/B `dev` vs t05, `/` mobile ≥ 10 lần: chênh trung vị ≤ 2 điểm, CLS ≤ 0,1; `theme profile` section ở `/` và trang khác (thoát sớm) ghi ms | `lighthouse-ab.mjs`, `liquid-profile-file.cjs` | perf-auditor | JSON | AC-5 |
| AC-T06-P2 | P | DOM trong `newsletter-popup` ≤ 45 node (đủ setting, có ảnh); byte CSS section trong `styles.css` của `/search?q=a` (trang không phải chủ) ghi số | đếm + tải CSS | perf-auditor | JSON | AC-5 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | Mở, thành công, lỗi × 1440/375: axe 0; Tab vòng; Esc trả focus; forced-colors; reduced-motion (quy ước dự án) | Playwright + axe | a11y-auditor | log | AC-6 |
| AC-T07-A2 | A | NVDA + VoiceOver: tự mở đọc "dialog, <tiêu đề>", nhãn ô, cảm ơn/lỗi đọc 1 lần | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-6 |

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
- Editor: popup modal làm preview inert, khó bấm section khác khi đang mở. Mặc định: theo kế hoạch §7 (mở khi design mode), bỏ chọn đóng.
- CSS section vào `styles.css` mọi trang (MCP b). Mặc định: chấp nhận nếu ≤ 1,2 KB, T06-P2 đo.
- `form.posted_successfully?` chung mọi form `customer` trên trang: footer newsletter sau này sẽ cùng báo thành công. Mặc định: ghi nợ, xét khi có form thứ hai.
- Spec ghi viền ô #E8E8E8 (token-map) nhưng settings_data scheme-1 `input_border` #8d8d8d: đo giá trị computed thật.

## 5. Câu hỏi mở
1. Cho tạo khách thử trên store dev khi kiểm T04 (email `qa+…@example.com`, tag newsletter)? (người dùng; mặc định: có, ≤ 6 khách; không → T04-N1/N2 CHƯA KIỂM)
2. Có tài khoản khách thử để kiểm "ẩn khi đăng nhập"? (người dùng; mặc định: không → phần đó đọc code, render CHƯA KIỂM)
3. Cho sửa TẠM `overlay-group.json` khi kiểm setting? (người dùng; mặc định: có, trả lại, không stage, tiền lệ PRD-09)
4. Chiều cao ô + nút? (lead; mặc định `--stf-bh-md` 44, gần 43/45 của spec)
5. Preset chữ tiêu đề/chữ nhỏ (spec Q7)? (designer; mặc định T02 chọn preset gần nhất theo computed, ghi lại)
6. `info` ảnh 1000×1000 (§4) mà hiển thị 3:2 (Biên bản 2)? (lead; mặc định giữ, cắt bằng `object-fit`)
7. Khóa tên group mới? (lead; mặc định `t:overlay_group.name` = "Overlay")

## Lịch sử thay đổi
- 2026-12-03: lập bản đầu (task-planner).
- 2026-12-03 (lead yêu cầu): sửa AC-T01-N1: wrapper `shopify-section` rỗng do Shopify tự sinh nên "0 chuỗi `ewsletter`" không đạt được; dev chưa có template collection/product (404) → trang kiểm không phải trang chủ là `/search?q=a`, `/cart`.
- 2026-12-03 (lead, đồng bộ): AC-T03-P1, AC-T06-P2 đổi trang kiểm `/collections/all` → `/search?q=a` (theme dev chưa có template collection, 404).
- 2026-12-03 (lead, người dùng "Đồng ý"): Task.04 đổi cách kiểm do hCaptcha chặn submit tự động: LƯU Ý 1 thay; AC-T04-N1/N2 kiểm qua `/?customer_posted=true` + tiêm DOM, 0 POST thật; thêm AC-T04-N4 (CHỜ NGƯỜI); AC-T04-R1 JS ≤ 1,3 KB.


## Lead trả lời Câu hỏi mở (2026-12-03, G2a)
- Q4: ô + nút cao `--stf-bh-md` (44). Q6: giữ `info` 1000×1000, hiển thị 3:2 `object-fit: cover`. Q7: khóa `t:overlay_group.name` = "Overlay". Q3: sửa tạm overlay-group.json khi kiểm đã được người dùng cho phép (trả lại, không stage). Q1, Q2: hỏi người dùng trước T04.
- Lưu ý lead: overlay-group settings `{}` → popup có mặt trang chủ dev cho MỌI lượt kiểm sau T03 (tự mở sau 5 s) → script QA của block khác cần đặt localStorage `stf-newsletter-dismissed` trước khi tải trang; js-builder T03 ghi tên khóa vào tools/qa/README.md.
- Từ review T01 (P2) → T05: `button_label` trống → button.liquid không render nút; dùng `| default:` khóa `newsletter_popup.button_fallback` (thêm khóa locale).
- Từ T01 a11y (P2): T05 thống nhất nhãn "Email" và placeholder "E-mail"; T02 kiểm thêm trường hợp có ảnh (`alt=""` khi merchant không nhập alt).
- CỔNG T01 (lead 2026-12-03): N1 ĐẠT (/search, /cart; hide_for_customers đọc code, nợ), N2 ĐẠT, P1 ĐẠT, A1 ĐẠT Chromium (Firefox nợ), R1 ĐẠT, R2 ĐẠT; code-reviewer 0 P0/P1.
- 2026-12-03 (lead, Biên bản T02): T02 thêm file `snippets/overlay-dialog.liquid` (chỉ variant popup: đệm 48 từ 48em); AC-T02-N1 coi font tiêu đề/letter-spacing/bo nút theo Theme settings là lệch chủ đích (không tính P1); AC-T02-R1 thêm stylesheet overlay-dialog vào phạm vi rà; R2 mới: HTML/CSS cart-drawer, search-drawer, menu, localization không đổi (variant khác không bị chạm).
- T02 vòng 2 (lead xác minh độc lập bằng tools/qa/newsletter-popup-gap-fix2.cjs, 2026-12-03): popup 1440 đệm trên 48 (444→492), tiêu đề→mô tả 24 (580→604), mô tả→ô 24, đệm dưới 48 (820→868), cao 424; cart/search drawer 16px 32px không đổi → lệch A ĐÃ SỬA, AC-T02-N1 ĐẠT (lệch chủ đích #5–8 theo Biên bản).
- CỔNG T02 (lead 2026-12-03): N1 ĐẠT (lệch chủ đích theo Theme settings), P1 ĐẠT (section 923 B, overlay-dialog 2.907 B), A1 ĐẠT scheme 1–4 (settings_data chỉ có 4 scheme; scheme-3 viền 2,35 nhưng nền ô 3,07 → FR-NP-1 P2), A2 ĐẠT (44/44/36, focus rõ, 320 không cuộn ngang, axe WCAG 0), R1 ĐẠT, R2 ĐẠT (drawer không đổi). Vòng sửa: 2. validate_theme 2/2 (lead).
- 2026-12-03 (lead, Biên bản T03): AC-T03-P1 trần JS 1 KB → 1,3 KB (người dùng "ok").
- Từ re-review T03 (P2) → T04 js-builder: `document.activeElement?.matches(...)` (js:35).
- CỔNG T03 (lead 2026-12-03): N1/N2/N3 ĐẠT Chromium+Firefox (lead chạy lại Firefox sau vòng sửa: mọi mục OK), WebKit nợ (proxy mất phiên); N4 CHỜ NGƯỜI (editor thật); P1 ĐẠT (1.290 B ≤ 1,3 KB, /search,/cart 0 request, ảnh 0 trước mở, JS trang chủ 10,2 KB); A1 ĐẠT Chromium+Firefox (focus vào Close, Esc/X/nền trả link, Tab vòng, axe 0), WebKit nợ; R1 ĐẠT. Vòng sửa 1.
- Ghi chú T04 (quan trọng): Shopify hCaptcha chặn submit form customer (Enter → api.hcaptcha.com/checksiteconfig, không POST /contact ngay) → T04 kiểm luồng gửi thật cần trình duyệt thật/người dùng; ghi CHƯA KIỂM nếu bị challenge. P2 reduced-motion: `::backdrop` overlay-dialog còn transition opacity .3s → nợ mốc template (file dùng chung).
- 2026-12-03 (lead, Biên bản T04 "b. ok"): bỏ live region JS; AC-T04-A1 đổi "đọc 1 lần qua live (4.1.3)" → "thành công: dialog mở có mô tả accessible = câu cảm ơn (AX description); lỗi: ô focus có mô tả = câu lỗi (4.1.3 qua aria-describedby)"; AC-T04-R1 JS ≤ 1,4 KB.
- 2026-12-03 (lead, theo review T04 P2-3): đồng bộ Task.04 "Làm", LƯU Ý 2–3, trần JS với Biên bản "b. ok".
- T04 R1 vòng sửa (lead xác minh diff 2026-12-03): luật màu lỗi đã xóa (CSS 1.003 B), JS `posted == 'success'` (1.382 B ≤ 1,4 KB); validate_theme 3/3 (lead); t04.cjs chromium mọi mục OK → AC-T04-R1 ĐẠT. P2 → T05: chú thích CSS dòng 188 tiếng Việt → đổi tiếng Anh (`/* FR-CD-6: add error colour once a token exists */`).
- AC-T04-N3 ĐẠT (design-fidelity-qa): khe 24/24, lỗi 12/12, ô/nút 44, không tràn. P2: chữ lỗi chưa có màu riêng (FR-CD-6, câu designer). Ghi nhận mốc template: banner Cookie consent của Shopify chồng lên popup (2 lớp phủ cùng lúc) — kiểm ở mốc template.
- AC-T04-A1 ĐẠT Chromium (AX desc cảm ơn/lỗi, invalid, focus) + Firefox (DOM), WebKit nợ; tương phản 18,88/18,88/6,16/14,83; forced-colors viền thấy; axe 0. AC-T04-P1 chờ FR-NP-2 (người dùng chọn B).
- FR-NP-2 áp (người dùng "ok", quyền CHỈ FR-NP-2): code-reviewer 0 P0/P1, R4. C2 doc-writer: overlay-dialog-liquid.md §4.2, menu-drawer-liquid.md:282, FR-OD-3/FR-SH-4 → "đã giải quyết qua FR-NP-2", impact-map base.css R4 + dòng 43 header sticky. Smoke mốc template: trang ngắn/404 1440 dải 15 px.
- AC-T04-P1 ĐẠT sau FR-NP-2: CLS 0 ở 18/18 lượt (3 kịch bản × 1440/375 × 3); hồi quy cart/search drawer mở/đóng CLS 0, logo không dịch. → Task.04 qua cổng GT (nợ WebKit, T04-N4/NVDA CHỜ NGƯỜI).
- T05 qua cổng: AC-T05-N1/R1 ĐẠT (code-reviewer, validate_theme 4/4), AC-T05-A1 ĐẠT Chromium+Firefox 320 1,5× 3 trạng thái (WebKit nợ). P2 → câu designer: tiêu đề mặc định "Signup" vs "Sign up" (giữ theo ảnh).
