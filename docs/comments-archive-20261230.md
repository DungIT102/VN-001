# Ghi chú gốc trước khi rút còn 2 dòng (2026-12-30)

## sections/announcement-bar.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .announcement-bar: background: the color-scheme class (FR-AB-1 will add the two brown schemes); text-align centers the one-line bar; type comes from .body-lg in the markup
  - .announcement-bar (--stf-local-s-announcement-bar-side): FIX-77. On phones with enlarged text the rem side columns and buttons took 240px of a 320px screen; the viewport now caps the width of the side columns and the chevron, and both sides of the pause button (the carousel variable sets width and height): 11.25vw is 36px at 320px, the chevron and its column are 2/3 of it = 24px (size-24 / size-36), so nothing changes at the normal text size from 320px up. --stf-carousel-button-size (public variable of carousel) carries the cap to the pause button
  - .announcement-bar > .announcement-bar__item: single notice from 48em: the p sets the bar height (2 x space-8 + line). Phones: space-4 keeps a one-line p under 36px (space-8 gave 37px, taller than the slides) and wrapped headings still get room
  - .announcement-bar > .announcement-bar__more: from 48em a single notice already shows heading and text, so its chevron (and tab stop) is hidden; the child selector leaves the slide chevrons
  - .announcement-bar__slide, .announcement-bar:has(> .announcement-bar__item): phones: arrow-wide empty column | text | arrow, so the chevron stays at the end edge whatever the heading length and the heading stays centered; minmax(0, 1fr) lets long headings wrap; :has matches the single notice only; min-height keeps a single notice without a chevron as tall as the slides
  - .announcement-bar:has(> .announcement-bar__more): single notice: 36px side room = the pause column, so its chevron lines up with the slide chevrons
  - .announcement-bar__item, .announcement-bar__more: explicit cells: the empty first column has no element; no start margin on the chevron or it leaves the column edge
  - .announcement-bar__slide .announcement-bar__item: from 48em: inline in the slide so the chevron sits on the last text line (on phones the slide is a grid, so display has no effect here)
  - .announcement-bar__slide: the track stretches every slide to the tallest one: center the text and chevron in the shorter ones (block from 48em, grid on phones; align-content works on both)
  - .announcement-bar__link: a overrides base.css a (accent color); underline only on hover/focus (non-color cue, paint only)
  - @media (hover: hover): hover only on hover-capable pointers: no sticky underline after a touch
  - MOVE→text-style-presets: .announcement-bar__heading — FR-AB-3: uppercase, bold, wide tracking
  - .announcement-bar__text: phones show the heading only so the bar stays one short line (the text stays in the modal list); the heading drops its end margin there to stay centered
  - .announcement-bar__more: 24px wide x 36px tall hit area around a 12px glyph; in a slide from 48em: 8px margin + the inline space + 6px inset = ~16px gap to the text
  - .announcement-bar .carousel__pause:focus-visible: the pause button touches the viewport edge, an outer ring would lose its end side
  - .announcement-bar__more:focus-visible: the track clips (overflow) and is as tall as the button: draw the ring inside the box so all 4 sides show (base.css ring is offset 2px outward)
  - .announcement-bar .carousel--bar:has(> .carousel__controls): mobile: symmetric columns (empty one mirrors the pause button) keep the text centered; gap 0 because the carousel gap would unbalance the hidden arrows
  - .announcement-bar .carousel--bar:has(> .carousel__controls): mirror | gutter | prev | track | next | gutter | pause. prev..next span the centered page width; the track takes its max first, then the equal 1fr gutters (arrows at the frame edges, pause at the viewport edge, text centered). A narrow viewport leaves 0 gutters: prev | track | next | pause side by side
  - .announcement-bar .carousel--bar .carousel__prev: restores .carousel__button display after the mobile hide
  - .announcement-bar .carousel--bar .carousel__next: same as prev
  - .announcement-bar__list: modal list: 720px column, rules between items only
  - .announcement-bar__list: base.css only zeroes margin: the column needs centering
  - .announcement-bar__list: ul default padding
  - .announcement-bar__list: the modal sits inside the centered bar and inherits its text-align
  - .announcement-bar__list-heading: type from .heading-xl; uppercase is the design (the preset's text-transform is none unless a setting sets it)
  - .announcement-bar__list-link: type from .body-md
  - .announcement-bar__list-link: target >= 24px high
  - .announcement-bar__list-link: overrides base.css a accent
{% endcomment %}
~~~~

## sections/cart-drawer-empty.liquid

~~~~text
{%- comment -%}
  Suggestions for the empty cart drawer. No preset and no template uses it: cart-drawer-empty.js requests it with
  ?section_id=cart-drawer-empty when the empty drawer opens, so no other page carries this markup.
  A collection without an image shows the one of its first product (featured_image); with neither, the media box
  stays empty, so every row has the same shape.
{%- endcomment -%}
~~~~

## sections/cart-drawer-empty.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .s-cart-drawer-empty: inserted under the message, so it only adds space above itself. Long unbroken names wrap through the overflow-wrap inherited from the dialog body
  - .s-cart-drawer-empty__collection: the transparent border is the row boundary in forced colors
  - .s-cart-drawer-empty__title: with enlarged text the basis (rem) no longer fits beside the picture, which then drops to its own line at the end of the row, so the name keeps the full width
  - .s-cart-drawer-empty__media: a fixed square, kept when there is no image; > img because image_tag prints no class here
{% endcomment %}
~~~~

## sections/cart-drawer.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .cart-drawer__content: Body/footer padding, scroll, sticky footer and close button come from overlay-dialog; only content here.
  - .cart-drawer__content:has(+ [data-cart-apps]): with an app area the content must not fill the body, or the area would sit below the fold
  - .cart-drawer__content:has(+ [data-cart-apps], [data-cart-empty]): with suggestions the message and button also start at the top, before anything is loaded, so inserting the block moves neither
  - .cart-drawer__content:has(.cart-drawer__items) ~ .cart-drawer__more: a filled cart hides the loaded suggestions; ~ because the app area can sit in between
  - .cart-drawer .overlay-dialog__body: the scroller belongs to overlay-dialog, which has no knob for it; without a reserved gutter the classic scrollbar that comes with the suggestions shifts the centred message sideways
  - .cart-drawer__content[aria-busy='true']: Cart update in flight (set by cart-drawer-update.js): keep size and pointer events so rapid clicks still work.
  - .cart-drawer__content[aria-busy='true'] .cart-line-item__media: Dim product images only (decorative, no text contrast impact); text stays full opacity for axe.
  - .cart-drawer__items: ul[role=list] in base.css resets padding, so use margin
  - .cart-drawer__empty-message: a p does not get the balance that base.css gives h1-h6
  - .cart-drawer__empty .button: FR-CD-2: design button width 210 = 200 + 10 (no token); button snippet is not edited
  - .cart-drawer__footer: keeps the space between the tools row, the money rows and the buttons
  - .cart-drawer__footer max-height: with enlarged text the footer would push Checkout off screen; capped to 45 of the viewport it scrolls and the line list keeps room. The side and top padding keep focus rings unclipped
  - .cart-drawer__footer scroll-padding: a tool button reached with Shift+Tab keeps its ring inside the scrollport
  - .cart-drawer__actions: sticky so Checkout stays visible while tools and summary scroll. In a footer shorter than 148 + 24 (rem, so enlarged text) the row sinks by the difference, leaving room for the three line note error and the Order note button. Its bottom padding replaces the footer one
  - .cart-drawer__actions:has(:focus-visible): a sunk row is not scrolled into view by focus, so keyboard focus lifts it whole; :focus-visible keeps it still under a pointer press
  - .cart-drawer__note-field + :not(:empty): the error line of the note sheet; empty it takes no room
  - .cart-drawer__summary: tighter rows than on the cart page so the line list keeps its height on short phones
  - .cart-drawer__note-field: field of the note sheet; --stf-input-border, base.css sets only color, background and resize on textarea. The 16px floor for iOS comes from base.css
  - .cart-drawer__actions > *: View cart and Checkout share one row and wrap when a button would get narrower than 148; the button knob keeps a 44 target
{% endcomment %}
~~~~

## sections/cart-line-edit.liquid

~~~~text
{%- comment -%}
  Options of one cart line. Not placed in templates: fetched by script as <line url>&section_id=cart-line-edit, then with
  option_values=<ids> instead of variant after a change, and inserted into the dialog of snippets/cart-line-edit-dialog.liquid.
  The form has no action: it only works with script, and Shopify refuses a hand-written cart form that has one.
{%- endcomment -%}
~~~~

## sections/cart-line-edit.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .s-cart-line-edit__form: auto margin keeps Save at the bottom of the reserved height for a product with one option
  - .s-cart-line-edit__save: 44 px touch target whatever the button height setting
  - .s-cart-line-edit .s-cart-line-edit__save:disabled: the label says "Sold out", so it must stay readable: no half opacity as in snippets/button.liquid. One class more than .button:disabled, so bundle order does not matter; in forced colors the browser paints it as a disabled button
{% endcomment %}
~~~~

## sections/collection-banner.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .collection-banner: aspect-ratio + content min height would otherwise widen the box past the viewport at 320px
  - .collection-banner[data-transparent-header-ready]: header floats over the banner: keep top content clear of it; applies to all positions: header overlays the top of short banners
  - .collection-banner--background_image: definite width stops max-height from shrinking the width through aspect-ratio
  - .collection-banner--background_image: banner never taller than one screen; aspect-ratio height is known before the image loads, so no CLS
  - MOVE→base.css: .collection-banner__overlay — --stf-opacity-60 (FR-CB-1)
  - .collection-banner__heading: beats base.css break-word: long words must not widen the shrink-to-fit column at 320px
  - MOVE→base.css: .collection-banner__description — --stf-measure-narrow (FR-CB-1)
  - .collection-banner__description a, .collection-banner__link: beats base.css a accent: contrast is measured against scheme text
{% endcomment %}
~~~~

## sections/collection-tab-cards.liquid

~~~~text
{%- comment -%}
  Product cards of the current collection for a tab of collection-tabs. Fetched by script only, through
  <collection url>?section_id=collection-tab-cards; it has no preset, so merchants cannot add it.
  A static request cannot read the parent section's settings: it prints up to 12 cards (the top of the
  products per tab range), and the script cuts them down, copies the image sizes and replaces the
  "tab-cards-scope" id prefix with the id of the tab, so ids stay unique on the page.
  No paginate: a ?page= parameter must not change the products.
{%- endcomment -%}
~~~~

## sections/collection-tabs.liquid

~~~~text
{%- comment -%}
  A row of collection tabs with the products of the first one. The other tabs are links to their collection
  until script upgrades them, then their cards come from the collection-tab-cards section.
  A section cannot read the settings of its blocks, so the first tab's collection is read from the
  blocks' captured output. The match keeps its quote, which escaped merchant text cannot contain.
{%- endcomment -%}
~~~~

## sections/collection-tabs.liquid

~~~~text
{% comment %}
  Public knobs (printed per section below): --stf-s-collection-tabs-columns (cards per row from 48em, default 4; 5 waits for 75em, below that the cards are too narrow to read),
  --stf-s-collection-tabs-media-ratio (image ratio for the arrow layer when the card ratio is "adapt").
  .s-collection-tabs: display block because a custom element is inline; --stf-parent-align is the contract header blocks read
  .s-collection-tabs__row (--stf-scroll-row-item): below 48em one card plus 0.2 of the next; the grid has 2 columns there
  .s-collection-tabs__tabs: "safe" keeps the first tab reachable on overflow; padding with the same negative inline margin keeps the focus ring inside the scroll box
  .s-collection-tabs__panels: the script holds the tallest height seen, so the page does not jump between tabs
  .s-collection-tabs__row: margin 0 undoes .scroll-row, the panels own the spacing (two classes beat it). --stf-scroll-row-dots-bleed: the position marks may use the section padding, 12 of them need it at 320px
  .s-collection-tabs__row--bordered, .s-collection-tabs__grid--bordered: listing gap "none" only, one line between cards; the clip hides the outer line (the card focus ring is inset, so it is not cut)
  .s-collection-tabs__message: minmax(0, 1fr), max-width on the text and the link, and anywhere, keep a long word from widening the page (base.css gives p break-word, which only breaks once the width is capped)
  .s-collection-tabs__panels:has(...) + .s-collection-tabs__view-all: a visible message already links to the collection, so "View all" would repeat it; hidden but keeping its place, so the page below does not move between tabs
  .s-collection-tabs[data-upgraded] .s-collection-tabs__panel: a panel that the script shows fades in; data-upgraded keeps the first one from fading at load; base.css ends it at once with reduced motion
  MOVE→base.css: .s-collection-tabs__grid--bordered (shared bordered grid, FIX-33)
{% endcomment %}
~~~~

## sections/contact-form.liquid

~~~~text
{% comment %}
  - ContactForm-<section id>: Shopify returns to this fragment after posting, so it sits on the form, the element that takes focus
  - autofocus on the status: only acts when the page comes back without the fragment; with one, the browser ignores it
  - data-state: "success" or "error". Every contact form on the page gets the same result from Shopify, so the styles use :target to show it only in the form that was sent; that is why the fields are still printed after success
  - pattern on the email: type="email" accepts a@b, but Shopify refuses it and returns only the message, so the name, email and phone would be lost; the browser adds the title to its own warning
{% endcomment %}
~~~~

## sections/contact-form.liquid

~~~~text
{% comment %}
  .s-contact-form: --stf-parent-align is the existing contract read by header blocks whose alignment is "inherit"
  .s-contact-form__form: target of the URL fragment after posting; the margin keeps it clear of the sticky header
  .s-contact-form__status, .s-contact-form__error: text keeps the scheme color; the shared error color drops to 1.57:1 on some schemes
  .s-contact-form__input[aria-invalid='true']: the thicker border and the message mark the error, not a color; the border takes the text color of the field
  .s-contact-form__fields: items align to the top, so an error under one field does not stretch its neighbor
  .s-contact-form__submit: 44px touch target also when the button size of the theme is 40px
  .s-contact-form__terms: full width, so a long pasted address wraps instead of widening the centered row
  body:has(...): another contact form on the page was the one sent, so this one goes back to its untouched look; its own rule, because a browser without :has() drops it whole and must keep the rules above
{% endcomment %}
~~~~

## sections/countdown-timer.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .countdown-timer: Mobile first: 2 hàng căn giữa (heading + nút / timer). Màu nền, chữ do class color-scheme-* trên root.
  - .countdown-timer: ~42px thiết kế: token gần nhất (lệch P2); nút cao hơn thì thanh cao theo
  - .countdown-timer__start: ~26px thiết kế → space-24 (lệch P2)
  - .countdown-timer__button :is(.text-link__label, .button__label): Nhãn nút in hoa: đặt trên label vì .text-link/.button tự đặt text-transform trên thẻ gốc
  - .countdown-timer__button.text-link: only the text link; touch target of at least 24px (.text-link has only 4px of block padding). Not for .button: its min-height is the theme button size
  - .countdown-timer__button.text-link--underline: Gạch chân sát chữ: bỏ đệm dọc + min-height của hộp (border ở đáy hộp); vùng chạm mở bằng ::before, 4px mỗi phía để không phủ phần tử kề (gap hàng 4px)
  - .countdown-timer__clock: 1 dòng khi đủ chỗ; nhãn dài (de/fr) thì xuống dòng thay vì tràn (WCAG 1.4.10)
  - .countdown-timer__clock: ~10px quanh dấu ":" ở desktop, co lại ở 320
  - .countdown-timer__item: cặp số + nhãn không tách đôi
  - .countdown-timer__value: đổi số không đổi bề rộng ô: CLS 0
  - @media (hover: hover): Nút dừng: hover = viền mảnh currentColor (không opacity); .text-link/.button đã có hover riêng nên không lặp
  - .countdown-timer__toggle:hover: base.css reset button không đặt radius
  - @media (forced-colors: active): Forced-colors: viền hệ thống để thấy vùng nút (box-shadow bị bỏ); icon stroke/fill currentColor -> ButtonText
  - countdown-timer:not(:defined) .countdown-timer__toggle: Giữ chỗ nút dừng trước khi JS nâng cấp element: visibility, không display/hidden (tránh xê dịch)
  - .countdown-timer: khoảng giữa start và end (trước 4px, dính chữ)
  - .countdown-timer: lề ~27/30px thiết kế → space-28 (lệch P2)
  - .countdown-timer__end: Timer xuống hàng dưới khi tắt inline
{% endcomment %}
~~~~

## sections/featured-collections.liquid

~~~~text
# Same breakpoints and page padding as product-recommendations: 3 cards from 48em, 1 card and part of the next below.
  # Beside: from 75em the row takes 3 of the 4 columns.
  # sizes cannot read var(): keep these px in step with the page padding tokens.
~~~~

## sections/featured-collections.liquid

~~~~text
# Only an image that can be the LCP is eager: the first card at most (on phones only it is fully in view).
  # The card gives fetchpriority="high" to index 1, so only the first section counts from 1; the others count from 2.
  # None below section 3, nor below the main product image: 3 eager cards there cost mobile LCP 2.57s -> 3.48s, score 95 -> 89.
  # section.index is nil in the editor and static renders.
~~~~

## sections/featured-collections.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .featured-collections: same section spacing as product-recommendations; padding-inline = page padding token, keeps the sizes formula above in step
  - .featured-collections .featured-collections__row: 3 cards in view from 48em, 1 card and --stf-fc-peek of the next below; fewer cards than a row are centred. Ratio = the ratio passed to the card (portrait_3_4). Two classes beat .scroll-row margin; no heading = no gap above the row
  - .featured-collections__intro: heading, text and link of Beside; minmax(0, 1fr) lets long words wrap inside the column; the link keeps its own width (justify-self) so its underline stays under the label
  - .featured-collections--beside: from 75em one column of intro and three of row (3 cards in view, matches the sizes above); the script tag after the row is display: none and takes no cell
  - .featured-collections__intro + .featured-collections__row: stacked, same gap as under the Above heading; beside, one or two cards start next to the text instead of being centred away from it
{% endcomment %}
~~~~

## sections/image-with-text.liquid

~~~~text
{% comment %}
  .s-image-with-text: images run edge to edge on phones, rows sit inside the page width from 48em
  .s-image-with-text--*: sets only the public --stf-b-image-text-row-media-* knobs of the row block
  .s-image-with-text--alternate: every second printed row swaps sides
  .s-image-with-text--sticky from 48em: room is the extra scroll under the image; max keeps the whole image below the header while it is stuck
{% endcomment %}
~~~~

## sections/look-product.liquid

~~~~text
{%- comment -%}
  The product of the look window on a phone (assets/look-view.js). Not placed in templates: fetched by script as
  <product url>?section_id=look-product (optionally &variant=<id>) and inserted into the dialog. One select holds every
  variant; it has no name, the script writes the chosen id into the hidden input of the buying form.
  Like quick view it has no control for a selling plan, and product.variants stops at 250: an available product that
  needs a plan or has more variants links to its page instead of offering a form that could not buy it.
  Shopify documents a limit of 50 for a loop without paginate (a test store printed all 250), so the select paginates by
  250, which holds either way. The script's URL carries no page parameter,
  so the first page, which holds every variant of a product that gets a select, is always the one rendered.
{%- endcomment -%}
~~~~

## sections/look-product.liquid

~~~~text
{% comment %}
  .s-look-product: flex with wrap, not grid: with enlarged text the column beside the photo would be a few letters wide, so
  it drops under the photo. Only the phone window loads this section, so there is no query. The vw cap on the side padding
  keeps the column wide enough for a value with 200% text.
  .s-look-product__media: 144 px (the sizes attribute is computed for it), never over 40 percent of a narrow screen. On a
  narrow screen it gives width to the column, which keeps 12em beside it; with enlarged text that no longer fits, the
  photo stops at 5rem or more and the column (basis 11.5em, under the reserved 12em so that rounding cannot wrap it)
  drops below.
  .s-look-product__title: the h2 takes the body-lg preset class instead of the h2 size. anywhere, not the break-word
  of headings: a long word would otherwise widen the column past the window. Two classes, so that uppercase beats
  text-transform of .body-lg (base.css) whatever the order the style sheets load in.
  [aria-busy='true'] .s-look-product__price: while another variant loads (look-view.js marks the column) the price of the
  one before is hidden and keeps its place. The box is this section's own, so the class of product-price is not styled.
  .s-look-product__select: no frame by design, forced colors get one back. It keeps the scheme ground, which the open list
  of some browsers takes over. field-sizing keeps the chevron beside the value where supported; the end padding keeps a
  long name clear of the chevron, which lets presses through; the vw caps on that padding and on the icon leave the value
  its room with enlarged text.
{% endcomment %}
~~~~

## sections/main-article.liquid

~~~~text
{%- comment -%}
    Not the structured_data filter: it reports the creation date as datePublished, wrong for scheduled or backdated
    posts. Required keys come last, so a missing optional key leaves no trailing comma. The replace keeps a
    "</script>" typed in a title from closing the script.
  {%- endcomment %}
~~~~

## sections/main-article.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  .s-main-article__header, .s-main-article__column: the padding is added to the max width, so the text keeps the full container width
  .s-main-article__image: full bleed and never cropped (sizes is 100vw); the width and height attributes reserve its place
  .s-main-article__avatar: img or icon span
  .s-main-article__nav: fixed three columns, so the grid link stays in the middle and Next on the right when one side is missing; a side column is never narrower than its Prev or Next word
  .s-main-article__nav, __nav-link: the vw caps only act when large text on a narrow phone would push the row off screen; 15vw stays above a 44px target from 320px up
  .s-main-article__nav-direction: Prev and Next are single short words and must not be split
  .s-main-article__nav-link: overrides base.css a color
  .s-main-article__nav-title: on phones hidden like visually-hidden, so the link keeps the post title as its name; a max-width query avoids undoing all of it on wider screens
  .s-main-article__date, .s-main-article__author-name, __nav-direction, __nav-title: fixed uppercase, as in the reference and the blog cards; set on the elements because the text preset classes set text-transform themselves
{% endcomment %}
~~~~

## sections/main-blog.liquid

~~~~text
{% comment %}
  .s-main-blog__inner: page width and padding are what the image sizes of article-card assume, with the 32px column gap
  @media (scripting: enabled): without script the buttons would do nothing, so the page looks like a blog without a filter: no row, no hairline, no line kept for the error
  .s-main-blog__featured + blog-filter: hairline only when a featured post sits above the filter row
  .s-main-blog__filter-error: one line is always kept, so the list does not move when the message comes or goes
  blog-filter:not(:defined) .s-main-blog__filter: no component yet: the buttons cannot be seen or focused, the row keeps its place
  .s-main-blog__filter-button: the filter in use is underlined as well as darker (still visible in forced colours); 44px target
  blog-filter .s-main-blog__filter-more: the element name is there to win over the display of .button whatever the order of the bundle; the top margin is the one of the pagination it replaces
  [data-blog-filter-results]: blog-filter.js sets the hold, so that a shorter list does not pull the page up. While it is not set, min-height is auto
  [data-blog-filter-results][aria-busy='true']::after, .s-main-blog__filter-more[aria-disabled='true']::after: loading bar on the top edge of what is waiting; at View more the top of the list is off screen. Nothing is dimmed: secondary text on the brown scheme is 4.63:1. It starts late, so fast responses do not flicker. A border in the text colour stays visible on the hover background and in forced colours. With reduced motion base.css ends the animation and the bar stays full width
{% endcomment %}
~~~~

## sections/main-cart.liquid

~~~~text
# Suggestion images: only the first card of the first row may load early (it can be the LCP).
  # section.index is nil in section renders; a comparison with nil is false, so that case stays eager without priority.
  # _collection-card gives fetchpriority="high" to index 1, so only a top section counts from 1; the others count from 2.
~~~~

## sections/main-cart.liquid

~~~~text
{% comment %}
  .main-cart__head: no image column (--stf-cli-media exists only on .cart-line-item), its first column equals image + gap + name of a line.
  .main-cart: padding-top 80 (padding, so it is not collapsed out of the section box) and title margin-bottom 56 give the design's 89 / 70 px measured to the glyphs (line-height 56 adds about 10 px each side). min-block-size 100svh: removing the last line swaps the content for the short empty state (cart-drawer-update.js), the page shrinks and the footer jumps up (CLS 0.108 at 1440, 0.284 at 375); a viewport-high floor keeps the footer below the fold so it does not move. No token has a viewport unit (same precedent as slideshow.liquid), svh so the mobile address bar does not resize it.
  @container 37.5rem (600px): image 88 + name 140 + quantity col 200 + total col 100 + 3 gaps of 24. The quantity col holds the stepper 106 + edit 32 + remove 32 + 2 gaps of 8 = 186 on one row.
  .main-cart .cart-line-item__actions, .main-cart__head: no centring in the quantity col. Lines with and without the edit button have different widths, so the stepper starts at the column edge on every line, under the "Quantity" heading.
  .main-cart__lines: container, so the 3-column line follows the table width, not the viewport (the table is only ~276px wide at 768 beside the summary).
  .main-cart .cart-line-item: two classes to beat the snippet (bundle order is not guaranteed); it restates the narrow layout because the snippet switches to its own 3 columns at 48em.
  .main-cart .cart-line-item__info: display contents hands name, variant and actions to the line grid so Quantity and Total line up per column.
  .main-cart__form: one minmax(0) column below 48em, so the summary's min-content cannot widen the page when text is enlarged. 48em = 768px (token breakpoint); summary 35% clamped to 384-480 (design 416, spec 13 items 1-2). The 55% and 9% caps only act on enlarged text, where the rem sizes would leave no room for the lines.
  .main-cart .cart-line-item columns: same as cart-line-item, the image gives way before the text column.
  .main-cart__summary: padding 24 on mobile, 40 from 48em (design 40). The 10% cap only acts on enlarged text, so Checkout stays inside the border.
  .main-cart .quantity-input__button: without script the buttons do nothing, so hide them (the number field still works).
  .main-cart .main-cart__update: with script the stepper updates the cart, Update is only for no-script.
  .main-cart__content[aria-busy='true']: same rule as cart-drawer.liquid:111-118, proposal: merge into cart-line-item (backlog). Only the image dims, text keeps opacity 1 (contrast), no pointer-events none so quick repeated clicks work; reduced motion is handled by base.css.
  .cart-line-item__error: no rule here, the snippet already spans all columns (grid-column 1 / -1) and the media spans two rows, so the message auto-places on its own row below at every width.
  [tabindex='-1'] on .main-cart__empty-message: base.css already removes the outline for programmatic focus on non-interactive elements and keeps :focus-visible, nothing to add.
  .main-cart__shipping: capped so the sentence and its bar read as one unit under the centred title instead of spanning the page.
  .main-cart:has(.main-cart__suggestions): an empty cart with suggestions tightens the top spacing so the first row shows without scrolling; without suggestions the empty state is unchanged.
  .main-cart .main-cart__suggestions: two classes beat the .scroll-row margin.
  .main-cart .main-cart__collection, .main-cart .main-cart__product: 2 cards per row (products 4 from 48em), gap = the scroll-row default space-8; keep in step with collection_sizes and product_sizes.
{% endcomment %}
~~~~

## sections/main-collection.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet). The Filter and sort buttons, and the divider before the size control,
  are styled in facet-buttons; the panel, the menu and .main-collection__results in facet-dialogs:
  - .main-collection__toolbar: block 16 + 44 button = 76 (design ~73); inline 16 = design inset (26) minus grid margin (10): unmapped #5
  - .main-collection__size: Small only changes columns from 48em: below it the control would do nothing, so it is hidden
  - .main-collection__size-icon path: not selected = outline glyph in secondary text colour; selected = solid glyph (shape change, not colour alone)
  - .main-collection__size-input: radio stays native and covers the label (click, focus ring); transparent so the icon shows through
  - .main-collection__count: hidden below 48em only when the Filter button exists (it carries the number there)
  - .main-collection__size-input[data-columns]: columns of the checked size; 2 to 5 is every value Liquid can print
  - .main-collection__empty-clear: overrides base.css a colour; underline stays from the UA link style
  - .main-collection__count: uppercase is fixed on purpose (the look measured before FIX-33); it no longer follows the menu text settings, which belong to the menu
  MOVE→base.css: .main-collection__grid--bordered, .product-recommendations__grid--bordered (khối viền lưới dùng chung, docs/foundation-requests.md FIX-33)
  - .main-collection__grid--bordered: class set by Liquid only when listing gap is "none" (--stf-border-thin used directly, the rule never runs otherwise): each cell draws only its end and bottom line, so two cells share ONE line; clip-path crops the last column and last row line at the grid edge (outer frame stays off); top and start insets are negative so nothing else is cut
{% endcomment %}
~~~~

## sections/main-page.liquid

~~~~text
{% comment %}
  .s-main-page--narrow, --wide: only change the local max width read by __inner; same three widths as the rich-text section
  Page content text: sn-rich-text--large of the rich-text snippet, so it reads at the body size of base.css
  Tables, images and iframes of the page content are fitted by the rich-text snippet and base.css
{% endcomment %}
~~~~

## sections/main-product.liquid

~~~~text
{% comment %}
  .main-product: 47% media column from 48em must equal the sizes hint in blocks/_product-media.liquid (47vw); change both together
  .main-product: gap 64 = nearest token to the design 90 (CM17, no token)
  .main-product__info > :where(…) ~ [data-product-region='info']: smallest space between info blocks, for orders such as price above title. The default order keeps its own 8, 12 and 16 because margins collapse. :empty keeps blocks without content out; :where lets the 24 of the next rule win
  .main-product__info > .shopify-app-block: app blocks get the common spacing wherever they are placed. Kept apart from the next rule on purpose: a browser without :has() drops a whole selector list that contains it, and app blocks would lose their spacing
  .main-product__info > :not(…) + :is(…): the picker, the buy buttons and the info blocks have no space above of their own, so they get it after any other block. Not after an info block (the line brings 32) nor after the picker (its options or fit guide end with 24 to 28; more would move the buy buttons). Margins only, so an empty block takes no room
  .main-product__info > [data-product-region='info']:has(+ …): the line under each run of info blocks sits on the last one, even an empty one, and only when something follows; 24 above + 32 below = spec 30..40 and 31..36 (nearest tokens, CM17)
  .main-product__info > [data-status]:first-child + *: whatever block comes first starts at the top of the column; :first-child makes it outrank .product-perks[role='list'] whatever the bundle order
  .main-product__info (--stf-b-custom-liquid-margin-top): Custom Liquid gets the same spacing as app blocks
  .main-product__info: min-width 0 lets the grid item shrink so wrapping option rows stay inside the column
  .main-product--grid: grid layout (PRD-19a). Full-bleed section, images flush under the header, the info column carries its own padding. Columns 55% from 48em and 70% from 75em (70% at 768 leaves about 180px for the form) must equal grid_half_sizes / grid_full_sizes in blocks/_product-media.liquid; change both together
  .main-product--grid .main-product__info: sticky by the bottom edge with align-self end: a short column is as tall as the viewport minus the header (--stf-sh-height written by the sticky header, fallback --stf-size-56) so it holds under the header; a tall column scrolls with the page until its end is visible (a fixed top would hide the end)
  .main-product--grid .main-product__info (z-index): sticky makes a stacking context, so the sections after the product would paint over the fixed buy bar (PRD-19d) that lives inside this column; one above raised, because a later slideshow raises its controls to that level
{% endcomment %}
~~~~

## sections/main-search.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .main-search: implicit auto track grows to min-content of long words
  - .main-search: inherited by title, count, links, card title and price
  - .main-search__results: cards keep their own height
  - .main-search__link: Links keep the UA underline on purpose: /search has no design yet and in-content links should not rely on color alone.
  - .main-search__link: touch target >= 44
  - .main-search__link: overrides base.css a accent color
  - .main-search__link: design requires uppercase; overrides preset tt-body
  - .main-search__page-link, .main-search__empty-clear: overrides base.css a accent color; touch target >= 44 (the short label of __empty-clear also needs side padding)
  - .main-search__facets, .main-search__results-area: same 24px rhythm as .main-search, which spaces the same content when there is no toolbar. A flex column, not a grid: while results load the area keeps its old height, and grid rows would stretch to fill it
  - .main-search__toolbar .main-search__count: a line of its own below 48em, the rest of the row from 48em. Its width never depends on its text, so a new count or a long search term cannot push the buttons. min-width: 0 because base.css p breaks long words but still counts them in the minimum width
{% endcomment %}
~~~~

## sections/media-columns.liquid

~~~~text
{% comment %}
  .s-media-columns: --stf-parent-align is the existing contract read by header blocks; no inline padding, images run edge to edge
  .s-media-columns__heading: the header block prints an empty box in the editor, so the block padding sits only on a box with content
  .s-media-columns--*: --stf-b-media-column-ratio is the public knob of the column block, portrait is its default
  .s-media-columns--swipe: 1.2 columns per screen leaves a part of the next one in view
  .s-media-columns__scroller: a negative outline offset keeps the focus ring inside the screen edges; while focused the list is layered under it, otherwise the positioned items paint over the ring
  .s-media-columns__list from 48em: 22% allows at most four tracks, auto-fit lets one to three items share the row
  .s-media-columns__scroller from 48em: it no longer scrolls; visibility hidden takes its tabindex out of the tab order while the visible list stays in the accessibility tree
{% endcomment %}
~~~~

## sections/newsletter-popup.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .newsletter-popup: uppercase via preset variables: read by h2, .body-* and .button without a specificity race
  - .newsletter-popup__secondary: Form field/button rules moved to snippets/newsletter-form.liquid. FR-CD-6: add error colour once a token exists
{% endcomment %}
~~~~

## sections/outfits.liquid

~~~~text
{%- comment -%}
  Outfits to buy together, one panel per block, with a row of tabs from two outfits up.
  Every panel is in the HTML; the tabs are links to the panel ids, so they work without script.
  A section cannot read the settings of its blocks, so names and ids are read from the blocks' captured
  output. The split marks keep their quote, which escaped merchant text cannot contain.
{%- endcomment -%}
~~~~

## sections/outfits.liquid

~~~~text
{% comment %}
  .s-outfits: display block because a custom element is inline; --stf-parent-align is the contract header blocks read.
  .s-outfits__tabs: wraps, so no name is off screen and no focus ring is clipped.
  .s-outfits [data-section-tab-panel]: under .s-outfits because other sections share the hook. scroll-margin leaves two rows of
  tabs in view above a targeted outfit; the sticky header is already covered by its scroll-padding-top on html.
  :not([data-upgraded]): without script the first outfit shows, or the one in the URL fragment; :has rules are apart
  so that a browser without :has keeps the others. The underline follows the target, up to max_blocks (6).
  [data-upgraded]: the script owns hidden and aria-selected.
  .s-outfits__notice:not(:empty): above the panels, so that a result is seen from the tabs. Empty, the notice takes no space
  but stays rendered, because it is a live region.
  .s-outfits--image-right: sets the knob of the _outfit block.
{% endcomment %}
~~~~

## sections/press-quotes.liquid

~~~~text
{%- comment -%}
  Quotes from the press, one panel per block, with a row of logos as tabs from two quotes up.
  Every panel is in the HTML; the tabs are links to the panel ids, so they work without script.
  A section cannot read the settings of its blocks, so names, ids and logos are taken from the blocks' captured output.
  Each mark starts with a "<" and a theme class: safe-rich-text and escape never let merchant text print one.
{%- endcomment -%}
~~~~

## sections/press-quotes.liquid

~~~~text
{%- comment -%}
  .s-press-quotes: display block because a custom element is inline.
  .s-press-quotes__tabs: wraps, so no logo is off screen and no focus ring is clipped.
  .s-press-quotes__tab::after: the mark of the open quote, drawn as a border so that forced colors keep it. Its width is
  --stf-local-s-press-quotes-mark: 0 on the other tabs. Logos are never dimmed.
  .s-press-quotes__panels: without :has() the quotes stay one below the other, because hiding them needs it.
  [data-section-tab-panel]: with :has(), all quotes share one grid cell, which is as high as the longest one, so changing
  quote never moves the page. visibility takes the others away from the Tab key and from screen readers.
  scroll-margin leaves the tabs in view above a targeted quote; scroll-padding-top on html covers the sticky header.
  [data-section-tab-panel][hidden]: the !important is needed to beat display: none !important of [hidden] in base.css;
  with that value a closed quote would leave the cell and the page would move.
  :not([data-upgraded]): without script the first quote shows, or the one in the URL fragment. The mark follows it, up to
  max_blocks (6). The script removes aria-current when it upgrades.
{%- endcomment -%}
~~~~

## sections/product-recommendations.liquid

~~~~text
# Card image sizes, same breakpoints as main-collection (48em grid, 75em desktop; page padding 20/24/32px).
  # sizes cannot read var(): keep these px in step with the page padding tokens.
  # Below 48em part of the next card shows, hence the extra .2 of a card in the divisor.
~~~~

## sections/product-recommendations.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .product-recommendations: padding-inline = page padding token, keeps the card sizes formula above in step; padding-block = same section spacing as main-collection
  - .product-recommendations: no display set, the root is visible from first paint; JS sets [hidden] only when the API returns empty or errors. overflow: clip keeps the section from ever widening the page
  - .product-recommendations: --stf-pr-card = width of one card: columns_* cards in view from 48em; below, the same plus --stf-pr-peek of the next card
  - .product-recommendations:not(:has(ul))::after: placeholder before the fetch, one row = header line + --stf-space-44 gap + one card (image by ratio token + card info = 2 x space-12 padding, 2 x space-4 gap, title and price lines). 0 DOM nodes, content "" (no text, no focus). Card ratio "adapt": the section prints --stf-pr-media-ratio, which the placeholder and the arrow layer use instead of the "auto" token
  - .product-recommendations__panel[data-busy]::after: same card placeholder while the recently viewed cards load (the script sets data-busy); the header line is the tab row, so only the gap stays
  - .product-recommendations__panel > scroll-row:not(:has(li)): an empty row (loading, error, no result) leaves no arrows. Its specificity (0,1,2) beats .scroll-row--over display in any bundle order
  - .product-recommendations__panel[data-busy] > .product-recommendations__status: the loading text lies over the placeholder and adds no height (CLS)
  - .product-recommendations__tabs: min-height of a tab = heading line, so tabs replace the heading without a shift; "safe" keeps the first tab reachable when the row overflows; 4px padding with the same negative margin keeps the focus ring inside the scroll box. A name longer than the whole row wraps (max-width), so the first tab is seen whole at 320px
  - .product-recommendations__grid: hook on the scroll-row root; margin-block-start = P09 heading-to-row gap. Two classes beat .scroll-row margin
  - .product-recommendations__grid--bordered: gap "none" only: one line between cards. No row inset, or 4px of the next card would show. The hairline clip on both sides (so RTL works too) hides the line of the first card in view once the row is scrolled (snap puts it on the outer edge)
  - @media (scripting: none): no JS = no fetch, hide the placeholder root instead of leaving a gap (FIX-01 Q5 = D)
{% endcomment %}
~~~~

