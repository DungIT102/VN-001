# Luật JavaScript

> Tách nguyên văn khỏi `CLAUDE.md` 2026-12-26; số mục giữ nguyên. Ai viết hay rà JS. Hiệu ứng: xem thêm `css.md` mục 6.

## 7. JavaScript
- **Section hoặc thành phần CÓ JS: viết bằng autonomous custom element, light DOM** (người dùng yêu cầu 2026-12-25), để vòng đời khớp theme editor. Section không có JS giữ HTML thuần, không bọc. Quy tắc, lý do, khung mẫu, AC: `.claude/knowledge/custom-elements.md`.
- JS: ưu tiên HTML/CSS (`<details>`, `<dialog>` + `showModal()`, popover, scroll-snap). Nếu cần JS: custom element trong `assets/`, nạp bằng `<script src defer>` hoặc `type="module"`, dọn trong `disconnectedCallback` bằng `AbortController`, chịu được editor nạp lại section và nhiều instance. Không jQuery.
- `{% javascript %}` mặc định KHÔNG dùng (nạp mọi trang, chạy một lần, không chạy lại khi editor/Section Rendering API thay markup). Ngoại lệ: thành phần toàn cục hoặc đoạn rất ngắn.
