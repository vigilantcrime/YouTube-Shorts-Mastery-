"""cues.py WORDS.json OUT.json — resolve every storyboard beat to the time its anchor phrase is spoken."""
import sys, json, re
W = json.load(open(sys.argv[1]))
T = [re.sub(r"[^a-z0-9'\-]", '', x['w'].lower()) for x in W]
A = '''open|twenty to seven
date|the twenty sixth of november
warehouse|a warehouse next
heathrow|heathrow airport
six|six armed men
million|around a million
vault|then they open
gold|gold six thousand
n6800|six thousand eight
t3|three tons they
takeall|they take all
m26|worth twenty six
today|at today's gold
hundreds|hundreds of millions
twoprison|two of the robbers
notfound|most of the gold has
decades|over the next three
dead|would end up dead
title|this is the
estate|the heathrow international
rows|rows of grey
unit7|but unit seven
secco|a security company
weekend|that weekend
jm|owned by johnson
hk|due to be flown
didntknow|the gang didn't
cash|they were after
inside|a man on the inside
black|his name was anthony
guard|he was a security
letin|he let the gang
keys|copies of the keys
secworked|how the security
bil|his own brother-in-law
robinson|brian robinson known
colonel|the colonel
morning|that morning
tied|tied up the
combos|demanded the combinations
terrified|the guards were terrified
petrol|poured petrol
vaultopen|the vault opened
inside3|inside were three
diamonds|along with diamonds
van|into a van
droveoff|drove off
press|the press called
police|police looked
howknow|how did the gang
answer|the answer pointed
holdup|didn't hold up
confessed|he confessed
names|named names
mcavoy|a man called
blackjail|black was jailed
dec84|in december
oldbailey|at the old bailey
y25|twenty five years
heresthing|here's the thing
sixrob|there were six
onlytwo|only two of them
gone|the gold was gone
whohad|so who had
shop|you can't walk
serial|serial number
impossible|almost impossible
change|unless you change
noye|a businessman from
melted|melted the gold
copper|mixed in copper
market|back out into
jewellery|people still say
money|the money that
swiss|bank accounts in
property|invested in london
relton|a solicitor
twelve|twelve years
jan85|of january
watching|police were watching
fordham|one of the officers
dark|in the dark
stabbed|stabbed him
died|fordham died
trial|at trial
selfdef|self-defense
believed|the jury believed
notguilty|not guilty of murder
clean|walk away clean
y86|eighty six he
y14|fourteen years
later|and years later
roadrage|a road rage
cameron|stephen cameron
m25|slip road
turns|this is where the story
onebyone|one by one
wilson|charlie wilson
urq|donald
perry|brian perry
francis|george francis
palmer|john palmer
different|every story is
notproven|not every death
pattern|but the pattern
curse|they gave it
cursename|curse
bank|even the bank
collapsed|collapsed over
boe|the bank of england
y43|forty three
insurers|insurers had
m16|sixteen million
highcourt|the high court
m27|twenty seven million
neverrec|most of the gold itself
recast|much of it is thought
four|and four of the six
nevconv|were never convicted
somewhere|so somewhere
rings|in rings
stolenfrom|that was stolen
rich|some people rich
prison|some to prison
others|for others
check|check your
comments|let me know
question|who do you think'''
out = {}; pos = 0
for line in A.splitlines():
    k, ph = line.split('|'); toks = ph.split(); n = len(toks)
    hit = next((i for i in range(pos, len(T) - n + 1) if T[i:i + n] == toks), None)
    if hit is None: print('MISSING', k, ph); continue
    out[k] = round(W[hit]['t'], 2); pos = hit
out['end'] = round(W[-1]['t'] + 0.6, 2)
json.dump(out, open(sys.argv[2], 'w'), indent=0)
print(len(out), 'cues; end', out['end'])
