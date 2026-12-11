// Spike runtime: triggers, frequency and accessible open/close for [data-ytp-popup] dialogs.
// Frequency flags use web storage only when YOOtheme's consent manager allows functional
// storage (or when no consent manager is configured).

const storageAllowed = () => {
  const consent = window.yootheme?.consent;
  if (!consent || typeof consent.hasConsent !== 'function') return true;
  try {
    return consent.hasConsent('functional');
  } catch {
    return false;
  }
};

const seen = (key, cfg) => {
  if (cfg.trigger === 'click' || cfg.frequency === 'always') return false;
  try {
    if (cfg.frequency === 'session') return sessionStorage.getItem(key) !== null;
    const at = Number(localStorage.getItem(key));
    return at > 0 && Date.now() - at < cfg.days * 864e5;
  } catch {
    return false;
  }
};

const remember = (key, cfg) => {
  if (cfg.trigger === 'click' || cfg.frequency === 'always' || !storageAllowed()) return;
  try {
    if (cfg.frequency === 'session') sessionStorage.setItem(key, '1');
    else localStorage.setItem(key, String(Date.now()));
  } catch {
    /* storage unavailable: show again next time */
  }
};

const open = (dialog, opener) => {
  if (dialog.open) return;
  dialog.ytpOpener = opener ?? document.activeElement;
  if (dialog.classList.contains('ytp-popup--bar')) dialog.show();
  else dialog.showModal();
  document.dispatchEvent(new CustomEvent('ytp:open', { detail: { key: dialog.dataset.ytpPopup } }));
};

for (const dialog of document.querySelectorAll('dialog[data-ytp-popup]')) {
  const key = dialog.dataset.ytpPopup;
  let cfg;
  try {
    cfg = JSON.parse(dialog.dataset.ytpConfig);
  } catch {
    continue;
  }

  dialog.querySelector('[data-ytp-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && !dialog.classList.contains('ytp-popup--bar')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    remember(key, cfg);
    if (dialog.ytpOpener instanceof HTMLElement) dialog.ytpOpener.focus();
  });

  if (cfg.trigger === 'click') {
    if (cfg.selector) {
      document.addEventListener('click', (e) => {
        const opener = e.target instanceof Element ? e.target.closest(cfg.selector) : null;
        if (opener) {
          e.preventDefault();
          open(dialog, opener);
        }
      });
    }
    continue;
  }

  if (seen(key, cfg)) continue;

  if (cfg.trigger === 'load') open(dialog);
  else if (cfg.trigger === 'delay') setTimeout(() => open(dialog), cfg.delay * 1000);
  else if (cfg.trigger === 'scroll') {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (max <= 0 || (scrollY / max) * 100 >= cfg.scroll) {
        removeEventListener('scroll', onScroll);
        open(dialog);
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
}
