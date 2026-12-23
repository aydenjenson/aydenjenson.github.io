// Project page player.
//   data-mode="file"     a film hosted on the site: plays on arrival (muted).
//                        The site's own controls are the line under the film;
//                        nothing sits on the picture.
//   data-mode="youtube"  poster + play button; pressing it loads the standard
//                        YouTube player. We never draw anything over that player.
//
// The Video page also uses this when a title in the list becomes the film
// (work.js): setupFilm() returns a function that switches everything off again.
import { $, clamp, clock, reduced, ticker } from './util.js';

export default function initFilm() {
  const root = $('[data-film]');
  if (!root) return;
  setupFilm(root);
  // Close goes back to the page the picture grew out of (a card on the home page), else to the list.
  const close = $('[data-film-close]', root);
  if (close) {
    close.addEventListener('click', (event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      let grown = null;
      try { grown = JSON.parse(sessionStorage.getItem('aj-grow')); } catch { /* storage blocked */ }
      const from = document.referrer ? new URL(document.referrer) : null;
      if (!grown || !from || from.origin !== location.origin || grown.to !== location.pathname || from.pathname !== grown.from || /^\/work\/./.test(grown.from)) return;
      event.preventDefault();
      history.back();
    });
  }
}

/** Wire up one film. `play: false` leaves starting it to the caller. */
export function setupFilm(root, { play = true } = {}) {
  return root.dataset.mode === 'youtube' ? setupYouTube(root) : setupFile(root, play);
}

/* ----------------------------------------------------------------- YouTube ---- */

function setupYouTube(root) {
  const button = $('[data-film-play]', root);
  const holder = $('[data-film-embed]', root);
  if (!button || !holder) return () => {};

  button.addEventListener('click', () => {
    // Anything of ours on the picture goes first, so nothing is ever over the player.
    root.dispatchEvent(new CustomEvent('film:youtube'));
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(holder.dataset.yt)}?autoplay=1&rel=0&playsinline=1`;
    iframe.title = holder.dataset.title || 'Video';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    holder.append(iframe);
    root.classList.add('is-started');
    iframe.focus();
  }, { once: true });
  return () => holder.replaceChildren();
}

/* ------------------------------------------------------------- hosted film ---- */

function setupFile(root, play) {
  const stage = $('[data-film-stage]', root);
  const frame = $('[data-film-frame]', root);
  const video = $('[data-film-video]', root);
  if (!stage || !video) return () => {};

  const off = new AbortController();
  const on = (target, type, fn, options) => target.addEventListener(type, fn, { ...options, signal: off.signal });

  const toggleBtn = $('[data-film-toggle]', root);
  const muteBtn = $('[data-film-mute]', root);
  const fsBtn = $('[data-film-fs]', root);
  const timeEl = $('[data-film-time] span', root);
  const progress = $('[data-film-progress]', root);

  // Our controls take over from the browser's.
  video.controls = false;
  video.muted = true;
  video.loop = true;
  video.setAttribute('muted', '');

  let idleTimer;
  let hadSound = false;
  let pausedByScroll = false;
  const isFull = () => document.fullscreenElement === stage;

  const label = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  function render() {
    label(toggleBtn, video.paused ? 'Play' : 'Pause');
    if (muteBtn) {
      muteBtn.classList.toggle('is-on', !video.muted);
      muteBtn.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Turn sound off');
    }
    label(fsBtn, isFull() ? 'Exit' : 'Full screen');
    if (video.paused) wake();
  }

  /** Full screen only: the line lies over the film there, so it fades while nothing moves. */
  function wake() {
    root.classList.remove('is-idle');
    clearTimeout(idleTimer);
    if (isFull() && !video.paused) idleTimer = setTimeout(() => root.classList.add('is-idle'), 2600);
  }

  function togglePlay() {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }
  function toggleSound() {
    video.muted = !video.muted;
    if (!video.muted) hadSound = true;
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iPhone
  }

  if (toggleBtn) on(toggleBtn, 'click', togglePlay);
  if (muteBtn) on(muteBtn, 'click', toggleSound);
  if (fsBtn) on(fsBtn, 'click', toggleFullscreen);

  // Clicking the picture: the first click starts it over with sound, later clicks pause and play.
  on(frame, 'click', () => {
    if (hadSound || !video.muted) { togglePlay(); return; }
    toggleSound();
    video.currentTime = 0;
    video.play().catch(() => {});
  });

  ['play', 'pause', 'volumechange'].forEach((type) => on(video, type, render));
  on(document, 'fullscreenchange', () => { render(); wake(); });
  ['pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach((type) => on(stage, type, wake, { passive: true }));

  /* Progress line: click or drag to seek, arrow keys when focused */
  const nudge = (by) => { video.currentTime = clamp(video.currentTime + by, 0, video.duration || 0); };
  if (progress) {
    const seekTo = (clientX) => {
      const rect = progress.getBoundingClientRect();
      if (video.duration && rect.width) video.currentTime = clamp((clientX - rect.left) / rect.width, 0, 1) * video.duration;
    };
    let dragging = false;
    on(progress, 'pointerdown', (event) => {
      dragging = true;
      try { progress.setPointerCapture(event.pointerId); } catch { /* the pointer is already gone */ }
      seekTo(event.clientX);
    });
    on(progress, 'pointermove', (event) => { if (dragging) seekTo(event.clientX); });
    ['pointerup', 'pointercancel'].forEach((type) => on(progress, type, () => { dragging = false; }));
  }

  const stopTicker = ticker.add(() => {
    const duration = video.duration || 0;
    const ratio = duration ? video.currentTime / duration : 0;
    if (timeEl) label(timeEl, clock(video.currentTime));
    if (!progress) return;
    progress.style.setProperty('--p', ratio.toFixed(4));
    const percent = String(Math.round(ratio * 100));
    if (progress.getAttribute('aria-valuenow') !== percent) progress.setAttribute('aria-valuenow', percent);
  });

  /* Keyboard: space/K play, M mute, F fullscreen, arrows seek */
  on(document, 'keydown', (event) => {
    if (event.target.closest?.('input, textarea, select, [contenteditable]') || event.metaKey || event.ctrlKey || event.altKey) return;
    if (stage.getBoundingClientRect().bottom < window.innerHeight * 0.4) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'k') { if (event.target.closest?.('button, a')) return; event.preventDefault(); togglePlay(); }
    else if (key === 'm') toggleSound();
    else if (key === 'f') toggleFullscreen();
    else if (key === 'arrowright') nudge(5);
    else if (key === 'arrowleft') nudge(-5);
    else return;
    wake();
  });

  /* Scrolled down to the credits: pause a film that has sound, resume on return */
  let watcher = null;
  if ('IntersectionObserver' in window) {
    watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !video.paused && !video.muted) { video.pause(); pausedByScroll = true; }
      else if (entry.isIntersecting && pausedByScroll) { pausedByScroll = false; video.play().catch(() => {}); }
    }, { threshold: 0.3 });
    watcher.observe(stage);
  }

  if (play && !reduced) video.play().catch(() => {}).finally(render);
  render();

  return () => {
    off.abort();
    stopTicker();
    clearTimeout(idleTimer);
    if (watcher) watcher.disconnect();
    video.pause();
  };
}
