"""Reel 10 'The Bridge' sound, frame-locked to src/goat/reel/Reel10.tsx."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(800)
CUT = 230
mx.S(wind(26.0, False) * 0.35, 0.0, 1.0, 0, 0.3)  # canyon wind
for i, m in enumerate([62, 66, 69, 74, 73, 69, 66, 64]): mx.M(piano(m, 2.4, 0.22), 0.4 + i * 0.7, 0.4, 0.3 * np.sin(i), 0.6)
mx.M(pad([50, 57, 62, 66], 7.6, 0.035, 1500), 0.0, 1.0, 0, 0.5)
for k in range(8): mx.S(step(0.4), fr(20 + k * 12), 1.0, -0.3)
for k in range(10): mx.S(wood(0.45), fr(87 + k * 15), 1.0, 0.0, 0.3); mx.S(rope_creak(0.5) * 0.6, fr(80 + k * 15), 1.0, 0.1, 0.4)
mx.M(drone(3.0, 38.9, 0.08), fr(150), 1.0)
# the knife and the cut
mx.S(blade(), fr(198), 0.7, -0.5, 0.5); mx.S(stab(), fr(214), 0.4, 0, 0.6)
mx.S(snap(), fr(CUT), 1.0, -0.4, 0.4); mx.S(whoosh(1.2, 120, 2200), fr(CUT + 2), 0.7, 0.2, 0.5)
mx.S(impact(45, 1.5, 1.0), fr(CUT + 20), 1.0, 0.4, 0.5); mx.S(debris(1.0), fr(CUT + 20), 0.4, 0.4, 0.4); mx.S(tinnitus(2.5), fr(CUT + 22), 1.0)
for k in range(4): mx.S(wood(0.6), fr(CUT + 30 + k * 11), 0.4, 0.4, 0.5)
mx.M(drone(5.0, 36.7, 0.11), fr(CUT + 20), 1.0)
# the climb: rhythmic grips + rising pulse
for k in range(16): mx.S(wood(0.55), fr(336 + k * 11), 1.0, 0.3, 0.3); mx.S(grab() * 0.4, fr(340 + k * 11), 1.0, 0.3)
beat(mx, fr(336), fr(530), 112, 38, 0.7, [62, 66, 69, 74])
# the summit
mx.S(grab(), fr(522), 0.8, 0.4); mx.S(impact(50, 0.8, 0.6), fr(556), 0.6, 0.4)
mx.S(impact(36, 2.0, 0.2), fr(560), 0.6, 0, 0.6); mx.S(shimmer(1.2), fr(560), 0.6, 0, 0.8)
mx.M(choir([62, 66, 69, 74], 7.6, 0.055), fr(556), 1.0, 0, 0.8); mx.M(pad([50, 57, 66, 69, 74], 7.6, 0.045, 2400), fr(556), 1.0, 0, 0.7)
mx.S(rumble(3.0) * 0.5, fr(610), 0.6, -0.5, 0.4)  # the gap widening
for k in range(8): mx.S(step(0.45), fr(600 + k * 11), 1.0, 0.4)
beat(mx, fr(620), fr(780), 120, 38, 0.8, [74, 78, 81, 86])
mx.S(impact(40, 1.8, 0.1), fr(780), 0.6, 0, 0.7)
mx.typing([(14, 196, 'HE TRUSTED HIM WITH THE ROPE.'), (212, 316, 'HALFWAY ACROSS, HE CUT IT.'), (336, 510, 'SO HE CLIMBED IT.'), (606, 776, 'THEY CUT THE ROPE. THEY STAYED BEHIND.')])
mx.write(sys.argv[1])
