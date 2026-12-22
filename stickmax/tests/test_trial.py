import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from trial import NF, FPS, BEAT, blend, stand, gait, hang, Piece, Cam


def test_blend_reaches_the_second_clip():
    c = blend(stand(0, 0, 0, 0), (2.0, 0.5, stand(1, 0, 0, 0)))
    assert np.allclose(c["P"][30, 0], 0, atol=0.02) and np.allclose(c["P"][120, 0], 1, atol=0.02)


def test_a_planted_foot_does_not_slide():
    pl = [(k * BEAT, "LR"[k % 2], (0.5 * k, 0, 0)) for k in range(12)]
    c = gait(pl, 0, run=0.0); f = c["footL"]
    a, b = int((4 * BEAT + 0.02) * FPS) + 1, int((4 * BEAT + 0.15) * FPS)
    assert np.abs(f[a:b, 0] - f[a, 0]).max() < 0.01


def test_a_hanging_hand_stays_on_its_grip():
    g = np.array([1.0, 0.2, 0.0]); c = hang(g, 0, None, half=0.1)
    assert np.abs((c["handLw"] + c["handRw"]) / 2 - g).max() < 0.03


def test_a_piece_falls_only_after_its_release():
    p = Piece("x", [((0, 0, 0), (1, 1, 1), "stair")], (0, 0, 0), 5.0, shake=0.0)
    assert np.allclose(p.loc[: int(4.9 * FPS)], 0, atol=1e-6) and p.loc[int(6 * FPS), 2] < -3


def test_the_aim_of_the_camera_is_the_middle_of_the_picture():
    q = Cam((0, -10, 2), (0, 0, 0), 50).px(np.zeros(3))
    assert np.allclose(q[:2], (540, 960))


def test_a_hanging_head_stays_outside_the_ledge():
    from trial import Scene, Actor, A
    g = np.array([0.95, 0.0, 0.03]); S = Scene("t", [(0.0, Cam((0, -10, 2), (0, 0, 0), 50), 1.0)])
    S.add(Actor("a", hang(g, 0, None))); S.add(Piece("wall", [((2.0, 0, -5.0), (2.0, 2.0, 10.0), "wall")], (0, 0, 0)))
    assert S.a("a")["H"][:, 0].max() + A.HEAD_R > 1.0
    S.clear("a", ["wall"], (-1, 0, 0), [(0, 30, 1)])
    assert S.a("a")["H"][:, 0].max() + A.HEAD_R < 1.005
    assert max(np.linalg.norm(S.a("a")["hand" + q] - S.a("a").clip["hand" + q + "w"], axis=1).max() for q in "LR") < 0.03
