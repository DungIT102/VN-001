# Kế hoạch: product-card-hover (PRD-08c, mã tạm) — thẻ sản phẩm mới

## 0. Biên bản chốt
- 2026-12-11 (sau T01b, người dùng "ok"): (1) tách lưới size ra `snippets/product-card-sizes.liquid` (LiquidComplexity 132>120 ở product-card; §0.5 luật 1); snippet mới sở hữu CSS lưới (`{% stylesheet %}` riêng, tầng 3) → T02b viết ở đó. (2) Icon cố định `plus`/`zoom-in`; `card_quick_add_icon`/`card_quick_view_icon` chưa đọc, chờ SVG (FR-PCH-1).
- 2026-12-11 (T03, người dùng "ok"): AC-T03-P2 vế 5 trượt 2 lần (long task 50–65 ms CPU ×4 khi chèn ảnh vùng; JS ~6 ms, còn lại render) → A: css-builder thử `contain` trên khung ảnh vùng (0 B JS), đo lại ×3; vẫn trượt thì D: AC vế 5 đo ở CPU ×1, ngưỡng ×4 thành nợ đo lại ở T06 cùng INP.
- 2026-12-11 (T04, người dùng "có nới trần nhé"): trần `product-card.js` 3.151 → 3.300 B min (+149 B, ~+60 B gzip) cho trạng thái T04 + mục (s); tổng JS theme vẫn phải ≤ 16 KB gzip (đo lại ở T06).
- 2026-12-11 (T04, người dùng "ok"): trần CSS thẻ (product-card + product-card-sizes) 13.150 → 13.600 B min; đo T04 13.582 B (3 chấm so le, reduced-motion/forced-colors, dòng lỗi phủ tuyệt đối).
- 2026-12-11 (T02b, lead quyết theo Biên bản mặc định 2): lỗi markup lộ ở T02b → thêm `color-{{ quick_add_scheme }}` trên `.product-card__action` (1 dòng) + nền transparent; T02b được sửa luật `.product-card__icons` (pointer-events qua biến, cột phủ ngang khi có lưới) để lưới không chặn hover vùng ảnh.
- 2026-12-11, người dùng "A + 3 mặc định". Spec: `docs/specs/product-card-hover.md` (nguồn ảnh `Desktop/Sources/product-card-new-*` + trang mẫu, không Figma).
- 2026-12-11 (mốc template): AC-T06-P3 hover lần đầu CPU ×4 đo 4–5 long task 50–83 ms/lượt (render ảnh chèn, JS 5–8 ms). Người dùng chọn A: chấp nhận nợ, đóng AC có ghi chú (không vào Lighthouse/INP). Không làm phương án chèn từng ảnh mỗi khung hình (+0,1 KB JS).
- 2026-12-11 (FIX-13 `fix-size-grid`, người dùng "ok"): lưới size cách mép trái/phải 12px như icon quick view (mép phải thẳng icon); 5 cột bằng nhau, ô KHÔNG giãn, hàng thiếu ô căn theo setting có sẵn `card_content_alignment` (left|center, `--stf-card-content-align`), không thêm setting mới (bỏ "căn đều": mâu thuẫn ô bằng nhau; căn phải để sau nếu cần, phương án B setting toàn cục); ô cao 36px (`--stf-size-36`, bằng icon) ở mọi thiết bị; bỏ padding-inline trong ô để bớt cắt "XXS" ở 375. Mất chấp nhận: 2 hàng + icon che ~120px ảnh mobile khi lưới hiện.
- 2026-12-11 (FIX-14 `fix-card-buttons`, người dùng "ok chốt theo mặc định"): (1) ô size cao 32px (`--stf-size-32`, thay 36 của FIX-13); (2) ô size, icon quick view, "+": bỏ viền đen + quầng trắng, thay bóng `--stf-shadow-sm`; viền giữ độ dày nhưng trong suốt để forced-colors tự vẽ ranh giới (loại B "không bóng": nút trắng chìm vào ảnh nền trắng); (3) swatch chưa chọn bỏ viền trắng đậm, chỉ còn vòng mờ 1px (giữ màu nhạt thấy được trên nền trắng, WCAG 1.4.11; loại "không gì"); swatch đang chọn giữ vòng rõ; (4) ô size hết hàng: chữ mờ ~40% (trộn chữ với nền scheme), giữ gạch ngang, con trỏ not-allowed, không đổi khi hover (WCAG 1.4.3 miễn phần tử vô hiệu; loại nền xám / gạch chéo). Mất chấp nhận: chữ mờ khó đọc hơn trên ảnh tối.
- **A (chọn): HTML/CSS là chính, dùng lại JS có sẵn.** Vùng hover ≤ 5 bằng CSS `:has(:hover)`; ảnh 2..5 trong `<template>`, nạp theo ý định bằng `fillSlides` có sẵn của `product-card.js`; lưới size là form thật do máy chủ render; thêm giỏ qua `window.productCardQuickAdd`; 3 chấm bằng CSS. Được: JS +0,2–0,4 KB, chạy được không JS / cảm ứng / bàn phím. **Mất (chấp nhận):** DOM +~13 node mỗi thẻ có lưới (~300/trang 24 thẻ) — chốt sau lần đo đầu; nếu A/B Perf mobile tụt có ý nghĩa so `dev` → chuyển lưới sang `<template>` (B) không làm lại phần khác.
- **B (dự phòng):** lưới trong `<template>` nạp theo ý định: DOM lúc tải +0 nhưng cảm ứng cần IntersectionObserver (+~0,5 KB JS), mất thêm giỏ khi không JS.
- **Loại:** JS `pointermove` tính vùng (JS chạy liên tục khi rê chuột; CSS làm được).
- Ràng buộc người dùng (12-11, không bàn lại): spec §1.1 mục 1–7 (≤ 5 vùng, 1 ảnh không chia; bỏ mũi tên; icon trên = quick view, icon dưới "+" = thêm giỏ khi đúng 1 biến thể; 2–10 size → lưới 2 dòng thay icon dưới, > 10 → chỉ quick view; cảm ứng luôn hiện icon/lưới, không vùng, chỉ ảnh 1; Tab vào thẻ hiện icon/lưới, vùng trang trí; "Size" = option tên Size không phân biệt hoa thường, có màu+size thì size của màu đang chọn hoặc màu đầu còn hàng, size hết hàng gạch + disabled, nhiều biến thể không có Size → chỉ quick view). Bỏ nút "Add to cart"/"Choose options"/"Sold out" chữ.
- 3 mặc định "ok": (1) không có trạng thái "đã chọn"; ô đang thêm nền đậm + 3 chấm nhảy (reduced-motion: đứng yên); thành công: ô về chữ size + cart drawer mở; lỗi: dòng chữ nhỏ qua vùng thông báo; size hết hàng gạch ngang + disabled; sản phẩm hết hàng toàn bộ: ẩn "+" và lưới, giữ badge. (2) Ô size và icon dùng color scheme của `card_quick_add_color_scheme` / `card_quick_view_color_scheme` (không mã màu riêng CM1–CM4); viền 1px đạt ≥ 3:1 trên mọi ảnh; vòng focus 2px. (3) Giữ swatch, vendor, rating theo setting; ô size cao 24 px (AA); `card_secondary_image_hover` chỉ còn tác dụng khi `card_image_hover_zones` tắt.
- Còn mở (không chặn, gửi designer): spec §12.2 Q1–3, Q5 chu kỳ 3 chấm, Q9–11, Q13, Q15–16, Q19; mặc định token có sẵn.
- 2026-12-11 (FIX-15 `fix-swatch-default`), người dùng "ok" phương án A: khi tải, radio swatch của màu biến thể `selected_or_first_available_variant` được `checked` (viền hiện ngay) NẾU ảnh đầu của thẻ khớp màu đó (featured_media của biến thể = ảnh đầu, hoặc alt/tên file ảnh đầu chứa tên màu như luật khớp ảnh swatch); không khớp, màu không có swatch hoặc bị ẩn sau "+n" thì không chọn sẵn. 0 JS. Bỏ: B (không đối chiếu ảnh: viền sai màu), C (giữ trống).
- 2026-12-12 (FIX-16 `fix-swatch-first`, THAY FIX-15), người dùng "ok" cách 1: sản phẩm có ≥ 2 màu swatch → radio của màu biến thể `selected_or_first_available_variant` luôn `checked` khi tải (không xét ảnh; khớp lưới size); chỉ 1 màu → không checked/không viền; màu mặc định bị ẩn sau "+n" → không checked. Bỏ khối đối chiếu ảnh FIX-15. Bỏ: cách 2 (luôn ô đầu: lệch lưới size khi màu đầu hết hàng → thêm nhầm màu). Mất chấp nhận: ảnh đầu khác màu thì viền lệch ảnh (merchant sắp ảnh).
- 2026-12-11 (sau C2), người dùng "ok": giữ phương án A dù Perf collection mobile 89–91 (nợ mốc template); >250 biến thể đổi màu thì ẩn lưới; template swatch 12,5 KB + tách variant-map dời mốc template.

