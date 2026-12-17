# localization-search.js — lý do, giải pháp, ưu nhược điểm

File: `assets/localization-search.js`
Liên quan: [localization-form-liquid.md](localization-form-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/localization-dropdown.md` · task `docs/tasks/localization-dropdown.md` (PRD-06b)

Custom element `<localization-search>` lọc danh sách quốc gia/ngôn ngữ trong hộp thoại chọn khu vực. Viết tay, không có generator. Markup do `snippets/localization-form.liquid` in; file này chỉ thêm hành vi lọc. Không có JS thì danh sách vẫn đủ và các nút vẫn gửi form (ô tìm bị `hidden`, không hiện).

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này và markup trong snippet. Hợp đồng giữa hai file là các thuộc tính `data-*` ở mục 2.
- Không có `{% style %}`, không có generator.
- **Phụ thuộc ngầm:** `this.parentElement` PHẢI là vùng cuộn của dialog (`.overlay-dialog__body`). Đưa thêm thẻ bọc quanh `<localization-search>` thì `scrollTop = 0` ghi nhầm phần tử, không báo lỗi.
- Trần JS: 613 B gzip (trần ước tính 614; đo bằng `tools/qa/js-size.cjs`, chỉ dư 1 B). File **nạp lúc tải trang** (module, không chặn render) nên tính vào trần 16 KB; chỉ có mặt khi dialog có ô tìm (xem 1.3).

## 1. Quyết định
### 1.1 Tìm kiếm bằng custom element nhỏ, danh sách vẫn in từ máy chủ
- **Vấn đề.** Từ 8 lựa chọn trở lên, danh sách (29 nước ở store dev) dài khó dò. Plan PRD-06 từng ghi "chưa làm ô tìm" (mặc định nhận); PRD-06b thêm.
- **Giải pháp.** Danh sách in một lần bằng Liquid. JS chỉ ẩn/hiện `li` bằng thuộc tính `hidden`, không dựng markup (CLAUDE.md §0.5 luật 2). Ngưỡng 8 do chủ dự án quyết (comment trong snippet: "owner decision").
- **Ưu.** Không JS vẫn dùng được; không nhân đôi DOM; tên khóa dịch lấy từ máy chủ.
- **Nhược.** Cần JS để thấy ô tìm. **Script chèn bằng `innerHTML` không chạy** (nếu section được render lại bằng cách gán `innerHTML`, thẻ `<script>` không thực thi; element chỉ nâng cấp nếu module đã nạp sẵn từ trước).
- **Vì sao cần JS.** HTML/CSS không có cách lọc danh sách nút theo chữ đang gõ. Phương án B của kế hoạch (popover riêng cho header) bị loại vì phải in danh sách hai lần (~170 node với 29 nước).

### 1.2 Cuộn về đầu bằng `parentElement.scrollTop = 0`, không dùng `scrollIntoView()`
- **Vấn đề.** Đã cuộn xuống rồi mới gõ thì các kết quả đầu nằm khuất phía trên vùng nhìn thấy (gặp ở cả ba engine, AC-T03-04-F4).
- **Giải pháp.** `this.parentElement.scrollTop = 0`. Comment trong code: "scrollIntoView() would also move the page".
- **Ưu.** Chỉ vùng cuộn của dialog di chuyển.
- **Nhược.** Ràng buộc cấu trúc (mục 0).
- **Cách khác đã loại.** `scrollIntoView()`: theo lịch sử task, trang nền nhảy 100–160 px, và trên WebKit cuộn không đủ. (Số 100–160 px lấy từ nhật ký task của lead; không tự đo lại ở đây.)

### 1.3 `type="module"`: hai thẻ, một request
Snippet in `<script src=... type="module">` sau dialog khi có ô tìm. Có hai dialog trên trang (header và footer) thì có hai thẻ nhưng module cùng URL chỉ tải và chạy một lần. Báo cáo: 1 request, không chặn render. Dòng cuối file `if (!customElements.get(...))` chặn đăng ký hai lần.

### 1.4 `autofocus` theo loại con trỏ
`showModal()` đưa focus vào phần tử có `autofocus`. Code chỉ đặt `autofocus` khi `matchMedia('(hover: hover) and (pointer: fine)')` đúng: máy có chuột thì focus vào ô tìm; cảm ứng giữ focus ở nút đóng để bàn phím ảo không bật lên. Lý do ở comment code.

### 1.5 Chuẩn hóa dấu và "đ"
Hàm `strip`: `toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim()`. Ví dụ: "Việt Nam" → "viet nam"; gõ "viet" khớp. **Bẫy:** "đ" không phân rã thành "d" + dấu trong NFD nên cần bước `replace` riêng. Chữ không phải Latin có dấu tổ hợp (Thái, Devanagari, Ả Rập) cũng bị bỏ dấu ở cả hai phía: kết quả có thể rộng hơn, không bị sót. Khớp dạng "chứa" (`includes`), không theo từ đầu.

## 2. Hợp đồng
| Thuộc tính / phần tử | Nơi đặt | Ý nghĩa |
|---|---|---|
| `<localization-search>` | snippet, con trực tiếp của `.overlay-dialog__body` | Thẻ gốc |
| `data-results` | thẻ gốc | Mẫu chuỗi có `[total]`, từ khóa `localization_form.results` |
| `data-no-results` | thẻ gốc | Chuỗi từ `localization_form.no_results` |
| `data-localization-search-field` | `div` bọc ô tìm, có `hidden` | JS bỏ `hidden` khi nối vào DOM |
| `data-localization-search-input` | `input type="search"` | Ô nhập |
| `data-localization-search-item` | mỗi `li` | Dòng bị ẩn/hiện |
| `data-localization-search-group` | `div` bọc mỗi danh sách | Ẩn khi không còn `li` nào hiện |
| `data-localization-search-status` | `p role="status"` | Số kết quả / không có kết quả |
| Sự kiện nhận | `overlay:close` trên `<dialog>` cha | Xóa ô nhập và lọc lại |
| Sự kiện phát | không | — |

Chuỗi `[total]` là mẫu: snippet truyền `total: '[total]'` vào `t` rồi JS thay bằng số thật (`results.replace('[total]', count)`).

## 3. Vòng đời
- `connectedCallback`: tạo `AbortController`; bỏ `hidden` ở vùng ô tìm; đặt `autofocus` (mục 1.4); gắn `input` và `overlay:close` cùng `signal`.
- `disconnectedCallback`: `abort()` gỡ cả hai listener.
- `filter()`: đọc chữ của các dòng LẦN ĐẦU gõ (`this.rows ||=`), không đọc lúc tải. Ẩn/hiện, cập nhật nhóm, ghi vùng trạng thái (rỗng khi ô trống), cuộn về đầu.
- **Reset ở `overlay:close`**: `value = ''`, và chỉ gọi `filter()` nếu đã từng lọc (`this.rows`) để mở lần sau thấy đủ danh sách.
- Theme editor: chịu được gỡ/gắn lại nhờ `AbortController`. **Chưa kiểm trên theme editor thật.**

## 4. Khả năng truy cập
- Nhãn ô tìm: `<label class="visually-hidden">` + `placeholder` cùng khóa `localization_form.search_label`.
- Vùng `role="status"` luôn có hộp (không `display: none`), nếu không đọc màn hình bỏ qua thay đổi nội dung; phần CSS xem [localization-form-liquid.md](localization-form-liquid.md).
- Báo cáo: axe 0 (`tools/qa/localization-search-a11y.cjs`). Chưa kiểm NVDA/VoiceOver.

## 5. Số đo
| Mục | Giá trị | Nguồn |
|---|---|---|
| JS gzip | 613 B (trần ước tính 614) | `tools/qa/js-size.cjs` |
| Request | 1, không chặn render | `tools/qa/localization-search-perf.cjs` |
| CLS | 0 | như trên |

## 6. Chưa kiểm
- Gửi `language_code` và nhóm ngôn ngữ thật (store 1 ngôn ngữ, mới giả lập).
- Đổi quốc gia trên WebKit.
- Theme editor thật; NVDA/VoiceOver.

## 7. Tự kiểm tra / Checklist khi sửa file này
1. Store ≥ 8 lựa chọn, chuột 1440: mở dialog → focus ở ô tìm.
2. Gõ "viet" → chỉ dòng chứa "viet" (không phân biệt dấu); trạng thái đọc "Results: N".
3. Gõ chuỗi vô nghĩa → mọi `li` và nhóm `hidden`; trạng thái "No results found".
4. Đóng bằng Esc, mở lại → ô trống, danh sách đủ.
5. Cuộn danh sách xuống, gõ lọc: vùng cuộn về 0, `window.scrollY` không đổi.
6. Dưới 8 lựa chọn: không có `<localization-search>`, không có thẻ script.
7. `node tools/qa/localization-search-fn.cjs`, `localization-search-a11y.cjs`, `localization-search-perf.cjs`: PASS; JS ≤ 614 B gzip.

Cập nhật tài liệu này khi: đổi `data-localization-search-*`, cấu trúc cha trực tiếp của thẻ, ngưỡng 8, hoặc khóa `localization_form.search_label/results/no_results`.
