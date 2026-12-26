// Design options ("the lab").
//
// Ayden does not build websites, so describing a design choice in words does
// not help him much. This page SHOWS the choices instead, using his own
// footage, and gives every choice a short code (D1, D2 ...) he can answer with.
//
// It exists only in the local preview: `node dev.js` builds with `--lab`,
// a normal `node build.js` (and so the published site) leaves it out.
//
//   /lab/      the options page
//   /lab/home/ and /lab/photo/   effects to try on a copy of the real page (tryouts.js)
//   /lab/backgrounds/            the page background from now to gray, on the real pages (backgrounds.js)
//
// When Ayden picks an option, build it into src/ properly and remove it here.
// Styles: lab/assets/lab.css. Behaviour: lab/assets/lab.js.
//
// Picked on 2026-11-17 and since built into the site (so no longer shown here):
//   A7 + B1  his name in Inter Tight capitals over "Cinematographer / Mankato, MN"
//   C5       the Work page, one project at a time
//   D5       the before and after slider (home page)
//   E1       project pages stay as they are
//   F        his own sentence under the reel: "Creating content worth watching."
//
// Answered in the revision round (2026-11-18), built in or closed, and removed
// from this page. The wording itself is in content/site.json.
//   A1   name size: the largest of four, with a smaller gap between the name
//        and the line under it
//   A2   the tagline was "Create content WORTH watching." (capital C, a
//        period), centered and as wide as the page
//   A4   "Color Grading Showcase" and the text under it
//   A6   photography: he looked at four page layouts and three home page
//        blocks and kept both as they are; no line of text beside the home
//        photos; his description is the line at the top of the Photography page
//   A7   the short about line
//   A8   Services title, description, the text for the three video types,
//        the "Where I Work" line
//   A11  fonts: Gambarino for the headings (sized to keep the old line
//        lengths), Marcellus capitals for his name
// If photo layouts or fonts come up again, the preview pages that showed those
// options are in git history: lab/photo-options.js and lab/font-options.js,
// last present in commit 1ab950f.
import { esc, html } from '../src/lib/html.js';
import { labPage, section } from './shared.js';
import { tryoutPages } from './tryouts.js';
import { backgroundsPage } from './backgrounds.js';

// The stand-in reel on the home page is five clips. Rough start time of each, in seconds.
const REEL_SEGMENTS = [
  { at: 0, label: 'SCHEELS' },
  { at: 3.5, label: 'Reborn Legacy' },
  { at: 7, label: 'Western Fest' },
  { at: 11, label: 'Bison' },
  { at: 14.5, label: 'SCHEELS' },
];

const still = (p) => p.loop?.still || p.poster.src;

