"""Shared helpers for the WLZR hard-goods and video Blender scripts (bpy 5.3, Cycles CPU)."""
import math
import os

import bpy
import numpy as np
from mathutils import Vector

CACHE = "/tmp/claude-0/blender-cache"
HDRI = os.path.join(CACHE, "studio_small_09_2k.hdr")


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 2
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    return sc


def set_render(sc, res, samples, transparent=True, thresh=0.01):
    sc.render.resolution_x = res[0]
    sc.render.resolution_y = res[1]
    sc.render.resolution_percentage = 100
    sc.cycles.samples = samples
    sc.cycles.adaptive_threshold = thresh
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    sc.render.image_settings.color_depth = "8"


def world_hdri(sc, path=HDRI, strength=1.0, rot_z=0.0):
    w = bpy.data.worlds.new("World")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, rot_z)
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(path, check_existing=True)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
    nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    return bg


def world_color(sc, color=(0, 0, 0), strength=1.0):
    w = bpy.data.worlds.new("World")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (*color, 1)
    bg.inputs["Strength"].default_value = strength
    return bg


def area_light(name, loc, target, size, power, color=(1, 1, 1), shape="RECTANGLE", size_y=None, spread=None):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = power
    ld.color = color
    ld.shape = shape
    ld.size = size
    if size_y is not None:
        ld.size_y = size_y
    if spread is not None:
        ld.spread = spread
    ob = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    look_at(ob, target)
    return ob


def look_at(ob, target):
    d = Vector(target) - Vector(ob.location)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(name, loc, target, lens):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_width = 36
    ob = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    look_at(ob, target)
    bpy.context.scene.camera = ob
    return ob


def frame_objects(cam, objs, fill=0.80, step=7):
    """Adjust lens + shift so the objects' projected bbox fills `fill` of the square frame."""
    from bpy_extras.object_utils import world_to_camera_view

    sc = bpy.context.scene
    for _ in range(3):
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        xs, ys = [], []
        for o in objs:
            oe = o.evaluated_get(dg)
            me = oe.to_mesh()
            mw = oe.matrix_world
            co = np.empty(len(me.vertices) * 3, dtype=np.float32)
            me.vertices.foreach_get("co", co)
            co = co.reshape(-1, 3)[::step]
            for c in co:
                p = world_to_camera_view(sc, cam, mw @ Vector(c))
                xs.append(p.x)
                ys.append(p.y)
            oe.to_mesh_clear()
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        ext = max(x1 - x0, y1 - y0)
        cam.data.lens *= fill / ext
        # shift is in units of the larger sensor dimension; recompute after lens change
        cam.data.shift_x += ((x0 + x1) / 2 - 0.5) * (fill / ext)
        cam.data.shift_y += ((y0 + y1) / 2 - 0.5) * (fill / ext)
    return cam


