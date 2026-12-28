# PRD-37 vòng 3: ba góp ý của người dùng (id `home-feedback-3`)

> Người dùng gửi 2026-12-28 ~21:1x, chỉ định rõ. Hình mẫu: `C:/Users/Le Dung/Desktop/test-iphone 8 plus themes/Shop our favorite looks ở mobile__.png`.
> Nền: thư mục chính `C:/Users/Le Dung/Desktop/VN-003` sau `home-feedback-2` (chưa commit). Nháp `C:/Users/Le Dung/Desktop/VN-003-home10` giống hệt ở các file dưới đây.

## 0. Chung
### 0.1 Lời người dùng (nguyên văn)
1. "ở phần Complete the outfit: thì sản phẩm chỉ có 1 variant thì không cần dropdown để chọn vì nó chỉ có 1 biến thể thôi (Để ý dù bỏ biến thể ở sản phẩm chỉ có 1 variant thì cũng không bị nhảy layout khi chuyển xem giữa các sản phẩm nha)"
2. "Shop our favorite looks ở mobile mà quick view thì chỉ có thông tin như ở hình mới lưu ở test-iphone 8 plus themes. Chỉnh kích thước icon ở cả next và prev ở desktop và mobile nhỏ lại."
3. "Slideshow ở mobile chưa ẩn 2 buttion next/prev ở control."

### 0.2 Quyết định của lead
| Mục | Quyết định | Mất |
|---|---|---|
| 1 | Không in ô chọn khi sản phẩm có đúng 1 biến thể (kể cả biến thể có tên). Chỗ của ô chọn vẫn chừa khi trong bộ còn sản phẩm khác có ô chọn, nên tên và giá đứng yên | Tên biến thể duy nhất (ví dụ "Gold / S") không hiện ở thẻ; khách xem ở kính lúp hoặc trang sản phẩm |
| 2 | Dưới 48em cửa sổ bộ đồ dùng section mới `look-product` (tải khi mở, như `quick-view`): ảnh nhỏ bên trái; tên, giá, MỘT ô chọn mọi biến thể bên phải; "Add to cart" hết bề ngang. Từ 48em giữ nguyên cột hiện tại | Thêm một section; trên điện thoại không có ô màu |
| 2 | Icon hai nút lên/xuống 16 px (đang 24), nút vẫn 44 px để dễ chạm; trên điện thoại cặp nút nằm giữa mép phải ảnh như hình khi đủ chỗ | — |
| 3 | Dưới 48em ẩn hai nút next/prev của slideshow; còn dấu và nút dừng; khách vuốt hoặc bấm dấu | Cửa sổ hẹp dùng chuột chỉ còn dấu để bấm |

Không thêm ô chọn vào HTML trang chủ: 13 sản phẩm × mọi biến thể làm trang nặng, trái mục tiêu tối ưu mobile.

### 0.3 AC chung
| Mã | Tiêu chuẩn |
|---|---|
| R1 | theme check 0 lỗi, `validate_theme` sạch, `node --check` |
| R2 | Không đổi `id` setting; quick view thường, cửa sổ bộ đồ từ 48em, carousel ở nơi khác (trang sản phẩm, quick view, `carousel` khác) không đổi |
| A1 | Điều khiển ≥ 24×24, tên truy cập đúng, focus thấy; 320 px và chữ 200 % không cuộn ngang, không mất chữ; forced-colors còn thấy |
| A2 | Đổi biến thể hoặc thêm giỏ: thông báo đúng một lần; focus không mất |

## Task.01: markup (liquid-builder)
File: `snippets/outfit-set.liquid`, `sections/look-product.liquid` (mới), `sections/shoppable-gallery.liquid` (chỉ khi JS cần thêm data-), `locales/en.default.json` (nếu thiếu khóa).

