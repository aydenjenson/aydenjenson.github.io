// The switch bar on the pages in lab/tryouts.js. Preview only.
const root = document.documentElement;
const bar = document.querySelector('[data-try-bar]');
const query = new URLSearchParams(location.search);
const now = (key) => query.get(key) || (key === 'develop' ? '2' : '1');

const go = () => {
  const url = `${location.pathname}?${query}`;
  history.scrollRestoration = 'auto';
  location.replace(url);
};
bar.querySelectorAll('[data-try]').forEach((button) => {
  const { try: key, value } = button.dataset;
  button.setAttribute('aria-pressed', String(now(key) === value));
  button.addEventListener('click', () => {
    query.set(key, value);
    sessionStorage.setItem('try-to', 'top');
    go();
  });
});
bar.querySelector('[data-try-replay]').addEventListener('click', () => {
  if (document.querySelector('[data-hero]')) query.set('open', now('open'));
  sessionStorage.setItem('try-to', 'top');
  go();
});
const hide = bar.querySelector('[data-try-hide]');
hide.addEventListener('click', () => { hide.textContent = bar.classList.toggle('is-hidden') ? 'Options' : 'Hide'; });

const to = sessionStorage.getItem('try-to');
sessionStorage.removeItem('try-to');
if (to) {
  history.scrollRestoration = 'manual';
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// Once the opening has played, take its styles off the reel.
if (root.classList.contains('try-open')) {
  document.querySelector('.hero__reel').addEventListener('animationend', (event) => {
    if (event.animationName === 'try-grade') root.classList.add('try-done');
  });
}
