"""Ghost-mannequin apparel product shots for WLZR.TV merch (Blender / Cycles CPU).

Technique: each garment is drawn as a 2D front-view pattern (outline with labelled seam / open
edges), triangulated with a constrained Delaunay mesh (refined towards the seams), then inflated
into a worn shape by solving a Poisson equation on the mesh (FEM cotangent Laplacian, h=0 on seams,
free on hem / cuff / neck openings) and mapping sqrt(h) to depth. Front and back panels share the
seam vertices, the openings stay open, the front neckline is cut out (so the inside back neck shows,
as in real ghost-mannequin photos). Drape folds, armhole/hem/cuff construction, rib knit, stitches and
screen-print ink are layered on top (geometry + shader). Lighting is a soft three-softbox studio.

Usage (bpy 5.3 venv):
  /tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/apparel_art.py            # prints + camo (cached)
  /tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/apparel.py <slug> [--preview] [--samples N]
slugs: camo-globe-longsleeve, shock-tee-black, wlzr-tee-white, shock-hoodie
Writes wlzr/public/merch/<slug>.webp (1600, alpha) and <slug>-sm.webp (480).
"""
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils.geometry import delaunay_2d_cdt

HERE = os.path.dirname(os.path.abspath(__file__))
WLZR = os.path.abspath(os.path.join(HERE, "..", ".."))
OUTDIR = os.path.join(WLZR, "public", "merch")
CACHE = "/tmp/claude-0/blender-cache"
ART = os.path.join(CACHE, "apparel")
TMP = os.path.join(CACHE, "apparel", "renders")
DARK = ("shock-tee-black", "shock-hoodie")


# ----------------------------------------------------------------------------- 2D helpers
def catmull(pts, n=12):
    """Catmull-Rom through pts (open), returns dense polyline including endpoints."""
    P = np.asarray(pts, float)
    if len(P) == 2:
        t = np.linspace(0, 1, n + 1)[:, None]
        return P[0] * (1 - t) + P[1] * t
    ext = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(P[-1])
    return np.array(out)


