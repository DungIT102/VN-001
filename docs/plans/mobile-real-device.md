# Kế hoạch: mobile-real-device (FIX-34)

## 0. Biên bản chốt
| Ngày | Quyết định | Được / Mất được chấp nhận |
|---|---|---|
| 2026-12-22 | Người dùng "Chấp nhận" cả 3 phần dưới đây, sau khi thử theme trên iPhone 8 Plus (2 ảnh chụp). | Xem từng phần |
| 2026-12-22 | **Phần 1:** dưới 48em thanh thông báo chỉ hiện Heading, ẩn Text. | Được: thanh một dòng. Mất: Text không hiện trên thanh ở mobile; vẫn có trong bảng mở bằng mũi tên (xem dòng "đổi hướng"). |
| 2026-12-22 | **Phần 1, ca trống Heading:** nguyên văn "Nếu trường hợp bỏ trống heading thì trường hợp này không hiển thị ở trên tất cả các thiết bị". Thông báo trống Heading không render ở đâu (thanh, slide, bảng danh sách, số đếm), mọi viewport. Thay đề xuất cũ của lead (vẫn hiện Text). | Được: quy tắc đơn giản, không có thanh trống. Mất: thông báo chỉ có Text đang hiện ở desktop sẽ biến mất. |
| 2026-12-22 | **Phần 1, đổi hướng (người dùng "Chốt", theo ảnh 3.jpg, 4.jpg cùng thư mục):** dưới 48em thanh có một HAY nhiều thông báo đều có mũi tên mở bảng đầy đủ. Mũi tên ở vị trí cố định bên phải, cạnh nút tạm dừng, không chạy theo độ dài Heading; Heading ở giữa. Mặc định đã chốt: (1) một thông báo không có Text thì không có mũi tên, không có bảng; (2) từ 48em giữ nguyên, thanh đơn không có mũi tên; (3) giữ font Heading hiện tại. | Được: thanh một dòng mà Text vẫn đọc được, hết rủi ro WCAG 1.4.10/1.4.4 mà a11y-auditor nêu; dùng lại overlay-dialog, 0 JS mới. Mất: thêm DOM cho bảng khi có đúng một thông báo có Text. |
| 2026-12-22 | **Phần 2:** dot slideshow dọc (Controls position Right): thêm `writing-mode` trên `::before`/`::after` của dot. | Sửa đúng nguyên nhân (Safari cũ ép `writing-mode` ngang cho `button`), không đổi markup, không JS. |
| 2026-12-22 | **Phần 3:** dưới 48em thẻ sản phẩm bỏ nút quick view và lưới size; "+N" màu sang trang sản phẩm. Nút giỏ của sản phẩm một biến thể GIỮ. | Được: ảnh thoáng, ít nút. Mất: sản phẩm nhiều biến thể phải vào trang sản phẩm mới thêm vào giỏ. |

Lead tự quyết khi ghi kế hoạch (báo người dùng): thêm một dòng `info` cho setting Heading, để merchant biết thông báo trống Heading sẽ bị ẩn.

