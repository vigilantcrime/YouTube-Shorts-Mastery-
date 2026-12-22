#!/bin/bash
# previews in 4 processes: v2_run.sh <outdir> <frame list or a-b:step>
cd "$(dirname "$0")"; rm -f $1/*.jpg
python3 - "$2" <<'P' > /tmp/v2_fr.txt
import sys,json
sel=sys.argv[1]; m=json.load(open("out/v2/shots.json"))
if sel=="shots":
    w=[]
    for s in m["shots"]:
        a,b=round(s["t0"]*30)+1,round(s["t1"]*30); w+=[a,(a+b)//2,b]
elif "-" in sel:
    r,st=(sel.split(":")+["1"])[:2]; a,b=map(int,r.split("-")); w=list(range(a,b+1,int(st)))
else: w=[int(x) for x in sel.split(",")]
for i in range(4):
    if w[i::4]: print(",".join(map(str,w[i::4])))
P
while read l; do timeout 280 python3 v2_prev.py out/v2/v2.blend $1 $l $3 >/dev/null 2>&1 & done < /tmp/v2_fr.txt; wait
ls $1 | wc -l
