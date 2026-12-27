# FIX-76: ghi chú giỏ gõ rồi rời trang bị mất khi module chưa sẵn

Cỡ S. Mức P1 (mất dữ liệu khách gõ). Nguồn: `docs/refactor-backlog.md:111` (c). Người dùng "ok" 2026-12-27. Không cần sửa `assets/cart-drawer-update.js` (file người dùng đang có bản dàn dòng).

## Dữ kiện (lead đọc code 27-12, CHƯA tái hiện)
- `/cart`: ô `textarea[name="note"]` ở `blocks/_cart-note.liquid:4` nằm ngoài `[data-cart-items]`. `assets/cart-page.js` `onIntent` bỏ qua mọi sự kiện ngoài `[data-cart-items]`, nên gõ ghi chú KHÔNG kéo module nạp: gõ xong bấm link rời trang là mất, cả khi mạng nhanh. Checkout thì không mất vì form gửi `note`.
- Ngăn giỏ: `#CartDrawer-Note` ở `sections/cart-drawer.liquid:56`, trong `dialog[data-cart-tool]`. Module nạp khi mở ngăn; gõ, đóng hộp rồi bấm View cart trước khi module gắn xong thì mất. Module hỏng thì `cart-drawer.js` `warnUnsavedNote()` chỉ báo chưa lưu.
- Khi module đã gắn: `cart-drawer-update.js:758-770, 832-862, 880-884` tự lưu lúc `change`, `focusout`, `overlay:close`, qua `writeNote` với `keepalive` (`:610`), rồi đặt `defaultValue`. Lúc gắn, module lưu ghi chú gõ sớm CHỈ khi ô nằm trong `dialog[data-cart-tool]` đang đóng, nên ghi chú ở `/cart` gõ trước lúc gắn không được lưu.
- Byte hiện tại (nén): `cart-page.js` 2199 B, `cart-drawer.js` 1598 B.

**Hướng lead đề xuất:** khi module chưa gắn (hoặc hỏng), file nạp sớm tự gửi ghi chú lúc `change` (ngăn giỏ thêm lúc đóng hộp, vì WebKit có thể không bắn `change`) bằng `POST cart/update.js`, `keepalive: true`, đường dẫn qua `Shopify.routes.root`; thành công thì đặt `defaultValue` để module không gửi lại. Cách khác tốt hơn thì nêu, không tự đổi.

**Điều phối (viết):** Sửa: bản nháp trong `tools/qa/.state/drafts-20261227/fix76/` · Trang thật: có, phục vụ bản nháp bằng `page.route`, không đổi file theme
**Điều phối (đo cuối):** Sửa: `assets/cart-page.js`, `assets/cart-drawer.js` · Trang thật: có · Chờ: phần viết

## AC
| Mã | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| N1 | Tái hiện trước khi sửa: `/cart`, gõ ghi chú rồi bấm ngay một link: `/cart.js` không có ghi chú. Ngăn giỏ: module chậm 3 s, gõ, đóng hộp, bấm View cart: không có ghi chú | script mới, `/cart.js` là trọng tài | js-builder |
| N2 | Sau sửa, hai ca trên có đúng ghi chú; module nhanh, chậm, hỏng đều đúng | cùng script, Chromium, Firefox, WebKit | js-builder, functional-qa |
| N3 | Gõ A, rời ô, gõ B, rời ô (module chậm): kết quả là B. Xóa hết chữ: ghi chú rỗng. Ghi chú có dấu nháy, `<b>`, xuống dòng, tiếng Việt: giữ nguyên | cùng script | js-builder, functional-qa |
| N4 | Module đã gắn: số request `cart/update.js` mỗi lần sửa ghi chú bằng bản cũ; ghi chú không đổi thì 0 request; bấm Checkout ngay sau khi gõ vẫn gửi đúng ghi chú, không treo | đếm request | functional-qa |
| N5 | Gửi hỏng (500, mất mạng): chữ còn trong ô, ngăn giỏ báo chưa lưu như cũ; không báo sai là đã lưu | chặn request | functional-qa |
| A1 | Focus không đổi; mỗi lỗi báo đúng một lần; không thông báo khi lưu êm | vùng live | functional-qa |
| P1 | 0 request thêm lúc tải trang; tổng JS hai file tăng ≤ 250 B nén; 0 CSS | `js-size.cjs`, tab mạng | js-builder |
| R1 | `cart-hold.cjs` không trượt thêm so với bản cũ; chú thích đầu hai file cập nhật; không sửa `cart-drawer-update.js`; theme check 0 lỗi | chạy hai bản, git diff | js-builder, code-reviewer |