| Mã | Tiêu chuẩn |
|---|---|
| T01-N1 | `outfit-set`: `has_select` chỉ khi có từ 2 biến thể; 1 biến thể thì gửi `items[n][id]` ẩn như sản phẩm mặc định; "Add all to cart" vẫn gửi đúng |
| T01-N2 | `look-product`: ảnh của biến thể đang chọn (thiếu thì ảnh sản phẩm), tên `h2`, giá (có giá gạch, đơn giá khi có), ô chọn mọi biến thể với tên truy cập nêu tên sản phẩm và tên các lựa chọn, biến thể hết hàng `disabled` có chữ báo hết hàng; 1 biến thể thì không có ô chọn; form mua qua snippet `product-form` (không số lượng, không mua ngay); hết hàng thì nút "Sold out" |
| T01-N3 | Đọc `product.selected_or_first_available_variant` nên `?variant=<id>` cho ra đúng biến thể; id duy nhất; section không có trong danh sách thêm của theme editor (như `quick-view`) |

## Task.02: CSS (css-builder)
File: `sections/look-product.liquid`, `sections/shoppable-gallery.liquid`, `snippets/outfit-set.liquid`, `sections/slideshow.liquid`.

| Mã | Tiêu chuẩn |
|---|---|
| T02-N1 | Chuyển giữa thẻ có và không có ô chọn: tên, giá, ảnh, chiều cao khung xê dịch 0 px; bộ không có ô chọn nào thì không chừa chỗ |
| T02-N2 | Thẻ gọn ở 375 giống hình: lề 20–24, ảnh khoảng 144 px tỷ lệ 4:5, cột phải tên, giá, ô chọn không viền có mũi tên, nút hết bề ngang; đủ thấy nút thêm giỏ mà không phải cuộn ở 375×812 |
| T02-N3 | Icon 16 px, nút 44 px; dưới 48em cặp nút giữa mép phải ảnh; không đè nút đóng ở 320×568 và chữ 200 % |
| T02-N4 | Slideshow dưới 48em: không thấy next/prev, không Tab tới được; dấu và nút dừng còn; chữ slide không bị che; từ 48em như cũ; `carousel` ngoài slideshow không đổi |

## Task.03: JavaScript (js-builder)
File: `assets/look-view.js`.

| Mã | Tiêu chuẩn |
|---|---|
| T03-N1 | Dưới 48em tải `look-product`, từ 48em `quick-view`; đổi bề rộng qua mốc khi đang mở thì sản phẩm hiện lại đúng dạng, giữ biến thể nếu được |
| T03-N2 | Đổi ô chọn: ghi ngay `id` vào form, tải lại section với `variant=`, cập nhật giá và ảnh; chỉ nhận phản hồi cuối; focus ở lại ô chọn; bấm thêm giỏ ngay sau khi đổi vẫn gửi đúng biến thể; lỗi mạng: báo lỗi, không hiện giá sai |
| T03-N3 | Thêm giỏ số lượng 1, một thông báo; chuyển sản phẩm, chuyển bộ, đóng, mở lại không rò listener |