## sections/qa-contact-error.liquid

~~~~text
{% comment %}
  - ContactForm-<section id>: Shopify returns to this fragment after posting, so it sits on the form, the element that takes focus
  - autofocus on the status: only acts when the page comes back without the fragment; with one, the browser ignores it
  - data-state: "success" or "error". Every contact form on the page gets the same result from Shopify, so the styles use :target to show it only in the form that was sent; that is why the fields are still printed after success
{% endcomment %}
~~~~

## sections/qa-contact-error.liquid

~~~~text
{% comment %}
  .s-contact-form: --stf-parent-align is the existing contract read by header blocks whose alignment is "inherit"
  .s-contact-form__form: target of the URL fragment after posting; the margin keeps it clear of the sticky header
  .s-contact-form__status, .s-contact-form__error: text keeps the scheme color; the shared error color drops to 1.57:1 on some schemes
  .s-contact-form__input[aria-invalid='true']: the thicker border and the message mark the error, not a color; the border takes the text color of the field
  .s-contact-form__fields: items align to the top, so an error under one field does not stretch its neighbor
  .s-contact-form__submit: a long label wraps instead of being cut; two classes, because .button sets height and padding with one
  .s-contact-form__terms: full width, so a long pasted address wraps instead of widening the centered row
  body:has(...): another contact form on the page was the one sent, so this one goes back to its untouched look; its own rule, because a browser without :has() drops it whole and must keep the rules above
{% endcomment %}
~~~~

## sections/quick-view.liquid

~~~~text
{%- comment -%}
  Quick view content. Not placed in templates: fetched by script as
  <product url>?section_id=quick-view (optionally &option_values=<ids>) and inserted into the quick view dialog.
  Only the images matching the selected variant's color are shown (see snippets/media-for-color.liquid); all of them
  when none matches. Videos and 3D models are always shown. Media order: the selected variant's media first,
  then the rest in the product's order (max 8 images, counted after the filter; videos and 3D models do not count).
  A 3D model shows its cover image and opens on demand (see snippets/product-model.liquid); no "View in your space" button.
{%- endcomment -%}
~~~~

## sections/quick-view.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .quick-view-dialog.overlay-dialog--modal: FR-QV-2
  - .quick-view-dialog .overlay-dialog__panel: header floats over the content
  - .quick-view-dialog .overlay-dialog__header: logical insets, so in RTL the close button moves to the left and stays clear of the 3D close button (top start corner)
  - .quick-view-dialog [data-quick-view-status]: Status floats over the image top (out of flow: CLS 0). It stops before the close button (right 16 + 36 wide);
      from 48em it stays in the image half, clear of the info column. The buttons of an open 3D model are at the same height, see the next note
  - .quick-view-dialog:has(product-model[data-state='open']:focus-within) [data-quick-view-status]: the viewer buttons are at the top of the frame and the opaque status would hide the focused one (WCAG 2.4.11), so it moves under their row. 16 (inset) + 48 + 44 = 108: 56 (--stf-sn-product-model-controls-top, one column) + 44 (tallest viewer button) + 8 (gap, wider than the focus ring). In two columns the row starts higher, so the same offset clears it. Only while focus is inside the open model: lower down, the message can hide a focused quantity, buy or carousel button (768 with 200% text). translate and not inset: the message moves without a layout shift
  - .quick-view-dialog [data-quick-view-status]: same as the close button; the token form would push CSS over the 6144 B cap
  - .quick-view-dialog [data-quick-view-status]: symmetric: clears the close button
  - .quick-view-dialog .overlay-dialog__panel: container of the two-column layout, named because product-model is a size container too: an unnamed query would ask it about the 3D cover, which then stayed square at the top of a taller frame. The media query ignores a larger root font size set on the page; 37.5rem (600px, same as main-cart) follows it, so with 200% text a narrow panel goes back to one scrolling column instead of cutting the quantity control and buttons. At the normal size the panel is always wider than that from 48em
  - .quick-view-dialog .overlay-dialog__body: modal: only the info column scrolls. Grid, because the wrapper between the body and .quick-view has no height of its own: the minmax(0, 1fr) row gives it the visible height, and only then does height 100% on .quick-view resolve. Without both, the bottom of the media is cut when the dialog reaches its max-height
  - .quick-view__info:only-child: no images or videos
  - .quick-view__info: --stf-product-price-margin-end 12 + gap 16 = 28 below the price
  - .quick-view__purchase: owns the rule above the option rows and the buying form (they moved to snippets)
  - .quick-view__media: in one column the dialog close button lies over the top end corner of the frame, so the 3D viewer buttons start under it: header padding (space-16) + .overlay-dialog__close (size-36, snippets/overlay-dialog.liquid) + gap (space-4). Two columns: the button is over the info column, so initial gives product-model its own inset back
  - [data-media-type='model'] .quick-view__image: the 3D cover is shown whole, as on the product page; same box, so nothing moves when the viewer opens
  - .quick-view__video: same box as the images, reserved before the player loads; display block because an iframe is inline (gap under it)
  - .quick-view__image, .quick-view__video (two columns): the fixed 4 / 5 (the width and height of the image tag) is only the natural size; height 100% still fills the frame. With auto the natural size came from the photo, so a taller lazy image that loaded later grew the dialog and moved the carousel buttons
  - .quick-view__video:focus-visible: the track clips an outer ring, and a ring drawn on a dark player would vanish: the padding opens a strip of the media background under the ring
  - .carousel.quick-view__carousel--video: class passed to the carousel snippet when the gallery holds a video; two classes, so it beats the .carousel--hero rules whatever the order. The player owns the bottom of the frame (play, timeline). Below 48em the carousel controls sit under the frame, where wrapped rows cannot cover the player; from 48em they float 136px above the bottom (120 + margin 16), clear of the 72px native bar and of the YouTube full screen button (its top is 128px above the bottom). Same place on every slide, so the buttons never move under the pointer. Below 48em the controls sit on the scheme background, so this case keeps a scrim behind them and takes back the white glyphs: a filter outlines the whole disc, not the glyph inside it, so dark glyphs would sit on the dark scrim (public variables of snippets/carousel.liquid)
  - .quick-view__media: --stf-carousel-fg and -ring = dark arrows and dots with a white outline, readable on any photo (FIX-81 H2)
  - [data-quick-view-content][aria-busy='true'] .quick-view__media: Variant switch in flight: same size, only the images dim (text keeps full contrast)
  - .quick-view-dialog [data-quick-view-status]:is([data-state='error'], [data-state='failed']): error: thicker edge besides the words
{% endcomment %}
~~~~

## sections/recently-viewed.liquid

~~~~text
{%- comment -%}
  Cards for the "Recently viewed" tab of product-recommendations. Fetched by script only, through
  /search?q=id:..&type=product&section_id=recently-viewed; it has no preset, so merchants cannot add it.
  A static request cannot read the parent section's settings: the script copies the image sizes onto the cards.
{%- endcomment -%}
~~~~

## sections/rich-text.liquid

~~~~text
{% comment %}
  .s-rich-text: --stf-parent-align is the existing contract read by header blocks whose alignment is "inherit"
  .s-rich-text--narrow, --wide: only change the local max width read by __inner
  .s-rich-text__inner lists: inline-block, so a list follows the alignment of its text block as one piece while its own lines start on one edge and bullets stay in a column; nested lists keep the browser layout
  .s-rich-text__inner > :where(a): a text link is stretched by the grid and its underline would run across the whole column
  .s-rich-text--highlight-* em: the em is typed by the merchant inside a heading, it cannot carry a class
  .s-rich-text--highlight-* em: the font comes from the theme setting "Highlighted heading"; only its upright face is loaded, so normal avoids a synthetic slant
  .s-rich-text--highlight-background em: box-decoration-break repeats the padding on every wrapped line; links inside take the em color, the accent color is not checked against the inverted background
{% endcomment %}
~~~~

## sections/search-drawer.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .search-drawer__form: Header padding, close button, body scroll and padding (32 side margin on desktop) come from overlay-dialog.
  - .search-drawer__icon: design icon ~17, icon snippet default 20
  - .search-drawer__input: overrides base.css input background: design field has no fill
  - .search-drawer__input: design requires uppercase (spec Q7); overrides preset tt-body
  - .search-drawer__input: UA paints searchfield style with its own radius; the design has none
  - .search-drawer__input::-webkit-search-cancel-button, .search-drawer__input::-webkit-search-decoration: UA draws its own clear button; hidden because the form has its own (data-search-clear)
  - .search-drawer__empty: the explicit minmax(0, 1fr) column stops one long unbroken search term ("no results" line) from widening the track and the drawer
  - .search-drawer__heading: design requires uppercase; overrides preset tt-body
  - .search-drawer: --stf-od-scroll-pad is the room of the sticky tab row (top, 68px at 100% text) and "View all" (bottom); knob of overlay-dialog
  - .search-drawer__form: min-height 44 keeps the header the same height when Clear appears (no shift)
  - .search-drawer__icon: dropped when the form is under 12rem (large text, narrow window) so the field keeps room; rem so it follows the text size
  - .search-drawer__clear: capped padding, same reason
  - .search-drawer__link, .predictive-search__link, .predictive-search__suggestion: touch target >= 44
  - .search-drawer__link, .predictive-search__link, .predictive-search__suggestion: overrides base.css a accent color
  - .search-drawer__link, .predictive-search__link: design requires uppercase; overrides preset tt-body
  - .search-drawer__grid, .predictive-search__grid: cards keep their own height. Empty and no-results grids 2 then 4 columns, result grid 1 then 3; the img sizes in the Liquid follow these
  - .predictive-search__suggestions-list: below 48em one swipe row; focus ring drawn inside because the row clips it
  - .predictive-search__suggestion .highlight: matched text set by the Liquid highlight filter (already bold)
  - .predictive-search__tabs: sticks to the top of the body scroller; .predictive-search__view-all sticks to the bottom
  - .predictive-search__tab, .predictive-search__view-all: negative scroll-margin cancels the body scroll padding for the sticky parts themselves, so focusing them does not scroll
  - .predictive-search__view-all: transparent border shows in forced-colors
  - .predictive-search__view-all: in a short window (max-height 40em) it ends the list instead of sticking, so it never
    covers a card; the scroll padding and margin that made room for it go with it
  - .search-drawer__stack: Status line (loading / error) shares one grid cell with the results and paints over their top row (same spot as the
      "no results" line), so toggling [hidden] or a multi-line message never moves anything (CLS 0, independent of overlay-dialog padding).
  - .search-drawer__loading, .search-drawer__message: sticky, so the line is seen when the results are scrolled; one level above the sticky tabs
  - .search-drawer__loading, .search-drawer__message: covers the whole stale tab row
  - .search-drawer__loading, .search-drawer__message: hides the stale tab row underneath while loading
  - .predictive-search__tabs: Predictive-search CSS lives here: the fragment from /search/suggest has no stylesheet of its own (checked 2026-12-03) and this section is on every page.
  - .predictive-search__tabs: one row that swipes sideways when it does not fit (large text): wrapped rows left no room for results. Focus ring drawn inside because the row clips it
  - .predictive-search__tabs: the dvh caps keep the two sticky parts small in a short window; a tab stays 44px or more from 367px of height
  - .predictive-search__tabs: a shade at the right edge says more tabs follow (at 200% text the third can start past the row). The "local" cover scrolls with the tabs and hides the shade at the end and when the row fits
  - .predictive-search__tab: design requires uppercase; overrides preset tt-body
  - .predictive-search__tab[aria-selected='true']: underline via text-decoration: no layout shift, visible in forced-colors
  - .search-result-card__link: search-result-card CSS lives here (not in the snippet): the bundle is subset by render tree and the card may be absent on a page or in the /search/suggest fragment.
  - .search-result-card__link: overrides base.css a accent color
  - .search-result-card__image: overrides base.css img height:auto: fills the 4:5 box
  - .search-result-card__body: FR-SD-1: design card body #ECEBE9 has no token; nearest is scheme-bg-secondary
  - .search-result-card__title, .search-result-card__price: design requires uppercase; overrides preset tt-body
  - .search-result-card__price > *: the flex row of product-price would sit at the start of the centred card body when it wraps
{% endcomment %}
~~~~

## sections/shop-the-image.liquid

~~~~text
{%- comment -%}
  One image with its caption beside up to 8 products: the hand-picked ones, or else those of a collection.
  The image block always comes first in the source so phones show it first; image_side only moves it.
  The caption link stretches over the closest positioned box, which must be the image block, never the cards; so the
  caption's own wrapper is never positioned.
{%- endcomment -%}
~~~~

## sections/shop-the-image.liquid

~~~~text
{% comment %}
  Public knob (printed per section below): --stf-s-shop-the-image-media-ratio (image ratio for the arrow layer and the focus scroll margin when the card ratio is "adapt", where the global token is "auto").
  .s-shop-the-image: --stf-parent-align is the contract header blocks read
  .s-shop-the-image (--stf-local-s-shop-the-image-columns): cards per row, 4 when the section has one block only
  .s-shop-the-image__columns: auto-fit with a 34% minimum gives two equal columns, and one full column when a block is missing
  .s-shop-the-image--image-right: order moves the image on large screens only; the source keeps it first for phones
  .s-shop-the-image__media: the positioned box the caption link stretches over; overflow clip keeps the hover zoom inside, the caption padding leaves room for its focus ring. A one cell grid, so a caption taller than the image grows the box instead of being clipped
  .s-shop-the-image__image ~ .s-shop-the-image__caption: the text lies on the foot of the image; only with an image. The scrim eases in over the top padding and from the first line of text holds 80% of the scrim token (black 56%), about 4.9:1 for white text on a white photo. z-index keeps it above the zoomed image without positioning it, so the link still covers the whole block
  .s-shop-the-image__image ~ .s-shop-the-image__caption [data-media-link]: white like the rest, over the colour of text-link; the focus ring is drawn on the stretched ::after, inset and two-tone as on the gallery, so overflow clip cannot cut it on a photo
  .s-shop-the-image__image ~ .s-shop-the-image__caption [data-media-title]: upper case on a photo (design). A linked title is underlined only on hover or keyboard focus; the link covers the image, so pointing at the image shows it
  .s-shop-the-image__grid, .s-shop-the-image--framed .s-shop-the-image__products: no scrollbar (design); wheel, touch and focus still scroll. No block padding on the framed scroller, so it is exactly as tall as the image
  .s-shop-the-image__media:hover: the zoom only answers a hover when there is a link
  .s-shop-the-image__grid > :only-child: one product sits centred under or beside the image instead of leaving an empty half
  .s-shop-the-image__grid (width < 48em): swipe row, one card plus 0.2 of the next, a lone card takes the whole row; 4px padding with the same negative margin keeps focus rings inside the scroll box
  .s-shop-the-image__row: margin 0 undoes .scroll-row (two classes beat it); below 48em one card plus 0.2 of the next
  .s-shop-the-image__row--bordered, .s-shop-the-image__grid--bordered: listing gap "none" only, one line between cards, outer line clipped
  .s-shop-the-image--framed: only on screens at least 36em tall, a shorter one keeps the plain grid and the page scrolls. The image block alone sets the row height. contain size keeps the products from adding to it, so they scroll inside; at their end the page scrolls on (default scroll chaining). Fewer products sit centred (auto margin turns into 0 once they overflow)
  .s-shop-the-image--framed .s-shop-the-image__item a: a focused link scrolls with its whole card (image above it, price below), so the focus ring drawn around the card is not cut, inside the frame or on a short screen where the page scrolls; cqi is the card width
  .s-shop-the-image--framed .s-shop-the-image__media: the image stays within the screen below the header (--stf-sh-height, first written by the inline script of site-header.liquid, kept up to date by site-header.js)
  MOVE→base.css: .s-shop-the-image__grid--bordered (shared bordered grid, FIX-33)
{% endcomment %}
~~~~

## sections/shoppable-gallery.liquid

~~~~text
{%- comment -%}
  A full-width grid of looks (image or video); a look with two or more products, or with a video, opens the
  one look window of this section.
  The images print media tokens, because a block knows neither the position of its section nor the columns.
  shoppable-gallery.js runs on load and imports look-view.js (URL in data-look-view-src) on the first press;
  look-view.js imports product-form.js, product-card.js and video-player.js from their asset URLs, so each module runs
  once per page.
{%- endcomment -%}
~~~~

## sections/shoppable-gallery.liquid

~~~~text
{% comment %}
  Public knob --stf-s-shoppable-gallery-columns (images per row from 48em, default 4), printed per section below.
  .s-shoppable-gallery: a custom element, so it needs a box; --stf-parent-align is the contract header blocks read.
  .s-shoppable-gallery--square: sets the knob of the _gallery-image block.
  .s-shoppable-gallery__grid: edge to edge with no gap. Below 48em a swipe row whose 80 percent cards show the next look.
  .s-shoppable-gallery__dialog: two classes beat .overlay-dialog--modal whatever the order of the bundle. Full screen below
  48em. From 48em the 72vw limit keeps the image column (7 of 12) near 4 by 5 on narrow windows; sizes relies on it.
  .s-shoppable-gallery__dialog .overlay-dialog__*: overlay-dialog has no knobs for these (same pattern as quick-view). The
  header only holds the close button (44) and floats over the content, so that button never scrolls away.
  .s-shoppable-gallery__dialog .overlay-dialog__body: the scroll padding keeps a focused control from under that button. It
  is the button's band plus one control (44): Firefox does not scroll to a control that is partly inside the padded area,
  so anything the button covers has to lie wholly outside it.
  .s-shoppable-gallery__thumbs-slot: the side padding follows that of the product under it (look-product).
  From 48em, grid with a minmax(0, 1fr) row gives the two columns the visible height, so only the product column scrolls.
  .s-shoppable-gallery__media-slot: out of flow, so the frame has its size before any media arrives (CLS 0).
  .s-shoppable-gallery__product: the column keeps room for the product before it is loaded.
  .s-shoppable-gallery__steps: the vw and svh caps keep the gap 16px on small screens, else enlarged text pushes the pair
  under the close button. Below 48em the pair sits midway up the media; the second term of min() lowers it as far as
  needed to stay under the close button (44 and its padding), and max() keeps it at the foot when there is no room.
  .s-shoppable-gallery__look-media: below 48em the media gives up height on a short phone so that "Add to cart" stays in
  view (24rem is the thumbnails and the compact product), never under 20rem, so enlarged text keeps room for the buttons.
  .s-shoppable-gallery__product: below 48em it keeps the room of the compact product (look-product).
  .s-shoppable-gallery__product .quick-view__title: from 48em quick-view fills the column, and its h2 size is too large for
  this window. quick-view has no knob for it, so its class is styled here, in this column only; the heading font stays.
  .s-shoppable-gallery__step-icon: the left and right arrows turned into up and down, as on the slideshow.
  .s-shoppable-gallery__step: black on white whatever the photo and the scheme; the focus ring lies inside the button.
  .s-shoppable-gallery__status: a live region, so it stays rendered while empty; out of flow (CLS 0) except in the window under 19rem below. Below 48em it stops
  just before the close button and its side padding is capped, so an error stays on screen at 320px with enlarged text.
  .s-shoppable-gallery__status: black on white like the step buttons; the radius makes one line a pill and two lines a
  rounded box; the transparent border shows in forced-colors, where background and shadow are dropped.
  @container shoppable-look: rem, so enlarged text goes back to one scrolling column.
  @container shoppable-look (width < 19rem): a phone with enlarged text (a 320px window is 20rem at the normal size, so
  nothing changes there). Over the media a long message grew down onto the play button, so the status leaves the overlay and sits in the flow between the media and the products (the look gives up
  its box, and order 1 puts the product column after the status). Sticky under the close button, it stays in sight once
  the media has scrolled away, and it never lies over a button of the media. The flex items do not shrink, else the media,
  which has no content in flow, would give up its height.
{% endcomment %}
~~~~

## sections/site-footer.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .site-footer__block--newsletter: 448: form width in the design (field 2fr : button 1fr)
  - .site-footer__list: Links
  - .site-footer__link: 2.5.8 target size (line box is 20px)
  - .site-footer__summary: base.css does not cover summary
  - .site-footer__summary::after: currentcolor border: visible in forced-colors; no transition (reduced-motion safe, saves bytes)
  - @media (hover: hover): Hover: thicker underline (shape, not colour: keeps contrast and works when links are already underlined)
  - .site-footer__bottom: Bottom row: mobile = stack; the rule spans the full width (padding sits inside the bordered box)
  - .site-footer__payment: gap 16 via --stf-payment-icons-gap; icon size rules live in snippets/payment-icons
  - .site-footer__summary: Links always open from 48em, even when <details> is closed (footer-accordion keeps [open] too)
{% endcomment %}
~~~~

## sections/site-header.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .site-header__menu, .site-header__icon: overrides base.css a accent (menu is a button: no-op)
  - .site-header__icon: hover indicator slot, box stays equal
  - .site-header__menu: icon + label; flex/centering already from the shared rule above
  - .site-header__menu: overrides .body-sm font per type_menu_font setting (css-variables:208)
  - .site-header__menu-label: type_menu_uppercase setting
  - .site-header__menu-label: hidden below 48em (owner decision): mobile shows the icon only, the button name is in its aria-label; display: none also removes the text from the accessibility tree, so the label must not be the only name
  - .site-header__bar (--stf-local-s-site-header-box-width): FIX-75. Width of every header tap box, side column and search offset: 2.75rem doubles at 200% text and four boxes overflow a 320-375px screen; 13.75vw is exactly 44px at 320px, so 100% text is unchanged. Heights stay in rem. The icon size is capped by it (icon_size 24 is 48px at 200%). Internal to this file.
  - .site-header__bar (padding-inline): 6.25vw is 20px at 320px, the mobile layout padding, so it only bites with enlarged text; keeps the logo link at least 44px wide.
  - .site-header__logo-image (below 48em): may shrink in every mobile layout so it never sits under the icons; base.css img already gives max-width 100%.
  - .site-header__logo: overrides base.css a accent; transparent state rebinds the var
  - .site-header__logo-text: store-name fallback follows the menu uppercase setting, like the header row
  - .site-header__logo-image: Fallback = schema default 70px (mobile) / 85px (desktop); keep in sync
  - .site-header__logo-image: keeps the row at 56px; matches logo tap area
  - .site-header__logo-image--transparent: default hide; Task.04 shows it in the transparent state
  - .site-header__logo-image: = schema default 85px; keep in sync
  - @media (prefers-reduced-motion: no-preference): Hidden on scroll down: wrapper slides away (compositor only)
  - body:has(main > .shopify-section:first-child [data-transparent-header-ready]): Transparent over the first section. Fixed negative margin keeps the box identical to solid (CLS 0). The extra 1px makes the first section overlap the bar above, so a section laid out 1px low leaves no light line under that bar: seen on iOS 16, cause not confirmed.
  - @media (forced-colors: none): forced-colors: system colors take over, keep the scrim and logo swap out of it
  - .site-header:not([data-stuck], :has(~ .menu-drawer--below[open])): FIX-28: the Below dialog is a later sibling of site-header in the same section; while it is open the header is solid again (scheme background, text and logo), the negative margin stays so the box does not move.
  - .site-header__bar--mobile-*, .site-header__bar--desktop-*: PRD-04c layouts. DOM order already matches the visual order (no order property). Below 48em the mobile modifier rules; 48em-74.99em every desktop layout looks like drawer (grid, extra search and end Menu hidden); from 75em the desktop modifier rules and the Menu button is hidden except for drawer. display none removes hidden copies from the Tab order.
  - .site-header__bar--mobile-logo-center: Side padding is 8px (icon 16px in a 44px box, so the glyph still sits about 22px from the edge); side columns are at least two icon boxes, the logo column shrinks (long shop name gets an ellipsis, logo image shrinks), so logo and icons never overlap down to 320px. Menu and the start search share grid cell 1 (the search is shifted by the Menu width), logo is column 2, icons column 3; the search copy inside the icons cluster is hidden. Side columns are equal so the logo stays centred whatever the right side holds.
  - .site-header__bar--desktop-*: columns are minmax(0, ...) or minmax(max-content, 1fr) so the nav column can shrink and its list wraps (the old max-content column made the menu overflow); logo-left-center sets --stf-header-nav-justify for the nav list and logo-center-inline sets --stf-header-nav-panel-end (start anchoring, its menu sits at the start of the bar); header-nav.liquid reads both.
  - .site-header:not([data-stuck], :has(~ .menu-drawer--below[open]), :has(header-nav details[open])): PRD-04c: an open dropdown makes the header solid like the Below dialog does (the panel text would be white on white otherwise).
  - .site-header[data-stuck]:not([data-hidden]) .site-header__bar: Shadow replaces the old bottom border (FIX-22). data-stuck = sticky and scrolled past the sections above (site-header.js); it also marks the solid state. Hidden state excluded: the wrapper slides away and the edge would show.
  - .site-header:not([data-stuck]): Transparent only at rest (FIX-24): no data-stuck means no shadow either, so no box-shadow reset is needed. Sticky off never sets data-stuck, so the header stays transparent over the hero. Sits in the forced-colors: none block.
  - .site-header, .site-header__bar, .site-header__menu, .site-header__icon, .site-header__logo: background-color, box-shadow and color fade between transparent and solid (FIX-24). --stf-scheme-text is an unregistered custom property and does not interpolate, so the transition sits on the properties that read it. Scrim and logo swap switch instantly. Not on the sticky section wrapper: it would replace the transform transition used to hide and show.
  - .site-header a, .site-header button: the scroll-padding-top above also applies to controls inside the sticky header, so Tab scrolled the page up about 450 px; a negative scroll-margin-top of the same size cancels it for them only (FIX-24).
  - .site-header__bar: scrim lives on the bar (no pseudo-element, no stacking context); 0% paints nothing
  - @media (hover: hover): Hover indicator without opacity (keeps contrast): underline on text, bottom border on icons
  - .site-header__menu:hover .site-header__menu-label: fixed px: em fails at forced-colors on large text
  - .site-header__account: <shopify-account> mirrors .site-header__icon (box, colour, transition). Pre-init it already takes the shared box (44x44 at 100% text) with the slotted icon so nothing shifts when the component starts (PRD-04b). The 1px transparent bottom border sits on the host until the component is defined, then on the button part (the only part Shopify publishes), so the icon keeps the same centre in both states.
  - .site-header__account > span: display flex removes the inline line box, which pushed the icon 3.5px down.
  - .site-header__account (custom properties): panel colours come from --stf-input-bg/--stf-input-text and the primary button pair, never --stf-scheme-text: the transparent block rebinds that to white on the same element, which would paint white text on a white panel. Fonts and radii follow theme tokens. Avatar size is the shared box width (44px at 100% text), so the box equals the other icons.
  - .site-header__account::part(signed-out-avatar): shadow DOM does not see base.css, so the focus ring and scroll-margin-top (the .site-header button rule cannot reach it) are repeated here. Colour is inherited from the host, so it fades with the other icons.
  - .site-header__account[hidden]: author display would override the hidden attribute; account-loader mounts the component hidden until its button is ready.
  - @media (scripting: none) .site-header__account: signed-in visitors get the component, which is a dead icon without JS; the markup adds a <noscript> account link after it and this rule hides the component so only the link shows.
  - .site-header__account-loader: display contents keeps the link a direct flex item of the icons row, so the 44x44 box and spacing equal the other icons.
  - @media (forced-colors: active): Transparent border would paint as a system color here: add it only on hover (border-box + min-height keep the box)
{% endcomment %}
~~~~

## sections/slideshow.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .slideshow: unset = transparent
  - .slideshow .carousel__controls: controls precede the track in DOM and are absolute (hero, every controls_position); the slides' positioned media/overlay/content would paint over them
  - .slideshow .carousel__track > .shopify-block: content_for 'blocks' wraps each slide in div.shopify-block; without this the wrapper, not .carousel__slide, is the flex item of the track
  - .slideshow--fit_screen: the frame is as tall as the window. Only the vertical track (Right controls, two or more slides) needs it as a definite height; elsewhere it is a minimum, see the :is() rule
  - .slideshow--medium, --small: the floor is in rem, so it grows with the text size on short screens
  - .slideshow--fit_screen .carousel--controls-minimal.carousel--controls-end (from 48em; below it the 384px floor of the track note below applies): the vertical track cannot grow with its content, so it gets a rem floor only when the text is enlarged. (1rem - 16px) is 0 at the default root size, so min() is 0 and the slide stays 100svh, even on a wide screen that is short (a phone held sideways); from about 104 % text size the product by 999 passes the floor, which then applies. Page zoom leaves 1rem at 16px, so it adds no floor
  - .slideshow--fit_screen, --medium, --small with one slide (no controls, so no --controls-minimal class) or Bottom controls: the height becomes a minimum, so enlarged text makes the frame grow instead of being cut. Not with Right controls and two or more slides: the vertical track needs a definite height (below 48em the slides grow past it, see the next notes; from 48em very long content can still be cut, even with the floor above). row: another carousel on the page defines the element, which would turn the track of a single slide vertical
  - .slideshow .carousel--controls-minimal.carousel--controls-end (below 48em, two or more slides: one slide has no --controls-minimal class): --stf-carousel-end-inset keeps the column 16px from the edge at the normal text size and caps it at 5cqi, so it does not double with the text size; --stf-slide-px-end (read by slide-frame) = inset + button + 8px (all capped), so slide text clears the column
  - .slideshow .carousel--controls-minimal.carousel--controls-end > .carousel__track (below 48em): a vertical track needs a definite height: the height of the mode (for adapt 4/3 of the frame width, a 3:4 frame, which .slideshow--adapt .carousel--controls-minimal.carousel--controls-end > .carousel__track sets), never under 384px in rem, so the column stays clear of the video button. It is already that height before the script runs (no layout shift); only with scripting off it is a minimum, so nothing is cut
  - .slideshow .carousel--controls-minimal.carousel--controls-end:defined .carousel__slide (below 48em): a slide is at least one frame high and grows with its content, so long or enlarged text is never cut: the track scrolls through a taller slide
  - .slideshow .carousel (below 48em): overflow-x clip: the progress bars are clipped by clip-path only, so at 200% text their full length still counted as page width when the row has no pause button
  - .slideshow .carousel__prev, .slideshow .carousel__next (below 48em): hidden and out of the tab order; the marks and the pause button stay, and the track is swiped
  - .slideshow .carousel--controls-minimal .carousel__dots and .slideshow .carousel__dots .carousel__dot:not([aria-current='true'])::before (below 48em, not in forced colors): the marks lie on the photo, so they get the disc of the pause button and the idle marks turn solid (white on the disc over white is 3.9:1). The current mark differs by its length; its dim track stays, so the progress fill shows. The disc replaces the soft shadow. Forced colors keep the rules of carousel
  - .slideshow--adapt .carousel__track: adapt: from 48em the ratio of slide 1 image (--stf-slideshow-ratio, set by slide-frame), 16/9 when slide 1 has none; below 48em a 3:4 frame, see the next note
  - .slideshow--adapt .carousel and .slideshow--adapt .carousel__track (below 48em, both control positions): a height of 4/3 of the frame width (100cqi, so the carousel is the size container) as a minimum instead of aspect-ratio (Right with two or more slides then makes it the definite track height, see above), so enlarged or long text makes the frame grow instead of being cut (a scroll container with a ratio does not grow by itself)
{% endcomment %}
~~~~

