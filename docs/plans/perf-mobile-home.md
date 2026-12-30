# Tối ưu Performance mobile, trang chủ (người dùng yêu cầu 2026-12-28 ~20:00)

Mục tiêu: Perf ≥ 91, LCP ≤ 2,5 s, CLS ≤ 0,1, A11y 100 trên theme review. Bắt đầu SAU `home-feedback-2`. Trạng thái: CHƯA thử gì; mọi "Được" dưới đây là giả thuyết.

## Dữ kiện (lượt Lighthouse sạch nhất 19:28, máy 2094: Perf 83, LCP 2,41 s, TBT 553 ms)
- Tác vụ dài: script Shopify 274 (`wpm`), 129 (`shop-js`), 101 ms (`perf-kit`): theme không sửa được. Của trang: 149, 113, 71, 67, 58 ms; tính kiểu và bố cục 1.071 ms, script chạy trong trang chỉ 173 ms.
- Ảnh LCP (slide đầu, 33 KB): trình duyệt thấy ngay, `fetchpriority="high"`. Cùng lúc đó 8 file JS `type="module"` của theme tải ở mức ưu tiên CAO, tranh đường với ảnh: `carousel-slider`, `localization-search`, `scroll-row`, `collection-tabs`, `section-tabs`, `product-set`, `outfit-set`, `shoppable-gallery` (khoảng 24 KB); 7 file sau là của phần nằm dưới màn hình đầu.
- HTML 50 KB nén; 23 ảnh sản phẩm 506 KB; 4 file font 82 KB; `styles.css` 28 KB, thừa 22 KB ở trang này (Shopify gộp CSS mọi section, không tách được).

**Mốc trên theme review 193390805288, trước vòng 2 (trung vị 3 lượt):** mobile Perf 85, A11y 100, LCP 2,66 s, TBT 436 ms; desktop 97, 100, 1,22 s. Có FIX-85: mobile 74 (52–83), nhiễu lớn, CHƯA chứng minh được là nhanh hơn. TBT mobile phần lớn là script Shopify (345/392/241 ms trên 436/456/202).

## Thử theo thứ tự, mỗi lần MỘT thay đổi, đo xen kẽ cũ/mới ≥ 5 lượt mỗi bên khi máy rảnh
| # | Thử | Được (giả thuyết) | Mất |
|---|---|---|---|
| 1 | `fetchpriority="low"` cho thẻ script module của phần dưới màn hình đầu | LCP sớm hơn; đổi một thuộc tính | Phần đó có tương tác trễ hơn chút |
| 2 | Chỉ nạp JS của phần dưới khi khách gần cuộn tới | Bớt việc lúc tải (TBT) | Thêm một đoạn nạp dùng chung; phải giữ bản không JS và theme editor |
| 3 | `content-visibility: auto` + `contain-intrinsic-size` cho phần xa bên dưới | Bớt tính bố cục (phần lớn nhất của theme) | Rủi ro nhảy trang, link neo, tìm trong trang: phải đo CLS |
| 4 | Font: tải trước đúng file cần cho màn hình đầu, bỏ file thừa | FCP, LCP | Chữ có thể đổi kiểu muộn hơn |
| 5 | Giảm HTML ẩn (khung sản phẩm, hộp thoại in sẵn) | HTML, DOM nhỏ hơn | Đụng nhiều file; để đợt refactor nếu 1–4 đủ |