def resample(poly, step):
    poly = np.asarray(poly, float)
    seg = np.linalg.norm(np.diff(poly, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    n = max(2, int(math.ceil(s[-1] / step)) + 1)
    ss = np.linspace(0, s[-1], n)
    return np.stack([np.interp(ss, s, poly[:, 0]), np.interp(ss, s, poly[:, 1])], 1)


def seg_dist(P, A, B):
    """distance from points P (N,2) to segments A->B (M,2); returns (dist (N,), seg index, t)"""
    best = np.full(len(P), 1e9)
    bi = np.zeros(len(P), int)
    bt = np.zeros(len(P))
    AB = B - A
    L2 = np.maximum((AB ** 2).sum(1), 1e-12)
    CH = 256
    for i0 in range(0, len(A), CH):
        a = A[i0:i0 + CH]; ab = AB[i0:i0 + CH]; l2 = L2[i0:i0 + CH]
        ap = P[:, None, :] - a[None]
        t = np.clip((ap * ab[None]).sum(2) / l2[None], 0, 1)
        d = np.linalg.norm(ap - t[..., None] * ab[None], axis=2)
        j = d.argmin(1)
        dj = d[np.arange(len(P)), j]
        m = dj < best
        best[m] = dj[m]; bi[m] = j[m] + i0; bt[m] = t[np.arange(len(P)), j][m]
    return best, bi, bt


def poly_dist_param(P, poly):
    """distance to an open polyline + arc-length parameter of the closest point"""
    poly = np.asarray(poly, float)
    A, B = poly[:-1], poly[1:]
    d, i, t = seg_dist(P, A, B)
    seg = np.linalg.norm(B - A, axis=1)
    s0 = np.concatenate([[0], np.cumsum(seg)])
    return d, s0[i] + t * seg[i]


def signed_side(P, a, b):
    """>0 on the left of line a->b"""
    return (b[0] - a[0]) * (P[:, 1] - a[1]) - (b[1] - a[1]) * (P[:, 0] - a[0])


def point_in_poly(P, poly):
    x, y = P[:, 0], P[:, 1]
    inside = np.zeros(len(P), bool)
    px, py = poly[:, 0], poly[:, 1]
    j = len(poly) - 1
    for i in range(len(poly)):
        cond = ((py[i] > y) != (py[j] > y)) & (x < (px[j] - px[i]) * (y - py[i]) / (py[j] - py[i] + 1e-12) + px[i])
        inside ^= cond
        j = i
    return inside


# ----------------------------------------------------------------------------- garment specs
def spec_for(slug):
    """Right-half key points in metres (x right, z up). Garment centred at origin."""
    if slug == "camo-globe-longsleeve":
        return dict(kind="long", hps=0.375, neck_hw=0.088, back_neck=0.352, front_neck=0.272,
                    S=(0.238, 0.330), cap=[(0.296, 0.314), (0.341, 0.280), (0.368, 0.218)],
                    sleeve_out=[(0.390, 0.09), (0.414, -0.12), (0.428, -0.300)],
                    cuff_out=(0.428, -0.300), cuff_end_out=(0.426, -0.375), cuff_end_in=(0.366, -0.381), cuff_in=(0.362, -0.305),
                    sleeve_in=[(0.328, -0.12), (0.298, 0.02)],
                    A=(0.262, 0.118), side=[(0.262, 0.118), (0.258, -0.10), (0.266, -0.385)],
                    hem=[(0.266, -0.385), (0.13, -0.388), (0.0, -0.389)],
                    depthB=0.175, layer=((0.392, 0.155), (0.282, 0.075)))
    if slug in ("shock-tee-black", "wlzr-tee-white"):
        return dict(kind="tee", hps=0.372, neck_hw=0.086, back_neck=0.350, front_neck=0.275,
                    S=(0.240, 0.326), cap=[(0.305, 0.303), (0.357, 0.254)],
                    sleeve_out=[(0.398, 0.196), (0.430, 0.140)],
                    open_out=(0.430, 0.140), open_in=(0.334, 0.003),
                    sleeve_in=[(0.296, 0.055)],
                    A=(0.266, 0.098), side=[(0.266, 0.098), (0.262, -0.12), (0.270, -0.372)],
                    hem=[(0.270, -0.372), (0.13, -0.375), (0.0, -0.376)],
                    depthB=0.175)
    if slug == "shock-hoodie":
        return dict(kind="long", hoodie=True, hps=0.372, neck_hw=0.205, back_neck=0.448, front_neck=0.215,
                    mound=[(0.0, 0.448), (0.075, 0.438), (0.135, 0.410), (0.180, 0.372), (0.205, 0.350)],
                    neck_loop=[(0.0, 0.212), (0.045, 0.245), (0.080, 0.300), (0.093, 0.352), (0.075, 0.392), (0.0, 0.404)],
                    S=(0.262, 0.318), cap=[(0.318, 0.298), (0.362, 0.258), (0.392, 0.192)],
                    sleeve_out=[(0.410, 0.07), (0.432, -0.13), (0.446, -0.300)],
                    cuff_out=(0.446, -0.300), cuff_end_out=(0.442, -0.378), cuff_end_in=(0.372, -0.384), cuff_in=(0.368, -0.305),
                    sleeve_in=[(0.342, -0.12), (0.316, 0.01)],
                    A=(0.287, 0.105), side=[(0.287, 0.105), (0.284, -0.12), (0.286, -0.318), (0.272, -0.352), (0.270, -0.400)],
                    hem=[(0.270, -0.400), (0.13, -0.403), (0.0, -0.404)],
                    depthB=0.19, waistband=0.062, band_w=0.026, mesh_h=0.0040,
                    pocket=dict(top=-0.045, top_hw=0.120, open_bot=(0.205, -0.190), bot=-0.338))
    raise SystemExit("unknown slug " + slug)


def build_outline(sp, rng):
    """Full closed outline (counter-clockwise) with per-point labels: 0 seam, 1 open."""
    neck_hw, hps = sp["neck_hw"], sp["hps"]
    S = np.array(sp["S"]); A = np.array(sp["A"])
    # right half, from back-neck centre clockwise (going right then down)
    chains = []
    if sp.get("mound"):
        chains.append((catmull(sp["mound"], 10), 0))
        mb = sp["mound"][-1]
        chains.append((catmull([mb, ((mb[0] + S[0]) / 2, (mb[1] + S[1]) / 2 + 0.004), tuple(S)], 8), 0))
    else:
        chains.append((catmull([(0, sp["back_neck"]), (neck_hw * 0.55, sp["back_neck"] + 0.006), (neck_hw, hps)], 8), 1))
        chains.append((catmull([(neck_hw, hps), ((neck_hw + S[0]) / 2, (hps + S[1]) / 2 + 0.002), tuple(S)], 8), 0))
    if sp["kind"] == "long":
        top = [tuple(S)] + sp["cap"] + sp["sleeve_out"]
        chains.append((catmull(top, 10), 0))
        chains.append((catmull([sp["cuff_out"], sp["cuff_end_out"]], 6), 0))
        chains.append((catmull([sp["cuff_end_out"], sp["cuff_end_in"]], 10), 1))
        chains.append((catmull([sp["cuff_end_in"], sp["cuff_in"]], 6), 0))
        chains.append((catmull([sp["cuff_in"]] + sp["sleeve_in"] + [tuple(A)], 10), 0))
    else:
        top = [tuple(S)] + sp["cap"] + sp["sleeve_out"]
        chains.append((catmull(top, 10), 0))
        chains.append((catmull([sp["open_out"], sp["open_in"]], 10), 1))
        chains.append((catmull([sp["open_in"]] + sp["sleeve_in"] + [tuple(A)], 10), 0))
    chains.append((catmull(sp["side"], 12), 0))
    chains.append((catmull(sp["hem"], 12), 1))
    pts, lab = [], []
    for c, l in chains:
        c = resample(c, 0.004)
        if pts:
            c = c[1:]
        pts.extend(c.tolist()); lab.extend([l] * len(c))
    right = np.array(pts); rlab = np.array(lab)
    # corner points between chains: mark seam (shared) when either neighbour is seam
    # left half = mirror, reversed, without duplicated centre points
    left = right[::-1].copy(); left[:, 0] *= -1
    llab = rlab[::-1]
    # walk: back-neck centre -> right side ... -> hem centre -> left side ... -> back-neck centre
    full = np.vstack([right, left[1:-1]])
    flab = np.concatenate([rlab, llab[1:-1]])
    # gentle organic irregularity of the silhouette (+-2.5 mm along the normal), seam edges only
    n = len(full)
    tang = np.roll(full, -1, 0) - np.roll(full, 1, 0)
    nrm = np.stack([tang[:, 1], -tang[:, 0]], 1)
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
    s = np.linspace(0, 2 * np.pi, n, endpoint=False)
    wob = sum(rng.uniform(0.4, 1.0) * np.sin(k * s + rng.uniform(0, 6.28)) for k in (7, 13, 23, 37)) * 0.0011
    slv = np.clip((np.abs(full[:, 0]) - 0.29) / 0.04, 0, 1)
    wob2 = np.sin(full[:, 1] * 2 * np.pi / 0.13 + rng.uniform(0, 6.28) + np.sign(full[:, 0])) * 0.0009 * slv
    full = full + nrm * ((wob + wob2) * (flab == 0))[:, None]
    # outline goes clockwise (right side downwards first) -> make CCW for the CDT
    area = 0.5 * np.sum(full[:, 0] * np.roll(full[:, 1], -1) - np.roll(full[:, 0], -1) * full[:, 1])
    if area < 0:
        full = full[::-1].copy(); flab = flab[::-1].copy()
    return full, flab


def front_neckline(sp):
    if sp.get("neck_loop"):
        right = catmull(sp["neck_loop"], 12)
        left = right[::-1].copy(); left[:, 0] *= -1
        loop = np.vstack([right, left[1:]])
        return resample(loop, 0.004)  # closed: last point == first point
    nh, hps, fn = sp["neck_hw"], sp["hps"], sp["front_neck"]
    right = catmull([(nh, hps), (nh * 0.93, hps - 0.045), (nh * 0.62, fn + 0.012), (0, fn)], 12)
    left = right[::-1].copy(); left[:, 0] *= -1
    return resample(np.vstack([right, left[1:]]), 0.004)


# ----------------------------------------------------------------------------- mesh + inflation
def triangulate(outline, flab, neck, h=0.0055):
    seam_pts = outline[flab == 0]
    # refinement rows along seams (quadratic spacing -> even spacing in sqrt(h))
    tang = np.roll(outline, -1, 0) - np.roll(outline, 1, 0)
    nrm = np.stack([-tang[:, 1], tang[:, 0]], 1)  # CCW outline -> inward normal
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
    extra = []
    D, K = 0.022, 7
    sub = outline[::1]
    for k in range(1, K + 1):
        dk = D * (k / K) ** 2
        rows = sub + nrm * dk
        step = max(1, int(round(min(h, max(0.0015, dk * 1.2)) / 0.004)))
        extra.append(rows[::step])
    extra = np.vstack(extra)
    bb0, bb1 = outline.min(0), outline.max(0)
    gx = np.arange(bb0[0], bb1[0], h)
    gy = np.arange(bb0[1], bb1[1], h * 0.866)
    G = np.array([(x + (h / 2 if j % 2 else 0), y) for j, y in enumerate(gy) for x in gx])
    cand = np.vstack([extra, G])
    is_grid = np.concatenate([np.zeros(len(extra), bool), np.ones(len(G), bool)])
    inside = point_in_poly(cand, outline)
    cand = cand[inside]; is_grid = is_grid[inside]
    A, B = outline, np.roll(outline, -1, 0)
    d, _, _ = seg_dist(cand, A, B)
    keep = np.where(is_grid, d > D + h * 0.45, d > 0.0004)
    cand = cand[keep]
    # neckline polyline as constraint edges
    nk_d, _, _ = seg_dist(cand, neck[:-1], neck[1:])
    cand = cand[nk_d > 0.0018]
    verts = np.vstack([outline, neck[1:-1], cand])
    nO = len(outline)
    face = list(range(nO))
    nk_idx = [None] * len(neck)
    edges = []
    # neck endpoints coincide with outline points (neck side points)
    i0 = int(np.argmin(np.linalg.norm(outline - neck[0], axis=1)))
    i1 = int(np.argmin(np.linalg.norm(outline - neck[-1], axis=1)))
    chain = [i0] + list(range(nO, nO + len(neck) - 2)) + [i1]
    if np.linalg.norm(neck[0] - neck[-1]) < 1e-6:  # closed loop inside the panel
        verts = np.vstack([outline, neck[:-1], cand])
        m = len(neck) - 1
        chain = list(range(nO, nO + m)) + [nO]
    for a, b in zip(chain[:-1], chain[1:]):
        edges.append((a, b))
    res = delaunay_2d_cdt([tuple(v) for v in verts], edges, [face], 1, 1e-7)
    V = np.array([tuple(v) for v in res[0]])
    F = np.array([f for f in res[2] if len(f) == 3])
    used = np.zeros(len(V), bool); used[F.ravel()] = True
    remap = -np.ones(len(V), int); remap[used] = np.arange(used.sum())
    V = V[used]; F = remap[F]
    return V, F


def cotan_laplacian(V, F):
    I, J, W = [], [], []
    area = np.zeros(len(V))
    for k in range(3):
        i, j, l = F[:, k], F[:, (k + 1) % 3], F[:, (k + 2) % 3]
        e1 = V[i] - V[l]; e2 = V[j] - V[l]
        cr = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0])
        cot = (e1 * e2).sum(1) / np.maximum(cr, 1e-14)
        I.append(i); J.append(j); W.append(0.5 * cot)
    e1 = V[F[:, 1]] - V[F[:, 0]]; e2 = V[F[:, 2]] - V[F[:, 0]]
    tri_area = 0.5 * np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0])
    for k in range(3):
        np.add.at(area, F[:, k], tri_area / 3)
    return np.concatenate(I), np.concatenate(J), np.concatenate(W), area


