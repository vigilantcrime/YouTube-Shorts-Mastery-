"""Frame selection shared by render and finishing jobs."""
def shot_frames(meta, names=""):
    shots = meta["shots"]
    selected = names.split(",") if isinstance(names, str) and names else list(names or [])
    if not selected:
        return list(range(1, int(meta["nf"]) + 1))
    if len(selected) != len(set(selected)):
        raise ValueError("Duplicate shot names")
    found = {s["name"]: s for s in shots}
    unknown = set(selected) - found.keys()
    if unknown:
        raise ValueError("Unknown shot(s): " + ", ".join(sorted(unknown)))
    fps = float(meta["fps"])
    frames = []
    for shot in shots:
        if shot["name"] in selected:
            frames.extend(range(round(shot["t0"] * fps) + 1, round(shot["t1"] * fps) + 1))
    if not frames or frames != list(range(frames[0], frames[-1] + 1)):
        raise ValueError("Segment shots must be consecutive on the timeline")
    return frames
