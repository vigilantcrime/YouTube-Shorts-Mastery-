"""Phone, party things, the room behind the window and the materials of film 3."""
import bpy, math, os
import numpy as np, cv2
from bl import *
import props_v12 as P
from film3_missed_calls import PW, PL, PT

JADE = (0.115, 0.44, 0.27)                      # the window's own colour: nothing else in the film is green


def screen_image():
    """an incoming call: a white handset with two arcs on a blue field (no real app, no name)"""
    W, H = 512, 1004; S = 2; im = np.zeros((H * S, W * S, 3), np.float32); y = np.linspace(0, 1, H * S)[:, None, None]
    im[:] = np.array((.26, .56, 1.0)) * (1 - y) + np.array((.34, .28, .92)) * y
    def glyph(cx, cy, r, ang, col, arcs=False):
        m = np.zeros(im.shape[:2], np.uint8); c = (int(cx * S), int(cy * S)); R = int(r * S)
        cv2.ellipse(m, c, (R, R), ang, 28, 152, 255, int(R * .30), cv2.LINE_AA)
        for a in (28, 152):
            t = math.radians(a + ang); e = np.array([math.cos(t), math.sin(t)]); q = np.array(c) + e * R; n = np.array([-e[1], e[0]]) ; rad = e
            p = np.array([q + rad * R * .02, q - rad * R * .34]).astype(int); cv2.line(m, tuple(p[0]), tuple(p[1]), 255, int(R * .42), cv2.LINE_AA)
        a = m[..., None] / 255.0; im[:] = im * (1 - a) + np.array(col) * a
    glyph(300, 316, 150, 45, (1, 1, 1))
    for r in (92, 148):
        m = np.zeros(im.shape[:2], np.uint8); cv2.ellipse(m, (276 * S, 352 * S), (r * S, r * S), 0, -82, -8, 255, 24 * S, cv2.LINE_AA); a = m[..., None] / 255.0; im[:] = im * (1 - a) + a
    for cx, col in ((140, (1.0, .20, .16)), (372, (1.0, 1.0, 1.0))):          # refuse / answer
        m = np.zeros(im.shape[:2], np.uint8); cv2.circle(m, (cx * S, 800 * S), 74 * S, 255, -1, cv2.LINE_AA); a = m[..., None] / 255.0; im[:] = im * (1 - a) + np.array(col) * a
        glyph(cx, 800 - (10 if cx > 200 else -14), 34, 0 if cx > 200 else 180, (.10, .30, .95) if cx > 200 else (1, 1, 1))
    im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA); lin = np.where(im <= .04045, im / 12.92, ((im + .055) / 1.055) ** 2.4)
    I = bpy.data.images.new("screen", W, H, float_buffer=True); I.colorspace_settings.name = "Non-Color"; I.pixels.foreach_set(np.dstack([lin, np.ones((H, W))])[::-1].astype(np.float32).ravel()); I.pack() if False else None; return I


def val(nt, name, v=0.0):
    n = nt.nodes.new("ShaderNodeValue"); n.name = name; n.outputs[0].default_value = v; return n.outputs[0]


