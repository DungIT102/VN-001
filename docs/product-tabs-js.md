# product-tabs.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-tabs.js`
Liên quan: [product-recommendations-js.md](product-recommendations-js.md) · [product-recommendations-liquid.md](product-recommendations-liquid.md) · [recently-viewed-js.md](recently-viewed-js.md) · tasks `docs/tasks/product-page-plus-e.md`

ES module viết tay (PRD-19e). Trách nhiệm duy nhất: hành vi của một `[role="tablist"]` theo mẫu ARIA tabs, **kích hoạt tự động** (chuyển focus bằng phím mũi tên là chọn luôn). Không biết gì về lịch sử hay thẻ sản phẩm. Nơi gọi duy nhất: `product-recommendations.js` (`import()` chỉ khi sắp gắn tab).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật.
- **Mỗi tab phải có `id` và `aria-controls` trỏ tới panel đã ở trong trang** trước khi gọi `connectTabs`. Thiếu thì `panelOf` trả `null` và ném lỗi, mà người gọi nuốt lỗi nên bạn không thấy gì.

## 1. Giao diện công khai
| Mục | Giá trị |
|---|---|
| `connectTabs(tablist, { signal })` | gắn `role="tabpanel"` và `aria-labelledby` cho mọi panel; nghe `click`, `keydown`; `abort` gỡ hết listener |
| Sự kiện phát | `product-tabs:select`, nổi bọt từ tablist, `detail: { name }` = `data-pr-tab` của tab; phát ở MỌI lần kích hoạt, kể cả bấm lại tab đang chọn |
| Đọc | `aria-controls`, `data-pr-tab` |
| Ghi | `aria-selected`, `tabindex` (0 cho tab chọn, -1 cho tab khác), `hidden` của panel |

## 2. Quyết định
### 2.1 Phím và roving `tabindex`
| Phím | Tác dụng |
|---|---|
| ArrowLeft / ArrowRight | tab trước/sau, quay vòng; đảo chiều khi `direction: rtl` |
| Home / End | tab đầu / cuối |
| Kèm Alt, Ctrl, Meta | bỏ qua, để trình duyệt xử lý |

- **Vấn đề:** tab phải dùng được bằng bàn phím (AC-19e).
- **Giải pháp:** chỉ một tab có `tabindex="0"`, nên phím Tab đi từ tablist thẳng vào panel đang hiện. Panel ẩn dùng `hidden` nên không nhận focus.

### 2.2 Bấm lại tab vẫn phát sự kiện
Tải thẻ lỗi thì khách bấm lại tab để tải lại. Không thêm nút "thử lại" vì làm mất focus (tasks, bảng tình huống Task.03).

### 2.3 Lộ tab bằng `scrollBy`, không `scrollIntoView`
- **Vấn đề:** màn hình hẹp thì hàng tab cuộn ngang; tab được chọn phải thấy trọn.
- **Giải pháp:** `reveal()` so hai `getBoundingClientRect` (trừ `padding-left` của tablist) rồi `scrollBy` chỉ hàng tab. Focus dùng `preventScroll: true`.
- **Ưu:** trang không bị kéo theo (`scrollIntoView` thì kéo cả trang).
- **Nhược:** đọc layout ngay sau khi đổi `hidden`; chỉ chạy khi người dùng thao tác.

### 2.4 JS gắn role cho panel, không in sẵn
Không có tab thì panel gợi ý chỉ là khối thường. Vì vậy `connectTabs` gắn cả `role` và `aria-labelledby` cùng lúc (tasks §5, T01a).

## 3. Vòng đời và theme editor
Không phải custom element. Người gọi giữ `AbortController` theo section và `abort()` khi `shopify:section:unload`.

## 4. Byte và số đo
| Hạng mục | Số | Điều kiện |
|---|---|---|
| File thô / gzip thô | 2.639 / 1.093 B | `wc -c`, `gzip -c`, có chú thích |
| Gzip (số lead cung cấp) | ba file JS của đợt e: 1.356 + 695 + 682 B | nguồn không ghi số nào của file nào |
| layout-shift khi đổi tab | ≤ 0,02 | số lead cung cấp |
| Lighthouse | trang sản phẩm mobile: Perf 96, A11y 100, CLS 0, LCP 2.568 ms; desktop: Perf 98, LCP 968 ms. Trang chủ thử Shop more đứng đầu, mobile: Perf 93, LCP 2.990 ms | task `product-page-plus-e` §5, T06 |

## 6. Khả năng truy cập
Tên tablist đến từ `aria-label` in trong section (`products.recommendations.tabs_label`). Chưa làm: panel không có `tabindex` khi chưa có thẻ (khuyến nghị APG; câu trạng thái vẫn được đọc), đã ghi `docs/refactor-backlog.md`. NVDA/VoiceOver: chờ người kiểm.

## 10. Tự kiểm tra khi sửa
1. Bàn phím ở 375 và 1440: ArrowRight 2 lần về lại tab đầu; Home, End chọn đúng.
2. Luôn đúng 1 tab `tabindex="0"` và đúng 1 panel không `hidden`.
3. Ở 375: tab được focus thấy trọn, `scrollY` đổi ≤ 1px.
4. `abort()` rồi bấm tab: không đổi gì.
5. Bấm tab đang chọn: phát đúng 1 sự kiện `product-tabs:select`.

Cập nhật tài liệu này khi: đổi phím, sự kiện, thuộc tính đọc/ghi, hoặc có nơi dùng thứ hai.

## Câu hỏi mở
- Không có. Lý do kích hoạt tự động (lead 12-23): chỉ có hai tab và AC-19e yêu cầu thao tác bằng phím mũi tên. Cái giá: lướt qua tab đã xem là tải một request (chỉ lần đầu).
