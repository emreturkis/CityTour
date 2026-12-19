# Barcino — a walking tour of Barcelona as a chained-riddle web app

A player reads a clue, walks to a place, finds a carved/cast/painted word or number,
and types it. The typed answer decrypts the next stop. 17 stops, Roman Barcino to the
Civil War bunkers on Turó de la Rovira.

## Non-negotiables

These were decided deliberately. Do not "improve" them without raising it first.

- **No accounts, no login.** Ever.
- **No identity of any kind** in telemetry — no user id, no session id, no IP retention.
  This is what keeps "no tracking" on the start screen true and avoids a consent banner.
- **No geolocation.** GPS in the Gothic Quarter has 30–50m error between 20m stone walls.
  A typed answer proves presence better than a coordinate.
- **No QR codes in the game loop.** Answers are typed.
- **The tour must be fully playable offline.** Network is used only for best-effort
  telemetry. A failed POST must never block progress.

## The encryption chain

Each stop's payload is sealed with a key derived from the *previous* stop's answer.
Stop 1 ships in plaintext; there is nothing to unlock it with.

- PBKDF2-SHA256, **250,000 iterations**, 16-byte random salt per blob
- AES-GCM-256, 12-byte IV
- Identical parameters both sides — Node's `crypto.webcrypto` is the same API as the browser's
- **Decryption succeeding IS the correctness check.** No answer hashes are stored anywhere.
  A wrong key fails the GCM tag. Do not add a separate verification hash; it would be the
  only thing in the bundle worth attacking.
- One sealed blob per accepted answer variant (same payload, different key). This is what
  buys back the tolerance encryption costs us.
- Plates are base64-inlined **inside** the sealed payload. An unencrypted image spoils its stop.

Requires a secure context. `crypto.subtle` is unavailable over plain HTTP.

## Answer normalization

Runs before key derivation, so every tolerance it provides is free.

```js
s.toLowerCase()
 .normalize("NFD").replace(/[̀-ͯ]/g, "")   // accents
 .replace(/[^a-z0-9\s]/g, " ")                       // punctuation
 .replace(/\b(el|la|els|les|los|las|the|de|del|dels|un|una|a|an|l|d)\b/g, " ")
 .replace(/\s+/g, " ").trim()
```

No fuzzy/Levenshtein matching — you cannot distance-match your way to a key you don't have.
Anything beyond normalization needs its own sealed variant. Wrong-answer copy should say
"close — check the spelling", not reject flatly.

## Resume token

A **capability**, not a claim: it must carry the answers, because stop 7 can't be decrypted
without stop 6's answer.

```json
{ "v": 1, "s": 7, "a": ["barcino", "4", "santa agata"] }
```

- Base64url, in the **URL fragment** (`#r=…`), never the query string — fragments are not
  sent to the server, keeping answers out of access logs and `Referer` headers.
- Unsigned. A forged token simply fails to decrypt.
- Always ship `v`. An old link after a stop reorder must fail loudly, not silently misroute.

## Telemetry

Four events, no identifiers: `start`, `attempt {stop, input, ok}`, `hint {stop, level}`,
`solved {stop, attempts, hints, secs}`.

- Client: queue in localStorage, flush on unlock and `visibilitychange` via `sendBeacon`.
  Normalize and cap `input` at 60 chars. Dedupe repeated wrong answers per stop, cap 5.
- Server: drop the IP. No `Set-Cookie`. Return 204.

## Infrastructure

**Hosting: Cloudflare Workers static assets**, building from the private repo on push.

- Build command `npm run build`; Node pinned by `.nvmrc`. The output directory is
  **not** a dashboard setting — new Cloudflare projects are Workers rather than Pages,
  and it lives in `wrangler.jsonc` as `assets.directory`.