function indexPage(ctx) {
  const { site } = ctx;
  const reel = ctx.projects.find((p) => p.slug === site.home.reelProject) || ctx.projects[0];
  const reelStill = still(reel);
  const reelLoop = reel.loop?.sd || reel.loop?.hd || '';
  const firstBio = site.about.bio.join(' ');

  const ideasSection = section({
    id: 'ideas',
    letter: 'D',
    title: 'Earlier ideas, still open',
    lead: 'From the first options page: things kaiblamey.com and danikbartolini.com do that your site does not do yet. Say the codes you like. None of them are built in.',
    body: html`
  <div class="lab-ideas">

    <article class="lab-idea">
      <div class="lab-idea__demo lab-timeline" data-lab-timeline>
        <video class="lab-cover" muted loop playsinline preload="none" data-loop-video="view" data-src="${esc(reelLoop)}" poster="${esc(reelStill)}"></video>
        <div class="lab-timeline__bar">
          ${REEL_SEGMENTS.map((s) => `<button type="button" data-at="${s.at}"><i></i><span>${esc(s.label)}</span></button>`)}
        </div>
      </div>
      <div class="lab-idea__text">
        <p class="lab-idea__code"><b>D1</b> From Danik Bartolini</p>
        <h3>A timeline over your reel</h3>
        <p>A row of bars across the top of the home screen, one per clip in the reel. The bar for the clip on screen fills up, and its name shows. Click a bar to jump to that clip. It would suit the showreel you plan to cut.</p>
      </div>
    </article>

    <article class="lab-idea">
      <div class="lab-idea__demo lab-giant">
        <img class="lab-cover" src="${esc(reelStill)}" alt="" loading="lazy" decoding="async">
        <p class="lab-giant__name">${esc(site.name)}</p>
        <p class="lab-giant__word">Cinematographer</p>
      </div>
      <div class="lab-idea__text">
        <p class="lab-idea__code"><b>D2</b> From Danik Bartolini</p>
        <h3>One giant word instead of your name in the middle</h3>
        <p>Your name goes small in the corner and your job title fills the bottom of the screen. Bolder, but there is no room left for the six project titles, so it would replace the Xanvier-style hover.</p>
      </div>
    </article>

    <article class="lab-idea">
      <div class="lab-idea__demo lab-panel">
        <video class="lab-cover" muted loop playsinline preload="none" data-loop-video="view" data-src="${esc(reelLoop)}" poster="${esc(reelStill)}"></video>
        <div class="lab-panel__glass">
          <p class="label">About</p>
          <p>${esc(firstBio.length > 230 ? `${firstBio.slice(0, firstBio.lastIndexOf(' ', 230))} ...` : firstBio)}</p>
          <p class="label">Contact</p>
          <p>${esc(site.contact.email)}</p>
        </div>
      </div>
      <div class="lab-idea__text">
        <p class="lab-idea__code"><b>D3</b> From Kai Blamey</p>
        <h3>About and Contact as a glass panel over the film</h3>
        <p>Clicking "About" would not leave the page. A frosted panel opens over the reel, which keeps playing behind it. Quick and stylish, but Google reads separate About and Contact pages better, so I would keep those pages and add this on top.</p>
      </div>
    </article>

    <article class="lab-idea">
      <div class="lab-idea__demo lab-bigname">
        <div class="marquee">
          <ul class="marquee__track"><li>${esc(site.name)}</li><li>${esc(site.name)}</li></ul>
          <ul class="marquee__track" aria-hidden="true"><li>${esc(site.name)}</li><li>${esc(site.name)}</li></ul>
        </div>
      </div>
      <div class="lab-idea__text">
        <p class="lab-idea__code"><b>D4</b> From Danik Bartolini</p>
        <h3>Your name, huge, sliding across the bottom of every page</h3>
        <p>A signature at the very end of each page. Your About page already does this with the names of people you have worked with.</p>
      </div>
    </article>

    <article class="lab-idea lab-idea--text">
      <div class="lab-idea__text">
        <p class="lab-idea__code"><b>D6</b> From Kai Blamey</p>
        <h3>Scroll through titles on the home screen</h3>
        <p>His home screen works like your new Work page: one film fills the screen and scrolling moves through the titles. It could replace your home screen too. You would lose the hover effect you asked for, so I would keep it for the Work page only.</p>
      </div>
      <div class="lab-idea__text">
        <p class="lab-idea__code"><b>D7</b> From Kai Blamey</p>
        <h3>Category buttons on the home screen</h3>
        <p>Small buttons at the bottom of the home screen (Brand, Creative) that swap which six titles sit over the reel. Worth it once you have more than six strong projects in each group.</p>
      </div>
      <div class="lab-idea__text">
        <p class="lab-idea__code"><b>D8</b> From Danik Bartolini</p>
        <h3>Awards on the picture</h3>
        <p>Festival laurels placed over a project's still. Only useful if a film of yours is selected or wins something. Easy to add when that happens.</p>
      </div>
    </article>
  </div>`,
  });

  const content = html`
<div class="lab" data-lab>
  <header class="page-head">
    <p class="label">Preview only. Nothing on this page is on your live site.</p>
    <h1 class="page-title">Design options</h1>
    <p class="page-lead">Everything from your revision list is answered and built in. What is left here are earlier ideas you have not picked up. Each has a code. Answer with the code, for example "D4".</p>
  </header>
  ${ideasSection}
  <p class="lab-end">Want to see something that is not here? Ask. I can add it to this page before building it for real.</p>
</div>`;

  return labPage({ path: '/lab/', title: 'Design options | Preview only', footer: false, content });
}

export function labPages(ctx) {
  return [indexPage(ctx), backgroundsPage(), ...tryoutPages(ctx)];
}
