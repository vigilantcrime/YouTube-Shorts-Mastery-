import sys, json, numpy as np, librosa
y, sr = librosa.load(sys.argv[1], sr=22050, mono=True)
hop = 128
# --- silence gaps
rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
db = librosa.amplitude_to_db(rms, ref=np.max)
tr = librosa.frames_to_time(np.arange(len(db)), sr=sr, hop_length=256)
quiet = db < -35
gaps = []
i = 0
while i < len(quiet):
    if quiet[i]:
        j = i
        while j < len(quiet) and quiet[j]: j += 1
        if tr[min(j, len(tr)-1)] - tr[i] > 0.15: gaps.append((round(tr[i], 2), round(tr[min(j, len(tr)-1)], 2)))
        i = j
    else: i += 1
print("quiet gaps:", gaps)
# --- fine tempo per 20 s window from beat intervals
oenv = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
_, beats = librosa.beat.beat_track(onset_envelope=oenv, sr=sr, hop_length=hop, start_bpm=129, tightness=200)
bt = librosa.frames_to_time(beats, sr=sr, hop_length=hop)
ibi = np.diff(bt); mid = (bt[1:] + bt[:-1]) / 2
# --- key/pitch: chroma centroid per window
chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=2048)
tc = librosa.frames_to_time(np.arange(chroma.shape[1]), sr=sr, hop_length=2048)
cent = librosa.feature.spectral_centroid(y=y, sr=sr, hop_length=2048)[0]
rows = []
W = 15.0
for t0 in np.arange(0, len(y) / sr, W):
    m = (mid >= t0) & (mid < t0 + W)
    bpm = 60 / np.median(ibi[m]) if m.sum() > 4 else 0
    c = chroma[:, (tc >= t0) & (tc < t0 + W)].mean(1)
    key = "C C# D D# E F F# G G# A A# B".split()[int(np.argmax(c))]
    rows.append((round(float(t0), 1), round(float(bpm), 2), key, int(cent[(tc >= t0) & (tc < t0 + W)].mean())))
for r in rows:
    print("%02d:%04.1f  %7.2f bpm  key~%-2s  centroid %5d" % (r[0] // 60, r[0] % 60, r[1], r[2], r[3]))
json.dump(dict(gaps=gaps, rows=rows, beats=[round(float(b), 4) for b in bt]), open(sys.argv[2], "w"))
