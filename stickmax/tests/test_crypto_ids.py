import json, os, sys, types, unittest
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
try:
    import bpy  # noqa: F401  (real module when installed)
except ImportError:
    sys.modules["bpy"] = types.ModuleType("bpy")
    sys.modules["mathutils"] = types.SimpleNamespace(Vector=tuple, Matrix=tuple)
import render3d as R


class CryptoIds(unittest.TestCase):
    def test_parts_whose_hash_has_an_extreme_exponent_still_get_a_matte(self):
        # raw manifest hash -> id Cycles stores (exponent clamped to 1..254)
        for raw, stored in ((0x0016D8A2, 0x0096D8A2), (0x7F8C6A29, 0x7F0C6A29), (0xFFEC7AD1, 0xFF6C7AD1), (0x40490FDB, 0x40490FDB)):
            idv = np.full((2, 2), np.array([stored], np.uint32).view(np.float32)[0], np.float32)
            z = np.zeros((2, 2), np.float32)
            ch = {"V.CryptoObject00.r": idv, "V.CryptoObject00.g": z + 1, "V.CryptoObject00.b": z, "V.CryptoObject00.a": z}
            hdr = {"cryptomatte/x/manifest": json.dumps({"part": f"{raw:08x}"})}
            self.assertTrue((R.crypto_matte(ch, hdr, ["part"]) == 1).all(), hex(raw))


if __name__ == "__main__":
    unittest.main()
