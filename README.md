# timdesign.me — local mirror

Offline mirror of https://timdesign.me (a Framer site) for local reference.
All content and design belong to the original author.

```sh
node serve.mjs          # http://localhost:4321
node mirror.mjs         # re-download the site into ./site
```

`mirror.mjs` reads the sitemap, saves every page, recursively downloads the
framerusercontent.com / Google Fonts assets, and rewrites their URLs to `/_a/<host>/…`.

## Local changes

Kept in `site/_local/` and added to every page by `inject.mjs` (which `mirror.mjs` runs at the end):

- `home.css`: the hero fills exactly one screen at every size, the headline sits in five equal rows with equal space above and below, and the tagline is ragged right.
- `hero.js`: centers the headline capitals in their rows (using the font's metrics) and replaces the PNG crosses with one live SVG (sharp at any zoom): crosses sit on the row lines, grow and darken near the cursor, and frame the hovered cell with corner brackets.
- `work-link.js`: the WORK nav link scrolls to the work section (`/#work`); the page reloads when the window crosses the 1200px breakpoint so Framer uses the right layout; below 1200px, hovering a work card no longer switches it to the desktop preview layout.
- `site.css`: equal 32px nav side margins (desktop).
