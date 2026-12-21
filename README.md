# timdesign.me — local mirror

Offline mirror of https://timdesign.me (a Framer site) for local reference.
All content and design belong to the original author.

```sh
node serve.mjs          # http://localhost:4321
node mirror.mjs         # re-download the site into ./site
```

`mirror.mjs` reads the sitemap, saves every page, recursively downloads the
framerusercontent.com / Google Fonts assets, and rewrites their URLs to `/_a/<host>/…`.