def materials():
    P.materials(); L = lambda c: tuple(((x / 255) / 12.92) if x / 255 <= .04045 else (((x / 255) + .055) / 1.055) ** 2.4 for x in c)
    principled("phone_body", (.010, .011, .016), rough=.22, metal=.6, coat=.7, coat_r=.06); principled("phone_back", (.030, .034, .055), rough=.30, metal=.5, coat=.5)
    principled("lens", (.004, .004, .006), rough=.05, coat=1.0)
    for nm in ("phone_screen", "phone_screen_old"):
        m, nt, out = node_mat(nm); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value = (.004, .005, .009, 1); b.inputs["Roughness"].default_value = .34; b.inputs["Specular IOR Level"].default_value = 0.0; b.inputs["IOR"].default_value = 1.0; b.inputs["Coat Weight"].default_value = 0.0
        if nm == "phone_screen":
            tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = screen_image(); uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"; nt.links.new(uv.outputs[0], tx.inputs[0]); nt.links.new(tx.outputs[0], b.inputs["Emission Color"])
        else: b.inputs["Emission Color"].default_value = (.35, .5, 1, 1)
        nt.links.new(val(nt, "on"), b.inputs["Emission Strength"]); nt.links.new(b.outputs[0], out.inputs[0])
    principled("paper", (.80, .76, .68), rough=.7); principled("paper_edge", (.62, .58, .50), rough=.8); principled("clip", (.30, .16, .07), rough=.5, coat=.3); principled("leather", (.105, .042, .020), rough=.38, coat=.45, coat_r=.2); principled("tie", (.30, .018, .020), rough=.5, sheen=.3)
    principled("cup_red", (.55, .020, .016), rough=.35, coat=.4); principled("cup_in", (.75, .70, .64), rough=.5)
    principled("cone_red", (.60, .030, .022), rough=.45, coat=.3); principled("cone_violet", (.16, .055, .55), rough=.45, coat=.3); principled("cone_dot", (.95, .62, .16), rough=.4)
    for nm, c in (("b_amber", (255, 170, 60)), ("b_red", (255, 60, 50)), ("b_violet", (150, 90, 255)), ("b_blue", (70, 120, 255))):
        principled(nm, L(c), rough=.3, emit=L(c), es=7.0)
    # the room: jade paper that glows with the lamp; 'den' = how much life is in that window
    for nm, base, es in (("den_wall", (.060, .115, .085), .30), ("den_trim", (.30, .26, .20), .0), ("den_shade", (.03, .30, .15), 2.6), ("den_curtain", (.030, .170, .100), .16)):
        m, nt, out = node_mat(nm); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value = (*base, 1); b.inputs["Roughness"].default_value = .75; b.inputs["Emission Color"].default_value = (*JADE, 1); pos = world_pos(nt); k = val(nt, "den")
        if nm == "den_wall":
            sx = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(pos, sx.inputs[0]); st = math_node(nt, 'SINE', math_node(nt, 'MULTIPLY', sx.outputs[0], 62.0)); f = math_node(nt, 'MULTIPLY_ADD', st, .10); f.node.inputs[2].default_value = .9
            d = nt.nodes.new("ShaderNodeVectorMath"); d.operation = 'DISTANCE'; nt.links.new(pos, d.inputs[0]); d.inputs[1].default_value = (4.6, 7.4, 1.7); g = math_node(nt, 'DIVIDE', 1.0, math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', d.outputs["Value"], .9), .55)); k = math_node(nt, 'MULTIPLY', k, math_node(nt, 'MULTIPLY', f, g))
            mc = mix_col(nt, math_node(nt, 'MULTIPLY', st, .5), base, tuple(x * 1.25 for x in base)); nt.links.new(mc, b.inputs["Base Color"])
        nt.links.new(math_node(nt, 'MULTIPLY', k, es), b.inputs["Emission Strength"]); nt.links.new(b.outputs[0], out.inputs[0])
    principled("sofa", (.150, .048, .030), rough=.8, sheen=.6); principled("den_floor", (.13, .070, .035), rough=.45, coat=.2); principled("wood_dark", (.055, .026, .014), rough=.4, coat=.4)
    principled("draw_line", (.02, .04, .16), rough=.8); principled("draw_red", (.6, .01, .02), rough=.8); principled("rug", (.22, .05, .035), rough=.95)


def _uv(me, uv):
    l = me.uv_layers.new(name="UVMap"); idx = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", idx); l.data.foreach_set("uv", uv[idx].astype(np.float32).ravel())


def slab(w, h, r, n=8):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a0 + 90 * k / n)), cy + r * math.sin(math.radians(a0 + 90 * k / n))) for k in range(n + 1)]
    return np.array(pts)


def phone(name, coll, screen="phone_screen"):
    """local x = width, y = long axis, z = out of the screen"""
    o = slab(PW, PL, .020); n = len(o); t = PT / 2; e = .0035; f = lambda s: o * (1 - np.array([2 * s / PW, 2 * s / PL])); rings = [(f(e), -t), (o, -t + e), (o, t - e), (f(e), t)]
    V = [(*p, z) for r, z in rings for p in r]; F = [tuple(range(n))[::-1], tuple(3 * n + i for i in range(n))] + [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(3) for i in range(n)]
    b = P.mesh(name, V, F, "phone_body", coll, smooth=False); b.data.materials.append(bpy.data.materials["phone_back"]); b.data.polygons[0].material_index = 1
    s = slab(PW - .013, PL - .013, .014); sc = P.mesh(name + "_s", [(*p, t + .0006) for p in s], [tuple(range(len(s)))], screen, coll, smooth=False); _uv(sc.data, s / [PW - .013, PL - .013] + .5); sc.parent = b
    V, F = P.lathe([(0, -t - .004), (.011, -t - .004), (.012, -t)], 20); c = P.mesh(name + "_l", [(x - PW * .28, y + PL * .38, z) for x, y, z in V], F, "lens", coll); c.parent = b; return b


def _mb(name, coll, build, bevel=0.0):
    m = MB(); build(m); o = m.build(name, coll, bevel=bevel); o.rotation_mode = 'QUATERNION'; return o


