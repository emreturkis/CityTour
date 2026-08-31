// Which raw answer strings should unlock a stop.
//
// Shared by the build and the self-test so the two cannot disagree about what
// counts as a variant. They previously each flattened route.json themselves,
// and a "_note" key added to an accept block was duly sealed as an answer by
// one and reported as a failing variant by the other.
//
// Build-side only — the browser never sees plaintext answers.

export function acceptVariants(stop) {
  // Keys starting with "_" are notes, not language codes. Same convention the
  // content files use for "_comment".
  const lists = Object.entries(stop.accept ?? {})
    .filter(([key]) => !key.startsWith("_"))
    .map(([, list]) => list);

  return [stop.answer, ...lists.flat()].filter((v) => v != null);
}
