"""Props of film 5: the green umbrella, phones, sheets of paper, the cardboard."""
import bpy, math
import numpy as np
from bl import *
import props_v4 as U4, props_v12 as P

GREEN = (0.0, 0.27, 0.085)                                # emerald: nothing else in the film is green


def rounded(w, h, r, n=7):
    out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos(math.radians(a0 + 90 * k / (n - 1))), cy + r * math.sin(math.radians(a0 + 90 * k / (n - 1)))) for k in range(n)]
    return out


def materials():
    U4.materials(); m = bpy.data.materials["umb_fabric"]; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.name = "bsdf"
    b.inputs["Base Color"].default_value = (*GREEN, 1); b.inputs["Sheen Tint"].default_value = (.3, 1, .55, 1); b.inputs["Sheen Weight"].default_value = .15; b.inputs["Coat Weight"].default_value = .45; b.inputs["Coat Roughness"].default_value = .12
    b.inputs["Emission Color"].default_value = (0.0, .42, .13, 1); b.inputs["Emission Strength"].default_value = .10; b.inputs["Transmission Weight"].default_value = .05
    principled("ph_body", (.012, .012, .016), rough=.28, coat=.5, metal=.2); principled("ph_lens", (.004, .004, .006), rough=.05, coat=1.0)
    for nm, col in (("ph_screen", (.80, .90, 1.0)), ("ph_led", (.92, .96, 1.0))):
        m, nt, out = node_mat(nm); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); oi = nt.nodes.new("ShaderNodeObjectInfo")
        mu = math_node(nt, 'MULTIPLY', oi.outputs["Object Index"], .01 * (6.0 if nm == "ph_screen" else 62.0)); nt.links.new(mu, e.inputs[1])
        if nm == "ph_screen":                                # a soft picture, no app: lighter top, darker foot
            tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sp.inputs[0]); r = ramp(nt, math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', sp.outputs[2], 5.5), .5), [(.0, (.10, .16, .42)), (.35, (.35, .52, .95)), (.8, (.80, .90, 1.0))]); nt.links.new(r.outputs[0], e.inputs[0])
        nt.links.new(e.outputs[0], out.inputs[0])
    m, nt, out = node_mat("paper"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Roughness"].default_value = .55; b.inputs["Coat Weight"].default_value = .25; b.inputs["Coat Roughness"].default_value = .3
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sp.inputs[0])      # grey lines of writing, nothing to read
    ln = math_node(nt, 'GREATER_THAN', math_node(nt, 'SINE', math_node(nt, 'MULTIPLY', sp.outputs[1], 2 * math.pi / .021)), .35); inn = math_node(nt, 'MULTIPLY', math_node(nt, 'LESS_THAN', math_node(nt, 'ABSOLUTE', sp.outputs[0]), .078), math_node(nt, 'LESS_THAN', math_node(nt, 'ABSOLUTE', sp.outputs[1]), .118))
    nt.links.new(mix_col(nt, math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', ln, inn), .42), (.60, .61, .64), (.16, .17, .22)), b.inputs["Base Color"]); nt.links.new(b.outputs[0], out.inputs[0])
    m, nt, out = node_mat("cardboard"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Roughness"].default_value = .8; nz = noise(nt, world_pos(nt), 5, 5, .65); r = ramp(nt, nz.outputs["Fac"], [(.3, (.13, .070, .030)), (.75, (.30, .17, .080))]); nt.links.new(r.outputs[0], b.inputs["Base Color"]); nt.links.new(b.outputs[0], out.inputs[0])
    m, nt, out = node_mat("card_edge"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Roughness"].default_value = .85; b.inputs["Base Color"].default_value = (.36, .22, .11, 1); nt.links.new(b.outputs[0], out.inputs[0])


PW, PH, PT = .082, .168, .0105


def phone_mesh():
    """local: +Z up, -Y towards the owner (screen), +Y the back with camera and light"""
    mb = MB(); ol = rounded(PW, PH, .013); n = len(ol); V = [(x, -PT / 2, z) for x, z in ol] + [(x, PT / 2, z) for x, z in ol]
    mb.add(V, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)], "ph_body")
    s = rounded(PW - .008, PH - .008, .010); mb.add([(x, -PT / 2 - .0006, z) for x, z in s], [tuple(range(n))[::-1]], "ph_screen")
    for z in (.058, .032): mb.cyl((.022, PT / 2 - .001, z), (.022, PT / 2 + .003, z), .0095, "ph_lens", 16)
    mb.cyl((-.004, PT / 2 - .001, .058), (-.004, PT / 2 + .0022, .058), .0072, "ph_led", 16)
    me = bpy.data.meshes.new("phone"); me.from_pydata(mb.V, [], mb.F); me.update()
    for m in mb.mats: me.materials.append(bpy.data.materials[m])
    me.polygons.foreach_set("material_index", np.array([a for a, _ in mb.M], np.int32)); return me


def sheet_mesh(seed, bend=.012, w=.21, h=.297, nx=6, ny=8):
    """one A4 sheet, slightly curled; corners up when it lies"""
    r = np.random.default_rng(seed); a, b, c = r.uniform(-1, 1, 3); V, F = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = (i / nx - .5) * w, (j / ny - .5) * h; u, v = 2 * i / nx - 1, 2 * j / ny - 1; V.append((x, y, bend * (.45 * a * u * v + .5 * abs(b) * v ** 4 + .4 * abs(c) * (u * v > .5) * (u * v - .5)) + .001))
    for j in range(ny):
        for i in range(nx): k = j * (nx + 1) + i; F.append((k, k + 1, k + nx + 2, k + nx + 1))
    return V, F


def cardboard(o, yaw, z, coll):
    """a flattened box: two overlapping panels and a flap"""
    mb = MB(); rot = math.radians(yaw)
    for (x, y), (w, d), dz, a in (((.10, .02), (1.02, .80), .006, .05), ((-.32, -.10), (.55, .66), .013, -.12)):
        c, s = math.cos(rot), math.sin(rot); mb.box((o[0] + x * c - y * s, o[1] + x * s + y * c, z + dz), (w, d, .009), "cardboard", rot=rot + a)
    ob = mb.build("cardboard", coll, bevel=.0015); return ob


def umbrella(coll):
    """umbrella parts under one parent"""
    ob = U4.build("umb5", coll); return list(ob.values())
