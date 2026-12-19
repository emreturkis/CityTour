// Screens.
//
// All copy comes from the bundle (ui.json), never from here — so rewriting the
// welcome, the hint labels or the wrong-answer lines is a content edit and a
// rebuild, not a code change. It is also what a translator edits.
//
// This file only decides what is on screen and when.

import {
  loadTour, readResumeFromUrl, decodeResume, readProgress, clearProgress,
  queueFeedback, flushFeedback,
} from "./js/app/content.js";

const app = document.getElementById("app");
const rail = document.getElementById("rail");

let tour = null;
let wrongCount = 0;
let hintsShown = 0;

// --- helpers --------------------------------------------------------------

const el = (tag, cls, html) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html != null) node.innerHTML = html;
  return node;
};

const show = (...nodes) => {
  stopSpeaking();                         // a new screen, so the old one falls silent
  app.replaceChildren();
  const screen = el("div", "screen");
  screen.append(...nodes);
  app.append(screen);
  window.scrollTo({ top: 0 });
  return screen;
};

const text = (s) => document.createTextNode(s);

// --- read aloud -----------------------------------------------------------
//
// A recording made at build time plays when there is one (tools/tts.mjs): the
// same narrator on every phone. Where there is none, or it cannot be fetched,
// the phone's own voice reads the screen through the Web Speech API. Either
// way nothing leaves the device, which keeps the welcome screen's promise.

const speech = globalThis.speechSynthesis ?? null;
let player = null;                        // the <audio> currently playing, if any

function stopSpeaking() {
  if (speech && (speech.speaking || speech.pending)) speech.cancel();
  if (player) { player.pause(); player.onended = null; player = null; }
}

// What gets read: the headings and the running text, in page order. Not the
// captions, the buttons, or the recommendations — those are for the eyes.
function readableText(root) {
  const picks = root.querySelectorAll(
    "h1, h2, h3, .subtitle, .where, .act-kicker, .act-number, .prose > p, .prose > ul > li, .correct, .notice, .rules li, .start-place, .start-note, .bullets li, .privacy",
  );
  // A rule's number is a visual marker, not something to say ("1 You get…").
  const spoken = (n) => [...n.childNodes].filter((c) => !c.classList?.contains("n")).map((c) => c.textContent).join(" ");
  return [...picks].map((n) => spoken(n).replace(/\s+/g, " ").trim()).filter(Boolean);
}

const SPEAKER_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
const STOP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';

// Read the screen with the phone's voice. One utterance per paragraph: long
// single utterances get cut off in some browsers, and Stop lands between
// sentences. Returns false when there is no voice to do it with.
function speakScreen(root, onDone) {
  if (!speech || typeof SpeechSynthesisUtterance === "undefined") return false;
  const parts = readableText(root);
  if (!parts.length) return false;
  let remaining = parts.length;
  for (const part of parts) {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = tour.lang;
    u.rate = 0.95;
    u.onend = u.onerror = () => { if (--remaining === 0) onDone(); };
    speech.speak(u);
  }
  return true;
}

const PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14"/><path d="M16 5v14"/></svg>';
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>';

