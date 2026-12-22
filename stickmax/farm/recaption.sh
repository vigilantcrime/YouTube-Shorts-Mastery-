#!/usr/bin/env bash
# Redraw the captions on frames this machine has already rendered (no re-render).
#   bash recaption.sh <repo root holding the rendered frames> <ep> <f0> <f1>
# Uses farm/captions/<ep>.json and pushes segments/<ep>_cap_<f0>_<f1>.mkv to that repo's current branch.
set -euo pipefail
REPO=$(cd "$1" && pwd) EP=$2 F0=$3 F1=$4
HERE=$(cd "$(dirname "$0")/.." && pwd)
SRC=""
for d in "$REPO"/stickmax/out/"${EP}"_*/; do
  ok=1; for f in $(seq "$F0" "$F1"); do [[ -f $(printf "%s/lin/%04d.exr" "$d" "$f") ]] || { ok=0; break; }; done
  [[ $ok = 1 ]] && SRC=$d
done
[[ -n $SRC ]] || { echo "FAILED: frames $F0-$F1 of $EP are not on this machine"; exit 1; }
W=$(mktemp -d); ln -s "$SRC/lin" "$W/lin"; cp "$HERE/farm/scenes/$EP/shots.json" "$W/"; cp "$HERE/farm/captions/$EP.json" "$W/post.json"
SEG=$(printf "%s_cap_%04d_%04d.mkv" "$EP" "$F0" "$F1"); mkdir -p "$REPO/segments"
(cd "$HERE" && python3 post.py "$W" --frames "$F0,$F1" --segment "$REPO/segments/$SEG" --jobs 4)
cd "$REPO"; git add -f "segments/$SEG"
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Recaption $EP frames $F0-$F1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RqVfA8KWnjcBTEbJKYarG4"
B=$(git branch --show-current); git push -q -u origin "HEAD:$B"; echo "DONE $B $SEG"
