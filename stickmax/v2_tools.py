"""Run a shared tool (qa_scene.py / render_ep.py / preview.py) on an episode whose
characters are not named he/she/him: the hard-coded name tuple is replaced at
load time by the character prefixes listed in <episode>/shots.json "chars".
The shared file is not modified.

usage: python v2_tools.py qa_scene.py out/v2/v2.blend 1 --strict
       python v2_tools.py render_ep.py out/v2/v2.blend --shots s01_hook --frames 40,40
"""
import sys, os, json, re
HERE = os.path.dirname(os.path.abspath(__file__))
tool, blend = sys.argv[1], sys.argv[2]
meta = json.load(open(os.path.join(os.path.dirname(os.path.abspath(blend)), "shots.json")))
names = sorted({n.split("_")[0] for n in meta["chars"]} | {"scarf"})
src = open(os.path.join(HERE, tool)).read()
tup = "(" + ", ".join(repr(n) for n in names) + ")"
src2, n = re.subn(r'\(\s*"he",\s*"she",\s*"him",\s*"scarf"\s*\)', tup, src)
if n == 0 and tool != "preview.py":
    print("WARNING: no hard-coded name tuple found in", tool)
sys.argv = [os.path.join(HERE, tool)] + sys.argv[2:]
sys.path.insert(0, HERE)
exec(compile(src2, sys.argv[0], "exec"), {"__name__": "__main__", "__file__": sys.argv[0]})
