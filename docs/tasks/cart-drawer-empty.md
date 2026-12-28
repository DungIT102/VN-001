# cart-drawer-empty — task (PRD-36)
Nguồn: kế hoạch, hai video (không Figma: số đo CHỌN từ token). 2026-12-27. DỰ THẢO.

## 0. Tóm tắt
**Đường đầy đủ** (12.2: JS, file dùng chung, sản phẩm động).
**Rủi ro perf:** (a) ảnh LCP: không, chèn sau cú bấm, `lazy` · (b) JS lúc tải: 0 request mới, `cart-drawer.js` thêm ≤ 60 B gzip · (c) xê dịch: CÓ, chèn khi ngăn đang mở · (d) file mọi trang: CÓ → perf-auditor ở Task.06.

| Task | Agent | File (nháp `../VN-003-blog`) | Chờ | Nhánh |
|-|-|-|-|-|
| 02 (01+02) | liquid-builder, css-builder | `sections/cart-drawer-empty.liquid` (mới), `sections/cart-drawer.liquid` | - | `feat/PRD-36-cart-drawer-empty-t01-02` |
| 03 nạp | js-builder | `assets/cart-drawer-empty.js` (mới), `assets/cart-drawer-update.js` | 02 | `…-t03` |
| 04 thêm giỏ, xem nhanh, focus | js-builder | `assets/cart-drawer-empty.js`, `assets/cart-drawer.js` | 03 | `…-t04` |

Task.05 N/A: 0 khóa mới (dùng `cart.page.empty_collections`, `empty_products`). ≤ 1 ngày/task.

## 1. AC block → AC task
B-N1: T02-N1, T03-N1 · B-N2: T04-N1 · B-N3: T04-N2 · B-N4: T03-N2, N3 · B-A1: T02-A1, T04-A1, T07-A1, A2 · B-P1: T02-P1, T03-P1 · B-P2: T06-P1 · B-R1: T02-R1, T03-R1, T04-N3

## 2. Đã tra trong code
CD = `cart-drawer.js`, CDU = `cart-drawer-update.js`.

| Đường tới "ngăn mở, giỏ rỗng" | Móc có sẵn |
|---|---|
| Bấm biểu tượng giỏ | `open()` → `showModal()`, `load()` (CD:515-520). `overlay:open` KHÔNG chắc bắn khi JS gọi `showModal` (`overlay-dialog.js:81-86` dựa `toggle`) → theo dõi thuộc tính `open` |
| Xóa món cuối | `apply()` thay `#CartDrawer-Content` (CDU:536), bắn `cart-tools:swap` trên `<cart-drawer>` (CDU:148, 546) |
| `cart:refresh` | CD:321 → `refresh()` → cùng sự kiện |
| Editor chọn section, block | CD:318-319 → `open()` |

| Phần nạp ở | Được | Mất |
|-|-|-|
| `cart-drawer.js` | không thêm file | byte mọi trang |
| `cart-drawer-update.js` | đã nạp khi mở | file 41 KB ôm việc thứ hai, dùng chung trang giỏ |
| File mới, CDU `import()` | 0 logic ở mọi trang, một trách nhiệm | +1 request JS lần mở đầu, kể cả giỏ có món |

**Đề xuất: file mới**, custom element `cart-drawer-empty`.

- **Xem nhanh:** `product-card.js:1083-1091`, `quick-view.js` `open()` tìm `[data-quick-view-root]` lúc sự kiện → **không sửa** `product-card.js`, `quick-view-dialog`. Section mới render khung; module chuyển ra cuối `document.body`, trang đã có (`main-collection.liquid:215`) thì bỏ bản mới (id cố định). Hai dialog không lồng (A6).
- **CSS:** Shopify lọc CSS theo cây render (tài liệu "stylesheet subsetting", tra MCP); phản hồi Section Rendering mang `<style data-section-stylesheet>` (`product-form.js:38-47`, `docs/quick-view-liquid.md` 1.2). Nhà CSS: `{% stylesheet %}` section mới, module chèn thẻ đó. `collection-tabs` chỉ `import()` script (`collection-tabs.js:255-256`) vì thẻ đã có trên trang.
- **Hàng bộ sưu tập: markup riêng**: `_collection-card` không có dạng hàng, `index == 1` ép `fetchpriority="high"`, đè class từ file khác là trái luật.
- **Bề rộng 2 cột** (`overlay-dialog.liquid:153-158`, `base.css:140-142`): 320px (320−40−8)/2 = 136px, trên ngưỡng gọn 8rem (`product-card.liquid:770`); 768: 268; 1440: 260. Dưới 48em thẻ ẩn lưới size (`product-card-sizes.liquid:87-91`) và xem nhanh. Từ 48em: 5 ô size, mỗi ô khoảng 44px.

