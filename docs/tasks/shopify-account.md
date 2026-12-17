# shopify-account — kế hoạch task (PRD-04b)
Nguồn: `docs/plans/shopify-account.md` (đã chốt 2026-12-17), không spec Figma. Lập 2026-12-17, task-planner. Lead duyệt G2a 2026-12-17. Ước tính ban đầu, chưa hiệu chỉnh.

## 0. Tóm tắt
**Đường: nhanh** (12.2): (1) không JS theme (script do Shopify nạp); (2) một file, chỉ gọi snippet `icon`; (3) 0 setting, ≤ 3 trạng thái; (4) không ảnh LCP; (5) không dữ liệu product. Gộp `t01-02`; 03/04 N/A (trạng thái do component); 05 N/A (dùng lại `site_header.account`, 0 khóa mới); 06/07 không lập.
**Rủi ro perf:** (a) LCP: không, chỉ SVG · (b) JS lúc tải: CÓ, account.js + 3 module cdn.shopify.com, 1 request shop.app · (c) xê dịch: CÓ, component thay slot · (d) file mọi trang: CÓ, header → perf-auditor cấp block: **có** (một AC; mất thêm một lượt kiểm, được thấy byte script Shopify ngay).
| Task | Áp dụng | Agent | File | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| t01-02 | Có | liquid-builder rồi css-builder | `sections/site-header.liquid` | 3–5 giờ | FIX-25 đã trong `dev` | `feat/prd-04b-shopify-account-t01-02-frame-style` |

## 1. AC block → AC task
B1: N1, N4 · B2: N2 · B3: N3 · B4: A1, A2 · B5: A3 · B6: P1, P2 · B7: R1, R2.

## 2. Thứ tự
Một task, một nhánh, không bị chặn.

## 3. Task t01-02 — Khung + style
- **Mục tiêu:** thay link tài khoản bằng `<shopify-account>`, icon theme, cùng hộp/hover/focus/màu như `.site-header__icon`. **Agent:** như trên.
- **Đầu vào:** `sections/site-header.liquid` dòng 92–94 (link cũ), CSS `.site-header__icon`, khối transparent, transition FIX-24, `scroll-margin-top` (dòng 181–184); kế hoạch §4.
- **Làm:** (1) bọc `{% if shop.customer_accounts_enabled %}`, `<shopify-account menu>` trong `.site-header__icons`, icon ở `slot="signed-out-avatar"`; (2) `<noscript>` link `routes.account_url`, tên `site_header.account`; (3) CSS tầng 4: giữ chỗ 44×44, `::part(signed-out-avatar)` giống hộp/hover/focus/transition màu của icon khác; (4) `--shopify-account-*` từ `--stf-*`; (5) chỉnh `scroll-margin-top` nếu Tab kéo trang.
- **KHÔNG làm:** sửa `snippets/menu-drawer.liquid`, base.css, schema, JSON theme, thẻ script, locale mới.
- **File được phép sửa:** `sections/site-header.liquid`, `docs/plans/shopify-account.md`, `docs/tasks/shopify-account.md`.
- **LƯU Ý:**
  1. `menu` nhận HANDLE: `section.settings.customer_account_menu.handle`, trống → `customer-account-main-menu`; không thêm `default` vào schema (drawer sẽ hiện thêm link) (kế hoạch §3).
  2. Nút shadow đã có `aria-label="Account"`: icon slot trang trí (`aria-hidden`), không đặt `site_header.account` vào slot (đọc hai lần) (kế hoạch §4).
  3. `scroll-margin-top` âm chỉ nhắm `a, button`, không xuyên shadow DOM: Tab có thể kéo trang; kiểm `tools/qa/header-tab-scroll.cjs`.
  4. Header trong suốt gán lại `--stf-scheme-text`: biến bảng lấy màu scheme gốc; `::part` dùng `currentColor`, màu chuyển dần (FIX-24).
  5. Phần tử tùy biến mặc định inline: đặt `display` và kích thước ở CSS để CLS 0. Tên part và biến chưa tra lại tài liệu; builder xác nhận trên trang.
- **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md mục 9) đạt, cổng lead qua. Trần CSS: hiện 3.728 B min; đề xuất ≤ 4.300 B (trần ước tính, chốt sau lần đo đầu).
- **Lượt kiểm:** code-reviewer, functional-qa, a11y-auditor, design-fidelity-qa, perf-auditor. **Bàn giao:** part, biến, `<noscript>` cho doc-writer.

