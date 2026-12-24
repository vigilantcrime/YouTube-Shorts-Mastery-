# still.sh OUT frames [scale] : small local stills, finished without words
O=out/$1; mkdir -p $O/raw; timeout 580 nice -n 10 python3 film6_render.py $O/raw --frames $2 --spp ${4:-10} --scale ${3:-.35} --threads 2 2>&1 | grep -E "^(stage|unit|frame|[A-Za-z]*Error)|line [0-9]+, in"
nice python3 film6_finish.py $O/raw $O/png --frames all --nowords; python3 - $O <<'P'
import sys,cv2,glob,numpy as np
f=sorted(glob.glob(sys.argv[1]+'/png/*.png'));I=[cv2.resize(cv2.imread(x),(486,864),interpolation=cv2.INTER_AREA) for x in f];n=min(4,len(I));I+=[I[0]*0]*(-len(I)%n);cv2.imwrite(sys.argv[1]+'/sheet.jpg',np.vstack([np.hstack(I[j:j+n]) for j in range(0,len(I),n)]))
P
