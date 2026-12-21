// Adds the local overrides in site/_local to every mirrored page. Safe to re-run.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
const SITE = new URL("./site/", import.meta.url).pathname;
const MARK = "<!-- local-overrides -->";
async function* pages(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith("_")) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* pages(p);
    else if (e.name === "index.html") yield p;
  }
}
for await (const file of pages(SITE)) {
  let html = await readFile(file, "utf8");
  html = html.replace(new RegExp(`${MARK}[\\s\\S]*?${MARK}`), "");
  const home = file === join(SITE, "index.html");
  const tags = (home ? '<link rel="stylesheet" href="/_local/home.css"><script src="/_local/hero.js" defer></script>' : "") +
    '<link rel="stylesheet" href="/_local/site.css"><script src="/_local/work-link.js" defer></script>';
  html = html.replace("</head>", `${MARK}${tags}${MARK}</head>`);
  await writeFile(file, html);
  console.log("injected", file.slice(SITE.length - 1));
}
