// Browser checks for Builder Popups, run by tests/e2e/run.sh through `playwright-cli run-code`.
// Needs the fixture pages from tests/e2e/fixtures.php. Returns [{name, pass, detail}].
async (page) => {
  const base = 'http://localhost:8080'; // run.sh replaces this with $POPUPS_E2E_BASE
  const isStatic = false; // run.sh sets true with POPUPS_E2E_STATIC=1 (Bifrost export: ?ver= stripped, rule R6)
  const urls = null; // run.sh fills {scenario: path} from POPUPS_E2E_URLS (Joomla); null = WordPress slugs
  const url = (slug) => base + (urls ? urls[slug] : `/popups-e2e-${slug}/`);
  const results = [];
  const check = (name, pass, detail = '') => results.push({ name, pass: !!pass, detail: String(detail) });

  const openDialogs = () =>
    page.evaluate(() => [...document.querySelectorAll('dialog[data-popups-dialog]')].filter((d) => d.open).map((d) => d.getAttribute('aria-label')));
  const waitOpen = (label, timeout = 4000) =>
    page.waitForFunction((l) => [...document.querySelectorAll('dialog[open]')].some((d) => d.getAttribute('aria-label') === l), label, { timeout }).then(() => true, () => false);
  const fresh = async (slug) => {
    await page.goto(url(slug));
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto(url(slug));
  };

  // --- delay: inert template, modal, focus, ESC, session cap -------------------------------
  let probe = false;
  page.on('request', (r) => { if (r.url().includes('e2e-lazy-probe')) probe = true; });
  await fresh('delay');
  probe = false;
  check('delay: closed at start', (await openDialogs()).length === 0);
  check('delay: content inert before open (no dialog in DOM)', await page.evaluate(() => !document.querySelector('dialog')));
  check('delay: opens after delay', await waitOpen('Newsletter offer'));
  check('delay: is modal', await page.evaluate(() => document.querySelector('dialog[open]').matches(':modal')));
  check('delay: nested builder content rendered', await page.evaluate(() => document.querySelector('dialog[open]').textContent.includes('E2E-DELAY-CONTENT')));
  await page.waitForTimeout(300);
  check('delay: image inside loads only after open', probe);
  check('delay: focus moved inside the dialog', await page.evaluate(() => document.querySelector('dialog[open]').contains(document.activeElement)));
  await page.keyboard.press('Escape');
  check('delay: Esc closes', (await openDialogs()).length === 0);
  await page.reload();
  await page.waitForTimeout(2000);
  check('delay: not shown again in the same session', (await openDialogs()).length === 0);

  // --- click: selector, #key link, data-popups-open, focus return, backdrop ------------------
  await fresh('click');
  await page.waitForTimeout(500);
  check('click: closed at start', (await openDialogs()).length === 0);
  await page.click('.open-offer');
  check('click: selector opens', await waitOpen('Click offer', 2000));
  await page.keyboard.press('Escape');
  check('click: focus returns to the opener', await page.evaluate(() => document.activeElement?.classList.contains('open-offer')));
  await page.click('.key-link');
  check('click: #key link opens', await waitOpen('Click offer', 2000));
  check('click: #key link does not change the URL', !page.url().includes('#'));
  await page.click('dialog[open] [data-popups-close]');
  check('click: close button closes', (await openDialogs()).length === 0);
  check('click: focus returns to the #key link', await page.evaluate(() => document.activeElement?.classList.contains('key-link')));
  await page.click('.data-open');
  check('click: data-popups-open opens', await waitOpen('Click offer', 2000));
  await page.mouse.click(5, 5);
  check('click: backdrop click closes', (await openDialogs()).length === 0);

  // --- bar: non-modal, page stays usable -----------------------------------------------------
  await fresh('bar');
  check('bar: opens on load', await waitOpen('Cookie-free notice', 2000));
  check('bar: not modal', await page.evaluate(() => !document.querySelector('dialog[open]').matches(':modal')));
  check('bar: does not steal focus', await page.evaluate(() => !document.querySelector('dialog[open]').contains(document.activeElement)));
  await page.click('.page-button');
  check('bar: page behind stays clickable', await page.evaluate(() => document.activeElement?.classList.contains('page-button')));
  check('bar: still open after page click', (await openDialogs()).length === 1);

  // --- convert: stops an "always" popup for good ---------------------------------------------
  await fresh('convert');
  check('convert: opens on load', await waitOpen('Convert offer', 2000));
  await page.click('dialog[open] .convert');
  check('convert: convert button closes', (await openDialogs()).length === 0);
  await page.reload();
  await page.waitForTimeout(1500);
  check('convert: not shown again after conversion', (await openDialogs()).length === 0);

  // --- queue + nesting ---------------------------------------------------------------------------
  await fresh('queue');
  check('queue: first opens', await waitOpen('First', 2000));
  check('queue: only one modal at a time', (await openDialogs()).length === 1);
  check('queue: nested popup never rendered', await page.evaluate(() => !document.documentElement.innerHTML.includes('E2E-NESTED')));
  await page.keyboard.press('Escape');
  check('queue: second opens after first closes', await waitOpen('Second', 2000));

  // --- none: zero cost ---------------------------------------------------------------------------
  await page.goto(url('none'));
  const assets = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /\/popups\.(js|css)/.test(n)));
  check('none: no popup assets on pages without popups', assets.length === 0, assets.join(', '));

  // --- assets are versioned by content hash, not by the YOOtheme version -----------------------
  await page.goto(url('delay'));
  const src = await page.evaluate(() => document.querySelector('script[src*="/popups.js"]')?.src ?? '');
  if (isStatic) {
    check('assets: static export serves the runtime without a query string (exporter R6)', /\/popups\.js$/.test(src), src);
  } else {
    // WordPress: ?ver=<hash>; Joomla's WebAssetManager: ?<hash>.
    check('assets: cache-busting version is a content hash', /\?(ver=)?[0-9a-f]{8}\b/.test(src), src);
  }

  // --- M3: exit intent, visible, idle, page event, slide-in, fullscreen -------------------------
  await fresh('exit');
  await page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientY: -1, relatedTarget: null })));
  await page.waitForTimeout(300);
  check('exit: ignored in the first seconds on the page', (await openDialogs()).length === 0);
  await page.waitForTimeout(2000);
  await page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientX: 300, clientY: 400, relatedTarget: null })));
  await page.waitForTimeout(300);
  check('exit: leaving through a side does not count', (await openDialogs()).length === 0);
  await page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientY: -1, relatedTarget: null })));
  check('exit: pointer leaving through the top opens', await waitOpen('Exit offer', 2000));

  await fresh('visible');
  await page.waitForTimeout(800);
  check('visible: closed while the element is off screen', (await openDialogs()).length === 0);
  await page.evaluate(() => document.getElementById('offer-anchor').scrollIntoView());
  check('visible: opens when the element is visible', await waitOpen('Visible offer', 2000));

  await fresh('idle');
  await page.waitForTimeout(1000);
  await page.mouse.move(200, 200);
  await page.waitForTimeout(1300);
  check('idle: activity resets the timer', (await openDialogs()).length === 0);
  check('idle: opens after inactivity', await waitOpen('Idle offer', 3000));

  await fresh('event');
  await page.evaluate(() => document.querySelector('.other-form').dispatchEvent(new CustomEvent('wpcf7mailsent', { bubbles: true })));
  await page.waitForTimeout(300);
  check('event: events from non-matching elements are ignored', (await openDialogs()).length === 0);
  await page.evaluate(() => document.querySelector('.wpcf7-form').dispatchEvent(new CustomEvent('wpcf7mailsent', { bubbles: true })));
  check('event: Contact Form 7 "mail sent" event opens', await waitOpen('Thanks', 2000));

  await fresh('bfforms');
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('bfforms:sent', { bubbles: true, detail: { key: 'x' } })));
  await page.waitForTimeout(300);
  check('event: Form Bridge event outside a bridged form is ignored', (await openDialogs()).length === 0);
  // Same dispatch as bfforms.js emit(): bubbles from the <form>, detail.key only.
  await page.evaluate(() => {
    const form = document.querySelector('form[data-bfforms-key]');
    form.dispatchEvent(new CustomEvent('bfforms:sent', { bubbles: true, detail: { key: form.dataset.bfformsKey } }));
  });
  check('event: Form Bridge "bfforms:sent" opens', await waitOpen('Form thanks', 2000));

  await fresh('scroll');
  await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.3));
  await page.waitForTimeout(500);
  check('scroll: closed before the scroll depth', (await openDialogs()).length === 0);
  await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.6));
  check('scroll: opens past 50 % of the page', await waitOpen('Scroll offer', 2000));

  await fresh('layouts');
  check('slide-in: opens on load', await waitOpen('Slide offer', 2000));
  const slide = await page.evaluate(async () => {
    const d = document.querySelector('dialog[open]');
    await Promise.all(d.getAnimations().map((a) => a.finished)); // measure the resting position
    const r = d.getBoundingClientRect();
    return { modal: d.matches(':modal'), rightGap: innerWidth - r.right, bottomGap: innerHeight - r.bottom, focusInside: d.contains(document.activeElement) };
  });
  check('slide-in: non-modal card in the bottom-right corner', !slide.modal && slide.rightGap > 0 && slide.rightGap < 60 && slide.bottomGap > 0 && slide.bottomGap < 60, JSON.stringify(slide));
  check('slide-in: does not steal focus', !slide.focusInside);
  await page.click('.open-full');
  check('fullscreen: opens on click', await waitOpen('Full offer', 2000));
  const full = await page.evaluate(() => {
    const d = [...document.querySelectorAll('dialog[open]')].find((x) => x.getAttribute('aria-label') === 'Full offer');
    const r = d.getBoundingClientRect();
    return { modal: d.matches(':modal'), w: Math.round(r.width), h: Math.round(r.height), vw: document.documentElement.clientWidth, vh: innerHeight };
  });
  check('fullscreen: modal covering the viewport', full.modal && full.w >= full.vw - 1 && full.h >= full.vh - 1, JSON.stringify(full));
  await page.keyboard.press('Escape');

  // --- site-wide popups (M2): URL rules on the server, device and schedule in the browser ---------
  const templates = () => page.evaluate(() => [...document.querySelectorAll('template[data-popups]')].map((t) => t.dataset.popups).sort());
  await fresh('site-a');
  check('site: popups from the Site-wide page render on matching URLs', JSON.stringify(await templates()) === JSON.stringify(['popups-site-a', 'popups-site-hidden']), (await templates()).join(','));
  check('site: other elements of the Site-wide page are ignored', await page.evaluate(() => !document.body.textContent.includes('Ignored: not a popup')));
  check('site: popup opens on load', await waitOpen('Site promo', 3000));
  await fresh('site-b');
  check('site: URL hide rule, end date in the past → not rendered', JSON.stringify(await templates()) === JSON.stringify(['popups-site-future', 'popups-site-mobile']), (await templates()).join(','));
  await page.waitForTimeout(1500);
  check('site: mobile-only and future popups stay closed on desktop', (await openDialogs()).length === 0, (await openDialogs()).join(','));
  await page.setViewportSize({ width: 400, height: 800 });
  await page.reload();
  check('site: mobile-only popup opens on a mobile viewport', await waitOpen('Site mobile only', 3000));
  check('site: future popup still closed', !(await openDialogs()).includes('Site future'));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url('delay'));
  check('site: no site-wide popup on non-matching pages', (await templates()).every((k) => !k.startsWith('popups-site')), (await templates()).join(','));

  // --- consent banner: an automatic modal waits for the visitor's choice -----------------------
  // Fake banner with the same contract as YOOtheme's consent.js (consent.element +
  // "yootheme:consent.change"). Last scenario: the init script stays for the rest of the session.
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const banner = document.createElement('div');
      banner.id = 'fake-consent-banner';
      banner.textContent = 'We use cookies';
      document.body.append(banner);
      window.yootheme = Object.assign(window.yootheme || {}, { consent: { hasConsent: () => true, element: banner } });
    });
  });
  await fresh('delay');
  await page.waitForTimeout(2500);
  check('consent: modal waits while the banner is visible', (await openDialogs()).length === 0);
  await page.evaluate(() => {
    document.getElementById('fake-consent-banner').remove();
    document.dispatchEvent(new CustomEvent('yootheme:consent.change', { detail: {} }));
  });
  check('consent: modal opens after the banner is gone', await waitOpen('Newsletter offer', 2000));

  return results;
}
