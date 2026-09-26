// Content loading, language resolution, and the unlock chain.
//
// Everything the UI needs to render a stop comes from here. The UI never sees a
// key, a salt, or a blob — it asks for the current panel and submits answers.
//
// One fetch of the manifest, one fetch of a bundle, and the tour is fully
// playable with the radio off.

import { normalize } from "../lib/normalize.js";
import { unsealJSON, unsealBytesWithKey, unsealBinaryWithKey, toB64, fromB64 } from "../lib/seal.js";

const LANG_KEY = "citytour.lang";
const REGISTER_KEY = "citytour.register";
const PROGRESS_KEY = "citytour.progress";
const TOKEN_VERSION = 1;

// --- resume token ---------------------------------------------------------
//
// A capability, not a claim. It carries the answers because stop 7 cannot be
// decrypted without stop 6's answer. Unsigned on purpose: a forged token simply
// fails to decrypt.
//
// It lives in the URL fragment, never the query string. Fragments are not sent
// to the server, which keeps answers out of access logs and Referer headers.

const b64urlEncode = (s) =>
  toB64(new TextEncoder().encode(s)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const b64urlDecode = (s) =>
  new TextDecoder().decode(fromB64(s.replace(/-/g, "+").replace(/_/g, "/")));

export function encodeResume(stopNumber, answers) {
  return b64urlEncode(JSON.stringify({ v: TOKEN_VERSION, s: stopNumber, a: answers }));
}

// Returns null for anything malformed, and throws only for a version mismatch —
// an old link after a stop reorder must fail loudly, not silently misroute.
export function decodeResume(token) {
  let parsed;
  try {
    parsed = JSON.parse(b64urlDecode(token));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.a)) return null;
  if (parsed.v !== TOKEN_VERSION) {
    const err = new Error("resume token is from an older version of the tour");
    err.code = "STALE_RESUME";
    throw err;
  }
  return { stop: parsed.s, answers: parsed.a };
}