## Lịch sử
- 2026-12-27: lead lập.
- 2026-12-27, js-builder, bản nháp, trang thật: N1 tái hiện (bản gốc FAIL ở /cart module nhanh và hỏng, Back khi ô còn focus, ngăn giỏ module chậm và hỏng, A rồi B); N2 7/7 ở Chromium 1440, 375, Firefox 1440, WebKit 375; N3 6/6; N4 số request bằng bản cũ; N5 (500) đạt; `cart-hold` 13/13. Script `tools/qa/cart-note-early.cjs`. CHƯA KIỂM: Checkout ngay sau khi gõ, mất mạng, focus.
- 2026-12-27, lead: P1 nâng từ 250 lên 600 B (thực tế +563 B: 2470 + 1890). Lý do: 250 là số lead tự đặt, `CLAUDE.md` §1 không có trần byte JS; bản tối thiểu vẫn +385 B mà bỏ thứ tự gửi và ca Back. Mất: `keepNote` lặp ở hai loader; module chung sẽ thêm một file phải tải trước khi lưu được, đúng lỗi đang sửa. Gom khi refactor.
- 2026-12-27 09:17, bản nháp đã áp vào `assets/`. code-reviewer (FIX-75, 76): 0 P0, 0 P1, 5 P2. Sửa ngay, vòng 1: (1) chú thích sát `.catch` (bài J2); (2) chờ `noteSave` có trần 5 s, không hủy request; (3) `cart-page.js` kiểm `signal.aborted` sau khi chờ; (5) CSS notes của header. Ghi backlog: (4) hai khối `_cart-note` trên một trang, rời trang khi focus ở ô thứ hai chưa sửa thì ghi chú cũ đè ghi chú mới.
- 2026-12-27 09:29: P2 (1)(2)(3) xong, đã chép vào `assets/`; thử Node: treo thì module gắn sau 5,01 s, trả lời 1 s thì gắn ngay, gỡ phần tử thì không gắn. JS 4424 B gzip (+64 B). Chấp nhận: lần ghi treo > 5 s trả lời muộn có thể đè ghi chú mới hơn. CÒN trên trang thật: cart-note-early, cart-hold, Checkout ngay sau khi gõ, mất mạng, focus, Firefox, WebKit.
- 2026-12-27 09:44: tài liệu xong (site-header, announcement-bar, cart-page-js, cart-drawer-js, impact-map; chỗ "đang đo 2026-12-27" chờ số trang thật). P1: tổng tăng +627 B gzip (3797 → 4424), VƯỢT trần 600 B do lead đặt; lead chấp nhận vì +64 B là trần chờ 5 s, tránh giỏ đứng khi request treo; dự án không có trần byte JS. Thêm vào lượt đo: `cart-sheets.cjs early` có kỳ vọng cũ (module bị chặn thì hiện dòng lỗi; nay lưu được thì không hiện).
- 2026-12-27 11:28, bộ `cart-note-early.cjs` (32 ca đạt mỗi cấu hình: Chromium 1440 và 375, Firefox 1440, WebKit 375): N2, N3, N4, N5, A1, Checkout ngay, mất mạng ĐẠT. 3 ca "CAP" trượt ở cả bốn: hàng đợi của `cart-drawer-update.js` không có trần thời gian, có từ trước, ghi backlog; script bỏ qua khi chạy trọn bộ. `cart-hold` 13/13.
- 2026-12-27 11:33: ca X8 (module ĐÃ gắn, đang gõ rồi bấm Back) mất ghi chú ở Chromium, WebKit, có từ trước. Sửa trong hai loader: `pagehide` phát `change` trên ô đang focus và đã sửa; không đụng `cart-drawer-update.js`. JS hai file 4499 B gzip (+702 B so với 3797), vượt trần 600 B do lead đặt: lead chấp nhận, dự án không có trần byte. code-reviewer: 0 P0/P1; P2 chú thích đầu file (sửa), P2 module bận lúc Back (backlog).
- 2026-12-27 12:1x, code cuối: `cart-note-early` trọn bộ đạt ở Chromium 1440, 375, Firefox 1440, WebKit 375; `cart-hold` 13/13; `cart-sheets early` failed=0 (kịch bản cập nhật cho loader tự lưu). 159 ca PASS, 0 FAIL. Sau đó chỉ sửa chú thích đầu hai file. XONG-NỢ-KIỂM: NVDA/VO, iPhone thật, theme editor.
