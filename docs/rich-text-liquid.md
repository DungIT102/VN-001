# rich-text.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/rich-text.liquid`
**Trùng tên, khác file:** section `sections/rich-text.liquid` có tài liệu riêng ở [rich-text-section-liquid.md](rich-text-section-liquid.md).
Liên quan: [_product-description-liquid.md](_product-description-liquid.md) · [main-product-liquid.md](main-product-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-description.md` (PRD-19, F08)

Snippet hiển thị HTML do merchant soạn trong admin, sao cho dễ đọc và không vỡ khung. Viết tay. Nơi gọi: [`_product-description`](_product-description-liquid.md) và section [`main-page`](main-page-liquid.md) (kèm `sn-rich-text--large`); kế hoạch dự kiến dùng thêm cho trang và bài viết (chưa làm). Trách nhiệm duy nhất: biến một chuỗi HTML thành một khối đọc được (markup và CSS của khối đó).

## 0. Trước khi sửa tay
- Nguồn sự thật là file này. Không có generator.
- HTML của merchant được in **nguyên trạng, không escape**. Chỉ truyền vào nội dung soạn trong admin, không truyền chuỗi khách nhập.
- Fixture kiểm (gitignored, có thể không có trên máy bạn): `sections/qa-rich-text.liquid` + `templates/index.qa-rich-text.json`, xem qua `/?view=qa-rich-text`.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `content` | string (HTML) | Có | — | HTML cần hiển thị |
| `class` | string | Không | rỗng | Class thêm vào phần tử gốc (được `escape`) |

Cách gọi:
```liquid
{% render 'rich-text', content: product.description %}
{% render 'rich-text', content: page.content, class: 'b-page__body' %}
```
Dòng thứ hai là ví dụ minh họa, chưa có file nào như vậy.

Nơi gọi cần biết "có gì để in không" (ví dụ để bỏ cả tiêu đề) thì gom đầu ra vào biến, `strip`, rồi so với `blank`:
```liquid
capture description_body
  render 'rich-text', content: closest.product.description
endcapture
assign description_body = description_body | strip
```

## 2. Đầu ra
`<div class="sn-rich-text [class]">…HTML đã xử lý…</div>`, hoặc **không gì cả** khi nội dung rỗng.

| Việc | Cách làm trong code |
|---|---|
| Coi là có nội dung | còn chữ sau `strip_html`, bỏ `&nbsp;`, ký tự nbsp và khoảng trắng; hoặc có `<img`, `<iframe`, `<video` |
| Ảnh | thêm `loading=lazy` (không nháy) nếu thẻ chưa có `loading=` |
| Iframe | thêm `loading=lazy` (nếu chưa có) và `title` đánh số từ khóa `rich_text.frame_title` (nếu chưa có ` title=` và nhãn khác rỗng) |
| Bảng | bọc `<div class=sn-rich-text__table role=group tabindex=0 aria-label=…>` (không nháy), tên từ `rich_text.table_label` |

## 3. Quyết định
### 3.1 Sửa HTML bằng Liquid (`split`), không dùng JS
**Vấn đề.** Ảnh và iframe dán từ nơi khác không có `loading="lazy"`; iframe không có `title` thì trình đọc màn hình không biết nó là gì; bảng rộng đẩy cả trang cuộn ngang ở màn hẹp.

**Giải pháp.** Tách chuỗi theo `<img`, `<iframe`, `<table` rồi ghép lại, chèn thuộc tính ở máy chủ. Kế hoạch yêu cầu 0 JS. Riêng tab và xuống dòng trong thẻ iframe được đổi thành dấu cách trước khi tìm ` title=`, để `title` nằm đầu dòng mới vẫn được nhận ra (AC F1).

**Ưu.** Có ngay trong HTML đầu tiên, không thêm request.

**Nhược.** Liquid không phân tích HTML thật, chỉ tìm chữ. Xem các giới hạn ở mục 6.

**Chuỗi chèn vào không được có `"` hay `'` (FIX-39).** Phép `split` không biết mình có đang đứng trong một giá trị thuộc tính hay không. Ví dụ `title="<img><img …>"` là chữ vô hại; nếu chèn thêm dấu `"` vào giữa, giá trị bị đóng sớm và phần sau thành thẻ thật, `onerror` chạy (đã thử, SEC-03). Vì vậy thuộc tính viết không nháy (`loading=lazy`), và dấu cách trong nhãn đổi thành `&#32;` để giá trị không nháy không bị cắt. **Đừng thêm nháy lại.**

**Chỉ chèn khi tên thẻ thật sự kết thúc** (`<img`, `<iframe`): ký tự ngay sau là dấu cách, tab, xuống dòng hoặc `>`, hoặc là `/>`. Với chữ như `<imgonfocus=…` (nằm trong một giá trị không nháy), chèn vào sẽ kết thúc giá trị đó và biến phần còn lại thành thuộc tính thật. Phần sau rỗng cũng coi là chưa kết thúc.

**Cách khác đã loại.** Bỏ hẳn phép chèn: mất `lazy`, mất tên khung và bảng (`docs/plans/fix-cart-file-link.md`).

### 3.2 Chỉ bọc bảng khi số thẻ mở bằng số thẻ đóng
**Vấn đề.** Chèn `<div>` trước mỗi `<table` và `</div>` sau mỗi `</table>`. HTML hỏng (thiếu hoặc thừa thẻ đóng) sẽ sinh `<div>` lệch và phá cấu trúc cả trang.

**Giải pháp.** Đếm bằng độ dài chuỗi, vì Liquid không có hàm đếm: `(độ dài − độ dài sau khi remove '<table') / 6` (`<table` dài 6 ký tự), tương tự `</table>` chia 8. Lệch nhau thì không bọc bảng nào.

**Ưu.** Trang không bao giờ vỡ vì bảng hỏng. **Nhược.** Một bảng hỏng làm mọi bảng trong cùng nội dung mất vùng cuộn.

### 3.3 Selector theo thẻ, gói trong `:where()`
HTML của merchant không có class, nên bắt buộc chọn theo thẻ. `:where()` giữ độ đặc hiệu bằng một class (`.sn-rich-text`), nên nơi khác vẫn ghi đè được. Đây là chỗ lệch có chủ đích với quy tắc "không chọn theo thẻ" (`CLAUDE.md` §5.1).

## 4. CSS: tầng 3 (snippet sở hữu)
| Luật | Vì sao (chú thích trong file) |
|---|---|
| `.sn-rich-text` cỡ `--stf-fs-md`, `overflow-wrap: anywhere` | cùng cỡ nhỏ với nội dung accordion; từ dài không tràn |
| `:where(* + *)` cách `--stf-space-12` | `base.css` bỏ mọi margin; chỉ phần tử khối nhận margin |
| `h1, h2` cỡ `--stf-fs-lg`; `h3`–`h6` dùng font body | heading merchant gõ không được to hơn tiêu đề block |
| `.sn-rich-text--large` (truyền qua `class`): cỡ và dòng `inherit` từ `body`, h1, h2 `--stf-fs-xl` | trang nội dung cần chữ 14/16px; mô tả sản phẩm giữ cỡ nhỏ. Chữ theo setting giãn dòng Body |
| `iframe` `aspect-ratio: 16 / 9`, `width: 100%` | có chỗ sẵn (không CLS); thắng `width`/`height` của mã nhúng |
| `.sn-rich-text__table` `overflow-x: auto` | bảng cuộn trong vùng riêng |
| `th, td` `min-width`, `overflow-wrap: normal` | nếu không, gốc bẻ chữ ở đâu cũng được, cột bị ép thay vì cuộn |

Link giữ gạch chân mặc định của trình duyệt (nhận ra được không chỉ bằng màu). Ảnh và video co theo khung nhờ `base.css`, snippet không lặp lại.

Kích thước: kế hoạch đo CSS mới của snippet này và block mô tả cộng lại là 2388 B minified, lead nhận trần 2,4 KB. Số riêng từng file: chưa đo.

## 5. Khả năng truy cập
- Vùng bảng có tên và Tab tới được để cuộn bằng phím. **Mọi bảng đều là một điểm dừng Tab**, kể cả bảng không cần cuộn.
- Iframe không có `title` được đặt tên chung "Embedded content 1", "… 2". Tên này không nói nội dung; merchant nên tự ghi `title`.
- `alt` của ảnh do merchant soạn; snippet không thêm.
- Kết quả theo kế hoạch: axe 0 vi phạm ở 375 và 1440 (AC A1, A2; Chromium). NVDA/VoiceOver: CHỜ NGƯỜI.

## 6. Giới hạn đã chấp nhận (lead, 2026-12-23; ghi `docs/refactor-backlog.md`)
| Trường hợp | Chuyện gì xảy ra |
|---|---|
| Thẻ viết HOA (`<IMG>`, `<IFRAME>`, `<TABLE>`) | không được thêm `lazy`, `title` hay vùng cuộn |
| `title = "x"` (dấu cách quanh `=`) | không nhận ra, iframe bị thêm một `title` thứ hai đứng trước |
| Chữ `loading=` trong đoạn văn ngay sau `<img>` | ảnh không được thêm `lazy` (code xét cả đoạn chữ đến `<` kế tiếp) |
| HTML bảng hỏng, ví dụ `</table >` | không bọc bảng nào |
| `<table` trong thuộc tính KHÔNG nháy, trong chú thích giả (`<!x …>`, `<?x …>`) hoặc trong thẻ đóng (`</p <table …>`) | vẫn có thể thành thẻ thật; chỉ người viết được HTML thô mới tạo ra được (lead nhận 2026-12-23, FIX-39) |

Nội dung vẫn hiện đủ ở mọi trường hợp trên. Ảnh thiếu `width`/`height` trong nội dung của merchant có thể gây layout shift; kế hoạch không tính phần này.

## 7. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error. `node tools/qa/naming.cjs check rich-text` → `FAIL=0`. `node tools/qa/stylesheet-comments.cjs` → 0.
2. `/?view=qa-rich-text`: các ca rỗng (`''`, `<p> </p>`, chỉ `&nbsp;`) in **0** phần tử `.sn-rich-text`; ca chỉ có một ảnh in 1 phần tử.
3. Xem nguồn trang: mỗi `<img>` và `<iframe>` viết thường có đúng 1 `loading`; mỗi iframe có đúng 1 `title`.
4. Ca bảng hỏng: số `<div` bằng số `</div>`, không có `sn-rich-text__table` trong nội dung đó.
5. Rộng 320px: `scrollWidth` của trang ≤ 320; bảng 6 cột cuộn trong vùng riêng, vòng focus không bị cắt.
6. axe 0 vi phạm trong `.sn-rich-text` ở 375 và 1440, gồm một scheme nền tối.
7. Từ `tools/` (cần theme dev, `STORE_PASSWORD` và fixture gitignored `qa-sec-rich-text`): `node qa/security-rich-text.cjs` thoát 0 (lead đo 2026-12-23 sau FIX-39, 8 mẫu).

Cập nhật tài liệu này khi: thêm nơi gọi, thêm tham số, đổi cách xử lý thẻ, hoặc `_product-accordion` / `size-chart` chuyển sang dùng snippet này.

## Câu hỏi mở
- Đã trả lời (2026-12-23): `role="group"` vì `region` là landmark, nhiều bảng hoặc nhiều `rich-text` trên một trang sẽ trùng tên landmark (axe `landmark-unique`); `group` vẫn đặt được tên cho vùng cuộn.
