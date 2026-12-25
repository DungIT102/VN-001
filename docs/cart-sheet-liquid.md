# cart-sheet.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/cart-sheet.liquid`
Liên quan: [cart-tools-liquid.md](cart-tools-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · `docs/tasks/cart-tools-c.md` · `docs/plans/cart-tools.md`

Snippet vẽ một "bảng công cụ": `<dialog>` trượt lên từ đáy, đè lên ngăn giỏ, gồm tiêu đề, nút X và thân. Trách nhiệm duy nhất là cái khung; nội dung do nơi gọi truyền vào. Viết tay. Dùng cho bảng ghi chú đơn hàng (PRD-20c) và hộp thoại sửa tùy chọn của dòng giỏ (PRD-20d, [cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md)).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật, rồi mục 2 và mục 7 của `docs/tasks/cart-tools-c.md`. Không generator.
- Chú thích "vì sao" của CSS nằm trong `{% comment %}` trên `{% stylesheet %}`, không nằm trong stylesheet.
- **Đừng đặt bảng vào trong `#CartDrawer-Dialog`** (mục 3.1).

## 1. Tham số, nơi gọi
Theo `{% doc %}`:

| Tham số | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id` | string | có | không | id duy nhất của dialog trên trang; id tiêu đề là `<id>-title` |
| `title` | string | có | không | tiêu đề đã dịch; là tên truy cập của dialog, không để trống |
| `tool` | string | có | không | in ra `data-cart-tool`, ví dụ `note` |
| `content` | string (HTML) | có | không | thân bảng, dựng bằng `capture` |
| `is_page` (PRD-20d) | boolean | không | `false` | bảng mở trên một trang, không phải trên ngăn giỏ: thêm class `sn-cart-sheet--page` (mục 4.1). Không truyền thì in như trước |

**Bẫy:** `title` và `content` in thẳng, không `escape`. Chỉ truyền chuỗi của theme (`t`) hoặc HTML đã escape dữ liệu khách nhập.

Nơi gọi (Grep 2026-12-25): hai nơi. (1) `snippets/cart-line-edit-dialog.liquid`, `tool: 'line-edit'`, chuyển tiếp `is_page`; snippet đó được ngăn giỏ và `/cart` gọi. (2) `sections/cart-drawer.liquid`, khi `settings.cart_note`:
```liquid
{%- render 'cart-sheet', id: 'CartDrawer-NoteSheet', title: note_title, tool: 'note', content: note_body -%}
```

## 2. Đầu ra và hợp đồng
```
dialog#<id>.sn-cart-sheet.color-<drawer_color_scheme>[aria-labelledby=<id>-title][data-overlay-dialog][data-cart-tool=<tool>]
  div.sn-cart-sheet__panel
    div.sn-cart-sheet__header > h2#<id>-title.heading-3xl + button.sn-cart-sheet__close[command=close][commandfor=<id>]
    div.sn-cart-sheet__body > content
```

| Thứ | Ai đọc |
|---|---|
| `data-overlay-dialog` | `assets/overlay-dialog.js`: đóng khi bấm nền, phát `overlay:open` / `overlay:close`, dự phòng cho `command` |
| `data-cart-tool` | `cart-drawer.js` (đóng bảng khi ngăn đóng), `cart-drawer-update.js` (biết bảng nào đang mở, lưu ghi chú khi đóng), `cart-page.js` và `cart-line-edit.js` (PRD-20d) |
| Nút mở | do nơi khác in: `command="show-modal" commandfor="<id>" aria-haspopup="dialog"` ([cart-tools-liquid.md](cart-tools-liquid.md), bút chì ở [cart-line-item-liquid.md](cart-line-item-liquid.md)) |

Setting đọc: `drawer_color_scheme` (hiệu lực **Ngay**), để bảng cùng màu ngăn.

## 3. Quyết định

### 3.1 Bảng là anh em của `#CartDrawer-Dialog`, không lồng trong
- **Vấn đề.** Bản đầu để dialog lồng trong dialog ngăn. Trên WebKit, Tab từ bảng lọt ra ngăn phía sau; nhấn Enter là **xóa một dòng hàng** (a11y-auditor, 2026-12-24, P0).
- **Giải pháp** (lead đổi hợp đồng H1). Cả hai là con của `<cart-drawer>`, bảng đứng **sau** `#CartDrawer-Dialog`.
- **Ưu.** Hết lọt Tab, không cần JS bẫy phím. Bảng cũng nằm ngoài hai vùng bị vẽ lại, nên giỏ đổi không đóng bảng, không mất chữ.
- **Nhược.** JS không được dựa vào quan hệ lồng nhau: đóng ngăn không tự đóng bảng, `cart-drawer.js` phải tự đóng; nếu không, bảng vẫn modal và khóa cả trang. Loader lấy `<dialog>` **đầu tiên** trong `<cart-drawer>` làm ngăn, nên bảng không được đứng trước.

### 3.2 Snippet riêng thay vì dùng `overlay-dialog`

| Lựa chọn | Được | Mất |
|---|---|---|
| A. `overlay-dialog` + class riêng | Không lặp markup | Class riêng cùng độ đặc hiệu với snippet đó, thắng thua theo thứ tự bundle |
| B. Thêm biến thể vào `overlay-dialog` | Một nhà cho mọi dialog | Đụng file PRD-22 đang sửa |
| C. Snippet `cart-sheet` mang `data-overlay-dialog` (chọn) | Dùng lại hết `overlay-dialog.js`, không chạm file chung | Lặp khoảng 15 dòng markup đầu bảng và CSS nút X |

Phần lặp được chấp nhận, sẽ gộp ở đợt refactor.

## 4. CSS

| Điểm | Vì sao |
|---|---|
| `position: fixed; inset: 0; margin: auto 0 0 auto` | Cùng chỗ với ngăn (góc phải dưới). Lề vật lý nên vẫn ở bên phải khi RTL. `fixed` giữ bảng đứng yên lúc mờ dần ở trình duyệt không có `overlay` transition |
| Rộng 100%, từ 48em `min(var(--stf-size-600), 100%)` (`--stf-local-sn-cart-sheet-width`) | Trùng bề rộng ngăn |
| `overflow-wrap: anywhere` | Bảng nằm ngoài thân ngăn nên phải tự xuống dòng từ dài |
| `::backdrop` phủ cả màn hình, chỉ tô phần dưới đầu ngăn | Bấm đâu cũng đóng, nhưng tiêu đề và X của ngăn không mờ (theo video) |
| `transition ... allow-discrete` + `@starting-style`, thời lượng `calc(var(--stf-duration-base) / 2)` | Hiện, ẩn khoảng 0,15 s bằng CSS; JS không tham gia |
| `prefers-reduced-motion` cho `::backdrop` | Luật giảm chuyển động trong `base.css` không phủ `::backdrop` |
| `.sn-cart-sheet__close` `align-self: flex-start`, 44×44 | Nút giữ ở mép trên khi tiêu đề xuống dòng |
| `.sn-cart-sheet__body` cuộn riêng, có `padding-top` | Màn hình thấp vẫn cuộn tới được; vòng focus ô đầu không bị cắt |
| `forced-colors` | Viền cho bảng và nút X |

**Công thức vùng tô.** Chiều cao = `100% - max(size-36, 1lh) - 2 × space-16 - border-thin`. `max(...)` lấy phần cao hơn giữa nút X của ngăn (36) và một dòng tiêu đề; `font-size`, `line-height` trên `::backdrop` chép theo preset của `h2` ngăn để `1lh` đúng bằng dòng đó.

**Giới hạn:** tiêu đề ngăn xuống hai dòng thì lớp mờ lấn vào; trình duyệt không hiểu `1lh` thì không có lớp mờ riêng (bấm ngoài vẫn đóng). Lead đã chấp nhận.

Byte: `cart-sheet` một mình 2.188 B min, 784 B gzip (`node qa/css-size.cjs`, 2026-12-25). Số cũ: `cart-sheet` + `cart-tools` 2.172 B min ở T01-02 của PRD-20c.

### 4.1 Biến thể `sn-cart-sheet--page` (PRD-20d)
- **Vấn đề.** Mặc định nền chỉ tô phần ngăn giỏ dưới tiêu đề, và bảng nằm góc phải. Ở `/cart` không có ngăn giỏ, nên cả hai đều sai chỗ.
- **Giải pháp.** Nền tô cả trang bằng `--stf-overlay-backdrop-color` và `--stf-overlay-backdrop-filter`, như các hộp thoại khác. Từ `48em` bảng nằm giữa màn hình; hẹp hơn vẫn trượt lên từ đáy.
- **Ưu.** Bảng ghi chú không đổi gì. **Nhược.** Thêm một biến thể CSS.

## 5. Truy cập
- Tên dialog từ `h2` qua `aria-labelledby`. Nút X có `aria-label` (`accessibility.close`).
- Mở bằng `showModal()` nên phần còn lại của trang bị khóa, **gồm cả X của ngăn**. Đây là đánh đổi của hộp thoại gốc.
- **Bẫy:** khi bảng mở, `#CartDrawer-Live` cũng bị khóa; câu báo được giữ tới khi bảng đóng ([cart-drawer-update-js.md](cart-drawer-update-js.md) mục 14).
- Focus vào ô đầu nhờ `autofocus` trong `content`; nội dung mới phải tự đặt.

## 6. Chưa kiểm
Lưu ghi chú từ `/cart` trên WebKit, Firefox, thanh toán thật khi đang lưu, theme editor, iPhone/Safari thật (gồm bàn phím ảo), NVDA/VoiceOver (câu lỗi ghi chú có thể đọc hai lần).

## 7. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Ở 320, 375, 768, 1440 (LTR và `dir=rtl`): mép trái, phải, đáy của bảng lệch không quá 1 px so với `#CartDrawer-Dialog`.
3. Mở bằng Enter và Space: focus vào ô ghi chú; Tab không ra khỏi bảng (Chromium và WebKit).
4. Esc lần 1 đóng bảng, lần 2 đóng ngăn.
5. Giảm chuyển động: hiện gần như tức thì (không quá 0,01 s).
5b. (PRD-20d) `/cart` ở 1440: `#CartPage-LineEdit` có class `sn-cart-sheet--page`, nằm giữa, nền phủ cả trang; `#CartDrawer-NoteSheet` không có class này.
6. Trang có đúng 1 `#CartDrawer-NoteSheet`; `<dialog>` đầu tiên trong `<cart-drawer>` là `#CartDrawer-Dialog`.

Cập nhật tài liệu này khi: thêm nơi gọi (ước tính vận chuyển), đổi tham số, `data-*`, hoặc vị trí bảng so với ngăn.

## Câu hỏi mở
- Ước tính vận chuyển chờ người dùng quyết (`docs/plans/cart-tools.md`); chưa làm.
