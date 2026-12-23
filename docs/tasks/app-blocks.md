# app-blocks — kế hoạch task (PRD-21a: khối ứng dụng, Custom Liquid)
Nguồn: `docs/plans/app-blocks.md` (ĐÃ CHỐT 2026-12-23, có kết quả T0), điểm lead đã quyết trong lượt giao 2026-12-23; không có Figma/spec; code `dev` @ e7f2426. 2026-12-23, task-planner. Trạng thái: ĐÃ DUYỆT G2a. Phạm vi: chỉ 21a.

## 0. Tóm tắt
**Đường:** đầy đủ. Theo 12.2, trượt (1) có JS và (2) sửa `cart-drawer` nạp mọi trang; đạt (3) 2 setting, (4) không thêm ảnh, (5) không thêm dữ liệu product.

**Rủi ro perf:** (a) ảnh LCP: không, theme không in ảnh nào mới · (b) JS lúc tải: có, `cart-drawer.js` thêm một điều kiện, 0 request thêm · (c) xê dịch: có, `.cart-drawer__content` đổi `min-height` khi có vùng ứng dụng · (d) file mọi trang: có, `cart-drawer.liquid` và bundle CSS → perf-auditor cấp block: **không**; functional-qa đã mở fixture nên đo CLS luôn, code-reviewer đếm byte.

| Task | Áp dụng | Agent | File chính | Ước tính | Phụ thuộc | Nhánh |
|-|-|-|-|-|-|-|
| 01-02 | Có (gộp) | liquid-builder → css-builder | 4 file mới, 3 section, 1 locale | 0,5–0,75 ngày | – | `feat/PRD-21a-app-blocks-t01-02-frame-style` |
| 03 | Có | js-builder | `assets/cart-drawer.js` | ≤ 0,25 ngày | 01-02 | `feat/PRD-21a-app-blocks-t03-behavior` |
| 04 | N/A | | | | | trạng thái có/không có ứng dụng là CSS, nằm ở 01-02 |
| 05 | N/A | | | | | chỉ có locale `en`; khóa schema thêm ở 01-02; 0 chuỗi cho khách |
| 06 | N/A | | | | | Lighthouse đo ở mốc template; byte, request, CLS đã có AC |
| 07 | N/A | | | | | A1 kiểm ở 01-02; T03 không đổi markup; ứng dụng thật ngoài tầm theme |

Ước tính ban đầu, chưa hiệu chỉnh. 0 phụ thuộc chưa merge.

**Vì sao 2 task:** gộp 01+02 để ít lượt; 03 riêng để thay đổi JS trên mọi trang có diff một dòng. Mất: 01-02 có 9 AC (trần 8). Tách thêm giỏ và section thì tốn một nhánh, một lượt kiểm cho 3 file nhỏ.

## 1. AC của block → AC task
| AC block | AC task |
|-|-|
| N1 | T01-02-N4 (khung editor), T03-N4 (ứng dụng thật) |
| N2 | T01-02-N1; form trong vùng: T03-N1 |
| N3 | T01-02-N2 |
| P1 | T01-02-P1, P2; T03-P1 |
| A1 | T01-02-A1 |
| R1 | T01-02-R1, R2; T03-N3, R1 |

## 2. Thứ tự
0. **Trước khi builder sửa gì:** functional-qa dựng công cụ và chụp bản TRƯỚC trên `dev` (mục 2.2). Bỏ bước này thì không chấm được T01-02-P2.
1. T01-02: liquid-builder → css-builder → CR, FQ, AX → người dùng làm T01-02-N4 → snapshot.
2. N4 không đạt thì DỪNG, bàn lại (kế hoạch §8), không mở T03.
3. T03: js-builder → CR, FQ → snapshot → người dùng làm T03-N4 → tài liệu C2.

CR = code-reviewer, FQ = functional-qa, AX = a11y-auditor. FQ: tối đa 2 AC mỗi lượt; mỗi lúc một agent dùng storefront.

### 2.1 Fixture (gitignored, không stage)
- **FP** `templates/cart.qa-cart-apps.json` → `/cart?view=qa-cart-apps`: `main-cart` với các block của `cart.qa-cart-tools.json`, cộng static `cart-apps` (type `_cart-apps`, `"static": true`) chứa ba `custom-liquid`:
  - **c1:** `<button type="button" data-qa-count onclick="this.textContent=+this.textContent+1">0</button><input data-qa-text aria-label="QA note">`
  - **c2:** `<form action="/pages/qa-app-form" method="get"><label>QA email <input name="qa"></label><button>QA send</button></form>`
  - **c3:** `<div style="height:300px">QA tall</div>`
- **FH** `templates/index.qa-apps.json` → `/?view=qa-apps`, thứ tự: `home` (một `custom-liquid` có nội dung, một để trống), section `custom-liquid` có nội dung, section `custom-liquid` để trống, `apps` không có block, `home` không có block.
- **FD** ngăn giỏ ở `/`: `overlay-group.json` là của người dùng nên không sửa. Cách có vùng ứng dụng:

