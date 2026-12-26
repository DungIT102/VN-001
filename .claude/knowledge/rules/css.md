# Luật CSS (lớp 2, nhóm `css`)

> Tách NGUYÊN VĂN khỏi `CLAUDE.md` 2026-12-26 (người dùng duyệt, bản thử). Số mục giữ nguyên: tài liệu ghi "CLAUDE.md §3, §6" thì tra ở đây.

## 3. Kiến trúc CSS: 5 tầng, mỗi quy tắc có đúng một "nhà"

Nguyên tắc: tĩnh vs động tách bạch; dùng chung vs riêng tách bạch; chỉ tải thứ trang cần.

| Tầng | Nội dung | Nhà | Nạp thế nào |
|---|---|---|---|
| 1. Tĩnh, dùng chung toàn theme | reset, layout khung, tiện ích (visually-hidden…), focus ring, primitive dùng ở hầu hết trang | `assets/base.css` | `<link>` trong `<head>`, mọi trang. Mục tiêu mềm 15 KB minified (chủ dự án: chỉ để giữ hiệu năng, có thể linh động). Vượt thì KHÔNG tự cắt bớt: báo con số, phần tăng và lý do để chủ dự án quyết |
| 2a. Động, toàn cục | custom property sinh từ Theme settings (color scheme, font, cỡ, bo góc…) | `snippets/css-variables.liquid` (`{% style %}`) | inline trong `<head>`; CHỈ khai biến, không luật |
| 2b. Preset chữ | 4 preset chữ, lật theo mobile/desktop | `snippets/text-style-presets.liquid` | inline trong `<head>` |
| 3. Tĩnh, dùng chung một nhóm | thành phần nhiều block cùng dùng nhưng không phải toàn cục | snippet có `{% stylesheet %}` riêng; snippet nào render markup thì snippet đó sở hữu CSS | tự gom vào bundle, chỉ khi trang có snippet đó |
| 4. Tĩnh, riêng một block/section | luật của chính file đó | `{% stylesheet %}` trong file block/section | bundle `styles.css` (tài liệu: lọc theo cây render; đo trên preview: KHÔNG lọc, mọi trang chịu byte), mỗi file chỉ tính MỘT lần dù có n instance |
| 5. Động, theo instance | giá trị từ setting của block/section | `{% style %}` trong file block/section | inline, MỖI instance một thẻ (không khử trùng lặp) |

Một file `.liquid` được có song song một `{% stylesheet %}` (tối đa MỘT thẻ mỗi file) và `{% style %}`.

### Quy tắc từng thẻ
- `{% stylesheet %}`: KHÔNG render Liquid (viết Liquid vào đây gây lỗi cú pháp hoặc mất style). Mọi giá trị biến đổi phải đi qua `var(--…)`.
- `{% style %}`: render Liquid, nhưng in n thẻ cho n instance. Vì vậy chỉ khai báo CUSTOM PROPERTY (không luật bố cục), neo vào định danh duy nhất của instance (`#shopify-section-{{ section.id }}` hoặc class/id sinh từ `block.id` trên phần tử gốc), KHÔNG dùng `:root`. Chỉ phát biến khi giá trị khác mặc định (`{% if %}`) để giảm DOM.
- Cầu nối: `{% style %}` khai biến riêng của file (`--stf-s-main-cart-gap`, §5.1), neo vào id Shopify của instance; `{% stylesheet %}` đọc bằng `var(--stf-s-main-cart-gap, <mặc định token>)`.
- Không đặt cài đặt cấp block/section vào `css-variables.liquid` (làm phình mọi trang). Không đặt luật tĩnh vào `{% style %}`.
- Không lặp luật đã có ở tầng thấp hơn (đã có trong base.css thì không viết lại ở block).
- **Không chú thích trong `{% stylesheet %}`** (người dùng chốt 2026-12-11, FIX-12): Shopify gộp nguyên văn mọi khối vào `compiled_assets/styles.css` (không minify; preview đo được KHÔNG subsetting theo trang), nên chú thích thành byte chặn render ở mọi trang (đo: ~46% byte nén). Chú thích "vì sao" và dấu `MOVE→base.css` đặt trong `{% comment %}` NGAY TRÊN thẻ `{% stylesheet %}`, mỗi dòng mở đầu bằng selector liên quan. Kiểm: `node tools/qa/stylesheet-comments.cjs` (0 chú thích).
- Chữ: dùng class/biến của preset có sẵn; block không tự định nghĩa lại font-size, line-height, weight.
- Thứ tự cascade: `base.css` và các snippet inline nằm TRÊN `{{ content_for_header }}`; bundle `{% stylesheet %}` đến từ `content_for_header` nên nạp SAU và thắng khi cùng độ đặc hiệu. Vì vậy không dựa vào thứ tự để thắng cascade: dùng selector một class, không `!important`. `TODO(xác nhận)`: dùng `@layer` hay không (nếu có thì khai thứ tự layer ở đầu base.css).
- Snippet render trong `<head>` (css-variables, text-style-presets) phải RẺ: không vòng lặp qua catalog. Phía trên `content_for_header` không có đối tượng `Shopify` của JS.

