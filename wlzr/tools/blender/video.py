"""WLZR.TV video loops (Blender 5.3 bpy, Cycles CPU).

Run:  /tmp/claude-0/bpyenv/bin/python video.py <slug> still <frame> <samples> <out.png> [scale%]
      /tmp/claude-0/bpyenv/bin/python video.py <slug> anim <first> <last> <samples> <outdir>
slugs: wlzr-ident, shock-visualizer

Everything that moves is a periodic function of the frame so the loops are seamless.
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
CACHE = "/tmp/claude-0/blender-cache"
TAU = 2 * math.pi

LOOP = {"wlzr-ident": 96, "shock-visualizer": 96}


def import_svg_curve(path, pick):
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    keep = pick(new)
    for o in new:
        if o not in keep:
            bpy.data.objects.remove(o, do_unlink=True)
    return keep


def bbox_xy(o):
    pts = [o.matrix_world @ p.co for sp in o.data.splines for p in sp.bezier_points]
    pts += [o.matrix_world @ p.co.xyz for sp in o.data.splines for p in sp.points]
    return min(v.x for v in pts), max(v.x for v in pts), min(v.y for v in pts), max(v.y for v in pts)


def extrude_logo(objs, width, depth, bevel, name, res_u=24, bevel_res=3, inset=True):
    """Join curve objects, extrude+bevel, convert to mesh, centre, stand up facing -Y, scale to width."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bbs = np.array([bbox_xy(o) for o in objs])
    x0, x1 = bbs[:, 0].min(), bbs[:, 1].max()
    y0, y1 = bbs[:, 2].min(), bbs[:, 3].max()
    if len(objs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    s = width / (x1 - x0)
    cu = ob.data
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = depth / 2 / s
    cu.bevel_depth = bevel / s
    cu.bevel_resolution = bevel_res
    cu.offset = -bevel / s if inset else 0.0
    cu.resolution_u = res_u
    bpy.ops.object.convert(target="MESH")
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    me = ob.data
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    mw = np.array(ob.matrix_world)
    w = co @ mw[:3, :3].T + mw[:3, 3]
    c = np.array([(x0 + x1) / 2, (y0 + y1) / 2, (w[:, 2].min() + w[:, 2].max()) / 2])
    w = (w - c) * s
    # stand up: svg x -> x, svg y -> z, extrude z -> -y
    out = np.stack([w[:, 0], -w[:, 2], w[:, 1]], -1)
    from mathutils import Matrix

    ob.matrix_world = Matrix.Identity(4)
    me.vertices.foreach_set("co", out.astype(np.float32).ravel())
    me.update()
    # drop stray fragments outside the logo's own bounds (degenerate svg paths)
    hw, hh = width / 2 * 1.02, (y1 - y0) * s / 2 * 1.02
    bad = (np.abs(out[:, 0]) > hw) | (np.abs(out[:, 2]) > hh)
    if bad.any():
        import bmesh

        bm = bmesh.new()
        bm.from_mesh(me)
        bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.where(bad)[0]], context="VERTS")
        bm.to_mesh(me)
        bm.free()
    bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
    return ob


