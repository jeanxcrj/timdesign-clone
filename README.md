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

- `home.css`: the hero fills exactly one screen at every size, and the tagline is ragged right.
- `work-link.js`: the WORK nav link scrolls to the work section (`/#work`).