// Listen / Pause / Resume on one button, and a Stop beside it while anything
// is playing or paused. Returns a group of both, or null with nothing to play.
function listenButton(kind) {
  const recording = tour.audioFor?.(kind) ?? null;
  const canSpeak = !!speech && typeof SpeechSynthesisUtterance !== "undefined";
  if (!recording && !canSpeak) return null;
  const ui = tour.ui.audio ?? {};
  const group = el("span", "listen-group");
  const btn = el("button", "listen");
  btn.type = "button";
  const stop = el("button", "listen listen-stop");
  stop.type = "button";
  stop.innerHTML = `${STOP_ICON}<span>${ui.stop ?? "Stop"}</span>`;
  stop.hidden = true;
  group.append(btn, stop);

  let state = "off";                      // off | loading | playing | paused
  let usingSpeech = false;
  const paint = (next) => {
    state = next;
    const on = state !== "off";
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", String(on));
    const label = state === "loading" ? (ui.loading ?? "Loading…")
      : state === "playing" ? (ui.pause ?? "Pause")
      : state === "paused" ? (ui.resume ?? "Resume")
      : (ui.listen ?? "Listen");
    const icon = state === "playing" ? PAUSE_ICON : state === "paused" ? PLAY_ICON : SPEAKER_ICON;
    btn.innerHTML = `${icon}<span>${label}</span>`;
    stop.hidden = state !== "playing";      // only while there is something to stop
  };
  paint("off");

  const finish = () => { player = null; usingSpeech = false; paint("off"); };

  stop.addEventListener("click", () => { stopSpeaking(); finish(); });

  btn.addEventListener("click", async () => {
    if (state === "playing") {
      if (usingSpeech) speech.pause(); else player?.pause();
      paint("paused");
      return;
    }
    if (state === "paused") {
      if (usingSpeech) speech.resume(); else player?.play().catch(() => {});
      paint("playing");
      return;
    }
    if (state === "loading") return;

    stopSpeaking();
    const root = btn.closest(".screen") ?? app;
    if (recording) {
      paint("loading");
      try {
        const url = await tour.audioObjectUrl(recording);
        if (!btn.isConnected || state !== "loading") return;   // stopped, or screen gone
        const audio = new Audio(url);
        audio.onended = () => { if (player === audio) finish(); };
        player = audio;
        await audio.play();
        paint("playing");
        return;
      } catch {
        // No signal, or a blocked fetch: fall through to the phone's voice.
        player = null;
      }
    }
    if (speakScreen(root, finish)) { usingSpeech = true; paint("playing"); }
    else finish();
  });
  return group;
}

