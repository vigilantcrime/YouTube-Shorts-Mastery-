"""The finishing pass must switch shots on the same frame as the renderer's camera."""
import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from post import Episode


class ShotAt(unittest.TestCase):
    def test_switch_frame_matches_camera_marker(self):
        ep = Episode.__new__(Episode)
        ep.fps = 30.0
        ep.shots = [dict(name="a", t0=0.0, t1=2.3438), dict(name="b", t0=2.3438, t1=4.7), dict(name="c", t0=4.7, t1=5.0)]
        for k in range(150):                                   # frame k + 1 is shown at k / 30 s
            cam = [s["name"] for s in ep.shots if round(s["t0"] * 30) + 1 <= k + 1][-1]
            self.assertEqual(ep.shot_at(k / 30.0)["name"], cam, k + 1)


if __name__ == "__main__":
    unittest.main()
