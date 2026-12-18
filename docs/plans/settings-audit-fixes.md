# Kế hoạch: settings-audit-fixes (FIX-33) — sửa setting trượt ở FIX-32

## 0. Biên bản chốt
- 2026-12-18 · người dùng "ok" theo mọi mặc định lead đề xuất sau FIX-32 (`docs/reports/settings-audit.md`):
  1. F1 `listing_column_gap = none` phải có viền ngăn thẻ (theme-settings.csv dòng 127 "If set to none, a border will be added"). Lưới đọc `--stf-product-grid-border-width` (đã có, css-variables:340).
  2. F5 `type_menu_weight`, `type_menu_letter_spacing` áp vào menu drawer (`snippets/menu-drawer.liquid`). KHÔNG sửa `sections/site-header.liquid`, `snippets/header-nav.liquid` (người dùng đang có thay đổi chưa commit; phần menu desktop làm cùng PRD-04c header-layouts — ghi nợ).
  3. F5b Tách `.main-collection__count` và nhãn lọc (`sections/main-collection.liquid:325-326, 370-371`) khỏi biến menu: chúng không đổi theo setting menu nữa; ở giá trị MẶC ĐỊNH hiện tại (type_menu_uppercase = true, ls 0) giao diện giữ nguyên.
  4. F2 `page_width`: phương án B — sửa `info` của setting cho đúng phạm vi đang áp (trang sản phẩm, danh sách collection, thanh thông báo). Khung chung toàn trang (phương án A) là block riêng sau, có kế hoạch.
  5. F3 theme_style 4: lead đối chiếu `token-map.csv` — preset 4 khác preset 1 ở font family (Schibsted Grotesk), không ở fw/ls; setting theme_style chỉ điều khiển fw/ls → không phải lỗi, đóng.
  6. F4 giữ khoảng 11–20 và line-height 0,8 (đúng bảng thiết kế).
  7. Sản phẩm thử `qa-price-range-rating` (tag qa-test; giá S/M/L khác nhau; metafield reviews.rating 4.5/5, rating_count 12) thêm vào `tools/qa/qa-products.mjs`; người dùng chạy `create`; XÓA cùng lô qa-test trước dev→staging. Dùng để kiểm `card_show_price_range`, `card_show_rating`.
- 2026-12-18 · người dùng "có": agent thêm đúng 1 dòng `info` cho `page_width` vào `config/settings_schema.json` (chỉ FIX-33). Câu hỏi mở 2–5 của task theo mặc định: main-list-collections không viền; viền chỉ giữa thẻ (A); count/nhãn lọc cố định bằng S0; product-recommendations có viền nếu là grid.
- 2026-12-18 · người dùng "ok" phương án B (đo lần đầu +2276 B, vượt trần 200 B): menu drawer gắn class modifier bằng Liquid CHỈ khi `type_menu_weight` khác inherit / `type_menu_letter_spacing` khác 0; CSS drawer chỉ 1–2 luật đọc `var(--stf-fw-menu)`/`var(--stf-ls-menu)` dưới class đó, bỏ các danh sách fallback theo preset. Viền lưới giữ ở 2 file (lặp, P2) + đề xuất khối dùng chung vào docs/foundation-requests.md. Trần CSS t01-02 nâng lên ~1,2 KB. Count/nhãn lọc giữ uppercase cố định (store đang bật type_menu_uppercase).
- 2026-12-18 · người dùng "ok": sửa gốc lỗi CLS có sẵn — `snippets/css-variables.liquid:177` `grid_gap` none '0' → '0px' (calc() trộn 0 trần với độ dài là không hợp lệ → placeholder recommendations mất chiều cao, CLS 0,25–0,83 ở gap none).
- Đổi setting để kiểm: theme UNPUBLISHED #193039761704 qua `tools/qa/settings-audit-push.cjs` (quyền FIX-32, mở rộng cho FIX-33 theo cùng mặc định).

## 1. AC của block
- AC-1 `listing_column_gap = none`: mọi thẻ trong lưới sản phẩm (`/collections/all`, product-recommendations nếu dùng cùng gap) có đường ngăn 1 đường kẻ giữa các thẻ, không viền đôi ở chỗ hai thẻ gặp nhau, không viền thừa ở mép ngoài trừ khi thiết kế cần; các giá trị gap khác: 0 viền (như hiện tại). 375 và 1440.
- AC-2 Menu drawer: font-weight và letter-spacing của link/summary đổi theo `type_menu_weight` (khác `inherit`) và `type_menu_letter_spacing`; ở mặc định (inherit, 0) computed như trước sửa.
- AC-3 `.main-collection__count` và nhãn lọc: computed text-transform/letter-spacing ở mặc định giống trước sửa; đổi `type_menu_uppercase`/`type_menu_letter_spacing` không làm chúng đổi.
- AC-4 `info` của `page_width` nêu đúng phạm vi áp; khóa locale schema có giá trị; `theme check` sạch.
- AC-5 `card_show_price_range` và `card_show_rating` đo được trên `qa-price-range-rating`: bật → có "From …" và sao rating có tên truy cập; tắt → không có.
- AC-6 (phi chức năng) axe 0 vi phạm theo theme ở các trang đo; byte CSS tăng ≤ 200 B (trần ước tính, chốt sau lần đo đầu); không thêm JS; viền lưới không gây CLS (bật/tắt chỉ đổi khi đổi setting).

## 2. File
| File | Chủ | Việc |
|---|---|---|
| sections/main-collection.liquid | css-builder | đọc biến viền trên lưới; bỏ biến menu khỏi count/nhãn lọc (giữ mặc định) |
| sections/product-recommendations.liquid, sections/main-list-collections.liquid | css-builder | chỉ nếu lưới sản phẩm ở đó cùng dùng `--stf-product-grid-gap` (task-planner xác định) |
| snippets/menu-drawer.liquid | css-builder | đọc `--stf-fw-menu`, `--stf-ls-menu` |
| locales/en.default.schema.json | liquid-builder | sửa info page_width |
| tools/qa/qa-products.mjs | lead (đã thêm) | sản phẩm thử |

CSS tầng 4/3 (luật trong `{% stylesheet %}` của file sở hữu), không chú thích trong stylesheet. Không đổi `base.css`, `css-variables.liquid`.
