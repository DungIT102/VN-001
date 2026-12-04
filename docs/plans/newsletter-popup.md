# Kế hoạch: newsletter-popup (PRD-10)

Spec: `docs/specs/newsletter-popup.md` · Đường: đầy đủ (có JS)

## 0. Biên bản chốt
- 2026-12-03, người dùng: "Làm theo đề xuất. Oke" → **Phương án A**: section `newsletter-popup` trong overlay-group, `overlay-dialog` variant `popup`, **modal** (`showModal`, nền mờ như thiết kế); điều kiện "chỉ trang chủ" / "ẩn khi đã đăng nhập" xét bằng Liquid (không thỏa → không render, 0 JS); JS nhỏ chỉ nạp ở trang có popup; form `{% form 'customer' %}` gửi thường (tải lại trang), kết quả do Liquid hiển thị và popup tự mở lại.
- Loại: B không modal (lệch thiết kế có nền mờ); C gửi bằng fetch (+~1,5 KB JS, hỏng khi Shopify bật hCaptcha cho form khách hàng).
- Mặc định đã chốt (3 câu, "ok"): (1) đóng → không hiện lại 30 ngày; đăng ký thành công → không hiện nữa; delay tính từ `load`, 0–30 s, mặc định 5. (2) Ảnh (nếu chọn) phía trên nội dung, 3:2, lazy, không phải LCP; ẩn trên mobile (< 48em). (3) Thành công: thay form bằng dòng cảm ơn; lỗi: dòng dưới ô email nối `aria-describedby`; viền ô email dùng token đạt ≥ 3:1, không có thì FR.
- Gộp vào T05: sửa tên overlay-group `t:cart_drawer.group_name` → tên chung (bản đồ N15).
- 2026-12-03 (người dùng "Ok. Tất cả ưu tiên chỉnh theo theme settings nếu như ở theme settings đã có cài đặt", T02 fidelity): (1) sửa variant `popup` trong `snippets/overlay-dialog.liquid` (chỉ newsletter-popup dùng) đệm 48 bốn phía từ 48em theo thiết kế; nút đóng giữ kiểu chung 36 viền tròn. (2) Font tiêu đề, letter-spacing, bo góc nút: theo Theme settings (lệch chủ đích, block không ép). NGUYÊN TẮC: giá trị nào Theme settings đã có cài đặt thì theo theme settings, không ép theo ảnh thiết kế.
- 2026-12-03 (người dùng "ok", T03): trần `newsletter-popup.js` 1,3 KB min (đo 1.298 B / 651 gzip); giữ đủ hành vi hoãn mở (đang gõ, modal khác mở); chỉ nạp ở trang có popup.
- 2026-12-03 (người dùng "b. ok", T04): thông báo thành công/lỗi bằng HTML thay vì JS ghi live region: dialog `aria-describedby` → dòng cảm ơn khi success; ô lỗi `autofocus` + `aria-describedby` → dòng lỗi; bỏ `#NewsletterPopup-Status`; trần `newsletter-popup.js` 1,4 KB min (vượt → hỏi lại).
- 2026-12-03 (người dùng "B nhé", T04 CLS): popup tự mở → dịch header 15 px do khóa cuộn overlay-dialog bị tính CLS (0,007/0,011) → sửa tận gốc FR-NP-2 `html { scrollbar-gutter: stable }` trong base.css (chủ dự án), chấp nhận dải trống 15 px ở trang ngắn.
- Còn mở (designer, spec §12, 13 câu): giữ mặc định an toàn của spec cho tới khi có trả lời.

## 1. AC của block
1. Cho trước trang chủ, khách chưa đăng nhập, chưa từng đóng/đăng ký – Khi trang `load` + delay – Thì popup mở (modal, focus vào dialog, tên = tiêu đề); X/Esc/bấm nền đóng và trả focus về phần tử trước đó; ghi nhớ 30 ngày.
2. Cho trước setting "chỉ trang chủ" bật (hoặc khách đã đăng nhập và "ẩn với tài khoản" bật) – Khi mở trang khác – Thì HTML popup và `<script>` của nó KHÔNG có trong trang (0 byte).
3. Khi gửi email hợp lệ – Thì Shopify tạo khách với tag `newsletter`, trang tải lại, popup mở ngay (bỏ delay) với dòng cảm ơn, đọc qua live region; không hiện lại sau đó. Email sai/lỗi → dòng lỗi dưới ô, `aria-invalid`, focus về ô. Không JS: form vẫn gửi được, kết quả hiện trên trang (popup mở sẵn bằng thuộc tính `open` không modal là chấp nhận được).
4. Theme editor: chọn section → popup mở ngay (bỏ delay/ghi nhớ/điều kiện trang); bỏ chọn → đóng; chịu nạp lại section.
5. Perf: JS ≤ 1 KB min (trần ước tính, chốt sau lần đo đầu), `defer`, chỉ trang có popup; 0 request ảnh trước khi mở; CLS 0 (dialog top layer); Liquid khi không hiện ≈ 0 (thoát sớm).
6. A11y: axe 0 (mở, thành công, lỗi × 1440/375); ô email có nhãn (ẩn hình) + `autocomplete="email"` + `type="email"`; tương phản chữ ≥ 4,5:1, viền ô ≥ 3:1 mọi scheme; vùng chạm ≥ 24; Tab vòng trong dialog; `prefers-reduced-motion`.

