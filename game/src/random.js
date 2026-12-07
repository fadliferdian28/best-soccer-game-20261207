// Alley Kickabout — a tiny seeded random generator, so a screenshot scene replays
// exactly the same way every time it is staged from the same seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random kickoff nudge, so no two staged matches open identically. */
export function pickKickoffDirection(random) {
  return random() < 0.5 ? -1 : 1;
}