## 1. AC của block
- AC-F34-1 (N): Cho thông báo có Heading và Text – khi xem ở 375 và 414 – thì thanh chỉ hiện Heading; ở 768 và 1440 hiện cả hai như trước.
- AC-F34-2 (N): Cho thông báo trống Heading (có hoặc không có Text) – khi render – thì không có slide, không có mục trong bảng, không được đếm; còn 1 thông báo hợp lệ thì render dạng đơn, còn 0 thì không có thanh.
- AC-F34-2b (N/A): Cho đúng 1 thông báo có Text – dưới 48em – thì có mũi tên, bấm (chạm, Enter) mở bảng một mục đủ Heading, Text, link; Escape đóng, focus về mũi tên. Không có Text thì 0 mũi tên, 0 bảng. Từ 48em mũi tên của thanh đơn ẩn và không nhận Tab.
- AC-F34-2c (N): Dưới 48em mũi tên nằm cùng một hoành độ ở mọi slide đang đứng yên, bất kể độ dài Heading, ở giữa vùng chữ và nút tạm dừng; tâm chữ Heading trùng tâm thanh. Từ 48em không đổi.
- AC-F34-3 (N): Slideshow Controls position Right: vạch dot nằm dọc, không tràn khung, kể cả khi `button` bị ép `writing-mode: horizontal-tb` (giả lập Safari cũ); Bottom và trình duyệt mới không đổi hình học.
- AC-F34-4 (N): Dưới 48em thẻ sản phẩm không hiện quick view và lưới size (mọi số cỡ, kể cả sau khi đổi swatch); nút giỏ của sản phẩm một biến thể còn và thêm được vào giỏ. Từ 48em không đổi.
- AC-F34-5 (N): Dưới 48em bấm "+N" thì điều hướng sang trang sản phẩm, không mở quick view, không tải `quick-view.js`. Từ 48em vẫn mở quick view.
- AC-F34-6 (A): axe 0 vi phạm ở 375 và 1440 trên thanh thông báo, slideshow, lưới thẻ; phần tử ẩn không nhận Tab; tên truy cập của "+N" đúng với hành vi ở cả hai viewport.
- AC-F34-7 (P): không thêm request lúc tải; CLS do 3 phần này = 0; Lighthouse mobile home và collection ≥ 91, A11y 100 (đo ở T06).
- AC-F34-8 (N, CHỜ NGƯỜI): người dùng xem lại 3 phần trên iPhone 8 Plus thật.

## 2. File và tầng
| File | Chủ sở hữu | Việc |
|---|---|---|
| `sections/announcement-bar.liquid` | liquid-builder (điều kiện, schema `info`), css-builder (ẩn Text) | Phần 1 |
| `locales/en.default.schema.json` | liquid-builder | khóa `announcement_bar.block.heading.info` |
| `snippets/carousel.liquid` | css-builder | Phần 2 |
| `snippets/product-card.liquid` | liquid-builder, css-builder | Phần 3 |
| `snippets/product-card-sizes.liquid` | css-builder | Phần 3: gỡ luật 3 cột mobile đã chết |
| `assets/product-card.js` | js-builder | Phần 3: "+N" |
| `locales/en.default.json` | liquid-builder | Phần 3: nhãn "+N" |

Không động tới: `sections/site-header.liquid`, `snippets/header-nav.liquid`, `config/*`, `sections/*-group.json`, `templates/*.json` (thay đổi chưa commit của người dùng); vùng nền tảng.

Gợi ý chia, mỗi phần một nhánh: t01 thông báo · t02 dot slideshow · t03 thẻ sản phẩm.

## 3. Hướng làm
**Phần 1.** Điều kiện hợp lệ ở cả ba vòng lặp (đếm, slide, danh sách) đổi thành chỉ xét Heading. Các `if heading != blank` bên trong thành thừa thì gỡ. CSS ẩn `.announcement-bar__text` dưới 48em, chỉ tác động lên thanh, không lên `.announcement-bar__list-text`. Lề `margin-inline-end` của Heading về 0 khi Text ẩn.
- Bảng: nội dung danh sách (`bar_list`) và lời gọi `overlay-dialog` dùng CHUNG cho cả hai dạng, điều kiện là có ≥ 2 thông báo hợp lệ, hoặc 1 thông báo có Text. Không chép danh sách lần hai. Nút mũi tên cũng cùng một markup (`.announcement-bar__more`, `command="show-modal"`).
- Bố cục dưới 48em: lưới ba cột đối xứng trong slide và trong thanh đơn (cột trống rộng bằng mũi tên | chữ | mũi tên), để chữ ở giữa và mũi tên ở mép phải. Chỉ CSS trong section, không sửa `carousel`. Mũi tên nằm trong slide nên khi đang trượt nó đi cùng slide; đứng yên thì cùng một chỗ.
- Thanh đơn từ 48em: mũi tên `display: none`.

