// Photography page: balanced columns that drift at different speeds while
// scrolling (rows of two, one wide, two on a phone), category filters, and a
// viewer in which a photo grows out of its own place and goes back there.
import { $, $$, lerp, pad2, reduced, ticker } from './util.js';

export default function initPhotos() {
  const grid = $('[data-photos-grid]');
  if (!grid) return;
  const items = $$('[data-photo]', grid);
  const filters = $$('[data-filter]');
  let filter = 'all';
  let cols = [];

  const visibleItems = () => items.filter((el) => filter === 'all' || el.dataset.category === filter);
  const columnCount = () => (window.innerWidth >= 1100 ? 3 : window.innerWidth >= 640 ? 2 : 1);

  /* Reveal each photo as it scrolls in */
  const io = 'IntersectionObserver' in window && !reduced
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 })
    : null;

  /**
   * Phones: two upright photos side by side, one wide photo, two again. Nothing
   * is cropped, and an upright is never paired with a wide one (it would shrink
   * to a sliver). Photos only change places inside their own color group; an
   * upright left over at the end of a group takes the next upright as its partner.
   */
  function rows(list) {
    const left = list.slice();
    const out = [];
    const isUp = (el) => ratioOf(el) < 1;
    let pair = true;
    while (left.length) {
      const group = left.filter((el) => el.dataset.group === left[0].dataset.group);
      const up = group.filter(isUp);
      const wide = group.filter((el) => !isUp(el));
      let row;
      if (up.length > 1 && (pair || !wide.length)) row = up.slice(0, 2);
      else if (wide.length) row = pair && wide.length > 1 && !up.length ? wide.slice(0, 2) : [wide[0]];
      else row = [up[0], left.find((el) => isUp(el) && el !== up[0])].filter(Boolean);
      row.forEach((el) => left.splice(left.indexOf(el), 1));
      out.push(row);
      pair = row.length === 1;
    }
    return out;
  }
  const ratioOf = (item) => Number(item.style.getPropertyValue('--ar')) || 1.5;
  let order = items; // the photos as they are on screen, top to bottom: the viewer steps through them this way

  /** Deal the photos into columns, always adding to the shortest one. */
  function layout() {
    const count = columnCount();
    grid.textContent = '';
    grid.classList.toggle('is-cols', count > 1);
    grid.classList.toggle('is-rows', count === 1);
    order = visibleItems();
    if (count === 1) {
      cols = [];
      const dealt = rows(order);
      order = dealt.flat();
      dealt.forEach((row) => {
        const el = document.createElement('div');
        el.className = 'photos__line';
        el.append(...row);
        grid.append(el);
      });
      order.forEach((item) => { if (io) io.observe(item); else item.classList.add('is-in'); });
      return;
    }
    cols = Array.from({ length: count }, () => {
      const el = document.createElement('div');
      el.className = 'photos__col';
      grid.append(el);
      return { el, height: 0, y: 0 };
    });
    visibleItems().forEach((item) => {
      const ratio = ratioOf(item);
      const col = cols.reduce((a, b) => (b.height < a.height ? b : a));
      col.el.append(item);
      col.height += 1 / ratio + 0.03;
      if (io) io.observe(item); else item.classList.add('is-in');
    });
  }

  let lastCount = columnCount();
  window.addEventListener('resize', () => {
    if (columnCount() !== lastCount) { lastCount = columnCount(); layout(); }
  });
  layout();

  /* Filters */
  filters.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.filter === filter) return;
      filter = button.dataset.filter;
      filters.forEach((b) => {
        const on = b === button;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      grid.classList.add('is-switching');
      setTimeout(() => {
        items.forEach((item) => item.classList.remove('is-in'));
        layout();
        grid.classList.remove('is-switching');
      }, reduced ? 0 : 320);
    });
  });

  /* Columns move at slightly different speeds */
  if (!reduced) {
    const speeds = [0.035, -0.045, 0.02];
    const FAR = 2000; // on a long page they would drift too far apart, so the movement is spread over its whole length
    ticker.add(() => {
      if (cols.length < 2) { cols.forEach((c) => { if (c.y) { c.y = 0; c.el.style.transform = ''; } }); return; }
      const rect = grid.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
      const offset = (rect.top - window.innerHeight * 0.5) * Math.min(1, FAR / rect.height);
      cols.forEach((c, i) => {
        c.y = lerp(c.y, offset * speeds[i % speeds.length], 0.1);
        c.el.style.transform = `translate3d(0, ${c.y.toFixed(2)}px, 0)`;
      });
    });
  }

  initLightbox(items, () => order);
}

/**
 * The viewer. The photo that was tapped is the photo that grows: the large
 * picture is laid at its final spot and starts from the small one's place, so
 * only a transform moves. The small one is hidden while its photo is out.
 * Close sends whichever photo is showing back to its own place on the page.
 */
