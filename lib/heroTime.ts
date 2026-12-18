// The hero's scroll track and its timeline don't run at one speed.
// The fold (timeline 0 to 0.835) keeps the pace it always had; the intro after it
// (the statement, the highlights and the plane's loop) gets a longer stretch of
// scroll, so the plane's flight there is unhurried instead of a flick.
//
//   r = how far through the track you've scrolled (0-1)
//   p = where the hero's timeline is (0-1)

export const HERO_TRACK_SVH = 900; // must match .track in Journey.module.css
const FOLD_END = 0.835;
// the scroll the fold used to take on the old 540svh track, as a share of the new one
const R_BREAK = (FOLD_END * (540 - 100)) / (HERO_TRACK_SVH - 100);

export function heroP(r: number) {
  if (r <= R_BREAK) return (r / R_BREAK) * FOLD_END;
  return FOLD_END + ((r - R_BREAK) / (1 - R_BREAK)) * (1 - FOLD_END);
}

export function heroR(p: number) {
  if (p <= FOLD_END) return (p / FOLD_END) * R_BREAK;
  return R_BREAK + ((p - FOLD_END) / (1 - FOLD_END)) * (1 - R_BREAK);
}
