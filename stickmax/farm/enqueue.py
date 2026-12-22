"""enqueue.py <release> <ep:script> ...: writes farm/queue.json for whole videos.
Ranges end on camera cuts where one is near, so few backgrounds are rendered twice."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
eps = []
for a in sys.argv[2:]:
    ep, script = a.split(":"); m = json.load(open(os.path.join(HERE, "scenes", ep, "shots.json")))
    cuts = [int(round(s["t0"] * m["fps"])) + 1 for s in m["shots"]]
    eps.append(dict(ep=ep, build=script, blend=f"out/{ep}/{ep}.blend", nf=m["nf"], parts=12, cuts=cuts, snap=24))
json.dump(dict(release=sys.argv[1], res="1080x1920", spp=8, plate_spp=48, char_scale=0.6667, episodes=eps), open(os.path.join(HERE, "queue.json"), "w"), indent=1)