## 1. AC của block
- C1 Cho trước collection, chuột: Khi hover ảnh thẻ có n ảnh (2 ≤ n ≤ 5), Thì ảnh chia n vùng dọc, vùng dưới con trỏ hiện ảnh tương ứng + vạch dưới chân; n = 1 không chia; không mũi tên; bấm vùng mở trang sản phẩm.
- C2 Khi hover/Tab vào thẻ, Thì hiện icon quick view (mở quick view PRD-14) và: đúng 1 biến thể → icon "+" thêm giỏ; 2–10 size → lưới size 2 dòng; > 10 size hoặc không có option Size → chỉ icon quick view. Cảm ứng (`hover: none`): luôn hiện, không vùng, chỉ ảnh 1.
- C3 Bấm ô size còn hàng: ô hiện 3 chấm, thêm đúng biến thể (màu đang chọn + size), thành công mở cart drawer; lỗi hiện dòng thông báo; size hết hàng gạch + disabled; không JS: form gửi `/cart/add` vẫn thêm được.
- C4 (perf) Trang collection lúc tải: 0 ảnh 2..5 bị request trước tương tác; JS lúc tải ≤ `dev` + 0,4 KB min (ưu tiên giảm nhờ bỏ `carousel-slider.js` khỏi thẻ); DOM tăng ≤ 15 node/thẻ có lưới; CLS hover/thêm giỏ = 0; Lighthouse collection mobile không hồi quy có ý nghĩa so `dev` (A/B xen kẽ, như PRD-14 T06).
- C5 (a11y) axe 0 mọi mức ở 375/1440 (nghỉ, hover, Tab, đang thêm, lỗi); lưới là `fieldset` + `legend` (ẩn trực quan) gồm `<button>` có tên "Size: M, add to cart"-kiểu khóa `t`; vùng ảnh `aria-hidden` + `tabindex="-1"`; ranh giới ô/icon ≥ 3:1, focus ≥ 3:1 và không bị che; vùng chạm ≥ 24×24; reduced-motion; forced-colors thấy ô/disabled/focus.
- C6 Ranh giới: setting `card_quick_add_show` / `card_quick_view_show` / `card_image_hover_zones` tắt thì phần tương ứng biến mất, không lỗi console; PRD-14 quick view vẫn mở từ icon.
- Issue 5W1H: khách trên lưới collection xem nhanh ảnh theo vùng và thêm size trực tiếp, để bớt bấm vào trang sản phẩm, bằng HTML/CSS + JS sẵn có.

