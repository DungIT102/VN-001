# Kế hoạch: fix-skip-link (FIX-09)

## 0. Biên bản chốt
- **2026-12-06, người dùng: "ok, chốt A".**
- Vấn đề:
  - axe `region` (moderate) báo ở `a.skip-link` (`layout/theme.liquid:16`) trên mọi trang.
  - Nguyên nhân (a11y-auditor chẩn đoán 2026-12-06): Shopify chèn banner cookie `section#shopify-pc__banner` (từ `content_for_header`) làm con đầu của `<body>` lúc runtime.
  - Banner chứa link ngoài, nên skip-link mất miễn trừ `isSkipLink` của axe.
  - Không phải lỗi markup hay CSS của theme.
- **Phương án A:** bọc skip-link trong `<nav aria-label="{{ 'accessibility.skip_links_label' | t }}">`.
  - Đã thử trong DOM: hết `region`, thứ tự Tab không đổi.
  - Được: sửa 1 dòng và 1 khóa locale, không đổi CSS hay hành vi.
  - MẤT (chấp nhận): thêm 1 landmark `navigation` chỉ chứa skip-link.
- **Đã loại:**
  - B, dời vào `<header>` của site-header: sửa file khác, skip-link không còn là phần tử đầu, header ẩn khi cuộn.
  - C, ghi ngoại lệ: vi phạm mục tiêu axe 0.
  - `inert` banner: không hết lỗi.
  - Gỡ banner: không được, banner là của Shopify.
- **Đường:** nhanh, 1 task (`fix/FIX-09-skip-link-landmark-t01`).
  - Lead viết task ngắn thay task-planner vì việc chỉ có 1 dòng markup.
  - Tài liệu `docs/theme-liquid.md` do lead cập nhật cùng nhánh.

## 1. AC
| Mã | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-F9-N1 | `layout/theme.liquid`: `<a class="skip-link" href="#MainContent">` nằm trong `<nav aria-label>` với nhãn qua `t` (khóa `accessibility.skip_links_label`, en "Skip links" trong `locales/en.default.json`); vẫn là nội dung theme đầu tiên trong `<body>`; CSS `.skip-link` (`base.css:500-512`, `position: fixed`) không đổi. | code-reviewer |
| AC-F9-A1 | axe (wcag2a/aa/21aa/22aa + best-practice) trên `/`, `/cart`, `/search?q=a` × 375/1440, khi banner cookie đang hiện: 0 vi phạm toàn trang (đặc biệt `region`, `landmark-unique`, `landmark-no-duplicate-*`). | a11y-auditor |
| AC-F9-A2 | Bàn phím: Tab đi qua các phần tử banner Shopify rồi đến skip-link. Skip-link hiện khi focus (transform none, nằm trong viewport). Enter đưa focus tới `main#MainContent`. Giống trước khi sửa (Chromium; Firefox nếu kịp). | a11y-auditor |
| AC-F9-R1 | `theme check --path .` 0 error; `validate_theme` sạch; theme dev upload 200; diff chỉ ở `layout/theme.liquid` và `locales/en.default.json`. | code-reviewer |

Nợ kiểm cho phép (mốc template): storefront thật không qua theme dev; WebKit; NVDA/VO đọc landmark "Skip links".

## 2. File
| File | Việc | Chủ |
|---|---|---|
| `layout/theme.liquid` | bọc `<nav>` | liquid-builder |
| `locales/en.default.json` | khóa `accessibility.skip_links_label` | liquid-builder |
| `docs/theme-liquid.md`, `docs/impact-map.md` | ghi lý do (lead) | lead |
