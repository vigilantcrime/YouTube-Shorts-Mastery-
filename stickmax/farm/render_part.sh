#!/usr/bin/env bash
# Render a contiguous group of shots and export a graded, video-only segment.
# Set PUBLISH=1 to commit & push the resulting segment after checking it.
set -euo pipefail
if (( $# < 4 || $# > 5 )); then
  echo "usage: $0 <ep> <build_script.py> <blend_rel> <shot1,shot2,...> [spp]" >&2; exit 2
fi
EP=$1; BUILD=$2; BLEND=$3; SHOTS=$4; SPP=${5:-16}
[[ "$EP" =~ ^[a-zA-Z0-9_-]+$ ]] || { echo "invalid episode" >&2; exit 2; }
[[ "$SHOTS" =~ ^[a-zA-Z0-9_,-]+$ ]] || { echo "invalid shot names" >&2; exit 2; }
cd "$(dirname "$0")/.."
PYTHON=${PYTHON:-python3}
"$PYTHON" -c "import bpy, cv2, OpenEXR" || {
  echo "Install the pinned requirements in a compatible Python environment first." >&2; exit 1;
}
"$PYTHON" "$BUILD" > "build_$EP.log" 2>&1 || { tail -30 "build_$EP.log"; exit 1; }
grep -q "^QA: clean$" "build_$EP.log" || { echo "motion QA not clean"; tail -20 "build_$EP.log"; exit 1; }
"$PYTHON" render_ep.py "$BLEND" --shots "$SHOTS" --spp "$SPP"
FIRST=${SHOTS%%,*}
OUT="../deliverables/$EP/seg_${FIRST}.mkv"
mkdir -p "$(dirname "$OUT")"
"$PYTHON" post.py "$(dirname "$BLEND")" --shots "$SHOTS" --segment "$OUT" --no-mux
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height -of default=nw=1 "$OUT"
if [[ "${PUBLISH:-0}" != 1 ]]; then
  echo "Segment saved: $OUT"; exit 0
fi
cd ..
git add "deliverables/$EP/seg_${FIRST}.mkv"
git diff --cached --quiet || git commit -m "Render $EP segment $FIRST ($SHOTS)"
BRANCH=$(git branch --show-current)
[[ -n "$BRANCH" ]] || { echo "Cannot publish from detached HEAD" >&2; exit 1; }
for i in 1 2 3 4 5; do
  if git pull --rebase origin "$BRANCH" && git push origin "HEAD:$BRANCH"; then exit 0; fi
  if [[ -d "$(git rev-parse --git-path rebase-merge)" || -d "$(git rev-parse --git-path rebase-apply)" ]]; then
    echo "Rebase requires manual resolution; segment is still committed locally." >&2; exit 1
  fi
  sleep $((2**i))
done
echo "Could not push the segment after five attempts." >&2
exit 1
