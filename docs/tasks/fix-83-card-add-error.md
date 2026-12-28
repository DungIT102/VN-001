# FIX-83: lỗi thêm nhanh ở thẻ sản phẩm (cỡ S+, lead viết AC)

**Chốt 2026-12-27:** người dùng hỏi báo lỗi thêm nhanh ở thẻ ở đâu cho hợp lý; lead đề xuất A, người dùng: "Làm theo đề xuất".
- Giữ vị trí hiện có: khung chữ phủ trên ảnh, phía trên nút "+" hoặc lưới size vừa bấm.
- Sửa 1: khung rộng gần bằng ảnh (nay tối đa 120 px).
- Sửa 2: trên trang chỉ giữ MỘT lỗi: bấm thêm ở thẻ khác thì lỗi cũ mất.
- Không tự tắt theo giờ. Thêm thành công: giữ như hiện nay.
**Đã bác:** thông báo nổi ở góc màn hình · mở ngăn giỏ để báo lỗi · mở xem nhanh để báo.

**Dữ kiện (lead tra trong code, CHƯA ĐO trên trang):**
- CSS: `snippets/product-card.liquid` `.product-card__status` (:1080), trạng thái `[data-error]`/`[data-success]` (:1089-1106), dưới 48em (:1177). `[data-success]` dùng chung khối này.
- JS: `assets/product-card.js` `cardFeedback` (khoảng :182-197), `submit` (:199-230); đổi màu dọn lỗi (:159-161). Câu: `error.description` của Shopify, thiếu thì `product_card.add_error`.
- Chữ nằm trong `role="status"` của từng thẻ: xóa chữ ở thẻ cũ không được làm trình đọc màn hình đọc thêm.
- Thẻ còn dùng trong ngăn giỏ rỗng (PRD-36), hàng cuộn ngang, trang tìm kiếm, outfits.

**Thứ tự:** sau `fix82-css3` (cùng `product-card.liquid`): css-builder, rồi js-builder, rà chung.

| Mã | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| F83-N1 | 422 có câu dài (tên sản phẩm 60 ký tự), 422 không câu, mất mạng, từ "+" và từ ô size: câu hiện đủ trên đúng thẻ vừa bấm, không che nút vừa bấm | tĩnh rồi cửa hàng | functional-qa |
| F83-N2 | Lỗi ở thẻ A, bấm thêm ở thẻ B: lỗi A mất ngay khi bấm; B lỗi thì chỉ B hiện; B thành công thì không thẻ nào còn lỗi. Áp dụng mọi section trên trang. Bản trước FAIL | Playwright | js-builder, functional-qa |
| F83-N3 | Khung nằm trọn trong ảnh: thẻ 120, 136, 165, 260, 450 px, chữ 100 và 200 %, câu 120 ký tự; không bị cắt bởi `overflow` của ảnh hay hàng cuộn; ca không vừa thì nêu số và cách xử lý | đo | css-builder |
| F83-A1 | Mỗi lần lỗi đọc đúng MỘT câu; dọn lỗi thẻ cũ không đọc gì; focus giữ ở nút vừa bấm; chữ ≥ 4,5:1, viền khung ≥ 3:1; forced-colors thấy; axe 0 | MutationObserver, axe | a11y-auditor |
| F83-P1 | CLS 0; CSS thêm ≤ 100 B minified, JS thêm ≤ 80 B gzip; không thêm bộ nghe sự kiện ở từng thẻ | đo | code-reviewer |
| F83-R1 | Thêm thành công, `none`, `drawer`, trang giỏ: hành vi và câu đọc không đổi; HTML thẻ 0 khác; 0 setting, 0 khóa mới; theme check 0 lỗi, validate_theme hợp lệ | diff, lệnh | code-reviewer |

Tài liệu cần sửa: `product-card-liquid`, `product-card-js`.

Kèm trong lượt `fix83-css`: P2 có sẵn: forced-colors, ô đang thêm hiện chữ size đè lên ba chấm (`product-card-sizes.liquid`).

## Lịch sử
- 2026-12-27 22:05, js-builder xong phần JS ở nháp (`product-card.js` +13/-1, +49 B gzip), lead đã đọc diff. Tĩnh, ba trình duyệt 14/14; bản cũ FAIL 5 ca. N2, A1 (cơ học), P1 (JS, CLS 0), R1 ĐẠT tĩnh; theme check 0 lỗi, validate_theme hợp lệ. Script: `tools/qa/fix83-card-error.cjs` (chế độ trang thật chưa chạy lần nào).
  Lead chốt: A trả lỗi MUỘN sau khi khách bấm B thì lỗi đến sau cùng được giữ, để khách luôn biết A không vào giỏ. Mất: lỗi B vừa hiện có thể bị thay.
  Nợ P2: lỗi muộn của A khi ngăn giỏ của B đang mở thì có thể không được đọc, chữ vẫn còn trên thẻ (bản cũ cũng vậy). CHƯA KIỂM: cửa hàng, khung rộng (`fix83-css`), trình đọc màn hình.
