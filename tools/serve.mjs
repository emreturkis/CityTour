#!/usr/bin/env node
//
// Static file server for public/, for development only.
//
// Zero dependencies, and deliberately dumb: production is S3 + CloudFront (or
// any static host), and nothing here should ever become load-bearing.
//
// localhost counts as a secure context, so crypto.subtle works without TLS.

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const PORT = Number(process.env.PORT ?? 5173);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".mp4": "video/mp4",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let file = path.join(ROOT, decodeURIComponent(url.pathname));

  // Keep the server inside public/.
  if (!file.startsWith(ROOT)) {
    res.writeHead(403).end("forbidden");
    return;
  }

  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("not found");
    return;
  }

  try {
    const body = await readFile(file);
    const headers = {
      "content-type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
      "cache-control": "no-store",
      "accept-ranges": "bytes",
    };
    // Byte ranges, so <video> can seek and loop here the way it does on
    // Cloudflare. Without them the browser restarts the file on every seek.
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
    if (range && body.length) {
      let start = range[1] === "" ? Math.max(0, body.length - Number(range[2])) : Number(range[1]);
      let end = range[1] !== "" && range[2] !== "" ? Number(range[2]) : body.length - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= body.length) {
        res.writeHead(416, { "content-range": `bytes */${body.length}` }).end();
        return;
      }
      end = Math.min(end, body.length - 1);
      res.writeHead(206, {
        ...headers,
        "content-range": `bytes ${start}-${end}/${body.length}`,
        "content-length": end - start + 1,
      }).end(body.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, { ...headers, "content-length": body.length }).end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("not found");
  }
}).listen(PORT, () => {
  console.log(`public/ -> http://localhost:${PORT}`);
});