def papers(name, coll):
    rng = np.random.default_rng(2)
    def b(m):
        m.box((0, 0, -.036), (.25, .31, .008), "clip")
        for k in range(7): m.box((*rng.uniform(-.006, .006, 2), -.027 + k * .0085), (.225, .285, .0075), "paper" if k % 2 == 0 else "paper_edge", rot=rng.uniform(-.05, .05))
    return _mb(name, coll, b, .001)


def case(name, coll):
    """briefcase, handle in the fist: local z = to the side, y = up"""
    def b(m):
        m.box((0, -.205, 0), (.36, .26, .095), "leather"); m.box((0, -.135, 0), (.366, .010, .101), "wood_dark")
        for s in (-1, 1): m.box((s * .10, -.135, .050), (.035, .040, .010), "brass"); m.cyl((s * .055, -.076, 0), (s * .055, -.020, 0), .009, "leather")
        m.cyl((-.062, -.018, 0), (.062, -.018, 0), .0125, "leather")
    return _mb(name, coll, b, .006)


def cup(name, coll):
    V, F = P.lathe([(0, -.055), (.029, -.055), (.041, .050), (.043, .054), (.040, .054), (.029, -.045), (0, -.045)], 28); return P.mesh(name, V, F, "cup_red", coll)


def cone(name, coll, mat):
    V, F = P.lathe([(0, -.002), (.088, -.012), (.094, .000), (.050, .110), (.006, .215), (0, .217)], 36); o = P.mesh(name, V, F, mat, coll); m = MB(); m.sphere((0, 0, .222), .024, "cone_dot", 14, 9)
    for k in range(9): a = k * 2.4; z = .03 + .017 * k; r = .087 * (1 - z / .222) + .003; m.sphere((r * math.cos(a), r * math.sin(a), z), .009, "cone_dot", 8, 6)
    b = m.build(name + "_d", coll); b.parent = o; return o


def tie(name, coll):
    """lies on the chest; local x forward, z up (chest frame), origin at the shoulders"""
    Y = [(.018, .0), (.024, -.030), (.014, -.045), (.030, -.250), (.0, -.290)]; V, F = [], []
    for w, z in Y: V += [(math.sqrt(max(.094 ** 2 - w * w, 0)) + dx, s * w, z) for s, dx in ((-1, .004), (0, .012), (1, .004))]
    for i in range(len(Y) - 1): F += [(3 * i + j, 3 * i + 3 + j, 3 * i + 4 + j, 3 * i + 1 + j) for j in (0, 1)]
    return P.mesh(name, V, F, "tie", coll, smooth=False)


