// The shell around every page: <head>, navigation, footer, shared overlays.
import { esc, html } from '../lib/html.js';
import { chars, socialLinks, ARROW_UP } from './components.js';

export const NAV = [
  { id: 'work', label: 'Video', href: '/work/' },
  { id: 'photography', label: 'Photo', href: '/photography/' },
  { id: 'services', label: 'Services', href: '/services/' },
  { id: 'about', label: 'About', href: '/about/' },
  { id: 'contact', label: 'Contact', href: '/contact/' },
];

/**
 * page = {
 *   path        '/work/'                 (always starts and ends with a slash)
 *   id          'work'                   (sets <body data-page> and the active nav item)
 *   title       text for <title>
 *   description meta description
 *   content     the HTML that goes inside <main>
 *   image       absolute or root-relative URL for social sharing (optional)
 *   jsonld      array of structured-data objects (optional)
 *   footer      false to hide the footer (full-screen pages)
 *   noindex     true to keep the page out of search engines
 *   preload     [{ href, as, type }] extra <link rel="preload"> (optional)
 *   head        extra HTML for the end of <head> (only the design options pages in lab/ use it)
 * }
 */
export function layout(ctx, page) {
  const { site } = ctx;
  const canonical = ctx.abs(page.path);
  const image = ctx.abs(page.image || '/og.jpg');
  const title = page.title;
  const description = page.description || site.seo.description;
  const jsonld = (page.jsonld || []).filter(Boolean);
  const loc = site.location;

  return html`<!doctype html>
<html lang="${site.language || 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
${page.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1">'}
<meta name="author" content="${esc(site.name)}">
<meta name="geo.region" content="${esc(loc.country)}-${esc(loc.region)}">
<meta name="geo.placename" content="${esc(loc.city)}">
<meta name="theme-color" content="#0d0a08">
<meta name="color-scheme" content="dark">

<meta property="og:type" content="${page.ogType || 'website'}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(page.ogTitle || title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.ogTitle || title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">

<link rel="icon" href="/favicon.ico" sizes="16x16 24x24 32x32 48x48">
${[192, 512].map((n) => `<link rel="icon" type="image/png" sizes="${n}x${n}" href="/favicon-${n}.png">`).join('\n')}
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/intertight-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Gambarino-Regular.woff2" as="font" type="font/woff2" crossorigin>
${(page.preload || []).map((p) => `<link rel="preload" href="${esc(p.href)}" as="${p.as}"${p.type ? ` type="${p.type}"` : ''}${p.media ? ` media="${p.media}"` : ''}${p.fetchpriority ? ` fetchpriority="${p.fetchpriority}"` : ''}${p.as === 'font' ? ' crossorigin' : ''}>`)}
<link rel="stylesheet" href="${ctx.asset('/assets/css/main.css')}">
<link rel="expect" href="#page-end" blocking="render">
<script>
  // Runs before first paint: marks that JavaScript is on and whether this is
  // the first page of the visit (the home page plays its intro only then).
  (function (d) {
    d.classList.add('js');
    // The real height of a phone's screen, for the opening of the home page (main.css, section 6).
    if (Math.min(screen.width, screen.height) <= 500) d.style.setProperty('--screen', Math.max(screen.width, screen.height) + 'px');
    try { if (!sessionStorage.getItem('aj-seen')) d.classList.add('first-visit'); } catch (e) {}
    // The github.io test address should not show up in Google; only the real domain should.
    if (/\\.github\\.io$/.test(location.hostname)) {
      var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow';
      document.head.appendChild(m);
    }
    // From page to page the browser mixes the old page into the new one (main.css,
    // "@view-transition"). Two things have to be ready before the new page is first
    // painted: what is on screen is simply there instead of fading in later, and the
    // picture that was clicked gets the name "film" on both pages, so it travels.
    // "aj-grow" remembers which picture that was: { from, to } are page addresses.
    var grown = function () { try { return JSON.parse(sessionStorage.getItem('aj-grow')) || {}; } catch (e) { return {}; } };
    var path = function (url) { try { return new URL(url).pathname; } catch (e) { return ''; } };
    var name = function (el) { if (el) { el.style.viewTransitionName = 'film'; el.dataset.named = ''; } return el; };
    var clear = function () { document.querySelectorAll('[data-named]').forEach(function (el) { el.style.viewTransitionName = ''; delete el.dataset.named; }); };
    addEventListener('click', function (e) {
      var a = !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.target.closest && e.target.closest('a');
      var picture = a && a.querySelector('[data-grow]');
      if (!picture) return;
      clear(); name(picture);
      try { sessionStorage.setItem('aj-grow', JSON.stringify({ from: location.pathname, to: a.pathname })); } catch (err) {}
    });
    addEventListener('pageswap', function (e) {
      var g = grown(), frame = document.querySelector('[data-film-frame]');
      if (e.viewTransition && e.activation && frame && g.to === location.pathname && path(e.activation.entry.url) === g.from && frame.getBoundingClientRect().bottom > 120) name(frame);
    });
    addEventListener('pagereveal', function (e) {
      clear();
      if (!e.viewTransition) return;
      document.querySelectorAll('[data-reveal]').forEach(function (el) {
        var box = (el.dataset.reveal === 'clip' && el.parentElement || el).getBoundingClientRect();
        if (box.top < innerHeight && box.bottom > 0) el.classList.add('is-in', 'is-there');
      });
      var g = grown(), from = path(window.navigation && navigation.activation && navigation.activation.from ? navigation.activation.from.url : document.referrer);
      if (g.to === location.pathname && g.from === from) name(document.querySelector('[data-film-frame]'));
      else if (g.from === location.pathname && g.to === from) name(document.querySelector('a[href="' + g.to + '"] [data-grow]'));
      e.viewTransition.finished.finally(clear);
    });
    // Safety net: if the main script never starts, show everything anyway.
    setTimeout(function () { if (!window.__ajReady) d.classList.remove('js', 'first-visit'); }, 5000);
  })(document.documentElement);
</script>
${jsonld.map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`).join('\n')}
${page.head || ''}
</head>
<body class="page page--${page.id}" data-page="${page.id}">
<a class="skip-link" href="#main">Skip to content</a>
<div class="grain" aria-hidden="true"></div>

