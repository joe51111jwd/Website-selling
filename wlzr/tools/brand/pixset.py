"""Build the pixel-art SVG set for the WLZR shell from recovered native bitmaps.

Each SVG is drawn on a padded canvas chosen so that, at every art-pixel size the CSS can pick
(multiples of 1/2 or 1/3 CSS px), at least one side of the <img> box is a whole number of CSS
pixels; with preserveAspectRatio="xMinYMin meet" the browser then scales the art by exactly one
art pixel per cell. Icons: 32 x 36 canvas, art bottom-centred. Labels: width padded to a multiple
of 6, text centred. Selected icons: Win98 50% checker of the selection colour over the art.

usage: pixset.py <work dir with icn_*.png, l_*.png, p1_source-10.png> <out dir>
"""
import sys
import numpy as np
from PIL import Image

W, O = sys.argv[1], sys.argv[2]
SEL = (0x15, 0x00, 0xff)


def rects(m):
    H, Wd = m.shape
    prev = {}; out = []
    for y in range(H + 1):
        runs = {}
        if y < H:
            row = m[y]; x = 0
            while x < Wd:
                if row[x]:
                    x0 = x
                    while x < Wd and row[x]:
                        x += 1
                    runs[(x0, x)] = y
                else:
                    x += 1
        for k, y0 in prev.items():
            if k in runs:
                runs[k] = y0
            else:
                out.append((k[0], y0, k[1] - k[0], y - y0))
        prev = runs
    return out


def hexc(c):
    h = '#%02x%02x%02x' % tuple(c)
    if h[1] == h[2] and h[3] == h[4] and h[5] == h[6]:
        h = '#' + h[1] + h[3] + h[5]
    return h


def svg(rgba, title=None):
    H, Wd = rgba.shape[:2]
    a = rgba[..., 3] > 127
    cols = {}
    for y, x in zip(*np.nonzero(a)):
        cols.setdefault(tuple(rgba[y, x, :3]), np.zeros((H, Wd), bool))[y, x] = True
    parts = []
    for c, m in sorted(cols.items(), key=lambda kv: -kv[1].sum()):
        d = ''.join(f'M{x} {y}h{w}v{h}h-{w}z' for x, y, w, h in rects(m))
        parts.append(f'<path fill="{hexc(c)}" d="{d}"/>')
    t = f'<title>{title}</title>' if title else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {Wd} {H}" preserveAspectRatio="xMinYMin meet" '
            f'shape-rendering="crispEdges">{t}{"".join(parts)}</svg>\n')


def place(art, cw, ch, align):
    h, w = art.shape[:2]
    out = np.zeros((ch, cw, 4), np.uint8)
    x = (cw - w) // 2
    y = ch - h if align == 'bottom' else (ch - h) // 2
    out[y:y + h, x:x + w] = art
    return out


for n in ['tour', 'video', 'music', 'merch']:
    art = np.array(Image.open(f'{W}/icn_{n}.png').convert('RGBA'))
    can = place(art, 32, 36, 'bottom')
    open(f'{O}/icon-{n}.svg', 'w').write(svg(can))
    sel = can.copy()
    ys, xs = np.nonzero(sel[..., 3] > 127)
    for y, x in zip(ys, xs):
        if (x + y) % 2 == 0:
            sel[y, x, :3] = SEL
    open(f'{O}/icon-{n}-sel.svg', 'w').write(svg(sel))

for n in ['tour', 'video', 'music', 'merch']:
    lab = np.array(Image.open(f'{W}/l_{n}.png').convert('RGBA'))
    ys, xs = np.nonzero(lab[..., 3] > 127)
    lab = lab[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    lab[..., :3] = 0
    w = lab.shape[1]
    cw = -(-w // 6) * 6
    out = place(lab, cw, 7, 'center')
    open(f'{O}/label-{n}.svg', 'w').write(svg(out))
    print(n, 'label', w, '->', cw)

m = np.array(Image.open(f'{W}/p1_source-10.png').convert('L')) > 127
ys, xs = np.nonzero(m)
m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
rgba = np.zeros(m.shape + (4,), np.uint8)
rgba[m] = (255, 0, 0, 255)
open(f'{O}/wlzr.svg', 'w').write(svg(rgba, 'WLZR.TV'))
print('wlzr', m.shape[::-1])
