# Layout, Content, Responsiveness & Perceived Speed

Web and cross-platform UX rules for layout stability, content legibility, truncation/overflow, responsive adaptation, and perceived performance.

## Layout & Stacking

| Issue | Severity | Scope | Do | Avoid |
|---|---|---|---|---|
| **Content Jumping** | High | Web | Reserve space or keep async states (images, badges, validation messages, skeletons) inside stable content-driven containers. | Inserting dynamic text or media in ways that shift nearby controls under the user's pointer. |
| **Z-Index Management** | High | Web | Define a clear z-index layer scale (e.g., `10 / 20 / 30 / 50`) for overlays, dropdowns, modals, and toasts. | Arbitrary magic z-index values that collide or hide dialogs. |
| **Long Token Wrapping** | High | Web | Allow flex/grid text children to shrink (`min-width: 0`) and wrap long URLs/IDs (`overflow-wrap: anywhere`) so they never force horizontal overflow. | Breaking normal prose mid-word with blanket `word-break: break-all`. |
| **Chip Collection Reflow** | High | Web | Wrap filter chips/tags across lines or provide an operable `+N` disclosure for overflow values when space or text size changes. | Forcing all chips into a single clipped row or hiding overflow values silently. |
| **Overflow Hidden** | Medium | Web | Verify all text and interactive controls fit across text sizes and languages before clipping. | Blindly applying `overflow: hidden` and cutting off content. |
| **Fixed Positioning** | Medium | Web | Account for viewport edges, sticky bars, and overlapping fixed elements. | Stacking multiple fixed bars/widgets that collide or trap content. |
| **Stacking Context** | Medium | Web | Keep overlay/popover layering consistent with CSS stacking contexts. | Assuming global z-index works across isolated stacking contexts. |
| **Viewport Units** | Medium | Web | Use `dvh` or account for mobile browser address bars in full-height views. | Relying on `100vh` for full-screen mobile layouts. |
| **Container Width / Line Length** | Medium | Web | Constrain long-form prose containers to `65–75ch` per line for comfortable scanning. | Stretching paragraphs across ultra-wide viewports. |

## Responsive Behavior

| Issue | Severity | Scope | Do | Avoid |
|---|---|---|---|---|
| **Touch Friendly** | High | Web | Enlarge tap targets and spacing on touch viewports so controls stay easy to hit. | Keeping tiny desktop-sized hit areas on mobile. |
| **Readable Font Size** | High | All | Keep body text at least `16px` on mobile viewports. | Tiny body text requiring pinch-to-zoom. |
| **Viewport Meta** | High | Web | Configure `width=device-width, initial-scale=1` (without disabling user zoom). | Missing viewport meta or disabling `user-scalable`. |
| **Horizontal Scroll** | High | Web | Fit page layouts cleanly inside viewport width across breakpoints. | Accidental horizontal page overflow on narrow screens. |
| **Mobile First** | Medium | Web | Design core task flows for narrow screens first, then expand gracefully for larger viewports. | Desktop-only layouts shoehorned onto mobile as an afterthought. |
| **Breakpoint Testing** | Medium | Web | Verify key flows across small mobile (`320`/`375`), large mobile (`414`), tablet (`768`), and desktop (`1024`/`1440`). | Designing/checking only on one desktop monitor size. |
| **Image Scaling** | Medium | Web | Constrain media with `max-width: 100%` and responsive aspect ratios. | Fixed-width media overflowing mobile containers. |
| **Table Handling** | Medium | Web | Plan narrow-screen behavior for wide tables (scoped horizontal scroll container, column priority, or responsive cards). | Wide tables breaking page layout on mobile. |

## Content & Typography (Legibility)

| Issue | Severity | Scope | Do | Avoid |
|---|---|---|---|---|
| **Essential Text Truncation** | Critical | All | Keep headings, action labels, errors, safety text, and distinguishing names fully accessible (wrap, stack, resize, or offer a visible full-detail path). | Clamping essential meaning solely to keep cards equal height. |
| **Compact Label Semantics** | High | Web | Distinguish static state badges from interactive filter/action chips in both design and semantics. | Making every pill clickable or encoding status with color alone. |
| **Compact Label Overflow** | High | Web | Keep short pill/chip labels on one line when practical; bound only unpredictable values and expose full truncated text to keyboard, pointer, and touch users. | Wrapping a single chip label awkwardly or using hover-only tooltips for truncated text. |
| **Line Height** | Medium | All | Use comfortable `1.5–1.75` line height for body copy. | Cramped or overly loose vertical text spacing. |
| **Font Size Scale** | Medium | All | Use a consistent modular type scale to establish clear scannable hierarchy. | Arbitrary, inconsistent font sizes across screens. |
| **Font Loading (Layout)** | Medium | All | Match fallback font metrics / reserve space so font swap does not jump layout. | Sudden text reflow/shift when web fonts finish loading. |
| **Heading Clarity** | Medium | All | Make headings clearly distinct in size and weight from body text. | Headings that blend into body paragraphs. |
| **Heading Line Balance** | Medium | Web | Use balanced wrapping on short multi-line headings as a progressive enhancement; test natural fallback across locales/widths. | Hardcoding `<br>` or non-breaking spaces to force exact line breaks. |
| **Truncation (General)** | Medium | All | Truncate non-essential secondary previews cleanly with ellipsis and an obvious expand/view-more path. | Uncontrolled overflow or silent data loss. |
| **Date Formatting** | Low | All | Format dates consistently for the user's locale (or clear relative dates with exact tooltip/detail where needed). | Ambiguous numeric dates (`03/04/2026`). |
| **Number Formatting** | Low | All | Format large numbers with separators, units, or clear abbreviations. | Raw unformatted digit strings (`1249583`). |
| **Placeholder Content** | Low | All | Stress-test mockups with realistic data lengths, edge cases, and empty/long strings. | Designing only around idealized "Lorem ipsum" lengths. |

## Perceived Speed & Media Restraint

| Issue | Severity | Scope | Do | Avoid |
|---|---|---|---|---|
| **Image Optimization** | High | All | Serve appropriately sized, compressed images (e.g., WebP/AVIF) with explicit dimensions. | Heavy unoptimized images blocking rendering and shifting layout. |
| **Lazy Loading** | Medium | All | Lazy-load below-the-fold images and secondary panels. | Blocking initial interaction on off-screen assets. |
| **Code Splitting** | Medium | All | Split heavy routes, dialogs, and optional steps so initial interaction stays fast. | Shipping one monolithic initial bundle. |
| **Caching** | Medium | All | Cache static/repeat assets appropriately so returning flows feel instant. | Re-downloading unchanged assets every navigation. |
| **Font Loading (Network)** | Medium | All | Use `font-display: swap` or `optional` so readable text appears immediately. | Invisible text (FOIT) while fonts download. |
| **Third Party Scripts** | Medium | All | Load non-critical third-party scripts asynchronously/deferred. | Synchronous external scripts blocking UI responsiveness. |
| **Bundle Size** | Medium | All | Keep client JS lean to preserve fast input responsiveness. | Unbounded client dependencies slowing interaction. |
| **Render Blocking** | Medium | All | Inline/prioritize critical styles and defer non-critical work. | Large render-blocking CSS/JS delaying first useful paint. |
| **Auto-Play Video** | Medium | Web | Prefer click-to-play; provide pause and captions, stop off-screen, and honor reduced motion. | Auto-playing looping media without pause or captions. |
| **Asset Weight** | Medium | Web | Compress and lazy-load heavy media or 3D assets. | Multi-megabyte assets blocking mobile users. |
