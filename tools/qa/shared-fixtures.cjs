/**
 * shared-fixtures.cjs: file dùng chung -> trang thử phải nghĩ tới khi sửa file đó (người dùng "Đồng ý" 2026-12-28).
 * preflight.cjs đọc bảng này: task sửa file trong bảng mà không nêu tên một trang (để thử, hoặc kèm lý do bỏ) thì FAIL.
 * Mỗi trang là MỘT tình huống khác nhau; đừng liệt kê mọi trang có dùng file. Tên = file trong templates/, bỏ ".json".
 * Lỗi lọt vì thiếu tình huống: thêm trang của tình huống đó vào đây.
 */
const SLIDES = {
  'index.qa-slideshow': 'slideshow thường',
  'index.qa-slideshow-video': 'slide video: nút phát/dừng nằm cạnh hàng dấu',
  'index.qa-slideshow-controls-all': 'các kiểu, vị trí hàng điều khiển',
};
const CAROUSEL = {
  ...SLIDES,
  'index.qa-announcement-bar': 'carousel trong thanh thông báo',
  'collection.qa-quick-view': 'carousel trong xem nhanh',
  'product.qa-main-product': 'gallery sản phẩm',
};
const CARD = {
  'collection.qa-main-collection': 'lưới, bộ lọc',
  'collection.qa-quick-view': 'xem nhanh từ thẻ',
  'cart.qa-main-cart': 'thẻ gợi ý trong giỏ',
  'index.qa-home-h2-tabs': 'thẻ nạp theo tab ở trang chủ',
};
const BUY = {
  'product.qa-product-buy-buttons': 'khu mua thường',
  'product.qa-blocks-twice': 'hai khu mua trên một trang',
  'product.qa-no-quantity': 'không có ô số lượng',
};
const DIALOG = {
  'index.qa-overlay-dialog': 'các kiểu hộp thoại',
  'index.qa-header-layouts': 'ngăn menu, chọn quốc gia',
  'collection.qa-main-collection': 'hộp thoại bộ lọc',
  'product.qa-action': 'hộp thoại trong trang sản phẩm',
};
const VIDEO = {
  'index.qa-home-h1c': 'section Video',
  'index.qa-home-h3-gallery': 'video trong bộ đồ',
};
const CART = {
  'cart.qa-main-cart': 'giỏ có hàng',
  'cart.qa-cart-tools': 'ghi chú, sửa dòng, mã giảm giá',
};

module.exports = {
  'snippets/carousel.liquid': CAROUSEL,
  'assets/carousel-slider.js': CAROUSEL,
  'snippets/slide-frame.liquid': SLIDES,
  'blocks/_slide-video.liquid': SLIDES,
  'sections/slideshow.liquid': SLIDES,
  'snippets/product-card.liquid': CARD,
  'assets/product-card.js': CARD,
  'snippets/product-form.liquid': BUY,
  'assets/product-form.js': { ...BUY, 'collection.qa-quick-view': 'form trong xem nhanh' },
  'snippets/overlay-dialog.liquid': DIALOG,
  'assets/overlay-dialog.js': DIALOG,
  'assets/video-player.js': VIDEO,
  'snippets/video-source.liquid': VIDEO,
  'snippets/scroll-row.liquid': {
    'index.qa-home-h2-tabs': 'hàng cuộn trong tab',
    'cart.qa-main-cart': 'hàng cuộn trong giỏ',
    'product.qa-complementary': 'gợi ý mua kèm',
  },
  'snippets/cart-line-item.liquid': CART,
  'assets/cart-drawer-update.js': CART,
  'snippets/button.liquid': {
    'index.qa-equal-buttons': 'hai nút cạnh nhau, chữ dài',
    'index.qa-forms': 'nút trong form',
    'cart.qa-main-cart': 'nút thanh toán',
  },
  'snippets/rich-text.liquid': {
    'index.qa-rich-text': 'mọi kiểu nội dung',
    'index.qa-sec-rich-text': 'mẫu thử chèn mã',
  },
};