def solve_poisson(V, F, fixed):
    I, J, W, area = cotan_laplacian(V, F)
    n = len(V)
    diag = np.bincount(I, W, n) + np.bincount(J, W, n)
    free = ~fixed

    def Lmul(x):
        y = diag * x
        y -= np.bincount(I, W * x[J], n)
        y -= np.bincount(J, W * x[I], n)
        return y

    b = 2.0 * area
    x = np.zeros(n)
    b = np.where(free, b, 0)
    r = b - Lmul(x); r[~free] = 0
    p = r.copy(); rs = r @ r
    for it in range(6000):
        Ap = Lmul(p); Ap[~free] = 0
        a = rs / (p @ Ap)
        x += a * p; r -= a * Ap
        rn = r @ r
        if rn < 1e-20 * (b @ b) + 1e-30:
            break
        p = r + (rn / rs) * p; rs = rn
    return np.maximum(x, 0)


# ----------------------------------------------------------------------------- folds
def fold_field(P, folds):
    out = np.zeros(len(P))
    for f in folds:
        path = catmull(f["pts"], 10)
        d, s = poly_dist_param(P, path)
        L = np.linalg.norm(np.diff(path, axis=0), axis=1).sum()
        t = np.clip(s / L, 0, 1)
        a0, a1 = f.get("taper", (0.15, 0.6))
        u0 = np.clip(t / a0, 0, 1); u1 = np.clip((1 - t) / a1, 0, 1)
        win = (u0 * u0 * (3 - 2 * u0)) * (u1 * u1 * (3 - 2 * u1))
        sig = f["w"]
        prof = np.exp(-0.5 * (d / sig) ** 2)
        if f.get("sharp"):
            prof = np.exp(-np.abs(d / sig) * 1.4)
        out += f["a"] * prof * win
    return out


def folds_for(sp, side_sign, rng):
    """side_sign: +1 right half, -1 left half (mirrored, slightly varied)."""
    F = []
    A = np.array(sp["A"]); S = np.array(sp["S"])

    def m(p):
        return (p[0] * side_sign, p[1])

    j = lambda: rng.uniform(0.8, 1.2)
    # armpit drag lines toward the chest (valleys with soft ridges between)
    F.append(dict(pts=[m(A + (-0.004, 0.006)), m(A + (-0.06, -0.035)), m(A + (-0.13, -0.10))], a=-0.0058 * j(), w=0.011, taper=(0.05, 0.9)))
    F.append(dict(pts=[m(A + (-0.006, 0.020)), m(A + (-0.07, 0.000)), m(A + (-0.15, -0.045))], a=0.0045 * j(), w=0.017, taper=(0.05, 0.9)))
    F.append(dict(pts=[m(A + (-0.002, -0.004)), m(A + (-0.03, -0.07)), m(A + (-0.07, -0.17))], a=-0.0045 * j(), w=0.012, taper=(0.05, 0.9)))
    # vertical drape from the shoulder blade area to the hem: broad ridges, crisp valleys
    for x0, x1, a, w, sh in ((0.15, 0.175, 0.0045, 0.026, False), (0.105, 0.12, -0.0030, 0.0055, True),
                             (0.205, 0.235, -0.0032, 0.0055, True), (0.045, 0.06, 0.0030, 0.03, False)):
        x0 += rng.normal(0, 0.008); x1 += rng.normal(0, 0.01)
        F.append(dict(pts=[m((x0, sp["hps"] - 0.07)), m(((x0 + x1) / 2 + rng.normal(0, 0.006), 0.0)), m((x1, -0.40))],
                      a=a * j(), w=w, sharp=sh, taper=(0.35, 0.08)))
    # lower body drape: long soft vertical waves towards the hem
    for x0, a in ((0.20, 0.0055), (0.12, -0.0045), (0.05, 0.004)):
        F.append(dict(pts=[m((x0 + rng.normal(0, 0.01), -0.05)), m((x0 + 0.01, -0.22)), m((x0 + 0.02 + rng.normal(0, 0.01), -0.38))],
                      a=a * j(), w=0.022, taper=(0.5, 0.05)))
    # collar pull lines
    if sp.get("hoodie"):
        F.append(dict(pts=[m((0.07, 0.392)), m((0.12, 0.372)), m((0.17, 0.352)), m((0.215, 0.338))], a=-0.009 * j(), w=0.009, taper=(0.1, 0.15)))
        F.append(dict(pts=[m((0.08, 0.410)), m((0.13, 0.392)), m((0.19, 0.368))], a=0.006 * j(), w=0.016, taper=(0.1, 0.2)))
        F.append(dict(pts=[m((0.0, -0.325)), m((0.12, -0.324)), m((0.27, -0.322))], a=0.0045, w=0.010, taper=(0.02, 0.05)))
        F.append(dict(pts=[m((0.06, 0.22)), m((0.10, 0.16)), m((0.16, 0.12))], a=-0.003 * j(), w=0.012, taper=(0.1, 0.8)))
    else:
        F.append(dict(pts=[m((sp["neck_hw"] * 0.9, sp["front_neck"] + 0.04)), m((sp["neck_hw"] + 0.03, 0.20)), m((0.15, 0.13))], a=-0.0022 * j(), w=0.010, taper=(0.1, 0.8)))
    if sp["kind"] == "long":
        # sleeve: a few soft diagonal elbow creases + light bunching above the rib cuff
        top = np.array(sp["cuff_out"]); bot = np.array(sp["cuff_in"])
        # bunching: two partial folds, one from each side, irregular height
        for k, (z0, frm_in) in enumerate(((0.022, True), (0.048, False))):
            z0 += rng.normal(0, 0.005)
            i = bot + (-0.02, z0 + rng.normal(0, 0.006)); o = top + (0.02, z0 + rng.uniform(0.004, 0.016))
            pts = [m(i), m((i + o) / 2 + (0, rng.normal(0, 0.004))), m(o)]
            tp = (0.06, 0.45) if frm_in else (0.45, 0.06)
            F.append(dict(pts=pts, a=-0.0034 * j(), w=0.0060, taper=tp))
            F.append(dict(pts=[(p[0], p[1] + 0.011) for p in pts], a=0.0020 * j(), w=0.010, taper=tp))
        # elbow: soft diagonal creases, outer side higher, not spanning the full width
        for zc, a, tp in ((-0.05, -0.0045, (0.30, 0.15)), (-0.11, -0.0038, (0.15, 0.35)), (0.03, -0.0025, (0.35, 0.3))):
            zc += rng.normal(0, 0.01)
            tilt = rng.uniform(0.035, 0.06)
            p0, p1, p2 = (0.28, zc - tilt), (0.365, zc - tilt * 0.1 + rng.normal(0, 0.005)), (0.46, zc + tilt)
            F.append(dict(pts=[m(p0), m(p1), m(p2)], a=a * j(), w=0.0075, taper=tp))
            F.append(dict(pts=[m((p0[0], p0[1] + 0.018)), m((p1[0], p1[1] + 0.018)), m((p2[0], p2[1] + 0.018))], a=0.0022 * j(), w=0.013, taper=tp))
        # soft under-arm fold running down the inner sleeve
        F.append(dict(pts=[m(A + (0.01, -0.01)), m((0.325, -0.05)), m((0.35, -0.18))], a=-0.0028 * j(), w=0.009, taper=(0.05, 0.6)))
    else:
        oo = np.array(sp["open_out"]); oi = np.array(sp["open_in"])
        mid = (oo + oi) / 2
        F.append(dict(pts=[m(A + (0.004, 0.01)), m((A + mid) / 2 + (0.01, 0.01)), m(mid + (0.0, 0.02))], a=-0.0045 * j(), w=0.010, taper=(0.05, 0.5)))
        F.append(dict(pts=[m(A + (0.02, 0.03)), m((A + oo) / 2), m(oo + (-0.02, -0.01))], a=0.0035 * j(), w=0.014, taper=(0.1, 0.5)))
        F.append(dict(pts=[m(S + (0.02, -0.03)), m(S + (0.09, -0.07)), m(oo + (-0.04, -0.03))], a=-0.0025 * j(), w=0.012, taper=(0.2, 0.4)))
    return F


