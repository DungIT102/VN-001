# Viết section và thành phần có hành vi bằng autonomous custom element (light DOM)

> Người dùng yêu cầu 2026-12-25. Quy tắc rút từ slideshow của theme (`sections/slideshow.liquid`, `snippets/carousel.liquid`, `assets/carousel-slider.js`) và tài liệu shopify.dev "Integrate sections and blocks with the theme editor". Đọc file này là đủ, KHÔNG cần mở lại slideshow. js-builder, liquid-builder, code-reviewer, refactor và theme-lead dùng.

## 1. Khi nào dùng
| Section hoặc thành phần | Cách viết |
|---|---|
| Có JS dù chỉ một hành vi (đổi trạng thái, `fetch`, hẹn giờ, observer, phản ứng với theme editor) | **BẮT BUỘC** autonomous custom element, light DOM |
| Nền tảng gốc làm đủ (`<details>`, `<dialog>`, `popover`, scroll-snap, CSS) | HTML và CSS thuần, KHÔNG bọc custom element |
| Chỉ hiển thị (rich-text, ảnh kèm chữ, banner tĩnh) | HTML thuần. Thẻ không có JS thì không có vòng đời nào để tận dụng, chỉ thêm node và một thẻ không có ngữ nghĩa |

Câu hỏi "có cần JS không" (`CLAUDE.md` §7) luôn đứng trước. Trả lời "có" thì không còn lựa chọn nào khác ngoài custom element: không script quét `document.querySelectorAll` lúc tải, không `{% javascript %}`, không nghe `shopify:section:load` để tự khởi tạo lại.

## 2. Vì sao: vòng đời khớp với theme editor
Trong editor, HTML của section được thêm, xóa, vẽ lại ngay trên trang đang mở; JS chạy lúc tải trang KHÔNG chạy lại (shopify.dev). Shopify yêu cầu dựng lại ở `shopify:section:load` và dọn ở `shopify:section:unload`. Custom element được trình duyệt tự làm cả hai:

| Việc xảy ra | Script thường phải tự làm | Custom element |
|---|---|---|
| Merchant đổi setting, section vẽ lại | nghe `section:unload` để dọn, `section:load` để dựng | phần tử cũ chạy `disconnectedCallback`, phần tử mới chạy `connectedCallback` |
| Thêm, xóa section hoặc block | như trên | như trên |
| Kéo đổi thứ tự section | nghe `section:reorder` | có thể ngắt rồi nối lại CHÍNH phần tử đó, nên `connectedCallback` phải chạy lại được (mục 4.3) |
| Section Rendering API, đổi biến thể, xem nhanh chèn HTML mới | gọi lại hàm khởi tạo ở từng nơi | tự nâng cấp khi vào DOM |
| Hai section cùng loại | tự tách trạng thái | mỗi phần tử một instance |

Vẫn phải nghe sự kiện editor cho việc vòng đời không biết: `shopify:block:select` (đưa khối được chọn ra trước), `shopify:section:select/deselect` (dừng, chạy tiếp tự động chạy).

**Vì sao autonomous, không phải customized built-in (`<div is="…">`):** Safari không hỗ trợ `is`.
**Vì sao light DOM, không shadow DOM:** `base.css`, token, preset chữ và `{% stylesheet %}` áp thẳng; `<label for>`, `aria-labelledby`, `aria-describedby`, `commandfor` nối được qua ranh giới thành phần; form gửi ô nhập bình thường; block, app block và CSS riêng của merchant vẫn hoạt động; HTML đã có từ máy chủ nên không JS vẫn đọc được. Cái mất: style không được cô lập, nên bù bằng tên class theo §5.1.