## 3. Chi tiết task
**F0:** theme dev, `/`, giỏ rỗng (`POST /cart/clear.js`), `cart_empty_collections` 2 + `cart_empty_products` 4 (cửa hàng thử). Script `tools/qa/cart-drawer-empty.cjs` (ca theo mã AC) do người kiểm đầu viết; dựng giỏ: `cart-drawer-seed.cjs`.

### Task.02 — Markup, style (không JS)
**Làm**
- Section mới (`name: t:cart_drawer.name`, `settings: []`, không preset), bọc `[data-cart-empty-content]`: `<ul>` bộ sưu tập (tên trái, ảnh `--stf-size-64` phải, nền `--stf-scheme-bg-secondary`, `alt=""`); `<ul>` lưới `repeat(2, minmax(0, 1fr))`, khe `--stf-space-8`, từ 48em `--stf-space-16`; h3 `.body-lg` (h3 bộ sưu tập `visually-hidden`), `aria-labelledby`. Class `s-cart-drawer-empty__*`.
- `product-card`: `id_prefix: section.id`, `loading: 'lazy'`, `quick_view: settings.card_quick_view_show`, `sizes: '(min-width: 48em) 17rem, 45vw'`; `quick-view-dialog` in NGOÀI khối bọc.
- `cart-drawer.liquid`: `data-cart-empty` trên `.cart-drawer__empty`; SAU `_cart-apps` in `<cart-drawer-empty class="cart-drawer__more" data-src data-url="{{ routes.root_url }}?section_id=cart-drawer-empty">` khi có ít nhất một setting VÀ (`request.page_type != 'cart'` hoặc `request.design_mode`).

**LƯU Ý**
- `theme check` báo thiếu asset của `data-src` thì tạo khung JS rỗng.
- Có khối gợi ý và giỏ rỗng: `.cart-drawer__content` `min-height: 0` (câu lên đầu từ đầu, không nhảy); giỏ còn món: ẩn khối. Dùng `~` vì ở giữa có thể có app.
- Thanh cuộn desktop có thể đẩy câu sang ngang: `scrollbar-gutter: stable` chỉ khi giỏ rỗng (mẫu `quick-view.liquid:202`).
- C10, C14: grid `minmax(0, 1fr)`, tên dài `overflow-wrap: anywhere`.
| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng |
|-|-|-|-|-|
| AC-T02-N1 | `/?section_id=cart-drawer-empty` in đúng số, đúng thứ tự đã chọn | F0: 2 link, 4 thẻ; trang tĩnh: phần rỗng không in `ul`, h3; cả hai rỗng: không có `<cart-drawer-empty>` | functional-qa | HTML |
| AC-T02-N2 | Bố cục đúng với dữ liệu bẩn (K2) | trang tĩnh, 320/375/768/1440: tên 120 ký tự liền, thiếu ảnh, hết hàng, giảm giá, 8+12 mục: 2 cột, ảnh 64±1px bên phải tên, 0 cuộn ngang | design-fidelity-qa | ảnh |
| AC-T02-P1 | HTML thêm ≤ 300 B mỗi trang, ảnh gợi ý lazy | diff `/` không tính `?v=`; 100% `img` của section `lazy` + `width`/`height`, 0 `high`; CSS section ≤ 1500 B, `cart-drawer.liquid` +≤ 350 B (`css-size.cjs`, trần ước tính) | code-reviewer | số byte |
| AC-T02-A1 | QH7, QC2 | h3 dưới h2 dialog, `ul` có tên, 0 `id` trùng ở `/collections/all` cộng section; chữ trên nền phụ ≥ 4,5:1 mọi scheme | code-reviewer | bảng tương phản |
| AC-T02-R1 | `/cart` 0 khác; 0 setting, khóa locale; không sửa vùng nền tảng | diff HTML `/cart` = 0 (không tính `?v=`, token); diff chỉ file task | code-reviewer | diff |
| AC-T02-R2 | Code sạch §0.5 (0 P1); 0 khai báo lặp `base.css`/snippet | `theme check` 0 lỗi, `naming.cjs` FAIL=0 file mới, `stylesheet-comments.cjs` 0 | code-reviewer | bảng, lệnh |

