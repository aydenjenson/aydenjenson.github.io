// One page per project: the film with nothing on top of it, one line of controls
// under it, then the title, end credits, a few stills and the next film.
//
// Two kinds of playback:
//   "file"    the film is hosted on the site (media/films/<slug>.mp4). It plays
//             on arrival, and the line under it is the site's own controls.
//             With "play": "click" in projects.json it waits behind a play button
//             and starts with sound. With "quietStart": 8.78 the silent playing
//             begins at that second, and turning the sound on starts it from the top.
//   "youtube" the film lives on YouTube. The page shows the poster and a play
//             button, with the project's silent loop playing behind it when
//             there is one; pressing it loads the normal YouTube player. Nothing is
//             ever drawn on top of the YouTube player (their terms require that).
//
// The Video page (assets/js/work.js) fetches this page and shows everything
// inside [data-film-page] in place, so the list can become the film. Keep that
// wrapper around the whole page.
import { esc, html, clock, linkify } from '../lib/html.js';
import { chars, titleText, projectAttrs, posterImg, loopVideo, picture, cta, ARROW, ARROW_LEFT, SPEAKER } from './components.js';
import { breadcrumbLd, videoLd } from '../lib/seo.js';
import { youtubeWatchUrl } from '../lib/youtube.js';

export function filmPage(ctx, p) {
  const { site } = ctx;
  const i = ctx.projects.indexOf(p);
  const next = ctx.projects[(i + 1) % ctx.projects.length];
  const mode = p.film ? 'file' : 'youtube';
  const waits = mode === 'file' && p.play === 'click';
  // A YouTube film's silent loop (when it has one) plays behind the play button.
  const opening = mode === 'youtube' ? (p.loop?.hd || p.loop?.sd || '') : '';
  const button = html`
      <button class="film__play" type="button" data-film-play aria-label="Play ${esc(p.title)}">
        <span class="film__play-icon" aria-hidden="true"></span>
        <span class="film__play-label">Play film${p.duration ? ` <span>${clock(p.duration)}</span>` : ''}</span>
      </button>`;

  // End credits: the jobs first, then the people, then the facts about the film.
  // Ayden's name is left out on purpose (his choice, 2026-12-23): only the jobs
  // the project already lists are shown. A row is left out when there is nothing
  // for it, and a "Note" is a sentence of its own under the credits.
  const people = (p.credits || []).filter((x) => x.label !== 'Note');
  const notes = (p.credits || []).filter((x) => x.label === 'Note');
  const groups = [
    [p.role && ['Role', p.role.split(/,\s*/).map(esc).join('<br>')]],
    [p.client && ['Client', p.client.split(' | ').map(linkify).join('<br>')], ...people.map((x) => [esc(x.label).replaceAll('/', '/<wbr>'), linkify(x.value)])],
    [
      ['Type', esc(p.kind)],
      p.camera && ['Camera', esc(p.camera)],
      ['Year', p.year],
      p.duration && ['Length', clock(p.duration)],
    ],
  ].map((rows) => rows.filter(Boolean)).filter((rows) => rows.length);

  // Ayden does not take on wedding films any more, so those projects carry
  // "inquiries": false and their pages don't invite one.
  const invite = p.inquiries !== false && site.work.categories.find((x) => x.id === p.category)?.inquiries !== false;

  const frame = mode === 'file'
    ? html`
      <video class="film__video" data-film-video src="${esc(p.film.src)}" poster="${esc(p.poster.src)}" playsinline preload="metadata" controls></video>${waits ? html`${button}
      <noscript><style>.film__play { display: none; }</style></noscript>` : ''}`
    : html`
      ${posterImg(p, { lazy: false, cls: 'film__poster', alt: `Still from ${p.title}` })}
      <div class="film__embed" data-film-embed data-yt="${esc(p.ytId)}" data-title="${esc(p.title)}"></div>${button}
      <noscript><a class="film__noscript" href="${youtubeWatchUrl(p.ytId)}">Watch &ldquo;${esc(p.title)}&rdquo; on YouTube</a></noscript>`;

  // The words in the line are plain text: film.js changes them (Play / Pause, Full screen / Exit).
  // Sound is a drawn speaker, with a line through it while the film is silent.
  const line = mode === 'file'
    ? html`
      <button type="button" data-film-toggle>Play</button>
      <span class="film__time" data-film-time><span>0:00</span><span> / ${clock(p.duration)}</span></span>
      <div class="film__progress" data-film-progress role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="film__progress-mark"></span></div>
      <button class="film__sound" type="button" data-film-mute aria-label="Turn sound on">${SPEAKER}</button>
      <button type="button" data-film-fs>Full screen</button>`
    : '';

  const content = html`
<div class="film-page" data-film-page>
<article class="film film--${mode} film--${p.orientation}" data-film data-mode="${mode}"${waits ? ' data-waits' : ''}${opening ? ` data-opening="${esc(opening)}" data-opening-sd="${esc(p.loop.sd || opening)}"` : ''}${mode === 'file' && Number(p.quietStart) ? ` data-quiet-start="${Number(p.quietStart)}"` : ''} style="--ar:${p.ratio}">
  <div class="film__stage" data-film-stage>
    <div class="film__frame" data-film-frame>${frame}
    </div>
    <div class="film__line">
      <a class="film__back" href="/work/" data-film-close>${ARROW_LEFT}All films</a>${line}
    </div>
  </div>

  <div class="film__text">
    <header class="film__intro">
      <h1 class="film__title">${titleText(p.title)}</h1>
      ${p.description ? `<p>${esc(p.description)}</p>` : ''}
    </header>
    <dl class="credits">
      ${groups.map((rows) => rows.map(([label, value], n) => `<div${n === 0 ? ' class="credits__first"' : ''}><dt>${label}</dt><dd>${value}</dd></div>`).join(''))}
    </dl>
    ${notes.map((x) => `<p class="film__note">${linkify(x.value)}</p>`)}
    ${p.ytId || invite ? html`
    <p class="film__links">
      ${p.ytId ? `<a class="link-arrow hover-blur" href="${youtubeWatchUrl(p.ytId)}" target="_blank" rel="noopener">${chars('Watch on YouTube')}<span class="link-arrow__icon" aria-hidden="true">${ARROW}</span></a>` : ''}
      ${invite ? `<a class="link-arrow hover-blur" href="/contact/">${chars('Create something like this')}<span class="link-arrow__icon" aria-hidden="true">${ARROW}</span></a>` : ''}
    </p>` : ''}
    ${p.stills.length ? html`
    <div class="film__stills film__stills--${p.orientation}">
      ${p.stills.map((img, n) => picture(img, { alt: `Still ${n + 1} from ${p.title}`, sizes: p.orientation === 'portrait' ? '(min-width: 901px) 24vw, 48vw' : '(min-width: 901px) 48vw, 96vw' }))}
    </div>` : ''}

    <a class="next" href="${next.url}" ${projectAttrs(next)}>
      <span class="next__text">
        <span class="label">Next film</span>
        <span class="next__title">${titleText(next.title)}</span>
      </span>
      <span class="next__media next__media--${next.orientation}" data-grow style="--ar:${next.orientation === 'portrait' ? 0.8 : (next.poster.width / next.poster.height).toFixed(4)}">${posterImg(next, { cls: 'next__img' })}${loopVideo(next, { mode: 'view' })}</span>
    </a>
  </div>
</article>
${cta(ctx, { small: true })}
</div>`;

  // Search results show roughly 60 characters of title and 155 of description.
  // The description is Ayden's own sentence about the project plus a credit. When
  // that is too long the credit is shortened before his sentence is given up. A
  // project can also carry a shorter sentence written for search ("seoDescription"
  // in projects.json); the sentence shown on the page itself never changes.
  const place = `${site.location.city}, ${site.location.region}`;
  const credit = `${p.kind} by ${site.name}, ${place}.`;
  const shortCredit = `By ${site.name}, ${place}.`;
  const firstSentence = (p.description || '').split(/(?<=[.!?])\s+/)[0] || '';
  const description = [
    p.seoDescription && `${p.seoDescription} ${shortCredit}`,
    p.description && `${p.description} ${credit}`,
    firstSentence && `${firstSentence} ${credit}`,
    p.description && `${p.description} ${shortCredit}`,
    firstSentence && `${firstSentence} ${shortCredit}`,
  ]
    .filter(Boolean)
    .find((text) => text.length <= 155)
    || `${p.title}: ${p.kind.toLowerCase()} by ${site.name}, videographer and cinematographer in ${place}.`;
  // The fullest version that fits; a long "Name - What it is" title falls back to the name alone.
  // The type is left out when the title already says it ("2025 Showreel", "OxCB - Event Promotion").
  const shortName = p.title.split(' - ')[0];
  const says = p.title.toLowerCase().includes(p.kind.toLowerCase());
  const titles = [
    !says && `${p.title} | ${p.kind} by ${site.seo.titleSuffix}`,
    `${p.title} | ${site.seo.titleSuffix}`,
    !says && `${shortName} | ${p.kind} by ${site.seo.titleSuffix}`,
    `${shortName} | ${site.seo.titleSuffix}`,
  ].filter(Boolean);
  const title = titles.find((t) => t.length <= 60) || titles[titles.length - 1];

  return {
    path: p.url,
    id: 'film',
    nav: 'work',
    title,
    description,
    image: p.poster.src,
    ogType: 'video.other',
    preload: [{ href: p.poster.src, as: 'image', fetchpriority: 'high' }],
    jsonld: [
      videoLd(ctx, p),
      breadcrumbLd(ctx, [{ name: 'Home', path: '/' }, { name: 'Work', path: '/work/' }, { name: p.title, path: p.url }]),
    ],
    content,
  };
}
