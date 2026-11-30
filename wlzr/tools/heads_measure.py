"""Measure the screen glass in the crew-head art and write tools/heads_holes.json.

The four player heads are the client's own flattened art (`_feedback/heads/*_full.png`). Their screens are
painted in. To make the screens live, each screen's glass is found here (colour segmentation from a seed
point, holes filled, then the convex hull, pulled in a few pixels so the edge sits under the bezel rim).
tools/heads_build.py punches those polygons out of the art and the site lays live HTML underneath.

Needs numpy, pillow and scipy:  python tools/heads_measure.py
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.spatial import ConvexHull

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "_feedback", "heads")


def load(name):
    return np.array(Image.open(os.path.join(SRC, name)).convert("RGBA")).astype(np.float32)


def component(mask, seed):
    lab, _ = ndi.label(mask)
    return lab == lab[seed[1], seed[0]]


def tidy(m, close=6):
    m = ndi.binary_fill_holes(m)
    m = ndi.binary_closing(m, iterations=close)
    return ndi.binary_fill_holes(m)


def hull(m, shrink):
    """Convex hull of the mask, eroded by `shrink` px, as an integer polygon."""
    edge = m ^ ndi.binary_erosion(m)
    ys, xs = np.nonzero(edge)
    pts = np.stack([xs, ys], 1)
    poly = pts[ConvexHull(pts).vertices]
    img = Image.new("L", (m.shape[1], m.shape[0]), 0)
    ImageDraw.Draw(img).polygon([tuple(int(v) for v in p) for p in poly], fill=255)
    hm = ndi.binary_erosion(np.array(img) > 127, iterations=shrink)
    edge = hm ^ ndi.binary_erosion(hm)
    ys, xs = np.nonzero(edge)
    pts = np.stack([xs, ys], 1)
    poly = pts[ConvexHull(pts).vertices]
    return [[int(x), int(y)] for x, y in poly]


def music():
    a = load("america_full.png")
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    m = (G - np.maximum(R, B) < 18) & (a[..., 3] > 200)  # not green chrome
    m[:, :900] = False; m[:, 2120:] = False; m[:200] = False; m[1000:] = False
    m = component(ndi.binary_opening(m, iterations=3), (1500, 600))
    return hull(tidy(m), 4)


def video():
    a = load("diplo_full.png")
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    lum = 0.3 * R + 0.59 * G + 0.11 * B
    rim = (lum > 95) & (B > R + 30)  # bright blue chrome
    m = ~rim & (a[..., 3] > 200)
    # the glass right of the painted FILES / VIEW / OPTIONS menu (x < 612), below the sheen (y < 178)
    m[:, :612] = False; m[:178] = False; m[960:] = False; m[:, 1800:] = False
    m = component(ndi.binary_opening(m, iterations=2), (1100, 860))
    return hull(tidy(m), 3)


def tour():
    a = load("walshy_full.png")
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    lum = 0.3 * R + 0.59 * G + 0.11 * B
    m = (lum <= 120) & (a[..., 3] > 200)  # anything darker than the orange chrome
    m[480:] = False
    m = component(ndi.binary_opening(m, iterations=2), (640, 380))
    return hull(tidy(m, 4), 3)


if __name__ == "__main__":
    out = {"music": {"lcd": music()}, "video": {"visor": video()}, "tour": {"visor": tour()}}
    with open(os.path.join(HERE, "heads_holes.json"), "w") as f:
        json.dump(out, f, separators=(",", ":"))
    for k, v in out.items():
        for s, p in v.items():
            xs = [q[0] for q in p]; ys = [q[1] for q in p]
            print(k, s, len(p), "pts, bbox", min(xs), min(ys), max(xs), max(ys))
