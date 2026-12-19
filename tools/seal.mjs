#!/usr/bin/env node
//
// Turns src/content/ into the static bundles the site ships.
//
//   src/content/<city>/city.json      city metadata, language list
//   src/content/<city>/route.json     the chain: order, answers, variants
//   src/content/<city>/<lang>/*.json  prose and interface strings
//   src/content/<city>/plates/<id>.*  artwork, optional
//                    │
//                    ▼
//   public/tours/index.json                          unsealed manifest
//   public/tours/bundles/<city>.<lang>.<hash>.json   one sealed bundle per language
//
// Output is generated. Never hand-edit it; edit src/content/ and rebuild.
//
// What is sealed with what
// ------------------------
// The player reads clue N, walks, and types answer N. That answer must unlock
// two things at once: the history of the stop they are standing at, and the
// clue that sends them to the next one. So the blob keyed by answer N holds
// the payoff for stop N *and* the clue for stop N+1. Stop 1's clue ships in
// the clear, because there is nothing to unlock it with.
//
// Plates are sealed separately under a random key, and that key is carried
// inside the answer-keyed blob. Sealing the image once instead of once per
// accepted answer variant is the difference between a 2MB bundle and a 7MB
// one; it stays sealed either way, so an image still cannot spoil its stop.

import { readFile, writeFile, readdir, mkdir, rm, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalize } from "../src/lib/normalize.js";
import { acceptVariants } from "./variants.mjs";
import {
  sealJSON, sealWithKey, randomContentKey, exportKey, toB64, fromB64,
  PBKDF2_ITERATIONS,
} from "../src/lib/seal.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src", "content");
const OUT = path.join(ROOT, "public", "tours");

// SVG is here for the maps: "where the Roman city sits on today's plan" is a
// drawing, and a vector one is a few KB, sharp at any zoom, and carries no
// photographer's rights with it.
const PLATE_TYPES = {
  ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".png": "image/png", ".svg": "image/svg+xml",
};

// Everything downloads on first load so the tour works offline. The docs budget
// ~100 KB a stop; a then/now pair plus a map can triple that, so say so.
const IMAGE_WARN_BYTES = 150 * 1024;
const BUNDLE_WARN_BYTES = 2 * 1024 * 1024;

const warnings = [];
const warn = (m) => { warnings.push(m); console.warn(`  ! ${m}`); };

const readJSON = async (p) => JSON.parse(await readFile(p, "utf8"));

// --- accepted answers -----------------------------------------------------

// Every variant that should unlock a given stop, across every language.
//
// Sealing all languages' variants into every bundle costs a few KB and means a
// player who switches language mid-tour can still unlock with the answer they
// already gave. Splitting them per-language would strand that player.
//
// Normalization runs first, so variants that differ only in articles, accents
// or punctuation collapse into one. "honor", "l'honor" and "de l'honor" are all
// the same key — sealing them three times would just make the bundle bigger.
function acceptedKeys(stop) {
  const raw = acceptVariants(stop);
  const seen = new Map();
  const collapsed = [];

  for (const variant of raw) {
    if (variant == null) continue;
    const key = normalize(variant);
    if (!key) {
      warn(`stop ${stop.n}: variant ${JSON.stringify(variant)} normalizes to nothing — dropped`);
      continue;
    }
    if (seen.has(key)) { collapsed.push(`${variant} = ${seen.get(key)}`); continue; }
    seen.set(key, variant);
  }
  if (collapsed.length) {
    console.log(`    stop ${stop.n}: ${collapsed.length} variant(s) already covered by normalization (${collapsed.join(", ")})`);
  }
  return [...seen.keys()];
}

// --- prose ----------------------------------------------------------------

