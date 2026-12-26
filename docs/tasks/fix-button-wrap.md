# FIX-64: nhãn nút tự xuống dòng ở `button.liquid`, bỏ các bản vá

Cỡ S, AC do lead viết (người dùng duyệt 2026-12-25). Phần form mua hàng đã làm ở FIX-64a (`fix-product-form-zoom.md`).

**Vấn đề:** `.button` cao cố định (`height: var(--stf-bh)`) và nhãn `nowrap` + `ellipsis`, nên nhãn dài hoặc chữ 200 % bị cắt (WCAG 1.4.4). Bốn nơi đã vá riêng bằng `--stf-sn-button-label-wrap: normal` kèm `height: auto`, `min-height`, `padding`.

**Cách làm:** đưa hành vi vào gốc: `min-height: var(--stf-bh)` thay `height`, đệm trên dưới nhỏ, nhãn `white-space: normal`, từ dài được ngắt. Nút chỉ có icon giữ vuông. Bỏ biến `--stf-sn-button-label-wrap` cùng phần vá đã thừa; phần vá có lý do riêng (tối thiểu 44 px, đệm theo %) thì giữ.

| Lựa chọn | Được | Mất |
|---|---|---|
| Sửa ở gốc (chọn) | Mọi nút đúng, kể cả nút merchant thêm; bớt 4 bản vá | Nhãn dài làm nút cao hơn thay vì "…"; phải đo lại mọi nơi có nút |
| Vá từng nơi | Ít hồi quy | Nơi mới lại hỏng; CSS tăng |

**File được sửa:** `snippets/button.liquid`, `blocks/_gallery-image.liquid`, `sections/contact-form.liquid`, `snippets/product-model-ar.liquid`, `snippets/product-set.liquid`; ghi chú ở `snippets/product-form.liquid:163`; nơi gọi khác chỉ khi AC B1 bắt buộc.

## AC
| Mã | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| B1 (R) | Chữ 100 %: nút có nhãn vừa một dòng giữ nguyên bề rộng, chiều cao (± 0,5 px) ở mọi trang của script, 320, 375, 768, 1440 | `node tools/qa/button-wrap.cjs diff before after` | lead |
| B2 (A) | Chữ 100 % và 200 %: 0 nút bị cắt chữ; nút không lọt ra ngoài màn hình nhiều hơn trước | `button-wrap.cjs cut after`, so với `cut before` | lead |
| B3 (A) | Nút chỉ có icon vẫn vuông; focus thấy rõ; `forced-colors` còn viền | đo, ảnh | lead |
| B4 (N) | Nhãn dài 60 ký tự, từ dài 40 ký tự không dấu cách: xuống dòng, không tràn, ở 320 | trang tĩnh, trang thật | css-builder, lead |
| P (P) | CSS toàn theme không tăng (bớt bản vá bù phần thêm) | `minify-stylesheet.cjs` từng file, cộng lại | css-builder |
| R1 | theme check 0; `stylesheet-comments` 0; naming không thêm FAIL; Grep `button-label-wrap` ngoài `docs/`, `tools/` ra 0 | lệnh | code-reviewer |
| B5 (R) | "Equal button widths" bật: 2 và 3 nút nhãn ngắn vẫn chung một hàng, bằng nhau ở 320 và 375, chữ 100 %; đúng cho cả bốn mức gap; nhãn ngắn (Shop, New, Sale) đúng 1 dòng ở chữ 100 %; 5 nút được xuống hàng, không tràn; chữ 200 % không cắt, không tràn | trang tĩnh, rồi trang thật có fixture | css-builder, lead |

