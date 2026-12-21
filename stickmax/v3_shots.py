# V3 shot list (exec'd by v3_day100.py; names from its namespace).
# entry: (name, t0, (camera, loc, target, lens, f-stop, focus distance or None), push)
C01 = ((D + 1.3, -2.4, 1.5), (D - 0.3, 1.9, 1.15), 30, 4.0, None)
SHOT_LIST = [
    # DAY 1 - hook: the cold figure on the stoop, the warm passer-by enters with his red umbrella
    ("s01_day1", 0.0, ("c01",) + C01, 1.05),
    ("s02_pass", CUT[68], ("c02", (S_X + 0.45, 0.35, 1.08), (S_X, 2.1, 1.3), 45, 2.0, None), 1.04),
    # DAY 12 - his face as he walks: a glance, nothing more
    ("s03_walker", CUT[72], ("c03", (D - 2.9, 0.65, 1.5), (D - 0.6, 1.3, 1.62), 40, 2.2, None), 1.05),
    ("s04_alone", CUT[76], ("c04", (S_X + 0.15, 0.75, 0.85), (S_X, 2.15, 1.2), 42, 2.0, None), 1.06),
    # DAY 47 - from behind him: the world walks by
    ("s05_behind", CUT[80], ("c05", (S_X + 0.2, 3.35, 2.0), (S_X + 0.5, 0.6, 1.0), 30, 4.0, None), 1.04),
    ("s06_curled", CUT[84], ("c06", (S_X + 0.55, 1.05, 1.0), (S_X, 1.95, 1.05), 55, 2.0, None), 1.05),
    # DAY 99 - the same shot as DAY 1 (repetition)
    ("s07_day99", CUT[88], ("c07",) + C01, 1.05),
    # DAY 100 - he stops in the silence and looks back
    ("s08_stop", CUT[92], ("c08", (D - 2.7, 0.05, 1.45), (D - 0.85, 1.45, 1.5), 34, 2.2, None), 1.06),
    # groove: the umbrella over him
    ("s09_umbrella", CUT[96], ("c09", (S_X + 0.05, 0.95, 0.95), (S_X, 2.1, 1.45), 34, 2.0, None), 1.05),
    ("s10_holds", CUT[100], ("c10", (D + 1.7, 0.55, 1.35), (D - 0.2, 1.9, 1.35), 30, 2.4, None), 1.04),
    ("s11_two", CUT[104], ("c11", (D, 0.15, 1.2), (D, 2.15, 1.3), 36, 2.4, None), 1.05),
    # the kick gap: his heart, the twist
    ("s12_heart", CUT[111], ("c12", (S_X + 0.3, 1.2, 1.25), (S_X, 2.2, 1.2), 50, 2.0, None), 1.06),
    # dawn: both under the umbrella
    ("s13_dawn", CUT[116], ("c13", (D + 0.7, -3.4, 2.3), (D - 0.1, 2.0, 1.25), 30, 4.0, None), 1.04),
]