// Resolve a stop's prose, falling back to the default language field by field.
// Resolving at build time rather than at run time means the bundle a player
// downloads is always complete — no missing string can surface offline.
function resolveProse(id, stop, lang, prose, fallback, registers) {
  const mine = prose.stops?.[id];
  const theirs = fallback?.stops?.[id];
  if (!mine && !theirs) return null;

  const pick = (fn) => fn(mine) ?? fn(theirs);
  const out = {
    title: pick((s) => s?.title) ?? stop.name,
    where: pick((s) => s?.where) ?? null,
    hints: pick((s) => s?.hints) ?? [],
    payoff: pick((s) => s?.payoff) ?? null,
    // Images and their captions fall back to the default language too; the
    // files themselves are shared, only the captions are prose.
    images: pick((s) => s?.images) ?? [],
    // Recommendations fall back to the default language like everything else,
    // so a translation only has to restate them if it wants different ones.
    nearby: pick((s) => s?.nearby) ?? [],
    // Where a day of walking ends, the notice that says so. Only the stop that
    // ends a day has one.
    dayEnd: pick((s) => s?.dayEnd) ?? null,
  };

  for (const r of registers) {
    const clue = pick((s) => s?.[r]?.clue);
    if (!clue) { warn(`stop ${stop.n} (${lang}): no "${r}" clue`); return null; }
    out[r] = { clue };
  }
  if (!out.payoff) warn(`stop ${stop.n} (${lang}): no payoff — the unlock screen will be empty`);
  if (mine == null) warn(`stop ${stop.n}: no ${lang} prose, fell back to default language`);
  return out;
}

// --- spoiler check --------------------------------------------------------

// A clue must never contain its own answer, and nothing that renders before the
// player has answered — the page title, the welcome screen, stop 1's panel —
// may contain the answer to stop 1.
//
// This is easy to do by accident: naming the tour after the Roman city puts
// stop 1's answer in the <title>, and no amount of encryption helps once the
// word is sitting on the welcome screen.
//
// The last hint is exempt. Giving away the answer is what it is for.
const strip = (html) => String(html ?? "").replace(/<[^>]*>/g, " ");

function containsKey(haystack, key) {
  const words = normalize(strip(haystack)).split(" ");
  const needle = key.split(" ");
  for (let i = 0; i + needle.length <= words.length; i++) {
    if (needle.every((w, j) => words[i + j] === w)) return true;
  }
  return false;
}

function checkSpoilers(stop, prose, keys, registers, era, extra = []) {
  const visible = [
    prose.title, prose.where,
    // The act label sits above the clue on the stop's own screen, so it counts.
    //
    // era.dates is deliberately NOT checked: the interface does not render it.
    // If it ever does, add it back here — several act ranges contain years that
    // are themselves answers ("1714 — 1888" spans the answers to stops 9 and
    // 11), so showing dates would spoil two stops at once.
    era?.act, era?.title,
    ...registers.map((r) => prose[r]?.clue),
    // Every hint but the last, which is allowed to be the answer.
    //
    // The map query counts too: it is not on screen, but tapping it opens Maps
    // showing whatever it names. A hint pointing at "Plaça del Rei" gives away
    // a stop whose answer is Plaça del Rei.
    ...(prose.hints ?? []).slice(0, -1).flatMap((h) => [h.l, h.t, h.map]),
    ...extra,
  ];
  for (const key of keys) {
    for (const text of visible) {
      if (text && containsKey(text, key)) {
        warn(`stop ${stop.n}: the answer "${key}" appears in text shown before it is answered`);
        return;
      }
    }
  }
}

// --- plates ---------------------------------------------------------------

async function loadPlates(cityDir) {
  const dir = path.join(cityDir, "plates");
  if (!existsSync(dir)) return {};
  // Keyed by full filename: a stop refers to its images by name in stops.json.
  const plates = {};
  for (const file of await readdir(dir)) {
    const ext = path.extname(file).toLowerCase();
    const type = PLATE_TYPES[ext];
    if (!type) continue;
    const bytes = new Uint8Array(await readFile(path.join(dir, file)));
    if (bytes.length > IMAGE_WARN_BYTES) {
      warn(`plates/${file} is ${Math.round(bytes.length / 1024)} KB — resize for a phone screen (~750px wide, WebP q75) before this ships`);
    }
    plates[file] = { type, bytes };
  }
  return plates;
}

// --- build one language ---------------------------------------------------