## Lịch sử
- Task.01 (liquid-builder, đọc code, CHƯA dựng thử): N1–N3, L1–L4, R1, R2 ĐẠT; theme check 0 lỗi, `validate_theme` 2/2. Sản phẩm cần gói mua hoặc > 250 biến thể: thẻ gọn chỉ có link "Choose options". CHƯA KIỂM trên cửa hàng: "Add all" với sản phẩm 1 biến thể, `?variant=`, vòng lặp > 50 biến thể. Task.02 (`v3-css`) và Task.03 (`v3-js`) giao song song.
- Task.02 (css-builder tự đo, trang tĩnh, ba trình duyệt): N1–N4, C1, C3, C4, A1 ĐẠT; icon thật là 20 → 16 px (task ghi nhầm 24). Ngoại lệ chấp nhận: 320 + chữ 200 %, thẻ "Choose options" trên Chromium cao hơn ô chọn, tên và giá vẫn lệch 0. Màn thấp (394×660, 375×667): nút thêm giỏ hụt 5–12 px dưới mép, phải cuộn nhẹ. CHƯA KIỂM: bộ không có ô chọn nào, CSS `look-product` tới trang thật. CSS thêm khoảng 0,7 KB gzip cho mọi trang.
- Lead xem ảnh 394×660: khớp hình. Việc cho lượt sửa sau rà: S1 ảnh nhỏ chọn sản phẩm dưới 48em về khoảng 48 px, khe 4 px như hình (`blocks/_gallery-image.liquid:391-411`, vẫn ≥ 44 để chạm); S2 `h2` của `look-product` dùng class preset nếu lượt rà xác nhận.
- Task.03 (js-builder tự đo, trang tĩnh giả lập, ba trình duyệt 33 ca mỗi trình duyệt, 0 FAIL; ca đối chứng gỡ dòng sửa đều FAIL): N1–N3, J1–J7, R1, R2, A2 ĐẠT, trừ J2 phần giá cũ khi chờ: cần CSS. S3: `[data-look-product-content][aria-busy='true']` ẩn giá mà giữ chỗ. `look-view.js` 2.114 → 2.783 B gzip. Đang rà (luồng `v3-ra-js`).
- Rà markup + CSS (code-reviewer, chỉ đọc): FAIL, P0=0 P1=1 P2=2; `validate_theme` 4/4, theme check 0 lỗi. Sửa: S4 (P1) `look-product` phân trang `product.variants by 250` (luồng `v3-sua-lq`); rồi CSS gom S1, S2 (bỏ 5 khai báo chữ, `h2` có `body-base`), S3, S5 (token thay `line-height: 1.25` ở `outfit-set`). Nợ: `product-form.liquid:74` cũng lặp `limit: 250` không phân trang, có từ trước. Thử trên cửa hàng: sản phẩm `qa-over-250` và một sản phẩm 51–250 biến thể nếu có.
- Rà JS (code-reviewer, chỉ đọc): PASS, P0=0 P1=0 P2=6. Sửa ngay vì chạm A2 (luồng `v3-sua-js`): G1 "loading" đọc lặp, G2 "Added" đọc hai lần khi tải biến thể lỗi, G3 focus rơi về `body` lúc thay markup. S3 ở lượt CSS. Chấp nhận: xoay máy khi ô màu ở `quick-view` đang chờ thì về biến thể trước; không gộp cấu trúc `answer`. Ca phải thử trên cửa hàng: đổi rồi thêm ngay; đang thêm rồi đổi, chuyển, đóng; qua mốc 48em hai chiều; sản phẩm chỉ có link, một biến thể, hết hàng.
- S4 sửa xong (liquid-builder): `paginate product.variants by 250`, `h2` có `body-base`; theme check 0 lỗi, `validate_theme` sạch. Tài liệu Shopify mâu thuẫn (trang `product` ghi tối đa 50 mỗi trang, trang `paginate` ghi 1–250): PHẢI đếm `option` trên cửa hàng với sản phẩm > 50 biến thể; chỉ ra 50 thì hạ ngưỡng dẫn link về 50 như `outfit-set`. CSS S1–S3, S5–S7 giao ở luồng `v3-sua-css`.
- Nợ `home-feedback-2` ĐÓNG: đổi tab New in ở 375 trên theme review ĐẠT (`tab.cjs 375`, 21:24, 1 lượt): phản hồi 200, panel mới 8 thẻ sau 321 ms. Hai lần trượt trước sát lúc bị 429 nhưng không ghi được mã trả về, nên nguyên nhân là suy ra.
- G1–G3 sửa xong (js-builder tự đo, trang tĩnh, ba trình duyệt 58/0, `look` cũ 7/0; bản cũ trượt 13 ca đúng chỗ): ĐẠT, chờ rà lại một lượt cùng CSS. G2 dựa vào `aria-atomic="false"`: nghe bằng NVDA/VoiceOver là CHỜ NGƯỜI. `look-view.js` 2.966 B gzip. Script cửa hàng: `tools/qa/home-feedback-3.cjs` (đã `node --check`, chưa chạy).
- CSS S1–S3, S5–S7 sửa xong (css-builder tự đo, trang tĩnh, ba trình duyệt): ảnh nhỏ 48 px, khe 4; nút thêm giỏ thấy trọn ở 375×667 (đáy 658) và 394×660 (658). Hộp trạng thái ở 320 + 200 % từng cao 826 px, nay 214–286.
- 21:30 ghép 6 file vào thư mục chính, theme dev đã nhận; theme check 322 file 0 lỗi. Bộ thử `home-feedback-3.cjs` chạy Chromium 375 rồi 1440.
- Rà lại (code-reviewer): FAIL, P0=0 P1=1 P2=4; G1–G3 ĐẠT. P1: `look-product.liquid:141` định kiểu class của snippet `product-price` (naming luật 4). Sửa H1–H3 ở luồng `v3-sua-ten`. Nợ P2: sản phẩm một biến thể đã hết hàng, focus ở lại cột trống tên.
- Theme dev, `home-feedback-3.cjs` Chromium 375 và 1440: FAIL=0 (trước H1–H3). Bộ thứ hai của outfits nằm ở tab ẩn: CHƯA KIỂM. Biến thể: `qa-over-250` (260 biến thể) in 250 mỗi trang, cả khi không phân trang; `look-product` ra link, 0 `option`. S4 ĐẠT; section thử tạm đã xóa.
- Lead giao `v3-sua-ten` khi `claim` báo XUNG ĐỘT với luồng ghép của chính mình (gọi claim và Agent cùng lượt). Không hỏng file. Từ nay: claim ĐƯỢC GIAO rồi mới gọi Agent, không gộp một lượt.
- H1–H3 sửa xong và đã ghép (322 file 0 lỗi). Bộ thử thêm ca bộ đồ thứ hai: Chromium 375 FAIL=1, tên dài hai dòng đẩy giá xuống 22 px (314 → 336); không do bỏ ô chọn. Giao `v3-hang-ten` (css-builder, hướng `subgrid`), AC K1–K4. Mất: bộ có một tên dài thì thẻ tên ngắn có khoảng trống dưới tên.
- 21:39 theme dev, code có H1–H3: 1440 FAIL=0 trên Chromium, Firefox, WebKit; 375 mỗi trình duyệt chỉ trượt đúng ca tên dài ở bộ thứ hai (đang sửa, `v3-hang-ten`). a11y-auditor đang kiểm (`v3-a11y`).
- K1–K4 sửa xong ở nháp (css-builder tự đo, trang tĩnh, ba trình duyệt, tên 1–20 dòng): lệch 0 ở mọi cỡ, trước đó giá lệch tới 289 px ở 1440. `outfit-set` 1.576 → 1.785 B gzip. Đang rà (`v3-ra-k`); CHƯA ghép, chờ a11y-auditor xong để trang không tải lại giữa lượt đo. Trình duyệt không có `subgrid`: giữ cách cũ, CHƯA KIỂM.
- Rà K1–K4 (code-reviewer, đọc code): PASS, P0=0 P1=0 P2=3; `validate_theme` hợp lệ. Hai P2 là chú thích, lead sửa thẳng ở nháp (chỉ `{% comment %}`). Nợ P2: Safari 16, Chrome 117–119 không JS mất khe 12 px giữa các thẻ xếp dọc.
- Khoảng 21:42 máy SẬP NGUỒN: `v3-a11y` đứt trước khi có số đo nào, phải làm lại từ đầu. Không file nào hỏng (đã soát file rỗng, byte NUL, so nháp với chính). Phiên mới ghép K1–K4 trước, rồi mới bật theme dev và kiểm a11y trên bản cuối.
- Sau khi sập: K1–K4 đã GHÉP vào thư mục chính (theme check 322 file 0 lỗi, `validate_theme` hợp lệ, JSON cửa hàng khớp máy 164/164). `home-feedback-3.cjs` trên theme dev: FAIL=0 ở Chromium, Firefox, WebKit, 375 và 1440, gồm ca tên dài ở bộ thứ hai (tên 288, giá 336, ô chọn 478 giống nhau ở cả ba sản phẩm). `look-view.js`: chỉ dời một chú thích tới cạnh `catch` (luật J2). `lessons-check scan` còn 3 phát hiện mới ngoài vòng này, đã commit từ trước: `cart-drawer-update.js:904`, `pagination.liquid:28`, `:46`.
- `v3-docs-a` xong: `site-header-js`, `site-header-liquid`, `scroll-row-js`, `scroll-row-liquid`, `impact-map` (FIX-85 và vòng 2), D1–D4 ĐẠT. Việc cho lead SAU lượt a11y: sửa chú thích `sections/shop-the-image.liquid:221` (biến nay có hai nơi ghi).
- A11y (a11y-auditor, theme dev, Chromium 375 và 1440, Firefox và WebKit 375, thêm 320×568 và chữ 200 %): FAIL, P0=0 P1=2 P2=4. Q1–Q4, Q7 ĐẠT (axe 0 vi phạm; "Loading…", "Added to cart" đọc đúng một lần; focus không rơi). Q6 KHÔNG ĐẠT: ô chọn cắt giá trị thành "…". Bằng chứng: `scratchpad/v3a11y/` của phiên 28-12 tối. Lead chốt sửa vòng 2, luồng `v3-sua-a11y` (css-builder, nháp `home10`):

