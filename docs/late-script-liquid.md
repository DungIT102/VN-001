# late-script.liquid: lý do, giải pháp, ưu nhược điểm

File: `snippets/late-script.liquid`
Liên quan: [late-scripts-js.md](late-scripts-js.md) · [theme-liquid.md](theme-liquid.md) · [impact-map.md](impact-map.md)

Snippet in một thẻ `<script>`. Tùy trang và vị trí section, nó in thẻ gốc hoặc thẻ "hoãn" mà `assets/late-scripts.js` sẽ chạy sau. Viết tay. Trách nhiệm duy nhất: quyết định thẻ nào được hoãn.

## 0. Trước khi sửa tay
- **Điều kiện hoãn ở đây phải nằm trong điều kiện nhúng ở `layout/theme.liquid`** (trang `index`, không editor). Nếu rộng hơn, thẻ `text/late` in ra mà không ai chạy, JS của section chết im lặng.
- Hợp đồng thẻ hoãn: `<script type="text/late" data-late="module|classic" src="…"></script>`. `src` phải giữ, vì `cart-drawer-empty.js` đọc `script[src]` (kế hoạch task 5.1).

## 1. Tham số
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `tag` | string | có | | Cả thẻ script như bạn sẽ in: `src="…"` cùng `type="module"` hoặc `defer` |
| `keep` | string | không | rỗng | Có bất kỳ giá trị khác rỗng thì in thẻ gốc (cần script ngay) |

## 2. Khi nào hoãn
Hoãn khi **đủ cả**:
1. `template.name == 'index'`;
2. `section.index != nil` (Section Rendering API cho `nil`);
3. `section.location != 'template'` (mọi section group) **hoặc** `section.index > 2` (section thứ ba trở đi của template);
4. không `request.design_mode`, và `keep` rỗng.

Còn lại: in `tag` đúng từng ký tự.

**Vì sao chừa hai section đầu.** Chúng ở màn đầu nên khách dùng ngay (quy tắc trong task 5.1; lý do chọn đúng số 2 chưa được ghi).

**Cách hoãn.** Loại `text/late` trình duyệt không biết nên không tải, không chạy. `data-late="module"` nếu `tag` chứa `type="module"`, còn lại `classic` (thay cho `defer`).

**Bẫy.**
- `src` được cắt bằng `split: 'src="'`: `tag` phải dùng nháy kép.
- Khi hoãn, **mọi thuộc tính khác của `tag` bị bỏ**; chỉ còn `type`, `data-late`, `src`.

**Ưu.** Nơi gọi chỉ thêm một dòng; trang khác và editor không đổi. **Nhược.** Nơi gọi phải `capture` cả thẻ. Snippet có `theme-check-disable ParserBlockingScript` cho thẻ hoãn.

## 3. Ví dụ gọi
```liquid
{% capture late_tag %}<script src="{{ 'scroll-row.js' | asset_url }}" type="module"></script>{% endcapture %}{% render 'late-script', tag: late_tag %}
```

## 4. Nơi gọi (Grep 2026-12-29)
11 file JS, 9 file Liquid, 12 lời gọi (`product-card.js` được gọi ở hai nơi). Số dòng ghi để tra nhanh, sẽ cũ khi file đổi.

| File gọi:dòng | File JS được bọc | Loại | `keep` |
|---|---|---|---|
| `sections/collection-tabs.liquid:168` | `collection-tabs.js` | module | |
| `snippets/scroll-row.liquid:43` | `scroll-row.js` | module | |
| `sections/outfits.liquid:111` | `section-tabs.js` | module | |
| `sections/outfits.liquid:114` | `product-card.js` | classic | |
| `sections/outfits.liquid:115` | `product-set.js` | module | |
| `sections/outfits.liquid:116` | `outfit-set.js` | module | |
| `snippets/product-card.liquid:583` | `product-card.js` | classic | |
| `sections/shoppable-gallery.liquid:120` | `shoppable-gallery.js` | module | |
| `sections/video.liquid:175` | `video-player.js` | classic | |
| `snippets/localization-form.liquid:208` | `localization-search.js` | module | |
| `sections/site-footer.liquid:158` | `footer-accordion.js` | classic | |
| `sections/newsletter-popup.liquid:99` | `newsletter-popup.js` | classic | `popup_posted` (vừa gửi form thì hộp phải mở ngay) |

`sections/press-quotes.liquid` in thẻ `section-tabs.js` trực tiếp, không qua snippet này.

## 5. Tự kiểm tra
1. `/`: các file ở bảng trên, thuộc section thứ ba trở đi hoặc group, chỉ có thẻ `text/late`; section 1 và 2 có thẻ gốc.
2. `/collections/all`, trang sản phẩm, `/cart`, `/search`, theme editor, `/?section_id=cart-drawer-empty`: 0 `text/late`.
3. Gửi form pop-up newsletter ở `/`: `newsletter-popup.js` là thẻ gốc, hộp mở.
4. `theme check --path .`: 0 error.

Cập nhật tài liệu này khi: đổi điều kiện hoãn, đổi tham số, hoặc thêm hay bớt nơi gọi.