// A map value is either a link the author pasted in, used exactly as given, or
// a plain place name we turn into a Maps search. Anything that is not http(s)
// is dropped rather than rendered — an href is not somewhere to be relaxed.
function mapHref(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(raw)}`;
}

// Fill the rail to how far through the tour they are, in the era's colour.
function paintRail() {
  if (!tour) return;

  // On the truncated screen there is no current stop, so fall back to the last
  // one answered — the rail must not drop back to empty after real progress.
  const done = tour.isFinished ? tour.total
    : tour.stopNumber != null ? tour.stopNumber - 1
    : (tour.unlocked?.n ?? 0);

  rail.style.height = `${(Math.max(0, done) / tour.total) * 100}%`;
  const colour = tour.era?.colour;
  if (colour) rail.style.backgroundColor = colour;
}

// --- welcome --------------------------------------------------------------

// The film: the whole city as a map growing, 150 BC to now. It is not in the
// sealed bundle — it is a plain file fetched where it is shown — so with no
// signal it simply does not play, and nothing else depends on it.
function filmFigure(film) {
  const figure = el("figure", "plate film");
  if (film.title) figure.append(el("span", "plate-label", film.title));
  const video = el("video");
  video.src = film.src;
  video.muted = true;
  video.loop = true;
  video.autoplay = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.preload = "auto";                 // fetch the whole file once; then it loops from cache
  video.disablePictureInPicture = true;
  video.setAttribute("disableremoteplayback", "");
  if (film.title) video.setAttribute("aria-label", film.title);
  // Phones pause muted autoplay for all sorts of reasons — low-power mode, a
  // tab put in the background, autoplay refused until the first touch. Every
  // one of those is answered the same way: try to play again.
  const resume = () => { if (video.paused) video.play().catch(() => {}); };
  video.addEventListener("pause", () => { if (!video.ended) setTimeout(resume, 250); });
  video.addEventListener("click", resume);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) resume(); });
  document.addEventListener("touchstart", resume, { once: true, passive: true });
  figure.append(video);
  const cap = el("figcaption", "caption", film.caption ?? "");
  let href = null;
  try {
    const u = new URL(String(film.creditUrl ?? ""));
    if (u.protocol === "http:" || u.protocol === "https:") href = u.href;
  } catch { /* no link */ }
  if (film.credit) {
    const credit = href ? el("a", "caption-link", film.credit) : el("span", "credit", film.credit);
    if (href) { credit.href = href; credit.target = "_blank"; credit.rel = "noopener noreferrer"; }
    cap.append(text(" "), credit);
  }
  figure.append(cap);
  return figure;
}

function welcomeScreen(resumeToken) {
  const w = tour.ui.welcome;
  const nodes = [];

  nodes.push(el("h1", null, w.title));
  if (w.subtitle) nodes.push(el("p", "subtitle", w.subtitle));
  const listen = listenButton("welcome");
  if (listen) nodes.push(listen);

  // The film sits above the first paragraph: the whole idea, before a word of it.
  if (w.film?.src) nodes.push(filmFigure(w.film));

  const body = el("div", "prose");
  for (const para of w.body ?? []) body.insertAdjacentHTML("beforeend", para);
  nodes.push(body);

  // Where to physically be, before how the loop works.
  //
  // Someone can open this from a post in another country, and the first rule
  // ("you get a short clue") silently assumes they are already standing in the
  // Gothic Quarter. Going to the start is not part of the loop — it happens
  // once, and the four rules repeat seventeen times — so it is stated here
  // rather than bolted on as a fifth step that would break the cycle.
  if (w.startingPoint?.place) {
    const sp = w.startingPoint;
    nodes.push(el("h3", null, sp.title ?? "Where it starts"));
    const card = el("div", "card");
    card.append(el("p", "start-place", sp.place));
    if (sp.note) card.append(el("p", "start-note", sp.note));
    // Directions rather than a pin: the player is asking "how do I get there
    // from where I am", which is a route. A pasted link is used as given; a
    // bare place or coordinate becomes a /maps/dir/ URL that opens navigation
    // from wherever they happen to be standing.
    const startHref = /^https?:\/\//i.test(String(sp.map ?? "").trim())
      ? mapHref(sp.map)
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(sp.map ?? "")}`;
    if (sp.map && startHref) {
      const link = el("a", "btn btn-quiet", sp.mapLabel ?? "Get directions");
      link.href = startHref;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      card.append(link);
    }
    nodes.push(card);
  }

  // The loop. Four steps that describe all seventeen stops, which is why
  // getting to the start is deliberately not one of them.
  if (w.rules?.length) {
    nodes.push(el("h3", null, w.rulesTitle ?? "How it works"));
    const card = el("div", "card");
    const list = el("ul", "rules");
    for (const rule of w.rules) {
      const li = el("li");
      li.append(el("span", "n", rule.n), el("span", null, rule.t));
      list.append(li);
    }
    card.append(list);
    nodes.push(card);
  }

  if (w.practical?.length) {
    nodes.push(el("h3", null, w.practicalTitle ?? "Before you start"));
    const list = el("ul", "bullets");
    for (const item of w.practical) list.append(el("li", null, item));
    nodes.push(list);
  }

  if (w.privacy) nodes.push(el("p", "privacy", w.privacy));

  // The register is chosen here because the clue for stop 1 already differs by
  // register — there is no neutral version to show first.
  if (tour.registers.length > 1) {
    nodes.push(el("h3", null, w.chooseRegister ?? "Reading as"));
    const choices = el("div", "choices");
    const buttons = [];
    for (const id of tour.registers) {
      const meta = w.registers?.[id] ?? { label: id };
      const btn = el("button", "choice");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(id === tour.register));
      btn.append(el("span", "label", meta.label), el("span", "hint", meta.hint ?? ""));
      btn.addEventListener("click", () => {
        tour.setRegister(id);
        for (const b of buttons) b.el.setAttribute("aria-pressed", String(b.id === id));
      });
      buttons.push({ id, el: btn });
      choices.append(btn);
    }
    nodes.push(choices);
  }

  const actions = el("div", "stack");

  // A resume link in the URL is an explicit instruction and wins. Otherwise
  // fall back to whatever this device has saved.
  const saved = resumeToken ? null : readProgress(tour.bundle.city);
  const canResume = Boolean(resumeToken || saved);

  if (canResume) {
    // We know how many stops were answered without replaying anything, so the
    // button can say where they are — reassurance before a 250k-iteration
    // key derivation per answer makes them wait.
    const at = saved ? saved.answers.length + 1 : null;
    const label = at && w.resumeAt
      ? w.resumeAt.replace("{n}", at)
      : (w.resume ?? "Pick up where I left off");

    const resume = el("button", "btn", label);
    resume.type = "button";
    resume.addEventListener("click", () =>
      resumeToken ? doResume(resumeToken, resume) : doResumeSaved(saved, resume));
    actions.append(resume);
  }

  const start = el("button", canResume ? "btn btn-quiet" : "btn",
    canResume ? (w.startOver ?? "Start again from the beginning") : (w.start ?? "Start walking"));
  start.type = "button";
  start.addEventListener("click", () => {
    // Only discard saved progress when they deliberately choose to restart.
    if (canResume) clearProgress();
    clueScreen();
  });
  actions.append(start);

  nodes.push(actions);
  show(...nodes);
  paintRail();
}

