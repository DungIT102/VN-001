# _collection-tab.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_collection-tab.liquid`
Liên quan: [collection-tabs-liquid.md](collection-tabs-liquid.md) · [collection-tabs-js.md](collection-tabs-js.md)

Theme block riêng tư: một tab, là link tới một bộ sưu tập. `collection-tabs` đọc hai thuộc tính trong output để in sản phẩm của tab đầu.

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Đơn vị | Block riêng tư, `"tag": null` |
| Nơi dùng | chỉ `sections/collection-tabs.liquid` |
| Mã PRD | PRD-24 |
| JS | không tự có; `collection-tabs.js` nâng cấp link |

**Đừng đổi tên hay kiểu dấu nháy của `data-tab-handle="…"` và `data-view-all="…"`**: section tách chuỗi theo chúng.

## 1. Vì sao viết như vậy
**Link trước, tab sau:** chưa có JS thì khách vẫn tới được bộ sưu tập. **Block chỉ in tab, không in panel:** mọi tab nằm liền nhau trong một hàng, đúng mẫu tabs.

## 2. Setting
| Setting · id | Chỉnh gì | Mặc định | Hiệu lực |
|---|---|---|---|
| `collection` | Bộ sưu tập của tab | trống | Ngay |
| `label` | Tên tab | trống = tên bộ sưu tập | Ngay |

## 3. Cấu trúc HTML
```
a.b-collection-tab#CollectionTab-{section.id}-{block.id}[href][data-collection-tab][data-tab-handle][data-view-all]
```
- Tên tab được `escape`.
- `data-view-all` đi qua `t` với `name:`; filter `t` đã escape, **đừng `escape` thêm**.
- Có `{{ block.shopify_attributes }}`.
- Chưa chọn bộ sưu tập: ngoài editor không in; trong editor in `span.b-collection-tab--empty` với tên đã nhập hoặc "Empty tab", không có `data-tab-handle`.

## 4. CSS
| Luật | Vì sao |
|---|---|
| `color: inherit` | bỏ màu nhấn mà `base.css` đặt cho link |
| `max-width: 80%` | tên dài xuống dòng, vẫn thấy một phần tab kế |
| `min-height: var(--stf-size-44)` | vùng chạm 44 px |
| gạch chân khi `aria-current` hoặc `aria-selected` | không chỉ dựa vào màu |
| `[data-busy]`: gạch đứt nhấp nháy | dấu đang tải; vẫn thấy khi `forced-colors` hay tắt chuyển động |

Không có nút chỉnh công khai, không có `{% style %}`.

## 6. Khả năng truy cập
Trạng thái `role="tab"`, `aria-selected`, `tabindex` do JS đặt. Kết quả đo ở [collection-tabs-liquid.md](collection-tabs-liquid.md) mục 6. **Chưa kiểm:** NVDA/VoiceOver, iPhone, theme editor thật.

## 8. Trạng thái biên
Tên rất dài: xuống dòng trong 80 % khung. Bộ sưu tập rỗng: tab vẫn hiện.

## 9. Phạm vi ảnh hưởng
Section (đọc `data-tab-handle`, `data-view-all`) và `collection-tabs.js` (đọc `data-collection-tab`, `data-view-all`, `href`).

## 10. Tự kiểm tra khi sửa
1. `theme check --path .`: 0 error.
2. Tắt JS, bấm tab thứ hai: tới đúng `/collections/<handle>`.
3. Đặt `label` là `Sale & <b>more</b>`: hiện nguyên chữ `<b>`.
4. Đo tab: cao ≥ 44 px.

Cập nhật tài liệu này khi đổi setting, `data-*` hoặc class.