<header class="nav" data-nav>
  <a class="nav__brand hover-blur" href="/" aria-label="${esc(site.name)}, home">${chars(site.name)}</a>
  <nav class="nav__links" aria-label="Main">
    ${NAV.map((item) => html`
    <a class="nav__link hover-blur${item.id === page.nav ? ' is-current' : ''}" href="${item.href}"${item.id === page.nav ? ' aria-current="page"' : ''}>${chars(item.label)}</a>`)}
  </nav>
  <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="menu" data-menu-toggle>
    <span class="nav__toggle-open">Menu</span><span class="nav__toggle-close">Close</span>
  </button>
</header>

<div class="menu" id="menu" data-menu aria-hidden="true">
  <nav class="menu__links" aria-label="Menu">
    <a class="menu__link${page.id === 'home' ? ' is-current' : ''}" href="/"><span class="menu__label">Home</span></a>
    ${NAV.map((item) => html`
    <a class="menu__link${item.id === page.nav ? ' is-current' : ''}" href="${item.href}"><span class="menu__label">${esc(item.label)}</span></a>`)}
  </nav>
  <div class="menu__foot">
    <a href="mailto:${esc(site.contact.email)}">${esc(site.contact.email)}</a>
    ${socialLinks(site)}
  </div>
</div>

<main id="main" class="main">
${page.content}
</main>

${page.footer === false ? '' : footer(ctx)}

<div class="curtain" aria-hidden="true"></div>

<script type="module" src="${ctx.asset('/assets/js/main.js')}"></script>
${site.analytics?.ga4 ? analytics(site.analytics.ga4) : ''}
<i id="page-end" hidden></i>
</body>
</html>
`;
}

function footer(ctx) {
  const { site } = ctx;
  const loc = site.location;
  return html`
<footer class="footer">
  <div class="footer__grid">
    <div class="footer__col footer__col--brand">
      <p class="footer__name">${esc(site.name)}</p>
      <p class="footer__role">${esc(site.role)}<br>${esc(loc.city)}, ${esc(loc.regionName)}</p>
    </div>
    <nav class="footer__col footer__col--menu" aria-label="Footer">
      <p class="label">Menu</p>
      <ul>
        ${NAV.map((item) => `<li><a class="hover-blur" href="${item.href}">${chars(item.label)}</a></li>`)}
      </ul>
    </nav>
    <div class="footer__col footer__col--social">
      <p class="label">Follow</p>
      ${socialLinks(site)}
    </div>
    <div class="footer__col footer__col--contact">
      <p class="label">Contact</p>
      <ul>
        <li><a class="hover-blur" href="mailto:${esc(site.contact.email)}">${chars(site.contact.email)}</a></li>
        ${site.contact.phone ? `<li><a class="hover-blur" href="tel:${esc(site.contact.phone.replace(/[^+\d]/g, ''))}">${chars(site.contact.phone)}</a></li>` : ''}
        <li class="footer__start"><a class="hover-blur" href="/contact/">${chars('Start a project')}</a></li>
      </ul>
    </div>
  </div>
  <div class="footer__base">
    <p>&copy; ${ctx.year} ${esc(site.name)}. All rights reserved. <a class="footer__privacy hover-blur" href="/privacy/">${chars('Privacy')}</a></p>
    <p>${esc(site.footer?.line || `Video Production and Photography in ${loc.city}, ${loc.region}`)}</p>
    <a class="footer__top hover-blur" href="#main" data-top>${chars('Back to top')}<span aria-hidden="true">${ARROW_UP}</span></a>
  </div>
</footer>`;
}

function analytics(id) {
  // Google Analytics 4, loaded after the page is idle so it never slows the first paint.
  return `<script>
  window.addEventListener('load', function () {
    var start = function () {
      var s = document.createElement('script');
      s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=${esc(id)}';
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date()); gtag('config', '${esc(id)}');
    };
    ('requestIdleCallback' in window) ? requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 2500);
  });
</script>`;
}