| Cách | Được | Mất |
|-|-|-|
| A. Playwright `page.route` chèn vào HTML tài liệu | không chạm file người dùng, chạy lại được; markup lấy từ vùng THẬT mà server in ở FP | không chứng minh server in đúng chỗ trong ngăn giỏ |
| B. Theme dev thứ hai (cổng 9250) với `overlay-group.json` riêng ở scratchpad | server in thật | thêm một lượt dựng; quyền trên theme #193039761704 hiện chỉ để đo trước/sau, phải hỏi |
| C. Người dùng thêm trong editor | thật nhất, gồm cả editor | không tự động; ghi vào `overlay-group.json` của họ |

**Đề xuất: A cho mọi lượt chạy, C đúng một lần (T01-02-N4).** Nhận mất: vị trí in thật chỉ được C xác nhận. B để dành khi A và C khác nhau.

Cách A: lấy `outerHTML` của `[data-cart-apps]` từ response FP, bỏ class `b-cart-apps--page`; chèn ngay sau thẻ đóng của `#CartDrawer-Content` (đếm độ sâu `<div>` như `cmp.cjs`), TRƯỚC khi trang chạy, không chèn bằng DOM sau khi tải. Không cần sửa response `sections=`: module chỉ đọc `#CartDrawer-Content`, tiêu đề, footer, số giỏ.
Đồ T0 dùng lại: `C:/Users/Le Dung/AppData/Local/Temp/claude/s/356528427513/scratchpad/qa-21a/` (`index.qa-cart-apps.json` là mẫu khai static block, `cmp.cjs` có hàm đếm độ sâu).

### 2.2 Script `tools/qa/cart-apps.cjs` (FQ dựng, lượt riêng, chưa đo)
Chế độ: `before` · `same` · `survive` · `print` · `layout` · `form` · `enter`; tham số `--place FD|FP|all`, `--width`, `--browser`. In `PASS|FAIL <AC> <nơi> <rộng> <ca> {số đo}`, thoát 0/1/2, tự dọn giỏ. Mở trang qua `preview.cjs`; xuất hàm mở FD để AX dùng lại. Hàng giỏ: 2 dòng, seed bằng `cart-drawer-seed.cjs`.
Lệnh chung (từ `tools/`), dưới đây viết tắt là `cart-apps <chế độ>`:
`QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 CART_VARIANT_IDS=… MSYS_NO_PATHCONV=1 node qa/cart-apps.cjs <chế độ>`
`before` ghi vào `tools/qa/.state/`: HTML của `cart-drawer` và `main-cart` (section render, giỏ 0 và 2 dòng), kết quả `main-cart-cls.cjs`, `css-size.cjs` của `home`, `main-cart`, `cart-drawer`.

## 3. Chi tiết từng task
### Task.01-02 — khung, nội dung, style
- **Mục tiêu:** merchant đặt được ứng dụng và Custom Liquid ở section riêng, `home`, hai giỏ; chưa đặt gì thì trang như cũ.
- **Đầu vào:** kế hoạch §5, §6; bản chụp `before`.
- **Làm:**
  1. `blocks/_cart-apps.liquid`: `"tag": null`, `blocks` = `@app` + `custom-liquid`, 0 setting, không preset. Capture `content_for 'blocks'`; khác trống sau `strip` mới in `<div class="b-cart-apps" data-cart-apps {{ block.shopify_attributes }}>`. Tham số `placement: 'page'` thêm class `b-cart-apps--page`.
  2. `main-cart`: `content_for 'block', type: '_cart-apps', id: 'cart-apps', placement: 'page'` ngay sau `</cart-page>`. `cart-drawer`: cùng type và id, trong `drawer_body`, ngay sau thẻ đóng `#CartDrawer-Content`, không truyền `placement`.
  3. `blocks/custom-liquid.liquid` (`"tag": null`) và `sections/custom-liquid.liquid`: một setting `custom_liquid` kiểu `liquid`; trống sau `strip` thì không in gì. `sections/apps.liquid`: `blocks` chỉ `@app`, một setting `full_width` (checkbox, default `false`), không có block thì không in khung.
  4. `home`: thêm `{ "type": "@app" }`; khối ứng dụng và `custom-liquid` bên trong rộng theo lề trang.
  4b. `main-product`: thêm `{ "type": "custom-liquid" }` cạnh `@app` trong danh sách `blocks` của schema; khoảng cách trên bằng khối ứng dụng ở đó (`.main-product__info > .shopify-app-block`): css-builder đặt bằng nút chỉnh công khai của `custom-liquid` trên `.main-product__info`, không định kiểu class của file khác; ngoài ra không đổi gì trong file (người dùng "Ok" 2026-12-23).
  5. CSS theo bảng dưới; khóa schema trong `en.default.schema.json`.
- **KHÔNG làm:** JS; file của người dùng (`templates/*.json`, `sections/*-group.json`, `config/*`, `site-header.liquid`, `header-nav.liquid`); phần khác của `main-product.liquid`; setting khác; đổi class cũ.
- **File được phép sửa:** `sections/apps.liquid`, `sections/custom-liquid.liquid`, `blocks/_cart-apps.liquid`, `blocks/custom-liquid.liquid` (mới); `sections/home.liquid`, `sections/main-cart.liquid`, `sections/cart-drawer.liquid`, `sections/main-product.liquid` (chỉ schema và một nút chỉnh khoảng cách), `locales/en.default.schema.json`; `docs/plans/app-blocks.md`, `docs/tasks/app-blocks.md`.

