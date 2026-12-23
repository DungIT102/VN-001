# safe-rich-text.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/safe-rich-text.liquid`
Liên quan: [security-audit.md](security-audit.md) (SEC-05) · [impact-map.md](impact-map.md) · [header-text-liquid.md](header-text-liquid.md) · [site-footer-liquid.md](site-footer-liquid.md) · [_product-accordion-liquid.md](_product-accordion-liquid.md)

Snippet lọc giá trị của setting `richtext` và `inline_richtext` (ô chữ có định dạng) ngay lúc in ra HTML. Thẻ định dạng thường và hai comment đánh dấu setting của theme editor được giữ; mọi dấu `<` khác in thành `&lt;`, nên hiện thành chữ. Viết tay, Liquid thuần, 0 CSS, 0 JS. Trách nhiệm duy nhất: biến một chuỗi thành HTML an toàn trong **nội dung phần tử**.

## 0. Trước khi sửa tay
Nguồn sự thật: file thật. Quyết định đã chốt: `docs/plans/fix-rich-text-metafield.md`; luật khớp và mẫu thử: `docs/tasks/fix-rich-text-metafield.md` mục 3, 4. Không script nào sinh lại file này. **Bẫy:** nới danh sách cho phép là mở lại đường tấn công; sau mỗi lần sửa phải chạy lại mục 7.

## 1. Vì sao phải lọc
**Vấn đề (SEC-05).** Trong theme editor, người dùng nối ô richtext với metafield. Editor ghi `{{ closest.product.metafields.custom.model_info.value }}`. Dạng `.value` không được Shopify escape, nên `<img src=x onerror=…>` nằm trong metafield sẽ chạy script. Kẻ xấu cần ghi được metafield (nhân viên, app, file nhập hàng).

**Vì sao không chỉ `escape` metafield.** Khi tới Liquid, chữ merchant gõ và giá trị metafield đã nối thành một chuỗi. Liquid không tách được. Vì vậy phải lọc cả chuỗi.

**Được.** Một đường in cho cả storefront và theme editor. HTML hợp lệ giữ nguyên từng ký tự.
**Mất.**
- Chữ trong theme editor có thể cập nhật chậm hơn khi đang gõ, vì setting không còn được in thẳng. Đây là theo tài liệu Shopify, **CHƯA thử thật**.
- Link có `target` khác `_blank`/`_self`, hoặc thẻ có hơn 4 thuộc tính, hiện thành chữ.
- HTML hỏng trong metafield có thể làm thẻ đóng của đoạn bao quanh hiện thành chữ. Ví dụ `<p>{{ metafield }}</p>` mà metafield mở `<strong>` không đóng: `</p>` không khớp thẻ đang mở, nên trang hiện chữ `x</p>`. Lỗi này được chấp nhận (P2), chỉ gặp với HTML lỗi.
- Metafield nhiều dòng: ký tự xuống dòng được giữ, trình duyệt hiện như dấu cách (giống trước khi lọc). Đổi thành `<br>` đã bị loại vì HTML hợp lệ sẽ không còn giống từng ký tự.
- Thêm một chút xử lý ở máy chủ (mục 8).

**Cách khác đã cân nhắc.**
| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| Lọc theo danh sách cho phép, cả trong editor (chọn, người dùng "Chốt A", "Ok. Làm theo đề xuất A") | đóng lỗ hổng ở mọi nơi | xem "Mất" ở trên | có |
| In thô khi `request.design_mode` | giữ xem trước tức thời | script trong metafield chạy trong phiên của người quản trị | không |
| Giữ nguyên, chỉ ghi cảnh báo | 0 code | lỗ hổng còn đó | không |
| Đếm thẻ mở bằng thẻ đóng | ít code hơn ngăn xếp | `</div><div>` vẫn lọt và đóng khung của trang | không |

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `content` | string | có | — | giá trị của setting richtext hoặc inline_richtext |
| `inline` | boolean | không | tắt | `true` khi giá trị nằm trong tiêu đề hay `<p>`: thẻ khối không được giữ |

**Đầu ra:** chuỗi HTML, không bọc thẻ nào. Chuỗi không có `<` được in nguyên ngay, không chạy vòng lặp.

```liquid
<h2>{% render 'safe-rich-text', content: section.settings.heading, inline: true %}</h2>
<div>{% render 'safe-rich-text', content: section.settings.text %}</div>
```

**Cách dùng đúng**
- Chỉ in vào **nội dung phần tử**. Không in vào thuộc tính, `<script>`, `<style>`. Cần thuộc tính thì dùng `strip_html` và `escape` (xem nhãn `nav` ở [site-footer-liquid.md](site-footer-liquid.md)).
- Nằm trong `<h1>`–`<h6>` hay `<p>`: truyền `inline: true`. Quên thì `<p>`, `<ul>` từ metafield đóng khung `<p>` bên ngoài.
- Viết `<p>{% render … %}</p>` liền nhau, khoảng trắng thêm vào sẽ đổi HTML.
- Không dùng cho `product.description` và `page.content`: ở đó merchant được viết HTML.
- Cần truyền tiếp cho snippet khác thì `capture` kết quả trước (như `_product-videos` truyền vào `scroll-row`).

