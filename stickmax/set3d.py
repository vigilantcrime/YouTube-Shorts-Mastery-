"""StickMax 3D street set: rainy-night brownstone street with stoops, iron
railings, wet asphalt, street lamps and a bus stop.  Z is up, metres.

Layout: road for y < 0, curb at y = 0, sidewalk top at z = SW (y 0..YF),
building fronts at y = YF facing -y.  The camera usually sits on the road
looking +y.
"""
import bpy, math, os
import numpy as np
from mathutils import Vector
from bl import *

SW = 0.15          # sidewalk top
YF = 5.5           # facade plane
FLOOR0 = 1.65      # parlour floor level (top of stoop)
FH = 3.1           # floor height
NFLOOR = 4
TOP = FLOOR0 + FH * NFLOOR

LIN = lambda c: tuple(((x / 255) / 12.92) if x / 255 <= 0.04045 else (((x / 255) + 0.055) / 1.055) ** 2.4 for x in c)


# ------------------------------------------------------------------ materials
def mat_brick(name, c1, c2, mortar=(150, 140, 128)):
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    pos = world_pos(nt)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(pos, sep.inputs[0])
    hx = math_node(nt, 'ADD', sep.outputs[0], sep.outputs[1])
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(hx, comb.inputs[0]); nt.links.new(sep.outputs[2], comb.inputs[1])
    br = nt.nodes.new("ShaderNodeTexBrick")
    nt.links.new(comb.outputs[0], br.inputs["Vector"])
    br.inputs["Color1"].default_value = (*LIN(c1), 1)
    br.inputs["Color2"].default_value = (*LIN(c2), 1)
    br.inputs["Mortar"].default_value = (*LIN(mortar), 1)
    br.inputs["Scale"].default_value = 2.3
    br.inputs["Mortar Size"].default_value = 0.012
    br.inputs["Mortar Smooth"].default_value = 0.3
    br.inputs["Bias"].default_value = 0.0
    br.inputs["Brick Width"].default_value = 0.5
    br.inputs["Row Height"].default_value = 0.17
    br.offset = 0.5
    # dirt / variation
    nz = noise(nt, pos, 0.6, 5, 0.6)
    dirt = ramp(nt, nz.outputs["Fac"], [(0.35, (0.55, 0.55, 0.55)), (0.75, (1, 1, 1))])
    mul = nt.nodes.new("ShaderNodeMix"); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'
    mul.inputs[0].default_value = 1.0
    nt.links.new(br.outputs["Color"], mul.inputs[6]); nt.links.new(dirt.outputs[0], mul.inputs[7])
    nt.links.new(mul.outputs[2], b.inputs["Base Color"])
    # wet streaks: lower roughness
    st = noise(nt, pos, 3.0, 3, 0.5)
    rr = ramp(nt, st.outputs["Fac"], [(0.3, (0.35, 0.35, 0.35)), (0.7, (0.75, 0.75, 0.75))])
    nt.links.new(rr.outputs[0], b.inputs["Roughness"])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.6
    bump.inputs["Distance"].default_value = 0.01
    nt.links.new(br.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def mat_stone(name, col, rough=0.6, nscale=4.0):
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    pos = world_pos(nt)
    nz = noise(nt, pos, nscale, 6, 0.6)
    c = ramp(nt, nz.outputs["Fac"], [(0.3, tuple(x * 0.72 for x in LIN(col))), (0.7, LIN(col))])
    nt.links.new(c.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 0.25
    b.inputs["Coat Roughness"].default_value = 0.25
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.25
    nz2 = noise(nt, pos, 40, 4, 0.6)
    nt.links.new(nz2.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def mat_wet_ground(name, col, groove=None, puddle=0.5, grain=60.0):
    """Wet asphalt / concrete: puddles become mirror-like."""
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    pos = world_pos(nt)
    nz = noise(nt, pos, 0.35, 6, 0.62)                 # puddle map
    pud = ramp(nt, nz.outputs["Fac"], [(puddle - 0.04, (0, 0, 0)), (puddle + 0.04, (1, 1, 1))])
    gr = noise(nt, pos, grain, 3, 0.7)                 # grain
    base = ramp(nt, gr.outputs["Fac"], [(0.3, tuple(x * 0.6 for x in LIN(col))), (0.75, LIN(col))])
    colr = mix_col(nt, pud.outputs[0], base.outputs[0], tuple(x * 0.55 for x in LIN(col)))
    if groove is not None:  # slab joints (concrete sidewalk)
        sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(pos, sep.inputs[0])
        comb = nt.nodes.new("ShaderNodeCombineXYZ")
        nt.links.new(sep.outputs[0], comb.inputs[0]); nt.links.new(sep.outputs[1], comb.inputs[1])
        br = nt.nodes.new("ShaderNodeTexBrick")
        nt.links.new(comb.outputs[0], br.inputs["Vector"])
        br.inputs["Scale"].default_value = 0.5 / groove
        br.inputs["Brick Width"].default_value = 0.5
        br.inputs["Row Height"].default_value = 0.5
        br.inputs["Mortar Size"].default_value = 0.006
        br.offset = 0.0
        br.inputs["Color1"].default_value = (1, 1, 1, 1); br.inputs["Color2"].default_value = (0.9, 0.9, 0.9, 1)
        br.inputs["Mortar"].default_value = (0.35, 0.35, 0.35, 1)
        mul = nt.nodes.new("ShaderNodeMix"); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'
        mul.inputs[0].default_value = 1.0
        nt.links.new(colr, mul.inputs[6]); nt.links.new(br.outputs["Color"], mul.inputs[7])
        colr = mul.outputs[2]
    nt.links.new(colr, b.inputs["Base Color"])
    rough = ramp(nt, pud.outputs[0], [(0.0, (0.42, 0.42, 0.42)), (1.0, (0.035, 0.035, 0.035))])
    nt.links.new(rough.outputs[0], b.inputs["Roughness"])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Distance"].default_value = 0.005
    inv = math_node(nt, 'SUBTRACT', 1.0, pud.outputs[0])
    st = math_node(nt, 'MULTIPLY', inv, 0.5)
    nt.links.new(st, bump.inputs["Strength"])
    nt.links.new(gr.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def mat_room(name, col, strength):
    """Window interior back wall: emissive with a soft ceiling-lamp gradient."""
    m, nt, out = node_mat(name)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*col, 1)
    pos = world_pos(nt)
    nz = noise(nt, pos, 1.2, 3, 0.5)
    r = ramp(nt, nz.outputs["Fac"], [(0.3, (0.45, 0.45, 0.45)), (0.7, (1, 1, 1))])
    s = math_node(nt, 'MULTIPLY', r.outputs[0], strength)
    nt.links.new(s, em.inputs["Strength"])
    nt.links.new(em.outputs[0], out.inputs[0])
    return m


def mat_glass(name):
    m, nt, out = node_mat(name)
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    gl = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = 0.04
    gl.inputs["Color"].default_value = (0.9, 0.92, 1.0, 1)
    fr = nt.nodes.new("ShaderNodeFresnel"); fr.inputs["IOR"].default_value = 1.5
    mx = nt.nodes.new("ShaderNodeMixShader")
    f2 = math_node(nt, 'ADD', fr.outputs[0], 0.12)
    nt.links.new(f2, mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def mat_emit(name, col, s):
    m, nt, out = node_mat(name)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*col, 1)
    em.inputs["Strength"].default_value = s
    nt.links.new(em.outputs[0], out.inputs[0])
    return m


def mat_poster(name):
    """Backlit advert: violet -> magenta -> orange gradient with a big sun disc."""
    m, nt, out = node_mat(name)
    em = nt.nodes.new("ShaderNodeEmission")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    g = ramp(nt, sep.outputs[2], [(0.0, LIN((255, 120, 40))), (0.35, LIN((255, 50, 110))),
                                  (0.7, LIN((120, 40, 200))), (1.0, LIN((30, 30, 120)))])
    # sun disc centred at (0.5, 0.42) in the panel's (y, z) generated coords
    vec = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(sep.outputs[1], vec.inputs[0]); nt.links.new(sep.outputs[2], vec.inputs[1])
    off = nt.nodes.new("ShaderNodeVectorMath"); off.operation = 'SUBTRACT'
    nt.links.new(vec.outputs[0], off.inputs[0]); off.inputs[1].default_value = (0.5, 0.40, 0)
    sc_ = nt.nodes.new("ShaderNodeVectorMath"); sc_.operation = 'MULTIPLY'
    nt.links.new(off.outputs[0], sc_.inputs[0]); sc_.inputs[1].default_value = (1.0, 1.6, 1)
    ln = nt.nodes.new("ShaderNodeVectorMath"); ln.operation = 'LENGTH'
    nt.links.new(sc_.outputs[0], ln.inputs[0])
    disc = ramp(nt, ln.outputs["Value"], [(0.24, (1, 1, 1)), (0.25, (0, 0, 0))])
    col = mix_col(nt, disc.outputs[0], g.outputs[0], LIN((255, 220, 140)))
    nt.links.new(col, em.inputs["Color"])
    em.inputs["Strength"].default_value = 3.2
    nt.links.new(em.outputs[0], out.inputs[0])
    return m


def make_materials():
    mat_brick("brick_red", (150, 52, 36), (118, 40, 30))
    mat_brick("brick_brown", (110, 62, 44), (88, 50, 38), (140, 130, 118))
    mat_brick("brick_dark", (92, 40, 34), (74, 34, 30))
    mat_stone("stone", (196, 176, 146))
    mat_stone("brownstone", (120, 82, 62), nscale=3)
    mat_stone("granite", (110, 110, 112), rough=0.5)
    principled("frame", LIN((205, 198, 182)), rough=0.45, coat=0.3)
    principled("wood_door", LIN((70, 22, 18)), rough=0.35, coat=0.6, coat_r=0.08)
    principled("iron", (0.012, 0.012, 0.013), rough=0.32, metal=0.85, coat=0.5, coat_r=0.05)
    principled("brass", LIN((200, 150, 70)), rough=0.25, metal=1.0)
    principled("dark", (0.01, 0.01, 0.012), rough=0.8)
    principled("curtain_a", LIN((150, 40, 40)), rough=0.8, sheen=0.5, emit=LIN((255, 140, 90)), es=0.6)
    principled("curtain_b", LIN((200, 190, 170)), rough=0.8, sheen=0.5, emit=LIN((255, 200, 150)), es=0.9)
    principled("room_side", LIN((120, 95, 80)), rough=0.8)
    mat_room("room_warm", LIN((255, 180, 110)), 3.2)
    mat_room("room_dim", LIN((255, 160, 100)), 0.9)
    mat_room("room_tv", LIN((120, 160, 255)), 1.6)
    mat_room("room_dark", LIN((40, 50, 70)), 0.04)
    mat_room("room_rose", LIN((255, 96, 150)), 1.8)       # pink lamp
    mat_room("room_teal", LIN((60, 210, 220)), 1.4)       # aquarium / teal lamp
    mat_room("room_violet", LIN((150, 90, 255)), 1.5)     # violet LED strip
    mat_emit("neon_pink", LIN((255, 40, 150)), 26.0)
    mat_emit("neon_cyan", LIN((40, 230, 255)), 22.0)
    mat_emit("neon_amber", LIN((255, 150, 40)), 22.0)
    mat_emit("stop_sign", LIN((40, 150, 255)), 6.0)
    mat_poster("poster")
    mat_glass("glass")
    mat_emit("lamp_glass", LIN((255, 196, 128)), 18.0)
    mat_emit("bulb", LIN((255, 210, 150)), 40.0)
    mat_wet_ground("asphalt", (34, 34, 38), puddle=0.48, grain=70)
    mat_wet_ground("concrete", (120, 116, 110), groove=1.5, puddle=0.56, grain=30)
    principled("paint_yellow", LIN((200, 160, 40)), rough=0.5)
    principled("shelter_metal", LIN((40, 42, 46)), rough=0.35, metal=0.7, coat=0.5)
    principled("bench_wood", LIN((110, 70, 45)), rough=0.5, coat=0.4)


# ------------------------------------------------------------------ helpers
def prism_x(mb, prof, xa, xb, mat):
    """Extrude a (y,z) polygon (CCW seen from +x) between x=xa and x=xb."""
    n = len(prof)
    V = [(xa, y, z) for y, z in prof] + [(xb, y, z) for y, z in prof]
    F = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        F.append((i, j, n + j, n + i))
    mb.add(V, F, mat)


def wall_with_openings(mb, x0, x1, z0, z1, y, depth, openings, mat):
    """Front wall face at plane y (facing -y) with rectangular holes + reveals."""
    xs = sorted(set([x0, x1] + [o[0] for o in openings] + [o[1] for o in openings]))
    zs = sorted(set([z0, z1] + [o[2] for o in openings] + [o[3] for o in openings]))
    for i in range(len(xs) - 1):
        for j in range(len(zs) - 1):
            cx, cz = (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2
            if any(o[0] < cx < o[1] and o[2] < cz < o[3] for o in openings):
                continue
            mb.quad((xs[i], y, zs[j]), (xs[i + 1], y, zs[j]), (xs[i + 1], y, zs[j + 1]), (xs[i], y, zs[j + 1]), mat)
    for (a, b, c, d) in openings:   # reveals
        yb = y + depth
        mb.quad((a, y, c), (a, yb, c), (b, yb, c), (b, y, c), mat)          # bottom
        mb.quad((a, y, d), (b, y, d), (b, yb, d), (a, yb, d), mat)          # top
        mb.quad((a, y, c), (a, y, d), (a, yb, d), (a, yb, c), mat)          # left
        mb.quad((b, y, c), (b, yb, c), (b, yb, d), (b, y, d), mat)          # right


class SetBuilder:
    def __init__(self, seed=3):
        self.rng = np.random.default_rng(seed)
        self.mb = {}
        self.lights = []      # (pos, color, energy, radius)
        self.area_lights = [] # (pos, rot_deg, color, energy, size)
        self.coll = collection("Set")
        self.texts = []
        self.neons = []

    def M(self, group):
        if group not in self.mb:
            self.mb[group] = MB()
        return self.mb[group]

    # ------------------------------------------------------------ windows
    def window(self, x, z0, w, h, lintel=True, room=None, curtains=True, bars=2):
        rng = self.rng
        y = YF
        mb = self.M("trim")
        # stone surround
        if lintel:
            mb.box((x, y - 0.04, z0 + h + 0.15), (w + 0.36, 0.16, 0.30), "stone")
            mb.box((x, y - 0.09, z0 + h + 0.33), (w + 0.52, 0.22, 0.07), "stone")
        mb.box((x, y - 0.06, z0 - 0.05), (w + 0.30, 0.20, 0.10), "stone")
        for s in (-1, 1):
            mb.box((x + s * (w / 2 + 0.06), y - 0.015, z0 + h / 2), (0.12, 0.05, h), "stone")
        # sash frames
        fm = self.M("frame")
        yf = y + 0.14
        t = 0.055
        fm.box((x, yf, z0 + t / 2), (w, 0.07, t), "frame")
        fm.box((x, yf, z0 + h - t / 2), (w, 0.07, t), "frame")
        fm.box((x - w / 2 + t / 2, yf, z0 + h / 2), (t, 0.07, h), "frame")
        fm.box((x + w / 2 - t / 2, yf, z0 + h / 2), (t, 0.07, h), "frame")
        fm.box((x, yf - 0.02, z0 + h * 0.5), (w, 0.08, 0.06), "frame")          # meeting rail
        for k in range(1, bars):
            fm.box((x - w / 2 + w * k / bars, yf + 0.01, z0 + h / 2), (0.035, 0.04, h), "frame")
        fm.box((x, yf + 0.01, z0 + h * 0.25), (w, 0.04, 0.035), "frame")
        fm.box((x, yf + 0.01, z0 + h * 0.75), (w, 0.04, 0.035), "frame")
        # glass
        g = self.M("glass")
        g.quad((x - w / 2, yf + 0.02, z0), (x + w / 2, yf + 0.02, z0), (x + w / 2, yf + 0.02, z0 + h),
               (x - w / 2, yf + 0.02, z0 + h), "glass")
        # room behind
        if room is None:
            room = rng.choice(["room_warm", "room_dim", "room_dark", "room_tv", "room_rose", "room_teal", "room_violet"],
                              p=[0.30, 0.16, 0.24, 0.08, 0.08, 0.07, 0.07])
        rm = self.M("room")
        d = 1.8
        yb = y + 0.35 + d
        rm.quad((x - w, yb, z0 - 0.3), (x + w, yb, z0 - 0.3), (x + w, yb, z0 + h + 0.4), (x - w, yb, z0 + h + 0.4), room)
        for s in (-1, 1):
            xx = x + s * w
            rm.quad((xx, y + 0.35, z0 - 0.3), (xx, yb, z0 - 0.3), (xx, yb, z0 + h + 0.4), (xx, y + 0.35, z0 + h + 0.4), "room_side")
        rm.quad((x - w, y + 0.35, z0 + h + 0.4), (x + w, y + 0.35, z0 + h + 0.4), (x + w, yb, z0 + h + 0.4), (x - w, yb, z0 + h + 0.4), "room_side")
        rm.quad((x - w, y + 0.35, z0 - 0.3), (x - w, yb, z0 - 0.3), (x + w, yb, z0 - 0.3), (x + w, y + 0.35, z0 - 0.3), "room_side")
        if room in ("room_warm", "room_dim") and rng.random() < 0.6:
            self.M("bulb").sphere((x + rng.uniform(-0.3, 0.3), y + 1.2, z0 + h + 0.25), 0.05, "bulb", 8, 6)
        if curtains and room != "room_dark":
            cm = "curtain_a" if rng.random() < 0.4 else "curtain_b"
            cw = w * rng.uniform(0.18, 0.34)
            for s in (-1, 1):
                xa = x + s * (w / 2 - cw / 2)
                rm.box((xa, y + 0.45, z0 + h / 2 + 0.1), (cw, 0.04, h + 0.2), cm)
        return room

    # ------------------------------------------------------------ house
    def house(self, x0, w=6.0, brick="brick_red", door_bay=0, number=None, garden=True):
        rng = self.rng
        bays = [x0 + w * f for f in (0.19, 0.5, 0.81)]
        ww = 1.0
        openings = []
        wins = []
        # garden level
        for i, bx in enumerate(bays):
            if i == door_bay:
                continue
            openings.append((bx - 0.45, bx + 0.45, 0.55, 1.35))
            wins.append(("g", bx, 0.55, 0.9, 0.8))
        # parlour
        for i, bx in enumerate(bays):
            if i == door_bay:
                openings.append((bx - 0.65, bx + 0.65, FLOOR0, FLOOR0 + 2.75))
            else:
                openings.append((bx - ww / 2, bx + ww / 2, FLOOR0 + 0.45, FLOOR0 + 2.65))
                wins.append(("p", bx, FLOOR0 + 0.45, ww, 2.2))
        for k in range(1, NFLOOR):
            zf = FLOOR0 + FH * k
            hh = 1.95 if k < NFLOOR - 1 else 1.7
            for bx in bays:
                openings.append((bx - ww / 2, bx + ww / 2, zf + 0.7, zf + 0.7 + hh))
                wins.append(("u", bx, zf + 0.7, ww, hh))
        wall = self.M("wall_" + brick)
        wall_with_openings(wall, x0, x0 + w, SW, TOP, YF, 0.35, [o for o in openings], brick)
        # garden level is brownstone rusticated band
        tr = self.M("trim")
        tr.box((x0 + w / 2, YF - 0.03, SW + 0.04), (w, 0.08, 0.08), "brownstone")
        for (kind, bx, z0, wdt, hgt) in wins:
            self.window(bx, z0, wdt, hgt, lintel=(kind != "g"), curtains=(kind != "g"), bars=2)
            if kind == "g":   # iron grille
                ir = self.M("iron")
                for k in range(7):
                    xx = bx - 0.4 + k * 0.8 / 6
                    ir.cyl((xx, YF - 0.06, 0.52), (xx, YF - 0.06, 1.42), 0.011, "iron", 6)
                ir.cyl((bx - 0.45, YF - 0.06, 1.0), (bx + 0.45, YF - 0.06, 1.0), 0.012, "iron", 6)
        # belt courses + cornice
        for k in range(1, NFLOOR):
            zf = FLOOR0 + FH * k
            tr.box((x0 + w / 2, YF - 0.04, zf + 0.1), (w, 0.1, 0.18), "stone")
        tr.box((x0 + w / 2, YF - 0.05, FLOOR0 - 0.05), (w, 0.12, 0.22), "stone")
        tr.box((x0 + w / 2, YF - 0.25, TOP + 0.45), (w, 0.5, 0.5), "stone")
        tr.box((x0 + w / 2, YF - 0.35, TOP + 0.72), (w, 0.72, 0.08), "stone")
        for k in range(int(w / 0.75)):
            xx = x0 + 0.375 + k * 0.75
            tr.box((xx, YF - 0.2, TOP + 0.05), (0.13, 0.36, 0.34), "stone")
        for k in range(int(w / 0.15)):
            xx = x0 + 0.075 + k * 0.15
            tr.box((xx, YF - 0.53, TOP + 0.66), (0.07, 0.06, 0.06), "stone")
        # door + stoop
        xd = bays[door_bay]
        self.door(xd, number)
        self.stoop(xd)
        if garden:
            self.area_fence(x0, x0 + w, xd)
        return bays

    def door(self, xd, number=None):
        y = YF
        dm = self.M("door")
        yd = y + 0.22
        for s in (-1, 1):
            cx = xd + s * 0.3
            dm.box((cx, yd, FLOOR0 + 1.1), (0.58, 0.07, 2.2), "wood_door")
            dm.box((cx, yd - 0.04, FLOOR0 + 1.55), (0.38, 0.03, 0.85), "frame")
            dm.box((cx, yd - 0.06, FLOOR0 + 1.55), (0.3, 0.02, 0.75), "room_warm")
            dm.box((cx, yd - 0.04, FLOOR0 + 0.5), (0.38, 0.04, 0.55), "wood_door")
            dm.sphere((xd + s * 0.07, yd - 0.06, FLOOR0 + 1.05), 0.03, "brass", 8, 6)
        # transom
        dm.box((xd, yd, FLOOR0 + 2.48), (1.2, 0.06, 0.48), "room_warm")
        dm.box((xd, yd - 0.03, FLOOR0 + 2.23), (1.3, 0.08, 0.06), "frame")
        # surround: pilasters + entablature
        tr = self.M("trim")
        for s in (-1, 1):
            tr.box((xd + s * 0.8, y - 0.08, FLOOR0 + 1.4), (0.26, 0.2, 2.8), "brownstone")
            tr.box((xd + s * 0.8, y - 0.1, FLOOR0 + 0.1), (0.34, 0.24, 0.2), "brownstone")
        tr.box((xd, y - 0.14, FLOOR0 + 3.0), (2.1, 0.32, 0.45), "brownstone")
        tr.box((xd, y - 0.22, FLOOR0 + 3.27), (2.35, 0.48, 0.1), "brownstone")
        # brass number
        if number is not None:
            self.texts.append((str(number), (xd, yd - 0.08, FLOOR0 + 2.36), 0.34))
        # sconce
        sx = xd + 1.15
        lm = self.M("lamp")
        lm.box((sx, y - 0.12, FLOOR0 + 1.85), (0.16, 0.16, 0.26), "lamp_glass")
        lm.box((sx, y - 0.12, FLOOR0 + 2.02), (0.22, 0.22, 0.06), "iron")
        lm.box((sx, y - 0.06, FLOOR0 + 1.85), (0.04, 0.1, 0.04), "iron")
        self.lights.append(((sx, y - 0.25, FLOOR0 + 1.85), (1.0, 0.62, 0.32), 22.0, 0.06))

    def stoop(self, xd):
        mb = self.M("stoop")
        n = 8
        rise = (FLOOR0 - SW) / n
        run = 0.3
        ylanding = YF - 1.3
        sw = 0.85
        mb.box((xd, (ylanding + YF) / 2, (SW + FLOOR0) / 2), (2 * sw, YF - ylanding, FLOOR0 - SW), "brownstone")
        for i in range(n):
            # i = 0 is the top step (next to the landing), i = n-1 the bottom one
            top = SW + (n - i) * rise
            yfront = ylanding - (i + 1) * run
            # step block from yfront to ylanding
            mb.box((xd, (yfront + ylanding) / 2, (SW + top) / 2), (2 * sw, ylanding - yfront, top - SW), "brownstone")
            mb.box((xd, yfront - 0.02, top - 0.025), (2 * sw + 0.02, 0.06, 0.05), "brownstone")
        ybot = ylanding - n * run
        # cheek walls
        for s in (-1, 1):
            xa, xb = xd + s * sw, xd + s * (sw + 0.24)
            if s < 0:
                xa, xb = xb, xa
            prof = [(ybot - 0.15, SW), (YF, SW), (YF, FLOOR0 + 0.5), (ylanding, FLOOR0 + 0.5), (ybot - 0.15, SW + 0.55)]
            prism_x(mb, prof, xa, xb, "brownstone")
            # iron railing
            ir = self.M("iron")
            xc = xd + s * (sw + 0.12)
            p0 = np.array([xc, ybot + 0.1, SW + 0.55 + 0.05])
            p1 = np.array([xc, ylanding, FLOOR0 + 0.5])
            r0 = p0 + [0, 0, 0.85]
            r1 = p1 + [0, 0, 0.85]
            ir.cyl(r0, r1, 0.028, "iron", 10)
            ir.cyl(r1, (xc, YF, FLOOR0 + 1.35), 0.028, "iron", 10)
            m = 16
            for k in range(m + 1):
                u = k / m
                a = p0 + (p1 - p0) * u
                ir.cyl(a, a + [0, 0, 0.85], 0.011, "iron", 6)
            # newel
            ir.cyl(p0 - [0, 0, 0.05], r0 + [0, 0, 0.05], 0.05, "iron", 12)
            ir.sphere(r0 + [0, 0, 0.13], 0.07, "iron", 12, 8)
            # curl at the bottom
            ir.cyl(r0 + [0, -0.02, -0.55], r0 + [0, 0.12, -0.1], 0.014, "iron", 6)

    def area_fence(self, x0, x1, xd):
        ir = self.M("iron")
        y = YF - 2.1
        segs = [(x0 + 0.05, xd - 1.1), (xd + 1.1, x1 - 0.05)]
        for a, b in segs:
            if b - a < 0.4:
                continue
            ir.cyl((a, y, SW + 0.9), (b, y, SW + 0.9), 0.02, "iron", 8)
            ir.cyl((a, y, SW + 0.12), (b, y, SW + 0.12), 0.015, "iron", 8)
            n = int((b - a) / 0.13)
            for k in range(n + 1):
                x = a + (b - a) * k / n
                ir.cyl((x, y, SW), (x, y, SW + 1.0), 0.01, "iron", 6)
                ir.sphere((x, y, SW + 1.02), 0.02, "iron", 6, 4)
            for x in (a, b):
                ir.cyl((x, y, SW), (x, y, SW + 1.05), 0.03, "iron", 8)
            # return to the facade
            for x in (a, b):
                ir.cyl((x, y, SW + 0.9), (x, YF, SW + 0.9), 0.018, "iron", 8)

    # ------------------------------------------------------------ street
    def street(self, x0=-70, x1=70):
        g = self.M("ground")
        g.box(((x0 + x1) / 2, YF / 2 + 0.25, SW / 2), (x1 - x0, YF - 0.5, SW), "concrete")
        g.box(((x0 + x1) / 2, 0.125, SW / 2 + 0.005), (x1 - x0, 0.25, SW + 0.01), "granite")
        g.quad((x0, -16, 0), (x1, -16, 0), (x1, 0, 0), (x0, 0, 0), "asphalt")
        g.quad((x0, YF, SW), (x1, YF, SW), (x1, YF + 30, SW), (x0, YF + 30, SW), "dark")
        for dy in (-7.08, -6.92):
            g.box(((x0 + x1) / 2, dy, 0.001), (x1 - x0, 0.1, 0.002), "paint_yellow")

    def street_lamp(self, x, y=0.65):
        lm = self.M("lamp")
        lm.cyl((x, y, SW), (x, y, SW + 0.5), 0.12, "iron", 14, r2=0.08)
        lm.cyl((x, y, SW + 0.5), (x, y, SW + 4.0), 0.06, "iron", 12, r2=0.045)
        lm.sphere((x, y, SW + 4.0), 0.07, "iron", 10, 6)
        lm.cyl((x, y, SW + 4.05), (x, y, SW + 4.15), 0.12, "iron", 12, r2=0.06)
        lm.cyl((x, y, SW + 4.15), (x, y, SW + 4.6), 0.11, "lamp_glass", 14, r2=0.16)
        lm.cyl((x, y, SW + 4.6), (x, y, SW + 4.72), 0.2, "iron", 14, r2=0.05)
        lm.sphere((x, y, SW + 4.78), 0.04, "iron", 8, 5)
        self.lights.append(((x, y, SW + 4.38), (1.0, 0.68, 0.38), 650.0, 0.12))

    def bus_stop(self, x, y=1.2, w=3.2, seat=0.40):
        sm = self.M("shelter")
        d = 1.4
        for sx in (-w / 2, w / 2):
            for sy in (0, d):
                sm.box((x + sx, y + sy, SW + 1.15), (0.07, 0.07, 2.3), "shelter_metal")
        sm.box((x, y + d / 2, SW + 2.33), (w + 0.3, d + 0.3, 0.07), "shelter_metal")
        sm.box((x, y + d, SW + 1.25), (w, 0.03, 1.9), "glass")
        sm.box((x - w / 2, y + d / 2, SW + 1.25), (0.03, d, 1.9), "glass")
        self.bench(x, y + d - 0.45, seat=seat)   # 0.40 m: thighs rest level on it
        # lit stop sign (blue) and a backlit advert panel closing the right end
        sm.box((x + w / 2 + 0.05, y + 0.05, SW + 2.0), (0.06, 0.5, 0.35), "stop_sign")
        ad = self.M("advert")
        ad.box((x + w / 2 - 0.02, y + d / 2 + 0.05, SW + 1.12), (0.05, 1.1, 1.55), "poster")
        sm.box((x + w / 2 - 0.02, y + d / 2 + 0.05, SW + 1.92), (0.08, 1.18, 0.06), "shelter_metal")
        sm.box((x + w / 2 - 0.02, y + d / 2 + 0.05, SW + 0.32), (0.08, 1.18, 0.06), "shelter_metal")
        # its light: a soft area light on each face so the spill is clean
        for sgn in (-1, 1):
            self.area_lights.append(((x + w / 2 - 0.02 + sgn * 0.05, y + d / 2 + 0.05, SW + 1.12),
                                     (0, sgn * 90, 0), (1.0, 0.32, 0.55), 55.0, (1.55, 1.1)))

    def bench(self, x, y, w=2.0, seat=0.46):
        bm = self.M("bench")
        for k in range(4):
            bm.box((x, y - 0.18 + k * 0.12, SW + seat), (w, 0.1, 0.04), "bench_wood")
        for k in range(2):
            bm.box((x, y + 0.28, SW + seat + 0.18 + k * 0.14), (w, 0.03, 0.1), "bench_wood")
        for sx in (-w / 2 + 0.15, w / 2 - 0.15):
            bm.box((x + sx, y, SW + seat / 2), (0.05, 0.42, seat), "shelter_metal")
            bm.box((x + sx, y + 0.27, SW + seat + 0.25), (0.05, 0.04, 0.5), "shelter_metal")

    def neon(self, text, pos, size, mat, color, energy=40.0, bracket=False):
        """Glass-tube neon lettering (outline tubes) + a coloured point light."""
        self.neons.append((text, pos, size, mat, bracket))
        self.lights.append(((pos[0], pos[1] - 0.35, pos[2]), color, energy, 0.25))

    # ------------------------------------------------------------ finalize
    def build(self):
        objs = {}
        for name, mb in self.mb.items():
            bev = 0.012 if name in ("trim", "stoop", "frame", "door", "bench", "shelter") else 0.0
            objs[name] = mb.build("set_" + name, self.coll, bevel=bev)
        for i, (txt, pos, size) in enumerate(self.texts):
            cu = bpy.data.curves.new(f"num{i}", "FONT")
            cu.body = txt
            cu.size = size
            cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
            cu.extrude = 0.01
            ob = bpy.data.objects.new(f"num{i}", cu)
            ob.location = pos
            ob.rotation_euler = (math.pi / 2, 0, 0)
            ob.data.materials.append(bpy.data.materials["brass"])
            self.coll.objects.link(ob)
        for i, (txt, pos, size, mat, bracket) in enumerate(self.neons):
            cu = bpy.data.curves.new(f"neon{i}", "FONT")
            cu.body = txt
            cu.size = size
            cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
            cu.fill_mode = 'NONE'
            cu.bevel_depth = size * 0.022
            cu.bevel_resolution = 2
            fp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "video-engine", "fonts", "LibreBaskerville-Italic%5Bwght%5D.ttf")
            try:
                cu.font = bpy.data.fonts.load(fp, check_existing=True)
            except Exception:
                pass
            ob = bpy.data.objects.new(f"set_neon{i}", cu)
            ob.location = pos
            ob.rotation_euler = (math.pi / 2, 0, 0)
            ob.data.materials.append(bpy.data.materials[mat])
            self.coll.objects.link(ob)
            objs[f"neon{i}"] = ob
        lc = collection("SetLights")
        for i, (p, rot, c, e, size) in enumerate(self.area_lights):
            ld = bpy.data.lights.new(f"A{i}", "AREA")
            ld.shape = 'RECTANGLE'
            ld.size, ld.size_y = size
            ld.energy = e
            ld.color = c
            lo = bpy.data.objects.new(f"A{i}", ld)
            lo.location = p
            lo.rotation_euler = tuple(math.radians(a) for a in rot)
            lc.objects.link(lo)
        for i, (p, c, e, r) in enumerate(self.lights):
            ld = bpy.data.lights.new(f"L{i}", "POINT")
            ld.energy = e
            ld.color = c
            ld.shadow_soft_size = r
            lo = bpy.data.objects.new(f"L{i}", ld)
            lo.location = p
            lc.objects.link(lo)
        return objs


SKY = {
    "storm": ([(0.48, (40, 22, 40)), (0.52, (120, 60, 90)), (0.58, (40, 50, 110)), (0.75, (16, 26, 70)), (1.0, (6, 10, 34))],
              ((70, 90, 150), (14, 20, 50)), 1.6),
    "sunrise": ([(0.48, (90, 50, 50)), (0.52, (255, 140, 60)), (0.58, (255, 110, 110)), (0.72, (170, 110, 190)), (1.0, (50, 90, 190))],
                ((255, 200, 150), (200, 110, 150)), 2.6),
}


def _sky_col(nt, sep, tc, mode):
    stops, cl, strength = SKY[mode]
    r = ramp(nt, sep.outputs[2], [(p, LIN(c)) for p, c in stops])
    nz = noise(nt, tc.outputs["Generated"], 3.0, 8, 0.6)
    c = ramp(nt, nz.outputs["Fac"], [(0.4, LIN(cl[1])), (0.75, LIN(cl[0]))])
    hz = math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', sep.outputs[2], 0.5), 3.0)
    hz = math_node(nt, 'MINIMUM', math_node(nt, 'MAXIMUM', hz, 0.0), 1.0)
    return mix_col(nt, math_node(nt, 'MULTIPLY', hz, 0.55), r.outputs[0], c.outputs[0]), strength


def sky(mode="storm"):
    """World sky. mode 'storm', 'sunrise' or 'blend' (storm->sunrise driven by
    the value node named 'sunmix', 0..1, keyable)."""
    w = bpy.data.worlds.new("sky")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    if mode == "blend":
        fac = nt.nodes.new("ShaderNodeValue"); fac.name = "sunmix"; fac.outputs[0].default_value = 0.0
        a, sa = _sky_col(nt, sep, tc, "storm")
        b, sb = _sky_col(nt, sep, tc, "sunrise")
        col = mix_col(nt, fac.outputs[0], a, b)
        stren = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', fac.outputs[0], sb - sa), sa)
        nt.links.new(col, bg.inputs[0])
        nt.links.new(stren, bg.inputs[1])
    else:
        col, strength = _sky_col(nt, sep, tc, mode)
        nt.links.new(col, bg.inputs[0])
        bg.inputs[1].default_value = strength
    nt.links.new(bg.outputs[0], out.inputs[0])
    return w


SUN_ENERGY = 6.5        # full golden-hour sun (render_ep normalises by the max keyed energy)
SUN_ROT = (80.0, 0.0, -38.0)   # 10 deg above the horizon, from camera-left: rakes gold across the facades


def sun_light(keys, rot=SUN_ROT, color=(1.0, 0.58, 0.30)):
    """The sunrise sun.  keys: [(frame, energy), ...] (energy up to SUN_ENERGY).
    Must be named 'sun' -- render_ep derives its light states from it."""
    ld = bpy.data.lights.new("sun", "SUN")
    ld.color = color
    ld.angle = math.radians(2.5)
    ob = bpy.data.objects.new("sun", ld)
    ob.rotation_euler = tuple(math.radians(a) for a in rot)
    collection("SetLights").objects.link(ob)
    for f, e in keys:
        ld.energy = e
        ld.keyframe_insert("energy", frame=f)
    return ob


def key_sunmix(world, t0_frame, t1_frame):
    v = world.node_tree.nodes["sunmix"].outputs[0]
    v.default_value = 0.0; v.keyframe_insert("default_value", frame=t0_frame)
    v.default_value = 1.0; v.keyframe_insert("default_value", frame=t1_frame)


def moon(strength=0.25, color=(0.55, 0.65, 1.0), rot=(math.radians(55), 0, math.radians(200))):
    ld = bpy.data.lights.new("moon", "SUN")
    ld.energy = strength
    ld.color = color
    ld.angle = math.radians(3)
    ob = bpy.data.objects.new("moon", ld)
    ob.rotation_euler = rot
    collection("SetLights").objects.link(ob)
    return ob


NEONS = [  # text, x relative to x_offset (a garden-level window), material, light colour
    ("Open", -1.14, "neon_pink", (1.0, 0.16, 0.55)),
    ("Caf\u00e9", 1.14, "neon_cyan", (0.15, 0.85, 1.0)),
    ("Books", -9.0, "neon_amber", (1.0, 0.55, 0.15)),
]


def build_street(seed=3, bus_stop_x=None, x_offset=0.0, neon=True):
    """x_offset shifts houses and lamps (not the bus stop). Door pairs leave a
    7.5 m stoop-free gap centred on x = x_offset + 6k*2 (k integer)."""
    make_materials()
    sb = SetBuilder(seed)
    sb.street()
    bricks = ["brick_red", "brick_brown", "brick_red", "brick_dark"]
    x = -42.0 + x_offset
    i = 0
    nums = iter(range(3, 99, 2))
    while x < 42 + x_offset:
        sb.house(x, 6.0, bricks[i % 4], door_bay=(0 if i % 2 == 0 else 2), number=next(nums))
        x += 6.0
        i += 1
    for lx in np.arange(-36, 40, 13.0) + x_offset:
        sb.street_lamp(lx)
    if bus_stop_x is not None:
        sb.bus_stop(bus_stop_x)
    if neon:
        for txt, dx, mat, col in NEONS:
            sb.neon(txt, (x_offset + dx, YF + 0.08, 0.98), 0.26, mat, col, energy=30.0)
    objs = sb.build()
    return sb, objs


def render_setup(res=(720, 1280), spp=64, exposure=-2.0):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.cycles.samples = spp
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except (TypeError, ValueError):
        # Distribution builds may not ship OIDN. Keep the scene renderable.
        sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 3
    sc.cycles.transparent_max_bounces = 8
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 8.0
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = exposure
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_depth = '16'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.film_transparent = False
    return sc