// Saved progress is replayed tolerantly: if the content changed under it, land
// the player at the furthest stop that still works rather than losing the lot.
async function doResumeSaved(saved, button) {
  button.disabled = true;
  button.textContent = tour.ui.answer?.checking ?? "…";

  const result = await tour.restore(saved.answers);
  // Replaying answers cannot rediscover how many tries each stop took, so the
  // score has to be carried across rather than recomputed.
  tour.setScores(saved.scores);
  if (!result.replayed) { clearProgress(); return welcomeScreen(null); }

  if (tour.isFinished || tour.isTruncated) {
    return unlockScreen({
      unlocked: tour.unlocked,
      finished: tour.isFinished,
      truncated: tour.isTruncated,
    });
  }
  clueScreen();
}

async function doResume(token, button) {
  button.disabled = true;
  button.textContent = tour.ui.answer?.checking ?? "…";
  let parsed;
  try {
    parsed = decodeResume(token);
  } catch (err) {
    return errorScreen(tour.ui.errors?.staleResume ?? err.message);
  }
  if (!parsed) return errorScreen(tour.ui.errors?.staleResume ?? "That link is not readable.");

  const result = await tour.restore(parsed.answers);
  if (!result.ok) return errorScreen(tour.ui.errors?.staleResume ?? "That link no longer works.");

  // A link can point past the last clue — the player finished, or the written
  // stops ran out. There is no clue to show them, so show the last unlock.
  if (tour.isFinished || tour.isTruncated) {
    return unlockScreen({
      unlocked: tour.unlocked,
      finished: tour.isFinished,
      truncated: tour.isTruncated,
    });
  }
  clueScreen();
}

// The "Stop 4 · Act II · …" line and the stop's name. Shared by the clue and
// the unlock screen so a player always knows where they are, on both sides of
// the answer.
function stopHeader(n, eraId, title) {
  const ui = tour.ui;
  const era = tour.bundle.eras.find((e) => e.id === eraId);
  const eyebrow = el("div", "eyebrow");
  eyebrow.append(el("span", "n", (ui.progress?.stopOf ?? "Stop {n}").replace("{n}", n)));
  if (era?.act) {
    eyebrow.append(el("span", "dot", "·"), el("span", null, `${era.act} · ${era.title ?? ""}`));
  }
  return [eyebrow, el("h2", null, title)];
}

// --- act break ------------------------------------------------------------

// Shown once, between the last stop of one era and the first clue of the next,
// so the chronology has a visible seam. Dates are deliberately not rendered:
// several act ranges contain years that are themselves answers.
function actBreakScreen(era) {
  const ui = tour.ui.actBreak ?? {};
  const nodes = [];
  nodes.push(el("p", "act-kicker", ui.kicker ?? "A new act"));
  if (era.act) nodes.push(el("p", "act-number", era.act));
  nodes.push(el("h2", "act-title", era.title ?? ""));
  const listen = listenButton("era");
  if (listen) nodes.push(listen);
  nodes.push(el("div", "prose", era.intro));

  const go = el("button", "btn", ui.continue ?? "Continue");
  go.type = "button";
  go.addEventListener("click", () => clueScreen());
  const stack = el("div", "stack");
  stack.append(go);
  nodes.push(stack);

  const screen = show(...nodes);
  screen.classList.add("act-break");
  paintRail();   // the rail takes the new era's colour here, before the clue
}

// --- clue -----------------------------------------------------------------

// A picture with its label, caption and source link. Used on the payoff and,
// for a landmark on the way, on the clue.
function plateFigure(image) {
  const figure = el("figure", "plate");
  if (image.label) figure.append(el("span", "plate-label", image.label));
  const img = el("img");
  img.src = image.url;
  img.alt = image.caption ?? image.label ?? "";
  img.loading = "lazy";
  figure.append(img);
  if (image.caption || image.link) {
    const cap = el("figcaption", "caption", image.caption ?? "");
    // A real URL only — never a bare name turned into a Maps search.
    let href = null;
    try {
      const u = new URL(String(image.link ?? ""));
      if (u.protocol === "http:" || u.protocol === "https:") href = u.href;
    } catch { /* no link */ }
    if (href) {
      const a = el("a", "caption-link", tour.ui.images?.moreInfo ?? "For more info");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      cap.append(text(" "), a);
    }
    figure.append(cap);
  }
  return figure;
}

