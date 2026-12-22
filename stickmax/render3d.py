"""Hybrid Cycles rendering.

Per shot (static camera):
  PLATE : full set, no characters (high quality, rendered once)
  G0    : ground only (+ camera-only holdout occluders), no characters
Per frame:
  R1    : ground + characters, inside an automatic border around the
          characters, their shadows and their reflections.  Character
          coverage comes from Cryptomatte.
Composite (differential rendering):
  final = a * R1 + (1 - a) * (PLATE + R1 - G0)
so shadows, reflections and glow spill on the wet ground are exact.
"""
import bpy, math, json, os, time
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

CAM_VIS = ("visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_volume_scatter")


def _clear_glass():
    m = bpy.data.materials.get("glass_clear")
    if m is None:
        m = bpy.data.materials.new("glass_clear")
        m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear()
        t = nt.nodes.new("ShaderNodeBsdfTransparent"); o = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(t.outputs[0], o.inputs[0])
        m.use_fake_user = True
    return m


def _hide_curves(o):
    ad = o.animation_data
    if not ad or not ad.action:
        return []
    return [fc for la in ad.action.layers for st in la.strips for cb in st.channelbags
            for fc in cb.fcurves if fc.data_path == "hide_render"]


class Passes:
    dark_sky = False                       # True in open air: figures are rendered against black
    def __init__(self, sc, chars, ground, occluders=(), extra_lights=(), casters=(), proxies=()):
        self.sc = sc
        self.proxies = list(proxies)       # cheap shadow-only stand-ins, never in the plate
        self.cast = list(casters)
        self.chars = list(chars)
        self.ground = list(ground)
        self.occ = list(occluders)
        self.extra = list(extra_lights)
        cset = set(o.name for o in self.chars + self.ground + self.occ + self.cast + self.proxies)
        self.env = [o for o in sc.objects if o.type in ('MESH', 'CURVE', 'FONT') and o.name not in cset]
        vl = sc.view_layers[0]
        vl.use_pass_cryptomatte_object = True
        vl.pass_cryptomatte_depth = 4
        s = sc.render.image_settings
        if hasattr(s, 'media_type'):
            s.media_type = 'MULTI_LAYER_IMAGE'
        s.file_format = 'OPEN_EXR_MULTILAYER'
        s.color_depth = '16'
        s.exr_codec = 'ZIP'
        sc.view_settings.exposure = 0.0

    def _vis(self, mode):
        # the bright sky belongs to the plate only: behind the figures it would leave dotted edges
        if self.sc.world:
            self.sc.world.cycles_visibility.camera = mode == "plate" or not self.dark_sky
        for o in self.env:
            o.hide_render = mode != "plate"
            o.is_holdout = False
        for o in self.ground:
            o.hide_render = False
            o.is_holdout = False
        for o in self.occ:
            o.hide_render = False
            hold = mode != "plate"
            o.is_holdout = hold
            for a in CAM_VIS:
                setattr(o, a, not hold)
        for o in self.cast:       # big walls: shadows only outside the plate
            o.hide_render = False
            o.is_holdout = False
            o.visible_camera = mode == "plate"
            for a in CAM_VIS:
                setattr(o, a, mode == "plate" or a == "visible_shadow")
        for o in self.chars:
            # keyed visibility only applies to the character pass: rendering re-evaluates
            # the keys, which would bake a see-through ghost into the background plate
            for fc in _hide_curves(o):
                fc.mute = mode != "r1"
            o.hide_render = mode != "r1"
        for o in self.proxies:
            o.hide_render = mode == "plate"
            o.is_holdout = False
            o.visible_camera = False
            for a in CAM_VIS:
                setattr(o, a, a == "visible_shadow")
        for l in self.extra:      # character glow lights move: only in the per-frame pass
            l.hide_render = mode != "r1"
        # Glass lives in the plate only.  In the character passes it is perfectly clear:
        # otherwise a figure seen through (or mirrored in) a pane is added on top of the
        # street like a see-through ghost instead of covering it.
        clear = _clear_glass()
        for o in self.ground + self.occ:
            for sl in o.material_slots:
                if mode == "plate" and sl.material is clear:
                    sl.material = bpy.data.materials["glass"]
                elif mode != "plate" and sl.material and sl.material.name == "glass":
                    sl.material = clear
        self.sc.render.film_transparent = False

    def plate(self, path, spp=96, frame=1):
        self.sc.frame_set(frame)
        self._vis("plate")
        self._go(path, spp, None)

    def g0(self, path, spp=24, frame=1):
        self.sc.frame_set(frame)
        self._vis("g0")
        self._go(path, spp, None)

    def prep_r1(self, frame):
        """Scene state of the R1 pass at `frame` (also needed BEFORE measuring the
        character border: after plate/G0 the characters are still hidden)."""
        self._vis("r1")
        self.sc.frame_set(frame)          # re-applies keyed hide_render values
        dg = bpy.context.evaluated_depsgraph_get()
        for o in self.chars:
            if o.animation_data and o.animation_data.action:
                o.hide_render = bool(o.evaluated_get(dg).hide_render)

    def r1(self, path, frame, spp=24, border=None):
        self.prep_r1(frame)
        self._go(path, spp, border)

    def _go(self, path, spp, border):
        sc = self.sc
        sc.cycles.samples = spp
        if border is None:
            sc.render.use_border = False
        else:
            sc.render.use_border = True
            sc.render.use_crop_to_border = False
            sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = border
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)


