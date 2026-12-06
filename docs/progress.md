# Sổ tiến độ (có commit từ 2026-12-06 qua nhánh chore/handoff-<ngày>, CLAUDE.md §11)

## Môi trường kiểm thử (kiểm 2026-11-29)
| Công cụ | Trạng thái |
|---|---|
| Node / npm | v24.21.0 / 12.2.1 |
| Shopify CLI | 5.2.0 (tự nâng 2026-12-04; Theme Check 4.1.0) |
| tools/ (`tools/package.json`) | lighthouse 13.6.0 · @playwright/test 1.65.1 · @axe-core/playwright 4.14.1 · esbuild 0.28.2 |
| Trình duyệt Playwright | chromium-1255 (159), firefox-1572, webkit-2388 |
| tools/qa/ | CÓ (lập 2026-11-29): preview, axe/a11y/focus/behavior/CLS/longtask/lighthouse cho dialog — xem tools/qa/README.md |
| MCP figma | Connected, `whoami` OK (dự án hiện dùng ảnh Sources/, không Figma) |
| MCP shopify-dev-mcp | Connected; `learn_shopify_api` OK; `validate_theme` chạy được (2026-11-29, phiên 2) |
| Preview | 2026-12-03: theme dev chạy nền `--theme 192303628584 --port 9239 --store-password …` (mật khẩu chỉ qua env); proxy http://127.0.0.1:9239 hay rơi /password → dùng `tools/qa/preview.cjs`. Editor: https://dev-somehow.myshopify.com/admin/themes/192303628584/editor?hr=9239 |
| theme check | `.theme-check.yml` bỏ qua Sources/, tools/, docs/ → 22 file 0 offense |

