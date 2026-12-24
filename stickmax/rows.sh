for r in "$@"; do a=${r%%:*}; b=${r##*:}; nice -n 10 python3 film6_render.py out/r1/raw --frames $r --spp 12 --scale .35 --threads 2 2>&1 | grep -E "Error" ; done
nice python3 film6_finish.py out/r1/raw out/r1/png --frames all --nowords
for r in "$@"; do a=${r%%:*}; b=${r##*:}; python3 film6_row.py out/r1/png out/r1/$a.jpg $a $b; done; echo done