function initLightbox(items, onScreen) {
  const box = $('[data-lightbox]');
  const page = $('[data-photos]');
  if (!box) return;
  const img = $('[data-lb-img]', box);
  const count = $('[data-lb-count]', box);
  const caption = $('[data-lb-caption]', box);
  const closeBtn = $('[data-lb-close]', box);
  const EASE = 'cubic-bezier(.22, .8, .2, 1)';
  const GROW = 450;
  const RETURN = 300;
  let list = [];
  let index = 0;
  let out = null; // the photo on the page whose picture is in the viewer
  let busy = false;
  let token = 0;

  /** Pick the smallest file that still fills this screen. */
  function bestSource(item) {
    const thumb = $('img', item);
    const need = Math.min(window.innerWidth, 1800) * Math.min(window.devicePixelRatio || 1, 2);
    const options = (thumb.getAttribute('srcset') || '').split(',')
      .map((part) => part.trim().split(/\s+/))
      .filter((part) => part.length === 2)
      .map(([src, w]) => ({ src, w: parseInt(w, 10) }))
      .sort((a, b) => a.w - b.w);
    const match = options.find((o) => o.w >= need);
    return match ? match.src : item.getAttribute('href');
  }

  /** Where the photo ends up: whole, as large as fits. On a phone it runs edge to edge. */
  function place(item) {
    const ratio = Number(item.dataset.w) / Number(item.dataset.h);
    const W = window.innerWidth;
    const H = box.clientHeight || window.innerHeight;
    const side = W <= 640 ? 0 : 32;
    let w = W - side * 2;
    let h = w / ratio;
    if (h > H - 144) { h = H - 144; w = h * ratio; }
    const spot = { x: (W - w) / 2, y: (H - h) / 2, w, h };
    Object.assign(img.style, { left: `${spot.x}px`, top: `${spot.y}px`, width: `${w}px`, height: `${h}px` });
    return spot;
  }
  /** The transform that puts the large picture exactly over the small one. */
  function over(item, spot) {
    const r = item.getBoundingClientRect();
    return `translate(${r.left - spot.x}px, ${r.top - spot.y}px) scale(${r.width / spot.w}, ${r.height / spot.h})`;
  }
  const inView = (item) => { const r = item.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; };
  function hide(item) {
    if (out) out.style.visibility = '';
    out = item;
    if (out) out.style.visibility = 'hidden';
  }

  /** Put a photo in the viewer: the copy the page already has first, the large file as soon as it is here. */
  function fill(item, whenReady) {
    const mine = ++token;
    const thumb = $('img', item);
    const src = bestSource(item);
    const quick = thumb.complete && thumb.currentSrc;
    img.alt = thumb.alt;
    if (quick) { img.src = thumb.currentSrc; if (whenReady) whenReady(); }
    const loader = new Image();
    loader.src = src;
    loader.decode().catch(() => {}).then(() => {
      if (mine !== token) return;
      img.src = src;
      if (!quick && whenReady) whenReady();
    });
    count.textContent = `${pad2(index + 1)} / ${pad2(list.length)}`;
    caption.textContent = item.dataset.label || '';
    // Warm up the neighbours so stepping through feels instant.
    [list[index + 1], list[index - 1]].forEach((n) => { if (n) new Image().src = bestSource(n); });
  }

  function open(item) {
    if (busy || !box.hidden) return;
    busy = true;
    list = onScreen();
    index = Math.max(0, list.indexOf(item));
    box.hidden = false;
    box.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    const spot = place(item);
    fill(item);
    const start = over(item, spot);
    hide(item);
    void box.offsetWidth;
    box.classList.add('is-open');
    page.classList.add('is-away');
    const move = reduced
      ? img.animate({ opacity: [0, 1] }, { duration: 200 })
      : img.animate({ transform: [start, 'none'] }, { duration: GROW, easing: EASE });
    move.finished.finally(() => { busy = false; });
    closeBtn.focus({ preventScroll: true });
  }

  function close() {
    if (busy || box.hidden) return;
    busy = true;
    token += 1;
    const item = list[index];
    if (!inView(item)) item.scrollIntoView({ block: 'center', behavior: 'instant' });
    const spot = place(item);
    box.classList.remove('is-open');
    page.classList.remove('is-away');
    const move = reduced || !inView(item)
      ? img.animate({ opacity: [1, 0] }, { duration: reduced ? 200 : 250, fill: 'forwards' })
      : img.animate({ transform: ['none', over(item, spot)] }, { duration: RETURN, easing: EASE, fill: 'forwards' });
    move.finished.finally(() => {
      hide(null);
      box.hidden = true;
      box.setAttribute('aria-hidden', 'true');
      document.documentElement.style.overflow = '';
      img.removeAttribute('src');
      move.cancel();
      item.focus({ preventScroll: true });
      busy = false;
    });
  }

  /** The next or previous photo, mixed in over the one that is showing. */
  function step(delta) {
    if (busy || list.length < 2) return;
    index = (index + delta + list.length) % list.length;
    const item = list[index];
    const old = img.cloneNode();
    old.removeAttribute('data-lb-img');
    old.alt = '';
    img.before(old);
    img.style.opacity = 0;
    hide(item);
    old.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }).finished.finally(() => old.remove());
    fill(item, () => {
      if (list[index] !== item) return;
      place(item);
      img.style.opacity = '';
      img.animate({ opacity: [0, 1] }, { duration: 200 });
    });
  }

  items.forEach((item) => item.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return; // let people open the file in a new tab
    event.preventDefault();
    open(item);
  }));
  closeBtn.addEventListener('click', close);
  $('[data-lb-prev]', box).addEventListener('click', () => step(-1));
  $('[data-lb-next]', box).addEventListener('click', () => step(1));
  $('[data-lb-dark]', box).addEventListener('click', close);
  window.addEventListener('resize', () => { if (!box.hidden && !busy) place(list[index]); });

  document.addEventListener('keydown', (event) => {
    if (box.hidden) return;
    if (event.key === 'Escape') close();
    else if (event.key === 'ArrowRight') step(1);
    else if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'Tab') {
      // Keep keyboard focus inside the viewer.
      const buttons = $$('button', box);
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  // Swipe sideways for the next photo, down to put it back. A tap on the photo puts it back too.
  let start = null;
  box.addEventListener('touchstart', (event) => { start = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }, { passive: true });
  box.addEventListener('touchend', (event) => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    start = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    else if (dy > 90) close();
  }, { passive: true });
  img.addEventListener('click', close);
}
