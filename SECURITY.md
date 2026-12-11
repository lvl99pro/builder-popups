# Security policy

Please report vulnerabilities **privately**, never in a public issue.

- Use the repository's private vulnerability reporting ("Security" tab → "Report a
  vulnerability") once the repository is published.
- Include the affected version, the CMS (WordPress / Joomla) and YOOtheme Pro version, and steps
  to reproduce.

You will get an acknowledgement within 7 days. Fixes are released as patch versions and credited
unless you ask otherwise.

## Scope notes

- The plugin sets no cookies and makes no external requests. Frequency caps use Web Storage, and
  only persistent storage when YOOtheme's consent manager allows the "functional" category.
- Popup settings are rendered as JSON escaped against `</script>` break-out (`JSON_HEX_*`).
