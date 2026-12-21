"""Original score + sound design for THE LOOP, synced to story.py events.

Outputs (48 kHz stereo WAV) in out/:
  mix_full.wav   music + sound design
  sfx_only.wav   sound design only (lay your own trending song under it)
"""
import math, os
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
import story as S

SR = 48000
DUR = S.DUR
N = int(SR * DUR) + SR
rng = np.random.default_rng(3)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")

music = np.zeros((N, 2), np.float32)
sfx = np.zeros((N, 2), np.float32)
verb_send = np.zeros((N, 2), np.float32)

def note(n):  # MIDI -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)

NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
def m(s):  # "A3" -> midi
    return 12 * (int(s[-1]) + 1) + NAMES[s[0]] + (1 if "#" in s else 0)

def lp(x, fc, order=2):
    return sosfilt(butter(order, min(fc, SR / 2 - 100) / (SR / 2), "low", output="sos"), x, axis=0)

def hp(x, fc, order=2):
    return sosfilt(butter(order, fc / (SR / 2), "high", output="sos"), x, axis=0)

def bp(x, f1, f2, order=2):
    return sosfilt(butter(order, [f1 / (SR / 2), min(f2, SR / 2 - 100) / (SR / 2)], "band", output="sos"), x, axis=0)

def place(bus, sig, t, gain=1.0, pan=0.0, send=0.0):
    i = int(t * SR)
    if i >= N or i + len(sig) <= 0:
        return
    if sig.ndim == 1:
        l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
        sig = np.stack([sig * l, sig * r], -1) * 1.414
    j0 = max(0, -i); i = max(0, i)
    seg = sig[j0:j0 + N - i] * gain
    bus[i:i + len(seg)] += seg
    if send:
        verb_send[i:i + len(seg)] += seg * send

def env_adsr(n, a, d, s, r, sus_len):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), 1.0)
    e = np.where((t >= a) & (t < a + d), 1 - (1 - s) * (t - a) / max(d, 1e-4), e)
    e = np.where((t >= a + d) & (t < sus_len), s, e)
    e = np.where(t >= sus_len, s * np.exp(-(t - sus_len) / max(r, 1e-4) * 4), e)
    return e

# --------------------------------------------------------------- instruments
def piano(midi, dur=2.5, vel=0.5):
    f = note(midi)
    n = int(SR * (dur + 1.5))
    t = np.arange(n) / SR
    out = np.zeros(n)
    B = 0.00035
    for k in range(1, 10):
        fk = k * f * math.sqrt(1 + B * k * k)
        if fk > 16000:
            break
        amp = (1 / k ** 1.25) * (1.0 if k == 1 else 0.7)
        dec = 0.55 + 0.45 * k + f / 900
        out += amp * np.sin(2 * math.pi * fk * t + rng.random() * 6) * np.exp(-t * dec)
    att = np.minimum(t / 0.003, 1)
    rel = np.where(t > dur, np.exp(-(t - dur) * 6), 1.0)
    ham = hp(rng.normal(0, 1, n), 2000) * np.exp(-t * 80) * 0.03
    s = (out * att * rel + ham) * vel * (0.75 + 0.25 * vel)
    return lp(s, 2500 + 5000 * vel)

def supersaw(freqs, dur, cutoff=1400, a=0.8, r=1.2, voices=5, det=0.12):
    n = int(SR * (dur + r * 1.5))
    t = np.arange(n) / SR
    out = np.zeros(n)
    for f in freqs:
        for v in range(voices):
            d = (v - (voices - 1) / 2) * det / voices
            ff = f * 2 ** (d / 12)
            ph = rng.random()
            out += 2 * ((ff * t + ph) % 1.0) - 1
    out /= (len(freqs) * voices) ** 0.5 * 2.2
    out = lp(out, cutoff, 2)
    e = env_adsr(n, a, 0.2, 0.9, r, dur)
    return out * e

def strings(freqs, dur, a=0.6, cutoff=2600):
    n = int(SR * (dur + 2.0))
    t = np.arange(n) / SR
    out = np.zeros(n)
    for f in freqs:
        for v in range(3):
            vib = 1 + 0.004 * np.sin(2 * math.pi * (5.2 + v * 0.3) * t + v)
            ph = np.cumsum(f * (1 + (v - 1) * 0.003) * vib) / SR
            out += 2 * (ph % 1.0) - 1
    out = lp(out, cutoff, 2) / (len(freqs) * 3) ** 0.5 * 0.5
    return out * env_adsr(n, a, 0.3, 0.85, 1.4, dur)

