// Render the tour's prose to speech, once, on the author's machine.
//
//   CITYTOUR_TTS_TOOLS=<dir whose node_modules has kokoro-js and ffmpeg-static> node tools/tts.mjs [city] [lang]
//
// Output: src/content/<city>/<lang>/audio/<key>.mp3 and audio/manifest.json.
// Both are committed: Cloudflare's build must not need a 90 MB voice model or
// ten minutes of CPU. tools/seal.mjs then seals each recording under the same
// answer as the text it reads — a recording of a payoff spoils the stop exactly
// as the text would.
//
// Keys:  welcome · clue.<stopId>.<register> · payoff.<stopId> · era.<eraId>
// A recording is re-rendered only when its text, the voice or the
// pronunciation list changes (the manifest stores a hash of all three).
//
// <lang>/pronounce.json maps words to how the voice should say them. It touches
// only what the voice hears, never what is on screen.

import { readFile, writeFile, mkdir, readdir, unlink, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cityId = process.argv[2] ?? "barcelona";
const lang = process.argv[3] ?? "en";
const VOICE = process.env.CITYTOUR_TTS_VOICE ?? "bf_emma";
const TOOLS = process.env.CITYTOUR_TTS_TOOLS;
if (!TOOLS || !existsSync(path.join(TOOLS, "node_modules/kokoro-js"))) {
  console.error("Set CITYTOUR_TTS_TOOLS to a directory whose node_modules has kokoro-js and ffmpeg-static.");
  process.exit(1);
}
const require = createRequire(import.meta.url);
const ffmpeg = require(path.join(TOOLS, "node_modules/ffmpeg-static"));
const { KokoroTTS, TextSplitterStream } =
  await import(pathToFileURL(path.join(TOOLS, "node_modules/kokoro-js/dist/kokoro.js")).href);

const cityDir = path.join(ROOT, "src/content", cityId);
const langDir = path.join(cityDir, lang);
const outDir = path.join(langDir, "audio");
await mkdir(outDir, { recursive: true });
const readJSON = async (p) => JSON.parse(await readFile(p, "utf8"));
const route = await readJSON(path.join(cityDir, "route.json"));
const city = await readJSON(path.join(cityDir, "city.json"));
const stops = await readJSON(path.join(langDir, "stops.json"));
const ui = await readJSON(path.join(langDir, "ui.json"));
const pronPath = path.join(langDir, "pronounce.json");
const pron = existsSync(pronPath) ? await readJSON(pronPath) : {};
const pronList = Object.entries(pron).filter(([k]) => !k.startsWith("_"));
const registers = city.registers ?? ["visitor"];

// --- what gets read ------------------------------------------------------

// HTML prose -> plain text, one line per paragraph. Links keep their words and
// lose their address; a URL read aloud is noise.
const strip = (html) => String(html ?? "")
  .replace(/<a [^>]*>(.*?)<\/a>/gs, "$1")
  .replace(/<\/(p|li|h\d)>/g, "\n")
  .replace(/<[^>]+>/g, " ")
  .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");

const texts = new Map();
{
  const w = ui.welcome ?? {};
  const lines = [
    w.title, w.subtitle, ...(w.body ?? []).map(strip), w.rulesTitle,
    ...(w.rules ?? []).map((r) => r.t),
    w.startingPoint?.title, w.startingPoint?.place, w.startingPoint?.note,
    w.practicalTitle, ...(w.practical ?? []), w.privacy,
  ];
  texts.set("welcome", lines.filter(Boolean).join("\n"));
}
for (const stop of route.stops) {
  const p = stops.stops[stop.id];
  if (!p) continue;
  for (const r of registers) {
    const clue = p[r]?.clue ?? p[registers[0]]?.clue;
    if (clue) texts.set(`clue.${stop.id}.${r}`, [p.title, strip(clue)].filter(Boolean).join("\n"));
  }
  if (p.payoff) texts.set(`payoff.${stop.id}`, strip(p.payoff));
}
for (const [id, era] of Object.entries(stops.eras ?? {})) {
  if (era.intro) texts.set(`era.${id}`, [era.act, era.title, strip(era.intro)].filter(Boolean).join("\n"));
}

// --- rendering -------------------------------------------------------------

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const say = (text) => {
  let out = text;
  for (const [word, sound] of pronList) out = out.replace(new RegExp(`\\b${escapeRe(word)}\\b`, "g"), sound);
  return out;
};
// Hash what the voice actually hears, after the pronunciation list is applied:
// then a new entry in that list re-renders only the recordings that say the word.
const hashOf = (text) => createHash("sha256").update(JSON.stringify({ spoken: say(text), VOICE })).digest("hex").slice(0, 12);
const words = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, " ").trim().split(/\s+/).filter(Boolean);