| Quy tắc CSS (tầng 4) | Nhà |
|-|-|
| Khung trang: `max-width: var(--stf-page-width, var(--stf-container-xl))`, canh giữa, đệm ngang `--stf-layout-padding`, đệm dọc `--stf-space-40`; `s-apps--full` bỏ `max-width` và đệm ngang | `apps`; `custom-liquid` (section) dùng cùng giá trị, không có `--full` |
| Khoảng cách trên `--stf-space-24`; `--page`: rộng bằng `.main-cart` (cùng biểu thức `min()`), canh giữa, thêm đệm dưới | `_cart-apps` |
| `.cart-drawer__content:has(+ [data-cart-apps])` → `min-height: 0` | `cart-drawer` |
| `width: var(--stf-b-custom-liquid-width, 100%)` | `custom-liquid` (block) |
| `.home__wrapper` đặt nút chỉnh trên và cho `> .shopify-app-block` cùng độ rộng | `home` |

| Khóa `en.default.schema.json` | Chữ |
|-|-|
| `apps.name` | Apps |
| `apps.settings.full_width.label` · `.info` | Full width · Let the app reach both edges of the screen. Turn off to line it up with the rest of the page. |
| `cart_apps.name` | App area |
| `custom_liquid.name` | Custom Liquid |
| `custom_liquid.settings.custom_liquid.label` · `.info` | Code · Paste code from an app, or your own HTML or Liquid. Nothing shows on the page while this is empty. |

- **LƯU Ý riêng:**
  1. `"tag": null` là bắt buộc ở hai block mới: thiếu nó Shopify luôn bọc một `<div>`, nên `custom-liquid` trống vẫn làm vùng ứng dụng khác rỗng (kế hoạch §8).
  2. `apps.liquid`: phải có `@app` và preset; không được có `templates`, kể cả trong `enabled_on`/`disabled_on`; `@app` không nhận `limit` (tài liệu Shopify "App blocks for themes", tra 2026-12-23).
  3. `@theme` không bao gồm `@app`: tài liệu luôn khai cả hai. Ngược lại `@theme` đã nhận mọi block công khai trong `blocks/`, nên KHÔNG khai thêm `custom-liquid` ở `home`.
  4. `custom-liquid` trống, trong editor: không in chữ giữ chỗ. Merchant chọn khối ở cây bên trái; chữ giữ chỗ sẽ làm vùng giỏ thành khác rỗng chỉ trong editor. Setting `liquid` không nhận `default` là chuỗi rỗng: bỏ hẳn `default`.
  5. In thẳng `custom_liquid`, không `escape`: đây là code merchant tự nhập (kế hoạch §9); ghi lý do trong `{% comment %}`.
  6. `:has()` dùng `[data-cart-apps]`, không dùng class của `_cart-apps` (§5.1 luật 4). `.home__wrapper` canh `align-items: center`, không đặt độ rộng thì ứng dụng co theo nội dung.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|-|-|-|-|-|-|-|