def lowfreq(P, rng, amp, scale):
    out = np.zeros(len(P))
    for _ in range(6):
        k = rng.normal(0, 1, 2); k = k / np.linalg.norm(k) * (2 * np.pi / scale) * rng.uniform(0.7, 1.4)
        out += np.sin(P @ k + rng.uniform(0, 6.28))
    return out / np.sqrt(6) * amp


# ----------------------------------------------------------------------------- garment mesh
def build_garment(slug, seed=3):
    rng = np.random.default_rng(seed)
    sp = spec_for(slug)
    outline, flab = build_outline(sp, rng)
    neck = front_neckline(sp)
    V, F = triangulate(outline, flab, neck, h=sp.get("mesh_h", 0.0055))
    # classify boundary vertices
    A_, B_ = outline, np.roll(outline, -1, 0)
    seg_lab = np.maximum(flab, np.roll(flab, -1))  # segment open only if both ends open
    seg_lab = flab & np.roll(flab, -1)
    d_all, si, _ = seg_dist(V, A_, B_)
    onb = d_all < 1e-6
    seam_segs = seg_lab == 0
    d_seam, _, _ = seg_dist(V, A_[seam_segs], B_[seam_segs])
    fixed = onb & (d_seam < 1e-6)
    h = solve_poisson(V, F, fixed)
    r = np.sqrt(h)
    B = sp["depthB"]
    f = r / (1 + r / B)
    if sp["kind"] == "long":
        u = np.clip((np.abs(V[:, 0]) - 0.27) / 0.07, 0, 1)
        f = f * (1 - 0.26 * u * u * (3 - 2 * u))
    # folds (front) + subtle low-frequency undulation; fade to zero at seams
    P = V
    fr = np.zeros(len(P))
    for sgn in (1, -1):
        half = (P[:, 0] * sgn) > -0.02
        fr += fold_field(P, folds_for(sp, sgn, rng)) * np.clip((P[:, 0] * sgn + 0.02) / 0.04, 0, 1)
    fr += lowfreq(P, rng, 0.0026, 0.20)
    fb = lowfreq(P, rng, 0.0015, 0.22)
    fade = np.clip(d_seam / 0.035, 0, 1) ** 1.5
    fn_z = sp["front_neck"] if not sp.get("hoodie") else 0.20
    fr += -0.009 * np.exp(-0.5 * ((P[:, 0] / 0.085) ** 2 + ((P[:, 1] - (fn_z - 0.06)) / 0.05) ** 2))
    fr += -0.004 * np.exp(-0.5 * ((P[:, 0] / 0.16) ** 2 + ((P[:, 1] - (fn_z - 0.13)) / 0.07) ** 2))
    ff = f + fr * fade
    if sp.get("hoodie"):
        dloop, _ = poly_dist_param(V, neck)
        ff = ff + 0.0055 * np.exp(-((dloop - 0.010) / 0.012) ** 2)
    pocket = None
    if sp.get("pocket"):
        pk = sp["pocket"]
        tr = np.array((pk["top_hw"], pk["top"])); ob = np.array(pk["open_bot"])
        ro = catmull([tr, (tr[0] + 0.05, (tr[1] + ob[1]) / 2 + 0.018), ob], 10)
        lo = ro[::-1].copy(); lo[:, 0] *= -1
        poly = np.vstack([ro, [(ob[0], pk["bot"]), (-ob[0], pk["bot"])], lo])
        inside = point_in_poly(V, poly)
        dpb, spb = poly_dist_param(V, np.vstack([poly, poly[:1]]))
        dro, _ = poly_dist_param(V, ro); dlo, _ = poly_dist_param(V, lo)
        dop = np.minimum(dro, dlo)
        sd = np.where(inside, dpb, -dpb)
        lift = np.clip(sd / 0.007, 0, 1) ** 0.7 * 0.0032 + np.exp(-(dop / 0.004) ** 2) * inside * 0.0012
        ff = ff + lift
        pocket = (sd, dop, spb)
    fbk = f + fb * fade
    # front cut-out: faces above the front neckline (inside neck hole)
    if sp.get("neck_loop"):
        neck_poly = neck[:-1]
    else:
        neck_poly = np.vstack([neck, [[-sp["neck_hw"] * 1.2, sp["hps"] + 0.05], [sp["neck_hw"] * 1.2, sp["hps"] + 0.05]]])
    cen = V[F].mean(1)
    in_neck = point_in_poly(cen, neck_poly)
    # vertices
    n = len(V)
    back_index = np.arange(n) + n
    back_index[fixed] = np.arange(n)[fixed]
    Vf = np.stack([V[:, 0], -ff, V[:, 1]], 1)
    Vb = np.stack([V[:, 0], fbk, V[:, 1]], 1)
    verts = np.vstack([Vf, Vb])
    Ff = F[~in_neck]
    Fb = back_index[F][:, ::-1]
    # triangles whose three corners all sit on seams would become a front/back face pair on the
    # same vertices (a zero-volume pocket that breaks OpenSubdiv); drop both copies
    allfix = fixed[F].all(1)
    Fb = Fb[~allfix]
    Ff = Ff[~allfix[~in_neck]]
    faces = np.vstack([Ff, Fb])
    used = np.zeros(len(verts), bool); used[faces.ravel()] = True
    remap = -np.ones(len(verts), int); remap[used] = np.arange(used.sum())
    verts = verts[used]; faces = remap[faces]
    P2 = np.vstack([V, V])[used]
    side = np.concatenate([np.zeros(n), np.ones(n)])[used]

    # ---- per-vertex attributes (pattern space)
    attrs = {}
    attrs["pat"] = np.stack([P2[:, 0], P2[:, 1], side], 1)
    # neck rib: front = distance below the front neckline, back = distance below the back neck edge
    back_neck = outline[(flab == 1) & (outline[:, 1] > sp["hps"] - 0.05)]
    back_neck = back_neck[np.argsort(back_neck[:, 0])]
    dfn, sfn = poly_dist_param(P2, neck)
    if len(back_neck) > 1:
        dbn, sbn = poly_dist_param(P2, back_neck)
    else:
        dbn, sbn = np.ones(len(P2)), np.zeros(len(P2))
    attrs["neck"] = np.stack([np.where(side == 0, dfn, dbn), np.where(side == 0, sfn, sbn), np.zeros(len(P2))], 1)
    hem_pts = outline[(flab == 1) & (outline[:, 1] < -0.3) & (np.abs(outline[:, 0]) < 0.29)]
    hem_pts = hem_pts[np.argsort(hem_pts[:, 0])]
    dh, sh = poly_dist_param(P2, hem_pts)
    attrs["hem"] = np.stack([dh, sh, np.zeros(len(P2))], 1)
    # sleeve openings (both sides)
    slv = outline[(flab == 1) & (np.abs(outline[:, 0]) > sp["neck_hw"] * 2) & (outline[:, 1] > -0.395) & (outline[:, 1] < 0.3)]
    slv = slv[np.abs(slv[:, 0]) > 0.28]
    R = slv[slv[:, 0] > 0]; L = slv[slv[:, 0] < 0]
    R = R[np.argsort(R[:, 1])]; L = L[np.argsort(L[:, 1])]
    dR, sR = poly_dist_param(P2, R); dL, sL = poly_dist_param(P2, L)
    attrs["slv"] = np.stack([np.minimum(dR, dL), np.where(dR < dL, sR, sL), np.zeros(len(P2))], 1)
    # armhole seam (front): S -> A curve, both sides
    S = np.array(sp["S"]); A = np.array(sp["A"])
    arm = catmull([S, S + (0.003, -0.08), A + (-0.004, 0.05), A], 10)
    armL = arm.copy(); armL[:, 0] *= -1
    dAR, sAR = poly_dist_param(P2, arm); dAL, sAL = poly_dist_param(P2, armL)
    attrs["arm"] = np.stack([np.minimum(dAR, dAL), np.where(dAR < dAL, sAR, sAL), np.zeros(len(P2))], 1)
    # long sleeve: camo short-sleeve layer edge
    if sp.get("layer"):
        o, i = np.array(sp["layer"][0]), np.array(sp["layer"][1])
        lr = catmull([o + (0.03, 0.01), (o + i) / 2 + (0, -0.006), i + (-0.03, -0.02)], 8)
        ll = lr.copy(); ll[:, 0] *= -1
        dLR, sLR = poly_dist_param(P2, lr); dLL, sLL = poly_dist_param(P2, ll)
        # signed: positive on the torso side (towards the shoulder)
        sgnR = np.sign(signed_side(P2, lr[0], lr[-1])) * -1
        sgnL = np.sign(signed_side(P2, ll[0], ll[-1]))
        dl = np.where(P2[:, 0] > 0, dLR * sgnR, dLL * sgnL)
        attrs["layer"] = np.stack([dl, np.where(P2[:, 0] > 0, sLR, sLL), np.zeros(len(P2))], 1)
        # the short sleeve layer sits ~2.5 mm proud of the long sleeve below it
        lift = np.clip(dl / 0.004, 0, 1) * 0.0025 * np.clip((np.abs(P2[:, 0]) - 0.20) / 0.09, 0, 1)
        nrm_y = np.where(side == 0, -1.0, 1.0)
        verts[:, 1] += nrm_y * lift
    # cuff region for long sleeves (rib): distance to cuff opening < 0.075
    ds2 = np.concatenate([d_seam, d_seam])[used]
    attrs["seam"] = np.stack([ds2, np.zeros(len(ds2)), np.zeros(len(ds2))], 1)
    if pocket is not None:
        sd, dop, spb = (np.concatenate([a, a])[used] for a in pocket)
        sd = np.where(side == 0, sd, -1.0)
        attrs["pocket"] = np.stack([sd, dop, spb], 1)
    from_y = (V, ff)
    return dict(verts=verts, faces=faces, attrs=attrs, spec=sp, outline=outline, front=from_y)