Trang: T = `/?view=qa-site-header` (trong suốt), S = `/?view=qa-site-header-solid` (đặc); viewport 1440 và 375. Không tính ở mọi AC: lỗi trong shadow DOM Shopify, console 400/403 và cảnh báo menu của store dev.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T0102-N1 | N | Bấm icon trên T và S, cả hai viewport: mở dialog có input email và link menu | Playwright qua `preview.cjs`, `dialog[open]` = 1, 4 tổ hợp | functional-qa | log, ảnh | B1 |
| AC-T0102-N2 | N | Tắt tài khoản khách hàng: không in phần tử nào (kể cả noscript), không khung rỗng | Đọc code: mọi thứ trong `if`. Đổi cài đặt cửa hàng: CHƯA KIỂM | code-reviewer | file:dòng | B2 |
| AC-T0102-N3 | N | `menu` = handle setting khi có, = `customer-account-main-menu` khi trống; diff `menu-drawer.liquid` rỗng | `curl` HTML T hai lần; `git diff --stat` | functional-qa | dòng HTML | B3 |
| AC-T0102-N4 | N | Tắt JS trên S 1440: có link `/account`, tên "Account", hộp ≥ 44×44 | bounding box + tên truy cập | functional-qa | số đo | B1 |
| AC-T0102-P1 | P | CLS = 0 tại T, S, hai viewport khi component khởi tạo; hộp 44×44 có khi chặn cdn.shopify.com | `tools/qa/cls.cjs` 3 lần mỗi tổ hợp | design-fidelity-qa | số CLS, hộp | B6 |
| AC-T0102-P2 | P | Home: ghi request và byte gzip thêm; Lighthouse Perf ≥ 91 mobile và desktop (cách đo CLAUDE.md §1, trung vị 3 lần); số "gần store thật" ghi riêng | `tools/qa/lighthouse-store.mjs` (lead cấp lệnh) so `docs/perf/baseline.json` | perf-auditor | JSON, bảng trước/sau | B6 |
| AC-T0102-A1 | A | Tab tới nút; Enter/Space mở, Esc đóng, focus về nút; focus ring ≥ 3:1 (2.1.1, 2.4.7); Tab vào nút đổi `scrollY` ≤ 2 px | T, S, hai viewport; `header-tab-scroll.cjs` | a11y-auditor | log, `scrollY` | B4 |
| AC-T0102-A2 | A | axe 0 vi phạm mọi mức trong phần theme (T, S, hai viewport); tên "Account" đọc một lần (4.1.2); vùng chạm ≥ 44×44 | axe giới hạn `site-header`, `settle()`, vị trí nghỉ | a11y-auditor | JSON axe | B4 |
| AC-T0102-A3 | A | Icon ≥ 3:1 (1.4.11) trên T lúc nghỉ và S; chữ cái avatar ≥ 4.5:1 (1.4.3) | Tính từ màu computed; không có tài khoản thử: CHƯA KIỂM phần avatar | a11y-auditor | số tỷ lệ | B5 |
| AC-T0102-R1 | R | 0 setting mới, 0 JS theme, 0 `style=`; chỉ file được phép; theme check 0 error; `validate_theme` sạch; §0.5 luật 1–5 không P1 | `git diff --stat`, grep, `shopify theme check --path .` | code-reviewer | log, bảng luật | B7 |
| AC-T0102-R2 | R | 0 khai báo lặp base.css mục 7–8; 0 chú thích trong `{% stylesheet %}`; CSS ≤ trần | bảng đối chiếu; `tools/qa/stylesheet-comments.cjs`; đo byte | code-reviewer | bảng, số B | B7 |

## 4. Rủi ro
Perf tụt dưới 91 vì script Shopify: đánh đổi §0.1, chỉ người dùng quyết (kế hoạch §0 đã chấp nhận).

## 5. Câu hỏi mở
1. Có tài khoản khách hàng thử cho trạng thái đã đăng nhập? Người dùng; mặc định CHƯA KIỂM (A3).
2. Cho tắt thử tài khoản khách hàng trên store dev để kiểm N2? Người dùng; mặc định chỉ đọc code.

## 6. Lịch sử
- Lead 2026-12-17, duyệt G2a. Đã tra tài liệu Shopify: chỉ có MỘT part `signed-out-avatar` (chính là nút); avatar đã đăng nhập chỉnh qua `--shopify-account-avatar-size`, `--shopify-account-signed-in-avatar-size`, `-color-background`, `-color-text`; bảng qua `--shopify-account-color-*`, `-font-*`, `-radius-*`, `-dialog-position-top`. Sự kiện `open`, `close`.
- Câu hỏi mở: dùng mặc định (A3 avatar và N2 đổi cài đặt = CHƯA KIỂM, báo người dùng). P2 do lead chạy Lighthouse trước/sau, không gọi perf-auditor.
- 2026-12-17 (người dùng "ok" phương án A): P2 KHÔNG ĐẠT ở bản component nạp sẵn (79–82). Thêm `assets/account-loader.js` vào file được sửa; N4 nay là link thường của theme (không `<noscript>`); R1 bỏ vế "0 JS theme"; thêm L1–L5 trong prompt js-builder: L1 không request web-components/login-form, shop-login lúc tải; L2 một lần bấm/Enter/Space mở bảng; L3 lỗi nạp thì đi tới /account; L4 nhiều lần mở không nhân bản, gỡ listener; L5 `customer` có thì in component ngay.
- 2026-12-17, kết quả: `tools/qa/shopify-account.cjs` Chromium 31/31, Firefox 27/27 ĐẠT; Lighthouse home mobile 91 [87–92], desktop 94 [93–96], a11y 100; axe 0; code-reviewer 0 P0/P1. CSS 3.728 → ~5.150 B min (vượt ước tính 4.300, đã báo người dùng). CHƯA KIỂM: đã đăng nhập (avatar), tắt tài khoản ở cửa hàng, WebKit, theme editor, NVDA/VoiceOver.
