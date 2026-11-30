"""Build satin-stitch embroidery maps from a binary logo mask.

Usage: python embroidery_maps.py <mask.png> <out_prefix> [size]

Outputs (all square, same size):
  <prefix>_mask.png     antialiased coverage (alpha for the embroidery patch)
  <prefix>_height.png   16-bit low-frequency puff height (for real displacement)
  <prefix>_normal.png   tangent-space normal map with thread-level detail
  <prefix>_thread.png   thread streak value (albedo / roughness variation)
  <prefix>_dir.png      satin stitch direction, RG = (cos, sin)*0.5+0.5

Method: the distance transform inside the strokes gives the satin column
profile; a smoothed structure tensor of its gradient gives the stitch axis
(stitches run across the stroke, edge to edge); line-integral convolution
of coarse noise along that axis gives thread streaks.
"""
import sys

sys.path.append("/tmp/claude-0/blender-cache/pylib")
import numpy as np
from PIL import Image
import scipy.ndimage as nd

Image.MAX_IMAGE_PIXELS = None


def main(src, prefix, size=2048, seed=7):
    rng = np.random.default_rng(seed)
    m = Image.open(src).convert("L").resize((size, size), Image.LANCZOS)
    m = np.asarray(m, dtype=np.float32) / 255.0
    binm = m > 0.5

    # distance to stroke edge (px) and satin dome profile
    d = nd.distance_transform_edt(binm).astype(np.float32)
    R = size * 0.0135  # shoulder radius in px
    t = np.clip(d / R, 0, 1)
    dome = np.sqrt(1 - (1 - t) ** 2)

    # stitch axis = dominant gradient direction of the distance field
    ds = nd.gaussian_filter(d, 1.5)
    gy, gx = np.gradient(ds)
    s = size * 0.011
    jxx = nd.gaussian_filter(gx * gx, s)
    jxy = nd.gaussian_filter(gx * gy, s)
    jyy = nd.gaussian_filter(gy * gy, s)
    ang = 0.5 * np.arctan2(2 * jxy, jxx - jyy)  # axis angle (y down, image coords)
    dx, dy = np.cos(ang), np.sin(ang)

    # coarse noise -> LIC along stitch axis
    cell = max(2, size // 230)  # thread pitch in px (~0.4 mm at 6.5 cm)
    n0 = rng.random((size // cell + 2, size // cell + 2)).astype(np.float32)
    noise = nd.zoom(n0, cell, order=1)[:size, :size]
    noise = noise + 0.35 * rng.random((size, size)).astype(np.float32)
    L = int(size * 0.020)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    acc = noise.copy()
    wsum = np.ones_like(noise)
    for sign in (1, -1):
        px, py = xx.copy(), yy.copy()
        pdx, pdy = dx * sign, dy * sign
        for k in range(L):
            px = px + pdx
            py = py + pdy
            ndx = nd.map_coordinates(dx, [py, px], order=1, mode="nearest")
            ndy = nd.map_coordinates(dy, [py, px], order=1, mode="nearest")
            flip = np.sign(ndx * pdx + ndy * pdy)
            flip[flip == 0] = 1
            pdx, pdy = ndx * flip, ndy * flip
            w = 1.0 - k / L
            acc += w * nd.map_coordinates(noise, [py, px], order=1, mode="nearest")
            wsum += w
    lic = acc / wsum
    lic = (lic - lic.mean()) / (lic.std() + 1e-6)
    streak = np.clip(0.5 + 0.22 * lic, 0, 1)

    # fine height for normals: dome + thread ridges, inset at stroke edges
    # thread-only relief (the puff dome itself is real geometry): ridges in mm
    edge_dip = np.clip(d / 3.0, 0, 1)
    ridge = np.tanh(2.2 * lic)
    hfine = 0.06 * ridge * edge_dip  # mm
    hfine = nd.gaussian_filter(hfine, 0.7)
    px_per_mm = size / 66.0
    hy, hx = np.gradient(hfine * px_per_mm)
    nx, ny, nz = -hx, hy, np.ones_like(hx)  # image y down -> flip for +Y up
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    nmap = np.stack([nx / ln, ny / ln, nz / ln], -1) * 0.5 + 0.5
    nmap[~binm] = (0.5, 0.5, 1.0)

    # low-frequency puff height for geometry
    hlow = nd.gaussian_filter(dome * binm, size * 0.002)

    def save(arr, name, mode="L"):
        if mode == "I;16":
            Image.fromarray((np.clip(arr, 0, 1) * 65535).astype(np.uint16)).save(f"{prefix}_{name}.png")
        else:
            Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8), mode).save(f"{prefix}_{name}.png")

    save(m, "mask")
    save(hlow, "height", "I;16")
    save(nmap, "normal", "RGB")
    save(np.where(binm, streak, 0.5), "thread")
    # direction in uv space (v up): flip y
    dirimg = np.stack([dx * 0.5 + 0.5, -dy * 0.5 + 0.5, np.full_like(dx, 0.5)], -1)
    save(dirimg, "dir", "RGB")
    print("ok", prefix)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 2048)