def string_lights(coll, x, y):
    """two strings of coloured bulbs over the party"""
    m = MB(); rng = np.random.default_rng(1); c = ["b_amber", "b_red", "b_violet", "b_blue"]
    for j, (yy, z0, ph) in enumerate(((y + 1.05, 2.62, 0), (y + 1.75, 2.80, 1))):
        X = np.linspace(x - 3.2, x + 3.2, 65); z = z0 - .30 * np.abs(np.sin((X - x) * 1.35 + ph)) ** 1.0; q = np.stack([X, 0 * X + yy, z0 - .26 + .26 * np.cos((X - x) * 2.6 + ph)], 1)
        for a, b in zip(q[:-1], q[1:]): m.cyl(a, b, .006, "iron", 6, caps=False)
        for i in range(2, 64, 5): m.cyl(q[i], q[i] - [0, 0, .035], .012, "iron", 8); m.sphere(q[i] - [0, 0, .068], .036, c[(i // 5 + j) % 4], 14, 9)
    return m.build("strings", coll)


def den(coll, YF, W, g, seat):
    """the room: jade wallpaper, a sofa for two, a lamp with a jade shade, a child's drawing of the two of them"""
    m = MB(); x0, x1, y0, y1, zt = 1.70, 5.32, YF + .35, 8.45, 2.62
    m.quad((x0, y1, g), (x1, y1, g), (x1, y1, zt), (x0, y1, zt), "den_wall"); m.quad((x1, y0, g), (x1, y1, g), (x1, y1, zt), (x1, y0, zt), "den_wall"); m.quad((x0, y1, g), (x0, y0, g), (x0, y0, zt), (x0, y1, zt), "den_wall")
    m.quad((x0, y1, zt), (x1, y1, zt), (x1, y0, zt), (x0, y0, zt), "den_trim"); m.quad((x0, YF - .02, g + .004), (x1, YF - .02, g + .004), (x1, y1, g + .004), (x0, y1, g + .004), "den_floor"); m.box(((x0 + x1) / 2, y1 - .015, g + .07), (x1 - x0, .03, .14), "den_trim"); m.box((3.9, 6.75, g + .008), (2.0, 1.1, .012), "rug")
    for s, xc in ((-1, W[0] + .075), (1, W[1] - .075)):            # curtains, gathered at the sides
        for k in range(5): m.cyl((xc + (k - 2) * .040, YF + .42 + .018 * (k % 2), W[2] - .12), (xc + (k - 2) * .034, YF + .42 + .018 * (k % 2), W[3] + .10), .028, "den_curtain", 12)
    m.cyl((W[0] - .1, YF + .42, W[3] + .11), (W[1] + .1, YF + .42, W[3] + .11), .014, "brass", 10)
    den_ = m.build("set_den", coll)
    s = MB(); cx = 3.905; w = 1.52; s.box((cx, 7.02, seat - .085), (w - .22, .62, .17), "sofa"); s.box((cx, 7.02, g + .13), (w - .06, .60, .16), "sofa"); s.box((cx, 7.42, g + .42), (w, .22, .78), "sofa")
    for q in (-1, 1): s.box((cx + q * (w / 2 - .02), 7.07, g + .33), (.16, .74, .52), "sofa"); s.box((cx + q * (w / 2 - .10), 6.80, g + .03), (.05, .05, .06), "wood_dark")
    s.box((cx, 6.73, seat - .085), (.012, .02, .15), "wood_dark"); s.build("set_sofa", coll, bevel=.035, bevel_seg=4)
    l = MB(); lx, ly = 4.66, 7.72; l.cyl((lx, ly, g), (lx, ly, g + .03), .13, "brass", 24); l.cyl((lx, ly, g), (lx, ly, 1.66), .012, "brass", 10); l.sphere((lx, ly, 1.72), .045, "den_shade", 12, 8); l.cyl((5.0, 6.62, g), (4.93, 7.02, .98), .013, "wood_dark", 10); l.cyl((4.925, 7.04, .985), (4.915, 6.93, 1.02), .015, "wood_dark", 10); l.build("set_lampstand", coll)
    V, F = P.lathe([(.205, -.13), (.120, .13)], 40); V2, F2 = P.lathe([(.120, .13), (.206, -.13)], 40); P.mesh("set_shade", [(x + lx, y + ly, z + 1.74) for x, y, z in V], F, "den_shade", coll)
    d = MB(); px, pz, py = 3.72, 1.86, y1 - .03; d.box((px, py, pz), (.56, .035, .46), "wood_dark"); d.box((px, py - .020, pz), (.48, .012, .38), "paper")            # the drawing
    def man(x, h, armr, arml):
        y = py - .030; b = pz - .15; r = h * .13; hd = b + h - r; c = lambda a, q: d.cyl((a[0], y, a[1]), (q[0], y, q[1]), .0055, "draw_line", 8); d.cyl((x, y, hd), (x, y - .003, hd), r, "draw_line", 24); d.cyl((x, y - .003, hd), (x, y - .005, hd), r * .74, "paper", 24); c((x, hd - r), (x, b + h * .40)); c((x, b + h * .40), (x - h * .12, b)); c((x, b + h * .40), (x + h * .12, b)); c((x, b + h * .64), armr); c((x, b + h * .64), arml)
    hand = (px + .015, pz - .055); man(px - .10, .30, (px - .185, pz - .03), hand); man(px + .10, .19, (px + .165, pz - .02), hand)
    hv = [(16 * math.sin(t) ** 3, 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)]; d.add([(px + .06 + a * .0022, py - .032, pz + .125 + b * .0022) for a, b in hv], [tuple(range(40))], "draw_red"); d.build("set_drawing", coll)


def door_leaf(coll, D, g):
    m = MB(); w = D[1] - D[0] - .02; h = D[2] - g - .02; m.box((w / 2, 0, h / 2), (w, .05, h), "wood_door")
    for z, q in ((.52, .62), (1.42, .86)): m.box((w / 2, -.028, z), (w - .26, .014, q), "wood_door"); m.box((w / 2, -.036, z), (w - .36, .012, q - .10), "wood_door")
    for s in (-1, 1): m.sphere((w - .09, s * .058, 1.05), .034, "brass", 16, 10); m.cyl((w - .09, 0, 1.05), (w - .09, s * .05, 1.05), .014, "brass", 10)
    o = m.build("set_doorleaf", coll, bevel=.005); o.rotation_mode = 'QUATERNION'; return o


BUILD = {"phone": lambda n, c: phone(n, c), "phone_old": lambda n, c: phone(n, c, "phone_screen_old"), "papers": papers, "case": case, "cup": cup, "cone_red": lambda n, c: cone(n, c, "cone_red"), "cone_violet": lambda n, c: cone(n, c, "cone_violet")}
