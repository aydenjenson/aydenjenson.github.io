# aydenjenson.com

Portfolio site. Static, no dependencies: `node build.js` reads the content and media and writes plain HTML, CSS, and JavaScript to `dist/`. Do not add packages.

**This repository is public.** Working notes, quotes, design history, local file paths, and work that is not on the site never go in it, including in code comments and commit messages. They are kept in `CLAUDE.local.md` and `review/` on the PC the site is made on (both ignored by git). Read `CLAUDE.local.md` before changing anything. If it is missing, ask the owner where the notes are.

**Nothing is pushed or merged to `main` without the owner's explicit approval.** A push to `main` publishes the site within a minute.

## Layout

```
content/site.json        site text and settings
content/projects.json    video projects, in display order
content/photos.json      alt text for photos
media/                   loops, films, posters, stills, photos, logos, before/after pairs (matched by file name)
src/pages/               HTML templates
src/lib/                 build helpers
src/assets/              CSS, browser scripts, fonts
src/brand/               logo originals
public/                  files copied as they are
tools/media.js           FFmpeg helper that makes the web copies of films and photos
tools/fonts.js           downloads the heading font, which may not be stored here
tools/check.js           checks the built site
build.js, dev.js         build, and local preview with auto-rebuild
```

## Commands

```
node tools/fonts.js      once on a fresh copy
node build.js            build into dist/
node build.js --check    validate content only
node tools/check.js      after a build: links, search tags, structured data
node dev.js              preview at http://localhost:4321
```

## Rules

- Escape content with `esc()` in templates.
- Never draw over or autoplay a YouTube player.
- Never commit `src/assets/fonts/Gambarino-Regular.woff2`, and never change that file.
- Project slugs are public addresses. Renaming or removing one needs a redirect in `site.json`.
- Before calling a change done: build, run `tools/check.js`, and look at it at phone and computer width.
