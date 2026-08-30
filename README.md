# CityTour

A walking tour of a city as a chained-riddle web app. You read a short clue, walk
to a place, find a word or number carved into it, and type what you found. The
answer unlocks the history of what you're standing in front of — and the next clue.

The first tour is **Barcino**: seventeen stops through Barcelona, Roman colony to
the Civil War bunkers on Turó de la Rovira, walked in chronological order.

---

## Why

Most people see a city as a list of landmarks. They photograph six of them, queue
for two, and go home knowing roughly what they knew before they arrived.

This is an attempt at the other thing: walking a city in the order it happened, so
the layers stack up in the right sequence and the place starts to make sense. By
the end you should understand Barcelona better than a regular tourist does — not
more facts, but the shape the facts sit in.

The puzzle is the mechanism, not the point. Making someone find a word carved into
a wall is what gets them to look at the wall.

---

## How a stop works

1. **A short clue.** Roughly sixty words, one instruction. Enough to walk on.
2. **They walk.** Phone in pocket. The clue is short precisely so it doesn't get
   read while crossing a road.
3. **They find it.** A word, a number, a name — carved, cast, or painted, and
   readable from the street.
4. **They stop and type it.** Standing still, having arrived.
5. **The payoff.** Now the history: what happened here, what used to stand here,
   why it matters. This is the long text, and it comes *after* the answer, when
   they're stationary and have earned it.
6. **The next clue**, and they walk again.

The split between step 1 and step 5 is the whole design. People read standing
still, not while navigating.

Answers are always typed. Nothing in the game loop is scanned or tapped from a map.

---

## How people arrive

A link. A QR code on a sticker, a post on Instagram, a message from a friend,
anything that opens a URL. They land on the page, get a short welcome explaining
what this is and how it works, and start walking.

No app store, no install, no account, no sign-up. A QR code may be how someone
*reaches* the tour — it is never part of playing it.

---

## Load once, play offline

Players are often tourists on roaming data, in a Gothic Quarter where signal is
poor between tall stone walls. The tour cannot depend on the network.

Everything — every clue, every answer check, every illustration — is downloaded on
that first load. After that the tour runs with the radio off. The network is used
afterwards only for optional, anonymous telemetry, and if that fails nothing about
the game notices.

---

## No accounts, no tracking

There is no login and no identity of any kind. Nothing recorded can be traced to a
person. Progress lives on the device, and a resume link lets someone pick up the
second half next weekend.

This isn't a privacy gesture bolted on afterwards — it's why the start screen can
say "no tracking" and mean it, and why there is no cookie banner.

---

## At the end

Finishing should feel like finishing something.

- **A way to give feedback**, for anyone who wants to. Entirely optional.
- **A way to reach the author** — socials, contact, whatever the player wants.
- **Something to share.** A completion card sized for an Instagram story, so
  someone who just walked two thousand years across a city has something to post
  that says so.

---

## Any city

Barcelona is the subject, not the software. The engine is content-driven: the
clues, the answers, the route and the artwork are data files. Another city is
another set of files, not another codebase.

---

## Where the detail lives

- **[CLAUDE.md](CLAUDE.md)** — the hard parameters and the decisions that are not
  up for renegotiation.
- **[docs/architecture.md](docs/architecture.md)** — how it's built and why, the
  threat model, and the build order.
- **docs/route.md** — why the route is shaped the way it is.
- **docs/clues.md** — every clue, both registers.

The last two contain answers in plaintext and must never leave a private repo.
