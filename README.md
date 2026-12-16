# Shelfmark Library — catalogue

A static book catalogue: plain HTML, CSS and JavaScript, no build step, no framework, no dependencies apart from the Lato webfont from Google Fonts.

## Layout

```
public/                 the deployable site — this folder is the web root
  index.html            page markup and the inline SVG icon sprite
  404.html              not-found page
  css/styles.css        all styling, light and dark themes as CSS custom properties
  js/theme.js           applies the saved theme before first paint (no flash)
  js/books.js           the catalogue records — edit this file to change the books
  js/app.js             search, filters, sorting, layout toggle, record dialog
  favicon.svg           monochrome book mark
  _headers              security and cache headers
  robots.txt            allow all crawlers
wrangler.jsonc          Cloudflare Workers config: serves ./public as static assets
README.md               this file
```

Everything the browser needs is inside `public/`. Nothing outside it is published.

## Running it locally

Serve the `public` folder:

```sh
cd public && python3 -m http.server 8080
```

Then visit `http://localhost:8080`. Opening `public/index.html` directly from the filesystem works for the catalogue itself, but `404.html` uses root-absolute paths and needs a server.

## Editing the catalogue

`public/js/books.js` holds one object per title:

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

Placeholder content to replace before going live: the library name, address and opening hours in `public/index.html`, and the records in `public/js/books.js`.

## Deploying: Cloudflare Workers (static assets)

The repository carries a `wrangler.jsonc` that serves `./public` as static assets, uses `public/404.html` for unknown paths, and is named `sample-repo`.

In the Cloudflare dashboard build settings:

| Setting | Value |
| ------- | ----- |
| Build command | `exit 0` |
| Deploy command | `npx --yes wrangler deploy` |
| Root directory | `/` |

The `name` in `wrangler.jsonc` must match the Worker name in the dashboard, or the deploy publishes to a different Worker.

`_headers` is read by Workers from the asset directory, so the Content Security Policy and cache rules apply.

## Deploying: Cloudflare Pages

1. Push this repository to GitHub.
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Import an existing Git repository.
3. Pick the repository. Framework preset: **None**. Build command: leave empty (or `exit 0`). Build output directory: `public`.
4. Save and deploy. Every push to `main` republishes the site.

Or from the command line:

```sh
npx wrangler pages deploy public --project-name shelfmark-library
```

## Notes

- The theme follows the operating system on first visit, then remembers the reader's choice in `localStorage` (`shelfmark.theme`). Layout choice is stored as `shelfmark.view`.
- All colour comes from custom properties at the top of `css/styles.css`: burnt orange `#c2410c` for the page, darker orange surfaces, off-white text, and a deep brown-orange set for dark mode. There are no gradients and no background patterns.
- Icons are inline SVG symbols from the sprite at the top of `index.html`. No emoji, no icon font.
- The surrounding content works without JavaScript; the catalogue itself is filtered in the browser and needs it.
