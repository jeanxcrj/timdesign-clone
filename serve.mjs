// Static server for ./site: /work/x -> site/work/x/index.html, correct MIME types.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = new URL("./site/", import.meta.url).pathname;
const PORT = Number(process.env.PORT) || 4321;
const MIME = {
  ".html": "text/html; charset=utf-8", ".mjs": "text/javascript", ".js": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
  ".avif": "image/avif", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
  ".mp4": "video/mp4", ".webm": "video/webm", ".ico": "image/x-icon",
};

async function resolve(p) {
  for (const c of [p, join(p, "index.html")]) {
    try { if ((await stat(c)).isFile()) return c; } catch {}
  }
  return null;
}

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  const file = (await resolve(join(ROOT, path))) || (await resolve(join(ROOT, "404")));
  if (!file) { res.writeHead(404).end("Not found"); return; }
  const ext = extname(file).toLowerCase();
  // Framer images often have no extension; sniff a few
  const type = MIME[ext] || "application/octet-stream";
  res.writeHead(file.includes("/404/") ? 404 : 200, { "content-type": type });
  res.end(await readFile(file));
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
