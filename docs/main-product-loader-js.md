# main-product-loader.js — lý do, giải pháp, ưu nhược điểm

File: `assets/main-product-loader.js`
Liên quan: [main-product-js.md](main-product-js.md) · [main-product-liquid.md](main-product-liquid.md) · [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [product-form-js.md](product-form-js.md) · kế hoạch `docs/plans/product-info.md` §6b

Script nhỏ nạp lúc tải trang sản phẩm. Nó không làm gì cho đến khi khách có ý định dùng bộ chọn biến thể, rồi mới `import()` host `main-product.js`. Viết tay, không custom element. Chỉ `sections/main-product.liquid` nạp nó.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Trách nhiệm duy nhất | Chờ ý định trong picker, nạp host một lần, phát lại `change` đầu |
| Nạp thế nào | `<script src="…main-product-loader.js" type="module">`, chỉ khi `product.has_only_default_variant` sai |
| Đầu vào | `data-src` trên `[data-main-product]` (URL `main-product.js`) |
| Byte | 312 B gzip (minified+gzip, `docs/perf/product-info-t06.json`, báo cáo T03a-P1); file nguồn có chú thích: 1.440 B raw, 732 B gzip (tôi đo bằng `wc -c`/`gzip`) |
| Ngân sách | ≤ 500 B gzip (kế hoạch AC-4) |

**Trước khi sửa tay.** Nguồn sự thật là code. Selector `PICKER` và tên `data-src` là hợp đồng với section.

## 1. Vì sao tách loader khỏi host
- **Vấn đề.** Host + `product-form.js` nặng (924 + 1.050 B gzip) và phần lớn khách chỉ xem ảnh. Nạp lúc tải vi phạm trần JS (product đang 6.708 B gzip, trần 16 KB tổng, CLAUDE §1).
- **Giải pháp.** Tách theo thời điểm nạp (CLAUDE §0.5.6): loader nghe `pointerdown`, `focusin`, `change` trên `document`, lọc bằng `closest('[data-main-product] [data-product-region="picker"]')`. Sự kiện đầu tiên trong picker thì `import(data-src)`.
- **Ưu.** +312 B gzip lúc tải; 0 request lười trước tương tác và khi chạm gallery (T03a-P2).
- **Nhược.** Lần chạm đầu có độ trễ mạng. Báo cáo T06-P2: event timing max 120 ms CPU 4× (nguồn `docs/perf/product-info-t06.json`). **Bẫy:** phải phát lại `change`, nếu không lần chọn đầu bị mất.
- **Cách khác.** (Biên bản chốt: "JS tách theo thời điểm nạp")

| Lựa chọn | Được | Mất | Hợp? |
|---|---|---|---|
| Loader + host lười (chọn) | +312 B lúc tải | trễ ở lần chạm đầu; phải phát lại `change` | Có |
| Nạp host lúc tải | đơn giản, không trễ | +~0,9 KB gzip, cộng `product-form.js` 1.050 B | Không (chỉ ghi trong Biên bản là loại theo ngân sách) |

Phương án thứ hai tôi suy từ ngân sách trong kế hoạch, không phải bản ghi riêng; cần xác nhận.

## 2. Hợp đồng
| Mục | Giá trị |
|---|---|
| Sự kiện nghe | `pointerdown`, `focusin`, `change` trên `document`, `{ passive: true, signal }` |
| Sự kiện phát | `new Event('change', { bubbles: true })` lên radio đã kích (nếu sự kiện kích là `change`) |
| Thuộc tính đọc | `data-src` của `[data-main-product]` |
| Công khai | Không có hàm/export |

## 3. Vòng đời
- Biến `isLoading` chặn nạp đôi. `replayTarget` nhớ radio của `change` đến sớm nhất.
- Sau `import()` thành công: `listeners.abort()` gỡ cả ba listener (AbortController), rồi phát lại `change`. Host đã bind mọi `[data-main-product]` khi module chạy, nên form đã sống khi `change` lặp lại.
- Import lỗi: `isLoading = false`, listener còn nguyên → lần chạm sau thử lại.
- Không có `disconnectedCallback`: không phải custom element. Trong editor, section nạp lại không gắn thêm loader vì listener ở `document`; host tự bind lại bằng `shopify:section:load`.

## 4. Hạn chế
- Chỉ phát lại `change` đầu; `pointerdown`/`focusin` chỉ kích nạp.
- Chọn radio bằng bàn phím trước khi host sẵn sàng: `focusin` đã kích nạp, `change` phát lại nếu có.
- Trang 1 biến thể: thẻ script không in (0 request).

## 5. Tự kiểm tra
1. Tải `/products/<nhiều biến thể>`: tab Network không có `main-product.js`, `product-form.js` (T03a-P2: 0 request).
2. Chạm ảnh gallery: vẫn 0 request.
3. Bấm một radio: đúng 1 request mỗi file, rồi giá đổi (change được phát lại).
4. Chặn `main-product.js` (offline), bấm: không lỗi chặn trang; bật lại, bấm tiếp: nạp thành công.
5. Trang 1 biến thể: không có `<script …main-product-loader.js>`.
6. `gzip` bản minified ≈ 312 B (≤ 500).

Cập nhật tài liệu này khi: đổi selector picker, thêm sự kiện kích, hoặc loader tăng quá 500 B gzip.

## Câu hỏi mở
- Danh sách sự kiện kích (`pointerdown`, `focusin`, `change`) là quyết định của builder; lý do không dùng `hover`/`touchstart` chưa ghi nhận.
