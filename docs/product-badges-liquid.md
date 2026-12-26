# product-badges.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-badges.liquid`
Liên quan: [_product-badges-liquid.md](_product-badges-liquid.md) (khối gọi snippet này) · [product-card-liquid.md](product-card-liquid.md) · [css-variables-liquid.md](css-variables-liquid.md) · [settings-schema-json.md](settings-schema-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md)

Snippet in nhãn "Sold out" và nhãn giảm giá của **một biến thể** ở trang sản phẩm (PRD-19b). Viết tay, tầng 3 (snippet sở hữu markup và CSS). Trách nhiệm duy nhất: quyết định biến thể có nhãn nào và vẽ nhãn đó.

## 0. Trước khi sửa tay
- Nguồn sự thật: code của file, rồi `docs/plans/product-page-plus.md` §0 và `docs/tasks/product-page-plus-b.md`. Không có generator.
- Luật nhãn có **bản thứ hai** ở `snippets/product-card.liquid`. Đổi một bên mà quên bên kia thì thẻ và trang sản phẩm nói khác nhau (mục 4).

## 1. Tham số, đầu ra, nơi gọi
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `variant` | variant | Không | — | Biến thể được mô tả. Không truyền: không in gì |

Đầu ra: `<p class="product-badges">` chứa một hoặc hai `<span class="product-badges__badge …">`. Không nhãn nào thì không in cả thẻ bọc.

Nơi gọi (Grep `render 'product-badges'`, 2026-12-26): chỉ `blocks/_product-badges.liquid`. Muốn tắt nhãn ở trang sản phẩm thì ẩn hoặc xóa khối đó. Trước PRD-30 nơi gọi là `blocks/_product-info.liquid` (đã xóa), có ô bật tắt `show_badges` (đã bỏ).
```liquid
{%- render 'product-badges', variant: badges_product.selected_or_first_available_variant -%}
```

| Nhãn | Điều kiện | Chữ (khóa dịch) | Class thêm |
|---|---|---|---|
| Hết hàng | `variant.available == false` và `settings.badge_soldout_show` | `product_card.sold_out` | `product-badges__badge--sold-out` |
| Giảm giá | `variant.compare_at_price > variant.price` và `settings.badge_sale_show` | theo `settings.badge_sale_type` | `product-badges__badge--sale` |

| `badge_sale_type` | Chữ |
|---|---|
| `percentage` | `product_card.badge_percent_off`; `percent` = chênh lệch × 100.0 ÷ giá so sánh, làm tròn |
| `amount` | `product_card.badge_amount_off`; `amount` = chênh lệch qua filter `money` |
| giá trị khác | `product_card.badge_sale` |

## 2. Quyết định
### 2.1 Hiện cả hai nhãn, đặt trên tên sản phẩm
- **Vấn đề.** Một biến thể có thể vừa hết hàng vừa giảm giá.
- **Giải pháp.** Hai `if` độc lập. Thứ tự: Sold out rồi giảm giá. Block gọi snippet dưới vendor, trên `h1`.
- **Ưu.** Đúng video thiết kế (lead đối chiếu, 2026-12-22).
- **Nhược.** Khác thẻ sản phẩm: thẻ chỉ hiện một nhãn (`elsif`).

### 2.2 Không giữ chỗ cho hàng nhãn
- **Vấn đề.** Đổi giữa biến thể có nhãn và không nhãn làm phần chọn size dịch 38px (đo ở T02).
- **Giải pháp.** Không chừa chỗ. Người dùng chọn ngày 2026-12-22 ("Giữ như hiện tại").

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Không giữ chỗ (đã chọn) | Không có khoảng trống trên tên | Size dịch 38px khi hàng nhãn hiện hoặc mất | Có |
| Giữ chỗ | Size không nhảy | Khoảng trống 38px trên tên ở mọi sản phẩm có một size hết hàng | Không được chọn |

CLS của trang vẫn trong ngưỡng: đo ≤ 0,025 (375 và 1440, chặn font, đổi XS→S→L→XL→XS; ngưỡng ≤ 0,1).

## 3. CSS và setting
`.product-badges` xếp flex, có khoảng dưới `--stf-space-12`. `.product-badges__badge` có viền trong suốt để hiện thành màu hệ thống ở `forced-colors`.

| Setting toàn cục | Qua biến | Hiệu lực |
|---|---|---|
| `badge_soldout_show`, `badge_sale_show`, `badge_sale_type` | đọc trong Liquid | Ngay |
| `badge_soldout_bg`, `badge_soldout_text`, `badge_sale_bg`, `badge_sale_text` | `--stf-badge-soldout-*`, `--stf-badge-sale-*` | Ngay |
| `radius_product_badges` | `--stf-badge-radius-factor` | Ngay |
| Nhóm kiểu chữ nhãn (`type_badge_*`) | `--stf-ff-badge`, `--stf-fw-badge`, `--stf-ls-badge`, `--stf-tt-badge` | Ngay |

Các setting nhãn khác (ví dụ vị trí trên thẻ, `badge_sale_in_price`) snippet này không đọc.

## 4. Hạn chế
**Luật kiểu chữ, đệm, bo góc lặp với `.product-card__badge`.** Lead chấp nhận tạm khi tách file mới. Hai hướng gỡ: FR-PB-1 trong [foundation-requests.md](foundation-requests.md) (class chung ở `base.css`), hoặc cho thẻ gọi `product-badges` (ghi ở `docs/refactor-backlog.md`).

## 5. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. Biến thể còn hàng, không giảm giá: 0 phần tử `.product-badges`.
3. Biến thể còn hàng có giá so sánh: đúng 1 nhãn giảm giá, chữ đúng theo `badge_sale_type`.
4. Biến thể hết hàng có giá so sánh: 2 nhãn, "Sold out" đứng trước; cả hai nằm trên `h1`.
5. Tổ hợp option không tồn tại: 0 nhãn.
6. Tương phản chữ nhãn ≥ 4,5:1 ở scheme-1 và 2 (AC T02-A1; số đo chưa có trong repo).

Cập nhật tài liệu này khi: đổi điều kiện nhãn, gộp luật với product-card, hoặc FR-PB-1 được áp.

## Câu hỏi mở
- Đo 2026-12-22 (T02-A1, scheme-1 và 2): nhãn Sale 12,19:1, Sold out 5,77:1. axe trang sản phẩm (T07-A1): 0 vi phạm.
