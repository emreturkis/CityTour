#!/usr/bin/env node
//
// Walks the built bundle the way a player would, and checks the things that
// would be expensive to discover on a street in Barcelona.
//
// Run after every build:  npm run build && npm test

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalize } from "../src/lib/normalize.js";
import { acceptVariants } from "./variants.mjs";
import { Tour, encodeResume, decodeResume, pickLanguage } from "../src/app/content.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "tours");

let passed = 0, failed = 0;
const ok = (name) => { passed++; console.log(`  ok   ${name}`); };
const bad = (name, detail) => { failed++; console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`); };
const check = (name, cond, detail) => (cond ? ok(name) : bad(name, detail));

const readJSON = async (p) => JSON.parse(await readFile(p, "utf8"));
const load = (bundle) => new Tour(bundle);

// --- normalization --------------------------------------------------------

function testNormalization() {
  console.log("\nnormalization");
  const cases = [
    ["Barcino", "barcino"],
    ["  BARCINO  ", "barcino"],
    ["Santa Àgata", "santa agata"],
    ["Santa Agata!", "santa agata"],
    ["L'Honor", "honor"],
    ["de l'Honor", "honor"],
    ["El Tripi", "tripi"],
    ["Plaça del Tripi", "placa tripi"],
    ["Los Cañones", "canones"],
    ["Els Canons", "canons"],
    ["Homage to Catalonia", "homage to catalonia"],
    ["forty-two", "forty two"],
  ];
  for (const [input, want] of cases) {
    const got = normalize(input);
    check(`${JSON.stringify(input)} -> ${JSON.stringify(want)}`, got === want, `got ${JSON.stringify(got)}`);
  }
}

// --- the chain ------------------------------------------------------------

async function testChain(bundle, route, stopsProse) {
  console.log("\nthe chain");

  const answerFor = (n) => route.stops.find((s) => s.n === n)?.answer;

  check("stop 1 ships in the clear", bundle.stop1?.n === 1 && !!bundle.stop1.visitor?.clue);

  // The attack that would actually happen: open the file and read ahead.
  const raw = JSON.stringify(bundle);
  const leaked = ["Mont Tàber", "millstone", "Santa Àgata", "garum", "Paradís"]
    .filter((needle) => raw.includes(needle));
  check("nothing past stop 1 is readable in the file", leaked.length === 0, `leaked: ${leaked.join(", ")}`);

  const tour = load(bundle);
  check("starts at stop 1", tour.stopNumber === 1);
  check("clue renders in the default register", !!tour.clue.clue && tour.clue.register === "visitor");

  const wrong = await tour.submit("barcelona");
  check("a wrong answer is rejected", !wrong.ok && wrong.reason === "wrong");
  check("a wrong answer does not advance", tour.stopNumber === 1);

  // Walk as far as the bundle was sealed.
  const lastRouteStop = route.stops[route.stops.length - 1].n;
  let n = 1, last = null;
  while (!tour.isFinished && !tour.isTruncated) {
    const answer = answerFor(n);
    if (!answer) break;
    const result = await tour.submit(answer);
    if (!result.ok) { bad(`stop ${n}: "${answer}" unlocks`); break; }
    ok(`stop ${n}: "${answer}" unlocks`);
    check(`stop ${n}: payoff arrives with the unlock`, !!result.unlocked.payoff);
    if (stopsProse?.stops?.[route.stops[n - 1].id]?.dayEnd) {
      check(`stop ${n}: end-of-day notice arrives with the unlock`, !!result.unlocked.dayEnd?.title);
    }
    last = result;
    if (result.finished || result.truncated) break;
    check(`stop ${n}: next clue arrives with it`, !!result.unlocked.next);
    n = tour.stopNumber;
  }

  // Running out of written stops must not read as finishing the tour. Getting
  // this wrong shows a playtester the closing screen three stops in.
  if (last?.truncated || last?.finished) {
    const genuinelyLast = last.unlocked.n === lastRouteStop;
    check("the last sealed stop reports finished only if it is the last stop",
      last.finished === genuinelyLast,
      `stop ${last.unlocked.n} of ${lastRouteStop} reported finished=${last.finished}`);
    check("an unwritten tail reports as truncated, not finished",
      last.truncated === !genuinelyLast);
    check("isFinished is false while stops are unwritten", tour.isFinished === genuinelyLast);
  }
  return tour;
}

// --- accepted variants ----------------------------------------------------

async function testVariants(bundle, route) {
  console.log("\naccepted variants");

  const sealedStops = [...new Set(bundle.sealed.map((b) => b.n))];
  for (const n of sealedStops) {
    const stop = route.stops.find((s) => s.n === n);
    const variants = acceptVariants(stop);

    // Replay to this stop, then try every variant from a fresh copy each time.
    for (const variant of variants) {
      const tour = load(bundle);
      let reached = true;
      for (let i = 1; i < n; i++) {
        if (!(await tour.submit(route.stops.find((s) => s.n === i).answer)).ok) { reached = false; break; }
      }
      if (!reached) continue;
      const result = await tour.submit(variant);
      check(`stop ${n}: "${variant}"`, result.ok);
    }
  }

  // Variants that collapse under normalization must not be sealed twice.
  let expected = 0;
  for (const n of sealedStops) {
    const stop = route.stops.find((s) => s.n === n);
    const keys = new Set(
      acceptVariants(stop).map(normalize)
    );
    expected += keys.size;
  }
  check(`${bundle.sealed.length} blobs, one per distinct key`, bundle.sealed.length === expected,
    `expected ${expected}`);
}

// --- resume ---------------------------------------------------------------

async function testResume(bundle, route) {
  console.log("\nresume");

  const tour = load(bundle);
  await tour.submit(route.stops[0].answer);
  await tour.submit(route.stops[1].answer);

  const token = tour.resumeToken;
  check("token round-trips", decodeResume(token)?.stop === tour.stopNumber);
  check("token carries the answers, not a claim", decodeResume(token).a === undefined
    ? decodeResume(token).answers.length === 2 : false);

  const resumed = load(bundle);
  const result = await resumed.restore(decodeResume(token).answers);
  check("a resumed player lands where they left off", result.ok && resumed.stopNumber === tour.stopNumber,
    `landed on ${resumed.stopNumber}, expected ${tour.stopNumber}`);

  const forged = load(bundle);
  const forgedResult = await forged.restore(["barcino", "nonsense"]);
  check("a forged token gets no further than its first lie", !forgedResult.ok && forged.stopNumber === 2);

  check("garbage decodes to null", decodeResume("!!!!") === null);

  let threw = false;
  try {
    decodeResume(encodeResume(1, []).replace(/^./, "x"));
  } catch (e) { threw = e.code === "STALE_RESUME"; }
  const stale = Buffer.from(JSON.stringify({ v: 99, s: 3, a: [] })).toString("base64url");
  try { decodeResume(stale); } catch (e) { threw = e.code === "STALE_RESUME"; }
  check("an old-version token fails loudly", threw);

  check("the token never rides in the query string", !tour.resumeUrl("https://x.test/").includes("?"));
  check("the token rides in the fragment", tour.resumeUrl("https://x.test/").includes("#r="));
}

// --- progress on the device -----------------------------------------------

async function testProgress(bundle, route) {
  console.log("\nsaved progress");

  // Node has no localStorage; stand one up so the real code path is exercised.
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };

  const { readProgress, clearProgress } = await import("../src/app/content.js");
  const answerFor = (n) => route.stops.find((s) => s.n === n)?.answer;

  store.clear();
  check("nothing saved before anything is answered", readProgress("barcelona") === null);

  const tour = load(bundle);
  await tour.submit(answerFor(1));
  await tour.submit(answerFor(2));
  check("progress is written as each stop is unlocked",
    readProgress("barcelona")?.answers.length === 2);

  // The crash we are actually defending against: the page is discarded.
  const reopened = load(bundle);
  const result = await reopened.restore(readProgress("barcelona").answers);
  check("a discarded page comes back to the same stop",
    result.ok && reopened.stopNumber === tour.stopNumber,
    `came back to ${reopened.stopNumber}, was on ${tour.stopNumber}`);

  check("another city's progress is ignored", readProgress("madrid") === null);

  // Content drift: an answer is rewritten under a saved game.
  const drifted = load(bundle);
  const partial = await drifted.restore([answerFor(1), "no-longer-the-answer", answerFor(3)]);
  check("a rewritten answer keeps everything before it, not nothing",
    !partial.ok && partial.replayed === 1 && drifted.stopNumber === 2,
    `replayed ${partial.replayed}, landed on ${drifted.stopNumber}`);

  clearProgress();
  check("starting over clears it", readProgress("barcelona") === null);

  delete globalThis.localStorage;
}

// --- scoring ---------------------------------------------------------------

async function testScoring(bundle, route) {
  console.log("\nscoring");
  const answerFor = (n) => route.stops.find((s) => s.n === n)?.answer;

  const clean = load(bundle);
  await clean.submit(answerFor(1));
  check("five points for a stop found first time", clean.score.perStop[1] === 5,
    `got ${clean.score.perStop[1]}`);

  const fumbled = load(bundle);
  await fumbled.submit("nope");
  await fumbled.submit("still nope");
  await fumbled.submit(answerFor(1));
  check("one point lost per wrong answer", fumbled.score.perStop[1] === 3,
    `got ${fumbled.score.perStop[1]}`);

  // The distinction that matters: a hint the app opened is not a hint you took.
  const helped = load(bundle);
  helped.takeHint();
  await helped.submit(answerFor(1));
  check("a hint you chose costs a point", helped.score.perStop[1] === 4,
    `got ${helped.score.perStop[1]}`);

  const rescued = load(bundle);
  await rescued.submit("a"); await rescued.submit("b"); await rescued.submit("c");
  await rescued.submit(answerFor(1));
  check("the self-opening ladder after three wrong answers is free",
    rescued.score.perStop[1] === 2, `got ${rescued.score.perStop[1]}`);

  const struggled = load(bundle);
  for (const g of ["a", "b", "c", "d", "e", "f"]) await struggled.submit(g);
  struggled.takeHint(); struggled.takeHint(); struggled.takeHint();
  await struggled.submit(answerFor(1));
  check("never below one — they still walked there",
    struggled.score.perStop[1] === 1, `got ${struggled.score.perStop[1]}`);

  // A full clean run is 100.
  const perfect = load(bundle);
  for (const s of route.stops) {
    const r = await perfect.submit(s.answer);
    if (!r.ok || r.finished || r.truncated) break;
  }
  // With a release cap only part of the route is sealed, so a flawless walk of
  // what exists scores (sealed / total) of 100. It is 100 only once it all ships.
  const sealedCount = new Set(bundle.sealed.map((b) => b.n)).size;
  const expectPerfect = Math.round((sealedCount / route.stops.length) * 100);
  check(`a flawless walk of every sealed stop scores ${expectPerfect}`,
    perfect.score.outOf100 === expectPerfect, `got ${perfect.score.outOf100}`);

  check("counters reset between stops", perfect.score.perStop[2] === 5);

  // Score survives the page being thrown away.
  const carried = load(bundle);
  carried.setScores(perfect.score.perStop);
  check("a restored score is reinstated, not recomputed",
    carried.score.outOf100 === expectPerfect, `got ${carried.score.outOf100}`);
}

// --- language resolution --------------------------------------------------

function testLanguage() {
  console.log("\nlanguage resolution");
  const available = [{ lang: "en" }, { lang: "es" }, { lang: "ca" }];

  check("an explicit ?lang wins", pickLanguage(available, { requested: "ca", stored: "es" }) === "ca");
  check("a stored choice beats the browser", pickLanguage(available, { stored: "es", navigator: ["ca"] }) === "es");
  check("the browser is used when nothing else is set", pickLanguage(available, { navigator: ["ca-ES", "es"] }) === "ca");
  check("a regional tag matches its base language", pickLanguage(available, { navigator: ["es-MX"] }) === "es");
  check("an unavailable language falls back", pickLanguage(available, { requested: "de", fallback: "en" }) === "en");
  check("english-only still resolves", pickLanguage([{ lang: "en" }], { navigator: ["fr"] , fallback: "en" }) === "en");
}

// --- main -----------------------------------------------------------------

async function main() {
  const manifest = await readJSON(path.join(OUT, "index.json"));
  const city = manifest.cities[0];
  const route = await readJSON(path.join(ROOT, "src", "content", city.id, "route.json"));

  console.log(`Testing ${city.title} — ${city.languages.map((l) => l.lang).join(", ")}`);

  testNormalization();
  testLanguage();

  for (const lang of city.languages) {
    console.log(`\n--- bundle: ${lang.lang} (sealed through stop ${lang.sealedThrough}) ---`);
    const bundle = await readJSON(path.join(OUT, lang.file));
    // Prose that defines a day's end, in this language or the fallback.
    const prosePath = (l) => path.join(ROOT, "src", "content", city.id, l, "stops.json");
    const stopsProse = await readJSON(prosePath(lang.lang)).catch(() => readJSON(prosePath("en")));
    await testChain(bundle, route, stopsProse);
    await testVariants(bundle, route);
    await testResume(bundle, route);
    await testProgress(bundle, route);
    await testScoring(bundle, route);
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });
