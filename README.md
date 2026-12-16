# Shelfmark Library — catalogue

A static book catalogue: plain HTML, CSS and JavaScript, no build step, no framework, no dependencies apart from the Lato webfont from Google Fonts.

## Files

```
index.html          page markup and the inline SVG icon sprite
404.html            not-found page (served by Cloudflare Pages automatically)
css/styles.css      all styling, light and dark themes as CSS custom properties
js/theme.js         applies the saved theme before first paint (no flash)
js/books.js         the catalogue records — edit this file to change the books
js/app.js           search, filters, sorting, layout toggle, record dialog
favicon.svg         monochrome book mark
_headers            security and cache headers for Cloudflare Pages
robots.txt          allow all crawlers
```

## Running it locally

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Editing the catalogue

`js/books.js` holds one object per title:

| field       | meaning                                              |
| ----------- | ---------------------------------------------------- |
| `id`        | unique number, printed on the record                 |
| `title`     | title as it appears on the cover panel               |
| `author`    | author, including translator where relevant          |
| `year`      | year of first publication                            |
| `genre`     | collection; the filter list is built from these      |
| `callNo`    | call number, e.g. `823 RUS`                          |
| `shelf`     | shelf code, e.g. `F-04`                              |
| `copies`    | copies held                                          |
| `available` | copies currently on the shelf                        |
| `reference` | `true` for reading-room-only items                   |
| `summary`   | two or three sentences shown in the record dialog    |

Availability is derived, not stored: `reference: true` shows “Reference only”, `available > 0` shows “On the shelf”, and anything else shows “On loan”.

Placeholder content to replace before going live: the library name, the address, phone, email and opening hours in `index.html`, and the records in `js/books.js`.

## Deploying to Cloudflare Pages

Dashboard:

1. Push this repository to GitHub.
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Pick the repository. Framework preset: **None**. Build command: leave empty. Build output directory: `/`.
4. Save and deploy. Every push to the default branch republishes the site.

Wrangler:

```sh
npx wrangler pages deploy . --project-name shelfmark-library
```

`_headers` is picked up automatically by Pages and applies the Content Security Policy, `nosniff`, frame and referrer rules, plus short cache lifetimes for CSS and JS. Because there is no hashed asset filename, CSS and JS revalidate hourly — after a deploy, a hard refresh may be needed to see new styles.

## Notes

- The theme follows the operating system on first visit, then remembers the reader's choice in `localStorage` (`shelfmark.theme`). Layout choice is stored as `shelfmark.view`.
- All colour comes from custom properties at the top of `css/styles.css`. There are no gradients and no background patterns; the palette is black, white and greys only.
- Icons are inline SVG symbols from the sprite at the top of `index.html`. No emoji, no icon font.
- The page works without JavaScript for reading the surrounding content; the catalogue itself is filtered in the browser and needs it.

## Deploying to Cloudflare Workers (static assets)

This repository also carries a `wrangler.jsonc`, so it can be deployed as a Worker that serves static assets:

| Setting | Value |
| ------- | ----- |
| Build command | `exit 0` (nothing to compile) |
| Deploy command | `npx --yes wrangler deploy` |
| Root directory | `/` |

`wrangler.jsonc` sets `assets.directory` to the repository root, `assets.not_found_handling` to `404-page` (so `404.html` is served for unknown paths), and `name` to `sample-repo` — that name must match the Worker name in the Cloudflare dashboard. `_headers` is read from the asset directory by Workers as well as by Pages. `.assetsignore` keeps `.git`, `README.md` and the config files out of the uploaded assets.
