# Kế hoạch: fix-swatch-url (FIX-20)

## Biên bản chốt
| Ngày | Quyết định | Lý do |
|---|---|---|
| 2026-12-15 | Người dùng "ok" phương án A: trong `snippets/product-card.liquid` chọn dấu nối `?` hoặc `&` tùy `product.url` đã có `?` chưa, khi ghép `variant=<id>` vào `swatch_url` (dòng 265). Giữ nguyên query sẵn có (`pr_prod_strat`…). | Sửa đúng tầng gây lỗi (markup), không thêm JS, giữ tham số theo dõi gợi ý của Shopify. Loại B (cắt query: mất tracking gợi ý), C (vá trong JS: sai tầng, HTML không JS vẫn sai). |
| 2026-12-15 | Nhánh tài liệu của FIX này tách dòng 15 bị dính trong `docs/plans/product-recommendations.md` (chỉ tách dòng, không đổi nội dung). | Mặc định người dùng "ok". |

## Bối cảnh lỗi
- Nguồn: functional-qa PRD-17d AC-T03-04-N3 (P2), `docs/refactor-backlog.md` dòng 34.
- `swatch_url = product.url | append: '?variant=' | append: swatch_variant_id`. Thẻ trong `sections/product-recommendations.liquid` nhận `product.url` có sẵn `?pr_prod_strat=…` → `…?pr_prod_strat=…?variant=123` → trang sản phẩm không chọn variant.
- Chỉ một chỗ ghép (Grep `?variant=` toàn theme). `assets/product-card.js:74` chỉ chép `data-swatch-url` vào href; `assets/quick-view.js:27` dùng `new URL()` (đọc đúng `&`).

## AC của block
- AC-F20-1 (N): trên thẻ gợi ý (product có section product-recommendations), mọi `data-swatch-url` chứa đúng một `?`, có `variant=<id>` và giữ tham số query sẵn có. Lệnh tái hiện FAIL trước sửa, PASS sau sửa (U2).
- AC-F20-2 (N, hồi quy): thẻ ở collection/home (url không query) vẫn ra `<product.url>?variant=<id>`, giống trước sửa.
- AC-F20-3 (N): trên thẻ gợi ý, đổi swatch rồi mở link tiêu đề → trang sản phẩm chọn đúng variant màu đó.
- AC-F20-4 (R/P): diff chỉ ở vùng gán `swatch_url` (dòng ~260–266) của `snippets/product-card.liquid`; `shopify theme check --path .` 0 error; LiquidComplexity của snippet không tăng quá 124 hiện có (vượt thì báo số, lead quyết); không đổi CSS/JS/schema/locale; số node DOM thẻ không đổi.

## Kiến trúc
- Đơn vị: snippet `product-card` (tầng markup). Không CSS, không JS, không setting.
- File: `snippets/product-card.liquid` (liquid-builder). Tài liệu C2: `docs/product-card-liquid.md` (nếu có mục swatch URL), `docs/plans/product-recommendations.md` (tách dòng 15).
- Module/trách nhiệm (§0.5): không thêm module; nợ LiquidComplexity 124 > 120 đã có trong refactor-backlog (tách swatch ra snippet), không làm trong FIX này.
- Ngân sách: JS 0 B; CSS 0 B; HTML thêm ≤ 0 byte ngoài ký tự `&`/`?`.
- Phạm vi ảnh hưởng: mọi nơi render `product-card` (collection, home, search, recommendations, quick view link).
- Đường: đầy đủ rút gọn (file dùng chung → không thỏa 12.2); một task t01; kiểm: code-reviewer + functional-qa.
