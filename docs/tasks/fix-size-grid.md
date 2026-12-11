# fix-size-grid — kế hoạch task (FIX-13)
Nguồn: Biên bản `docs/plans/product-card-hover.md` dòng 2026-12-11 FIX-13 (người dùng "ok"). Lập: lead (sửa CSS nhỏ, 1 task; theo mẫu FIX-12). Không spec mới.

## 0. Tóm tắt
Đường NHANH: không JS, không markup/schema/locale, 0 setting mới (dùng lại `card_content_alignment`), không ảnh LCP, không dữ liệu động. Chạm 2 snippet dùng chung (product-card, product-card-sizes) → kiểm hồi quy mọi nơi có thẻ (`docs/impact-map.md`).
**Rủi ro perf:** (a) ảnh LCP: không · (b) JS lúc tải: không · (c) xê dịch: không (lưới nằm absolute trên ảnh, chỉ hiện khi hover/focus) · (d) file nạp mọi trang: `styles.css` đổi vài chục byte → perf-auditor: không.

| Task | Agent | File | Nhánh |
|---|---|---|---|
| 01 | css-builder | `snippets/product-card-sizes.liquid`, `snippets/product-card.liquid` (chỉ `{% stylesheet %}` + `{% comment %}` ghi chú CSS) | `fix/fix-13-size-grid-t01-style` |
| 02–07 | N/A: không markup/JS/trạng thái mới/chuỗi; a11y + fidelity kiểm trong T01 | | |

## 1. Task.01 — Căn lưới size với icon, ô đều, cao 36px (css-builder)
- **Làm:** (1) `.product-card__icons:has(.product-card__sizes)`: lưới cách mép inline-start và inline-end đúng bằng inset của icon (`var(--stf-space-12)`), bỏ `margin-inline-end` bù trên `.product-card__icon` → mép phải lưới = mép phải icon quick view. (2) `.product-card__sizes-set`: 5 ô/hàng bằng nhau, ô không giãn (`flex: 0 0 calc((100% - gap*4)/5)` hoặc tương đương), hàng thiếu ô căn theo `justify-content: var(--stf-card-content-align, left)` (left|center). (3) `.product-card__size`: cao `var(--stf-size-36)` (min-height), `padding-inline: 0`. (4) Cập nhật ghi chú trong `{% comment %}` trên thẻ stylesheet (không chú thích trong stylesheet, CLAUDE §3).
- **LƯU Ý:** không sửa markup/JS; trạng thái loading (3 chấm), sold-out, focus, forced-colors giữ nguyên; không `!important`; không lặp luật base.css (mục "Lặp tầng thấp").

| AC | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| AC-T01-N1 | Mép phải lưới size trùng mép phải icon quick view (lệch ≤ 1px); mép trái lưới cách mép trái ảnh = khoảng cách mép phải icon tới mép phải ảnh (lệch ≤ 1px) | getBoundingClientRect trên `/collections/qa-test` thẻ `qa-ten-sizes`, hover, 1440 và 375 | design-fidelity-qa | số đo + ảnh |
| AC-T01-N2 | Mọi ô size cùng rộng (chênh ≤ 1px), kể cả hàng thiếu; content alignment = left → ô đầu hàng 2 thẳng ô đầu hàng 1 | như trên; thẻ 10 size (2 hàng đủ) và một thẻ có hàng thiếu nếu có trên trang (nếu không có: đọc code CSS) | design-fidelity-qa | số đo |
| AC-T01-N3 | Ô size cao 36px (±0,5) ở 1440 và 375; không cuộn ngang trang ở 375 | computed height + scrollWidth | design-fidelity-qa | số đo |
| AC-T01-A1 | axe 0 vi phạm (vị trí nghỉ + hover + Tab vào ô size) ở 1440 và 375; vùng chạm ô ≥ 24×24 | axe + rect, `settle()` trước đo | a11y-auditor | JSON axe + rect |
| AC-T01-R1 | `theme check --path .` 0 error mới; `node tools/qa/stylesheet-comments.cjs` 0 chú thích; chỉ 2 file trên đổi; không `!important`, không giá trị thô ngoài §6 | lệnh + `git diff --stat` | css-builder tự chấm, code-reviewer | log |
| AC-T01-R2 | Không lặp luật base.css/tầng thấp; không phá trạng thái loading/sold-out/forced-colors/hover (đọc diff) | đọc code | code-reviewer | file:dòng |
