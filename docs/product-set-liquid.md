# product-set.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-set.liquid`
Liên quan: [product-set-js.md](product-set-js.md) · [outfits-liquid.md](outfits-liquid.md) · [_outfit-liquid.md](_outfit-liquid.md) · [product-card-js.md](product-card-js.md) · [sticky-buy-liquid.md](sticky-buy-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [unit-price-liquid.md](unit-price-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md` · task `docs/tasks/home-h3.md`

Snippet in một danh sách mua: mỗi sản phẩm một dòng (ảnh nhỏ, tên có link, giá, ô chọn biến thể) và một nút thêm tất cả. Nó là một form HTML thường gửi tới giỏ, nên mua được cả khi không có JS. Viết tay. Snippet sở hữu luôn CSS của mình (tầng 3 trong `CLAUDE.md` §3).

**Trách nhiệm duy nhất:** markup và kiểu của danh sách mua. Hành vi nằm ở [product-set-js.md](product-set-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- File dùng chung: xem [impact-map.md](impact-map.md), mục PRD-25.
- **Nơi gọi phải làm thêm ba việc.** Snippet không tự làm được, và thiếu thì không có lỗi nào hiện ra:
  1. In thẻ script của `product-card.js` (`defer`) và `product-set.js` (`type="module"`), mỗi section một lần.
  2. In một `p[role="status"][data-product-set-notice]` ở chỗ luôn nhìn thấy, để nhận kết quả khi danh sách đang ẩn.
  3. Nếu đặt trong khung co theo nội dung (ví dụ hộp thoại), khung phải có bề rộng xác định, vì mỗi dòng là một `container-type: inline-size`.

## 1. Tham số và đầu ra
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `products` | object | có | — | Danh sách sản phẩm, ví dụ setting `product_list` |
| `id_prefix` | string | có | — | Phải duy nhất trên trang; dùng cho `id` của form và của ô chọn |
| `set_name` | string | không | rỗng | Tên bộ, in vào `data-set-name`; snippet tự `escape` |

```liquid
{% render 'product-set', products: block.settings.products, id_prefix: prefix, set_name: 'Weekend' %}
```

Đầu ra: một form có `id="ProductSetForm-<id_prefix>"`. Danh sách không có sản phẩm nào hiển thị được thì snippet in ra **rỗng**. Sản phẩm nháp hoặc bị ẩn vẫn nằm trong danh sách dưới dạng phần tử trống; snippet nhận ra nhờ `handle == blank` và bỏ qua.

| Nơi gọi | Truyền `set_name` |
|---|---|
| `blocks/_outfit.liquid` | có |
| `blocks/_gallery-image.liquid`, trong `overlay-dialog` ([_gallery-image-liquid.md](_gallery-image-liquid.md)) | không |

## 2. Mỗi dòng thuộc loại nào
| Loại | Điều kiện | Dòng hiện gì | Vào giỏ |
|---|---|---|---|
| Hết hàng | `available == false` | Chữ "Sold out" | Không |
| Chỉ có link | `variants_count > 50` hoặc `requires_selling_plan` | Link "Choose options" tới trang sản phẩm | Không |
| Gửi được, nhiều biến thể | còn lại | Ô chọn, nút "Add" | Có |
| Gửi được, một biến thể | `has_only_default_variant` | Input ẩn, nút "Add" | Có |

Chỉ số `n` trong `items[n][id]` chỉ đếm dòng gửi được, liên tục từ 0. Ví dụ [hết hàng, A, B] cho ra `items[0]` = A và `items[1]` = B.

| Tình huống | Chữ trên nút chính |
|---|---|
| Từ 2 món gửi được, không món nào bị bỏ | "Add all to cart" |
| Từ 2 món gửi được, có món hết hàng hoặc chỉ có link | "Add {n} items to cart" |
| Đúng 1 món gửi được | "Add to cart"; nút "Add" riêng của dòng bị bỏ vì trùng việc |
| Mọi món hết hàng | "Sold out", nút `disabled` |
| Không món nào gửi được nhưng còn món dạng link | Không in nút |

Khi có món gửi được và có món hết hàng, câu "Sold out, so not added: …" nêu tên các món hết hàng.

## 3. Quyết định

### 3.1 Mỗi món một ô chọn, một nút thêm tất cả
- **Vấn đề:** khách muốn mua cả bộ nhưng mỗi món một cỡ.
- **Giải pháp:** dùng `<select>` gốc của trình duyệt, tên gồm tên sản phẩm và tên tùy chọn.

| Cách | Được | Mất |
|---|---|---|
| **A. `<select>` từng món (chọn)** | Khách biết chính xác mình mua cỡ nào; chạy khi JS hỏng; bàn phím, trình đọc màn hình và điện thoại dùng ô chọn gốc | Kém đẹp hơn nút màu, nút cỡ; sản phẩm có cả màu và cỡ thì danh sách dài |
| B. Thẻ sản phẩm, thêm từng món | Dùng lại `product-card` | Không có "thêm cả bộ", là điểm chính của section |
| C. Tự lấy biến thể còn hàng đầu tiên | Một chạm | Khách nhận sai cỡ, phải đổi trả |

Danh sách quá 50 biến thể thì chuyển thành link, để ô chọn không quá dài.

### 3.2 Dùng `{% form 'product' %}` rồi gỡ ô `product-id`
- **Vấn đề:** Shopify không có loại form cho nhiều sản phẩm. Bản tự viết `<form action>` từng bị từ chối khi tải lên (2026-12-24).
- **Giải pháp:** dùng `{% form 'product' %}` với món gửi được đầu tiên, rồi `remove_first` ô ẩn `product-id`. Ô đó chỉ mang một món, app đọc nó sẽ tưởng khách mua một món.
- **Ưu điểm:** đúng thẻ Shopify hướng dẫn, tải lên được. Lead đã gửi thử `items[0]`, `items[1]` tới `/cart/add`: giỏ đủ hai món, có hay không có `product-id`.
- **Nhược điểm:** đoạn gỡ khớp **nguyên văn** cách Shopify in ô này. Shopify đổi cách in thì ô xuất hiện lại; mua hàng không hỏng. App muốn biết đủ món phải đọc `items[n]` hoặc giỏ. Không dùng được nút Mua ngay, vì nó chỉ mua một sản phẩm.
- **Cách khác:** giữ `<form action="{{ routes.cart_add_url }}">`. Đã chốt lúc đầu, bỏ trong cùng ngày vì lý do tải lên.

### 3.3 In sẵn cả phần giá đang ẩn
- **Vấn đề:** đổi cỡ có thể làm xuất hiện giá giảm hoặc đơn giá mà cỡ ban đầu không có.
- **Giải pháp:** nếu **một** biến thể bất kỳ cần giá cũ hoặc đơn giá thì khung của phần đó được in sẵn kèm `hidden`. Mỗi `option` mang giá đã định dạng. JS chỉ chép chữ vào và bật tắt `hidden`.
- **Ưu điểm:** JS không phải định dạng tiền hay dựng markup.
- **Nhược điểm:** không dùng lại được snippet `product-price` và `unit-price`, vì chúng không in phần đang ẩn. Vòng lặp dòng cũng phải nằm chung một file, vì `render` không trả giá trị về.
- Không có JS thì dòng giá đứng yên. Vì vậy khi giá thay đổi theo biến thể (`price_varies`), chữ trong `option` kèm luôn giá.
- **Bẫy:** khóa `product_set.option_with_price_html` có đuôi `_html` nên filter `t` **không** tự escape. Tên biến thể phải `escape` trước khi truyền vào. Bỏ đuôi `_html` thì ký hiệu tiền dạng `&euro;` hiện thành chữ thô.

### 3.4 Câu báo bám đáy màn hình
- **Vấn đề:** nút "Add" của dòng trên có thể cách cuối form rất xa. Trước khi sửa, 5/9 nút ở 375 và 2/9 nút ở 1440 không thấy câu báo, xa nhất 888 px.
- **Giải pháp:** `.sn-product-set__status` là `position: sticky` ở đáy khi có lỗi hoặc thành công, nền đặc. Trên trang sản phẩm nó nằm ngay trên thanh mua nhờ `--stf-sticky-buy-space`.
- **Ưu điểm:** không thêm markup hay JS. Sau khi sửa, câu báo thấy trọn ở 11/11 nút (Chromium 375 và 1440, 375 chữ 200 %, WebKit 375).
- **Nhược điểm:** che khoảng 50 đến 90 px đáy màn hình tới khi khách đổi ô chọn hoặc thêm lại. Nội dung dưới form dời (375: 86 px). Mọi thứ bấm được phải có `scroll-margin-block-end` để Tab tới không bị che (WCAG 2.4.11). Trên trang có thanh mua, câu báo nổi cao hơn đáy khoảng 81 px cả khi thanh đang ẩn.
- **Cách khác:** một vùng báo mỗi dòng: loại vì nhiều vùng live và đẩy bố cục. Nút chỉnh riêng đặt từ `sticky-buy.liquid`: loại vì sửa thêm một file dùng chung.
- **Trong hộp thoại thì không chừa chỗ cho thanh mua.** Khoảng cách tới đáy nằm trong biến nội bộ `--stf-local-sn-product-set-bottom`. Câu báo (`inset-block-end`) và `scroll-margin-block-end` của các ô bấm được cùng đọc nó:

| Nơi đặt | Giá trị | Vì sao |
|---|---|---|
| `.sn-product-set` | `var(--stf-sticky-buy-space, env(safe-area-inset-bottom))` | Trang có thanh mua: nằm trên thanh. Trang khác: chỉ chừa vùng an toàn của máy |
| `dialog .sn-product-set` | `env(safe-area-inset-bottom)` | Thanh mua nằm **dưới** hộp thoại đang mở, chừa chỗ cho nó là thừa khoảng 161 px ở chữ 200 % |

  Selector dùng thẻ `dialog`, không dùng class, vì lý do là lớp trên cùng (top layer) của trình duyệt, đúng với mọi hộp thoại. Lead chốt giữ 16 px đệm của `overlay-dialog` bên dưới câu báo.
- **Bẫy:** phần tử cha có `overflow: hidden` thì `sticky` ngừng hoạt động.
- Câu "Adding" chỉ dành cho trình đọc màn hình, được thu còn 1×1 px. Không dùng `display: none`, vì vùng live phải còn trong cây trợ năng.

### 3.5 Ngưỡng 19em và 26em của `@container`
| Bề rộng phần nội dung của dòng | Bố cục |
|---|---|
| Từ 26em | Nút "Add" nằm cạnh ô chọn |
| Trên 19em đến dưới 26em | Ô chọn cạnh ảnh, nút "Add" xuống hàng riêng |
| Tới 19em (trình duyệt có `:has`) | Ô chọn chiếm cả hàng, nằm dưới ảnh |

- iOS vẽ chữ trong ô chọn ở 16 px. Đo trên WebKit: ngưỡng 17em làm tên cỡ dài bị cắt ở 375 và 390; ở 19em thì 360, 375, 390 và 768 đều hiện đủ. **Mất:** danh sách dài hơn ở điện thoại và ở 768.
- Hai luật trong khối 19em phụ thuộc nhau, nên cùng nằm trong `@supports selector(:has(*))`. Trình duyệt có `@container` mà không có `:has` (Firefox 110–120) sẽ bị ô chọn đè lên ảnh nếu bỏ lớp bọc này.

## 4. CSS
| Tầng | Nội dung |
|---|---|
| 3 (`{% stylesheet %}`) | Toàn bộ luật `.sn-product-set…` |
| 5 (`{% style %}`) | Không có |

**Nút chỉnh công khai của snippet này:** không có. Biến của file khác mà nó đụng tới:

| Biến | Chủ | Ở đây làm gì |
|---|---|---|
| `--stf-sn-button-min-height` (mặc định `0px`) | `snippets/button.liquid` | Đặt `var(--stf-size-44)` cho nút "Add" và nút thêm cả bộ: cao ít nhất 44 px. Cùng luật đó thu `padding-inline` còn `var(--stf-space-8)`. Nhãn xuống dòng là việc của gốc `.button` từ FIX-64 |
| `--stf-sticky-buy-space` | `snippets/sticky-buy.liquid`, khai ở `:root` | Chỉ đọc. Đây là ngoại lệ của `CLAUDE.md` §5.1; backlog ghi chuyển thành biến toàn cục ở đợt refactor |

**Bẫy khác:** giá là chuỗi không có dấu cách nên phải xuống dòng được (FIX-48). Hai nút cần selector hai class để thắng `.button` bất kể thứ tự trong bundle.

## 5. Khả năng truy cập
| Hạng mục | Kết quả | Điều kiện |
|---|---|---|
| axe | 0 vi phạm | 375 và 1440; lúc nghỉ, đang gửi, lỗi, thành công |
| Vùng chạm của ô chọn và nút | ≥ 44 px | đo rect |
| Focus không bị câu báo che | 0 phần tử bị che khi Tab và Shift+Tab | task, vòng sửa 2 |
| Link, nút trên ảnh của `shoppable-gallery` không bị câu báo của section che trọn | Tệ nhất còn thấy 33 % (Firefox 375, chữ 200 %), 56 % (Firefox 1440), 100 % (Chromium) | Lịch sử task 2026-12-25, gallery A1 vòng 2. Lead chấp nhận 33 %: WCAG 2.4.11 mức AA chỉ cấm che trọn |
| Chữ 200 % | 0 giá, 0 nhãn nút bị cắt | 375 và 320 |
| Ô chọn nhận ra được (1.4.11) | nền ô 3,07 (scheme-3); viền so với nền trong ô 3,82 (scheme-4) | lead chốt cách hiểu. Viền so với nền trang 1,25 và 2,99 là nợ token FR-MC-1 |
| NVDA, VoiceOver, iPhone | **CHƯA KIỂM** | |
| Câu báo trên thanh mua ở WebKit và Firefox | **CHƯA KIỂM** | Chromium 375 và 1440: 5/5 điểm thấy được |

**Hai câu báo, hai lề cuộn.** `scroll-margin` chừa khoảng trống khi trình duyệt cuộn tới phần tử đang nhận focus. Đừng nhầm hai luật này:

| Luật | Ở file | Chừa chỗ cho | Giá trị |
|---|---|---|---|
| `scroll-margin-block-end` | `snippets/product-set.liquid`, các ô bấm được trong danh sách | `.sn-product-set__status`, bám **đáy** màn hình | `calc(var(--stf-size-148) + var(--stf-local-sn-product-set-bottom))` |
| `scroll-margin-block-start` | `blocks/_gallery-image.liquid`, **không có trong snippet này** | `[data-product-set-notice]` do section in, bám phía **trên** | `calc(var(--stf-size-200) + var(--stf-space-32))` = 232 px = 14,5rem |

Vì sao tới 14,5rem: ở Firefox 375, chữ 200 %, câu lỗi 125 ký tự cao 422 px và che trọn link đang focus. Lead không giới hạn chiều cao câu báo, vì như vậy sẽ giấu nội dung lỗi (Lịch sử `docs/tasks/home-h3.md`, 2026-12-25). `product-set.liquid` không đặt lề cuộn cho phần tử nằm ngoài danh sách của nó, nên nơi gọi phải tự đặt.

Trước FIX-56, ở chữ 200 % và 375, thanh mua cao khoảng 230 px trong khi biến chỉ là 161 px nên che câu báo; FIX-56 (70ac0e1d) đã sửa chiều cao thanh ở `sticky-buy.liquid`. Ở chữ 200 %, ô chọn cắt tên dài; mở danh sách ra thì đủ chữ (P2, lead chấp nhận).

## 6. Hiệu năng
- Mọi ảnh nhỏ là `loading="lazy"`. `sizes` tính theo phần ảnh bị `cover` cắt: `tỉ lệ × 100`, ít nhất 80. Ví dụ ảnh 3:2 cho ra `150px`.
- CSS: 4.090 B minified (`tools/qa/css-size.cjs`, 2026-12-26, sau FIX-64), trần 4.200 B. Lead nâng trần từ 4.000 B khi thêm biến `--stf-local-sn-product-set-bottom`. **Còn 110 B:** thêm nhiều hơn thế là phải bớt chỗ khác hoặc hỏi lại lead.

## 7. Tự kiểm tra khi sửa file này
1. `shopify theme check --path .`: 0 error.
2. `node tools/qa/naming.cjs check snippets/product-set.liquid`: `FAIL=0`. Dòng `REVIEW` về chữ "add" là bình thường.
3. Bộ [món hết hàng, món có đơn giá, món ba tùy chọn]: HTML có đúng `items[0]` và `items[1]`, nút ghi "Add 2 items to cart".
4. Bộ chỉ có món hết hàng: nút `disabled`, chữ "Sold out". Bộ gồm món hết hàng và món quá 50 biến thể: không có nút, có link "Choose options".
5. HTML của form không có `name="product-id"`.
6. Tắt JS, chọn cỡ rồi gửi bộ 4 món: trang giỏ có đúng 4 biến thể, mỗi món 1.
7. Ở 375, bấm "Add" của dòng đầu: thấy trọn câu báo mà không cuộn.
8. Hai section có cùng sản phẩm trên một trang: 0 `id` trùng.
9. Trên trang có thanh mua: câu báo ngoài hộp thoại nằm trên thanh; trong hộp thoại nó không chừa khoảng của thanh, chỉ còn 16 px đệm của `overlay-dialog`.

Cập nhật tài liệu này khi: đổi tham số, móc `data-*`, ngưỡng 50 biến thể, ngưỡng `@container`, trần CSS, thêm nơi gọi, hoặc `--stf-sticky-buy-space` thành biến toàn cục.

## Câu hỏi mở
- Vì sao ngưỡng là đúng 50 biến thể? Nguồn chỉ nói danh sách dài, không nêu căn cứ của con số. Cần lead xác nhận.
- `products.product.sold_out` và `product_set.*` mới có tiếng Anh. Thêm ngôn ngữ khác thì cần dịch.