class NB:
    """Tiny shader node-graph builder."""

    def __init__(self, mat):
        mat.use_nodes = True
        self.nt = mat.node_tree
        self.nt.nodes.clear()
        self.out = self.nt.nodes.new("ShaderNodeOutputMaterial")

    def n(self, typ, **kw):
        node = self.nt.nodes.new(typ)
        for k, v in kw.items():
            if hasattr(node, k):
                setattr(node, k, v)
            else:
                node.inputs[k].default_value = v
        return node

    def link(self, a, b):
        self.nt.links.new(a, b)

    def _in(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.link(v, sock)
        elif v is not None:
            sock.default_value = v

    def math(self, op, a, b=None, c=None, clamp=False):
        node = self.nt.nodes.new("ShaderNodeMath")
        node.operation = op
        node.use_clamp = clamp
        self._in(node.inputs[0], a)
        if b is not None:
            self._in(node.inputs[1], b)
        if c is not None:
            self._in(node.inputs[2], c)
        return node.outputs[0]

    def vmath(self, op, a, b=None, scale=None):
        node = self.nt.nodes.new("ShaderNodeVectorMath")
        node.operation = op
        self._in(node.inputs[0], a)
        if b is not None:
            self._in(node.inputs[1], b)
        if scale is not None:
            self._in(node.inputs["Scale"], scale)
        return node.outputs["Value"] if op in ("DOT_PRODUCT", "LENGTH", "DISTANCE") else node.outputs["Vector"]

    def attr(self, name):
        node = self.nt.nodes.new("ShaderNodeAttribute")
        node.attribute_name = name
        return node.outputs["Fac"]

    def mix(self, fac, a, b):
        node = self.nt.nodes.new("ShaderNodeMix")
        node.data_type = "RGBA"
        self._in(node.inputs["Factor"], fac)
        self._in(node.inputs[6], a)
        self._in(node.inputs[7], b)
        return node.outputs[2]

    def mixf(self, fac, a, b):
        node = self.nt.nodes.new("ShaderNodeMix")
        node.data_type = "FLOAT"
        self._in(node.inputs["Factor"], fac)
        self._in(node.inputs[2], a)
        self._in(node.inputs[3], b)
        return node.outputs[0]

    def smoothstep(self, e0, e1, x):
        node = self.nt.nodes.new("ShaderNodeMapRange")
        node.interpolation_type = "SMOOTHSTEP"
        self._in(node.inputs["Value"], x)
        node.inputs["From Min"].default_value = e0
        node.inputs["From Max"].default_value = e1
        return node.outputs["Result"]

    def maprange(self, x, a0, a1, b0, b1, clamp=True):
        node = self.nt.nodes.new("ShaderNodeMapRange")
        node.clamp = clamp
        self._in(node.inputs["Value"], x)
        node.inputs["From Min"].default_value = a0
        node.inputs["From Max"].default_value = a1
        node.inputs["To Min"].default_value = b0
        node.inputs["To Max"].default_value = b1
        return node.outputs["Result"]

    def image(self, path, colorspace="sRGB", vector=None, interp="Linear", extension="REPEAT"):
        node = self.nt.nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(path, check_existing=True)
        node.image.colorspace_settings.name = colorspace
        node.interpolation = interp
        node.extension = extension
        if vector is not None:
            self.link(vector, node.inputs["Vector"])
        return node

    def principled(self, **kw):
        p = self.nt.nodes.new("ShaderNodeBsdfPrincipled")
        for k, v in kw.items():
            self._in(p.inputs[k], v)
        return p

    def output(self, shader, displacement=None):
        self.link(shader, self.out.inputs["Surface"])
        if displacement is not None:
            self.link(displacement, self.out.inputs["Displacement"])


def mesh_from_grid(name, P, wrap_u=False, uv=None, attrs=None, close_v_end=None):
    """P: (nu, nv, 3) grid -> quad mesh object. Optional per-vertex float attrs dict of (nu,nv)."""
    nu, nv, _ = P.shape
    verts = P.reshape(-1, 3)
    idx = np.arange(nu * nv).reshape(nu, nv)
    iu = nu if wrap_u else nu - 1
    faces = []
    a = idx[:iu, :-1]
    b = idx[(np.arange(iu) + 1) % nu][:, :-1]
    c = idx[(np.arange(iu) + 1) % nu][:, 1:]
    d = idx[:iu, 1:]
    quads = np.stack([a, b, c, d], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(verts))
    me.vertices.foreach_set("co", verts.astype(np.float32).ravel())
    me.loops.add(len(quads) * 4)
    me.loops.foreach_set("vertex_index", quads.astype(np.int32).ravel())
    me.polygons.add(len(quads))
    me.polygons.foreach_set("loop_start", np.arange(0, len(quads) * 4, 4, dtype=np.int32))
    me.update(calc_edges=True)
    if uv is not None:
        uvl = me.uv_layers.new(name="UVMap")
        lv = quads.ravel()
        uvl.data.foreach_set("uv", uv.reshape(-1, 2)[lv].astype(np.float32).ravel())
    if attrs:
        for k, arr in attrs.items():
            at = me.attributes.new(k, "FLOAT", "POINT")
            at.data.foreach_set("value", arr.reshape(-1).astype(np.float32))
    me.polygons.foreach_set("use_smooth", np.ones(len(quads), dtype=bool))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def save_webp(png, out_big, out_sm, big=1600, sm=480, quality=88, max_kb=400):
    from PIL import Image

    im = Image.open(png).convert("RGBA")
    if im.size != (big, big):
        im = im.resize((big, big), Image.LANCZOS)
    q = quality
    while True:
        im.save(out_big, "WEBP", quality=q, method=6, alpha_quality=90)
        if os.path.getsize(out_big) <= max_kb * 1024 or q <= 60:
            break
        q -= 4
    im.resize((sm, sm), Image.LANCZOS).save(out_sm, "WEBP", quality=86, method=6, alpha_quality=90)
    return q