## sections/video.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet). --stf-s-video-ratio and --stf-s-video-phone-ratio are set per section by the style tag above.
  .s-video: --stf-parent-align is the existing contract read by header blocks
  .s-video--page: the only variant with its own spacing and page width; full width without a heading touches the edges
  .s-video__heading: the header block prints an empty box in the editor, so the block padding sits only on a box with content
  .s-video__player: width 100% keeps the frame full width when max-height applies; video-player is inline by default
  .s-video__media: the transparent poster in the markup lets the cover image below show through; without it Chromium paints an opaque grey box until playback
  .s-video__toggle: covers the whole frame; the video script shows it, so without JS the native controls stay clickable
  .s-video__player:has(> … :focus-visible)::after: two-colour ring above the picture around the whole frame, a single outline can vanish into a picture; the disc can be off screen (Firefox does not scroll a partly visible element on focus). It replaces the button outline
  .s-video__icon: dim disc and white glyph whatever the scheme (60% black keeps the glyph 5.7:1 on a white picture); hover on the frame fills it with --stf-s-video-play-hover and colours the glyph with --stf-s-video-play-hover-icon (both printed per section when the setting has a value; without them the disc keeps its resting colours)
  .s-video__player[data-state='playing'] .s-video__icon: the disc fades out while playing and returns on keyboard focus. Only the autoplay pause button also returns on hover
  .s-video__player[data-mode='auto'][data-state='playing'] … > .s-video__icon (touch screens): the pause button shows for --stf-local-s-video-linger, then fades; a tap on the frame still pauses (the user's choice, knowing the WCAG 2.2.2 cost). An animation, not a transition delay, so it also lingers when the button first appears already playing, and keeps its delay under reduced motion. 3s is this behaviour's own time, no duration token is that long
  .s-video__player[data-error] > [data-video-status]: video-player.js sets data-error when playback fails; the line it wrote leaves visually-hidden for the bottom of the frame, below the disc, and presses go through it to the button. Until then it is transparent as well, so Chromium does not count its move as a layout shift
  .s-video__player[data-state] .s-video__icon::after: loading arc; base.css reduced motion stops it, the gap still marks loading
{% endcomment %}
~~~~

## blocks/header-button.liquid

~~~~text
{% comment %}
  .header-buttons.header-buttons--auto-width > *: basis 4rem, so three equal buttons and two 20px gaps, the widest
    gap, fit the narrowest slide at 320 (232px of the 272px of slide content). In rem, so enlarged
    text still wraps them
  .header-buttons.header-buttons--auto-width > *: small side padding, or the theme padding leaves too little room and
    breaks a short label such as "Shop" letter by letter
  .header-buttons.header-buttons--auto-width > *: two classes so the padding beats .button in any bundle order
{% endcomment %}
~~~~

## blocks/_cart-apps.liquid

~~~~text
{%- doc -%}
  App area of the cart page and the cart drawer (static block). Takes app blocks and Custom Liquid and prints nothing
  while they output nothing.

  @param {string} [placement] - 'page' on the cart page; leave out in the cart drawer.

  @example
  {% content_for 'block', type: '_cart-apps', id: 'cart-apps', placement: 'page' %}
{%- enddoc -%}
~~~~

## blocks/_collection-card.liquid

~~~~text
{%- doc -%}
  Collection card for the collection list page and the featured collections section: one link wrapping the collection image and its name.
  Rendered as a static block inside a loop; every card shares this block's id and settings, so no HTML id is derived from block.id.
  Needs closest.collection from the caller.

  @param {number} index - Required. 1-based position of the card on the page.
  @param {number} eager_count - Required. Cards with index up to this value load their image eagerly (first row).
  @param {string} position - Required. 'outside' (name below the image) or 'inside' (name over the image).
  @param {string} ratio - Required. Image ratio key: square, portrait_3_4, portrait_2_3 or landscape_4_3.
  @param {number} columns_desktop - Required. Columns on large screens, used for the image sizes attribute.
  @param {number} columns_mobile - Required. Columns on small screens (1 or 2).
  @param {string} [sizes] - Image sizes attribute for a caller whose cards are not a column grid; replaces the one built from the columns.

  @example
  {%- content_for 'block', type: '_collection-card', id: 'collection-card', closest.collection: collection, index: 1, eager_count: 3, position: 'outside', ratio: 'portrait_3_4', columns_desktop: 3, columns_mobile: 1 -%}
{%- enddoc -%}
~~~~

## blocks/_collection-card.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .collection-card: overrides base.css a color
  - .collection-card: a: base.css has no link reset
  - .collection-card__image: overrides base.css img { height: auto } to fill the ratio box
{% endcomment %}
~~~~

## blocks/_collection-tab.liquid

~~~~text
{%- doc -%}
  One tab of the collection tabs section: a link to its collection, so it still works without script.
  The section reads data-tab-handle and data-view-all from this output to print the first tab's products.
  A tab without a collection is printed in the theme editor only.

  @example
  {%- content_for 'blocks' -%}
{%- enddoc -%}
~~~~

## blocks/_collection-tab.liquid

~~~~text
{% comment %}
  .b-collection-tab: color inherit undoes the accent colour base.css gives every link; max-width wraps a very long name and keeps part of the next tab in view
  .b-collection-tab (min-height): 44px touch target, the underline marks the selected tab (not colour alone)
  .b-collection-tab (text-decoration-thickness): a separate longhand because older Safari drops the shorthand with a thickness
  .b-collection-tab--empty: theme editor only, a tab that has no collection yet
  .b-collection-tab[data-busy]: set by collection-tabs.js while the tab loads; dashed (also seen in forced colors, and without motion), blinking; base.css stops the blink with reduced motion
{% endcomment %}
~~~~

## blocks/_faq-item.liquid

~~~~text
{%- doc -%}
  One question and its answer. Outside the theme editor nothing is printed unless both have text.
  The data-faq-item attribute comes before any merchant text: the faq section opens the first item through it.
  The question is always printed as h2 and followed by a marker comment; the faq section may turn it into h3.

  @example
  {%- content_for 'blocks' -%}
{%- enddoc -%}
~~~~

## blocks/_faq-item.liquid

~~~~text
{% comment %}
  .b-faq-item__summary: the plus and minus are two borders (they stay visible in forced colors); the upright one turns flat when open; display flex drops the marker, the ::-webkit rule covers Safari
  .b-faq-item__question, __answer: anywhere (base.css has break-word) lets a long unbroken string shrink inside the grid
  .b-faq-item__answer: merchant rich text; base.css removes all margins, so paragraphs and lists get their rhythm back here; the top padding keeps the focus ring of a first line link inside the clipped box
  @media .b-faq-item::details-content: browsers without it, or without interpolate-size, open at once; only the block axis is clipped so focus rings are not cut at the sides
{% endcomment %}
~~~~

## blocks/_gallery-image.liquid

~~~~text
{%- doc -%}
  One look of the shoppable-gallery section, as a list item: an image, a video, or both. With one product and no video
  it is a plain link to it. From two products, or with a video and one product, it is a link to the first product that
  the section script turns into a button opening the look window, filled from the <template> printed here; from two
  products the link also shows their number. The image prints the media tokens that the section replaces. The images in
  the template keep their own sizes and loading, except the cover under a video, which prints the sizes token so that the
  browser picks the file the grid already loaded. Without image and video, printed in the theme editor only.
  Below 48em, mobile_video plays instead of video; left empty, phones play the main one, and mobile_video filled alone
  serves every screen.

  @example
  {%- content_for 'blocks' -%}
{%- enddoc -%}
~~~~

## blocks/_gallery-image.liquid

~~~~text
{% comment %}
  Public knob --stf-b-gallery-image-ratio (image frame, default 4 / 5); the section sets 1 for square images.
  .b-gallery-image__link::after: the focus ring lies on the photo (no gap around it, and the swipe row clips an outer one):
  white between two dark bands reads on any picture; the outline stays in forced colors.
  .b-gallery-image__video: shown only while it plays; shoppable-gallery.js sets data-playing on [data-look].
  .b-gallery-image__play: marks a look with a video until it plays; the half black disc keeps the white icon at 3:1 on a
  white photo, the transparent border draws its edge in forced colors.
  .b-gallery-image__badge: black on white whatever the photo, inverted on hover.
  .b-gallery-image__look-media: fills the media column of the look window of the section.
  .b-gallery-image__look-cover: the cover under the video, seen until the video has a picture; without it iPhone shows
  white.
  .b-gallery-image__toggle: video-player.js writes data-state and removes hidden.
  .b-gallery-image__player [data-video-status]: visually hidden until the file fails (data-error), then shown at the
  top of the frame, clear of the toggle below and of the 44px column of the close and step buttons of the window at the
  end side; opacity 0 before that, so showing it is not counted as a layout shift.
  .b-gallery-image__thumbs: wraps instead of scrolling: browsers do not scroll to a focused button that is already partly
  visible, so a sideways row left the focused photo and its ring cut. Four stay in one row in a narrow column or with
  200% text on a phone: the caps are 23% of the row and, below 48em, 17vw.
  .b-gallery-image__thumb: the padding is a known background for the focus ring; the current one swaps 2px of it for a
  line, which forced colors keep. Below 48em the buttons are small: the photo is 48px wide and the padding is as wide
  as the ring, which so stays off the photo; two paddings make the 4px between photos, and the negative margin lines the
  first photo up with the product under it.
{% endcomment %}
~~~~

## blocks/_image-text-row.liquid

~~~~text
{%- doc -%}
  One row of the image with text section: an image beside its caption. Outside the theme editor a row
  without image, subheading, heading, text and link prints nothing, and a missing image prints no frame.
  The loading and sizes values are tokens: only the section knows the position and the layout.

  @example
  {%- content_for 'blocks' -%}
{%- enddoc -%}
~~~~

## blocks/_image-text-row.liquid

~~~~text
{% comment %}
  .b-image-text-row: the positioned box the caption link stretches over; public knobs: --stf-b-image-text-row-media-column (1 or 2), -media-position, -media-room, -media-max
  .b-image-text-row__content: grid-column takes the track the image leaves, also when the row has no image; min-height centers short text on the image itself, not on the image plus its scroll room; the explicit column lets a long word wrap
  .b-image-text-row__media::after: the scroll distance of a sticky image, zero high otherwise
  .b-image-text-row__frame: top clears one header bar; overflow clip, hidden would make a scroll container
  .b-image-text-row__image: the zoom only answers a hover on a row that has a link
{% endcomment %}
~~~~

## blocks/_media-column.liquid

~~~~text
{%- doc -%}
  One column of the media columns section: an image with its caption. Outside the theme editor an item
  without image, heading, text and link prints nothing, and a missing image prints no frame.
  The loading and sizes values are tokens: only the section knows the position and the column count.

  @example
  {%- content_for 'blocks' -%}
{%- enddoc -%}
~~~~

## blocks/_media-column.liquid

~~~~text
{% comment %}
  .b-media-column: the positioned box the caption link stretches over
  .b-media-column__media: min-height 0 keeps the shape when the image ratio differs from the frame
  .b-media-column__media from 48em: one or two wide columns would be taller than the screen, the image crops instead; without width 100% the ratio would narrow the frame
  .b-media-column__image: the zoom only answers a hover on an item that has a link
{% endcomment %}
~~~~

## blocks/_outfit.liquid

~~~~text
{%- doc -%}
  One outfit of the outfits section: an image and the set of products to buy together.
  The section builds its tabs from data-outfit-label and the id, and fills an empty name (also in
  data-set-name) with "Look" and the position. The image prints the media tokens that the section replaces.
  An outfit with neither image nor product is printed in the theme editor only.

  @example
  {%- content_for 'blocks' -%}
{%- enddoc -%}
~~~~

## blocks/_outfit.liquid

~~~~text
{% comment %}
  .b-outfit: image above the list, two equal columns from 48em.
  .b-outfit__media: public knob --stf-b-outfit-media-order (default 0); a parent sets 1 to put the image last.
  .b-outfit__image: the sizes attribute is computed for this 4 by 5 frame; no max-height.
  .b-outfit--single: image or list alone; declared after the media query so it wins there.
{% endcomment %}
~~~~

## blocks/_press-quote.liquid

~~~~text
{%- doc -%}
  One quote of the press-quotes section: logo, quote, author, publication name and a link to the article.
  From two quotes up, the section moves the logo into its row of tabs. It finds the root and the logo
  frame by their exact opening tags, and the name through data-press-name: change them in both files.
  The text size of the quote is a setting of the section, read here.
  The logo is decorative (alt=""), because the name is always printed as text next to it.
  A quote without text is printed in the theme editor only, even when it has a logo.

  @example
  {%- content_for 'blocks' -%}
{%- enddoc -%}
~~~~

## blocks/_press-quote.liquid

~~~~text
{%- comment -%}
  .b-press-quote: must stay display block, the value the section gives back to a closed quote.
  .b-press-quote__logo-image: styled on the image itself, because the section moves it out of its frame into a tab.
  The height is the 40 of logo_height above; width auto beats the width attribute of the image; contain keeps the shape of a logo wider than the screen.
  .b-press-quote__quote :is(ul, ol): merchant text has no classes; markers stay next to the centered lines.
{%- endcomment -%}
~~~~

## blocks/_product-accordion.liquid

~~~~text
{%- doc -%}
  One collapsible section of product information, for example care or shipping. The content setting can be connected to a metafield.
  Nothing is printed without a heading or when the content has no text.

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-accordion.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .product-accordion + .product-accordion: the space above belongs to the group only, so two sections share one divider
  - .product-accordion__summary: the plus and minus are two borders (they stay visible in forced colors); the upright one turns flat when open; display flex drops the marker, the ::-webkit rule covers Safari
  - .product-accordion__content li:has(a): short links in neighbouring list items need their centres 24px apart (WCAG 2.5.8); items without links keep their rhythm
  - .product-accordion__content > :first-child:has(a): a short link on the first line sits too close to the summary above, which is a target too
  - .product-accordion__title: an h2 for the outline, styled as a small label, so the heading preset is replaced
  - .product-accordion__content: merchant rich text; base.css removes all margins, so paragraphs and lists get their rhythm back here; headings typed there must not outsize the section title
  - @media .product-accordion: looser rhythm from the two column layout up
{% endcomment %}
~~~~

## blocks/_product-badges.liquid

~~~~text
{%- doc -%}
  Badges of the product page: sold out, sale and new for the selected variant, plus the product's custom badges.
  The root is always printed, empty when no badge applies: the product page script pairs the elements marked data-product-region="info" by their order, so their number must be the same for every variant.

  Needs closest.product from the caller (falls back to the global product).

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-buy-buttons.liquid

~~~~text
{%- doc -%}
  Buying area of the product page: quantity control, "Add to cart", Shopify's accelerated checkout buttons (wallets) and its installments banner. When the block setting is on, a sold-out variant shows the "Notify me" form instead (the buying form stays in the page, hidden), and the result of a posted request shows above the buying controls of any variant. With the sticky bar setting on, the bar (snippets/sticky-buy.liquid) follows the region. The region carries data-sold-out when the variant is sold out or does not exist.
  In a section with a product setting (featured-product) neither the sticky bar nor the installments banner is printed: both are for the product of the page.
  The product page script replaces the element marked data-product-region="buy" when the variant changes.
  The ids and the form are made for one buying area per section, so sections/main-product.liquid and snippets/product-info.liquid keep the first visible one only (with its sticky bar), using the main-product:buy comments around it, which it then removes. A second block is an empty wrapper, with a hint in the theme editor.

  Needs closest.product from the caller (falls back to the global product). The form id matches the one the variant picker points to.

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-description.liquid

~~~~text
{%- doc -%}
  The product description written in the admin, under an optional heading, always visible or collapsed.
  A collapsed description always has a heading, so it can be opened. Nothing is printed when the description has no content.

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-description.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  .b-product-description: same space above as the share row that follows; no divider in the always visible style
  .b-product-description__heading: an h2 for the outline, styled as the accordion titles, so the heading preset is replaced
  .b-product-description--collapsed: looks like one accordion section (spacing and divider), looser from the two column layout up
  .b-product-description__summary: the plus and minus are two borders as in the accordion (they stay visible in forced colors); display flex drops the marker, the ::-webkit rule covers Safari; min-width on the heading lets a long word wrap; base.css turns the transition off for reduced motion
{% endcomment %}
~~~~

## blocks/_product-media.liquid

~~~~text
{%- doc -%}
  Product gallery: a carousel of the product media (images, videos, 3D models) with optional thumbnails,
  and an optional zoom button that opens a full-screen dialog holding a second carousel with the images only.
  Only the media matching the selected variant's color are shown (see snippets/media-for-color.liquid); all of them
  when none matches, and all the 3D models when no model matches. The media of the selected variant comes first.
  The first media shown is the likely LCP: it loads eagerly with high priority. The root carries data-media-key, the ids of the media shown, in order.
  In the grid layout the same markup is a two-column grid on wide screens and a swipeable carousel on phones:
  no thumbnails or dots, a "1/N" counter, and one zoom button per image slide.
  A 3D model shows its cover image and opens on demand (see snippets/product-model.liquid); a product with a model also
  gets the "View in your space" button under the frame (see snippets/product-model-ar.liquid).
  Rendered as the static block "media" of the main-product section.

  Needs closest.product from the caller (falls back to the global product).

  @param {string} [media_layout] - 'grid' for the grid layout; anything else (default) is the slideshow

  @example
  {%- content_for 'block', type: '_product-media', id: 'media', closest.product: product, media_layout: section.settings.media_layout -%}
{%- enddoc -%}
~~~~

## blocks/_product-media.liquid

~~~~text
{% comment %}
  .product-media__frame: ratio 5/6 = design 580x695 (P01); container-type size lets the track take the frame height (100cqb) so mixed image ratios never shift the layout (CLS 0); contain keeps the whole image, the grey frame shows as letterbox like the design
  .product-media__zoom: button background = frame background (CM2) so it is invisible on grey yet keeps the icon at 3:1 over any photo
  .product-media__zoom-label: always laid out at its final box (absolute, left of the button, button rect unchanged) and only opacity flips 0 to 1 on hover/focus-visible, so no layout shift (CLS 0); opacity keeps the text in the accessibility tree as the button name (visibility/display would drop it, WCAG 2.5.3); pointer-events none so the hidden chip neither blocks the image nor triggers the button :hover; no transition (byte budget; also 0 motion under reduced motion); text color inherits from the button; font, size and line-height come from the body-sm class on the span. Left side, bg-secondary chip, uppercase, 12 padding, 4 gap: own choice, designer needs to confirm (P05 shows the label right of the plus, which would leave the frame at 24 inset)
  .product-media__frame:has([aria-current='true'][data-media-type]:not([data-media-type='image'])) .product-media__zoom: hides the zoom button (visibility, so no Tab stop, no layout shift) while the selected thumb is video/external_video/model; limit: plain dots (show_thumbnails off) carry no data-media-type, so the button stays visible there
  .overlay-dialog--modal.product-media__dialog: two classes beat .overlay-dialog--modal (width) and .overlay-dialog (max-height) whatever the bundle order, no !important; --stf-od-inset 0 lets the dialog fill the viewport; 0px keeps a unit because overlay-dialog subtracts it inside calc()
  .product-media__dialog .overlay-dialog__header: close button floats over the image like P06, so the panel keeps one row (body)
  .product-media__dialog .carousel: position static makes the sides controls center on the dialog, not on the tall scrolling content (sticky buttons); the body still scrolls the image
  .product-media__frame: --stf-product-media-zoom-room = the room of the zoom button (its inset + its size + 8 gap)
  .product-media__frame: --stf-product-media-zoom-size and -inset stop the zoom button from doubling with text at 200%, where it covered the 3D button and the 3D error text. Size: 17.7cqi = 44px in a 249px frame, the narrowest one (320px screen with a scrollbar), so 44 always wins at the normal text size. Inset: 24 as soon as the frame is 24 wider than 15rem (2 x 120), as on phones at the normal text size; 4 in a frame of 15rem or less, that is with enlarged text, where the error layout of snippets/product-model.liquid needs the height (same 15rem there; change both together)
  .product-media__frame > * (from 48em, frame of 18rem or more): the zoom button sits in the bottom right corner, so the dots or thumbnails keep its room free, and the viewer buttons go back to their default place. From 48em a frame narrower than 18rem means enlarged text (rem follows it): the row and the button do not fit side by side there, so the button stays in the top right corner as on phones
  .overlay-dialog--modal.product-media__dialog: carousel variables give the zoom prev/next 48px light-grey buttons with dark arrows (P06); 32 = nearest token to the design 30px edge
  .product-media__frame:not(.product-media__frame--grid): --stf-carousel-fg and -ring = dark arrows and dots with a white outline (FIX-81 H2, snippets/carousel.liquid); the grid keeps its scrim controls
  .product-media__image: height 100% overrides height:auto of base.css img: the track has a fixed height (100cqb) and object-fit: contain needs the image box to fill it
  .product-media__zoom-image: width 100% below 48em, 55% from 48em = design 711 of 1303 (P06); narrower than the frame so left/right keys belong to the carousel and up/down scroll the body
  .product-media__zoom: top right below 48em, bottom right from 48em; below 48em the thumbnail row (up to 12 dots, 288px) spans the frame bottom and the controls-end gap only applies from 48em, so a bottom right button would cover the dots (WCAG 2.5.8); no mobile design yet
  .product-media__frame--grid: a Liquid class rather than a relational selector, so Safari < 15.4 does not clip the grid; grid layout tile ratio 4/5 (video 535x667), on phones too. From 48em the frame stops clipping (no size container, no fixed ratio, visible overflow) so the grid can grow; no grey so the 2px gutter shows the page
  .carousel--static-wide .product-media__slide: position relative holds the zoom button; images fill the tile (cover), video and 3D keep contain on the grey tile. From 48em each tile is 4/5; min-height 0 stops the image ratio from stretching it
  .carousel--static-wide [data-media-type='model'] .product-media__image: the cover of a 3D model keeps its whole shape, like the viewer that replaces it
  .product-media__frame:has(> .product-media__zoom):not(:has(.carousel__dot--thumb)): with plain dots the zoom button can sit in the top right corner (phones, enlarged text), so the viewer buttons go one row below it (the reserve is the same 24 + 44 + 8)
  .product-media__open: covers the image; width/height needed because a button does not stretch from inset alone; reset of background/border/padding comes from base.css; cursor overrides base.css button
  .product-media__open:focus-visible: ring drawn inward (the tile can touch the viewport edge): light outline plus solid dark inset shadow, so one of the two reaches 3:1 on any photo; forced-colors keeps the outline
{% endcomment %}
~~~~

## blocks/_product-perks.liquid

~~~~text
{%- doc -%}
  Up to four short selling points, each with an optional icon. A point without text is skipped; with no text at all nothing is printed.
  Added by the merchant in the block area of the main-product section, below the buy buttons.

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-perks.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .product-perks[role='list']: the attribute outranks the list reset in base.css, which would drop the padding
  - .product-perks__text: long merchant words wrap inside the half column
  - @media .product-perks: looser rhythm from the two column layout up
{% endcomment %}
~~~~

## blocks/_product-pickup.liquid

~~~~text
{%- doc -%}
  Store pickup line of the selected variant, from the real store availability data. Only locations with local pickup turned on are counted.
  The root element is always printed, empty when there is nothing to say, so the product page script can replace it (data-product-region="pickup") when the variant changes.

  Needs closest.product from the caller (falls back to the global product).

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-price.liquid

~~~~text
{%- doc -%}
  Price of the selected variant on the product page, with an optional tax and shipping note below it.
  Prints "Unavailable" in place of both when the chosen option combination has no variant.
  The product page script pairs the elements marked data-product-region="info" by their order, so the root is always printed.

  Needs closest.product from the caller (falls back to the global product).

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-share.liquid

~~~~text
{%- doc -%}
  Share button of the product page: the script opens the device share sheet or copies the link of the selected variant, then writes the result into the status line.
  Added by the merchant in the block area of the main-product section, below the buy buttons.

  Needs closest.product from the caller (falls back to the global product).

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-share.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .product-share__button: the line under icon and label is the button border (base.css already resets the rest); ::before widens the hit area to 48 without moving the line
  - .product-share__button: text-transform because the UA resets it on buttons
  - .product-share__status: stays in the tree while empty (live region), takes space only with a message
  - @media (scripting: none) .product-share: the button does nothing without JS
{% endcomment %}
~~~~

## blocks/_product-stock.liquid

~~~~text
{%- doc -%}
  Stock status of the selected variant on the product page.
  The root is always printed, empty when the chosen option combination has no variant: the product page script pairs the elements marked data-product-region="info" by their order, so their number must be the same for every variant.

  Needs closest.product from the caller (falls back to the global product).

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-style-with.liquid

~~~~text
{%- doc -%}
  "Style it with": a row of product cards for the products listed in the metafield custom.style_with of the product.
  When that list has no product to show, the row shows up to 10 complementary products instead, picked in the
  Shopify Search & Discovery app and kept in its order. With neither, nothing is printed.
  Added by the merchant in the block area of the main-product section.

  Needs closest.product from the caller (falls back to the global product).

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-style-with.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .product-style-with__row: cards almost touch, as in the reference
  - .product-style-with__item: 78% of the column below 48em, 44% from 48em; matches card_sizes above
{% endcomment %}
~~~~

## blocks/_product-title.liquid

~~~~text
{%- doc -%}
  Product name as the heading (h1) of the product page.
  The page has one h1, so sections/main-product.liquid keeps the heading of the first visible title block only, using the main-product:title comments around it, which it then removes. A second block keeps an empty root, with a hint in the theme editor.
  The root is always printed: the product page script pairs the elements marked data-product-region="info" by their order, so their number must be the same for every variant.

  Needs closest.product from the caller (falls back to the global product).

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-variant-picker.liquid

~~~~text
{%- doc -%}
  Option picker of the product page: one group of radio buttons per product option, then the fit guide and the model line.
  A "Size chart" button opens a drawer with the page of the size_chart product metafield. It sits in the row of the first size option (name with the word "size"; rule in the doc of snippets/product-card.liquid), or below the groups when there is no such row.
  Fit guide reads the fit_guide product metafield (1 to 5); the model line reads model_info of the variant, else of the product. Each part is left out when its data is missing.
  The product page script replaces the element marked data-product-region="picker" when the variant changes and reads data-variant-id from it.
  The ids and the form are made for one picker per section, so sections/main-product.liquid keeps the first visible one only, using the main-product:picker comments around it, which it then removes. A second block is an empty wrapper, with a hint in the theme editor.

  Needs closest.product from the caller (falls back to the global product). The radios belong to the form "ProductForm-<section id>".

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-variant-picker.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .product-variant-picker__size-chart: in the flow under the groups when there is no size option; inside the size fieldset variant-options places it at the end of the legend row
  - .product-variant-picker:has(> .product-fit, > .product-variant-picker__model): fit and model end without the margin the option groups have, so the buy buttons would touch them
{% endcomment %}
~~~~

## blocks/_product-vendor.liquid

~~~~text
{%- doc -%}
  Vendor name of the product page.
  The root is always printed, empty when the product has no vendor: the product page script pairs the elements marked data-product-region="info" by their order, so their number must be the same for every variant.

  Needs closest.product from the caller (falls back to the global product).

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-videos.liquid

~~~~text
{%- doc -%}
  "See it in action": one round button per video of the product (metafield custom.action_videos), opening a modal dialog.
  The players wait in <template> elements, so no video is requested on load. With no usable video nothing is printed.
  Added by the merchant in the block area of the main-product section.

  Needs closest.product from the caller (falls back to the global product).

  @example
  {%- content_for 'blocks', closest.product: product -%}
{%- enddoc -%}
~~~~

## blocks/_product-videos.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .product-videos__item: 96px circles below 48em (three whole and part of the fourth at 375); from 48em five share the column, 128px at most, 56px at least
  - .product-videos__row .scroll-row__list (mask): phone-only edge fade while there is more to the end; off at the end (next aria-disabled), when the row is static and while an item holds focus so the ring is not faded. A browser without :has drops the whole rule, so no fade there
  - html:has(.product-videos__dialog[open]): base.css keeps a stable scrollbar gutter, which a dialog cannot cover (classic scrollbars: a light strip beside the black screen). Dropped only while this full-screen dialog is open; the page behind is hidden by it
  - .overlay-dialog.product-videos__dialog: two classes beat the .overlay-dialog--modal size whatever the bundle order; only this dialog is full screen and dark
  - .product-videos__dialog :focus-visible: base.css rings use the scheme text color, invisible on black
  - .product-videos__video: auto width and height with inset 0 keep the video's own ratio inside the stage (base.css already gives max-width 100%)
  - .product-videos__player: below 48em the two buttons sit under the video; from 48em beside it, never on top
  - .product-videos__dialog .product-videos__thumbs: two classes beat ul[role='list'] { padding: 0 }; safe center keeps the first thumbnail reachable when the row overflows
  - .product-videos__thumb-button[aria-current='true']: STATE written by the script; forced-colors would paint the transparent border of the others
  - @media (scripting: none): the buttons open nothing that plays without script
{% endcomment %}
~~~~

## blocks/_slide-video.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .slide__video-element: overrides base.css img, video { height: auto }
  - .slide__video-toggle: Video play/pause: bottom inline-end corner of the media. From 48em the hero controls sit bottom-centre or in a
      vertical column centred at the side, so this corner does not meet them; below 48em see the next three notes (a Right column is centred
      at the side there too and the frame is at least 384px high, so only a Bottom row needs the lift).
  - .slide:has(.slide__video-toggle) --stf-local-b-slide-video-size (< 48em): 36px with the same frame cap as the carousel buttons
      (same formula as --stf-carousel-button-fit in snippets/carousel.liquid, copied because a Right carousel with one slide does not set it), so text at 200% does not double it to 72px
  - .carousel--controls-bottom .slide[aria-roledescription]:has(.slide__video-toggle) --stf-local-b-slide-video-lift (< 48em; the attribute is printed by slide-frame only with two or more
      slides, so only when there is a control row; the carousel class only scopes it, Right controls are a column): with enlarged text the dot row reaches the corner, so the button moves above it
      (row inset + button + gap). (1rem - 16px) is 0 at the default text size, so it stays in the corner there and after page zoom;
      from about 101% text size the product by 999 passes that height, which then applies
  - .carousel--controls-bottom .slide[aria-roledescription]:has(.slide__video-toggle) .slide__content (< 48em): the bottom band grows to clear the lifted button; at the default text size
      8 + 36 + 8 is under the 64px of .slide__content, so nothing moves
  - .slide__video-toggle: above the overlay and content
  - .slide__video-toggle[data-paused] .icon:last-child: restores what display:none above removed; the icon snippet sets display with :where (specificity 0)
  - .slide__video-toggle:focus-visible: two-layer focus ring: light outline + dark halo, as the CTA
{% endcomment %}
~~~~

## snippets/article-card.liquid

~~~~text
{%- doc -%}
  Renders one blog post card: image, title, date and author, short summary and a "Read more" cue.
  The card has ONE link, on the title; CSS stretches it over the whole card. "Read more" is visual only.
  A post without an image prints no image box. CSS lives in this file.

  @param {article} article - Required. The blog post.
  @param {string} [heading_tag] - 'h2' (default) or 'h3'.
  @param {string} [layout] - 'grid' (default) or 'featured' (image beside the text from 48em). Sets the crop and the image sizes.
  @param {string} [loading] - 'lazy' (default), 'eager', or 'high' (eager with fetchpriority high, for the likely LCP image).
  @param {boolean} [show_date] - Prints the publish date.
  @param {boolean} [show_author] - Prints the author name.
  @param {boolean} [show_excerpt] - Prints the first 30 words of the excerpt, or of the content when there is no excerpt.

  @example
  {%- render 'article-card', article: article, loading: 'lazy', show_date: true -%}
{%- enddoc -%}
~~~~

## snippets/article-card.liquid

~~~~text
# excerpt_or_content is the whole post when there is no excerpt: keep text only, then cut.
  # The space before the closing tags keeps the words of two blocks apart; split and join
  # then leave one space between words, however many tags closed there.
~~~~

## snippets/article-card.liquid

~~~~text
{% comment %}
  .sn-article-card, .sn-article-card__link::after: the one link on the title covers the whole card; the focus ring of base.css stays on the title text
  .sn-article-card--featured: image beside the text from 48em; a post without an image gets one full-width column (auto columns)
  .sn-article-card__image: the server already crops; ratio and cover only protect a source image smaller than the box
  .sn-article-card__meta, .sn-article-card__more: fixed uppercase, as in the reference; __meta stays inline text so a long author name can wrap
  .sn-article-card__link: overrides base.css a color; underline only on hover and keyboard focus
{% endcomment %}
~~~~

## snippets/article-comments.liquid

~~~~text
{%- doc -%}
  Comments of a blog post: the published list (10 per page), and the form with its error and success states.
  Prints nothing when comments are turned off for the blog. Works without JavaScript. CSS lives in this file.

  @param {article} article - Required. The blog post.
  @param {blog} blog - Required. Its blog; decides whether comments wait for approval.
  @param {string} section_id - Required. Id of the calling section, used to keep element ids unique.

  @example
  {%- render 'article-comments', article: article, blog: blog, section_id: section.id -%}
{%- enddoc -%}
~~~~

## snippets/article-comments.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  .sn-article-comments, __form, __status: targets of the page links, the form action and autofocus; the offset keeps them below the sticky header
  .sn-article-comments__author, __content: written by a stranger, a long unbroken string must wrap
  .sn-article-comments__content :where(* + *): base.css removes all margins
  .sn-article-comments__input: text-secondary, not --stf-input-border, which is below 3:1 against the page in color schemes 3 and 4 (WCAG 1.4.11)
  .sn-article-comments__input[aria-invalid='true'], __status[data-state='error']: a thicker border in the text color, not --stf-status-danger (1.57:1 in scheme 3); the width survives forced colors
  .sn-article-comments__submit: public knob of the button snippet, 44px touch target
{% endcomment %}
~~~~

## snippets/back-to-top.liquid

~~~~text
{%- doc -%}
  Renders the floating "back to top" link. CSS only: the link scrolls to "#top", so the caller must give <html> that id.
  Render it once, inside <footer> (the stylesheet relies on that position), only when the setting is on.

  @param {string} scheme - Color scheme id applied to the link
  @param {string} [position] - 'left' or 'right' (default); logical side, so it mirrors in RTL
  @param {number} [show_after] - Scroll distance in px before the link enters the screen (default: 400)
  @param {boolean} [show_mobile] - false hides the link below 768px (default: true)

  @example
  {%- render 'back-to-top', scheme: settings.back_to_top_color_scheme.id, position: 'right', show_after: 400, show_mobile: true -%}
{%- enddoc -%}
~~~~

## snippets/back-to-top.liquid

~~~~text
{% comment %}
  body:has(> footer > .sn-back-to-top): the frame is positioned against <body>, so it ends where the page ends.
  .sn-back-to-top inset-block: starts one small viewport plus the "show after" distance down the page, so the sticky link
    enters the screen only after that scroll. min(100%, …) keeps the frame inside <body>: a short page never grows.
  .sn-back-to-top container-type: size, lets the @container rule below read the frame height without JS.
  .sn-back-to-top z-index: header - 2, one step under the sticky buy bar (header - 1).
  .sn-back-to-top pointer-events: the tall empty frame must not swallow clicks; only the link takes them.
  @container (height < 3rem): on a short page the frame is too small for the largest button (3rem, --stf-size-48), so the
    link leaves the layout and the tab order. rem on purpose: it follows the text size chosen by the visitor (WCAG 1.4.4).
  .sn-back-to-top__link inset-block-end: adds the sticky buy bar space whenever the page has the bar, not only while it
    shows, so the link does not jump during scrolling.
  .sn-back-to-top__link:focus-visible outline-offset: negative, so the focus ring (scheme text color) is drawn on the
    scheme background, not on the page behind the button.
  body:has(:focus-visible…) .sn-back-to-top__link: opacity 0 while keyboard focus is elsewhere, so the floating link never
    fully covers the focused control (WCAG 2.4.11). Tabbing to the link shows it again. Text fields (:read-write) and
    select are left out because they can match :focus-visible after a mouse click too. Number fields still hide the link:
    a quantity field (40px wide) is smaller than the link, which could cover all of it. So do radios, checkboxes, ranges
    and buttons.
  body:has(dialog[open]:not(:modal)) .sn-back-to-top__link: a non-modal dialog (newsletter popup without JS) has no top
    layer, so hide the link instead of painting it over the dialog. Own rule: a browser without :modal drops only this one.
  id="top" on <html> (layout/theme.liquid): makes Tab start again from the top of the document after following "#top".
    On <body> instead, Firefox skips the first link (the skip link) on the next Tab.
{% endcomment %}
~~~~

## snippets/button.liquid

~~~~text
{%- doc -%}
  @param {string} [tag] - 'a' (default) or 'button'
  @param {string} [href] - URL, used when tag is 'a'
  @param {string} [new_tab] - open link in a new tab (tag 'a' with href)
  @param {string} [type] - 'button' (default) | 'submit' | 'reset', used when tag is 'button'
  @param {string} [disabled] - native disabled, used when tag is 'button'
  @param {string} [label] - visible text
  @param {string} [style] - 'solid' (default) | 'outline' | 'soft'
  @param {string} [icon] - file name in assets; 'none' = no icon
  @param {string} [icon_position] - 'none' (default) | 'left' | 'right' | 'only'
  @param {string} [name] - form field name, printed only when tag is 'button' and not blank
  @param {string} [form_id] - id of the form the button belongs to, printed only when tag is 'button' and not blank.
  @param {string} [accessible_label] - accessible name for icon-only buttons
  @param {string} [attributes] - extra trusted attributes string (block.shopify_attributes; popovertarget...)
  @param {string} [class] - extra CSS classes

  @example
  {% render 'button', tag: 'button', type: 'submit', label: 'Add to cart', disabled: true %}
  {% render 'button', tag: 'button', type: 'submit', label: 'Add to cart', name: 'id', form_id: product_form_id %}
{%- enddoc -%}
~~~~

## snippets/button.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - @media (hover: hover): Sau có hiệu ứng thì làm lại sau
  - .button: a long label wraps and the button grows, never cut (WCAG 1.4.4). height fit-content, not auto: a row or grid
    with align-items stretch would pull an auto height button as tall as its neighbor
  - .button: public knob --stf-sn-button-min-height raises the minimum height, e.g. a 44px touch target when the theme
    size is 40px. A min-height of the caller would win or lose with the order of the bundle
  - .button: overflow-wrap anywhere, not break-word: a long word must also stop counting in the width of a parent that
    shrinks to its content (countdown bar), or it runs off the screen. min-width keeps the button from collapsing
  - .button: side padding capped at 10vw, 32px on a 320 screen, so it only gives way when the text is enlarged; without
    the cap two 56px paddings leave a slide button one letter per line at 200%. vw, not %: a percentage counts as 0 when
    the button is sized to its label, so the label would wrap
  - .button--icon-only: 0px with its unit, min() does not take a plain 0
{% endcomment %}
~~~~

## snippets/carousel.liquid

~~~~text
{%- doc -%}
  Renders a carousel frame: region, optional controls (previous, dots, pause, next) and a scroll-snap track.
  The caller supplies the slides as HTML (capture); this snippet does not wrap them.
  Behavior comes from the <carousel-slider> custom element (assets/carousel-slider.js); CSS lives in this file.
  Each slide must be an element like:
  <div class="carousel__slide" role="group" aria-roledescription="slide" aria-label="{{ 'carousel.slide_label' | t: index: forloop.index, count: count }}" data-block-id="{{ block.id }}" {{ block.shopify_attributes }}>...</div>
  Hero with vertical controls (end) needs a height: the caller sets --stf-carousel-height on the carousel-slider element (for example in its own {% style %} on "#<id>").
  With controls it also renders an empty status region (role="status", data-carousel-status, visually hidden) that the script fills with the slide label; data-label-slide on the root holds the "[i] of N" template.
  The focusable track (tabindex="0") has role="group" and its accessible name is the same label as the carousel root.
  With count <= 1 no controls, no autoplay and no script are rendered; there is nothing to scroll, so the track gets no tabindex and the root no aria-roledescription.

  @param {string} id - Required. Unique carousel id on the page; the track id is "<id>-track".
  @param {string} label - Required. Already translated carousel accessible name.
  @param {string} slides - Required. Slides HTML (use capture).
  @param {number} count - Required. Number of slides, used for dots and labels.
  @param {string} [variant] - 'hero' (default) or 'bar'
  @param {string} [controls_position] - 'end' (default; any other unknown value also falls back to 'end'; a vertical column on the end side at every viewport: the extras of 'bottom', such as its z-index, click-through gaps and --stf-carousel-controls-end, do not apply), 'bottom' or 'sides' (previous/next on both sides, centered on the frame; use with show_dots: false, not together with thumbnails: the thumbnail layout wins); ignored for 'bar'
  @param {object} [thumbnails] - Media in slide order (media.preview_image, media.media_type). When passed, each dot becomes a thumbnail button (carousel__dot--thumb) with a small image and data-media-type; no second set of buttons. The thumbnail of a 3D model also gets a badge (carousel__thumb-badge) and says "3D model" in its name. Use only with controls_position 'bottom': with 'end' the vertical thumbnail column overflows the frame (measured at 1440: controls 400px tall in a 320px frame)
  @param {boolean} [follow] - Adds data-carousel-follow on the root (hook for zoom/scroll-follow behavior); defaults to false
  @param {boolean} [glide] - Seamless glide: when true (and the carousel has controls) the root carries data-glide and every step slides exactly one frame in the direction of travel, including last to first; false keeps the current scrolling; defaults to false
  @param {boolean} [autoplay] - Autoplay with a pause button; defaults to true
  @param {number} [interval] - Seconds between slides; defaults to 5 (blank or <= 0 also gives 5)
  @param {boolean} [show_dots] - Show dots; defaults to true for 'hero', false for 'bar'
  @param {string} [controls_style] - 'default' (default) or 'minimal'. 'minimal' adds the class carousel--controls-minimal (flat controls, long dot bar) and, with autoplay, data-progress (the current dot shows the time to the next slide). Only applies to variant 'hero' with controls, controls_position 'end' or 'bottom'; with thumbnails only 'bottom' qualifies, and from 48em the thumbnail buttons keep their standard look; otherwise ignored. Applies at every viewport. With 'end' the track is vertical at every viewport once the script runs, and from two slides it can be swiped and scrolled vertically; with 'bottom' it is swiped horizontally
  @param {string} [class] - Extra CSS classes on the carousel
  @param {boolean} [landmark] - Root role: true (default) gives role="region"; false gives role="group" (use when many carousels repeat on one page, for example inside product cards, to avoid duplicate landmarks)
  @param {boolean} [static_wide] - Static list on wide screens: from 48em this snippet itself lays the slides out in a two-column grid and hides the controls and counter; on touch devices prev/next are hidden below 48em too. Adds the class carousel--static-wide and data-static-wide on the root (hooks for the caller CSS and the script). Defaults to false
  @param {boolean} [counter] - Adds a visual "1/N" counter (data-carousel-counter, aria-hidden) after the track, only when count > 1; defaults to false

  Public CSS variables: set them on the carousel-slider element or any ancestor; all optional (default = the standard look):
  --stf-carousel-fg: hero control glyph color, also the bars of the 'minimal' style (default: on-media color)
  --stf-carousel-ring: a color for the focus halo of hero buttons and dots, in every style (default: --stf-carousel-dim, else scrim). With the 'minimal' style, setting it also draws a sharp 1px outline around previous/next and the dots in place of their soft shadow
  --stf-carousel-dim: hero control background disc/pill (default: scrim); with the 'minimal' style, the background of previous/next and the dot row (default: transparent)
  --stf-carousel-button-size: prev/next/pause button size (default: 36px)
  --stf-carousel-end-inset: with controls_position 'end', below 48em only: distance of the column from the end side (default: space-16; from 48em it is space-32)
  --stf-carousel-sides-inset: padding of the 'sides' controls row (default: space-16)
  --stf-carousel-controls-end: with controls_position 'bottom', from 48em only: space kept free on the right side of the frame (in both text directions) for a button the caller places, such as zoom (default: 0). It narrows the whole controls row: thumbnails end before that space, and a row of dots stays centered until it would enter the space, then moves left. The dots are placed right only when the carousel frame is a size container (container-type) as wide as the carousel
  From 48em the thumbnail row ignores a caller's --stf-carousel-fg and --stf-carousel-ring (both are reset to their defaults there).
  --stf-carousel-button-fit: READ ONLY, NOT a caller variable. This snippet sets it on the carousel-slider element: with controls_position 'bottom' at every viewport (the 'minimal' style with autoplay: below 48em only), and with controls_position 'end' in the 'minimal' style below 48em. It is not set otherwise ('sides', 'bar', 'end' without the minimal style, which includes one slide, and the minimal cases above from 48em). Value: size-36, capped at 12cqi but never below 0.1125 x container-xs (36px). Read by the prev/next/pause size here (behind --stf-carousel-button-size) and by sections/slideshow.liquid (--stf-slide-px-end, Right below 48em). blocks/_slide-video.liquid copies the formula instead of reading it, because a Right carousel with one slide does not have it
  --stf-carousel-interval: NOT a caller variable. The script writes it on the carousel-slider element (with a unit, for example 5000ms) for the 'minimal' progress bar; CSS reads it. Do not set it from the calling file

  @example
  {%- capture carousel_slides -%}
    <div class="carousel__slide" role="group" aria-roledescription="slide" aria-label="{{ 'carousel.slide_label' | t: index: 1, count: 2 }}">One</div>
    <div class="carousel__slide" role="group" aria-roledescription="slide" aria-label="{{ 'carousel.slide_label' | t: index: 2, count: 2 }}">Two</div>
  {%- endcapture -%}
  {%- render 'carousel', id: 'promo', label: 'Promotions', slides: carousel_slides, count: 2 -%}
{%- enddoc -%}
~~~~

## snippets/carousel.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .carousel__track: horizontal by default, also before the element is defined; hidden scrollbar keeps the track clean
  - .carousel__track:focus-visible: inset outline: the track edge can sit at the viewport edge (overrides the offset of base.css :focus-visible)
  - .carousel:not(:defined) .carousel__controls: no script yet: buttons would be dead; the box keeps its place (CLS 0)
  - .carousel[data-paused] .carousel__pause .icon:last-child: restores what display:none above removed; the icon snippet sets display with :where (specificity 0)
  - .carousel__dot: logical sizes: the vertical column only flips writing-mode on .carousel__dots and on the dot pseudo-elements (see the controls-end note). The 1.5rem box is the touch target, the dot is ::before
  - .carousel__dot::before: fixed box: the bar is 20px in the 24px box (hence * 5 / 6, so it follows a capped box) and the idle dot is the same bar scaled to 4px (transform only, no layout shift on slide change). scale is physical, so the vertical column swaps the axis
  - .carousel--hero: hero: controls float over the slides, 3 positions
  - .carousel--hero .carousel__controls: max-inline-size + flex-wrap + justify-content: width max-content overflowed narrow frames (quick view at 320); the row now wraps (dots drop to a second line) and stays centered. Unchanged when it fits. The 'bottom' position turns this off, see .carousel--controls-bottom .carousel__controls (except minimal with autoplay). The vertical column (controls-end) has height max-content, so it never wraps
  - .carousel--hero :is(.carousel__button, .carousel__dots): dim disc / pill behind every hero control: light glyphs stay legible on light and dark slides
  - .carousel--hero :is(.carousel__button, .carousel__dot):focus-visible: two-layer focus ring: outline in the control color + halo in the opposite tone (light on dark, or dark on light when the caller sets --stf-carousel-fg and -ring), >= 3:1 on light and dark slides (overrides base.css :focus-visible color and offset)
  - .carousel--bar:has(> .carousel__controls): bar: prev | track | next | pause on one row, controls dissolve into the grid
  - .carousel--bar:has(> .carousel__controls): :has keeps the single-slide bar (no controls) a plain block without the empty columns
  - .carousel__thumb: display:none below 48em so the lazy thumbnail is never fetched; the dot (::before) shows instead
  - .carousel--controls-sides .carousel__controls: prev/next on both sides, centered on the frame (zoom dialog); the row ignores pointer events so slides stay clickable, buttons get them back
  - .carousel--hero .carousel__controls:has(.carousel__dot--thumb): thumbnail row (>= 48em) sits 28px from the start edge and 28px from the bottom (P01); prev/next are hidden there (thumbnails navigate; kept in the DOM for < 48em); max-inline-size leaves --stf-carousel-controls-end (default 0) free on the end side for a button the caller places (zoom); --stf-carousel-fg and -ring are reset (initial) on this row, so thumbnail color, badge and focus ring ignore what a caller set for the bars
  - .carousel--hero .carousel__dots:has(> .carousel__dot--thumb): at most 8 visible (--stf-carousel-thumb-max), more scroll sideways. Width 56 = size-56, gap 10 = size-10 (design 56x72, step 66); height from aspect-ratio 56/72
  - .carousel__dot--thumb .carousel__thumb: position absolute inside the relative thumb: image height 100% against an auto-height grid cell fell back to the photo ratio (84px tall); now the box ratio decides
  - .carousel__thumb-badge: 3D model mark on a thumbnail, from 48em like the thumbnail itself; same glyph and disc colors as the other hero controls, so it reads on any photo
  - public variables (--stf-carousel-fg, -dim, -button-size, -sides-inset, -controls-end): documented with their defaults in the LiquidDoc block at the top of this file
  - .carousel--hero .carousel__dots:has(> .carousel__dot--thumb): border-radius 0 overrides the pill radius of the hero dots so the first and last thumbnails are not clipped
  - .carousel--hero .carousel__dots:has(> .carousel__dot--thumb): padding 4px + margin -4px: overflow clips both axes, so the room holds the focus ring (outline 2px + halo 4px, extent 4px) while thumbnail positions stay unchanged
  - .carousel__dot--thumb[aria-current='true']: selected thumb gets a 2px underline in the scheme text color (not currentColor: hero sets the on-media color); the others keep a transparent border so nothing shifts
  - .carousel__dot--thumb[aria-current='true']: box-shadow = 2px scheme-bg line under the underline: the underline sits over the photo and vanished on dark photos (1:1 measured); now it always has a light neighbour (PRD-17a T02, LUU Y 4)
  - .carousel__dot--thumb (forced-colors): transparent border would show as a system color, so idle = Canvas and selected = Highlight
  - .carousel--controls-end .carousel__controls: controls move to a vertical column at the end side at every viewport (does not depend on :defined). Inset --stf-carousel-end-inset (16px) below 48em, 32px from 48em (the min-width block right after)
  - .carousel--controls-end :is(.carousel__prev, .carousel__next) .icon: arrow-left / arrow-right turn into up / down
  - .carousel--controls-end .carousel__dot::before / ::after: older Safari forces writing-mode on button back to horizontal, so the vertical-lr of .carousel__dots never reaches the bars; declared on the pseudo-elements themselves
  - .carousel--controls-end:defined .carousel__track: vertical track only once the script runs
  - .carousel--controls-end:not([aria-roledescription]):defined .carousel__track (below 48em): one slide (no controls) keeps the horizontal track: in a column the slide would not stretch to the minimum height a caller gives the track
  - .carousel--controls-end:defined .carousel__controls ~ .carousel__track: two or more slides only (the class is printed for one slide too). Wheel and swipe step slide by slide, then chain to the page at the first and last one (overscroll-behavior-y stays at its initial auto). Descendant .carousel__slide: theme blocks wrap slides in div.shopify-block
  - .carousel[data-sliding] .carousel__track: glide in progress: snap off (else the browser drags the track mid-effect) and overflow-anchor off (Firefox drifted up to 900px on the vertical slideshow). Specificity 0,3,0 equals the :defined vertical snap rule, so it wins by coming later in the file, no !important
  - .carousel__slide[data-slide-move]: the two slides that move (leaving and arriving); JS sets --stf-carousel-move-from / -to as full translate values and only listens to animationend/animationcancel. 'both' keeps the leaving slide at its end point until JS cleans up (no one-frame flash) and the arriving one at its start. Duration = 2 x base (600ms); base.css reduced-motion rule already shortens animation-duration, so no extra rule here
  - @keyframes carousel-slide-move: only translate (compositor)
  - .carousel--controls-minimal (every viewport, PRD-11d; must stay AFTER the controls-end block: equal specificity on the dot scale, the later rule wins): flat controls, long dot bar (PRD-11c). Variables --stf-carousel-bar-* are set once on the root and flip per axis: default horizontal LTR, :dir(rtl) mirrors, controls-end is the vertical column (direction ltr on the dots keeps the physical order; those rules must stay after the :dir(rtl) rule, equal specificity)
  - .carousel--controls-bottom:not([data-progress]) --stf-carousel-bar-travel (used by the minimal style only): the long bar shrinks in a narrow frame so previous, dots and next stay on one row. 0.775 x container-xs = 248px = two 36px buttons, two 8px gaps and six 24px dots plus the 4px bar end at the normal text size; what is left of the frame (less the room of the caller button) is the travel, from 24px (0.075) to the full 52px. Set on the root because --stf-carousel-bar-shift reads it there; this selector beats the .carousel--controls-minimal default
  - .carousel--controls-minimal .carousel__dot: the 24px box stays the touch target. The bar is a 4px high pseudo-element, travel + 4px long (56px when there is room), clipped by clip-path inset() (4px = idle dot, full = current); no width/height is animated. Dots after the current one shift by the travel with translate, so the gap between neighbours is the same at every moment: clip-path and translate share duration 2 x base and --stf-ease-out and start in the same style change (aria-current and the ~ selector flip together). .carousel__dots reserves the travel at its end with padding so its rect never changes
  - .carousel--controls-minimal .carousel__dot::before / ::after: ::before = dim bar (--stf-carousel-fg 50% mixed with --stf-carousel-ring, or with transparent when no ring is set; in the color, never opacity: the shadow is drawn from the alpha), ::after = bright layer, opacity 0 on idle dots. clip-path and opacity transition on both states, so growing and shrinking use the same rhythm. The shadow is one drop-shadow filter on .carousel__dots (clip-path would cut a box-shadow)
  - .carousel--controls-minimal[data-progress] ... ::after: bright layer fill, @keyframes carousel-bar-fill (scale only, linear, length = --stf-carousel-interval, written by JS with a unit). Without JS the interval falls back to 0s and fill both = full bar. No data-running and no data-paused = paused in place (hover, focus, off screen); data-paused = no animation = full bar. The scale origin follows the axis (--stf-carousel-bar-origin)
  - .carousel--controls-minimal :is(.carousel__prev, .carousel__next): no disc, --stf-carousel-fg glyph with the sharp --stf-carousel-ring outline; the triple drop-shadow is only the fallback when no ring is set and does not guarantee 3:1 on light slides; .carousel__pause: black 50% disc (not --stf-color-scrim, which is 70%); hover (only with hover: hover, any width) = white disc, gray glyph mixed from overlay and on-media (not --stf-scheme-*: dark schemes give light text), no shadow
  - .carousel--controls-minimal .carousel__dots:has(> .carousel__dot--thumb) (from 48em): thumbnails keep the standard look: no shadow filter, no shift, no bright layer over the photo
  - .carousel--controls-minimal outline (--stf-carousel-ring): --stf-local-carousel-ring is invalid while the public color is not set, so filter falls back to the soft shadow; when set, four 1px drop-shadows (hairline, no blur) draw a sharp outline around glyphs, bars and the focus ring, and the idle bar mixes the glyph color with the outline color so it stays solid
  - .carousel--controls-minimal :is(prev, next, dots) background: --stf-carousel-dim, transparent unless a caller sets it (quick view with video below 48em, where the buttons sit under the frame on the scheme background)
  - .carousel--controls-minimal (forced-colors): bar = ButtonText, bright layer = Highlight, filter off, Canvas background on prev/next/dots (the minimal variant is transparent, so ButtonText would sit on the image); the buttons keep the ButtonText border of the shared rule
  - .carousel__counter: visual "1/N" at the bottom end, dim pill behind white text (>= 4.5:1 on any photo); pointer-events none so taps reach the slide under it
  - .carousel--static-wide: below 48em prev/next exist only for a mouse (hover and fine pointer); touch swipes
  - :is(.carousel--controls-end, [data-progress]).carousel--controls-minimal (below 48em): the same frame caps and single row as .carousel--controls-bottom:not([data-progress]) below, for 'end' and for the minimal row with autoplay (the slideshow in both positions). Without them five dots at 200% text left the 320px frame and the pause button wrapped onto the slide text. At the normal text size the tokens win. The column caps its dot in cqw: its dots are in vertical writing mode, where cqi without a size container is the viewport height (48px dots at 200% text, over the slide text). --stf-carousel-bar-travel keeps cqi: the column uses it on the dots, so there it follows the viewport height, not the frame width (also when the carousel is an inline-size container), and the long bar shortens only on a short screen
  - .carousel--controls-bottom .carousel__controls: slides may hold positioned boxes (zoom button, 3D viewer), which would paint over the controls that precede the track. The row ignores pointer events and its items get them back, so the gap between them stays clickable for the slide. The gap cap 2.5vw is 8px on a 320px screen, so it only acts on enlarged text
  - .carousel--controls-bottom:not([data-progress]): every bottom row except the minimal one with autoplay (data-progress is printed exactly then; that row is capped below 48em only, see the minimal rule above). Dots and buttons are rem, so text at 200% doubled them and six slides took three rows over the middle of a phone frame. The caps follow the frame: 7cqi per dot and 12cqi per button, so six dots and two buttons take 6 x 7 + 2 x 12 = 66% of it and stay on one line with their gaps. cqi is measured on the nearest size container, else the viewport: the frame on the product page, but the whole dialog panel in quick view, where the caps are looser once the image takes half of the panel. The caps never go under 24px (0.075 of 320px, the touch target) and 36px (0.1125); the thumbnail width has the same kind of cap (12cqi, like a button), never under 56px (0.175); at the normal text size the tokens always win, so nothing changes. A --stf-carousel-button-size set by the caller is not capped. The minimal bar is placed from the dot size, so it follows the cap
  - .carousel--controls-bottom .carousel__controls (same scope): nowrap keeps the dots between the two buttons. Wrapped, the buttons took lines of their own and twelve slides covered the 3D button in the middle of a phone frame. max-inline-size keeps one gap on each side of a full row (on the right the space of --stf-carousel-controls-end when it is larger; --stf-carousel-controls-room carries it and is set only from 48em, internal to this file), else the frame would clip the focus ring of the two buttons; it only acts when the dots do not fit on one line
  - .carousel--controls-bottom .carousel__dots (same scope): more dots than the row can hold wrap inside the pill, which shrinks down to one dot, instead of leaving the frame
  - .carousel--controls-bottom .carousel__controls (from 48em): stays centered until its right edge would enter the space of --stf-carousel-controls-end, then moves left just enough (50cqi = half the frame, only when the frame is the nearest size container; 50% = half the row). Physical direction on purpose: the caller button sits on the right in both text directions
  - .carousel--static-wide from 48em: static two-column list, no controls or counter, an odd last slide takes the whole row; block-size auto drops the caller height; overflow-anchor none so reordering slides does not scroll the page. Must stay AFTER the .carousel--hero rules (equal specificity on display)
{% endcomment %}
~~~~

## snippets/cart-free-shipping.liquid

~~~~text
{%- doc -%}
  Free shipping progress for the current cart. The threshold is the price of the first variant of the threshold product.
  Without a parameter the product comes from the theme settings: the international one when the selected country
  differs from the store's country and that setting is filled, otherwise the general one.
  Prints nothing when the bar is turned off, without a product, with a zero price, an empty cart or a cart that needs no shipping.

  @param {product} [threshold_product] - overrides the theme settings; the bar then shows even when the setting that turns it off is unchecked
  @param {boolean} [text_only] - print only the message, without markup (for live region strings)

  @example
  {% render 'cart-free-shipping' %}
{%- enddoc -%}
~~~~

## snippets/cart-free-shipping.liquid

~~~~text
{% comment %}
  .sn-cart-free-shipping__message: balance keeps a centred two-line sentence from leaving one word behind.
  .sn-cart-free-shipping__bar: native progress restyled. The fill uses the scheme text colour (3:1 or more on every scheme); the track is decorative because the sentence states the amount.
  ::-webkit-progress-bar, ::-webkit-progress-value, ::-moz-progress-bar: one rule per engine, a shared selector list would be dropped as a whole.
  forced-colors: author backgrounds are replaced, so the track gets an edge and the fill a system colour.
{% endcomment %}
~~~~

## snippets/cart-line-edit-dialog.liquid

~~~~text
{%- doc -%}
  Empty dialog for changing the options of a cart line. The script fills it with the section cart-line-edit when a pencil of cart-line-item opens it.
  Render it once per cart, even when the cart is empty, outside the cart form and outside the regions a cart redraw replaces.

  @param {string} id_prefix - Required. 'CartDrawer' or 'CartPage'; the dialog id is "<id_prefix>-LineEdit".
  @param {boolean} [is_page] - Pass true on the cart page: the backdrop covers the whole page. Default false.

  @example
  {% render 'cart-line-edit-dialog', id_prefix: 'CartDrawer' %}
{%- enddoc -%}
~~~~

## snippets/cart-line-edit-dialog.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - States are written by script on .sn-cart-line-edit-dialog: data-state="loading" | "error" | "both" | "unknown"; no data-state = loaded. aria-busy is on __content only, so the status and error lines are never inside a busy element
  - .sn-cart-line-edit-dialog: flex, not grid: a sticky grid item cannot leave its own row
  - .sn-cart-line-edit-dialog__status: last and one line high even when empty, so a message moves neither the options nor Save
  - .sn-cart-line-edit-dialog__error:not(:empty): stays in view while a tall dialog is scrolled; z-index because the option fieldsets are positioned; the offset covers the top padding of .sn-cart-sheet__body
  - .sn-cart-line-edit-dialog__content: min-height is about a product with two options, so the dialog does not jump when the section arrives; display grid stretches the section to it
  - [data-state='loading']::before: moving line instead of fading the options: secondary text of scheme 3 is too close to 4.5:1 to be faded. A border, so it shows in forced colors; with reduced motion base.css stops it at full width
  - .sn-cart-line-edit-dialog__content:empty: placeholder while the options load; replaced by the message in the error state
  - [data-state='error'] __content:empty, [data-state='both'] and [data-state='unknown'] __content: only the message is left
{% endcomment %}
~~~~

## snippets/cart-line-item.liquid

~~~~text
{%- doc -%}
  Renders one cart line as a list item: image, product link, details (named options, selling plan, line item properties, line discounts, price of one item), line price with the original price struck through when discounted, quantity control, edit button (products with several variants), remove link and an empty alert paragraph for line errors.
  Render it inside a <ul role="list"> that sits inside the cart <form>.
  Image: the variant's own image, else the first product media of the variant's color (media-for-color), else the image of the line.

  @param {object} item - Required. A line_item from cart.items.
  @param {number} index - Required. 1-based position of the line (forloop.index).
  @param {string} [id_prefix] - Id prefix for the error paragraph and the quantity field; defaults to 'CartLine'. Use another prefix when two carts are on one page.
  @param {boolean} [stepper] - Print minus/plus buttons in the quantity control. Default false.
  @param {string} [edit_dialog_id] - Id of the dialog the edit button opens (snippets/cart-line-edit-dialog.liquid). Omit to print no edit button.
  @param {string} [image_loading] - 'lazy' (default) or 'eager'; pass 'eager' for a line that can be the LCP image.

  @example
  {% for item in cart.items %}
    {% render 'cart-line-item', item: item, index: forloop.index, stepper: true %}
  {% endfor %}
{%- enddoc -%}
~~~~

## snippets/cart-line-item.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .cart-line-item: Narrow: price under the name. FR-CD-2: media 88 = 80 + 8 (no token). Empty error row has 0 height because there is no row-gap.
  - .cart-line-item columns: the text column never gets narrower than its content (quantity control), so the image column (up to --stf-cli-media) gives way when text is enlarged. main-cart's own grid uses the same columns.
  - .cart-line-item__tools: one flex item, so the edit button and the remove link always wrap below the quantity control together
  - @media (scripting: none) .cart-line-item__edit: the dialog is filled by script, without it the button does nothing
  - .cart-line-item__actions: the remove link wraps below the quantity control when the column is narrow.
  - .cart-line-item__name, .cart-line-item__variant, .cart-line-item__variant p: Long unbroken strings must wrap; base.css sets break-word on p, which would override the inherited value. The price is left out so an amount never breaks between digits.
  - .cart-line-item__name: anchors the touch-target ::after
  - .cart-line-item__name: base.css a color is accent
  - .cart-line-item__name: design requires uppercase; overrides preset tt-body
  - .cart-line-item__name::after: AC-T02-A2: the name box is one text line (18), so the 24px target is extended by an out-of-flow pseudo-element (no layout impact). It overlaps the variant line (not interactive): accepted.
  - .cart-line-item__variant: design requires uppercase; overrides preset tt-body
  - .cart-line-item__property: customer text and file names keep their typed case.
  - .cart-line-item__price-compare: own line, so both prices fit the narrow price column of main-cart and leave room for the name in the drawer.
  - .cart-line-item__remove: base.css a color is accent
  - .cart-line-item__name, .cart-line-item__edit, .cart-line-item__remove: 2.4.7: keep the focus ring (2px + 2px offset) uncropped when the overlay-dialog body scrolls the target into view.
  - .cart-line-item__error: Empty <p role="alert"> has no box height (no row-gap, no margin); the gap below is added only once JS writes a message.
  - .cart-line-item__error: FR-CD-6: color omitted (inherits scheme text, same as the name); set --stf-status-danger when it passes contrast on all schemes
  - .cart-line-item__info, .cart-line-item__price: text block is vertically centered on the image; a long name grows the row
{% endcomment %}
~~~~

## snippets/cart-sheet.liquid

~~~~text
{%- doc -%}
  Modal sheet of one cart tool, shown over the cart drawer; render it next to the drawer dialog, not inside it (header with title and close button, body).
  Open it with a button: command="show-modal" commandfor="<id>" aria-haspopup="dialog".
  overlay-dialog.js drives it through data-overlay-dialog; the overlay-dialog classes are not used.

  @param {string} id - Required. Unique dialog id on the page; the title id is "<id>-title".
  @param {string} title - Required. Already translated title; it is the dialog accessible name, so never leave it blank.
  @param {string} tool - Required. Tool name printed in data-cart-tool, e.g. 'note'.
  @param {string} content - Required. Body HTML (use capture).
  @param {boolean} [is_page] - The sheet opens over a page instead of the cart drawer: adds the class sn-cart-sheet--page (backdrop over the whole page). Default false.

  @example
  {%- capture sheet_body -%}<p>Body</p>{%- endcapture -%}
  {%- assign sheet_title = 'cart_drawer.note_label' | t -%}
  {%- render 'cart-sheet', id: 'CartDrawer-NoteSheet', title: sheet_title, tool: 'note', content: sheet_body -%}
{%- enddoc -%}
~~~~

## snippets/cart-sheet.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .sn-cart-sheet: same place and width as the drawer (overlay-dialog--drawer-end), physical margins so it stays right in RTL. Overrides base.css dialog margin:auto and the UA modal max sizes, padding and border; the panel fills it so only the backdrop closes it
  - .sn-cart-sheet overflow-wrap: long words wrap as they do in the drawer body; the sheet sits outside it
  - .sn-cart-sheet: position fixed + inset 0 hold it in place while it fades out in browsers without the overlay transition
  - .sn-cart-sheet::backdrop: covers the viewport (click anywhere closes) but paints only the drawer below its header: the taller of the close button (36) and one title line, + 2 x space-16 + hairline. font-size and line-height mirror the h2 preset so 1lh is the title line; a title that wraps is not covered
  - .sn-cart-sheet::backdrop (reduced motion): the base.css reset does not reach ::backdrop
  - .sn-cart-sheet--page::backdrop: over a page there is no drawer header to leave clear, so the whole page is dimmed like behind the other overlays
  - .sn-cart-sheet--page (48em up): centered, because the page has no drawer edge to line up with; below 48em it stays a bottom sheet
  - .sn-cart-sheet__close: stays at the top edge when the title wraps
  - .sn-cart-sheet__body: the top padding keeps the focus ring of the first field unclipped
{% endcomment %}
~~~~

## snippets/cart-summary.liquid

~~~~text
{%- doc -%}
  Money rows of the current cart: subtotal, one row per cart level discount, total and the tax sentence. No buttons.

  @param {string} [class] - extra CSS classes

  @example
  {% render 'cart-summary' %}
{%- enddoc -%}
~~~~

## snippets/cart-summary.liquid

~~~~text
{% comment %}
  Public knobs: --stf-sn-cart-summary-gap (space between rows), --stf-sn-cart-summary-taxes-align.
  .sn-cart-summary__row, .sn-cart-summary__taxes: design shows capitals; set on the elements because the body-* presets declare text-transform on them.
  .sn-cart-summary__row: a long amount drops under its label instead of squeezing it; overflow-wrap anywhere is for long discount titles.
  .sn-cart-summary__amount: overflow-wrap normal, a number never breaks between digits.
{% endcomment %}
~~~~

## snippets/cart-tools.liquid

~~~~text
{%- doc -%}
  Tools row of the cart drawer: the button that opens the order note sheet, and the line for a failed save.
  Prints nothing when the cart note theme setting is off. Needs the dialog CartDrawer-NoteSheet on the page.

  @example
  {% render 'cart-tools' %}
{%- enddoc -%}
~~~~

## snippets/css-variables.liquid

~~~~text
{%- comment -%}
  Mục tiêu là chuyển theme setting (config/settings_schema.json) -> biến css mà base.css dùng
  Dùng thẻ {% style %} không phải <style> để theme Editor cập nhật màu/font xem trước ngày khi merchant kéo chỉnh, không cần tải lại trang.
  Quy tắc scheme:
    - Mọi biến màu phụ thuộc scheme khai báo trong khối .color-{{ scheme.id }} bên dưới và mọi scheme phải có đủ cùng một bộ biến.
    - Không ghép var(--stf-scheme-*) vào biến khai báo ở :root - giá trị sẽ bị chốt them scheme - 1
{%- endcomment -%}
~~~~

## snippets/facet-buttons.liquid

~~~~text
{%- doc -%}
  Renders the button that opens the filter panel and the button that opens the sort menu (the two dialogs of
  facet-dialogs). Place it first in a toolbar inside <collection-facets>, which updates the number of active filters
  and the sort label. With a sort button the host must set --stf-od-anchor to a dashed ident unique to the instance.

  @param {string} [panel_id] - Id of the filter panel; blank prints no Filter button
  @param {number} [active_count] - Number of removable filters in effect; printed next to "Filter" when above 0
  @param {string} [sort_id] - Id of the sort menu; blank prints no sort button
  @param {string} [sort_label] - Name of the sort option in effect, not escaped

  @example
  {%- render 'facet-buttons', panel_id: 'FacetDrawer-main', active_count: 2, sort_id: 'FacetSort-main', sort_label: 'Featured' -%}
{%- enddoc -%}
~~~~

## snippets/facet-buttons.liquid

~~~~text
{%- comment -%}
  CSS notes (kept out of the shipped stylesheet):
  - class names: main-collection__* is kept from the section this markup came from, so its HTML did not change (PRD-35); rename in the refactor
  - .main-collection__filter-button: uppercase is fixed on purpose (the look measured before FIX-33); it no longer follows the menu text settings, which belong to the menu
  - .main-collection__sort-button: pushed to the end below 48em when a Filter button exists; anchor of the sort menu (--stf-od-anchor is set per instance in the style tag of the host)
  - .main-collection__sort-button, .main-collection__size: 16px divider (border image, so the 44px target keeps its height) before each control that follows another, from 48em. The grid size control of main-collection is listed here because it only takes the divider when it follows one of these buttons
{%- endcomment -%}
~~~~

## snippets/facet-dialogs.liquid

~~~~text
{%- doc -%}
  Renders the filter panel (active filter chips, filter form, submit button) and the sort menu. Both are dialogs opened
  by the buttons of facet-buttons. Place it inside <collection-facets>, outside [data-facets-results].
  Also holds the CSS of .main-collection__results: put that class on the [data-facets-results] element, so its height
  is kept and a loading bar shows while results are replaced.

  @param {object} results - Required. The collection object, or the search object after a search
  @param {string} [panel_id] - Id of the filter panel; blank prints no panel
  @param {string} [sort_id] - Id of the sort menu; blank prints no menu. The host then sets --stf-od-anchor (see facet-buttons)
  @param {string} [form_id] - Unique id of the filter form on the page; needed with panel_id
  @param {number} [active_count] - Number of removable filters in effect; chips and "Clear all" are printed when above 0
  @param {string} [clear_url] - URL without any filter: every value url_encoded, joined by a plain "&" (not "&amp;"). HTML-escaped here for a search, printed as is for a collection
  @param {string} [sort_value] - Value of the sort option in effect; needed with sort_id
  @param {string} [base_url] - Start of the sort links when results has no url (search), e.g. '/search?q=shirt'; every value url_encoded
  @param {string} [apply_label] - Translated label of the submit button once scripted, e.g. "Show 12 products", printed as is
  @param {boolean} [show_count] - Print the product count after each filter value
  @param {boolean} [show_group_name] - Print the filter name before the value in each chip
  @param {boolean} [open_default] - Open every filter group by default
  @param {string} [swatch_size] - 'small' (default) or 'large'

  @example
  {%- render 'facet-dialogs', results: collection, panel_id: 'FacetDrawer-main', form_id: 'FacetForm-main', active_count: 0, clear_url: collection.url, apply_label: 'Show 12 products' -%}
{%- enddoc -%}
~~~~

## snippets/facet-dialogs.liquid

~~~~text
{%- comment -%}
  CSS notes (kept out of the shipped stylesheet):
  - class names: main-collection__* is kept from the section this markup came from, so its HTML did not change (PRD-35); rename in the refactor
  - .main-collection__results: --stf-main-collection-results-hold is set inline by collection-facets JS (height to keep while results are swapped, CLS). With a dialog open the full value holds; with none, at most one screen, so closing early leaves no long blank
  - .main-collection__results[aria-busy='true']::after: loading bar over the top edge (::after paints above the cards). The results are not dimmed: the cards stay clickable and secondary text on the brown scheme is 4.63:1, so any opacity below 0.977 fails contrast. It starts after half the base duration, so fast responses do not flicker. A border, not a background, so forced colours keep it. scaleX(0) during the delay (fill backwards); with reduced motion base.css ends the single run at once and the bar stays full width
  - .main-collection__chip: overrides base.css a colour and the UA link underline; the transparent border shows in forced colours
  - .main-collection__active-clear: overrides base.css a colour; underline stays from the UA link style
  - .main-collection__apply-count, .main-collection__apply-fallback: the label with a count only once the element is defined (scripted)
{%- endcomment -%}
~~~~

## snippets/facet-filters.liquid

~~~~text
{%- doc -%}
  Renders the storefront filtering form (GET): one collapsible group per filter. The sort in effect is kept in a
  hidden input (disabled when the URL has none, so no empty sort_by is sent); sort choices are in facet-sort.
  Group kinds: list (checkbox), swatch (color or image tile with a text label), availability (switch, "In stock" only),
  price range (two sliders, hidden until scripted, plus two number inputs).
  The form has no script; submit it with a button elsewhere on the page that uses form="<form_id>".
  With the search object the form goes to the search page and keeps the search itself (terms, types, prefix) in hidden inputs.

  @param {object} results - Required. The collection object, or the search object after a search, whose filters are shown.
  @param {string} form_id - Required. Unique id of the form on the page, e.g. 'FacetForm-main'; also the prefix of every input id.
  @param {boolean} [show_count] - Print the product count after each filter value
  @param {boolean} [open_default] - Open every group by default; a group with an active filter is always open
  @param {string} [swatch_size] - 'small' (default) or 'large'; sets the modifier class on swatch tiles

  @example
  {%- render 'facet-filters', results: collection, form_id: 'FacetForm-main', show_count: true -%}
{%- enddoc -%}
~~~~

## snippets/facet-filters.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .facet-filters__summary: room for the minus/plus mark
  - .facet-filters__summary::before, .facet-filters__summary::after: minus/plus: two bars; the vertical one (::before) rotates flat when open, leaving a minus. transform only. No -50% translate, and the rotation turns on the top edge: at 1x both 1px bars stay on whole pixels
  - .facet-filters__input--switch: height stays 24: the input is its own touch target (WCAG 2.5.8)
  - .facet-filters__swatch: white swatch needs an edge; margin keeps 8px between tiles of both sizes; keeps its colour in forced colours
  - .facet-filters__count: inline after a real space; the margin brings the visible gap to about 8px. Forced colours repaint its own colour, so a disabled one is set to GrayText too
  - .facet-filters__swatch--empty: keeps the tile space so the text lines up with the other rows
  - .facet-filters__swatch-image: overrides base.css img height:auto
  - .facet-filters__summary::before, .facet-filters__summary::after: forced colours drop currentColor backgrounds
  - .facet-filters__range: public knobs --stf-facet-filters-from / --stf-facet-filters-to (percentages, default 0% / 100%), written by the collection script
  - .facet-filters__range::before: the track, inset by half a handle so the fill stops line up with the handle centres
  - .facet-filters__range-input: two ranges share one cell; only the handles take the pointer
  - .facet-filters__range-input: background: none overrides the input fill of base.css, which would hide the track behind it
  - .facet-filters__range-input:focus-visible: the ring moves to the handle, both inputs have the same box
  - .facet-filters__range-input::-webkit-slider-thumb: box-sizing is not covered by the base.css reset on this pseudo-element; the two vendor rules cannot be grouped
  - .facet-filters__price: two columns, one when large text leaves no room for them (WCAG 1.4.4); the minimum is in rem, so it grows with the text size
{% endcomment %}
~~~~

## snippets/facet-sort.liquid

~~~~text
{%- doc -%}
  Renders the list of sort links for a collection or for search results. Each link keeps the active filters and the
  template view and only changes sort_by, so sorting works without script. The page number is dropped on purpose.
  Meant to sit inside a dialog: the current link has autofocus, so opening the dialog focuses the sort in effect.

  @param {object} results - Required. The collection object, or the search object, whose sort options and filters are used.
  @param {string} current - Required. Value of the sort option in effect; its link gets aria-current="true".
  @param {string} [base_url] - Start of every link when results has no url (the search object), e.g. '/search?q=shirt'; every value in it url_encoded. Defaults to results.url

  @example
  {%- render 'facet-sort', results: collection, current: collection.default_sort_by -%}
{%- enddoc -%}
~~~~

## snippets/facet-sort.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .sn-facet-sort__link: overrides base.css a colour and the UA underline: these are menu rows
  - .sn-facet-sort__link: flex-wrap moves the icon under a label too wide to share the line, so the label gets the whole row
  - .sn-facet-sort__link: the side padding gives way first at large text: 7.5em keeps the longest English word, "Alphabetically,", whole
  - .sn-facet-sort__link:focus-visible: drawn inside, the dialog body scrolls and would clip an outward ring
  - .sn-facet-sort__icon: always printed, shown on the current row only, so no text moves
{% endcomment %}
~~~~

## snippets/header-nav.liquid

~~~~text
{%- doc -%}
  Horizontal navigation for the site header (desktop layouts with inline navigation).
  A first-level item with children is a <details> with a dropdown panel: a "View all" link to the item itself
  (omitted when its url is empty or "#"), the second-level links and the third-level links indented below them.
  Items without a url (empty or "#") are printed as plain labels, not links.
  The behaviour (hover / click, Esc, outside click) is added by the header-nav custom element; without it the <details> still work.

  @param {linklist} menu - Link list shown as the navigation (required)
  @param {string} section_id - Id of the host section, makes the <details> group name unique (required)
  @param {string} [open_on] - 'hover' (default) or 'click', written to data-open-on

  @example
  {%- render 'header-nav', menu: section.settings.menu, section_id: section.id, open_on: 'hover' -%}
{%- enddoc -%}
~~~~

## snippets/header-nav.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .header-nav: hidden below 75em (the Menu button takes over; 48em-74.99em looks like the drawer layout); display none also removes the links from the Tab order. Font follows the menu setting (--stf-ff-menu, --stf-tt-menu); the markup has no preset class, so the size repeats the body-sm token (line-height and letter-spacing stay inherited; rows have a fixed min-height).
  - .header-nav: align-self stretch + the flex chain make every first-level item as tall as the bar row, so the panel (top 100%) touches the bottom edge of the header with no gap (hover stays alive, WCAG 1.4.13).
  - .header-nav__list: justify-content comes from --stf-header-nav-justify, set by the layout modifier on .site-header__bar (start by default, center for logo-left-center); the list wraps instead of overflowing because the grid column is minmax(0, ...).
  - .header-nav__link, .header-nav__sublink: color inherit overrides the base.css a accent colour; menu text follows .header-nav, whose colour (scheme text, white on the transparent header) is the one that transitions.
  - .header-nav__chevron: overrides the header icon size (--stf-icon-size is set on the bar); turns upside down when open (compositor only).
  - .header-nav__panel: absolute, so no layout shift; max-height uses --stf-sh-height, which does not exist when sticky is off, hence the 80px fallback (two-line header or an announcement bar need more than 56px); max width 320px; the last item of a menu with 5 or more items anchors its panel to the right edge so it cannot run off screen (--stf-header-nav-panel-end, set by the layout modifier; logo-center-inline puts the menu at the start of the bar, so it keeps start anchoring there); two header heights are kept free (the header itself plus the bar or section above it when the page is not scrolled); scrolls inside, overscroll contained. Colours are the scheme background and text, never the transparent white. Top border dropped: the panel sits on the header edge.
  - .header-nav__sublink: focus ring drawn inward, the panel scroll box would clip an outer ring.
  - .header-nav__sublist--nested: third level shown indented under the second level, no fly-out.
  - @media (prefers-reduced-motion: no-preference): opacity and transform only; the base.css reduced-motion reset also zeroes durations.
{% endcomment %}
~~~~

## snippets/icon.liquid

~~~~text
{%- doc -%}
  Renders an inline decorative SVG icon (currentColor)

  @param {string} [name] - Asset file name without extension
  @param {string} [class] - Extra CSS classes on the wrapper span

  @example
  {%- render 'icon', name: 'arrow-right', class: 'button__icon' -%}
{%- enddoc -%}
~~~~

## snippets/image-loading.liquid

~~~~text
{%- doc -%}
  Loading priority of a hero image, decided by the position of the current section in the template.
  Prints exactly one word: `high` (first section: eager + fetchpriority high), `lazy` (4th section or later)
  or `eager` (2nd and 3rd section; also when the position is unknown, as in the theme editor or the
  Section Rendering API). Callers capture the output and strip it. This is the only place that defines the rule.

  @param {number} [index] - Position of the section in the template (pass `section.index`); nil means unknown, so `eager`.

  @example
  {%- capture hero_loading -%}{%- render 'image-loading', index: section.index -%}{%- endcapture -%}
  {%- assign hero_loading = hero_loading | strip -%}
{%- enddoc -%}
~~~~

## snippets/late-script.liquid

~~~~text
{%- doc -%}
  Prints a script tag, or holds the script back on the home page: from the third template section on, and in every
  section group. A held tag has type="text/late", so the browser does not run it; assets/late-scripts.js does, later.
  Everywhere else, in the theme editor and in the Section Rendering API (section.index is nil) the tag passed in is
  printed unchanged.

  @param {string} tag - Required. The whole script tag as the caller would print it: src="…" plus type="module" or defer.
  @param {string} [keep] - Any non-blank value prints the tag unchanged (the script is needed at once).

  @example
  {% capture late_tag %}<script src="{{ 'scroll-row.js' | asset_url }}" type="module"></script>{% endcapture %}{% render 'late-script', tag: late_tag %}
{%- enddoc -%}
~~~~

## snippets/localization-form.liquid

~~~~text
{%- doc -%}
  Country/region, currency (3-letter code only) and language selector (Shopify Markets). Renders in two parts that share one dialog:
  'toggle' = the button that opens the dialog (header desktop, drawer footer); 'dialog' = ONE modal dialog with the
  Shopify localization form, rendered once per page outside <site-header> and the drawer dialog.
  Outputs nothing (0 nodes) when the selector is off, or when there is a single country and a single language.
  Each toggle is a native Invoker Command button (command="show-modal"), so no JS is needed.
  From 48em the dialog is a dropdown anchored to the toggle; below 48em it stays a right-hand drawer.
  The dialog title is visually hidden (still its accessible name).
  The dialog also holds a search box wrapped in <localization-search> (it always has at least 2 choices). The box is
  hidden by default and needs JS to appear and filter; without JS the option buttons still work. The list is printed once.
  <localization-search> must stay a direct child of the dialog scroll area (.overlay-dialog__body): localization-search.js
  reads parentElement.scrollTop and is what reveals the search box. The script tag is printed after the dialog.
  The dialog part sets one custom property, --stf-localization-anchor (the anchor name shared by toggle and dialog).

  @param {string} part - Required. 'toggle' or 'dialog'.
  @param {string} section_id - Required. Section id; the dialog id is "Localization-<section_id>".
  @param {string} [location] - 'header' (default), 'drawer' or 'footer'. Toggle only; header also prints the vertical divider; drawer and footer load the flag lazily.
  @param {boolean} [always_visible] - Toggle only, location 'header' only: keep the toggle visible on mobile (header without a drawer). Adds class localization-form__trigger--always.
  @param {boolean} [show_country_selector] - Show the country/region selector
  @param {boolean} [show_country_name] - Show the country name in the toggle
  @param {boolean} [show_country_flag] - Show the country flag
  @param {boolean} [show_language_selector] - Show the language selector

  @example
  {%- render 'localization-form', part: 'toggle', location: 'header', section_id: section.id, show_country_selector: true, show_country_name: false, show_country_flag: true, show_language_selector: true -%}
  {%- render 'localization-form', part: 'dialog', section_id: section.id, show_country_selector: true, show_country_flag: true, show_language_selector: true -%}
{%- enddoc -%}
~~~~

## snippets/localization-form.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .localization-form__trigger: color is set here, not inherited: the transparent header rebinds --stf-scheme-text after body computed its color
  - .localization-form__flag: 20x15, box kept before the image loads
  - .localization-form__trigger--header: header: desktop only; mobile gets the drawer footer toggle
  - .localization-form__trigger--always: header without a drawer: visible at every width (same specificity, placed after the rule above)
  - .localization-form__trigger--header .localization-form__toggle: hit area wider than the 20px flag + text
  - .localization-form__divider: no opacity token: 30% of the text colour, matches the design rule
  - .localization-form__trigger--drawer: drawer footer: full-bleed rule (negative margin cancels the body padding)
  - .localization-form__trigger--drawer: position (panel bottom) and the 32px gap above the rule are set by menu-drawer (flex column + spacer)
  - .localization-form__trigger--drawer: cancels the drawer body bottom padding (overlay-dialog --stf-od-pad, first value)
  - .localization-form__trigger--drawer: keeps the 44px toggle off the panel edge
  - .localization-form__trigger--drawer: stays visible at every width (owner decision: keep the region picker in the desktop menu too)
  - .localization-form--dialog: dialog
  - .localization-form__search: sticky on top of the scroll area with a solid background; the dialog body top padding is 0 (see .localization-dialog .overlay-dialog__body) so no text shows above it while scrolling
  - .localization-form__search-input: border uses the input token; border-radius comes from the base.css input rule (input radius factor); the start padding leaves room for the icon
  - .localization-form__search-icon: decorative, lets the click reach the input
  - .localization-form__option: gap and padding-inline capped in % so 200% text in a 320px window does not break names letter by letter
  - .localization-dialog .overlay-dialog__body: scroll-padding = input height + the 2 paddings of .localization-form__search; keeps the focused row out from under the sticky box (WCAG 2.4.11)
  - .localization-dialog .overlay-dialog__body: body top padding 0 at every width (also the mobile drawer), the search box carries its own padding
  - .localization-form__option[aria-current='true']: secondary background like hover, plus the underline on the name, because the background alone is too faint
  - @media (min-width: 48em) + @supports: dropdown only when anchor positioning exists; otherwise the drawer stays (also from 48em, the header toggle then still opens the drawer)
  - .localization-form__toggle (header, drawer): anchor-name on the button, not the wrapper (header wrapper also holds the divider, which would shift the right edge); header and drawer toggles share one name on purpose: the browser takes the last element that has a box, so menu open = the drawer button (later in the DOM), menu closed = the header button
  - .localization-form__option: padding-inline keeps the inside focus ring (offset -2px) off the flag and the currency code
  - .overlay-dialog.localization-dialog: two classes beat .overlay-dialog--drawer-end (height 100%, max-height none, margin auto-left, width) without !important; bundle order is not guaranteed
  - .overlay-dialog.localization-dialog: --stf-od-from none: shown with opacity only, because the flip direction is unknown
  - .overlay-dialog.localization-dialog: width is a fixed token, height uses 50dvh minus 32px: percentages here resolve against the anchor area (a 46px-wide area at the footer, and a box that always "fits" would never flip). Fixed width is also what lets flip-inline work for the footer button at the left edge
  - .overlay-dialog.localization-dialog: margin-block 8px = gap between button and box; position-area block-end span-inline-start = box under the button, right edges aligned; fallbacks flip-block, flip-inline, both (footer button touches left and bottom)
  - .overlay-dialog.localization-dialog: no padding and no header line, so the header (hidden title, hidden close button) takes no room and the search box is at the top
  - .overlay-dialog.localization-dialog: --stf-localization-height is written by localization-search.js while the customer types, so filtering does not shrink a box that opened upwards; unset = height follows the content; max-height keeps it under the cap when the window shrinks
  - .localization-dialog .overlay-dialog__close: laid over the end of the search box, seen only on keyboard focus (same pattern as overlay-dialog --dropdown); z-index because the sticky search box comes later in the DOM and would paint over it
  - .overlay-dialog.localization-dialog: border thin scheme-border, because a white box on a white page shows no edge; two classes beat .overlay-dialog border 0 and the forced-colors CanvasText rule (forced colors still recolours it)
  - .overlay-dialog.localization-dialog::backdrop: no dim and no blur for the dropdown; the backdrop still receives clicks, so click-outside closes
  - [hidden] (search box, rows, groups): base.css `[hidden]:not([hidden='until-found'])` uses !important, so a display set here never un-hides them
  - .localization-form__option:focus-visible: outline-offset is negative (inside the row) because the scroll area (.overlay-dialog__body, overflow) clips a 2px outline plus 2px offset on rows touching its top/bottom edge (WCAG 2.4.7); same fix as .overlay-dialog__body:focus-visible
  - .localization-form__status: size comes from the body-sm class (same as the rows); padding only when it has text, so the empty live region stays 0 high but keeps a box (display not none)
  - .localization-form__option[aria-current='true'] .localization-form__option-name: the current item is the only row with an underline (2px); hovering a row changes its background only, so the two differ by shape, not colour (WCAG 1.4.1; also in forced-colors)
  - @media (hover: hover): the open button underlines its text (fixed offset like site-header); a row only changes background; no opacity, no size change
  - @media (forced-colors: active): forced colors: a background is dropped, so the divider takes a system colour; the toggle gets a frame
{% endcomment %}
~~~~

## snippets/media-caption.liquid

~~~~text
{%- doc -%}
  Subheading, title, text and the single link of one media item. Prints nothing without content.
  With a link and no label the title becomes the link; with neither, a fallback label is used.
  The caller sets position relative on its item so the link can cover the whole of it.

  The title is always printed as h2 and followed by a marker comment; the calling section may turn it into h3.
  Data attributes carry quotes or an opening bracket so escaped merchant text can never match them.

  @param {string} [subheading] - plain text above the title
  @param {string} [heading] - plain text title
  @param {string} [text] - plain text, line breaks are kept
  @param {string} [link_label] - visible link text, ignored without a link
  @param {string} [link] - destination url

  @example
  {% render 'media-caption', heading: heading, text: text, link_label: link_label, link: link %}
{%- enddoc -%}
~~~~

## snippets/media-caption.liquid

~~~~text
{% comment %}
  .sn-media-caption: items stay stretched so the break-word rule of base.css can wrap long strings
  .sn-media-caption__link: one link per item; its ::after covers the positioned item of the caller, so the link itself must stay unpositioned
  .sn-media-caption__link: color inherit because the title link would otherwise take the accent color of base.css
{% endcomment %}
~~~~

## snippets/media-for-color.liquid

~~~~text
{%- doc -%}
  Ids of the product media that belong to the color of a variant, printed as `,id,id,` in the product's media order.
  Prints nothing when the product has no color option, when the color name has no letter or digit left after handleize,
  or when no media matches.

  The color option is the first option with a swatch on any of its values. A media matches when the color name appears,
  as whole words, in the alt text or the file name of its preview image (so videos and 3D models follow the same rule).
  An alt equal to the product title is ignored, because it may stand in for an empty alt.

  Same rule as the card swatch images in snippets/product-card.liquid; change both together.
  Only the first 50 media are checked: a Liquid `for` stops there without pagination.

  @param {product} product - the product that owns the media
  @param {variant} variant - the variant whose color is looked for

  @example
  {%- capture matched_media_ids -%}
    {%- render 'media-for-color', product: product, variant: product.selected_or_first_available_variant -%}
  {%- endcapture -%}
{%- enddoc -%}
~~~~

## snippets/media-tokens.liquid

~~~~text
{%- doc -%}
  Fills in the loading and sizes tokens that media item blocks print, because a theme block knows neither
  the position of its section nor the column layout. Only the first image of the section may load early,
  following the image-loading rule; every other image is lazy. Items without an image print no token.

  The blocks pass 'media-sizes' (or 'media-sizes-landscape' for a landscape image, ratio above 1.1) and
  'media-loading' to image_tag. Tokens are matched with their quotes, which escaped merchant text cannot contain.

  @param {string} html - captured output of the section blocks
  @param {string} sizes - value of the sizes attribute
  @param {string} [sizes_landscape] - value for landscape images that the frame crops; same as sizes when omitted
  @param {number} [index] - pass `section.index`; nil means unknown

  @example
  {% render 'media-tokens', html: list_html, sizes: '(min-width: 48em) 50vw, 75vw', index: section.index %}
{%- enddoc -%}
~~~~

## snippets/menu-drawer.liquid

~~~~text
{%- doc -%}
  Renders the navigation drawer (modal dialog opened by the header Menu button).
  Main menu items with children become <details> accordions (up to 3 levels). The <menu-drawer> element
  wraps the content; menu-drawer.js (loaded by a deferred script tag after the element) upgrades the accordions to drill-down panels.
  Open it with a button: command="show-modal" commandfor="MenuDrawer-<section_id>" aria-haspopup="dialog".

  @param {string} section_id - Required. Section id; the dialog id is "MenuDrawer-<section_id>".
  @param {object} menu - Required. Main menu (linklist) shown as the main navigation.
  @param {object} [secondary_menu] - Secondary menu (linklist); first level only, small text.
  @param {object} [account_menu] - Customer account menu (linklist); first level only, shown last.
  @param {boolean} [show_arrow] - Show the arrow on items that have child links
  @param {string} [drawer_style] - 'sidebar' (default) or 'below'. Sidebar adds the logo and hides the dialog title visually.
  @param {object} [logo] - Image of the header logo (sidebar only); blank shows the shop name
  @param {number} [logo_width] - Logo width in px (sidebar only); default 85
  @param {string} [shop_name] - Text shown when there is no logo (sidebar only)
  @param {boolean} [show_country_selector] - Passed to 'localization-form' (drawer footer toggle)
  @param {boolean} [show_country_name] - Passed to 'localization-form'
  @param {boolean} [show_country_flag] - Passed to 'localization-form'
  @param {boolean} [show_language_selector] - Passed to 'localization-form'

  @example
  {%- render 'menu-drawer', section_id: section.id, menu: linklists['main-menu'], show_arrow: true, drawer_style: 'sidebar' -%}
{%- enddoc -%}
~~~~

## snippets/menu-drawer.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .menu-drawer.overlay-dialog: drawer width 480 in both styles (plan 0.2); overrides overlay-dialog drawer-start 600 from 48em
  - .menu-drawer__content: custom element is inline by default
  - .menu-drawer__content:has(> .localization-form__trigger--drawer): only with the localization footer: flex column filling the scrolling body, so the footer sits at the panel bottom when the menu is
      short and follows the last item in the scroll flow when it is long (sticky would cover a nav item). Without it, block as before.
  - .menu-drawer__content:has(> .localization-form__trigger--drawer)::after: spacer: grows to push the footer down, never below 32px; order keeps the footer after the drill-down panels menu-drawer.js appends
  - .menu-drawer .menu-drawer__link, .menu-drawer .menu-drawer__summary: menu font setting replaces the preset font (heading-6xl uses --stf-ff-heading)
  - .menu-drawer__content--menu-weight :is(...), .menu-drawer__content--menu-spacing :is(...): the modifier classes exist only when the menu weight/tracking settings differ from default (same condition as css-variables.liquid emitting --stf-fw-menu/--stf-ls-menu), so default CSS is unchanged; two classes (0,2,0) beat the single-class text presets without !important; placed last so they also win the equal-specificity panel-title rules; the list = elements inside the drawer content that read --stf-ff-menu/--stf-tt-menu (panel-title is appended by menu-drawer.js inside the content); the overlay-dialog title sits outside the content and is not covered
  - .menu-drawer__link, .menu-drawer__summary: base.css a { accent color }
  - .menu-drawer__link, .menu-drawer__summary: fixed offset for current/hover underline: an em offset on large text is not painted in forced-colors
  - .menu-drawer__nav > .menu-drawer__list > .menu-drawer__item > :is(.menu-drawer__link, .menu-drawer__open, .menu-drawer__details > .menu-drawer__summary): level 1 of the main nav follows the menu uppercase setting (Below + Sidebar); secondary/account keep their own case
  - .menu-drawer__open: a button is fit-content, a summary is block
  - .menu-drawer__sublist: margin, not padding: ul[role=list]{padding:0} (base.css, 0,1,1) beats a one-class padding
  - .menu-drawer__details[open] > .menu-drawer__summary .menu-drawer__arrow: ">" keeps an open parent from rotating the arrows of its child levels
  - .menu-drawer__link[aria-current='page']: current page: underline, not colour only (WCAG 1.4.1)
  - .menu-drawer__back-text: fixed offset, see above
  - .menu-drawer__link:hover, .menu-drawer__summary:hover .menu-drawer__summary-text, .menu-drawer__back:hover .menu-drawer__back-text: underline on hover, colour kept: opacity 50% drops text below 4.5:1
  - @keyframes menu-drawer-enter: view change: the entered view fades and slides in (compositor props only). Exit is instant: display:none cannot be animated without JS.
      Reduced motion is forced to 0.01 ms by base.css
  - .menu-drawer .overlay-dialog__body: the slide-in shift must not flash a horizontal scrollbar
  - @media (forced-colors: active): back pill loses its background in forced colors: outline keeps its shape
  - .menu-drawer__panel: drill-down panels exist only when menu-drawer.js set data-enhanced; the visible view is the one without [hidden] (base.css)
  - .menu-drawer__panel > .menu-drawer__sublist: no accordion indent inside a panel
  - .menu-drawer--below .overlay-dialog__header: ===== Below: bar "X MENU" as tall as the header, drawn over the Menu button =====
  - .menu-drawer--below .overlay-dialog__header: = site-header__menu gap icon -> label; overrides overlay-dialog gap
  - .menu-drawer--below .overlay-dialog__close: bare X replaces the header hamburger: glyph = header icon size, at the box start (x = layout padding), 36x36 hit area kept
      (border stays off: forced-colors border in overlay-dialog)
  - .menu-drawer--below .overlay-dialog__close: overrides overlay-dialog flex-start
  - .menu-drawer--below .overlay-dialog__close: overrides overlay-dialog place-items:center: glyph at box start like the header icon
  - .menu-drawer--below .overlay-dialog__close: box overlaps the gap: glyph -> title = header gap; overrides margin-inline-start:auto
  - .menu-drawer--below .overlay-dialog__close: overrides overlay-dialog round background
  - @media (forced-colors: active): forced-colors: overlay-dialog draws a border on the 36px box; drop the negative margin so the title clears it
  - .menu-drawer--below .overlay-dialog__title: title "MENU": h2 would use heading-5xl; the design shows body-sm size (G2a exception)
  - .menu-drawer--below .overlay-dialog__title: follows the menu uppercase setting; overrides the heading transform of base.css h2
  - .menu-drawer--below: panel starts where the header starts, backdrop where it ends; menu-drawer.js writes both px values on open (fallback 0 = whole frame)
  - .overlay-dialog.menu-drawer--below: two classes: overrides overlay-dialog drawer height:100%, whose rule can load after this bundle part
  - .menu-drawer--below .menu-drawer__panel :is(.menu-drawer__link, .menu-drawer__open): panel items: small caps, 28 line step; size/weight/tracking come from the body-sm class (letter-spacing = --stf-ls-text-body-sm)
  - .menu-drawer--below .menu-drawer__panel-title: exception: JS copies the summary preset (heading-6xl) onto the panel title; the design shows small text, uppercase per the menu setting
  - .menu-drawer--sidebar .overlay-dialog__header: ===== Sidebar: logo row with the round X (overlay-dialog default) on the right =====
  - .menu-drawer--sidebar .overlay-dialog__header: out of the grid flow so the logo in the body shares its row
  - .menu-drawer--sidebar .overlay-dialog__body: header left the grid flow: keeps the 1fr (scrolling) row
  - .menu-drawer__logo: clear of the X
  - .menu-drawer--sidebar [data-enhanced] .menu-drawer__arrow: chevron-left drawn as ">" on items that open a panel
  - .menu-drawer--sidebar .menu-drawer__secondary, .menu-drawer--sidebar .menu-drawer__panel > .menu-drawer__sublist: full-bleed rule: negative margin cancels the body padding, padding gives it back to the text
  - .menu-drawer--sidebar .menu-drawer__panel: 1fr alone has min-width:auto: a long title widens the panel
  - .menu-drawer--sidebar .menu-drawer__panel-title: exception: JS copies the summary preset (heading-3xl) onto the panel title; the design shows lg
{% endcomment %}
~~~~

## snippets/newsletter-form.liquid

~~~~text
{% doc %}
  Newsletter sign-up form (Shopify `customer` form) with its success and error states.
  Shared by the newsletter popup and the footer. After a successful post it renders only the success message
  (`<p id="<id_prefix>-Success">`, no `<form>`); otherwise it renders the form, with the error message after a failed post.
  The caller can detect the state from the captured output: it contains `id="<id_prefix>-Success"` after success
  and `aria-invalid="true"` after an error.

  @param {string} id_prefix - Prefix for element ids: `<id_prefix>-Form`, `-Email`, `-Error`, `-Success`
  @param {string} [variant] - `popup` (default) or `inline`. After an error, only `popup` puts `autofocus` on the email input; `inline` (footer) keeps `aria-invalid` and `aria-describedby` but does not steal focus
  @param {string} button_label - Visible label of the submit button (already translated)
  @param {string} [class_prefix] - Extra BEM prefix for legacy classes, e.g. `newsletter-popup` gives `newsletter-popup__form`

  @example
  {% render 'newsletter-form', id_prefix: 'NewsletterPopup', variant: 'popup', button_label: label, class_prefix: 'newsletter-popup' %}
{% enddoc %}
~~~~

## snippets/newsletter-form.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .newsletter-form--popup > div, .newsletter-form--inline > div: not ours. Shopify appends an empty-looking div (hCaptcha, 0px tall) to the
      form once the email field is used, and as a grid or flex item it added one more gap (12px). Out of flow, not hidden: hCaptcha must
      keep running. By tag, so it does not depend on a third-party class. The theme must not add a direct child div to this form
  - .newsletter-form--inline: One row, field:button = 2:1. The button drops below, both full width, when the two minimum widths
      no longer fit (enlarged text, long label, WCAG 1.4.4). Flex, not a container query: the break depends on the label length
  - .newsletter-form--inline .newsletter-form__input: 99999 takes all the free space of a shared row, so the button stays at its third.
      At least 8rem, capped at 100%: at 200% text 8rem is wider than a 320 screen allows
  - .newsletter-form--inline .newsletter-form__submit: basis = a third of the row without the gap; grow 1 fills the row when it is alone.
      A plain 2:1 grow would be off, padding counts before the space is shared. fit-content = one-line label, capped at the row, so a longer label wraps.
      max-content would run off the screen
  - .newsletter-form--inline .newsletter-form__error: DOM order is field, error, button; order 1 keeps field + button together and puts
      the error on its own row last. anywhere, not break-word: a long unbroken string must not widen the auto grid column of the footer block.
  - .newsletter-form__input: FR-NP-1
  - .newsletter-form__input: typed text stays as entered; .body-sm uppercase applies only to the placeholder
  - .newsletter-form__submit: same height as the input; button.liquid reads var(--stf-bh)
  - .newsletter-form--inline .newsletter-form__input: Inline (footer) is inverted: field uses scheme text as background, so its edge is field vs footer (FR-NP-1).
      Beats base.css input / ::placeholder colours by specificity (0,2,0 vs 0,0,1; ::placeholder 0,2,1), not by load order
  - .newsletter-form--inline .newsletter-form__input::placeholder: base.css placeholder is text-secondary: too faint on the inverted field
  - .newsletter-form__input[aria-invalid='true']: Error cue beyond colour (1.4.1): thicker border + message text. Fixed height, so no layout shift.
      Border stays visible in forced-colors (system colours); the 2px vs 1px width still tells error from default there.
{% endcomment %}
~~~~

## snippets/notify-form.liquid

~~~~text
{%- doc -%}
  The "Notify me" request of a product: a contact form that sends the customer's email, with the product details, to the store. Nothing is sent to the customer automatically.
  Shopify returns to the page without the variant after posting, so call it for every variant and let it decide what to print:
  - posted: a confirmation, for any variant;
  - invalid, sold-out variant: the open disclosure, with the typed email and the error;
  - invalid, available or missing variant: a notice that the request was not sent;
  - otherwise: the closed disclosure for a sold-out variant, nothing for the others.

  @param {product} product - Required. Product the request is about.
  @param {variant} [variant] - Variant the page shows. Nil when the chosen combination does not exist.
  @param {string} form_id - Required. Id of the form, also the URL fragment Shopify returns to; the result notice takes it over when it replaces the form. Must be unique on the page: include the section id.

  @example
  {% render 'notify-form', product: product, variant: product.selected_or_first_available_variant, form_id: 'NotifyForm-123' %}
{%- enddoc -%}
~~~~

## snippets/notify-form.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .notify-form__form, __success, __failure: targets of the URL fragment after posting; the margin keeps them clear of the sticky header
  - .notify-form__form > div: not ours. Shopify appends a 0px tall div (hCaptcha) once the email field is used, and as a grid item it added
      one more gap (8px). Out of flow, not hidden: hCaptcha must keep running. The theme must not add a direct child div to this form
  - .notify-form__toggle: same height, radius and type as the "Add to cart" button it replaces, outlined; the ::-webkit-details-marker rule removes the Safari triangle
  - .notify-form__submit: filled primary button; width because a flex button still shrinks to its text
  - .notify-form__success / __failure: focus lands here on page load, the base.css focus ring applies
  - .notify-form__input[aria-invalid]: thicker edge in the input text color, in addition to the message text; the shared error color drops to 1.57:1 on some schemes
  - .notify-form__intro, __label, __error, __success, __failure: same size as the pickup line and accordion content around them
  - .notify-form__error, __failure: text keeps the scheme color; the shared error color drops to 1.57:1 on some schemes. The wording marks the error
{% endcomment %}
~~~~

## snippets/outfit-set.liquid

~~~~text
{%- doc -%}
  The products of one outfit: one large card at a time, a column of thumbnails that picks the card, and one button
  that adds every product of the set. The form posts to the cart and every card is in the HTML, so it works without
  script. Sold out products keep their card and are named above the button; products with more than 50 variants or
  that need a selling plan link to their page instead. A set of one product has no thumbnail column. Prints nothing
  when the list has no visible product.

  Only a product with two or more variants has a select. When any card of the set has one, every other card prints an
  empty field slot (sn-outfit-set__field--empty, holding its "Sold out" or "Choose options") so that nothing moves
  between cards.

  Each select option carries the formatted data-price, data-compare-price and data-unit-price of its variant.

  Behavior: product-set.js (adding, prices, messages) and outfit-set.js (thumbnails as tabs, through product-tabs.js).
  The section that renders this snippet loads product-card.js, product-set.js and outfit-set.js, and prints one
  p[role=status][data-product-set-notice] for results that land while the set is hidden.
  With the theme setting "quick view" on, each card with a photo has a quick view link after the photo, a child of
  the card so that it can be placed against the card's edge; the section provides the shell.

  @param {object} products - Products of the set, for example a product_list setting.
  @param {string} id_prefix - Unique on the page; used in every id the snippet prints.
  @param {string} [set_name] - Name of the set, printed as data-set-name on the form.

  @example
  {% render 'outfit-set', products: block.settings.products, id_prefix: prefix, set_name: 'Weekend' %}
{%- enddoc -%}
~~~~

## snippets/outfit-set.liquid

~~~~text
{%- comment -%}
  The product loop stays in this file: render cannot hand may_compare and may_have_unit back from the option loop.
  Prices do not use the product-price and unit-price snippets: every part a change of variant can show has to be
  printed even while hidden, with the data-set-price-* hooks product-set.js writes into.
{%- endcomment -%}
~~~~

## snippets/outfit-set.liquid

~~~~text
{%- comment -%}
    The form tag prints the action: a hand-written action was rejected on upload, 2026-12-24.
    The tag demands one product although the set sends several, so the first one sent is passed. Its hidden
    product-id input is taken out: it names one item only, and an app reading it would take the set for that item.
    The string removed is the input exactly as Shopify prints it; if that changes, the input stays and the form works.
  {%- endcomment -%}
~~~~

## snippets/outfit-set.liquid

~~~~text
{% comment %}
  .sn-outfit-set: a size container; cqi below is the width of the column the set sits in.
  .sn-outfit-set__form: flex with wrap, not grid: a grid item cannot stick outside its own area, and the status has to.
  .sn-outfit-set__stage: from 48em as tall as the 4 by 5 photo beside it, less the button and its gap (60px).
  .sn-outfit-set__panel: stacked is the fallback; with scripting every card takes the same cell, so switching moves
  nothing. outfit-set.js puts inert on the cards not chosen; before data-upgraded only the first card shows.
  .sn-outfit-set[data-upgraded] .sn-outfit-set__panel: the same cell without the media query, for browsers that have
  inert but not the scripting media feature (Safari 16, Chrome before 120): stacked, the hidden cards leave a gap.
  .sn-outfit-set__media: 64cqi, which the sizes attribute is computed for; a thumbnail is narrower, so it fills its tab.
  Public knob --stf-sn-outfit-set-media-background (default the secondary scheme background): the card, the thumbnails and
  the select share it, so photos on that ground show no edge.
  Public knob --stf-sn-outfit-set-media-color (default the scheme's own text colours): everything drawn on that ground
  reads it, text, icons, focus rings and the underline of the chosen thumbnail. currentcolor as a fallback of color
  keeps the inherited one.
  .sn-outfit-set__quick-view: under 48em quick view does not open, so the lens is not shown (as on the product card). It
  keeps its place in the tab order while transparent; touch screens cannot hover, so there it always shows. It sits at the
  end edge of the card, level with the foot of the photo: without subgrid pulled up by its own height and the card's gap, so
  the card is no taller. The soft disc has the ground's colour, unseen on the ground, and keeps the glyph readable where a narrow
  column lays it over the photo. The transparent border shows in forced colors.
  .sn-outfit-set__select: no frame by design; the chevron lets presses through to the select, the end padding keeps
  long names clear of it; the cqi caps shrink that padding, and the card sides, in a narrow column. field-sizing keeps the
  chevron next to the chosen value where supported. Forced colors get a border back.
  @container (width < 14em): em of the set's own text, so it matches when enlarged text leaves the card too narrow for
  its values, not at normal text on a 320px phone. The card then takes the whole row and the thumbnails wrap in a row
  under it (2.75rem, or 19cqi when that is smaller, so that four stay in one row). No side padding but that of the
  chevron, smaller here (4cqi and 1cqi), so that "Metallic Gold / 5.5 US" fits, also in Safari, whose text is wider.
  .sn-outfit-set__panel (below 48em): from the top, not centred, where there is no subgrid. The stage is only as tall as
  the tallest card there, and a card whose "Choose options" wraps at 200% text on 320 would otherwise lift its photo and
  name.
  .sn-outfit-set__stage (@supports subgrid): the cards share six rows of the stage: top padding, photo and lens, name,
  price, field, bottom padding. Each row is as tall as its tallest card, so a longer name or a struck price moves nothing.
  The two 1fr rows centre the set from 48em; below, only the last one takes spare height. The stage gap is 0 because it
  would also fall between the rows; the spacing is a margin on each part, so an empty row takes no room.
  .sn-outfit-set__quick-view (@supports subgrid): in the photo's row at its foot, so it needs no negative margin.
  .sn-outfit-set__panel > :is(...) (@supports subgrid): only a note that is itself a row of the card; one inside the empty
  field must not take a row number there.
  .sn-outfit-set__panel ~ .sn-outfit-set__panel (scripting: none): the space between stacked cards, in place of the gap.
  .sn-outfit-set__field: a grid, so that no line box adds room under the select. --empty holds the place of the select on a
  card without one, so that switching moves nothing; the tight line height keeps a wrapped "Choose options" within that
  height at 200% text.
  .sn-outfit-set__tabs: 80px, 17% of a narrow column, so six of them stay about as tall as the card; never under 44px
  while beside the card (under it: see @container).
  .sn-outfit-set__tab: the padding gives way to the 2px underline, so choosing one moves nothing. min-height keeps a
  product without a photo pickable.
  .sn-outfit-set__title: the padding makes the link 24px high or more (WCAG 2.5.8); the negative margin gives the room
  back, so nothing moves. The scroll-margin of the controls and tabs keeps room for the status and the buy bar under it
  (WCAG 2.4.11).
  .sn-outfit-set__tab: scrollIntoView nearest sets a tab flush with the top edge; the 4px above keeps its focus ring whole.
  .sn-outfit-set__submit[data-loading]: set by product-set.js while adding. The one button of the set is the pressed
  one, so nothing else dims. A still bar, drawn as a border, which forced colors keep. The form carries data-loading
  too and gets no bar, which would grow it.
  .sn-outfit-set__submit: two classes beat .button; 44px also when the theme's button size is 40px.
  .sn-outfit-set__status: "Adding" and the empty state take no room but stay rendered, because it is a live region.
  A result sticks above the bottom of the screen and the buy bar (--stf-sticky-buy-space, sticky-buy.liquid).
{% endcomment %}
~~~~

## snippets/overlay-dialog.liquid

~~~~text
{%- doc -%}
  Renders a modal <dialog> (header with title and close button, scrollable body, optional footer).
  Open it with a button: command="show-modal" commandfor="<id>" aria-haspopup="dialog".
  The body has tabindex="0" so it can be scrolled with the keyboard when content overflows.
  A 'popup' below 48em scrolls as one block when it is taller than the window: header and footer move with the body.

  @param {string} id - Required. Unique dialog id on the page; the title id is "<id>-title".
  @param {string} title - Required. Already translated dialog title; it is the dialog accessible name, so never leave it blank.
  @param {string} [variant] - 'drawer-end' (default), 'drawer-start', 'drawer-top' (full width, from the top), 'modal', 'popup' or 'dropdown'. With 'dropdown', the caller must set --stf-od-anchor to the anchor-name of the opening button
  @param {boolean} [title_hidden] - Hide the title visually (still read by screen readers)
  @param {string} [content] - Body HTML (use capture)
  @param {string} [footer] - Footer HTML (use capture); the footer is rendered only when not blank
  @param {string} [header] - Extra header HTML (use capture), printed as is between the title and the close button; blank leaves the markup unchanged
  @param {string} [scheme] - Color scheme id, e.g. 'scheme-2'; defaults to the drawer or modal scheme of theme settings
  @param {string} [class] - Extra CSS classes on the dialog; 'overlay-dialog--compact' gives a small uppercase title, no line under the header and a backdrop without blur

  @example
  {%- capture dialog_body -%}<p>Body</p>{%- endcapture -%}
  {%- render 'overlay-dialog', id: 'cart-dialog', title: 'Cart', content: dialog_body -%}
{%- enddoc -%}
~~~~

## snippets/overlay-dialog.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .overlay-dialog: UA: width fit-content, padding 1em, border, max-size 100% - 2em - 6px
  - .overlay-dialog--drawer-end: margin on drawer and popup overrides base.css dialog margin:auto to pin the panel to an edge/corner
  - .overlay-dialog--drawer-top: full width from the top, height follows the content up to the window less one 64 step; the inline padding keeps header and body on the xl container. The body has no block padding so that sticky parts of its content reach both edges; the content brings its own spacing. The min() caps keep header padding and close button (44px or more from 320 wide) from doubling with 200% text in a narrow or short window
  - .overlay-dialog__body: --stf-od-scroll-pad (public, scroll-padding-block) is the room a caller's sticky parts take
  - .overlay-dialog--popup: overrides base.css margin:auto: bottom sheet on mobile, corner popup from 48em
  - .overlay-dialog--popup .overlay-dialog__header: header and body both pad 48: avoid a doubled 96 gap between them
  - .overlay-dialog--popup .overlay-dialog__body: title to description gap 24 (design ~30), not 48
  - .overlay-dialog--compact: public variant, passed in the class parameter. Its two-part selectors outrank the h2 preset of base.css; the title reads the body-lg tokens because the markup keeps a plain h2
  - .overlay-dialog--dropdown: --stf-od-pad in the bottom sheet fallback: title lines up with the menu rows (space-20)
  - .overlay-dialog--dropdown: full height below the opener, else flips above; only the --stf-od-fit options shrink it and scroll. Chrome tries five fallbacks at most, so the list stays at five. Width leaves 3x the page padding so one inline side still holds it at 320px with a classic scrollbar. A max-height on the base state would stop the browser from ever flipping
  - .overlay-dialog__panel: the minmax(0, 1fr) column keeps the panel as wide as the dialog; an auto column grows with a wide header or footer (search field at 200% text) and pushes the close button off screen
  - .overlay-dialog--popup below 48em: a popup taller than the window scrolls as a whole, not only its body, at any text size: at 200% text the title alone can fill a short window and leave no room for the form. From 48em only the body scrolls and the header stays in place. The scroller is the dialog, not the panel: Chrome gives a scrolling panel the first focus instead of the close button. Cost below 48em: close and footer scroll with the content when it overflows (Esc still closes)
  - .overlay-dialog--popup below 48em: scroll padding of one field height: Firefox does not scroll to a focused field that is already partly visible, so the field stayed cut at the lower edge
  - .overlay-dialog--popup .overlay-dialog__panel below 48em: no shrinking, so the panel keeps its content height and the dialog has something to scroll
  - .overlay-dialog--popup .overlay-dialog__body below 48em: overscroll-behavior auto, because contain on a body that no longer scrolls up and down can stop the wheel from reaching the dialog. The body keeps overflow auto so wide content (a table) still scrolls sideways inside it
  - .overlay-dialog__close: stays at the top edge when the title wraps to several lines
  - .overlay-dialog__close: keeps the button at the end when the title is visually hidden
  - .overlay-dialog__body:focus-visible: body fills the dialog, so the global outward ring (base.css offset 2px) is clipped; draw it inside
  - html:has(dialog[data-overlay-dialog]:modal): scroll lock without JS; the stable gutter lives on html in base.css (FR-NP-2), so the page does not shift by the scrollbar width
  - .overlay-dialog--dropdown: menu under its opener; --stf-od-anchor (public) is the anchor-name of the opener. Without anchor positioning it stays a bottom sheet with title and close button
  - .overlay-dialog--dropdown .overlay-dialog__title: anchored: hidden from sight, still the dialog name
  - .overlay-dialog--dropdown .overlay-dialog__close: anchored: laid over the corner so nothing moves when it appears on keyboard focus
{% endcomment %}
~~~~

## snippets/pagination.liquid

~~~~text
{%- doc -%}
  Renders numbered pagination with Previous and Next links for a {% paginate %} block.
  Renders nothing when there is only one page. CSS lives in this file (added in the style task).
  Previous and Next are icon-only links with a translated accessible name; the Next icon is the Previous icon flipped by CSS (class pagination__icon--next).

  @param {object} paginate - Required. The paginate object from the surrounding {% paginate %} block.
  @param {string} [anchor] - Element id added as a #fragment to every page link, so the next page opens at that element.

  @example
  {%- paginate collections by 12 -%}
    {%- render 'pagination', paginate: paginate -%}
  {%- endpaginate -%}
{%- enddoc -%}
~~~~

## snippets/pagination.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .pagination__link: smaller chevron, inherited by the icon
  - .pagination__link: overrides base.css a color
  - .pagination__icon--next, :dir(rtl) .pagination__icon: only chevron-left exists: flip for Next (LTR) and Previous (RTL)
{% endcomment %}
~~~~

## snippets/payment-icons.liquid

~~~~text
{% doc %}
  Row of payment method logos for the shop's enabled payment types.
  Renders nothing when the shop has no enabled payment types.

  @param {string} label - Accessible name of the list (already translated)
  @param {string} [class] - Extra class(es) for the list element
  @param {string} [icon_class] - Class for each SVG (kept for callers whose markup must not change)

  @param {string} [id_suffix] - Makes SVG ids unique (pi-visa becomes pi-<suffix>-visa) when the snippet renders more than once on a page

  @example
  {% render 'payment-icons', label: 'site_footer.payment_methods' | t, class: 'site-footer__payment' %}
{% enddoc %}
~~~~

## snippets/policy-styles.liquid

~~~~text
{%- doc -%}
  Styles for the policy pages (/policies/*). Shopify prints their markup through content_for_layout and there is no
  policy template, so this snippet prints nothing and only carries the stylesheet. The text follows the main-page
  section and the rich-text snippet.

  @example
  {% render 'policy-styles' %}
{%- enddoc -%}
~~~~

## snippets/policy-styles.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet, which reaches every page, so it is kept short):
  .shopify-policy__container: class set by Shopify and only printed on policy pages; .rte is not used as a selector because apps may print it elsewhere. Shopify's own policy stylesheet loads before this one, already centres the column and the title, and limits the column to 65ch, replaced here
  .shopify-policy__container (text size): not set here, the body text of base.css is inherited, as in the main-page section
  .shopify-policy__container h1: same size as the main-page title, one step below h1 in base.css; its bottom margin collapses with the first margin of the body
  .shopify-policy__container * + *: base.css removes all margins; inline elements ignore block margins, so only blocks are spaced
  .shopify-policy__container :is(h2 to h6): body size like typed headings in rich-text, only h2 is larger and keeps the heading font; letter-spacing is reset because the presets space headings for much larger sizes
  .shopify-policy__container li: 8px keeps the centres of short links in neighbouring items 24px apart (WCAG 2.5.8)
  .shopify-policy__container :is(th, td): this table cannot get a focusable scroll area, so long words break inside the cell (overflow-wrap is inherited); the side padding is smaller than in rich-text to leave room for the text on phones
{% endcomment %}
~~~~

## snippets/product-badges.liquid

~~~~text
{%- doc -%}
  Prints the badges of a product card or of the product page, in this order: "Sold out", sale, up to 2 custom badges, then "New".
  A card prints 2 badges at most, all kinds counted; the product page has no total limit, but custom badges are still 2 at most.
  A card drops the sale badge when the product is sold out; the product page shows both. Sold out items get no "New".
  Without an item only the custom badges can show. Prints nothing when no badge applies.
  Custom badges come from tags starting with settings.badge_custom_tag_prefix (the badge is the rest of the tag) or from the
  metafield custom.badge (single line text or list of them).
  Reads the global settings badge_*.

  @param {product} product - Required. Product the badges describe (publish date, tags, metafield).
  @param {object} [item] - Product or selected variant whose availability and prices are shown.
  @param {boolean} [is_card] - True prints the product card markup (position, direction and size from the card settings).

  @example
  {% render 'product-badges', product: product, item: product.selected_or_first_available_variant %}
{%- enddoc -%}
~~~~

## snippets/product-badges.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  .product-badges__badge: same badge tokens and small size as .product-card__badge (product-card.liquid), so both places match; MOVE→base.css: .product-badges__badge (one shared badge rule with the card)
  .product-badges__badge: the transparent border shows as a system color in forced-colors
  .product-badges__badge: a long word (24 character custom badge) must wrap inside the column, also at 200% text
  .product-card__badge--new, .product-card__badge--custom: card colors live here because this snippet prints those classes and one rule serves card and product page
{% endcomment %}
~~~~

## snippets/product-card-sizes.liquid

~~~~text
{%- doc -%}
  Renders the size grid of a product card: form[data-product-card-form] posting to /cart/add, with a fieldset (legend + one
  button[name=id] per size). A sold out size is a disabled button with its own label for screen readers. Prints nothing when
  the map holds fewer than 2 sizes. Used by product-card for the current color and for each swatch color (inside a template).
  Size names in the map are url-encoded (so ~ ^ | @ in a name cannot break the map); they are decoded here.
  Colors: the cells read --stf-scheme-text and --stf-scheme-bg from the nearest ancestor with a color-* class; the caller
  must place the grid inside one (product-card uses .product-card__action). Without it the cells have no colors.

  @param {product} product - Required. The product the sizes belong to.
  @param {string} form_id - Required. Id of the form. Must differ for each grid of the page, including the grids that wait in a template.
  @param {string} size_map - Required. Entries "<token><url-encoded size name>^<variant id>^<available true|false>", one per size, back to back.
  @param {string} map_token - Required. The token that starts each entry of the wanted color, for example "~#main=" or "~red=". Entries of other colors are skipped.
  @param {string} option_name - Required. Name of the size option (legend and button labels), for example "Size".

  @example
  {%- render 'product-card-sizes', product: product, form_id: size_grid_form_id, size_map: size_grid_map, map_token: '~#main=', option_name: size_option.name -%}
{%- enddoc -%}
~~~~

## snippets/product-card-sizes.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .product-card__sizes-set: At most 5 cells per row (width = 1/5 of the row minus the 4 gaps): 10 sizes make 2 rows. A cell starts no narrower than size-56 (rem), which holds an 8 character size name plus the two 1px borders (uppercase at 100% text: "XX-Small" 53.8px, "XX-Large" 53.4px; wider words such as "Standard", 54.8px, are clipped by about 1px on the narrowest cells), so a narrow card or enlarged text puts fewer cells per row. Cells never grow, so a short row keeps the same cell width and is aligned by the global content alignment (--stf-card-content-align, left or center)
  - .product-card__sizes: hidden under 48em (cells are too small to tap on a phone card). Hidden by the grid's own class, so the copy product-card.js clones from the swatch <template> is hidden too
  - .product-card__size: flex-shrink only acts on a row narrower than one cell (enlarged text), so the cell never leaves the card
  - .product-card__sizes-set: a grid too tall for the image is hidden by product-card.liquid (@container rules); their thresholds use size-56, size-32, space-4 and the legend + buttons order of this fieldset
  - .product-card__size: Colors come from the .color-* class of the ancestor (.product-card__action).
      Resting edge: transparent border (keeps the 1px width) + shadow-sm, no white halo; the filled cell reads on any image
  - .product-card__size: focus ring above the next cell
  - .product-card__size: beats .body-xs text-transform (same specificity, bundle loads after base.css)
  - .product-card__size: long names ("One size"): the full name is in aria-label
  - .product-card__size:focus-visible: Wide halo: the 2px focus outline of base.css stays readable on any image (in step with .product-card__icon)
  - .product-card__size--sold-out: text mixed to 40% of the scheme text over the cell bg, line-through kept; the disabled state is also named in aria-label, not by color alone
  - @media (forced-colors: active): a transparent border is repainted by the system: set explicitly (ButtonText, GrayText when sold out) so the edge shows
  - .product-card__size[data-loading]: Adding (data-loading set by product-card.js): dark cell, size text hidden, 3 dots; the cell keeps its size.
      ::before = outer dots (box-shadow clone), ::after = middle dot, out of phase: only transform moves
  - .product-card__size[data-loading]: one bounce cycle = 3 base durations
  - .product-card__size[data-loading]::after: half a cycle out of phase
  - .product-card__size[data-loading]::before, .product-card__size[data-loading]::after: dots stand still
  - .product-card__size[data-loading]: same as the fill: the size text disappears
  - @media (forced-colors: active) .product-card__size[data-loading]: the system would repaint the transparent size text over the dots, so the cell opts out (forced-color-adjust: none) and every color it shows is a system color: fill, border, outline, and the three dots. Opting out also brings back the theme-colored box-shadow (resting shadow-sm and the focus-visible halo), so it is removed here (same specificity as :focus-visible, later in the file); a focused cell gets the halo back in system colors (next note)
  - @media (forced-colors: active) .product-card__size:focus-visible: forced colors drop box-shadow and the 2px outline alone is lost on a dark or light image, so the focused cell (adding or not) opts out and rebuilds the halo in Canvas around a CanvasText outline; must stay after the [data-loading] rule. :not([data-loading]) sets system text and fill (and beats the :hover color rule); a cell both focused and hovered keeps the Highlight outline
{% endcomment %}
~~~~

## snippets/product-card.liquid

~~~~text
{%- doc -%}
  Renders one product card: image, hover image (setting card_image_hover: none, the second image, or hover zones for 2 to 5
  images), badges, color swatches, vendor, title link, price, rating, a quick view icon and a quick add icon (both icons follow settings.card_quick_view_icon / card_quick_add_icon).
  Reads the global product card settings (settings.card_*, settings.badge_*); it has no settings of its own.
  Place it inside a list item: <li>{% render 'product-card', product: product %}</li>.
  The title link covers the whole card (CSS pseudo-element); the card has no heading, the caller owns the page outline.
  Zones: a.product-card__zone per image (at most 5, decorative: aria-hidden, tabindex -1). Zone 1 holds the first image; zones 2..n keep
  their <img> inside <template> in .product-card__zone-image, so those images are not requested on load.
  Color on load: the images belong to the color whose swatch is checked, when the product has images of that color. The card then
  prints the state product-card.js sets on a swatch click (data-swatch-selected, .product-card__image--swatch) next to its own
  images, hidden and not requested, which come back for a color without images. One image of the color: no hover image.
  Icons: a[data-quick-view] (needs the quick_view parameter and settings.card_quick_view_show; the swatch "+N" link,
  a.product-card__swatch-more, carries data-quick-view under the same condition; under 48em, or without it, it is a plain link to the product page) and, for a product with one available
  variant and settings.card_quick_add_show, a quick add submit button (icon from settings.card_quick_add_icon) in a product form, form[data-product-card-form] (works without JS: posts to /cart/add).
  Size grid: the grid offers the one option left once the color option (the first option with swatches) is set aside, whatever
  its name: stores name it per product type. It needs exactly one such option, of 2 to 10 values, and a product that is not a
  gift card; a color option without swatches counts as an ordinary option. No value name may be longer than 8 characters:
  the narrowest grid cell holds that many in full, and a cut name is not a choice a shopper can read. One longer name
  drops the whole grid, leaving the quick view icon. The card then shows form.product-card__sizes
  (data-product-card-form) instead of the "+": a fieldset of button[name=id] per value, sold out ones disabled. Each swatch
  color also ships its own grid in <template data-swatch-sizes="<radio id>"> (not when the product has more than 250 variants).
  Under 48em the quick view icon and the size grid are hidden; from 48em both show as described above.
  Size chart button (not this card): variant-options and _product-variant-picker find the size option by the word "size" in its
  name, any letter case ("Size", "Shoe size", "Size (US)", "EU-size"; not "Oversized", "Sizing", "Resize"): a substring match
  would take unrelated options. The test is "-size-" in the handleized name wrapped in "-".
  Behavior: product-card.js (the script tag is printed when the card has an icon, hover zones or color swatches).
  Styles live in the stylesheet tag at the end of this file.

  @param {product} product - Required. The product to show.
  @param {string} [id_prefix] - Prefix for element ids (for example section.id); a "-" and the product id follow. Needed, and different for each card, when the same product can appear twice on the page: swatch, quick add and size grid form ids are built from it.
  @param {string} [sizes] - Image sizes attribute; defaults to "(min-width: 768px) 25vw, 50vw".
  @param {string} [loading] - 'lazy' (default) or 'eager'. Applies to the first image shown on load only; the other images are always lazy.
  @param {boolean} [quick_view] - True when the page prints the Quick view shell (quick-view-dialog); the quick view icon (data-quick-view) is then printed; under 48em it is hidden and "+N" goes to the product page. Blank prints no icon.
  @param {string} [fetchpriority] - 'high' for the likely LCP image; any other value prints nothing.

  @example
  <ul role="list">
    {%- for product in collection.products -%}
      <li>{%- render 'product-card', product: product, id_prefix: section.id, loading: 'lazy' -%}</li>
    {%- endfor -%}
  </ul>
{%- enddoc -%}
~~~~

## snippets/product-card.liquid

~~~~text
# Actions: quick add (one available variant) and the quick view icon (only when the page prints the quick view shell)
  # Icon names come from settings.card_quick_add_icon / card_quick_view_icon by string filters (no case/if: LiquidComplexity stays put),
  # so an unknown value falls through unchanged. NO-SVG DEBT (waiting for the designer): "eye" prints zoom-in, "tote-bag-minimal" prints cart.
  # ASSUMED mapping (designer to confirm): basket-minimal = basket.svg, basket-classic = basket-modern.svg.
~~~~

## snippets/product-card.liquid

~~~~text
# Size grid (replaces the "+" icon): rule in the doc; any other shape keeps only the quick view icon. "size_*" is the option
  # the grid offers (mostly a size). size_grid_map holds "~<color handle>=<size>^<variant id>^<available>" entries:
  # first the current color (token ~#main=), then (swatch templates) every variant, from product.variants (cut at 250).
~~~~

## snippets/product-card.liquid

~~~~text
{%- comment -%}
  Swatches: a fieldset of radios (on load, with 2+ colors, the default variant's color is checked; with 1 color or when that color is hidden behind "+n", none). Per color: the URL of one variant (data-swatch-url) and, in the media box,
  a <template data-swatch-images="<radio id>"> with product images (at most 5 when the card has hover zones, else at most 2) whose alt text or file name contains the color name
  as a whole word (handleize, wrapped in "-"). An alt equal to the product title is ignored (it may be returned when alt is empty).
  color_positions / color_images: positions in product.images ("2-3-") and <img> tags of the checked color; blank without a checked swatch.
{%- endcomment -%}
~~~~

## snippets/product-card.liquid

~~~~text
{%- comment -%}
  Size grids: one form per job, same markup for the current color (target "main", printed in the action area) and for each
  swatch color (a <template data-swatch-sizes="<radio id>">, printed in the media box). Job: "<target>||<map token>@@".
  Size names are url-encoded in the map, so ~ ^ | @ in a name cannot break it (decoded in product-card-sizes).
{%- endcomment -%}
~~~~

## snippets/product-card.liquid

~~~~text
{%- comment -%}
  Images shown on load. When the checked color has images and they are not already the card's own ones, the card starts in the state
  of a click on that swatch: the first image of the color takes loading and fetchpriority, the card's own images turn lazy and are hidden
  by the data-swatch-selected rules (no box, no request). In zones 2..n the color image waits in a <template> like the own one;
  the class on that <template> tells the :has() rules that the zone is in use, and lets product-card.js remove it.
{%- endcomment -%}
~~~~

## snippets/product-card.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .product-card: z-index of controls and action stays inside the card, above the title link overlay
  - .product-card: info row grows: cards in one grid row get the same height
  - .product-card__image: overrides img { height: auto } of base.css
  - .product-card__badges: Badges
  - .product-card__badges: above the hover zones
  - .product-card__badges: the pointer passes to the zones below
  - .product-card__badge: shows as a system color in forced-colors
  - .product-card__swatches: Swatches: radios. Unchecked: no border, one faint 1px ring (30% scrim); checked: white border + dark ring keeps 3:1 on any image or scheme
  - .product-card__swatches: anchors the hidden radios
  - .product-card__swatches: above the title link overlay, so a click reaches the label
  - .product-card__swatches: step (size + gap) >= 24px for cells under 24px (WCAG 2.5.8); also leaves room for the rings
  - .product-card .product-card__swatches--image-top-right: 2 classes: beats the content-align group below
  - .product-card .product-card__swatches--image-top-right: overrides relative above
  - .product-card__swatch-input: Hidden but focusable (no display:none); not .visually-hidden because that class is for text and clips differently
  - .product-card__swatch: keeps the real color; the transparent 2px border keeps the size (the fill paints under it) and turns on-media when checked
  - .product-card__swatch::before: Hit area: at least 24 x 24 around the center
  - .product-card__swatch-input:focus-visible + .product-card__swatch: ring over the next swatch
  - .product-card__swatch-input:focus-visible + .product-card__swatch::after: Focus ring overlay, outside the checked rings; only created while focused
  - @media (forced-colors: active): forced-color-adjust: none on the swatch is inherited by ::after, so system colors are set explicitly here;
      the swatch fill keeps its real color. Unchecked cells get no outline.
  - @media (forced-colors: active) .product-card__swatch-input:focus-visible + .product-card__swatch::after: the Canvas ring outside the CanvasText outline keeps the focus visible on any image (the themed ring would follow the color scheme, not the system colors)
  - .product-card__swatch-more::before: Hit area (WCAG 2.5.8): the 16px "+N" sits under the title overlay's 24px circle, so a transparent box 4px taller on each side (16 + 2 x 4 = 24, width unchanged: the link is 27px wide) keeps the target; the swatch row height does not change (absolute); position: relative anchors it; no paint, so nothing shows in forced-colors
  - .product-card__swatch-more: a link to quick view (or the product): no underline; hover swaps the two media colors, focus-visible shares the wide bg halo of .product-card__icon over the base outline (forced colors too, in system colors)
  - .product-card__icon--quick-view: hidden under 48em (a phone card keeps only the quick add); same specificity as .product-card__icon, so this rule must stay after its display: grid
  - .product-card__action[data-success] .product-card__status: under 48em there is no icon above the "+", so the "Added" line sits one gap above the button
  - .product-card__error: the visible error line, inserted by product-card.js as the first child of .product-card__info, under the image (in flow: the card grows, nothing clips it). Body text color and a thick border in that color, not --stf-status-danger (1.57:1 in scheme 3); the border survives forced colors
  - .product-card__error (from 48em): the 24px side padding of the info block grows with the text (48px at 200%) and leaves a 120px card 24px of width; under 88px of content the line takes up to 16px back from each side
  - .product-card__info: Info; the 10% cap gives enlarged text (WCAG 1.4.4) the room that a rem padding would take (below 48em only: the 24px side padding replaces it above)
  - .product-card__title: WCAG 2.5.8: keeps the link box >= 24px; it is a flex item of .product-card__info, so min-height applies
  - .product-card__title: a { color: accent } of base.css
  - .product-card__title-text: long unbroken words (translations, SKUs) must wrap, not widen the card
  - .product-card__title::after: The link covers the whole card; controls and action sit above it with z-index
  - .product-card__title:focus-visible::before: Ring around the whole card (not the text): two tones for any background, inset so nothing
      clips it. A second overlay because the hover zones cover ::after, and raising ::after would take the pointer from the zones and controls:
      ::before is raised (later than the zones at the same z-index) and takes no pointer. forced-colors: the outline becomes a system color
  - .product-card__price: a price is one unbreakable word: at 200% text on phones it ran past the card and was clipped (WCAG 1.4.4). anywhere (not break-word) also shrinks the flex items' min-content; it breaks only when a whole price cannot fit a line of its own
  - .product-card__swatches, .product-card__price, .product-card__rating: Stars: outline glyphs, a filled copy clipped to the rating width
  - .product-card__zones: Zones (2 to 5 images): decorative strips over the media. z-index lifts them above the title link overlay so the pointer reaches them
  - .product-card__zones: share of text color in the resting bar (spec 2.2)
  - .product-card__zone: Bar under each zone: an in-flow ::after pushed to the bottom by flex, lifted with position + z-index above the
      absolute images. The zone itself stays static so the image keeps filling the whole media, not 1/n of it
  - .product-card__zone-image: Image of the zone fills the whole media (the zones box), not just its strip; the strip alone takes the pointer
  - .product-card__icons: Icons: bottom end corner, hidden with opacity + transform only so Tab still reaches them
  - .product-card__icons: the column may span the media (size grid): only its children take the pointer, so the zones below keep theirs
  - .product-card:is(:hover, :focus-within) .product-card__icons, .product-card__icons:has([data-loading], [data-error], [data-success]): stays while adding, after an error or after an add that keeps the page
  - .product-card__icons:has(.product-card__sizes): Size grid: the column spans the media width minus the same 12px inset on both sides (end inset from the base rule), so the grid edge lines up with the lens icon edge
  - .product-card__icons:has(.product-card__sizes) (from 48em): the column also reaches the top of the media, so it is a size container with the room left above the bottom inset; justify-content keeps the children at the bottom
  - .product-card__icons:has(> :first-child legend): no quick view icon (the grid wrapper is the first child): the container reaches size-44 (lens size-36 + gap space-8) above the image, so the @container heights below, which count the lens, apply to the grid alone. The added part takes no pointer
  - @container (width < 6.75rem): one cell per row and 6 or more values is taller than the 13.75rem step, so it is hidden at any height (without the lens a tall card at 200% text would otherwise push it out of the image)
  - @container (width < 7.25rem) .product-card__sizes: two size-56 cells and the gap need 7.25rem; a 5 column card at 768px has 6.9rem, so the grid bleeds space-4 into each inset and keeps 2 cells per row
  - @container (height) and (width): hides the grid (with its wrapper, so no gap stays under the lens) when grid + gap + lens would not fit in the image. Width bounds are the exact steps of the cells per row (a cell is size-56, the gap space-4): 1 below 6.75rem (7.25rem less the bleed of .product-card__sizes), at most 2 below 11rem, at most 3 below 14.75rem; from there every grid that can be that wide fits, down to 3:2 images. Height bounds are rows x size-32 + gaps + gap + size-36 lens: 1 row 4.75rem, 2 rows 7, 3 rows 9.25, 4 rows 11.5, 5 rows 13.75. legend ~ :nth-child(k) matches k - 1 values or more. rem follows the text size. Some steps are shared, so a few grids that would just fit are hidden too (quick view stays)
  - .product-card__action: anchor of the status line (.product-card__status)
  - .product-card__action: its color-scheme class (base.css paints the scheme bg) only passes the scheme variables to the size cells and "+"; it must not tint the image
  - .product-card__action: the size grid fills the column; the lone "+" form stays at the end through align-items
  - .product-card__icon: Colors come from the scheme class on the element (quick view) or on its .product-card__action ancestor (quick add).
      Resting edge: transparent border (keeps the 1px width) + shadow-sm, no white halo
  - .product-card__icon: forced-colors: the transparent border is repainted by the system; ButtonText is set explicitly
  - .product-card__icon: a { color: accent } of base.css; a button only inherits color from its parent, not from its own scheme class
  - .product-card__icon:focus-visible: Wide halo: the 2px focus outline of base.css stays readable on any image
  - @media (forced-colors: active) .product-card__icon:focus-visible, .product-card__swatch-more:focus-visible: forced colors drop box-shadow, so the focused control opts out (forced-color-adjust: none), rebuilds the halo in Canvas around a CanvasText outline and shows system colors only. :not(:disabled) adds the specificity needed to beat the :hover rules above; the block must stay after them
  - .product-card__status: Status text (adding / added / error). Normally for screen readers only. Own rule instead of .visually-hidden:
      the added state below undoes the hiding on the same element (an error keeps it hidden: .product-card__error shows it), and the markup carries no second class. Out of flow, so it never moves the icons
  - .product-card__action[data-success] .product-card__status: Added: one small line laid over the media, above the lens icon that sits over the size grid / "+" (scheme bg + text, never bare on the image)
  - .product-card__action[data-success] .product-card__status: fits the 156 px card next to the 12 px end inset of the lone "+"
  - .product-card__image--secondary: Second image on hover (zones off)
  - .product-card[data-swatch-selected] .product-card__image:not(.product-card__image--swatch): Color selected (flag printed on load when the checked color has other images, then set by product-card.js): the swatch images, first in the media, replace the product images
  - .product-card[data-swatch-selected] .product-card__zone:not(:has(.product-card__image--swatch)), .product-card[data-swatch-selected] .product-card__zones:not(:has(.product-card__zone:nth-child(2) .product-card__image--swatch)) .product-card__zone::after: A color with k images (k < zones): zones without a swatch image leave the grid, so the k left share the width; one left = no bar.
      Swatch images fill the zones in order, so k = 1 exactly when zone 2 holds none
  - .product-card:hover .product-card__image--secondary, .product-card__zone:hover .product-card__zone-image: only with a real pointer: touch :hover sticks after a tap
  - .product-card .product-card__image--secondary: touch cannot hover, so image 1 stays (a tap leaves focus-within on the card); display none rather
      than opacity 0 gives the lazy image no box, so it is never downloaded
  - .product-card__zone:not(:first-child): image 1 only, no zones
  - .product-card__badge: a long word (24 character custom badge) must wrap inside the media, which clips; --new and --custom colors live in product-badges.liquid
  - .product-card__badges--top-left:has(two badges or a custom one), with .product-card__swatches--image-top-right: they share the top edge. Swatches keep room for 2 per row (never more than half), badges get the rest up to size-120, swatches get what is left on wide cards. A card with one Sale / Sold out / New badge keeps the swatches as they were
  - .product-card:has(.product-card__badge + .product-card__badge), @container product-card (width < 8rem): the query rem follows the root text size, so it matches enlarged text (about 150% and up on phones), never a card of 128px or more at 100%. Badges then take a smaller inset and gap (the vw caps), no block padding and, for the medium size, the small line height, so two of them end above the "+" button (WCAG 1.4.4). The container is the card root, named so a card with one badge never matches an ancestor container: it is already isolated, and its width never comes from its content
  - .product-card__media (inside @container product-card): the "+" button grows with the text but the image height follows the card width, so at 200% on 320 to 360px the button covered the second badge (WCAG 1.4.4). The rem floor makes the image taller there; at 100% it is 120px, so it only acts where the ratio gives less: landscape under 128px, square under 120px, 4:5 under 96px. width: 100% is needed: aspect-ratio would otherwise widen the media past the card to match the floor
{% endcomment %}
~~~~

## snippets/product-fit.liquid

~~~~text
{%- doc -%}
  Fit guide: a five step scale with the chosen step marked and the labels Small, True to size, Large under it.
  The visible parts are hidden from screen readers, which get one sentence naming the level instead.
  Prints nothing when the value is blank or outside 1 to 5.

  @param {number} [value] - 1 small, 2 slightly small, 3 true to size, 4 slightly large, 5 large.

  @example
  {% render 'product-fit', value: product.metafields.custom.fit_guide.value %}
{%- enddoc -%}
~~~~

## snippets/product-fit.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  .product-fit__step: drawn as a border, not a background, so the scale survives forced-colors; the chosen step is also thicker
  .product-fit__legend: equal side columns keep the middle label under the third step
{% endcomment %}
~~~~

## snippets/product-form.liquid

~~~~text
{%- doc -%}
  Prints the buying form of one variant: hidden variant id, optional quantity control, "Add to cart", optional "Buy it now" and optional installments banner. An unavailable variant gets a disabled "Sold out" button and a disabled variant id, which is never sent; a missing variant gets the same button and no variant id. The form posts to the cart without script.

  @param {product} product - Required. Product being bought.
  @param {variant} [variant] - Variant to buy; defaults to product.selected_or_first_available_variant.
  @param {boolean} [show_quantity] - Print the quantity control with stepper buttons. Default false.
  @param {boolean} [show_dynamic] - Print the "Buy it now" area (goes straight to checkout). Default false.
  @param {boolean} [use_payment_button] - With show_dynamic: true prints Shopify's payment button (wallets) instead of the own "Buy it now" button. Only the buy buttons block (product page and featured product) sets it. It also keeps the quantity control next to a disabled "Sold out" when only this variant is out of stock (product still available). Default false.
  @param {boolean} [show_gift_card_recipient] - Gift card products only: the recipient fields (checkbox, email, name, message, send-on date) are printed, which wallets do not support, so no payment button is printed. Default false.
  @param {boolean} [show_variant_fallback] - Prints, inside noscript and after the hidden variant id, a select of every variant so visitors without JavaScript can pick one (the last "id" field wins). Not for products with a single default variant. Default false.
  @param {boolean} [show_added_note] - Prints a hidden line under "Add to cart" or the disabled "Sold out" where the script shows the outcome the customer has to see: added and the page stays, add rejected, variant failed to load. Visual only (aria-hidden): the caller's status region announces it. Set by the buy buttons block (product page and featured product). Default false.
  @param {boolean} [note_only] - Prints only that line (with show_added_note), no form: for a caller that hides the form, so the outcome stays visible outside the hidden wrapper. Default false.
  @param {boolean} [show_payment_terms] - Prints Shopify's Shop Pay Installments banner under the buttons of an available variant. Shopify writes the text, and prints nothing when the store or the price is not eligible. Only the product page sets it. Default false.
  @param {string} form_id - Required. Id of the form; the option radios point to it with the form attribute. Must be unique on the page: include the section id or product id.
  @param {string} id_prefix - Required. Prefix of the quantity input id and of the variant select id. Must be unique on the page: include the section id or product id.

  @example
  {% render 'product-form', product: product, variant: product.selected_or_first_available_variant, show_quantity: true, show_dynamic: true, use_payment_button: true, form_id: 'ProductForm-123', id_prefix: 'Product' %}
{%- enddoc -%}
~~~~

## snippets/product-form.liquid

~~~~text
{% comment %}
  keeps_stepper keys on use_payment_button (only the product page sets it) so quick view keeps its baseline Sold out markup without a new parameter; the block already passes it, so no change there.
  Recipient fields are not required: HTML cannot make them required only while the checkbox is on, and Shopify ignores them when the box is off.
  Recipient email and name use autocomplete="off": they describe the recipient, not the buyer, so browser autofill would send the gift to the wrong person (WCAG 1.3.5 covers only the user's own data).
  send_on_max is 90 days (7776000 s) from now, the limit Shopify documents for Send on.
  Sold out: the variant id is printed because subscription apps look for it once, when the page loads; without it they stay on the first variant after the customer picks an available one. It is disabled so a sold-out variant is never posted.
  payment_terms sits in this form, not in a second product form next to the price: that form would come first in the page, and subscription apps that look for the first product form could bind to it.
{% endcomment %}
~~~~

## snippets/product-form.liquid

~~~~text
{% comment %}
  .product-form: flex, not grid: with enlarged text the quantity control fills the line and a grid column beside it shrinks to nothing (WCAG 1.4.4). Wrapping compares the real width of the control with the room left; a container query would need a fixed number for it and would make the form a size container around the wallet and installments markup
  .product-form .quantity-input: two classes to beat quantity-input's own height/width whatever the bundle order; --stf-product-form-quantity-height / --stf-product-form-quantity-button-width let a context ask for another size
  .product-form .quantity-input: no width set; 40 + 40 + 40 + 2 border = 122 vs spec 120 (within 2 px, and keeps the quick view rects of baseline 17r)
  .product-form .quantity-input: min-width 0 lets the - and + buttons give up width when the whole control is wider than the form (quick view, 320, text 200%); they never get narrower than their icon
  .product-form__actions: buttons join the form's flex lines
  .product-form__added: the outcome line (added or the error), own full row under "Add to cart" (outside the form with note_only); no display is set, so [hidden] keeps working
  :where([hidden]) + .product-form__added: only the note_only line, which follows the caller's hidden form wrapper; it gets the same space above as the form's gap. :where keeps it at one class
  .product-form__submit, .product-form__buy: height --stf-bh (spec 4, button_input_height setting); the focus ring comes from base.css :focus-visible (2 px, offset 2)
  .product-form__submit[data-loading]: Adding: dimmed + progress cursor + status text (not color alone); size unchanged, focus kept
  .product-form noscript: display contents only when scripting is off, so the fallback block is the flex item and fills the row; with scripting on the noscript body is raw text and display contents would print it as an item (measured in the former grid: 312 px wide, squeezed ADD to 34 px)
  .product-form__payment: --shopify-accelerated-checkout-* are the only handles into the wallet shadow DOM; min-block-size reserves the row before the wallet script renders (CLS)
  .shopify-payment-button__button--unbranded: Shopify default white on #1990c6 is 3.59:1 (axe color-contrast); two classes + :not([disabled]) mirror Shopify's own hover selector so the scheme colors win
  .product-form .quantity-input ~ .product-form__actions .product-form__submit: with a stepper Add to cart and Sold out start from the same basis, not from their label, so the button keeps its place when the variant changes, unless the longest word of a label is wider than that room. 80 (5rem, follows the text size): under it the button drops to its own full row; it has to stay below 95, the room left in quick view at 320 with normal text. Without a stepper (setting off, or sold out in quick view) the button takes the full row
  .product-form__recipient: fieldset border/padding/min-width are reset by base.css; fields are hidden (no Tab) only while the checkbox is off AND scripting is on: without script a hidden field holding a bad value would block the submit with nothing to see; without :has or scripting media support all fields show (safe)
  .product-form__recipient-error-slot: keeps one body-sm line (the slot carries the same .body-sm preset as the message) so the email error does not move what is below; the message is padded, not margined, so nothing collapses out of the slot
  .product-form__recipient-input[aria-invalid='true']: a thicker border in the input text color, not --stf-status-danger (1.57:1 in scheme 3); the width survives forced colors, and the padding gives back one thin width (bold is two thin in base.css) so the field keeps its size
  .product-form__recipient-checkbox: 24 px box meets the 24 x 24 target size (2.5.8); focus ring from base.css
  .product-form__recipient-input: text size and line height come from the base.css input rule and presets, not redefined here
  .product-form__terms: Shopify prints no shopify-payment-terms tag when the store or price is not eligible, so the empty block leaves the form and takes no gap; without :has support only that gap stays
  .product-form__terms:has(shopify-payment-terms): two inherited text lines are kept before Shopify's script fills the tag (CLS); no overflow clipping, its details dialog opens over the page
  .product-form__payment: under prefers-reduced-motion the skeleton pulse start = end, so it holds still
{% endcomment %}
~~~~

## snippets/product-media-video.liquid

~~~~text
{%- doc -%}
  Player of one product video: an uploaded video (video element) or a YouTube / Vimeo video (iframe).
  Prints nothing for any other media type. The player never starts by itself and is named by Shopify after the media
  alt text, or the product title when the alt is empty (aria-label on the video element, title on the iframe).
  Videos start muted unless the theme setting video_sound is on. The player's own controls change the sound.
  It has no styles of its own: the caller sizes it through the class it passes, so the box is reserved before it loads.

  @param {media} media - Required. A product media whose media_type is 'video' or 'external_video'
  @param {string} class - Required. Class of the caller put on the player
  @param {string} [loading] - 'lazy' (default) or 'eager', for the player on screen when the gallery appears

  @example
  {%- render 'product-media-video', media: media, class: 'product-media__video', loading: 'lazy' -%}
{%- enddoc -%}
~~~~

## snippets/product-model-ar.liquid

~~~~text
{%- doc -%}
  "View in your space" button of a product with 3D models, placed under the gallery frame.
  Printed hidden: the script shows it only on a device that can place a model in the room, so it stays hidden without
  JavaScript. data-models holds every model as JSON for the Shopify AR library; data-src is the script to import.
  Prints nothing when there is no model.

  @param {object} models - Required. Array of ALL the model media of the product, not filtered by color
  @param {string} title - Required. Product title, unescaped, shown by the AR viewer of the device

  @example
  {%- render 'product-model-ar', models: product_models, title: product.title -%}
{%- enddoc -%}
~~~~

## snippets/product-model.liquid

~~~~text
{%- doc -%}
  One 3D model of a product: its cover image and a button that opens the interactive viewer in the same box.
  The Shopify viewer sits in an inert template element, so nothing of it (viewer script, model file) is requested
  until the script puts it in the page after a press on the button.
  The root has no data-state at first; the script sets it to loading, open or error, and the styles show the close
  button and the error text from it. data-src is the script to import on the first press.
  The loading text (screen readers only) and the error text need no live region of their own: the carousel track around
  them is already one. The script marks the box it adds around the viewer with data-model-viewer, for the styles.
  Prints nothing for any other media type.

  @param {media} media - Required. A product media whose media_type is 'model'
  @param {string} poster - Required. Cover image HTML; the caller owns its sizes, loading and class
  @param {string} name - Required. Name of the model, unescaped: the media alt text, or the product title when it is empty

  @example
  {%- render 'product-model', media: media, poster: poster_html, name: media_alt -%}
{%- enddoc -%}
~~~~

## snippets/product-model.liquid

~~~~text
{% comment %}
  Public knob: --stf-sn-product-model-controls-top, distance from the top edge to the viewer buttons (zoom in, zoom out, full screen); default: the same inset as the close button. A caller with its own button in the top end corner sets it.
  .sn-product-model: a size container so the button sizes follow the frame: with text at 200% the rem sizes would double and collide in a phone frame, the cqi caps stop them. The cap of the 44px target is 32px + 6.5% of the frame: still 44px in the narrowest grid tile (195px at a 768px viewport), 54px on a phone, where the three viewer buttons must stay on one row. isolation keeps the z-index values inside
  .sn-product-model > [data-model-viewer]: the wrapper made by the Shopify script, with no styles of its own, or model-viewer itself when that script fails. Transparent until the model has loaded, so the cover image stays instead of the small blurred poster of the viewer; opacity keeps it focusable and lets it load. The background hides the cover image and fills the full screen view
  .sn-product-model[data-state='open'] > img: hidden once the viewer has faded in, so its alt text is not read next to the viewer
  .sn-product-model button: by element, because it covers the open and close buttons and the ones the Shopify script adds; all share one look
  .shopify-model-viewer-ui__controls-area: always shown, on touch too (WCAG 2.5.1: zoom without a pinch). A row at the top, because the bottom edge holds the dots, thumbnails, counter and zoom button of the gallery; it starts after the close button and wraps in a narrow tile. No pointer events on the row itself, so a drag between the buttons still turns the model
  .shopify-model-viewer-ui__sr-only: the live region of the viewer ("zoomed in"), out of sight but still read
  model-viewer:focus: the focused element sits in the shadow root, where the viewer removes the outline and the host never matches :focus-visible, so :focus is the only hook; drawn inward, the frame clips anything outside it
  .sn-product-model__open::after: a ring with a gap; base.css stops the rotation under reduced motion and the ring stays as a still sign
  .sn-product-model__loading: display and not only visually-hidden, so the text enters the live region when loading starts and is not read at other times
  .sn-product-model__error: above the button, which stays free for another try
  @container, error state: with enlarged text the button in the middle leaves no room for the whole error text, so the button moves to the top left corner (physical: the zoom button of the gallery is on the right in both text directions) and the text takes the full width under it. A frame of 15rem or less is a phone with enlarged text (same 15rem as the zoom inset in blocks/_product-media.liquid; change both together). At the normal text size 15rem is 240px: min-width 240px keeps the grid tiles (195 to 240px) out, 12rem brings them in once the text is enlarged. --stf-local-sn-product-model-corner: the formula of the zoom button size, so both buttons end on one line
  @media (scripting: none): the button would do nothing
{% endcomment %}
~~~~

## snippets/product-price.liquid

~~~~text
{%- doc -%}
  Prints the price of one variant: the current price and, on sale, the struck compare-at price with hidden labels for screen readers. Prints nothing without a variant.

  @param {product} product - Required. Product the variant belongs to.
  @param {variant} [variant] - Variant to price; defaults to product.selected_or_first_available_variant.
  @param {string} [text_class] - Text preset class of the price. Default 'body-2xl'.
  @param {string} [compare_class] - Text preset class of the compare-at price. Default 'body-md'.
  @param {boolean} [show_saving] - True prints the discount after the compare-at price (setting badge_sale_in_price). Default off.

  @example
  {% render 'product-price', product: product, variant: product.selected_or_first_available_variant %}
{%- enddoc -%}
~~~~

## snippets/product-stock.liquid

~~~~text
{%- doc -%}
  Prints the stock status of one variant: a line of text and, when the quantity is tracked and above zero, a bar showing how full the stock is.
  The quantity is printed only when it is tracked and below full_at. Prints nothing without a variant.

  @param {variant} [variant] - Variant to describe.
  @param {number} full_at - Required. Quantity from which the bar is full and no number is shown.

  @example
  {% render 'product-stock', variant: product.selected_or_first_available_variant, full_at: 20 %}
{%- enddoc -%}
~~~~

## snippets/product-stock.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  .product-stock__text::before: dot drawn with a border so it survives forced-colors
  .product-stock__text:only-child: no bar (out, untracked, backorder): keeps the bar height so nothing below moves on a variant change
  .product-stock__bar::after: fill drawn with a border so it survives forced-colors
  .product-stock__bar (forced-colors): the track background is dropped, an outline keeps the full width visible
{% endcomment %}
~~~~

## snippets/quantity-input.liquid

~~~~text
{%- doc -%}
  Renders the quantity control of a cart line: a number input named "updates[]" (submitted with the surrounding cart form) and, optionally, minus/plus buttons that need script to work.

  @param {number} quantity - Required. Current quantity of the line.
  @param {string} product_title - Required. Product title; it is part of the accessible names.
  @param {string} key - Required. Cart line key (item.key); makes the ids unique per line.
  @param {string} [id_prefix] - Id prefix; defaults to 'CartLine'. Use another prefix when two carts are on one page.
  @param {boolean} [stepper] - Print the minus and plus buttons (type="button", no function without script). Default false.
  @param {number} [min] - Minimum value; defaults to 0 (0 removes the line).
  @param {string} [name] - Name of the number input; defaults to 'updates[]' (cart line update). Use 'quantity' for an add-to-cart form.
  @param {boolean} [mark_min] - With stepper: when quantity is at or below min, the minus button gets aria-disabled="true" (not the disabled attribute, so keyboard focus is kept). Script keeps it in sync afterwards. Default false: markup unchanged.
  @param {string} [error_id] - Id of the line error paragraph; linked with aria-describedby.

  @example
  {% render 'quantity-input', quantity: item.quantity, product_title: item.product.title, key: item.key, stepper: true %}
{%- enddoc -%}
~~~~

## snippets/quantity-input.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .quantity-input: FR-CD-2: design 105 x 32; 32 + 40 + 32 + 2 border = 106
  - .quantity-input__field: base.css gives input an opaque bg
  - .quantity-input__field width: 4.5ch fits 4 digits at the 16px iOS size, up to 2px letter spacing; size-40 still wins at 12px.
  - .quantity-input__button, .quantity-input__field: 2.4.7: keep the focus ring uncropped when the overlay-dialog body scrolls the target into view.
  - .quantity-input__button[aria-disabled='true']: spec 4 minus at minimum is #B9BBBF (unmapped, CM12); --stf-opacity-50 on the glyph is the nearest token and follows the scheme. A disabled control is exempt from 1.4.11 contrast; state is also exposed by aria-disabled and the not-allowed cursor, and the focus ring from base.css stays.
{% endcomment %}
~~~~

## snippets/quick-view-dialog.liquid

~~~~text
{%- doc -%}
  Renders the Quick view shell once per page: a root element holding an empty overlay dialog.
  On hover, focus or click of a product card link marked data-quick-view, the loader in product-card.js imports the script named by data-quick-view-src on the root. The script fetches the product section, fills [data-quick-view-content], names the dialog after the product and gives focus back to the link on close. Status messages go to [data-quick-view-status], which carries the translated text of each state in data attributes (the script only reads them and writes the chosen text as the element's textContent): data-loading (product is loading), data-error (product failed to load), data-adding (add to cart in progress), data-added (add to cart succeeded and the dialog stays open, which depends on the "action after added" setting), data-failed (add to cart failed).
  The root also carries data-product-form-src, the product-form.js URL that the script imports so the module has the same URL as on the product page.
  Product cards open it through links marked with data-quick-view.

  @param {string} [scheme] - Color scheme id, e.g. 'scheme-2'; blank uses the dialog default

  @example
  {%- render 'quick-view-dialog', scheme: settings.card_quick_view_color_scheme.id -%}
{%- enddoc -%}
~~~~

## snippets/reveal-on-scroll.liquid

~~~~text
{%- doc -%}
  Slides sections of <main> up into place while they scroll into view (CSS scroll-driven animation, no JS). Prints one
  attribute for the <main> tag and carries the stylesheet. The caller decides whether the effect is on.

  @example
  <main{% if settings.animations_enable and settings.animations_reveal_on_scroll %} {% render 'reveal-on-scroll' %}{% endif %}>
{%- enddoc -%}
~~~~

## snippets/reveal-on-scroll.liquid

~~~~text
{%- comment -%}
  CSS notes (kept out of the shipped stylesheet):
  [data-reveal-on-scroll] > .shopify-section ~ .shopify-section: never the first section of the page, it is main content or the LCP image
  :has(> :is(...)): an allow list of section roots; add the class here to opt a new section in. Left out:
    main-product, main-cart, main-collection: fixed bars, sheets and dialogs, which a transformed parent would displace
    image-with-text, shop-the-image, shoppable-gallery, outfits: sticky columns, outfits and gallery also open dialogs
    apps, home, custom-liquid, and rich-text holding a .b-custom-liquid block: outside code that may use position fixed
    main-page, main-search, main-list-collections, collection-banner, slideshow: main content or the image at the top; slideshow has its own motion
    announcement-bar, countdown-timer: too short, the travel would be more than half their height
  :not(:target, :has(:target)): a link to an anchor must stop where it would stop without the effect
  animation-timeline, animation-range: must follow the animation shorthand, which resets both
  view(block 0): the default inset is the scroll-padding of html, which sticky-buy changes while scrolling and would jerk a sliding section back
  backwards: nothing stays applied after the range, so a section does not remain its own stacking context
  prefers-reduced-motion: the global rule in base.css only shortens durations and does not stop a scroll-driven animation
{%- endcomment -%}
~~~~

## snippets/rich-text.liquid

~~~~text
{%- doc -%}
  Merchant-written HTML (a product description, later a page or an article) made readable and kept inside its frame:
  images and iframes load lazily, an iframe without a title gets a numbered one, each table sits in its own named scroll area
  (tables stay unwrapped when opening and closing tags do not match, so the page structure is not broken).
  Nothing is printed when the content has no text, image, iframe or video.

  @param {string} content - Required. HTML written by the merchant; printed as is.
  @param {string} [class] - Optional. Extra class for the root element; sn-rich-text--large gives page-sized text instead of the small default.

  @example
  {% render 'rich-text', content: product.description %}
{%- enddoc -%}
~~~~

## snippets/rich-text.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  .sn-rich-text: merchant HTML has no classes, so tags are matched inside :where() to keep one class of specificity; links keep the browser underline and base.css already fits images and videos to the width
  .sn-rich-text (font-size): same small body size as the accordion content, so the information column reads as one
  .sn-rich-text :where(* + *): base.css removes all margins; inline elements ignore block margins, so only blocks are spaced, also inside pasted wrappers
  .sn-rich-text :where(h1, h2): same size as the block heading above, typed headings must not outsize it; lower levels switch to the body font, because one pixel alone does not show the difference
  .sn-rich-text :where(li:has(a)): short links in neighbouring list items need their centres 24px apart (WCAG 2.5.8); this rule must stay after the li + li rule
  .sn-rich-text :where(iframe): CSS wins over the width and height attributes of pasted embeds
  .sn-rich-text--large: takes the size and line height of the text around the snippet (the body text of base.css); typed h1 and h2 go up to xl to stay larger. Must stay after the .sn-rich-text rules, which have the same specificity
  .sn-rich-text__table: scroll area; the focus ring of base.css is drawn outside its own box, so it is not clipped
  .sn-rich-text :where(th, td): the root breaks long words anywhere, which would squeeze columns instead of scrolling; the min width keeps ranges such as 82-86 on one line
{% endcomment %}
~~~~

## snippets/safe-rich-text.liquid

~~~~text
{%- doc -%}
  Prints a rich text value so that only plain formatting tags stay markup; any other "<" is printed as "&lt;".
  A dynamic source can put raw metafield HTML into a rich text setting, and Liquid cannot tell it apart from typed text.
  The "BEGIN setting" and "END setting" comments of the theme editor are kept as comments.
  The only style kept is the underline of the theme editor: style="text-decoration:underline" on a span, exactly.
  The result is safe in element content only: never print it into an attribute, a <script> or a <style>.

  @param {string} content - Required. Value of a richtext or inline_richtext setting.
  @param {boolean} [inline] - Optional. True when the value sits inside a heading or paragraph, so block tags are not kept.

  @example
  <h2>{% render 'safe-rich-text', content: section.settings.heading, inline: true %}</h2>
{%- enddoc -%}
~~~~

## snippets/sale-label.liquid

~~~~text
{%- doc -%}
  Prints the discount text of one product or variant, text only: "Sale", "-20%" or "Save $5". The only place the saving is computed.
  Prints nothing when the item is not on sale, when type is "off" or when the percentage rounds to 0.

  @param {object} [item] - Product or variant whose price and compare_at_price are compared.
  @param {string} [type] - 'percentage', 'amount', 'text' or 'off'.

  @example
  {% render 'sale-label', item: product, type: settings.badge_sale_type %}
{%- enddoc -%}
~~~~

## snippets/scroll-row.liquid

~~~~text
{%- doc -%}
  Renders a horizontally scrolling row: heading, previous and next buttons, and a list of items.
  Behavior (arrow scrolling) belongs to the <scroll-row> custom element; without it the list still scrolls by itself.
  The caller styles the items; each one must be an <li class="scroll-row__item">.

  @param {string} id - Required. Unique id of the row on the page.
  @param {string} label - Required. Plain text (no HTML, not escaped) naming the row in the arrow buttons.
  @param {string} items - Required. The <li> elements of the row (use capture).
  @param {string} [heading] - Heading HTML, already safe to print (escape plain text first); blank prints no heading.
  @param {string} [class] - Extra CSS classes on the root.
  @param {boolean} [dots] - True prints an empty group after the list for the position marks, which scroll-row.js fills
    (data-row-dots; data-text-dot holds the name of one mark with "[index]" and "[count]"). Blank prints nothing.
  @param {string} [arrows] - 'over' adds scroll-row--over (arrows lie over the row); blank keeps them in the header.
    With 'over' the caller must set --stf-scroll-row-item (item width) and --stf-scroll-row-media-ratio (image ratio) on the root;
    optional: --stf-scroll-row-inset, --stf-scroll-row-justify, --stf-scroll-row-clip.

  @example
  {%- capture row_items -%}<li class="scroll-row__item">One</li>{%- endcapture -%}
  {%- render 'scroll-row', id: 'Row-1', heading: 'Looks', label: 'Looks', items: row_items -%}
{%- enddoc -%}
~~~~

## snippets/scroll-row.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .scroll-row[data-static]: STATE for the script: set data-static on <scroll-row> when every item is in view; both arrows hide, the header keeps its height. The end of the row is aria-disabled="true" on the arrow (not disabled: focus stays)
  - .scroll-row__heading: same type as .product-accordion__title (design); it overrides the h2 preset of base.css
  - .scroll-row:is(:not(:defined), ...): no script yet: the arrows would be dead; visibility keeps their place (CLS 0)
  - .scroll-row .scroll-row__list: two classes beat ul[role='list'] { padding: 0 } of base.css; 4px padding with the same negative margin keeps the focus ring (2px + offset 2px) inside the scroll box
  - .scroll-row[data-dragging]: STATE for the script: set from the moment a mouse drag passes the threshold until the row has come to rest. Snap and smooth scrolling are off so the list follows the pointer; links and buttons show the closed hand too
  - .scroll-row:where(:defined:not([data-static])) .scroll-row__list: open hand for a mouse only; :where keeps it weaker than the dragging rule; links and buttons keep their own cursor
  - .scroll-row__controls (width < 48em, hover: none): swiping replaces the arrows; a narrow window with a mouse keeps them
  - .scroll-row__header:has(> .scroll-row__controls:first-child): without a heading the header would stay as an empty box with a margin once the arrows are gone
  - .scroll-row__list (scroll-behavior): the script calls scrollBy without a behavior; with reduced motion the jump is instant
  - --stf-scroll-row-gap: set on the root by the caller; default space-8
  - @media (scripting: none): no arrows and no marks, so the native scrollbar comes back
  - .scroll-row__dots: printed only with the dots parameter; one row of min-height size-24 is kept before the script fills it (CLS 0). Optional --stf-scroll-row-dots-bleed (set by the caller to its inline padding) lets 12 marks of 24px and the long bar fit at 320px
  - .scroll-row__dot: the 24px box is the target, both marks are pseudo-elements. The current one hides the round ::before and shows the long ::after; marks after it move aside by --stf-local-scroll-row-travel (kept free at the end of the group). Only translate, transform and opacity change; 5vw keeps it 16px at 320px, so 12 marks of 24px fit even beside a 15px window scrollbar, also with 200% text
  - .scroll-row__dot (forced-colors): system colors, the author backgrounds are replaced there
  - .scroll-row--over: the caller sets --stf-scroll-row-item (width of one item) and --stf-scroll-row-media-ratio (ratio of its image) on the root; optional --stf-scroll-row-inset (focus ring room, default space-4), --stf-scroll-row-justify (fewer items than a row) and --stf-scroll-row-clip (clip-path of the list; unset = none). flow-root keeps the list's negative margin inside, so the root top is the image top
  - .scroll-row--over .scroll-row__header: lies over the row and takes no space; ::before is as tall as one image, so the arrows sit at half its height. pointer-events: the layer never blocks a card
  - .scroll-row--over .scroll-row__controls: margin-inline-start: 0 undoes the auto margin of the header layout, so the arrows reach both edges
  - .scroll-row--over .scroll-row__arrow: transparent border shows in forced-colors, where the solid background is gone
  - .scroll-row--over .scroll-row__arrow:focus-visible: halo of the page background, the ring lies over a photo
{% endcomment %}
~~~~

## snippets/search-result-card.liquid

~~~~text
{%- doc -%}
  Renders one compact product card (image 4:5, title, price) as a list item. Place it inside a <ul role="list">.

  @param {product} product - Required. The product to show.
  @param {string} [loading] - 'lazy' (default) or 'eager'
  @param {string} [fetchpriority] - 'high' for the likely LCP image; any other value prints nothing.
  @param {string} [sizes] - Value of the img sizes attribute for cards larger than the default; also adds larger image widths.
  @param {boolean} [show_sale] - True prints the price with product-price (on sale: struck compare-at price and discount). Default off.

  @example
  <ul role="list">
    {%- render 'search-result-card', product: product -%}
  </ul>
{%- enddoc -%}
~~~~

## snippets/size-chart.liquid

~~~~text
{%- doc -%}
  Size chart drawer: a modal dialog titled "Size chart" showing a page (its title as heading, then its content).
  Open it with a button: command="show-modal" commandfor="<id>" aria-haspopup="dialog".
  The page title is an h3: the dialog title is already the h2 above it, and headings written inside the page content may go back up to h2 without skipping a level.
  Images of the page content load lazily, so nothing is fetched while the dialog is closed.
  The inserted attribute is unquoted on purpose: the replacement cannot tell whether "<img " sits inside an attribute value, and a quote there would close the value and turn inert text into live markup.

  @param {page} page - Required. Published page with content; the caller checks this.
  @param {string} id - Required. Unique dialog id on the page: include the section id.

  @example
  {% render 'size-chart', page: size_chart_page, id: 'SizeChart-123' %}
{%- enddoc -%}
~~~~

## snippets/size-chart.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  .size-chart .overlay-dialog__title: small uppercase title as in the video; the h2 preset is Heading/5xl and the shared snippet takes no extra class (same approach as menu-drawer)
  .size-chart__content: merchant HTML; base.css removes all margins, so blocks get their spacing back here
  .size-chart__content :is(th, td): the dialog body sets overflow-wrap anywhere, which would break words inside cells; the cell min width keeps ranges such as 74-77 on one line while long notes still wrap; a wide table scrolls in the dialog body
{% endcomment %}
~~~~

## snippets/slide-frame.liquid

~~~~text
{%- doc -%}
  Frame of one slideshow slide: slide root, media (picture, optional link, placeholder), overlay and content.
  Shared by the _slide-image and _slide-video blocks. Owns the LCP rule: the picture is eager with
  fetchpriority high only when `loading` is 'high'. The value comes from the 'image-loading' snippet for slide 1 and is 'lazy' for later slides.

  @param {object} block - The slide block (settings: link, content_width, content_position_*, overlay_*).
  @param {number} slide_index - 1-based position of the slide in the section.
  @param {number} slide_count - Number of displayed slides (max 5). With one slide the root gets no role, no aria-roledescription and no label.
  @param {string} content - Rendered child blocks (content_for 'blocks' captured by the block).
  @param {image} [image] - Picture shown as the slide image or the video poster.
  @param {image} [mobile_image] - Picture used below 48em.
  @param {boolean} [decorative] - True for a video poster: the picture gets alt="".
  @param {string} [loading] - 'high' (eager + fetchpriority high), 'eager' or 'lazy' (default).
  @param {number} [ratio] - Aspect ratio of slide 1's image, for the "adapt" height mode.
  @param {string} [section_id] - section.id, the anchor of the ratio variable.
  @param {string} [media] - Markup placed inside the link, after the picture (the video element).
  @param {string} [controls] - Markup placed after the link, inside the media box (the video toggle).

  @example
  {% render 'slide-frame', block: block, slide_index: 1, slide_count: 3, content: slide_content, image: block.settings.image %}
{%- enddoc -%}
~~~~

## snippets/slide-frame.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .slide: Stacking: media, overlay and content share grid cell 1/1. Media fills it absolutely (a % height
      does not resolve against an aspect-ratio track); overlay and content are positioned so they paint
      after the positioned media in DOM order. The carousel controls come BEFORE the track in DOM, so the
      slideshow section lifts them with z-index (slideshow.liquid). No z-index here.
  - .slide__image, .slide__placeholder: overrides base.css img, video { height: auto }
  - .slide:has(.slide__link:focus-visible) .slide__overlay: Focus on the image link: the link, picture and img are absolute and paint over their own outline,
      so the ring is drawn on the overlay (later sibling, paints above the media): light ring + dark halo.
      :has() scoped to one slide; the overlay is display:none in forced-colors, see below.
  - :is(.slide__overlay, .slide__content): overlay and content cover the whole slide: let clicks fall through to the link under them
  - .slide__content :is(a, button): limit: summary, input and select inside the content are not covered (no such block is allowed in a slide)
  - .slide__content .button:focus-visible: CTA focus: base ring (outline, 2px offset) + dark halo outside it, so the ring holds >= 3:1 on light media
  - .slide__content .button:focus-visible: 2px = base.css outline-offset
  - .slide__overlay: 60% = default of the overlay_opacity setting; no opacity: it would make a stacking context that paints over the content
  - .slide__content: content_width is the text column: side padding sits outside it, and the box never exceeds the slide
  - .slide__content: bottom band clears the horizontal controls
  - .slide__content: container holds non-p/h* text; base.css sets break-word only on h
  - [data-mpos^='top_']: 9 positions = 3 vertical x 3 horizontal values, read from data-mpos (mobile) and data-pos (desktop, inside @media)
  - .slide: inline band clears the vertical controls column (32 + 36)
  - .slide__content: --stf-slide-px-end (public, set by a caller on an ancestor, e.g. slideshow Right below 48em) widens only the end padding and the width formula; unset = --stf-slide-px, so other callers compute as before
  - @media (forced-colors: active): the overlay is a system-colored fill here and would hide the media; the content gets a system background to stay readable
  - .slide:has(.slide__link:focus-visible) .slide__overlay: only while the link has focus the overlay comes back, transparent, as the carrier of a system-color ring
  - .slide:has(.slide__link:focus-visible) .slide__overlay: the dark scrim halo would sit beside the Highlight ring and cut its contrast
  - img/source sizes: below 48em sizes says 75vw so the browser picks a ~550 px candidate to cut LCP, trading some sharpness (FIX-26; same approach as collection-banner)
  - widths_list: ends at 2800 so a 1440 px viewport at DPR 2 (~2850 px) gets a candidate near the recommended 2800 px source instead of upscaling 2200
{% endcomment %}
~~~~

## snippets/social-icons.liquid

~~~~text
{%- doc -%}
  List of links to the store's social media accounts, from the theme settings `social_*_link`.
  Each link is an icon-only anchor named after the network (the network name is the accessible name).
  Prints nothing (0 nodes) when no social link is filled in.

  @param {string} [class] - Extra CSS classes on the list

  @example
  {%- render 'social-icons', class: 'site-footer__social' -%}
{%- enddoc -%}
~~~~

## snippets/social-meta.liquid

~~~~text
{% doc %}
  Meta description, Open Graph and Twitter card tags for the current page. Rendered once, inside <head>.

  og:image and the canonical link are intentionally left out: Shopify already adds both through
  content_for_header, so printing them here would duplicate them.

  Reads global objects only, so it takes no parameters. Every value goes through escape_once, which
  escapes raw text and leaves entities that are already encoded untouched.

  Titles and descriptions first turn "&amp;" back into "&": page_title and page_description can
  arrive with their entities escaped a second time ("&amp;amp;"), which escape_once would keep.
  The <title> tag in layout/theme.liquid does the same.

  @example
  {% render 'social-meta' %}
{% enddoc %}
~~~~

## snippets/sticky-buy.liquid

~~~~text
{%- doc -%}
  Sticky buy bar of the product page: image, title and price, a button that leads back to the option picker, and one buy button for the selected variant (add to cart, notify me, or a disabled sold out).
  The product page script replaces the inner element marked data-product-region="sticky" when the variant changes; the <sticky-buy> host stays.
  The bar holds a hidden line where the buying form script shows a rejected add or a variant that failed to load, never a success. Visual only (aria-hidden): the section's status region announces it.

  @param {product} product - Required. Product being bought.
  @param {variant} [variant] - Selected variant. Nil when the chosen combination does not exist.
  @param {boolean} [show_notify] - A sold-out variant gets "Notify me" instead of "Sold out". Default false.
  @param {string} form_id - Required. Id of the buying form the "Add to cart" button submits.
  @param {string} notify_form_id - Required. Id of the "Notify me" form or of its result notice.

  @example
  {% render 'sticky-buy', product: product, variant: product.selected_or_first_available_variant, show_notify: true, form_id: 'ProductForm-123', notify_form_id: 'NotifyForm-123' %}
{%- enddoc -%}
~~~~

## snippets/sticky-buy.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .sticky-buy: STATE: sticky-buy[data-visible] shows the bar (the script only toggles it). Hidden = off screen and visibility hidden, so no Tab; transform only, no layout shift; base.css shortens the transition under reduced motion
  - .sticky-buy:is([data-visible], :has(:focus-visible)): also shown while it holds keyboard focus; :is() is forgiving, so a browser without :has keeps the data-visible half
  - .sticky-buy (z-index): one below the header, so header dropdowns cover the bar; still above the page content
  - .sticky-buy__bar (overflow-wrap): inherited by the info and options texts, so long strings cannot widen the bar at 320px
  - .sticky-buy__title: one line with an ellipsis, so a long name cannot make the bar taller than --stf-sticky-buy-space; the full name is at the top of the page and in the DOM
  - :root:has(.sticky-buy) --stf-sticky-buy-space: bar height = 64 image + 8 + bottom padding + 1 border; fixed end-of-page room (not tied to data-visible, so nothing moves), scroll-padding while the bar shows (2.4.11) and, negated, so Tab inside the bar does not scroll the page
  - .sticky-buy__bar, __media, __button (vw caps): each cap is the share the token takes of a 320px screen (48 = 15vw, 64 = 20vw, 20 = 6.25vw, 12 = 3.75vw), so nothing changes at the normal text size; with text at 200% the image, button and gaps stop growing and leave the width to the text, which used to break letter by letter and make the bar taller than its room
  - .sticky-buy (container-type) and @container (width < 15rem) .sticky-buy__media: 15rem is 240px at the normal text size, narrower than any phone, so it only acts on enlarged text (480px at 200%). There the image, which is decorative, gives its width to the options, whose text was cut next to "Sold out". A container query because rem in a media query ignores a root font size set by the page. The bar is fixed with both sides set, so inline containment does not change its width; its height still follows the content
  - @container (width < 15rem) .sticky-buy__button: the button never shrinks, so a long translated label ("Nicht mehr verfügbar") squeezed the options button below 24px and pushed past the screen; with enlarged text the label wraps instead. 65% of the bar leaves the options room to stay usable; with the narrower side padding it is wide enough for that label, also in capitals, to stay within the bar's height at 320px. It follows the base button rule so its padding wins
  - .sticky-buy__options-value: at most 3 lines (54px at the normal text size, under the 64px of the room), so many or long options cannot make the bar taller than --stf-sticky-buy-space; the full text stays in the DOM and in the option picker
  - [data-main-product]:not(:has(picker region)) .sticky-buy__options: the merchant can leave the option picker out, and the button would lead nowhere. Looked up per product section, as the script does. A rule of its own: a browser without :has() drops only this one and keeps the button
  - .sticky-buy__error: the rejected-add line sits just above the bar, so the bar and its buttons never move or wrap; padding, border and background are the bar's own
  - :root:has(.sticky-buy__error) --stf-local-sticky-buy-error: room for that line (end of page, scroll-padding, back-to-top, product set); a rem token, so it follows enlarged text; 148 covers 120 characters at 320px with 200% text
  - body:has(.sticky-buy) padding-block-end: the bar's own room only, so the error part is taken back out. No transition here: body is styled before the bar is parsed, so a delayed one held the padding at 0 and the bar covered the end of the page (2.4.11)
  - body:has(.sticky-buy)::after: room for the error line. It grows at once and the delayed transition keeps it after the line goes, so the scroll position cannot jump. A new box has no earlier style, so nothing is held at load
  - .sticky-buy__bar: content capped at container-md on wide screens; safe area for the iPhone home bar
  - .sticky-buy__info: phones show the options instead of title and price (as in the reference); with no options, or no option picker in the section, they stay
  - .sticky-buy__button:has(.icon) .sticky-buy__label: phones: icon button, the text stays as its name (visually hidden, not display none); "Sold out" has no icon and keeps the text. From 48em text only
  - .sticky-buy__button: same button tokens as .product-form__submit, copied because that class belongs to snippets/product-form.liquid (debt recorded)
{% endcomment %}
~~~~

## snippets/text-link.liquid

~~~~text
{%- doc -%}
  Render an inline text link with optional underline

  @param {string} [href] - url
  @param {string} [new_tab] - open link in a new tab
  @param {string} [label] - visible text
  @param {boolean} [underline] - show the bottom border (default true)
  @param {string} [underline_thickness] - thin (default) | bold
  @param {string} [attributes] - extra trusted attributes string
  @param {string} [class] - extra CSS classes

  @example
  {% render 'text-link', href: '/collections/all', label: 'Shop all', size: '14' %}
  {% render 'text-link', href: '/pages/about', label: 'About', class: 'my-instance-class' %}
{%- enddoc -%}
~~~~

## snippets/unit-price.liquid

~~~~text
{%- doc -%}
  Prints the unit price of a variant or cart line on its own row, with a hidden "Unit price" label for screen readers.
  Prints nothing when there is no unit price measurement. Uses only spans, so it is valid inside a <p> or a link.
  Pass one of item or product (item wins). With product only, the variant matching the card price is used:
  the selected or first available one, or the cheapest one when their prices differ.
  Also prints nothing when no variant with the displayed price is found (the variant list is capped at 250).

  @param {object} [item] - A variant or a line_item. Required when product is not passed.
  @param {product} [product] - A product, for cards. Required when item is not passed.

  @example
  {% render 'unit-price', item: product.selected_or_first_available_variant %}
  {% render 'unit-price', product: product %}
{%- enddoc -%}
~~~~

## snippets/variant-options.liquid

~~~~text
{%- doc -%}
  Prints one fieldset of radio buttons per product option (text or swatch). The radios belong to the buying form through the form attribute, so the fieldsets can sit outside it. Prints nothing for a product with a single variant.

  @param {product} product - Required. Product whose options are printed.
  @param {string} form_id - Required. Id of the form the radios belong to (form attribute). Must be unique on the page: include the section id or product id.
  @param {string} id_prefix - Required. Prefix of the radio ids: "<id_prefix>-<option position>-<value index>". Must be unique on the page: include the section id or product id.
  @param {string} [name_prefix] - Prefix of the radio names: "<name_prefix><option position>"; defaults to 'option-'.
  @param {string} [variant] - Pass 'pdp' on the product page: the selected value is wrapped in its own span inside the legend so it can be styled apart from the option name, and a sold-out value stays selectable while a variant exists for it with the current selection. Omit for quick view (every sold-out value is disabled).
  @param {string} [size_action] - HTML (use capture) printed once, right after the legend of the first size option (name with the word "size"; rule in the doc of product-card). Omit or pass blank to leave the markup unchanged.

  @example
  {% render 'variant-options', product: product, form_id: 'ProductForm-123', id_prefix: 'Product-123' %}
  {% render 'variant-options', product: product, form_id: 'ProductForm-123', id_prefix: 'Product-123', variant: 'pdp' %}
{%- enddoc -%}
~~~~

## snippets/variant-options.liquid

~~~~text
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .variant-options__option: anchors the size_action button; 20 + the 8 gap of the buying form below = 28 between rows (token 28 used directly)
  - .variant-options__option > button: the size_action button sits at the end of the legend row; positioned boxes in a fieldset start below the legend, so it is lifted from the bottom edge
  - .variant-options__option:has(> button) > .variant-options__legend: a long option name wraps before it reaches the button, which leaves the gap out of its own share
  - .variant-options__choice: keeps the visually hidden radio on its own label, so focus scrolls to the ring (WCAG 2.4.7); min-width 0 lets a long value shrink and wrap
  - .variant-options__radio: overrides the 1px of visually-hidden (base.css), whose clip-path still hides it and lets clicks reach the label; width and height 100% make the browser scroll the whole label into view on focus, not one pixel of it (WCAG 2.4.7; WebKit still skips a label that is already partly visible); scroll-margin 8 leaves room for the focus ring (2 offset + 2 outline)
  - .variant-options__radio:checked + .variant-options__label: selected: ring, same size
  - .variant-options__label--swatch: swatch: painted by inline --stf-variant-options-swatch(-image); light swatches need an edge
  - .variant-options__label--swatch.variant-options__label--sold-out: sold out: diagonal bar over the swatch
  - .variant-options__legend: fieldset reset (base.css:442) does not cover legend; the UA adds inline padding
  - .variant-options__option--pdp: product page only (quick view keeps the base look); legend name stays secondary, legend-value and the chosen label use the main text color; swatch is already 64x24 (min sizes above), radius follows --stf-card-swatch-radius
  - .variant-options__option--pdp .variant-options__label--sold-out: on the product page an enabled sold-out value is a working control, so it gets the border and cursor of a normal one (no disabled contrast exemption); :where keeps the specificity below the checked rule; the swatch keeps its own darker edge; disabled values keep the faint look
  - .variant-options__label--swatch (forced-colors): forced-color-adjust none keeps the swatch color visible
  - :checked:focus-visible + .variant-options__label (forced-colors): the checked rule above pulls the outline inside the label and beats the general focus rule, so a focused choice looked like an unfocused one; the outline moves back outside on focus (WCAG 2.4.7) and the Highlight border still marks the choice
{% endcomment %}
~~~~

## snippets/video-source.liquid

~~~~text
{%- doc -%}
  Prints one mp4 URL of a Shopify-hosted video: the largest rendition whose short side fits the limit,
  or the smallest one when none fits. Prints nothing when the video is missing or has no mp4.
  Callers capture the output and strip it.

  @param {object} [video] - Video from a `video` setting; empty prints nothing.
  @param {number} max_short_side - Largest allowed short side in pixels (the smaller of width and height).

  @example
  {%- capture source_url -%}{%- render 'video-source', video: section.settings.video, max_short_side: 720 -%}{%- endcapture -%}
  {%- assign source_url = source_url | strip -%}
{%- enddoc -%}
~~~~

## assets/base.css

~~~~text
/**  
* base.css: không có các variable ở trong phần theme setting. Tập trung vào các css tĩnh để được cache trên CDN.
* Mục lục:
*   1. Token gốc (size, letter-spacing, font weight/style)
*   2. Token theme (space, grid, section spacing, button height, radius, border, icon, shadow)
*   3. Type scale Mobile -> Desktop
*   4. Font Family cố định (Quote, Code)
*   5. Màu toàn cục cố định (badge Best seller / Trending / Vintage, Info)
*   6. Color scheme (chỉ áp mã màu hex)
*   7. Reset
*   8. Kiểu chữ: body, h1-h6, display, heading, body, b/strong, code , blockquote
*/
~~~~

## assets/base.css

~~~~text
/* Tiến độ t = quãng đã đi qua mốc 48rem (768px), tối đa 27rem (432px, tới 75rem = 1200px).
     Không chia trong clamp: t là độ dài thật nên Firefox không làm tròn sai nó.
     d = phần đã đi = t ÷ 27 (0 → 1rem); m = trọn 1 phần trừ phần đã đi = 1rem − t ÷ 27 (1rem → 0).
     Cả hai đã nhân Base size của đầu tương ứng. */
~~~~

## assets/blog-filter.js

~~~~text
/* blog-filter (ES module): Newest and Oldest show only the posts published after, or before, data-cutoff.
   Shopify lists a blog newest first, so new posts are read from page 1 on and old ones from the last page back, until the
   first post of the other kind. Pages come from the Section Rendering API and are kept; cards are copies of server markup.
   The filter in use is kept in history.state, so that Back shows it again; the URL never changes. */
~~~~

## assets/carousel-slider.js

~~~~text
/* carousel-slider: prev/next/dots/keys over a scroll-snap track, loops around.
   Axis comes from the computed scroll-snap-type (CSS decides), read on connect and when 48em flips (a carousel may change axis per viewport).
   Layout is read on a step, wheel, touch move, key press and when the autoplay timer fires; IntersectionObserver callbacks
   read none. Autoplay stops, shown like the Pause button, once the visitor scrolls a slide taller than the frame by hand
   (touch, wheel, keys), until the slide changes or Play is pressed.
   Current slide: SHOWN_SHARE of the slide, or of the frame, in view (a slide may be taller than the frame), see SHOWN_STEPS.
   Glide: data-glide on the root = every step slides exactly one frame (CSS keyframes, JS only writes state). go() sets
   data-sliding on the root (CSS turns snap off), jumps the track to the target, then puts data-slide-move plus
   --stf-carousel-move-from/-to (full translate values) on the leaving and arriving slide. A vertical track moves both by the
   same px distance, edge to edge, as a slide may be taller than the frame. endSlide() removes all of it;
   it runs on animationend/animationcancel of the arriving slide, any user input, a new step, instant moves,
   axis change, reduced motion and disconnect. Reduced motion, 'instant' and gallery (no data-glide) keep plain scrolling.
   Progress (data-progress, every viewport): the current dot bar shows time to the next slide. JS writes --stf-carousel-interval
   and data-running (CSS animates / holds). Pauses keep the time left (this.remaining) and resume from it; any slide change
   or Play restarts the full interval. Mouse focus does not pause here (a click leaves focus on the button, the bar would
   stand still for good); only :focus-visible does. Without data-progress the timer restarts in full on every sync, as before.
   Wheel: on a vertical track (CSS decides) the wheel listener is not passive and one gesture moves one slide; at the first
   and last slide the event is left alone (once that slide is read, see below), so the page scrolls on. CSS alone is not enough:
   Chromium snaps a 100px notch back, so the visitor is stuck and the page does not move either. See onWheel(). Other tracks
   keep a passive listener.
   Reading (vertical track): a slide that cannot be seen at once (taller than the frame, or the frame taller than the window,
   see isReadInParts()) is scrolled through by the wheel and the arrow keys on the track before they change slides, see
   scrollThroughSlide(); a step back lands on its end. What the sticky header covers (the root's scroll-padding-top) does not
   count as seen. Autoplay is held only for a slide taller than the frame. On the track, PageUp/PageDown/Space at its
   first/last position scroll the page. Keys on the dots and buttons only step.
   Hooks for state code (autoplay): this.go(index, behavior), this.index, this.slides, this.signal.
   Follow: data-carousel-follow inside a <dialog> jumps on overlay:open to the slide (data-media-id) holding the clicked
   [commandfor=dialog.id] opener; an opener outside any slide: the slide shown by the carousel next to it, read via its
   public index/slides; no match = slide 0.
   Static: data-static-wide from 48em = a plain list laid out by CSS. No observer, go() and keys do nothing, the track
   is not a Tab stop and nothing is announced as a carousel or slide; below 48em it is a carousel again.
   Players and 3D models: a slide holding an iframe, a <video controls> or a <product-model> is inert while it is not the current
   one, so Tab never lands on a control out of view (the browser would scroll to it and change the slide). Leaving such a slide
   hands the focus it held to the track and pauses its player in place (the visitor presses play to go on); an open model closes
   itself once out of view (product-model.js). Background videos (no controls, slide-video.js) are left alone. */
~~~~

## assets/carousel-slider.js

~~~~text
// In a static list any player can be in use, not only the one of this.index: a phone turned upright keeps it on screen.
    // Several can play at once: the one holding focus wins. Accepted limit: a YouTube or Vimeo iframe that lost focus is not
    // recognized as playing, since its state is not readable from here
~~~~

## assets/cart-drawer-empty.js

~~~~text
/* cart-drawer-empty: suggestions of the empty cart drawer. ES module, import()ed by cart-drawer-update.js, so it can
   connect after the drawer is already open. The section in data-url is requested only while the drawer dialog is open and
   its content holds [data-cart-empty], then kept: CSS hides it while the cart has lines.
   data-state: none (not loaded, or a failure: the next open or cart redraw tries again), "loading", "ready".
   Adding from here fills the cart, which hides this element with the control just used: focus then goes to the cart
   lines (after a quick view, once it has closed). With data-after-add "none" the drawer is also asked to say "added".
   Only the cards inside this element report results here: an app block in the drawer may use the same attributes.
   this.live sits on <cart-drawer>, outside its dialog: it says, with the texts of the card, the result of an add that
   ends after the drawer closed: a failure with every action, "added" only when the page stays (with "drawer" the drawer
   says it, and nothing does when the add leaves the page). A failure that
   ends in an open drawer whose card is hidden by then is said by the live region of the drawer. */
~~~~

## assets/cart-drawer-empty.js

~~~~text
// The drawer opened or closed, or product-card.js marked the end of an add in a card here (data-error, data-success).
    // Both forget the press, so that a later redraw does not move the focus for it; a result keeps it while another card
    // is still adding (product-card.js removes data-loading before it marks the result).
~~~~

## assets/cart-drawer-update.js

~~~~text
/* cart-drawer-update: lazy ES module loaded by cart-drawer.js (data-update-src) on first open or first cart:refresh.
   attach(el, signal, scope = DRAWER) wires the cart updates (Cart AJAX API: /cart/change.js with bundled section HTML, /cart/update.js for the note)
   and returns { refresh, announce, enqueue, say, commit, currentKey, reportLine } (announce('added') reads the "added" live string of the
   last refresh; empty after a failed or aborted refresh, so it stays silent). Every listener and request is tied to
   `signal` (aborted in disconnectedCallback). commit(field, kind) sends the number of a quantity field as if it had
   just been entered; kind ('field' | 'increase' | 'decrease') says which control gets focus back. Only the drawer
   loader calls it, for what was pressed before this module was attached.
   enqueue(job, key?), say(text) and reportLine(key, text) are for the lazy tool modules: a tool is a [data-cart-tool]
   dialog (or details) whose [data-cart-tool-src] module is import()ed when it opens, then attach(el, api, signal) returns { submit(controlId) }.
   job({ post, readCart, lineKey, sectionId }) resolves { isChanged, html, staleText? } and runs while no other cart write is
   in flight; enqueue settles after the cart is redrawn, and rejects when the job failed or the old cart is still on
   screen. readCart(change?) resolves the lines of /cart.js or rejects; lineKey() is the
   server's key of the line enqueued with (key: as printed), moved along by each response, falsy when that line is lost.
   post(path, body, heir) with cart/change.js: heir is the key of the line that takes the place of a line set to 0, so that
   focus and data-edit-key move on to it; readCart({ key, quantity: 0, heir }) does the same when that answer never came.
   Until the redraw the numbers printed on those two lines mean nothing: a press there is not sent, but said, and redrawn.
   A saved job whose redraw fails twice is reported on its line, because the old cart is still on screen: with staleText,
   the tool's own sentence for that, else the network error.
   reportLine writes a failure on its line after the last redraw (said instead when the line is gone).
   A redraw keeps open tools, typed text and focus, and fires cart-tools:swap on el.
   The drawer's tools are dialogs (dialog[data-cart-tool]) after the drawer dialog, not inside it, so outside the redrawn
   regions, opened by a command="show-modal" button that may be redrawn: closing one saves the note and gives focus back
   (not when the drawer around the button is closed); one whose button is gone is closed. A dialog opened from a cart line
   carries data-edit-key, written by the loader on the press: the key printed on that line, moved along by each redraw
   (empty: the line is gone). Its button is the one of that line only. currentKey(key) gives the server's key of a printed one.
   A note that could not be saved stays typed, is shown on every scope.noteError match and said once. An open tool dialog
   locks scope.live: the latest sentence (and line refusals) is held and written when the dialog closes.
   scope maps roles to CSS selectors inside el (content, live, items, empty, note, noteError?, count?, title?, footer?) plus errorPrefix
   (id prefix of the per-line error node, searched inside el). Optional keys switch their step off when absent, so the
   cart page can reuse the module. Without content attach is a no-op.
   Fires cart:updated on document ({ detail: { source: el.id } }) once per chain with >= 1 successful change/update
   (a tool job that fails after a write counts); never from refresh() alone. aria-busy="true" on scope.content while a request runs.
   Every request gives up after REQUEST_LIMIT_MS, its answer included, and takes the failure path of its caller. On pagehide a
   note still waiting in the queue is sent at once.
   Line keys are not stable (an automatic discount gives a line a new key after a change), so every key held here is
   moved to the new one after each response; a line that cannot be told apart is dropped and the cart redrawn. */
~~~~

## assets/cart-drawer-update.js

~~~~text
// Old key -> new key after a cart write, for lines [{ key, quantity }] in cart order. A re-keyed line is matched by
// position (same count, variant and quantity; for the changed line the quantity just sent), else only when it is the
// single re-keyed line of its variant on both sides. null: it cannot be told apart, so it must not be written to.
// Position relies on the server keeping the line order: measured 2026-12-23 with 2 and 3 discounted lines of one
// variant, 23 writes (quantity up / down / equal, discount code applied / removed), 0 reorders.
~~~~

## assets/cart-drawer-update.js

~~~~text
// Clear, then write on a later tick so an identical repeated string is still announced.
  // A tool dialog locks the live region: nothing is written while one is open, and overlay:close calls again.
  // The note failure joins at write time, so it counts as said only once it is in the region.
~~~~

## assets/cart-drawer.js

~~~~text
/* cart-drawer: opens the overlay-dialog from the header cart link and restores focus on close (Esc, backdrop: overlay-dialog.js).
   The cart-update logic lives in cart-drawer-update.js (ES module), imported once on first open or first cart:refresh
   from data-update-src; attach(el, signal) returns { refresh, commit, … }. A failed import is swallowed (no retry): the drawer still opens/closes.
   Until the module is attached (or after a failed import), this loader does the +/- buttons itself (only the number in
   the field changes), stops Enter in a quantity field and notes a number typed there; each touched field is handed to
   commit() once attached. A note typed meanwhile is saved by this loader (cart/update.js, keepalive) on change, on
   closing its dialog; on pagehide the edited note that still has focus gets a change event, for this loader or the
   attached module. The module attaches once that write has answered, or after 5 s.
   After a failed import and a failed save the loader says it is not saved (the text stays and goes with Checkout).
   Closing the drawer closes an open tool dialog.
   A press on [data-line-edit] writes the line's key and URL on the dialog it opens (data-edit-key, data-edit-url).
   Tool dialogs are children of this element AFTER the drawer dialog, never inside it (WebKit: Tab leaves a nested modal
   dialog), so the drawer dialog must stay the first dialog in the element.
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL.
   On the cart page (<cart-page> in the DOM, upgraded or not) the header link stays a plain link: nothing is added to
   it or intercepted.
   Theme editor: the drawer is open while its section, or a block in it, is selected, on the cart page too. The editor
   selects again after each re-render, so the new element opens by itself.
   One instance per page (overlay-group). Listeners are removed with one AbortController on disconnect. */
~~~~

## assets/cart-page.js

~~~~text
// left while still typing: Chrome and Safari send no change event then, so it is sent here, to this loader or the
      // attached module, whichever saves the note. Only the focused field: any other text there may be one the browser
      // restored, older than the cart's
~~~~

## assets/cart-drawer.js

~~~~text
// Only the Checkout button may send the drawer form. Enter in a quantity field submits with that same button
      // as submitter, so it cannot be told apart here: it is stopped on keydown (holdEnter, then the module).
      // The module listens on this same element but is attached later, so no click, keydown or change is handled twice.
      // Forms inside the app area belong to the apps and must submit normally (the target is the form, not the button).
      // So do the quick add forms of the empty-cart suggestions: product-card.js skips a submit already prevented.
~~~~

## assets/cart-line-edit.js

~~~~text
/* cart-line-edit: tool module of the "Edit options" dialog of a cart line (snippets/cart-line-edit-dialog.liquid).
   cart-drawer-update.js imports it the first time the dialog opens; attach(el, api, signal) returns { submit(controlId) }.
   Opening: the loader (cart-drawer.js, cart-page.js) has written the line on the dialog, as data-edit-url (read anew at
   each opening) and data-edit-key. The options come from the section cart-line-edit with that URL, the line itself from
   /cart.js, after any cart change still on its way. The options are shown without waiting for the line; a save waits.
   product-form.js handles the option changes.
   Saving is one job in the queue of cart-drawer-update.js: add the new variant (same quantity, all properties, the
   selling plan if the variant has it), have the server confirm it, then set the old line to 0. /cart.js decides what was
   added, not the status code of add.js.
   Why confirm: add.js answers 200 for a sold out variant, or for more than is in stock, and /cart.js lists it until the
   next change.js cuts it (measured 2026-12-25). Removing the old line at once could lose both. So the new line is first
   sent to change.js with the quantity it has; a 422 there puts the cart back as it was.
   A save goes on when the dialog is closed; its failure is then written on the cart line.
   When a write got no usable answer and the cart cannot be read either, nobody knows what the cart holds ("unknown"):
   no second try from this opening, and the next one redraws the cart before it shows the options.
   State, on the [data-cart-tool-src] root: data-state="loading" (also while saving) | "error" | "both" | "unknown"
   (none: loaded), with its text in [data-line-edit-status] or [data-cart-tool-error]. While no request runs, the status
   tells what the chosen option means for a save: why Save is locked, or that the subscription is lost.
   aria-busy, while a request runs, is on [data-line-edit-content] only: the two message lines are outside it, because
   screen readers may hold back live regions inside a busy element.
   Closing cancels the option requests and empties the content: on the cart page two of these dialogs share the ids of
   the section. */
~~~~

## assets/cart-page.js

~~~~text
/* cart-page: tiny loader of the /cart page; the update logic lives in cart-drawer-update.js (shared with the drawer).
   The module is import()ed once, on the first intent inside [data-cart-items], on opening a [data-cart-tool] or on a
   cart:updated from another source. Until it is attached (api === undefined) this loader changes the number of a line itself
   (+, -, 0 for Remove) and holds the last action of each line and tool form: +, - and Enter go to commit(), which puts focus
   back; typed numbers, Remove and submits are replayed. While Checkout is posting the numbers nothing is sent on top of it; if
   another script blocked it, or the shopper goes on using the page, the held actions are sent after all.
   If import() fails (api === null) the loader stops blocking: submits and the remove link run natively, + and - still change
   the number, which Checkout posts, and data-error-network is written on the line (role="alert"): the totals are old.
   Firefox and Safari cancel the import as soon as the shopper leaves (a link, Checkout, another form). That is not a broken
   module: it is imported once more, a moment later (the page may stay: mailto:, a download, "Stay on page"), and if that
   fails too the loader does not navigate or reload by itself.
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL.
   A press on [data-line-edit] writes the line's key and URL on the dialog it opens (data-edit-key, data-edit-url).
   A note typed while the module is not attached is saved by this loader (cart/update.js, keepalive) on change; nothing
   is said if that fails (Checkout posts the field). On pagehide the edited note that still has focus gets a change event,
   for this loader or the attached module. The module attaches
   once that write has answered, so it does not send the note again, or after 5 s without an answer.
   cart:updated from this page -> cart:refresh (drawer and header bubble); from elsewhere -> refresh() of this page.
   Quick add forms of product cards (form[data-product-card-form]) are left to product-card.js. After an add that kept the
   page (detail.outcome 'stay'): if the cart could not be redrawn (import or section request failed) the page is reloaded;
   else, a card inside this element staying silent, the add is announced here when detail.opener is one of its buttons.
   When the refresh replaced that card, focus goes to [data-cart-items] once no dialog is open, and again if a later
   refresh replaces that list; a cart change made on this page ends this. */
~~~~

## assets/collection-facets-update.js

~~~~text
/* collection-facets-update (ES module, loaded by collection-facets.js): asks the server for the section at the URL of the
   form state and copies the answer into the page. The filter form is updated in place (the same nodes keep focus, scroll
   and open groups); results and chips are replaced; all markup comes from the server. Any failure ends in a full load of
   the same URL, so the customer still gets the right page.
   While an answer is awaited the results carry aria-busy, and --stf-main-collection-results-hold keeps their height. */
~~~~

## assets/collection-facets-update.js

~~~~text
// a shorter answer must not pull up what follows (CLS). With the panel open the region is measured, so the hold never
  // shrinks before the panel closes; without it the content is, so an earlier hold ends with this action.
  // All reads come before the write
~~~~

## assets/collection-facets.js

~~~~text
/* collection-facets: loader of the collection filters and sorting; the update logic is collection-facets-update.js,
   import()ed on the first intent on a filter or sort control. This file owns every listener and turns each action into
   the state of the filter form, so nothing is lost while the module loads: actions are queued and replayed in order.
   The two price sliders (0-100) have no name: they only drive the two price fields, which are what is sent.
   isPriceDirty = a price was edited and not sent yet; the module then leaves the price fields alone.
   api: undefined = not ready, null = import failed (the form is submitted and links are followed natively).
   renderedUrl = the URL the markup on screen was made from; targetUrl = the URL last asked for. The module updates both.
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL. */
~~~~

## assets/collection-tabs.js

~~~~text
/* collection-tabs: upgrades the collection links of the collection tabs section into ARIA tabs (tab behaviour: product-tabs.js)
   and fills each panel on demand with the collection-tab-cards section of its collection. Until it upgrades, and when
   product-tabs.js cannot load, the tabs stay plain links. Once the section is near (whenNear), the cards of the
   tab after the selected one are fetched ahead.
   State: data-upgraded on the root, data-busy on the loading tab, aria-busy on the panel box, data-state on a panel
   ('ready' | 'empty' | 'error'; none = not loaded). */
~~~~

## assets/collection-tabs.js

~~~~text
/* Calls run() once: after "load" and the first scroll, when the element is one screen away or nearer. Never with
   data saver. The signal takes every listener and the observer away. The same gate is in video-player.js and
   shoppable-gallery.js; only shoppable-gallery.js leaves data saver to run(). */
~~~~

## assets/collection-tabs.js

~~~~text
// Back from the page cache, or moved in the DOM: the selected tab may still wait for its cards, or show the failure
  // of the request that the browser stopped when the page was left (Safari and Firefox do that before pagehide).
  // What the panel shows stays until the answer: emptying it would drop the focus on its link to the body.
~~~~

## assets/late-scripts.js

~~~~text
/* late-scripts: inlined in <head> on the home page. Runs the <script type="text/late" data-late="module|classic" src>
   tags (snippets/late-script.liquid) in HTML order, after "load" or after the frame that answers the first held press.
   A press that needs a file which is not ready is held and sent again once: when it is ready, when the file fails, or
   after 5 s; with nothing listening then, the browser submits the form or follows the link.
   An add is never sent for another color than the chosen one: it goes to that color's product page instead.
   Known limit: when held adds of two products fall back (file failed, or 5 s), only the later one reaches the cart.
   Classic script, nothing global; its listeners and timers are gone when there is nothing left to wait for, except
   when product-card.js failed on a page with swatches (the colors stay watched). */
~~~~

## assets/late-scripts.js

~~~~text
/* A color chosen before product-card.js ran replaces the size grid when sent: the same size of the new grid is
     pressed. None there (sold out, no such grid), or the color cannot be drawn: nothing is added, the customer goes to
     that color's product page. */
~~~~

## assets/look-view.js

~~~~text
/* look-view: the look window of one <shoppable-gallery>, imported on the first press of a look (shoppable-gallery.js).
   createLookView(root) -> { open(link, detail), destroy() }.
   The window opens at once with the media and product buttons of the look's <template>; the product column is, from
   48em, the .quick-view__info of <product url>?section_id=quick-view (its images never enter the page, so they are not
   requested) and, under it, the [data-look-product-info] of ?section_id=look-product. A product whose HTML the root
   keeps replaces the one shown in the same task; else the column is empty while it loads, and "Loading" is said only
   after LOADING_MS. It is bound with bindProductForm once per product shown; the select of look-product is handled here.
   Its ids get the dialog id as a prefix, because a quick view of the same product may be in the page. Anything that keeps a product from showing leads to its page
   instead. The root gives the looks of the window, templateLooks(), and the media of one, takeMedia(look); it keeps the
   product HTML, keptHtml(url) and productHtml(url), is told which look is shown, warm(look), and when an add is tried,
   dropProduct(url). The files are imported through its importAsset(src), which tries a failed one again. */
~~~~

## assets/main-product-loader.js

~~~~text
/* main-product-loader: tiny early script of the product page; the behaviour lives in main-product.js (lazy host).
   Waits for the first sign of intent inside the option picker or the buy region (pointerdown, focusin, change, a press on +/-,
   a submit), then import()s the host from [data-main-product][data-src]. The host binds every [data-main-product] and loads
   product-card.js (the quick add) while it evaluates, so when import() resolves the form is live. As it binds, the host reads
   from the DOM what was chosen, typed or ticked before, in every root, also before this file ran (then the import starts at
   once). Until then the "-" button keeps the state the server printed, and an unticked gift card recipient box disables its
   hidden fields here, as the host does later.
   Only the LAST stepper (+/-) click made while loading is replayed: several presses on a slow load count as one step. A number
   typed in that field afterwards replaces the press.
   Held submit: only the LAST press of Add to cart (or its twin in the sticky bar) made while loading is kept, shown as an add
   that is running, and pressed again once the host is there; product-form.js then waits for the variant if one is on its way.
   A press in another root replaces it, and the root that loses says data-failed. Another option, an edit of the gift card
   recipient, or leaving the page (it may come back from BFCache) drops it.
   Wallet buttons send the id in the form without a submit event: inert here and in product-form.js while that id is not the
   variant on screen.
   A failed import is tried again once with ?retry=<n>; the host passes it on to its own imports. If that fails too, the options
   stay as chosen and the status says data-error. Then a held submit is a normal POST when the form has the variant on screen,
   else the product page opens with option_values, so that the server prints that variant (never on an option change: arrow
   keys would leave the page). A waiting +/- press is not replayed: its root says data-error too. The loader stays armed: the
   next intent tries once more (no retry loop).
   Until the host is there, a failure said here also shows by the buttons ([data-product-form-added]); the next press clears
   it, and so does going back to the option the server printed, status included. The host taking over clears the lines too,
   except a rejected add (data-failed): that line stays until another option is chosen or the host says something in its
   root (the next Add, a variant change).
   3D models: a press on [data-model-open] marks its product-model data-state="loading" and import()s product-model.js, which
   opens every element so marked; the AR button script comes after the page load. Neither uses "listeners": it ends when the
   host has taken over. */
~~~~

## assets/main-product.js

~~~~text
/* main-product: lazy host of a product buying form (product page, featured product), loaded by main-product-loader.js on
   first intent in the picker.
   Binds every [data-main-product] (module evaluation, then shopify:section:load) with bindProductForm from product-form.js,
   imported from the same asset_url (data-product-form-src) so one module instance serves the page.
   Scope = the info column ([data-product-info], or .main-product__info): the gallery is never aria-busy. Render swaps only [data-product-region="info"|"picker"|
   "buy"|"pickup"|"sticky"]. Only "picker" is required, as every swap starts there; the others are blocks the merchant can
   move, hide or remove (the wallet is upgraded by importNode). There can be several "info" (vendor, badges, title, price,
   stock) and "pickup": the n-th on the page takes the n-th of the response, so the server prints them for every variant. One
   absent from the response is left as it is, except a "pickup", which is emptied (tag and attributes kept). When a variant
   change ends on a sold-out "buy" region (data-sold-out), [data-status] says data-soldout.
   Buying form: apps (subscriptions, bundles) bind to the <form> of the first load and add hidden fields to it, so that element
   is kept for the life of the page: a swap gives it the content of the server's new form and puts the app's fields back
   (appFields); its attributes stay, they never depend on the variant and an app may have marked them. The
   server prints the form for a sold-out variant too (in a hidden wrapper when "Notify me" replaces it), so it is there from
   the first load. Once a swap is over (quantity, focus and URL included), "change" is fired on its variant id field, the
   signal apps wait for; no theme listener reacts to that field.
   Gallery: the server filters the media by colour and lists the ids shown in data-media-key on .product-media. Another key =
   the whole block is replaced in the same task as the regions (the new carousel-slider sets itself up, the old one cleans up
   on disconnect); same key (another size) = not touched; no block here or in the response = skipped.
   Before binding, the host imports product-card.js (data-product-card-src, same URL as the card script so one module
   instance) when window.productCardQuickAdd is missing; it is tried twice, then Add is a normal submit. When this file was
   itself imported with ?retry=<n> its imports carry it too: a browser may keep the failed one that broke the first try.
   After a swap: URL gets ?variant=<id> (replaceState, other params kept), unless the root has data-keep-url: its product is
   not the one the address is about. */
~~~~

## assets/menu-drawer.js

~~~~text
/* menu-drawer: upgrades the <details> accordions to drill-down panels (up to 3 levels).
   Flat panels (.menu-drawer__panel) are siblings under the element; one view is visible at a time.
   Hooks for CSS: [data-enhanced], [data-level="0..2"] and [data-direction="forward|back"] on the element,
   [hidden] on the inactive views (root navs + panels). Without JS or after an error the accordion stays. */
~~~~

## assets/outfit-set.js

~~~~text
/* outfit-set: upgrades the thumbnail links of one outfit (snippets/outfit-set.liquid) to vertical ARIA tabs over its
   product cards (tab behaviour: product-tabs.js). Adding and prices are product-set.js.
   Markup: <outfit-set data-tabs-src> with [data-outfit-tabs] holding <a id data-panel href="product">, and the cards as
   [data-set-item] with those ids. A set of one product has no row, so it gets no tabs, only the quick view shell below. Until a row upgrades, and
   when product-tabs.js cannot load, its links lead to the product pages.
   The quick view shell of the zoom links comes in a <template> of the section (several sections may print one): the
   first set of the page puts one copy at the end of body, sets of one product included.
   State: data-upgraded on the root, aria-selected on the tabs, inert (never hidden) on the cards not chosen, so every card
   keeps its size in the shared cell and the form still sends it. */
~~~~

## assets/product-card.js

~~~~text
/* product-card: quick add. One delegated submit listener for every form[data-product-card-form].
   No cart-drawer on the page: the form submits normally (to /cart). Otherwise POST to form.action + '.js', then do what
   <cart-drawer data-after-add data-after-add-url> asks: open the drawer, keep the page, or leave for the URL.
   On the cart page the drawer never opens: where it would, the page is kept and redraws itself, or is reloaded when
   cart-page.js has not run (slow or failed request).
   State contract for CSS (Task.04): the pressed button gets data-loading + aria-disabled="true" while adding (repeat presses
   ignored, other buttons untouched); .product-card__action gets data-error after a failure and data-success after an add that
   keeps the page (never on a card inside <cart-page>), both removed on the next add and on swatch change. While data-error is
   set, the same text is shown in p.product-card__error (aria-hidden), first child of the card's .product-card__info. One
   error per page: an add on any card, or a newer failure, removes data-error, that line and the status text from the other
   cards; texts come from data-adding / data-added / data-failed on .product-card__status (role=status, Liquid `t`).
   The quick view import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL. */
~~~~

## assets/product-card.js

~~~~text
/* Shared with quick-view.js and product-form.js: drawer() = the usable cart-drawer or null; add(url, body, opener, beforeOpen)
     POSTs the line and rejects with the cart error payload only when that POST fails. It resolves the outcome:
     'drawer': drawer refreshed, beforeOpen() run, drawer opened from `opener` (Esc restores focus there), api.announce('added')
       (the drawer writes the live message only when the refresh applied new HTML; errors of beforeOpen/open are swallowed).
     'stay': drawer refreshed but not opened; beforeOpen is not called, the caller reports the add.
     'leave': the page is going to data-after-add-url, or reloading a cart page that cannot redraw itself; resolves late
       (BFCache restore or timeout) so the button stays busy.
     Fires cart:updated on document ({ detail: { source: 'product-card', outcome, opener } }; opener with 'stay' only) once
     per added line ('leave': only if the page is still here, after a BFCache restore or the timeout, with cart:refresh). */
~~~~

## assets/product-card.js

~~~~text
/* Color swatch radios (delegated). Links follow the radio's variant URL; the images and the size grid come from the
     color's templates. Every color with 2+ sizes ships its own grid template, so the main grid is simply replaced (no restore
     needed); otherwise the old size grid is hidden (a lone "+" form is never hidden). No images template: images fall back
     to the card's own. A later color with a template replaces the hidden grid. A swatch change also clears the result of a
     previous add. */
~~~~

## assets/product-card.js

~~~~text
/* Quick view loader (no shell on the page: links behave normally). Intent (hover/focus) prefetches; click opens.
     Below 48em there is no quick view, so links go to the product page and quick-view.js is never requested. The query is read
     per event, not once at load, because rotating or resizing the device crosses the breakpoint. */
~~~~

## assets/product-form.js

~~~~text
/* product-form: shared buying-form behaviour, bound by the host that owns the markup (no custom element, no globals).
   bindProductForm(scope, { signal, sectionUrl(optionValues), render(html), say(key, text), opener, onAdded }):
   - option change: re-fetch the section with option_values, host render() swaps the markup; only the last response is applied.
     Focus stays on the control the customer is on by then; it goes to the changed option only when it would be lost
   - an option chosen before this call (a radio that is not the one the server checked) is fetched at once
   - a submit while a variant is fetched is held (the last one only, shown as an add that is running) and sent once the variant
     is in the form. Another option, an edit of the gift card recipient, leaving the page (it may come back from BFCache), a
     failed request, a variant that cannot be bought and the end of "signal" drop it
   - a submit while a POST is running, no variant being fetched, is ignored when it would post the same data (the same add
     pressed twice); other data (variant, quantity, properties) is held and sent after it. A rejected POST drops the held one,
     so that its message is not overwritten, also not by the variant that arrives afterwards (a failed variant request, or
     something the customer does next, replaces it)
   - wallet buttons are inert while the id in the form is not the variant on screen: they send that id without a submit event
   - quantity stepper ("-" mirrors value <= min in aria-disabled ONLY if the markup already carries that attribute), submit (Add goes through window.productCardQuickAdd; Buy it now or no cart-drawer: normal submit)
   - say(key, text) keys (key omitted = clear the status):
       loading: variant request running
       adding: Add to cart POST running, or a submit held until the variant is there
       added: line added and the page stays
       failed: Add to cart rejected; text is the server message (may be empty)
       error: variant request failed, previous content kept
     The host status region MUST carry data-<key> (loading, adding, added, failed, error) holding the localized
     message; a key without its data-<key> leaves the status empty, so add the attribute with any new key. The same key twice
     in a row is said once.
   - every [data-product-form-added] in scope is a visible copy of added, failed and error (same text as said; with no server
     message the line's own data-<key>). A line MUST carry data-failed and data-error; one without data-added shows the two
     failures only (the sticky bar). Any other key or a clear hides it; a swap that keeps the "failed" status writes it again
     on the new lines
   - gift card recipient fields ([data-recipient-fields], when printed): disabled while the box is unticked (not sent, not
     validated), kept through a swap, and a rejected add is shown at the field it names. Focus goes to the first of those
     unless the customer has moved it meanwhile, or a variant on its way is about to replace the fields (then say('failed')
     tells them instead)
     Markup contract: [data-recipient-field="<key>"] on each input, [data-recipient-error="<key>"] on its error line (with an
     id), data-fallback on that line: the text shown when the response names the field without a detail
   - emits product-form:variant-change (bubbles from scope, detail { variantId }) after a successful swap
   Listeners and the pending request die with `signal`.
   Also shared by the hosts that fetch their own section (quick-view.js, cart-line-edit.js): fetchHtml, productSectionUrl,
   installStyle. */
~~~~

## assets/product-form.js

~~~~text
// Call before a swap of the markup in scope; the function returned puts focus back after it.
// The same control is found by its id (positional, so equal in the new markup), else by tag, first class and position,
// if the new markup has as many of those as the old one (else the position may be another control's).
~~~~

## assets/product-form.js

~~~~text
// on a control outside scope: left alone (a close button, the header) unless the host's render() replaced it too (the
  // product gallery). An ancestor of scope is no control: WebKit does not focus a clicked radio and leaves focus on body
  // or the dialog
~~~~

## assets/product-model-ar.js

~~~~text
/* product-model-ar: "View in your space" button. Imported after the page load by main-product-loader.js.
   Shopify's AR library is requested only where it can work: iOS (rel="ar") or Android. The button is printed hidden and shows
   once the library says AR is enabled, so any failure simply leaves it hidden.
   A press opens the model being looked at (current slide; in the static grid, the one on screen), else the first one shown.
   Contract with <carousel-slider> (carousel-slider.js): reads its public "isStatic" (every slide shown at once, no current one),
   "slides" and "index". Renaming one of them breaks the choice of model here. */
~~~~

## assets/product-model.js

~~~~text
/* product-model: opens the Shopify 3D viewer in place of the cover image. Imported on the first press of [data-model-open]
   (main-product-loader.js); an element that connects with data-state="loading" was pressed before that and opens itself.
   data-state (none | loading | open | error) is all the styles read: the cover stays until the model has loaded and the
   viewer has dropped its own poster, because only then do the arrow keys turn the model.
   Order matters: putting <model-viewer> in the page makes Shopify load its script, so the viewer library comes first and the
   tag is cloned out of the <template> only once the element is defined. ModelViewerUI (zoom, full screen) is optional: without
   it the model still opens. The styles find the viewer by [data-model-viewer], set on what sits directly in this element.
   Closes on the close button, Escape, and when its slide leaves the carousel; the first two give focus back
   to the open button, the last hands focus it held to the track. */
~~~~

## assets/product-model.js

~~~~text
// Dropping its poster, the viewer moves the focus from its tag to its inner control, without preventScroll. That stops a
    // slide change begun while the model was loading: the carousel names the next slide, the track stays here.
    // The event comes right after that focus. Instant: a second smooth scroll would let the carousel take this slide as shown
~~~~

## assets/product-recommendations.js

~~~~text
/* Lazy-loads related products into every [data-product-recommendations] root. One module run serves all instances,
   including sections the theme editor adds or reloads. The root is hidden again on any failure or empty answer.
   With "recently viewed" on, it also records the product and turns the heading into two tabs: history lives in
   recently-viewed.js, tab behaviour in product-tabs.js; both are imported only after window load. */
~~~~

## assets/product-set.js

~~~~text
/* product-set: adds the products of a form[data-product-set] (snippets/product-set.liquid) to the cart without leaving the
   page, all of them or one row, and keeps the price of each row in step with its select. Every listener is on document,
   so forms added later work too; this is a module, which the browser runs once however many sections load it.
   Adds go through window.productCardQuickAdd.add() (product-card.js), which also does the "after add" theme setting.
   Without it, or without a usable <cart-drawer>, the form submits normally.
   State on the form: data-ready (the "Add" button of a row works), data-loading, data-error, data-success; on the pressed
   button: data-loading; on every button of a busy form: aria-disabled.
   Events sent on document when the cart may have changed without an answer that says so: cart:refresh, cart:updated.
   Event heard on document: cart:updated with outcome 'leave' (product-card.js). */
~~~~

## assets/product-share.js

~~~~text
/* product-share: Share button of the product page. A click opens the device share sheet; without one (or when it fails) the
   link is copied and [data-share-status] shows data-copied or data-failed. The variant comes from the page address
   (?variant=, written by main-product.js), which is right for a sold-out variant too; other parameters are never shared. */
~~~~

## assets/product-tabs.js

~~~~text
/* product-tabs: the ARIA tabs pattern with automatic activation, for a [role="tablist"] whose tabs name their panel in
   aria-controls. Public: connectTabs(tablist, { signal }); aborting the signal removes every listener.
   Event: "product-tabs:select" (bubbles from the tablist, detail { name: data-pr-tab }) on every activation, including a
   press on the tab already selected. */
~~~~

## assets/product-videos.js

~~~~text
/* product-videos: the player of the "See it in action" dialog. A click copies the <template> of one video into the stage
   (nothing is requested before that); switching or closing unloads it. Opening, closing and focus belong to overlay-dialog.
   No arrow keys here: they seek inside the video. */
~~~~

## assets/quick-view.js

~~~~text
/* quick-view (Task.03a/03b): loaded on demand by product-card.js (import of [data-quick-view-root][data-quick-view-src]).
   prefetch(link): cache the product HTML by URL. open(link, detail): fetch -> render into [data-quick-view-content] -> showModal().
   While open, product-form.js (bindProductForm, once per opening) handles option change, quantity stepper and submit; this file
   supplies the section URL, render and status. Failure to open falls back to following the link.
   product-form.js is imported by the URL in [data-quick-view-root][data-product-form-src] (asset_url, with ?v=): a bare
   './product-form.js' resolves to another URL, so a page that also has the product form would run two copies of the module.
   Videos: closing the dialog unloads them (a closed dialog keeps playing); every opening renders fresh markup from the cache,
   so sources and embeds are back. Changing slide pauses the video left behind, see carousel-slider.js.
   3D models: product-model.js is imported on the first press of [data-model-open]; closing the dialog puts each cover image
   in place of its model, which ends its viewer (product-model.js closes one by itself when its slide leaves the carousel). */
~~~~

## assets/recently-viewed.js

~~~~text
/* recently-viewed: the product ids this browser has opened (localStorage only, newest first) and their cards.
   Once the customer privacy API refuses preferences, storage is not read or written and the old history is removed;
   blocked or broken storage reads as empty.
   Public: recordView(id), viewedBefore(currentId), fetchCards(searchUrl, ids, signal). */
~~~~

## assets/scroll-row.js

~~~~text
/* scroll-row: the arrow buttons, the mouse drag and the position dots of a horizontal list; CSS owns the scrolling,
   snapping and smoothness. An IntersectionObserver on the items (no layout read while scrolling) marks the ends
   (aria-disabled on the arrow, not disabled: focus stays; data-static on the root when both are in view) and, in a row
   with [data-row-dots], the current position (aria-current). Without dots only the first and last item are watched. */
~~~~

## assets/scroll-row.js

~~~~text
/* Mouse drag (touch and pen keep the native swipe). Dropped, the row goes to the next item edge the way it was dragged,
   or to the nearest one after a short drag. data-dragging lasts from the threshold until the row has come to rest there:
   CSS turns snapping off meanwhile, and removing it earlier makes the row jump. */
~~~~

## assets/search-drawer-results.js

~~~~text
/* search-drawer-results: predictive search for <search-drawer> (imported once on first open).
   el.dataset.state = empty | busy | results | error drives `hidden` on Empty/Loading/Message, aria-busy on Results
   and the polite live region. [data-search-clear] shows while the input has text. New content and a tab change
   start at the top of the dialog body. A result reached by keyboard is scrolled fully into view. Strings come from the DOM (data-error-text, [data-live-text]), none live here. */
~~~~

## assets/search-drawer.js

~~~~text
/* search-drawer: opens the overlay-dialog from the header search link (Esc/backdrop: overlay-dialog.js); restores focus to the link on close.
   search-drawer-results.js (ES module, data-results-src) is imported once on first open; failure is swallowed (no retry).
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL.
   Theme editor: the drawer is open while its section is selected (it takes no blocks). The editor selects again after
   each re-render, so the new element opens by itself. */
~~~~

## assets/section-tabs.js

~~~~text
/* section-tabs: upgrades a row of links to panels of the same section into ARIA tabs (tab behaviour: product-tabs.js).
   Markup: <section-tabs data-tabs-src> with [data-section-tabs] holding <a id href="#panel-id">, and the panels as
   [data-section-tab-panel]. Without a row (a single panel) it does nothing. Until it upgrades, and when product-tabs.js
   cannot load, the links and :target show the panels.
   Links elsewhere on the page to a panel (href="#panel-id") open its tab, also when the URL already ends with that id.
   State: data-upgraded on the root, aria-selected on the tabs, hidden on the panels. Changing tab never changes the URL. */
~~~~

## assets/section-tabs.js

~~~~text
// A link elsewhere on the page to a panel. hashchange is not enough: pressing the same link twice changes no URL.
  // The panel is shown before the browser follows the link, so the browser itself scrolls to it.
  // Presses on the row never get past the checks: listen() has prevented or stopped them.
~~~~

## assets/shoppable-gallery.js

~~~~text
/* shoppable-gallery: what a look grid needs on load. Without it every look is a plain link to its first product.
   The links become buttons of the look window (look-view.js, imported on the first press); a mouse over a look plays its
   video, marked with data-playing on [data-look] for the stylesheet.
   Ahead of a press, once the section is near (whenNear): the window's files, the window's video of the most exposed look
   that has one (a detached element that look-view.js takes over, takeMedia) and the product HTML of the most exposed
   look. A press, a mouse over a look, the window opening and its next and previous (warm) put a look's products first.
   Product HTML is asked for ahead one at a time and kept here, by URL (productHtml, keptHtml), until an add of the
   product is tried (dropProduct), the page is left or the element is removed. A cart change drops all of it and, with the
   section still near or its window open, asks again. Data saver leaves only look-view.js, video-player.js and what a
   press asks for; reduced motion leaves no video. */
~~~~

## assets/shoppable-gallery.js

~~~~text
/* Calls run() once: after "load" and the first scroll, when the element is one screen away or nearer. The signal takes
   every listener and the observer away. The same gate is in video-player.js and collection-tabs.js; here data saver is
   left to run(), which still loads two files with it. */
~~~~

## assets/site-header.js

~~~~text
/* site-header: data-stuck (sticky and scrolled past the sections above), data-hidden (hide_on_scroll only), --stf-sh-height.
   The first value of --stf-sh-height comes from an inline script in sections/site-header.liquid; this file keeps it up to date.
   The transparent look is pure CSS: the first section carries [data-transparent-header-ready] and the header has no data-stuck.
   All motion is CSS; this file only writes state. */
~~~~

## assets/slide-video.js

~~~~text
/* slide-video: plays the slide's muted video only while it is really seen: slide shown in the
   carousel track AND section in viewport AND tab visible AND carousel not [data-paused] AND no
   reduced motion. Otherwise pauses (poster stays). The toggle button (sibling in .slide__media)
   sets this.pref: 'pause' = held paused; 'play' = auto logic but ignoring reduced motion and carousel [data-paused]
   (manual play); null = auto. Button state: [data-paused] + aria-label "Play video" when held paused
   (pref 'pause', or reduced motion / carousel [data-paused] without manual play), else "Pause video". preload="none": the browser picks the <source>
   and fetches the mp4 on the first play(). Reads no layout. */
~~~~

## assets/sticky-buy.js

~~~~text
/* sticky-buy: state of the sticky buy bar of the product page; CSS owns its look and motion.
   data-visible on the host once the buy region of its [data-main-product] has scrolled wholly above the bottom edge of the
   sticky header. With several bars, only the one whose region was passed last (lowest in the page) carries it.
   The options button and "Notify me" lead back to the picker and to the request form. */
~~~~

## assets/video-player.js

~~~~text
/* video-player: <video-player data-mode="click|auto"> around a Shopify-hosted <video> and one
   button[data-video-toggle]. The server output works without this file (cover image, native
   controls); JS takes the controls away, shows the button, writes data-state (idle, loading,
   playing, paused), keeps the button name matched to it and writes the status live region.
   click: plays on a press, with the sound the <video> already has (its muted attribute, or what the
   customer set; this mode never writes it), and a press during a start that has not played yet
   cancels it; "video-player:play" (bubbles) pauses the other click players. auto: always muted,
   a loop that plays only while seen, until the customer pauses it.
   A file that cannot play leaves the button, which tries again; data-error is on the element
   while the error message is current, so CSS can show it.
   A click player also fetches the metadata ahead once it is near (whenNear); a failure of that
   fetch alone is silent, and the press loads the file again.
   Anything the customer did with the native controls before this file ran is kept.
   Loaded by a classic <script> or by import(). */
~~~~

## assets/video-player.js

~~~~text
/* Calls run() once: after "load" and the first scroll, when the element is one screen away or nearer. Never with
     data saver. The signal takes every listener and the observer away. The same gate is in collection-tabs.js and
     shoppable-gallery.js; only shoppable-gallery.js leaves data saver to run(). */
~~~~