| Mã | Tiêu chuẩn (đo `need` ≤ `room`: bề rộng chuỗi đang chọn so với chỗ trống trong ô) |
|---|---|
| V1 | `look-product`: 320×568 chữ thường và 375×812 chữ 200 %: "Metallic Gold / 5 US", "Rust Brown / 2XL", "Black / 2XL" đủ chữ. 375, 394 chữ thường: cột vẫn nằm cạnh ảnh, hình như cũ, nút thêm giỏ vẫn thấy trọn ở 375×667 |
| V2 | `outfit-set`: 375 chữ 200 %: ba chuỗi trên đủ chữ, bằng cách đưa dải ảnh nhỏ xuống dưới thẻ (container query theo em), dải nằm ngang. Chữ thường ở 320, 375, 768, 1440: hộp của thẻ, tên, giá, ô chọn, ảnh nhỏ lệch 0 px so với bản trước. K1–K4 giữ nguyên |
| V3 | `.sn-outfit-set__title` có link: vùng chạm cao ≥ 24 px ở 375 mà không làm giá xê dịch giữa các thẻ |
| V4 | Cửa sổ 320×568 đã cuộn: Shift+Tab về "Previous look" thì nút không nằm dưới nút đóng (WCAG 2.4.11) |
| V5 | Cửa sổ, chữ 200 %: ảnh nhỏ đang focus thấy trọn, đủ viền focus |
| V6 | 320 và chữ 200 %: không cuộn ngang; forced-colors còn viền; `theme check` 0 lỗi, `validate_theme` hợp lệ, `naming.cjs` FAIL=0 |

  Mất: khi chữ to, dải ảnh nhỏ không còn nằm bên cạnh thẻ. Chuỗi dài hơn dữ liệu thử vẫn có thể bị "…" (ô chọn gốc của trình duyệt không xuống dòng được); danh sách mở ra và trình đọc màn hình vẫn đủ chữ. Nợ P2 có sẵn: thân hộp thoại `tabindex="0"` không tên (`overlay-dialog.liquid:53`). CHƯA KIỂM: 1440 trên Firefox và WebKit, sản phẩm hết hàng, sản phẩm chỉ có link, qua mốc 48em khi đang mở.
