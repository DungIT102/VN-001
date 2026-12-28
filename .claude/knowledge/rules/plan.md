# Luật chia task

> Tách nguyên văn khỏi `CLAUDE.md` 2026-12-26; số mục giữ nguyên. task-planner và theme-lead.

## 9. Task theo tầng
Mỗi yêu cầu chia thành task theo tầng bởi task-planner (`docs/tasks/<id>.md`); mọi agent làm đúng mục Task.NN được giao và bám LƯU Ý, DoD, "File được phép sửa" trong đó; 1 task = 1 PR; trần 0,5–1 ngày/task. Perf và a11y nằm TRONG từng task, không dồn cuối.
| Task | Tầng | Agent chính | Perf phải đạt ngay | A11y phải đạt ngay |
|---|---|---|---|---|
| 01 | Khung: schema + settings + markup rỗng | liquid-builder | không JS; ảnh có sẵn chỗ (width/height hoặc `aspect-ratio`) | element đúng ngữ nghĩa, thứ tự heading, landmark |
| 02 | Nội dung + style token (không JS) | liquid-builder (nội dung) + css-builder (style) | ảnh dưới màn hình đầu `loading="lazy"`, ảnh LCP không lazy; `sizes` đúng; không animate thuộc tính layout | tương phản đạt; `:focus-visible` rõ; `prefers-reduced-motion` |
| 03 | Hành vi (JS) | js-builder | JS `defer`/module; không đọc-ghi layout xen kẽ; gỡ listener khi element bị gỡ | thao tác bằng bàn phím; `aria-expanded`… cập nhật đúng |
| 04 | Trạng thái (loading, lỗi, hết hàng…) | js-builder + css-builder | không gây layout shift khi đổi trạng thái | thông báo qua `aria-live` khi cần |
| 05 | i18n | liquid-builder | — | không hard-code chuỗi, kể cả `aria-label` |
| 06 | Rà soát Performance | perf-auditor | Lighthouse, `shopify theme profile`, TBT và byte JS (ghi nhận) | — |
| 07 | Rà soát A11y | a11y-auditor | — | bàn phím + NVDA/VoiceOver (người kiểm) |

## 14. Ngân sách CSS
- Không có trần byte CSS từng file (người dùng 2026-12-28); đo trước và sau, ghi số, không đặt ngưỡng; cổng là Perf, LCP, CLS của trang. Đầy đủ: `.claude/knowledge/workflow.md` mục 14.
