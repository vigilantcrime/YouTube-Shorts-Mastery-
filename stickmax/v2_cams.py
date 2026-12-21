# V2 shot list (exec'd by v2_strong_friend.py; names available there: M, V, Q, KAI_STAND, bt, ...)
# name, t0, (camera, location, target | [subjects], lens | {frame_cam kwargs}, f-stop), push, receivers (None = auto)
# subjects: (name, lowest point to keep: ankle|knee|P|chest|None, t_from, t_to)
_mid_mv = (M + V) / 2
_perp = np.array([0.30, -0.55]) / math.hypot(0.30, 0.55)          # street side of the M-V axis
_mid_qk = (Q + KAI_STAND) / 2
_all = 99.0
SHOT_LIST = [
    ("s01_hook", 0.0, ("c01", (5.95, -1.15, 1.25),
                       [("max", "P", 0, _all), ("ava", "P", 0, _all), ("leo", None, 0, _all)], {}, 2.8), 1.06, None),
    ("s02_touch", bt(5), ("c02", (6.95, 0.33, 1.45), [("max", "chest", 0, _all), ("ava", "chest", 0, _all)],
                          {"bottom": 0.12}, 2.0), 1.05, None),
    ("s03_bye", bt(10), ("c03", (5.0, -1.9, 1.25), [("max", "ankle", 0, _all), ("ava", "ankle", 0, _all),
                                                     ("leo", "P", 0, _all)], {}, 3.2), 1.04, None),
    ("s04_leo", bt(14), ("c04", (6.85, -0.75, 0.75), [("leo", "P", 0, _all), ("max", "P", 0, _all)], {}, 2.8), 1.05, None),
    ("s05_hands", bt(18), ("c05", (*(_mid_mv + _perp * 1.45), 1.15), [("max", "P", 0, _all), ("leo", "P", 0, _all)],
                           {}, 2.0), 1.05, None),
    ("s06_kai", bt(22), ("c06", (7.4, -1.4, 1.3), [("kai", "ankle", 0, _all), ("max", "ankle", 0, _all)], {}, 3.0), 1.04, None),
    ("s07_shoulders", bt(26), ("c07", (*(_mid_qk + np.array([0.95, -0.30]) * 1.5), 1.35),
                               [("max", "P", 0, _all), ("kai", "P", 0, _all)], {}, 2.2), 1.05, None),
    ("s08_alone", bt(30), ("c08", (6.9, 0.95, 1.55), [("max", "P", 0, _all), ("kai", "ankle", 0, _all)], {}, 3.5), 1.05, None),
    ("s09_walk", bt(35), ("c09", (8.6, -1.1, 1.0), [("max", "ankle", 0, _all)], {}, 2.8), 1.04, None),
    ("s10_sit", bt(40), ("c10", (7.55, 0.85, 0.95), [("max", "knee", 0, _all)], {}, 2.0), 1.05, None),
    ("s11_dark", bt(45), ("c11", (7.93, 1.48, 0.75), [("max", "knee", 0, _all)], {"bottom": 0.18}, 1.8), 1.06, None),
    ("s12_return", bt(50), ("c12", (8.8, -1.2, 1.05), [("ava", "ankle", 0, _all), ("max", "ankle", 0, _all)], {}, 3.0), 1.04, None),
    ("s13_hand", bt(54), ("c13", (7.85, 0.75, 1.05), [("max", "P", 0, _all), ("ava", "P", 0, _all)], {}, 2.2), 1.05, None),
    ("s14_end", bt(58), ("c14", (7.4, -2.4, 1.5), [("max", "ankle", 0, _all), ("ava", "ankle", 0, _all)],
                         {"lens_rng": (16, 30), "bottom": 0.2}, 3.5), 1.06, None),
]