def choir(freqs, dur):
    x = supersaw(freqs, dur, cutoff=5000, a=1.2, r=2.0, voices=4, det=0.18)
    y = bp(x, 650, 950) * 1.2 + bp(x, 1050, 1300) * 0.8 + bp(x, 2600, 3000) * 0.3
    return y

def sine_sweep(f0, f1, dur, dec):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 30)
    ph = 2 * math.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * dec)

def kick(v=1.0):
    k = sine_sweep(140, 46, 0.5, 9)
    k[: int(0.004 * SR)] += rng.normal(0, 0.3, int(0.004 * SR))
    return np.tanh(k * 1.6) * v

def snare(v=1.0):
    n = int(0.35 * SR); t = np.arange(n) / SR
    s = bp(rng.normal(0, 1, n), 1500, 7000) * np.exp(-t * 18) * 0.8
    s += np.sin(2 * math.pi * 190 * t) * np.exp(-t * 25) * 0.6
    return s * v

def hat(v=1.0):
    n = int(0.08 * SR); t = np.arange(n) / SR
    return hp(rng.normal(0, 1, n), 7000) * np.exp(-t * 60) * v

def tom(f=110, v=1.0):
    return np.tanh(sine_sweep(f * 1.6, f, 0.6, 7) * 1.3) * v

def sub(f, dur, v=1.0):
    n = int(SR * dur); t = np.arange(n) / SR
    s = np.sin(2 * math.pi * f * t) + 0.25 * np.sin(4 * math.pi * f * t)
    return s * np.minimum(t / 0.01, 1) * np.exp(-t * 1.2) * v

def noise_env(dur, fc_lo, fc_hi, attack, decay, v=1.0):
    n = int(SR * dur); t = np.arange(n) / SR
    x = bp(rng.normal(0, 1, n), fc_lo, fc_hi)
    return x * np.minimum(t / max(attack, 1e-3), 1) * np.exp(-t * decay) * v

def impact(v=1.0):
    n = int(3.0 * SR); t = np.arange(n) / SR
    boom = np.sin(2 * math.pi * (38 + 40 * np.exp(-t * 8)) * t) * np.exp(-t * 1.6)
    crack = lp(rng.normal(0, 1, n), 3000) * np.exp(-t * 14) * 0.5
    return np.tanh((boom + crack) * 1.5) * v

def thunder(v=1.0, dur=4.0):
    n = int(dur * SR); t = np.arange(n) / SR
    br = np.cumsum(rng.normal(0, 1, n)); br -= lp(br, 5)
    br /= np.abs(br).max() + 1e-9
    rum = lp(br, 400) * 3
    envl = np.exp(-t * 0.9) * (0.5 + 0.5 * lp(np.abs(rng.normal(0, 1, n)), 6) * 4)
    crack = hp(rng.normal(0, 1, n), 1500) * np.exp(-t * 9) * 0.25
    return np.tanh((rum * envl + crack) * 1.2) * v

