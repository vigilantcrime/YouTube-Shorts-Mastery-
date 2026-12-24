"""Stage of film 5: the same street without the shelter; the figures of video 12; umbrella, phones, paper, cardboard."""
import bpy, math
import numpy as np
from mathutils import Vector, Quaternion
from bl import *
import stage_v12 as G, set3d as S, anim as A, char3d as C, props_v12 as P, film5_props as Q
from stage_v12 import read_exr


def street5():
    """the evening street of video 12, open pavement, a wide evenly wet surface"""
    S.make_materials(); L = S.LIN
    S.mat_room("room_teal", L((90, 130, 255)), 1.0); S.mat_emit("neon_cyan", L((120, 90, 255)), 14.0); S.mat_emit("neon_pink", L((255, 84, 60)), 14.0)
    S.mat_room("room_warm", L((255, 158, 80)), 2.3); S.mat_room("room_rose", L((255, 120, 70)), 1.3); S.mat_room("room_violet", L((110, 90, 255)), 1.1)
    for nd in bpy.data.materials["concrete"].node_tree.nodes:
        if nd.type == 'VALTORGB' and [round(e.position, 2) for e in nd.color_ramp.elements] == [.52, .60]: nd.color_ramp.elements[1].position = 1.0; nd.color_ramp.elements[0].position = .97; nd.name = "dry"
        elif nd.type == 'VALTORGB' and abs(nd.color_ramp.elements[0].color[0] - .42) < .01: nd.color_ramp.elements[0].color = (.25, .25, .25, 1)
    assert "dry" in bpy.data.materials["concrete"].node_tree.nodes
    for nd in bpy.data.materials["poster"].node_tree.nodes:
        if nd.type == 'EMISSION': nd.name = "ad"
    S.SKY["storm"] = ([(0.48, (20, 22, 44)), (0.52, (66, 56, 104)), (0.58, (34, 50, 116)), (0.75, (16, 28, 76)), (1.0, (6, 10, 34))], ((70, 90, 150), (14, 20, 50)), 1.6)
    sb = S.SetBuilder(3); sb.street(); x, i, nums = -38.0, 0, iter(range(3, 99, 2)); br = ["brick_red", "brick_brown", "brick_red", "brick_dark"]
    while x < 46.0:
        n = next(nums)
        if -45 < x < 29: sb.house(x, 6.0, br[i % 4], door_bay=(0 if i % 2 == 0 else 2), number=n)
        x += 6.0; i += 1
    for lx in np.arange(-36, 40, 13.0) + 4.0:
        if -34 < lx < 32: sb.street_lamp(lx)
    for txt, dx, mat, col in (("Open", -1.14, "neon_pink", (1.0, 0.24, 0.14)), ("Caf\u00e9", 1.14, "neon_cyan", (0.36, 0.28, 1.0)), ("Books", -9.0, "neon_amber", (1.0, 0.55, 0.15))):
        sb.neon(txt, (4.0 + dx, S.YF + 0.08, 0.98), 0.26, mat, col, energy=16.0)
    ob = sb.build(); G.windows(ob["room"]); S.sky("storm"); S.moon(strength=0.55, color=(0.36, 0.52, 1.0)); return ob


G.street = street5