## Lịch sử
- 2026-12-26 15:44: lead lập. Mốc trước khi sửa: `tools/qa/.state/button-wrap/before.json` (đã có FIX-67), KHÔNG chụp đè.
- 2026-12-26 16:12: code-reviewer vòng 1: 1 P1 (`header-button.liquid:47`, basis 100 px làm 3 nút rớt 2 + 1 ở 375; script không thấy vì không template nào bật `equal_width`). Lead thêm AC B5, chọn basis `--stf-size-80`. Mất: ở 320 chỗ cho chữ chỉ còn khoảng 22 px, từ dài bị ngắt giữa từ (trước đây bị cắt bằng dấu ba chấm). P2 sửa cùng lượt: chú thích basis, bỏ `:has` ở countdown. P2 có từ trước, ngoài phạm vi: `newsletter-form.liquid:116` nhãn nút inline không xuống dòng; slide cao hơn khung (đo ở lượt trang thật).
- 2026-12-26 16:12: đo `after` (Chromium, 12 trang, 4 bề rộng, bản CHƯA sửa P1). B1: 318 nút, 0 nút đổi kích thước; 12 dòng "không thấy" đều có nút cùng khóa, cùng kích thước ở dialog khác của cùng trang (nội dung dialog nạp muộn). B2: cắt hoặc lọt ra ngoài 8 → 0. P: 19.153 → 18.791 B (−362). Sau khi chép bản sửa: đo lại countdown và fixture bật `equal_width`.
- 2026-12-26 16:18: css-builder vòng 1: basis 80 còn rớt hàng ở gap `lg` (3 × 80 + 2 × 20 = 280 hơn 272), và nhãn ngắn vỡ giữa từ vì đệm 2 × 28. AC B5 cũ của lead sót hai ca này, đã siết. Lead chốt: basis `--stf-size-64` và `padding-inline: --stf-space-8` trong `.header-buttons.header-buttons--auto-width > *` (độ đặc hiệu 0,2,0, thắng `.button` không theo thứ tự bundle). Mất: 4 nút ở 375 chung một hàng nên hẹp hơn, như trước FIX-64; thêm vài chục byte.
- 2026-12-26 16:20: bản sửa đã chép vào; theme check 300 file 0 lỗi, comments 0. `tools/qa/equal-buttons.cjs` (Chromium, `?view=qa-equal-buttons`, isMobile ở 320 và 375): B5 ĐẠT (3 nút chung hàng: 66,7 ở gap md, 64,0 ở gap lg, nhãn 1 dòng), nút icon 40 × 40, nhãn 60 ký tự không cắt trong nút; countdown link ít nhất 19 px kèm vùng chạm `::before`, `.button` giữ 40 và 44. Lần đo đầu FAIL vì lead quên isMobile (thanh cuộn 15 px).
- Slide cắt nội dung ở chữ 200 %, cửa sổ cao 900: có TỪ TRƯỚC, CSS cũ cho cùng số với nhãn ngắn (320: 3 nút mất 32 px, 5 nút 144; 375: 5 nút 86). Nhãn 60 ký tự nặng hơn trước (320: 32 thành 217) vì nút không còn cắt chữ. Gốc ở `slide-frame.liquid` (`overflow: hidden`, chiều cao cố định fit_screen), không thuộc FIX-64: đưa vào Hàng đợi.
- 2026-12-26 16:23: code-reviewer vòng 2: 0 P0, 0 P1, 2 P2. (1) Chú thích `header-button.liquid:27-28` ghi 272 px, phải thêm ca 232 px (slideshow điều khiển bên phải): css-builder sửa SAU lượt a11y. (2) 3 nút có icon kèm nhãn, gap `lg`, 232 px: chữ còn khoảng 26 px, có thể ngắt giữa từ; số tính, CHƯA ĐO, lead đo sau lượt a11y. Naming thêm 1 dòng N1 `.text-link` (class có sẵn, cùng kiểu `.text-link--underline`): lead chấp nhận. Trần CSS countdown 2.500 B vượt 2 B (2.502): lead chấp nhận, nâng 2.600.
- 2026-12-26 16:33: a11y-auditor: B3 (icon vuông, focus ít nhất 16,67:1, forced-colors), axe 0 vi phạm trên nút ở 375 và 1440, vùng chạm, giãn chữ 1.4.12: ĐẠT (Chromium). Không có nút disabled thật, dùng nút giả lập. P2 (1) đã sửa chú thích; P2 (2) đã đo: 3 nút có icon kèm nhãn, gap `lg`, 320: vẫn một hàng 64 px, nhưng nhãn "Shop" xuống 2 dòng; 375 trở lên 1 dòng: chấp nhận. Firefox: B4, B5 cùng số như Chromium.
