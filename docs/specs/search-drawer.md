# Block Spec: search-drawer (PRD-09, tìm kiếm gợi ý trong drawer)

Nguồn: ẢNH PNG trong `Sources/` (KHÔNG dùng Figma, không có node-id; người dùng "ok" 2026-11-29). Ngày lập: 2026-12-03. Chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC.

Ảnh đã đọc: `Search-01.png` (1616x1015, drawer vừa mở, CHƯA nhập, vùng kết quả TRỐNG), `Search-02.png` (1619x1021, đã gõ "A", tab PRODUCTS, lưới 4 sản phẩm, có thanh cuộn), `Search-03_setting.png` (299x675, panel setting section "Search drawer", BỊ CẮT ở đáy sau "Featured products"). Ngữ cảnh: `Home page.png`, `Header-01.png` (icon kính lúp ở header bên phải, cạnh icon tài khoản và giỏ) chỉ tham chiếu qua `docs/specs/site-header.md`. Không gọi Figma MCP. `.xlsx` mới hơn `.csv`: KHÔNG có file `.xlsx` trong `docs/design-system/` (chỉ 2 CSV, 2026-11-29 15:42), nên không dừng.

Cách đo: đọc pixel PNG bằng canvas Chromium (Playwright trong `tools/`), script ở scratchpad `...\scratchpad\search\m.cjs` và `c.cjs` (không trong theme). Đơn vị "px ảnh", coi 1:1 = CSS px (giả định như spec cart-drawer). LƯU Ý: ảnh 01 và 02 không cùng tỉ lệ chụp (thanh trên 01: kẻ ở y 69; 02: kẻ ở y 74; panel 01 rộng ≈ 600 từ x 1006, panel 02 từ x 1014 rộng ≈ 593 gồm thanh cuộn): số đo ảnh 01 và 02 lệch khoảng 7%, xem Q9. Chữ nhỏ có răng cưa nên điểm tối nhất của chữ sáng hơn màu thật.

## 1. Tổng quan
- Tên: search-drawer. Drawer tìm kiếm trượt từ PHẢI (panel dính mép phải, cùng vị trí và kích thước với cart-drawer), thuộc "Overlay group" của editor (Cart drawer, Search drawer, Newsletter popup; dưới Header group). Không phải drawer từ trên. Backdrop mờ + tối phủ nội dung trang, KHÔNG thấy header phía trên backdrop (giống cart-drawer).
- Là một SECTION trong Overlay group; ảnh không cho thấy block con (khác Cart drawer có "Add block"): Q6.
- Nơi dùng: mọi template, mở từ icon kính lúp ở header.
- Hai trạng thái có ảnh: (01) chưa nhập, vùng dưới ô tìm kiếm TRỐNG TRƠN; (02) có kết quả sản phẩm cho truy vấn "A".
- Panel setting cho thấy nhóm "Empty search" (popular searches title + menu, featured products title + sản phẩm): nội dung ứng với trạng thái "chưa nhập" nhưng ảnh 01 KHÔNG hiện chúng (Q1).
- Cạnh ảnh 02 thấy thanh trạng thái trình duyệt "…/products/u4-bestseller-oxford-shirt?_pos=1&_psq=a&_psid=…": liên kết thẻ sản phẩm có tham số `_pos`, `_psq`, `_psid` (dấu hiệu dữ liệu từ Predictive Search API / Shopify tracking), sự thật quan sát.

