# product-share.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-share.js`
Liên quan: [_product-share-liquid.md](_product-share-liquid.md) · [main-product-js.md](main-product-js.md) · [impact-map.md](impact-map.md)

Custom element `<product-share>` viết tay (PRD-19c). Bấm nút thì mở bảng chia sẻ của máy; không có (hoặc lỗi) thì sao chép link và báo bằng chữ. Block `_product-share` in thẻ `<script type="module">` nạp nó.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Hợp đồng với block là các `data-*` ở mục 1.
- Byte: file nguồn 2.315 B raw, 1.057 B gzip (`wc -c`, `gzip -c`, 2026-12-22). Lịch sử task T03 ghi 586 B gzip; cách đo con số đó chưa được ghi (có thể là bản minified).

## 1. Giao diện
| Loại | Tên | Ý nghĩa |
|---|---|---|
| Thẻ | `product-share` | gốc |
| Đọc | `data-share-url`, `data-share-title` | URL tuyệt đối do máy chủ in; tiêu đề sản phẩm |
| Đọc | `[data-share-status]` với `data-copied`, `data-failed` | dòng báo và hai câu đã dịch |
| Đọc | `?variant=` trên địa chỉ trang | biến thể hiện tại |
| Sự kiện | không phát, không nhận (chỉ `click` trên `button`) | |

## 2. Quyết định: lấy biến thể từ địa chỉ trang
**Vấn đề.** Block Share nằm ngoài vùng được thay khi đổi biến thể, nên `data-share-url` cũ. `detail.variantId` của sự kiện `product-form:variant-change` đọc từ `[name=id]`, mà lúc viết file này biến thể hết hàng không có trường đó. Từ FIX-51 (24-12) form hết hàng có ô `id` `disabled`; chỉ tổ hợp không tồn tại mới thiếu.
**Giải pháp.** Lấy `data-share-url`, ghi đè `variant` bằng `?variant=` của `location.search` (do `main-product.js` ghi), chỉ khi giá trị toàn chữ số. Không chép cả `location.href` để không chia sẻ `contact_posted`, `view`, `#`.
**Ưu.** Đúng cả khi hết hàng; không cần nối sự kiện.
**Nhược.** Khi chọn tổ hợp không tồn tại, `main-product.js` không đổi URL (picker không có `data-variant-id`), nên nút chia sẻ biến thể trước đó (suy từ code, chưa đo).

## 3. Luồng bấm
```
click → navigator.share({title, url}) ─ thành công, hoặc khách đóng (AbortError) → im lặng
                                      └ lỗi khác, hoặc không có API
                                          → clipboard.writeText ─ được → data-copied
                                                                └ lỗi → data-failed
```
`isSharing` chặn bấm chồng khi bảng chia sẻ đang mở. `announce` xóa chữ, chờ 100 ms (`ANNOUNCE_DELAY_MS`) rồi ghi: vùng live phải thấy rỗng trước thì câu lặp lại mới được đọc.

## 4. Vòng đời
`connectedCallback` tạo `AbortController` và nghe `click`. `disconnectedCallback` gọi `abort()` và `clearTimeout`. `customElements.define` có chốt `customElements.get`, nên hai block Share hay chạy script lại không lỗi. Trong editor, element mới tự gắn khi section nạp lại.

## 5. Tự kiểm tra / Checklist khi sửa file này
1. Giả lập `navigator.share`: 1 lần gọi, URL `<origin>/products/<handle>?variant=<id>`, không tham số khác.
2. Đổi biến thể rồi bấm: id mới.
3. Giả lập `AbortError`: 0 lần sao chép, 0 chữ.
4. Không có API: clipboard đúng URL, hiện "Link copied". Clipboard lỗi: hiện câu lỗi.
5. Chỉ bàn phím, Enter hai lần: vùng báo đổi lại mỗi lần, focus ở nguyên nút.

Cập nhật tài liệu này khi: đổi `data-*`, cách dựng URL, hoặc thời gian chờ.

## Câu hỏi mở
- Bảng chia sẻ thật trên điện thoại và NVDA/VoiceOver: người dùng.