**Bàn giao:** `cart-drawer-empty[data-src][data-url]`, `[data-cart-empty]`, `[data-cart-empty-content]`, `[data-quick-view-root]`.

### Task.03 — Nạp và trạng thái
| Thao tác (J5, J9) | Module chưa gắn | Đang tải | Đã tải |
|-|-|-|-|
| Bấm giỏ 2 lần nhanh; đóng, mở lại | gắn xong đọc dialog có đang mở | đúng 1 yêu cầu | 0 yêu cầu |
| Đóng ngăn | lần mở sau mới tải | không hủy, về thì chèn | giữ |
| Thêm hàng, `cart:refresh` | không tải | chèn nhưng CSS ẩn, không đổi focus | ẩn |
| Xóa món cuối | gắn xong tự kiểm | không yêu cầu thêm | hiện ngay |
| Mất mạng, 500 | còn câu, nút | còn câu, nút; lần mở hoặc swap sau thử lại | không ảnh hưởng |
| Treo, trả lời muộn | - | hủy sau 15 s, không chèn; thử lại như trên | - |
| Editor vẽ lại, dời phần tử | gắn lại | `disconnectedCallback` hủy, gắn lại thì chạy lại | phần tử mới tải lại |

**Làm:** CDU `attach()` thấy `cart-drawer-empty` trong `el` thì `import(new URL(src, location.href))` (J1); element dùng `MutationObserver` (`open`) và `cart-tools:swap`; tải khi dialog mở VÀ có `[data-cart-empty]`.

**LƯU Ý**
- CDU ở nháp CŨ hơn thư mục chính (FIX-78): chép bản chính sang trước khi sửa.
- Lấy `style[data-section-stylesheet]` bằng `doc.querySelector` (DOMParser có thể đẩy vào `head`) và chèn cùng nội dung; thiếu `[data-cart-empty-content]` = lỗi.
- `script[src]` trong phản hồi không tự chạy: `import()` xong (`allSettled`) RỒI mới chèn, kẻo mất cú bấm "+" đầu.
| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng |
|-|-|-|-|-|
| AC-T03-N1 | Hiện đủ khi mở ngăn rỗng và khi xóa món cuối | F0 ở `/`, `/collections/all`, trang sản phẩm; Chromium, Firefox, WebKit: 2+4, đúng thứ tự, có style, 0 lỗi console | functional-qa | log, ảnh |
| AC-T03-N2 | Đúng mọi ô bảng trên (QJ7) | chặn script, trễ 3 s, 500, giữ > 15 s, `parent.append(el)` | functional-qa | request mỗi ô |
| AC-T03-N3 | Tắt JS hoặc chặn module: như hiện nay | còn câu, nút; khối gợi ý cao 0; 0 lỗi chưa bắt | functional-qa | ảnh |
| AC-T03-P1 | 0 yêu cầu mới trước khi mở ngăn; gợi ý tải 1 lần | tải trang, rê, focus icon giỏ: 0 request `cart-drawer-empty*`; mở/đóng 3 lần: 1 request `section_id`; không setting (trang tĩnh): 0 | functional-qa | log mạng |
| AC-T03-R1 | §0.5 (0 P1), CE1–CE6; CDU thêm ≤ 250 B gzip | diff, gzip; ghi byte module mới; `catch` có lý do (J2) | code-reviewer | bảng, byte |

**Bàn giao:** `data-state` = `loading`, `ready`, không có.