## 3. Thẻ và thuộc tính được giữ
Số dòng là của `snippets/safe-rich-text.liquid` hiện tại, chỉ để đối chiếu.

| Thẻ | `inline: true` | Thuộc tính được giữ | Dòng |
|---|---|---|---|
| `strong` `b` `em` `i` `u` | giữ | không | 18 |
| `span` | giữ | `class` `style` | 18, 24, 28 |
| `a` | giữ | `href` `target` `title` `rel` | 18, 24, 25 |
| `time` | giữ | `class` `datetime` | 18, 24, 26 |
| `br`, `br/`, `br /` | giữ | không | 23 |
| Comment `BEGIN setting`, `END setting` | giữ | — | 58–62, 68–71 |
| `p` | không | không | 20 |
| `ul` `ol` `li` `div` | không | `class` | 20, 24, 27 |
| `h1`–`h6` | không | không | 20 |

| Giá trị | Điều kiện | Dòng |
|---|---|---|
| `class` | bắt đầu bằng `metafield-`, một từ, không có `&` | 120–129 |
| `style` (chỉ `span`) | đúng từng ký tự `text-decoration:underline` | 130–134 |
| `href` | rỗng, hoặc (sau `downcase`) bắt đầu bằng `/` `#` `?` `tel:` `http://` `mailto:` `https://` | 135–144 |
| `target` | rỗng, `_blank` hoặc `_self` (tên đích khác giữ `window.opener`) | 145–149 |
| `rel` | sau khi bỏ `noopener` không còn `opener`, không có `&` | 150–155 |
| `title`, `datetime` | không xét giá trị | 119–156 (không có nhánh `when`) |
| Số thuộc tính | tối đa 4 | 89–93 |

Thêm hai luật:
- `li` chỉ giữ khi thẻ đang mở gần nhất là `ul` hoặc `ol` (dòng 159–162). `<li>` trần sẽ đóng `<li>` của theme.
- Thẻ mở còn lại được đóng ở cuối chuỗi (dòng 175–181), để link hay chữ đậm không lan ra trang.

Tên thẻ và thuộc tính phải khớp **khít**: chữ thường, nháy kép. Viết hoa, nháy đơn, thiếu dấu cách đều thành chữ. Comment `<!--` cũng thành chữ, trừ hai comment đánh dấu setting ở dưới.

### Mẫu editor sinh ra (thử thật 2026-12-23)
| Thao tác | HTML lưu lại |
|---|---|
| Gạch chân (Ctrl+U) | `<span style="text-decoration:underline">`, không phải `<u>` |
| Trộn nhiều kiểu | `span` gạch chân bọc ngoài `<em><strong>` |
| Xuống dòng (Shift+Enter) | `<br/>` |
| Link | `<a href title>`; link mở tab mới thêm `target="_blank"` |

Vì vậy `span` nhận đúng một giá trị `style`. **Bẫy:** mọi `style` khác, kể cả thêm dấu cách hay dấu `;`, làm thẻ thành chữ.

### Hai comment của theme editor
**Vấn đề.** Theme editor bọc giá trị setting bằng `<!-- BEGIN setting: <id> -->` … `<!-- END setting: <id> -->`. Storefront không có. Nếu lọc như mọi dấu `<` khác, hai dòng này hiện thành chữ trong editor.

**Giải pháp.** Giữ đúng hai dạng này (dòng 58–62 và 68–71): bắt đầu bằng `!-- BEGIN setting: ` hoặc `!-- END setting: `, kết thúc bằng ` --`.

**Vì sao an toàn.** Phần "thẻ" dừng ở dấu `>` đầu tiên và phải kết thúc bằng ` --`. Vậy thứ khớp luôn là một comment trọn vẹn, trơ, không chứa markup. Comment cùng dạng đến từ metafield cũng được giữ, và cũng trơ.

## 4. Cách làm
1. Không có `<`: in nguyên.
2. Nối ký tự lính canh `~` vào cuối rồi `split: '<'`. Lý do: `split` bỏ phần tử rỗng ở cuối, thiếu lính canh thì `abc <<` mất chữ.
3. Mỗi đoạn: phần trước dấu `>` đầu tiên là "thẻ". Khớp thẻ đóng đúng tên đang mở, `br`, thẻ không thuộc tính, thẻ có thuộc tính, hoặc comment đánh dấu setting thì in `<`; không thì in `&lt;`. Phần còn lại in nguyên.
4. `open_tags` là ngăn xếp (chuỗi tên nối bằng dấu phẩy) giữ đầu ra luôn cân.

