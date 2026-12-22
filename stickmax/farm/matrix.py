"""queue.json -> GitHub Actions job matrix (printed as step outputs).

queue.json: {"release": "farm-1", "res": "1080x1920", "spp": 12, "plate_spp": 96,
  "episodes": [{"ep": "v1", "build": "v1_scarf.py", "blend": "out/v1/v1_scarf.blend",
                "nf": 930, "cuts": [1, 96, ...], "parts": 15}
               or  {..., "ranges": [[1, 62], ...]}]}
Without explicit ranges the timeline is split into `parts` equal pieces whose
borders snap to a camera cut when one is near (saves duplicate plates)."""
import json, re, sys

q = json.load(open(sys.argv[1]))
OK = re.compile(r"^[A-Za-z0-9_./-]+$")


def split(nf, parts, cuts, snap):
    b = [1]
    for k in range(1, parts):
        ideal = 1 + round(k * nf / parts)
        near = min(cuts, key=lambda c: abs(c - ideal), default=ideal)
        x = near if abs(near - ideal) <= snap else ideal
        if x > b[-1]:
            b.append(x)
    b.append(nf + 1)
    return [(a, c - 1) for a, c in zip(b[:-1], b[1:])]


inc = []
for e in q["episodes"]:
    assert all(OK.match(e[k]) for k in ("ep", "build", "blend"))
    rng = e.get("ranges") or split(e["nf"], e["parts"], e.get("cuts", []), e.get("snap", 14))
    for a, c in rng:
        inc.append(dict(ep=e["ep"], build=e["build"], blend=e["blend"], f0=int(a), f1=int(c),
                        seg=f"{e['ep']}_seg_{int(a):04d}.mkv", res=e.get("res", q["res"]),
                        spp=int(e.get("spp", q["spp"])), plate_spp=int(q.get("plate_spp", 96)),
                        char_scale=float(q.get("char_scale", 1.0))))
assert OK.match(q["release"]) and 0 < len(inc) <= 256
print("matrix=" + json.dumps({"include": inc}))
print("release=" + q["release"])