| AC-T01-02-N1 | N | FD và FP, giỏ 2 dòng. Cho trước: giữ tham chiếu node `[data-cart-apps]`, bấm `[data-qa-count]` 3 lần, gõ `abc` vào `[data-qa-text]`. Khi lần lượt: "+" dòng 1; áp mã `QA-ORDER`; xóa dòng 2; xóa dòng cuối cùng. Thì SAU MỖI bước: node vẫn là node đã giữ (`===`), bộ đếm = 3, ô = `abc`, trong FD (`cart-drawer`) hoặc FP (`main`) có đúng 1 `[data-cart-apps]`. Không tính: focus | `cart-apps survive --place all --width 1440,375`, 4 bước × 2 nơi × 2 bề rộng = 16 PASS | FQ | bảng 16 ca | N2 block |
| AC-T01-02-N2 | N | FH: `{{ 'qa' \| upcase }} <b>ok</b>` in ra chữ `QA` và một `<b>`. Đếm phần tử con (không tính `style`, `script`): section `custom-liquid` trống = 0 và cao 0 px; `apps` không block = 0 và cao 0 px; block `custom-liquid` trống trong `home` = 0. `/cart` với `cart.json` hiện tại và ngăn giỏ ở `/`: 0 `[data-cart-apps]` | `cart-apps print`, 1440; thêm ca trang sản phẩm: fixture `templates/product.qa-apps.json` (gitignored) có một `custom-liquid` có nội dung và một trống giữa hai accordion: khối có nội dung hiện đúng chỗ, rộng bằng accordion (±1 px), khối trống in 0 phần tử | FQ | số đếm | N3 block |
| AC-T01-02-N3 | N | FD: computed `min-height` của `#CartDrawer-Content` là 0; mép trên vùng ứng dụng cách mép dưới nội dung giỏ 24 px (±1), ở giỏ 2 dòng và giỏ trống; giỏ trống, `scrollTop` 0: câu báo và nút nằm trọn trong `.overlay-dialog__body`. FP: mép trái, phải của vùng lệch `.main-cart` ≤ 1 px. FH: `s-apps` (chèn `<div class="s-apps"><div class="shopify-block shopify-app-block">QA</div></div>` vào section `apps`) lề trái, phải = `--stf-layout-padding`, có `s-apps--full` = 0; trong `home`, `.shopify-app-block` (chèn) và `.b-custom-liquid` rộng bằng nhau. `scrollWidth` = bề rộng viewport ở 320. Không tính: khoảng trống giữa giỏ ngắn và vùng ứng dụng ở FP (câu hỏi 1) | `cart-apps layout --width 1440,375,320` | FQ | số đo, ảnh | kế hoạch §5, N1 block |
| AC-T01-02-N4 | N | Trong theme editor, người dùng thấy "App area" ở Cart page và ở Overlay → Cart drawer dù vùng đang trống, có nút Add block, thêm được Custom Liquid, tải lại editor vẫn còn | mục 4, bước 1–2 | người dùng (CHỜ NGƯỜI) | ảnh hoặc xác nhận | N1 block |
| AC-T01-02-P1 | P | Tổng CSS `min` của 4 file mới cộng phần tăng của `home`, `main-cart`, `cart-drawer` và `main-product` so `dev` ≤ 1150 B (người dùng chốt 2026-12-23). Diff thêm 0 `<script>`, 0 `<link>`, 0 `asset_url` | `node tools/qa/css-size.cjs` 7 file so bản `before`; `git diff` | CR | bảng byte | P1 block |
| AC-T01-02-P2 | P | Chưa có ứng dụng, giỏ 0 và 2 dòng: HTML section `cart-drawer` và `main-cart` trùng bản `before`, lệch 0 ký tự. Không tính: khoảng trắng giữa thẻ, `?v=` của file, `key` dòng giỏ. CLS lúc tải `/cart` 2 dòng: ≤ `before` + 0,01 ở 1440 và 375 | `cart-apps same`; `main-cart-cls.cjs` | FQ | kết quả so, số đo | P1 block |
| AC-T01-02-A1 | A | axe 0 vi phạm mọi mức: FD (dialog mở, giỏ 2 dòng và trống), FP (`main`), FH (`main`), ở 1440 và 320×640, sau `settle()`, vị trí nghỉ. FD, chỉ bàn phím: Tab đi từ điều khiển cuối của dòng giỏ → vùng ứng dụng → footer → Checkout (2.4.3). FD 320×640, `scrollTop` 0 và cuộn hết: nút Checkout nằm trọn trong viewport và `elementFromPoint` ở tâm trả về chính nó | mở FD bằng hàm của `cart-apps.cjs`; axe, Tab thật | AX | JSON axe, thứ tự Tab, rect | A1 block |
| AC-T01-02-R1 | R | `shopify theme check --path .` 0 error và 0 cảnh báo mới ở 8 file; `validate_theme` sạch; `naming.cjs check` 4 file mới FAIL=0, `home`, `main-cart`, `cart-drawer` không tăng so `dev` (`home` đang là 1); theme dev tải lên 0 lỗi | lệnh đã nêu, log theme dev | CR | log | R1 block |
| AC-T01-02-R2 | R | (a) Preset trùng default: 0 khóa ở `presets` của `apps`, hai `custom-liquid`, `home`. (b) Đúng 2 setting id mới, mỗi cái có lý do ở kế hoạch §6, 0 trùng nghĩa `settings_schema.json`. (c) 0 khai báo lặp luật `base.css` (mục 7, 8), trừ dòng có chú thích lý do. (d) §0.5 luật 1–5 không còn P1. (e) Chỉ file trong danh sách | bảng khóa → default; setting → setting toàn cục gần nhất; khai báo → dòng `base.css`; luật §0.5 → kết quả | CR | 4 bảng | R1 block, DoD tầng |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, N4 được người dùng xác nhận, DoD tầng 01, 02 (`CLAUDE.md` mục 9) đạt, cổng của lead qua.
- **Bàn giao:** `[data-cart-apps]` đúng 1 ở mỗi giỏ khi có nội dung, 0 khi trống; type `_cart-apps`, id `cart-apps`; setting `full_width`, `custom_liquid`; fixture FP, FH và `cart-apps.cjs`.

### Task.03 — form của ứng dụng trong ngăn giỏ
- **Mục tiêu:** form nằm trong vùng ứng dụng của ngăn giỏ gửi được; các chặn cũ giữ nguyên.
- **Đầu vào:** `[data-cart-apps]` từ 01-02. **Agent:** js-builder.
- **Làm:** trong handler `submit` (`assets/cart-drawer.js:46`), thoát sớm khi `event.target.closest('[data-cart-apps]')`; sửa câu chú thích ngay trên handler cho đúng.
- **KHÔNG làm:** sửa `cart-page.js` (vùng ứng dụng nằm ngoài `<cart-page>`), `cart-drawer-update.js`, sự kiện mới, chặn thêm phím.
- **File được phép sửa:** `assets/cart-drawer.js`.
- **LƯU Ý riêng:**
  1. Xét `event.target` (cái form), không xét `event.submitter`: nút trong vùng ứng dụng mang `form="CartDrawer-Form"` là gửi form giỏ, vẫn phải bị chặn.
  2. Không `stopPropagation`: `cart-drawer-update.js:132` cũng nghe `submit` và tự bỏ qua form không có `data-cart-tool-form`.
  3. Đọc code: Enter trong ô số lượng khi module chưa nạp có `submitter` là chính nút Checkout, nên handler hiện tại có thể đã cho qua. Nếu đúng thì là lỗi có sẵn, ngoài điều kiện đã chốt: không sửa ở đây (câu hỏi 5).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|-|-|-|-|-|-|-|
