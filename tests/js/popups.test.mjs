// Unit tests for the pure helpers of popups.js (Node's built-in test runner, no dependencies).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { capped, effectiveFrequency, remember, scrollReached, storageAllowed } from '../../modules/popups/assets/popups.js';

const store = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
};
const env = (allowed = true, now = 1_000_000) => ({ local: store(), session: store(), allowed, now });
const cfg = (over = {}) => ({ key: 'popups-test', trigger: 'delay', frequency: 'session', days: 7, ...over });

test('storageAllowed: no consent manager means allowed', () => {
  assert.equal(storageAllowed(undefined), true);
  assert.equal(storageAllowed({}), true);
});

test('storageAllowed: follows the functional category and fails closed', () => {
  assert.equal(storageAllowed({ hasConsent: (c) => c === 'functional' }), true);
  assert.equal(storageAllowed({ hasConsent: () => false }), false);
  assert.equal(storageAllowed({ hasConsent: () => { throw new Error('x'); } }), false);
});

test('"days" falls back to "session" without consent', () => {
  assert.equal(effectiveFrequency(cfg({ frequency: 'days' }), false), 'session');
  assert.equal(effectiveFrequency(cfg({ frequency: 'days' }), true), 'days');
});

test('session cap: shown once per session', () => {
  const e = env();
  const c = cfg();
  assert.equal(capped(c, e), false);
  remember(c, e);
  assert.equal(capped(c, e), true);
  assert.equal(e.local.map.size, 0, 'session cap never writes localStorage');
});

test('days cap: expires after N days', () => {
  const e = env(true, 0);
  const c = cfg({ frequency: 'days', days: 2 });
  remember(c, { ...e, now: 1 });
  assert.equal(capped(c, { ...e, now: 1 + 864e5 }), true);
  assert.equal(capped(c, { ...e, now: 1 + 2 * 864e5 }), false);
});

test('days cap without consent uses sessionStorage only', () => {
  const e = env(false);
  const c = cfg({ frequency: 'days' });
  remember(c, e);
  assert.equal(e.local.map.size, 0);
  assert.equal(capped(c, e), true);
});

test('always: never capped', () => {
  const e = env();
  const c = cfg({ frequency: 'always' });
  remember(c, e);
  assert.equal(capped(c, e), false);
});

test('conversion stops the popup for good', () => {
  const e = env();
  const c = cfg({ frequency: 'always' });
  remember(c, e, true);
  assert.equal(capped(c, e), true);
  assert.ok(e.local.getItem('popups-test:converted'));
});

test('click popups are never capped', () => {
  const e = env();
  const c = cfg({ trigger: 'click' });
  remember(c, e, true);
  assert.equal(capped(c, e), false);
});

test('blocked storage never caps and never throws', () => {
  const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
  const e = { local: broken, session: broken, allowed: true };
  assert.doesNotThrow(() => remember(cfg(), e));
  assert.equal(capped(cfg(), e), false);
});

test('scrollReached', () => {
  assert.equal(scrollReached(50, { scrollY: 0, scrollHeight: 800, viewport: 800 }), true, 'page too short');
  assert.equal(scrollReached(50, { scrollY: 100, scrollHeight: 1800, viewport: 800 }), false);
  assert.equal(scrollReached(50, { scrollY: 500, scrollHeight: 1800, viewport: 800 }), true);
});

test('deviceFor uses UIkit breakpoints', async () => {
  const { deviceFor } = await import('../../modules/popups/assets/popups.js');
  assert.equal(deviceFor(639), 'mobile');
  assert.equal(deviceFor(640), 'tablet');
  assert.equal(deviceFor(959), 'tablet');
  assert.equal(deviceFor(960), 'desktop');
});

test('allowedHere: devices and schedule', async () => {
  const { allowedHere } = await import('../../modules/popups/assets/popups.js');
  const c = cfg({ devices: ['desktop'], start: 1000, end: 2000 });
  assert.equal(allowedHere(c, { width: 1200, now: 1500 }), true);
  assert.equal(allowedHere(c, { width: 400, now: 1500 }), false, 'wrong device');
  assert.equal(allowedHere(c, { width: 1200, now: 999 }), false, 'before start');
  assert.equal(allowedHere(c, { width: 1200, now: 2000 }), false, 'at end');
  assert.equal(allowedHere(cfg(), { width: 300, now: 0 }), true, 'no rules');
});

test('isModal: modal and fullscreen block the page, others do not', async () => {
  const { isModal } = await import('../../modules/popups/assets/popups.js');
  assert.equal(isModal({ modal: true, layout: 'fullscreen' }), true);
  assert.equal(isModal({ modal: false, layout: 'slide-in-right' }), false);
  assert.equal(isModal({ layout: 'modal' }), true, 'configs without the modal flag');
  assert.equal(isModal({ layout: 'bar-top' }), false);
});

test('isExitIntent: only leaving through the top edge counts', async () => {
  const { isExitIntent } = await import('../../modules/popups/assets/popups.js');
  assert.equal(isExitIntent({ relatedTarget: null, clientY: -1 }), true);
  assert.equal(isExitIntent({ relatedTarget: null, clientY: 0 }), true);
  assert.equal(isExitIntent({ relatedTarget: null, clientY: 300 }), false, 'left through a side');
  assert.equal(isExitIntent({ relatedTarget: {}, clientY: -1 }), false, 'moved to another element');
});