### Khi cần CSS mà không phải của file mình
Nếu rule thuộc tầng 1/2a/2b, agent KHÔNG tự sửa file đó (xem mục 4). Ghi vào `docs/foundation-requests.md`: đoạn CSS sẵn để dán, tầng đích, lý do, các block dùng nó. Trong lúc chờ, dùng tạm tầng 4 kèm dòng `MOVE→base.css: <selector>` trong `{% comment %}` trên thẻ stylesheet (CLAUDE §3, FIX-12).

## 6. Quy ước CSS (đơn vị & kỹ thuật)

- Không hard-code màu, cỡ chữ, khoảng cách, bo góc, bóng, thời lượng/easing. Giá trị thô được phép: `0`, `100%`, `auto`, `1px` (đường kẻ), `currentColor`, `inherit`.
- `padding`, `height`, `width`, `font-size`, `line-height` dùng `rem`; `letter-spacing` dùng `em`; breakpoint, container, radius, border dùng `px`. Ngoại lệ: `@container` dùng `rem`/`em` khi bố cục phải đổi theo cỡ chữ khách phóng to (WCAG 1.4.4), lý do ghi trong `{% comment %}` trên thẻ.
- Breakpoint: `TODO(xác nhận)` 768px và 1200px — lấy đúng giá trị trong token/base.css, không tự đặt thêm.
- Ưu tiên layout tự thích ứng (grid `auto-fill`/`minmax`, `clamp()`, container query + `cqi`, `aspect-ratio`, `subgrid`) trước `@media`.
- Chuyển động: chỉ `transform` và `opacity` chạy trên compositor; tránh animate `width/height/top/left/margin/padding`; thuộc tính chỉ gây vẽ lại (`color`, `background-color`, `box-shadow`) chỉ chấp nhận cho hiệu ứng ngắn, vùng nhỏ; luôn tôn trọng `prefers-reduced-motion`.
- **Hiệu ứng: CSS trước, JS chỉ khi CSS không làm được** (người dùng yêu cầu 2026-12-17; mọi agent). Lý do: `transform`/`opacity` khai bằng CSS chạy ở compositor nên vẫn mượt khi main thread bận, và `prefers-reduced-motion` được xử lý ở một nơi. Thứ tự chọn: (1) CSS `transition` giữa hai trạng thái; (2) CSS `@keyframes` khi cần điểm xuất phát riêng, lặp, hoặc nhiều chặng; (3) JS chỉ khi (1) và (2) không làm được, kèm lý do trong kế hoạch. **Khuôn mặc định (2026-12-22): CSS viết sẵn giao diện của MỌI trạng thái, JS chỉ chuyển trạng thái**; phương án nào khác khuôn này phải nêu lý do. JS được phép ghi TRẠNG THÁI (`data-*`, `aria-*`, class, biến CSS) và nghe `transitionend`/`animationend`; thời lượng, easing, thuộc tính chuyển động nằm trong CSS. Không chạy hiệu ứng bằng `requestAnimationFrame`, `setInterval` hay `element.animate()` nếu chưa có lý do đó (P1).
- Không Sass/SCSS, không file đã minify trong repo (Theme Store cấm cả hai; ngoại lệ ES6 và thư viện bên thứ ba).
- Dark/light, 4 preset chữ, color scheme do token và `light-dark()` xử lý; block không tự viết khối dark mode.

## 13. Kinh nghiệm đã kiểm chứng về CSS
- **Chromium làm tròn `border-width` lẻ** (1.5px → 1px kể cả DPR 2): không dùng token border lẻ cho độ dày khác biệt (FR-19).