def whoosh(dur=0.6, up=True, v=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.normal(0, 1, n)
    out = np.zeros(n)
    blocks = 24
    for b in range(blocks):
        a, c = b * n // blocks, (b + 1) * n // blocks
        u = b / blocks if up else 1 - b / blocks
        fc = 300 + 4000 * u ** 2
        out[a:c] = bp(x[a:c], fc * 0.7, fc * 1.4)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return out * e * v

def riser(dur, v=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    u = t / dur
    x = whoosh(dur, True, 1.0) * (u ** 2) * 2
    f = 110 * 2 ** (u * 3)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return (x + lp(saw, 3000) * 0.15 * u ** 3) * v

def heartbeat(v=1.0):
    a = sub(52, 0.25, 1.0) * np.exp(-np.arange(int(0.25 * SR)) / SR * 14)
    out = np.zeros(int(0.7 * SR))
    out[: len(a)] += a
    i = int(0.22 * SR); out[i:i + len(a)] += a * 0.7
    return lp(out, 200) * v

def step_crowd(v=1.0):
    n = int(0.25 * SR); t = np.arange(n) / SR
    thud = lp(rng.normal(0, 1, n), 300) * np.exp(-t * 30) * 2
    wet = bp(rng.normal(0, 1, n), 1500, 6000) * np.exp(-t * 35) * 0.25
    return (thud + wet) * v

def step_hero(v=1.0):
    n = int(0.3 * SR); t = np.arange(n) / SR
    thud = lp(rng.normal(0, 1, n), 500) * np.exp(-t * 40) * 1.4
    splash = bp(rng.normal(0, 1, n), 2000, 9000) * np.exp(-t * 18) * (0.6 + 0.4 * np.sin(t * 900)) * 0.45
    return (thud + splash) * v

def glitch(dur=0.6):
    n = int(dur * SR); out = np.zeros(n)
    i = 0
    while i < n:
        L = int(rng.uniform(0.01, 0.05) * SR)
        f = rng.choice([800, 1200, 2400, 3200, 600])
        t = np.arange(min(L, n - i)) / SR
        if rng.random() < 0.7:
            out[i:i + len(t)] = np.sign(np.sin(2 * math.pi * f * t)) * 0.25
        i += L + int(rng.uniform(0, 0.03) * SR)
    return lp(out, 6000)

def chime(midi, v=1.0):
    n = int(4 * SR); t = np.arange(n) / SR
    f = note(midi)
    s = sum(np.sin(2 * math.pi * f * r * t) * a * np.exp(-t * d) for r, a, d in
            ((1, 1, 0.8), (2.76, 0.4, 2.0), (5.4, 0.2, 3.5), (8.9, 0.1, 5)))
    return s * v

# --------------------------------------------------------------- harmony
CH = {
    "Am": (m("A2"), [m("A3"), m("C4"), m("E4")]),
    "F": (m("F2"), [m("F3"), m("A3"), m("C4")]),
    "C": (m("C3"), [m("G3"), m("C4"), m("E4")]),
    "G": (m("G2"), [m("G3"), m("B3"), m("D4")]),
    "Fmaj7": (m("F2"), [m("A3"), m("C4"), m("E4")]),
}
BAR = 2.4
PROG = ["Am", "F", "C", "G"]

def arpeggio(t0, chord, bars=1, vel=0.32, sub8=True, octave=0):
    root, tri = CH[chord]
    pat = [root + 12, tri[0], tri[1], tri[2], tri[1] + 12, tri[2], tri[1], tri[0]]
    step = BAR / 8
    for b in range(bars):
        for i, nn in enumerate(pat):
            tt = t0 + b * BAR + i * step
            v = vel * (1.0 if i % 4 == 0 else 0.75)
            place(music, piano(nn + octave, 0.6, v), tt, 0.5, pan=((nn % 12) / 12 - 0.5) * 0.6, send=0.35)

def melody(notes, vel=0.45):
    for tt, nn, d in notes:
        place(music, piano(m(nn), d, vel), tt, 0.55, pan=0.15, send=0.45)

def pad(t0, chord, dur, g=0.18, cutoff=1300):
    root, tri = CH[chord]
    place(music, supersaw([note(x) for x in tri] + [note(root + 12)], dur, cutoff=cutoff), t0, g, send=0.5)

def bass(t0, chord, dur, g=0.35):
    root, _ = CH[chord]
    place(music, lp(sub(note(root), dur, 1.0) * np.minimum(1, np.exp(-(np.arange(int(SR * dur)) / SR - dur + 0.3).clip(0) * 6)), 900), t0, g)

# Section A: the loop (0 - 9.6)
for b, ch in enumerate(PROG):
    t0 = b * BAR
    arpeggio(t0, ch, vel=0.28)
    pad(t0, ch, BAR, g=0.12, cutoff=900)
    bass(t0, ch, BAR, 0.22)
melody([(1.2, "E5", 1.0), (2.4, "C5", 1.2), (3.6, "A4", 1.0), (4.8, "C5", 1.0), (6.0, "B4", 0.8),
        (6.6, "A4", 0.6), (7.2, "G4", 1.0), (8.4, "B4", 1.2)], 0.38)
# machine pulse with the crowd's footfalls
for k in range(int(9.6 / 0.6) + 1):
    place(music, kick(0.35), k * 0.6, 0.5)

# Section B: phone dies, silence, the light (9.6 - 16.2)
place(music, supersaw([note(m("A2")), note(m("E3"))], 2.2, cutoff=500, a=0.05, r=0.3), 9.6, 0.12, send=0.3)
place(music, chime(m("E6"), 0.25), 11.75, 0.5, pan=0.3, send=0.8)
place(music, chime(m("B6"), 0.18), 12.35, 0.5, pan=0.4, send=0.8)
place(music, strings([note(m("E5")), note(m("C5"))], 1.3, a=0.7), 11.8, 0.18, send=0.7)
place(music, choir([note(m("C4")), note(m("E4")), note(m("G4"))], 1.6), 11.7, 0.35, send=0.8)
place(music, supersaw([note(m("A1")), note(m("E2"))], 3.0, cutoff=260, a=0.6, r=1.0), 13.8, 0.35, send=0.2)
# heart ignition chord
place(music, choir([note(m("A3")), note(m("C4")), note(m("E4"))], 1.2), 15.2, 0.4, send=0.9)
place(music, piano(m("A4"), 1.5, 0.55), 15.6, 0.6, send=0.6)
place(music, piano(m("E5"), 1.5, 0.45), 15.9, 0.6, send=0.6)

# Section C: walking + first climb (16.2 - 25.8)
for b, ch in enumerate(PROG):
    t0 = 16.2 + b * BAR
    arpeggio(t0, ch, vel=0.33 + 0.04 * b)
    pad(t0, ch, BAR, g=0.15, cutoff=1300 + 300 * b)
    bass(t0, ch, BAR, 0.32)
    if b >= 1:
        root, tri = CH[ch]
        place(music, strings([note(x + 12) for x in tri], BAR, a=0.5), t0, 0.16 + 0.04 * b, send=0.5)
    if b >= 2:
        for k in range(4):
            place(music, kick(0.55), t0 + k * 0.6, 0.55)
        place(music, snare(0.45), t0 + 0.6, 0.35, send=0.4); place(music, snare(0.45), t0 + 1.8, 0.35, send=0.4)
melody([(16.8, "A4", 0.6), (17.4, "C5", 0.6), (18.0, "E5", 1.2), (19.2, "F5", 0.6), (19.8, "E5", 0.6),
        (20.4, "C5", 1.2), (21.6, "E5", 0.6), (22.2, "G5", 0.6), (22.8, "E5", 1.2), (24.0, "D5", 0.6),
        (24.6, "B4", 0.6), (25.2, "D5", 0.5)], 0.5)
place(music, riser(1.2, 0.25), 24.6, 0.6)

# Section D: the fall, then the rise (25.8 - 31.2)
place(music, heartbeat(0.9), 26.6, 0.9)
place(music, heartbeat(0.7), 27.3, 0.9)
place(music, supersaw([note(m("A1"))], 1.8, cutoff=200, a=0.3, r=0.5), 26.4, 0.3)
place(music, riser(1.0, 0.5), 26.9, 0.8)
D = [("Am", 27.9), ("F", 28.725), ("C", 29.55), ("G", 30.375)]
for ch, t0 in D:
    root, tri = CH[ch]
    place(music, supersaw([note(x) for x in tri] + [note(root + 12)], 0.825, cutoff=3200, a=0.02, r=0.3), t0, 0.22, send=0.4)
    place(music, strings([note(x + 12) for x in tri], 0.825, a=0.05, cutoff=4000), t0, 0.28, send=0.5)
    for k in range(int(0.825 / 0.15)):
        place(music, lp(sub(note(root), 0.14, 1.0), 1500), t0 + k * 0.15, 0.3)
t = 27.9
while t < 31.15:
    k = round((t - 27.9) / 0.15)
    if k % 4 == 0:
        place(music, kick(0.9), t, 0.7)
    if k % 8 == 4:
        place(music, snare(0.9), t, 0.55, send=0.5)
    place(music, hat(0.5 if k % 2 else 0.3), t, 0.25, pan=0.3)
    t += 0.15
melody([(27.9, "A5", 0.4), (28.3, "C6", 0.4), (28.725, "A5", 0.6), (29.55, "G5", 0.4), (29.95, "E5", 0.4),
        (30.375, "D5", 0.4), (30.775, "B4", 0.4)], 0.62)
place(music, whoosh(1.2, True, 0.35), 30.0, 0.7)

# Section E: sunrise (31.2 - 36)
place(music, impact(0.8), 31.2, 0.45, send=0.6)
place(music, hp(rng.normal(0, 1, int(4.5 * SR)), 5000) * np.exp(-np.arange(int(4.5 * SR)) / SR * 1.2) * 0.25, 31.2, 0.5, send=0.8)
for f_, g in ((["C3", "G3", "C4", "E4", "G4"], 0.22),):
    place(music, supersaw([note(m(x)) for x in f_], 4.4, cutoff=2400, a=0.1, r=1.8), 31.2, g, send=0.7)
place(music, strings([note(m(x)) for x in ("E5", "G5", "C6")], 4.4, a=0.3), 31.2, 0.3, send=0.7)
place(music, choir([note(m(x)) for x in ("C4", "E4", "G4", "C5")], 4.2), 31.2, 0.5, send=0.9)
place(music, sub(note(m("C2")), 4.0, 1.0), 31.2, 0.4)
melody([(31.2, "C6", 1.5), (32.4, "G5", 1.0), (33.0, "E5", 1.0), (33.6, "D5", 1.0), (34.2, "C5", 2.0)], 0.5)
arpeggio(33.6, "Fmaj7", vel=0.22, octave=12)

# Section F: the one who looks up (36 - 40)
for ch, t0, d in (("Am", 36.0, 1.2), ("F", 37.2, 1.2), ("C", 38.4, 1.6)):
    root, tri = CH[ch]
    for i, nn in enumerate([root + 12] + tri):
        place(music, piano(nn, d + 0.5, 0.25), t0 + i * 0.12, 0.5, send=0.5)
    pad(t0, ch, d, g=0.10, cutoff=1000)
melody([(36.6, "E5", 0.6), (37.2, "C5", 0.6), (37.6, "A5", 1.0), (38.4, "G5", 1.6), (39.0, "E5", 1.4)], 0.42)
place(music, chime(m("E6"), 0.2), 37.6, 0.5, pan=0.3, send=0.9)
place(music, heartbeat(0.5), 38.35, 0.8)

# --------------------------------------------------------------- sound design
# rain bed
n = N
pink = np.cumsum(rng.normal(0, 1, (n, 2)), 0)
pink = hp(pink, 20)
pink /= np.abs(pink).max()
rain = bp(rng.normal(0, 1, (n, 2)), 900, 9000) * 0.5 + lp(pink, 300) * 0.4
drops = np.zeros((n, 2))
for _ in range(int(DUR * 90)):
    i = rng.integers(0, n - 2000); L = rng.integers(200, 900)
    drops[i:i + L, rng.integers(0, 2)] += hp(rng.normal(0, 1, L), 3000) * np.exp(-np.arange(L) / L * 6) * rng.uniform(0.1, 0.5)
tt = np.arange(n) / SR
ra = np.array([S.rain_amt(x) for x in np.arange(0, n / SR, 0.05)])
ra = np.interp(tt, np.arange(len(ra)) * 0.05, ra)
sfx += ((rain * 0.11 + drops * 0.08) * ra[:, None]).astype(np.float32)
# thunder with each lightning flash
for tl, _ in S.LIGHTNING:
    place(sfx, thunder(1.0), tl + 0.15, 0.28, pan=rng.uniform(-0.5, 0.5), send=0.3)
# crowd steps on the belt (every beat), quieter after the hero leaves
for k in range(int(DUR / 0.6) + 1):
    t0 = k * 0.6
    g = 0.30 if t0 < 9.6 else (0.18 if t0 < 16.2 else (0.1 if t0 < 21.6 else (0.04 if t0 < 36 else 0.18)))
    for j in range(5):
        place(sfx, step_crowd(1.0), t0 + rng.uniform(-0.03, 0.04), g / 2.2, pan=rng.uniform(-0.7, 0.7))
# belt hum
hum = (np.sin(2 * math.pi * 55 * tt) * 0.5 + np.sin(2 * math.pi * 110 * tt) * 0.2) * (1 + 0.3 * np.sin(2 * math.pi * 1.6 * tt))
hum_e = np.interp(tt, [0, 16, 21, 36, 37, 40], [1, 1, 0.3, 0.2, 0.8, 0.8]) * np.interp(tt, [30, 32, 36], [1, 0, 1])
sfx += (np.stack([hum, hum], -1) * 0.025 * hum_e[:, None]).astype(np.float32)
# the phone
place(sfx, glitch(0.6), 9.6, 0.25, pan=-0.1)
place(sfx, sine_sweep(900, 200, 0.4, 6) * 0.3, 10.2, 0.4)
place(sfx, step_hero(1.4), 10.8, 0.5)                    # bump
place(sfx, whoosh(0.3, False, 0.4), 10.85, 0.5)
place(sfx, noise_env(0.1, 2000, 8000, 0.001, 50, 0.6), 11.28, 0.4)   # phone hits the belt
# jump + landing
place(sfx, whoosh(0.55, True, 0.6), 13.25, 0.6)
place(sfx, impact(1.0), 13.8, 0.55, send=0.5)
place(sfx, noise_env(0.6, 1500, 9000, 0.002, 7, 0.7), 13.8, 0.5, send=0.4)  # splash
for k in range(3):
    place(sfx, heartbeat(0.8), 14.2 + k * 0.42, 0.8)
place(sfx, riser(0.5, 0.4), 15.1, 0.5)
place(sfx, impact(0.4), 15.6, 0.35, send=0.8)             # heart ignites
# hero footsteps while walking (footfalls every 0.6s)
for k in range(int((21.6 - 16.2) / 0.6) + 1):
    place(sfx, step_hero(0.8), 16.2 + 0.6 * k + 0.05, 0.45, pan=0.1)
# climbing steps
for tl, td, f, k in S.EVENTS:
    v = 0.75 if tl < 27 else 0.95
    place(sfx, step_hero(v), td, 0.45, pan=0.15)
    place(music, tom(90 + 4 * min(k, 18), 0.6 if tl < 27 else 0.0), td, 0.25, send=0.3)
# slip + fall down the stairs
place(sfx, noise_env(0.25, 2500, 9000, 0.001, 18, 0.8), 25.85, 0.4)
place(sfx, whoosh(0.4, False, 0.5), 25.9, 0.5)
for tt_, v in ((26.12, 0.9), (26.27, 0.7), (26.42, 1.0)):
    place(sfx, impact(v * 0.6), tt_, 0.4, send=0.3)
place(sfx, step_hero(1.0), 27.6, 0.4)

# --------------------------------------------------------------- reverb + mix
def make_ir(sec=2.8):
    n = int(sec * SR); t = np.arange(n) / SR
    ir = rng.normal(0, 1, (n, 2)) * np.exp(-t * 2.6)[:, None]
    ir = lp(ir, 6000)
    ir[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))[:, None]
    return ir / np.sqrt((ir ** 2).sum(0))

ir = make_ir()
wet = np.stack([fftconvolve(verb_send[:, c], ir[:, c])[:N] for c in range(2)], -1)

def finish(x):
    x = x[: int(DUR * SR)]
    t = np.arange(len(x)) / SR
    fade = np.clip(t / 0.25, 0, 1) * np.clip((DUR - t) / 1.2, 0, 1)
    x = x * fade[:, None]
    # gentle glue compression + limiter
    rms = np.sqrt(lp(np.mean(x ** 2, 1), 8).clip(1e-9))
    gain = np.minimum(1.0, (0.22 / rms) ** 0.35)
    x = x * gain[:, None]
    r = np.sqrt(np.mean(x ** 2))
    x = x * (10 ** (-17 / 20) / max(r, 1e-6))
    x = np.tanh(x * 1.1) / np.tanh(1.1)
    return (np.clip(x, -0.98, 0.98) * 32767).astype(np.int16)

def wav(path, x):
    import wave
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(x.tobytes())

full = music + sfx + wet * 0.55
wav(os.path.join(OUT, "mix_full.wav"), finish(full))
sfx_wet = sfx.copy()
wav(os.path.join(OUT, "sfx_only.wav"), finish(sfx_wet * 1.6))
print("audio done")
