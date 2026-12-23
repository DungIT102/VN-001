# FIX-38 fix-video-focus: hai lỗi trợ năng ở video

## 0. Biên bản chốt
- **2026-12-23, người dùng "Ok":** sửa 2 lỗi trợ năng ở video ngay, trước đợt refactor (F23 a, c của `docs/refactor-backlog.md`). Lead chọn cách sửa dưới đây; mỗi lỗi chỉ có một cách hợp lý.

## 1. Vấn đề
| Lỗi | Bằng chứng | WCAG |
|---|---|---|
| (a) Dưới 48em, Tab vào iframe video ở slide đang khuất; track không cuộn tới nên không thấy focus | a11y-auditor PRD-19a T07, `/products/qa-video` 375 | 2.4.7 |
| (c) `video_tag` sinh `<img>` dự phòng không có `alt` | `blocks/_product-videos.liquid:70` đã phải `replace` cho cùng filter; `_product-media.liquid:114` thì chưa | 1.1.1 |

## 2. Cách sửa
- **(a)** `assets/carousel-slider.js`: slide có `iframe` và không phải slide đang hiện thì mang `inert`; thành slide hiện thì gỡ. Chế độ tĩnh (`data-static-wide` từ 48em) và khi ngắt kết nối: gỡ hết. Chỉ slide có `iframe` để không đổi trải nghiệm của slide ảnh, link, video gốc.
  - Vì sao không cuộn theo focus: focus đi vào tài liệu khác nguồn, trang cha không nhận sự kiện tin cậy được ở mọi trình duyệt.
  - Được: bàn phím bỏ qua video khuất, vẫn tới được bằng nút trước/sau hoặc chấm. Mất: trình đọc màn hình cũng bỏ qua video khuất cho tới khi chuyển slide (giống ảnh khuất ở carousel thông thường).
- **(c)** `blocks/_product-media.liquid`: thêm `replace` như `_product-videos.liquid`.

## 3. Task (một nhánh `fix/fix-38-video-focus`, `Refs: FIX-38`)
File được sửa: `assets/carousel-slider.js`, `blocks/_product-media.liquid`, `tools/qa/fix38-video-focus.cjs` (mới). Fixture gitignored: `sections/qa-video-tag.liquid`.

| AC | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| A1 | `/products/qa-video` ở 375 (`isMobile`, `hasTouch`): Tab từ đầu gallery tới hết gallery, tiến và lùi. Mọi điểm dừng (kể cả `document.activeElement` là `IFRAME`) nằm trong khung `.carousel__track` ≥ 50% bề rộng, hoặc nằm ngoài track. Không tính: phần tử ngoài `.product-media` | `node qa/fix38-video-focus.cjs tab`: FAIL trên code cũ, FAIL=0 sau sửa | js-builder nộp cả hai, a11y-auditor chạy lại |
| A2 | Bấm Next tới slide video: slide hết `inert`, Tab vào được iframe; bấm Next lần nữa: `inert` trở lại. Vuốt tay (cuộn track) cho cùng kết quả | cùng script, ca `next`, `swipe` | a11y-auditor |
| A3 | Bản lưới `?view=qa-media-grid`: ở 1440 không slide nào `inert`; đổi 1440 → 375 → 1440 đúng ở mỗi cỡ | ca `grid` | a11y-auditor |
| A4 | HTML của `video_tag` trong block có `alt=""` ở mọi `<img>` dự phòng; axe `image-alt` 0 vi phạm trên `sections/qa-video-tag.liquid` (cùng filter, cùng tham số, video lấy từ metafield của `qa-action`) và có vi phạm khi bỏ `replace` | ca `alt` + axe | a11y-auditor |
| N1 | Slideshow trang chủ, announcement bar, quick view, dialog zoom không đổi: không slide nào `inert` | ca `others` trên `/`, `/products/qa-action` | a11y-auditor |
| P1 | CLS 0 khi đổi slide; không đọc layout thêm trong callback observer | đọc code + ca `next` đo layout-shift | code-reviewer |
| R1 | `shopify theme check --path .` 0 error, không thêm cảnh báo; chỉ sửa file trong danh sách; §0.5 không P1; giữ kiểu tên cũ của file (`CLAUDE.md` §5.1) | lệnh + diff | code-reviewer |

**LƯU Ý:** `show()` trả về sớm khi slide không đổi; trạng thái đầu phải đúng ngay khi kết nối, trước báo cáo đầu của observer. `go()` bỏ qua khi `isStatic`. Slide đang chứa focus không được thành `inert` trước khi focus rời đi hợp lệ (nút Next nằm ngoài slide nên bình thường không xảy ra; vuốt tay khi iframe đang giữ focus thì chấp nhận). Editor nạp lại section: `disconnectedCallback` gỡ `inert`.
**Rủi ro perf:** không (không thêm request, byte JS nhỏ). **Nợ dự kiến:** sản phẩm có video tải lên thật (store chưa có), NVDA/VoiceOver.

## 4. Lịch sử
- 2026-12-23: A1–A4, N1, X1 (vuốt thật, bấm phát) ĐẠT (a11y-auditor, Chromium); validate_theme sạch. P1 CLS 0 (ca `next`, `swipe`).
- Lead chấp nhận: vuốt đi khi focus đang ở iframe thì focus nằm ở slide khuất tới phím kế (không bẫy, Tab ra nút zoom); thu màn hình dưới 48em khi focus ở video của lưới thì mất vị trí focus. Cả hai hiếm, sửa phải thêm code.
- code-reviewer P2-1: ngắt cuộn giữa chừng làm slide video đang hiện kẹt `inert`. Lỗi do bản sửa sinh ra nên sửa ngay, thêm AC I1–I4 (ca `interrupt`).
- Lỗi trong iframe YouTube (axe aria-allowed-attr…) là của trình phát, ngoài tầm theme.
- 2026-12-23, vòng 1: ca `interrupt` FAIL=1 → FAIL=0 sau sửa (observer theo dõi lại khi khách giành quyền trong 1 s sau `go()`); `tab next swipe grid others quiet` FAIL=0, `carousel-glide` đạt; lead chạy lại 3 ca. Trạng thái: XONG. Nợ: Firefox, WebKit, sản phẩm có video tải lên thật; CHỜ NGƯỜI: iPhone, NVDA/VoiceOver, theme editor.
