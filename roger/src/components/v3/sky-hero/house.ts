// The glass panes in the hero are little houses: the card is the body, a pitched roof with a small
// overhang sits on top, a chimney on the right slope, every corner rounded. One fixed shape in CSS
// pixels, drawn once on the server; each pane is scaled as a whole, so the same path fits them all.

export const HOUSE = { w: 332, h: 232, bodyX: 16, bodyW: 300, eaveY: 102 } as const;

type V = [x: number, y: number, r: number];

// Clockwise from the body's bottom left corner. The third number is how far each corner is rounded.
const slope = (x: number) => HOUSE.eaveY - (HOUSE.w - x) * ((HOUSE.eaveY - 8) / (HOUSE.w - HOUSE.w / 2));
const pts: V[] = [
  [16, 232, 24],
  [316, 232, 24],
  [316, 102, 2],
  [332, 102, 6],
  [244, slope(244), 3],
  [244, 24, 5],
  [220, 24, 5],
  [220, slope(220), 3],
  [166, 8, 16],
  [0, 102, 6],
  [16, 102, 2],
];

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A closed path through the corners, each corner cut by a quadratic curve with the corner as its control point. */
function roundedPath(v: V[]) {
  const out: string[] = [];
  v.forEach(([x, y, r], i) => {
    const [px, py] = v[(i - 1 + v.length) % v.length];
    const [nx, ny] = v[(i + 1) % v.length];
    const lp = Math.hypot(px - x, py - y);
    const ln = Math.hypot(nx - x, ny - y);
    const d = Math.min(r, lp / 2, ln / 2);
    const s = [x + ((px - x) / lp) * d, y + ((py - y) / lp) * d];
    const e = [x + ((nx - x) / ln) * d, y + ((ny - y) / ln) * d];
    out.push(`${i === 0 ? "M" : "L"}${r1(s[0])} ${r1(s[1])}Q${x} ${r1(y)} ${r1(e[0])} ${r1(e[1])}`);
  });
  return out.join("") + "Z";
}

export const housePath = roundedPath(pts);