- V1–V6 (css-builder tự đo, trang tĩnh, ba trình duyệt): ĐẠT; `validate_theme` 4/4, theme check 322 file 0 lỗi; CSS 4 file 4.388 → 4.579 B gzip. Đã GHÉP vào thư mục chính, bản trước ở `scratchpad/before-v`; đang rà (`v3-ra2`). Mất: ảnh `look-product` nhỏ đi ở màn hẹp hơn 375 (320: 144 → 95 px); cửa sổ rộng có từ 6 ảnh nhỏ thì xuống hàng hai thay vì vuốt ngang (bản cũ cắt 25 px ảnh đang focus). Nợ P2: `outfit-set.js:51` vẫn đặt `aria-orientation="vertical"` khi dải đã nằm ngang (cả bốn phím mũi tên đều chạy).
- Theme dev, `tools/qa/select-fit.cjs` (mới; đo mọi giá trị trong ô, tính cả letter-spacing), Chromium: V3, V4, V5 ĐẠT; V1, V2 trượt với cỡ lẻ: "Metallic Gold / 5.5 US" 138,5/133 ở 320 và 269,5/261 ở `outfit-set` 200 %. AC của lead chỉ nêu cỡ "5 US", thiếu giá trị dài nhất. Sửa cùng lượt với kết quả rà.
- Rà V1–V6 (code-reviewer, đọc code): PASS, P0=0 P1=0 P2=2 (`aria-orientation` ghi nợ; chú thích "44px" đã sửa). Lead chỉnh số CSS SAU lượt rà (chưa ai rà lại): `look-product` cột 12em, `flex-basis` 11.5em, padding phải 9vw; `outfit-set` trong `@container`: thẻ không padding ngang, mũi tên 4cqi. `validate_theme` hợp lệ trước lần chỉnh cuối (mũi tên, 9vw); `theme check` 322 file 0 lỗi và `naming.cjs` FAIL=0 sau lần cuối.
- Đo lại trên theme dev, `select-fit.cjs`: FAIL=0 ở Chromium và WebKit với bản cuối (12 ô, 375, 320, 375 chữ 200 %); Firefox FAIL=0 ngay trước lần chỉnh cuối. `home-feedback-3.cjs` Chromium 375 và 1440 FAIL=0. Bộ thứ hai của outfits ở tab ẩn không đo. Lead xem ảnh 375 và 200 %: khớp hình.
- TẢI LÊN theme review 193390805288 (unpublished) 7 file; trước đó kéo về, không ai chỉnh; sau đó kéo về, khớp. `review-copy.cjs` nay gồm `look-product.liquid`.
- Bù cho bản cuối: `validate_theme` hợp lệ (`look-product`, `outfit-set`), `select-fit.cjs` Firefox FAIL=0. Theme review: `home-feedback-3.cjs` Chromium 375 FAIL=0; 1440 CHƯA KIỂM: hai lần (22:3x, 22:44) dừng vì cửa hàng trả HTML thay JSON của giỏ. Nghi bị chặn tạm, CHƯA chứng minh; cùng code trên theme dev 1440 đạt. Chạy lại một lần khi cửa hàng rảnh.
- `v3-docs-c` xong (5 file, `look-product-liquid.md` mới). Sửa chú thích `look-product.liquid:7` về giới hạn 50 (chỉ chữ). **CHỜ NGƯỜI DÙNG:** bộ ở "Shop our favorite looks" có video mà chỉ MỘT sản phẩm thì không mở cửa sổ (`_gallery-image.liquid:131`, `:198`, `product_count > 1`), video chỉ phát khi rê chuột: khách cảm ứng, bàn phím không xem được (đọc code, chưa thử). Đề xuất: bộ có video thì luôn mở cửa sổ. Nợ refactor: `look-view.js` làm hai việc, `stopVideos` và `loadQuickAdd` trùng.
- `v3-docs-d` xong (`shoppable-gallery`, `slideshow`, `impact-map`). Slideshow 375, chạm giả lập (theme dev, Chromium): vuốt DỌC đổi slide rồi trang cuộn tiếp, vuốt ngang không tác dụng vì `controls_position` là `end` (thiết kế có sẵn). Hỏi người dùng có muốn đổi sang Bottom trên điện thoại không.
- Tổng: XONG-NỢ-KIỂM. Nợ: 1440 trên theme review; sản phẩm hết hàng, chỉ có link, qua mốc 48em khi cửa sổ đang mở; bộ thứ hai của outfits ở `select-fit.cjs`; NVDA/VoiceOver, iPhone.
- 2026-12-28 21:0x: lead viết sau khi đọc `outfit-set`, `shoppable-gallery`, `look-view.js`, `slideshow`.
