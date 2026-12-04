#!/bin/sh
# Chrome launcher for the Brit renders. --run-all-compositor-stages-before-draw makes every captured frame wait
# until all layers are rasterised (without it, swangle sometimes captures a frame before a card's tiles are
# ready and the card vanishes for one frame). --disable-checker-imaging decodes images synchronously.
exec /opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell \
  --run-all-compositor-stages-before-draw --disable-checker-imaging "$@"
