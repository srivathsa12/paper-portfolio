// The desk's shadows are only re-drawn when something on the desk moves.
// Anything that moves calls markShadows(); the scene redraws them once.
import { wake } from "./wake";

let dirty = true;
export function markShadows() {
  dirty = true;
  wake(); // it moved, so it needs drawing
}
export function takeShadowsDirty() {
  const was = dirty;
  dirty = false;
  return was;
}
