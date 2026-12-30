// Home page: full-screen reel with project titles scattered over it, then the
// scrolling sections (statement, selected work, before and after, services, stills, about).
//
// How the hero behaves (see src/assets/js/home.js):
//   hover a title   a blurred strip of that project slides in from the side the title is on
//   click a title   the project opens full screen, sharpens and plays; the title becomes "See project"
//   click the name  back to the reel
import { filmGate, burn, inset, ROW, PHONE } from '../lib/gate.js';
import { esc, html, clock } from '../lib/html.js';
import { chars, spread, titleText, socialLinks, projectAttrs, posterImg, loopVideo, picture, sectionHead, cta, gradeSection, ARROW } from './components.js';
import { businessLd, personLd, websiteLd } from '../lib/seo.js';

// The hero is a grid of 3 columns x 2 rows; each cell holds one title.
const HERO_TITLES = 6;

// A phone held upright: its first picture is the upright one, like its footage (home.js).
const UPRIGHT = '(max-width: 500px) and (orientation: portrait)';

// "Selected work" shows up to six films, two to a row.
const CARDS = 6;

/**
 * The film border over a card: one drawn for its place in a row, and one for phones,
 * where every card is as wide as the screen and an upright one is trimmed to 4:5 (main.css).
 * `shapes` is the sum of the shapes in its row, so ROW / shapes is how tall the row is.
 */
const shape = (p) => p.poster.width / p.poster.height;
const sizes = (p, shapes) => ({
  row: [(ROW * shape(p)) / shapes, ROW / shapes],
  phone: [PHONE, PHONE / (p.orientation === 'portrait' ? 0.8 : shape(p))],
});
const gateStyle = ({ row, phone }, i) => `--in:${inset(...row)};--in-phone:${inset(...phone)};--burn:${burn(...row, i)};--burn-phone:${burn(...phone, i)}`;
const gate = (p, { row, phone }) => `<span class="gate" aria-hidden="true">${filmGate(...row, p.slug)}${filmGate(...phone, p.slug, 'gate__edge--phone')}</span>`;

/** Image shown for a project before its loop plays: the loop's first frame, else its poster. */
const still = (p) => p.loop?.still || p.poster.src;
const stillSmall = (p) => p.loop?.stillSmall || p.poster.thumb || p.poster.src;

