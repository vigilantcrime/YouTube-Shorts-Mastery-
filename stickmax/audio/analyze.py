"""Map the 15-min Electro Souls file: tempo per window, loudness, section boundaries."""
import sys, json, numpy as np, librosa
path = sys.argv[1]
y, sr = librosa.load(path, sr=22050, mono=True)
dur = len(y) / sr
hop = 512
oenv = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
# local tempo every 2 s over a 12 s window
tg = librosa.feature.tempo(onset_envelope=oenv, sr=sr, hop_length=hop, aggregate=None,
                           ac_size=12.0, max_tempo=220)
tt = librosa.frames_to_time(np.arange(len(tg)), sr=sr, hop_length=hop)
rms = librosa.feature.rms(y=y, hop_length=hop)[0]
# section boundaries from chroma+mfcc novelty
S = np.vstack([librosa.feature.mfcc(y=y, sr=sr, hop_length=hop, n_mfcc=13),
               librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop)])
S = librosa.util.sync(S, np.arange(0, S.shape[1], 43))      # ~1 s frames
R = librosa.segment.recurrence_matrix(S, width=3, mode='affinity', sym=True)
bounds = librosa.segment.agglomerative(S, 40)
bt = bounds * 43 * hop / sr
out = dict(dur=dur,
           tempo=[(round(float(t), 1), round(float(b), 1)) for t, b in zip(tt[::86], tg[::86])],
           rms_db=[round(float(v), 1) for v in librosa.amplitude_to_db(rms[::86], ref=rms.max())],
           bounds=[round(float(b), 1) for b in bt])
json.dump(out, open(sys.argv[2], "w"))
print("dur", dur)
print("bounds", out["bounds"])
