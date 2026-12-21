import unittest
from frame_ranges import shot_frames

META = {"fps": 30, "nf": 90, "shots": [
    {"name": "a", "t0": 0, "t1": 1},
    {"name": "b", "t0": 1, "t1": 2},
    {"name": "c", "t0": 2, "t1": 3},
]}

class FrameRangesTests(unittest.TestCase):
    def test_full_episode(self):
        self.assertEqual(shot_frames(META), list(range(1, 91)))

    def test_contiguous_segment(self):
        self.assertEqual(shot_frames(META, "b,c"), list(range(31, 91)))

    def test_boundary(self):
        self.assertEqual(shot_frames(META, "b"), list(range(31, 61)))

    def test_invalid_selections(self):
        for names in ("a,c", "a,a", "typo"):
            with self.subTest(names=names), self.assertRaises(ValueError):
                shot_frames(META, names)
