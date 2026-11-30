"""captions.py words.json caps.json — dispatch-log caption lines from the ASR words, with spelling/number fixes."""
import sys, json, re
W = json.load(open(sys.argv[1]))
REP = [('shiny hunters', 'ShinyHunters'), ('take two s', "Take-Two's"), ('take two', 'Take-Two'), ("take-two's", "Take-Two's"), ('rockstar\'s', "Rockstar's"), ('rockstar', 'Rockstar'), ('twenty twenty six', '2026'), ('in nineteen', 'in 2019'), ('ip address', 'IP address'), ('borderlands four', 'Borderlands 4'), ('playstation', 'PlayStation'), ('xbox', 'Xbox'), ('discord', 'Discord'), ('sony', 'Sony'), ('meta', 'Meta'), ('gps', 'GPS'), ('ai', 'AI'), ('patent no three', 'patent no. 3'), ('patent number two', 'patent no. 2'), ('america', 'America'), ("g t a six s", "GTA 6's"),('g t a six', 'GTA 6'), ('g t a five', 'GTA 5'), ('gta six', 'GTA 6'), ("gta's", "GTA's"), ('gta', 'GTA'), ("rock star north's", "Rockstar North's"), ('rock star', 'Rockstar'),
  ('aenpr', 'ANPR'), ('anpr', 'ANPR'), ('cctv', 'CCTV'), ('hud', 'HUD'), ('tpac', 'TPAC'), ('ign', 'IGN'), ('nine point nine', '999'), ('leonita', 'Leonida'),
  ('twelve thousand seventy six', '12,076'), ('one thousand eight hundred and seventy eight', '1,878'), ('one hundred million', '100 million'), ('five percent', '5%'),
  ('one in twenty', '1 in 20'), ('ten point one million pounds', '£10.1 million'), ('fifty million pound', '£50 million'), ('october thirty one', 'October 2031'),
  ('back in eighteen', 'back in 2018'), ('u s', 'US'), ('mps', 'MPs'), ('i', 'I'), ("i'll", "I'll"), ("i'm", "I'm"),
  ('rob nelson', 'Rob Nelson'), ('jason', 'Jason'), ('lucia', 'Lucia'), ('britain', 'Britain'), ('british', 'British'), ('kent', 'Kent'), ('england', 'England'), ('wales', 'Wales'),
  ('london', 'London'), ('palantir', 'Palantir'), ('bedfordshire', 'Bedfordshire'), ('cambridgeshire', 'Cambridgeshire'), ('hertfordshire', 'Hertfordshire'), ('constabulary', 'Constabulary'),
  ('sadiq khan', 'Sadiq Khan'), ('nectar', 'Nectar'), ('full fact', 'Full Fact'), ('home office', 'Home Office'), ('the register', 'The Register'), ('metropolitan police', 'Metropolitan Police'), ('october', 'October')]
# merge multi-word replacements into single tokens first (so a line never splits "g t / a six")
toks = [{'w': x['w'], 't': x['t']} for x in W]
for a_, b_ in sorted(REP, key=lambda r: -len(r[0].split())):
    p = a_.split(); i = 0; res = []
    while i < len(toks):
        if [x['w'] for x in toks[i:i + len(p)]] == p: res.append({'w': '\x00' + b_, 't': toks[i]['t']}); i += len(p)
        else: res.append(toks[i]); i += 1
    toks = res
for x in toks: x['w'] = x['w'].lstrip('\x00')
lines = []; cur = []
for i, w in enumerate(toks):
    gap = toks[i + 1]['t'] - w['t'] if i + 1 < len(toks) else 9
    cur.append(w)
    if len(cur) >= 4 or (gap > 0.34 and len(cur) >= 2) or gap > 0.7:
        lines.append(cur); cur = []
if cur: lines.append(cur)
out = [{'t0': L[0]['t'], 't1': L[-1]['t'] + 0.45, 'text': ' '.join(x['w'] for x in L), 'w': [x['t'] for x in L]} for L in lines]
json.dump(out, open(sys.argv[2], 'w')); print(len(out), 'lines'); print('\n'.join(o['text'] for o in out[:8]))
