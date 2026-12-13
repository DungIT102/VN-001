# Ứng viên refactor (cho đợt refactor toàn bộ theo yêu cầu người dùng 2026-12-12)

> Người dùng sẽ yêu cầu đợt này SAU KHI đã tự test thực tế và xác nhận mọi chỉnh sửa ổn. Lead không tự mở đợt. Lý do (người dùng): lúc đó lead nắm toàn bộ ngữ cảnh và yêu cầu nên tối ưu được tổng thể, thay vì sửa theo từng yêu cầu nhỏ lẻ → trong lúc làm từng block, chỉ sửa đúng phạm vi task, dồn tối ưu chéo nhiều block vào đây. Mỗi khi phát hiện ứng viên, thêm một dòng (nguồn, file:dòng, vấn đề, hướng xử lý gợi ý). Khi vào đợt: lead đọc lại toàn bộ code + logic, gom thành kế hoạch, trình bày Được/Mất (§0.1) trước khi làm.

| Ngày | Nguồn | Vị trí | Vấn đề | Hướng gợi ý |
|---|---|---|---|---|
| 2026-12-12 | codebase-mapper N56 / PRD-17r | `snippets/product-card.liquid:471–477` | Giá viết tay, trùng `snippets/product-price.liquid` mới | product-card dùng `product-price` |
| 2026-12-12 | PRD-15/16 FIX-15 | `snippets/product-card.liquid` | LiquidComplexity 124 > 120 (nợ P2) | tách phần swatch sang snippet |
| 2026-12-12 | PRD-17r T01 | `locales/en.default.json` | khóa `quick_view.*` trùng `products.product.*` | xóa ở T05 của 17r (đã có kế hoạch) |
| 2026-12-12 | codebase-mapper | `config/settings_schema.json` | `card_quick_add_icon`, `card_quick_view_icon` không ai đọc | xác nhận bỏ hoặc nối vào code |
| 2026-12-12 | code-reviewer PRD-17r T02 #3 | `snippets/product-form.liquid` `.product-form__submit/__buy` ↔ `snippets/button.liquid:121-142` | Kiểu nút Add/Buy lặp `.button` (~600 B) | dùng `snippets/button`/class `.button` (đổi markup + selector JS); cân nhắc ngay ở 17c |
| 2026-12-12 | code-reviewer PRD-17r T03 P2-4 | `assets/product-form.js:27-109` (`bindProductForm` 83 dòng), `assets/quick-view.js:88-134` (`open()` 47 dòng, lồng 4) | hàm dài/lồng sâu, giữ vì trần byte | tách hàm con khi có dư byte |
| 2026-12-12 | code-reviewer PRD-17r T03 P2-1 | `assets/quick-view.js:5` `import './product-form.js'` | URL không `?v=` (cache cũ sau deploy; trùng module với PDP) | 17b: `import(src)` với `data-product-form-src` (asset_url) |
| 2026-12-12 | codebase-mapper N58 | `tools/qa/js-size.cjs` | gắn nhãn "module" nhầm cho classic script có `import()` | sửa regex |
| 2026-12-12 | code-reviewer PRD-17r T05 P2 | `sections/quick-view.liquid:50` | dựng markup slide bằng `echo '<div …' \| append:` (chuỗi markup trong Liquid) | viết markup trực tiếp hoặc dùng `snippets/carousel` |
| 2026-12-12 | doc-writer PRD-17r C2 | `docs/quick-view-js.md` mục 2.3–2.6 | còn mô tả tên hàm bản một file (`changeVariant`, `submitForm`), chỉ có ghi chú đầu mục | viết lại mục theo product-form.js |
| 2026-12-12 | doc-writer FIX-17 C2 | `docs/carousel-liquid.md` mục 8 + "Câu hỏi mở" | còn ghi slideshow/announcement-bar "chưa có nơi gọi thật" (đã gọi từ PRD-03/PRD-11) | sửa mô tả nơi gọi |
| 2026-12-12 | perf-auditor/lead FIX-17 | `tools/qa/slideshow-cls.cjs` (JSON.parse fixture có chú thích), `tools/qa/quick-view-t04-cls.cjs` (selector cũ `.product-card__button--options`) | script QA hỏng | strip chú thích trước parse; selector `a[data-quick-view]` |
| 2026-12-12 | lead FIX perf (hướng A) | `assets/quick-view.js` render/installStyle | mở quick view long task ~165–196 ms @CPU×4 1440 (A/B docs/perf/prd17r-t06-ab.json); không chạm PDP, không chạm điểm Lighthouse | chẩn đoán trace + tối ưu ở đợt refactor |
| 2026-12-12 | perf-auditor FIX-18 chẩn đoán | `snippets/product-card.liquid` luật `:has()` (vd dòng 994–995) | mở/đóng dialog modal trên trang nhiều thẻ tính lại style ~680 phần tử (157–175 ms @CPU×4, docs/reports/fix-perf-add-cart-drawer.md); nguyên nhân chưa chứng minh | thí nghiệm cô lập luật trên bản sao, thay `:has()` bằng `data-*` (JS đã đặt data-swatch-selected) — cách 2 FIX-18 |
| 2026-12-13 | task-planner FIX-19 | `sections/cart-drawer.liquid:25` `data-live-updated`/`data-live-removed` | `\| t: count: … \| escape` trái CLAUDE §13 (escape kép; vô hại vì count là số) | bỏ `\| escape`, kiểm lại chuỗi đọc |
| 2026-12-13 | code-reviewer FIX-19 (P2, ghi nợ) | `assets/cart-drawer-update.js:164-166` | refresh() tới khi chain đang bận với change.js đang bay: chỉ apply HTML của change.js (có thể sinh trước POST add) → "Added… N" có thể N cũ (hiếm) | `if (reload \|\| !html \|\| stale) await load(ctrl)` — thêm 1 request hiếm, vài byte (lười) |
| 2026-12-13 | code-reviewer FIX-19 | `assets/cart-drawer.js:3` | chú thích còn ghi `attach(...) returns { refresh }` (nay `{ refresh, announce }`) | sửa chú thích |
| 2026-12-13 | code-reviewer FIX-19 | thuộc tính `data-*`/`aria-*` nhận chuỗi `t` (vd `cart-drawer.liquid:25`) | bản dịch merchant sửa có dấu `"` sẽ vỡ thuộc tính nếu không escape; CLAUDE §13 cấm escape kép → không nhất quán giữa các thuộc tính | thử thật `t` có escape chính chuỗi dịch không, rồi thống nhất một luật |
