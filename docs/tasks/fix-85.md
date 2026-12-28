# FIX-85: ghi `--stf-sh-height` sớm (cỡ S)

> Người dùng "đồng ý" phương án A 2026-12-28. Dữ liệu đo: `tools/qa/.state/perf-home-20261228/`, tóm tắt ở `docs/queue.md`.

**Vấn đề.** `assets/site-header.js:16-19` (script `defer`) ghi `--stf-sh-height` lên `<html>` sau khi cả trang đã dựng, nên trình duyệt tính lại style toàn trang. Chặn riêng lệnh này: TBT 107 → 2 ms, long task 276 → 113 ms (trang chủ 375, CPU×4, theme dev, chặn script Shopify, 6 lượt).

**Giải pháp.** Script ngắn ngay sau `</site-header>` trong `sections/site-header.liquid` ghi biến khi DOM còn nhỏ; `site-header.js` coi giá trị đó là giá trị đang có và chỉ ghi khi chiều cao thật sự khác.
**Được:** bớt một lần tính lại style cả trang, ở mọi trang. **Mất:** một script nội tuyến ngắn, một lần đọc layout sớm.

**File được sửa:** `sections/site-header.liquid`, `assets/site-header.js`.
**Nơi đọc biến (Grep 2026-12-28):** `collection-banner:131`, `contact-form:169`, `main-product:141`, `shop-the-image:352`, `site-header:562`, `article-comments:190`, `header-nav:209`, `menu-drawer:374`, `notify-form:112`.

| Mã | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| F85-N1 | Sau tải, đổi bề rộng, chữ 200 %: biến = `offsetHeight` của header (±0,5 px) ở 1440, 768, 375, 320 | script đo, trang tĩnh rồi cửa hàng | js-builder, lead |
| F85-N2 | Editor: thay `outerHTML` section rồi gắn lại: biến đúng, không còn listener cũ; gỡ header: biến bị xóa | script | js-builder |
| F85-N3 | Header sticky, ẩn khi cuộn, trong suốt, hai header trên một trang: hành vi như trước | `tools/qa/site-header-behavior.cjs`, `site-header-transparent.cjs` | lead, cửa hàng |
| F85-P1 | Lúc tải bình thường `site-header.js` KHÔNG ghi lại biến (đếm số lần `setProperty`: 1, từ script sớm) | đếm bằng bản bọc `setProperty` | js-builder |
| F85-P2 | Trang chủ 375, CPU×4, xen kẽ trước và sau, ≥ 6 lượt: TBT và long task giảm, không chồng khoảng | `tr.cjs` trong `.state/perf-home-20261228/` | lead |
| F85-P3 | CLS không tăng (375, 1440), kể cả khi font tải chậm | `site-header-cls.cjs` | lead |
| F85-A1 | Focus không bị header che (2.4.11), panel menu cuộn được ở cao 600; tắt JS: trang như trước | đo hộp | lead |
| F85-R1 | `theme check` 0 lỗi, `validate_theme` sạch, `naming.cjs` FAIL=0, 0 P0/P1 | lệnh, code-reviewer | code-reviewer |

## Lịch sử
- 2026-12-28 19:0x: lead viết AC; giao js-builder ở nháp `../VN-003-home10` (hai file giống bản chính).
- 2026-12-28 19:06: js-builder xong vòng 1 ở nháp: N1, N2, P1, P1b, A1 ĐẠT trên trang tĩnh (3 trình duyệt; ghi 1 lần, từ script sớm). `naming.cjs` FAIL=30 bằng bản chính: nợ có sẵn, lượt này không thêm. JS +23 byte gzip.
- 2026-12-28 19:08: code-reviewer RÀ NHỎ: 0 P0, 0 P1, 2 P2. P2-1 (script sớm ghi `0px` khi header ẩn, không chốt phần tử liền trước) là hồi quy: giao js-builder vòng 2 (luồng `sua-85`, AC G1–G4). P2-2 (chú thích `sections/shop-the-image.liquid:212` nói biến do `site-header.js` ghi): ghi nợ tài liệu, kèm dòng impact-map "biến có hai nơi ghi".
- 19:12: vòng 2 (chốt header ẩn, phần tử liền trước) G1–G4 ĐẠT; code-reviewer rà lại 0 P0/P1/P2; `validate_theme` VALID; theme check 0 lỗi.
- **P2** (`ab85.cjs`, trang chủ 375, CPU×4, chặn script Shopify, 8 lượt xen kẽ): TBT 86 [79..135] → 1,5 [0..31] ms; tính kiểu + bố cục 843 [813..957] → 755 [738..777] ms; CLS 0 → 0. Long task 246 [179..308] → 209 [156..290] ms: CHỒNG KHOẢNG, phần này của AC chưa chứng minh được.
- **Theme dev, bản mới** (`live85.cjs`, trang chủ, collection, product; 1440 và 375): N1 ĐẠT 3 trình duyệt; P3 ĐẠT Chromium với font trễ 1,2 s (lệch lớn nhất 0,0004); N3 ẩn khi cuộn ĐẠT 3 trình duyệt; A1 ngăn menu cao 600 ĐẠT 3 trình duyệt, focus không bị che ĐẠT Chromium và Firefox, tắt JS ĐẠT Chromium và WebKit.
- `site-header-behavior.cjs`, `site-header-transparent.cjs`: không ca nào kém bản cũ; các ca trượt sẵn vì cửa hàng tắt `hide_on_scroll`.
- CHƯA KIỂM: menu xổ 1440 (menu cửa hàng không có mục con); tắt JS trên Firefox (trình duyệt sập lúc mở); hai header và gắn lại section chỉ kiểm ở trang tĩnh.
- Đã chép sang thư mục chính (chưa commit) và tải lên theme review 193390805288 (khớp sau khi kéo về).
- **Lighthouse mobile trên theme review, 5 lượt 19:28–19:36: 83, 77, 52, 62, 74, trung vị 74** (đợt trước, 3 lượt: 85, 85, 91). A11y 100, CLS ≤ 0,001. FCP hai lượt lên 3,4 và 4,0 s, chỉ số tốc độ máy 1812–2094 so với 2104–2115 đợt trước, nên hai đợt không so được. Lượt sạch nhất (máy 2094): Perf 83, LCP 2,41 s, TBT 553 ms. **CHƯA chứng minh được điểm trang thật tăng**; cải thiện mới chỉ thấy ở phép đo đã chặn script Shopify. Phải đo lại xen kẽ cũ/mới khi máy rảnh. Lượt này cũng đã gồm ảnh dọc mới của slideshow và thanh thông báo mới.
- Nợ: commit; tài liệu `docs/site-header-js.md`, `site-header-liquid.md`, `impact-map.md` (hai nơi ghi biến), chú thích `sections/shop-the-image.liquid:212`.