def make_mesh_object(name, g):
    me = bpy.data.meshes.new(name)
    me.from_pydata(g["verts"].tolist(), [], g["faces"].tolist())
    me.update()
    for k, v in g["attrs"].items():
        a = me.attributes.new(k, "FLOAT_VECTOR", "POINT")
        a.data.foreach_set("vector", v.astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.shade_smooth() if hasattr(me, "shade_smooth") else None
    for p in me.polygons:
        p.use_smooth = True
    sol = ob.modifiers.new("solid", "SOLIDIFY")
    sol.thickness = 0.0016
    sol.offset = -1.0
    sol.use_even_offset = True
    if not g["spec"].get("hoodie"):  # OpenSubdiv refuses the hood-mound topology; hoodie uses a denser base mesh
        sub = ob.modifiers.new("subd", "SUBSURF")
        sub.levels = 1
        sub.render_levels = 1
    return ob


# ----------------------------------------------------------------------------- materials
class NB:
    def __init__(self, mat):
        self.nt = mat.node_tree
        self.nt.nodes.clear()
        self.x = 0

    def n(self, t, **kw):
        node = self.nt.nodes.new(t)
        for k, v in kw.items():
            if k.startswith("i_"):
                key = k[2:]
                try:
                    node.inputs[key].default_value = v
                except (KeyError, TypeError):
                    node.inputs[int(key)].default_value = v
            else:
                setattr(node, k, v)
        return node

    def l(self, a, b):
        self.nt.links.new(a, b)

    def math(self, op, a, b=None, c=None, clamp=False):
        m = self.n("ShaderNodeMath", operation=op, use_clamp=clamp)
        for idx, v in enumerate((a, b, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                m.inputs[idx].default_value = v
            else:
                self.l(v, m.inputs[idx])
        return m.outputs[0]

    def attr(self, name):
        a = self.n("ShaderNodeAttribute", attribute_name=name, attribute_type="GEOMETRY")
        s = self.n("ShaderNodeSeparateXYZ")
        self.l(a.outputs["Vector"], s.inputs[0])
        return s.outputs

    def mix(self, fac, a, b):
        m = self.n("ShaderNodeMix", data_type="RGBA")
        if isinstance(fac, (int, float)):
            m.inputs["Factor"].default_value = fac
        else:
            self.l(fac, m.inputs["Factor"])
        for sock, v in ((m.inputs[6], a), (m.inputs[7], b)):
            if isinstance(v, tuple):
                sock.default_value = v
            else:
                self.l(v, sock)
        return m.outputs[2]

    def band(self, d, lo, hi, soft):
        """1 inside [lo,hi] with soft edges"""
        a = self.math("SUBTRACT", d, lo)
        a = self.math("DIVIDE", a, soft)
        a = self.math("ADD", a, 0.5, clamp=True)
        b = self.math("SUBTRACT", hi, d)
        b = self.math("DIVIDE", b, soft)
        b = self.math("ADD", b, 0.5, clamp=True)
        return self.math("MULTIPLY", a, b)

    def lt(self, d, v, soft):
        a = self.math("SUBTRACT", v, d)
        a = self.math("DIVIDE", a, soft)
        return self.math("ADD", a, 0.5, clamp=True)


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)


def load_img(path, colorspace="sRGB"):
    im = bpy.data.images.load(path, check_existing=True)
    im.colorspace_settings.name = colorspace
    return im


def garment_material(slug, g):
    sp = g["spec"]
    mat = bpy.data.materials.new(slug)
    mat.use_nodes = True
    b = NB(mat)
    out = b.n("ShaderNodeOutputMaterial")
    bsdf = b.n("ShaderNodeBsdfPrincipled")
    b.l(bsdf.outputs[0], out.inputs["Surface"])
    pat = b.attr("pat")
    neck = b.attr("neck")
    hem = b.attr("hem")
    slv = b.attr("slv")
    arm = b.attr("arm")
    px, pz, side = pat[0], pat[1], pat[2]
    front = b.math("LESS_THAN", side, 0.5)

    # ---- garment colour
    if slug == "camo-globe-longsleeve":
        body = srgb("#e4e3de")
        tex = b.n("ShaderNodeTexImage", image=load_img(os.path.join(ART, "camo.png")), interpolation="Cubic")
        tex.extension = "REPEAT"
        uv = b.n("ShaderNodeCombineXYZ")
        u = b.math("MULTIPLY_ADD", px, 1.16, 0.5)
        v = b.math("MULTIPLY_ADD", pz, 1.16, 0.52)
        b.l(u, uv.inputs[0]); b.l(v, uv.inputs[1])
        b.l(uv.outputs[0], tex.inputs[0])
        lay = b.attr("layer")
        camo_m = b.math("MULTIPLY", b.math("GREATER_THAN", lay[0], 0.0), b.math("GREATER_THAN", b.math("ABSOLUTE", px), 0.24))
        # torso always camo
        torso = b.math("MAXIMUM", b.lt(b.math("ABSOLUTE", px), 0.25, 0.002),
                       b.math("MULTIPLY", b.lt(b.math("ABSOLUTE", px), 0.276, 0.002), b.math("LESS_THAN", pz, 0.10)))
        camo_m = b.math("MAXIMUM", camo_m, torso)
        # cuffs: white rib
        # reverse side of the printed fabric (seen inside the neck) is pale and faded
        geo = b.n("ShaderNodeNewGeometry")
        faded = b.mix(0.72, tex.outputs["Color"], (0.62, 0.60, 0.55, 1))
        camo_c = b.mix(geo.outputs["Backfacing"], tex.outputs["Color"], faded)
        col = b.mix(camo_m, body, camo_c)
        base_rough = 0.86
    elif slug == "shock-hoodie":
        col = srgb("#1e1e20")
        camo_m = None
        base_rough = 0.95
    elif slug == "shock-tee-black":
        col = srgb("#202022")
        camo_m = None
        base_rough = 0.84
    else:
        col = srgb("#e8e7e2")
        camo_m = None
        base_rough = 0.88

    # heather / dye variation (very low frequency) + fibre fuzz noise
    tc = b.n("ShaderNodeTexCoord")
    nz = b.n("ShaderNodeTexNoise", i_Scale=9.0, i_Detail=4.0, i_Roughness=0.55)
    b.l(tc.outputs["Object"], nz.inputs["Vector"])
    nz2 = b.n("ShaderNodeTexNoise", i_Scale=60.0, i_Detail=3.0, i_Roughness=0.6)
    b.l(tc.outputs["Object"], nz2.inputs["Vector"])
    var = b.math("MULTIPLY_ADD", nz.outputs["Fac"], 0.10, 0.95)
    var = b.math("MULTIPLY_ADD", nz2.outputs["Fac"], 0.07, b.math("SUBTRACT", var, 0.035))
    colv = b.n("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
    colv.inputs["Factor"].default_value = 1.0
    if isinstance(col, tuple):
        colv.inputs[6].default_value = col
    else:
        b.l(col, colv.inputs[6])
    gv = b.n("ShaderNodeCombineXYZ")
    for i in range(3):
        b.l(var, gv.inputs[i])
    b.l(gv.outputs[0], colv.inputs[7])
    col = colv.outputs[2]

    # ---- construction: neck rib, hem/sleeve/cuff stitches, armhole seam
    rib_w = sp.get("band_w", 0.019)
    neck_rib = b.lt(neck[0], rib_w, 0.0012)
    near_neck = b.lt(b.math("ABSOLUTE", px), sp["neck_hw"] + 0.03, 0.01)
    neck_rib = b.math("MULTIPLY", neck_rib, near_neck)
    nz_top = b.math("GREATER_THAN", pz, sp["front_neck"] - 0.04)
    neck_rib = b.math("MULTIPLY", neck_rib, nz_top)
    rib_cuff = None
    if sp["kind"] == "long":
        rib_cuff = b.lt(slv[0], 0.072, 0.0015)
    hood = bool(sp.get("hoodie"))
    neck_ribbed = b.math("MULTIPLY", neck_rib, 0.0) if hood else neck_rib
    ribs_m = neck_ribbed if rib_cuff is None else b.math("MAXIMUM", neck_ribbed, rib_cuff)
    # rib wale pattern along the edge parameter
    s_param = b.math("ADD", b.math("MULTIPLY", neck[1], neck_ribbed), b.math("MULTIPLY", slv[1], 0.0 if rib_cuff is None else rib_cuff))
    if sp.get("waistband"):
        wb = b.lt(hem[0], sp["waistband"], 0.0015)
        wb = b.math("MULTIPLY", wb, b.lt(b.math("ABSOLUTE", px), 0.30, 0.002))
        ribs_m = b.math("MAXIMUM", ribs_m, wb)
        s_param = b.math("ADD", s_param, b.math("MULTIPLY", px, wb))
    rib_wave = b.math("SINE", b.math("MULTIPLY", s_param, 2 * math.pi / 0.0024))
    rib_h = b.math("MULTIPLY", b.math("MULTIPLY", rib_wave, ribs_m), 0.00022)

    def stitch(dist, s, d0, period=0.0034):
        line = b.band(dist, d0 - 0.00045, d0 + 0.00045, 0.0004)
        dash = b.math("SINE", b.math("MULTIPLY", s, 2 * math.pi / period))
        dash = b.math("GREATER_THAN", dash, -0.35)
        return b.math("MULTIPLY", line, dash)

    if sp.get("waistband"):
        st = stitch(hem[0], hem[1], sp["waistband"] + 0.0035)
    else:
        st = stitch(hem[0], hem[1], 0.021)
        st = b.math("MAXIMUM", st, stitch(hem[0], hem[1], 0.0275))
    if sp.get("pocket"):
        pkt = b.attr("pocket")
        away_open = b.math("GREATER_THAN", pkt[1], 0.012)
        st = b.math("MAXIMUM", st, b.math("MULTIPLY", stitch(pkt[0], pkt[2], 0.0055), away_open))
        near_open = b.math("MULTIPLY", b.math("LESS_THAN", pkt[1], 0.02), b.math("GREATER_THAN", pkt[0], 0.0))
        st = b.math("MAXIMUM", st, b.math("MULTIPLY", stitch(pkt[1], pkt[2], 0.0065), near_open))
    if sp["kind"] == "tee":
        st = b.math("MAXIMUM", st, stitch(slv[0], slv[1], 0.020))
        st = b.math("MAXIMUM", st, stitch(slv[0], slv[1], 0.0265))
    else:
        st = b.math("MAXIMUM", st, stitch(slv[0], slv[1], 0.0745))
    st = b.math("MAXIMUM", st, stitch(neck[0], neck[1], rib_w + 0.0035))
    st = b.math("MAXIMUM", st, b.math("MULTIPLY", stitch(arm[0], arm[1], 0.004), front))
    if sp.get("layer"):
        lay = b.attr("layer")
        lay_abs = b.math("ABSOLUTE", lay[0])
        st = b.math("MAXIMUM", st, b.math("MULTIPLY", stitch(lay[0], lay[1], 0.018), b.math("GREATER_THAN", lay[0], 0)))
    # hem fold ridges / grooves (height)
    hem_fold = b.math("MULTIPLY", b.lt(hem[0], 0.029 if not sp.get("waistband") else 0.0, 0.002), 0.00018)
    groove = b.math("MULTIPLY", b.lt(arm[0], 0.0028, 0.003), -0.00012)
    height = b.math("ADD", rib_h, hem_fold)
    height = b.math("ADD", height, groove)
    height = b.math("ADD", height, b.math("MULTIPLY", st, -0.00010))
    if sp["kind"] == "tee":
        height = b.math("ADD", height, b.math("MULTIPLY", b.lt(slv[0], 0.028, 0.002), 0.00018))
    if sp.get("layer"):
        lay = b.attr("layer")
        height = b.math("ADD", height, b.math("MULTIPLY", b.band(lay[0], 0.0, 0.026, 0.002), 0.00015))
        edge_shadow = b.band(lay[0], -0.004, 0.0005, 0.002)
        col = b.mix(b.math("MULTIPLY", edge_shadow, 0.35), col, (0.02, 0.02, 0.02, 1))
    if sp.get("pocket"):
        pkt = b.attr("pocket")
        gap = b.math("MULTIPLY", b.lt(pkt[1], 0.0016, 0.0012), b.band(pkt[0], -0.003, 0.004, 0.002))
        col = b.mix(b.math("MULTIPLY", gap, 0.8), col, (0.002, 0.002, 0.002, 1))
    # thread colour
    if slug == "shock-hoodie":
        thread = (0.03, 0.03, 0.032, 1)
    elif slug == "shock-tee-black":
        thread = (0.03, 0.03, 0.032, 1)
    elif slug == "wlzr-tee-white":
        thread = (0.86, 0.86, 0.84, 1)
    else:
        thread = (0.80, 0.79, 0.76, 1)
    col = b.mix(b.math("MULTIPLY", st, 0.55), col, thread)

    # knit micro texture (fine noise + wale direction)
    kn = b.n("ShaderNodeTexNoise", i_Scale=900.0, i_Detail=2.0, i_Roughness=0.6)
    b.l(tc.outputs["Object"], kn.inputs["Vector"])
    wv = b.n("ShaderNodeTexWave", wave_type="BANDS", bands_direction="X", i_Scale=260.0, i_Distortion=2.0, i_Detail=1.0)
    b.l(tc.outputs["Object"], wv.inputs["Vector"])
    mp = b.n("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 1.0, 0.18)
    b.l(tc.outputs["Object"], mp.inputs["Vector"])
    slub = b.n("ShaderNodeTexNoise", i_Scale=420.0, i_Detail=2.0, i_Roughness=0.5)
    b.l(mp.outputs[0], slub.inputs["Vector"])
    fuzz = 0.00026 if slug == "shock-hoodie" else 0.00016
    knit = b.math("ADD", b.math("MULTIPLY", kn.outputs["Fac"], fuzz), b.math("MULTIPLY", wv.outputs["Fac"], 0.00004))
    knit = b.math("ADD", knit, b.math("MULTIPLY", slub.outputs["Fac"], 0.00010))
    # seam allowance crease right next to shoulder / side seams
    seam = b.attr("seam")
    knit = b.math("ADD", knit, b.math("MULTIPLY", b.band(seam[0], 0.0015, 0.0045, 0.0015), -0.00030))
    col = b.mix(b.math("MULTIPLY", b.band(seam[0], 0.0015, 0.0045, 0.0015), 0.18), col, (0.0, 0.0, 0.0, 1))
    height = b.math("ADD", height, knit)

    # ---- print
    prints = {
        "camo-globe-longsleeve": ("globe_red.png", (0.0, 0.035), 0.335),
        "shock-tee-black": ("shock_white.png", (0.0, 0.11), 0.30),
        "wlzr-tee-white": ("wlzr_red.png", (0.0, 0.135), 0.255),
        "shock-hoodie": ("shock_white.png", (0.0, 0.085), 0.285),
    }
    ink_a = None
    if slug in prints:
        fn, c, w = prints[slug]
        img = load_img(os.path.join(ART, fn))
        iw, ih = img.size
        hgt = w * ih / iw
        ptex = b.n("ShaderNodeTexImage", image=img, interpolation="Cubic", extension="CLIP")
        uv = b.n("ShaderNodeCombineXYZ")
        b.l(b.math("MULTIPLY_ADD", b.math("SUBTRACT", px, c[0]), 1.0 / w, 0.5), uv.inputs[0])
        b.l(b.math("MULTIPLY_ADD", b.math("SUBTRACT", pz, c[1]), 1.0 / hgt, 0.5), uv.inputs[1])
        b.l(uv.outputs[0], ptex.inputs[0])
        # ink coverage: slightly broken up by the knit (screen print on jersey)
        grain = b.n("ShaderNodeTexNoise", i_Scale=650.0, i_Detail=3.0)
        b.l(tc.outputs["Object"], grain.inputs["Vector"])
        crack = b.n("ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE", i_Scale=140.0, i_Randomness=1.0)
        cw = b.n("ShaderNodeTexNoise", i_Scale=300.0, i_Detail=2.0)
        b.l(tc.outputs["Object"], cw.inputs["Vector"])
        cvec = b.n("ShaderNodeVectorMath", operation="MULTIPLY_ADD")
        b.l(cw.outputs["Color"], cvec.inputs[0]); cvec.inputs[1].default_value = (0.004, 0.004, 0.004)
        b.l(tc.outputs["Object"], cvec.inputs[2])
        b.l(cvec.outputs[0], crack.inputs["Vector"])
        crack_m = b.lt(crack.outputs["Distance"], 0.022, 0.012)
        crack_m = b.math("MULTIPLY", crack_m, b.math("GREATER_THAN", cw.outputs["Fac"], 0.47))
        cov = b.math("SUBTRACT", ptex.outputs["Alpha"], b.math("MULTIPLY", grain.outputs["Fac"], 0.16))
        cov = b.math("SUBTRACT", cov, b.math("MULTIPLY", crack_m, 0.55))
        cov = b.math("MULTIPLY", b.math("ADD", cov, 0.0), front)
        ink_a = b.math("MAXIMUM", b.math("MINIMUM", b.math("MULTIPLY", cov, 1.25), 1.0), 0.0)
        ink_col = ptex.outputs["Color"]
        col = b.mix(ink_a, col, ink_col)
        ink_tex = b.n("ShaderNodeTexNoise", i_Scale=1400.0, i_Detail=2.0)
        b.l(tc.outputs["Object"], ink_tex.inputs["Vector"])
        ink_h = b.math("MULTIPLY_ADD", ink_tex.outputs["Fac"], 0.00006, 0.00020)
        height = b.math("ADD", height, b.math("MULTIPLY", ink_a, ink_h))
        # ink colour picks up a faint value variation (deposit thickness)
        col = b.mix(b.math("MULTIPLY", ink_a, b.math("MULTIPLY_ADD", grain.outputs["Fac"], 0.25, -0.08)), col, (0.0, 0.0, 0.0, 1))

    # ---- BSDF
    if slug == "shock-hoodie":
        # faint lift for the hood lining seen through the V opening (no light reaches it otherwise)
        geo2 = b.n("ShaderNodeNewGeometry")
        bsdf.inputs["Emission Color"].default_value = (0.045, 0.045, 0.048, 1)
        b.l(geo2.outputs["Backfacing"], bsdf.inputs["Emission Strength"])
    if isinstance(col, tuple):
        bsdf.inputs["Base Color"].default_value = col
    else:
        b.l(col, bsdf.inputs["Base Color"])
    rough = base_rough
    if ink_a is not None:
        r = b.math("MULTIPLY_ADD", ink_a, 0.50 - base_rough, base_rough)
        r = b.math("ADD", r, b.math("MULTIPLY", b.math("MULTIPLY", ink_a, grain.outputs["Fac"]), 0.12))
        b.l(r, bsdf.inputs["Roughness"])
        b.l(b.math("MULTIPLY_ADD", ink_a, -0.55, 0.85 if slug not in DARK else 1.0), bsdf.inputs["Sheen Weight"])
    else:
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Sheen Weight"].default_value = 0.85 if slug not in DARK else 1.0
    bsdf.inputs["Sheen Roughness"].default_value = 0.52 if slug == "shock-hoodie" else 0.38
    bsdf.inputs["Sheen Tint"].default_value = (1, 1, 1, 1) if slug not in DARK else ((0.5, 0.5, 0.52, 1) if slug == "shock-hoodie" else (0.45, 0.45, 0.48, 1))
    bsdf.inputs["Specular IOR Level"].default_value = 0.22 if slug == "shock-hoodie" else 0.32
    bump = b.n("ShaderNodeBump", i_Strength=1.0)
    bump.inputs["Distance"].default_value = 1.0
    b.l(height, bump.inputs["Height"])
    b.l(bump.outputs[0], bsdf.inputs["Normal"])
    return mat


def _tube_mesh(name, pts, side_vec, w, h, n=16, cap=True, taper=None):
    """Sweep a rounded-rectangle (w x h) cross-section along pts; side_vec gives the width axis."""
    pts = np.asarray(pts, float)
    verts, faces = [], []
    for k, p in enumerate(pts):
        t = pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]
        t /= np.linalg.norm(t) + 1e-12
        sv = side_vec - t * (side_vec @ t); sv /= np.linalg.norm(sv) + 1e-12
        nv = np.cross(t, sv)
        sc = 1.0 if taper is None else taper[k]
        for a in np.linspace(0, 2 * np.pi, n, endpoint=False):
            ca, sa = math.cos(a), math.sin(a)
            # superellipse -> flat cord with rounded edges
            x = np.sign(ca) * abs(ca) ** 0.45 * w / 2 * sc
            y = np.sign(sa) * abs(sa) ** 0.45 * h / 2 * sc
            verts.append(p + sv * x + nv * y)
    m = len(pts)
    for k in range(m - 1):
        for i in range(n):
            a, b_ = k * n + i, k * n + (i + 1) % n
            faces.append((a, b_, b_ + n, a + n))
    if cap:
        faces.append(tuple(range(n))[::-1]); faces.append(tuple(range((m - 1) * n, m * n)))
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    sub = ob.modifiers.new("subd", "SUBSURF"); sub.levels = 1; sub.render_levels = 2
    return ob


def add_drawcords(g):
    V2, ff = g["front"]

    def surf_y(x, z):
        d2 = (V2[:, 0] - x) ** 2 + (V2[:, 1] - z) ** 2
        idx = np.argsort(d2)[:6]
        wts = 1.0 / (np.sqrt(d2[idx]) + 1e-4)
        return -float((ff[idx] * wts).sum() / wts.sum())

    def principled(name, colr, rough, metal=0.0, sheen=0.0):
        mt = bpy.data.materials.new(name)
        mt.use_nodes = True
        bs = mt.node_tree.nodes["Principled BSDF"]
        bs.inputs["Base Color"].default_value = colr
        bs.inputs["Roughness"].default_value = rough
        bs.inputs["Metallic"].default_value = metal
        bs.inputs["Sheen Weight"].default_value = sheen
        return mt, mt.node_tree

    cord_m, nt = principled("cord", (0.022, 0.022, 0.024, 1), 0.85, sheen=0.9)
    # woven texture along the flat cord
    bs = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wv = nt.nodes.new("ShaderNodeTexWave"); wv.wave_type = "BANDS"; wv.bands_direction = "DIAGONAL"
    wv.inputs["Scale"].default_value = 180.0
    nt.links.new(tc.outputs["Object"], wv.inputs["Vector"])
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.25
    nt.links.new(wv.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], bs.inputs["Normal"])
    metal_m, _ = principled("aglet_metal", (0.80, 0.80, 0.79, 1), 0.28, metal=1.0)
    rng = np.random.default_rng(5)
    for sgn, z_end, sway in ((1, 0.080, 0.010), (-1, 0.098, -0.007)):
        x0, z0 = 0.050 * sgn, 0.232
        zs = np.linspace(z0, z_end, 24)
        pts = []
        for k, z in enumerate(zs):
            t = k / (len(zs) - 1)
            x = x0 + sgn * 0.010 * t + sway * math.sin(t * math.pi * 0.85) + rng.normal(0, 0.0007) * (k > 0)
            y = surf_y(x, z) - 0.0030
            pts.append(np.array((x, y, z)))
        pts = np.array(pts)
        # metal grommet where the cord leaves the hood edge
        ey = []
        for a in np.linspace(0, 2 * np.pi, 33):
            ey.append(pts[0] + np.array((math.cos(a) * 0.0058, -0.0012, math.sin(a) * 0.0058)))
        ob = _tube_mesh("eyelet", ey, np.array((0, -1.0, 0)), 0.0028, 0.0018, n=10, cap=False)
        ob.data.materials.append(metal_m)
        # flat cord (width along the garment surface), then a metal aglet
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
        cut = L[-1] - 0.028
        cord_pts = pts[L <= cut + 1e-6]
        ob = _tube_mesh("cord", cord_pts, np.array((1.0, 0, 0)), 0.0085, 0.0022)
        ob.data.materials.append(cord_m)
        ag = pts[L >= cut - 0.004]
        tp = np.linspace(1.0, 0.85, len(ag))
        ob = _tube_mesh("aglet", ag, np.array((1.0, 0, 0)), 0.0058, 0.0050, taper=tp)
        ob.data.materials.append(metal_m)


# ----------------------------------------------------------------------------- scene
def setup_scene(preview, samples, slug=""):
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.render.threads_mode = "FIXED"
    scn.render.threads = 2
    scn.cycles.samples = samples
    scn.cycles.use_adaptive_sampling = True
    scn.cycles.adaptive_threshold = 0.012
    scn.cycles.use_denoising = True
    scn.cycles.denoiser = "OPENIMAGEDENOISE"
    scn.cycles.max_bounces = 4
    scn.cycles.diffuse_bounces = 2
    scn.cycles.glossy_bounces = 1
    scn.cycles.transmission_bounces = 0
    scn.render.film_transparent = True
    res = 560 if preview else 1600
    scn.render.resolution_x = res
    scn.render.resolution_y = res
    scn.render.resolution_percentage = 100
    scn.render.image_settings.file_format = "PNG"
    scn.render.image_settings.color_mode = "RGBA"
    scn.render.image_settings.color_depth = "16"
    scn.view_settings.view_transform = "Khronos PBR Neutral"
    scn.view_settings.look = "None"
    scn.view_settings.exposure = {"shock-tee-black": 0.3, "shock-hoodie": 0.3, "wlzr-tee-white": -0.5}.get(slug, -0.45)
    # world: dim studio HDRI for soft reflections only
    w = bpy.data.worlds.new("w"); scn.world = w
    w.use_nodes = True
    nt = w.node_tree; nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    hdr = os.path.join(CACHE, "ph", "studio_small_09_2k.hdr")
    if os.path.exists(hdr):
        env.image = bpy.data.images.load(hdr, check_existing=True)
        nt.links.new(env.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 0.14
    nt.links.new(bg.outputs[0], o.inputs[0])

    def area(name, loc, size, energy, color=(1, 1, 1), sx=None):
        ld = bpy.data.lights.new(name, "AREA")
        ld.shape = "RECTANGLE"
        ld.size = size; ld.size_y = sx or size
        ld.energy = energy; ld.color = color
        ob = bpy.data.objects.new(name, ld)
        scn.collection.objects.link(ob)
        ob.location = loc
        d = -np.array(loc, float) + np.array([0, 0, 0.0])
        import mathutils
        ob.rotation_euler = mathutils.Vector(d).to_track_quat("-Z", "Y").to_euler()
        return ob

    area("key", (-3.0, -2.3, 2.3), 2.6, 520)
    area("fill", (2.6, -3.2, 0.4), 3.2, 38)
    rim = 1.6 if slug in DARK else 1.0
    area("rimL", (-2.0, 2.2, 1.8), 1.6, 260 * rim)
    area("rimR", (2.2, 2.0, 1.4), 1.6, 260 * rim)
    area("top", (0.0, -0.6, 3.4), 2.0, 55)

    cam_d = bpy.data.cameras.new("cam")
    cam_d.lens = 100
    cam_d.sensor_width = 36
    cam = bpy.data.objects.new("cam", cam_d)
    scn.collection.objects.link(cam)
    dist = 3.1
    elev = math.radians(5.5)
    target = np.array([0.0, 0.0, -0.005])
    loc = target + np.array([0, -dist * math.cos(elev), dist * math.sin(elev)])
    cam.location = loc
    import mathutils
    cam.rotation_euler = mathutils.Vector(target - loc).to_track_quat("-Z", "Y").to_euler()
    scn.camera = cam
    return scn


def export(png, slug):
    from PIL import Image
    im = Image.open(png)
    if im.mode != "RGBA":
        im = im.convert("RGBA")
    os.makedirs(OUTDIR, exist_ok=True)
    big = os.path.join(OUTDIR, slug + ".webp")
    q = 90
    while True:
        im.save(big, "WEBP", quality=q, method=6, alpha_quality=90)
        if os.path.getsize(big) < 400_000 or q <= 70:
            break
        q -= 4
    sm = im.resize((480, 480), Image.LANCZOS)
    sm.save(os.path.join(OUTDIR, slug + "-sm.webp"), "WEBP", quality=88, method=6, alpha_quality=90)
    print("exported", big, os.path.getsize(big), "q", q)


def main():
    args = [a for a in sys.argv[1:]]
    slug = args[0]
    preview = "--preview" in args
    samples = 48 if preview else 160
    if "--samples" in args:
        samples = int(args[args.index("--samples") + 1])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    t0 = time.time()
    g = build_garment(slug)
    print("mesh", g["verts"].shape, g["faces"].shape, "%.1fs" % (time.time() - t0))
    ob = make_mesh_object(slug, g)
    ob.data.materials.append(garment_material(slug, g))
    if g["spec"].get("hoodie"):
        add_drawcords(g)
    scn = setup_scene(preview, samples, slug)
    os.makedirs(TMP, exist_ok=True)
    png = os.path.join(TMP, slug + ("_prev" if preview else "") + ".png")
    scn.render.filepath = png
    t1 = time.time()
    bpy.ops.render.render(write_still=True)
    print("render %.1fs" % (time.time() - t1))
    if not preview:
        export(png, slug)
    if "--blend" in args:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(TMP, slug + ".blend"))


if __name__ == "__main__":
    main()
