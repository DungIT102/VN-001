# product-card.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-card.liquid`
Liên quan: [product-card-sizes-liquid.md](product-card-sizes-liquid.md) · [product-card-js.md](product-card-js.md) · [quick-view-js.md](quick-view-js.md) · [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [carousel-liquid.md](carousel-liquid.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [product-badges-liquid.md](product-badges-liquid.md) · [sale-label-liquid.md](sale-label-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [settings-data-json.md](settings-data-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · spec `docs/specs/product-card.md` · kế hoạch `docs/plans/product-card.md` · báo cáo `docs/reports/product-card.md` · PRD-08b: `docs/plans/product-card-swatch.md`, `docs/reports/product-card-swatch.md` · PRD-08c (mã tạm): spec `docs/specs/product-card-hover.md`, kế hoạch `docs/plans/product-card-hover.md`, task `docs/tasks/product-card-hover.md`, báo cáo `docs/reports/product-card-hover.md` · PRD-08d: kế hoạch `docs/plans/product-card-refine.md`, task `docs/tasks/product-card-refine.md`, báo cáo `docs/reports/product-card-refine.md` (không có spec Figma: Biên bản chốt là nguồn sự thật)

Snippet thẻ sản phẩm. Viết tay. Không có schema và không có setting riêng: nó đọc setting TOÀN CỤC `settings.card_*` và `settings.badge_*`. Nó nằm trong `<li>` do nơi gọi dựng. Từ PRD-08c (code ở f74f514) thẻ có: ảnh chia thành tối đa 5 **vùng hover**, badge, nhóm radio màu, vendor, tên, giá, rating, icon kính lúp (quick view) và icon "+" hoặc **lưới size** (thêm giỏ). Thẻ KHÔNG còn nút chữ "Add to cart"/"Choose options"/"Sold out" và KHÔNG còn carousel dọc. Hành vi nằm ở [product-card-js.md](product-card-js.md); markup lưới size nằm ở [product-card-sizes-liquid.md](product-card-sizes-liquid.md).

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt §0 của `docs/plans/product-card-hover.md` (PRD-08c), `docs/plans/product-card-swatch.md` (PRD-08b), `docs/plans/product-card.md` (PRD-08). Không có generator ghi đè.
- Thẻ đọc biến CSS do `snippets/css-variables.liquid` sinh (`--stf-card-image-aspect-ratio`, `--stf-card-content-align`, `--stf-card-swatch-*`, `--stf-card-radius-factor`, `--stf-badge-radius-factor`). File nền tảng là của chủ dự án; thẻ chỉ đọc.
- **Lệch đã biết (nền tảng), ĐÃ ĐÓNG ở FIX-31 (2026-12-18):** trước đó `css-variables.liquid` chưa `assign` `--stf-card-radius-factor` và `--stf-badge-radius-factor`, nên ảnh và badge luôn vuông. Nay hai biến có giá trị số (0 / 1 / 9999 cho badge): xem mục 1.9 và [css-variables-liquid.md](css-variables-liquid.md) mục 1b. Ghi chú cũ ở [foundation-requests.md](foundation-requests.md) mục "PRD-08 product-card (T02)" lỗi thời.
- **Trần CSS (product-badges-more, 2026-12-26, mới nhất):** phần THÊM của ba file nhãn, thẻ và giá ≤ 1,5 KB (người dùng duyệt 2026-12-26, nâng từ 1,4). Đo: +1.451 B min; chi tiết ở mục 1.14.
- **Trần CSS thẻ (PRD-08d, lịch sử):** 14.400 B min cho `product-card.liquid` + `product-card-sizes.liquid`; đo 14.396 B (báo cáo, T02-P1). Chuỗi: 13.600 (PRD-08c) → 14.300 → 14.400 (mục 1.8). Còn dư 4 B: thêm CSS vào hai snippet này phải báo lead.
- **Trần CSS thẻ (PRD-08c, lịch sử):** 13.600 B min cho `product-card.liquid` + `product-card-sizes.liquid` cộng lại; đo 13.536 B (báo cáo nghiệm thu). Trước PRD-08c: trần 10.650 B (đo 10.646 B).
- **Tên cũ → tên mới (PRD-08c). Code viết tay theo tên cũ KHÔNG báo lỗi, chỉ ra sai kết quả:**

| Cũ (PRD-08/08b/14) | Mới | Ghi chú |
|---|---|---|
| `card_action` (`none/add/options/sold_out`) | `has_quick_add`, `has_size_grid`, `can_add_to_cart`, `has_quick_view` | Biến Liquid cũ không còn |
| `has_carousel`, `carousel_count`, `.product-card__carousel`, `render 'carousel'` | `has_zones`, `zone_count`, `max_zones = 5`, `.product-card__zones` > `a.product-card__zone` | Thẻ không còn gọi `carousel.liquid` |
| `a.product-card__button--options[data-quick-view]` | `a.product-card__icon--quick-view[data-quick-view]` | Điểm mở quick view đổi từ nút chữ sang icon |
| nút `.product-card__button` "Add to cart" / "Sold out" | `button.product-card__icon--add` ("+") hoặc `button.product-card__size` (lưới) | Hết hàng toàn bộ: ẩn "+" và lưới, giữ badge |
| `.carousel__slide > template` | `.product-card__zone-image > template` | JS `product-card.js` đổ ở `pointerenter` (mục 3 của js doc) |
| khóa `product_card.add_to_cart`, `choose_options`, `choose_options_named` | đã XÓA | Khóa mới: `quick_view_named`, `size_add_named`, `size_sold_out_named` |

- Hợp đồng DOM (mục 3) là hợp đồng với `product-card.js` và `quick-view.js`: đổi tên `data-product-card`, `data-product-card-form`, `.product-card__status`, `data-quick-view`, `.product-card__zone-image > template`, `.product-card__action` là gãy JS mà không báo lỗi.

## 1. Quyết định kiến trúc

### 1.1 Snippet đọc setting toàn cục, không phải block (Biên bản `docs/plans/product-card.md` §0)
- **Vấn đề:** thẻ sản phẩm dùng ở nhiều nơi (collection, search, featured), cấu hình phải giống nhau.
- **Giải pháp:** chọn A, snippet `snippets/product-card.liquid`, setting `card_*` toàn cục, CSS tầng 3 trong `{% stylesheet %}`.
- **Ưu:** một chỗ cấu hình; không `{% style %}` mỗi thẻ (setting → class modifier như `product-card--lines-2`).
- **Nhược:** CSS đi theo trang có thẻ (mục 7); mỗi thẻ in markup đầy đủ.
- **Cách khác đã cân nhắc** (lý do loại lấy từ Biên bản: "Loại B (static block): setting toàn cục, khó dùng ở search"):

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **A snippet (chọn)** | Dùng ở cả search; setting toàn cục | Không có setting theo instance | Có |
| B static block | Chỉnh trong editor theo block | Setting toàn cục khó đọc; khó dùng ở search | Không (theo Biên bản) |

### 1.2 Điều khiển ảnh: vùng hover thay cho carousel dọc (PRD-08c; thay quyết định cũ của PRD-08)
- **Vấn đề:** PRD-08 đổi ảnh bằng hover ảnh 2 + carousel dọc có mũi tên (dùng lại `carousel.liquid` + `carousel-slider.js`). Người dùng quyết (2026-12-11, ràng buộc không bàn lại, spec §1.1) đổi sang kiểu "rê chuột qua ảnh thẻ: ảnh chia n vùng dọc, vùng dưới con trỏ hiện ảnh tương ứng", bỏ mũi tên.
- **Giải pháp (phương án A của Biên bản, mục 1.5):** `div.product-card__zones` chứa n `a.product-card__zone` (n = số ảnh, tối đa `max_zones = 5`, cần ≥ 2 ảnh và `settings.card_image_hover == 'zones'`; PRD-08d: trước đó là checkbox `card_image_hover_zones`, xem mục 1.8). Vùng là link trang trí: `aria-hidden="true"`, `tabindex="-1"`, `href="{{ product.url }}"`, nên bấm vào vùng mở trang sản phẩm còn bàn phím/trình đọc màn hình dùng link tên. Mỗi vùng có `::after` là **vạch** dưới chân (màu chữ 20% lúc nghỉ qua `--stf-product-card-zone-rest`, 100% khi `:hover`). Ảnh của vùng k hiện bằng `.product-card__zone:hover .product-card__zone-image { opacity: 1 }` trong `@media (hover: hover)`: **không JS tính vùng**.
- **Ảnh 2..n nằm trong `<template>`** bên trong `.product-card__zone-image`; ảnh 1 in thường (loading/fetchpriority theo tham số). Lúc tải: 0 request ảnh 2..5 (C1-INT2: hover tải đúng 4 ảnh 2..5). `product-card.js` đổ ra ở `pointerenter` đầu của chuột (js doc mục 2.1).
- **Ưu:** hover bằng CSS thuần; bỏ `carousel-slider.js` khỏi thẻ (JS lúc tải −4.306 B min, T06-P2); cảm ứng (`hover: none`) chỉ còn ảnh 1, không vùng (CSS ẩn `.product-card__zone:not(:first-child)` và vạch).
- **Nhược:** (a) không JS thì ảnh 2..5 không bao giờ nạp (vùng 2..n trống); (b) thẻ 1 ảnh không chia vùng (nợ kiểm AC-T02a-N1: store không có dữ liệu); (c) ~~`card_secondary_image_hover` chỉ còn tác dụng khi `card_image_hover_zones` TẮT~~: PRD-08d gộp hai checkbox thành một select loại trừ nhau (mục 1.8); (d) con số 5 là ràng buộc của người dùng, lý do chọn 5 chưa được ghi nhận (Câu hỏi mở).
- **Cách khác đã cân nhắc (Biên bản 2026-12-11 §0, "Loại"):** JS `pointermove` tính vùng — loại vì JS chạy liên tục khi rê chuột mà CSS làm được. Không có phương án nào khác được ghi trong Biên bản cho điểm này.

### 1.3 Ảnh phụ trong `<template>` (kế thừa T06a của PRD-08)
- **Vấn đề (PRD-08):** LCP là ảnh lazy của thẻ cùng hàng, 57/57 ảnh slide tải lúc load.
- **Giải pháp hiện tại:** nơi gọi truyền `loading: 'eager'` cho hàng đầu, `fetchpriority: 'high'` chỉ thẻ 1 (quy ước nơi gọi, mục 2). Ảnh vùng 2..5 ở `<template>` như mục 1.2. Số đo cũ "ảnh tải 59 → 29" là của carousel PRD-08, **không còn áp dụng** cho thẻ mới.
- **Nhược (giữ):** không có JS thì không có ảnh 2..n; lần hover chuột đầu có một nhịp trễ khi `template` thành `<img>`. Với AC-T03-P2 vế 5 (long task khi chèn ảnh ở CPU ×4): trượt 2 lần, phương án A (`contain` trên khung ảnh, 0 B JS) thử trước, vẫn trượt thì D: đo ở CPU ×1, ngưỡng ×4 thành nợ đo lại (Biên bản 2026-12-11 T03; xem mục 1.5 và Câu hỏi mở).

### 1.4 PRD-08b: chọn màu trên thẻ (còn hiệu lực, có chỉnh PRD-08c)
Nguồn: `docs/plans/product-card-swatch.md` §0 (Biên bản 2026-12-09, 2026-12-10). Không có Figma riêng.
- **Vấn đề:** ô màu PRD-08 chỉ để xem; yêu cầu chọn màu thì thẻ đổi ảnh và link theo biến thể.
- **Giải pháp ("Cách 1"):** `fieldset.product-card__swatches` + `legend.visually-hidden` + mỗi màu một `input.product-card__swatch-input[type=radio]` và `label.product-card__swatch`. Khi hiện từ 2 màu, màu của biến thể mặc định được chọn sẵn; 1 màu, hoặc màu đó bị ẩn sau "+N", thì không radio nào chọn sẵn. Ảnh mỗi màu nằm trong `<template data-swatch-images="<id radio>">` đặt trong `.product-card__media`.
- **PRD-08c đổi gì:** template mang tối đa **5 ảnh** khi thẻ có vùng (`swatch_match_limit = max_zones`), 2 ảnh khi chỉ có ảnh phụ (`max_secondary_swatch_images = 2`), 1 ảnh khi không có cả hai. Class ảnh theo vị trí qua `swatch_image_classes`. Thêm `template[data-swatch-sizes="<id radio>"]` (lưới size của màu, mục 3). JS đặt ảnh swatch vào đúng `.product-card__zone-image` thứ k (hover vùng k ra ảnh k) hoặc prepend vào `.product-card__media` khi thẻ không có vùng.
- **Ưu (Biên bản):** 1 điểm Tab mỗi thẻ, mũi tên đổi màu (hành vi gốc radio); ảnh template không tải trước (0 ảnh template bị request).
- **Nhược (Biên bản):** JS thêm 300–500 B gzip (PRD-08b); HTML mỗi thẻ tăng. PRD-08c: thẻ lưới nặng nhất mang 12,5 KB HTML template ảnh swatch vì giữ 5 ảnh/màu dù ít vùng hơn (báo cáo nghiệm thu, "Ghi nhận"; cân nhắc cắt ở mốc template).
- **Cách khác đã cân nhắc (Biên bản 2026-12-09):**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **1 radio + `<template>` + JS (chọn)** | Ít DOM, ảnh không tải trước | +JS, thêm task | Có |
| 2 CSS `:has(:checked)` với mọi ảnh in sẵn | Không JS | ≈ 240 `<img>` (24 thẻ × 5 màu), hại perf | Không |
| 3 ô màu là link tới trang sản phẩm | Đơn giản | Không đáp ứng yêu cầu | Không |

- **Lọc ảnh theo màu (Biên bản 2026-12-09, câu 8):** handleize tên màu, bọc `-…-`, so chứa trên chuỗi `-<alt>--<tên file>-` của từng ảnh (alt trùng tên sản phẩm bị bỏ qua). Khớp THEO TỪ. **Mất:** tên file dính liền như `shirtred` không khớp. Quét tối đa 50 ảnh (`limit: 50`). Không ảnh khớp → không in template. Dữ liệu store: màu chưa gán ảnh/alt → thẻ dùng ảnh sản phẩm chung (kế hoạch PRD-08c §12).
- **Link:** `data-swatch-url` = `product.url` + `?variant=<id>` (hoặc `&variant=<id>` khi `product.url` đã có query, ví dụ thẻ trong product-recommendations mang `?pr_prod_strat=…`; FIX-20: dấu nối chọn theo chỉ số mảng `'?,&'` với chỉ số = số `?` trong url, không rẽ nhánh để giữ LiquidComplexity ở ngưỡng 120); ưu tiên biến thể còn hàng của màu (`swatch_avail_map`), không thì biến thể đầu (`swatch_first_map`), không có thì `product.url`.
- **Vùng chạm (Biên bản 2026-12-09, câu 5):** giữ cỡ nhìn `card_swatch_width`; vùng bấm vô hình ≥ 24×24; ô < 24 px thì `gap` tăng để bước ≥ 24 px. **Lưu ý:** kiểu "đã chọn" (viền 2 px) do người làm chọn, chưa có Figma. Cần designer xác nhận (T07-A3).
- **Fix A tiêu đề (Biên bản 2026-12-10):** `.product-card__title { min-height: var(--stf-size-24) }` cho WCAG 2.5.8; **mất:** mọi thẻ cao thêm +4 px (1440) / +6 px (375). Loại: B nới AC, C tách FIX, bỏ fix A, sửa header PRD-04.
- **Đo axe ở vị trí nghỉ (Biên bản 2026-12-10):** 2 vi phạm còn lại là artifact đo. **Bẫy:** đo kiểu khác thấy lại 2 vi phạm không phải lỗi theme (CLAUDE §13).

### 1.5 PRD-08c: icon kính lúp, "+", lưới size (Biên bản `docs/plans/product-card-hover.md` §0)
- **Vấn đề:** thẻ cũ có nút chữ ở dưới; thiết kế mới (nguồn ảnh `Desktop/Sources/product-card-new-*`, không Figma) đòi icon kính lúp (quick view), icon "+" (thêm giỏ khi đúng 1 biến thể) hoặc lưới 2–10 size thay "+" để thêm size trực tiếp.
- **Giải pháp (Biên bản "A", người dùng chốt 2026-12-11):** **HTML/CSS là chính, dùng lại JS có sẵn.** Lưới size là form thật do máy chủ render (thêm giỏ chạy không JS, cảm ứng, bàn phím); vùng hover bằng CSS; ảnh 2..5 trong `<template>` nạp theo ý định; thêm giỏ qua `window.productCardQuickAdd`; 3 chấm "đang thêm" bằng CSS.
- **Điều kiện hiện (từ code):**

| Biến | Điều kiện | Kết quả |
|---|---|---|
| `has_quick_view` | tham số `quick_view` truyền vào VÀ `settings.card_quick_view_show` | in `a.product-card__icon--quick-view[data-quick-view]` + icon `zoom-in` |
| `can_add_to_cart` | `settings.card_quick_add_show` VÀ `product.available` VÀ `product.requires_selling_plan == false` | nền chung của "+" và lưới |
| `has_quick_add` | `can_add_to_cart` VÀ `product.variants.size == 1` | in "+" (`button.product-card__icon--add`, icon `plus`) trong `form.product-card__form[data-product-card-form]` |
| `has_size_grid` | `can_add_to_cart` VÀ có option tên "size" (không phân biệt hoa thường) với 2–10 giá trị, và (không option khác, hoặc đúng một option khác là option màu) | in lưới (mục 3) thay "+" |
| Còn lại (>10 size, không có option Size, 3 option…) | — | chỉ icon kính lúp |

- **Ưu (Biên bản):** JS +0,2–0,4 KB; chạy được không JS / cảm ứng / bàn phím.
- **Nhược / MẤT (Biên bản, người dùng chấp nhận):** DOM +~13 node mỗi thẻ có lưới (~300/trang 24 thẻ), chốt sau lần đo đầu. Đo: `/collections/all` mobile Lighthouse Perf trung vị dev 91 / mới 89 (p 0,78, 10–11 lượt, T06-P1): **không còn ≥ 91 theo mục tiêu CLAUDE §1** nhưng chênh không có ý nghĩa thống kê; DOM thẻ lưới ~+5–12 node (suy luận, chưa đếm trực tiếp); `theme profile` thẻ 27,0 → 27,1 ms.
- **Cách khác đã cân nhắc (chép từ Biên bản 2026-12-11; "Được/Mất/Hợp" gọn):**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **A: lưới là form thật, in sẵn (chọn)** | HTML/CSS, không JS dựng, thêm giỏ khi không JS | DOM +~13 node/thẻ có lưới | Có (người dùng "A + 3 mặc định") |
| B: lưới trong `<template>` nạp theo ý định (dự phòng) | DOM lúc tải +0 | Cảm ứng cần IntersectionObserver (+~0,5 KB JS); mất thêm giỏ khi không JS | Dự phòng: chuyển sang B nếu A/B Perf mobile tụt có ý nghĩa so `dev`; không phải làm lại phần khác |
| JS `pointermove` tính vùng | — | JS chạy liên tục khi rê chuột | Loại (CSS làm được) |

- **Cách khác cho "long task khi chèn ảnh vùng" (Biên bản 2026-12-11 T03, người dùng "ok"):** AC-T03-P2 vế 5 trượt 2 lần (long task 50–65 ms ở CPU ×4; JS ~6 ms, còn lại là render). Thứ tự thử: **A** css-builder thử `contain` trên khung ảnh vùng (0 B JS), đo lại ×3; vẫn trượt thì **D** đo AC ở CPU ×1, ngưỡng ×4 thành nợ đo lại ở T06 cùng INP. Nay: AC-T06-P3 còn nợ (lượt 2 = 9 long task 50–70 ms, lượt 3 = 0 trong 6 lần; cần đo lại ≥ 5 lần). Phương án cuối cùng được áp (A hay D) báo cáo không ghi rõ: xem Câu hỏi mở.
- **Cách khác cho nới trần (Biên bản 2026-12-11):** (1) T04: trần `product-card.js` 3.151 → 3.300 B min (+149 B, ~+60 B gzip) cho trạng thái T04, người dùng "có nới trần nhé"; tổng JS theme vẫn ≤ 16 KB gzip (đo T06: 15.630 B). (2) T04: trần CSS thẻ 13.150 → 13.600 B min, người dùng "ok" (3 chấm so le, reduced-motion/forced-colors, dòng lỗi phủ tuyệt đối). Biên bản không ghi phương án thay thế cho hai lần nới: chưa xác minh.
- **Tách snippet (Biên bản 2026-12-11, sau T01b):** `product-card.liquid` vượt `LiquidComplexity` (132 > 120) và vi phạm §0.5 luật 1, nên markup + CSS lưới tách sang [product-card-sizes-liquid.md](product-card-sizes-liquid.md). Icon cố định `plus`/`zoom-in`; `card_quick_add_icon`/`card_quick_view_icon` chưa đọc, chờ SVG (FR-PCH-1).
- **Lỗi markup lộ ở T02b (lead quyết, mặc định 2):** thêm `color-{{ quick_add_scheme }}` trên `.product-card__action` (nền `transparent`: class scheme chỉ để truyền biến `--stf-scheme-*` cho ô size và "+", không phủ nền lên ảnh) và luật `.product-card__icons` (pointer-events qua biến, cột phủ ngang khi có lưới) để lưới không chặn hover vùng ảnh.
- **3 mặc định (Biên bản, "ok"):** không có trạng thái "đã chọn"; đang thêm = ô nền đậm + 3 chấm nhảy (reduced-motion: đứng yên), thành công ô về chữ size + drawer mở, lỗi = dòng chữ nhỏ ở `role=status`; size hết hàng gạch ngang + `disabled`; hết hàng toàn bộ ẩn "+" và lưới, giữ badge. Ô size/icon theo scheme `card_quick_add_color_scheme` / `card_quick_view_color_scheme`; ô size cao 24 px (LỊCH SỬ: FIX-14 đổi thành 32 px). Giá trị còn mở gửi designer: spec §12.2 Q1–3, Q5 (chu kỳ 3 chấm), Q9–11, Q13, Q15–16, Q19.

### 1.7 FIX-13 và FIX-14: lưới thẳng icon, nút nhẹ (Biên bản 2026-12-11, người dùng "ok"; code fabfb68, 945d5d2)
Chi tiết ô size ở [product-card-sizes-liquid.md](product-card-sizes-liquid.md) mục 1.5, 1.6. Phần thuộc file này:
- **Cột icon:** `.product-card__icons:has(.product-card__sizes)` chỉ còn `inset-inline-start: var(--stf-space-12)`; luật `margin-inline-end` bù của icon đã xóa. Lưới và icon cùng cách mép 12 px (đo 375: lệch phải 0).
- **Icon kính lúp và "+" (`.product-card__icon`):** viền `transparent` 1 px + `--stf-shadow-sm`; forced-colors `border-color: ButtonText` (đo: bóng `rgba(0,0,0,.1) 0 1px 3px, rgba(0,0,0,.06) 0 1px 2px`). Hover "+" đảo màu (đo: chữ rgb 212, nền rgb 60).
- **Swatch:** chưa chọn: viền `transparent` 2 px + vòng 1 px `color-mix(scrim 30%, transparent)` (đo: `color(srgb 0 0 0 / 0.21)`); đang chọn: `border-color: --stf-color-on-media` + vòng scrim + vòng on-media (đo: viền `rgb(255,255,255)`, bóng `rgba(0,0,0,.7) 2px, rgb(255,255,255) 3px`). `background-origin: border-box` để màu/ảnh nền phủ dưới viền trong suốt, nên màu thật thấy đến mép.
- **Nhược (P2 còn mở):** vòng swatch chưa chọn ≈ **1,3:1** với màu nhạt (dưới 3:1 của WCAG 1.4.11; Biên bản chấp nhận, designer chưa xác nhận); `.product-card__status` còn tính offset theo size-36, dư 4 px (từ 48em; dưới 48em xem mục 1.10).
- **Cách khác đã cân nhắc (Biên bản):**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **Bóng + viền trong suốt (chọn)** | Nhẹ; forced-colors tự có ranh giới | Nút trắng yếu trên ảnh trắng | Có |
| Không bóng | Phẳng | Nút trắng chìm vào ảnh trắng | Loại |
| Swatch chưa chọn không vòng | Gọn nhất | Màu nhạt biến mất trên nền trắng (WCAG 1.4.11) | Loại |
| Ô hết hàng nền xám / gạch chéo | Rõ trạng thái | Thêm màu/hình ngoài scheme | Loại |
| Căn đều lưới / setting căn mới | — | Xem sizes 1.5 | Loại |

### 1.8 PRD-08d: gộp setting ảnh hover, "+N" thành link, lưới size trên mobile (Biên bản `docs/plans/product-card-refine.md` §0)
Không có spec Figma: nguồn sự thật là Biên bản chốt 2026-12-18 (người dùng "ok" các mặc định của lead). Lý do riêng của từng việc ngoài những gì ghi dưới đây: chưa được ghi nhận.

**Tên cũ → tên mới. Code viết tay theo tên cũ KHÔNG báo lỗi, chỉ ra sai kết quả:**
| Cũ | Mới | Ghi chú |
|---|---|---|
| `settings.card_secondary_image_hover` (checkbox) | `settings.card_image_hover == 'second_image'` | Giá trị đã lưu của checkbox không còn được đọc |
| `settings.card_image_hover_zones` (checkbox) | `settings.card_image_hover == 'zones'` | Như trên |
| `has_secondary` đòi `has_zones == false` | `has_secondary` chỉ đòi `card_image_hover == 'second_image'` và ≥ 2 ảnh | Loại trừ nay do giá trị select, không do code |
| `<span class="product-card__swatch-more">` | `<a class="product-card__swatch-more" href>` | Selector `span.product-card__swatch-more` không còn khớp |
| khóa `product_card.swatch_more_label` | `swatch_more_view` | Dạng `one`/`other`, nhận `count` và `product` (PRD-08d có thêm một khóa cho quick view; FIX-34 đã xóa, mục 1.10) |

**(a) Một select thay hai checkbox**
- **Vấn đề:** hai checkbox cho phép bật cả hai, khi đó "zones thắng" bằng code (`has_secondary` đòi `has_zones == false`), nên checkbox thứ hai bật mà không thấy tác dụng.
- **Giải pháp:** `card_image_hover` = `none` | `second_image` | `zones`, mặc định `second_image` (khớp giá trị đã lưu: secondary bật, zones tắt). Nhãn editor "Image on hover": None / Second image / Hover zones; có `info`.
- **Ưu:** không bật đồng thời được; bớt một setting; HTML với mặc định giống hệt trước (T01-N3).
- **Nhược:** **đổi id setting**: giá trị cũ không tự chuyển sang. `config/settings_data.json` của người dùng KHÔNG được sửa (có thay đổi editor chưa commit), nên 2 khóa cũ còn mồ côi; editor có bỏ chúng khi lưu hay không: chưa kiểm chứng. Vì mặc định khớp giá trị đã lưu nên không ai thấy khác. `docs/design-system/theme-settings.csv` còn ghi hai checkbox, chờ chủ dự án (foundation-requests).
- **Cách khác đã cân nhắc:** giữ hai checkbox, loại trừ bằng code (như cũ): loại vì vẫn còn tổ hợp bật cả hai mà một cái vô tác dụng, và là một setting thừa.

**(b) "+N" là liên kết**
- **Vấn đề:** "+N" là `<span>` không bấm được; khách thấy "còn nhiều màu" nhưng không có đường đi.
- **Giải pháp:** `a.product-card__swatch-more[href="{{ product.url }}"]`, thêm `data-quick-view` khi `has_quick_view`. Chữ thấy được là `product_card.swatch_more` ("+N"); tên truy cập = "+N" + chữ ẩn `swatch_more_view`, để tên bắt đầu bằng chữ nhìn thấy (WCAG 2.5.3 label-in-name). **Từ FIX-34** tên này dùng cho cả hai hành vi (mục 1.10). Không thêm JS ở PRD-08d: `product-card.js` đã xử lý `a[data-quick-view]` và đổi `href` theo màu đã chọn ([product-card-js.md](product-card-js.md)); lead quyết giữ nguyên, nhất quán với kính lúp.
- **Vùng bấm (WCAG 2.5.8):** "+N" cao 16 px, link rộng 27 px; vòng 24 px giao `::after` của link tiêu đề phủ cả thẻ, nên đọc nghiêm thì miễn trừ khoảng cách là KHÔNG ĐẠT. `::before` trong suốt `inset: calc(var(--stf-space-4) * -1) 0` nới thành 27×24 px; không vẽ gì (forced-colors không thấy) và không đổi chiều cao hàng swatch.
- **Ưu:** có đường đi; không JS mới; tên truy cập đúng 2.5.3 (T07: Tab 21 → "+N", outline 2 px + halo 6 px; Enter mở dialog, Esc trả focus về "+N").
- **Nhược:** (1) nơi không có quick view (`product-recommendations`) "+N" chỉ là link trang sản phẩm; (2) `product-card.js` đổi `href` theo màu nên link "+N" đổi theo màu đang chọn (đúng ý, nhưng là hợp đồng ngầm, nay đã ghi ở mục 3); (3) swatch 16 px có sẵn cùng vấn đề 2.5.8, chưa xử lý (`docs/refactor-backlog.md`, ngoài 08d); (4) LiquidComplexity của file lên **123** (> 120): theme check cảnh báo, người dùng chấp nhận, tách snippet swatch nằm ở backlog.
- **Cách khác đã cân nhắc:** giữ khoảng cách miễn trừ, coi `::after` không phải đích chồng: loại vì a11y là nguyên tắc số 1 và dễ bấm nhầm (Biên bản T02, a11y 2.5.8).

**(c) Lưới size dưới 48em (LỊCH SỬ: FIX-34 thay toàn bộ, nay dưới 48em không có lưới, mục 1.10)**
- **Vấn đề:** lưới size là 5 cột; ở 375 px ô F-6 chỉ 24,7×32 px, dưới mức khuyến nghị 44 px.
- **Giải pháp (PRD-08d, ĐÃ GỠ ở FIX-34):** `product-card-sizes.liquid` đặt `--stf-product-card-size-cols` = 5, và 3 dưới 48em (`@media (width < 48em)`); ô ~43,8×32 px ở 375 (T02, F-6 3+3). Liquid gắn `product-card--sizes-many` lên gốc thẻ khi `has_size_grid` và `size_value_count > mobile_size_grid_max` (hằng `mobile_size_grid_max = 6` trong `{% liquid %}`); CSS ẩn lưới dưới 48em. Từ 48em giữ 5 cột, trần 10.
- **Ưu:** nút rộng hơn; CSS thuần; bản sao lưới do JS dựng khi đổi màu thừa hưởng class gốc.
- **Nhược:** 7–10 size trên mobile không còn lưới (chỉ kính lúp hoặc link); CSS thẻ tăng 13.732 → 14.396 B; lưới size sản phẩm > 250 biến thể vẫn nằm trong backlog.
- **Cách khác đã cân nhắc (Biên bản T02):**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **A: 3 cột, trần 6 (chọn)** | Ô ~44 px, chữ không cắt | Thẻ 7–10 size mất lưới trên mobile | Có |
| B: 4 cột, trần 8 | Nhiều size hơn | Ô ~32 px, dưới 44 px | Loại |
| C: giữ 5 cột | Không đổi | Ô 24,7 px, sát ngưỡng 24 | Loại |

Số đo (báo cáo): LiquidComplexity 0 → 123 (cảnh báo); CSS thẻ 14.396 B min (trần 14.400); không thêm request hay JS; CLS thẻ = 0 (mỗi tổ hợp 1 lần, chặn font); axe 0 trên collection 375/1440. Chưa kiểm: trình đọc màn hình và chạm thật (T07-A2, CHỜ NGƯỜI), Firefox/WebKit.

### 1.10 FIX-34 (2026-12-22): dưới 48em bỏ quick view và lưới size (Biên bản `docs/plans/mobile-real-device.md` mục 0, Phần 3)
- **Vấn đề.** Người dùng thử theme trên iPhone 8 Plus và chốt: thẻ trên điện thoại cần ảnh thoáng, ít nút.
- **Giải pháp.**
  - CSS dưới 48em: `.product-card__icon--quick-view { display: none }` (file này) và `.product-card__sizes { display: none }` ([product-card-sizes-liquid.md](product-card-sizes-liquid.md)). Nút giỏ "+" của sản phẩm một biến thể GIỮ.
  - "+N" vẫn là `a.product-card__swatch-more[data-quick-view]`; `product-card.js` bỏ qua dưới 48em nên nó chạy như link thường tới trang sản phẩm ([product-card-js.md](product-card-js.md) mục 2.6).
  - Chữ ẩn của "+N" luôn là `product_card.swatch_more_view` ("view <tên>"), đúng cho cả hai hành vi.
  - Gỡ code chết: hằng ngưỡng 6 size, class gốc "nhiều size", biến chọn khóa dịch và khóa quick view của "+N".
  - `.product-card__action[data-error] .product-card__status` dưới 48em: `inset-block-end: calc(100% + var(--stf-space-8))`, vì không còn icon kính lúp phía trên "+".
- **Ưu.** Ảnh thoáng; CSS thuần cho phần hiển thị; hai snippet giảm 6 B min.
- **Nhược.** Sản phẩm nhiều biến thể phải vào trang sản phẩm mới thêm vào giỏ. Icon và lưới vẫn nằm trong DOM, chỉ ẩn. Ở desktop tên "+N" đọc "view …" dù bấm vào mở quick view. Dòng lỗi thêm size còn hiện nếu lỗi xảy ra từ 48em rồi thu cửa sổ xuống dưới 48em (đã chấp nhận).
- **Cách khác đã cân nhắc.** Lưới 3 cột, ≤ 6 size trên mobile (PRD-08d): bị FIX-34 thay. Biên bản không ghi phương án khác.
- **Bẫy.** (1) `.product-card__icon` khai `display: grid`: luật ẩn cùng độ đặc hiệu nên phải đứng SAU nó trong file. (2) Ẩn lưới bằng class của chính lưới, để bản sao JS chèn từ `<template>` khi đổi swatch cũng ẩn. (3) Đừng bỏ `data-quick-view` khỏi "+N": JS dùng nó để đổi `href` theo màu.
- **Kiểm** (báo cáo `docs/reports/mobile-real-device.md`): `tools/qa/fix34-card.cjs` n1, n2, n3 ĐẠT trên Chromium (n3 3/3); WebKit n2, n3 và n1 dưới 48em ĐẠT; axe 0. iPhone thật, trình đọc màn hình: chưa kiểm.

### 1.9 FIX-31 (2026-12-18): icon quick add / quick view theo setting; bo góc media và badge nay có giá trị (Biên bản `docs/plans/settings-wiring.md` §0, người dùng "ok")
- **Vấn đề.** `card_quick_add_icon` và `card_quick_view_icon` có trong schema nhưng thẻ in icon cố định `plus` và `zoom-in`. Ngoài ra `--stf-card-radius-factor` và `--stf-badge-radius-factor` rỗng nên media và badge luôn vuông (xem [css-variables-liquid.md](css-variables-liquid.md) mục 1b; CSS thẻ không đổi vì đã đọc sẵn hai biến).
- **Giải pháp.** Hai dòng `assign` trong khối `{% liquid %}` có sẵn, tính một lần mỗi thẻ, bằng chuỗi filter:
```liquid
assign quick_add_icon = settings.card_quick_add_icon | remove_first: 'icon-' | replace: 'header', 'cart' | replace: 'basket-minimal', 'basket' | replace: 'basket-classic', 'basket-modern' | replace: 'tote-bag-minimal', 'cart'
assign quick_view_icon = settings.card_quick_view_icon | replace: 'expand', 'zoom-in' | replace: 'magnifier', 'search' | replace: 'eye', 'zoom-in'
```
  Hai nơi `render 'icon', name: …` đổi từ chuỗi cố định sang `quick_view_icon` / `quick_add_icon`. Markup, class, `data-quick-view`, `aria-label` giữ nguyên.
- **Bảng ánh xạ (kế hoạch §5).** Giá trị setting → tên SVG trong `assets/`:

| `card_quick_add_icon` | SVG | `card_quick_view_icon` | SVG |
|---|---|---|---|
| `header` (mặc định) | `cart` | `expand` | `zoom-in` |
| `icon-plus` | `plus` | `magnifier` | `search` |
| `icon-cart` | `cart` | `eye` | `zoom-in` (**NỢ**) |
| `icon-bag-modern` | `bag-modern` | | |
| `icon-bag-classic` | `bag-classic` | | |
| `icon-tote-bag-circle` | `tote-bag-circle` | | |
| `icon-tote-bag-modern` | `tote-bag-modern` | | |
| `icon-basket-minimal` | `basket` (**GIẢ ĐỊNH**) | | |
| `icon-basket-classic` | `basket-modern` (**GIẢ ĐỊNH**) | | |
| `icon-tote-bag-minimal` | `cart` (**NỢ**) | | |

- **Nợ và giả định (chờ designer, chưa có link Figma).** (1) Option "Eye" và "Tote bag minimal" chưa có SVG: in icon mặc định của nút (`zoom-in` / `cart`), không bao giờ in `arrow-right` (fallback của `icon.liquid`). (2) basket-minimal → `basket.svg` và basket-classic → `basket-modern.svg` là **giả định của người làm**. **Lưu ý:** cần designer xác nhận cả hai, và gửi SVG cho hai option còn thiếu.
- **Hệ quả thấy được (đúng theo `docs/design-system/theme-settings.csv`).** Mặc định `card_quick_add_icon` = `header`, mà header luôn dùng `cart.svg`: nút quick add đổi từ dấu `+` sang **icon giỏ hàng** ngay khi merge. Muốn giữ `+`: đổi `default` trong schema (chủ dự án quyết).
- **Ưu.** Không thêm nhánh Liquid: `LiquidComplexity` giữ 123 (đã vượt 120 từ trước; 6 cảnh báo theme check không tăng); giá trị lạ đi qua nguyên vẹn thay vì rơi vào fallback. **Nhược.** Chuỗi `replace` dễ vỡ: **thêm option mới có tên chứa đoạn đang được thay (ví dụ "eye", "header") sẽ bị thay nhầm mà không báo lỗi**; không còn dư địa complexity (123 > 120, P2).
- **Cách khác đã cân nhắc.** `case`/`if` phẳng cho từng option: loại vì tăng LiquidComplexity, kế hoạch §6b yêu cầu không tăng số cảnh báo; tách snippet ánh xạ: kế hoạch cấm tự tách (báo lead nếu vượt). Phương án B/C của Biên bản (agent sửa `settings_data.json` khi kiểm) không liên quan code này.
- **Số đo (T0102-N4/N5).** Mỗi lượt đổi setting: S0 quick add `cart` + `zoom-in`; L1 `plus` + `search`; L2 `basket` + `zoom-in`; L3 `cart`; L4 `basket-modern`; 0 lần in `arrow-right`; `aria-label` = trước FIX-31; 13/13 option có SVG (kể cả 2 option NỢ in icon mặc định). Radius: media = factor × 12px, badge = factor × 6px (375, 1440).

### 1.11 PRD-20b: trạng thái `data-success` (2026-12-23)
- **Vấn đề.** Setting "ở lại trang" cần chữ "Added to cart" nhìn thấy cạnh nút, mà dòng status chỉ hiện khi lỗi.
- **Giải pháp.** Ba luật CSS nhận thêm `[data-success]` (do `product-card.js` đặt trên `.product-card__action`): `.product-card__icons:has(…)` không ẩn đi; `.product-card__action:is([data-error], [data-success]) .product-card__status` hiện dòng nhỏ (cả bản dưới 48em). Markup không đổi.
- **Bẫy:** đừng đổi thành `[data-added]`: đó là thuộc tính chữ luôn có trên `.product-card__status`, `:has([data-added])` sẽ luôn khớp.
- **Ưu:** dùng lại dòng báo lỗi, CLS 0 theo cách đặt ngoài luồng. **Nhược:** chữ phủ lên ảnh tới lần thêm kế hoặc đổi màu.
- **Cách khác:** Biên bản không ghi. Chi tiết hành vi: [product-card-js.md](product-card-js.md) mục 2.9.

### 1.12 FIX-54: ảnh lúc tải theo màu chọn sẵn (2026-12-24)
- **Vấn đề.** Lọc collection theo Black: ô màu trên thẻ chọn đen, nhưng ảnh là ảnh đầu của sản phẩm (váy vàng).
- **Giải pháp.** Máy chủ in thẻ ở đúng trạng thái sau một lần bấm ô màu. Khi màu chọn sẵn có ảnh khớp và chúng khác ảnh thẻ tự hiện, snippet in:

| Phần | In thế nào |
|---|---|
| Gốc thẻ | thêm `data-swatch-selected` |
| Ảnh đầu của màu | `<img>` có class `product-card__image--swatch`, đứng TRƯỚC ảnh gốc, nhận `loading` và `fetchpriority` của nơi gọi |
| Ảnh gốc của thẻ | vẫn in, `loading="lazy"`, bỏ `fetchpriority`; CSS ẩn nên không tải |
| Vùng 2..n (zones) | thêm `<template class="product-card__image--swatch">` cạnh `<template>` của ảnh gốc |
| Tỉ lệ `adapt` | tính theo ảnh đang hiện (`first_image`) |

- **Khi nào giữ nguyên như cũ.** Không ô nào chọn sẵn, màu không có ảnh khớp, hoặc ảnh khớp chính là ảnh thẻ đang hiện. So bằng chuỗi vị trí: `color_positions` ("2-3-") với `own_positions` ("0-1-").
- **Ưu.** Ô màu, ảnh, link và lưới cỡ cùng một màu, chạy cả khi tắt JS; không sửa JS hay CSS.
- **Nhược.** Ảnh đầu của thẻ có thể khác ảnh chính merchant đặt, khi màu mặc định hết hàng và ô chọn sẵn chuyển sang màu khác (người dùng chấp nhận). Màu chỉ có một ảnh khớp thì thẻ không đổi ảnh khi hover, để không hiện ảnh màu khác (lead chốt). HTML mỗi thẻ dài thêm.
- **Bẫy.** (1) Đổi `max_zones` thì nối dài cả chuỗi trong `own_positions`. (2) `default_images` được gán ngay trong nhánh in dấu chọn sẵn, vì thêm một điều kiện nữa ở đó sẽ vượt giới hạn LiquidComplexity (chú thích trong code).
- **Số đo** (collection mobile, `BLOCK=theme`): Lighthouse Perf 93 → 92, LCP 2.704 → 2.777 ms, trong nhiễu đo.
- **CHƯA KIỂM:** theme editor thật (E23); kiểu `zones` trên Firefox, WebKit.

### 1.13 FIX-49: form "+" dùng `{% form 'product' %}` (2026-12-24)
Form thêm nhanh do `{% form 'product', product, id: quick_add_form_id, class: 'product-card__form', data-product-card-form: '' %}` in, vì Shopify từ chối tải lên file có `<form … action=…>` viết tay. `quick_add_form_id` = `QuickAdd-<card_uid>`: id mặc định của Shopify (`product_form_<product.id>`) sẽ trùng khi một sản phẩm hiện ở hai section. Lưới cỡ dùng `SizeGrid-<card_uid>-<số thứ tự>` ([product-card-sizes-liquid.md](product-card-sizes-liquid.md) mục 1.7).

**Bẫy:** ba loại id (ô màu, "+", lưới cỡ) đều dựng từ `id_prefix`. Hai section dùng chung một tiền tố và cùng một sản phẩm thì trùng cả ba. Nợ đã biết: hai section gợi ý trên một trang cùng tải `recently-viewed` (`docs/refactor-backlog.md`).

### 1.14 Nhãn dùng chung và phần giảm cạnh giá (product-badges-more, 2026-12-26)
Kế hoạch `docs/plans/product-badges-more.md`, task `docs/tasks/product-badges-more.md`.

**(a) Nhãn do `product-badges` in**
- **Vấn đề.** Thẻ và trang sản phẩm mỗi nơi có một bản luật nhãn. Thêm New và nhãn tùy chỉnh vào cả hai là nhân đôi tiếp; thẻ lại đang ở sát trần LiquidComplexity 120.
- **Giải pháp.** Thẻ gọi `render 'product-badges', product: product, item: product, is_card: true`. Thứ tự, giới hạn 2 nhãn, nguồn tag và metafield: xem [product-badges-liquid.md](product-badges-liquid.md).
- **Nhược.** Thêm 2–3 lần `render` mỗi thẻ. Thẻ vừa Sale vừa có nhãn tùy chỉnh thì không hiện New (người dùng chấp nhận).

**(b) Phần giảm cạnh giá**
- Sau giá gạch ngang có `span.product-card__price-saving`, chữ do [sale-label](sale-label-liquid.md) in theo `badge_sale_in_price`. Kiểu phần trăm có chữ ẩn "Discount" đứng trước, để trình đọc màn hình không đọc trơ một con số.
- **Không in khi thẻ hiện "From …"** (`card_show_price_range` bật và sản phẩm có nhiều mức giá).
- Vẫn in khi tắt `card_show_compare_price` hoặc khi hết hàng: lead giữ vậy vì đã có setting riêng để tắt.
- **Bẫy.** Thẻ so giá thấp nhất với giá gốc thấp nhất của sản phẩm, nên "% giảm" có thể không khớp một biến thể cụ thể.

**(c) Nhãn chia chỗ với ô màu ở góc trên ảnh**
- **Vấn đề.** Nhãn góc trên trái và ô màu góc trên phải cùng `position: absolute`, mỗi bên từng được rộng gần hết ảnh. Hai nhãn là chạm ô màu.
- **Giải pháp.** Khi thẻ có từ 2 nhãn hoặc có nhãn tùy chỉnh: ô màu giữ chỗ cho 2 ô mỗi hàng (không quá nửa ảnh, biến `--stf-product-card-swatch-space`), nhãn lấy phần còn lại, tối đa `--stf-size-120`. Thẻ chỉ có một nhãn Sale, Sold out hoặc New giữ bố cục cũ.
- **Nhược.** Ở 1440, hướng ngang, cỡ vừa: Sale và "Best seller" xếp dọc dù còn chỗ, do trần 120 px (P2 ghi nợ, không mất chữ). Nhãn góc trên **phải** cùng ô màu góc trên phải vẫn đè nhau như trước, ngoài phạm vi.

**(d) Chữ phóng to: thẻ có 2 nhãn là một `container`**
- **Vấn đề.** Nút "+" tính bằng `rem` nên to theo chữ, còn chiều cao ảnh đi theo bề rộng thẻ nên đứng yên. Ở 320–360 px, chữ 200 %, nút "+" che trọn nhãn thứ hai (2.529–2.943 px², đo trên trang thật trước khi sửa). Chữ bị che là trượt WCAG 1.4.4.
- **Giải pháp.**
```css
.product-card:has(.product-card__badge + .product-card__badge) {
  container: product-card / inline-size;
}

@container product-card (width < 8rem) {
  .product-card__media {
    width: 100%;
    min-height: var(--stf-size-120);
  }
  /* còn hai luật thu lề và đệm của nhãn */
}
```
  `8rem` là 128 px ở chữ 100 % nhưng 256 px ở chữ 200 %. Vì vậy thẻ rộng 150 px chỉ khớp khi chữ phóng to. Khi khớp: khung ảnh cao ít nhất `--stf-size-120` (7.5rem, tức 240 px ở chữ 200 %), nhãn thu lề và đệm.
- **Vì sao có `width: 100%`.** Khung ảnh có `aspect-ratio`: chiều cao bị nâng thì bề rộng tự nở theo, tràn khỏi thẻ.
- **Ưu.** Không JS. Trang tĩnh, ba trình duyệt: chữ 100 % lệch 0 px; 36/36 ca hết bị "+" che.
- **Nhược.** Ở chữ 200 %, khung ảnh của thẻ 2 nhãn **cao hơn thẻ bên cạnh 66–100 px**; đáy các thẻ vẫn bằng nhau. Còn hở: 320 px, chữ 200 %, 3 ô màu góc trên phải, "+" vẫn che 912–1.100 px² (trước 1.984–2.491).
- **Bẫy.** Thẻ chỉ là container khi có từ 2 nhãn. Đừng dựa vào container này cho luật khác của thẻ.

**Phần `min-height` đạt trên trang thật (Chromium, 2026-12-26):** chữ 200 % ở 320, 360, 375, nhãn nhỏ và vừa, ngang và dọc: 12/12, nút + không che chữ; chữ 100 %: khung ảnh giữ 4:5. Còn hở (P2, chữ 200 %): 3 ô màu góc trên phải cùng 2 nhãn ở 320 và 360; nhãn 24 ký tự đứng một mình. Bảng dưới là kết quả trang thật (Chromium, 2026-12-26) **trước** khi thêm nó:

| AC | Kết quả |
|---|---|
| T01-N1, N3, N4, N5 | ĐẠT (chi tiết ở [product-badges-liquid.md](product-badges-liquid.md) mục 4.1) |
| T02-N1 nhãn không đè ô màu, "+", kính lúp; chữ 100 % | ĐẠT: 72/72 lượt × 24 thẻ, phần giao 0 px² (320, 375, 1440) |
| T02-N2 nhãn 24 ký tự liền ở 320 | ĐẠT: 24/24, 0 tràn, đáy thẻ lệch 0 |
| T02-P2 CLS do khối nhãn và giá | ĐẠT: 0,0000 |
| T02-A1 chữ 200 % | 375 ĐẠT; 320 **KHÔNG ĐẠT** (lý do có phần `min-height`; chờ đo lại) |
| T07-A1 axe | ĐẠT: 0 vi phạm, 375 và 1440 |
| T07-A2 tương phản | ĐẠT: New 6,93:1, tùy chỉnh 6,97:1, "% giảm" thấp nhất 6,16:1 |

**Chưa kiểm:** NVDA/VoiceOver, Firefox và WebKit trên trang thật cho phần thẻ.

CSS đã nén, đo bằng `tools/qa/css-size.cjs` (gzip tính từng file):

| File | Trước | Sau |
|---|---|---|
| `product-card.liquid` | 11.622 B (gzip 2.345) | 12.790 B (gzip 2.546) |
| `product-badges.liquid` | 732 B (gzip 308) | 1.015 B (gzip 363) |
| `product-price.liquid` | 207 B (gzip 155) | 207 B (gzip 155) |
| Tổng thêm | | **+1.451 B** (gzip +256) |

Trần cho phần thêm: 1,5 KB (người dùng nâng từ 1,4 KB ngày 2026-12-26 vì phần `min-height` chữa WCAG 1.4.4).

## 2. Tham số `render` (khớp khối `{% doc %}`)

**Giá theo đơn vị (FIX-37).** Cuối `.product-card__price` có `render 'unit-price', product: product`, nên tắt `card_show_price` thì dòng này cũng mất. Snippet tự chọn biến thể khớp giá đang hiện, kể cả dạng "From"; không có số đo thì không thêm phần tử nào. Chi tiết và giới hạn: [unit-price-liquid.md](unit-price-liquid.md). Kiểm: `node qa/unit-price.cjs card` (từ `tools/`) ra `24.000₫/100ml` cạnh giá 120.000₫.

**Giá ở chữ 200 % (FIX-48, WCAG 1.4.4).** Giá là một chuỗi liền: ở lưới 2 cột trên điện thoại nó từng tràn khỏi thẻ tới 76 px và bị che. `.product-card__price` có `overflow-wrap: anywhere` (không dùng `break-word`, vì nó không làm giảm min-content của flex item), và lề ngang của `.product-card__info` là `min(var(--stf-space-12), 10%)` để lề rem không ăn hết chỗ khi chữ to (chỉ dưới 48em; từ 48em lề 24 px thay thế). Cỡ chữ thường không đổi (đo 276 thẻ). **Cái giá:** ở 320 px chữ 200 %, giá dài gãy giữa các chữ số. Kiểm: `node qa/card-text-zoom.cjs zoom`.

| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | Có | — | Sản phẩm cần hiện |
| `id_prefix` | string | Không | — | Tiền tố id (ví dụ `section.id`); `card_uid` = `<prefix>-<product.id>` dùng cho id/name radio màu (`swatch-<uid>-<n>`), form "+" (`QuickAdd-<uid>`) và lưới cỡ (`SizeGrid-<uid>-<n>`). Cần, và phải khác nhau cho từng thẻ, khi cùng sản phẩm hiện 2 lần trên trang |
| `sizes` | string | Không | `(min-width: 768px) 25vw, 50vw` | Thuộc tính `sizes` của ảnh |
| `loading` | string | Không | `lazy` | `lazy` hoặc `eager`; chỉ áp cho ảnh đầu ĐANG HIỆN lúc tải (có thể là ảnh của màu chọn sẵn, mục 1.12), ảnh khác luôn lazy |
| `fetchpriority` | string | Không | — | Chỉ `high` mới in `fetchpriority="high"` |
| `quick_view` | boolean | Không | trống (falsy) | `true` khi trang đã in vỏ quick view ([quick-view-dialog-liquid.md](quick-view-dialog-liquid.md)): in icon kính lúp `a[data-quick-view]` (cần cả `settings.card_quick_view_show`). Dưới 48em icon bị ẩn và "+N" đi tới trang sản phẩm (FIX-34). Trống: không có icon |

**Bẫy `quick_view`:** truyền mà trang KHÔNG in vỏ thì icon có `data-quick-view` nhưng loader không tìm thấy `[data-quick-view-root]`, click vẫn là link thường (không lỗi). In vỏ mà không truyền thì không icon nào mở được quick view. Nơi gọi production truyền `quick_view: settings.card_quick_view_show` ([main-collection-liquid.md](main-collection-liquid.md)).

**Quy ước nơi gọi (Biên bản PRD-08 T06):** hàng đầu (4 thẻ đầu) `loading: 'eager'`, thẻ 1 thêm `fetchpriority: 'high'`. **Bẫy:** do nơi gọi quyết; không dựa vào `section.index`.

Nơi gọi (Grep `render 'product-card'`, 2026-12-26): `sections/main-collection.liquid` (nơi duy nhất truyền `quick_view`), `main-cart`, `product-recommendations`, `recently-viewed`, `collection-tabs`, `collection-tab-cards`, `shop-the-image`, `main-search` (khi tìm không ra kết quả) (đều trong `sections/`), `blocks/_product-style-with.liquid`; fixture `sections/qa-product-card.liquid` (không truyền `quick_view`), fixture `sections/qa-product-card-hover.liquid` (truyền `quick_view`); ví dụ `{% doc %}` không tính. Fixture `qa-*` gitignored. Snippet này gọi `render 'product-badges'` và `render 'sale-label'` (mục 1.14), `render 'product-card-sizes'` (mục 3) và `render 'icon'` (`zoom-in`, `plus`).

## 3. Hợp đồng DOM
Trách nhiệm: render MỘT thẻ (markup + CSS tầng 3 của nó). Không lấy dữ liệu ngoài `product` và `settings`; không cart/fetch (việc của JS).
```
div.product-card.color-<scheme>[--lines-N][--sold-out][data-product-card][data-slides-ready][data-swatch-selected]
  div.product-card__media (aspect-ratio)
    div.product-card__zones                         (khi has_zones: card_image_hover == 'zones' và ≥ 2 ảnh)
      a.product-card__zone[href=product.url][aria-hidden=true][tabindex=-1]  × zone_count (≤ 5)
        span.product-card__zone-image
          zone 1: img.product-card__image--primary    zone 2..n: template > img.product-card__image
    (không có zones) img.product-card__image--primary [+ --secondary khi has_secondary]
    div.product-card__badges > span.product-card__badge × 1–2   (từ snippet product-badges; không nhãn thì không in)
    fieldset.product-card__swatches (khi swatch_position = image_top_right)
      … input/label swatch … + a.product-card__swatch-more[href=product.url][data-quick-view khi has_quick_view]  (khi swatch_hidden > 0; ở mọi vị trí swatch)
    template[data-swatch-images="<id radio>"]       (≤ 5 img.product-card__image--swatch khi có zones)
    template[data-swatch-sizes="<id radio>"]        (form.product-card__sizes của màu; chỉ khi has_size_templates)
    div.product-card__icons
      a.product-card__icon.product-card__icon--quick-view.color-<scheme>[data-quick-view]
      div.product-card__action.color-<scheme>
        form.product-card__sizes[data-product-card-form]   (has_size_grid; từ snippet product-card-sizes)
          HOẶC form.product-card__form[data-product-card-form] > input[name=id] + button.product-card__icon--add
        div.product-card__status[role=status][aria-live=polite][data-adding][data-added][data-failed]
  div.product-card__info
    [swatches top] [div.product-card__vendor] a.product-card__title > span.product-card__title-text
    div.product-card__price [… span.product-card__price-saving]  div.product-card__rating  [swatches bottom]
  script[src=product-card.js][defer]   (khi needs_card_js)
```
`needs_card_js` = `has_quick_add` hoặc `has_quick_view` hoặc `has_zones` hoặc `swatch_option` hoặc `has_size_grid`. Mỗi thẻ in một thẻ script (trình duyệt tải một lần; JS tự chặn chạy hai lần).

Hợp đồng DOM/JS (đổi là gãy mà không báo lỗi):
| Phần tử/thuộc tính | Ai ghi | Ai đọc | Ý nghĩa |
|---|---|---|---|
| `[data-product-card]` | Liquid | JS | Gốc thẻ; JS dùng `closest` |
| `.product-card__zone-image > template` | Liquid | JS (`pointerenter` chuột) | Ảnh vùng 2..n; JS thay bằng `content`; đặt `data-slides-ready` |
| `form[data-product-card-form]` + `button[name=id]` | Liquid | JS (`submit`) | `FormData(form, submitter)`: biến thể = nút bấm |
| `.product-card__action`, `.product-card__status` + `data-adding/added/failed` | Liquid | JS | Vùng thông báo; `data-error` hoặc `data-success` do JS đặt trên `.product-card__action` |
| `input[data-swatch-url]` | Liquid | JS | Có thuộc tính JS mới xử lý; giá trị là `href` mới |
| `template[data-swatch-images="<id>"]`, `template[data-swatch-sizes="<id>"]` | Liquid | JS (tìm theo `radio.id`) | Ảnh và lưới size của màu |
| `[data-swatch-selected]` trên `.product-card` | Liquid (lúc tải, mục 1.12), JS | CSS | Có khi thẻ đang hiện ảnh của một màu thay cho ảnh gốc. JS chỉ bật khi màu vừa chọn có template ảnh |
| `.product-card__image--swatch` (trên `<img>` hoặc `<template>`) | Liquid, JS | CSS (`:has()`), JS | Ảnh của màu; JS xóa hết trước khi đặt ảnh màu mới |
| `.product-card__title`, `.product-card__zone`, `a[data-quick-view]` | Liquid | JS | JS đặt lại `href` khi đổi màu. PRD-08d: `a[data-quick-view]` gồm cả `a.product-card__swatch-more` (mục 1.8) |
| `a[data-quick-view]` dưới 48em | Liquid | CSS, JS | FIX-34: CSS ẩn icon kính lúp; JS bỏ qua mọi `a[data-quick-view]` nên "+N" là link thường (mục 1.10) |

Chọn thế này | lý do (đã ghi nhận):
| Chọn | Lý do |
|---|---|
| Tên là link, không heading | Nơi gọi sở hữu dàn ý trang (`{% doc %}`) |
| Link tên phủ cả thẻ bằng `::after` | Không lồng nút trong link (kế hoạch PRD-08 §5) |
| Ảnh `alt=""` | Tên sản phẩm ở link ngay cạnh (ảnh trang trí) |
| Vùng ảnh `aria-hidden` + `tabindex="-1"` | Vùng chỉ cho chuột; bàn phím dùng link tên (kế hoạch PRD-08c AC C5) |
| Kính lúp là `<a href=product.url data-quick-view>` | Vẫn là link thật khi không JS/mở tab mới (Biên bản `docs/plans/quick-view.md`) |
| ~~Swatch chỉ hiển thị (`<li>`)~~ → radio + label | Mục 1.4 |

Lưới size: map `size_grid_map` ghép chuỗi `~<handle màu>=<size url-encoded>^<variant id>^<còn hàng>`; entry màu hiện tại dùng token `~#main=`; template từng màu (chỉ khi `product.variants_count <= 250`, `has_size_templates`) thêm entry từ `product.variants` (Shopify cắt ở 250). Chi tiết markup từng ô: [product-card-sizes-liquid.md](product-card-sizes-liquid.md).

## 4. Setting đọc và trạng thái hiệu lực
Hiệu lực: **Ngay** = snippet đọc và đổi là thấy (Grep `settings.<id>` trong file, 2026-12-11); **Chưa nối** = chưa file nào đọc.
| Setting id | Chỉnh gì | Hiệu lực |
|---|---|---|
| `card_color_scheme` | class `color-<id>` | Ngay |
| `card_image_ratio` | `adapt` → `--stf-product-card-ratio` = tỉ lệ ảnh đầu đang hiện lúc tải (0.8 nếu không ảnh); khác → biến 2a `--stf-card-image-aspect-ratio` | Ngay |
| `card_content_alignment` | qua `--stf-card-content-align` | Ngay (biến 2a) |
| `card_image_hover` (select `none` / `second_image` / `zones`, default `second_image`) | `zones`: vùng hover ≤ 5 (cần ≥ 2 ảnh, `has_zones`); `second_image`: ảnh 2 khi hover (cần ≥ 2 ảnh, `has_secondary`); `none`: không đổi ảnh | **Ngay** (PRD-08d; Grep `settings.card_image_hover` trong snippet) |
| ~~`card_image_hover_zones`~~, ~~`card_secondary_image_hover`~~ | **ĐÃ GỠ khỏi schema** (PRD-08d, mục 1.8). Code không đọc | — (còn 2 khóa mồ côi trong `settings_data.json`) |
| `card_show_vendor`, `card_title_max_lines`, `card_show_rating` | vendor; class `--lines-N` (0 = không giới hạn); rating từ `product.metafields.reviews.rating` | Ngay |
| `card_swatch_position` | `top`, `bottom`, `image_top_right` | Ngay |
| `card_swatches_show`, `card_swatches_max` | nhóm radio của option đầu có swatch; "+N" | Ngay |
| `card_show_price`, `card_show_compare_price`, `card_show_price_range` | giá, giá gạch, "From …" | Ngay |
| `card_quick_add_show` (default `true`), `card_quick_add_color_scheme` | "+" và lưới size; class `color-<id>` ở `.product-card__action` | Ngay |
| `card_quick_view_show` (default `true`), `card_quick_view_color_scheme` | icon kính lúp (cùng tham số `quick_view`); class `color-<id>` | **Ngay** (PRD-08c: snippet nay đọc trực tiếp; trước đó chỉ nơi gọi đọc) |
| `badge_sale_show`, `badge_sale_type`, `badge_soldout_show`, `badge_card_position`, `badge_card_direction`, `badge_card_size` | badge sale và hết hàng. Từ 2026-12-26 đọc trong `product-badges.liquid`, không còn trong file này | Ngay |
| `badge_new_show`, `badge_new_period`, `badge_custom_show`, `badge_custom_source`, `badge_custom_tag_prefix` | nhãn New và nhãn tùy chỉnh, đọc trong [product-badges](product-badges-liquid.md) | Ngay |
| `badge_sale_in_price` | phần giảm cạnh giá: `percentage` (mặc định), `amount`, `off` (mục 1.14) | Ngay |
| `card_quick_add_icon` (mặc định `header` = icon giỏ hàng), `card_quick_view_icon` (mặc định `expand`) | chọn SVG cho nút quick add / quick view qua `render 'icon'` (bảng ánh xạ mục 1.9; 2 option NỢ SVG, 2 ánh xạ giả định) | **Ngay** (FIX-31, 2026-12-18; Grep `settings.card_quick_` trong snippet) |
| `radius_product_cards`, `radius_product_badges` (qua biến 2a) | bo góc media thẻ (`--stf-card-radius-factor` × `--stf-radius-md`) và badge (`--stf-badge-radius-factor` × `--stf-radius-xs`) | **Ngay** (FIX-31; trước đó rỗng) |
| `card_quick_view_action` | **ĐÃ XÓA** (2026-12-11) | — |

Khóa dịch: `product_card.*` (20 khóa, bảng ngay dưới). Khóa schema: xem [en-default-schema-json.md](en-default-schema-json.md) mục 1h.

**Khóa locale dùng ở file này** (Grep `product_card.` 2026-12-11):
| Khóa | Dùng cho |
|---|---|
| `quick_view_named` | `aria-label` kính lúp |
| `add_to_cart_named` | `aria-label` nút "+" |
| `size_add_named`, `size_sold_out_named` | `aria-label` ô size (trong snippet sizes) |
| `adding`, `added`, `add_error` | `data-adding/added/failed` của `.product-card__status` |
| `sold_out`, `badge_*`, `from_price`, `sale_price`, `regular_price`, `swatch_more`, `rating*` | badge (trong `product-badges`, `sale-label`), giá, swatch, rating |
| `discount` | chữ ẩn "Discount" trước "-20%" cạnh giá (2026-12-26) |
| `swatch_more_view` | phần chữ ẩn của "+N", dùng cho cả hai hành vi (FIX-34); nhận `count` và `product` |
**Đã xóa:** khóa quick view của "+N" (FIX-34, mục 1.10), `swatch_more_label` (PRD-08d), `add_to_cart`, `choose_options`, `choose_options_named` (nút chữ). Grep 2026-12-11 không còn nơi nào trong `snippets/ sections/ blocks/ assets/` dùng ba khóa này (`quick_view.add_to_cart` là khóa khác). Locale ngôn ngữ khác: chỉ có `en.default*.json`, không có gì cần đồng bộ.

## 5. Ảnh
`image_url: width: 1066` + `widths: '165, 250, 360, 533, 720, 940, 1066'`, `sizes` do nơi gọi. Ảnh 1: `loading` do nơi gọi, `fetchpriority: 'high'` chỉ khi `fetchpriority == 'high'`. Ảnh vùng 2..n và ảnh swatch: `lazy`, `decoding: async`, nằm trong `<template>` nên chưa request. Không có ảnh thì dùng ảnh xem trước của media nổi bật (3D, video; FIX-67); không có cả hai: `placeholder_svg_tag` `product-1`, giữ tỉ lệ bằng `aspect-ratio` của `.product-card__media`.

## 6. CSS
Tầng 3: một `{% stylesheet %}` cuối file; KHÔNG có `{% style %}` ngoài `style=""` inline của `--stf-product-card-ratio` và biến ô màu. CSS lưới size ở [product-card-sizes-liquid.md](product-card-sizes-liquid.md). Điểm cần biết:
| Quy tắc | Lý do (trong code) |
|---|---|
| `.product-card__zones` `z-index: var(--stf-z-raised)`; `.product-card__zone` flex + `::after` là vạch | Vùng nằm trên lớp phủ link tên; vạch là phần tử in-flow đẩy xuống đáy, để ảnh vẫn phủ cả media |
| `.product-card__zone-image { position:absolute; inset:0; pointer-events:none }` | Ảnh phủ cả media, chỉ dải vùng nhận con trỏ |
| Ảnh vùng 2..n `opacity: 0`, `opacity: 1` ở `.product-card__zone:hover .product-card__zone-image` trong `@media (hover: hover)` | `:hover` dính sau chạm trên cảm ứng |
| `.product-card__icons`: ẩn bằng `opacity` + `transform`, hiện ở `:hover`/`:focus-within`/`:has([data-loading], [data-error])`, luôn hiện ở `@media (hover: none)` | Tab vẫn tới được; chỉ transform/opacity; đang thêm hoặc lỗi thì không biến mất |
| `.product-card__icons { pointer-events: none }` + con dùng `--stf-product-card-icons-pointer` | Cột phủ cả media khi có lưới nhưng không chặn hover vùng ảnh (Biên bản T02b) |
| `.product-card__action { background-color: transparent }` | Class scheme chỉ truyền biến, không phủ nền lên ảnh |
| `.product-card__status`: ẩn trực quan; `.product-card__action[data-error] .product-card__status` hiện dòng nhỏ phủ trên media | Lỗi thêm giỏ nhìn thấy mà không đẩy layout |
| `.product-card[data-swatch-selected] .product-card__zone:not(:has(.product-card__image--swatch))` → `display: none` | Màu có k < n ảnh: các vùng không có ảnh bị bỏ, k vùng còn chia đều; còn 1 vùng thì không vạch |
| `@media (hover: none)`: `.product-card .product-card__image--secondary { display: none }` | PRD-19d: cảm ứng không hover được nên giữ ảnh 1 (chạm để lại `:focus-within`). Dùng `display: none` thay vì ẩn bằng độ mờ: ảnh `lazy` không có hộp thì **không bị tải**. Áp cho cả ảnh phụ của màu đã chọn. Không còn phụ thuộc thứ tự nguồn vì luật khai `display`, không tranh thuộc tính với luật hiện ảnh. Cái mất (người dùng chốt 2026-12-22): chạm vào thẻ không còn thoáng hiện ảnh thứ hai |
| `.product-card__swatch-more` (PRD-08d): `position: relative`, `text-decoration: none`; `::before` trong suốt `inset: calc(var(--stf-space-4) * -1) 0`; hover (trong `@media (hover: hover)`) đảo `color: scrim` / `background: on-media`; focus-visible dùng chung luật halo với `.product-card__icon` | Mục 1.8 |
| `.product-card__badge { overflow-wrap: anywhere }`; luật chia chỗ nhãn và ô màu; `@container product-card (width < 8rem)` | Mục 1.14. Màu `--new`, `--custom` nằm ở `product-badges.liquid` |
| `@media (width < 48em)`: `.product-card__icon--quick-view { display: none }`; `.product-card__action[data-error] .product-card__status { inset-block-end: calc(100% + var(--stf-space-8)) }` | FIX-34: không quick view trên điện thoại (luật phải đứng sau `display: grid` của `.product-card__icon`); dòng lỗi nằm cách nút "+" một khoảng |
| `.product-card__swatch-input:focus-visible + .product-card__swatch::after` + `forced-colors` | Vòng focus hai tông; `forced-color-adjust: none` bị `::after` kế thừa nên màu hệ thống đặt tường minh |
| Cỡ chữ tiêu đề/giá `--stf-fs-md`/`--stf-lh-md` | Biên bản PRD-08 12-09 "A" (13/20). **Lưu ý:** giá trị do người làm chọn, designer chưa xác nhận trong tài liệu này |

## 7. Hiệu năng và ngân sách
| Mục | Trần | Đo (điều kiện) |
|---|---|---|
| CSS thêm ở product-badges-more (nhãn, thẻ, giá) | 1,5 KB | **+1.451 B** min (mục 1.14). `product-card` + `product-card-sizes` nay 15.640 B; Lighthouse: không chậm hơn bản trước |
| CSS thẻ (product-card + product-card-sizes, min), PRD-08d | **14.400 B** (Biên bản 12-18) | **14.396 B** (báo cáo T02-P1). Request, JS theme (11) và CSS file (2) bằng B0; CLS thẻ = 0 (T06-P1) |
| CSS thẻ, PRD-08c (lịch sử) | **13.600 B** (Biên bản PRD-08c T04; chuỗi 10.650 → ~13.150 → 13.600) | **13.536 B** (báo cáo nghiệm thu; chưa tự chạy lại minify) |
| JS `product-card.js` (min) | **3.300 B** (Biên bản T04, từ 3.151) | 3.193 B min (báo cáo). `wc -c` raw 7.285 B, gzip raw (có chú thích) 2.614 B, 2026-12-11. JS lúc tải so `dev`: −4.306 B min (T06-P2, vì bỏ `carousel-slider.js` khỏi thẻ) |
| JS toàn theme | ≤ 16 KB gzip (16.384 B) | 15.630 B gzip (báo cáo nghiệm thu) |
| Lighthouse `/collections/all` mobile | không hồi quy có ý nghĩa so `dev` (C4) | Perf trung vị dev 91 / mới 89, p = 0,78 (10–11 lượt xen kẽ, Lighthouse 13.6.0, mobile mặc định, nghỉ 30 s); A11y 100; CLS 0. Dữ liệu: `docs/perf/product-card-hover-t06/p1-mobile/summary.json` |
| `theme profile` thẻ | — | 27,0 → 27,1 ms (10 lần, p 0,97) |
| DOM/thẻ có lưới | ≤ +15 node (C4) | ~+5–12 node (suy luận, chưa đếm trực tiếp) |
| Ảnh lúc tải | 0 ảnh 2..5 trước tương tác | C1-INT2: hover chuột tải đúng 4 ảnh 2..5; 0 ảnh trong `template` bị request lúc tải |

## 8. Trạng thái và nội dung biên
| Trạng thái | Hành vi (từ code) |
|---|---|
| 1 ảnh | Không `has_zones`: không chia vùng, không vạch. Nợ kiểm (AC-T02a-N1) |
| Từ 2 nhãn, chữ phóng to | Khung ảnh cao tối thiểu 7.5rem, có thể cao hơn thẻ bên cạnh (mục 1.14) |
| Sản phẩm giảm giá, thẻ hiện "From …" | Không có phần giảm cạnh giá |
| ≥ 6 ảnh | `zone_count = at_most 5` |
| Hết hàng toàn bộ | `can_add_to_cart` false: ẩn "+" và lưới, badge hết hàng giữ; kính lúp vẫn có |
| Có option Size, dưới 48em (FIX-34, mọi số cỡ) | Lưới ẩn (`display: none`, không focus được), không có kính lúp; muốn chọn size thì vào trang sản phẩm qua link tên hoặc "+N". Từ 48em lưới hiện (trần 10) |
| "+N" (PRD-08d, FIX-34) | Từ 48em và có quick view: mở quick view (đúng màu đang chọn vì JS đổi `href`). Dưới 48em, không có quick view, hoặc tắt JS: link tới trang sản phẩm |
| >10 size / không option Size / 3 option | chỉ kính lúp (chưa kiểm thật: AC-T01b-N1, AC-T02b-N2) |
| Size hết hàng | ô `disabled`, gạch ngang, `aria-label` riêng |
| >250 biến thể | `has_size_templates` false: ô size theo màu không có template; đổi màu thì JS ẩn lưới cũ (`grid.hidden`) |
| Không JS | form `/cart/add` vẫn thêm được; ảnh 2..n và đổi màu không hoạt động |
| `hover: none` | Icon/lưới luôn hiện; không vùng, chỉ ảnh 1 |

## 8b. Khả năng truy cập
Kết quả báo cáo nghiệm thu (T07-A1, Chromium + Firefox): axe 0 trên `/collections/all` 375/1440 (nghỉ/hover/Tab); Tab thẻ → kính lúp → ô size → drawer → Esc trả focus về đúng ô; `role=status` đọc Adding/Added/lỗi 422; 320 px không cuộn ngang. Lưới là `fieldset` + `legend`; vùng ảnh `aria-hidden`. P2: ô "2XL" rộng 23 px ở 320 trên Chromium (Firefox 24 px), qua WCAG 2.5.8 nhờ khoảng cách. **CHỜ NGƯỜI:** NVDA/VoiceOver (AC-T07-A2). Nợ: forced-colors 375 (AC-T02b-A1). Từ FIX-14 biên ô/icon KHÔNG còn là viền màu chữ + quầng nền: là viền trong suốt + `--stf-shadow-sm` (forced-colors: ButtonText); tương phản biên bằng bóng chưa đo bằng công thức; số đo tương phản từng scheme chưa có trong tài liệu này (chỉ scheme-1 đã kiểm, nợ "color scheme ngoài scheme-1").

## 9. Rủi ro, hạn chế, nợ kiểm
| Mục | Chi tiết | Trạng thái |
|---|---|---|
| Refresh treo (mạng chết) | Ô/nút kẹt ở "đang thêm" vì chờ `load()`/`refresh()` ([product-card-js.md](product-card-js.md)) | P2, người dùng giữ |
| Nợ kiểm PRD-08c | AC-T01b-N1, AC-T02a-N1, AC-T02b-N2, AC-T02b-A1, AC-T06-P3 (long task CPU ×4 hover) + INP click "+" CPU ×4 (32–208 ms, chưa phân rã), AC-T07-A2, Firefox/WebKit cảm ứng thật, theme editor thật, scheme ngoài scheme-1 | XONG-NỢ-KIỂM, trả ở mốc template |
| Lighthouse Perf mobile | 89 so mục tiêu ≥ 91 (CLAUDE §1): chênh với `dev` (91) không có ý nghĩa thống kê (p 0,78) nhưng số tuyệt đối dưới ngưỡng; phương án dự phòng B (mục 1.5) | Theo dõi ở mốc template |
| Template swatch nặng | Thẻ nặng nhất 12,5 KB HTML ảnh swatch (5 ảnh/màu) | Ghi nhận, cân nhắc cắt |
| Cảnh báo console `shop_events_listener … findProductAndVariantInCollection` khi form thẻ submit | Script analytics của Shopify, chưa đối chiếu trên `dev` | Ghi nhận |
| ~~Thứ tự nguồn quanh `hover:none`~~ | PRD-19d thay luật bằng `display: none` (mục 6), việc giữ ảnh 1 trên cảm ứng không còn dựa vào thứ tự nguồn | ĐÃ ĐÓNG |
| ~~Bo góc ảnh/badge vô hiệu~~ | Đã nối ở FIX-31 (mục 1.9). Pill trên badge kín; card chỉ square/rounded | ĐÃ ĐÓNG |
| NỢ SVG và giả định icon | "Eye", "Tote bag minimal" chưa có SVG; basket-minimal/classic ánh xạ giả định (mục 1.9) | Chờ designer |
| Nợ PRD-08b | T01-N1…, profile Liquid T06-P2, Firefox/WebKit, thẻ ≥ 3 màu | XONG-NỢ-KIỂM |
| Một `<script>` mỗi thẻ | Tải một lần; HTML lặp | Giữ, ghi chú PRD-16 |

## 10. Tự kiểm tra / Checklist khi sửa
1. `shopify theme check --path .` → 0 error.
2. `?view=qa-product-card-hover` (Chromium, 1440, chuột): thẻ ≥ 2 ảnh có `a.product-card__zone` × min(ảnh, 5); HTML chưa có `<img>` ở vùng 2..n (còn `<template>`); chưa có `data-slides-ready`.
3. Rê chuột vào thẻ: có `data-slides-ready`, 0 `<template>` trong `.product-card__zone-image`, Network thêm đúng (n−1) ảnh; rê từng vùng k: ảnh k hiện, vạch k đậm.
4. 375 cảm ứng (`hover: none`): "+" luôn hiện, không kính lúp, không lưới (FIX-34); chỉ ảnh 1; không vạch. Khi `card_image_hover` = `second_image` (PRD-19d): `.product-card__image--secondary` computed `display: none`, Network có 0 request cho ảnh đó.
5. Thẻ 1 biến thể còn hàng: có "+" (không lưới). Thẻ option Size 2–10 giá trị: có `form.product-card__sizes` với đúng số `button[name=id]`; size hết hàng `disabled`. Thẻ >10 size hoặc không có Size: chỉ kính lúp. (Các kỳ vọng về lưới và kính lúp là từ 48em; dưới 48em không thẻ nào hiện chúng.)
6. Bấm ô size còn hàng khi có drawer: 1 POST `/cart/add.js` với id đúng (màu đang chọn + size), ô hiện 3 chấm (`data-loading`), drawer mở, Esc trả focus về ô.
7. `card_image_hover` = `second_image` (mặc định): không `.product-card__zones`, ảnh 2 hiện khi hover; `zones`: có `.product-card__zones`, không ảnh phụ riêng; `none`: không đổi ảnh. Tắt `card_quick_add_show`: không "+" và không lưới. Tắt `card_quick_view_show`: không `a[data-quick-view]`. Console 0 lỗi.
8. Chọn màu có ảnh khớp: `data-swatch-selected` có mặt; ảnh swatch nằm trong `.product-card__zone-image` thứ k; `href` của title/vùng/kính lúp chứa `?variant=`; lưới size được thay bằng lưới của màu. Chọn màu không có template ảnh: cờ tắt, ảnh gốc hiện, link vẫn đổi.
8b. (FIX-54) Từ `tools/`: `node qa/card-color-behavior.cjs images` (trang lọc Black): mã thoát 0; ảnh gốc bị ẩn không có request nào.
8c. (FIX-49) 0 "Liquid error"; mọi `form[data-product-card-form]` trên trang có `id` khác nhau.
9. Lúc tải: 0 request ảnh từ `template`. CSS thẻ ≤ 13.600 B min (đo 13.536); `product-card.js` ≤ 3.300 B min (đo 3.193); tổng JS ≤ 16.384 B gzip (đo 15.630).
10. `.product-card__title` cao ≥ 24 px (computed).
11. Kính lúp: trang có `quick_view` bật → mỗi thẻ có `a[data-quick-view]`; từ 48em click mở quick view (dưới 48em kính lúp ẩn); Ctrl+click mở tab mới.
12. CLS thẻ = 0 qua hover và thêm giỏ.
13. (PRD-08d) Thẻ có `swatch_hidden > 0`: `a.product-card__swatch-more[href]`; tên truy cập bắt đầu bằng "+N" (từ FIX-34 tên luôn dạng "+23 more colors, view …"). Từ 48em Enter mở quick view, Esc trả focus về "+N"; dưới 48em Enter/chạm đi tới trang sản phẩm, 0 dialog, 0 request `quick-view.js`.
14. (FIX-34) 375/414/767 px: 0 `.product-card__icon--quick-view` và 0 `.product-card__sizes` có rect > 0, kể cả sau khi đổi swatch; nút "+" cách mép phải và dưới ảnh 12px (±0,5); dòng lỗi (422) cách nút 8px (±1). 768/1440: như trước, lưới 5 cột. Lệnh (từ `tools/`): `node qa/fix34-card.cjs n1|n2|n3`.
15. (PRD-08d, lịch sử) HTML mặc định trên `/collections/all` giống hệt trước PRD-08d trừ "+N" và class `--sizes-many` (T01-N3: 24 + 10 thẻ, 0 khác).
16. (FIX-31) Mặc định: nút `.product-card__icon--add` in SVG giỏ hàng (không còn `+`), `--quick-view` in `zoom-in`; `aria-label` không đổi. Đổi `card_quick_add_icon` sang `icon-plus` → `plus`; `card_quick_view_icon` sang `magnifier` → `search`. 0 lần in `arrow-right`. `theme check --path .`: 6 cảnh báo, LiquidComplexity product-card = 123.
17. (FIX-31) Media thẻ computed `border-radius` = factor × 12px; badge = factor × 6px (Square 0, Rounded 1×, Pill 9999× chỉ badge).
18. (product-badges-more) Setting mặc định, sản phẩm một mức giá đang giảm 20 %: `.product-card__price-saving` = "-20%", ngay trước là chữ ẩn "Discount". Thẻ "From …": 0 phần tử này.
19. (product-badges-more) Thẻ không bao giờ có quá 2 `.product-card__badge`.
20. (product-badges-more) Thẻ 2 nhãn, không có ô màu trên ảnh, 320, 360 và 375 px, chữ 200 %: nút "+" che 0 px² chữ nhãn; đáy các thẻ cùng hàng lệch ≤ 1 px. Chữ 100 %: khung ảnh cao như thẻ một nhãn.

Cập nhật tài liệu này khi: đổi hợp đồng `data-swatch-*`, `data-slides-ready`, `data-product-card-form`, đổi tham số `{% doc %}`, class hoặc `data-*`, thêm/đổi/nối setting `card_*` (kể cả FR-PCH-1; FIX-31 đã nối icon), designer gửi SVG "Eye"/"Tote bag minimal" hoặc xác nhận ánh xạ basket, đổi `max_zones` hay ngưỡng 10 size, đổi trần byte (hiện 14.400 B), đổi ngưỡng ẩn 48em (CSS và `product-card.js` phải cùng mốc), đổi giá trị của select `card_image_hover`, thêm nơi gọi production (PRD-16 `search-result-card`), hoặc foundation áp hệ số bo góc.

## Câu hỏi mở
- (product-badges-more) Đo lại trên trang thật sau khi có `min-height`: T02-A1 ở 320, cùng T02-N1, N2, P2.
- (PRD-08d) Vùng bấm "+N" 27×24 px do người làm chọn: designer xác nhận. (Câu hỏi về trần 6 size đã hết hiệu lực từ FIX-34.)
- (FIX-34) Tên "+N" đọc "view …" kể cả khi từ 48em bấm vào mở quick view: chủ dự án có chấp nhận lâu dài không? Kế hoạch chỉ ghi "một câu trung tính đúng cho cả hai".
- (FIX-34) Chờ người: kiểm thẻ trên iPhone 8 Plus thật (AC-F34-8).
- (PRD-08d) Hai khóa cũ trong `settings_data.json` có bị editor bỏ khi lưu không: chưa kiểm chứng; chủ dự án quyết có dọn tay không.
- (PRD-08d) `product-card.liquid` LiquidComplexity 123 (> 120): có tách snippet swatch không, hỏi lead (backlog).
- (PRD-08c) Lý do chọn trần **5** vùng/ảnh: Biên bản ghi là ràng buộc người dùng (spec §1.1) nhưng không nêu lý do; hỏi chủ dự án.
- (PRD-08c) Phương án cuối cho AC-T03-P2 vế 5: Biên bản chốt thứ tự A (`contain`, đo lại ×3) rồi D (đo ở CPU ×1); báo cáo ghi AC-T06-P3 vẫn nợ nhưng không ghi A có được áp hay D đã dùng. Hỏi lead. Số long task (lượt 2 = 9, lượt 3 = 0 trong 6 lần) cần đo lại ≥ 5 lần.
- (PRD-08c) Lighthouse Perf mobile 89 (mới) so mục tiêu ≥ 91: chủ dự án quyết có chuyển lưới sang phương án B hay chấp nhận (Biên bản: "nếu A/B Perf mobile tụt có ý nghĩa" mới chuyển; p 0,78 nên không đạt điều kiện chuyển).
- (PRD-08c) Spec §12.2 Q1–3, Q5 (chu kỳ 3 chấm), Q9–11, Q13, Q15–16, Q19 và câu (r): chữ ô size 11 px vs ~12 px; ô hết hàng chỉ khác bằng gạch ngang. Designer xác nhận. Giá trị mặc định lấy token có sẵn do người làm chọn.
- (FIX-13/14) P2: `justify-content: left` không theo RTL; nhãn size dài cắt sớm; ô 24,69 px ở 375 sát ngưỡng 24; vòng swatch chưa chọn ≈ 1,3:1 với màu nhạt; ô size chỉ còn bóng trên ảnh trắng; offset `.product-card__status` dư 4 px. Designer xác nhận.
- (PRD-08c) Số khớp CSS 13.536 B, JS 3.193 B và DOM +5–12 node lấy từ báo cáo; tài liệu chưa tự minify/đếm.
- (PRD-08c) Số lượng ảnh swatch giữ 5 dù màu có ít vùng hơn (12,5 KB template): có cắt không, hỏi lead.
- (PRD-08c, §0.5 luật 1) `product-card.liquid` vẫn lớn (≈ 43,7 KB raw, ~500 dòng Liquid trước `{% stylesheet %}`) và làm: tính trạng thái, bản đồ size/màu, ghép ảnh swatch, markup, CSS. Đã tách lưới size; có tách thêm phần "bản đồ biến thể" hay không chưa được quyết. Hỏi lead.
- Cỡ chữ 13/20 cho tiêu đề và giá, tương phản giá lệch ảnh, kiểu ô "đã chọn" 2 px, +4/+6 px chiều cao do tiêu đề 24 px: designer xác nhận (PRD-08/08b). Lý do chọn viền 2 px chưa được ghi nhận.
- (PRD-08b) P2 thứ tự nguồn quanh `hover:none`: thêm chú thích hay đổi selector? css-builder/lead quyết.
- Số khóa `product_card.*` (20, đếm từ `locales/en.default.json` 2026-12-26) cần giữ khớp khi sửa locale.