## 2. File và chủ sở hữu
| File | Việc | Chủ | Tầng |
|---|---|---|---|
| `snippets/product-card.liquid` | SỬA markup: vùng ảnh, ảnh 2..5 `<template>`, icon quick view / "+", form lưới size, bỏ nút chữ + mũi tên carousel; swatch template mang ảnh ≤ 5 + lưới của màu | liquid-builder | 01, 02 |
| `snippets/product-card-sizes.liquid` (mới 12-11) | markup lưới size (form/fieldset/legend/nút) dùng cho lưới chính + template swatch; `{% stylesheet %}` lưới, 3 chấm | liquid-builder (01b), css-builder (02b, 04) | 01, 02, 04 |
| `snippets/product-card.liquid` `{% stylesheet %}` | vùng, vạch, icon, lưới, 3 chấm, trạng thái | css-builder | 02, 04 |
| `assets/product-card.js` | `fillSlides` cho ảnh vùng; lưới gọi `productCardQuickAdd`; đổi màu thay lưới; trạng thái ô | js-builder | 03, 04 |
| `sections/main-collection.liquid` | chỉ nếu tham số render đổi | liquid-builder | 01 |
| `locales/en.default.json` | khóa `product_card.*` mới (legend, tên ô, icon), bỏ khóa nút chữ không dùng | liquid-builder | 01, 05 |
| `templates/index.qa-product-card-hover.json` (gitignored) | fixture | liquid-builder | 01 |
Không động: `snippets/carousel.liquid`, `assets/carousel-slider.js` (vẫn dùng ở slideshow), `assets/quick-view.js`, `config/*` (dùng setting có sẵn).

