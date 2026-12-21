// Mirrors a Framer site (pages + framerusercontent/fonts assets) into ./site
// and rewrites absolute asset URLs to local /_a/<host>/<path> so it runs offline.
// Usage: node mirror.mjs [https://timdesign.me]
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const ORIGIN = (process.argv[2] || "https://timdesign.me").replace(/\/$/, "");
const OUT = new URL("./site/", import.meta.url).pathname;
const ASSET_HOSTS = ["framerusercontent.com", "fonts.gstatic.com", "fonts.googleapis.com"];
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36";

const hostRe = ASSET_HOSTS.map((h) => h.replace(/\./g, "\\.")).join("|");
const assetUrlRe = new RegExp(`https://(?:${hostRe})/[^\\s"'\`)\\\\<>,]+`, "g");
const textExt = /\.(m?js|css|json|html|svg)$/i;

const seen = new Set();
const queue = [];

function enqueue(u) {
  const clean = u.split(/[?#]/)[0].replace(/&amp;$/, "");
  if (clean.endsWith("/")) return;
  if (!seen.has(clean)) { seen.add(clean); queue.push(clean); }
}

function localPath(u) {
  const url = new URL(u);
  return join(OUT, "_a", url.host, decodeURIComponent(url.pathname));
}

function rewrite(text) {
  text = text.replace(new RegExp(`https://(${hostRe})/`, "g"), "/_a/$1/");
  text = text.split(ORIGIN + "/").join("/").split(ORIGIN + '"').join('/"');
  return text;
}

function scan(text, baseUrl) {
  for (const m of text.matchAll(assetUrlRe)) enqueue(m[0]);
  // relative module imports inside .mjs chunks: "./chunk-XYZ.mjs"
  if (baseUrl && /\.m?js$/.test(baseUrl)) {
    for (const m of text.matchAll(/["'`](\.{1,2}\/[^"'`\s]+?\.m?js)["'`]/g)) {
      enqueue(new URL(m[1], baseUrl).href);
    }
  }
}

async function get(u) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { headers: { "user-agent": UA } });
      if (!r.ok) { console.warn("HTTP", r.status, u); return null; }
      return r;
    } catch (e) { if (i === 2) { console.warn("FAIL", u, e.message); return null; } }
  }
}

// 1. pages
const sitemap = await (await get(ORIGIN + "/sitemap.xml")).text();
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!pages.includes(ORIGIN + "/")) pages.unshift(ORIGIN + "/");
for (const p of pages) {
  const r = await get(p);
  if (!r) continue;
  let html = await r.text();
  scan(html);
  // strip Framer analytics
  html = html.replace(/<script[^>]*events\.framer\.com[^>]*><\/script>/g, "");
  const path = new URL(p).pathname.replace(/\/$/, "");
  const file = join(OUT, path, "index.html");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, rewrite(html));
  console.log("page", path || "/");
}

// 2. assets (recursive)
let n = 0;
const worker = async () => {
  while (queue.length) {
    const u = queue.shift();
    const r = await get(u);
    if (!r) continue;
    const file = localPath(u);
    await mkdir(dirname(file), { recursive: true });
    const ct = r.headers.get("content-type") || "";
    if (textExt.test(u) || /javascript|css|json|svg/.test(ct)) {
      const t = await r.text();
      scan(t, u);
      await writeFile(file, rewrite(t));
    } else {
      await writeFile(file, Buffer.from(await r.arrayBuffer()));
    }
    if (++n % 50 === 0) console.log(n, "assets…", queue.length, "queued");
  }
};
await Promise.all(Array.from({ length: 12 }, worker));
// workers may have drained while others were still adding; finish leftovers
while (queue.length) await Promise.all(Array.from({ length: 12 }, worker));
console.log("done:", pages.length, "pages,", n, "assets");
await import("./inject.mjs");
