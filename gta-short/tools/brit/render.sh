#!/bin/bash
# usage: render.sh BUNDLE OUTDIR FIRST_SEG LAST_SEG [CRF=16] [CONC=3]
# Renders BritFilm (1920x1080, 30 fps) in resumable 900-frame HEVC segments (video only). A segment is skipped
# when its file already holds the right number of frames.
SB=/tmp/claude-0/-home-user-YouTube-Shorts-Mastery-/6185ca79-affc-5c77-a075-fed7566a1549/scratchpad
BR=/home/user/YouTube-Shorts-Mastery-/gta-short/tools/brit/chrome.sh   # adds --run-all-compositor-stages-before-draw (stops one-frame layer dropouts)
BUNDLE=$1; OUT=$2; i=$3; LAST=$4; CRF=${5:-16}; CONC=${6:-3}; SEG=900
TOTAL=$(node -e "const s=require('fs').readFileSync('src/brit/timeline.ts','utf8');const c=[...s.matchAll(/\[([\d.]+),\s*([\d.]+)\]/g)].map(m=>+m[2]).reduce((a,b)=>a+b,0);console.log(Math.ceil((709.2245+c+4)*30))")
mkdir -p $OUT
while [ $i -le $LAST ] && [ $((i*SEG)) -lt $TOTAL ]; do
  a=$((i*SEG)); b=$((a+SEG-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1)); n=$((b-a+1))
  f=$OUT/seg_$(printf '%02d' $i).mp4
  if [ -f $f ] && [ "$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 $f 2>/dev/null)" = "$n" ]; then echo "seg $i ok (skip)"; i=$((i+1)); continue; fi
  rm -f $f; echo "seg $i frames $a-$b start $(date +%T)"
  ./node_modules/.bin/remotion render $BUNDLE BritFilm $f --frames=$a-$b --codec=h265 --crf=$CRF --color-space=bt709 --image-format=jpeg --jpeg-quality=94 \
    --muted --concurrency=$CONC --browser-executable=$BR --gl=swangle --timeout=300000 --log=error 2>&1 | tr '\r' '\n' | grep -iE "error" | head -3
  echo "seg $i done $(date +%T) $(stat -c %s $f 2>/dev/null) bytes"
  i=$((i+1))
done
echo "RENDER-DONE $3-$LAST"
