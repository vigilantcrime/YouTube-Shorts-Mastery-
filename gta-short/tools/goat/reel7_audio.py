"""Reel 7 'The Copy' sound, frame-locked to src/goat/reel/Reel7.tsx (beat = 15 frames = 120 bpm)."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(780)
BREAK, FALL = 330, 440
B = 0.5
# Part A: steady dance groove (120 bpm), the copy's steps land late
t = 0.0; k = 0
while t < fr(BREAK) - 0.01:
    if k % 2 == 0: mx.M(kick(0.8), t, 1.0, 0, 0.05)
    if k % 4 == 2: mx.M(clap(), t, 0.4, 0, 0.3)
    mx.M(hat(), t + B / 2, 0.08, 0.3, 0.1)
    if k % 8 in (0, 3, 6): mx.M(sub808(36 + (k // 8) % 2 * 3, 0.6, 0.45), t, 1.0, 0, 0.05)
    mx.M(piano([64, 67, 71, 67][k % 4] + 12, 0.5, 0.12), t, 0.3, 0.4, 0.4)
    mx.S(step(0.5), t, 1.0, -0.3); mx.S(step(0.4), t + fr(8), 1.0, 0.4)
    t += B; k += 1
mx.S(applause(7.0, 0.5), fr(110), 1.0, 0.4, 0.4); mx.S(crowd(7.0, 0.25), fr(110), 1.0, 0.5, 0.4)
# Part B: record-stop, broken off-grid hits only he can follow
n = int(0.6 * SR); tt_ = np.arange(n) / SR; f = 400 * np.exp(-tt_ * 6); mx.S(np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 * np.exp(-tt_ * 3), fr(BREAK - 4), 0.8)
for h in (6, 11, 15, 33, 37, 41, 44, 64, 68, 74, 79, 82, 104, 110):
    mx.M(kick(0.9), fr(BREAK + h), 1.0, 0, 0.1); mx.M(snare(), fr(BREAK + h), 0.25, 0.2 * np.sin(h), 0.3); mx.S(step(0.6), fr(BREAK + h), 1.0, -0.3)
for h in (16, 26, 45, 70, 92): mx.S(step(0.35), fr(BREAK + h), 1.0, 0.4)
# the copy tangles and falls
mx.S(whoosh(0.4, 300, 3000), fr(FALL), 0.5, 0.4); mx.S(impact(48, 1.0, 0.9), fr(FALL + 16), 0.8, 0.4, 0.4)
mx.S(mutter(91, 1.2), fr(FALL + 18), 0.6, 0.3, 0.5)
# crowd turns: cheers, the light floods, big drop
mx.S(applause(9.0, 0.7), fr(FALL + 40), 1.0, -0.2, 0.4); mx.S(crowd(9.0, 0.35), fr(FALL + 40), 1.0, -0.1, 0.4)
mx.S(whoosh(1.6, 100, 1800), fr(FALL + 40), 0.4, 0, 0.6); mx.S(impact(36, 2.0, 0.2), fr(FALL + 60), 0.7, 0, 0.6)
mx.M(choir([60, 64, 67, 72], 9.5, 0.05), fr(FALL + 50), 1.0, 0, 0.8)
beat(mx, fr(FALL + 60), fr(760), 120, 36, 1.0, [72, 76, 79, 84])
mx.S(impact(40, 1.8, 0.1), fr(760), 0.6, 0, 0.7)
mx.typing([(14, 186, 'THEY COPIED EVERY MOVE.'), (196, 326, 'AND GOT THE APPLAUSE FOR IT.'), (336, 476, 'SO HE CHANGED THE RHYTHM.'), (486, 640, 'THEY CAN COPY YOUR MOVES. NOT YOUR TIMING.'), (650, 760, 'BE IMPOSSIBLE TO FOLLOW.')])
mx.write(sys.argv[1])