const writeWav = async (file, pcm, rate) => {
  const wav = Buffer.alloc(44 + pcm.length * 2);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + pcm.length * 2, 4); wav.write("WAVE", 8);
  wav.write("fmt ", 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write("data", 36); wav.writeUInt32LE(pcm.length * 2, 40);
  Buffer.from(pcm.buffer).copy(wav, 44);
  await writeFile(file, wav);
};

const manifestPath = path.join(outDir, "manifest.json");
const manifest = existsSync(manifestPath) ? await readJSON(manifestPath) : {};
let tts = null;
const wanted = new Set();
let rendered = 0;

// --rehash: accept every recording on disk as current and only refresh the
// manifest's hashes. For when the hashing scheme changes, not for daily use.
const REHASH = process.argv.includes("--rehash");

for (const [key, text] of texts) {
  const hash = hashOf(text);
  const file = `${key}.mp3`;
  wanted.add(file);
  if (REHASH && existsSync(path.join(outDir, file))) { manifest[key] = { ...(manifest[key] ?? {}), file, hash }; continue; }
  if (manifest[key]?.hash === hash && existsSync(path.join(outDir, file))) continue;

  tts ??= await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
  process.stdout.write(`${key} … `);
  const spoken = say(text);
  const chunks = []; let rate = 24000; const heard = [];
  // One paragraph at a time, so a paragraph break becomes a longer pause.
  for (const paragraph of spoken.split("\n")) {
    const splitter = new TextSplitterStream();
    const stream = tts.stream(splitter, { voice: VOICE });
    splitter.push(paragraph);
    splitter.close();
    for await (const { text: t, audio } of stream) {
      chunks.push({ pcm: audio.audio, gap: 0.3 });
      rate = audio.sampling_rate;
      heard.push(t);
    }
    if (chunks.length) chunks[chunks.length - 1].gap = 0.7;
  }

  // Every word in must come out: the splitter has been known to drop some.
  const heardWords = new Set(words(heard.join(" ")));
  const missing = [...new Set(words(spoken).filter((w) => !heardWords.has(w)))];
  if (missing.length) console.log(`\n  WARNING ${key}: words not rendered: ${missing.join(", ")}`);

  const total = chunks.reduce((a, c) => a + c.pcm.length + Math.round(rate * c.gap), 0);
  const pcm = new Int16Array(total);
  let o = 0;
  for (const c of chunks) {
    for (const v of c.pcm) pcm[o++] = Math.max(-1, Math.min(1, v)) * 32767;
    o += Math.round(rate * c.gap);
  }
  const wavPath = path.join(outDir, `${key}.wav`);
  await writeWav(wavPath, pcm, rate);
  execFileSync(ffmpeg, ["-y", "-i", wavPath, "-c:a", "libmp3lame", "-b:a", "56k", "-ac", "1", path.join(outDir, file)], { stdio: "ignore" });
  await unlink(wavPath);
  const seconds = Math.round(pcm.length / rate);
  manifest[key] = { file, hash, seconds, bytes: (await stat(path.join(outDir, file))).size };
  rendered++;
  console.log(`${seconds}s, ${(manifest[key].bytes / 1024).toFixed(0)} KB`);
}

// Drop recordings whose text no longer exists.
for (const key of Object.keys(manifest)) if (!texts.has(key)) delete manifest[key];
for (const f of await readdir(outDir)) if (f.endsWith(".mp3") && !wanted.has(f)) await unlink(path.join(outDir, f));
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

const totalKB = Object.values(manifest).reduce((a, m) => a + m.bytes, 0) / 1024;
const totalMin = Object.values(manifest).reduce((a, m) => a + m.seconds, 0) / 60;
console.log(`\n${texts.size} recordings, ${rendered} rendered now, ${totalMin.toFixed(0)} min of speech, ${(totalKB / 1024).toFixed(1)} MB`);
