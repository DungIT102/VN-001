# FIX-29: script in hai lần không báo lỗi

## Biên bản chốt
- 2026-12-17, người dùng: "Đồng ý, làm FIX-29 đi".
- Hiện trạng: `account-loader.js`, `site-header.js` (hằng) và `footer-accordion.js` (class) khai báo ở cấp cao nhất của script `defer` cổ điển. Trang có hai header hoặc hai footer in thẻ `<script>` hai lần → lần hai ném `SyntaxError: Identifier … has already been declared`. Đã thấy thật với `account-loader.js` trên `/?view=qa-header-layouts`.
- Cách làm: đưa khai báo vào trong khối `if (!customElements.get(…))`, như `header-nav.js`. Không đổi hành vi, không đổi thẻ `<script>`, không chuyển sang module.

## AC
| AC | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| F29-N1 | Chạy mỗi file hai lần trong cùng trang (hai thẻ script cổ điển) → 0 `pageerror`; `/?view=qa-header-layouts` → 0 `pageerror` chứa "already been declared". Bản cũ phải FAIL | `tools/qa/script-redeclare.cjs` | js-builder, lead |
| F29-N2 | Hành vi không đổi: `shopify-account.cjs`, `header-sticky-nohide.cjs`, `site-footer-accordion.cjs` PASS, hoặc trượt y hệt bản cũ | 3 script, Chromium | js-builder |
| F29-R1 | Chỉ đổi 3 file JS; `git diff -w` chỉ có chuyển chỗ khai báo; không còn `const`/`let`/`class` cấp cao nhất trong mọi script cổ điển mà section, block, snippet in ra; `theme check` không lỗi mới | đọc diff, script | code-reviewer |

## Kết quả 2026-12-17
- N1 ĐẠT: trước khi sửa FAIL đúng 3 file và trang thử (10 lỗi); sau khi sửa 13/13 script và trang thử sạch.
- N2 ĐẠT: shopify-account, header-sticky-nohide, site-footer-accordion, header-nav-behavior regress 10/10 (Chromium).
