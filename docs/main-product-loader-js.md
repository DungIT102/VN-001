# main-product-loader.js — lý do, giải pháp, ưu nhược điểm

File: `assets/main-product-loader.js`
Liên quan: [main-product-js.md](main-product-js.md) · [main-product-liquid.md](main-product-liquid.md) · [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [product-form-js.md](product-form-js.md) · [product-form-liquid.md](product-form-liquid.md) · kế hoạch `docs/plans/product-info.md` §6b, `docs/plans/product-buy-buttons.md` (Biên bản §0)

Script nhỏ nạp lúc tải trang sản phẩm. Nó không làm gì cho đến khi khách có ý định dùng vùng chọn biến thể HOẶC vùng nút mua, rồi mới `import()` host `main-product.js`. Trong lúc host nạp, nó nhớ và phát lại: `change` đầu, cú bấm +/− cuối, và lần bấm Add. Viết tay, không custom element. Chỉ `sections/main-product.liquid` nạp nó (PRD-17c: in cho MỌI sản phẩm).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Trách nhiệm duy nhất | Chờ ý định trong vùng `picker`/`buy`, nạp host một lần, phát lại thao tác đã xảy ra trước khi host sẵn sàng |
| Nạp thế nào | `<script src="…main-product-loader.js" type="module">` luôn in (17c bỏ điều kiện `has_only_default_variant`: sản phẩm 1 biến thể vẫn có nút mua/stepper) |
| Đầu vào | `data-src` trên `[data-main-product]` (URL `main-product.js`); vùng `[data-product-region="picker"]` và `"buy"`; nút `[data-quantity-action]`; `form[data-product-form]` |
| Byte (đo 2026-12-14, `js-size.cjs`, báo cáo T06) | **933 B minified / 503 B gzip**. Nguồn có chú thích: 3.034 B raw, 1.244 B gzip (tôi đo bằng `wc -c`/`gzip -c`) |
| Ngân sách | JS lúc tải trang sản phẩm **7.211 / 7.220 B gzip → KHÓA: còn 9 B**. Sửa loader mà tăng quá 9 B gzip là vượt trần |

**Trước khi sửa tay.** Nguồn sự thật là code. Selector `REGIONS` và tên `data-src` là hợp đồng với section/block. **Bẫy: chỉ còn 9 B ngân sách**; thêm một câu lệnh cũng có thể vượt, đo lại bằng `node qa/js-size.cjs` (từ `tools/`) trước khi commit.

## 1. Vì sao tách loader khỏi host
- **Vấn đề.** Host + `product-form.js` + `product-card.js` nặng (gzip lười: 1.003 + 1.106 + 1.283 B, báo cáo T06) và phần lớn khách chỉ xem ảnh. Nạp lúc tải vi phạm trần JS lúc tải của trang.
- **Giải pháp.** Tách theo thời điểm nạp (CLAUDE §0.5.6): loader nghe `pointerdown`, `focusin`, `change` trên `document`, lọc bằng `closest('[data-product-region="picker"],[data-product-region="buy"]')` rồi `closest('[data-main-product]')`. Sự kiện đầu tiên trong hai vùng đó thì `import(data-src)`.
- **Ưu.** 0 request lười trước tương tác và khi chạm gallery; chỉ loader (503 B gzip) nằm ở lúc tải.
- **Nhược.** Lần chạm đầu có độ trễ mạng; phải phát lại thao tác (mục 3). **Bẫy:** quên phát lại thì thao tác đầu bị mất.
- **Cách khác.** Biên bản chốt PRD-17b: "JS tách theo thời điểm nạp".

| Lựa chọn | Được | Mất | Hợp? |
|---|---|---|---|
| Loader + host lười (chọn) | JS lúc tải nhỏ | trễ ở lần chạm đầu; phải phát lại thao tác | Có |
| Nạp host lúc tải | đơn giản, không trễ | +~1 KB gzip host và `product-form.js` +1,1 KB lúc tải | Không (suy từ ngân sách; Biên bản không ghi riêng phương án này) |

## 2. Quyết định PRD-17c: phát lại cú bấm +/− đầu tiên
- **Vấn đề.** Lỗi gốc từ T03: cú "+" đầu trên trang sản phẩm bị mất vì host chưa bind (stepper nằm trong vùng buy, nút +/− không phải `change`). Cùng cách xử lý như `change` của picker thì không đủ vì nút +/− chỉ phát `click`.
- **Giải pháp.** Thêm listener `click` ghi `replayStepper` = nút `[data-quantity-action]` nằm trong hai vùng, CHỈ khi `isLoading`. Khi `import()` xong: `replayTarget` phát `change`, rồi `replayStepper.click()`; xong thì xóa cả hai và `heldSubmit`. Chỉ nhớ cú bấm CUỐI: chú thích trong code ghi nhiều cú bấm khi tải chậm tính như một bước.
- **Ưu.** Cú bấm đầu (chuột, Tab+Enter/Space, chạm 375, mạng chậm 1,5 s) cho kết quả đúng (báo cáo FIX: F1 ĐẠT).
- **Nhược.** Tốn 60 B gzip (7.160 → 7.220). **Bẫy:** nhiều cú bấm khi chưa nạp chỉ còn một bước, số lượng có thể ít hơn khách mong đợi.
- **Cách khác.** Không ghi bản đánh giá phương án thay thế trong Biên bản; người dùng "Đồng ý nới trần" (12-14) khi lead đề xuất loader giữ và phát lại cú bấm. Hiệu quả: loader 503 B, tổng 7.211 / 7.220.

## 3. Hợp đồng và vòng đời
| Mục | Giá trị |
|---|---|
| Sự kiện nghe (`document`, `{ signal }`) | `pointerdown`, `focusin`, `change` (`onIntent`); `click` (`onStepperClick`); `submit` (`onSubmit`) |
| Sự kiện phát | `new Event('change', { bubbles: true })` lên radio đã kích; `replayStepper.click()`; `form.requestSubmit(submitter)` cho lần Add bị giữ |
| Thuộc tính đọc | `data-src` của `[data-main-product]`; `form[data-product-form]`; `[data-quantity-action]` |
| Công khai | Không có hàm/export |

- `isLoading` chặn nạp đôi. `replayTarget` nhớ radio của `change`; `replayStepper` nhớ nút +/−; `heldSubmit` nhớ `{ form, submitter }` của lần Add đến trước khi host sẵn sàng (`onSubmit` gọi `preventDefault` rồi nạp).
- `finish(true)`: `listeners.abort()` gỡ mọi listener (`AbortController`), phát lại `change`, `replayStepper?.click()`, gán `null` cho cả ba biến nhớ, rồi `requestSubmit` lần Add bị giữ. Host đã bind mọi `[data-main-product]` khi module chạy (và đã nạp `product-card.js`, xem [main-product-js.md](main-product-js.md)), nên form đã sống.
- `finish(false)` (import lỗi): `isLoading = false` (nạp lại ở ý định/submit kế tiếp, không vòng lặp thử), listener còn nguyên; lần Add bị giữ được gửi lại với `isSendingPlain = true` để `onSubmit` cho qua → POST thường `/cart/add`.
- Không có `disconnectedCallback`: không phải custom element. Trong editor, section nạp lại không gắn thêm loader vì listener ở `document`; host tự bind lại bằng `shopify:section:load`.

## 4. Hạn chế
- **Re-arm chỉ "cố gắng"** (code-reviewer T03, P2, `docs/refactor-backlog.md`): module map của trình duyệt có thể nhớ lần `import()` lỗi, nên lần thử lại không chắc nạp được; `requestSubmit` không kiểm `isConnected`. Chú thích trong code đã nói "tries the import again"; cân lại khi refactor.
- Chỉ phát lại `change` đầu và `click` +/− cuối; `pointerdown`/`focusin` chỉ kích nạp.
- Ngân sách còn 9 B gzip: không thể thêm hành vi mới vào loader mà không cắt chỗ khác.
- Bàn phím: `focusin` đã kích nạp trước khi Enter/Space trên nút, nên click lặp lại có thể đến sau khi host sẵn sàng (F1 kiểm Tab+Enter/Space ĐẠT).

## 5. Tự kiểm tra
1. Tải `/products/<nhiều biến thể>`: tab Network không có `main-product.js`, `product-form.js`, `product-card.js`; có đúng 1 `main-product-loader.js` (`curl` HTML: 1 thẻ, cả sản phẩm 1 biến thể: AC-T01-N5).
2. Chạm ảnh gallery: vẫn 0 request lười.
3. Bấm radio: mỗi file lười đúng 1 request, giá đổi (change được phát lại).
4. Mạng chậm 1,5 s, bấm "+" một lần ngay khi tải: số lượng = 2 (F1).
5. Bấm Add ở tương tác đầu: sản phẩm vào giỏ đúng biến thể (F2), không lỗi console.
6. Chặn `main-product.js` (offline), bấm Add: POST thường vẫn thêm giỏ; bật lại, bấm tiếp: nạp thành công.
7. `node qa/js-size.cjs ../assets/main-product-loader.js`: ≈ 933 B min / 503 B gzip; tổng JS lúc tải product ≤ 7.220 (hiện 7.211).

Cập nhật tài liệu này khi: đổi `REGIONS`, thêm sự kiện kích hoặc thao tác phát lại, hoặc đổi trần 7.220.

## Câu hỏi mở
- Danh sách sự kiện kích (`pointerdown`, `focusin`, `change`) là quyết định của builder; lý do không dùng `hover`/`touchstart` chưa ghi nhận.
- Chỉ phát lại cú bấm +/− CUỐI (không đếm số cú bấm): lý do chỉ có trong chú thích code; chủ dự án xác nhận hành vi này chấp nhận được.
