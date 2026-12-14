const header = document.querySelector('header');
const menu = document.querySelector('.menu');
const links = [...document.querySelectorAll('nav a')];
const sections = links.map(link => document.querySelector(link.hash));

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  header.classList.toggle('open', open);
}

menu.addEventListener('click', () => {
  const opening = !header.classList.contains('open');
  setMenu(opening);
  if (opening) links[0].focus({ preventScroll: true });
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(max-width:720px)').addEventListener('change', () => setMenu(false));

function updateHeader() {
  header.classList.toggle('solid', window.scrollY > 18);
  let active = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= innerHeight * .35) active = i;
  });
  const atContact = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  links.forEach((link, i) => {
    if (i === active && !atContact) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('resize', updateHeader);
updateHeader();

const filters = document.querySelector('.filters');
filters.hidden = false;
filters.addEventListener('click', event => {
  const current = event.target.closest('button');
  if (!current) return;
  const filter = current.dataset.filter;
  for (const button of filters.children) button.setAttribute('aria-pressed', button === current);
  document.querySelectorAll('.card').forEach(card => {
    card.hidden = filter !== 'all' && filter !== card.dataset.kind;
  });
  updateHeader();
});

const copy = document.querySelector('.email button');
if (navigator.clipboard) {
  copy.hidden = false;
  const status = document.querySelector('.email span');
  let timer;
  copy.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(document.querySelector('.email a').textContent);
      status.textContent = 'Email copied';
    } catch {
      status.textContent = 'Select the email address to copy it manually.';
    }
    timer = setTimeout(() => status.textContent = '', 3000);
  });
}

// One preference controls the star field, scroll entrances and planet motion.
(() => {
  const toggle = document.querySelector('.motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !reduced.matches;
  try { if (localStorage.getItem('starMotion') === 'off') enabled = false; } catch {}
  function setMotion(on) {
    enabled = on;
    document.documentElement.dataset.motion = on ? 'on' : 'off';
    toggle.setAttribute('aria-checked', String(on));
    window.dispatchEvent(new Event('motionchange'));
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    setMotion(!enabled);
    try { localStorage.setItem('starMotion', enabled ? 'on' : 'off'); } catch {}
  });
  reduced.addEventListener('change', event => {
    if (event.matches) setMotion(false);
  });
  setMotion(enabled);

  if (!('IntersectionObserver' in window)) return;
  const elements = document.querySelectorAll(
    '.block > :is(.eyebrow, h2, .section-head), .card, .about-grid > div > *, figure, dl div, #contact > :is(p, div)'
  );

  // Set the starting style only while content is fully outside the viewport.
  // Separate margins keep small scroll reversals from re-triggering an entrance.
  const prepare = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting || !enabled) continue;
      const el = entry.target;
      if (el.matches(':focus-within')) continue;
      el.dataset.enter = entry.boundingClientRect.bottom < 0 ? 'above' : 'below';
    }
  }, {rootMargin:'120px 0px'});

  const reveal = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      const el = entry.target;
      if (!entry.isIntersecting || !el.dataset.enter) continue;
      const delay = Math.min(300, order++ * 100);
      el.style.setProperty('--delay', delay + 'ms');
      delete el.dataset.enter;
    }
  }, {rootMargin:'48px 0px'});

  function watchEntrances() {
    prepare.disconnect();
    reveal.disconnect();
    for (const el of elements) {
      delete el.dataset.enter;
      el.classList.toggle('reveal', enabled);
      if (!enabled) continue;
      prepare.observe(el);
      reveal.observe(el);
    }
  }
  watchEntrances();
  window.addEventListener('motionchange', watchEntrances);
  document.addEventListener('focusin', event => {
    const el = event.target.closest('.reveal');
    if (el) delete el.dataset.enter;
  });
})();
