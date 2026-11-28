"""SRT from the v2 script text, timed by aligning it to the ASR word timings. usage: make_srt.py script.md words.json out.srt"""
import sys, re, json, difflib
md, wj, out = sys.argv[1:4]
text = open(md).read().split('---')[0].split('\n', 1)[1]
W = json.load(open(wj)); n = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
NUM = {'1983': 'one eighty three', '1985': 'nineteen eighty five', '1986': 'nineteen eighty six', '1990': 'nineteen ninety', '1993': 'nineteen ninety three',
       '2001': 'two thousand and one', '2003': 'two thousand and three', '2015': 'twenty fifteen', '1996': 'nineteen ninety six', '1984': 'nineteen eighty four', '1995': ''}
sents = [s.strip() for s in re.split(r'(?<=[.?!:])\s+|\n+', text) if s.strip()]
# split long sentences at commas into <= 9-word chunks
chunks = []
for s in sents:
    parts = re.split(r'(?<=,)\s+', s); cur = ''
    for p in parts:
        if cur and len((cur + ' ' + p).split()) > 9: chunks.append(cur); cur = p
        else: cur = (cur + ' ' + p).strip()
    if cur: chunks.append(cur)
asr = [n(w['w']) for w in W]
toks, owner = [], []
for ci, ch in enumerate(chunks):
    for w in ch.split():
        for x in (NUM.get(n(w), w)).split():
            if n(x): toks.append(n(x)); owner.append(ci)
sm = difflib.SequenceMatcher(None, toks, asr, autojunk=False); tt = [None] * len(toks)
for a, b, k in sm.get_matching_blocks():
    for j in range(k): tt[a + j] = W[b + j]['t']
st = {}; en = {}
for i, ci in enumerate(owner):
    if tt[i] is None: continue
    st.setdefault(ci, tt[i]); en[ci] = tt[i] + 0.45
fmt = lambda s: f"{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{int(s % 60):02d},{int(round(s % 1 * 1000)) % 1000:03d}"
o = []; k = 1
for ci, ch in enumerate(chunks):
    if ci not in st: continue
    a = st[ci]; b = min(en[ci], st.get(ci + 1, en[ci] + 5) - 0.05) if ci + 1 in st else en[ci]
    o.append(f"{k}\n{fmt(a)} --> {fmt(max(b, a + 0.8))}\n{ch}\n"); k += 1
open(out, 'w').write('\n'.join(o)); print(k - 1, 'cues; unmatched chunks:', [c for i, c in enumerate(chunks) if i not in st])
