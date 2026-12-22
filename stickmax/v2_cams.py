# V2 shot list (exec'd by v2_strong_friend.py)
# name, t0, azimuth of the camera from the subjects (deg), height, lens mm,
# subjects [(name, lowest point to keep, from, to)], frame_cam kwargs, f-stop, push
_all = 99.0
def _s(*a): return [(n, low, 0, _all) for n, low in a]
kw_focus = {"s08_alone": "max"}
SHOT_LIST = [
    ("s01_hook",      bt(0),   -73, 1.05, 38, _s(("max", "ankle"), ("ava", "ankle"), ("kai", None)), dict(top=0.27, bottom=0.17, side_m=1.68), 3.2, 1.05),
    ("s02_touch",     bt(5),   -36, 1.25, 50, _s(("ava", "P"), ("max", "P")), dict(top=0.25, bottom=0.10, side_m=1.95), 2.2, 1.05),
    ("s03_bye",       bt(10), -143, 1.15, 28, _s(("ava", "ankle"), ("max", "knee"), ("leo", None)), dict(top=0.20, bottom=0.12), 4.0, 1.03),
    ("s04_leo",       bt(14),  -47, 1.00, 36, _s(("leo", "ankle"), ("max", "ankle")), dict(top=0.22, bottom=0.15), 3.2, 1.04),
    ("s05_hands",     bt(18),  -34, 1.00, 50, _s(("leo", "P"), ("max", "P")), dict(top=0.22, bottom=0.10), 2.2, 1.05),
    ("s06_kai",       bt(22),  -21, 1.15, 32, _s(("kai", "ankle"), ("max", "knee"), ("leo", None)), dict(top=0.22, bottom=0.12), 4.0, 1.04),
    ("s07_shoulders", bt(26),  -42, 1.20, 50, _s(("kai", "P"), ("max", "P")), dict(top=0.22, bottom=0.10), 2.2, 1.05),
    ("s08_alone",     bt(30),  -20, 1.10, 34, _s(("max", "P"), ("kai", None)), dict(top=0.22, bottom=0.10), 3.2, 1.05),
    ("s09_walk",      bt(35),  -97, 0.95, 48, _s(("max", "ankle")), dict(top=0.30, bottom=0.17), 2.8, 1.04),
    ("s10_sit",       bt(40), -130, 0.90, 50, _s(("max", "ankle")), dict(top=0.30, bottom=0.14), 2.2, 1.05),
    ("s11_dark",      bt(45),  -62, 0.62, 60, _s(("max", "knee")), dict(top=0.24, bottom=0.16), 2.0, 1.06),
    ("s12_return",    bt(49),  -97, 1.00, 42, _s(("max", "ankle"), ("ava", "ankle")), dict(top=0.20, bottom=0.17), 3.0, 1.04),
    ("s13_hand",      bt(54),  -97, 0.95, 50, _s(("max", "knee"), ("ava", "knee")), dict(top=0.24, bottom=0.14), 2.2, 1.05),
    ("s14_end",       bt(58),  -90, 1.05, 45, _s(("max", "ankle"), ("ava", "ankle")), dict(top=0.15, bottom=0.445), 3.2, 1.04),
]
