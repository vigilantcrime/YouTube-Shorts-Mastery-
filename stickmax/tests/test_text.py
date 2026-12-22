import json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import trial_text as T


def scene(d):
    nf = 90; a = np.tile([400.0, 800.0, 300.0, 60.0], (nf, 1)); b = np.tile([700.0, 800.0, 300.0, 60.0], (nf, 1))
    json.dump(dict(fps=30, dur=3.0, nf=nf, sun=[2, 3], shots=[dict(t0=0, t1=3.0, push=1.2)]), open(d / "shots.json", "w"))
    json.dump(dict(question="Who?", last=["a", "b"], last_t=2.5, name="n", labels=[["a", "EGO", 0, 3, ""]], counter=dict(label="GAP", keys=[[0, "1 m"], [1, "2 m"], [2, "5 m"]], end=2.4),
                   say=[["a", "This is YOUR fault!", 0.2, 1.5]], track=dict(a=a.tolist(), b=b.tolist())), open(d / "story.json", "w"))


def test_speech_covers_no_head(tmp_path):
    scene(tmp_path); D = T.Story(str(tmp_path), words=True); o = D.say[0]; _, w, h = D.cache[("b", o[1])]; cx, cy = D.centre(o, 0.8)
    for n in "ab":
        x, y, _, r = D.at(n, 0.8); assert T.lap((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), (x - r, y - r, x + r, y + r)) == 0


def test_tracks_follow_the_zoom_and_the_counter_its_worst_value(tmp_path):
    scene(tmp_path); D = T.Story(str(tmp_path), words=True); assert D.tr["a"][-1, 0] < 380
    k = D.s["counter"]["keys"]; assert T.level(k, 0) == 0 and T.level(k, 2.1) == 1 and T.index(k, 1.5) == 1


def test_every_moment_draws(tmp_path):
    scene(tmp_path); D = T.Story(str(tmp_path), words=True)
    for f in (1, 30, 74, 76, 90):
        im = np.full((T.OH, T.OW, 3), 0.3, np.float32); D(im, f); assert np.isfinite(im).all() and np.abs(im - 0.3).max() > 0.2


def test_no_words_unless_asked(tmp_path):
    scene(tmp_path); D = T.Story(str(tmp_path))
    for f in (1, 30, 76, 90):
        im = np.full((T.OH, T.OW, 3), 0.3, np.float32); D(im, f); d = np.abs(im - 0.3).max((1, 2)); assert d[:1390].max() == 0 and d[1545:].max() == 0 and d.max() > 0.1
