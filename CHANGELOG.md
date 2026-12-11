# Changelog

All notable changes to this project are documented here. Versions follow [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-11

First release, for WordPress and Joomla.

### Added

- **Popup element** for the YOOtheme Pro builder: the popup's content is a nested builder layout,
  shown in a native `<dialog>` with accessible defaults (focus handling, Escape, close button).
- **Layouts:** modal (small, default, large, expand), fullscreen, bar at the top or bottom, and
  slide-in at the bottom right or left. Bars and slide-ins are non-modal and keep focus on the page.
- **Triggers:** on load, after a delay (counted while the tab is visible), scroll depth, click on a
  selector, `#key` links and `[data-popups-open]`, exit intent (also on touch), an element becoming
  visible, inactivity, and a page event (e.g. `wpcf7mailsent`, Form Bridge `bfforms:sent`).
- **Frequency:** every view, once per session, every N days, or never again after a conversion
  (`[data-popups-convert]`).
- **Rules:** show or hide on URL patterns, Joomla menu items (picked from a list), devices, start
  and end dates (read in the site timezone), audience (everyone, guests, logged-in users, optionally
  limited to WordPress roles or Joomla groups) and visitor country (Cloudflare `/cdn-cgi/trace` or an
  edge-injected `<meta name="popups-country">`). URL, menu, audience and end-date rules are decided
  on the server and stay correct behind a page cache.
- **Site-wide popups:** WordPress: Appearance → Site-wide popups; Joomla: plugin options → *Manage
  site-wide popups*. Both open the builder on a private page or article whose popups render on
  every page.
- **Consent:** storage follows YOOtheme's consent categories; automatic popups wait for the consent
  banner.
- **Analytics (opt-in per popup):** open, close and convert events sent to the site's own GTM/gtag,
  Matomo, Plausible or Umami, only after "statistics" consent when the banner is on.
- **Customizer:** an inline card per popup and a Preview button that opens the real dialog.
- Events `popups:open`, `popups:close` and `popups:convert` on `document`.
- Assets load only on pages that render a popup, versioned by content hash.

### Known limitations

- Uninstalling does not remove the site-wide popups page (WordPress) or article (Joomla).
- UI strings ("Close", "Preview") are not translated yet.
- Not tested: Form Bridge on Joomla, Joomla static export, cache plugins that rewrite HTML or
  delay JavaScript (WP Rocket, LiteSpeed, W3TC minify).

Tested with YOOtheme Pro 5.0.56 on WordPress 7.1 and Joomla 6.2, PHP 8.4.

[0.1.0]: https://github.com/lvl99pro/builder-popups-for-yootheme-pro/releases/tag/v0.1.0
