// Page backgrounds Ayden asked to see (2026-12-25): "I want to see what gray or Smokey black background would look like".
// /lab/backgrounds/ shows the real pages of the preview in a frame, with a button for each background. Nothing in src/
// changes: the colors are put into the frame from here. When he picks one, set --bg, --bg-2, --fg-dim, --fg-faint, and
// --line in main.css, the 13, 10, 8 fades of the menu bar and theme-color in layout.js, and take this file out.
// bg, bg2: page and panels. dim, faint, line: how strong the quiet text and the lines are, raised so each stays readable.
import { html } from '../src/lib/html.js';
import { labPage } from './shared.js';

export const BACKGROUNDS = [
  { name: 'Now', bg: [13, 10, 8], bg2: [23, 18, 15], dim: 0.6, faint: 0.34, line: 0.14 },
  { name: 'Smoky Black', bg: [21, 20, 19], bg2: [31, 29, 28], dim: 0.62, faint: 0.35, line: 0.15 },
  { name: 'Charcoal', bg: [30, 29, 28], bg2: [40, 39, 37], dim: 0.64, faint: 0.36, line: 0.16 },
  { name: 'Ash', bg: [42, 41, 40], bg2: [53, 52, 50], dim: 0.69, faint: 0.39, line: 0.18 },
  { name: 'Gray', bg: [59, 58, 57], bg2: [71, 70, 68], dim: 0.76, faint: 0.44, line: 0.21 },
];
const PAGES = [['Home', '/'], ['Selected Work', '/#work'], ['Film page', '/work/seraphim-studios/'], ['Photo', '/photography/'], ['About', '/about/'], ['Contact', '/contact/']];

export const backgroundCss = ({ bg, bg2, dim, faint, line }) => {
  const c = bg.join(','), fg = '236,231,223';
  return `:root{--bg:rgb(${c});--bg-2:rgb(${bg2.join(',')});--fg-dim:rgba(${fg},${dim});--fg-faint:rgba(${fg},${faint});--line:rgba(${fg},${line})}`
    + `.title-rest{color:rgba(${fg},${dim});opacity:1}.nav::before{background:linear-gradient(to bottom,rgba(${c},.72),rgba(${c},0))!important}.menu-open .menu{background:rgba(${c},.82)!important}`;
};

export function backgroundsPage() {
  const content = html`
<style>
html, body { overflow: hidden; } .nav, .grain { display: none !important; }
.bgs { position: fixed; inset: 0; z-index: 200; display: flex; flex-direction: column; background: #000; font: 500 14px var(--sans); }
.bgs__row { display: flex; gap: 6px; overflow-x: auto; padding: 8px 10px; flex: none; scrollbar-width: none; }
.bgs__row button { flex: none; padding: 9px 13px; border: 1px solid rgba(236,231,223,.25); color: #ece7df; }
.bgs__row button[aria-pressed="true"] { background: #ece7df; color: #0d0a08; }
.bgs iframe { flex: 1; width: 100%; border: 0; background: #0d0a08; }
</style>
<div class="bgs">
  <div class="bgs__row" data-bgs>${BACKGROUNDS.map((b, i) => `<button type="button" data-css="${backgroundCss(b)}" aria-pressed="${i === 1}">${b.name}</button>`)}</div>
  <div class="bgs__row" data-pages>${PAGES.map(([name, href], i) => `<button type="button" data-href="${href}" aria-pressed="${i === 1}">${name}</button>`)}</div>
  <iframe title="The page" src="/#work"></iframe>
</div>
<script type="module">
const frame = document.querySelector('.bgs iframe'), bgs = document.querySelector('[data-bgs]'), pages = document.querySelector('[data-pages]');
const press = (row, b) => row.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
const paint = () => { const d = frame.contentDocument; if (!d || !d.head) return; let s = d.getElementById('bgs'); if (!s) { s = d.createElement('style'); s.id = 'bgs'; d.head.append(s); } s.textContent = bgs.querySelector('[aria-pressed="true"]').dataset.css; };
bgs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { press(bgs, b); paint(); } });
pages.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; press(pages, b); const to = b.dataset.href; if (to.includes('#') && frame.contentWindow.location.pathname === '/') frame.contentDocument.querySelector('.selected').scrollIntoView(); else frame.src = to; });
frame.addEventListener('load', () => { paint(); if (pages.querySelector('[aria-pressed="true"]').dataset.href === '/#work') frame.contentDocument.querySelector('.selected')?.scrollIntoView({ behavior: 'instant' }); });
</script>`;
  return labPage({ path: '/lab/backgrounds/', title: 'Backgrounds | Preview only', footer: false, content });
}