## 2. Cây cấu trúc (panel, từ trên xuống)
1. **Thanh tìm kiếm** (cao ≈ 69-74 + kẻ dưới 1 px #E8E8E8): bên TRÁI icon kính lúp (≈ 16-17 px, #212121) + ô nhập; ô nhập không viền riêng, không nền (nền trắng của panel). Chưa nhập (01): placeholder "SEARCH FOR..." in hoa, xám (#8D8D8D). Đã nhập (02): "A" chữ in hoa màu #1C1C1C (không rõ là CSS uppercase hay người gõ hoa: Q7). Bên PHẢI nút đóng tròn 28x28 (nền #EDEDED, icon X #1C1C1C ≈ 10 px), cách mép phải panel ≈ 14 (01) / 13 (02), tâm dọc giữa thanh. KHÔNG thấy: nút xóa chữ (clear), nút submit, icon loading, tiêu đề "Search".
2. **Thanh tab** (chỉ ở ảnh 02): ba mục in hoa nhỏ "PRODUCTS" (đang chọn, chữ #1C1C1C, gạch chân 1 px #1C1C1C sát dưới chữ, y 123), "COLLECTIONS", "PAGES" (chữ #777777, không gạch). Cách nhau ≈ 24 (PRODUCTS x 1046-1113 → COLLECTIONS x 1137-1221 → PAGES x 1245-1283). Chỉ có 3 tab: KHÔNG có tab bài viết (articles), không có "suggestions/query"; không có số lượng kết quả cạnh tab; không có nút "View all results / Xem tất cả".
3. **Vùng kết quả** (cuộn, có thanh cuộn dọc dọc mép phải, thumb xám đậm; 02): lưới 2 CỘT thẻ sản phẩm.
   - Lề ngang vùng kết quả: trái 32 (x 1046 so với panel 1014), cột 1 rộng ≈ 255 (x 1046-1301), khe cột 12, cột 2 từ x 1313 (kết thúc ≈ 1567, lề phải ≈ 26-32 + thanh cuộn).
   - Thẻ sản phẩm: ảnh 255x318 (tỉ lệ 4:5, nền ảnh #E2E2E2 là nền ảnh thử), dưới ảnh khối chữ nền #ECEBE9 (đặc, không viền, góc vuông; khối ảnh+chữ liền nhau): tên in hoa nhỏ (#1C1C1C, xuống nhiều dòng, KHÔNG cắt bớt dòng), dưới là giá (xám, "69₫", "39₫", "89₫"), padding trái chữ ≈ 16.
   - Phù hiệu màu (swatch) ở GÓC TRÊN PHẢI ảnh: 3-4 chấm tròn tô màu chồng lên nhau + viên thuốc nền xám sáng chứa "+4" / "+1" / "+2" (số màu còn lại). Đọc được: hiển thị swatch màu biến thể trên thẻ. Không có nhãn "Sale", "Sold out", giá gạch, tên hãng, đánh giá.
   - Chiều cao thẻ KHÔNG đồng nhất: thẻ 1 (tên 2 dòng) kết thúc y 546, thẻ 2 (tên 5 dòng) y 576; khoảng giữa hàng 1 và 2 = 40 tính từ thẻ cao nhất (576 → 616). Thẻ ngắn KHÔNG kéo giãn bằng thẻ cao (thấy khoảng trắng dưới thẻ 1). Tên dài không có khoảng trắng bị ngắt giữa chữ ("…CAPSU / LE (LONG WORD)"): `overflow-wrap`/`word-break` đang tác động.
   - Thẻ 2 hàng 2 ("PLEATED MIDI DRESS (NEW)", 1 dòng) cũng không kéo giãn.
4. **Chân**: không có.
5. **Trạng thái chưa nhập (ảnh 01)**: vùng dưới thanh tìm kiếm trắng hoàn toàn từ y 70 đến đáy (đã quét pixel cột 1048 và 1316: một màu #FFFFFF đến đáy). Setting "Empty search" gợi ý nội dung (popular searches, featured products) nhưng ảnh không vẽ chúng (Q1).

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Dialog modal tên truy cập "Search"; `snippets/overlay-dialog.liquid` biến thể `drawer-end` có sẵn (xem dưới). Ô nhập là `input type="search"` có `<label>` (placeholder không thay nhãn) trong `form role="search"` (hành động submit tới `/search` khi Enter: ảnh không nói, Q5). Vùng kết quả cần `aria-live` (thông báo số kết quả), tab = `role=tablist/tab/tabpanel` hoặc nhóm nút `aria-pressed`/liên kết, danh sách thẻ = `<ul>/<li>`, thẻ = liên kết bao ảnh + tên + giá (hoặc liên kết ở tên, ảnh `alt=""`), swatch là trang trí hoặc có chữ ẩn "n màu khác".

### So với overlay-dialog và cart-drawer có sẵn
- Overlay-dialog `drawer-end` (`docs/specs/overlay-dialog.md`, `snippets/overlay-dialog.liquid`): panel dính phải rộng `min(--stf-size-600, 100%)`, backdrop, chuyển động transform/opacity: khớp vị trí/kích thước với thiết kế.
- Khác thiết kế (sự thật): (a) thanh trên chứa Ô NHẬP (icon + input) thay vì `h2` tiêu đề; có sẵn là tiêu đề trái + nút đóng cuối hàng. Nút đóng ở PHẢI: KHỚP vị trí có sẵn (cart-drawer thì ở TRÁI, khác). (b) nút đóng 28x28 nền #EDEDED (có sẵn 36x36, nền `--stf-scheme-bg-secondary` #F9F9F9): cùng lệch với Q8 của cart-drawer. (c) thanh trên ≈ 69-74 + kẻ (có sẵn 68 + kẻ). (d) KHÔNG có `footer`.
- So cart-drawer: cùng panel 600 từ phải, cùng nút đóng 28x28 #EDEDED, cùng icon X, cùng kẻ #E8E8E8, cùng backdrop; khác: nút đóng bên, nội dung thanh trên, KHÔNG có footer cố định.

## 3. Bố cục và responsive
| Phần | Đo | Ghi chú |
|---|---|---|
| Panel | rộng ≈ 600 (01: x 1006-1606; 02: x 1014-1607, kể thanh cuộn ≈ 593+scrollbar) nền #FFFFFF, cao hết khung | khớp `--stf-size-600` |
| Thanh tìm kiếm | cao 69 (01) / 74 (02) + kẻ 1 px #E8E8E8 | lệch giữa hai ảnh: Q9 |
| Nút đóng | 28x28 tròn, tâm dọc giữa thanh, cách mép phải 13-14 | nền #EDEDED |
| Icon kính lúp | ≈ 16-17 px, x 1025-1042 (01) | màu #212121 |
| Chữ nhập / placeholder | bắt đầu x ≈ 1052 (01) / 1060 (02), cap ≈ 12-13 | in hoa |
| Tab | chữ cap ≈ 10-11, gạch chân 1 px, tâm y ≈ 115 | cách thanh tìm ≈ 40 |
| Lề trái vùng kết quả | 32 (x 1046 - panel 1014) | = `--stf-size-32` |
| Thẻ | ảnh 255x318 (4:5) | 2 cột, khe cột 12, khe hàng 40 |
| Thanh cuộn | dọc, mép phải panel, thấy trong 02 | vùng kết quả cuộn, thanh tìm kiếm không cuộn |

- Mobile/viewport hẹp: KHÔNG có ảnh. Số cột, panel 100% rộng dưới 48em (hành vi có sẵn của overlay-dialog), cỡ thẻ, vị trí tab: chưa xác định (Q2). Ảnh cũng không cho biết breakpoint số cột (1 hay 2 ở 375).
- Số cột: 2 ở panel 600. Số kết quả tối đa mỗi tab: ảnh chỉ thấy 4 thẻ và vẫn còn cuộn tiếp (chưa rõ mức giới hạn; Shopify Predictive Search API tối đa 10 mỗi loại: dữ kiện ngoài ảnh, Q4).
- Tên dài: ngắt dòng, không cắt, thẻ cao hơn.

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` (cột `bien_codebase`), `assets/base.css` (có `--stf-size-12/28/40/600`, `--stf-radius-md`, `--stf-radius-full`), scheme-1 mặc định: text #111111, text-secondary #646464, bg #FFFFFF, bg-secondary #F9F9F9, border rgba(17,17,17,.1) (theo `docs/specs/cart-drawer.md` mục 4). Panel setting hiện thanh chọn scheme riêng cho section (scheme-1 đang chọn).
| Thuộc tính | Giá trị đo | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền panel | #FFFFFF | `--stf-scheme-bg` | động theo scheme | khớp |
| Chữ chính (query, tab chọn, tên sản phẩm) | #1C1C1C (điểm tối nhất) | `--stf-scheme-text` (#111111) | động theo scheme | chênh vì răng cưa, coi khớp |
| Chữ phụ (tab chưa chọn) | #777777 | `--stf-scheme-text-secondary` (#646464) | động theo scheme | cùng vấn đề Q7 của cart-drawer: #777777 trượt sát (4,48) |
| Chữ phụ (giá) | #6F6F6E trên #ECEBE9 | `--stf-scheme-text-secondary` (#646464)? | động theo scheme | nếu thật là #6F6F6E thì trượt 4,22: Q3 |
| Placeholder | #8D8D8D | CHƯA ÁNH XẠ (không có token placeholder; `--stf-input-*`? chưa tra ra) | | trượt 3,32: Q3 |
| Kẻ dưới thanh, gạch chân tab chọn | #E8E8E8 / #1C1C1C | `--stf-scheme-border` + `--stf-border-thin`; gạch tab: `--stf-scheme-text` | | kẻ xấp xỉ #E7E7E7 |
| Nền nút đóng | #EDEDED | `--stf-scheme-bg-secondary` = #F9F9F9 | | LỆCH: CHƯA ÁNH XẠ (như cart-drawer Q8) |
| Nền khối chữ thẻ sản phẩm | #ECEBE9 | CHƯA ÁNH XẠ | | không khớp bg-secondary #F9F9F9; có thể là scheme khác (scheme-4 xám nhạt trong 7 ô scheme): Q3 |
| Nền ảnh thẻ | #E2E2E2 (vùng nền ảnh thử) | không áp dụng (nội dung ảnh hoặc placeholder ảnh: chưa rõ) | | khi ảnh chưa tải/không có ảnh: chưa xác định (Q4) |
| Viên thuốc "+n" swatch | nền xám sáng ≈ #E6E6E6 (pha trong), chữ nâu đậm do antialias ≈ #523622 trên ảnh; chữ thật xám/đen nhỏ | CHƯA ÁNH XẠ | | độ trong suốt nền chưa rõ |
| Chấm swatch | màu biến thể (cam, xanh, đỏ…) ≈ 16-17 px đường kính, chồng lên nhau (âm khoảng ≈ 4) | màu từ dữ liệu sản phẩm | | kích thước chưa rõ ràng |
| Khe cột/hàng | 12 / 40 | `--stf-size-12` / `--stf-size-40` (`--stf-space-12/40`) | tĩnh riêng block | |
| Lề trái vùng kết quả | 32 | `--stf-size-32` | | |
| Bo góc thẻ | 0 (vuông) | — | | nút đóng tròn `--stf-radius-full` |
| Preset chữ | query/placeholder cap ≈ 12-13, tab ≈ 10-11, tên sản phẩm ≈ 10-11, giá ≈ 10 | KHÔNG gán được preset 1-4 từ ảnh (chưa đối chiếu `text-style-presets`): Q10 | | tất cả in hoa, tracking rộng nhỏ |
| Bóng đổ | không thấy | — | | |

## 5. Trạng thái
| Trạng thái | Có trong ảnh? | Ghi chú |
|---|---|---|
| Mở, chưa nhập (default) | Có (01) | vùng kết quả trắng; placeholder "SEARCH FOR..." |
| Đã nhập, có kết quả sản phẩm | Có (02) | tab PRODUCTS chọn, lưới 2 cột |
| Tab COLLECTIONS, tab PAGES (nội dung) | THIẾU | không biết bố cục kết quả collection và page (ảnh bìa? chỉ chữ? số sản phẩm?) |
| Chưa nhập có nội dung "Empty search" (popular searches, featured products) | THIẾU | setting có, ảnh không vẽ (Q1) |
| Đang tải (loading) | THIẾU | không spinner, không skeleton |
| Không có kết quả (no results) | THIẾU | không câu "No results for…", không gợi ý thay thế (setting `search_empty_collection` trong `theme-settings.csv` dòng 143, "Chưa nối", gợi ý có trạng thái này) |
| Lỗi (mạng/API) | THIẾU | |
| Hover thẻ / tab / nút đóng | THIẾU (ghi chú: thanh trạng thái trình duyệt trong 02 cho thấy con trỏ đang ở thẻ 1 nhưng thẻ không đổi hình rõ rệt) | không rõ có đổi ảnh/nền/gạch chân |
| Focus-visible (ô nhập, tab, thẻ, nút đóng) | THIẾU | không vòng focus nào; ô nhập không viền |
| Active tab | Có (gạch chân + chữ đậm màu) | chỉ dựa màu + gạch chân, OK về không chỉ-màu |
| Disabled, selected-thẻ | không áp dụng / THIẾU | |
| Nút xóa truy vấn | THIẾU | |
| Thiết bị cảm ứng / mobile | THIẾU | |

## 6. Chuyển động
Không thể suy từ ảnh tĩnh. Dữ kiện có sẵn: overlay-dialog trượt panel `transform`+`opacity` `--stf-duration-base` `--stf-ease-out`; backdrop blur 12 px. Kết quả đổi theo gõ (hiện/ẩn lưới, đổi tab) cần quyết có animate hay không: Q11. Ghi cờ: backdrop-filter blur 12 px phủ cả trang (rủi ro mục 11, đã có sẵn ở overlay-dialog).

## 7. Tài nguyên
- Ảnh sản phẩm 4:5 (255x318 ở panel 600, ≈ 2x cho màn hình dpr 2 = 510 px rộng): ảnh nạp động theo kết quả, KHÔNG phải ứng viên LCP (drawer mở theo yêu cầu người dùng). Lazy theo tải.
- Icon: kính lúp (≈ 16-17 px), X đóng (≈ 10 px). Cả hai đã có ở header/overlay-dialog (kiểm `docs/specs/site-header.md` và `snippets/overlay-dialog.liquid`; không đọc lại ở lượt này). Chưa xác nhận kính lúp trong drawer cùng file với icon ở header (ảnh thấy nét mảnh hơn): chưa xác định. Chưa đặt file vào `docs/specs/search-drawer/assets/`; bảng xuất:
| Tên file đề xuất | Node-id | Khung | Dùng ở |
|---|---|---|---|
| search | n/a (ảnh) | ≈ 17x17 | thanh tìm kiếm |
| close | n/a | ≈ 10x10 trong nút 28 | nút đóng |
- Font/weight: sans in hoa, một weight thường cho query/tab/tên/giá (không thấy đậm); chưa xác định tên font (Q10).

## 8. Nội dung và i18n
Chuỗi dịch: "Search for..." (placeholder; nhãn ô nhập, nhãn nút đóng: cần chuỗi cho trình đọc), "Products", "Collections", "Pages", chữ số "+n" của swatch (ví dụ "n more colors" ẩn), "No results" (chưa có trong ảnh), "Popular searches", "Featured products" (merchant nhập, setting richtext). Tiền tệ hiển thị "69₫" (định dạng tiền Shopify). Tên sản phẩm, giá, swatch: dữ liệu cửa hàng. Chữ in hoa: là CSS `text-transform` hay nguồn: khuyên coi là CSS vì tên sản phẩm gốc "Oxford Button-Down Shirt (best seller)" (chưa xác định, Q7). Tên có thể rất dài/không dấu cách (đã thấy). RTL: ảnh không nói; icon kính lúp ở đầu dòng và nút đóng cuối dòng sẽ đổi theo logic hướng.

## 9. Setting đề xuất cho merchant (dữ kiện từ `Search-03_setting.png` + repo)
| Thành phần panel | Kiểu (đọc từ ảnh) | Giá trị trong ảnh | Ghi chú |
|---|---|---|---|
| Color scheme | color_scheme (7 ô, ô 1 trắng chọn; "Edit scheme") | scheme-1 | tương tự cart-drawer; id so với `drawer_color_scheme`/riêng: Q6 |
| Nhóm "Empty search" + chú thích "Show info when user has not entered any search term yet." | tiêu đề nhóm | | |
| Popular searches title | richtext (có toolbar, biểu tượng dữ liệu động) | "Popular searches" | giá trị mặc định |
| Popular searches menu | menu picker (nút Select) + chú thích "This won't show dropdown items." | | chỉ lấy mục cấp 1 |
| Featured products title | richtext | "Featured products" | |
| Featured products | product_list picker (nút Select + biểu tượng dữ liệu động) | | |
- Ảnh BỊ CẮT ở đáy: setting sau "Featured products" (collections, pages, số kết quả, swatch bật/tắt, loại kết quả) chưa xác định (Q4).
- `docs/design-system/theme-settings.csv`: chỉ có `search_empty_collection` (nhóm Search, kiểu collection, "Chưa nối", dòng 143) KHÔNG khớp với panel (panel dùng products chọn tay, menu, tiêu đề): xung đột, Q1. Setting của section (popular searches title/menu, featured products title/list, scheme) KHÔNG có trong CSV vì CSV chỉ liệt kê setting toàn cục. Không thấy setting bật/tắt swatch, số cột, tab nào hiện.

## 10. Kiểm tra a11y từ thiết kế
Tính tương phản bằng công thức WCAG 2.x (Node), pixel tối nhất của vùng chữ so với nền chiếm đa số vùng:
| Cặp | Màu | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|---|
| Query "A" / nền panel | #1C1C1C / #FFFFFF | 17,04 | 4,5 | Đạt |
| Tab chọn / nền | #1C1C1C / #FFFFFF | 17,04 | 4,5 | Đạt |
| Tab chưa chọn / nền | #777777 / #FFFFFF | 4,48 | 4,5 | TRƯỢT sát (0,02): nếu theo token `text-secondary` #646464 thì ≈ 5,9 (tính nhanh, chưa chạy node) đạt |
| Placeholder / nền | #8D8D8D / #FFFFFF | 3,32 | 4,5 | TRƯỢT (placeholder là chữ, cần 4,5; chỉ ngoại lệ nếu coi trang trí, không nên) |
| Tên sản phẩm / nền thẻ | #1C1C1C / #ECEBE9 | 14,30 | 4,5 | Đạt |
| Giá / nền thẻ | #6F6F6E / #ECEBE9 | 4,22 | 4,5 | TRƯỢT (nếu màu thật là #646464 thì ≈ 4,97, đạt; tính tay) |
| Icon kính lúp / nền | #212121 / #FFFFFF | 16,10 | 3 | Đạt |
| Icon X / nền nút | #1C1C1C / #EDEDED | ≈ 14 (tính tay) | 3 | Đạt |
| Nút đóng #EDEDED / nền #FFFFFF | 1,16 | 3 (thành phần UI, nếu viền/nền là dấu hiệu duy nhất) | Không đạt nếu chỉ dựa nền; icon X đạt 3:1 nên nút nhận biết được qua icon: chấp nhận |
| Gạch chân tab chọn / nền | #1C1C1C / #FFFFFF | 17,04 | 3 | Đạt |
| Tab chọn vs chưa chọn | chữ đậm màu + gạch chân | | | không chỉ dựa màu (có gạch chân) |
| Khối chữ thẻ #ECEBE9 / panel #FFFFFF | 1,17 | | | nền thẻ không thông tin riêng, bỏ qua |
| Chữ "+n" trong viên thuốc | không đo được chắc (nền trong suốt chồng ảnh) | | | chưa xác định |
Tổng: 3 cặp trượt (tab chưa chọn 4,48; placeholder 3,32; giá 4,22), trong đó 2 sát/phụ thuộc token. Chưa xét dark scheme và scheme 2-7 (ảnh chỉ scheme-1).
- Vùng chạm: nút đóng 28x28 (≥ 24, dưới khuyến nghị 44); tab cao chữ ≈ 15 + gạch (chưa rõ vùng chạm thật, có thể < 24: Q12); thẻ sản phẩm ≥ 255x394, đạt.
- Focus: ảnh KHÔNG có dấu hiệu focus nào. Ô nhập không viền: cần focus-visible thay thế (Q12). Thông tin có chỉ dựa màu không: chấm swatch là màu duy nhất nhận diện biến thể (cần tên màu cho trình đọc), không có nhãn chữ.
- Khác: trình đọc màn hình cần được báo số kết quả; `Esc` đóng; đóng trả focus về nút kính lúp (dữ kiện của overlay-dialog).

## 11. Rủi ro hiệu năng từ thiết kế
- Mỗi gõ có thể gọi API gợi ý: cần debounce (không phải thiết kế, ghi nhận rủi ro số request).
- Lưới ảnh 4:5 nhiều thẻ: ảnh dưới màn hình đầu cần `loading=lazy` và kích thước cố định theo tỉ lệ để tránh CLS (thẻ có chiều cao khác nhau do tên dài: chiều cao hàng đổi khi kết quả về).
- Backdrop blur 12 px và panel rộng 600 phủ trang (đã có ở overlay-dialog; chi phí GPU trên thiết bị yếu).
- Đổi tab và kết quả mới thay toàn bộ lưới: nguy cơ xê dịch bố cục và mất focus nếu thay DOM.
- Swatch nhiều chấm mỗi thẻ: nhiều phần tử DOM nhỏ (≤ 5 mỗi thẻ ở ảnh).

## 12. Chưa ánh xạ / Câu hỏi cho designer
Chưa ánh xạ: (1) nền khối chữ thẻ #ECEBE9; (2) nền nút đóng #EDEDED (lặp cart-drawer); (3) màu placeholder #8D8D8D (token placeholder không rõ); (4) nền viên thuốc "+n" swatch; (5) preset chữ cho query/tab/tên/giá (chưa đối chiếu). Tổng 5.

Câu hỏi (mặc định đề xuất trong ngoặc):
1. Trạng thái "chưa nhập" có hiện Popular searches và Featured products như setting (ảnh 01 để trắng)? Bố cục thế nào? (mặc định: hiện; popular searches = danh sách liên kết chữ, featured = lưới thẻ giống kết quả). Và `search_empty_collection` trong CSV có còn dùng không, hay panel dùng "Featured products" chọn tay?
2. Mobile (375/768): panel 100%, số cột lưới (1 hay 2), thanh tab có cuộn ngang không? (mặc định: 100% rộng, 2 cột, tab cuộn ngang)
3. Nền thẻ #ECEBE9 có phải token scheme nào (scheme 4)? Màu giá #6F6F6E và placeholder #8D8D8D: dùng token nào để đạt 4,5:1? (mặc định: giá `text-secondary`; placeholder `text-secondary`)
4. Tab COLLECTIONS và PAGES hiển thị gì (có ảnh không, có số lượng không)? Có tab bài viết (articles) và gợi ý truy vấn (query suggestions)? Số kết quả tối đa mỗi tab, có nút "View all results"? Phần còn lại của panel setting (ảnh cắt)? (mặc định: collections/pages dạng danh sách chữ liên kết, không tab articles, tối đa 10, có "View all" dạng liên kết tới `/search`)
5. Enter làm gì (đi trang `/search?q=`)? Có nút submit và nút xóa truy vấn? (mặc định: Enter đi `/search`, có nút xóa chữ)
6. Section "Search drawer" có block con không? Scheme dùng setting riêng hay chung `drawer_color_scheme`? (mặc định: không có block, setting scheme riêng như panel)
7. Chữ in hoa (query gõ, tên sản phẩm) do CSS hay nội dung? (mặc định: CSS `text-transform: uppercase` cho cả hai)
8. Nút đóng 28x28 nền #EDEDED hay 36 và `bg-secondary`? (mặc định: như cart-drawer Q8)
9. Ảnh 01 và 02 khác tỉ lệ chụp (kẻ 69 vs 74, panel 600 vs 593): số nào đúng? (mặc định: thanh trên 72 như cart-drawer, panel 600)
10. Font, size, tracking cho query/tab/tên/giá thuộc preset nào? (mặc định: preset nhỏ in hoa như tab/nhãn của cart-drawer)
11. Hover thẻ/tab, focus-visible, chuyển động khi đổi tab/gõ, skeleton khi tải, trạng thái rỗng "No results", lỗi: chưa có thiết kế. (mặc định: hover = đổi ảnh thứ hai nếu có, focus ring theo base.css, skeleton xám theo tỉ lệ 4:5, câu "No results for “q”" kèm gợi ý)
12. Vùng chạm tab (≥ 24 cao?) và dấu hiệu focus của ô nhập không viền. (mặc định: tab cao ≥ 32 qua padding, focus = gạch chân đậm)
13. Swatch trên thẻ: giới hạn 4 chấm + "+n", có bật/tắt được trong setting không, chữ "+n" nền gì? (mặc định: bật, tối đa 4 chấm)
