#!/bin/bash
# freeze.sh <script.py> <ep>: build a scene and put it where the render farm reads it
set -e; cd "$(dirname "$0")/.."; python3 "$1" > "out/$2.build.log" 2>&1 || { tail -5 "out/$2.build.log"; exit 1; }
mkdir -p "farm/scenes/$2"; cp "out/$2/$2.blend" "out/$2/shots.json" "out/$2/post.json" "farm/scenes/$2/"; ls -la "farm/scenes/$2" | tail -3
