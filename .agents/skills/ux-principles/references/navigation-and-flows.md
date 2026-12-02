# Navigation, Flows, Search & AI Interaction

Web and cross-platform UX rules for orientation, wayfinding, onboarding, search, and AI-assisted flows.

| Issue | Severity | Scope | Do | Avoid |
|---|---|---|---|---|
| **Smooth Scroll** | High | Web | Use `scroll-behavior: smooth` on `html` for anchor jumps (respecting `prefers-reduced-motion`). | Abrupt jumps without orientation when navigating within a page. |
| **Sticky Navigation** | Medium | Web | Add top offset/padding equal to fixed nav height so content is never obscured. | Letting sticky nav overlap the top of page sections. |
| **Active State** | Medium | All | Visually indicate the current page/section in navigation (color + shape/underline, plus `aria-current`). | Giving no visual indication of current location. |
| **Deep Linking** | Medium | All | Reflect active views, filters, tabs, and state in the URL for sharing, refresh, and back-button support. | Keeping dynamic views/states trapped behind static URLs. |
| **Breadcrumbs** | Low | Web | Provide breadcrumbs for hierarchies with 3+ levels of depth. | Cluttering flat single-level sites with breadcrumbs. |
| **User Freedom (Onboarding)** | Medium | All | Provide clear Skip and Back controls on onboarding tours and walkthroughs. | Trapping users in linear, unskippable tutorials. |
| **Autocomplete (Search)** | Medium | Web | Show relevant predictions/suggestions as the user types in search fields. | Requiring full exact typing and Enter before any guidance appears. |
| **No Results (Search)** | Medium | Web | Show a helpful empty-search state with recovery suggestions, related items, or query reset. | Showing a blank screen or dead-end `"0 results"` message. |
| **AI Disclaimer** | High | All | Clearly label AI-generated content and capabilities so users understand what is automated. | Presenting AI output as human-authored or infallible. |
| **AI Streaming** | Medium | All | Stream long text responses progressively instead of blocking until complete. | Showing a blank spinner for 10+ seconds before any text appears. |
| **AI Feedback Loop** | Low | All | Offer lightweight recovery/steering controls (e.g., thumbs up/down, retry/regenerate, edit). | Leaving users with static, uncorrectable AI output. |