export function readResumeFromUrl(hash = globalThis.location?.hash ?? "") {
  const m = /[#&]r=([A-Za-z0-9\-_]+)/.exec(hash);
  return m ? m[1] : null;
}

// --- language -------------------------------------------------------------

// Resolve the language before anything is fetched, so we only ever download
// one bundle. An explicit choice always wins over a guess.
//
//   ?lang=      the player followed a link that named a language
//   storage     the player chose one here before
//   navigator   their browser's preferences, best match first
//   default     the language the tour was written in
export function pickLanguage(available, opts = {}) {
  const codes = available.map((l) => (typeof l === "string" ? l : l.lang));
  const has = (code) => codes.find((c) => c.toLowerCase() === code.toLowerCase());
  const base = (code) => codes.find((c) => c.toLowerCase().split("-")[0] === code.toLowerCase().split("-")[0]);

  const candidates = [
    opts.requested,
    opts.stored,
    ...(opts.navigator ?? []),
  ];

  for (const c of candidates) {
    if (!c) continue;
    const hit = has(c) ?? base(c);
    if (hit) return hit;
  }
  return has(opts.fallback ?? "") ?? codes[0];
}

function browserLanguages() {
  const nav = globalThis.navigator;
  if (!nav) return [];
  return nav.languages?.length ? [...nav.languages] : nav.language ? [nav.language] : [];
}

const storage = {
  get(key) { try { return globalThis.localStorage?.getItem(key) ?? null; } catch { return null; } },
  set(key, value) { try { globalThis.localStorage?.setItem(key, value); } catch { /* private mode */ } },
};

// --- progress on this device ----------------------------------------------
//
// The same answers the resume link carries, kept on the device so a reload does
// not cost somebody an afternoon. Without this, progress lives only in memory:
// iOS discards backgrounded pages under memory pressure, and three hours of
// walking with the camera open is exactly that pressure. A player who tapped a
// map link and came back would find themselves at stop 1 with no way back.
//
// This exposes nothing new. It is the answers the player has already earned,
// on their own device, and it never leaves it.
//
// Deliberately NOT keyed by language: the answers are carved into walls, so
// they are the same in every language, and switching language mid-tour must not
// throw progress away.

export function saveProgress(city, answers, scores) {
  if (!answers?.length) return;
  storage.set(PROGRESS_KEY, JSON.stringify({
    v: TOKEN_VERSION, city, a: answers, p: scores ?? {},
  }));
}

export function readProgress(city) {
  try {
    const raw = storage.get(PROGRESS_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (saved?.v !== TOKEN_VERSION) return null;      // old version, start clean
    if (!Array.isArray(saved.a) || !saved.a.length) return null;
    if (city && saved.city !== city) return null;     // a different city's tour
    return { answers: saved.a, scores: saved.p ?? {} };
  } catch {
    return null;
  }
}

export function clearProgress() {
  try {
    globalThis.localStorage?.removeItem(PROGRESS_KEY);
  } catch { /* private mode */ }
}

// --- feedback --------------------------------------------------------------
//
// Queued on the device and flushed when an endpoint exists, which is the same
// shape the telemetry design uses. Nothing identifying is attached and nothing
// is asked for: no name, no email, no id. A rating and, if they want, some
// words. That keeps the promise made on the welcome screen intact.
//
// It is best-effort by design. A failed send must never be shown to somebody
// who has just walked for three hours.

const FEEDBACK_KEY = "citytour.feedback";
const FEEDBACK_MAX = 5;
export const FEEDBACK_TEXT_LIMIT = 1000;

export function queueFeedback(entry) {
  let queue = [];
  try {
    queue = JSON.parse(storage.get(FEEDBACK_KEY) ?? "[]");
    if (!Array.isArray(queue)) queue = [];
  } catch { queue = []; }

  queue.push({
    v: TOKEN_VERSION,
    rating: entry.rating,
    text: String(entry.text ?? "").slice(0, FEEDBACK_TEXT_LIMIT),
    city: entry.city ?? null,
    lang: entry.lang ?? null,
    score: entry.score ?? null,
  });

  storage.set(FEEDBACK_KEY, JSON.stringify(queue.slice(-FEEDBACK_MAX)));
  return queue.length;
}

export function pendingFeedback() {
  try {
    const queue = JSON.parse(storage.get(FEEDBACK_KEY) ?? "[]");
    return Array.isArray(queue) ? queue : [];
  } catch { return []; }
}

// Send anything queued. Silent either way: this is never allowed to surface an
// error to the player, and it clears the queue only on a send it believes went.
export async function flushFeedback(endpoint) {
  const queue = pendingFeedback();
  if (!endpoint || !queue.length) return false;
  try {
    const body = JSON.stringify({ feedback: queue });
    const sent = navigator.sendBeacon?.(endpoint, new Blob([body], { type: "application/json" }));
    if (!sent) {
      await fetch(endpoint, { method: "POST", body, keepalive: true,
        headers: { "content-type": "application/json" } });
    }
    storage.set(FEEDBACK_KEY, "[]");
    return true;
  } catch {
    return false;   // stays queued for next time
  }
}

// --- loading --------------------------------------------------------------

export async function loadManifest(base = "/tours") {
  // Always revalidate the manifest, never trust a cached copy's freshness.
  //
  // The manifest is the only file with a stable name; every bundle it points at
  // is content-hashed and immutable. If a stale manifest is ever cached, the
  // client is pinned to bundle filenames that no longer exist on the server and
  // the tour stops loading — and nothing it does afterwards can recover.
  //
  // This happened: a misconfigured header briefly served index.json as
  // immutable for a year. Response headers alone are too fragile to be the only
  // thing standing between a player and a dead tour, so the client insists too.
  //
  // "no-cache" revalidates rather than refetching, so an unchanged manifest is
  // a cheap 304, and a service worker can still answer from CacheStorage.
  const res = await fetch(`${base}/index.json`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`manifest: ${res.status}`);
  return res.json();
}

// Pick the city and language, fetch the one bundle that matches, and hand back
// a Tour. `lang` overrides everything; otherwise it is resolved as above.
export async function loadTour({ base = "/tours", city, lang, manifest } = {}) {
  if (!globalThis.crypto?.subtle) {
    const err = new Error("crypto.subtle unavailable — the tour needs a secure (https) context");
    err.code = "INSECURE_CONTEXT";
    throw err;
  }

  const m = manifest ?? (await loadManifest(base));
  const entry = city ? m.cities.find((c) => c.id === city) : m.cities[0];
  if (!entry) throw new Error(`unknown city: ${city}`);

  const url = new URL(globalThis.location?.href ?? "https://localhost/");
  const chosen = pickLanguage(entry.languages, {
    requested: lang ?? url.searchParams.get("lang"),
    stored: storage.get(LANG_KEY),
    navigator: browserLanguages(),
    fallback: entry.defaultLanguage,
  });

  const file = entry.languages.find((l) => l.lang === chosen).file;
  const res = await fetch(`${base}/${file}`);
  if (!res.ok) throw new Error(`bundle: ${res.status}`);

  storage.set(LANG_KEY, chosen);
  return new Tour(await res.json(), { available: entry.languages });
}

// --- the tour -------------------------------------------------------------

const DEFAULT_SCORING = { perStop: 5, floor: 1, hintCost: 1, multiplier: {} };

export class Tour {
  #answers = [];
  #panel;
  #unlocked = null;

  // Scoring state. Wrong answers and *chosen* hints are counted per stop while
  // the player is on it; when they get it, that becomes a fixed score for the
  // stop and the counters reset.
  #wrong = 0;
  #hintsTaken = 0;
  #scores = new Map();

  constructor(bundle, { available = [] } = {}) {
    this.bundle = bundle;
    this.lang = bundle.lang;
    this.languages = available;
    this.total = bundle.total;
    this.ui = bundle.ui;
    this.registers = bundle.registers;
    this.register =
      storage.get(REGISTER_KEY) && bundle.registers.includes(storage.get(REGISTER_KEY))
        ? storage.get(REGISTER_KEY)
        : bundle.defaultRegister;
    this.#panel = bundle.stop1;
  }

  setRegister(register) {
    if (!this.registers.includes(register)) return;
    this.register = register;
    storage.set(REGISTER_KEY, register);
  }

  // --- score --------------------------------------------------------------

  get #rules() { return { ...DEFAULT_SCORING, ...(this.bundle.scoring ?? {}) }; }

  // Called by the UI only when the player chose to open a hint. Hints the
  // ladder opens by itself after three wrong answers must not come through
  // here — see the note in city.json.
  takeHint() { this.#hintsTaken++; }

  #scoreThisStop() {
    const { perStop, floor, hintCost } = this.#rules;
    const earned = perStop - this.#wrong - (this.#hintsTaken * hintCost);
    return Math.max(floor, earned);
  }

  // Points so far, what was possible, and the same normalised to 100 — which is
  // what the finish screen shows and what a share card can carry.
  get score() {
    const { perStop, multiplier } = this.#rules;
    const factor = multiplier?.[this.register] ?? 1;
    const raw = [...this.#scores.values()].reduce((a, b) => a + b, 0);
    const best = this.total * perStop;
    return {
      points: Math.round(raw * factor),
      best: Math.round(best * factor),
      outOf100: best ? Math.round((raw / best) * 100) : 0,
      perStop: Object.fromEntries(this.#scores),
      stopsScored: this.#scores.size,
      multiplier: factor,
    };
  }

  // Reinstate a saved score. Replaying answers cannot rediscover how many tries
  // each stop took, so the numbers have to be carried, not recomputed.
  setScores(perStop) {
    this.#scores = new Map(
      Object.entries(perStop ?? {}).map(([n, p]) => [Number(n), Number(p)])
    );
  }

  get answers() { return [...this.#answers]; }
  get stopNumber() { return this.#panel?.n ?? null; }
  get era() { return this.bundle.eras.find((e) => e.id === this.#panel?.era) ?? null; }

  // The tour is over. Show the finale.
  get isFinished() { return this.#panel == null && this.#unlocked?.final === true; }

  // The chain ran out because the remaining stops have not been written yet.
  // Distinct from finishing on purpose: the UI must not show the closing screen.
  get isTruncated() { return this.#unlocked?.truncated === true; }

  // What the player reads while walking.
  get clue() {
    if (!this.#panel) return null;
    const { [this.register]: text, ...rest } = this.#panel;
    return { ...rest, ...text, register: this.register };
  }

  // What they read once they have answered. Null until they have.
  get unlocked() { return this.#unlocked; }

  // `s` is informational — restore replays the answers, which are what actually
  // unlock anything. Past the last clue there is no current stop, so record the
  // last one reached rather than writing null into the link.
  get resumeToken() {
    return encodeResume(this.stopNumber ?? this.#unlocked?.n ?? this.total, this.#answers);
  }

  resumeUrl(href = globalThis.location?.href ?? "") {
    const url = new URL(href || "https://localhost/");
    url.hash = `r=${this.resumeToken}`;
    return url.toString();
  }

  // Try an answer against every blob sealed for this stop.
  //
  // Decryption succeeding IS the correctness check — there is no stored hash to
  // compare against. A wrong answer fails the GCM tag on all of them.
  async submit(input) {
    if (!this.#panel) return { ok: false, reason: "finished" };

    const candidates = this.bundle.sealed.filter((b) => b.n === this.#panel.n);
    for (const blob of candidates) {
      const payload = await unsealJSON(input, blob);
      if (!payload) continue;

      const earned = this.#scoreThisStop();
      this.#scores.set(this.#panel.n, earned);
      this.#wrong = 0;
      this.#hintsTaken = 0;

      this.#answers.push(normalize(input));
      this.#unlocked = payload;
      this.#panel = payload.next;
      // Written the instant it is earned, not on unload: a page that is
      // discarded by the OS never gets an unload event.
      saveProgress(this.bundle.city, this.#answers, Object.fromEntries(this.#scores));
      return {
        ok: true,
        unlocked: payload,
        earned,
        finished: payload.final === true,
        truncated: payload.truncated === true,
      };
    }
    this.#wrong++;
    return { ok: false, reason: "wrong" };
  }

  // Replay a resume token or saved progress. Each answer is checked by actually
  // decrypting with it, so a forged or stale set gets no further than the first
  // one that lies — and the player is left standing at the last stop that did
  // work, rather than being thrown back to the beginning.
  //
  // That tolerance matters when the content changes under a saved game: if a
  // stop's answer is rewritten, replay stops there and keeps everything before
  // it, instead of discarding the whole afternoon.
  async restore(answers) {
    this.#answers = [];
    this.#panel = this.bundle.stop1;
    this.#unlocked = null;

    let replayed = 0;
    for (const answer of answers) {
      const result = await this.submit(answer);
      if (!result.ok) {
        return { ok: false, replayed, reachedStop: this.stopNumber };
      }
      replayed++;
      if (this.isFinished || this.isTruncated) break;
    }
    return {
      ok: true,
      replayed,
      reachedStop: this.stopNumber ?? this.#unlocked?.n ?? this.total,
    };
  }

  // The recording for what is on screen, if the author rendered one.
  // "clue" is the first clue while the player is on stop 1 (shipped in the
  // clear, like its text) and the next clue from the last unlock after that.
  audioFor(kind) {
    const top = this.bundle.audio ?? {};
    switch (kind) {
      case "welcome": return top.welcome ?? null;
      case "clue":
        if (this.#panel && this.#panel.n === this.bundle.stop1?.n) return top.stop1?.[this.register] ?? null;
        return this.#unlocked?.audio?.next?.[this.register] ?? null;
      case "payoff": return this.#unlocked?.audio?.payoff ?? null;
      case "era": return this.#unlocked?.audio?.era ?? null;
      default: return null;
    }
  }

  // Fetch a recording and, if it is sealed, decrypt it; hand back something an
  // <audio> element can play. Fetched once per session, then reused.
  #audioUrls = new Map();
  async audioObjectUrl(ref) {
    if (!ref?.url) return null;
    if (this.#audioUrls.has(ref.url)) return this.#audioUrls.get(ref.url);
    const res = await fetch(ref.url);
    if (!res.ok) throw new Error(`audio ${res.status}`);
    let bytes = new Uint8Array(await res.arrayBuffer());
    if (ref.key) bytes = await unsealBinaryWithKey(ref.key, bytes);
    const url = URL.createObjectURL(new Blob([bytes], { type: ref.type ?? "audio/mpeg" }));
    this.#audioUrls.set(ref.url, url);
    return url;
  }

  // Decrypt the images for the stop just unlocked, in the order the author
  // listed them. Empty where none exist yet. Each comes back as a data URL so
  // it renders with the radio off.
  async plateUrls() {
    const out = [];
    for (const ref of this.#unlocked?.images ?? []) {
      const asset = this.bundle.assets[ref.id];
      if (!asset) continue;
      try {
        const bytes = await unsealBytesWithKey(ref.key, asset);
        out.push({
          url: `data:${asset.type};base64,${toB64(bytes)}`,
          label: ref.label ?? null,
          caption: ref.caption ?? null,
          after: ref.after ?? null,
          link: ref.link ?? null,
          in: ref.in === "clue" ? "clue" : "payoff",
        });
      } catch {
        // A single bad asset must not take the payoff down with it.
      }
    }
    return out;
  }
}
