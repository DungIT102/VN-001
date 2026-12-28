# localization-search.js — lý do, giải pháp, ưu nhược điểm

File: `assets/localization-search.js`
Liên quan: [localization-form-liquid.md](localization-form-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/localization-dropdown.md`, `docs/plans/home-upgrade-10.md` (mục 1)

Custom element `<localization-search>` lọc danh sách quốc gia/ngôn ngữ trong hộp thoại chọn khu vực, và giữ chiều cao hộp trong lúc lọc. Viết tay, không có generator. Markup do `snippets/localization-form.liquid` in. Không có JS thì danh sách vẫn đủ và các nút vẫn gửi form (ô tìm bị `hidden`, không hiện).

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này và markup trong snippet. Hợp đồng giữa hai file là các thuộc tính `data-*` ở mục 2 và biến `--stf-localization-height`.
- Không có `{% style %}`, không có generator.
- **Phụ thuộc ngầm:** `this.parentElement` PHẢI là vùng cuộn của dialog (`.overlay-dialog__body`). Đưa thêm thẻ bọc quanh `<localization-search>` thì `scrollTop = 0` ghi nhầm phần tử, không báo lỗi. Thẻ cũng phải nằm trong một `<dialog>` (`this.closest('dialog')`).
- Byte (đo 2026-12-28): 2.384 B raw, 1.119 B `gzip -c`; sau minify 1.359 B, 707 B gzip (`tools/qa/js-size.cjs`). PRD-37 thêm 94 B gzip. Không còn trần byte JS.

## 1. Quyết định
### 1.1 Tìm kiếm bằng custom element nhỏ, danh sách vẫn in từ máy chủ
- **Vấn đề.** Danh sách dài (29 nước ở store dev) khó dò.
- **Giải pháp.** Danh sách in một lần bằng Liquid. JS chỉ ẩn/hiện `li` bằng thuộc tính `hidden`, không dựng markup. PRD-37: ô tìm có mặt mỗi khi có hộp thoại (tức có từ 2 lựa chọn), theo video mẫu; ngưỡng 8 trước đây (`search_threshold`) đã bỏ.
- **Ưu.** Không JS vẫn dùng được; không nhân đôi DOM; chuỗi dịch lấy từ máy chủ.
- **Nhược.** Cần JS để thấy ô tìm; mọi shop có hộp chọn khu vực đều tải file này, kể cả khi chỉ có 2 lựa chọn. **Script chèn bằng `innerHTML` không chạy** (element chỉ nâng cấp nếu module đã nạp từ trước).
- **Vì sao cần JS.** HTML/CSS không có cách lọc danh sách nút theo chữ đang gõ.

### 1.2 Cuộn về đầu bằng `parentElement.scrollTop = 0`, không dùng `scrollIntoView()`
- **Vấn đề.** Đã cuộn xuống rồi mới gõ thì các kết quả đầu nằm khuất phía trên (gặp ở cả ba engine, AC-T03-04-F4).
- **Giải pháp.** `this.parentElement.scrollTop = 0`. Comment trong code: "scrollIntoView() would also move the page".
- **Ưu.** Chỉ vùng cuộn của dialog di chuyển.
- **Nhược.** Ràng buộc cấu trúc (mục 0).
- **Cách khác đã loại.** `scrollIntoView()`: theo lịch sử task, trang nền nhảy 100–160 px, và trên WebKit cuộn không đủ (số lấy từ nhật ký task, không đo lại ở đây).

### 1.3 `type="module"`: hai thẻ, một request
Snippet in `<script src=... type="module">` sau dialog. Có hai dialog trên trang (header và footer) thì có hai thẻ nhưng module cùng URL chỉ tải và chạy một lần. Dòng cuối file `if (!customElements.get(...))` chặn đăng ký hai lần.

### 1.4 `autofocus` theo loại con trỏ
`showModal()` đưa focus vào phần tử có `autofocus`. Code chỉ đặt `autofocus` khi `matchMedia('(hover: hover) and (pointer: fine)')` đúng: máy có chuột thì focus vào ô tìm; cảm ứng giữ focus ở nút đóng để bàn phím ảo không bật lên.

### 1.5 Chuẩn hóa dấu và "đ"
Hàm `strip`: `toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim()`. Ví dụ: "Việt Nam" → "viet nam"; gõ "viet" khớp. **Bẫy:** "đ" không phân rã thành "d" + dấu trong NFD nên cần bước `replace` riêng. Chữ không phải Latin có dấu tổ hợp cũng bị bỏ dấu ở cả hai phía: kết quả có thể rộng hơn, không bị sót. Khớp dạng "chứa" (`includes`) trên toàn bộ chữ của dòng, nên gõ mã tiền cũng khớp.

### 1.6 Giữ chiều cao hộp khi lọc (`--stf-localization-height`)
- **Vấn đề.** Từ 48em hộp thả neo vào nút. Khi không đủ chỗ phía dưới, hộp lật lên trên. Lọc làm danh sách ngắn lại, hộp co theo, và ô tìm (ở đỉnh hộp) nhảy xuống ngay dưới tay người đang gõ.
- **Giải pháp.** `holdHeight(dialog)`: ở lần gõ đầu của mỗi lần mở, TRƯỚC khi ẩn dòng nào, ghi `dialog.offsetHeight` vào `--stf-localization-height` trên `<dialog>`. CSS của snippet: `height: var(--stf-localization-height, auto)` kèm `max-height: var(--stf-localization-max)`. Xóa biến ở `overlay:close`.
- **Ưu.** Hộp đứng yên khi lọc (đo ở trang tĩnh: ô tìm dịch 0 px); không gõ thì hộp vẫn cao theo nội dung; cửa sổ thu nhỏ thì `max-height` vẫn giữ trần.
- **Nhược.** Lọc còn ít dòng thì hộp có khoảng trống. Thêm một hợp đồng JS–CSS.
- **Cách khác đã bỏ.** `min-height` thay vì `height`: khi chuỗi gõ khớp mọi dòng, ô tìm còn nhảy 34 px ở hộp lật lên.
- Dưới 48em (ngăn kéo) JS vẫn ghi biến nhưng CSS không đọc.

## 2. Hợp đồng
| Thuộc tính / phần tử | Nơi đặt | Ý nghĩa |
|---|---|---|
| `<localization-search>` | snippet, con trực tiếp của `.overlay-dialog__body` | Thẻ gốc |
| `data-results` | thẻ gốc | Mẫu chuỗi có `[total]`, khóa `localization_form.results` |
| `data-no-results` | thẻ gốc | Chuỗi từ `localization_form.no_results` |
| `data-localization-search-field` | `div` bọc ô tìm, có `hidden` | JS bỏ `hidden` khi nối vào DOM |
| `data-localization-search-input` | `input type="search"` | Ô nhập |
| `data-localization-search-item` | mỗi `li` | Dòng bị ẩn/hiện |
| `data-localization-search-group` | `div` bọc mỗi danh sách | Ẩn khi không còn `li` nào hiện |
| `data-localization-search-status` | `p role="status"` | Số kết quả / không có kết quả |
| `--stf-localization-height` | JS ghi trên `<dialog>`; CSS snippet đọc | Chiều cao giữ trong lúc lọc (mục 1.6). Do JS ghi, không phải nút chỉnh tay |
| Sự kiện nhận | `overlay:close` trên `<dialog>` cha | Xóa ô nhập, lọc lại, xóa biến chiều cao |
| Sự kiện phát | không | — |

Chuỗi `[total]` là mẫu: snippet truyền `total: '[total]'` vào `t` rồi JS thay bằng số thật (`results.replace('[total]', count)`).

## 3. Vòng đời
- `connectedCallback`: tạo `AbortController`; bỏ `hidden` ở vùng ô tìm; đặt `autofocus` (mục 1.4); gắn `input` (gọi `holdHeight` rồi `filter`) và `overlay:close` cùng `signal`.
- `disconnectedCallback`: `abort()` gỡ cả hai listener.
- `filter()`: đọc chữ của các dòng LẦN ĐẦU gõ (`this.rows ||=`), không đọc lúc tải. Ẩn/hiện, cập nhật nhóm, ghi vùng trạng thái (rỗng khi ô trống), cuộn về đầu.
- Ở `overlay:close`: `value = ''`, chỉ gọi `filter()` nếu đã từng lọc (`this.rows`), rồi `removeProperty` biến chiều cao.
- Theme editor: chịu được gỡ/gắn lại nhờ `AbortController`. **Chưa kiểm trên theme editor thật.**

## 4. Khả năng truy cập
- Nhãn ô tìm: `<label class="visually-hidden">` dùng khóa `localization_form.search_label`; `placeholder` dùng `localization_form.search_placeholder`; icon `search` là trang trí.
- Tiêu đề hộp thoại và tiêu đề nhóm nước ẩn bằng mắt nhưng trình đọc màn hình vẫn đọc (do snippet).
- Vùng `role="status"` luôn có hộp (không `display: none`); phần CSS xem [localization-form-liquid.md](localization-form-liquid.md).
- PRD-37, trang tĩnh: axe 0, tương phản thấp nhất 4,63:1 (mục quốc gia). Chưa kiểm NVDA/VoiceOver.

## 5. Số đo
| Mục | Giá trị | Nguồn |
|---|---|---|
| JS gzip (đã minify) | 707 B | `tools/qa/js-size.cjs`, 2026-12-28 |
| Ô tìm dịch khi lọc | 0 px (trang tĩnh) | `docs/tasks/home-upgrade-10.md` |
| Request | 1, không chặn render (đo ở PRD-06b) | `tools/qa/localization-search-perf.cjs` |

## 6. Chưa kiểm
- Gửi `language_code` và nhóm ngôn ngữ thật (store 1 ngôn ngữ, mới giả lập).
- Đổi quốc gia trên WebKit.
- Theme editor thật; NVDA/VoiceOver.

## 7. Tự kiểm tra / Checklist khi sửa file này
1. Store có từ 2 lựa chọn, chuột 1440: mở dialog → focus ở ô tìm.
2. Gõ "viet" → chỉ dòng chứa "viet" (không phân biệt dấu); trạng thái đọc "Results: N".
3. Gõ chuỗi vô nghĩa → mọi `li` và nhóm `hidden`; trạng thái "No results found".
4. Đóng bằng Esc, mở lại → ô trống, danh sách đủ, `<dialog>` không còn `--stf-localization-height`.
5. Cuộn danh sách xuống, gõ lọc: vùng cuộn về 0, `window.scrollY` không đổi.
6. Từ 48em, cả hộp thả xuống và hộp lật lên: gõ lọc thì ô tìm dịch 0 px.
7. Chỉ 1 nước và 1 ngôn ngữ: không có nút mở, không có `<localization-search>`, không có thẻ script.
8. `tools/qa/localization-search-a11y.cjs` còn giả định ngưỡng 8, tiêu đề và kích thước cũ: sửa rồi mới dùng.

Cập nhật tài liệu này khi: đổi `data-localization-search-*`, `--stf-localization-height`, cấu trúc cha trực tiếp của thẻ, hoặc khóa `localization_form.*` mà ô tìm dùng.
