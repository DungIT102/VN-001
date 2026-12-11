# fix-card-buttons — kế hoạch task (FIX-14)
Nguồn: Biên bản `docs/plans/product-card-hover.md` dòng 2026-12-11 FIX-14 (người dùng "ok chốt theo mặc định"). Lập: lead (sửa CSS nhỏ, 1 task; theo mẫu FIX-13). Không spec mới.

## 0. Tóm tắt
Đường NHANH: không JS, không markup/schema/locale, 0 setting mới, không ảnh LCP, không dữ liệu động. Chạm 2 snippet dùng chung → hồi quy mọi nơi có thẻ (`docs/impact-map.md`).
**Rủi ro perf:** (a) LCP: không · (b) JS: không · (c) xê dịch: không (đổi chiều cao ô trong lưới absolute trên ảnh) · (d) file nạp mọi trang: `styles.css` ± vài chục byte → perf-auditor: không.

| Task | Agent | File | Nhánh |
|---|---|---|---|
| 01 | css-builder | `snippets/product-card-sizes.liquid`, `snippets/product-card.liquid` (chỉ `{% stylesheet %}` + `{% comment %}` ghi chú CSS) | `fix/fix-14-card-buttons-t01-style` |
| 02–07 | N/A: không markup/JS/chuỗi; a11y + fidelity kiểm trong T01 | | |

## 1. Task.01 — Nút nhẹ hơn, swatch chỉ viền khi chọn, size hết hàng mờ (css-builder)
- **Làm:** (1) `.product-card__size` min-height `var(--stf-size-32)`. (2) `.product-card__size` và `.product-card__icon`: `border-color: transparent` (giữ `--stf-border-thin` độ dày để forced-colors vẽ viền), thay `box-shadow` quầng trắng bằng `var(--stf-shadow-sm)`; focus-visible giữ quầng rộng + outline như cũ (có thể cộng thêm shadow-sm). Hover đảo màu giữ nguyên. (3) `.product-card__swatch` chưa chọn: bỏ viền `--stf-border-bold` màu on-media (viền trong suốt hoặc 0 — không làm swatch đổi kích thước), chỉ còn MỘT vòng mờ 1px (từ token có sẵn, ví dụ `color-mix` với `--stf-color-scrim`/`--stf-scheme-text`, độ mờ thấp); `:checked` giữ vòng rõ hiện có (scrim + on-media) và phải nhìn thấy trên cả nền thẻ lẫn ảnh. (4) `.product-card__size--sold-out`: chữ mờ ~40% (`color-mix(in srgb, var(--stf-scheme-text) 40%, var(--stf-scheme-bg))` hoặc tương đương bằng token), giữ `line-through`, `cursor: not-allowed`; không đổi khi hover (luật hover đã `:not(:disabled)`). (5) Cập nhật ghi chú trong `{% comment %}` (các dòng "Border = text color, halo = background color…", "White border + dark ring…", swatch).
- **LƯU Ý:** không sửa markup/JS; loading 3 chấm, focus-visible, forced-colors (thêm luật nếu viền trong suốt cần màu hệ thống), dòng lỗi `.product-card__status` giữ nguyên; không `!important`; không lặp base.css; không chú thích trong stylesheet.

| AC | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| AC-T01-N1 | Ô size cao 32px (±0,5) ở 1440 và 375; mép lưới vẫn thẳng icon quick view (≤1px, AC FIX-13 không hồi quy); không cuộn ngang 375 | rect trên `/collections/qa-test` thẻ `qa-ten-sizes` (script `tools/qa/pch-size-grid-fix13.cjs`) | design-fidelity-qa | số đo + ảnh |
| AC-T01-N2 | Ô size, icon quick view, "+" ở trạng thái nghỉ: computed border-color trong suốt (alpha 0), box-shadow = shadow-sm (không còn quầng trắng); hover vẫn đảo màu | computed style | design-fidelity-qa | số đo + ảnh |
| AC-T01-N3 | Swatch chưa chọn: không viền trắng đậm, vòng ≤ 1px độ mờ thấp; swatch đang chọn có vòng rõ; một swatch màu nhạt (trắng/kem/be nếu có trên `/collections/qa-test` hoặc `/collections/all`) vẫn thấy ranh giới trên nền thẻ | computed + ảnh phóng to | design-fidelity-qa | số đo + ảnh |
| AC-T01-N4 | Ô size hết hàng (M của qa-ten-sizes): màu chữ khác ô thường (≈40% trộn), còn `line-through`, `cursor: not-allowed`, hover không đổi màu | computed nghỉ + hover | design-fidelity-qa | số đo |
| AC-T01-A1 | axe 0 vi phạm (nghỉ, hover, Tab vào ô size và swatch) ở 1440 và 375; vòng swatch đang chọn tương phản ≥ 3:1 với nền kề (thẻ và ảnh); forced-colors 375: ô size và icon có viền thấy được (computed không trong suốt), ô hết hàng GrayText | axe + đo tương phản + forced-colors, `settle()` trước đo | a11y-auditor | JSON + ảnh |
| AC-T01-R1 | `theme check --path .` 0 error ở 2 file; `node tools/qa/stylesheet-comments.cjs` (chạy từ GỐC theme) 0 chú thích; chỉ 2 file đổi; không `!important`; chỉ token (CLAUDE §6) | lệnh + `git diff --stat` | css-builder tự chấm, code-reviewer | log |
| AC-T01-R2 | Không lặp luật tầng thấp; không phá loading/focus/forced-colors/status; ghi chú `{% comment %}` khớp code | đọc code | code-reviewer | file:dòng |
