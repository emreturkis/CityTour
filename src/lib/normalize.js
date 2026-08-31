// Answer normalization. Runs before key derivation, so every tolerance it
// provides is free — see CLAUDE.md. Shared verbatim by the seal tool and the
// client; if these ever diverge, no answer will ever unlock anything.
//
// There is deliberately no fuzzy/distance matching. You cannot distance-match
// your way to a key you do not have. Anything beyond this needs its own sealed
// variant.

const ARTICLES =
  /\b(el|la|els|les|los|las|the|de|del|dels|un|una|a|an|l|d)\b/g;

export function normalize(s) {
  return String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")   // strip accents
    .replace(/[^a-z0-9\s]/g, " ")      // strip punctuation
    .replace(ARTICLES, " ")            // strip articles
    .replace(/\s+/g, " ")
    .trim();
}