def char_border(sc, objs, ground_z=(0.0, 0.15), pad_px=48, frame=None, spill=()):
    """Screen border (min_x,max_x,min_y,max_y in 0..1) around objects, their
    ground reflections and shadows."""
    if frame is not None:
        sc.frame_set(frame)
    cam = sc.camera
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in objs:
        oe = o.evaluated_get(dg)
        mw = oe.matrix_world
        for c in oe.bound_box:
            p = mw @ Vector(c)
            pts.append(p)
            for gz in ground_z:            # mirror for reflections
                pts.append(Vector((p.x, p.y, 2 * gz - p.z)))
            if not ground_z:               # open air: nothing to mirror in, no floor to shade
                continue
            for dx, dy in ((0.35, 0.35), (-0.35, -0.35), (0.35, -0.35), (-0.35, 0.35)):   # contact shadows
                pts.append(Vector((p.x + dx, p.y + dy, min(p.z, ground_z[1]))))
    for (c, rad) in spill:                 # glow spill on the ground / receivers
        if not ground_z:
            pts += [c + Vector(v) * rad for v in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
            continue
        for k in range(16):
            a = 2 * math.pi * k / 16
            for z in (ground_z[1], c.z):
                pts.append(Vector((c.x + rad * math.cos(a), c.y + rad * math.sin(a), z)))
    if not pts:
        return None
    W, H = sc.render.resolution_x, sc.render.resolution_y
    xs, ys = [], []
    for p in pts:
        v = world_to_camera_view(sc, cam, p)
        if v.z <= 0.01:
            return (0, 1, 0, 1)
        xs.append(v.x); ys.append(v.y)
    px, py = pad_px / W, pad_px / H
    b = (max(0.0, min(xs) - px), min(1.0, max(xs) + px), max(0.0, min(ys) - py), min(1.0, max(ys) + py))
    if b[1] <= b[0] or b[3] <= b[2]:
        return None
    return b


# ------------------------------------------------------------------ EXR / crypto
def read_exr(path):
    import OpenEXR
    out, hdr = {}, {}
    with OpenEXR.File(path) as f:
        for p in f.parts:
            for k, ch in p.channels.items():
                out[k] = np.asarray(ch.pixels, np.float32)
            hdr.update(p.header)
    return out, hdr


def crypto_matte(ch, hdr, names):
    """Coverage of objects whose names are in `names` (Cryptomatte decode)."""
    man = None
    for k, v in hdr.items():
        if k.endswith("manifest") and "cryptomatte" in k:
            man = json.loads(v)
    if man is None:
        raise RuntimeError("no cryptomatte manifest")
    # Cycles stores each id as a float whose exponent is clamped to 1..254, but the
    # manifest lists the raw hash: without the same clamp, parts whose hash falls outside
    # (about 1 in 128, e.g. "him_handL", "she_shR") get no matte and show the set through.
    h = np.array([int(man[n], 16) for n in names if n in man], np.uint32)
    e = np.clip((h >> np.uint32(23)) & np.uint32(255), 1, 254).astype(np.uint32)
    ids = ((h & np.uint32(0x807FFFFF)) | (e << np.uint32(23))).view(np.float32)
    bases = sorted(set(k.rsplit(".", 1)[0] for k in ch if "CryptoObject" in k))
    cov = None
    for base in bases:
        for idc, cvc in (("r", "g"), ("b", "a")):
            idv, cv = ch[f"{base}.{idc}"], ch[f"{base}.{cvc}"]
            m = np.isin(idv, ids) * cv
            cov = m if cov is None else cov + m
    if cov is None:
        raise RuntimeError("no crypto layers")
    return np.clip(cov, 0, 1)


def combined(path):
    """RGBA of the Combined pass (or plain RGB(A)) of an EXR, rows top -> bottom."""
    d, hdr = read_exr(path)
    img = None
    for k, v in d.items():
        if "Combined" in k and v.ndim == 3:
            img = v; break
    if img is None:
        ks = sorted(k for k in d if "Combined" in k)
        if ks:
            base = ks[0].rsplit(".", 1)[0]
            img = np.stack([d[f"{base}.{c}"] for c in "RGBA"], -1)
        else:
            for k in ("RGBA", "RGB"):
                if k in d:
                    img = d[k]; break
            if img is None:
                img = np.stack([d[c] for c in "RGB"], -1)
    return img, d, hdr


def composite(p, g, r1_p, char_names, border=None, shrink=0.004, feather_px=36):
    """p, g: plate / ground-only images (HxWx3 linear, may be blends of light
    states). r1_p: per-frame EXR path."""
    r, R, hdr = combined(r1_p)
    a = crypto_matte(R, hdr, char_names)[..., None]
    H, W = a.shape[:2]
    if border is None:
        valid = np.ones((H, W), bool)
        fe = np.ones((H, W), np.float32)
    else:
        x0, x1, y0, y1 = border
        # EXR rows go top -> bottom; border y is bottom-up
        c0, c1 = int(round(x0 * W)), int(round(x1 * W))
        r0, r1 = int(round((1 - y1) * H)), int(round((1 - y0) * H))
        valid = np.zeros((H, W), bool); valid[r0:r1, c0:c1] = True
        yy, xx = np.mgrid[0:H, 0:W]
        dist = np.minimum.reduce([xx - c0, c1 - 1 - xx, yy - r0, r1 - 1 - yy]).astype(np.float32)
        edge = [c0 > 0, c1 < W, r0 > 0, r1 < H]
        # only feather edges that are inside the frame
        dd = np.full((H, W), 1e9, np.float32)
        for on, dv in zip(edge, (xx - c0, c1 - 1 - xx, yy - r0, r1 - 1 - yy)):
            if on:
                dd = np.minimum(dd, dv)
        fe = np.clip(dd / feather_px, 0, 1)
        fe = fe * fe * (3 - 2 * fe)
        fe[~valid] = 0
    d = r[..., :3] - g
    d = despeck(d, a[..., 0])
    mag = np.abs(d)
    d = np.sign(d) * np.maximum(mag - shrink, 0) * fe[..., None]
    if p.shape[:2] != (H, W):
        # characters rendered smaller than the plate: out = L + (1 - A) * plate is linear,
        # so the character layer L and its matte A can be enlarged on their own while the
        # set keeps its native resolution
        v = valid[..., None]
        L = _enlarge(np.where(v, a * r[..., :3] + (1 - a) * d, 0), p.shape[:2])
        A = np.clip(_enlarge(np.where(valid, a[..., 0], 0), p.shape[:2]), 0, 1)[..., None]
        return np.maximum(L + (1 - A) * p, 0), a[..., 0], valid
    out = np.where(valid[..., None], a * r[..., :3] + (1 - a) * (p + d), p)
    return np.maximum(out, 0), a[..., 0], valid


def despeck(d, a, big=90, thr=0.006):
    """single stray light paths differ between the two passes and leave tiny dots that stay
    in place through the whole shot.  Small islands in the difference, away from the
    figures, take the value of their surroundings."""
    import cv2
    d = np.ascontiguousarray(d, np.float32); H, W = d.shape[:2]
    m = cv2.resize(d, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    m = cv2.resize(cv2.medianBlur(m, 5), (W, H), interpolation=cv2.INTER_LINEAR)
    hot = (np.abs(d - m).max(2) > thr).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(hot, connectivity=8)
    small = st[:, cv2.CC_STAT_AREA] < big; small[0] = False
    near = cv2.dilate((a > 0.004).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    k = cv2.dilate((small[lab] & ~near).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    k &= ~near
    return np.where(k[..., None], m, d)


def _enlarge(x, hw):
    """Bicubic, limited to the local value range: crisp edges without ringing halos."""
    import cv2
    x = np.ascontiguousarray(x, np.float32)
    k = np.ones((3, 3), np.uint8)
    sz = (hw[1], hw[0])
    lo = cv2.resize(cv2.erode(x, k), sz, interpolation=cv2.INTER_LINEAR)
    hi = cv2.resize(cv2.dilate(x, k), sz, interpolation=cv2.INTER_LINEAR)
    return np.clip(cv2.resize(x, sz, interpolation=cv2.INTER_CUBIC), lo, hi)


def link_glow_lights(scene=None):
    """A character's own glow light must not light its own body (the body
    already emits; self-lighting burns it to flat white).  Each glow_<nm>
    light gets an EXCLUDE receiver collection holding Char_<nm>'s meshes, so
    it still lights the set and the other characters."""
    import bpy
    n = 0
    for lo in bpy.data.objects:
        if lo.type != 'LIGHT' or not lo.name.startswith("glow_"):
            continue
        nm = lo.name[len("glow_"):]
        src = bpy.data.collections.get("Char_" + nm)
        if src is None:
            continue
        cname = "LL_" + nm
        coll = bpy.data.collections.get(cname) or bpy.data.collections.new(cname)
        for o in src.all_objects:
            if o.type in ('MESH', 'CURVE') and o.name not in coll.objects:
                coll.objects.link(o)
        lo.visible_glossy = False             # else the lamp disc shows up in puddles/glass, hiding the body
        lo.visible_camera = False
        lo.light_linking.receiver_collection = coll
        for item in coll.collection_objects:
            item.light_linking.link_state = 'EXCLUDE'
        n += 1
    return n
