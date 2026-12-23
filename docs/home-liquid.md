# home.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/home.liquid`
Liên quan: [apps-liquid.md](apps-liquid.md) · [custom-liquid-liquid.md](custom-liquid-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/app-blocks.md`

Section khung chứa khối, viết tay: một `div.home__wrapper` in các khối merchant thêm (`content_for 'blocks'`), xếp thành cột canh giữa. PRD-21a cho nó nhận thêm khối ứng dụng. Lý do section được tạo ban đầu chưa được ghi nhận, cần hỏi chủ dự án.

## 0. Tóm tắt
| Hạng mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, `blocks`: `@theme`, `@app`; preset `t:names.home` |
| Nơi dùng | `templates/index.json` hiện không đặt section này (Grep 2026-12-23) |
| Mã PRD | PRD-21a (thêm `@app` và độ rộng) |
| JS | Không |
| Setting | Không |

## 1. Quyết định: đặt độ rộng cho ứng dụng và Custom Liquid
- **Vấn đề.** `.home__wrapper` có `align-items: center`, nên khối không đặt độ rộng sẽ co theo nội dung, lệch lề với section khác.
- **Giải pháp.**
```css
.home__wrapper {
  --stf-local-s-home-width: calc(min(100%, var(--stf-page-width, var(--stf-container-xl))) - 2 * var(--stf-layout-padding));
  --stf-b-custom-liquid-width: var(--stf-local-s-home-width);
}
.home__wrapper > .shopify-app-block { width: var(--stf-local-s-home-width); }
```
Ví dụ: khung rộng hơn `--stf-container-xl` (1336px, khi chưa đặt `--stf-page-width`) thì độ rộng = 1336 trừ hai lần lề trang.
- **Ưu.** Khớp lề của `apps` và section Custom Liquid; Custom Liquid được chỉnh qua nút công khai, không định kiểu class của file khác.
- **Nhược.** Chỉ hai loại khối này có độ rộng; khối `@theme` khác vẫn co theo cách của chúng.
- Khoảng cách giữa các khối là `gap: var(--stf-space-20)` có sẵn.

`@theme` đã nhận mọi block công khai, nên **không** khai thêm `custom-liquid` ở đây.

## 2. Khả năng truy cập và hiệu năng
Không thêm landmark, chữ hay script. Khối Custom Liquid để trống trong `home` in 0 phần tử (AC-T01-02-N2, Chromium).

## 3. Phạm vi ảnh hưởng
Nơi merchant thêm section "Home". **Chưa kiểm:** ứng dụng thật, Firefox, WebKit.

## 4. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Thêm Custom Liquid có chữ và một khối ứng dụng (hoặc `div.shopify-app-block` giả): hai khối rộng bằng nhau.
3. 320 px: `scrollWidth` = 320.
4. Editor: Add block có mục ứng dụng.

Cập nhật tài liệu này khi: đổi danh sách `blocks`, độ rộng, hoặc section được đặt vào template.

## Câu hỏi mở
- Mục đích của section `home` và có giữ không: chưa được ghi nhận (chủ dự án).
- Class `home__wrapper` theo tên cũ (không có tiền tố `s-`) trong khi biến mới theo CLAUDE §5.1: đổi trong đợt refactor.
