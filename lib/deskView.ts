// What the snow needs to know about the 3D desk: where its camera is, how far the
// fold has got.
// The desk writes here when it draws; the snow reads it. Neither waits for the
// other, so falling snow never makes the 3D scene redraw.

// the piece of desk the snow covers, in the scene's units
export const DESK = { x: -7, z: -5.2, w: 14, h: 10.4 };

export const deskView = {
  live: false, // the desk is on screen
  night: false,
  p: 0, // the fold, 0 to 1
  back: new Float32Array(16), // screen -> scene
  drawn: null as (() => void) | null, // called each time the desk draws a frame
};