## 3. Markup (liquid-builder)
1. Máy chủ in ĐỦ nội dung bên trong thẻ; JS chỉ thêm hành vi. Tắt JS vẫn đọc, mua, đi link được. Nút chỉ có nghĩa khi có JS thì ẩn bằng CSS khi `:not(:defined)`, chừa chỗ sẵn để không xê dịch.
2. Thẻ bọc ĐÚNG vùng cần hành vi, nằm trong khung section của Shopify. `schema.tag` chỉ nhận một số thẻ HTML chuẩn, không đặt custom element ở đó.
3. Custom element mặc định `display: inline`, không có vai trò với trình đọc màn hình: CSS phải đặt `display` rõ ràng; ngữ nghĩa nằm ở phần tử chuẩn bên trong (`<ul>`, `<button>`, heading) hoặc `role` + tên đúng mẫu ARIA.
4. Setting truyền bằng `data-*` trên thẻ (`data-interval`, `data-autoplay`). Chuỗi dịch JS cần cũng truyền bằng `data-label-*`, không viết cứng trong JS.
5. Phần tử con JS cần tìm mang `data-<tên thẻ>-<vai trò>`. (carousel cũ chọn bằng class `.carousel__track`: KHÔNG chép kiểu đó, §5.1 mục 6.)
6. Thẻ `<script src="{{ '<tên>.js' | asset_url }}" type="module">` hoặc `defer` đặt cạnh thẻ, chỉ khi cần (carousel một slide không nạp JS). Tên file = tên thẻ.
7. Mọi `id` gắn `section.id` hoặc `block.id`.

## 4. JavaScript (js-builder)
1. **Đăng ký một lần:** `if (!customElements.get('ten-the')) customElements.define(…)`. Script thường: đặt cả `class`, `const` trong nhánh đó (bài học J3).
2. **Không làm gì trong `constructor`:** lúc đó chưa chắc có con hay thuộc tính. Mọi việc bắt đầu ở `connectedCallback`.
3. **`connectedCallback` chạy được nhiều lần trên cùng một phần tử:** đặt lại trạng thái đầu, đọc trạng thái thật từ DOM, tạo `AbortController` MỚI. Đang có request dở lúc bị dời thì chạy lại (J9).
4. **Một `AbortController` cho mọi listener và `fetch`:** listener nào cũng nhận `{ signal }`, kể cả gắn vào `document`, `window`, `matchMedia`.
5. **`disconnectedCallback` trả hết những gì `signal` không dọn được:** `clearTimeout`, `observer.disconnect()`, thuộc tính đã sửa trả về như máy chủ in, hiệu ứng dang dở. Chạy được cả khi `connectedCallback` đã thoát sớm (dùng `?.`).
6. **Thoát sớm khi không có việc:** thiếu phần tử bắt buộc, hoặc chỉ có một mục, thì `return` trước khi gắn gì.
7. **Chỉ tìm trong mình:** `this.querySelector`, không `document.querySelector`. Lồng nhau cùng loại thì lọc bằng `closest`.
8. **Trạng thái nằm trên phần tử, CSS lo giao diện:** JS chỉ ghi `data-*`, `aria-*`, biến CSS `--stf-local-…`; thời lượng, easing ở CSS; nghe `animationend` để dọn (§6). Tôn trọng `prefers-reduced-motion`, nghe cả lúc nó đổi.
9. **Observer thay sự kiện cuộn:** `IntersectionObserver` cho "đang thấy", dừng việc chạy nền khi ra khỏi màn hình hoặc tab bị ẩn. Chỉ đọc layout ở một chỗ, đọc hết rồi mới ghi.
10. **Theme editor:** nghe `shopify:block:select` trên `document` với `signal`, so HAI chiều (`slide.contains(target) || target.contains(slide)`) vì Shopify bọc khối bằng thẻ riêng (J11). Khối được chọn thì hiện ngay, không hiệu ứng, và dừng tự chạy. `Shopify.designMode`: không tự chạy.
11. **Giao diện công khai nhỏ, có ghi chép:** phương thức hoặc thuộc tính cho thành phần khác dùng (carousel: `go(index)`, `index`, `slides`) và sự kiện tùy biến nổi bọt; không cho ai đọc DOM bên trong.
12. **Tương tác trước khi file nạp xong:** nếu làm được thì phải giữ và phát lại (J5).
13. **Một trách nhiệm:** hành vi thứ hai không liên quan thì thành element khác (`slide-video` tách khỏi `carousel-slider`). `connectedCallback` chỉ gọi các hàm con có tên; hàm ≤ ~40 dòng. (carousel cũ dồn ~70 dòng vào `connectedCallback`, đặt tên cờ là `f`: KHÔNG chép.)

