#!/bin/bash
# GTA 6 vs British police: resumable 900-frame segment render (1440p), then join + mux + H.264 download copy.
set -u
SB=/tmp/claude-0/-home-user-YouTube-Shorts-Mastery-/6185ca79-affc-5c77-a075-fed7566a1549/scratchpad
BR=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
SCALE=${SCALE:-1}; CRF=${CRF:-15}
cd /home/user/YouTube-Shorts-Mastery-/gta-short
mkdir -p $SB/gx/seg; rm -rf $SB/gx/bundle; ./node_modules/.bin/remotion bundle src/index.ts --out-dir=$SB/gx/bundle --public-dir=public_gx --log=error >/dev/null 2>&1
TOTAL=$(python3 -c "print(round(367.6*30))"); SEG=900; i=0
while [ $((i*SEG)) -lt $TOTAL ]; do
  a=$((i*SEG)); b=$((a+SEG-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1)); n=$((b-a+1)); out=$SB/gx/seg/seg_$(printf '%02d' $i).mp4
  if [ -f $out ] && [ "$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 $out 2>/dev/null)" = "$n" ]; then echo "seg $i ok (skip)"; i=$((i+1)); continue; fi
  rm -f $out; echo "seg $i frames $a-$b start $(date +%T)"
  ./node_modules/.bin/remotion render $SB/gx/bundle GxFilm $out --frames=$a-$b --scale=$SCALE --codec=h264 --crf=17 --color-space=bt709 --gl=angle --browser-executable=$BR --timeout=300000 --concurrency=4 --log=error --muted --image-format=jpeg --jpeg-quality=95 2>&1 | grep -iE "error" | head -3
  echo "seg $i done $(date +%T) $(stat -c %s $out 2>/dev/null) bytes"; i=$((i+1))
done
ls $SB/gx/seg/seg_*.mp4 | sed "s/^/file '/;s/$/'/" > $SB/gx/seg/list.txt
ffmpeg -v error -y -f concat -safe 0 -i $SB/gx/seg/list.txt -i $SB/gx/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest -movflags +faststart $SB/gx/gx_master.mp4
ffmpeg -v error -y -i $SB/gx/gx_master.mp4 -c:v libx264 -preset veryfast -crf 22 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart $SB/gx/gx_h264.mp4
echo "ALLDONE $(stat -c %s $SB/gx/gx_master.mp4) $(stat -c %s $SB/gx/gx_h264.mp4) $(date +%T)"
