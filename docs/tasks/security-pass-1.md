# security-pass-1: lượt rà bảo mật đầu tiên (chỉ đọc)

Người dùng đồng ý 2026-12-23. Chạy SAU khi G1 (PRD-20a) đã merge vào `dev`, TRƯỚC G2. Đây không phải đợt refactor: chưa sửa code nào trong lượt này.

**Điều kiện:** `security-engineer` có trong danh sách agent của phiên. Chưa có thì phiên chưa nạp file `.claude/agents/security-engineer.md`: mở lại Claude Code tại thư mục dự án.

## Lượt giao (chép nguyên vào prompt)
- **Agent:** security-engineer, CHẾ ĐỘ 1 (rà soát, chỉ đọc code, chỉ ghi `docs/security-audit.md`). Không dùng storefront, không ghi git.
- **Đọc trước:** `.claude/knowledge/security.md` (nhất là mục 8), `CLAUDE.md` §7.
- **Lô A, giỏ hàng:** `sections/main-cart.liquid`, `sections/cart-drawer.liquid`, `snippets/cart-line-item.liquid`, `snippets/cart-free-shipping.liquid`, `snippets/cart-summary.liquid`, `blocks/_cart-*.liquid`, `assets/cart-page.js`, `assets/cart-drawer.js`, `assets/cart-drawer-update.js`, `assets/product-card.js`.
- **Lô B, tìm kiếm:** Grep `search.terms`, `predictive_search` để lấy đủ file; `assets/search-drawer*.js`.
- **Lô C, mô tả sản phẩm:** `snippets/rich-text.liquid` và mọi nơi gọi nó; `blocks/_product-accordion.liquid`; `assets/main-product.js`, `assets/quick-view.js`, `assets/recently-viewed.js`, `assets/product-recommendations.js`.
- Mỗi lô một lượt giao nếu tổng quá ~120 KB.

| ID | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| SP1-N1 | Mọi nguồn dữ liệu ở mục 2 của `security.md` xuất hiện trong lô đều có một hàng: nguồn → filter → đích → kết luận | lead Grep `item.properties`, `cart.note`, `cart.attributes`, `search.terms`, `localStorage`, `dataset`, `DOMParser`, `import(` rồi đối chiếu với sổ | lead | `docs/security-audit.md` |
| SP1-N2 | Mỗi phát hiện có mã `SEC-nn`, `file:dòng`, kịch bản một câu, mức theo mục 6, độ chắc chắn, cách sửa | đọc sổ | lead | sổ |
| SP1-N3 | P0 và P1 kèm cách tái hiện để chạy ở chế độ 2; điều chưa thử không ghi là đã chứng minh | đọc sổ | lead | sổ |
| SP1-R1 | Không file nào ngoài `docs/security-audit.md` bị đổi | `git status --short` trước và sau | lead | hai bản status |

## Sau lượt này
Lead mở lại từng P0, P1 trong code, rồi: có P0 hoặc P1 thì giao chế độ 2 (thử trên store dev) và báo người dùng trước khi sửa; chỉ có P2 thì ghi `docs/refactor-backlog.md` và sang G2.
