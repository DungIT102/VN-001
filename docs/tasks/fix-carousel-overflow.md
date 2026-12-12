# fix-carousel-overflow — kế hoạch task (FIX-17)
Nguồn: `docs/plans/fix-carousel-overflow.md` (chốt 2026-12-12, phương án A); không spec Figma. Task-planner, 2026-12-12. Lead duyệt G2a 12-12.

## 0. Tóm tắt
**Đường: ĐẦY ĐỦ, gọn (1 task).** Theo 12.2: (1) không JS: thỏa · (2) không sửa file dùng chung: KHÔNG thỏa (carousel dùng bởi quick-view, slideshow, announcement-bar) · (3) 0 setting/trạng thái mới: thỏa · (4) không ảnh LCP: thỏa · (5) không dữ liệu động: thỏa. Trượt tiêu chí 2 → đầy đủ. Vẫn 1 task, 1 nhánh `fix/fix-17-carousel-overflow`, 1 lượt kiểm chứng.
Được/Mất: đầy đủ được hồi quy 3 nơi dùng chung, mất thêm một lượt storefront; nhanh bỏ hồi quy slideshow/bar nên không hợp (§0.1 mục 2).
**Task:** Task.02 (css-builder) duy nhất. Task.01/03/04/05: N/A (kế hoạch mục 2: không markup, JS, trạng thái, chuỗi mới). 06/07 cấp block: không lập.
**Rủi ro perf (quy tắc 4 AC):** (a) ảnh LCP: không, chỉ đổi luật điều khiển, không động ảnh · (b) JS lúc tải: không, 0 JS · (c) xê dịch: có thể (dải chấm xuống hàng ở hẹp, chiều cao điều khiển đổi) nhưng điều khiển `position: absolute` nên không đẩy bố cục; đo CLS bằng script có sẵn · (d) file nạp mọi trang: không, carousel chỉ vào bundle `styles.css` khi trang có carousel (+≤ 60 B). → perf-auditor cấp block: không (đọc byte: code-reviewer; CLS: design-fidelity-qa).
| Task | Áp dụng | Agent chính | File | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 02 | Style | css-builder | `snippets/carousel.liquid` | 1–2 giờ (ước tính ban đầu, chưa hiệu chỉnh) | không (dev @e1e0461 đã merge) | `fix/fix-17-carousel-overflow` |

## 1. AC của block → AC task chứng minh
| AC block | AC task | Nhóm |
|---|---|---|
| AC-B1 | AC-T02-N1, AC-T02-N2 | N |
| AC-B2 | AC-T02-N3 | N |
| AC-B3 | AC-T02-A1, AC-T02-A2 | A |
| AC-B4 | AC-T02-P1, AC-T02-P2 | P |
| AC-B5 | AC-T02-R1, AC-T02-R2 | R |

## 2. Thứ tự
Bước 0 (trước css-builder, không đổi file): design-fidelity-qa đo BASELINE trên dev @e1e0461 chưa sửa: rect `.carousel__controls`, `.carousel__button`, `.carousel__dot` ở 1440/375 cho 3 fixture; lưu `docs/reports/`. Dùng dev local, không theme A/B 192388989224 (tránh phụ thuộc theme ngoài). Sau đó Task.02, rồi lượt kiểm.

## 3. Chi tiết
### Task.02 — Style (css-builder), ≤ 0,25 ngày
- **Mục tiêu:** dải điều khiển hero không tràn khung ở 320 px khi nhiều ảnh, không đổi nơi đủ chỗ.
- **Đầu vào:** baseline bước 0; luật `snippets/carousel.liquid:216-225`.
- **Làm:** (1) thêm `max-inline-size: 100%`, `flex-wrap: wrap`, `justify-content: center` vào `.carousel--hero .carousel__controls`; (2) lý do ghi `{% comment %}` ngay trên `{% stylesheet %}`; (3) chạy theme check và `stylesheet-comments.cjs`.
- **KHÔNG làm:** sửa markup, JS, locale, `carousel--bar`, end/start; thêm `container-type`; ẩn chấm; sửa base.css.
- **File được phép sửa:** `snippets/carousel.liquid` (chỉ `{% stylesheet %}` và `{% comment %}` trên nó); `docs/plans/fix-carousel-overflow.md`, `docs/tasks/fix-carousel-overflow.md` (không có spec).
- **LƯU Ý:**
  1. Nguồn lỗi là `width: max-content` (dòng 223); `max-inline-size` thắng `width`, nhưng `flex-wrap` chỉ có tác dụng khi hộp bị chặn → đủ chỗ thì kết quả giống hệt (AC-B2). Nguồn: kế hoạch mục 0.
  2. Biến thể `controls-end/start` (cột dọc, dòng ~274-299) đè luật hero cùng độ đặc hiệu hoặc cao hơn: kiểm cột dọc 1440/375 không đổi, đừng thêm `wrap` làm cột dọc gãy. Nguồn: carousel.liquid:274.
  3. 0 chú thích trong `{% stylesheet %}`; không `!important`; chỉ token. Nguồn: CLAUDE.md §3, §6.
