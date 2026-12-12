# Kế hoạch: fix-carousel-overflow (FIX-17)

## 0. Biên bản chốt
- 2026-12-12, người dùng "chốt" phương án A. Nguồn lỗi: PRD-17r AC-T05-A1 / AC-T07-A1 (a11y-auditor): dialog quick view ở 320 CSS px cuộn ngang 7 px; `.carousel__controls` right 296 > khung 289, `.carousel__next` bị cắt (WCAG 1.4.10). Nguyên nhân: `.carousel--hero .carousel__controls { width: max-content }` (`snippets/carousel.liquid:216`) → 2 nút 36 px + n chấm 24 px + gap; 8 ảnh = 280 px > 273 px. Lỗi có từ PRD-02/PRD-14.
- A (chọn): `.carousel--hero .carousel__controls` thêm `max-inline-size: 100%` + `flex-wrap: wrap` (+ căn giữa) → chỉ khi thiếu chỗ dải chấm xuống hàng riêng. Được: CSS thuần, 0 mất chức năng, vùng chạm giữ ≥ 24; đủ chỗ thì không đổi. Mất: rất hẹp + nhiều ảnh thì điều khiển 2 hàng, che thêm đáy ảnh.
- B (loại): ẩn dải chấm bằng container query — mất nhảy tới ảnh, thêm `container-type` rủi ro bố cục nơi khác.
- Loại: bộ đếm "3 / 8" (cần JS).
- 2026-12-12 (sau G5), người dùng "ok" 2 mặc định: (1) 320 px giữ bố cục hiện tại (nút Next xuống hàng riêng khi rất hẹp + nhiều ảnh), không tinh chỉnh thêm; (2) trần CSS `snippets/carousel.liquid` nâng 3.482 → 3.550 B (thực tế ~3.494 B sau FIX-17, +59 B; trong mức ≤ 20% CLAUDE §14).

## 1. AC của block
- AC-B1 (a11y, 1.4.10) Quick view 320×640 (sp 8 ảnh `short-sequinned-strappy-dress`) và slideshow trang chủ 320 (fixture nhiều slide nếu có): `scrollWidth ≤ clientWidth` cho document, dialog, `.overlay-dialog__body`; mọi nút carousel nằm trọn trong khung (rect.right ≤ khung).
- AC-B2 (hồi quy) Ở 1440 và 375, ít slide (đủ chỗ): vị trí/kích thước `.carousel__controls`, nút, chấm của quick view và slideshow lệch ≤ 1 px so với trước sửa (dev @e1e0461); announcement bar (`carousel--bar`) không đổi.
- AC-B3 (a11y) axe 0 vi phạm mọi mức trên vùng carousel ở 320/375/1440; vùng chạm nút ≥ 24×24 (2.5.8), chấm 24×24; thứ tự Tab không đổi.
- AC-B4 (perf) CSS: tăng ≤ 60 B min trên bundle; 0 JS; CLS 0 khi tải trang có carousel.
- AC-B5 (R) Chỉ sửa `snippets/carousel.liquid` trong `{% stylesheet %}` (0 chú thích trong stylesheet; lý do ghi `{% comment %}` trên thẻ); không lặp base.css; theme check 0 error.

## 2. Đơn vị kiến trúc
Snippet `snippets/carousel.liquid` (tầng 3, dùng chung: quick-view, slideshow, announcement-bar). Không markup, không JS, không setting mới (§0.2: không cần).

## 3. File + chủ sở hữu
| File | Việc | Agent |
|---|---|---|
| snippets/carousel.liquid | luật `.carousel--hero .carousel__controls` | css-builder |
Tài liệu C2: `docs/carousel-liquid.md`, `docs/impact-map.md` (doc-writer).

## 4. Nhà của quy tắc CSS
Tầng 3 (`{% stylesheet %}` của carousel). Không tầng 5.

## 5. Ngân sách
CSS +≤ 60 B min; JS 0; DOM 0.

## 6. Phạm vi ảnh hưởng
quick-view (dialog), slideshow (home), announcement-bar (biến thể bar — không bị luật hero chạm). Đối chiếu `docs/impact-map.md` dòng carousel.

## 6b. Module và trách nhiệm
Một luật trong snippet sở hữu markup carousel (§0.5 luật 1, 2). Không file mới.
