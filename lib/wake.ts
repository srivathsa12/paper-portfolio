// The 3D desk only draws while something on it is moving.
// Whatever moves it (scrolling, the mouse, a texture that just loaded) calls
// wake(); the desk then keeps drawing for a short while, long enough for the
// camera and the objects to settle, and stops until the next wake().
const SETTLE = 2400; // ms

let until = 0;
let draw: (() => void) | null = null;

export function wake() {
  until = performance.now() + SETTLE;
  draw?.();
}
export function isAwake() {
  return performance.now() < until;
}
// the scene hands over its "draw a frame" function while it's on the page
export function onWake(fn: () => void) {
  draw = fn;
  return () => {
    if (draw === fn) draw = null;
  };
}
