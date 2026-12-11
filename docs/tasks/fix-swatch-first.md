# fix-swatch-first — kế hoạch task (FIX-16, thay logic FIX-15)
Nguồn: Biên bản `docs/plans/product-card-hover.md` dòng 2026-12-12 FIX-16 (người dùng "ok" cách 1). Lập: lead (sửa markup nhỏ, 1 task). Không spec mới.

## 0. Tóm tắt
Đường NHANH: không JS, không CSS, 0 setting, không ảnh LCP, không chuỗi mới. Chạm snippet dùng chung `snippets/product-card.liquid` → hồi quy mọi nơi có thẻ (`docs/impact-map.md`).
**Rủi ro perf:** (a) LCP: không · (b) JS: không · (c) xê dịch: không · (d) file nạp mọi trang: không (bớt Liquid) → perf-auditor: không.

| Task | Agent | File | Nhánh |
|---|---|---|---|
| 01 | liquid-builder | `snippets/product-card.liquid` (khối FIX-15 ≈ dòng 252–264, `<input>` swatch ≈ 315, `{% comment %}` ≈ 212) | `fix/fix-16-swatch-first-t01-markup` |
| 02–07 | N/A: không CSS/JS/chuỗi | | |

## 1. Task.01 — Luôn chọn sẵn màu biến thể mặc định khi có ≥ 2 màu (liquid-builder)
- **Làm:** bỏ khối `{% liquid %}` đối chiếu ảnh của FIX-15 (`swatch_first_image`, `swatch_default_needle`, `featured_image`, sentinel). Thay bằng: handle màu = `product.selected_or_first_available_variant.options[swatch_index] | handleize`; chỉ dùng khi nhóm swatch có ≥ 2 màu có swatch (đếm theo `swatch_option.values` có `swatch != blank`, hoặc `swatch_option.values.size` nếu tương đương; chọn cách rẻ, không vòng lặp mới qua `product.variants`). Radio có `color_handle` trùng → `checked`. 1 màu → không checked. Màu mặc định ẩn sau "+n" → tự nhiên không checked (không render). Sửa ghi chú `{% comment %}` ≈ 212 và ghi chú khối.
- **LƯU Ý:** không sửa CSS/JS. KHÔNG dùng `sed -i`/`perl -i` (hook chặn) — chỉ Edit. Handle rỗng không được khớp `color_handle` rỗng (dòng ≈ 284 có `color_handle == blank`). Clean code §0.5.

| AC | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| AC-T01-N1 | Khi tải `/collections/all` và `/collections/qa-test` (1440): mọi thẻ có ≥ 2 ô màu có ĐÚNG 1 radio `:checked` = màu biến thể mặc định (đối chiếu `/products/<h>.js`: biến thể đầu còn hàng, hoặc biến thể đầu nếu hết hàng toàn bộ), ô đó có viền on-media; thẻ chỉ 1 ô màu có 0 checked | DOM + computed + `tools/qa/pch-swatch-default-fix15*.cjs` | design-fidelity-qa | bảng thẻ + ảnh |
| AC-T01-N2 | Màu checked khớp lưới size đang hiện (size hết hàng trong lưới đúng của màu checked); đổi màu/quay lại như FIX-15 N2 (1440 chuột, 375 chạm); lúc tải không `data-swatch-selected` | thao tác + `settle()` | design-fidelity-qa | số đo + ảnh |
| AC-T01-A1 | axe 0 (nghỉ, Tab, mũi tên) 1440 + 375; Tab dừng radio checked; thẻ 1 màu Tab vào radio đầu | `tools/qa/pch-swatch-default-a11y-fix15.cjs` | a11y-auditor | JSON |
| AC-T01-R1 | `shopify theme check --path .` 0 error, LiquidComplexity product-card ≤ 120 (tổng warning 6); theme dev 200 `/collections/qa-test`; chỉ 1 file theme đổi; stylesheet-comments (từ gốc) 0; không còn biến FIX-15 thừa | lệnh + `git diff --stat` | liquid-builder tự chấm, code-reviewer | log |
| AC-T01-R2 | Logic đúng Biên bản FIX-16; không lặp; ghi chú khớp code; §0.5 | đọc code | code-reviewer | file:dòng |