def emission_mat(name, color, strength):
    m = bpy.data.materials.new(name)
    nb = C.NB(m)
    e = nb.n("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = strength
    nb.output(e.outputs["Emission"])
    return m, e


def beam_mat(name, color, strength):
    """Emissive beam that fades along its length (local +Z) and is invisible to shadows."""
    m = bpy.data.materials.new(name)
    nb = C.NB(m)
    tc = nb.n("ShaderNodeTexCoord")
    sep = nb.n("ShaderNodeSeparateXYZ")
    nb.link(tc.outputs["Generated"], sep.inputs["Vector"])
    fade = nb.math("POWER", nb.math("SUBTRACT", 1.0, sep.outputs["Z"]), 1.3)
    e = nb.n("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    nb.link(nb.math("MULTIPLY", fade, strength), e.inputs["Strength"])
    tr = nb.n("ShaderNodeBsdfTransparent")
    add = nb.n("ShaderNodeAddShader")
    nb.link(e.outputs[0], add.inputs[0])
    nb.link(tr.outputs[0], add.inputs[1])
    nb.output(add.outputs[0])
    return m


def halo_mat(name, color, strength):
    """Soft glow sleeve around a beam: fakes light scattering in haze (centre-weighted, length falloff)."""
    m = bpy.data.materials.new(name)
    nb = C.NB(m)
    tc = nb.n("ShaderNodeTexCoord")
    sep = nb.n("ShaderNodeSeparateXYZ")
    nb.link(tc.outputs["Generated"], sep.inputs["Vector"])
    fade = nb.math("POWER", nb.math("SUBTRACT", 1.0, sep.outputs["Z"]), 2.0)
    lw = nb.n("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.5
    core = nb.math("POWER", nb.math("SUBTRACT", 1.0, lw.outputs["Facing"]), 3.0)
    e = nb.n("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    nb.link(nb.math("MULTIPLY", nb.math("MULTIPLY", fade, core), strength), e.inputs["Strength"])
    tr = nb.n("ShaderNodeBsdfTransparent")
    add = nb.n("ShaderNodeAddShader")
    nb.link(e.outputs[0], add.inputs[0])
    nb.link(tr.outputs[0], add.inputs[1])
    nb.output(add.outputs[0])
    return m


def make_beam(name, origin, mat, radius=0.006, length=18.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=radius, depth=length)
    b = bpy.context.active_object
    b.name = name
    # pivot at the emitter end: move mesh so local z in [0, length]
    for v in b.data.vertices:
        v.co.z += length / 2
    b.location = origin
    b.data.materials.append(mat)
    b.visible_shadow = False
    b.visible_diffuse = False
    return b


def dark_world(sc, hdri_strength=0.35, rot=0.0, thresh=0.6):
    """Camera sees near-black; reflections see a dim studio HDRI."""
    w = bpy.data.worlds.new("World")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, rot)
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(C.HDRI, check_existing=True)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = hdri_strength
    lp = nt.nodes.new("ShaderNodeLightPath")
    blk = nt.nodes.new("ShaderNodeBackground")
    blk.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1)
    mix = nt.nodes.new("ShaderNodeMixShader")
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
    # keep only the bright softboxes of the studio HDRI: contrasty chrome reflections
    sub = nt.nodes.new("ShaderNodeVectorMath")
    sub.operation = "SUBTRACT"
    sub.inputs[1].default_value = (thresh, thresh, thresh)
    mx0 = nt.nodes.new("ShaderNodeVectorMath")
    mx0.operation = "MAXIMUM"
    mx0.inputs[1].default_value = (0, 0, 0)
    nt.links.new(env.outputs["Color"], sub.inputs[0])
    nt.links.new(sub.outputs[0], mx0.inputs[0])
    nt.links.new(mx0.outputs[0], bg.inputs["Color"])
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(bg.outputs[0], mix.inputs[1])
    nt.links.new(blk.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return mp


def haze_plane(loc, size, color, strength, name="Haze"):
    """Big emissive smoke plane far behind (periodic drift driven per frame)."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=(math.radians(90), 0, 0))
    p = bpy.context.active_object
    p.name = name
    p.scale = (size[0], size[1], 1)
    m = bpy.data.materials.new(name)
    nb = C.NB(m)
    tc = nb.n("ShaderNodeTexCoord")
    mp = nb.n("ShaderNodeMapping")
    nb.link(tc.outputs["Object"], mp.inputs["Vector"])
    nz = nb.n("ShaderNodeTexNoise")
    nz.noise_dimensions = "3D"
    nz.inputs["Scale"].default_value = 2.2
    nz.inputs["Detail"].default_value = 6
    nz.inputs["Roughness"].default_value = 0.55
    nz.inputs["Distortion"].default_value = 0.6
    nb.link(mp.outputs["Vector"], nz.inputs["Vector"])
    g = nb.n("ShaderNodeTexGradient", gradient_type="SPHERICAL")
    gm = nb.n("ShaderNodeMapping")
    gm.inputs["Scale"].default_value = (1.3, 1.3, 1)
    nb.link(tc.outputs["Object"], gm.inputs["Vector"])
    nb.link(gm.outputs["Vector"], g.inputs["Vector"])
    v = nb.math("MULTIPLY", nb.math("POWER", nz.outputs["Fac"], 3.0), g.outputs["Fac"])
    e = nb.n("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    nb.link(nb.math("MULTIPLY", v, strength), e.inputs["Strength"])
    nb.output(e.outputs[0])
    p.visible_shadow = False
    return p, mp


def compositor(sc, glow=0.9, streak=0.25, threshold=0.8, dispersion=0.012, vignette=True, size=0.5):
    ng = bpy.data.node_groups.new("Comp", "CompositorNodeTree")
    sc.compositing_node_group = ng
    sc.render.compositor_device = "CPU"
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    N = ng.nodes
    rl = N.new("CompositorNodeRLayers")
    g1 = N.new("CompositorNodeGlare")
    g1.inputs["Type"].default_value = "Fog Glow"
    g1.inputs["Threshold"].default_value = threshold
    g1.inputs["Strength"].default_value = glow
    g1.inputs["Size"].default_value = size
    g2 = N.new("CompositorNodeGlare")
    g2.inputs["Type"].default_value = "Streaks"
    g2.inputs["Threshold"].default_value = threshold * 2.5
    g2.inputs["Strength"].default_value = streak
    g2.inputs["Streaks"].default_value = 4
    ld = N.new("CompositorNodeLensdist")
    ld.inputs["Dispersion"].default_value = dispersion
    out = N.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], g1.inputs["Image"])
    if streak > 0:
        ng.links.new(g1.outputs["Image"], g2.inputs["Image"])
        ng.links.new(g2.outputs["Image"], ld.inputs["Image"])
    else:
        ng.links.new(g1.outputs["Image"], ld.inputs["Image"])
    last = ld.outputs["Image"]
    if vignette:
        em = N.new("CompositorNodeEllipseMask")
        em.inputs["Size"].default_value = (1.25, 1.25)
        bl = N.new("CompositorNodeBlur")
        bl.inputs["Size"].default_value = (300, 300)
        ng.links.new(em.outputs["Mask"], bl.inputs["Image"])
        mx = N.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.blend_type = "MULTIPLY"
        mx.inputs["Factor"].default_value = 1.0
        rng = N.new("ShaderNodeMapRange")
        rng.inputs["To Min"].default_value = 0.55
        ng.links.new(bl.outputs["Image"], rng.inputs["Value"])
        ng.links.new(last, mx.inputs[6])
        ng.links.new(rng.outputs["Result"], mx.inputs[7])
        last = mx.outputs[2]
    ng.links.new(last, out.inputs[0])
    sc.render.use_compositing = not os.environ.get("NOCOMP")
    return ng


def setup_render(sc, samples, scale=100):
    C.set_render(sc, (1280, 720), samples, transparent=False, thresh=0.02)
    sc.render.resolution_percentage = scale
    sc.render.fps = 24
    sc.cycles.max_bounces = 4
    sc.cycles.diffuse_bounces = 1
    sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 2
    sc.cycles.transparent_max_bounces = 6
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 1.0
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Punchy"


# ----------------------------------------------------------------------------- ident
def build_ident(sc):
    N = LOOP["wlzr-ident"]
    globe = import_svg_curve(f"{FB}/logos/pages/globes_p3.svg",
                             lambda objs: [min(objs, key=lambda o: sum(len(s.bezier_points) for s in o.data.splines))])
    g = extrude_logo(globe, width=2.0, depth=0.16, bevel=0.012, name="Globe")
    chrome = bpy.data.materials.new("Chrome")
    nb = C.NB(chrome)
    tc = nb.n("ShaderNodeTexCoord")
    nz = nb.n("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 60
    nz.inputs["Detail"].default_value = 3
    nb.link(tc.outputs["Object"], nz.inputs["Vector"])
    p = nb.principled(**{"Base Color": (0.92, 0.92, 0.94, 1), "Metallic": 1.0,
                         "Roughness": nb.maprange(nz.outputs["Fac"], 0.3, 0.7, 0.035, 0.08),
                         "Anisotropic": 0.2})
    nb.output(p.outputs["BSDF"])
    g.data.materials.append(chrome)
    pivot = bpy.data.objects.new("Pivot", None)
    sc.collection.objects.link(pivot)
    pivot.location = (0, 0, 0.25)
    g.parent = pivot
    V2 = os.environ.get("IDENT_V", "2") == "2"
    # v2: the chrome reflects only the brightest softboxes of a studio HDRI -> crisp streaks
    wmap = dark_world(sc, 0.0)
    if V2:
        # chrome-logo card behind the camera: dark field with a hot horizon band and two soft verticals,
        # so the flat faces pick up moving highlight streaks as the globe sways
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -14.0, 0.6), rotation=(math.radians(90), 0, 0))
        card = bpy.context.active_object
        card.name = "ChromeCard"
        card.scale = (34, 14, 1)
        cm = bpy.data.materials.new("ChromeCard")
        nbc = C.NB(cm)
        tcc = nbc.n("ShaderNodeTexCoord")
        spc = nbc.n("ShaderNodeSeparateXYZ")
        nbc.link(tcc.outputs["Generated"], spc.inputs["Vector"])
        yb = nbc.math("SUBTRACT", spc.outputs["Y"], 0.50)
        band = nbc.math("EXPONENT", nbc.math("MULTIPLY", nbc.math("MULTIPLY", yb, yb), -900.0))
        glow = nbc.math("EXPONENT", nbc.math("MULTIPLY", nbc.math("MULTIPLY", yb, yb), -40.0))
        xa = nbc.math("SUBTRACT", spc.outputs["X"], 0.30)
        xb = nbc.math("SUBTRACT", spc.outputs["X"], 0.74)
        v1 = nbc.math("EXPONENT", nbc.math("MULTIPLY", nbc.math("MULTIPLY", xa, xa), -2500.0))
        v2 = nbc.math("EXPONENT", nbc.math("MULTIPLY", nbc.math("MULTIPLY", xb, xb), -1500.0))
        tot = nbc.math("ADD", nbc.math("ADD", nbc.math("MULTIPLY", band, 14.0), nbc.math("MULTIPLY", glow, 0.15)),
                       nbc.math("MULTIPLY", nbc.math("ADD", v1, v2), 3.0))
        emc = nbc.n("ShaderNodeEmission")
        emc.inputs["Color"].default_value = (0.85, 0.9, 1.0, 1)
        nbc.link(tot, emc.inputs["Strength"])
        nbc.output(emc.outputs[0])
        card.data.materials.append(cm)
        card.visible_camera = False
        card.visible_diffuse = False
        card.visible_shadow = False

    # red WLZR.TV mark, neon-like emissive cut-out
    img = bpy.data.images.load(f"{FB}/mockup_extracts/wlzr_tv_logo_red.png", check_existing=True)
    asp = img.size[1] / img.size[0]
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0.35, -1.18), rotation=(math.radians(90), 0, 0))
    mark = bpy.context.active_object
    mark.scale = (1.9, 1.9 * asp, 1)
    mm = bpy.data.materials.new("Mark")
    nb = C.NB(mm)
    tex = nb.image(img.filepath, "sRGB", extension="CLIP")
    e = nb.n("ShaderNodeEmission")
    e.inputs["Color"].default_value = (1.0, 0.03, 0.02, 1)
    strength_node = nb.n("ShaderNodeValue")
    nb.link(nb.math("MULTIPLY", tex.outputs["Alpha"], strength_node.outputs[0]), e.inputs["Strength"])
    tr = nb.n("ShaderNodeBsdfTransparent")
    mix = nb.n("ShaderNodeMixShader")
    # fully transparent while the sign is off (no dark ghost letters over the lit floor)
    on = nb.math("MINIMUM", nb.math("MULTIPLY", strength_node.outputs[0], 2.0), 1.0)
    nb.link(nb.math("MULTIPLY", tex.outputs["Alpha"], on), mix.inputs["Fac"])
    nb.link(tr.outputs[0], mix.inputs[1])
    nb.link(e.outputs[0], mix.inputs[2])
    nb.output(mix.outputs[0])
    mark.data.materials.append(mm)
    mark.visible_shadow = False

    # lasers: two emitters behind, fans of beams
    green = beam_mat("LaserG", (0.08, 1.0, 0.12), 45.0)
    blue = beam_mat("LaserB", (0.15, 0.25, 1.0), 60.0)
    beams = []
    for side, mat in ((-1, green), (1, blue)):
        src = (side * 3.3, 2.5, -1.86 if V2 else -2.3)
        hm = halo_mat(f"Halo{side}", (0.08, 1.0, 0.12) if side < 0 else (0.15, 0.25, 1.0), 0.35)
        for i in range(5):
            b = make_beam(f"beam{side}{i}", src, mat, radius=0.0032)
            beams.append((b, side, i))
            if V2:
                h = make_beam(f"halo{side}{i}", src, hm, radius=0.05, length=18.0)
                h.visible_glossy = False
                beams.append((h, side, i))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.035, location=src)
        dot = bpy.context.active_object
        dm, _ = emission_mat(f"Src{side}", (0.6, 1.0, 0.6) if side < 0 else (0.6, 0.7, 1.0), 400.0)
        dot.data.materials.append(dm)

    # rim light so the chrome picks up edges
    C.area_light("RimTop", (0, 3, 4), (0, 0, 0), 2.0, 600, color=(0.75, 0.85, 1.0))
    # bright strips behind camera: crisp highlight lines on the chrome
    strips = []
    for i, (x, y, z, sx, sy, e, col) in enumerate((
            (-2.4, -5.5, 2.2, 0.05, 4.0, 30.0, (1, 1, 1)),
            (-2.0, -5.6, 2.6, 0.03, 4.0, 30.0, (1, 1, 1)),
            (3.0, -5.0, -0.6, 0.05, 4.5, 26.0, (1, 1, 1)),
            (0.4, -4.5, 3.6, 3.2, 0.06, 30.0, (0.9, 0.95, 1.0)),
            (-3.8, -1.0, -1.8, 3.0, 0.08, 18.0, (0.3, 0.5, 1.0)),
            (3.8, 0.5, 1.8, 0.08, 3.0, 18.0, (0.2, 1.0, 0.3)))):
        bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, z))
        st = bpy.context.active_object
        st.name = f"Strip{i}"
        st.scale = (sx, sy, 1)
        C.look_at(st, (0, 0, 0.25))
        stm = bpy.data.materials.new(f"Strip{i}")
        nb2 = C.NB(stm)
        tc2 = nb2.n("ShaderNodeTexCoord")
        sp2 = nb2.n("ShaderNodeSeparateXYZ")
        nb2.link(tc2.outputs["Generated"], sp2.inputs["Vector"])
        u = sp2.outputs["Y"] if sy > sx else sp2.outputs["X"]
        prof = nb2.math("MULTIPLY", nb2.math("MULTIPLY", u, nb2.math("SUBTRACT", 1.0, u)), 4.0)
        em2 = nb2.n("ShaderNodeEmission")
        em2.inputs["Color"].default_value = (*col, 1)
        nb2.link(nb2.math("MULTIPLY", nb2.math("POWER", prof, 1.5), e), em2.inputs["Strength"])
        nb2.output(em2.outputs[0])
        st.data.materials.append(stm)
        st.visible_camera = False
        strips.append(st)
    if V2:
        # wet black floor: catches the beams, sources, globe and mark
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 4.0, -1.9))
        fl = bpy.context.active_object
        fl.name = "WetFloor"
        fl.scale = (40, 30, 1)
        fm = bpy.data.materials.new("WetFloor")
        nbf = C.NB(fm)
        tcf = nbf.n("ShaderNodeTexCoord")
        nzf = nbf.n("ShaderNodeTexNoise")
        nzf.inputs["Scale"].default_value = 0.9
        nzf.inputs["Detail"].default_value = 6
        nbf.link(tcf.outputs["Object"], nzf.inputs["Vector"])
        nz2 = nbf.n("ShaderNodeTexNoise")
        nz2.inputs["Scale"].default_value = 40
        nbf.link(tcf.outputs["Object"], nz2.inputs["Vector"])
        bmp = nbf.n("ShaderNodeBump")
        bmp.inputs["Strength"].default_value = 0.04
        nbf.link(nz2.outputs["Fac"], bmp.inputs["Height"])
        pf = nbf.principled(**{"Base Color": (0.004, 0.004, 0.005, 1),
                               "Roughness": nbf.maprange(nzf.outputs["Fac"], 0.42, 0.6, 0.02, 0.22),
                               "Specular IOR Level": 0.6})
        nbf.link(bmp.outputs["Normal"], pf.inputs["Normal"])
        nbf.output(pf.outputs["BSDF"])
        fl.data.materials.append(fm)
    else:
        # dim blue gradient floor far below: bottom bevels pick up a cool horizon
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, -4.0))
        fl = bpy.context.active_object
        fl.name = "FloorGlow"
        fl.scale = (30, 30, 1)
        flm, _ = emission_mat("FloorGlow", (0.12, 0.18, 0.6), 0.25)
        fl.data.materials.append(flm)
        fl.visible_camera = False
    C.area_light("RimRed", (-4.0, 0.8, 0.6) if V2 else (-3.5, 1.5, -1.2), (0, 0, 0), 1.5, 350, color=(1.0, 0.1, 0.08))
    cam = C.camera("Cam", (0, -7.2, 0.35), (0, 0, -0.05), 42)

    def update(f):
        ph = TAU * ((f - 1) % N) / N
        pivot.rotation_euler = (math.radians(4) * math.sin(ph * 2 + 0.6), 0, math.radians(26) * math.sin(ph))
        wmap.inputs["Rotation"].default_value = (0, 0, 0.6 * math.sin(ph) + 2.0)
        cam.location = (0.35 * math.sin(ph + 0.8), -7.2 + 0.25 * math.cos(ph), 0.35 + 0.12 * math.sin(2 * ph))
        C.look_at(cam, (0, 0, -0.05))
        for b, side, i in beams:
            sweep = 0.28 * math.sin(2 * ph + (0.0 if side < 0 else math.pi) + i * 0.25)
            fan = -side * (0.12 + 0.17 * i) + sweep
            tilt = 0.35 + 0.08 * math.sin(ph + i)
            b.rotation_euler = (tilt, fan, 0)
        # mark: off at loop start, flicker on ~0.5-1.1 s, hold, fade out at the end
        t = ((f - 1) % N) / 24.0
        T = N / 24.0
        flick = [0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 1]
        if t < 0.5:
            s = 0.0
        elif t < 1.1:
            s = flick[min(int((t - 0.5) / 0.05), len(flick) - 1)] * 1.0
        elif t < T - 0.6:
            s = 1.0 + 0.04 * math.sin(t * 37)
        else:
            s = max(0.0, (T - 0.12 - t) / 0.48) ** 2  # fully dark before the loop wraps
        strength_node.outputs[0].default_value = 9.0 * s

    if V2:
        compositor(sc, glow=0.8, streak=0.0, threshold=0.5, size=0.9)
    else:
        compositor(sc, glow=0.6, streak=0.0, threshold=0.6, size=0.9)
    return update


# ----------------------------------------------------------------------------- shock
def build_shock(sc):
    N = LOOP["shock-visualizer"]
    # relief sign from the client's lockup art (raster mask -> displaced plate; robust vs. clipped svg paths)
    from PIL import Image, ImageFilter

    src = Image.open(f"{FB}/logos/elements/shock_p-04_1_white.png").convert("RGBA")
    src = src.crop(src.getchannel("A").getbbox())
    a = np.asarray(src, dtype=np.float32) / 255.0
    lum = a[..., :3].mean(-1)
    mask = a[..., 3] * (lum > 0.5)
    W = 4.2
    H = W * mask.shape[0] / mask.shape[1]
    pad = 0.06
    big = Image.fromarray((mask * 255).astype(np.uint8)).resize((mask.shape[1] * 2, mask.shape[0] * 2), Image.LANCZOS)
    canvas = Image.new("L", (int(big.width * (1 + 2 * pad / W)), int(big.height * (1 + 2 * pad / H))), 0)
    canvas.paste(big, ((canvas.width - big.width) // 2, (canvas.height - big.height) // 2))
    canvas.save(f"{CACHE}/vid/shock_mask.png")
    canvas.filter(ImageFilter.GaussianBlur(2.2)).save(f"{CACHE}/vid/shock_height.png")
    PW, PH = W + 2 * pad, H + 2 * pad
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=1100, y_subdivisions=int(1100 * PH / PW), size=1)
    lock = bpy.context.active_object
    lock.name = "Shock"
    lock.scale = (PW, PH, 1)
    bpy.ops.object.transform_apply(scale=True)
    tex = bpy.data.textures.new("ShockH", "IMAGE")
    tex.image = bpy.data.images.load(f"{CACHE}/vid/shock_height.png")
    tex.image.colorspace_settings.name = "Non-Color"
    tex.extension = "CLIP"
    dm = lock.modifiers.new("relief", "DISPLACE")
    dm.texture = tex
    dm.texture_coords = "UV"
    dm.strength = 0.05
    dm.mid_level = 0.0
    so = lock.modifiers.new("plate", "SOLIDIFY")
    so.thickness = 0.06
    so.offset = -1
    bpy.ops.object.shade_smooth()
    lock.rotation_euler = (math.radians(90), 0, 0)
    lock.location = (0, 0, -1.0 + PH / 2 + 0.002)
    signm = bpy.data.materials.new("Sign")
    nb = C.NB(signm)
    uvn = nb.n("ShaderNodeUVMap")
    mk = nb.image(f"{CACHE}/vid/shock_mask.png", "Non-Color", uvn.outputs["UV"], extension="CLIP")
    tc = nb.n("ShaderNodeTexCoord")
    nz = nb.n("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 40
    nz.inputs["Detail"].default_value = 8
    nb.link(tc.outputs["Object"], nz.inputs["Vector"])
    fac = nb.smoothstep(0.35, 0.65, mk.outputs["Color"])
    col = nb.mix(fac, (0.012, 0.012, 0.012, 1), (0.70, 0.71, 0.70, 1))
    rough = nb.mixf(fac, nb.maprange(nz.outputs["Fac"], 0.3, 0.7, 0.10, 0.22), 0.35)
    p = nb.principled(**{"Base Color": col, "Roughness": rough, "Coat Weight": 0.4, "Coat Roughness": 0.06})
    nb.output(p.outputs["BSDF"])
    lock.data.materials.append(signm)
    dark_world(sc, 0.25)
    # acid green light wall behind (LED panel look: slats)
    gm, gem = emission_mat("GreenWall", (0.2, 1.0, 0.0), 3.0)
    walls = []
    for i in range(-13, 14):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(i * 0.42, 2.6, 1.0))
        w = bpy.context.active_object
        w.scale = (0.07, 0.05, 7.0)
        w.data.materials.append(gm)
        walls.append(w)
    # glossy black floor
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -1.0))
    fl = bpy.context.active_object
    fm = bpy.data.materials.new("Floor")
    nb = C.NB(fm)
    tc = nb.n("ShaderNodeTexCoord")
    nz = nb.n("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 3
    nb.link(tc.outputs["Object"], nz.inputs["Vector"])
    nb.output(nb.principled(**{"Base Color": (0.005, 0.005, 0.005, 1),
                               "Roughness": nb.maprange(nz.outputs["Fac"], 0.3, 0.7, 0.05, 0.25)}).outputs["BSDF"])
    fl.data.materials.append(fm)
    # strobes: front area lights (white), keyed per frame
    s1 = C.area_light("StrobeL", (-3.0, -4.0, 2.5), (0, 0, 0.3), 0.6, 0)
    s2 = C.area_light("StrobeR", (3.0, -4.0, 2.0), (0, 0, 0.3), 0.6, 0)
    key = C.area_light("Soft", (0, -5, 3.5), (0, 0, 0.3), 4.0, 60, color=(0.9, 1.0, 0.9))
    cam = C.camera("Cam", (0, -9.0, 0.6), (0, 0, 0.3), 50)

    bpm_frames = 12  # 120 bpm at 24 fps
    pattern = [1, 0, 2, 0, 1, 1, 2, 0]

    def update(f):
        k = (f - 1) % N
        ph = TAU * k / N
        cam.location = (2.2 * math.sin(ph), -9.0 + 0.6 * math.cos(ph), 0.6 + 0.25 * math.sin(2 * ph + 1))
        C.look_at(cam, (0.15 * math.sin(ph + 1), 0, 0.3))
        beat = k // bpm_frames
        within = k % bpm_frames
        decay = math.exp(-within / 2.2)
        pat = pattern[beat % len(pattern)]
        s1.data.energy = 1500 * decay if pat in (1,) else (400 * decay if pat == 2 else 0)
        s2.data.energy = 1500 * decay if pat == 2 else (400 * decay if pat == 1 else 0)
        pulse = 0.55 + 0.45 * math.exp(-within / 4.0)
        gem.inputs["Strength"].default_value = 3.2 * pulse

    compositor(sc, glow=0.7, streak=0.12, threshold=1.2, dispersion=0.008)
    return update


def build(slug, samples, scale=100):
    sc = C.reset()
    setup_render(sc, samples, scale)
    upd = build_ident(sc) if slug == "wlzr-ident" else build_shock(sc)
    sc.frame_start = 1
    sc.frame_end = LOOP[slug]
    sc.render.use_persistent_data = True
    return sc, upd


if __name__ == "__main__":
    import time

    slug, mode = sys.argv[1], sys.argv[2]
    if mode == "still":
        f, samples, out = int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
        scale = int(sys.argv[6]) if len(sys.argv) > 6 else 100
        sc, upd = build(slug, samples, scale)
        sc.frame_set(f)
        upd(f)
        sc.render.filepath = out
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"STILL {slug} f{f} {time.time() - t0:.1f}s")
    else:
        a, b, samples, outdir = int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
        sc, upd = build(slug, samples, int(os.environ.get("SCALE", "100")))
        if slug == "shock-visualizer":
            sc.cycles.glossy_bounces = 2
        os.makedirs(outdir, exist_ok=True)
        for f in range(a, b + 1):
            p = os.path.join(outdir, f"f{f:04d}.png")
            if os.path.exists(p):
                continue
            sc.frame_set(f)
            upd(f)
            sc.render.filepath = p
            t0 = time.time()
            bpy.ops.render.render(write_still=True)
            print(f"FRAME {f} {time.time() - t0:.1f}s", flush=True)
