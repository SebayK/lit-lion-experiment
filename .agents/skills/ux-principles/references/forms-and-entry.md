# Forms & Data Entry

Web and cross-platform UX rules for forms, validation, authentication, and data entry. For general keyboard and screen-reader rules, see [`accessibility.md`](accessibility.md).

| Issue | Severity | Scope | Do | Avoid |
|---|---|---|---|---|
| **Accessible Authentication (Minimum)** | Critical | All | Allow password managers and paste; offer passkeys, OAuth, or another non-cognitive method (WCAG 2.2 AA). | Blocking paste or requiring manual OTP transcription with no alternative. |
| **Input / Form Labels** | High | All | Always show a visible label above or beside every input and associate it programmatically via `<label for>` or wrapping `<label>`. | Placeholder-only inputs with no visible or programmatic label. |
| **Error Placement** | High | All | Show a specific inline error below each invalid field and reference it with `aria-describedby`. | Showing only a top-level banner without identifying each invalid field. |
| **Error Messages** | High | All | Announce errors to assistive technology with `aria-live` or `role="alert"`. | Visual-only error indication (e.g., red border alone). |
| **Focusable Error Summary** | High | Web | Place an error summary at the top of the form; move focus to its heading/container after failed submit; link each item to its invalid field; retain inline errors. | Replacing inline errors with a visual-only summary or moving focus on every blur. |
| **Submit Feedback** | High | All | Confirm submission status clearly: show loading, then explicit success or error state. | Leaving the user with no feedback after submit. |
| **Inline Validation** | Medium | All | Validate on blur for most fields (or as the user types where immediate format feedback helps). | Validating everything only on final submit. |
| **Input Types** | Medium | All | Use semantic input types (`email`, `tel`, `number`, `url`, etc.) for appropriate mobile keyboards and browser hints. | Using plain `text` inputs for every field. |
| **Autofill Support** | Medium | Web | Set standard `autocomplete` attributes so browsers fill personal/payment fields accurately. | Blocking or ignoring browser autofill. |
| **Required Indicators** | Medium | All | Mark required fields clearly with an asterisk or `(required)` text (and explain the convention). | Leaving required vs. optional fields unmarked. |
| **Password Visibility** | Medium | All | Provide a clear toggle to show/hide password while typing. | Hiding typed passwords with no visibility toggle. |
| **Input Affordance** | Medium | All | Style inputs so they look unmistakably interactive and editable. | Inputs that look like plain static text. |
| **Redundant Entry** | Medium | All | Auto-populate prior values or let users select previously entered information within a process (WCAG 2.2 A). | Asking users to retype the same address or account data unnecessarily. |
| **Bulk Actions** | Low | Web | Support multi-select and bulk actions in repetitive tables/lists. | Forcing single-row actions one by one for repetitive tasks. |