// Put each picture after the paragraph it belongs to ("after": 2), inside the
// prose; return the ones with no paragraph, to go after the whole text.
// Stacked, never side by side — at phone width a pair side by side is two
// postage stamps.
function placePlates(prose, images) {
  const paras = prose ? [...prose.children] : [];
  // Walk backwards so earlier insertions do not shift later indices.
  for (const image of [...images].reverse()) {
    const at = Number(image.after);
    if (at >= 1 && at <= paras.length) paras[at - 1].after(plateFigure(image));
  }
  return images.filter((image) => !(Number(image.after) >= 1 && Number(image.after) <= paras.length)).map(plateFigure);
}

async function clueScreen() {
  wrongCount = 0;
  hintsShown = 0;

  const clue = tour.clue;
  const ui = tour.ui;
  const nodes = [];

  nodes.push(...stopHeader(clue.n, clue.era, clue.title));
  if (clue.where) nodes.push(el("p", "where", clue.where));
  const listen = listenButton("clue");
  if (listen) nodes.push(listen);
  const prose = el("div", "prose", clue.clue);
  // A street name the author linked to a map: leave the tour in a new tab,
  // like every other outbound link, so the clue is still there on return.
  for (const a of prose.querySelectorAll("a[href]")) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  // A landmark on the way, when the author gave one: sealed with the previous
  // stop, so it is already on the device. Never the answer.
  const plates = (await tour.plateUrls()).filter((i) => i.in === "clue");
  nodes.push(prose, ...placePlates(prose, plates));

  // --- answer
  const form = el("form", "answer");
  const row = el("div", "answer-row");
  const input = el("input");
  input.type = "text";
  input.autocomplete = "off";
  input.autocapitalize = "none";
  input.spellcheck = false;
  input.enterKeyHint = "go";
  input.placeholder = ui.answer?.placeholder ?? "What did you find?";
  input.setAttribute("aria-label", ui.answer?.placeholder ?? "Your answer");

  const submit = el("button", "btn", ui.answer?.submit ?? "Enter");
  submit.type = "submit";

  row.append(input, submit);
  form.append(row);

  const feedback = el("p", "feedback");
  feedback.setAttribute("role", "status");
  form.append(feedback);

  const hintBox = el("div", "hints");
  const hintBtn = el("button", "btn-link", ui.hints?.open ?? "I need a hint");
  hintBtn.type = "button";
  hintBtn.addEventListener("click", () => { tour.takeHint(); revealHint(clue, hintBox, hintBtn); });
  if (clue.hints?.length) hintBox.append(hintBtn);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;

    submit.disabled = true;
    feedback.className = "feedback";
    feedback.textContent = ui.answer?.checking ?? "Checking…";

    const result = await tour.submit(value);
    submit.disabled = false;

    if (result.ok) {
      feedback.className = "feedback is-good";
      feedback.textContent = ui.payoff?.correct ?? "Correct.";
      paintRail();
      setTimeout(() => unlockScreen(result), 260);
      return;
    }

    // Wrong answers escalate in tone, and the hint ladder opens itself after
    // three — the player should never have to admit defeat to get help.
    const lines = ui.answer?.wrong ?? ["Not that one."];
    feedback.textContent = lines[Math.min(wrongCount, lines.length - 1)];
    wrongCount++;
    input.select();

    if (wrongCount >= 3 && clue.hints?.length && hintsShown === 0) {
      revealHint(clue, hintBox, hintBtn);
    }
  });

  nodes.push(form, hintBox);
  show(...nodes);
  paintRail();
  input.focus({ preventScroll: true });
}

