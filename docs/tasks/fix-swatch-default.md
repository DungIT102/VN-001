# fix-swatch-default — kế hoạch task (FIX-15)
Nguồn: Biên bản `docs/plans/product-card-hover.md` dòng 2026-12-11 FIX-15 (người dùng "ok" phương án A). Lập: lead (sửa markup nhỏ, 1 task; theo mẫu FIX-13/14). Không spec mới.

## 0. Tóm tắt
Đường NHANH: không JS, không CSS, 0 setting, không ảnh LCP mới, không chuỗi mới. Chạm snippet dùng chung `snippets/product-card.liquid` → hồi quy mọi nơi có thẻ (`docs/impact-map.md`).
**Rủi ro perf:** (a) LCP: không · (b) JS: không · (c) xê dịch: không (chỉ thêm `checked`, viền trong suốt đã giữ chỗ) · (d) file nạp mọi trang: không (chỉ HTML thẻ +~8 B) → perf-auditor: không.

| Task | Agent | File | Nhánh |
|---|---|---|---|
| 01 | liquid-builder | `snippets/product-card.liquid` (markup vòng swatch + `{% comment %}` mô tả ở đầu file / dòng "none checked on load") | `fix/fix-15-swatch-default-t01-markup` |
| 02–07 | N/A: không CSS/JS/chuỗi; a11y + fidelity kiểm trong T01 | | |

## 1. Task.01 — Chọn sẵn swatch của màu đang hiển thị (liquid-builder)
- **Làm:** trong vòng render swatch, thêm thuộc tính `checked` cho đúng MỘT radio: màu = `product.selected_or_first_available_variant.options[swatch_index]`, CHỈ KHI ảnh đầu của thẻ (`card_images[0]`) khớp màu đó: (i) `selected_or_first_available_variant.featured_media.id == card_images[0].id`, hoặc (ii) chuỗi hay của ảnh đầu (`swatch_hay_list[0]`) chứa `-<color handle>-` (cùng luật khớp ảnh swatch hiện có). Màu không có swatch, bị ẩn sau "+n", hoặc không khớp ảnh → không radio nào checked (như cũ). Sửa ghi chú "none checked on load" (≈ dòng 212) cho khớp.
- **LƯU Ý:** không sửa CSS/JS (luật `:checked` FIX-14 đã có; JS chỉ nghe `change` nên chọn sẵn không đổi ảnh/lưới lúc tải). Không vòng lặp mới qua `product.variants` (dùng dữ liệu đã có). Không `{% style %}`/inline style mới. Clean code §0.5 (tên biến rõ, lồng ≤ 3 cấp).

| AC | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| AC-T01-N1 | Khi tải `/collections/qa-test` và `/collections/all` (1440): mọi thẻ có swatch mà ảnh đầu khớp màu biến thể đang chọn có ĐÚNG 1 radio `:checked` và ô đó có viền (computed border-color = on-media, không trong suốt); thẻ không khớp có 0 radio checked. Liệt kê từng thẻ: tên, màu checked, ảnh đầu (alt/tên file) | DOM + computed | design-fidelity-qa | bảng + ảnh |
| AC-T01-N2 | Chọn màu khác → viền chuyển sang màu mới, ảnh/lưới size đổi như trước (không hồi quy FIX-11/13/14); chọn lại màu ban đầu → viền quay lại, ảnh là ảnh của màu đó; lúc tải không có `data-swatch-selected` trên thẻ (ảnh gốc giữ nguyên, không ảnh swatch tải trước) | thao tác chuột 1440 + chạm 375, `settle()` | design-fidelity-qa | số đo + ảnh |
| AC-T01-A1 | axe 0 vi phạm (nghỉ, Tab vào nhóm swatch, phím mũi tên đổi màu) ở 1440 và 375; Tab vào nhóm dừng ở radio đã checked; trình đọc nhận "checked" (thuộc tính accessibility tree) | axe + Tab/Arrow + `page.accessibility`/aria snapshot | a11y-auditor | JSON + log |
| AC-T01-R1 | `shopify theme check --path .` 0 error ở file; theme dev upload thành công (trang 200); chỉ 1 file đổi; không vòng lặp mới qua `product.variants`; `node tools/qa/stylesheet-comments.cjs` (chạy từ GỐC theme) 0 | lệnh + `git diff --stat` | liquid-builder tự chấm, code-reviewer | log |
| AC-T01-R2 | Logic đúng Biên bản (chỉ 1 checked, có đối chiếu ảnh, ẩn sau "+n" thì không), không lặp logic khớp ảnh (dùng lại hay/needle), ghi chú `{% comment %}` khớp code, clean code §0.5 | đọc code | code-reviewer | file:dòng |
