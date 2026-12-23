// Effects Ayden asked to see working before he chooses (2026-12-22). None of
// this is on the site: it is a copy of the home page and of the Photography
// page with a small bar for switching between the choices.
//
//   /lab/home/    the opening effect on or off (the tagline was settled on 2026-12-23)
//   /lab/photo/   photos that develop as they scroll in, on or off
//
// The choice is in the address (?open=2), and the bar reloads the page
// so the opening plays from the start. All of it lives in this file and in
// lab/assets/tryouts.css + tryouts.js, so dropping an idea means deleting it here.
import { esc, html } from '../src/lib/html.js';
import { homePage } from '../src/pages/home.js';
import { photographyPage } from '../src/pages/photography.js';

// Runs before the first paint. The effects only start from their "undeveloped"
// look when this has run, scripts are on, and the visitor has not asked for less motion.
const head = html`
<link rel="stylesheet" href="/lab-assets/tryouts.css">
<script>
(function (d) {
  var q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (q.get('open') === '2' && !calm) { d.classList.add('try-open'); d.classList.remove('first-visit'); }
  else if (q.has('open')) d.classList.add('first-visit');
  if (q.get('develop') !== '1' && !calm) d.classList.add('try-develop');
})(document.documentElement);
</script>`;

const group = (key, label, options) => html`
  <div class="try__group" role="group" aria-label="${esc(label)}"><span>${esc(label)}</span>
    ${options.map((o, i) => `<button type="button" data-try="${key}" data-value="${i + 1}">${esc(o)}</button>`)}
  </div>`;

const bar = (groups) => html`
<div class="try" data-try-bar>
  ${groups}
  <button type="button" data-try-replay>Play again</button>
  <button type="button" data-try-hide>Hide</button>
</div>
<script type="module" src="/lab-assets/tryouts.js"></script>`;

const copy = (page, path, title, groups) => ({
  ...page, path, title, head, noindex: true, jsonld: [], description: 'Design options. Local preview only.',
  content: page.content + bar(groups),
});

export function tryoutPages(ctx) {
  return [
    copy(homePage(ctx), '/lab/home/', 'Try it: home page', [
      group('open', 'Opening', ['1 Now', '2 Color grade']),
    ].join('')),
    copy(photographyPage(ctx), '/lab/photo/', 'Try it: photos', group('develop', 'Photos', ['1 Now', '2 Develop'])),
  ];
}