| AC-T03-N1 | N | FD và FP: gõ `x` vào ô của c2 rồi (a) bấm "QA send", (b) Enter trong ô: mỗi ca đúng 1 request tài liệu tới `/pages/qa-app-form?qa=x` (route trả 204). FD chạy thêm khi `cart-drawer-update.js` bị abort. Trước khi sửa: các ca FD ra FAIL, FP ra PASS | `cart-apps form --place all --width 1440 --browser chromium`, lặp với `webkit` (`https://127.0.0.1:9242`): 6 ca mỗi trình duyệt | FQ | URL, số request | N2 block, Biên bản |
| AC-T03-N2 | N | FD có vùng ứng dụng, giỏ 2 dòng: Enter trong ô số lượng (đổi 1 → 2) và Enter trong ô mã giảm giá (`QA-ORDER`): 0 request tài liệu (gồm `/checkout`, POST `/cart`), dialog còn mở; module nạp được: số lượng = 2, mã được áp. Ô mã giảm giá chạy thêm khi `cart-drawer-update.js` bị abort: chỉ chấm 0 request tài liệu, dialog còn mở. Không tính: ô số lượng khi module bị abort (LƯU Ý 3), chỉ ghi nhận. Bấm nút Checkout: đúng 1 POST `/cart` có `checkout` (route chặn) | `cart-apps enter --place FD --width 1440`, Chromium và WebKit | FQ | log request | N2 block |
| AC-T03-N3 | N | Hồi quy, ngăn giỏ KHÔNG có ứng dụng: ba lệnh thoát 0 | `cart-line-key.cjs`; `cart-discount.cjs apply keep --place all --width 1440`; `cart-after-add.cjs n3 --width 1440,375` | FQ | mã thoát, log | R1 block |
| AC-T03-N4 | N | Ứng dụng đánh giá miễn phí THẬT: section Apps trên mỗi template JSON đang có, "App area" ở hai giỏ, section `home`: thêm, kéo, xóa, tải lại không báo lỗi. Không tính: nơi mà chính ứng dụng không cung cấp khối (ghi tên ứng dụng và nơi), giao diện bên trong ứng dụng | mục 4, bước 3–8 | người dùng (CHỜ NGƯỜI) | ảnh hoặc xác nhận từng nơi | N1 block |
| AC-T03-P1 | P | `cart-drawer.js` tăng ≤ 100 B gzip (ghi nhận, không phải trần); 0 `import`, 0 `fetch`, 0 listener mới | `gzip -c` trước/sau; `git diff` | CR | byte, diff | P1 block |
| AC-T03-R1 | R | Diff chỉ ở `assets/cart-drawer.js`: 1 điều kiện và chú thích; nhận vùng bằng `data-*`; §0.5 luật 1–5 không còn P1; theme check 0 error, `validate_theme` sạch | `git diff`, lệnh | CR | bảng diff → AC | R1 block |

Nhóm A: không áp dụng, không đổi markup hay focus; bàn phím ở N1, N2.
**Task xong khi:** mọi AC ĐẠT, N4 được người dùng xác nhận (chưa có thì ghi nợ kiểm), DoD tầng 03 đạt.
- **Bàn giao cho C2 (doc-writer):** `docs/apps-liquid.md`, `docs/_cart-apps-liquid.md`, `docs/custom-liquid-liquid.md` (section và block trùng tên: MỘT file, hai phần), `docs/home-liquid.md` (tạo mới), cập nhật `main-cart-liquid`, `cart-drawer-liquid`, `cart-drawer-js`, `impact-map`. Phải ghi: ứng dụng tự đổi giỏ thì phát `cart:refresh` và nghe `cart:updated`; tránh `data-key`, `data-quantity-field`, `.cart-line-item__remove` trong ngăn giỏ; phải mở ngăn giỏ trong editor mới thấy ứng dụng.

## 4. Các bước người dùng thử (CHỜ NGƯỜI, lead gửi từng bước)
Sau T01-02:
1. Theme editor → trang Cart → Cart page → "App area" → Add block → Custom Liquid, dán `<p>Test</p>`. Thấy chữ dưới giỏ.
2. Overlay → Cart drawer → "App area" → Add block → Custom Liquid, dán `<p>Test</p>`. Mở ngăn giỏ trong khung xem trước, thấy chữ. Lưu, tải lại editor: vẫn còn. Xóa hai khối thử, lưu.

