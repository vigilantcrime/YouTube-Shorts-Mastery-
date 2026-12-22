# V3 shot list (exec'd by v3_day100.py; names from its namespace).
# entry: (name, t0, (camera, loc, target, lens, f-stop, focus distance or None), push)
def aim(loc, az, dist, z):
    """target point at azimuth az (deg) and horizontal distance dist from loc, at height z"""
    a = np.radians(az)
    return (loc[0] + dist * float(np.cos(a)), loc[1] + dist * float(np.sin(a)), z)


L01 = (S_X - 1.7, 0.1, 1.4)
C01 = (L01, aim(L01, 32.5, 2.5, 1.28), 24, 2.8, 2.5)
L03 = (S_X - 2.54, 0.62, 1.50)      # only his feet are in frame: the walker glances at someone we don't see
L06 = (S_X + 1.12, 0.80, 0.98)
L08 = (S_X - 0.9, -1.30, 1.40)
L09 = (S_X - 1.3, -0.70, 1.35)
L10 = (S_X - 0.35, 0.55, 0.95)
L13 = (S_X - 0.35, 0.72, 1.10)
SHOT_LIST = [
    # DAY 1 - hook: the cold figure on the stoop, the warm passer-by comes up the street with his red umbrella
    ("s01_day1", 0.0, ("c01",) + C01, 1.03),
    ("s02_pass", CUT[68], ("c02", (S_X + 0.45, 0.35, 1.08), (S_X, 2.1, 1.26), 42, 2.0, None), 1.04),
    # DAY 12 - his face as he walks: a glance, nothing more
    ("s03_walker", CUT[72], ("c03", L03, aim(L03, 8.2, 2.4, 1.60), 38, 2.2, None), 1.02),
    ("s04_alone", CUT[76], ("c04", (S_X - 0.45, 0.70, 0.85), (S_X, 2.10, 1.10), 36, 2.0, None), 1.06),
    # DAY 47 - from behind him: the world walks by
    ("s05_behind", CUT[80], ("c05", (S_X + 0.2, 3.35, 2.0), (S_X + 0.33, 0.6, 1.0), 30, 4.0, None), 1.02),
    ("s06_curled", CUT[84], ("c06", L06, (S_X, 1.90, 1.03), 34, 2.0, None), 1.05),
    # DAY 99 - the same shot as DAY 1 (repetition)
    ("s07_day99", CUT[88], ("c07",) + C01, 1.03),
    # DAY 100 - he stops in the silence and looks back
    ("s08_stop", CUT[92], ("c08", L08, aim(L08, 78.2, 2.7, 1.36), 31, 2.4, None), 1.04),
    # groove: the umbrella over him
    ("s09_umbrella", CUT[96], ("c09", L09, aim(L09, 61.3, 2.7, 1.36), 26.5, 2.4, None), 1.02),
    # next bar: his heart ignites
    ("s10_ignite", CUT[100], ("c10", L10, aim(L10, 75.5, 1.4, 1.24), 33, 2.0, None), 1.05),
    # he sits down beside him
    ("s11_sit", CUT[104], ("c11", (S_X - 0.5, -0.80, 1.30), (D + 0.06, 1.9, 1.28), 32, 2.4, None), 1.04),
    ("s12_two", CUT[108], ("c12", (D + 0.1, -0.30, 1.12), (D + 0.01, 2.1, 1.26), 34, 2.4, None), 1.03),
    # the kick gap: heart flare + the twist
    ("s13_twist", CUT[111], ("c13", L13, aim(L13, 80.0, 1.45, 1.22), 36, 2.0, None), 1.05),
    # dawn: both under the umbrella
    ("s14_dawn", CUT[116], ("c14", (D + 0.5, -1.15, 1.5), (D, 2.0, 1.36), 36, 4.0, None), 1.05),
]