// The ladder: where to stand -> what to look at -> the answer. The map link
// appears only at level two, so the first tap does not spoil the search.
function revealHint(clue, box, button) {
  const ui = tour.ui;
  const hints = clue.hints ?? [];
  if (hintsShown >= hints.length) return;

  const hint = hints[hintsShown];
  hintsShown++;
  const isLast = hintsShown === hints.length;

  const node = el("div", `ladder${isLast && hints.length > 1 ? " is-spoiler" : ""}`);
  node.append(el("span", "label", hint.l), el("div", "text", hint.t));

  const hintHref = mapHref(hint.map);
  if (hintHref) {
    const link = el("a", "map-link", ui.hints?.map ?? "Show me on a map");
    link.href = hintHref;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    node.append(link);
  }

  box.insertBefore(node, button);

  if (hintsShown >= hints.length) {
    button.disabled = true;
    button.textContent = ui.hints?.exhausted ?? "That's all of them.";
  } else {
    button.textContent = hintsShown === hints.length - 1
      ? (ui.hints?.spoiler ?? "This one gives it away")
      : (ui.hints?.next ?? "Another hint");
  }
}

// --- unlock ---------------------------------------------------------------

async function unlockScreen(result) {
  const ui = tour.ui;
  const payload = result.unlocked;
  const nodes = [];

  // Same header as the clue screen, for the stop just answered.
  if (payload.title) nodes.push(...stopHeader(payload.n, payload.era, payload.title));

  const head = el("p", "correct", ui.payoff?.correct ?? "Correct.");
  if (result.earned != null && ui.score?.earned) {
    // "+5" on its own means nothing the first time you see it.
    const label = result.earned === 1 && ui.score.earnedOne
      ? ui.score.earnedOne
      : ui.score.earned.replace("{n}", result.earned);
    head.append(el("span", "earned", label));
  }
  nodes.push(head);
  const listen = listenButton("payoff");
  if (listen) nodes.push(listen);
  // Pictures: then-and-now pairs, and the old city drawn onto today's plan.
  // An image can sit after a particular paragraph of the history ("after": 2)
  // so it lands beside the sentence it illustrates; otherwise it follows the
  // whole text. Stacked, never side by side — at phone width a pair side by
  // side is two postage stamps.
  const images = (await tour.plateUrls()).filter((i) => i.in !== "clue");

  if (payload.payoff) {
    const prose = el("div", "prose", payload.payoff);
    // Authors write plain <a href> in the history; make every one of them
    // leave the tour in a new tab, so progress is never navigated away from.
    for (const a of prose.querySelectorAll("a[href]")) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    nodes.push(prose, ...placePlates(prose, images));
  } else {
    nodes.push(...placePlates(null, images));
  }

  // Recommendations sit between the history and the next clue: read while
  // standing still, and still above the button that sends them walking.
  //
  // Collapsed by default. The list can be as long as it likes without pushing
  // the next clue off the screen; a tap opens it. A native <details> does the
  // toggling, so it works with no script, with a keyboard, and offline.
  if (payload.nearby?.length) {
    const nb = ui.nearby ?? {};
    const box = el("details", "card nearby");
    const summary = el("summary", "nearby-summary");
    summary.append(el("span", "nearby-title", nb.title ?? "While you're here"));
    const n = payload.nearby.length;
    const count = n === 1 ? (nb.countOne ?? "1 place") : (nb.count ?? "{n} places").replace("{n}", n);
    summary.append(el("span", "nearby-count", count));
    box.append(summary);
    const card = el("div", "nearby-body");
    for (const place of payload.nearby) {
      const item = el("div", "place");
      item.append(el("p", "place-name", place.name));
      if (place.kind) item.append(el("span", "place-kind", place.kind));
      if (place.note) item.append(el("p", "place-note", place.note));
      const href = mapHref(place.map);
      if (href) {
        const link = el("a", "map-link", nb.map ?? "Show me");
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        item.append(link);
      }
      card.append(item);
    }
    if (nb.note) card.append(el("p", "place-disclaimer", nb.note));
    box.append(card);
    nodes.push(box);
  }

  // A stop that ends a day of walking says so after its history, where the
  // next clue would otherwise be. It stands in for the "not yet ready" notice
  // too: one closing message on the page, not two that talk over each other.
  if (payload.dayEnd?.title) {
    const day = el("div", "notice day-end");
    day.append(el("strong", null, payload.dayEnd.title));
    if (payload.dayEnd.body) day.append(text(" " + payload.dayEnd.body));
    nodes.push(day);
  }

  if (result.finished) {
    nodes.push(...endNodes());
  } else if (result.truncated && payload.dayEnd?.title) {
    // Said above.
  } else if (result.truncated) {
    // The written stops ran out. This is not the end of the tour and must not
    // look like it. Copy lives in ui.json like everything else the player reads.
    const t = ui.truncated ?? {};
    const notice = el("div", "notice");
    notice.append(el("strong", null, t.title ?? "That's as far as the tour goes for now."));
    if (t.body) {
      notice.append(text(" " + t.body
        .replace("{from}", payload.n + 1)
        .replace("{to}", tour.total)));
    }
    nodes.push(notice);
  } else {
    const next = el("button", "btn", ui.payoff?.continue ?? "Next clue");
    next.type = "button";
    // When the next stop belongs to a new era, mark the jump before the clue:
    // a thousand years should not pass inside a single tap.
    next.addEventListener("click", () => {
      const nextEra = tour.era;                 // the Tour has already moved on
      if (nextEra && nextEra.id !== payload.era && nextEra.intro) actBreakScreen(nextEra);
      else clueScreen();
    });
    const stack = el("div", "stack");
    stack.append(next);
    nodes.push(stack);
  }

  nodes.push(resumeNode());
  show(...nodes);
  paintRail();
}

