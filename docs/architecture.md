# Architecture

Reasoning and sequence. The hard parameters — crypto values, normalization,
telemetry shape, infra rules — live in `/CLAUDE.md` and are the authority.
This file explains *why*, so nobody re-litigates a decision that was already made.

---

## The shape of the thing

Static site. No framework required. One Lambda that accepts telemetry and does
nothing else. Nothing in the design is AWS-specific — it needs HTTPS static
hosting and one endpoint that accepts a POST — but AWS is what we know, and
familiarity beats elegance on a project built in evenings.

---

## Content pipeline

Prose stays editable in plain text; only the deploy is opaque.

```
src/stops.json  ──┐
                  ├──►  tools/seal.mjs  ──►  public/tour.json
src/plates/*.webp ┘
```

**Source** (`src/stops.json`) — one object per stop:

```json
{
  "n": 1,
  "era": "roman",
  "title": "Plaça Nova",
  "clue": "<p>Somewhere under this city…</p>",
  "answers": ["barcino"],
  "hints": [{ "l": "Where to stand", "t": "…" }],
  "payoff": "<p><strong>Barcino.</strong> Probably not a Latin word…</p>",
  "plate": "plates/01-porta-praetoria.webp",
  "caption": "Plate I · c. 100 AD…"
}
```

**Output** (`public/tour.json`) — stop 1 in the clear, everything after it sealed:

```json
{
  "v": 1,
  "stop1": { "…plaintext…": true },
  "sealed": [
    { "n": 2, "salt": "…", "iv": "…", "data": "…" },
    { "n": 2, "salt": "…", "iv": "…", "data": "…" },
    { "n": 3, "salt": "…", "iv": "…", "data": "…" }
  ]
}
```

Two blobs for stop 2 because stop 1 has two accepted answer variants. Same
payload, different key. A few extra KB each, and it is the only way to keep any
input tolerance once the answer became a decryption key.

---

## Threat model

Be clear about what the encryption is and isn't for.

**Defeats completely** — right-click, view source, read the whole tour. This is
the attack that would actually happen, and it goes from ten seconds to impossible.

**Makes expensive** — wordlist attacks. ~0.3s per guess at 250k PBKDF2 iterations,
a separate salt per blob, and stop *n+1* unreadable until stop *n* falls, so there
is no parallelising across the tour. You would have to break them in order.

**Does not stop** — somebody who plays the tour and posts the answers online.
Nothing can. Every escape room has this problem and none of them have solved it.

**Weakest links** — the numeric stops. `4`, `33`, `42`, `1888` fall to a few
thousand guesses. Phrase those answers as words if it ever matters. It probably
doesn't: someone brute-forcing AES to avoid walking to a courtyard has already
lost the game in the only sense we care about.

---

## Why there is no identity

This looked like a constraint and turned out to be a simplification.

Every number we wanted is a plain aggregate:

| Question | Query | Needs identity? |
|---|---|---|
| Which clues are broken? | wrong `input` grouped by stop, ordered by count | no |
| Which stops are too hard? | mean `attempts` and `hints` by stop | no |
| Where do people get lost? | median `secs` by stop vs. route estimates | no |
| Where do they give up? | count of `solved` by stop — that's the funnel | no |

Drop-off is the one that looks like it needs sessions. It doesn't: if 400 events
solve stop 1 and 120 solve stop 10, that is the funnel. We never needed to know
they were the same people.

So the payload is `{stop, event, …}` and nothing else. No cookie banner, no
consent flow, and *no tracking* on the start screen stays literally true.

One artefact of throwing identity away: a frustrated player hammering the same
wrong answer twenty times would skew the distribution. Fixed on the client —
dedupe identical wrong answers per stop, cap at five. The twenty-first attempt
tells us what the second one already did.

---

## Offline

The tour must work with the radio off. Signal in the Gothic Quarter is poor and
half the players will be roaming.

- Service worker precaches the shell and `tour.json` on first load.
- Plates inline as base64 WebP inside the sealed payloads. ~100KB each; seventeen
  lands under 2MB, which is one photo's worth of a tourist's data plan.
- Cache decrypted payloads locally so revisiting stop 4 doesn't re-derive. This
  only ever exposes what the player has already earned.
- Prompt *Add to Home Screen* after stop 3, once they're committed, and call
  `navigator.storage.persist()` at the same moment.

**The failure mode to design against:** iOS Safari evicts localStorage after
seven days without a visit. That is what breaks "I'll do the second half next
weekend" — and it is what the resume link and the home-screen install exist to
catch. It is *not* a reason to build accounts.

---

## UX principles that constrain the code

- **The phone should be closed most of the tour.** Every screen ends with the
  player putting it away. That is why the clue is short and the history is on the
  next screen.
- **A hint ladder, not a give-up button.** Where to stand → what to look at → the
  answer. The map link appears only at level two, so the first tap doesn't spoil
  the search. This is what replaces geolocation.
- **Wrong answers escalate in tone**, and the ladder opens itself after three.
- **The rail** — the left-edge progress bar fills bottom to top and changes colour
  by era. Two thousand years stacking up, not "3 of 17".

---

## Build order

Each phase is playable. Nothing needs the phase after it.

1. **Seal three stops.** Write `tools/seal.mjs`, wire unlock into the app.
   This is the risky part and it's a short afternoon. Afterwards, open the source
   and confirm you cannot read stop 2.
2. **Walk it.** Take the three sealed stops to Plaça Nova with someone who doesn't
   know the answers. Two clues will get rewritten before Plaça del Rei. Do this
   *before* writing the other fourteen.
3. **Fill in the content.** Seventeen stops, both registers, restructured so the
   history sits on the previous stop's unlock screen. Confirm the four flagged
   answers on foot while you're out there.
4. **Offline and resume.** Service worker, manifest, home-screen prompt, resume
   fragment. The tour becomes something doable across two weekends.
5. **Telemetry.** Lambda, DynamoDB, client queue. Last — it improves the game
   rather than being the game, and until real people have walked it there is
   nothing to measure.
6. **Plates.** Archival where it exists, ink-and-wash illustration for what was
   never photographed. The layout already reserves the space and the tour reads
   fine without them.

---

## Art direction

**Never illustrate the present.** Photographs are for what is there now, and only
as hints. Illustration is for what isn't there any more — which is also where it
earns its keep, because the player is standing in a cocktail-bar street being
asked to imagine jousting.

One plate per stop, shown only after the answer, depicting the vanished thing from
the position the player is standing in. Style: ink and wash, in the manner of
18th–19th century topographical engravings. It suits the subject, survives phone-
sized rendering, files small, and hides the tells that make generated images look
generated.

Where real archive images exist — the 1936 fire, the bombed square, the citadel
before demolition — use those. A real photograph beats anything generated and
costs no credibility. Check rights; much of it is old enough to be clear.

---

## Still open

- **Distribution.** Deliberately parked. Stickers, a printed card, word of mouth,
  a listing. None of the above changes depending on the answer.
- **Languages.** Structure `stops.json` per-language now even while only English is
  filled in. Nearly free today, expensive once seventeen stops exist.
- **Four answers need confirming on foot**, plus a second question for the Orwell
  square in visitor mode — its answer is a nickname nobody has written down, which
  is fine for a local and unwinnable for a visitor. See `docs/route.md`.
- **Whether it is ever paid.** Nothing above forecloses it. If it happens, the
  payment receipt becomes the identity and the account problem dissolves without
  us having built one.