test('scrollUpDetector: fast scroll up after reading, not before', async () => {
  const { scrollUpDetector } = await import('../../modules/popups/assets/popups.js');
  const viewport = 800;
  const scrollHeight = 4000; // max scroll 3200
  const shallow = scrollUpDetector({ viewport });
  assert.equal(shallow({ y: 400, t: 0, scrollHeight }), false);
  assert.equal(shallow({ y: 100, t: 100, scrollHeight }), false, 'only 12% read');

  const deep = scrollUpDetector({ viewport });
  assert.equal(deep({ y: 1200, t: 0, scrollHeight }), false);
  assert.equal(deep({ y: 1150, t: 1000, scrollHeight }), false, 'slow drift');
  assert.equal(deep({ y: 900, t: 1200, scrollHeight }), true, 'jumped up 250px (> viewport/4) in 200ms');

  const slow = scrollUpDetector({ viewport });
  slow({ y: 1200, t: 0, scrollHeight });
  assert.equal(slow({ y: 900, t: 2000, scrollHeight }), false, 'same distance but over 2s');
});

test('validEventName', async () => {
  const { validEventName } = await import('../../modules/popups/assets/popups.js');
  assert.equal(validEventName('wpcf7mailsent'), true);
  assert.equal(validEventName('popups:form.sent'), true);
  assert.equal(validEventName(''), false);
  assert.equal(validEventName('a b'), false);
  assert.equal(validEventName(undefined), false);
});

// --- M5 ----------------------------------------------------------------------------------------
import { analyticsAllowed, countryAllowed, countryFromTrace, needsCountry, sendAnalytics } from '../../modules/popups/assets/popups.js';
import { enqueue } from '../../modules/popups/assets/popups.js';

test('countryAllowed: show list, hide list, unknown country', () => {
  const show = { countries: { show: ['BR', 'PT'], hide: [] } };
  const hide = { countries: { show: [], hide: ['US'] } };
  const both = { countries: { show: ['BR'], hide: ['BR'] } };
  assert.equal(countryAllowed(show, 'BR'), true);
  assert.equal(countryAllowed(show, 'US'), false);
  assert.equal(countryAllowed(show, null), false, 'unknown country fails a show list');
  assert.equal(countryAllowed(hide, 'US'), false);
  assert.equal(countryAllowed(hide, 'BR'), true);
  assert.equal(countryAllowed(hide, null), true, 'unknown country passes a hide list');
  assert.equal(countryAllowed(both, 'BR'), false, 'hide wins');
  assert.equal(countryAllowed({}, null), true, 'old configs pass');
  assert.equal(needsCountry({}), false);
  assert.equal(needsCountry(show), true);
});

test('countryFromTrace reads loc= and ignores unknown codes', () => {
  assert.equal(countryFromTrace('fl=1\nip=203.0.113.9\nloc=BR\ntls=TLSv1.3\n'), 'BR');
  assert.equal(countryFromTrace('loc=XX\n'), null);
  assert.equal(countryFromTrace('loc=T1\n'), null, 'Tor');
  assert.equal(countryFromTrace('<html>not a trace</html>'), null);
  assert.equal(countryFromTrace(undefined), null);
});

test('analyticsAllowed follows the statistics category', () => {
  assert.equal(analyticsAllowed(undefined), true);
  assert.equal(analyticsAllowed({ hasConsent: (c) => c === 'statistics' }), true);
  assert.equal(analyticsAllowed({ hasConsent: (c) => c === 'functional' }), false);
  assert.equal(analyticsAllowed({ hasConsent: () => { throw new Error('x'); } }), false);
});

test('sendAnalytics forwards to the tools present, gtag before dataLayer', () => {
  const calls = [];
  const win = {
    dataLayer: [],
    gtag: (...a) => calls.push(['gtag', ...a]),
    _paq: { push: (a) => calls.push(['matomo', ...a]) },
    plausible: (...a) => calls.push(['plausible', ...a]),
    umami: { track: (...a) => calls.push(['umami', ...a]) },
  };
  assert.deepEqual(sendAnalytics(win, 'open', { key: 'popups-a', trigger: 'delay' }), ['gtag', 'matomo', 'plausible', 'umami']);
  assert.equal(win.dataLayer.length, 0, 'no double count through dataLayer when gtag exists');
  assert.deepEqual(calls[0], ['gtag', 'event', 'popups_open', { popup_key: 'popups-a', popup_trigger: 'delay' }]);
  assert.deepEqual(calls[1], ['matomo', 'trackEvent', 'Popups', 'open', 'popups-a']);

  const gtm = { dataLayer: [] };
  assert.deepEqual(sendAnalytics(gtm, 'convert', { key: 'popups-b' }), ['dataLayer']);
  assert.deepEqual(gtm.dataLayer[0], { event: 'popups_convert', popup_key: 'popups-b', popup_trigger: '' });

  assert.deepEqual(sendAnalytics({}, 'open', { key: 'k' }), [], 'nothing present: nothing sent');
  assert.deepEqual(sendAnalytics({ plausible: () => { throw new Error('broken'); } }, 'open', { key: 'k' }), [], 'a broken tool is skipped');
});

test('enqueue keeps the modal queue in priority order, ties in arrival order, no duplicates', () => {
  const item = (key, priority) => ({ popup: { cfg: { key, priority } }, trigger: 'load' });
  const a = item('a', 0);
  const b = item('b', 5);
  const c = item('c', 0);
  const d = item('d', 5);
  const e = item('e', -3);
  const queue = [];
  for (const request of [a, b, c, d, e, a]) enqueue(queue, request);
  assert.deepEqual(queue.map((q) => q.popup.cfg.key), ['b', 'd', 'a', 'c', 'e']);
  // A missing or non-numeric priority counts as 0.
  const f = { popup: { cfg: { key: 'f' } }, trigger: 'load' };
  enqueue(queue, f);
  assert.deepEqual(queue.map((q) => q.popup.cfg.key), ['b', 'd', 'a', 'c', 'f', 'e']);
});
