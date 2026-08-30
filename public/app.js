// Screens.
//
// All copy comes from the bundle (ui.json), never from here — so rewriting the
// welcome, the hint labels or the wrong-answer lines is a content edit and a
// rebuild, not a code change. It is also what a translator edits.
//
// This file only decides what is on screen and when.

import { loadTour, readResumeFromUrl, decodeResume } from "./js/app/content.js";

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
  app.replaceChildren();
  const screen = el("div", "screen");
  screen.append(...nodes);
  app.append(screen);
  window.scrollTo({ top: 0 });
  return screen;
};

const text = (s) => document.createTextNode(s);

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

function welcomeScreen(resumeToken) {
  const w = tour.ui.welcome;
  const nodes = [];

  nodes.push(el("h1", null, w.title));
  if (w.subtitle) nodes.push(el("p", "subtitle", w.subtitle));

  const body = el("div", "prose");
  for (const para of w.body ?? []) body.insertAdjacentHTML("beforeend", para);
  nodes.push(body);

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

  if (resumeToken) {
    const resume = el("button", "btn", w.resume ?? "Pick up where I left off");
    resume.type = "button";
    resume.addEventListener("click", () => doResume(resumeToken, resume));
    actions.append(resume);
  }

  const start = el("button", resumeToken ? "btn btn-quiet" : "btn", w.start ?? "Start walking");
  start.type = "button";
  start.addEventListener("click", () => clueScreen());
  actions.append(start);

  nodes.push(actions);
  show(...nodes);
  paintRail();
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

// --- clue -----------------------------------------------------------------

function clueScreen() {
  wrongCount = 0;
  hintsShown = 0;

  const clue = tour.clue;
  const ui = tour.ui;
  const era = tour.era;
  const nodes = [];

  const eyebrow = el("div", "eyebrow");
  eyebrow.append(el("span", "n", (ui.progress?.stopOf ?? "Stop {n}").replace("{n}", clue.n)));
  if (era?.act) {
    eyebrow.append(el("span", "dot", "·"), el("span", null, `${era.act} · ${era.title ?? ""}`));
  }
  nodes.push(eyebrow);

  nodes.push(el("h2", null, clue.title));
  if (clue.where) nodes.push(el("p", "where", clue.where));
  nodes.push(el("div", "prose", clue.clue));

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
  hintBtn.addEventListener("click", () => revealHint(clue, hintBox, hintBtn));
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

  if (hint.map) {
    const link = el("a", "map-link", ui.hints?.map ?? "Show me on a map");
    link.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hint.map)}`;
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

  nodes.push(el("p", "correct", ui.payoff?.correct ?? "Correct."));
  if (payload.payoff) nodes.push(el("div", "prose", payload.payoff));

  // The caption belongs to the plate. Until the artwork exists there is nothing
  // for it to caption, so it stays hidden rather than describing a blank space.
  const plate = await tour.plateUrl();
  if (plate) {
    const figure = el("div", "plate");
    const img = el("img");
    img.src = plate;
    img.alt = payload.caption ?? "";
    figure.append(img);
    nodes.push(figure);
    if (payload.caption) nodes.push(el("p", "caption", payload.caption));
  }

  if (result.finished) {
    nodes.push(...endNodes());
  } else if (result.truncated) {
    // The written stops ran out. This is not the end of the tour and must not
    // look like it.
    const notice = el("div", "notice");
    notice.append(
      el("strong", null, "That's as far as the tour is written."),
      text(" Stops "),
      text(`${payload.n + 1}–${tour.total}`),
      text(" are still being written. Everything up to here works.")
    );
    nodes.push(notice);
  } else {
    const next = el("button", "btn", ui.payoff?.continue ?? "Next clue");
    next.type = "button";
    next.addEventListener("click", () => clueScreen());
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
  const nodes = [el("h2", null, end.title ?? "You're standing on the guns.")];
  if (end.body) nodes.push(el("p", "subtitle", end.body));

  // Share, feedback and contact are Phase 5 — the copy is here so the screen
  // is complete, but nothing is wired to a destination yet.
  const notice = el("div", "notice");
  notice.append(el("strong", null, "Not built yet:"),
    text(` ${end.share ?? "share"}, ${end.feedback ?? "feedback"}, ${end.contact ?? "contact"}.`));
  nodes.push(notice);
  return nodes;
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
  document.title = `${tour.bundle.title} — ${tour.bundle.subtitle ?? ""}`.trim();
  welcomeScreen(readResumeFromUrl());
}

boot();
