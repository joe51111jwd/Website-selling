"""WLZR.TV hard-goods product renders (Blender 5.3 bpy, Cycles CPU).

Run:  /tmp/claude-0/bpyenv/bin/python hardgoods.py <item> <res> <samples> <out.png>
items: hat, vinyl, cassette

Studio look shared with the apparel set: floating product on a transparent
film, soft key + rims, studio HDRI reflections, slightly-above-front long lens.
Embroidery maps come from embroidery_maps.py (see README).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector

import common as C

FB = "/home/user/Website-selling/wlzr/_feedback"
HG = "/tmp/claude-0/blender-cache/hg"


# ----------------------------------------------------------------------------- hat geometry
A_, B_, H_ = 0.093, 0.102, 0.080
NEXP = 2.05
C_BEND = 1.7
C_BRIM = 2.2
SHEEN = float(os.environ.get("SHEEN", "0.55"))


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def wrap(th):
    return (th + np.pi) % (2 * np.pi) - np.pi


def crown_base(th, ph):
    rho = np.cos(ph) ** (2 / NEXP)
    t = np.sin(ph) ** (2 / NEXP)
    rho = rho * (1 - 0.05 * t)
    x = A_ * rho * np.sin(th)
    y = -B_ * rho * np.cos(th) + 0.018 * t ** 1.5
    xb = A_ * np.sin(th)
    wf = smooth(2.6, 1.6, np.abs(wrap(th)))
    z = H_ * t - C_BEND * xb ** 2 * wf * (1 - t) ** 2
    return np.stack([x, y, z], -1), rho, t


RNG = np.random.default_rng(11)
WR = [(RNG.integers(1, 5), RNG.uniform(1.5, 4.5), RNG.uniform(0, 6.28), RNG.uniform(0.4, 1.0)) for _ in range(7)]


DENTS = [(-0.75, 0.62, 0.22, 0.16, -0.0022), (0.85, 0.40, 0.18, 0.14, -0.0016), (-0.45, 0.88, 0.25, 0.10, -0.0018),
         (0.55, 0.86, 0.2, 0.1, 0.0010), (-1.05, 0.30, 0.2, 0.15, 0.0012), (1.3, 0.7, 0.25, 0.2, -0.0012)]
WR2 = [(RNG.integers(6, 14) * RNG.choice([-1, 1]), RNG.uniform(3, 7), RNG.uniform(0, 6.28), RNG.uniform(0.3, 1.0)) for _ in range(9)]


def crown_disp(th, ph, rho, t):
    seg = np.pi / 3
    k = th / seg
    dk = (k - np.round(k)) * seg
    r = rho * 0.097
    sd = dk * r
    thw = wrap(th)
    puff = 0.0021 * (1 - np.exp(-(sd / 0.008) ** 2)) * np.sin(np.pi * np.clip(t / 0.985, 0, 1)) ** 0.6
    # front embroidery area: puff backing bridges the centre seam
    under = np.exp(-(thw / 0.40) ** 8) * smooth(0.08, 0.15, ph) * smooth(0.95, 0.87, ph)
    groove = -0.0007 * np.exp(-(sd / 0.0011) ** 2) * (1 - 0.85 * under)
    welt = 0.00035 * np.exp(-((np.abs(sd) - 0.0029) / 0.0015) ** 2) * (1 - 0.85 * under)
    collapse = -0.0095 * np.exp(-((thw - 0.12) / 0.7) ** 2) * np.exp(-((t - 0.72) / 0.22) ** 2)
    dents = np.zeros_like(th)
    for th0, t0, sth, st0, amp in DENTS:
        dents += amp * np.exp(-((thw - th0) / sth) ** 2 - ((t - t0) / st0) ** 2)
    # a soft diagonal fold across the right front panel
    fold = -0.0012 * np.exp(-(((thw - 0.62) * 0.097 - (t - 0.55) * 0.05) / 0.0035) ** 2) * np.exp(-((t - 0.55) / 0.25) ** 2)
    wr = np.zeros_like(th)
    for fq, ft, ph0, amp in WR:
        wr += amp * np.sin(fq * th + ft * np.pi * t + ph0)
    wr *= 0.00030 * np.sin(np.pi * np.clip(t, 0, 1)) ** 0.5
    w2 = np.zeros_like(th)
    for fq, ft, ph0, amp in WR2:
        w2 += amp * np.sin(fq * th + ft * np.pi * t + ph0)
    frontmask = np.exp(-(thw / 1.2) ** 2) * np.sin(np.pi * np.clip(t, 0, 1)) ** 0.8
    wr += 0.00050 * w2 * frontmask
    # soft creases near the brim junction at the front (unstructured)
    crease = -0.0006 * np.exp(-(thw / 0.9) ** 2) * np.exp(-(t / 0.12) ** 2) * (0.5 + 0.5 * np.sin(9 * thw + 1.0))
    return puff + groove + welt + collapse + wr + crease + (dents + fold) * (1 - 0.8 * under), sd


def crown_pos(th, ph):
    P, rho, t = crown_base(th, ph)
    e = 1e-4
    Pu, _, _ = crown_base(th + e, ph)
    Pv, _, _ = crown_base(th, ph + e)
    du, dv = Pu - P, Pv - P
    N = np.cross(du, dv)
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
    D, sd = crown_disp(th, ph, rho, t)
    return P + N * D[..., None], N, rho, t, sd


def build_crown(nth=720, nph=200, phmax=0.985):
    th = np.linspace(0, 2 * np.pi, nth, endpoint=False)
    ph = np.linspace(0, phmax * np.pi / 2, nph)
    TH, PH = np.meshgrid(th, ph, indexing="ij")
    P, N, rho, t, sd = crown_pos(TH, PH)
    seglen = np.linalg.norm(np.diff(P, axis=1), axis=-1)
    along = np.concatenate([np.zeros((nth, 1)), np.cumsum(seglen, axis=1)], 1)
    circ = TH * 0.097
    uv = np.stack([TH / (2 * np.pi), PH / (np.pi / 2)], -1)
    ob = C.mesh_from_grid("Crown", P, wrap_u=True, uv=uv,
                          attrs={"seamd": np.abs(sd), "along": along, "circ": circ, "tt": t})
    return ob


def build_brim(ns=420, nv=64, depth=0.071, thmax=math.radians(87)):
    th = np.linspace(thmax, -thmax, ns)
    P0, _, _ = crown_base(th, np.zeros_like(th))  # undisplaced: no seam dents in the brim
    nh = np.stack([np.sin(th) / A_, -np.cos(th) / B_, np.zeros_like(th)], -1)
    nh /= np.linalg.norm(nh, axis=-1, keepdims=True)
    I = P0 - nh * 0.0012
    dep = depth * np.clip(np.cos(th * (math.pi / 2) / thmax), 0, 1) ** 0.6 + 0.0012
    O = I + nh * dep[:, None]
    v = np.linspace(0, 1, nv)
    P = I[:, None, :] + (O - I)[:, None, :] * v[None, :, None]
    dinner = dep[:, None] * v[None, :]
    edist = dep[:, None] - dinner
    # curvature + slight forward droop
    asym = 1 + 0.16 * np.tanh(P[..., 0] / 0.05)
    wav = 0.0007 * np.sin(th * 5.0 + 0.7)[:, None] * (dinner / depth) ** 2
    P[..., 2] = (-C_BEND * P[..., 0] ** 2 - C_BRIM * asym * (P[..., 0] ** 2) * (dinner / depth)
                 - 0.14 * dinner + 0.004 * P[..., 0] * (dinner / depth) + wav)
    seg = np.linalg.norm(np.diff(O, axis=0), axis=-1)
    earc = np.concatenate([[0], np.cumsum(seg)])
    earc = np.repeat(earc[:, None], nv, 1)
    uv = np.stack(np.meshgrid(np.linspace(0, 1, ns), v, indexing="ij"), -1)
    ob = C.mesh_from_grid("Brim", P, uv=uv, attrs={"edist": edist, "dinner": dinner, "earc": earc})
    vg = ob.vertex_groups.new(name="rim")
    wts = 0.72 + 0.28 * smooth(0.0035, 0.0008, edist.reshape(-1))
    for i, w in enumerate(wts):
        vg.add([i], float(w), "REPLACE")
    so = ob.modifiers.new("solid", "SOLIDIFY")
    so.thickness = 0.0034
    so.offset = -1.0
    so.use_even_offset = True
    so.vertex_group = "rim"
    so.thickness_vertex_group = 0.72
    sub = ob.modifiers.new("sub", "SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    return ob


def build_patch(size_m=0.066, center_s=0.047, n=520, puff=0.0021):
    """Embroidery patch wrapped on the front panels using arc-length mapping."""
    from PIL import Image

    h = np.asarray(Image.open(f"{HG}/emb_height.png"), dtype=np.float32) / 65535.0
    hs = h.shape[0]
    # horizontal: arc length around the ring at the globe's centre height
    phc = 0.35
    ths = np.linspace(-0.8, 0.8, 4001)
    Pr, _, _, _, _ = crown_pos(ths, np.full_like(ths, phc))
    arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Pr, axis=0), axis=-1))])
    arc -= np.interp(0.0, ths, arc)
    u = np.linspace(-size_m / 2, size_m / 2, n)
    thcol = np.interp(u, arc, ths)
    # vertical: per column meridian arc length
    phs = np.linspace(0, 0.97 * np.pi / 2, 3001)
    TH, PH = np.meshgrid(thcol, phs, indexing="ij")
    Pm, _, _, _, _ = crown_pos(TH, PH)
    am = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(Pm, axis=1), axis=-1), 1)], 1)
    vv = np.linspace(center_s - size_m / 2, center_s + size_m / 2, n)
    PHg = np.stack([np.interp(vv, am[i], phs) for i in range(n)])
    THg = np.repeat(thcol[:, None], n, 1)
    P, N, _, _, _ = crown_pos(THg, PHg)
    # height from texture: grid (i -> image x, j -> image row from bottom)
    xi = np.clip((np.arange(n) / (n - 1) * (hs - 1)).astype(int), 0, hs - 1)
    yi = np.clip(((1 - np.arange(n) / (n - 1)) * (hs - 1)).astype(int), 0, hs - 1)
    H = h[np.ix_(yi, xi)].T  # (n_i, n_j)
    P = P + N * (H * puff - 0.00035)[..., None]
    uv = np.stack(np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n), indexing="ij"), -1)
    ob = C.mesh_from_grid("Embroidery", P, uv=uv)
    # drop faces fully outside the logo
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(ob.data)
    Hv = H.reshape(-1)
    kill = [f for f in bm.faces if max(Hv[v.index] for v in f.verts) < 0.002]
    bmesh.ops.delete(bm, geom=kill, context="FACES")
    bm.to_mesh(ob.data)
    bm.free()
    return ob


# ----------------------------------------------------------------------------- materials
def fabric_mat(name, base=(0.030, 0.030, 0.032), with_attrs=True, seam_rows=True):
    m = bpy.data.materials.new(name)
    nb = C.NB(m)
    tc = nb.n("ShaderNodeTexCoord")
    obj = tc.outputs["Object"]
    # twill
    tw = nb.n("ShaderNodeTexWave", wave_type="BANDS", bands_direction="DIAGONAL", wave_profile="SIN")
    tw.inputs["Scale"].default_value = 700
    tw.inputs["Distortion"].default_value = 2.0
    tw.inputs["Detail"].default_value = 1.0
    nb.link(obj, tw.inputs["Vector"])
    fib = nb.n("ShaderNodeTexNoise")
    fib.inputs["Scale"].default_value = 900
    fib.inputs["Detail"].default_value = 4
    nb.link(obj, fib.inputs["Vector"])
    mott = nb.n("ShaderNodeTexNoise")
    mott.inputs["Scale"].default_value = 18
    mott.inputs["Detail"].default_value = 6
    mott.inputs["Roughness"].default_value = 0.6
    nb.link(obj, mott.inputs["Vector"])
    mott2 = nb.n("ShaderNodeTexNoise")
    mott2.inputs["Scale"].default_value = 5
    mott2.inputs["Detail"].default_value = 3
    nb.link(obj, mott2.inputs["Vector"])
    mot = nb.math("MULTIPLY", nb.maprange(mott.outputs["Fac"], 0.3, 0.7, 0.84, 1.16),
                  nb.maprange(mott2.outputs["Fac"], 0.35, 0.65, 0.85, 1.2))
    height = nb.math("ADD", nb.math("MULTIPLY", tw.outputs["Fac"], 0.6), nb.math("MULTIPLY", fib.outputs["Fac"], 0.4))
    col_scale = mot
    fade_amt = None
    thread = None
    rough_extra = None
    if with_attrs:
        seamd = nb.attr("seamd")
        along = nb.attr("along")
        circ = nb.attr("circ")
        tt = nb.attr("tt")
        # washed abrasion: lighter along seams
        wear = nb.math("SUBTRACT", 1.0, nb.smoothstep(0.0008, 0.0045, seamd))
        wear = nb.math("MAXIMUM", wear, nb.math("SUBTRACT", 1.0, nb.smoothstep(0.0, 0.006, along)))
        col_scale = nb.math("MULTIPLY", mot, nb.math("ADD", 1.0, nb.math("MULTIPLY", wear, 0.6)))
        fade_amt = wear
        if seam_rows:
            rowd = nb.math("ABSOLUTE", nb.math("SUBTRACT", seamd, 0.0029))
            line = nb.math("SUBTRACT", 1.0, nb.smoothstep(0.00018, 0.00042, rowd))
            f = nb.math("FRACT", nb.math("DIVIDE", along, 0.0031))
            dash = nb.math("MULTIPLY", nb.smoothstep(0.04, 0.22, f), nb.math("SUBTRACT", 1.0, nb.smoothstep(0.78, 0.96, f)))
            lim = nb.math("SUBTRACT", 1.0, nb.smoothstep(0.90, 0.93, tt))
            s1 = nb.math("MULTIPLY", nb.math("MULTIPLY", line, dash), lim)
            # sweatband row around the base
            rowb = nb.math("ABSOLUTE", nb.math("SUBTRACT", along, 0.0105))
            lineb = nb.math("SUBTRACT", 1.0, nb.smoothstep(0.00018, 0.00042, rowb))
            fb = nb.math("FRACT", nb.math("DIVIDE", circ, 0.0031))
            dashb = nb.math("MULTIPLY", nb.smoothstep(0.04, 0.22, fb), nb.math("SUBTRACT", 1.0, nb.smoothstep(0.78, 0.96, fb)))
            s2 = nb.math("MULTIPLY", lineb, dashb)
            thread = nb.math("MAXIMUM", s1, s2)
    elif seam_rows:
        # brim: rows parallel to the outer edge
        ed = nb.attr("edist")
        di = nb.attr("dinner")
        ea = nb.attr("earc")
        q = nb.math("DIVIDE", nb.math("SUBTRACT", ed, 0.0042), 0.0062)
        fr = nb.math("SUBTRACT", nb.math("FRACT", nb.math("ADD", q, 0.5)), 0.5)
        rowd = nb.math("ABSOLUTE", nb.math("MULTIPLY", fr, 0.0062))
        line = nb.math("SUBTRACT", 1.0, nb.smoothstep(0.00018, 0.00042, rowd))
        inrange = nb.math("MULTIPLY", nb.math("LESS_THAN", q, 7.5), nb.math("GREATER_THAN", q, -0.5))
        inside = nb.smoothstep(0.003, 0.0045, di)
        f = nb.math("FRACT", nb.math("DIVIDE", ea, 0.0031))
        dash = nb.math("MULTIPLY", nb.smoothstep(0.04, 0.22, f), nb.math("SUBTRACT", 1.0, nb.smoothstep(0.78, 0.96, f)))
        thread = nb.math("MULTIPLY", nb.math("MULTIPLY", line, dash), nb.math("MULTIPLY", inrange, inside))
        # edge wear on the brim rim
        wear = nb.math("SUBTRACT", 1.0, nb.smoothstep(0.0, 0.0045, ed))
        col_scale = nb.math("MULTIPLY", mot, nb.math("ADD", 1.0, nb.math("MULTIPLY", wear, 0.9)))
        fade_amt = wear
    rgb = nb.n("ShaderNodeRGB")
    rgb.outputs[0].default_value = (*base, 1)
    col = nb.vmath("SCALE", rgb.outputs[0], scale=col_scale)
    if fade_amt is not None:  # washed fade drifts slightly warm
        warm = nb.vmath("MULTIPLY", col, (1.06, 1.0, 0.92))
        col = nb.mix(fade_amt, col, warm)
    rough = 0.86
    if thread is not None:
        thcol = nb.vmath("SCALE", rgb.outputs[0], scale=0.6)
        col = nb.mix(thread, col, thcol)
        rough = nb.mixf(thread, 0.86, 0.55)
        height = nb.math("ADD", height, nb.math("MULTIPLY", thread, 1.5))
    bump = nb.n("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.85
    bump.inputs["Distance"].default_value = 0.00035
    nb.link(height, bump.inputs["Height"])
    p = nb.principled(**{"Base Color": col, "Roughness": rough, "Specular IOR Level": 0.35,
                         "Sheen Weight": SHEEN, "Sheen Roughness": 0.38, "Sheen Tint": (0.75, 0.75, 0.78, 1)})
    nb.link(bump.outputs["Normal"], p.inputs["Normal"])
    nb.output(p.outputs["BSDF"])
    return m


def embroidery_mat(color=(0.78, 0.77, 0.73)):
    m = bpy.data.materials.new("Embroidery")
    nb = C.NB(m)
    uvn = nb.n("ShaderNodeUVMap")
    uvn.uv_map = "UVMap"
    uv = uvn.outputs["UV"]
    mask = nb.image(f"{HG}/emb_mask.png", "Non-Color", uv, extension="CLIP")
    nrm = nb.image(f"{HG}/emb_normal.png", "Non-Color", uv, extension="CLIP")
    thr = nb.image(f"{HG}/emb_thread.png", "Non-Color", uv, extension="CLIP")
    dr = nb.image(f"{HG}/emb_dir.png", "Non-Color", uv, extension="CLIP")
    hgt = nb.image(f"{HG}/emb_height.png", "Non-Color", uv, extension="CLIP")
    nm = nb.n("ShaderNodeNormalMap", space="TANGENT", uv_map="UVMap")
    nm.inputs["Strength"].default_value = 1.0
    nb.link(nrm.outputs["Color"], nm.inputs["Color"])
    tv = thr.outputs["Color"]
    tvf = nb.math("ADD", nb.math("MULTIPLY", tv, 1.0), 0.0)
    shade = nb.maprange(tvf, 0.2, 0.8, 0.80, 1.06)
    ao = nb.maprange(hgt.outputs["Color"], 0.0, 0.55, 0.55, 1.0)
    rgb = nb.n("ShaderNodeRGB")
    rgb.outputs[0].default_value = (*color, 1)
    col = nb.vmath("SCALE", rgb.outputs[0], scale=nb.math("MULTIPLY", shade, ao))
    rough = nb.maprange(tvf, 0.2, 0.8, 0.46, 0.30)
    # tangent: rotate UV tangent by stitch direction
    tg = nb.n("ShaderNodeTangent", direction_type="UV_MAP", uv_map="UVMap")
    geo = nb.n("ShaderNodeNewGeometry")
    T = tg.outputs["Tangent"]
    Bt = nb.vmath("CROSS_PRODUCT", geo.outputs["Normal"], T)
    sep = nb.n("ShaderNodeSeparateColor")
    nb.link(dr.outputs["Color"], sep.inputs["Color"])
    cx = nb.math("SUBTRACT", nb.math("MULTIPLY", sep.outputs[0], 2.0), 1.0)
    cy = nb.math("SUBTRACT", nb.math("MULTIPLY", sep.outputs[1], 2.0), 1.0)
    tw = nb.vmath("ADD", nb.vmath("SCALE", T, scale=cx), nb.vmath("SCALE", Bt, scale=cy))
    tw = nb.vmath("NORMALIZE", tw)
    p = nb.principled(**{"Base Color": col, "Roughness": rough, "Anisotropic": 0.8,
                         "Sheen Weight": 0.7, "Sheen Roughness": 0.3, "Specular IOR Level": 0.55,
                         "Alpha": mask.outputs["Color"]})
    nb.link(nm.outputs["Normal"], p.inputs["Normal"])
    nb.link(tw, p.inputs["Tangent"])
    nb.output(p.outputs["BSDF"])
    return m


def eyelet_mat(base=(0.036, 0.036, 0.038)):
    m = bpy.data.materials.new("Eyelet")
    nb = C.NB(m)
    tc = nb.n("ShaderNodeTexCoord")
    wav = nb.n("ShaderNodeTexWave", wave_type="RINGS", rings_direction="Z")
    wav.inputs["Scale"].default_value = 1.0
    # radial satin: stripes around the ring (angle based)
    sep = nb.n("ShaderNodeSeparateXYZ")
    nb.link(tc.outputs["Object"], sep.inputs["Vector"])
    ang = nb.math("ARCTAN2", sep.outputs["Y"], sep.outputs["X"])
    st = nb.math("SINE", nb.math("MULTIPLY", ang, 34.0))
    bump = nb.n("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.6
    nb.link(st, bump.inputs["Height"])
    tg = nb.n("ShaderNodeTangent", direction_type="RADIAL", axis="Z")
    p = nb.principled(**{"Base Color": (*base, 1), "Roughness": 0.45, "Anisotropic": 0.6,
                         "Anisotropic Rotation": 0.25, "Sheen Weight": 0.4, "Specular IOR Level": 0.5})
    nb.link(tg.outputs["Tangent"], p.inputs["Tangent"])
    nb.link(bump.outputs["Normal"], p.inputs["Normal"])
    nb.output(p.outputs["BSDF"])
    return m


def flat_mat(name, color, rough=0.9):
    m = bpy.data.materials.new(name)
    nb = C.NB(m)
    p = nb.principled(**{"Base Color": (*color, 1), "Roughness": rough})
    nb.output(p.outputs["BSDF"])
    return m


# ----------------------------------------------------------------------------- vinyl
GREEN = (51, 233, 0)


def tint_logo(path, color, width):
    from PIL import Image

    im = Image.open(path).convert("RGBA")
    bb = im.getchannel("A").getbbox()
    im = im.crop(bb)
    h = int(im.height * width / im.width)
    im = im.resize((width, h), Image.LANCZOS)
    solid = Image.new("RGBA", im.size, (*color, 255))
    solid.putalpha(im.getchannel("A"))
    return solid


def scaled_logo(path, width):
    from PIL import Image

    im = Image.open(path).convert("RGBA")
    im = im.crop(im.getchannel("A").getbbox())
    return im.resize((width, int(im.height * width / im.width)), Image.LANCZOS)


def make_vinyl_art():
    from PIL import Image, ImageDraw

    E = f"{FB}/logos/elements"
    S = 2048
    art = Image.new("RGBA", (S, S), (*GREEN, 255))
    sh = scaled_logo(f"{E}/shock_p-04_1_white.png", int(S * 0.84))
    art.alpha_composite(sh, ((S - sh.width) // 2, int(S * 0.5 - sh.height / 2)))
    art.convert("RGB").save(f"{HG}/sleeve_art.png")
    # label (square texture, circle used)
    L = 1024
    lab = Image.new("RGBA", (L, L), (*GREEN, 255))
    d = ImageDraw.Draw(lab)
    d.ellipse((14, 14, L - 14, L - 14), outline=(12, 12, 12, 255), width=10)
    sh2 = scaled_logo(f"{E}/shock_p-04_1_black.png", int(L * 0.46))
    lab.alpha_composite(sh2, ((L - sh2.width) // 2, int(L * 0.43 - sh2.height)))
    ml2 = tint_logo(f"{E}/majorlazer_wordmark_italic_black.png", (12, 12, 12), int(L * 0.50))
    lab.alpha_composite(ml2, ((L - ml2.width) // 2, int(L * 0.62)))
    lab.convert("RGB").save(f"{HG}/label_art.png")


def paper_mat(name, img, rough=0.55):
    m = bpy.data.materials.new(name)
    nb = C.NB(m)
    uvn = nb.n("ShaderNodeUVMap")
    tex = nb.image(img, "sRGB", uvn.outputs["UV"], extension="EXTEND")
    tc = nb.n("ShaderNodeTexCoord")
    fib = nb.n("ShaderNodeTexNoise")
    fib.inputs["Scale"].default_value = 2500
    fib.inputs["Detail"].default_value = 6
    nb.link(tc.outputs["Object"], fib.inputs["Vector"])
    mot = nb.n("ShaderNodeTexNoise")
    mot.inputs["Scale"].default_value = 40
    mot.inputs["Detail"].default_value = 5
    nb.link(tc.outputs["Object"], mot.inputs["Vector"])
    col = nb.vmath("SCALE", tex.outputs["Color"], scale=nb.maprange(mot.outputs["Fac"], 0.3, 0.7, 0.93, 1.03))
    bump = nb.n("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    nb.link(fib.outputs["Fac"], bump.inputs["Height"])
    p = nb.principled(**{"Base Color": col, "Roughness": nb.maprange(fib.outputs["Fac"], 0.3, 0.7, rough - 0.08, rough + 0.08),
                         "Specular IOR Level": 0.45})
    nb.link(bump.outputs["Normal"], p.inputs["Normal"])
    nb.output(p.outputs["BSDF"])
    return m


def vinyl_mat():
    m = bpy.data.materials.new("Vinyl")
    nb = C.NB(m)
    tc = nb.n("ShaderNodeTexCoord")
    sep = nb.n("ShaderNodeSeparateXYZ")
    nb.link(tc.outputs["Object"], sep.inputs["Vector"])
    r = nb.math("SQRT", nb.math("ADD", nb.math("MULTIPLY", sep.outputs["X"], sep.outputs["X"]),
                                nb.math("MULTIPLY", sep.outputs["Y"], sep.outputs["Y"])))
    # grooved band vs smooth gaps (lead-in, track gaps, run-out)
    groove = nb.math("MULTIPLY", nb.smoothstep(0.0598, 0.0602, r), nb.math("SUBTRACT", 1.0, nb.smoothstep(0.1458, 0.1462, r)))
    gaps = None
    for rg in (0.0745, 0.0885, 0.1012, 0.1148, 0.1295):
        g = nb.math("SUBTRACT", 1.0, nb.smoothstep(0.0003, 0.00055, nb.math("ABSOLUTE", nb.math("SUBTRACT", r, rg))))
        gaps = g if gaps is None else nb.math("MAXIMUM", gaps, g)
    groove = nb.math("MULTIPLY", groove, nb.math("SUBTRACT", 1.0, gaps))
    # fine groove relief
    rings = nb.math("SINE", nb.math("MULTIPLY", r, 2 * math.pi / 0.00035))
    rings2 = nb.math("SINE", nb.math("MULTIPLY", r, 2 * math.pi / 0.0021))
    h = nb.math("MULTIPLY", nb.math("ADD", rings, nb.math("MULTIPLY", rings2, 0.6)), groove)
    bump = nb.n("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.10
    bump.inputs["Distance"].default_value = 0.0001
    nb.link(h, bump.inputs["Height"])
    tg = nb.n("ShaderNodeTangent", direction_type="RADIAL", axis="Z")
    p = nb.principled(**{"Base Color": (0.006, 0.006, 0.007, 1), "Roughness": nb.mixf(groove, 0.06, 0.20),
                         "Anisotropic": nb.mixf(groove, 0.0, 0.92), "Specular IOR Level": 0.6})
    nb.link(tg.outputs["Tangent"], p.inputs["Tangent"])
    nb.link(bump.outputs["Normal"], p.inputs["Normal"])
    nb.output(p.outputs["BSDF"])
    return m


def label_mat():
    m = bpy.data.materials.new("Label")
    nb = C.NB(m)
    tc = nb.n("ShaderNodeTexCoord")
    mp = nb.n("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / 0.1, 1 / 0.1, 1)
    mp.inputs["Location"].default_value = (0.5, 0.5, 0)
    nb.link(tc.outputs["Object"], mp.inputs["Vector"])
    tex = nb.image(f"{HG}/label_art.png", "sRGB", mp.outputs["Vector"], extension="EXTEND")
    fib = nb.n("ShaderNodeTexNoise")
    fib.inputs["Scale"].default_value = 3000
    nb.link(tc.outputs["Object"], fib.inputs["Vector"])
    bump = nb.n("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.05
    nb.link(fib.outputs["Fac"], bump.inputs["Height"])
    p = nb.principled(**{"Base Color": tex.outputs["Color"], "Roughness": 0.5, "Specular IOR Level": 0.4})
    nb.link(bump.outputs["Normal"], p.inputs["Normal"])
    nb.output(p.outputs["BSDF"])
    return m


def card(name, size, loc, mat, bevel=0.0004):
    bpy.ops.mesh.primitive_cube_add(size=1)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    ob.location = loc
    bv = ob.modifiers.new("bevel", "BEVEL")
    bv.width = bevel
    bv.segments = 3
    ob.data.materials.append(mat)
    return ob


def build_vinyl(sc):
    make_vinyl_art()
    W = 0.314
    root = bpy.data.objects.new("Root", None)
    sc.collection.objects.link(root)
    sleeve = paper_mat("Sleeve", f"{HG}/sleeve_art.png")
    inner = paper_mat("SleeveEdge", f"{HG}/sleeve_art.png", rough=0.65)
    # front card with UVs from a grid (art on -Y face)
    P = np.zeros((2, 2, 3))
    xs = [-W / 2, W / 2]
    zs = [-W / 2, W / 2]
    for i in range(2):
        for j in range(2):
            P[i, j] = (xs[i], -0.0019, zs[j])
    uv = np.array([[[0, 0], [0, 1]], [[1, 0], [1, 1]]], dtype=float)
    front = C.mesh_from_grid("SleeveFront", P, uv=uv)
    front.data.polygons[0].use_smooth = False
    fs = front.modifiers.new("solid", "SOLIDIFY")
    fs.thickness = 0.0007
    fs.offset = 1
    fb = front.modifiers.new("bevel", "BEVEL")
    fb.width = 0.0003
    fb.segments = 2
    front.data.materials.append(sleeve)
    back = card("SleeveBack", (W, 0.0007, W), (0, 0.0019, 0), inner)
    gap = 0.0038 - 0.0007
    left = card("SleeveL", (0.0007, 0.0038 + 0.0007, W), (-W / 2 + 0.00035, 0, 0), inner, 0.00025)
    top = card("SleeveT", (W, 0.0038 + 0.0007, 0.0007), (0, 0, W / 2 - 0.00035), inner, 0.00025)
    bot = card("SleeveB", (W, 0.0038 + 0.0007, 0.0007), (0, 0, -W / 2 + 0.00035), inner, 0.00025)
    # inner shadow plane so the opening reads dark
    dark = flat_mat("Inside", (0.01, 0.012, 0.01), 1.0)
    ins = card("Inside", (W - 0.004, 0.0001, W - 0.004), (0, 0.0012, 0), dark, 0.0)
    # record (axis -> -Y)
    bpy.ops.mesh.primitive_cylinder_add(vertices=256, radius=0.1505, depth=0.0013)
    rec = bpy.context.active_object
    rec.name = "Record"
    bv = rec.modifiers.new("bevel", "BEVEL")
    bv.width = 0.0005
    bv.segments = 4
    bv.limit_method = "ANGLE"
    bpy.ops.object.shade_smooth()
    rec.data.materials.append(vinyl_mat())
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.0505, depth=0.00136)
    lab = bpy.context.active_object
    lab.name = "Label"
    lab.data.materials.append(label_mat())
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.0036, depth=0.004)
    hole = bpy.context.active_object
    for o in (rec, lab):
        bo = o.modifiers.new("hole", "BOOLEAN")
        bo.object = hole
        bo.operation = "DIFFERENCE"
    hole.hide_render = True
    hole.hide_viewport = True
    rx = 0.165
    for o in (rec, lab, hole):
        o.rotation_mode = "ZXY"  # spin about the disc axis first, then stand it up
        o.rotation_euler = (math.radians(90), 0, math.radians(float(os.environ.get("SPIN", "-12"))))
        o.location = (rx, 0, 0.0)
    for o in (front, back, left, top, bot, ins, rec, lab, hole):
        o.parent = root
    root.rotation_euler = (0, 0, math.radians(-22))
    cam = studio(sc, yaw_deg=0, el_deg=12, target=(0.08, 0, 0))
    bpy.context.view_layer.update()
    C.frame_objects(cam, [front, rec], fill=0.84)
    # gloss card near the camera so the record shows its anisotropic groove sheen
    rc = rec.matrix_world.translation.copy()
    n = (rec.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
    d = (rc - cam.location).normalized()
    r = d - 2 * d.dot(n) * n
    gl = C.area_light("Gloss", rc + r * 1.9 + Vector((0, 0, 0.25)), rc, 0.22,
                      float(os.environ.get("GLOSS", "9")), size_y=1.4)
    return [front, rec], cam


# ----------------------------------------------------------------------------- cassette
def make_cassette_label():
    from PIL import Image, ImageDraw

    # label covers x in [-0.043, 0.043], z in [-0.0145, 0.0265] (m); 40 px per mm
    k = 40
    Wm, Hm = 86, 41
    W, H = int(Wm * k), int(Hm * k)
    lab = Image.new("RGBA", (W, H), (240, 236, 226, 255))
    d = ImageDraw.Draw(lab)

    def px(xm, zm):  # cassette mm (x right, z up, origin centre) -> label px
        return (xm + 43) * k, (26.5 - zm) * k

    # red band + thin black rules
    d.rectangle((0, px(0, -6)[1], W, px(0, -12.5)[1]), fill=(228, 20, 26, 255))
    d.rectangle((0, px(0, -13.4)[1], W, px(0, -14.0)[1]), fill=(20, 20, 20, 255))
    logo = tint_logo(f"{FB}/mockup_extracts/wlzr_tv_logo_red.png", (228, 20, 26), int(32 * k))
    lab.alpha_composite(logo, (int(px(-16, 0)[0]), int(px(0, 25.4)[1])))
    # window (rounded rect) + hub holes -> transparent
    mask = Image.new("L", (W, H), 255)
    md = ImageDraw.Draw(mask)
    x0, y0 = px(-31, 11.5)
    x1, y1 = px(31, -2.5)
    md.rounded_rectangle((x0, y0, x1, y1), radius=int(3 * k), fill=0)
    lab.putalpha(mask)
    lab.save(f"{HG}/cassette_label.png")


def clear_mat(name, tint=(0.62, 0.62, 0.64), rough=0.03):
    m = bpy.data.materials.new(name)
    nb = C.NB(m)
    p = nb.principled(**{"Base Color": (*tint, 1), "Roughness": rough, "IOR": 1.49, "Transmission Weight": 1.0,
                         "Specular IOR Level": 0.5})
    nb.output(p.outputs["BSDF"])
    return m


def cassette_label_mat():
    m = bpy.data.materials.new("CLabel")
    nb = C.NB(m)
    uvn = nb.n("ShaderNodeUVMap")
    tex = nb.image(f"{HG}/cassette_label.png", "sRGB", uvn.outputs["UV"], extension="CLIP")
    tc = nb.n("ShaderNodeTexCoord")
    fib = nb.n("ShaderNodeTexNoise")
    fib.inputs["Scale"].default_value = 4000
    nb.link(tc.outputs["Object"], fib.inputs["Vector"])
    bump = nb.n("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.05
    nb.link(fib.outputs["Fac"], bump.inputs["Height"])
    p = nb.principled(**{"Base Color": tex.outputs["Color"], "Roughness": 0.45, "Specular IOR Level": 0.45,
                         "Alpha": tex.outputs["Alpha"]})
    nb.link(bump.outputs["Normal"], p.inputs["Normal"])
    nb.output(p.outputs["BSDF"])
    return m


def build_cassette(sc):
    make_cassette_label()
    sc.cycles.film_transparent_glass = True
    sc.cycles.film_transparent_roughness = 0.1
    sc.cycles.transmission_bounces = 12
    sc.cycles.max_bounces = 16
    root = bpy.data.objects.new("Root", None)
    sc.collection.objects.link(root)
    objs = []
    shell_m = clear_mat("Smoke", (0.86, 0.87, 0.88), 0.06)
    W, H, T = 0.1004, 0.0638, 0.0120
    # hollow one-piece shell (rounded box, 1.1 mm walls)
    bpy.ops.mesh.primitive_cube_add(size=1)
    hb = bpy.context.active_object
    hb.name = "Shell"
    hb.scale = (W, T, H)
    bpy.ops.object.transform_apply(scale=True)
    bv = hb.modifiers.new("bevel", "BEVEL")
    bv.width = 0.0018
    bv.segments = 5
    so = hb.modifiers.new("solid", "SOLIDIFY")
    so.thickness = 0.0011
    so.offset = -1
    bpy.ops.object.shade_smooth()
    hb.data.materials.append(shell_m)
    objs.append(hb)
    # trapezoid head-area plate on the front
    tz0, tz1 = -H / 2, -H / 2 + 0.0105
    verts = [(-0.033, 0, tz0), (0.033, 0, tz0), (0.028, 0, tz1), (-0.028, 0, tz1)]
    me = bpy.data.meshes.new("Trap")
    me.from_pydata(verts, [], [(0, 1, 2, 3)])
    tr = bpy.data.objects.new("Trap", me)
    sc.collection.objects.link(tr)
    tr.location = (0, -T / 2 - 0.0001, 0)
    so = tr.modifiers.new("solid", "SOLIDIFY")
    so.thickness = 0.0012
    bvt = tr.modifiers.new("bevel", "BEVEL")
    bvt.width = 0.0004
    bvt.segments = 2
    tr.data.materials.append(shell_m)
    objs.append(tr)
    # label on front face
    lw, lz0, lz1 = 0.086, -0.0145, 0.0265
    P = np.array([[[-lw / 2, -T / 2 - 0.00006, lz0], [-lw / 2, -T / 2 - 0.00006, lz1]],
                  [[lw / 2, -T / 2 - 0.00006, lz0], [lw / 2, -T / 2 - 0.00006, lz1]]])
    uv = np.array([[[0, 0], [0, 1]], [[1, 0], [1, 1]]], dtype=float)
    lab = C.mesh_from_grid("Label", P, uv=uv)
    lab.data.materials.append(cassette_label_mat())
    objs.append(lab)
    # reels: tape packs + white hubs
    tape = bpy.data.materials.new("Tape")
    nbt = C.NB(tape)
    tgt = nbt.n("ShaderNodeTangent", direction_type="RADIAL", axis="Z")
    pt = nbt.principled(**{"Base Color": (0.022, 0.013, 0.008, 1), "Roughness": 0.5, "Anisotropic": 0.5,
                           "Specular IOR Level": 0.5})
    nbt.link(tgt.outputs["Tangent"], pt.inputs["Tangent"])
    nbt.output(pt.outputs["BSDF"])
    hubm = bpy.data.materials.new("Hub")
    nbh = C.NB(hubm)
    tch = nbh.n("ShaderNodeTexCoord")
    sph = nbh.n("ShaderNodeSeparateXYZ")
    nbh.link(tch.outputs["Object"], sph.inputs["Vector"])
    rr = nbh.math("SQRT", nbh.math("ADD", nbh.math("MULTIPLY", sph.outputs["X"], sph.outputs["X"]),
                                    nbh.math("MULTIPLY", sph.outputs["Y"], sph.outputs["Y"])))
    ang = nbh.math("ARCTAN2", sph.outputs["Y"], sph.outputs["X"])
    seg = nbh.math("ABSOLUTE", nbh.math("SUBTRACT", nbh.math("FRACT", nbh.math("DIVIDE", ang, math.pi / 3)), 0.5))
    tooth = nbh.math("MULTIPLY", nbh.math("GREATER_THAN", seg, 0.38), nbh.math("GREATER_THAN", rr, 0.0044))
    solid = nbh.math("MAXIMUM", nbh.math("GREATER_THAN", rr, 0.0068), tooth)
    ring = nbh.math("SUBTRACT", 1.0, nbh.smoothstep(0.0094, 0.0102, rr))
    hcol = nbh.mix(nbh.math("MULTIPLY", solid, 1.0), (0.008, 0.008, 0.009, 1), (0.82, 0.82, 0.8, 1))
    nbh.output(nbh.principled(**{"Base Color": hcol, "Roughness": nbh.mixf(solid, 0.9, 0.35)}).outputs["BSDF"])
    hz = 0.0045
    for x, rpack in ((-0.02125, 0.0235), (0.02125, 0.0150)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=rpack, depth=0.0038, location=(x, 0, hz),
                                            rotation=(math.radians(90), 0, 0))
        pk = bpy.context.active_object
        pk.data.materials.append(tape)
        bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.0102, depth=0.0042, location=(x, 0, hz),
                                            rotation=(math.radians(90), 0, 0))
        hub = bpy.context.active_object
        hub.data.materials.append(hubm)
        objs += [pk, hub]
    # tape path along the bottom
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -H / 2 + 0.0062))
    tp = bpy.context.active_object
    tp.scale = (0.071, 0.0038, 0.00012)
    tp.location.z = -H / 2 + 0.0058 - 0.0021
    tp.data.materials.append(tape)
    objs.append(tp)
    # internals visible through the smoke shell along the bottom: guide rollers, tape run, felt pad
    whitep = bpy.data.materials.new("WhitePlastic")
    nbw = C.NB(whitep)
    nbw.output(nbw.principled(**{"Base Color": (0.85, 0.85, 0.82, 1), "Roughness": 0.3}).outputs["BSDF"])
    for x in (-0.0355, 0.0355):
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.0021, depth=0.0045, location=(x, 0, -H / 2 + 0.0058),
                                            rotation=(math.radians(90), 0, 0))
        ro = bpy.context.active_object
        ro.data.materials.append(whitep)
        objs.append(ro)
    for x0, z0, x1, z1 in ((-0.0355 - 0.0021, -H / 2 + 0.0058, -0.040, 0.0045 - 0.0235 * 0.6),
                           (0.0355 + 0.0021, -H / 2 + 0.0058, 0.034, 0.0045 - 0.0150 * 0.7)):
        L = math.hypot(x1 - x0, z1 - z0)
        bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, 0, (z0 + z1) / 2))
        tr2 = bpy.context.active_object
        tr2.scale = (0.00012, 0.0038, L)
        tr2.rotation_euler = (0, -math.atan2(x1 - x0, z1 - z0), 0)
        tr2.data.materials.append(tape)
        objs.append(tr2)
    felt = bpy.data.materials.new("Felt")
    nbf = C.NB(felt)
    nbf.output(nbf.principled(**{"Base Color": (0.55, 0.45, 0.32, 1), "Roughness": 0.95}).outputs["BSDF"])
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.0005, -H / 2 + 0.0046))
    fe = bpy.context.active_object
    fe.scale = (0.008, 0.0025, 0.0022)
    fe.data.materials.append(felt)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.0018, -H / 2 + 0.0062))
    sh = bpy.context.active_object
    sh.scale = (0.012, 0.0004, 0.0035)
    objs += [fe, sh]
    # screws
    steel = bpy.data.materials.new("Steel")
    nbs = C.NB(steel)
    nbs.output(nbs.principled(**{"Base Color": (0.7, 0.7, 0.7, 1), "Metallic": 1.0, "Roughness": 0.28}).outputs["BSDF"])
    sh.data.materials.append(steel)
    for (x, z) in ((-0.046, 0.0285), (0.046, 0.0285), (-0.046, -0.0285), (0.046, -0.0285), (0, -0.0255)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.0021, depth=0.0006, location=(x, -T / 2 - 0.0002, z),
                                            rotation=(math.radians(90), 0, 0))
        sw = bpy.context.active_object
        bv = sw.modifiers.new("bevel", "BEVEL")
        bv.width = 0.0003
        bv.segments = 3
        bpy.ops.object.shade_smooth()
        sw.data.materials.append(steel)
        objs.append(sw)
    for o in objs:
        if o.parent is None:
            o.parent = root
    root.rotation_euler = (math.radians(-8), 0, math.radians(-24))
    cam = studio(sc, yaw_deg=0, el_deg=16, target=(0, 0, 0))
    bpy.context.view_layer.update()
    C.frame_objects(cam, objs[:2], fill=0.80)
    return objs, cam


# ----------------------------------------------------------------------------- hat scene
def build_hat():
    crown = build_crown()
    so = crown.modifiers.new("solid", "SOLIDIFY")
    so.thickness = 0.0016
    so.offset = -1
    crown.data.materials.append(fabric_mat("Twill", with_attrs=True))
    brim = build_brim()
    brim.data.materials.append(fabric_mat("TwillBrim", with_attrs=False))
    patch = build_patch()
    patch.data.materials.append(embroidery_mat())
    # button
    Ptop, Ntop, _, _, _ = crown_pos(np.array([0.0]), np.array([0.985 * np.pi / 2]))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.0088)
    btn = bpy.context.active_object
    btn.name = "Button"
    btn.scale = (1, 1, 0.42)
    btn.location = Vector(Ptop[0]) + Vector((0, 0, 0.0006))
    bpy.ops.object.shade_smooth()
    btn.data.materials.append(fabric_mat("TwillBtn", with_attrs=False, seam_rows=False))
    # eyelets: centre of each panel
    em = eyelet_mat()
    hole = flat_mat("Hole", (0.004, 0.004, 0.004), 1.0)
    objs = [crown, brim, patch, btn]
    for k in range(6):
        th = math.pi / 6 + k * math.pi / 3
        ph = 0.66 * math.pi / 2 if k in (0, 5) else 0.6 * math.pi / 2
        P, N, _, _, _ = crown_pos(np.array([th]), np.array([ph]))
        P, N = Vector(P[0]), Vector(N[0])
        bpy.ops.mesh.primitive_torus_add(major_segments=48, minor_segments=12, major_radius=0.00205, minor_radius=0.00075)
        ey = bpy.context.active_object
        ey.location = P + N * 0.0002
        ey.rotation_euler = N.to_track_quat("Z", "Y").to_euler()
        bpy.ops.object.shade_smooth()
        ey.data.materials.append(em)
        bpy.ops.mesh.primitive_circle_add(vertices=24, radius=0.0014, fill_type="NGON")
        ho = bpy.context.active_object
        ho.location = P + N * 0.00025
        ho.rotation_euler = ey.rotation_euler
        ho.data.materials.append(hole)
        objs += [ey]
    return objs


def studio(sc, yaw_deg, el_deg, target, dist=1.8, lens=85, key_power=30.0, rim_power=45.0, hdri=0.12):
    C.world_hdri(sc, strength=hdri, rot_z=math.radians(200))
    sc.view_settings.exposure = float(os.environ.get("EXPO", "-1.35"))
    t = Vector(target)

    def sph(yaw, el, r):
        yaw, el = math.radians(yaw), math.radians(el)
        return t + Vector((math.sin(yaw) * math.cos(el), -math.cos(yaw) * math.cos(el), math.sin(el))) * r

    cam = C.camera("Cam", sph(yaw_deg, el_deg, dist), t, lens)
    C.area_light("Key", sph(yaw_deg - 55, 42, 1.3), t, 1.1, key_power, color=(1.0, 0.98, 0.95))
    C.area_light("Fill", sph(yaw_deg + 70, 15, 1.5), t, 1.4, key_power * 0.25, color=(0.95, 0.97, 1.0))
    C.area_light("Top", sph(0, 85, 1.0), t, 0.9, key_power * 0.45)
    C.area_light("RimL", sph(yaw_deg - 140, 28, 1.0), t, 0.25, rim_power, size_y=1.2, shape="RECTANGLE")
    C.area_light("RimR", sph(yaw_deg + 140, 28, 1.0), t, 0.25, rim_power, size_y=1.2, shape="RECTANGLE")
    return cam


def render(item, res, samples, out):
    sc = C.reset()
    C.set_render(sc, (res, res), samples)
    sc.cycles.max_bounces = 8
    sc.cycles.transparent_max_bounces = 8
    if item == "hat":
        objs = build_hat()
        cam = studio(sc, yaw_deg=-26, el_deg=14, target=(0, -0.02, 0.035))
        C.frame_objects(cam, objs[:2], fill=0.80)
    elif item == "vinyl":
        objs, cam = build_vinyl(sc)
    elif item == "cassette":
        objs, cam = build_cassette(sc)
    if item in ("vinyl", "cassette"):
        # colour-faithful tone mapping for printed brand colours (acid green, WLZR red)
        sc.view_settings.view_transform = "Khronos PBR Neutral"
        sc.view_settings.look = "None"
        sc.view_settings.exposure = float(os.environ.get("EXPO2", "-0.9"))
    if os.environ.get("BORDER"):
        x0, x1, y0, y1 = map(float, os.environ["BORDER"].split(","))
        sc.render.use_border = True
        sc.render.use_crop_to_border = True
        sc.render.border_min_x, sc.render.border_max_x = x0, x1
        sc.render.border_min_y, sc.render.border_max_y = y0, y1
    sc.render.filepath = out
    import time

    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"RENDER {item} {res}px {samples}spp {time.time() - t0:.1f}s -> {out}")
    if len(sys.argv) > 5 and sys.argv[5] == "blend":
        bpy.ops.wm.save_as_mainfile(filepath=out.replace(".png", ".blend"))


if __name__ == "__main__":
    item, res, samples, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    render(item, res, samples, out)
