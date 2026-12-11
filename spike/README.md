# Popup element — spike (2026-12-11)

Throwaway WordPress plugin that proves a third-party YOOtheme Pro builder element can be a
**popup whose body is a full nested builder layout**, rendered as a native `<dialog>`.

Tested on the local sandbox (`page-builder/sandbox`, YOOtheme Pro 5.0.58, WordPress, :8080).
Fixtures: `tests/fixtures.php` (pages `ytp-spike-delay` and `ytp-spike-click`).

## How it works

- `elements/popup/element.php` — type `popup`, flags `element + container + fragment`, field
  `content` of type `builder-fragment` (same mechanism as the native Sublayout element).
- `templates/template.php` — in the customizer renders an inline card preview; on the
  frontend prints `<dialog aria-label data-ytp-config>` with a close button and the nested layout.
- `assets/popup.js` — triggers (load / delay / scroll / click selector), frequency
  (always / session / N days), storage only if `yootheme.consent.hasConsent('functional')`,
  `showModal()`, ESC/backdrop/close, focus returned to the opener.

## Results — all PASS

| Area | Check |
|---|---|
| Frontend | closed at start; opens after delay; modal (`showModal`); accessible name |
| Frontend | nested headline + button rendered inside the dialog; focus moves inside |
| Frontend | ESC closes; not shown again in the same session (frequency) |
| Frontend | click trigger: closed at start, opens on `.open-offer`, focus returns to opener |
| Builder UI | element listed in the element picker and in the layout tree |
| Builder UI | opening it shows the **nested builder** with Add Element / Library |
| Builder UI | Content / Settings / Advanced tabs work; irrelevant fields disabled |
| Builder UI | adding a Text inside updates the live preview inline |
| Persistence | Save Layout keeps the tree: `popup > row > column > headline, button, text` |
| Persistence | saved Text is rendered inside the frontend `<dialog>` |

## Findings for the MVP

1. **Popup can be nested in a popup** — the picker inside the popup lists Popup itself. Must
   be blocked (or rendered as a no-op) in the MVP.
2. **Assets inlined once per page** — fine for the spike; the MVP must enqueue real files.
3. **Consent API is internal/undocumented** (`window.yootheme.consent`) — wrap it behind a
   feature check and fall back to "no persistent storage".
4. **Editor UX** — the popup is edited inline in the page flow; a "preview open" toggle in the
   customizer would help authors see the real modal.
5. Not tested: Joomla, multiple popups per page, page-level/global popups (outside a page
   layout), caching plugins, `Bar` layout visuals.
