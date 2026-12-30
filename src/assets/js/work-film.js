// Video page: the list becomes the film, and the film becomes the list again.
//
// A click on a title does not load the project page. This file fetches it, puts
// everything inside its [data-film-page] under the list, changes the address,
// and moves the picture that is already on screen into the film's place. The
// address is the real one, so sharing, reloading and opening in a new tab all
// give the normal project page (src/pages/film.js), and without JavaScript the
// titles are plain links.
//
//   In    the other titles blur away, the shade lifts, the picture settles from
//         full screen into the film's frame, and the film mixes in over it.
//         On a computer the film's name comes back once, low on the left.
//   Back  (All films, Escape, the browser's Back, or pulling the film down) the
//         same moves in reverse, ending on the title that was picked.
//
// Three kinds of project: a film hosted here mixes in from its start; a YouTube
// film keeps its preview loop, or its still, with the play button on it, and
// only the button loads YouTube's own player. Nothing is ever over that player.
//
// While something moves, <html> has .is-morphing (main.css, end of section 8):
// the list lies fixed over the film page. The titles, the film's frame and the
// picture are moved with element.animate(); nothing is left behind at the end.
import { $, $$, wait, reduced, saveData, watchLoops } from './util.js';
import { setupFilm } from './film.js';

const html = document.documentElement;
const MOVE = 'cubic-bezier(.8, 0, .2, 1)';
const SETTLE = 'cubic-bezier(.6, 0, .25, 1)'; // phones: the picture shrinks a lot, so it starts sooner
const LAND = 'cubic-bezier(.22, .8, .2, 1)';
const STEPS = 20;

