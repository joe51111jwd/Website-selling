/**
 * Displacement map generator for Liquid Glass refraction.
 *
 * Draws an image where red = horizontal shift and green = vertical shift
 * (128 = no shift). An SVG feDisplacementMap reads it to bend the backdrop
 * like light passing through a rounded glass bezel: strong at the rim,
 * calm in the middle, always pulling inward so we never sample outside
 * the element.
 *
 * Technique credits (MIT, see THIRD_PARTY_NOTICES.md): Shu Ding's
 * liquid-glass, rdev/liquid-glass-react, and Kelvin Zhang's Glisse.
 * This file is an original implementation.
 */

export interface MapShape {
  width: number;
  height: number;
  radius: number;
  /** Bezel width in px: how far in from the edge the glass bends light. */
  bezel: number;
  /** 0..1 extra lens magnification across the whole surface. */
  magnify?: number;
  /** Map pixels per CSS px. Lower is faster (used while animating). */
  density?: number;
}

const cache = new Map<string, string>();
const MAX_CACHE = 64;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/** Signed distance from a point (relative to center) to a rounded rect. Negative inside. */
export function roundedRectDistance(x: number, y: number, hw: number, hh: number, r: number): number {
  const qx = Math.abs(x) - hw + r;
  const qy = Math.abs(y) - hh + r;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

/** Returns a PNG data URL, cached by shape. Browser only. */
export function displacementMap(shape: MapShape): string {
  if (typeof document === "undefined") return "";
  const density = clamp(shape.density ?? 1, 0.25, 2);
  const w = Math.max(2, Math.round(shape.width));
  const h = Math.max(2, Math.round(shape.height));
  const r = clamp(shape.radius, 0, Math.min(w, h) / 2);
  const bezel = clamp(shape.bezel, 1, Math.min(w, h) / 2);
  const magnify = clamp(shape.magnify ?? 0, 0, 1);
  const key = [w, h, r.toFixed(1), bezel.toFixed(1), magnify.toFixed(2), density].join("|");
  const hit = cache.get(key);
  if (hit) return hit;

  const cols = Math.max(2, Math.round(w * density));
  const rows = Math.max(2, Math.round(h * density));
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(cols, rows);
  const data = img.data;
  const hw = w / 2;
  const hh = h / 2;

  for (let j = 0; j < rows; j++) {
    const y = ((j + 0.5) / rows) * h - hh;
    for (let i = 0; i < cols; i++) {
      const x = ((i + 0.5) / cols) * w - hw;
      const d = roundedRectDistance(x, y, hw, hh, r);
      let dx = 0;
      let dy = 0;
      if (d < 0) {
        const depth = -d;
        // Outward normal of the nearest edge.
        const qx = Math.abs(x) - hw + r;
        const qy = Math.abs(y) - hh + r;
        let nx = 0;
        let ny = 0;
        if (qx > 0 && qy > 0) {
          const len = Math.hypot(qx, qy) || 1;
          nx = (Math.sign(x) * qx) / len;
          ny = (Math.sign(y) * qy) / len;
        } else if (qx > qy) {
          nx = Math.sign(x);
        } else {
          ny = Math.sign(y);
        }
        // Convex bezel: steep at the rim, flat by `bezel` px in.
        const s = clamp(depth / bezel, 0, 1);
        const edge = Math.pow(1 - s, 2.4);
        // Soften the outermost pixel so the rim does not alias.
        const rim = clamp(depth * density, 0, 1);
        const m = edge * rim;
        dx = -nx * m;
        dy = -ny * m;
        if (magnify > 0) {
          dx -= (x / hw) * magnify * 0.5;
          dy -= (y / hh) * magnify * 0.5;
        }
      }
      const k = (j * cols + i) * 4;
      data[k] = clamp(Math.round(128 + dx * 127), 0, 255);
      data[k + 1] = clamp(Math.round(128 + dy * 127), 0, 255);
      data[k + 2] = 128;
      data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL("image/png");
  if (cache.size >= MAX_CACHE) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  cache.set(key, url);
  return url;
}