// --- end ------------------------------------------------------------------

function endNodes() {
  const end = tour.ui.end ?? {};
  const s = tour.ui.score ?? {};
  const nodes = [el("h2", null, end.title ?? "You're standing on the guns.")];
  if (end.body) nodes.push(el("p", "subtitle", end.body));

  if (end.film?.src) nodes.push(filmFigure(end.film));

  // The score, and enough detail that it means something: a bare number tells
  // you nothing about whether you did well.
  const score = tour.score;
  const card = el("div", "card scorecard");
  card.append(el("p", "score-total", `${score.outOf100}`));
  card.append(el("p", "score-outof", s.outOf ?? "out of 100"));
  const perfect = Object.values(score.perStop).filter((p) => p === 5).length;
  if (s.detail) {
    card.append(el("p", "score-detail",
      s.detail.replace("{first}", perfect).replace("{total}", tour.total)));
  }
  if (score.multiplier !== 1 && s.multiplier) {
    card.append(el("p", "score-detail",
      s.multiplier.replace("{x}", score.multiplier)));
  }
  nodes.push(card);

  const fb = feedbackForm();
  if (fb) nodes.push(fb);

  // Share and contact are not built yet. Nothing is said about that here: a
  // player who has just walked for three hours should not be handed a to-do
  // list. When they exist they render here.
  return nodes;
}

// Five stars, mandatory; words, optional. Nothing is asked that could identify
// anyone — no name, no email — which is what lets the welcome screen keep
// promising that nothing here knows who you are.
function feedbackForm() {
  const f = tour.ui.feedback;
  if (!f?.title) return null;

  const wrap = el("div", "card feedback");
  wrap.append(el("h3", "feedback-title", f.title));
  if (f.prompt) wrap.append(el("p", "feedback-prompt", f.prompt));

  let rating = 0;
  const starRow = el("div", "stars");
  starRow.setAttribute("role", "radiogroup");
  starRow.setAttribute("aria-label", f.title);
  const stars = [];

  const paint = () => {
    stars.forEach((s, i) => {
      s.textContent = i < rating ? "★" : "☆";
      s.setAttribute("aria-checked", String(i + 1 === rating));
      s.classList.toggle("is-lit", i < rating);
    });
    label.textContent = rating ? (f.stars?.[rating - 1] ?? "") : "";
    submit.disabled = rating === 0;
  };

  for (let i = 0; i < 5; i++) {
    const star = el("button", "star", "☆");
    star.type = "button";
    star.setAttribute("role", "radio");
    star.setAttribute("aria-label", f.stars?.[i] ?? `${i + 1}`);
    star.addEventListener("click", () => { rating = i + 1; paint(); });
    stars.push(star);
    starRow.append(star);
  }
  const label = el("p", "star-label", "");
  wrap.append(starRow, label);

  const box = el("textarea", "feedback-text");
  box.rows = 4;
  box.maxLength = 1000;
  box.placeholder = f.placeholder ?? "";
  wrap.append(box);

  const submit = el("button", "btn", f.submit ?? "Send it");
  submit.type = "button";
  submit.disabled = true;
  wrap.append(submit);

  submit.addEventListener("click", async () => {
    submit.disabled = true;
    queueFeedback({
      rating,
      text: box.value,
      city: tour.bundle.city,
      lang: tour.lang,
      score: tour.score.outOf100,
    });
    // Best-effort. Whether it reaches anywhere or waits on the device, the
    // player is thanked and never shown a failure.
    flushFeedback(tour.bundle.feedbackEndpoint).catch(() => {});

    const done = el("div", "feedback-done");
    done.append(el("p", "feedback-thanks", f.thanks ?? "Thank you."));
    if (f.thanksBody) done.append(el("p", "feedback-thanks-body", f.thanksBody));
    wrap.replaceChildren(done);
  });

  return wrap;
}