class Stage5(G.Stage):
    def __init__(self, *a, **k):
        super().__init__(*a, **k); Q.materials(); self.phone = Q.phone_mesh(); self.phone.use_fake_user = True; self.fixed = collection("Fixed")
        import film5_watched as V
        self.card = Q.cardboard(V.SIT + [.14, -.16], V.SYAW, V.g, self.fixed); self.umb = Q.umbrella(self.fixed); self.sheets = [P.mesh(f"sheet{i}", *Q.sheet_mesh(i), "paper", self.fixed) for i in range(13)]
        for o in self.sheets: o.modifiers.new("s", "SOLIDIFY").thickness = .0008
        mb = MB()
        for k_ in range(5): mb.box((.001 * (k_ % 2), .0015 * (k_ - 2), .0035 * k_), (.21, .297, .0030), "paper", rot=.02 * (k_ - 2))
        self.stack = mb.build("stack", self.fixed); self.stack.rotation_mode = 'QUATERNION'; self.seg = None

    def begin(self, sh):
        for ac in sh["actors"]: ac.setdefault("name", "x")
        base = dict(sh, lights=[{k: v for k, v in L.items() if k != "only"} for L in sh["lights"]]); super().begin(base); self.shot = sh; self.ph = [self._ob(f"phone{i}", self.phone) for i in range(len(sh["phones"]))]
        fc = bpy.data.collections["OnlyFigures"]; oc = bpy.data.collections.get("OnlyOne") or bpy.data.collections.new("OnlyOne")
        for o in (*self.ph, *self.umb, *self.sheets, self.stack, self.card):
            if o.name not in fc.objects: fc.objects.link(o)
        for o in list(oc.objects): oc.objects.unlink(o)
        if sh.get("src", sh["u"]) in (2, 3, 4, 5, 6):            # before the reveal the umbrella and its holder get street light only
            for o in [d["body"] for d in self.act if d["ac"]["name"] == "helper"] + list(self.umb):
                if o.name in fc.objects: fc.objects.unlink(o)
        for L, b in zip(sh["lights"], base["lights"]):
            L["_o"] = b["_o"]; lo = bpy.data.objects[b["_o"]]
            if L.get("only"):                                  # one light for one figure and the umbrella
                for o in [d["body"] for d in self.act if d["ac"]["name"] == L["only"]] + list(self.umb):
                    if o.name not in oc.objects: oc.objects.link(o)
                lo.light_linking.receiver_collection = oc

    @staticmethod
    def _k(o, p, q, i, n, seg=None, s=1.0):
        """as Stage._key, but never blurs from one crowd member into the next"""
        for d in (-1, 0, 1):
            j = min(max(i + d, 0), n - 1); j = j if seg is None or seg[j] == seg[i] else i
            o.location = p[j]; o.rotation_quaternion = q[j]; o.keyframe_insert("location", frame=1000 + d); o.keyframe_insert("rotation_quaternion", frame=1000 + d)
        o.scale = (s,) * 3

    def frame(self, i):
        sh = self.shot; n = sh["n"]
        super().frame(i)
        for d in self.act:                                     # hearts of the crowd: no streak between two people
            if "seg" in d["ac"] and d["ac"]["vis"][i]: fr = d["ac"]["fr"]; self._k(d["heart"], fr["P"] + fr["sp"] * (A.LS * .76 - .06), d["ac"]["qh"], i, n, d["ac"]["seg"])
        for p, o in zip(sh["phones"], self.ph):
            o.hide_render = bool(not p["vis"][i])
            if p["vis"][i]: self._k(o, p["p"], p["q"], i, n, p.get("seg"), 1.22); o.pass_index = int(round(100 * float(p["on"][i])))
        for o in self.umb: self._k(o, sh["umb"]["p"], sh["umb"]["q"], i, n)
        bpy.data.materials["umb_fabric"].node_tree.nodes["bsdf"].inputs["Emission Strength"].default_value = float(.008 if sh.get("src", sh["u"]) in (2, 3, 4, 5, 6) and not sh.get("flash") else .10)
        hid = sh.get("src", sh["u"]) in (2, 3, 4, 5, 6) and not sh.get("flash"); bpy.data.materials["umb_fabric"].node_tree.nodes["bsdf"].inputs["Base Color"].default_value = (*(np.array(Q.GREEN) * (.38 if hid else 1)), 1)      # in the shade until it matters
        for k, o in enumerate(self.sheets):
            T = sh["sheets"]; v = T is not None and T[k]["vis"][i]; o.hide_render = bool(not v)
            if v: self._k(o, T[k]["p"], T[k]["q"], i, n)
        v = sh["stack"] is not None and sh["stack"]["vis"][i]; self.stack.hide_render = bool(not v)
        if v: self._k(self.stack, sh["stack"]["p"], sh["stack"]["q"], i, n)
        bpy.context.scene.frame_set(1000)