- Static, except `worker/index.js`, which runs for `/` only (`run_worker_first: ["/"]`).
  It counts QR scans (`/?src=qr1`) in Workers Analytics Engine — the `src` label and
  nothing else, no IP, no cookie — then 302s to the URL without `src`, so the app never
  sees it and `resumeUrl()` (built from `location.href`) never carries it. Keep the label
  allow-list (`[a-z0-9_-]{1,32}`); never add request fields to the data point.
  `npm run qr-stats` reads the counts.
- **No custom domain, deliberately.** The free `*.pages.dev` hostname is the address.
  Buying a domain later is a DNS change and every existing link keeps working.
- **Never publish a bare IP address.** HTTPS is mandatory — `crypto.subtle` is unavailable
  outside a secure context, so a certificate lapse doesn't degrade the tour, it stops it
  dead. And an IP baked into a printed QR code cannot be repointed when it changes.
- `public/_headers` sets caching and CSP. Tour bundles are content-hashed and cached
  immutably; `tours/index.json` and the unhashed shell must revalidate.
- Don't invalidate `/*` on deploy — use versioned filenames.
- Chosen over S3 + CloudFront because it is free, needs no certificate management, and
  works with a private repo. GitHub Pages does not: private repos need a paid plan.

**Telemetry backend (Phase 5, not built).** Nothing above forecloses the original plan:

- Lambda **Function URL** (not API Gateway) → DynamoDB, on-demand capacity, TTL attribute set.
- **Never put the Lambda in a VPC.** That requires a NAT Gateway at ~$32/month and would cost
  more than everything else combined. Outside a VPC, IAM to DynamoDB, no networking at all.
- If deployed from GitHub Actions, use OIDC, not long-lived access keys.
- A Cloudflare Worker is now the cheaper same-platform alternative. Decide at Phase 5;
  either way `connect-src` in `_headers` has to name the endpoint.

## Repo hygiene

- **This repo is private, and stays private.** Decided deliberately: code and content
  live together rather than being split across two repos. Everything below depends on
  that and nothing enforces it, so it is the one thing to keep in mind before changing
  repository visibility.
- **`src/content/<city>/route.json` holds every answer in plaintext.** All the
  encryption is pointless if it is ever published. It holds the canonical answers and
  every accepted variant. `<lang>/stops.json` is also dangerous, though less so: the
  final rung of each hint ladder is the answer in prose ("Santa Àgata."), so a
  translation file gives away one answer per stop.
- Same for `docs/clues.md`, `docs/route.md` and the source plates.
- **If this ever has to become public**, the move is: `route.json`, those two docs and
  the source plates go to a private content repo, the build reads them from there, and
  the history has to be rewritten — they were committed in the clear from the start.
  Cheaper to keep it private.
- `public/tours/` is generated by `tools/seal.mjs`. Never hand-edit it; it is gitignored.
  The generated bundles are safe to publish — that is the entire point of sealing them.

## Content rules

- Two registers per stop: `visitor` (explains La Diada, translates Catalan) and
  `local` (assumes it, goes for the detail locals don't know).
- Two panels per stop: a **short** clue to walk on (~60 words, one instruction), and the long
  history only on the *next* screen, after the answer. People read standing still, not while
  navigating. Do not merge these.
- Every answer must be readable from the street. No stop may depend on a paid ticket or
  opening hours.
- Content is `src/content/<city>/`: `route.json` (the chain, language-independent)
  and `<lang>/stops.json` + `<lang>/ui.json` (prose). A new language is those two
  files and no code change; gaps fall back to `defaultLanguage` at build time.
- **Editing prose: never patch a sentence in isolation.** Before changing any part of
  a paragraph, read the whole paragraph, then read the result as a whole. Pronouns and
  references ("they", "it", "this") bind to the sentence before them, so a sentence
  dropped into the middle of a paragraph silently rewires what the next one refers
  to. If a new sentence has to go somewhere, put it where its neighbours still make
  sense — usually the end of the paragraph — and print the finished paragraph back
  to check it before building.
