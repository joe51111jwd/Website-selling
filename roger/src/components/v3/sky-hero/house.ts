// The glass panes are little houses: the card is the body, a pitched roof sits on top with a small
// overhang, and every corner is rounded. Shared by the scene and the layout.
export const roofFor = (w: number) => Math.round(Math.min(92, Math.max(46, w * 0.3)));
export const EAVE = 12;