### Task.04 — Thêm giỏ, xem nhanh, focus
**LƯU Ý**
- **Bẫy chặn:** `<cart-drawer>` `preventDefault` mọi `submit` không phải checkout (CD:351-354), `product-card.js:1117` thấy `defaultPrevented` thì bỏ → quick add trong ngăn CHẾT. Miễn trừ `closest('[data-cart-apps], cart-drawer-empty')`.
- Nút vừa bấm bị ẩn, `apply()` không trả focus (nút ngoài vùng vẽ lại). `cart-tools:swap` bắn TRƯỚC `returnFocus` (CDU:546, 559): chỉ cứu focus khi thao tác bắt đầu từ khối gợi ý; đích `#CartDrawer-Items`.
- Hành động sau thêm `drawer` đã `announce('added')` (`product-card.js:992`), đừng đọc lần hai. `none` trả `stay` mà thẻ đã ẩn: nghe `cart:updated` (`outcome: 'stay'`, `opener` trong khối) rồi `(await drawer.load()).announce('added')`, trừ khi xem nhanh còn mở.
- Thêm từ xem nhanh: đóng thì `link.focus()` vào link đã ẩn → cứu focus sau `overlay:close`. Khung xem nhanh KHÔNG đặt trong `<cart-drawer>`.
| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng |
|-|-|-|-|-|
| AC-T04-N1 | Ô size, "+" trong ngăn thêm đúng biến thể, giỏ vẽ tại chỗ, gợi ý ẩn; xóa hết thì hiện lại | 1440 (size), 375 ("+"): 0 điều hướng, bấm đúp = 1 `add.js`, 0 request `section_id` lần hai; lỗi 422: thẻ báo lỗi, gợi ý còn; quick add ở `/collections/all` và form app block như `dev` | functional-qa | log |
| AC-T04-N2 | Xem nhanh mở trên ngăn, thêm được; mỗi Esc đóng một lớp | ≥ 48em, ba loại trang, 3 trình duyệt: 1 `[data-quick-view-root]`; Esc → focus đúng link, ngăn còn mở; Esc nữa → nút giỏ; ở trang sản phẩm đã mở ngăn vẫn chọn biến thể được | functional-qa | log |
| AC-T04-N3 | Editor thấy đúng | đổi `cart_empty_*`, chọn section ngăn giỏ: gợi ý theo | người dùng | ảnh |
| AC-T04-A1 | QJ5, QJ6: thêm thì đọc đúng một câu, focus không rơi | hành động `drawer` và `none`, từ thẻ và xem nhanh: 1 câu "added" trên vùng live đang hiện; `activeElement` ≠ `body` | a11y-auditor | log vùng live |
| AC-T04-R1 | CD chỉ thêm miễn trừ, ≤ 60 B gzip; không sửa `product-card*`, `quick-view*`; §0.5 (0 P1) | diff, đo gzip so `dev` | code-reviewer | diff, byte |

### Task.06 — Perf (mốc)
| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng |
|-|-|-|-|-|
| AC-T06-P1 | B-P2, QC1: không đẩy câu, nút; mở không chờ mạng | trễ gợi ý 2 s, 320/375/1440: ngăn mở khi request còn treo; `top`, `left` câu và nút lệch 0px; CLS ≤ 0,01 | perf-auditor | số đo |
| AC-T06-P2 | QJ2, Q0 | 8+12 (trang tĩnh), CPU ×4: bấm → khung ≤ 200 ms; Lighthouse `/` không kém `dev` quá nhiễu | perf-auditor | bảng số |

### Task.07 — A11y (mốc)
| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng |
|-|-|-|-|-|
| AC-T07-A1 | axe 0 mọi mức; Tab qua mọi thẻ; QC3, QC5 | 3 trình duyệt, Tab/Shift+Tab không ra sau ngăn; 320px, chữ 200%; vùng chạm ≥ 24; focus lúc mở như `dev` | a11y-auditor | axe, ảnh |
| AC-T07-A2 | Không tự đọc cả danh sách | NVDA/VoiceOver mở ngăn rỗng | người dùng | xác nhận |

## 4. Phụ thuộc, tài liệu
- **FIX-82** sửa `product-card*.liquid` cùng nháp: không đụng; đo T04-N1, T07-A1 sau khi nó vào `dev`.
- Lọc CSS chỉ chứng minh được ở preview online (mở ngăn ở trang không có thẻ sản phẩm): người dùng xác nhận, tới đó ghi nợ.
- Tài liệu: `cart-drawer-liquid`, `cart-drawer-js`, `cart-drawer-update-js`, mới `cart-drawer-empty-liquid`, `-js`, `codebase-map`. `impact-map`: section mới; `product-card*`, `quick-view*` thêm nơi dùng ở mọi trang; `cart-tools:swap` thêm bên nghe.

## 5. Câu hỏi mở
1. Có gợi ý thì câu, nút lên đầu ngăn thay vì giữa? Mặc định: lên đầu (như video).
2. Tiêu đề "Shop by collection" hiện hay ẩn mắt? Mặc định: ẩn mắt (video không có).
3. Gợi ý về khi giỏ đã có món: giữ ẩn hay bỏ (kế hoạch mục 5 ghi "bỏ")? Mặc định: giữ ẩn, khỏi tải lần hai (B-N2).
4. Điện thoại thẻ không có xem nhanh, lưới size (hành vi sẵn). Mặc định: giữ; B-N3, chọn size chỉ từ 48em.
5. 4 sản phẩm gợi ý có sản phẩm nhiều size không: CHƯA TRA. Mặc định: không thì người dùng thêm một sản phẩm Color + Size.