## 4b. JS nằm ở file riêng (người dùng chốt 2026-12-25)
- Mỗi custom element MỘT file `assets/<tên thẻ>.js`; không viết JS thẳng trong section, block, snippet, không `{% javascript %}`. Ngoại lệ phải ghi lý do trong kế hoạch.
- **Được:** trình duyệt lưu lại, trang sau không tải lại; hai instance vẫn chỉ tải một lần; `type="module"` hoặc `defer` không chặn hiển thị; trang không có section thì không tải; kiểm và sửa ở một nơi. **Mất:** thêm một request ở lần đầu; hành vi có sau nội dung một nhịp, nên nội dung phải dùng được ngay từ HTML và thao tác sớm phải được giữ lại (mục 4.12).
- **Tách theo THỜI ĐIỂM cần dùng, không tách cho nhỏ:** phần cần ngay ở file chính; phần nặng chỉ cần khi khách bấm (xem 3D, sửa dòng giỏ, xem nhanh) ở file thứ hai, nạp bằng `import()`. Không cắt một hành vi thành nhiều file cùng tải lúc mở trang: thêm request mà không bớt byte (`CLAUDE.md` §0.5 mục 6).
- Logic giống nhau ở từ hai element: đưa vào một module chung rồi `import`, không chép. Script thường gọi `import()` thì dùng `new URL(src, location.href)` (bài học J1).

## 5. Khung mẫu
```js
if (!customElements.get('content-rotator')) {
  customElements.define('content-rotator', class ContentRotator extends HTMLElement {
    connectedCallback() {
      this.items = Array.from(this.querySelectorAll('[data-content-rotator-item]'));
      if (this.items.length < 2) return;

      this.controller = new AbortController();
      this.index = Math.max(this.items.findIndex((item) => !item.hidden), 0);
      this.listen();
      this.observe();
    }

    disconnectedCallback() {
      this.controller?.abort();
      this.observer?.disconnect();
      this.controller = this.observer = null;
    }

    listen() {
      const { signal } = this.controller;
      this.querySelector('[data-content-rotator-next]')?.addEventListener('click', () => this.go(this.index + 1), { signal });
      document.addEventListener('shopify:block:select', (event) => this.showSelectedBlock(event.target), { signal });
    }

    observe() {
      this.observer = new IntersectionObserver(([entry]) => this.toggleAttribute('data-in-view', entry.isIntersecting));
      this.observer.observe(this);
    }

    // Shopify wraps each theme block, so the event target can be the parent of the item
    showSelectedBlock(target) {
      const index = this.items.findIndex((item) => item.contains(target) || target.contains(item));
      if (index >= 0 && this.contains(target)) this.go(index);
    }

    go(index) {
      this.index = (index + this.items.length) % this.items.length;
      this.items.forEach((item, i) => { item.hidden = i !== this.index; });
      this.dispatchEvent(new CustomEvent('content-rotator:change', { bubbles: true, detail: { index: this.index } }));
    }
  });
}
```

## 6. AC phải có trong task (task-planner), cách kiểm (code-reviewer, functional-qa)
- **CE1** Tắt JS và chặn file JS: nội dung chính đọc được, 0 nút chết.
- **CE2** Giả lập editor: gỡ phần tử, chèn HTML mới 3 lần: chức năng chạy, mỗi thao tác xử lý đúng MỘT lần.
- **CE3** Dời CHÍNH phần tử sang chỗ khác 3 lần (đổi thứ tự section), gồm lúc đang có request: vẫn chạy, không nhân đôi.
- **CE4** Gỡ khỏi trang: 0 hẹn giờ, 0 observer, 0 listener trên `document` còn chạy.
- **CE5** Hai instance cùng trang độc lập; `id` không trùng.
- **CE6** Chọn khối trong editor thật thì khối hiện ra; bỏ chọn thì chạy tiếp.
- **Đọc code (P1 nếu file mới):** thiếu guard `get`, listener không có `signal`, gắn ở `constructor`, `document.querySelector` cho phần của mình, thiếu `disconnectedCallback` khi có hẹn giờ hoặc observer, dùng shadow DOM hay `is=` mà kế hoạch không nêu lý do. **P2:** chọn phần tử bằng class, bọc custom element quanh section không có JS.

File cũ chưa theo chuẩn chỉ đổi trong đợt refactor (`refactor.md`), không sửa lẻ.
