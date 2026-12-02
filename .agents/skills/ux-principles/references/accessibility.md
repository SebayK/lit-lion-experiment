# Web Accessibility (WCAG 2.2)

UX accessibility criteria for web interfaces. Form-specific label/error rules (`Input / Form Labels`, `Error Messages`, `Focusable Error Summary`, `Accessible Authentication`) live in [`forms-and-entry.md`](forms-and-entry.md).

| Issue | Severity | Scope | Do | Avoid |
|---|---|---|---|---|
| **Text Reflow and Spacing** | Critical | Web | Use fluid sizing, content-driven container heights, and unitless line heights so text stays readable at narrow widths, zoom, and custom user text spacing. | Clipping text inside fixed-width or fixed-height boxes. |
| **Compact Control Semantics** | Critical | Web | Build interactive chips/pills as native `<button>` controls with accessible name, visible focus, keyboard operation, and matching pressed/selected state. | Clickable `<div>`s or revealing the only action on hover. |
| **Color Contrast** | High | All | Maintain at least `4.5:1` contrast for normal body text (`3:1` for large text and meaningful non-text UI). | Low-contrast gray-on-gray text or subtle borders carrying meaning. |
| **Color Only** | High | All | Pair color with text, icons, patterns, or shape to communicate status, errors, or states. | Encoding error/success/status with red/green color alone. |
| **Alt Text** | High | All | Provide concise, descriptive `alt` text for meaningful images (and empty `alt=""` / `aria-hidden` for purely decorative ones). | Missing `alt` attributes on informative images or describing decorative icons. |
| **ARIA Labels** | High | All | Give every icon-only button or unlabeled control a descriptive accessible name (`aria-label` / visually hidden text). | Icon-only buttons with no accessible name. |
| **Keyboard Navigation** | High | Web | Keep tab order aligned with visual reading order; ensure every action works cleanly without a pointer and has visible focus. | Keyboard traps, unreachable controls, or illogical tab order. |
| **Motion Sensitivity** | High | All | Honor `prefers-reduced-motion` and present final readable state without parallax or scroll-jacking. | Forcing parallax or scroll-jacking effects. |
| **Focus Not Obscured (Minimum)** | High | Web | Ensure keyboard focus remains at least partially visible (WCAG 2.2 AA): offset sticky bars via `scroll-padding` and dismiss/move persistent overlays. | Letting sticky headers, footers, cookie banners, or chat widgets cover focused elements completely. |
| **Dragging Movements** | High | All | Provide a single-pointer + keyboard alternative (buttons, menus, tap-to-move) for any drag/reorder/resize interaction (WCAG 2.2 AA). | Making drag-and-drop the only way to reorder, resize, or select. |
| **Target Size (Minimum)** | High | Web | Use at least `24x24` CSS px pointer targets (or verify spacing/inline/user-agent/essential WCAG 2.2 AA exceptions). | Treating native `44pt`/`48dp` guidance as the web conformance definition or packing tiny targets too close together. |
| **Contextual Live Badge Updates** | High | Web | Announce async badge/count updates as one meaningful atomic status message (e.g., `"3 items in cart"`) without moving focus. | Announcing a bare number or turning every badge into a competing `aria-live` region. |
| **Heading Hierarchy** | Medium | Web | Use sequential `h1`–`h6` levels that reflect document outline for screen-reader navigation. | Skipping heading levels or picking heading tags solely for font size. |
| **Screen Reader Semantics** | Medium | All | Use semantic HTML landmarks and native controls first; apply ARIA only where native semantics fall short. | Div soup with no semantic structure or roles. |
| **Skip Links** | Medium | Web | Provide a `"Skip to main content"` link at the top of nav-heavy pages for keyboard users. | Forcing keyboard users to tab through full navigation on every page load. |
| **Consistent Help** | Medium | All | Keep contact, self-help, and support mechanisms in consistent relative locations across pages (WCAG 2.2 A). | Moving help controls to different places on different screens. |
| **Focus Not Obscured (Enhanced)** | Medium | Web | Keep the entire focused component unobscured by author content (WCAG 2.2 AAA — distinguish clearly from baseline AA). | Presenting AAA enhanced visibility as an AA requirement. |
| **Focus Appearance** | Medium | Web | Use a focus indicator at least as large as a `2 CSS px` perimeter with `3:1` state contrast (WCAG 2.2 AAA — distinguish clearly from baseline AA). | Presenting AAA focus appearance as an AA requirement or using thin low-contrast outlines. |
