// Where the paper plane is on screen right now (in CSS pixels inside the hero).
// The 3D scene writes it every frame; the fold story reads it so the last
// line of text can trail behind the plane as it flies away.
export const planeScreen = { x: 0, y: 0, ready: false };
