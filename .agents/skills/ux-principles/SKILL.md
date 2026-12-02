---
name: ux-principles
description: "User experience (UX) review criteria for web mockups, flows, forms, navigation, and accessibility. Use when evaluating user-facing designs or when grilling, wayfinder, or triage touches UX."
---

# UX Principles (Web)

Evaluate user-facing decisions from the user's perspective, independent of visual styling or tech stack. Surface missing UX decisions during planning and ground `➡️` recommendations in concrete user-experience criteria.

## When grilling or reviewing a mockup/flow

Probe every active branch across these five UX lenses so every interaction state is settled explicitly:

1. **Flows, navigation & discoverability** — orientation, deep-linkable URLs, back/skip paths, search/empty-query recovery, AI disclaimers/streaming → [`navigation-and-flows.md`](references/navigation-and-flows.md)
2. **Forms & data entry** — visible labels, inline + summary errors, validation timing, autofill, redundant entry, accessible auth, bulk actions → [`forms-and-entry.md`](references/forms-and-entry.md)
3. **Feedback, states & error recovery** — loading/skeletons, double-submit prevention, empty states, clear recovery paths, destructive confirmations, reduced motion → [`feedback-and-interaction.md`](references/feedback-and-interaction.md)
4. **Accessibility (WCAG 2.2)** — full keyboard navigation, unobscured visible focus, semantic controls, screen-reader announcements, non-color indicators, 24 CSS px target size, drag alternatives → [`accessibility.md`](references/accessibility.md)
5. **Layout, content & responsiveness** — mobile-first reflow, stable layout containers, readable text measure, full essential-text access, long-token/chip wrapping → [`layout-content-and-responsive.md`](references/layout-content-and-responsive.md)

## How to apply

- Load only the reference file(s) matching the branches in front of you.
- Prioritize **Critical** and **High** severity criteria when weighing trade-offs; keep **AAA** criteria (`Focus Not Obscured (Enhanced)`, `Focus Appearance`) distinct from baseline **AA** requirements.
- Turn uncovered user states (empty, loading, validation failure, async error, keyboard-only, narrow mobile) into explicit decision questions for every screen and flow.

**Done when:** every active UX branch has been checked against its matching reference file(s) and all uncovered user states are raised as explicit questions or settled decisions.
