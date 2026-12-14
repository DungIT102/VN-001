# _product-info.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-info.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · kế hoạch `docs/plans/product-info.md` · báo cáo `docs/reports/product-info.md`

Block riêng tư (tên bắt đầu bằng `_`), viết tay, PRD-17b. Nó in vendor (tùy chọn), tiêu đề `h1` và giá cho trang sản phẩm. Chỉ `sections/main-product.liquid` gọi nó, dưới dạng static block `info`. Khi khách đổi biến thể, `assets/main-product.js` thay nguyên phần tử `data-product-region="info"` bằng bản mới từ máy chủ.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư, static trong `main-product` |
| Nơi dùng | `sections/main-product.liquid` (`id: 'info'`) |
| Mã PRD | PRD-17b |
| JS | Không. Chỉ là vùng bị JS của section thay |
| Ngân sách | CSS trần ước tính chung 17b ~1,8 KB (kế hoạch §8–9); số đo riêng block: chưa đo |

**Trước khi sửa tay.** Nguồn sự thật là code. Không generator. Đổi tên `data-product-region="info"` thì `main-product.js` ném lỗi "product region missing" và không thay gì (xem [main-product-js.md](main-product-js.md)).

## 1. Quyết định
### 1.1 Vendor, title, giá, đường kẻ chung một block
- **Vấn đề.** Cần vendor, `h1`, giá, đường kẻ trong cột phải và phải đổi theo biến thể.
- **Giải pháp.** Một block, một phần tử gốc `.product-info`. Đường kẻ là `border-block-end` của gốc, không thêm node. Giá lấy từ snippet có sẵn `product-price`.
- **Ưu.** Ít file; một vùng thay duy nhất cho thông tin.
- **Nhược.** Vì vendor chung block với title nên merchant không ẩn riêng bằng con mắt editor: phải thêm setting `show_vendor`. Không ẩn riêng giá/title được.
- **Cách khác.** (Biên bản chốt 2026-12-14, người dùng "Chốt A")

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A: 2 block (info, picker) | ít file | 1 setting; không ẩn riêng giá/title | Có (được chọn) |
| B: 5 block riêng | merchant sắp xếp tự do | ~2,5× số file | Không |
| Thay cả section khi đổi biến thể | đơn giản | LCP, CLS, tải lại gallery | Không |

### 1.2 Chữ phụ và title
- Vendor dùng `--stf-scheme-text-secondary` thay màu ảnh #74767A (mặc định 3 của Biên bản). Tương phản chữ phụ đo được 5,92 / 12,17 (báo cáo T02-A1).
- Title đặt `--stf-ls-text: var(--stf-ls-normal)`: bỏ letter spacing âm của preset (spec Q15). **Lưu ý:** Q15 còn mở; cần designer xác nhận.
- Khoảng: 24 trên đường kẻ, 32 dưới: token gần nhất với thiết kế 30..40 / 31..36 (CM17).

## 2. Setting và khóa dịch
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng | Hiệu lực |
|---|---|---|---|---|
| `show_vendor` | Hiện tên nhà cung cấp | **bật** | `p.product-info__vendor` render hay không (và chỉ khi `vendor` không rỗng) | Ngay (đọc trong Liquid của block) |

| Khóa | Dùng ở |
|---|---|
| `product_info.name`, `product_info.settings.show_vendor.label` | schema (`locales/en.default.schema.json`) |
| `products.product.unavailable` | chữ thay giá khi tổ hợp option không có biến thể |

## 3. Cấu trúc HTML
```
div.product-info[data-product-region="info"]   ← {{ block.shopify_attributes }}
├─ p.product-info__vendor.body-xs   (khi show_vendor và có vendor)
├─ h1.product-info__title
└─ snippet product-price | hoặc p.product-info__unavailable.body-2xl
```
`h1` là tiêu đề duy nhất của trang (AC-1). Vendor là `p`, không phải heading, để thứ tự heading không bị nhảy. Biến thể lấy bằng `selected_or_first_available_variant` (CLAUDE §7), nên `?option_values=` của Section Rendering làm đổi giá.

## 4. CSS (5 tầng)
| Tầng | Có | Nội dung |
|---|---|---|
| 1 base.css | chỉ đọc | preset chữ `body-xs`, `body-2xl`, `h1` |
| 4 `{% stylesheet %}` | Có | `.product-info`, `__vendor`, `__title` |
| 5 `{% style %}` | Không | không có giá trị riêng instance |

Chú thích "vì sao" nằm trong `{% comment %}` trên thẻ stylesheet.

## 5. JavaScript
Không có. Block là vùng bị thay; thay xong, `importNode` giữ nguyên markup server render.

## 6. Khả năng truy cập
`h1` duy nhất; vendor tương phản ≥ 4,5:1 (đo 5,92 và 12,17 ở hai scheme theo báo cáo). axe 0 vi phạm (T07-A1, P-ten/P-multi/P-single). NVDA/VoiceOver: **CHỜ NGƯỜI** (AC-T07-A2).

## 7. Trạng thái biên
| Trạng thái | Kết quả |
|---|---|
| `vendor` rỗng | không in vendor dù bật setting |
| Không có biến thể cho tổ hợp | in "Unavailable" thay giá |
| Tiêu đề rất dài | chưa kiểm riêng (chưa xác minh) |

## 8. Phạm vi ảnh hưởng
Chỉ `main-product`. Không sửa file dùng chung; gọi `product-price` như cũ ([product-price-liquid.md](product-price-liquid.md)). Xem [impact-map.md](impact-map.md).

## 9. Tự kiểm tra / Checklist
1. `shopify theme check --path .` → 0 error; theme dev upload 200.
2. `/products/<handle>`: đúng 1 `h1` (`document.querySelectorAll('h1').length === 1`).
3. Tắt `show_vendor` trong editor: `.product-info__vendor` biến mất (0 node).
4. Đổi option trên sản phẩm nhiều biến thể: giá đổi, trang không tải lại, `.product-info` là node mới.
5. Tương phản vendor ≥ 4,5:1 ở scheme sáng và tối (báo cáo: 5,92 / 12,17).

Cập nhật tài liệu này khi: đổi tên `data-product-region`, thêm setting, hoặc 17c thêm vùng giá/badge vào block.

## Câu hỏi mở
- Q15 (title letter spacing âm bị bỏ): designer xác nhận.
- Lý do dùng `body-xs` cho vendor chỉ có trong mặc định kế hoạch; cần designer xác nhận cỡ chữ.
- CSS block: chưa có số byte riêng.