- 2026-12-27 22:2x, css-builder vòng 1 ở nháp (tĩnh, ba trình duyệt; `tools/qa/.state/resume-20261227/fix83-css/`): khung rộng bằng ảnh trừ 12 px mỗi bên, +63 B; ô đang thêm ở forced-colors hết đè chữ, +120 B. Không che nút vừa bấm, không che xem nhanh, thẻ không lỗi 0 khác, chữ thấp nhất 6,2:1, CLS 0. **C83-1 KHÔNG ĐẠT:** còn 384/768 ca khung bị `.product-card__media { overflow: hidden }` cắt (thẻ 120 đến 165 px với câu dài, gần hết ca chữ 200 %); trước là 450.
  Lead chốt: viền khung tính theo giá trị lớn hơn giữa viền và nền khung (≥ 4,5 mọi ca): ĐẠT. "Added" đổi bề rộng chỉ ở ca khung cũ rộng hơn ảnh: nhận. Nợ P2: dải 36 px cạnh nút "+" nhận cú bấm khi đang có lỗi (lưới size vốn đã vậy).
  Bác: câu dưới ảnh (đẩy tên, giá: khung hiện sau phản hồi mạng nên tính vào CLS; đổi vị trí người dùng đã chốt) · neo ở đỉnh ảnh · ẩn xem nhanh (chỉ cứu một phần).
  Vòng 2 (`fix83-css2`): khi có lỗi thì ảnh thôi cắt phần tràn, khung được vượt mép trên của ảnh. AC: E-1 ma trận C83-1, khung không bị phần tử nào của thẻ cắt, đọc trọn; bị khung cuộn hay ngăn bên ngoài cắt thì liệt kê ca. E-2 thẻ không lỗi 0 khác; ảnh, ảnh hover, góc bo khi có lỗi không tràn ra ngoài. E-3 không che nút vừa bấm; che gì của hàng thẻ trên thì ghi số px. E-4 thêm ≤ 80 B minified, chỉ token, theme check 0 lỗi, validate_theme hợp lệ.
- 2026-12-27 22:4x, css-builder xong vòng 2 (`fix83-css2`, nháp, tĩnh, ba trình duyệt, 912 ca; `fix83-css/v2/`): thẻ tự cắt 488 → 0; E-4 (+64 B), E-5 ĐẠT. **E-1 KHÔNG ĐẠT ở nơi chứa ngoài:** hàng cuộn ngang (`scroll-row__list`) cắt tới 54 px (điện thoại, ảnh 3:2), 98 px (từ 48em) ở chữ 100 %, gần hết ca chữ 200 %. **E-2 KHÔNG ĐẠT:** lộ vạch zone 1 px ở góc bo, nhãn lòi xuống tên ở 200 %. Ở 200 % khung vượt mép ảnh tới 1.386 px. Bo góc ảnh nằm trong luật `:has`: Safari < 16.5, Firefox < 121 mất bo góc.
  Lead: bác vòng 2, không vá thêm. Lý do bác "câu dưới ảnh" ở vòng 1 (xê dịch bố cục) là sai thứ tự ưu tiên: a11y đứng trước performance, và Lighthouse không đo ca lỗi này. **CHỜ NGƯỜI DÙNG** chọn: (A) câu lỗi dưới ảnh, đầu phần chữ của thẻ, lead đề xuất; (B) giữ vòng 1, ghi nợ chữ 200 % và thẻ rất hẹp. Chọn gì cũng gỡ đoạn CSS vòng 2. `ra-82-83` chờ quyết định này.