- **Bảng AC:**
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Quick view 320×640 sp `short-sequinned-strappy-dress` (8 ảnh) không cuộn ngang | `product-form-core-t05-longstr.cjs <outDir> "/collections/all?view=qa-quick-view&page=3" short-sequinned-strappy-dress` (từ `tools/`, cùng env README): `scrollWidth ≤ clientWidth` cho document, dialog, `.overlay-dialog__body` (đủ 3, chênh 0) | design-fidelity-qa | JSON đo (số 3 phần tử) | AC-B1 |
| AC-T02-N2 | N | Ở 320, mọi nút/chấm carousel trong khung: quick view và slideshow 6 slide | Playwright qua `preview.cjs`: `/?view=qa-slideshow-6` 320 và quick view 320: `rect.right ≤ rect khung .carousel.right` và `rect.left ≥ khung.left` cho `.carousel__button`, `.carousel__dot`; ngưỡng 0 vi phạm; `scrollWidth ≤ clientWidth` document | design-fidelity-qa | bảng rect | AC-B1 |
| AC-T02-N3 | N | Đủ chỗ thì không đổi: so baseline | Cùng script bước 0, 1440 và 375, quick view (ít ảnh), `/?view=qa-slideshow`, `/?view=qa-announcement-bar`: lệch rect controls/nút/chấm ≤ 1 px; bar bằng 0 px; cột dọc end/start (nếu fixture có) ≤ 1 px | design-fidelity-qa | bảng trước/sau | AC-B2 |
| AC-T02-A1 | A | axe 0 vi phạm mọi mức, vùng carousel, 320/375/1440 | `product-form-core-t07-a11y.cjs <outDir>` (trạng thái nghỉ, dialog) + axe giới hạn `.carousel` trên `/?view=qa-slideshow-6`; `await settle()` trước axe (§13); 0 vi phạm kể cả minor (WCAG 1.4.10) | a11y-auditor | JSON axe | AC-B3 |
| AC-T02-A2 | A | Vùng chạm nút ≥ 24×24, chấm 24×24; thứ tự Tab không đổi | Đo `getBoundingClientRect` ở 320/375/1440 cả khi chấm xuống hàng: ≥ 24×24 (2.5.8); Tab thật qua `.carousel__*` so baseline: cùng thứ tự | a11y-auditor | bảng kích thước + thứ tự Tab | AC-B3 |
| AC-T02-P1 | P | CSS tăng ≤ 60 B min; 0 JS, 0 DOM mới | code-reviewer: `git diff dev` chỉ `snippets/carousel.liquid` trong `{% stylesheet %}`; đếm byte khai báo thêm (3 khai báo ≈ 60 B) | code-reviewer | diff + số byte | AC-B4 |
| AC-T02-P2 | P | CLS 0 khi tải trang có carousel | `slideshow-cls.cjs` (chặn font) trên `/?view=qa-slideshow-6` 1440/375 và quick view mở bằng `quick-view-t04-cls.cjs`; CLS tách hadRecentInput = 0 | design-fidelity-qa | JSON CLS | AC-B4 |
| AC-T02-R1 | R | Code sạch + 0 lặp tầng thấp + 0 chú thích | Bảng "Luật §0.5 → kết quả" (luật 1–5 không P1); bảng khai báo mới so base.css mục Reset/Kiểu chữ: lặp = 0; `node tools/qa/stylesheet-comments.cjs` từ GỐC theme: 0 chú thích, files > 0 | code-reviewer | bảng + log lệnh | AC-B5, DoD |
| AC-T02-R2 | R | Chỉ sửa file cho phép; theme check sạch | `git diff --name-only dev` ⊆ danh sách; `shopify theme check --path .` 0 error | code-reviewer | log | AC-B5 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt (CLAUDE.md mục 9), cổng của lead qua.
- **DoD tầng:** CLAUDE.md mục 9 (Task.02); số riêng: CSS +≤ 60 B (trần ước tính, chốt sau lần đo đầu).
- **Lượt kiểm chứng:** code-reviewer (đọc, song song) · design-fidelity-qa lượt 1: N1, N2 · lượt 2: N3, P2 · rồi a11y-auditor: A1, A2 (mỗi lúc một agent dùng storefront; ≤ 2 AC/lượt, trần ~22 lượt gọi).
- **Đầu ra bàn giao:** luật `.carousel--hero .carousel__controls` mới; class/`data-*` không đổi; doc-writer cập nhật `docs/carousel-liquid.md` và dòng carousel `docs/impact-map.md`.

## 4. Rủi ro
- 2 hàng điều khiển che thêm đáy ảnh (đã chấp nhận ở Biên bản). Slideshow 6 slide có thể không tràn ở 320; lỗi chắc chắn chỉ ở quick view 8 ảnh.

## 5. Câu hỏi mở
1. Fixture slideshow/announcement-bar/quick-view đã có trong `templates/` (đã Grep thấy). Fixture có cột dọc end/start cho N3 chưa rõ. Ai: lead. Mặc định: sửa tạm setting vị trí trong fixture, tự trả lại.
   → Lead trả lời 12-12: KHÔNG sửa fixture. `sections/slideshow.liquid` mặc định `controls_position: "end"` và fixture `index.qa-slideshow*.json` không khai setting này → `/?view=qa-slideshow-6` ở 1440 chính là cột dọc (end, ≥ 48em); ở 375 là hàng ngang. Quick view (`controls_position: 'bottom'`) phủ hàng ngang ở 1440. Cột dọc có `height: max-content` nên `flex-wrap` không gãy cột, nhưng vẫn đo N3 1440 trên qa-slideshow-6.