/** hooks: { root, list, items, layerOf(item), pictures(layer), activate(item), restore(item) } */
export function initWorkFilm(hooks) {
  const { root, list, items, layerOf } = hooks;
  const stage = $('.work__stage', root);
  const dim = $('.work__dim', root);
  const small = $$('.work__credits, .work__cats, .work__hint', root);
  const home = { path: location.pathname, title: document.title };
  const linkOf = (item) => $('a', item);
  const pathOf = (item) => new URL(linkOf(item).href).pathname;

  let open = null; // { item, page, stop, title } while a film is showing
  let busy = false;
  let leaving = false; // All films was pressed and the browser is on its way back
  const running = new Set();
  const go = (el, frames, options) => {
    const a = el.animate(frames, { fill: 'both', ...options });
    running.add(a);
    return a;
  };
  const settle = () => { running.forEach((a) => a.cancel()); running.clear(); };

  /* ---- the project page, fetched ahead ---- */

  const docs = new Map();
  let ready = null; // { item, page }: built ahead for the title that is resting in the middle
  function fetchDoc(item) {
    const url = linkOf(item).href;
    if (!docs.has(url)) {
      docs.set(url, fetch(url).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
        .then((text) => new DOMParser().parseFromString(text, 'text/html'))
        .catch((error) => { docs.delete(url); throw error; }));
    }
    return docs.get(url);
  }
  async function getPage(item) {
    if (ready && ready.item === item) return ready;
    const doc = await fetchDoc(item);
    if (ready && ready.item === item) return ready;
    const page = document.importNode($('[data-film-page]', doc), true);
    ready = { item, page, title: doc.title };
    return ready;
  }
  let restTimer;
  /** Called when a title reaches the middle: get its film ready once it has stayed there a moment. */
  function rest(item) {
    clearTimeout(restTimer);
    if (!saveData && !open) restTimer = setTimeout(() => { if (!busy && !open) getPage(item).catch(() => {}); }, 300);
  }

  /* ---- shapes ---- */

  /** The layer's still and loop, where they are now (a), and where they sit in the film's frame (b). */
  function geometry(layer, frame) {
    const media = $$('.work__media', layer);
    const video = $('video', layer);
    const img = $('img.work__media', layer);
    const shape = (video && video.videoWidth / video.videoHeight) || (img && img.naturalWidth / img.naturalHeight) || frame.width / frame.height;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const whole = layer.classList.contains('work__layer--portrait') && W >= H; // shown whole, right of the middle (main.css)
    const w = whole ? Math.min(W, H * shape) : Math.max(W, H * shape);
    const h = w / shape;
    const a = { x: (W - w) * (whole ? 0.66 : 0.5), y: (H - h) / 2, w, h };
    const bw = Math.max(frame.width, frame.height * shape);
    const b = { w: bw, h: bw / shape };
    b.x = frame.left + (frame.width - b.w) / 2;
    b.y = frame.top + (frame.height - b.h) / 2;
    return { media, a, b, W, H, frame, clip: Math.abs(b.w - frame.width) > 2 || Math.abs(b.h - frame.height) > 2 };
  }

  /** Even-looking zoom: the size changes by the same ratio each step (a plain scale rushes at the small end). */
  function path(g) {
    const s = g.b.w / g.a.w;
    return Array.from({ length: STEPS + 1 }, (_, i) => {
      const p = i / STEPS;
      const k = s ** p;
      const t = Math.abs(1 - s) < 0.001 ? p : (1 - k) / (1 - s);
      return { t, k, x: g.a.x + (g.b.x - g.a.x) * t, y: g.a.y + (g.b.y - g.a.y) * t };
    });
  }
  const mediaFrames = (g, steps) => steps.map((q) => ({ transform: `translate(${q.x - g.a.x}px, ${q.y - g.a.y}px) scale(${q.k})` }));
  const clipFrames = (g, steps) => steps.map(({ t }) => ({ clipPath: `inset(${g.frame.top * t}px ${(g.W - g.frame.right) * t}px ${(g.H - g.frame.bottom) * t}px ${g.frame.left * t}px)` }));
  /** The same movement for the film's own frame, so that both pictures stay on top of each other. */
  const frameFrames = (g, steps) => steps.map((q) => {
    const m = (g.a.w * q.k) / g.b.w;
    return { transformOrigin: '0 0', transform: `translate(${q.x + (g.frame.left - g.b.x) * m - g.frame.left}px, ${q.y + (g.frame.top - g.b.y) * m - g.frame.top}px) scale(${m})` };
  });
  function pin(g) {
    g.media.forEach((el) => Object.assign(el.style, {
      inset: 'auto', left: `${g.a.x}px`, top: `${g.a.y}px`, width: `${g.a.w}px`, height: `${g.a.h}px`, maxWidth: 'none', objectFit: 'cover', objectPosition: '50% 50%', transformOrigin: '0 0',
    }));
  }
  const unpin = (layer) => $$('.work__media', layer).forEach((el) => el.removeAttribute('style'));

  /* ---- the title ---- */

  /** A copy of the title that can leave the scroll box, and where it goes in the film page. */
  function makeGhost(item, page, frame, phone) {
    const link = linkOf(item);
    const from = link.getBoundingClientRect();
    const css = getComputedStyle(link);
    const ghost = document.createElement('div');
    ghost.className = 'work__ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = link.innerHTML;
    Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, padding: css.padding, font: css.font, letterSpacing: css.letterSpacing, transformOrigin: '0 0' });
    stage.append(ghost);
    link.style.visibility = 'hidden';
    const pad = parseFloat(css.paddingTop) || 0;
    if (!phone && page.querySelector('.film--portrait')) return { ghost, link, there: 'none', early: true };
    if (!phone) return { ghost, link, there: `translate(${frame.left + 28 - from.left}px, ${Math.min(frame.bottom, stage.clientHeight) - 28 - from.height - from.top}px)` };
    const title = $('.film__title', page);
    const to = title.getBoundingClientRect();
    const k = parseFloat(getComputedStyle(title).fontSize) / parseFloat(css.fontSize);
    // Where the title breaks over more lines in the film page, or lands too low to see, the copy leaves on the way.
    const lines = (el, height) => Math.round(height / parseFloat(getComputedStyle(el).lineHeight));
    const early = lines(title, to.height) !== lines(link, from.height - pad * 2) || to.bottom > stage.clientHeight;
    return { ghost, link, title, early, there: `translate(${to.left - from.left}px, ${to.top - from.top - pad * k}px) scale(${early ? 1 : k})` };
  }

  /* ---- in ---- */

  async function enter(item, push) {
    busy = true;
    clearTimeout(restTimer);
    const quick = !item.classList.contains('is-active');
    const layer = layerOf(item);
    // The list answers at once, even if the page is still on its way.
    const others = items.filter((x) => !x.hidden && x !== item);
    const mine = items.filter((x) => !x.hidden).indexOf(item);
    if (!reduced) {
      others.forEach((x, i) => go(x, [{ opacity: getComputedStyle(x).opacity, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(8px)' }], { duration: 350, delay: Math.min(5, i < mine ? mine - i - 1 : i - mine) * 25, easing: LAND }));
      small.forEach((x) => go(x, { opacity: [1, 0] }, { duration: 250 }));
    }

    if (quick) {
      // Not the one that was playing: its still has to be here before the picture changes, or there is a dark moment.
      hooks.pictures(layer);
      const still = $('img.work__media', layer);
      if (still && !still.complete) await Promise.race([still.decode().catch(() => {}), wait(500)]);
      root.classList.add('is-quick');
      hooks.activate(item);
      if (!reduced) await wait(120);
    }
    let built;
    try { built = await getPage(item); } catch { location.href = linkOf(item).href; return; }
    ready = null;
    const { page, title } = built;
    const film = $('[data-film]', page);
    const frameEl = $('[data-film-frame]', page);
    // A film that waits for its play button is treated like a YouTube one: the preview stays until it is pressed.
    const video = film.hasAttribute('data-waits') ? null : $('[data-film-video]', page);
    const layerVideo = $('video', layer);

    const scrolled = window.scrollY;
    if (push) history.pushState({ film: true }, '', linkOf(item).href);
    document.title = title;
    html.classList.add('is-morphing');
    root.after(page);
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (scrolled) go(stage, { transform: [`translateY(${-scrolled}px)`, 'none'] }, { duration: 350, easing: LAND });
    const stopFilm = setupFilm(film, { play: false });
    const stopLoops = watchLoops(page); // the next film's preview, at the bottom of the page
    const stop = () => { stopLoops(); stopFilm(); };
    open = { item, page, film, stop, title, under: null };
    if (video) video.preload = 'auto';

    const rest_ = [...$$('.film__line, .film__text', page), $('.cta', page)].filter(Boolean);
    if (reduced) {
      root.style.zIndex = 3;
      await go(root, { opacity: [1, 0] }, { duration: 150 }).finished;
      root.style.zIndex = '';
      finishEnter(layer);
      return;
    }

    const phone = window.innerWidth <= 900;
    const time = phone ? 900 : 700;
    const curve = phone ? SETTLE : MOVE;
    const g = geometry(layer, frameEl.getBoundingClientRect());
    const steps = path(g);
    pin(g);
    go(frameEl, { opacity: [0, 0] }, { duration: time });
    g.media.forEach((el) => go(el, mediaFrames(g, steps), { duration: time, easing: curve }));
    if (g.clip) go(layer, clipFrames(g, steps), { duration: time, easing: curve });
    const back = $('.work__back', layer);
    if (back) go(back, { opacity: [1, 0] }, { duration: 350 });
    go(dim, { opacity: [1, 0] }, { duration: 600 });
    go(stage, { backgroundColor: ['#000', getComputedStyle(document.body).backgroundColor] }, { duration: 600 });
    const { ghost, title: heading, there, early } = makeGhost(item, page, frameEl.getBoundingClientRect(), phone);
    go(ghost, { transform: ['none', there] }, { duration: time, easing: MOVE });
    // On a phone it lands as the title under the film; on a computer it is gone before it lands.
    go(ghost, early ? [{ opacity: 1 }, { opacity: 1, offset: 0.1 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }] : phone ? [{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }] : [{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0, offset: 0.85 }, { opacity: 0 }], { duration: phone ? time + 200 : time });
    const textIn = phone ? time - 100 : time;
    if (heading) {
      // Everything in the text but the title waits; the title takes over from its copy.
      const text = $('.film__text', page);
      const rows = [...$$('.film__intro p', page), ...[...text.children].filter((x) => !x.contains(heading)), ...rest_.filter((x) => x !== text)];
      rows.forEach((x) => go(x, { opacity: [0, 1] }, { duration: 300, delay: textIn }));
      go(heading, { opacity: [0, 1] }, { duration: 200, delay: time - 50 });
    } else {
      rest_.forEach((x) => go(x, { opacity: [0, 1] }, { duration: 300, delay: textIn }));
    }

    await wait(time);
    // The film mixes in from its start. If it is not here yet, or is on YouTube, the loop carries on inside the frame.
    const canPlay = video && video.readyState >= 3;
    if (!canPlay) open.under = await copyLoop(frameEl, layerVideo, video);
    if (open.under) film.addEventListener('film:youtube', () => open?.under?.remove(), { once: true });
    if (video && canPlay) video.play().catch(() => {});
    running.forEach((a) => { if (a.effect.target === frameEl) { a.cancel(); running.delete(a); } });
    await go(frameEl, { opacity: [0, 1] }, { duration: 400 }).finished;
    await wait(20);
    ghost.remove();
    finishEnter(layer);
    if (video && !canPlay) {
      const under = open && open.under;
      video.addEventListener('playing', () => {
        const mix = video.animate({ opacity: [0, 1] }, { duration: 400 });
        video.style.opacity = '';
        mix.finished.then(() => { if (under) under.remove(); }).catch(() => {});
      }, { once: true });
      video.play().catch(() => { video.style.opacity = ''; if (under) under.remove(); });
    }
    if (!phone && open && !busy) nameReturns(open);
  }

  function finishEnter(layer) {
    root.hidden = true;
    html.classList.remove('is-morphing');
    root.classList.remove('is-quick');
    settle();
    unpin(layer);
    $$('.work__ghost', root).forEach((x) => x.remove());
    linkOf(open.item).style.visibility = '';
    const loop = $('video', layer);
    if (loop) loop.pause();
    const first = $('[data-film-toggle], [data-film-play]', open.page);
    if (first) first.focus({ preventScroll: true });
    done();
  }

  /** The loop that is playing behind, again, inside the film's frame and at the same moment. */
  async function copyLoop(frame, source, film) {
    if (film) film.style.opacity = 0;
    if (!source || !source.src) {
      if (!film) return null; // YouTube without a loop: its still is already in the frame
      const still = new Image();
      still.src = film.poster;
      still.alt = '';
      still.className = 'film__poster';
      film.before(still);
      return still;
    }
    const loop = document.createElement('video');
    Object.assign(loop, { muted: true, loop: true, playsInline: true, preload: 'auto', src: source.src });
    loop.className = 'film__video';
    loop.setAttribute('aria-hidden', 'true');
    ($('.film__play', frame) || film).before(loop);
    await Promise.race([new Promise((r) => { loop.addEventListener('loadeddata', r, { once: true }); }), wait(1500)]);
    // Wait on a frame a little ahead, and start when the one behind gets there: then the two are the same picture.
    const meet = (source.currentTime + 0.35) % (source.duration || 1e6);
    loop.currentTime = meet;
    const start = performance.now();
    await Promise.race([new Promise((r) => { loop.addEventListener('seeked', r, { once: true }); }), wait(600)]);
    await new Promise((r) => {
      const look = () => {
        const ahead = meet - source.currentTime;
        if ((ahead <= 0.03 && ahead > -1) || performance.now() - start > 900) r(); else requestAnimationFrame(look);
      };
      look();
    });
    loop.play().catch(() => {});
    return loop;
  }

  /** A moment of nothing, then the film's name, low on the left. It stays about two seconds and leaves. */
  async function nameReturns(state) {
    await wait(450);
    if (open !== state || busy || state.film.classList.contains('is-started') || window.scrollY > 40) return;
    const name = document.createElement('div');
    name.className = 'film__return';
    name.setAttribute('aria-hidden', 'true');
    name.innerHTML = `<span>${linkOf(state.item).innerHTML}</span>`;
    const play = $('.film__play', state.film);
    if (play) play.before(name); else $('[data-film-frame]', state.film).append(name);
    state.film.addEventListener('film:youtube', () => name.remove(), { once: true });
    const shown = name.animate([{ opacity: 0 }, { opacity: 1, offset: 0.11 }, { opacity: 1, offset: 0.87 }, { opacity: 0 }], { duration: 3150 });
    shown.finished.then(() => name.remove()).catch(() => {});
  }

  /* ---- back ---- */

  async function leave() {
    busy = true;
    const { item, page, film, stop } = open;
    const layer = layerOf(item);
    const frameEl = $('[data-film-frame]', page);
    const line = $('.film__line', page);
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    const seen = frameEl.getBoundingClientRect().bottom > window.innerHeight * 0.25;
    if (film.classList.contains('is-started')) stop(); // YouTube's player goes first; nothing moves with it
    document.title = home.title;

    root.hidden = false;
    html.classList.add('is-morphing');
    hooks.restore(item);
    const loop = $('video', layer);
    if (loop && !reduced) loop.play().catch(() => {});

    if (reduced || !seen) {
      root.style.zIndex = 3;
      await go(root, { opacity: [0, 1] }, { duration: reduced ? 150 : 350 }).finished;
      root.style.zIndex = '';
      finishLeave(layer);
      return;
    }

    const phone = window.innerWidth <= 900;
    const time = phone ? 750 : 600;
    const curve = phone ? SETTLE : MOVE;
    const g = geometry(layer, frameEl.getBoundingClientRect());
    const steps = path(g).reverse();
    pin(g);
    g.media.forEach((el) => go(el, mediaFrames(g, steps), { duration: time, easing: curve }));
    if (g.clip) go(layer, clipFrames(g, steps), { duration: time, easing: curve });
    go(frameEl, frameFrames(g, steps), { duration: time, easing: curve });
    go(frameEl, { opacity: [1, 0] }, { duration: 400 });
    const back = $('.work__back', layer);
    if (back) go(back, { opacity: [0, 1] }, { duration: 350, delay: 250 });
    go(dim, { opacity: [0, 1] }, { duration: 500 });
    go(stage, { backgroundColor: [getComputedStyle(document.body).backgroundColor, '#000'] }, { duration: 500 });
    const { ghost, there, early } = makeGhost(item, page, frameEl.getBoundingClientRect(), phone);
    go(ghost, { transform: [there, 'none'] }, { duration: time, easing: MOVE });
    if (!phone || early) go(ghost, { opacity: [0, 1] }, { duration: 250, delay: early ? time - 250 : 100 });
    [line, $('.film__text', page), $('.cta', page)].forEach((x) => { if (x) go(x, { opacity: [getComputedStyle(x).opacity, 0] }, { duration: 150 }); });
    const list_ = items.filter((x) => !x.hidden);
    const mine = list_.indexOf(item);
    list_.forEach((x, i) => {
      if (x === item) return;
      const far = Math.abs(i - mine);
      go(x, [{ opacity: 0, filter: 'blur(8px)' }, { opacity: Math.max(0.14, 1 - far * 0.28), filter: 'blur(0)' }], { duration: 350, delay: 450 + Math.min(5, far - 1) * 25, easing: LAND });
    });
    small.forEach((x) => go(x, { opacity: [0, 1] }, { duration: 250, delay: 400 }));
    await wait(time + 350);
    ghost.remove();
    finishLeave(layer);
  }

  function finishLeave(layer) {
    const { item, page, stop } = open;
    stop();
    page.remove();
    html.classList.remove('is-morphing');
    settle();
    unpin(layer);
    window.scrollTo({ top: 0, behavior: 'instant' });
    const link = linkOf(item);
    link.style.visibility = '';
    open = null;
    link.focus({ preventScroll: true });
    done();
    rest(item);
  }

  /* ---- keeping up with the address ---- */

  function done() {
    busy = false;
    leaving = false;
    // Back or Forward may have been pressed while things were moving.
    sync();
  }
  function sync() {
    if (busy) return;
    const here = location.pathname;
    if (open) {
      if (pathOf(open.item) !== here) leave();
      return;
    }
    if (here === home.path) return;
    const item = items.find((x) => pathOf(x) === here);
    if (item) enter(item, false); else location.reload();
  }
  window.addEventListener('popstate', sync);

  const back = () => { if (!busy && !leaving) { leaving = true; history.back(); } };

  list.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!busy && !open) enter(link.closest('.work__item'), true);
  });
  document.addEventListener('click', (event) => {
    const close = event.target.closest('[data-film-close]');
    if (!open || !close || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    back();
  }, true);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open && !document.fullscreenElement && !html.classList.contains('menu-open')) back();
  });
  // Nothing scrolls while the picture is on its way.
  ['wheel', 'touchmove'].forEach((type) => window.addEventListener(type, (event) => { if (busy && event.cancelable) event.preventDefault(); }, { passive: false }));

  /* ---- pulling the film down ---- */

  // At the top of the page the film comes along with the finger, or with a scroll up on a
  // computer. Let go early and it settles back; past FAR it returns to the list.
  const FAR = 96;
  let pulled = 0;
  let pulling = false;
  let startY = null;
  let startX = 0;
  const free = () => open && !busy && !leaving && window.scrollY <= 0 && !document.fullscreenElement && !html.classList.contains('menu-open');
  function pull(by) {
    pulled = by;
    if (!open) return;
    $('[data-film-stage]', open.page).style.transform = by ? `translateY(${by * 0.75}px)` : '';
    $$('.film__text, .cta', open.page).forEach((x) => { x.style.opacity = by ? Math.max(0, 1 - by / FAR) : ''; });
  }
  function letGo() {
    pulling = false;
    if (pulled > FAR) { pulled = 0; back(); return; } // the film leaves from where it was pulled to
    if (!pulled || !open || busy) { pulled = 0; return; }
    const el = $('[data-film-stage]', open.page);
    const from = el.style.transform;
    pull(0);
    if (!reduced) el.animate({ transform: [from, 'none'] }, { duration: 350, easing: LAND });
  }
  window.addEventListener('touchstart', (event) => {
    if (pulling) { startY = null; pulled = Math.min(pulled, FAR); letGo(); return; } // a second finger ends it
    startY = event.touches.length === 1 && free() && !event.target.closest('.film__progress') ? event.touches[0].clientY : null;
    startX = event.touches[0].clientX;
  }, { passive: true });
  window.addEventListener('touchmove', (event) => {
    if (startY === null) return;
    const by = event.touches[0].clientY - startY;
    if (!pulling) {
      if (by < -4 || Math.abs(event.touches[0].clientX - startX) > Math.abs(by)) { startY = null; return; }
      if (by < 6) return;
      pulling = true;
    }
    if (event.cancelable) event.preventDefault();
    pull(Math.max(0, by - 6));
  }, { passive: false });
  window.addEventListener('touchend', () => { if (startY !== null) { startY = null; letGo(); } });
  window.addEventListener('touchcancel', () => { startY = null; pulled = Math.min(pulled, FAR); letGo(); });
  let wheelAt = 0;
  let wheelBlocked = false;
  let wheelRest;
  window.addEventListener('wheel', (event) => {
    const now = performance.now();
    // A scroll that began lower down only brings the page to its top.
    if (now - wheelAt > 220) wheelBlocked = window.scrollY > 0;
    wheelAt = now;
    if (!free() || wheelBlocked || event.ctrlKey || (event.deltaY >= 0 && !pulled)) return;
    if (event.cancelable) event.preventDefault();
    pull(Math.max(0, pulled - event.deltaY * (event.deltaMode ? 16 : 1) * 0.35));
    clearTimeout(wheelRest);
    if (pulled > FAR) letGo(); else wheelRest = setTimeout(letGo, 260);
  }, { passive: false });

  return { rest, on: () => busy || Boolean(open) };
}