Issue 5W1H: *What* popup đăng ký bản tin; *Why* thu email khách; *Who* merchant cấu hình, khách mới; *When* sau delay trên trang được chọn; *Where* overlay-group (mọi trang, Liquid lọc); *How* overlay-dialog popup + form customer gửi thường + JS ≤ 1 KB.

## 2. File (đường dẫn · chủ · task)
| File | Việc | Chủ · task |
|---|---|---|
| `sections/newsletter-popup.liquid` | mới: schema, markup, form, điều kiện, thẻ script | liquid-builder 01/02/04; css-builder (stylesheet) 02/04 |
| `assets/newsletter-popup.js` | mới: custom element | js-builder 03/04 |
| `sections/overlay-group.json` | + `newsletter-popup` (settings trống, order cuối) | liquid-builder 01; tên group 05 |
| `locales/en.default.json`, `locales/en.default.schema.json` | + `newsletter_popup.*`; tên group chung | liquid-builder 01 (tối thiểu), 05 |
| `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js` | KHÔNG sửa (dùng tham số có sẵn); cần sửa → báo lead | — |
| `templates/index.qa-newsletter-popup.json` | fixture QA (gitignored) | liquid-builder 01 |
| `docs/newsletter-popup-*.md`, `docs/impact-map.md` | C2 | doc-writer |

## 3. Cây block / preset
Section (không theme block con). Nằm trong overlay-group nên không cần preset; nếu `theme check` đòi thì preset không khai lại default.

## 4. Schema (`newsletter_popup`)
`color_scheme` (color_scheme, default theo `modal_color_scheme`/scheme-1) · `delay` (range 0–30 step 1, unit s, default 5) · `home_only` (checkbox, true) · `hide_for_customers` (checkbox, true) · `show_once` (checkbox, true) · `image` (image_picker, info 1000×1000) · `heading` (inline_richtext, "Signup for our newsletter") · `text` (richtext) · `button_label` (text, "Subscribe") · `secondary_text` (richtext, câu privacy). Tất cả `t:`. Id ổn định.

## 5. Hợp đồng DOM
`<newsletter-popup data-delay data-show-once data-posted? data-design-mode?>` bọc `render 'overlay-dialog', id: 'NewsletterPopup', variant: 'popup', title: heading (text thuần, nhãn dialog), title_hidden: false, scheme, content`. Content: ảnh (tùy) → mô tả → `{% form 'customer', id: 'NewsletterPopup-Form' %}` với `contact[email]`, hidden `contact[tags]=newsletter`, `<label class="visually-hidden">`, nút submit `button` snippet → `#NewsletterPopup-Status` (role=status: thành công/lỗi) → secondary text. Lỗi: `aria-invalid="true" aria-describedby="NewsletterPopup-Error"`. Một instance (overlay-group) → id cố định; vẫn suffix `section.id` nếu builder thấy cần.

## 6. Hợp đồng CSS
Tầng 4 `{% stylesheet %}`: bố cục nội dung, ảnh 3:2 (`aspect-ratio`) ẩn < 48em, ô + nút đầy rộng cùng chiều cao `--stf-bh-*`, chữ hoa bằng `text-transform` (Q6 mặc định), dòng lỗi/thành công. Vị trí/khung popup, nền mờ, chuyển động: CỦA overlay-dialog (không viết lại). Tầng 5 `{% style %}`: không cần (scheme qua class). Chữ: preset có sẵn. Viền ô: token đạt ≥ 3:1 → nếu thiếu, FR `docs/foundation-requests.md`. Không lặp reset base.css.

## 7. JS (`newsletter-popup.js`, classic defer)
Custom element: `connectedCallback` — design mode/`data-posted` → mở ngay; ngược lại kiểm localStorage `stf-newsletter-dismissed` (hạn 30 ngày) / `stf-newsletter-subscribed`, rồi `setTimeout(delay)` sau `load` → `dialog.showModal()`. Đóng (sự kiện `close`) → ghi hạn 30 ngày (khi `show_once`). Thành công → ghi subscribed. Editor: `shopify:section:select/deselect` mở/đóng. AbortController + clearTimeout trong `disconnectedCallback`. localStorage lỗi (chế độ riêng tư) → bỏ qua, không throw. Không fetch.

## 8. Ảnh / asset
`image_tag` widths 480/720/960, `sizes="(min-width: 48em) 480px, 100vw"`, `loading="lazy"`, width/height. Script: `<script src defer>` IN TRONG section (chỉ khi render).

## 9. Ngân sách
JS ≤ 1 KB min · CSS ≤ 1,2 KB (trần ước tính, chốt sau đo đầu) · DOM ≤ 45 node · request mới: 1 JS (trang có popup) · CLS 0.

## 10. Phạm vi ảnh hưởng
overlay-group.json (mọi trang, R4: kiểm cart/search drawer vẫn mở đúng, chỉ một dialog mở; popup đang mở khi khách bấm icon giỏ). Locale tên group.

## 11. Kiểm thử
Fixture `?view=qa-newsletter-popup` + trang chủ thật; ép `customer_posted=true` (thành công/lỗi); localStorage có/không; editor; scheme 1–7 × 1440/375; chữ dài, không ảnh/có ảnh.

## 12. Rủi ro
- Trang chủ cache cho khách: điều kiện Liquid theo `customer` an toàn (trang đã đăng nhập không cache chung).
- Popup tự mở chiếm focus khi khách đang thao tác: JS không mở nếu một dialog khác đang mở hoặc focus đang ở ô nhập (hoãn tới khi rời) — mặc định lead, ghi AC T03.
