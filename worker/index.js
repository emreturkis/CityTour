// The only server-side code in the project, and it does one thing: count QR
// code visits per source, anonymously.
//
// A printed QR code points at https://<host>/?src=qr1. This Worker runs only
// for "/" (see run_worker_first in wrangler.jsonc); every other file is served
// straight from public/ as before.
//
// What is recorded is the src label and nothing else: no IP, no user agent, no
// cookie, no id. One row in Workers Analytics Engine per scan, so "no tracking"
// on the start screen stays true — it is a counter, not a record of anyone.
//
// The visitor is then redirected to the same URL without ?src, so that
//   - a reload does not count twice,
//   - the resume link (built from location.href) never carries ?src, and a
//     shared resume link is not miscounted as a scan,
//   - the app never sees the parameter at all.
// A fragment is never sent to the server, and browsers keep the original one
// across a redirect whose Location has none, so a #r= resume token survives.

// Labels are chosen by whoever prints the QR: short, lowercase, no free text.
const SRC = /^[a-z0-9_-]{1,32}$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.searchParams.has("src")) return env.ASSETS.fetch(request);

    const src = url.searchParams.get("src").toLowerCase();
    if (SRC.test(src) && request.method === "GET") {
      try {
        env.QR_VISITS?.writeDataPoint({ blobs: [src], doubles: [1], indexes: [src] });
      } catch {
        // Counting is best-effort. It must never stand between a visitor and the tour.
      }
    }

    url.searchParams.delete("src");
    return new Response(null, {
      status: 302,
      headers: { Location: url.pathname + url.search, "Cache-Control": "no-store" },
    });
  },
};
