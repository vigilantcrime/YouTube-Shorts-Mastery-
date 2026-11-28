#!/bin/bash
# Brink's-Mat film: pre-render the 3 reconstructions, then the film in resumable 900-frame segments, then join + mux.
# usage: render_all.sh  (env SCALE=1.3333 for 2560x1440)
set -u
SB=/tmp/claude-0/-home-user-YouTube-Shorts-Mastery-/6185ca79-affc-5c77-a075-fed7566a1549/scratchpad
BR=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
SCALE=${SCALE:-1.3333}; CRF=${CRF:-15}
cd /home/user/YouTube-Shorts-Mastery-/gta-short
R="./node_modules/.bin/remotion render --gl=swangle --browser-executable=$BR --timeout=300000 --concurrency=4 --log=error --muted --image-format=jpeg --jpeg-quality=95"
mkdir -p $SB/bm/seg
if [ ! -f public_bm/bm/r3.mp4 ]; then
  rm -rf $SB/bm/bundle; ./node_modules/.bin/remotion bundle src/index.ts --out-dir=$SB/bm/bundle --public-dir=public_bm --log=error >/dev/null 2>&1
  for k in r1 r2 r3; do
    [ -f public_bm/bm/$k.mp4 ] && continue
    echo "clip $k start $(date +%T)"
    $R $SB/bm/bundle BmR $SB/bm/$k.tmp.mp4 --props="{\"which\":\"$k\"}" --scale=$SCALE --codec=h264 --crf=12 2>&1 | grep -iE "error" | head -3
    mv $SB/bm/$k.tmp.mp4 public_bm/bm/$k.mp4 && echo "clip $k done $(date +%T)"
  done
fi
rm -rf $SB/bm/bundle; ./node_modules/.bin/remotion bundle src/index.ts --out-dir=$SB/bm/bundle --public-dir=public_bm --log=error >/dev/null 2>&1
TOTAL=$(python3 -c "print(round(347.6*30))"); SEG=900; i=0
while [ $((i*SEG)) -lt $TOTAL ]; do
  a=$((i*SEG)); b=$((a+SEG-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1)); n=$((b-a+1)); out=$SB/bm/seg/seg_$(printf '%02d' $i).mp4
  if [ -f $out ] && [ "$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 $out 2>/dev/null)" = "$n" ]; then echo "seg $i ok (skip)"; i=$((i+1)); continue; fi
  rm -f $out; echo "seg $i frames $a-$b start $(date +%T)"
  $R $SB/bm/bundle BmFilm $out --frames=$a-$b --scale=$SCALE --codec=h265 --crf=$CRF --color-space=bt709 2>&1 | grep -iE "error" | head -3
  echo "seg $i done $(date +%T) $(stat -c %s $out 2>/dev/null) bytes"; i=$((i+1))
done
ls $SB/bm/seg/seg_*.mp4 | sed "s/^/file '/;s/$/'/" > $SB/bm/seg/list.txt
ffmpeg -v error -y -f concat -safe 0 -i $SB/bm/seg/list.txt -i $SB/bm/mix.wav -map 0:v -map 1:a -c:v copy -tag:v hvc1 -c:a aac -b:a 320k -shortest -movflags +faststart $SB/bm/brinks_mat_master.mp4
echo "ALLDONE $(stat -c %s $SB/bm/brinks_mat_master.mp4) bytes $(date +%T)"