// --- resume link ----------------------------------------------------------

function resumeNode() {
  const ui = tour.ui.resumeLink ?? {};
  const box = el("div", "notice");
  box.append(el("strong", null, ui.title ?? "Come back to this later"));
  if (ui.body) box.append(el("p", null, ui.body));

  const url = tour.resumeUrl(location.href);
  const field = el("div", "resume-token", url);
  box.append(field);

  const copy = el("button", "btn-link", ui.copy ?? "Copy my link");
  copy.type = "button";
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent = ui.copied ?? "Copied";
    } catch {
      // Clipboard is blocked in plenty of mobile contexts; the text is on
      // screen and selectable, which is the fallback.
      getSelection()?.selectAllChildren(field);
    }
  });
  box.append(copy);

  if (ui.warning) box.append(el("p", "caption", ui.warning));
  return box;
}

// --- errors ---------------------------------------------------------------

function errorScreen(message) {
  const nodes = [el("h2", null, "Something went wrong"), el("p", "prose", message)];
  const again = el("button", "btn", "Start again");
  again.type = "button";
  again.addEventListener("click", () => { location.hash = ""; location.reload(); });
  const stack = el("div", "stack");
  stack.append(again);
  nodes.push(stack);
  show(...nodes);
}

// --- outbound links -------------------------------------------------------
//
// Every link out of the tour is target="_blank" so the walk is never navigated
// away from. But some browsers refuse to open a new tab from a tap — in-app
// browsers inside Instagram and Facebook, which is exactly how people arrive
// here — and then the link simply does nothing. If the new tab is refused,
// go there in this one instead. Progress is saved the moment each stop is
// answered, so coming back lands on "Carry on from stop N", not the start.
app.addEventListener("click", (event) => {
  const a = event.target.closest?.('a[target="_blank"][href]');
  if (!a) return;
  event.preventDefault();
  // Deliberately no "noopener" in the features string: with it, window.open
  // returns null by specification even when the tab opened fine, which reads
  // as "blocked" and sends the current tab there too. Open plainly, then cut
  // the opener link on the handle we get back.
  const opened = window.open(a.href, "_blank");
  if (opened) {
    try { opened.opener = null; } catch { /* cross-origin already */ }
  } else {
    location.href = a.href;
  }
});

// --- boot -----------------------------------------------------------------

async function boot() {
  try {
    tour = await loadTour({ base: "./tours" });
  } catch (err) {
    const message = err.code === "INSECURE_CONTEXT"
      ? "This tour needs a secure (https) connection — the clues are decrypted in your browser."
      : "Couldn't load the tour. Check your connection and reload — after that you won't need one.";
    app.replaceChildren(el("p", "prose", message));
    console.error(err);
    return;
  }

  document.documentElement.lang = tour.lang;

  // The author's Instagram, on every screen, outside the part that re-renders.
  // The icon is inline SVG so it needs no file and works with the radio off;
  // the link goes through the same new-tab-or-fallback handling as the rest.
  const author = tour.bundle.author;
  const footer = document.getElementById("author");
  if (author?.instagram && footer) {
    const a = el("a", null);
    a.href = author.instagram;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", tour.ui.author?.instagram ?? "Instagram");
    a.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
    a.append(text(author.handle ?? tour.ui.author?.instagram ?? "Instagram"));
    footer.replaceChildren(a);
    footer.hidden = false;
    // The delegated new-tab handler listens on #app; the footer sits outside
    // it, so give it the same treatment directly.
    a.addEventListener("click", (event) => {
      event.preventDefault();
      const opened = window.open(a.href, "_blank");
      if (opened) { try { opened.opener = null; } catch { /* cross-origin */ } }
      else location.href = a.href;
    });
  }
  document.title = `${tour.bundle.title} — ${tour.bundle.subtitle ?? ""}`.trim();
  welcomeScreen(readResumeFromUrl());
}

boot();
