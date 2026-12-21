#!/usr/bin/env bash
# Render one part of an episode on any machine and publish the graded segment.
#   farm/render_part.sh <ep> <build_script.py> <blend_rel> <shot1,shot2,...> [spp]
# e.g. farm/render_part.sh v2 v2_strong_friend.py out/v2/v2.blend s01,s02,s03 16
# Produces deliverables/<ep>/seg_<first-shot>.mkv (graded, no audio) and pushes it.
set -euo pipefail
EP=$1; BUILD=$2; BLEND=$3; SHOTS=$4; SPP=${5:-16}
cd "$(dirname "$0")/.."
python3 -c "import bpy" 2>/dev/null || pip install -q -r requirements.txt
python3 "$BUILD" > "build_$EP.log" 2>&1
grep -q "QA: clean" "build_$EP.log" || { echo "motion QA not clean"; tail -20 "build_$EP.log"; exit 1; }
python3 render_ep.py "$BLEND" --shots "$SHOTS" --spp "$SPP"
FIRST=${SHOTS%%,*}
mkdir -p "../deliverables/$EP"
python3 post.py "out/$EP" --shots "$SHOTS" --segment "../deliverables/$EP/seg_${FIRST}.mkv" --no-mux
cd ..
git add "deliverables/$EP/seg_${FIRST}.mkv"
git commit -q -m "Render $EP segment $FIRST ($SHOTS)"
for i in 1 2 3 4 5; do
  git pull -q --rebase origin "$(git branch --show-current)" && git push -q origin HEAD && break || sleep $((2**i))
done