## Lịch sử
- 2026-12-27 20:35, lead duyệt G2a. Câu 1 đến 4 lấy mặc định để làm trước, đã báo người dùng, đổi lại dễ. Câu 5 đã tra: `strappy-back-midi-dress` (Color 3 + Size 8), `fitted-lace-midi-dress` (Color 1 + Size 8), `platform-heel-sandals` (Color 1 + Shoe size 6), `beaded-shoulder-bag` (Color 1): đủ cho mọi ca.
- Lead thêm nợ kiểm AC-T03-N4 (CHỜ NGƯỜI): trên bản xem trước online, mở ngăn giỏ rỗng ở trang không có thẻ sản phẩm (ví dụ trang liên hệ), thẻ phải có đủ kiểu, vì theme dev không lọc CSS theo trang.
- 2026-12-27 20:39, liquid-builder xong Liquid của Task.02 ở nháp: T02-N1, R1, R2 và phần HTML của P1 (+236 B, trần 300) ĐẠT tĩnh; validate_theme 3/3 hợp lệ. `data-cart-empty` cũng có điều kiện để `/cart` 0 khác. CHƯA KIỂM: `?section_id` trên cửa hàng (Task.03 thử ngay đầu), HTML ảnh thật, id trùng, tương phản. Giao css-builder.
- 2026-12-27 20:46, css-builder xong CSS Task.02 ở nháp (tĩnh, Chromium): T02-N2, A1, P1 (1.172 B; `cart-drawer` +179 B), R2 và phần CSS của B-P2 (chèn sau 2 s lệch 0 px, CLS 0) ĐẠT. Bộ sưu tập không ảnh dùng `featured_image`.
- Lead quyết: (a) giữ luật `.cart-drawer .overlay-dialog__body:has([data-cart-empty])` cho `scrollbar-gutter`, vì bỏ thì câu và nút lệch 7,5 px; ghi nợ vào refactor. (b) T03-N3 "như hiện nay" là còn đủ câu, nút, liên kết; vị trí ở đầu ngăn khi cửa hàng đã chọn gợi ý là đúng, để không nhảy khi gợi ý về.
- 2026-12-27, js-builder xong Task.03 ở nháp: 10 ca đạt ở ba trình duyệt trên trang tĩnh; `cart-drawer-update.js` +37 B gzip (trần 250), module mới 860 B gzip. Bản nháp của `cart-drawer-update.js` đã chép lại từ bản chính, khác đúng 4 dòng. CHƯA KIỂM: mọi ca trên cửa hàng, hồi quy giỏ hàng, K1 (import khác tên miền). T04-N3 kiểm thêm: đổi màu khung xem nhanh trong Editor chưa thấy ngay cho tới khi tải lại.
- 2026-12-27, js-builder xong Task.04 ở nháp: `cart-drawer-empty.cjs` 48/48 ở ba trình duyệt, trang tĩnh (section, thẻ, Cart API giả); bản trước FAIL ở ca thêm trong ngăn. `cart-drawer.js` +9 B gzip (trần 60); `cart-drawer-empty.js` 1.157 B gzip. CHƯA KIỂM: mọi ca trên cửa hàng, Editor, trình đọc màn hình.
  Cho code-reviewer và lượt cửa hàng: hành động `none`, khách đóng ngăn giữa lúc đang thêm thì không có câu "added" nào được đọc (chưa thử).