export function homePage(ctx) {
  const { site } = ctx;
  // The six titles over the reel: the list in site.json (home.heroProjects), or
  // the featured projects when that list is empty. Top row first, left to right.
  const chosen = (site.home.heroProjects || []).map((slug) => ctx.projects.find((p) => p.slug === slug)).filter(Boolean);
  const heroProjects = (chosen.length ? chosen : ctx.featured).slice(0, HERO_TITLES);
  const reel = ctx.projects.find((p) => p.slug === site.home.reelProject) || heroProjects[0];
  // The "Selected work" cards further down: the list in site.json (home.workProjects),
  // in that order, or the projects marked "featured": true when that list is empty.
  const picked = (site.home.workProjects || []).map((slug) => ctx.projects.find((p) => p.slug === slug)).filter(Boolean);
  const cards = (picked.length ? picked : ctx.featured).slice(0, CARDS);
  // home.photoStrip lists the photos in the strip, in order. Without it the first ten are used.
  const strip = (site.home.photoStrip || []).map((id) => ctx.photos.find((p) => p.id === id)).filter(Boolean);
  const stills = strip.length ? strip : ctx.photos.slice(0, 10);
  const portrait = ctx.media.about.portrait;

  const hero = html`
<section class="hero" data-hero aria-label="Featured work">
  <div class="hero__media" aria-hidden="true">
    <div class="hero__reel" data-hero-reel data-loop="${esc(reel.loop?.sd || '')}" data-loop-hd="${esc(reel.loop?.hd || '')}" data-loop-tall="${esc(reel.loop?.tall || '')}">
      <picture>${reel.loop?.tallStill ? html`<source media="${UPRIGHT}" srcset="${esc(reel.loop.tallStill)}">` : ''}<img class="hero__img" src="${esc(still(reel))}" alt="" fetchpriority="high" decoding="async"></picture>
    </div>
    ${heroProjects.map((p) => html`
    <div class="hero__layer" data-hero-layer="${esc(p.slug)}" data-loop="${esc(p.loop?.sd || '')}" data-loop-hd="${esc(p.loop?.hd || '')}" data-loop-tall="${esc(p.loop?.tall || '')}" data-still="${esc(still(p))}">
      <img class="hero__img" data-src="${esc(stillSmall(p))}" alt="" decoding="async">
    </div>`)}
    <div class="hero__dim"></div>
  </div>
  <div class="hero__bar hero__bar--top" aria-hidden="true"></div>
  <div class="hero__bar hero__bar--bottom" aria-hidden="true"></div>

  <h1 class="hero__title">
    <button class="hero__name" type="button" data-hero-name aria-label="${esc(site.name)}. Show the reel">${chars(site.name)}</button>
    <span class="hero__role">${spread(site.home.nameLine?.length ? site.home.nameLine : [site.role])}</span>
  </h1>
  <div class="hero__lens" data-hero-lens aria-hidden="true"></div>

  <div class="hero__grid" data-hero-grid>
    ${heroProjects.map((p, i) => html`
    <div class="hero__cell">
      <div class="hero__item" data-hero-item data-project="${esc(p.slug)}" style="--n:${i}">
        <button class="hero__link hover-blur" type="button" data-hero-link>${chars(p.title.replace(/ - /g, ' - '))}</button>
        <a class="hero__see hover-blur" href="${p.url}" data-hero-see tabindex="-1" aria-label="See project: ${esc(p.title)}"><span aria-hidden="true">${chars('See project')}</span></a>
      </div>
    </div>`)}
  </div>

  <div class="hero__foot">
    <a class="hero__scroll hover-blur" href="#intro">${chars('Scroll')}</a>
    <a class="hero__reel-link hover-blur" href="${reel.url}">
      <span class="hero__reel-dot" aria-hidden="true"></span>${chars('Play reel')}${reel.duration ? `<span class="hero__reel-time">${clock(reel.duration)}</span>` : ''}
    </a>
    ${socialLinks(site, { cls: 'hero__social' })}
  </div>
</section>`;

  // The tagline is one line. Each word is its own span because they arrive one after
  // another when it is scrolled to, with "worth" last and in bold (home.js and main.css).
  const statement = html`
<section class="statement" id="intro" data-statement aria-label="Introduction">
  <p class="statement__text">${String(site.home.statement || '').split(/\s+/).filter(Boolean).map((w) => `<span class="word${/^worth$/i.test(w) ? ' word--late' : ''}">${esc(w)}</span>`).join(' ')}</p>
</section>`;

  // Even rows: two films at a time, each row one height (main.css, "Selected Work").
  const rows = [];
  for (let i = 0; i < cards.length; i += 2) rows.push(cards.slice(i, i + 2));
  const selected = html`
<section class="selected" aria-labelledby="selected-title">
  ${sectionHead({ title: site.home.workHeading, id: 'selected-title', link: { href: '/work/', label: 'All work' } })}
  <div class="selected__rows">
    ${rows.map((row) => html`
    <div class="selected__row">
    ${row.map((p) => {
    const size = sizes(p, row.reduce((sum, q) => sum + shape(q), 0));
    return html`
    <article class="card card--${p.orientation}" style="--r:${shape(p).toFixed(4)}">
      <a class="card__link" href="${p.url}" ${projectAttrs(p)}>
        <div class="card__media" style="${gateStyle(size, cards.indexOf(p))}" data-light data-grow>
          <div class="card__film${p.ownBorder ? ' card__film--zoom' : ''}">
            ${posterImg(p, { cls: 'card__img' })}
            ${loopVideo(p, { mode: 'view' })}
          </div>
          ${gate(p, size)}
          <span class="brackets" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        </div>
        <h3 class="card__title">${titleText(p.title)}</h3>
        <p class="card__kind">${esc(p.kind)} | ${p.year}</p>
      </a>
    </article>`; })}
    </div>`)}
  </div>
</section>`;

  // The color grading slider appears once media/grades/ holds a pair.
  const grade = gradeSection(ctx, { title: site.home.gradeHeading || 'Color Grading Showcase', text: site.home.gradeText });

  const services = html`
<section class="svc-teaser" aria-labelledby="svc-title">
  ${sectionHead({ title: site.home.servicesHeading, id: 'svc-title', link: { href: '/services/', label: 'Services' } })}
  <ul class="svc-list">
    ${site.services.items.map((s, i) => {
      // A small picture opens up inside the row on hover (it does not follow the pointer).
      const project = ctx.projects.find((p) => p.slug === s.project);
      const thumb = project ? (project.poster.thumb || project.poster.src) : (stills[0]?.sources[0]?.src || '');
      return html`
    <li class="svc" data-reveal style="--d:${i * 60}ms">
      <a class="svc__link" href="${s.href || `/services/#${s.slug}`}">
        <span class="svc__title">${esc(s.title)}</span>
        <span class="svc__summary">${esc(s.summary)}</span>
        <span class="svc__thumb" aria-hidden="true">${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" decoding="async">${project ? loopVideo(project) : ''}` : ''}</span>
        <span class="svc__arrow" aria-hidden="true">${ARROW}</span>
      </a>
    </li>`;
    })}
  </ul>
</section>`;

  // The line of text under the photos is optional
  // (site.json -> home.photoText; empty means none).
  const photoText = String(site.home.photoText || '').trim();
  const stillsSection = stills.length ? html`
<section class="stills${photoText ? '' : ' stills--bare'}" aria-labelledby="stills-title">
  ${sectionHead({ title: site.home.photoHeading, id: 'stills-title', link: { href: '/photography/', label: 'Photography' } })}
  <div class="stills__viewport">
    <div class="stills__track" data-stills>
      ${stills.map((img, i) => html`
      <a class="stills__item" href="/photography/" style="--ar:${(img.width / img.height).toFixed(4)}" tabindex="${i === 0 ? 0 : -1}" aria-label="Open the photography page">
        ${picture(img, { alt: img.alt, sizes: '(min-width: 900px) 34vw, 70vw' })}
      </a>`)}
    </div>
  </div>
  ${photoText ? `<p class="stills__text" data-reveal>${esc(photoText)}</p>` : ''}
</section>` : '';

  const about = html`
<section class="about-teaser" aria-labelledby="about-teaser-title">
  ${portrait ? html`
  <figure class="about-teaser__img" data-reveal="clip">
    <div data-parallax="0.06">${picture(portrait, { alt: site.about.portraitAlt, sizes: '(min-width: 900px) 36vw, 90vw' })}</div>
  </figure>` : ''}
  <div class="about-teaser__text">
    <h2 class="about-teaser__title" id="about-teaser-title" data-reveal="rise">${esc(site.home.aboutHeading)}</h2>
    <p data-reveal>${esc(site.home.aboutText || site.about.bio[0])}</p>
    <a class="link-arrow hover-blur" href="/about/">${chars('About Ayden')}<span class="link-arrow__icon" aria-hidden="true">${ARROW}</span></a>
  </div>
</section>`;

  return {
    path: '/',
    id: 'home',
    nav: 'home',
    title: site.seo.homeTitle,
    description: site.seo.description,
    // The name's font is only used on this page, so it is only fetched early here.
    preload: [
      { href: '/assets/fonts/Marcellus-Regular.ttf', as: 'font', type: 'font/ttf' },
      ...(reel.loop?.tallStill
        ? [{ href: reel.loop.tallStill, as: 'image', media: UPRIGHT, fetchpriority: 'high' }, { href: still(reel), as: 'image', media: `not all and ${UPRIGHT}`, fetchpriority: 'high' }]
        : [{ href: still(reel), as: 'image', fetchpriority: 'high' }]),
    ],
    jsonld: [websiteLd(ctx), businessLd(ctx), personLd(ctx)],
    content: [hero, statement, selected, grade, services, stillsSection, about, cta(ctx)].join('\n'),
  };
}
