"""Recover native pixel art from a high-res render of traced pixel art.
usage: grid.py render.png x0,y0,x1,y1 out.png [--unit-range 30,90] [--palette auto]
Region is in render pixels. Finds the pixel unit + phase from colour transitions,
samples each cell centre, snaps colours to a palette of dominant colours.
"""
import argparse
import numpy as np
from PIL import Image


def transitions(a, axis):
    # positions where colour changes along axis (summed over the other axis)
    d = np.abs(np.diff(a.astype(int), axis=axis)).sum(-1) > 60
    return d.sum(axis=1 - axis)


def fit(hist, lo, hi):
    pos = np.nonzero(hist)[0]
    w = hist[pos].astype(float)
    best = None
    for u10 in range(int(lo * 10), int(hi * 10) + 1):
        u = u10 / 10
        for ph10 in range(0, int(u * 10), 2):
            ph = ph10 / 10
            r = np.mod(pos + 0.5 - ph, u)
            dist = np.minimum(r, u - r)
            score = (w * (dist < 0.12 * u)).sum() / w.sum()
            if best is None or score > best[0] + 1e-9 or (abs(score - best[0]) < 1e-9 and u > best[1]):
                best = (score, u, ph)
    return best


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('img'); ap.add_argument('box'); ap.add_argument('out')
    ap.add_argument('--unit-range', default='20,90')
    ap.add_argument('--unit', type=float)
    ap.add_argument('--colors', type=int, default=8)
    ap.add_argument('--white-bg', action='store_true', help='treat white as transparent')
    a = ap.parse_args()
    im = np.array(Image.open(a.img).convert('RGB'))
    x0, y0, x1, y1 = [int(v) for v in a.box.split(',')]
    sub = im[y0:y1, x0:x1]
    lo, hi = [float(v) for v in a.unit_range.split(',')]
    hx = transitions(sub, 1); hy = transitions(sub, 0)
    if a.unit:
        fx = fit(hx, a.unit, a.unit); fy = fit(hy, a.unit, a.unit)
    else:
        fx = fit(hx, lo, hi); fy = fit(hy, lo, hi)
    print('x fit score %.3f unit %.2f phase %.2f' % fx)
    print('y fit score %.3f unit %.2f phase %.2f' % fy)
    u = (fx[1] + fy[1]) / 2
    ux, uy = fx[1], fy[1]
    phx, phy = fx[2], fy[2]
    nx = int((sub.shape[1] - phx) // ux) + 1
    ny = int((sub.shape[0] - phy) // uy) + 1
    cells = np.zeros((ny, nx, 3), np.uint8)
    for j in range(ny):
        for i in range(nx):
            cx = int(phx + (i + 0.5) * ux); cy = int(phy + (j + 0.5) * uy)
            if 0 <= cx < sub.shape[1] and 0 <= cy < sub.shape[0]:
                # median of a small central window
                w = max(1, int(ux * 0.2))
                win = sub[max(0, cy - w):cy + w + 1, max(0, cx - w):cx + w + 1].reshape(-1, 3)
                cells[j, i] = np.median(win, axis=0)
            else:
                cells[j, i] = 255
    rgba = np.zeros((ny, nx, 4), np.uint8)
    rgba[..., :3] = cells
    rgba[..., 3] = 255
    if a.white_bg:
        wmask = cells.min(-1) > 235
        rgba[wmask, 3] = 0
    # trim
    ys, xs = np.nonzero(rgba[..., 3])
    rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray(rgba).save(a.out)
    cols, cnt = np.unique(rgba[rgba[..., 3] > 0][:, :3], axis=0, return_counts=True)
    print(a.out, rgba.shape[1], 'x', rgba.shape[0], 'cells; colours:', [('#%02x%02x%02x' % tuple(c), n) for c, n in zip(cols, cnt)])


main()
