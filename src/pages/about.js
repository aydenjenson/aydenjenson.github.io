// About page: portrait, bio, a few facts and the client list.
import { esc, html, clock } from '../lib/html.js';
import { chars, picture, posterImg, cta, ARROW } from './components.js';
import { breadcrumbLd, personLd } from '../lib/seo.js';
import { youtubeWatchUrl } from '../lib/youtube.js';

export function aboutPage(ctx) {
  const { site } = ctx;
  const a = site.about;
  const portrait = ctx.media.about[a.portrait?.split('/').pop() || 'portrait'] || ctx.media.about.portrait;
  const clients = a.clients || [];
  // A name opens a project page only where Ayden has confirmed that link
  // ("clientLinks" in site.json: name, then the project's slug). Every other
  // name is plain text. The second copy of the strip exists only to make the
  // loop seamless, so its links are kept out of the keyboard's tab order.
  const clientLinks = a.clientLinks || {};
  // A brand with a clean logo file ("clientLogos" in site.json: name, then the
  // file in media/logos/) shows the logo in white; the rest stay as text. The
  // height comes from the logo's shape, so a long one and a tall one cover about
  // the same area and look the same size.
  const clientLogos = a.clientLogos || {};
  const logo = (name) => {
    const l = ctx.media.logos[clientLogos[name]];
    if (!l) return '';
    const h = (1.8 / Math.sqrt(l.width / l.height)).toFixed(3);
    const shaded = /-shaded\.\w+$/.test(clientLogos[name]) ? ' clients__logo--shaded' : ''; // keeps its own grays
    return `<img class="clients__logo${shaded}" src="${l.src}" alt="${esc(name)}" width="${l.width}" height="${l.height}" style="--h:${h}" decoding="async">`;
  };
  const client = (name, { copy = false } = {}) => {
    const p = ctx.projects.find((x) => x.slug === clientLinks[name]);
    return p
      ? `<li><a class="hover-blur" href="${p.url}"${copy ? ' tabindex="-1"' : ''}>${logo(name) || chars(name)}</a></li>`
      : `<li>${logo(name) || esc(name)}</li>`;
  };

  // The reel under the bio ("reel" in site.json: a project's slug). It works like
  // a YouTube film on its own page: a still and a play button, and nothing loads
  // from YouTube until it is pressed (film.js).
  const reel = ctx.projects.find((p) => p.slug === a.reel && p.ytId);

  const content = html`
<section class="about">
  <header class="page-head page-head--about">
    <h1 class="page-title" data-reveal="rise">${esc(a.heading)}</h1>
    <p class="page-lead" data-reveal>${esc(a.lead)}</p>
  </header>

  <div class="about__grid">
    ${portrait ? html`
    <figure class="about__portrait" data-reveal="clip">
      <div data-parallax="0.07">${picture(portrait, { alt: a.portraitAlt, sizes: '(min-width: 900px) 38vw, 92vw', lazy: false })}</div>
    </figure>` : ''}

    <div class="about__col about__col--bio">
      <h2 class="label">Bio</h2>
      ${a.bio.map((p, i) => `<p${i === 0 ? ' class="about__lead"' : ''} data-reveal>${esc(p)}</p>`)}
      <p data-reveal><a class="link-arrow hover-blur" href="/contact/">${chars('Get in touch')}<span class="link-arrow__icon" aria-hidden="true">${ARROW}</span></a></p>
    </div>

    ${reel ? html`
    <div class="about__col about__col--reel">
      <h2 class="label">${esc(reel.title)}</h2>
      <div class="about__reel" data-film data-mode="youtube"${reel.loop ? ` data-opening="${esc(reel.loop.hd || reel.loop.sd)}" data-opening-sd="${esc(reel.loop.sd || reel.loop.hd)}"` : ''} data-reveal>
        ${posterImg(reel, { cls: 'film__poster', alt: `Still from ${reel.title}` })}
        <div class="film__embed" data-film-embed data-yt="${esc(reel.ytId)}" data-title="${esc(reel.title)}"></div>
        <button class="film__play" type="button" data-film-play aria-label="Play ${esc(reel.title)}">
          <span class="film__play-icon" aria-hidden="true"></span>
          <span class="film__play-label">Play reel${reel.duration ? ` <span>${clock(reel.duration)}</span>` : ''}</span>
        </button>
        <noscript><a class="film__noscript" href="${youtubeWatchUrl(reel.ytId)}">Watch &ldquo;${esc(reel.title)}&rdquo; on YouTube</a></noscript>
      </div>
    </div>` : ''}

    <div class="about__col about__col--facts">
      <h2 class="label">Details</h2>
      <dl class="facts" data-reveal>
        ${a.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`)}
      </dl>
    </div>

    <div class="about__col about__col--services">
      <h2 class="label">What I Do</h2>
      <ul class="about__services" data-reveal>
        ${site.services.items.map((s) => `<li><a class="hover-blur" href="${s.href || `/services/#${s.slug}`}">${chars(s.title)}</a></li>`)}
      </ul>
    </div>
  </div>

  ${clients.length ? html`
  <div class="clients" aria-label="${esc(a.clientsHeading)}">
    <p class="label">${esc(a.clientsHeading)}</p>
    <div class="marquee" data-marquee>
      <ul class="marquee__track">
        ${clients.map((c) => client(c))}
      </ul>
      <ul class="marquee__track" aria-hidden="true">
        ${clients.map((c) => client(c, { copy: true }))}
      </ul>
    </div>
  </div>` : ''}
</section>
${cta(ctx)}`;

  return {
    path: '/about/',
    id: 'about',
    nav: 'about',
    title: `About ${site.name} | ${site.role}`,
    description: `${site.name} is a videographer, cinematographer, and photographer based in ${site.location.city}, ${site.location.regionName}, working with businesses in Minnesota. Open to travel.`,
    image: portrait?.src,
    ogType: 'profile',
    jsonld: [personLd(ctx), breadcrumbLd(ctx, [{ name: 'Home', path: '/' }, { name: 'About', path: '/about/' }])],
    content,
  };
}