- 2026-12-27 22:4x, **người dùng: "Theo đề xuất" (A):** câu lỗi nằm dưới ảnh, trên tên sản phẩm. Thay "Sửa 1" ở phần Chốt; F83-N3 thay bằng D-3; "HTML thẻ 0 khác" ở F83-R1 giữ (lúc không lỗi).
  **Hợp đồng (JS và CSS làm song song):** khi đặt `data-error`, `product-card.js` chèn `<p class="product-card__error" aria-hidden="true">` làm con ĐẦU của `.product-card__info`, chữ bằng `.product-card__status`; gỡ hẳn khi lỗi bị dọn (`clearErrors`, đổi màu, bấm lại, thêm thành công). `.product-card__status` giữ chỗ và vai trò vùng live, khi lỗi thì ẩn khỏi mắt. "Added" (`data-success`) giữ khung trong ảnh như bản `dev`.
  AC: D-1 (JS) mỗi đường lỗi (422 có câu, không câu, mất mạng; từ "+", từ ô size): đúng một dòng ở đúng thẻ, cùng chữ với status; vùng live đọc đúng một câu, focus không đổi. D-2 (JS) cả trang tối đa MỘT dòng; mất đúng lúc ở mọi đường dọn; thẻ bị gỡ hay vẽ lại khi request đang chạy không ném lỗi; `fix83-card-error.cjs` và `cart-drawer-empty.cjs` không hồi quy; ca mới FAIL trên bản trước. D-3 (CSS) ma trận 912 ca của vòng 2 (thẻ 120 đến 450, chữ 100, 200 %, câu 20, 60, 120 ký tự, từ 60 ký tự, LTR, RTL, lưới, hàng cuộn, ngăn): đọc trọn, 0 cắt, 0 đè lên phần khác, không cuộn ngang. D-4 (CSS) thẻ không lỗi và "Added" 0 khác bản trước vòng 1 (trừ lưới size FIX-82); gỡ hết CSS vòng 1, 2 của khung lỗi, giữ phần forced-colors ô đang thêm (C83-5). D-5 (CSS) chữ ≥ 4,5:1 ở mọi scheme, nhận ra là lỗi không chỉ nhờ màu, forced-colors thấy; khoảng cách theo token; ghi số px thẻ cao thêm. D-6 dòng lỗi có nằm trong màn hình khi nút vừa bấm đang thấy không: đo, ghi số ca, đề xuất, không tự cuộn trang.
- 2026-12-27 23:0x, js-builder xong `fix83-js2` ở nháp (tĩnh, ba trình duyệt): **D-1, D-2 ĐẠT** (17 ca mỗi trình duyệt, 0 lỗi console; bản trước trượt 9 ca); theme check 0 lỗi, validate_theme hợp lệ; +80 B gzip. `product-set.liquid` có vùng báo riêng, không bị chạm.
  Lead sửa F83-P1: bỏ trần byte JS; CLS 0 tính lúc tải và khi thêm thành công. Khi hiện lỗi thẻ cao thêm là chủ ý của phương án A (đo tĩnh 0 đến 0,024).
  Còn: chạy `cart-drawer-empty.cjs` với `product-card.js` mới; `fix83-card-error.cjs` với CSS mới (`QA_CSS_LIQUID`), cả hai ở `ra-82-83`; tài liệu `product-card-js`.
- 2026-12-27 23:2x, css-builder xong `fix83-css3` ở nháp (tĩnh, ba trình duyệt; `fix83-css/v3/`): **D-3 ĐẠT** (912 ca, 0 cắt, 0 lòi ngang; 40 ca báo "đè" là do phép đo, đo lại đúng nhóm đó 0 lỗi, chưa chạy lại trọn ma trận). **D-4 ĐẠT** (0 khác). **D-5 ĐẠT** (chữ và viền thấp nhất 6,16:1; khung viền 2 px, forced-colors thấy; không dùng `--stf-status-danger` vì scheme 3 chỉ 1,57:1). **D-6 đã đo:** chữ 100 %, nút đang thấy mà không thấy chữ lỗi nào ở 5 đến 12 % vị trí cuộn; chữ 200 % 10 đến 22 %. Thẻ cao thêm 34 đến 88 px (thẻ rộng), 52 đến 250 px (thẻ 120 đến 165), chữ 100 %.
  **Người dùng "Đồng ý nhận thêm 227 B CSS" (27-12 khuya):** +227 B minified (+41 B gzip), thay mục tiêu 120 B; bỏ luật thêm thì thẻ 120 px, chữ 200 % bị cắt chữ. Lead chốt D-6: không tự cuộn, ghi nợ P2; đảo màu nút "+" khi lỗi là ý thêm, chưa làm.
  Còn: `validate_theme` cho `product-card.liquid`, chạy cùng `product-card.js` mới (`ra-82-83`), cửa hàng. Nợ P2 có sẵn: thẻ 120 px, từ 48em, chữ 200 %, phần chữ của thẻ chỉ còn 24 px.
- 2026-12-28 07:04, code-reviewer (`ra-82-83`, chỉ đọc code): 0 P0/P1; đường lỗi, đường dọn, vùng live, gỡ hết CSS vòng 1 và 2 ĐẠT đọc code; validate_theme `product-card.liquid` hợp lệ. Còn: `fix83-card-error.cjs` và `cart-drawer-empty.cjs` với bản mới (`the-kiem-tinh`), cửa hàng. Cách ghép: cuối Lịch sử FIX-82.
- 2026-12-28 07:2x, lead chạy tĩnh, ba trình duyệt, JS và CSS nháp mới nhất: `fix83-card-error.cjs all` (`QA_CSS_LIQUID` trỏ bản nháp) thoát 0; `cart-drawer-empty.cjs` FAIL=0. Còn: forced-colors dòng lỗi (`the-kiem-fc`), cửa hàng.
