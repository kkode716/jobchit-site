// Waitlist and form-pack signup boxes, GoatCounter events and UTM passthrough into the Tally form.
// Without this file the boxes still work: they open the Tally form in a new tab for email entry.

export const FORM_ID = 'Nqr5NB';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'];

// One GoatCounter event per action and page, e.g. "pdf-download/templates/estimate/". A no-op without GoatCounter
// (no GOATCOUNTER_CODE, blocked script); waits a few seconds for count.js, which loads async.
export function track(name, tries = 10) {
  const gc = window.goatcounter;
  if (gc && typeof gc.count === 'function') {
    gc.count({ path: `${name}${location.pathname}`, title: name, event: true });
  } else if (tries > 0) {
    setTimeout(() => track(name, tries - 1), 500);
  }
}

// UTM tags from this URL, or from an earlier page in the same visit.
export function utm() {
  const query = new URLSearchParams(location.search);
  let found = {};
  for (const key of UTM_KEYS) if (query.get(key)) found[key] = query.get(key).slice(0, 100);
  try {
    if (Object.keys(found).length) sessionStorage.setItem('jc-utm', JSON.stringify(found));
    else found = JSON.parse(sessionStorage.getItem('jc-utm') || '{}');
  } catch { /* storage blocked: this page's tags only */ }
  return found;
}

const withParams = (url, params) => {
  const u = new URL(url);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.toString();
};

let tallyScript;
// Loads Tally's embed script once, on demand.
export function loadTally() {
  if (window.Tally) return Promise.resolve(window.Tally);
  tallyScript ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://tally.so/widgets/embed.js';
    s.async = true;
    s.onload = () => (window.Tally ? resolve(window.Tally) : reject(new Error('no Tally')));
    s.onerror = reject;
    setTimeout(() => reject(new Error('Tally timed out')), 8000);
    document.head.append(s);
  }).catch((e) => { tallyScript = undefined; throw e; });
  return tallyScript;
}

export function initSignup() {
  const tags = utm();

  // Carry UTM tags into every Tally link and embed on the page.
  if (Object.keys(tags).length) {
    for (const a of document.querySelectorAll(`a[href^="https://tally.so/r/${FORM_ID}"]`)) a.href = withParams(a.href, tags);
    for (const f of document.querySelectorAll('iframe[data-tally-src]')) {
      f.dataset.tallySrc = withParams(f.dataset.tallySrc, tags);
      if (f.src) f.src = f.dataset.tallySrc;
    }
  }

  // Clicks that lead to the waitlist, print and PDF download.
  document.addEventListener('click', (e) => {
    const el = e.target.closest('a, button');
    if (!el) return;
    if (el.matches('[data-print]')) track('print');
    else if (el.matches('[data-download]')) track('pdf-download');
    else if (el.matches('.tpl-page form[data-signup="waitlist"] button[type="submit"]')) track('template-cta-click');
    else if (el.matches('[data-pack-download]')) track('formpack-download');
    else if (el.tagName === 'A' && (/#waitlist$/.test(el.getAttribute('href') || '') || el.href.startsWith(`https://tally.so/r/${FORM_ID}`))) track('waitlist-click');
  });

  // A Tally form on this page (embed or popup) was submitted.
  let openKind = '';
  addEventListener('message', (e) => {
    if (e.origin !== 'https://tally.so') return;
    let data = e.data;
    if (typeof data === 'string') { try { data = JSON.parse(data); } catch { return; } }
    if (data && data.event === 'Tally.FormSubmitted') track(`${openKind || 'waitlist'}-done`);
  });

  const seen = 'IntersectionObserver' in window && new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      track(`${e.target.dataset.signup}-view`);
    }
  }, { threshold: 0.5 });

  for (const form of document.querySelectorAll('form[data-signup]')) {
    const kind = form.dataset.signup;
    const email = form.querySelector('input[type="email"]');
    const done = form.querySelector('[data-signup-done]');
    const pending = form.querySelector('[data-signup-pending]');
    const next = form.querySelector('[data-signup-next]');
    if (seen) seen.observe(form);
    email.addEventListener('focus', () => track(`${kind}-focus`), { once: true });

    // Only Tally's own onSubmit counts as joined. Closing the form unsent says so and offers to reopen it.
    let sent = false;
    const finish = () => {
      sent = true;
      done.hidden = false;
      if (pending) pending.hidden = true;
      if (next) next.hidden = true;
      form.classList.add('signup--done');
    };
    const open = () => {
      const fields = { ...Object.fromEntries(new FormData(form)), ...tags, email: email.value };
      if (pending) pending.hidden = true;
      loadTally().then((Tally) => {
        openKind = kind;
        Tally.openPopup(FORM_ID, {
          layout: 'modal',
          width: 560,
          hiddenFields: fields,
          onSubmit: finish,
          onClose: () => {
            openKind = '';
            if (sent || !pending) return;
            pending.hidden = false;
            track(`${kind}-closed`);
          },
        });
      }).catch(() => {
        // Tally is blocked or down: the pack is still theirs, and the form opens on Tally itself.
        // Only attribution belongs in a URL. Keep the email in the popup payload.
        const attribution = {};
        const submittedEmail = fields.email.toLowerCase();
        for (const key of ['source', 'page', 'trade', ...UTM_KEYS]) {
          const value = fields[key];
          if (typeof value === 'string' && value && !value.toLowerCase().includes(submittedEmail)) attribution[key] = value;
        }
        const url = withParams(`https://tally.so/r/${FORM_ID}`, attribution);
        if (kind === 'formpack') {
          finish();
          const lead = done.querySelector('[data-signup-lead]');
          if (lead) lead.textContent = 'Here’s your pack.';
          const a = Object.assign(document.createElement('a'), { href: url, textContent: 'Join the waitlist on Tally' });
          done.append(' To get on the list too, ', a, '.');
        } else {
          location.assign(url);
        }
      });
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      track(`${kind}-submit`);
      open();
    });
    // The unnamed input stays out of native GETs even if submit handlers are bypassed.
    email.disabled = false;
    email.hidden = false;
    email.labels[0].hidden = false;
    form.querySelector('[data-signup-reopen]')?.addEventListener('click', () => {
      track(`${kind}-reopen`);
      open();
    });
  }
}