- 2026-12-27 22:0x, code-reviewer (`ra-gio-rong`, Task.02 đến 04, đọc code): 0 P0, 0 P1, 5 P2. ĐẠT tĩnh: T02-P1 (CSS, ảnh), A1, R1, R2; T03-P1 (đọc code), R1; T04-R1. validate_theme 5/5, theme check 0 lỗi, tương phản thấp nhất 16,3:1. Bản chính không có đoạn nào mới hơn; chỉ chép đúng 5 file. CHƯA KIỂM: HTML `/`, `/cart` và id trùng trên cửa hàng, import khác tên miền, WebKit, CE6.
- Lead quyết: P2-1 (đóng ngăn giữa lúc thêm: không câu nào được đọc, cả thành công lẫn lỗi), P2-3 (`isUsed` còn sau khi đóng), P2-4 (chuỗi lặp) sửa một lượt `gr-sua`; P2-2 (module `import` hỏng thì tới lần tải trang sau mới thử lại) CHẤP NHẬN, ghi tài liệu, câu và nút vẫn còn; P2-5 (hợp đồng JS) giao doc-writer ở C2.
  AC `gr-sua` (js-builder, nháp): GS-1 đóng ngăn giữa lúc POST từ khối gợi ý, `none`: đúng MỘT câu "added" ở vùng live ngoài dialog đã có TRƯỚC lúc ghi; 422, mất mạng: đúng một câu lỗi; ngăn còn mở: vẫn một câu như trước, không đọc hai lần; bản trước FAIL. GS-2 đóng ngăn sau khi lỗi, mở lại, vẽ lại: focus không bị kéo về dòng giỏ; bản trước FAIL. GS-3 `cart-drawer-empty.cjs` 48/48 ở ba trình duyệt. GS-4 gỡ, gắn lại, vẽ lại: đúng một vùng live, không rò; 0 khóa locale, setting mới; module thêm ≤ 150 B gzip; theme check 0 lỗi, validate_theme hợp lệ.
- 2026-12-27 22:29, js-builder xong `gr-sua` ở nháp (tĩnh, ba trình duyệt): GS-1 43/43 (bản trước 26/43), GS-2 2/2 (trước 0/2), GS-3 trọn bộ FAIL=0, vùng live 3/3, theme check 0 lỗi, validate_theme hợp lệ hai file. Module +177 B gzip: ĐẠT, trần 150 B trong GS-4 là lead ghi sai (người dùng bỏ trần byte JS từ 17-12).
  Lead chốt: chế độ `drawer` cũng đọc LỖI về sau khi ngăn đã đóng (trước đây im lặng; a11y ưu tiên 1). Giao `gr-sua2`, AC: GS-5 `drawer`, đóng ngăn giữa lúc POST, 422 có câu, 422 không câu, mất mạng: đúng MỘT câu ở vùng ngoài dialog; thành công: chỉ câu của ngăn mở lại, không đọc hai lần; bản trước FAIL. GS-6 ngăn còn mở nhưng khối gợi ý đã ẩn (lần thêm khác làm giỏ có món) mà lỗi về: đúng một câu nghe được. GS-7 `role` đặt bằng `setAttribute` (không lệ thuộc ARIA reflection); trọn `cart-drawer-empty.cjs` ba trình duyệt FAIL=0; theme check 0 lỗi; validate_theme hợp lệ.
  Nợ P2: lỗi về khi khách đang mở hộp thoại modal khác thì vùng live bị `inert` (suy từ code, chưa thử).