async function buildLanguage(city, route, lang, cityDir, plates, fallbackProse) {
  const prose = await readJSON(path.join(cityDir, lang, "stops.json"));
  const ui = await readJSON(path.join(cityDir, lang, "ui.json"));
  const registers = city.registers ?? ["visitor"];

  // Resolve prose first, so a stop missing its text stops the chain cleanly
  // rather than sealing a half-empty payload.
  const resolved = [];
  for (const stop of route.stops) {
    const p = resolveProse(stop.id, stop, lang, prose, fallbackProse, registers);
    if (!p) { warn(`stop ${stop.n} (${stop.id}): no usable prose — chain ends here`); break; }
    resolved.push({ stop, prose: p });
  }
  if (!resolved.length) throw new Error(`${lang}: no stops have prose`);

  // Each image is sealed once, under its own random key, and the key rides
  // inside the answer-keyed payload. So a picture costs its size once, not once
  // per accepted answer variant, and it still cannot spoil its stop.
  const assets = {};
  const imageKeys = new Map();

  // Recordings, from tools/tts.mjs. Sealed like the pictures — under a random
  // key that rides inside the answer-keyed payload — but written as their own
  // files and fetched only when the stop is unlocked. Half an hour of speech
  // does not belong in a bundle that must download before the first clue.
  // The welcome and the first clue ship in the clear, like their text.
  const audioDir = path.join(cityDir, lang, "audio");
  const audioManifest = existsSync(path.join(audioDir, "manifest.json"))
    ? await readJSON(path.join(audioDir, "manifest.json")) : {};
  const audioRefs = new Map();
  const audioRef = async (key, sealed) => {
    const m = audioManifest[key];
    if (!m) return null;
    if (audioRefs.has(key)) return audioRefs.get(key);
    // A listed recording that is not on disk (mid re-render, or a partial
    // commit) costs that screen its narrator, not the build.
    if (!existsSync(path.join(audioDir, m.file))) {
      warn(`${lang}: recording ${m.file} is in the audio manifest but not on disk — no narrator for ${key}`);
      audioRefs.set(key, null);
      return null;
    }
    const bytes = await readFile(path.join(audioDir, m.file));
    await mkdir(path.join(OUT, "audio", lang), { recursive: true });
    const common = { type: "audio/mpeg", seconds: m.seconds, bytes: m.bytes };
    let ref;
    if (sealed) {
      const k = await randomContentKey();
      const blob = await sealWithKey(k, bytes);
      const file = `audio/${lang}/${key}.${m.hash}.bin`;
      // Raw: 12-byte IV, then the ciphertext. No JSON, no base64 — it is fetched
      // as bytes and decrypted as bytes.
      await writeFile(path.join(OUT, file), Buffer.concat([Buffer.from(fromB64(blob.iv)), Buffer.from(fromB64(blob.data))]));
      ref = { url: `/tours/${file}`, key: await exportKey(k), ...common };
    } else {
      const file = `audio/${lang}/${key}.${m.hash}.mp3`;
      await writeFile(path.join(OUT, file), bytes);
      ref = { url: `/tours/${file}`, ...common };
    }
    audioRefs.set(key, ref);
    return ref;
  };
  const audioForRegisters = async (prefix, sealed) => {
    const out = {};
    for (const r of registers) out[r] = await audioRef(`${prefix}.${r}`, sealed);
    return Object.values(out).some(Boolean) ? out : null;
  };
  const sealImage = async (stop, image) => {
    const plate = plates[image.file];
    if (!plate) {
      warn(`stop ${stop.n}: image "${image.file}" is listed but not in plates/ — skipped`);
      return null;
    }
    // Keys are kept apart from the assets map: assets ship in the clear, and
    // a key sitting next to its ciphertext would undo the whole point.
    if (!imageKeys.has(image.file)) {
      const key = await randomContentKey();
      const blob = await sealWithKey(key, plate.bytes);
      assets[image.file] = { type: plate.type, ...blob };
      imageKeys.set(image.file, await exportKey(key));
    }
    return {
      id: image.file,
      key: imageKeys.get(image.file),
      label: image.label ?? null,
      caption: image.caption ?? null,
      // Which paragraph of the history it follows; absent = after all of it.
      after: image.after ?? null,
      // Somewhere to read more — a source, ideally. Rendered as a link under
      // the caption, opening in a new tab like every other outbound link.
      link: image.link ?? null,
      // "clue": shown on the stop's clue screen, before it is answered — a
      // landmark to walk past, never the answer. Anything else: on the payoff.
      in: image.in === "clue" ? "clue" : "payoff",
    };
  };
  const sealImages = async (entry, where) => {
    const refs = [];
    for (const image of entry.prose.images ?? []) {
      if ((image.in === "clue" ? "clue" : "payoff") !== where) continue;
      const ref = await sealImage(entry.stop, image);
      if (ref) refs.push(ref);
    }
    return refs;
  };

  // The panel the player reads while walking.
  const cluePanel = (entry) => ({
    n: entry.stop.n,
    id: entry.stop.id,
    era: entry.stop.era,
    title: entry.prose.title,
    where: entry.prose.where,
    hints: entry.prose.hints,
    ...Object.fromEntries(registers.map((r) => [r, entry.prose[r]])),
  });

  const lastStopNumber = route.stops[route.stops.length - 1].n;

  // The panel shown once they have answered, plus the next clue.
  //
  // "final" means the tour is genuinely over, not merely that the build ran out
  // of material. While stops are still being written the chain stops early, and
  // that has to read as "more to come" rather than as the finale — otherwise a
  // playtester gets the closing screen three stops in.
  // Recommendations ride inside the sealed payload, not alongside it. A café
  // named next to stop 12 tells you where stop 12 is; leaving them in the clear
  // would hand over the route without anyone answering anything.
  const unlockPanel = async (entry, next) => ({
    n: entry.stop.n,
    // The answered stop's own header, so the unlock screen can say where the
    // player is — the Tour has already moved on to the next stop by then.
    title: entry.prose.title,
    era: entry.stop.era,
    payoff: entry.prose.payoff,
    nearby: entry.prose.nearby ?? [],
    dayEnd: entry.prose.dayEnd ?? null,
    // The next stop's clue is shown on this screen, so its pictures are sealed
    // here too, under this stop's answer — the same door the clue text is behind.
    images: [
      ...await sealImages(entry, "payoff"),
      ...(next ? await sealImages(next, "clue") : []),
    ],
    next: next ? cluePanel(next) : null,
    // What can be listened to from this screen onwards: this stop's history,
    // the next clue, and the act break if one sits between them.
    audio: {
      payoff: await audioRef(`payoff.${entry.stop.id}`, true),
      next: next ? await audioForRegisters(`clue.${next.stop.id}`, true) : null,
      era: next && next.stop.era !== entry.stop.era ? await audioRef(`era.${next.stop.era}`, true) : null,
    },
    final: entry.stop.n === lastStopNumber,
    truncated: !next && entry.stop.n !== lastStopNumber,
  });

  // Trim to the stops that can actually be answered, *before* deciding what
  // each unlock screen points at.
  //
  // A stop with no answer yet is the end of the playable chain, not merely an
  // unsealable stop. If it were still handed out as the "next" clue, the player
  // would walk to it, type the right thing, and be told they were wrong — for
  // ever, with no way forward and nothing explaining why. Ending the chain at
  // the last answerable stop makes the truncation notice appear instead.
  const withKeys = resolved.map((entry) => ({ ...entry, keys: acceptedKeys(entry.stop) }));

  // Check every stop that has an answer, including those beyond the sealable
  // prefix. A spoiler in stop 12 is worth knowing about while stop 12 is being
  // written, not months later when stop 6 finally gets its answer and the rest
  // of the chain is sealed for the first time.
  withKeys.forEach((entry, i) => {
    if (!entry.keys.length) return;
    const alsoVisible = i === 0
      ? [city.title, city.subtitle, JSON.stringify(ui.welcome ?? {})]
      : [];
    checkSpoilers(entry.stop, entry.prose, entry.keys, registers,
      prose.eras?.[entry.stop.era], alsoVisible);

    // A picture on the clue is seen before the stop is answered, so its words
    // are checked like the clue's own. And the first clue ships in the clear,
    // with no earlier stop to seal a picture under, so it cannot have one.
    for (const image of entry.prose.images ?? []) {
      if (image.in !== "clue") continue;
      if (i === 0) { warn(`stop ${entry.stop.n}: a clue picture cannot be sealed on the first stop — skipped`); continue; }
      const text = [image.label, image.caption].filter(Boolean).join(" ");
      for (const key of entry.keys) {
        if (containsKey(text, key)) warn(`stop ${entry.stop.n}: clue picture "${image.file}" gives away the answer "${key}"`);
      }
    }

    // Stop n's unlock screen shows its recommendations AND stop n+1's clue, at
    // the same moment, before n+1 has been answered. So a recommendation must
    // not name the next stop's answer — the bar called Bastaix is a fine thing
    // to suggest once the bastaixos have been named, and a spoiler before.
    const next = withKeys[i + 1];
    if (!next?.keys.length) return;
    for (const place of entry.prose.nearby ?? []) {
      const text = [place.name, place.note, place.kind].filter(Boolean).join(" ");
      for (const key of next.keys) {
        if (containsKey(text, key)) {
          warn(`stop ${entry.stop.n}: recommendation ${JSON.stringify(place.name)} gives away stop ${next.stop.n}'s answer "${key}"`);
        }
      }
    }
  });

  const sealable = [];
  for (const entry of withKeys) {
    if (!entry.keys.length) {
      warn(`stop ${entry.stop.n} (${entry.stop.id}): no answer yet — the tour ends at stop ${entry.stop.n - 1}`);
      break;
    }
    sealable.push(entry);
  }
  if (!sealable.length) throw new Error(`${lang}: no stop has both prose and an answer`);

  // Release cap. The tour is public before it is finished, so stops past
  // city.releasedThrough are left out of the bundle entirely — not hidden,
  // absent — and the player gets the "that's as far as it goes" screen after
  // the last released stop. Everything is still resolved and spoiler-checked
  // above, so problems in unreleased stops surface now, not at release.
  const cap = Number(city.releasedThrough);
  if (cap >= 1 && !process.env.CITYTOUR_RELEASE_ALL) {
    const before = sealable.length;
    sealable.splice(sealable.findIndex((e) => e.stop.n > cap) === -1 ? before : sealable.findIndex((e) => e.stop.n > cap));
    if (sealable.length < before) {
      console.log(`    released through stop ${cap}: ${before - sealable.length} finished stop(s) held back (CITYTOUR_RELEASE_ALL=1 to build them)`);
    }
  }

  const sealed = [];
  let sealedThrough = sealable[0].stop.n;

  for (let i = 0; i < sealable.length; i++) {
    const entry = sealable[i];
    const next = sealable[i + 1] ?? null;
    const keys = entry.keys;

    // Stop 1 additionally has the whole unsealed shell to worry about: the tour
    // title, the welcome screen, and anything else on screen before a single
    // answer has been typed.
    const alsoVisible = i === 0
      ? [city.title, city.subtitle, JSON.stringify(ui.welcome ?? {})]
      : [];
    checkSpoilers(entry.stop, entry.prose, keys, registers,
      prose.eras?.[entry.stop.era], alsoVisible);
    // Same payload, one blob per accepted key. This is what buys back the
    // input tolerance that turning the answer into a key costs us.
    const payload = await unlockPanel(entry, next);
    for (const key of keys) sealed.push({ n: entry.stop.n, ...(await sealJSON(key, payload)) });
    sealedThrough = entry.stop.n;

    if (!next) break;
  }

  return {
    bundle: {
      v: route.v ?? 1,
      city: city.id,
      lang,
      generated: null,          // set by the caller, so the hash stays stable
      kdf: { iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
      title: city.title,
      subtitle: city.subtitle,
      eras: city.eras.map((e) => ({ ...e, ...(prose.eras?.[e.id] ?? {}) })),
      registers,
      defaultRegister: city.defaultRegister ?? registers[0],
      scoring: city.scoring ?? null,
      feedbackEndpoint: city.feedbackEndpoint ?? null,
      author: city.author ?? null,
      total: route.stops.length,
      ui,
      stop1: cluePanel(resolved[0]),
      audio: {
        welcome: await audioRef("welcome", false),
        stop1: await audioForRegisters(`clue.${resolved[0].stop.id}`, false),
      },
      sealed,
      assets,
    },
    sealedThrough,
    stopsWithProse: resolved.length,
  };
}

// --- shipping the app code ------------------------------------------------

// The browser can only import from inside the web root, but src/lib is also
// imported by these tools, so it cannot simply live in public/. Copy it in,
// preserving the directory shape so relative imports keep resolving.
//
// No bundler, no transpile: what runs in the browser is the file on disk.
async function copyAppCode() {
  const dest = path.join(ROOT, "public", "js");
  await rm(dest, { recursive: true, force: true });

  let count = 0;
  for (const dir of ["lib", "app"]) {
    const from = path.join(ROOT, "src", dir);
    await mkdir(path.join(dest, dir), { recursive: true });
    for (const file of await readdir(from)) {
      if (!file.endsWith(".js")) continue;
      await copyFile(path.join(from, file), path.join(dest, dir, file));
      count++;
    }
  }
  console.log(`\njs/ — ${count} modules copied`);
}

// --- main -----------------------------------------------------------------

async function main() {
  const cities = [];
  for (const entry of await readdir(SRC, { withFileTypes: true })) {
    if (entry.isDirectory() && existsSync(path.join(SRC, entry.name, "city.json"))) {
      cities.push(entry.name);
    }
  }
  if (!cities.length) throw new Error(`no cities found in ${SRC}`);

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  const manifest = { v: 1, cities: [] };

  for (const id of cities) {
    const cityDir = path.join(SRC, id);
    const city = await readJSON(path.join(cityDir, "city.json"));
    const route = await readJSON(path.join(cityDir, "route.json"));
    const plates = await loadPlates(cityDir);

    console.log(`\n${city.title} (${id}) — ${route.stops.length} stops, ${Object.keys(plates).length} plates`);

    const fallbackProse = await readJSON(
      path.join(cityDir, city.defaultLanguage, "stops.json")
    );

    const entry = {
      id, title: city.title, subtitle: city.subtitle,
      defaultLanguage: city.defaultLanguage, languages: [],
    };

    for (const lang of city.languages) {
      console.log(`  ${lang}:`);
      const { bundle, sealedThrough, stopsWithProse } =
        await buildLanguage(city, route, lang, cityDir, plates, fallbackProse);

      const json = JSON.stringify(bundle);
      if (json.length > BUNDLE_WARN_BYTES) {
        warn(`${lang} bundle is ${(json.length / 1024 / 1024).toFixed(1)} MB — over the ~2 MB offline budget; shrink the images`);
      }
      const hash = createHash("sha256").update(json).digest("hex").slice(0, 8);

      // Bundles live in their own directory so the cache rules in
      // public/_headers can target them without also matching index.json.
      // Cloudflare concatenates every matching rule rather than letting the
      // most specific one win, so an overlapping glob produced a header with
      // two max-age values and cached the manifest for a year.
      const file = `bundles/${id}.${lang}.${hash}.json`;
      await mkdir(path.join(OUT, "bundles"), { recursive: true });
      await writeFile(path.join(OUT, file), json);

      const kb = Math.round(json.length / 1024);
      console.log(`    ${bundle.sealed.length} blobs, prose for ${stopsWithProse}/${route.stops.length} stops, sealed through stop ${sealedThrough} — ${file} (${kb} KB)`);

      entry.languages.push({
        lang, name: bundle.ui.name ?? lang, dir: bundle.ui.dir ?? "ltr",
        file, bytes: json.length, sealedThrough,
      });
    }
    manifest.cities.push(entry);
  }

  await writeFile(path.join(OUT, "index.json"), JSON.stringify(manifest, null, 2));
  console.log(`\nindex.json — ${manifest.cities.length} city/cities`);

  await copyAppCode();
  console.log(warnings.length ? `\n${warnings.length} warning(s).` : "\nNo warnings.");
}

main().catch((err) => { console.error(`\nBuild failed: ${err.message}`); process.exit(1); });