## 3–4. Cây block / Schema
Không block, không setting mới. Dùng lại: `card_image_hover_zones`, `card_secondary_image_hover`, `card_quick_add_show/_icon/_color_scheme`, `card_quick_view_show/_icon/_color_scheme`, `card_content_alignment`, `card_image_ratio`, swatch/vendor/rating hiện có. Ngưỡng 10 size, 2 dòng, tên "Size" cố định (ràng buộc người dùng).

## 5. Hợp đồng DOM
- Vùng: `<a class="product-card__zone" href="{{ product.url }}" aria-hidden="true" tabindex="-1">` × n trong `.product-card__media` (n = số ảnh ≤ 5, chỉ khi `card_image_hover_zones` và n ≥ 2); ảnh k là `.product-card__zone-image` thứ k (1 eager theo setting LCP hiện có, 2..n trong `<template>`).
- Icon: `a.product-card__icon--quick-view[data-quick-view]` (href sản phẩm, tên `t`); "+" là `button` trong `form[data-product-card-form]`.
- Lưới: `form.product-card__sizes[data-product-card-form]` > `fieldset` > `legend.visually-hidden` + `button[name=id][value=<variant id>]` × ≤ 10; hết hàng `disabled` + class `--sold-out`; trạng thái `data-loading` trên ô đang thêm; vùng `role=status` hiện có giữ cho thông báo.
- Swatch: template của màu chứa ảnh ≤ 5 và lưới size của màu đó.

## 6. CSS (tầng)
Tất cả tầng 3 trong `{% stylesheet %}` của `snippets/product-card.liquid` (snippet sở hữu markup). Hover chỉ trong `@media (hover: hover)`; hiện icon/lưới bằng `opacity`/`transform`; 3 chấm keyframes transform; `prefers-reduced-motion` tắt; màu qua `color-{scheme}` + `--stf-scheme-*`; CM5–CM10 → token thời lượng/easing/space có sẵn, thiếu thì `docs/foundation-requests.md`.

## 6b. Module và trách nhiệm
| Đơn vị | Trách nhiệm | Giao diện |
|---|---|---|
| `snippets/product-card.liquid` | markup + CSS một thẻ | tham số `{% doc %}` hiện có (+ `quick_view`) |
| `product-card.js` loader | nạp ảnh `<template>` theo ý định, thêm giỏ (`productCardQuickAdd`), lưới/swatch | `data-product-card-form`, `data-quick-view`, `window.productCardQuickAdd` |
| `quick-view.js` (PRD-14, không sửa) | một phiên quick view | mở từ `a[data-quick-view]` |
Không tách file JS mới (thêm request).

## 7. Hợp đồng JS
Không custom element mới. Listener cấp document hiện có (pointerenter/focusin/submit). Lưới submit → `productCardQuickAdd.add` với opener = ô; ô `data-loading` + `aria-disabled` khi đang thêm. Không JS: submit thường tới `/cart/add`.

## 8–9. Ảnh và ngân sách
Ảnh 1 theo setting LCP hiện có; 2..5 `<template>` → 0 request lúc tải. CSS: hiện 10.646 B min — trần ước tính +2,5 KB (chốt sau lần đo đầu, §14). JS `product-card.js` 2.751 min/1.100 gzip → trần +0,4 KB min; nếu thẻ không còn cần `carousel-slider.js` thì trang collection bớt ~1,9 KB gzip. DOM ≤ +15 node/thẻ có lưới. CLS 0.

## 10. Phạm vi ảnh hưởng
`snippets/product-card.liquid` + `assets/product-card.js` dùng chung: `sections/main-collection.liquid` (production), quick-view PRD-14 (`data-quick-view`, `productCardQuickAdd`), fixture `qa-product-card`. Kiểm lại: quick view mở từ icon, cart drawer, `/cart`.

## 11. Kiểm thử
Fixture `?view=qa-product-card-hover` (1 ảnh, 2–5 ảnh, 1 biến thể, 2–10 size, > 10 size, không option Size, màu+size, size hết hàng, hết hàng toàn bộ); 375 cảm ứng / 1440 chuột; Chromium + Firefox; reduced-motion, forced-colors; baseline ảnh FIX-11 (`tools/qa/product-card-swatch-fix11-baseline.cjs`) để so hồi quy; A/B Lighthouse mobile so `dev`.

## 12. Rủi ro
Perf mobile collection đang 89–91: theo dõi bằng A/B (C4); vượt → phương án B cho lưới. Dữ liệu store: màu chưa gán ảnh biến thể → vùng theo ảnh sản phẩm chung (người dùng sửa alt/ảnh biến thể trong admin).
