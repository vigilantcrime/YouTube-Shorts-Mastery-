"""Limb list of char3d.py without Blender (for motion checks)."""
import anim as A
PARTS = [
    ("torso", "P", "C", A.R_TORSO, A.R_TORSO * 0.95), ("neck", "C", "Hn", A.R_NECK, A.R_NECK),
    ("uaL", "shoL", "elbowL", A.R_UA, A.R_FA), ("faL", "elbowL", "handL", A.R_FA, A.R_FA * 0.95),
    ("uaR", "shoR", "elbowR", A.R_UA, A.R_FA), ("faR", "elbowR", "handR", A.R_FA, A.R_FA * 0.95),
    ("thL", "hipL", "kneeL", A.R_TH, A.R_SH), ("shL", "kneeL", "ankleL", A.R_SH, A.R_SH * 0.92),
    ("thR", "hipR", "kneeR", A.R_TH, A.R_SH), ("shR", "kneeR", "ankleR", A.R_SH, A.R_SH * 0.92),
]
