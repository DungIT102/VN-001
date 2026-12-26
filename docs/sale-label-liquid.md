# sale-label.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/sale-label.liquid`
Liên quan: [product-badges-liquid.md](product-badges-liquid.md) · [product-card-liquid.md](product-card-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [en-default-json.md](en-default-json.md) · [settings-schema-json.md](settings-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-badges-more.md` · task `docs/tasks/product-badges-more.md`

Snippet in **chữ giảm giá** của một sản phẩm hoặc biến thể: "Sale", "-20%" hoặc "Save $5". Viết tay. Chỉ in chữ: không thẻ HTML, không CSS, không JS. Trách nhiệm duy nhất: đây là **nơi duy nhất trong theme tính phần giảm**; nhãn và giá, ở thẻ và ở trang sản phẩm, đều lấy chữ từ đây.

## 0. Trước khi sửa tay
- Nguồn sự thật: code của file, rồi kế hoạch và task `product-badges-more`. Không có generator.
- Snippet không đọc setting. Nơi gọi đọc setting rồi truyền vào `type`.
- Sửa một dòng ở đây là đổi cả bốn chỗ hiện (mục 2).

## 1. Tham số và đầu ra
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `item` | product hoặc variant | Không | — | So `compare_at_price` với `price` của nó. Trống: không in gì |
| `type` | string | Không | — | `percentage`, `amount`, `text` hoặc `off` |

| `type` | In ra | Khóa dịch |
|---|---|---|
| `percentage` | "-20%" | `product_card.badge_percent_off` |
| `amount` | "Save $5" (số tiền qua filter `money`) | `product_card.badge_amount_off` |
| `text` | "Sale" | `product_card.badge_sale` |
| `off`, trống, giá trị lạ | không in gì | — |

Không in gì khi `compare_at_price` không lớn hơn `price`, hoặc khi phần trăm làm tròn ra 0.

Công thức: phần trăm = chênh lệch × `100.0` ÷ giá gốc, rồi `round`. Phải viết `100.0`: Liquid chia hai số nguyên thì bỏ phần thập phân, `round` không còn gì để làm tròn. Ví dụ giá gốc 150.000, giá bán 120.000: 30.000 × 100.0 ÷ 150.000 = 20.

## 2. Nơi gọi (Grep `render 'sale-label'`, 2026-12-26)
| File | `item` | `type` | Hiện ở |
|---|---|---|---|
| `snippets/product-badges.liquid` | `item` của nó | `settings.badge_sale_type` | nhãn Sale, ở thẻ và ở trang sản phẩm |
| `snippets/product-card.liquid` | `product` | `settings.badge_sale_in_price` | cạnh giá trên thẻ |
| `snippets/product-price.liquid` | `price_variant` | `settings.badge_sale_in_price` | cạnh giá ở trang sản phẩm và quick view (khi `show_saving`) |

`render` chỉ in ra, không trả giá trị. Nơi gọi muốn biết "có chữ hay không" thì bọc bằng `capture` rồi so với `blank`:
```liquid
{%- capture saving_text -%}{%- render 'sale-label', item: product, type: settings.badge_sale_in_price -%}{%- endcapture -%}
{%- if saving_text != blank -%}
```

## 3. Quyết định: một snippet chỉ in chữ
- **Vấn đề.** Trước đây thẻ và trang sản phẩm có hai bản phép tính. Thêm "% giảm" cạnh giá mà viết riêng thì có thêm bản nữa.
- **Giải pháp.** Tách phép tính ra snippet này. Mỗi nơi tự vẽ khung của mình (nhãn hoặc chữ cạnh giá).
- **Ưu.** Một phép tính cho bốn chỗ; nhãn và giá không thể lệch công thức.
- **Nhược.** Thêm một file. Mỗi thẻ có tối đa 3 lần `render` (một `product-badges`, hai `sale-label`), tức 72 lần ở trang 24 thẻ. Chưa đo Lighthouse.

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **Mở rộng `product-badges` cho thẻ + `sale-label` (đã chọn)** | Một phép tính; `product-card.liquid` bớt nhánh `if/case` | Thêm 1 file, thêm 2–3 `render` mỗi thẻ | Có |
| Viết riêng ở thẻ | Ít file | Thêm bản sao logic; thẻ đang sát trần LiquidComplexity 120 | Loại |

**Đổi nhỏ so với trước.** Nhãn Sale kiểu phần trăm thôi in "-0%" khi mức giảm dưới 0,5 %.

## 4. Bẫy
- **Trên thẻ, `item` là `product`.** Shopify trả giá thấp nhất và giá gốc thấp nhất của các biến thể; hai số có thể thuộc hai biến thể khác nhau. "% giảm" khớp hai số đang hiện, không chắc khớp một biến thể cụ thể.
- **`type` lạ thì im lặng.** Thêm lựa chọn vào `badge_sale_type` hoặc `badge_sale_in_price` mà quên thêm `when` ở đây: chữ biến mất, không báo lỗi.
- Định dạng tiền của cửa hàng có HTML thì `amount` đưa cả thẻ HTML vào chữ (nợ có từ trước, `docs/refactor-backlog.md`).

## 5. Khả năng truy cập
Chữ "-20%" đứng riêng cạnh giá khó hiểu khi nghe. Nơi gọi tự thêm chữ ẩn "Discount" (`product_card.discount`) trước nó, chỉ với kiểu `percentage`; "Save $5" đã tự đủ nghĩa. Snippet này không in chữ ẩn.

## 6. Kết quả kiểm
Trang thật, Chromium, 2026-12-26: đổi `badge_sale_in_price` ra đúng "-20%", "Save …" và không có gì (AC-T01-N1 ĐẠT). Đổi biến thể ở trang sản phẩm và quick view: 4/4 bước đúng, Chromium và Firefox (AC-T01-N2 ĐẠT). Chưa kiểm: WebKit trang thật, NVDA/VoiceOver.

## 7. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. Grep `badge_percent_off` trong `snippets/ sections/ blocks/`: chỉ 1 nơi, là file này (không tính fixture `qa-*`).
3. `qa-unit-price` biến thể `500 ml` (gốc 150.000, bán 120.000): "-20%" cạnh giá. `1 L`: 0 chữ giảm giá.
4. `badge_sale_in_price` = `amount`: "Save 30.000₫"; `off`: không có gì cạnh giá.
5. Cùng sản phẩm ở thẻ, nhãn và giá: cùng một số.

Cập nhật tài liệu này khi: thêm kiểu chữ giảm giá, đổi công thức hoặc khóa dịch, thêm nơi gọi.
