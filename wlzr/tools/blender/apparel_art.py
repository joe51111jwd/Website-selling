"""Texture/print preparation for the apparel renders (apparel.py).

Generates (into /tmp/claude-0/blender-cache/apparel/):
  camo.png         procedural leafy "hardwoods" style camo (branches, bark, layered leaves)
  globe_red.png    client globe (logos/elements/globe_1_left_*) as a solid red disc with the
                   globe linework knocked out (deck p6 look), RGBA, alpha = ink
  shock_white.png  client SHOCK THE SYSTEM lockup (shock_p-09_1_white.png), alpha = ink
  wlzr_red.png     client WLZR.TV pixel mark (mockup_extracts/wlzr_tv_logo_red.png)

Run:  /tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/apparel_art.py
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
WLZR = os.path.abspath(os.path.join(HERE, "..", ".."))
FB = os.path.join(WLZR, "_feedback")
OUT = "/tmp/claude-0/blender-cache/apparel"


def _leaf_poly(rng, cx, cy, length, width, ang, lobes):
    n = 28
    t = np.linspace(0.0, 1.0, n)
    prof = np.sin(np.pi * t) ** 0.85 * (1.0 - 0.25 * t)  # wider near the stem end
    if lobes:
        k = rng.integers(3, 5)
        prof = prof * (0.78 + 0.22 * np.abs(np.cos(np.pi * k * t)) ** 0.6)
    w = width * prof
    xs = (t - 0.5) * length
    left = np.stack([xs, w], 1)
    right = np.stack([xs[::-1], -w[::-1]], 1)
    ca, sa = math.cos(ang), math.sin(ang)
    rot = np.array([[ca, -sa], [sa, ca]])
    pl = left @ rot.T + (cx, cy)
    pr = right @ rot.T + (cx, cy)
    tip = np.array([0.5 * length, 0.0]) @ rot.T + (cx, cy)
    base = np.array([-0.5 * length, 0.0]) @ rot.T + (cx, cy)
    return pl, pr, base, tip


def _maple_poly(rng, cx, cy, size, ang):
    th = np.linspace(0, 2 * np.pi, 90, endpoint=False)
    r = 0.55 + 0.45 * np.abs(np.cos(2.5 * (th - np.pi / 2))) ** 1.6
    r *= 1 + 0.06 * np.sin(17 * th)  # serration
    r[np.abs(((th - 3 * np.pi / 2 + np.pi) % (2 * np.pi)) - np.pi) < 0.25] *= 0.55  # stem notch
    x = np.cos(th + ang) * r * size * 0.5 + cx
    y = np.sin(th + ang) * r * size * 0.5 + cy
    return np.stack([x, y], 1)


def _branch(rng, W, start, ang, width, length):
    pts = [np.array(start, float)]
    a = ang
    step = 18.0
    for _ in range(int(length / step)):
        a += rng.normal(0, 0.10)
        pts.append(pts[-1] + step * np.array([math.cos(a), math.sin(a)]))
    return pts


def make_camo(path, W=3072, seed=11):
    rng = np.random.default_rng(seed)
    k2 = (W / 2048.0) ** 2
    # --- background: pale bark grey/tan with vertical streaks and soft mottling
    noise = rng.random((W // 64 + 3, W // 64 + 3))
    mott = np.asarray(Image.fromarray((noise * 255).astype(np.uint8)).resize((W, W), Image.BICUBIC), float) / 255.0
    base = np.zeros((W, W, 3))
    c0 = np.array([150, 142, 126.0])
    c1 = np.array([112, 103, 88.0])
    base[:] = c0 * (1 - mott[..., None]) + c1 * mott[..., None]
    img = Image.fromarray(base.clip(0, 255).astype(np.uint8)).convert("RGBA")
    d = ImageDraw.Draw(img)
    for _ in range(int(900 * k2)):  # bark streaks
        x = rng.uniform(0, W)
        y = rng.uniform(-100, W)
        L = rng.uniform(40, 260)
        g0 = rng.choice([172, 98, 132]) + rng.normal(0, 8)
        col = (int(g0 + 4), int(g0), int(g0 - 6), int(rng.uniform(50, 120)))
        d.line([(x, y), (x + rng.normal(0, 10), y + L)], fill=col, width=int(rng.uniform(2, 7)))
    img = img.filter(ImageFilter.GaussianBlur(2.2))

    pal = np.array([
        [156, 136, 100], [122, 108, 76], [98, 96, 70], [128, 90, 58], [172, 156, 122],
        [86, 72, 52], [134, 128, 104], [110, 84, 62], [146, 120, 84], [76, 78, 58],
    ], float)

    def leaf_layer(count, size, blur, dark, shadow):
        lay = Image.new("RGBA", (W, W), (0, 0, 0, 0))
        sh = Image.new("L", (W, W), 0)
        dl = ImageDraw.Draw(lay)
        ds = ImageDraw.Draw(sh)
        for _ in range(int(count * k2)):
            cx, cy = rng.uniform(-60, W + 60, 2)
            L = size * rng.uniform(0.7, 1.35)
            wd = L * rng.uniform(0.20, 0.36)
            ang = rng.uniform(0, 2 * np.pi)
            col = pal[rng.integers(len(pal))] * dark * rng.uniform(0.9, 1.1)
            light = np.clip(col * 1.16 + 6, 0, 255)
            shade = np.clip(col * 0.80, 0, 255)
            if rng.random() < 0.22:  # maple
                poly = _maple_poly(rng, cx, cy, L * 0.9, ang)
                if shadow:
                    ds.polygon([tuple(p) for p in poly + np.array([7, 10])], fill=150)
                dl.polygon([tuple(p) for p in poly], fill=tuple(int(v) for v in shade) + (255,))
                half = poly[(np.arange(len(poly)) % 90) < 45]
                dl.polygon([tuple(p) for p in np.vstack([half, [(cx, cy)]])], fill=tuple(int(v) for v in light) + (255,))
                vein = tuple(int(v) for v in np.clip(col * 1.25 + 8, 0, 255)) + (170,)
                for kk in range(5):
                    t = ang - np.pi / 2 + kk * 2 * np.pi / 5
                    dl.line([(cx, cy), (cx + math.cos(t) * L * 0.4, cy + math.sin(t) * L * 0.4)], fill=vein, width=max(1, int(L / 90)))
                continue
            pl, pr, base_pt, tip = _leaf_poly(rng, cx, cy, L, wd, ang, rng.random() < 0.55)
            if shadow:
                off = np.array([7, 10])
                ds.polygon([tuple(p) for p in np.vstack([pl, pr]) + off], fill=150)
            axis = np.stack([np.linspace(base_pt[0], tip[0], 2), np.linspace(base_pt[1], tip[1], 2)], 1)
            dl.polygon([tuple(p) for p in np.vstack([pl, axis[::-1]])], fill=tuple(int(v) for v in light) + (255,))
            dl.polygon([tuple(p) for p in np.vstack([pr, axis])], fill=tuple(int(v) for v in shade) + (255,))
            vein = tuple(int(v) for v in np.clip(col * 1.3 + 10, 0, 255)) + (200,)
            stem = base_pt - (tip - base_pt) * 0.12
            dl.line([tuple(stem), tuple(base_pt + (tip - base_pt) * 0.85)], fill=vein, width=max(1, int(L / 70)))
        if blur:
            lay = lay.filter(ImageFilter.GaussianBlur(blur))
        return lay, sh

    def branch_layer(count, wmin, wmax, blur, dark):
        lay = Image.new("RGBA", (W, W), (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        for _ in range(int(count * k2)):
            start = (rng.uniform(0, W), rng.uniform(-200, W))
            ang = rng.normal(np.pi / 2, 0.7)
            wid = rng.uniform(wmin, wmax)
            pts = _branch(rng, W, start, ang, wid, rng.uniform(400, 1400))
            dark_c = tuple(int(v * dark) for v in (64, 56, 47)) + (255,)
            lite_c = tuple(int(v * dark) for v in (168, 160, 146)) + (255,)
            for i in range(len(pts) - 1):
                ww = max(2, int(wid * (1 - i / len(pts)) ** 0.5))
                dl.line([tuple(pts[i]), tuple(pts[i + 1])], fill=dark_c, width=ww)
            for i in range(len(pts) - 1):
                ww = max(1, int(wid * 0.33 * (1 - i / len(pts)) ** 0.5))
                o = np.array([-ww * 0.6, 0])
                dl.line([tuple(pts[i] + o), tuple(pts[i + 1] + o)], fill=lite_c, width=ww)
            # twigs
            for _k in range(rng.integers(2, 6)):
                j = rng.integers(1, len(pts) - 1)
                tp = _branch(rng, W, pts[j], ang + rng.choice([-1, 1]) * rng.uniform(0.5, 1.1), wid * 0.4, rng.uniform(120, 380))
                for i in range(len(tp) - 1):
                    dl.line([tuple(tp[i]), tuple(tp[i + 1])], fill=dark_c, width=max(2, int(wid * 0.35 * (1 - i / len(tp)))))
        if blur:
            lay = lay.filter(ImageFilter.GaussianBlur(blur))
        return lay

    def apply_shadow(im, sh, blur, strength):
        sh = sh.filter(ImageFilter.GaussianBlur(blur))
        a = np.asarray(sh, float)[..., None] / 255.0 * strength
        arr = np.asarray(im, float)
        arr[..., :3] *= (1 - a)
        return Image.fromarray(arr.clip(0, 255).astype(np.uint8))

    # vertical tree trunks behind everything (soft focus, cylindrical shading, bark furrows)
    tr = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    ta = np.zeros((W, W)); tc = np.zeros((W, W, 3))
    yy = np.arange(W)[:, None]
    for _ in range(int(7 * W / 2048)):
        x0 = rng.uniform(-100, W + 100); wid = rng.uniform(90, 260) * W / 2048
        lean = rng.normal(0, 0.06)
        xc = x0 + lean * (yy - W / 2)
        xs = np.arange(W)[None, :]
        u = (xs - xc) / (wid / 2)
        inside = np.abs(u) < 1
        shade = np.sqrt(np.clip(1 - u ** 2, 0, 1)) * (0.75 + 0.25 * np.clip(-u, -1, 1))
        furrow = 0.85 + 0.15 * np.sin(u * rng.uniform(9, 16) + rng.uniform(0, 6)) 
        base_c = np.array([128, 120, 106.0]) * rng.uniform(0.75, 1.1)
        cc = base_c[None, None, :] * (0.45 + 0.65 * shade * furrow)[..., None]
        tc = np.where(inside[..., None], cc, tc)
        ta = np.where(inside, 1.0, ta)
    trunk = np.dstack([tc, ta * 255]).clip(0, 255).astype(np.uint8)
    trunk = Image.fromarray(trunk, "RGBA").filter(ImageFilter.GaussianBlur(3.5 * W / 2048))
    img.alpha_composite(trunk)
    far_br = branch_layer(14, 30, 70, 5, 0.7)
    img.alpha_composite(far_br)
    far, sh0 = leaf_layer(380, 95, 3.2, 0.72, True)
    img = apply_shadow(img, sh0, 10, 0.35)
    img.alpha_composite(far)
    _d = np.asarray(img, float); _d[..., :3] *= 0.84; img = Image.fromarray(_d.clip(0, 255).astype(np.uint8))
    mid_br = branch_layer(20, 14, 36, 1.2, 0.8)
    img.alpha_composite(mid_br)
    mid, sh1 = leaf_layer(230, 150, 1.0, 0.95, True)
    img = apply_shadow(img, sh1, 7, 0.55)
    img.alpha_composite(mid)
    near_br = branch_layer(8, 10, 24, 0.6, 0.85)
    img.alpha_composite(near_br)
    near, sh2 = leaf_layer(105, 190, 0.5, 1.05, True)
    img = apply_shadow(img, sh2, 6, 0.6)
    img.alpha_composite(near)
    arr = np.asarray(img.convert("RGB"), float)
    # printed-fabric look: slightly lower contrast, gentle grain
    m = arr.mean()
    arr = (arr - m) * 1.12 + m
    # photographic irregularity: multi-scale mottling inside leaves and bark
    def fbm(cell):
        nn = rng.random((W // cell + 3, W // cell + 3))
        return np.asarray(Image.fromarray((nn * 255).astype(np.uint8)).resize((W, W), Image.BICUBIC), float) / 255.0 - 0.5
    mod = 1.0 + 0.22 * fbm(48) + 0.14 * fbm(14) + 0.08 * fbm(5)
    arr *= mod[..., None]
    lum = arr.mean(2, keepdims=True)
    arr = lum + (arr - lum) * 0.82
    arr = arr * 1.13 + 6
    arr += rng.normal(0, 3.0, arr.shape)
    Image.fromarray(arr.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.9)).save(path)


def make_globe(path, red=(232, 30, 22)):
    src = Image.open(os.path.join(FB, "logos/elements/globe_1_left_white.png")).convert("RGBA")
    a = np.asarray(src, float)[..., 3] / 255.0
    H, W = a.shape
    lines = a > 0.5
    # flood the exterior (everything reachable from the border without crossing the outer ring)
    from collections import deque
    ext = np.zeros_like(lines)
    q = deque()
    for x in range(W):
        for y in (0, H - 1):
            if not lines[y, x]:
                ext[y, x] = True; q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if not lines[y, x] and not ext[y, x]:
                ext[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and not ext[yy, xx] and not lines[yy, xx]:
                ext[yy, xx] = True; q.append((yy, xx))
    disc = ~ext
    ys, xs = np.nonzero(disc)
    cy, cx = ys.mean(), xs.mean()
    R = np.sqrt(disc.sum() / np.pi)
    rr = np.hypot(np.arange(H)[:, None] - cy, np.arange(W)[None, :] - cx)
    # keep the outer ring as ink, knock out the inner linework
    ring = rr > R * 0.905
    ink = disc & (~lines | ring)
    # anti-alias using the original alpha
    inner_lines_soft = np.where(ring, 0.0, a)
    alpha = np.where(disc, 1.0 - inner_lines_soft, 0.0)
    edge = Image.fromarray((disc * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    alpha = np.minimum(alpha, np.asarray(edge, float) / 255.0)
    out = np.zeros((H, W, 4), np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = red
    out[..., 3] = (alpha * 255).clip(0, 255).astype(np.uint8)
    pad = 40
    im = Image.fromarray(out)
    canvas = Image.new("RGBA", (W + 2 * pad, H + 2 * pad), red + (0,))
    canvas.paste(im, (pad, pad))
    canvas.save(path)


def make_from_alpha(src, path, color, pad=40):
    im = Image.open(src).convert("RGBA")
    a = np.asarray(im)[..., 3]
    H, W = a.shape
    out = np.zeros((H + 2 * pad, W + 2 * pad, 4), np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = color
    out[pad:pad + H, pad:pad + W, 3] = a
    Image.fromarray(out).save(path)


def main(force=False):
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ("camo.png", lambda p: make_camo(p)),
        ("globe_red.png", lambda p: make_globe(p)),
        ("shock_white.png", lambda p: make_from_alpha(os.path.join(FB, "logos/elements/shock_p-09_1_white.png"), p, (246, 244, 238))),
        ("shock_black.png", lambda p: make_from_alpha(os.path.join(FB, "logos/elements/shock_p-09_1_white.png"), p, (18, 18, 18))),
        ("wlzr_red.png", lambda p: make_from_alpha(os.path.join(FB, "mockup_extracts/wlzr_tv_logo_red.png"), p, (226, 24, 20))),
    ]
    for name, fn in jobs:
        p = os.path.join(OUT, name)
        if force or not os.path.exists(p):
            fn(p)
            print("wrote", p)


if __name__ == "__main__":
    main(force="--force" in sys.argv)