- 2026-12-27 22:5x, js-builder xong `gr-sua2` ở nháp (tĩnh, ba trình duyệt): **GS-5** 8/8 (bản trước 5/8), **GS-6** 18/18 (trước 12/18, câu ở `#CartDrawer-Live`), **GS-7** ĐẠT; trọn bộ FAIL=0 ERR=0; theme check 0 lỗi, validate_theme hợp lệ; +52 B gzip. Còn: rà code phần sửa (`ra-gr2`), nghe thử GS-5, GS-6 trên cửa hàng.
- 2026-12-27 22:5x, code-reviewer (`ra-gr2`, rà nhỏ, đọc code): 0 P0/P1, 4 P2, validate_theme hợp lệ. Giao sửa cả bốn (`gr-sua3`), AC: **GS-8** hai lỗi cùng chữ liền nhau khi ngăn đã đóng: vùng live được xóa rồi ghi lại (như `say` ở `cart-drawer-update.js:346`), timer hủy khi ngăn mở và khi gỡ; vẫn đúng một câu mỗi lỗi. **GS-9** khách đã chuyển focus sang điều khiển khác thì `isUsed` về false (`:88`); đang mở xem nhanh vẫn giữ cờ. **GS-10** `open` của `<details>` hay dialog con không xóa câu và cờ: chỉ xét `target === this.dialog`. **GS-11** chú thích đầu file đúng code ("added" chỉ khi trang ở lại); trọn bộ ba trình duyệt FAIL=0; bản trước FAIL ở GS-8, 9, 10.
- 2026-12-27 23:0x, js-builder xong `gr-sua3` ở nháp (tĩnh, ba trình duyệt): **GS-8** 5/5 (bản trước 2/5), **GS-9** 2/2 (1/2), **GS-10** 4/4 (0/4), **GS-11** ĐẠT; trọn bộ 75 PASS, FAIL=0; theme check 0 lỗi, validate_theme hợp lệ; +59 B gzip. Phần sửa này rà chung ở `ra-82-83` (kèm chạy lại bộ thử với `product-card.js` mới). Còn: nghe thử trên cửa hàng.
- 2026-12-28 07:20, code-reviewer (`ra-gr3`, rà nhỏ, đọc code): 0 P0/P1; GS-8 đến GS-11 ĐẠT đọc code; nghi vấn `data-success` xóa cờ trước khi giỏ vẽ lại: KHÔNG LỖI ở cả ba chế độ. Hai P2 giao `gr-sua4` (js-builder, nháp): **GS-12** thuộc tính của khối app trong ngăn không được xóa cờ hay đổi câu đang đọc; **GS-13** Safari, chuột, `none`, bấm "+" hai thẻ liền nhau, thẻ đầu 422: thẻ sau xong thì focus vẫn tới dòng giỏ; **GS-14** trọn bộ ba trình duyệt FAIL=0; **GS-15** chú thích đúng code, theme check 0 lỗi.
- 2026-12-28 07:3x, lead chạy `cart-drawer-empty.cjs` ba trình duyệt với `product-card.js` mới (tĩnh, bản trước `gr-sua4`): FAIL=0 ERR=0. Còn: nghe thử GS-5, GS-6, GS-8 trên cửa hàng.
- 2026-12-28 07:45, js-builder xong `gr-sua4` ở nháp (tĩnh, ba trình duyệt): **GS-12 đến GS-15 ĐẠT.** Hai ca mới trượt trên bản trước (GS-12 cả ba trình duyệt, GS-13 WebKit), đạt trên bản mới; trọn bộ FAIL=0 ERR=0 (lead chạy lại WebKit: đúng). `open` chỉ nghe trên chính dialog, `data-error`/`data-success` chỉ trong `<cart-drawer-empty>`; giữ cờ khi thẻ khác còn đang thêm. Gzip 1445 → 1455 B; theme check 0 lỗi. Còn: ghép (`ghep-36`), cửa hàng.
- 2026-12-28 07:5x, code-reviewer (`ra-gr4`, rà nhỏ, đọc code): 0 P0/P1/P2, RG4-1 đến RG4-4 ĐẠT. `validate_theme` không áp cho lượt này (chỉ đổi JS). Code PRD-36 sẵn sàng ghép.
- 2026-12-28 12:16 đến 12:35, lead ghép 5 file vào chính (chép nguyên, `dev` 1d7791d9) và thử trên cửa hàng (`resume-20261228/g36*`):
  - **T03 ĐẠT** Chromium: N1 18/18, N2, N3, P1. `n2-remove` trượt một lần do nhịp đo (món vừa xóa chưa vẽ lại), chạy lại đạt.
  - **T04-N1, N2, A1 ĐẠT** Chromium, Firefox, WebKit, 1440 và 375 (`g36-store.cjs` 15/15 mỗi trình duyệt): bấm đúp chỉ thêm một món, "added" đọc một lần, focus không rơi, xem nhanh mở trên ngăn và Esc đóng từng lớp, xóa hết thì gợi ý hiện lại mà không tải lại.
  - **T06-P1 ĐẠT** (gợi ý trễ 2,5 s: câu và nút lệch 0 px, CLS 0). **T07-A1:** axe 0 ba trình duyệt; Tab không ra sau ngăn, chữ 200 % ở 320, 375, 1440 không cuộn ngang, vùng chạm ≥ 24 (Chromium).
  - Hồi quy: `cart-quick-add` `empty`, `collection`; `cart-line-edit open` đạt.
  - Bộ thử `cart-drawer-empty.cjs` sửa nhánh cửa hàng: trước đây mỗi ca gửi lại mật khẩu, làm mất phiên theme dev.
  - **XONG-NỢ-KIỂM.** Nợ: T06-P2 (Lighthouse, INP), T04-N3 theme editor, lọc CSS trên preview online, T03 trên cửa hàng ở Firefox và WebKit. CHỜ NGƯỜI: T07-A2, nghe GS-5, 6, 8.
