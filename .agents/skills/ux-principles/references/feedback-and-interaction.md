# Feedback, Interaction & Motion

Web and cross-platform UX rules for system states, micro-interactions, error recovery, confirmations, and motion safety.

| Issue | Severity | Scope | Do | Avoid |
|---|---|---|---|---|
| **Focus States** | High | All | Keep a visible focus indicator on every interactive control, including controls inside modals. | Removing focus outlines without a visible replacement. |
| **Loading Buttons** | High | All | Disable the submit/action button (or guard against repeat triggers) and show loading feedback during async actions. | Allowing accidental double-clicks and duplicate submissions while processing. |
| **Error Feedback** | High | All | Show clear, actionable error messages near the problem. | Failing silently with no feedback. |
| **Confirmation Dialogs** | High | All | Require explicit confirmation (or reversible undo) before destructive/irreversible actions. | Deleting or discarding user work without confirmation. |
| **Loading Indicators** | High | All | Match loading feedback to expected wait time; avoid flashing indicators for near-instant work; keep layout, focus, and accessible busy status stable. | Using one fixed threshold everywhere or leaving long waits unexplained. |
| **Loading States (Async)** | High | All | Show skeleton screens, progress, or spinners during async loads. | Leaving the UI frozen with no feedback. |
| **Hover vs Tap** | High | All | Trigger primary actions via click/tap so touch and keyboard users have full access. | Hiding critical actions or information behind hover-only interactions. |
| **Excessive Motion** | High | All | Animate 1–2 key elements per view at most to preserve orientation and comfort. | Animating everything that moves simultaneously. |
| **Reduced Motion** | High | All | Honor `prefers-reduced-motion` by minimizing or replacing non-essential movement. | Ignoring user motion-sensitivity preferences. |
| **Auto-Rotating Content Controls** | High | All | Provide previous, next, and play/pause controls; stop auto-rotation on focus, hover, or reduced motion. | Auto-advancing carousels/slides without user stop controls. |
| **Cancellable State Transitions** | High | Web | Cancel or replace prior in-flight animations on rapid input; set final semantic state directly and clean up properly. | Relying on `animationend`/`transitionend` for required state correctness. |
| **Hover States** | Medium | Web | Provide clear hover feedback (cursor + subtle state change) on pointer-clickable elements. | Interactive elements with zero hover response. |
| **Active States** | Medium | Web | Show immediate pressed/active feedback on click/tap. | Zero response on press. |
| **Disabled States** | Medium | Web | Clearly distinguish non-interactive controls (reduced emphasis, non-clickable cursor, proper disabled semantics). | Disabled controls that look identical to active ones. |
| **Success & Confirmation Feedback** | Medium | All | Confirm completed actions with a brief, clear confirmation message or visual state transition. | Silent completion that leaves users unsure whether an action succeeded. |
| **Empty States** | Medium | All | Guide users when no data exists yet with a clear explanation and primary next action. | Blank empty views or dead-end placeholders. |
| **Error Recovery** | Medium | All | Provide concrete next steps to recover from an error (retry, edit input, fallback route). | Dead-end error messages with no recovery path. |
| **Progress Indicators** | Medium | All | Show step indicators or progress bars for multi-step flows and longer tasks. | Multi-step flows with no visibility into remaining steps. |
| **Toast Notifications** | Medium | All | Use toasts only for non-critical transient info and auto-dismiss cleanly (3–5s), keeping critical errors persistent. | Using toasts for critical errors or leaving banners stuck indefinitely. |
| **Duration Timing** | Medium | All | Choose motion duration via shared tokens tuned to distance, complexity, platform, and context; verify responsiveness. | Hardcoding a single universal millisecond cutoff across all transitions. |
| **Continuous Animation** | Medium | All | Reserve infinite/looping animations strictly for active loading indicators. | Using perpetual decorative loops that distract from reading/tasks. |
| **Transform Performance** | Medium | Web | Animate `transform` and `opacity` rather than layout-triggering properties. | Animating `width`, `height`, `top`, or `left` causing jank. |
| **Easing Functions** | Low | All | Match easing to motion purpose (decelerate on enter, accelerate on exit, linear for steady progress). | Rejecting linear easing for constant-rate progress or rotation. |
