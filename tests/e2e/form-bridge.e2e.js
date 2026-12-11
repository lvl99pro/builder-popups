// Form Bridge end to end, run by `tests/e2e/run.sh form-bridge`: a real bridged form (Contact
// Form 7 behind it, Forms plugin's bfforms.js in front) sends, and the popup whose page-event
// trigger listens for `bfforms:sent` opens. Needs the optional fixture page from fixtures.php.
// Mail: the Forms e2e mail sink must be installed (wp_mail is written to a file, never sent).
async (page) => {
  const base = 'http://localhost:8080'; // run.sh replaces this with $POPUPS_E2E_BASE
  const results = [];
  const check = (name, pass, detail = '') => results.push({ name, pass: !!pass, detail: String(detail) });
  const openLabels = () =>
    page.evaluate(() => [...document.querySelectorAll('dialog[data-popups-dialog]')].filter((d) => d.open).map((d) => d.getAttribute('aria-label')));

  const response = await page.goto(`${base}/popups-e2e-form-bridge/`);
  check('form-bridge: fixture page exists', response && response.ok(), response && response.status());
  check('form-bridge: popup closed at start', (await openLabels()).length === 0);

  const form = page.locator('form[data-bfforms-key]');
  await form.locator('[name="f[your-name]"]').fill('Popups e2e');
  await form.locator('[name="f[your-email]"]').fill('popups-e2e@example.test');
  await form.locator('[name="f[topic]"]').selectOption('Support');
  await form.locator('[name="f[your-message]"]').fill('Builder Popups end-to-end check.');
  await form.locator('[name="f[consent]"]').check();

  // The Forms plugin rejects forms sent less than 3 s after render (too_fast).
  await page.waitForTimeout(3500);
  const submitted = page.waitForResponse((r) => r.url().includes('bfforms/submit'), { timeout: 15000 }).catch(() => null);
  const sent = page.evaluate(() => new Promise((resolve) => {
    document.addEventListener('bfforms:sent', (e) => resolve(e.detail), { once: true });
    setTimeout(() => resolve(null), 15000);
  }));
  await form.locator('button[type="submit"]').click();

  const res = await submitted;
  check('form-bridge: submit accepted by the server', res && res.status() === 200, res && res.status());
  const detail = await sent;
  check('form-bridge: bfforms:sent fired with only the form key', detail && Object.keys(detail).join() === 'key', JSON.stringify(detail));
  const opened = await page.waitForFunction(
    () => [...document.querySelectorAll('dialog[open]')].some((d) => d.getAttribute('aria-label') === 'Form sent'),
    null, { timeout: 4000 },
  ).then(() => true, () => false);
  check('form-bridge: popup opens after a real send', opened);
  check('form-bridge: popup shows its builder content', await page.evaluate(() => document.querySelector('dialog[open]')?.textContent.includes('E2E-FORM-SENT')));
  check('form-bridge: success message shown by the form', await form.evaluate((f) => f.textContent.includes('Thank you')));

  return results;
}
