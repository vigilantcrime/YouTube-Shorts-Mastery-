#!/usr/bin/env bash
# Render one frame range of an episode on any machine and publish the graded segment.
#   farm/render_part.sh <ep> <build_script.py> <blend_rel> <f0> <f1> [spp]
# e.g. farm/render_part.sh v2 v2_strong_friend.py out/v2/v2.blend 1 180 16
# Produces deliverables/<ep>/seg_<f0>.mkv (graded, no audio) and pushes it.
set -euo pipefail
EP=$1; BUILD=$2; BLEND=$3; F0=$4; F1=$5; SPP=${6:-16}
cd "$(dirname "$0")/.."
python3 -c "import bpy, cv2, OpenEXR" 2>/dev/null || pip install -q -r requirements.txt
python3 "$BUILD" > "build_$EP.log" 2>&1
grep -q "QA: clean" "build_$EP.log" || { echo "motion QA not clean"; tail -20 "build_$EP.log"; exit 1; }
python3 render_ep.py "$BLEND" --frames "$F0,$F1" --spp "$SPP"
SEG=$(printf "seg_%04d.mkv" "$F0")
mkdir -p "../deliverables/$EP"
python3 post.py "out/$EP" --frames "$F0,$F1" --segment "../deliverables/$EP/$SEG"
cd ..
git add "deliverables/$EP/$SEG"
git commit -q -m "Render $EP frames $F0-$F1"
for i in 1 2 3 4 5; do
  git pull -q --rebase origin "$(git branch --show-current)" && git push -q origin HEAD && break || sleep $((2**i))
done
echo "PUSHED deliverables/$EP/$SEG"
