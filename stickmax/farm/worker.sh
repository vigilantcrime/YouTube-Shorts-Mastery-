#!/usr/bin/env bash
# One cloud machine renders one frame range and pushes the graded segment to its own branch.
#   bash stickmax/farm/worker.sh <ep> <build.py> <blend_rel> <f0> <f1> [res] [spp]
# Starts the job in the background once, then waits up to ~9 min per call.
# Call it again (same arguments) until it prints DONE or FAILED.
set -uo pipefail
cd "$(dirname "$0")/.."
EP=$1 BUILD=$2 BLEND=$3 F0=$4 F1=$5 RES=${6:-1080x1920} SPP=${7:-12}
W=out/worker_${EP}_$F0; mkdir -p "$W"
if [[ "${WORKER_INNER:-}" != 1 ]]; then
  if [[ ! -f $W/pid ]]; then
    WORKER_INNER=1 setsid nohup bash farm/worker.sh "$@" > "$W/log" 2>&1 < /dev/null &
    echo $! > "$W/pid"
  fi
  for _ in $(seq 1 108); do
    [[ -f $W/ok ]] && { echo "DONE $(cat "$W/ok")"; exit 0; }
    kill -0 "$(cat "$W/pid")" 2>/dev/null || { [[ -f $W/ok ]] && continue; echo FAILED; tail -25 "$W/log"; exit 1; }
    sleep 5
  done
  echo "RUNNING $(ls "out/$EP/lin" 2>/dev/null | wc -l)/$((F1 - F0 + 1)) frames. Run the same command again."; exit 0
fi
set -e
python3 -c "import bpy, cv2, OpenEXR" 2>/dev/null || pip install -q -r requirements.txt
command -v ffmpeg >/dev/null || { apt-get update -qq; apt-get install -y -qq ffmpeg; }
if [[ -d farm/scenes/$EP ]]; then                    # frozen scene: every machine renders the identical blend
  mkdir -p "out/$EP"; cp farm/scenes/$EP/* "out/$EP/"
else
  python3 "$BUILD" > "$W/build.log" 2>&1 || { tail -20 "$W/build.log"; exit 1; }
  grep -q "QA: clean" "$W/build.log" || { echo "motion QA not clean"; tail -20 "$W/build.log"; exit 1; }
fi
[[ -f out/$EP/post.json ]] || cp "episodes/$EP/post.json" "out/$EP/post.json"
python3 -u render_ep.py "$BLEND" --frames "$F0,$F1" --res "$RES" --spp "$SPP" --plate-spp 96 2>&1 | grep -vE "^Fra|Saved:|^\s*$"
SEG=$(printf "%s_seg_%04d_%04d.mkv" "$EP" "$F0" "$F1"); mkdir -p "../segments"
python3 post.py "out/$EP" --frames "$F0,$F1" --segment "../segments/$SEG" --jobs 4
n=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "../segments/$SEG")
[[ "$n" == "$((F1 - F0 + 1))" ]] || { echo "segment has $n frames"; exit 1; }
cd ..
git add -f "segments/$SEG"
git -c user.name="${GIT_AUTHOR_NAME:-Claude}" -c user.email="${GIT_AUTHOR_EMAIL:-noreply@anthropic.com}" commit -q -m "Render $EP frames $F0-$F1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RqVfA8KWnjcBTEbJKYarG4"
B=$(git branch --show-current)
for i in 1 2 3 4 5; do git push -q -u origin "HEAD:$B" && { echo "$B $SEG" > "stickmax/$W/ok"; exit 0; }; sleep $((2 ** i)); done
exit 1
