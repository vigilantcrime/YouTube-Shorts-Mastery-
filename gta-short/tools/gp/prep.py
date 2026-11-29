"""prep.py W1.json W2.json OFFSET OUT_DIR — join the two VO word lists (part 2 shifted by OFFSET s), resolve anchors, write words.json + cues.json."""
import sys, json, re
w1, w2 = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); off = float(sys.argv[3]); out = sys.argv[4]
W = [{'w': x['w'].lower(), 't': round(x['t'], 3)} for x in w1] + [{'w': x['w'].lower(), 't': round(x['t'] + off, 3)} for x in w2]
T = [re.sub(r"[^a-z0-9'\-]", '', x['w']) for x in W]
A = open(sys.argv[5]).read().strip().splitlines()
cues = {}; last = 0
for line in A:
    k, ph = line.split('|'); p = [re.sub(r"[^a-z0-9'\-]", '', x) for x in ph.split()]
    hit = None
    for i in range(last, len(T) - len(p) + 1):
        if T[i:i + len(p)] == p: hit = i; break
    if hit is None:
        for i in range(0, len(T) - len(p) + 1):
            if T[i:i + len(p)] == p: hit = i; break
    if hit is None: print('MISSING', k, ph); continue
    cues[k] = W[hit]['t']; last = hit
cues['end'] = W[-1]['t'] + 0.6
json.dump(cues, open(out + '/cues.json', 'w'), indent=0); json.dump(W, open(out + '/words.json', 'w'))
print(len(cues), 'cues', 'end', cues['end'])
