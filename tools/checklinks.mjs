#!/usr/bin/env node
//
// Finds every outbound URL in the shipped content and checks it still answers.
//
//   npm run check-links
//
// Deliberately NOT part of `npm run build`: the build has to work offline, and
// a third-party site being down for an hour must never block a deploy. This
// runs on its own — locally when you want it, and on a schedule in CI, where a
// failure is the alert (see .github/workflows/links.yml).
//
// Exit code 1 if any link is broken, so CI can fail on it.

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = path.join(ROOT, "src", "content");

const TIMEOUT_MS = 20_000;   // cartaarqueologica.bcn.cat is slow and http-only
const CONCURRENCY = 4;
const RETRIES = 1;

// --- collect --------------------------------------------------------------

// Walk a parsed JSON value and yield every http(s) URL with the path it sat at,
// so a failure says "stops.json > placa-nova > images[0].link", not just a URL.
function* urlsIn(value, at = []) {
  if (typeof value === "string") {
    for (const m of value.matchAll(/https?:\/\/[^\s"'<>)]+/g)) {
      yield { url: m[0].replace(/[.,;:]+$/, ""), at: at.join(" > ") };
    }
  } else if (Array.isArray(value)) {
    for (const [i, v] of value.entries()) {
      yield* urlsIn(v, [...at.slice(0, -1), `${at.at(-1) ?? ""}[${i}]`]);
    }
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      // Comments and notes hold example URLs ("https://maps.app.goo.gl/...").
      if (k.startsWith("_")) continue;
      yield* urlsIn(v, [...at, k]);
    }
  }
}

async function* jsonFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* jsonFiles(p);
    else if (entry.name.endsWith(".json")) yield p;
  }
}

async function collect() {
  const found = new Map();   // url -> [locations]
  const add = (url, where) => {
    if (url.includes("...")) return;             // placeholder in a doc comment
    if (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(url)) return;  // the dev server
    if (!found.has(url)) found.set(url, []);
    found.get(url).push(where);
  };

  for await (const file of jsonFiles(CONTENT)) {
    const rel = path.relative(ROOT, file);
    const data = JSON.parse(await readFile(file, "utf8"));
    for (const { url, at } of urlsIn(data)) add(url, `${rel} > ${at}`);
  }

  // The README carries the deploy and docs links; worth knowing if they rot.
  const readme = await readFile(path.join(ROOT, "README.md"), "utf8");
  for (const { url } of urlsIn(readme)) add(url, "README.md");

  return found;
}

// --- check ----------------------------------------------------------------

async function probe(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  const opts = { redirect: "follow", signal: ctrl.signal,
    headers: { "user-agent": "citytour-linkcheck/1 (+https://github.com/emreturkis/CityTour)" } };
  try {
    // HEAD first; some servers refuse it, so fall back to GET.
    let res = await fetch(url, { ...opts, method: "HEAD" });
    if (res.status === 405 || res.status === 403 || res.status >= 500) {
      res = await fetch(url, { ...opts, method: "GET" });
    }
    return { ok: res.ok, status: res.status, final: res.url !== url ? res.url : null };
  } catch (err) {
    return { ok: false, status: 0, error: err.name === "AbortError" ? `no answer in ${TIMEOUT_MS / 1000}s` : err.message };
  } finally {
    clearTimeout(timer);
  }
}

async function check(url) {
  let result;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    result = await probe(url);
    if (result.ok) break;
  }
  return result;
}

// --- main -----------------------------------------------------------------

async function main() {
  const found = await collect();
  const urls = [...found.keys()];
  console.log(`Checking ${urls.length} link(s)…\n`);

  const results = new Map();
  const queue = [...urls];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      const url = queue.shift();
      results.set(url, await check(url));
    }
  }));

  let broken = 0;
  for (const url of urls) {
    const r = results.get(url);
    const where = found.get(url);
    if (r.ok) {
      console.log(`  ok    ${r.status}  ${url}${r.final ? `  → ${r.final}` : ""}`);
    } else {
      broken++;
      console.log(`  FAIL  ${r.status || "—"}  ${url}  ${r.error ?? ""}`);
      for (const w of where) console.log(`          used in: ${w}`);
    }
  }

  console.log(`\n${urls.length - broken} ok, ${broken} broken`);
  process.exit(broken ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(2); });