**Phần 2.** Đặt `writing-mode: vertical-lr` lên `::before` và `::after` của `.carousel__dot` trong `.carousel--controls-end`. Kích thước logic và `inset-inline-start` của pseudo-element khi đó tính theo trục dọc, bất kể `button` tính ra gì. Không đổi `clip-path`, `translate`, nhịp chuyển động.

**Phần 3.**
- CSS dưới 48em: ẩn `.product-card__icon--quick-view` và `.product-card__sizes`. Cụm icon không để lại khoảng trống thừa; nút giỏ giữ đúng vị trí góc.
- Lưới size ẩn hết ở mobile nên các phần sau thành code chết, phải gỡ: `mobile_size_grid_max`, class `product-card--sizes-many` và luật của nó, luật 3 cột trong `product-card-sizes`, chú thích liên quan.
- JS: trong hàm `qv` của `assets/product-card.js`, dưới 48em trả về sớm (cả prefetch lẫn click) để link chạy như link thường. Dùng `matchMedia` cùng ngưỡng với CSS, đọc lúc có sự kiện.
- Nhãn "+N": dùng một câu trung tính đúng cho cả hai hành vi (ưu tiên khóa `swatch_more_view` sẵn có); gỡ khóa và biến không còn dùng.

## 4. Setting
Không thêm setting. Setting quick view, quick add, swatch toàn cục vẫn quyết định ở desktop; ở mobile việc ẩn là cố định theo thiết kế.

## 5. CSS: nhà của quy tắc
Mọi luật ở tầng 3/4, trong `{% stylesheet %}` của chính file sở hữu markup. Chú thích đặt trong `{% comment %}` trên thẻ. Không `!important`, không `{% style %}` mới.

## 6. Module và trách nhiệm (§0.5)
Không thêm file, không thêm request. `product-card.js` giữ hợp đồng `a[data-quick-view]` (vẫn cập nhật href theo swatch); không truy vấn class nội bộ để phân biệt "+N".

## 7. Ngân sách (ước tính, chốt sau lần đo đầu)
Phần 1: CSS ≤ 650 B min so với HEAD, thêm DOM của một dialog khi có đúng 1 thông báo có Text. Phần 2 và 3: CSS ≈ 0 hoặc giảm. JS thêm < 100 B. DOM ngoài phần 1 không tăng. LiquidComplexity của product-card không tăng.

## 8. Phạm vi ảnh hưởng
- `carousel`: slideshow, announcement-bar, gallery sản phẩm (`_product-media`, 2 nơi), quick-view. Chỉ nơi dùng `controls-end` được phép đổi.
- `product-card`: main-collection, product-recommendations, mọi trang dùng chúng.
- `announcement-bar`: mọi trang (header group). Ba thông báo hiện có của người dùng đều có Heading nên không mất cái nào.

## 9. Kiểm thử
Viewport 375, 414, 768, 1440; Chromium và WebKit. WebKit của Playwright là bản mới nên Phần 2 phải ép `writing-mode: horizontal-tb` lên `button` để giả lập lỗi (U2: FAIL trước, PASS sau). Lưới thẻ: `/collections/qa-test` (1 biến thể, 2 màu, 6/7/10 cỡ, > 250 biến thể). Mọi lượt đặt `QA_NO_POPUP=1`.

## 10. Rủi ro
- `docs/plans/product-card-refine.md` (PRD-08d) đã chốt lưới size mobile 3 cột ≤ 6 và "+N" mở quick view; FIX-34 thay hai điểm đó ở dưới 48em.
- Script `tools/qa` kiểm lưới size ở 375 sẽ lỗi thời: coi là đổi theo thiết kế, không phải hồi quy.