Sau T03:
3. Cài một ứng dụng đánh giá sản phẩm miễn phí từ Shopify App Store lên store dev.
4. Lần lượt ở Home, Collection, Collections list, Product, Cart, Search: Add section → tab Apps → chọn ứng dụng. Bật, tắt "Full width", xem lề đổi.
5. Thêm khối của ứng dụng vào "App area" ở Cart page, "App area" ở Cart drawer, và section Home. Nơi nào ứng dụng không hiện trong danh sách: ghi lại, không phải lỗi theme.
6. Trên trang xem trước: mở ngăn giỏ, đổi số lượng, xóa một dòng; ứng dụng vẫn còn và bấm được.
7. Kéo ứng dụng đổi chỗ, xóa, tải lại editor: không báo lỗi.
8. Báo tên ứng dụng và nơi nào có lỗi. Gỡ các khối thử nếu không muốn giữ.

Bấm Lưu sẽ ghi vào file JSON của người dùng: không task nào stage chúng.

## 5. Rủi ro
- N4 (01-02) là bằng chứng đầu tiên rằng editor hiện được khối con của một block KHÔNG in phần tử nào: T0 chỉ xác nhận với `Header buttons`, khối luôn in một `<div>`. Trượt thì dừng.
- Ứng dụng thật có thể chỉ cho đặt khối ở trang sản phẩm: khi đó vùng trong giỏ mới chỉ được chứng minh bằng Custom Liquid.

## 6. Câu hỏi mở
1. Người dùng: `.main-cart` cao tối thiểu bằng màn hình, nên với giỏ ít món, vùng ứng dụng ở trang giỏ nằm dưới màn hình đầu và có khoảng trống phía trên. **Mặc định: giữ.** Bỏ chiều cao đó khi có ứng dụng thì vùng nằm sát giỏ, đổi lại footer nhảy khi xóa dòng cuối (CLS đã đo 0,108 ở 1440 và 0,284 ở 375).
2. ĐÃ TRẢ LỜI (người dùng 2026-12-23: làm luôn ở T01-02). Nếu muốn: một dòng schema, thêm `sections/main-product.liquid` vào T01-02 và một ca `print`.
3. Người dùng: chọn khối trong "App area" của ngăn giỏ, editor không tự mở ngăn giỏ. **Mặc định: chỉ ghi vào tài liệu**; tự mở cần thêm JS ngoài điều kiện đã chốt.
4. Người dùng: tên trong editor "App area", "Apps", "Custom Liquid". **Mặc định: dùng.**
5. Lead: nếu FQ xác nhận LƯU Ý 3 của T03 (Enter sang checkout khi module chưa nạp) thì sửa ở đâu? **Mặc định: FIX riêng.**