## Quyền đã cấp
| Quyền | Phạm vi | Ngày |
|---|---|---|
| PRD-10 kiểm form newsletter: agent KHÔNG gửi form thật (hCaptcha), chỉ giả lập `customer_posted`/lỗi; người dùng tự gửi thật 1 lần (ẩn danh, `qa+…@example.com`, tạo 1 khách tag newsletter); "ẩn khi đăng nhập" kiểm bằng đọc code + ghi nợ | block newsletter-popup (người dùng "Đồng ý") | 2026-12-03 |
| Agent (liquid-builder) sửa `config/settings_schema.json`, `config/settings_data.json` (+ khóa locale schema) | CHỈ thêm `footer_color_scheme` (default scheme-2, sau slideshow_color_scheme), block trust-icons PRD-12a / site-footer PRD-12b (người dùng "ok, chốt A theo 3 mặc định") | 2026-12-06 |
| Cài công cụ kiểm thử cục bộ vào `tools/` | cả dự án | (theo theme-lead.md) |
| Agent sửa `config/settings_schema.json`, `config/settings_data.json` (+ khóa locale schema) | CHỈ thêm `slideshow_color_scheme` (default scheme-2), block slideshow PRD-11 đổi hướng (người dùng "ok") | 2026-12-05 |
| Lead tự dọn bản ghi theme dev cũ (xóa `.shopify/dev/*.lock`, đổi tên `.json` → `.json.stale-<ngày>`) KHI ĐỦ: PID trong bản ghi không phải node.exe VÀ cổng 9239 không nghe; không bao giờ taskkill | cả dự án (người dùng "ok") | 2026-12-04 |
| Chạy `shopify theme dev` nền (store dev-somehow, port 9239) | cả dự án | 2026-11-29 |
| Ghi nợ kiểm (CLAUDE.md 12.4) | cả dự án | 2026-11-29 |
| Agent sửa `config/settings_data.json`, `sections/header-group.json`, `assets/base.css` | CHỈ FR-AB-1 (scheme-3 #785C43, scheme-4 #352323) và FR-AB-2 (`--stf-color-divider`) | 2026-11-30 |
| Agent sửa `assets/base.css` (và gỡ phần tạm `MOVE→base.css` trong `sections/site-header.liquid`) | CHỈ FR-SH-1 (thang z-index + wrapper header) và FR-SH-2 (skip link) | 2026-11-30 |
| Agent sửa `assets/base.css` (thêm `scrollbar-gutter: stable` vào luật `html`) và gỡ dòng thừa ở `snippets/overlay-dialog.liquid` | CHỈ FR-NP-2 (PRD-10 T04) | 2026-12-03 |
| Agent sửa `config/settings_schema.json`, `config/settings_data.json` | CHỈ FIX-SCHEME: thêm `header_color_scheme`, `announcement_color_scheme` (người dùng "ok theo A") | 2026-11-30 |
| Merge CỤC BỘ vào `dev` (git-branch-manager "kiểm merge" → CẦN → "merge"; lead theme check sau; không main/staging/production; nợ kiểm không chặn) | cả dự án (người dùng "ok" 3 mặc định) | 2026-12-03 |
| Agent sửa `config/settings_data.json` | CHỈ bật `type_menu_uppercase = true` (FIX-06, người dùng "chọn a") | 2026-12-06 |
| Merge vào `dev` TỰ ĐỘNG: lead tự khởi động khi block XONG/XONG-NỢ-KIỂM (+ C2) hoặc FIX snapshot nhánh cuối, không chờ người dùng yêu cầu; vẫn chỉ `dev`, không push | cả dự án (người dùng "cho phép các subagent có thể merge… không phải chạy tay") | 2026-12-06 |
| Đẩy bản `dev` @60f76d3 lên store thành theme UNPUBLISHED (A/B Lighthouse) | block menu-drawer-styles (T06) — người dùng "ok", không nêu phạm vi → lấy phạm vi hẹp | 2026-12-01 |
| `taskkill` tiến trình theme dev cũ (sau khi xác minh PID giữ cổng 9239 bằng `netstat -ano`) để khởi động lại | chỉ phiên này (người dùng "b, cho phép taskkill") | 2026-12-03 |
| Đẩy bản `dev` mới lên theme A/B UNPUBLISHED 192388989224 (chỉ theme này, để đo A/B Lighthouse T06) | cả dự án | 2026-12-02 |
| Agent sửa `config/settings_schema.json`, `config/settings_data.json` (+ khóa locale schema) | CHỈ thêm `countdown_color_scheme` (default scheme-2), block countdown-timer (PRD-05c) | 2026-12-01 |
| Agent (css-builder) sửa `assets/base.css` và `snippets/css-variables.liquid` để thêm token | CHỈ 6 mục FR-OD-1, FR-OD-2, FR-OD-4, FR-OD-5, FR-CAR-1, FR-CAR-2 (không đổi chế độ chung CLAUDE §4) | 2026-11-29 |

## Trạng thái repo (2026-12-06)
- `dev` @e98f0af (PRD-12a trust-icons). theme check 0 error, 7 warning UnusedDocParam cũ. Store: theme dev 192303628584 cổng 9239 (lead chạy nền, mật khẩu chỉ qua env STORE_PASSWORD); theme A/B 192388989224 (KHÔNG đẩy trước khi người dùng quyết). Sau switch/merge: `tools/qa/theme-dev-resync.cjs`.
- Luật storefront: mỗi lúc MỘT agent; proxy QA_BASE; seed giỏ bằng variant id cố định; tiền tệ/múi giờ theo Shopify Markets.
- Lịch sử: docs/reports/progress-history-*.md.

## Lỗi lặp (theme-lead.md: từ lần thứ 2 → phân tích, đề xuất, khắc phục)
| Dấu hiệu | Số lần | Nơi gặp | Nguyên nhân gốc | Giải pháp | Trạng thái |
|---|---|---|---|---|---|
| Agent kiểm hết 30 lượt KHÔNG báo cáo dù môi trường tốt (functional-qa PRD-11 T03, 2026-12-… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| tools/qa/preset-dupes.cjs không tồn tại (MODULE_NOT_FOUND) dù code-reviewer.md:23 và liqui… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Storefront 429 với Playwright (`/cart/*.js`), agent thăm dò đến hết 30 lượt… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Proxy 9239 mất phiên mật khẩu (302 /password) | 4 (PRD-07; PRD-09 T01 12:41 — gốc lần này: lead giao prompt KHÔNG kèm STORE_PASSWORD → agent không tự đăng nhập lại; khắc phục: MỌI prompt agent dùng storefront PHẢI nêu env STORE_PASSWORD) | sau WebKit, sau bước checkout | nghi cookie Secure không giữ qua http với WebKit; checkout chuyển domain | chỉ Chromium qua proxy; checkout để cuối; WebKit dùng storefront https ở mốc template; lead curl /cart.js trước mỗi lượt. 2026-12-03: Firefox qua proxy chạy được (T03a-N1), proxy vẫn 200 sau đó | đang theo dõi |
| Theme dev 500 mọi trang "Failed to upload sections/sedXXXX" (file tạm `sed -i` của builder) | 2 (+ codebase-mapper 2026-12-03 sửa map bằng sed -i, vô hại; đã thêm luật vào codebase-mapper.md) · 1 (PRD-07 T02 vòng 1) | sau css-builder | builder dùng `sed -i` trong thư mục theme khi theme dev chạy (CLAUDE §13 đã cấm); lead chỉ probe /cart.js nên không thấy | lead probe cả trang + grep log "Failed" sau builder; khởi động lại theme dev (touch không gỡ) | đã ghi theme-lead.md; lần 2 → đề xuất chặn `sed -i` bằng hook |
| Mô tả PR sai (Co-Authored-By trong PR; tick ô chưa có số liệu)… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Mô tả PR: git-branch-manager "chưa đọc Biên bản" dù lead đưa đường dẫn; mã AC rút sai (`AC… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Sau switch/merge: group/template upload TRƯỚC section mới → "does not refer to an existing… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Theme dev khởi động lỗi "Another `shopify theme dev` is already running" — bản ghi `.shopi… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Dừng tác vụ Bash nền không tắt theme dev (node con giữ cổng) | 2 | khởi động lại theme dev | Bash nền chỉ là vỏ | kiểm `netstat -ano` cổng 9239, taskkill đúng PID (cần quyền) | đã ghi theme-lead.md |
| Script `tools/qa/preset-dupes.cjs` được agent file (code-reviewer.md, liquid-builder.md) tham chiếu nhưng KHÔNG tồn tại → so tay | 2 (PRD-11 T01: builder + reviewer ×2) | AC "Preset trùng default" | cùng gốc với js-size: agent file nhắc công cụ chưa tạo | Đề xuất: lead viết `tools/qa/preset-dupes.cjs` (đọc `{% schema %}` presets, so default của file + block con) + dòng README; mặc định làm sau PRD-11 T01 snapshot | người dùng "ok" 2026-12-04; lead viết sau T02 |
| Đo byte JS lệch giữa agent (module vs classic; `tools/qa/js-size.cjs` được 3 file agent th… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |

## Bảng block
| id | PRD | loại | đường | T01 | T02 | T03 | T04 | T05 | T06 | T07 | vòng sửa | nợ kiểm | ngày | ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| overlay-dialog | PRD-01 | XONG-NỢ-KIỂM · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "overlay-dialog") |
| carousel | PRD-02 | XONG-NỢ-KIỂM · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "carousel") |
| announcement-bar | PRD-03 | XONG-NỢ-KIỂM · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "announcement-bar") |
| site-header | PRD-04 | XONG-NỢ-KIỂM · đã merge dev · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "site-header") |
| menu-drawer | PRD-05 | XONG-NỢ-KIỂM · merge dev @60f76d3 · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "menu-drawer") |
| cart-drawer | PRD-07 | XONG-NỢ-KIỂM · merge dev @dcf77c2 · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "cart-drawer") |
| slideshow | PRD-11 | XONG-NỢ-KIỂM · merge dev @f63bbcd · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "slideshow") |
<!-- PRD-08 mang theo: hover đổi 2 ảnh đầu (người dùng 2026-12-03), swatch; thay search-result-card -->
| search-drawer | PRD-09 | XONG-NỢ-KIỂM · merge dev @06a60bf · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "search-drawer") |
| newsletter-popup | PRD-10 | XONG-NỢ-KIỂM · merge dev @1fd522c · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "newsletter-popup") |
| fix-drawer-below | FIX-06 | XONG · merge dev @e837e3d · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "fix-drawer-below") |
| fix-scroll-reset | FIX-08 (người dùng duyệt mở 2026-12-06) | HỦY · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "fix-scroll-reset") |
| fix-header-transparent | FIX-07 (đề xuất) | site-header trong suốt ↔ nền đặc khi cuộn (PRD-04) | chờ chốt | DỪNG-CHỜ-NGƯỜI (người dùng tự kiểm lại sau, 2026-12-05; lưu ý Biên bản PRD-11 G2a: người dùng từng chọn `transparent_header`=false trong index.json) · 2026-12-05 chẩn đoán: index.json không bật `transparent_header` của slideshow (default false) → header luôn trắng; kể cả bật, JS chỉ đổi sang đặc khi cuộn QUA HẾT slideshow (IntersectionObserver), ảnh nguồn `header_background_khi scroll.png` đặc ngay khi vừa cuộn; hide_on_scroll (default true) ẩn header khi cuộn xuống. |
| trust-icons | PRD-12a (Footer group) | XONG-NỢ-KIỂM · merge dev @e98f0af · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "trust-icons") |
| fix-skip-link | FIX-09 (người dùng "ok" 2026-12-06) | axe `region` skip-link ngoài landmark (layout/theme.liquid:16), mọi trang | — | CHỜ: mở sau khi trust-icons merge dev, trước site-footer |
| site-footer | PRD-12b | section footer group + block Newsletter, Links, Text | — | CHƯA MỞ (sau trust-icons). Ảnh: FOOTER_01, FOOTER_02__SETTING, footer - links setting, footer - text setting |
| fix-hover | FIX-HOVER | sửa site-header (hover) | nhanh (1 task) | XONG @60f76d3 | — | — | — | — | mốc | mốc | 0 | — | 2026-12-01 | XONG, đã merge dev @60f76d3. |
| localization | PRD-06 | XONG-NỢ-KIỂM · merge dev @0ddf648 · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "localization") |
| countdown-timer | PRD-05c | XONG-NỢ-KIỂM · merge dev @395327a · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "countdown-timer") |
| menu-drawer-styles | PRD-05b | XONG-NỢ-KIỂM · đã ở dev (e7869b9 là tổ tiên dev) · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "menu-drawer-styles") |
| fix-02 | FIX-02 | XONG · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "fix-02") |
| fr-tokens | FR-TOKENS | XONG · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "fr-tokens") |
| fix-01 | FIX-01 | sửa P1 | nhanh | XONG | (gộp) | N/A | N/A | N/A | mốc | mốc | 0 | — (validate_theme ĐÃ TRẢ) | 2026-11-29 | XONG, đã merge dev. |

## Lộ trình trang chủ (người dùng "ok" 2026-11-29)
Nguồn: `Sources/` (PNG + slideshow-01.liquid), KHÔNG dùng Figma. Countdown timer → Announcement bar (không làm countdown).
Thứ tự (người dùng đổi 2026-12-03): PRD-01 → … → 07 ✔ (đã merge dev) → **PRD-09 search-drawer** → PRD-10 newsletter-popup → PRD-11 slideshow → PRD-08 product-card (làm cùng trang collection). Sau: mega menu, cross-sell. Lịch sử thứ tự: progress-history-2026-12-03.md.
Quyết định: announcement = section block; màu: 1 color_scheme/section, overlay dùng drawer/modal_color_scheme; cart drawer không lặp cart_*; JS cart/search nạp lười qua `overlay:open`; header section tên `site-header`; JS dự kiến ≈ 9,5 KB/16 KB (đã dùng 0,6 KB gzip).
Ghi cho PRD-07: thử `contain` với nội dung thật; cỡ chữ tiêu đề dialog so ảnh Cart.

## Nhật ký
- Chi tiết: docs/reports/progress-history-*.md (tra bằng Grep).