**Tiến độ (28-12, 21:1x):** `home-feedback-2` đã lên theme review. Cửa hàng chặn 429 sau rất ít lần mở, nên thử biến thể trên trang ghi lại: `tools/qa/lighthouse-replay.mjs` (không gọi cửa hàng khi đo; chỉ để SO biến thể, không phải điểm thật). Đợt 1: `tools/qa/.state/perf-home-20261228/variants1.mjs`, kết quả `replay1/rows.jsonl` (base, prio = #1, nojs = trần trên của #2, cv = #3), 6 vòng xen kẽ, XONG:

| Biến thể (trung vị 6 lượt, đã chặn script Shopify) | Perf | LCP | TBT | Kiểu + bố cục | Kết luận |
|---|---|---|---|---|---|
| base | 93 | 3.006 | 27 | 786 | gốc |
| #1 `fetchpriority="low"` | 93 | 3.006 | 29 | 835 | BỎ: không khác |
| #2 trần trên (bỏ hẳn JS phần dưới, gồm cả `video-player`, `product-card`, `footer-accordion`, `newsletter-popup`) | 95 | 2.706 | 1 | 697 | LÀM: LCP −300 ms; bản thật sẽ được ít hơn |
| #3 `content-visibility` từ section thứ ba | 89 | 3.605 | 32 | 626 | BỎ: bớt bố cục nhưng LCP xấu đi khoảng 600 ms |

Kế tiếp (sau `home-feedback-3`): đợt 2 thử #4 (font) và bản thật của #2 (chỉ nạp khi gần cuộn tới), rồi đo xác nhận trên theme review. Cách nào thắng rõ mới sửa code.

**Đợt 2 (28-12 ~23:0x–23:3x, `variants2.mjs`, `replay2/rows.jsonl`, 6 vòng xen kẽ, trang ghi lại, đã chặn script Shopify).** Điều kiện kém: hai đến ba agent code chạy cùng lúc, máy chỉ 964–1857 (dưới mức 2000 tự đặt); chỉ tin chỗ hai khoảng tách hẳn.

| Biến thể (trung vị, khoảng) | Perf | LCP | TBT | Kết luận |
|---|---|---|---|---|
| base | 90,5 [86–93] | 3.196 [3.006–3.981] | 74 [47–139] | gốc |
| near (nạp JS phần dưới khi còn cách 600 px) | 93,5 [85–94] | 2.856 [2.780–2.859] | 101 [45–367] | LCP thắng, hai khoảng tách hẳn |
| load (nạp JS phần dưới sau sự kiện `load`) | 93,5 [84–94] | 2.854 [2.630–2.857] | 118 [28–420] | LCP thắng, hai khoảng tách hẳn |
| font (tải trước 2 font) | 93 [84–94] | 3.006 [2.931–3.238] | 81 [2–319] | BỎ: chồng khoảng với gốc |

Perf và TBT: các khoảng chồng nhau, CHƯA chứng minh là khác. near và load không phân biệt được. **Hướng chọn: load**, vì đơn giản hơn, không phụ thuộc cuộn (bàn phím, tìm trong trang vẫn có JS). Mất so với near: khách không cuộn xuống vẫn tải số JS đó, sau khi trang tải xong. Người dùng "Đồng ý, làm tiếp vòng 4 rồi gửi link nhé" (28-12): hướng load được duyệt, làm SAU vòng 4. Trước khi viết code phải bàn: chỗ đặt đoạn nạp dùng chung, section nạp lại trong editor, trang không phải trang chủ, thứ tự giữa các file. Làm sau khi `home-feedback-4` ghép xong; rồi đo xác nhận trên theme review khi máy rảnh.

**Đợt 3 (29-12, đang chuẩn bị, CHƯA đo; `variants3.mjs`, ghi vào `replay3/`).** Đọc code thấy nhóm `load` của đợt 2 hoãn cả `product-card.js`, `product-set.js`: bấm "Add to cart" trước sự kiện `load` thì form gửi thường (sang trang giỏ) thay vì mở ngăn giỏ. So `wide` (nhóm cũ, 28 thẻ) với `narrow` (chừa hai file đó và `newsletter-popup`, 11 thẻ). Cách viết: mỗi thẻ thành module tại chỗ, `import()` sau `load`; không cần đoạn nạp chung, trình soạn theme vẽ lại section vẫn chạy. Lưu ý: `cart-drawer-empty.js:21` đọc `script[src]` của section nó tải về, nên không đổi thẻ `src` in ở đó. Chạy khi `ban-do` xong: từ `tools/`, `MSYS_NO_PATHCONV=1 node qa/lighthouse-replay.mjs qa/.state/perf-home-20261228/variants3.mjs "<repo>/tools/qa/.state/perf-home-20261228/replay3" / mobile 6`.

**Kết quả đợt 3, 4 (29-12 ~5:40–5:55, trang ghi lại, 6 vòng xen kẽ, đã chặn script Shopify, máy 1700–1900, dưới mức 2000 tự đặt).** Trung vị [khoảng]:

| Biến thể | Perf | LCP | Kết luận |
|---|---|---|---|
| base | 89 và 91 | 3.605 [3.006–3.755]; 3.269 [3.005–3.830] | gốc (đợt 3; đợt 4) |
| wide, hoãn cả 11 file | 94,5 và 95 | 2.744 [2.705–2.856]; 2.706 [2.704–2.707] | THẮNG, hai khoảng tách hẳn ở cả hai đợt |
| narrow, chừa ba file | 90 | 3.456 [2.855–3.605] | không tách khỏi gốc |
| wide, chừa `product-card.js` | 90 | 3.456 [2.855–3.530] | mất lợi: chính file này (14,8 KB) giữ LCP lại |
| wide, chừa `product-set.js` | 95 | 2.781 [2.780–2.854] | còn lợi |
| wide, chừa `newsletter-popup.js` | 94,5 | 2.781 [2.705–2.857] | còn lợi |
| wide, chừa cả hai file thêm giỏ | 91,5 | 2.972 [2.855–3.458] | mất phần lớn lợi |

TBT các bản chồng nhau: không chứng minh được khác. **NGƯỜI DÙNG "Chốt B" 29-12:** hoãn tới sau `load`, tải ngay khi khách chạm hoặc bấm phím lần đầu, giữ lượt bấm sớm để xử lý khi file về; chỉ ở trang chủ. Loại A (hoãn đơn giản): bấm sớm bị chuyển sang trang giỏ. Mất đã chấp nhận: thêm một đoạn JS nhỏ, mạng chậm thì lượt bấm đầu phải chờ. Đo trên theme review không thấy lợi rõ thì bỏ thay đổi. Khi viết phải xử lý: `cart-drawer-empty.js:21` cần thẻ `script[src]`; section ở hai vị trí đầu trang không hoãn; tải file lỗi thì form gửi thường.

**Ảnh nền ngang 313 KB (đã loại):** có trong cache của công cụ replay (cỡ 1500), nhưng cả 5 báo cáo mobile thật trên theme review (19:28–19:36) chỉ tải ảnh dọc 33 KB, và đó là phần tử LCP. Hai lượt 52 và 62 điểm: riêng ảnh 33 KB đó tải mất khoảng 2,3 s (ba lượt kia 0,13–0,58 s), tức do mạng/máy chủ. Nguồn của ảnh ngang trong cache CHƯA rõ; replay nay lưu `last-<biến thể>.json` để xác nhận. Đợt 2 viết sẵn: `variants2.mjs` (near, load, font); phải ghi lại cache vì code đã đổi.

Cách đo: Lighthouse trên theme review; ghi chỉ số tốc độ máy (`benchmarkIndex`), bỏ cả cặp lượt khi máy < 2000 hoặc FCP lệch hẳn; không chạy trình duyệt, agent hay build khác cùng lúc. Không giữ thay đổi nào mà số đo không tách khỏi nhiễu, trừ khi không mất gì. Đo lại FIX-85 trong cùng đợt.