## 7. Lịch sử
- 2026-12-23: bản đầu (task-planner), theo kế hoạch đã chốt và 8 điểm lead quyết.
- 2026-12-23: lead DUYỆT G2a. Câu 1: giữ mặc định, báo người dùng khi thử T01-02-N4. Câu 2: đề xuất người dùng thêm `custom-liquid` vào `main-product` (một dòng schema), người dùng "Ok" → vào T01-02 (Làm 4b, AC-T01-02-N2 thêm một ca). Câu 3, 4: mặc định, báo người dùng khi thử. Câu 5: FIX riêng nếu FQ xác nhận.
- 2026-12-23: T01-02 liquid-builder xong (`print` 6/6, `same` 6/6 khác 0 ký tự), css-builder xong (`layout` 12/12). AC-T01-02-P1 trượt trần ước tính 512 B: đo 1113 B `min` (4 file mới 750, home 251, cart-drawer 58, main-product 54), gzip lẻ từng file 797 B gồm home cũ. Lead đọc CSS: không có dòng thừa, trần ước tính sai; người dùng chốt 1,15 KB. Thêm ngoài bảng CSS: `:has(table, pre)` cuộn trong khung để không cuộn ngang trang (reflow). Lượt kiểm FQ, CR, AX đang chạy.
- 2026-12-23: code-reviewer T01-02: 0 P0/P1, 5 P2. Nhận: bỏ `pre` khỏi `:has(table, pre)` (base.css đã cho `pre` cuộn); các khối trong vùng giỏ cách nhau 24 px (`display: grid; gap`). Khung trang lặp → FR-PRD21a-1. Ghi tài liệu C2: mã chỉ có script vẫn để lại khoảng trống; `div` rộng cố định làm trang cuộn ngang. AX đo thêm bảng rộng ở 320 px (`scrollable-region-focusable`). N4 thêm hai bước: chọn lại khối khi chưa dán mã; dán mã thấy cập nhật ngay.
- 2026-12-23: functional-qa T01-02: N1 ĐẠT 16/16 (node giữ nguyên, bộ đếm 3, chữ `abc`; FD chèn bằng route, chưa chứng minh máy chủ in trong ngăn giỏ), N2 ĐẠT 7/7 gồm trang sản phẩm. Chromium. css-builder đang sửa hai P2.
- 2026-12-23: hai P2 đã sửa, CSS thêm 1142 B (≤ 1150), `layout` 1440/320 và `same` PASS. Chấp nhận: ứng dụng có nội dung rộng không tự cuộn có thể làm các khối cùng vùng giãn theo (chặn tốn 34 B, vượt mức đã chốt); xem lại khi thử ứng dụng thật. a11y-auditor đang chạy A1.
- 2026-12-23: a11y-auditor A1 ĐẠT (axe 0 ở FD, FP, FH × 1440, 320; Tab đúng thứ tự; Checkout thấy được ở 320×640). Ghi nhận bảng rộng không link: axe `scrollable-region-focusable`. Lead nhận cách B: mã chứa `<table` thì khung có `tabindex="0" role="region" aria-label` (khóa locale mới cho khách). Mất: một điểm dừng Tab khi bảng không tràn; không bắt bảng do script chèn. liquid-builder đang làm; thêm `locales/en.default.json` vào file được phép sửa.
- 2026-12-23: khung bảng đổi `role="region"` → `group` (hai bảng cùng trang trùng tên landmark). Đo máy chủ in hai bảng, 320 và 1440: axe 0, Tab tới, mũi tên cuộn; `print` 7/7, `same` 6/6. Mọi AC máy kiểm được của T01-02 ĐẠT. CHỜ NGƯỜI: N4 (đã gửi các bước).
- 2026-12-23: người dùng thử N4: thêm Custom Liquid được ở cả hai nơi, chữ hiện và còn (JSON lưu có `cart-apps`; máy chủ in vùng trong ngăn giỏ thật). LỖI MỞ, chỉ trong theme editor: ngăn giỏ mở được nhưng không đổi được số lượng. Lead đo: proxy và tên miền store + preview theme: +, −, gõ số + Enter PASS; nạp lại section kiểu thay toàn bộ (đóng/mở): PASS; CORS của `cart-drawer-update.js`: có `*`. Chưa rõ nguyên nhân, chưa rõ có từ trước 21a không; cần quan sát trong editor (console, `cart/change.js`). Phụ: nếu editor chỉ thay ruột `cart-drawer` thì ngăn không mở lại (`this.dialog` cũ), mới là mô phỏng. Script: `tools/qa/.state/prd-21a/scripts/repro-qty.cjs`, `repro-editor.cjs` (chạy từ `tools/`).
- 2026-12-23 20:47: phiên `claude --agent theme-lead --chrome` KHÔNG có công cụ `mcp__claude-in-chrome__*`; Chrome đang chạy nhưng không thấy tiến trình `chrome-native-host` (nghi tiện ích chưa nối). Chưa quan sát được editor, chưa sửa code, theme dev đang tắt. Hai giả thuyết từ đọc code, chưa chứng minh: (a) `import()` trong `load()` của `cart-drawer.js` lỗi mà bị nuốt, nên nút +/− im lặng; (b) editor chặn cú bấm (chế độ chọn khối). Phân biệt: có `cart/change.js` trong Network không; thử khi tắt chế độ chọn khối.
- 2026-12-23: người dùng tắt chế độ chọn khối rồi bấm +: số lượng VẪN không đổi → loại (b). Giả thuyết thêm (c), chưa chứng minh: trong khung nhúng của editor, `cart/change.js` hỏng vì cookie. Dữ kiện: ở phiên kiểm thử thường trên tên miền store, `_shopify_essential` là `SameSite=Lax`; gọi Cart API không cookie bị 302 về `/password`. Chưa biết cookie trong editor đặt thế nào. Đang chờ người dùng cho biết số có nháy rồi về cũ không: nháy = module đã nạp, lỗi ở request; đứng yên = module không nạp hoặc cú bấm không tới.
- 2026-12-23: người dùng trả lời: số ĐỨNG YÊN, không thông báo. Lead mô phỏng khung nhúng khác tên miền (Chromium, theme 193003979048): `cart/change.js` đi không cookie → 302 `/password`, nhưng số vẫn nhảy 1 → 2 ngay → KHÔNG khớp, (c) không giải thích được triệu chứng đầu (có thể là lỗi thứ hai trong editor thật, chưa biết). Tồn kho cũng loại (`cart-line-item` không truyền `max`). Còn lại: module không gắn (nghi nhất, vì cú bấm mở ngăn giỏ vẫn tới `document`) hoặc cú bấm trong ngăn bị chặn. Bước kế: người dùng dán đoạn chẩn đoán vào Console của khung xem trước. Lưu ý `tools/qa/preview.cjs` còn mặc định theme cũ 192303628584 → 422; đặt `PREVIEW_THEME_ID=193003979048`.
- 2026-12-23: ảnh Console của người dùng (khung `/cart` trong editor): `d.pending` true, module nạp OK, cú bấm tới `window` 3 lần với đích trong `[data-key]` → loại "không nạp được" và "editor chặn cú bấm". Lead đo ngoài editor trên `/cart`: trang giỏ và ngăn giỏ đều đổi được. Đối chứng khung nhúng cho phép cookie: PASS. Còn lại, chưa chứng minh: số nhảy rồi bị vẽ lại về cũ rất nhanh (máy chủ trả HTML/giỏ cũ), hoặc phần xử lý thoát sớm. Đã gửi người dùng đoạn chẩn đoán thứ hai (ghi phản hồi `fetch` và giá trị ô theo thời gian).
- 2026-12-23: vì sao lead không có công cụ Chrome dù mở bằng `--chrome`: dòng `tools:` trong `.claude/agents/theme-lead.md` là danh sách cho phép, thiếu `ToolSearch` và `mcp__claude-in-chrome__*` (sửa nhận định 20:47 "nghi tiện ích chưa nối"). Người dùng đồng ý, đã thêm; cần mở lại phiên. Đoạn chẩn đoán thứ hai (`QA2`) chưa chạy trong editor: bọc `window.fetch`, in mã trả về, `redirected`, `items[].quantity` và số trong HTML section của `cart/change.js`, cùng `value/defaultValue` của ô ở 0, 300, 1500, 4000 ms sau khi bấm +.
- 2026-12-23 (phiên mới): lead ĐÃ có công cụ Chrome (sửa `tools:` có hiệu lực), nhưng chưa trình duyệt nào kết nối. Tiện ích Claude nằm ở Chrome Profile 1 và đang TẮT (`disable_reasons` 8192, theo trí nhớ là tiện ích cài từ bên ngoài, chờ người dùng bật). Chờ người dùng bật ở `chrome://extensions`. Theme dev tắt; phiên này chưa có `STORE_PASSWORD`. Chưa sửa code, lỗi ngăn giỏ vẫn mở.
- 2026-12-23: Chrome đã nối. ĐÚNG LỖI, có NGUYÊN NHÂN GỐC, đo trong editor 193003979048 ở trang giỏ `/cart`: `TypeError: Failed to resolve module specifier '//cdn.shopify.com/…/cart-drawer-update.js?v=…'. The base URL is about:blank because import() is called from a CORS-cross-origin script.` Editor nạp asset từ `cdn.shopify.com`; script thường (`defer`) khác tên miền thì `import()` không phân giải được URL `//…`; `.catch(() => null)` nuốt lỗi nên `api = null`, không có `cart/change.js`. Script `type="module"` không dính (theo cơ chế, chưa đo từng file). Đối chứng: đổi `data-update-src` trong DOM thành URL đầy đủ → + chạy 1 → 2, `cart/change.js` 200; giỏ đã trả về 1, không Save. Có TRƯỚC 21a (`assets/` không đổi so với `dev`). Ngăn tìm kiếm: gõ "bag" trong editor không ra kết quả, cùng mẫu, chưa đọc lỗi nguyên văn. Theo đọc code có 4 chỗ dính: `cart-drawer.js:65`, `cart-page.js:137`, `search-drawer.js:24`, `product-card.js:165` (xem nhanh). Đề xuất FIX-42: `import(new URL(src, location.href))` ở 4 chỗ. CHỜ người dùng chốt. Hai khối thử giữ lại để kiểm FIX-42 và T03, xóa sau.
- 2026-12-23: FIX-42 người dùng chốt, xong, commit 8b1c726. N4 ĐẠT (người dùng thêm khối ở hai giỏ, tải lại còn). T01-02 commit cbbb583; bổ sung bằng chứng sau commit: validate_theme 10 file VALID; CLS `/cart` 2 dòng, 1440 và 375: 0 trước, 0 sau (`tools/qa/.state/prd-21a/`). T03 giao js-builder.
- 2026-12-23: T03 code-reviewer P1 (+70 B gzip), R1 ĐẠT, 0 P0/P1. P2 có sẵn: chú thích `cart-drawer.js:46` không đúng với ô số lượng khi module chưa nạp (câu hỏi 5) → FQ xác nhận thì FIX riêng. C2 ghi thêm tên cần tránh: `data-cart-tool*`, id `CartDrawer-Note`. Người dùng hỏi có nên đưa khối ứng dụng ra layer riêng để không đẩy bố cục: lead đề xuất giữ trong luồng (nổi lên thì che nội dung; ứng dụng nổi dùng app embed), người dùng chốt giữ (Biên bản). Khi thử ứng dụng thật (T03-N4) lead đo thêm CLS lúc ứng dụng nạp muộn; > 0,1 thì bàn lại việc chừa sẵn chiều cao.
- 2026-12-23: doc-writer xong C2 (4 file mới, 9 file cập nhật, impact-map), chưa commit. Phát hiện, lead đọc code xác nhận: ở `/cart`, `cart:refresh` chỉ làm mới ngăn giỏ và số trên header (`cart-drawer.js:34`); bảng giỏ chỉ vẽ lại khi nhận `cart:updated` có `detail.source` khác id của nó (`cart-page.js:54-55`). Hướng: KHÔNG sửa code (Biên bản: không thêm API), tài liệu hướng dẫn ứng dụng phát CẢ HAI sự kiện. FQ thử cùng lượt N3: thêm hàng bằng `/cart/add.js` rồi phát hai sự kiện ở `/cart` và ở `/` → bảng giỏ, ngăn giỏ, số header đúng, không lặp vô hạn. Đạt thì doc-writer/lead sửa câu trong tài liệu.
- 2026-12-23: functional-qa T03: N1 ĐẠT 6/6, N2 ĐẠT 4/4, Chromium và WebKit; đối chứng code cũ: FD 4 ca FAIL, FP PASS; nút trong vùng ứng dụng có `form="CartDrawer-Form"` vẫn bị chặn. Câu hỏi 5 ĐÚNG LỖI, có trước 21a: ngăn giỏ, Enter trong ô số lượng khi `cart-drawer-update.js` đang tải hoặc bị chặn → `POST /cart` có `checkout` (kèm số lượng vừa gõ). FIX-43 riêng, người dùng chốt cách A (`docs/plans/fix-drawer-enter.md`). N3 và ca hai sự kiện đang chạy.
