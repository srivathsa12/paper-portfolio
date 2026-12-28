// The snow caps on the page (see SnowCap) and on the desk sign in here, and the
// weather finds them.
import type { Cap } from "./cap";
import type { Ground } from "./ground";

export const caps = new Set<Cap>();
// the snow lying on the 3D desk, while the desk is on the page
export const desk = { ground: null as Ground | null };