Ví dụ: `<p onclick="S">x</p>` ra `&lt;p onclick="S">x&lt;/p>` (`p` không được có thuộc tính; `</p>` không có thẻ mở nào). `<strong><a href="https://example.invalid/">x` ra thêm `</a></strong>`.

## 5. Nơi gọi (Grep 2026-12-23)
8 file, 18 chỗ; bảng ảnh hưởng ở [impact-map.md](impact-map.md).

| File | Chỗ in | `inline` |
|---|---|---|
| `sections/countdown-timer.liquid` | `heading` | có |
| `sections/newsletter-popup.liquid` | `text`, `secondary_text` | không |
| `sections/search-drawer.liquid` | hai tiêu đề | có |
| `sections/site-footer.liquid` | 4 chỗ tiêu đề: `heading` (hai block), menu `title` (hai nhánh) | có |
| | 3 chỗ: `text`, `secondary_text`, `content` | không |
| `sections/trust-icons.liquid` | `heading`, `content` | có |
| `blocks/header-text.liquid` | `heading` / `description` | có / không |
| `blocks/_product-accordion.liquid` | `content` | không |
| `blocks/_product-videos.liquid` | `heading` (`capture` rồi truyền vào `scroll-row`) | có |

Một setting richtext mới in thẳng `{{ x }}` không báo lỗi, chỉ mở lại lỗ hổng.

## 6. Khả năng truy cập
Không tạo markup riêng. Tên truy cập của popup, `nav` footer và nút cuộn video không đi qua snippet, giữ như cũ.

## 7. Tự kiểm tra / Checklist khi sửa file này
Chạy từ `tools/`, theme dev đang chạy ở cổng 9239. `STORE_PASSWORD` đặt bằng biến môi trường.
1. `QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<env> QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 200 node qa/security-safe-rich-text.cjs matrix`: L 17/17, A 35/35, B1–B20 đạt; `window.__sec` rỗng, `[data-sec]` = 0; đối chứng `NEG` ra false. Mã thoát 0. Fixture: `sections/qa-safe-rich-text.liquid`, `templates/index.qa-safe-rich-text.json` (gitignored).
2. Cùng script, `places <out.json>` TRƯỚC khi sửa và sau khi sửa, rồi `diff <a> <b>`: 0 khác biệt.
3. Khi đổi luật thuộc tính, thử metafield thật: `node qa/security-metafield.mjs create --store <store dev>`, rồi `check` (đặt `QA_BASE`, `STORE_PASSWORD`, `QA_NO_POPUP=1`), LUÔN kết thúc bằng `delete --store <store dev>`. Lệnh này ghi vào store: **xin phép người dùng trước**. Kết quả: không script nào chạy.
4. `shopify theme check --path .`: 0 error.

## 8. Số đo (FIX-40, 2026-12-23)
| Phép đo | Kết quả | Điều kiện |
|---|---|---|
| Mẫu hợp lệ | 17/17 giữ đúng | `matrix`, Chromium 1280×900 |
| Mẫu tấn công | 35/35 bị chặn | như trên |
| Mẫu thêm của security-engineer | 20, lọt 0 | như trên |
| Metafield thật, dạng `closest.product…value` | script không chạy; đối chứng in thô cùng giá trị thì chạy; metafield đã xóa | trang sản phẩm thử |
| HTML trước/sau | 171 phần tử, khác 0 | `places` và `diff`; phủ 16/18 chỗ |
| Nội dung người dùng lưu trong editor | in ra nguyên văn | trang sản phẩm |
| Thời gian máy chủ của snippet | trung vị 0,81 ms | trang sản phẩm, 5 lượt profile; `totalMs` dao động 124 ms nên ngưỡng yếu |

**Chưa kiểm:**
- Firefox, WebKit.
- Metafield `rich_text_field` thật và metafield nhiều dòng thật.
- Link có gạch chân bằng nội dung thật (mới thử mẫu tự viết).
- Người dùng xác nhận lần cuối trong theme editor sau khi sửa.
- Chữ trong editor cập nhật nhanh hay chậm khi đang gõ.
- HTML của hai tiêu đề `search-drawer` (cấu hình store hiện tại không render; mới đọc code).

Cập nhật tài liệu này khi: đổi danh sách thẻ/thuộc tính, đổi tham số, thêm hoặc bớt nơi gọi, hoặc Shopify đổi HTML mà editor/metafield sinh ra.

## Câu hỏi mở
- Người dùng: mở lại theme editor để xác nhận lần cuối (không còn chữ `BEGIN setting`, gạch chân hiện đúng), và thử một link có gạch chân (AC-T02-N2).
