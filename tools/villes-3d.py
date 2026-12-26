#!/usr/bin/env python3
"""Les villes de la tournée, en jouets 3D, avec les briques de decors-3d.py. Modèles entièrement originaux.

    python3 tools/villes-3d.py apercu dossier noms largeur échantillons
    python3 tools/villes-3d.py tout [noms]                 public/decors/, 1920×1080, 200 Ko au plus
    python3 tools/villes-3d.py vehicules [dossier] [noms]  public/voyage/ : le vapeur, le train, le paquebot et le bouquet, sur fond transparent

La Nouvelle-Orléans et Memphis ont déjà le leur : la parade et le fleuve. À l'écran, l'affiche cache la moitié droite
et le canard le bas à gauche : ce qui fait reconnaître la ville est donc un peu à gauche du centre, et assez haut.
"""
import importlib.util
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image, ImageOps

spec = importlib.util.spec_from_file_location("decors3d", Path(__file__).resolve().parent / "decors-3d.py")
decors = importlib.util.module_from_spec(spec)
spec.loader.exec_module(decors)
sax3d, srgb, V, UP, unit, rad, chair = decors.sax3d, decors.srgb, decors.V, decors.UP, decors.unit, decors.rad, decors.chair

BULB = "#FFE3A0|0.3|7"


# ---------------------------------------------------------------- accessoires

def bulbs(s, points, r=0.16, mat=BULB):
    for p in points:
        s.ball(V(*p), r, mat)


def around_box(x, y, z, w, h, step):
    """Points régulièrement espacés sur le bord d'un panneau qui nous fait face."""
    across, up = max(2, round(w / step)), max(2, round(h / step))
    return ([(x - w / 2 + w * i / across, y, z + q * h / 2) for q in (-1, 1) for i in range(across + 1)]
            + [(x + q * w / 2, y, z - h / 2 + h * j / up) for q in (-1, 1) for j in range(1, up)])


STROKES = {
    "J": [[(0.02, 0.28), (0.08, 0.06), (0.29, 0.0), (0.5, 0.06), (0.56, 0.3), (0.56, 1.0)]],
    "A": [[(0, 0), (0.3, 1)], [(0.3, 1), (0.6, 0)], [(0.11, 0.36), (0.49, 0.36)]],
    "Z": [[(0.02, 1), (0.58, 1)], [(0.58, 1), (0.02, 0)], [(0.02, 0), (0.6, 0)]],
}


def neon(s, text, x, y, z, h, mat, r, column=False):
    """Un mot en tubes de néon, de gauche à droite ou de haut en bas ; x, z : coin haut gauche."""
    for k, letter in enumerate(text):
        a, b = (x, z - h - k * h * 1.28) if column else (x + k * h * 0.8, z - h)
        for stroke in STROKES[letter]:
            s.tube([(a + u * h, y, b + v * h) for u, v in stroke], r, mat)


def neon_sax(s, x, y, z, k, gold, keys):
    """Le contour d'un saxophone en tube de néon : bec à gauche, pavillon ouvert à droite ; k : échelle."""
    middle = sax3d.spline([V(-1.75, 0, 1.45), V(-1.3, 0, 1.95), V(-0.75, 0, 1.75), V(-0.5, 0, 0.9), V(-0.25, 0, -0.6), V(0.1, 0, -1.6), V(0.85, 0, -1.95), V(1.5, 0, -1.35), V(1.75, 0, -0.35), V(2.1, 0, 0.75)], 60)
    widths = np.interp(np.linspace(0, 1, len(middle)), (0, 0.12, 0.3, 0.55, 0.75, 0.9, 1), (0.1, 0.12, 0.2, 0.3, 0.42, 0.62, 1.0))
    sides = [[], []]
    for i, (p, r) in enumerate(zip(middle, widths)):
        along = unit(middle[min(i + 1, len(middle) - 1)] - middle[max(i - 1, 0)])
        out = V(along[2], 0, -along[0])
        for side, q in zip(sides, (1, -1)):
            side.append(p + out * r * q)
    at = lambda p: (x + p[0] * k, y, z + p[2] * k)
    s.tube([at(p) for p in sides[0]], 0.12 * k, gold)
    s.tube([at(p) for p in sides[1]], 0.12 * k, gold)
    s.tube([at(sides[0][0]), at(sides[1][0])], 0.12 * k, gold)
    a, b = sides[0][-1], sides[1][-1]
    up = unit(middle[-1] - middle[-3]) * 0.24
    s.tube([at((a + b) / 2 + (a - b) / 2 * math.cos(t) + up * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 30)], 0.12 * k, gold)
    for dx, dz in ((0.35, 1.0), (0.42, 0.35), (0.5, -0.3), (0.62, -0.95)):
        s.lathe([(0.13 * k, 0), (0.21 * k, 0.05), (0.13 * k, 0.1)], V(x + (-0.42 + dx + 0.1) * k, y, z + dz * k), V(0, -1, 0), keys, 24)


def lamp_post(s, x, y, h, body, light, arms=0.0):
    """Réverbère à un globe, ou à deux si arms donne leur écart."""
    s.drum((x, y, 0), 0.6, 0.5, body, soft=0.15)
    s.drum((x, y, 0.3), 0.18, h - 0.3, body, soft=0.05)
    for dx in ((-arms, arms) if arms else (0,)):
        if arms:
            s.tube([(x, y, h - 0.9), (x + dx * 0.7, y, h - 0.7), (x + dx, y, h - 0.1)], 0.11, body)
        s.drum((x + dx, y, h - 0.1), 0.34, 0.22, body, soft=0.06)
        s.ball(V(x + dx, y, h + 0.62), 0.6, f"{light}|0.3|3.4")
    s.bulb((x, y - 1.2, h + 0.4), 420, light, 0.9)


def tower(s, x, y, w, h, mat, glass=None, share=0.3, steps=1, foot=-14, size=(0.5, 0.8), pitch=(1.15, 1.7)):
    """Immeuble au loin, en gradins ; glass : ses fenêtres allumées, au hasard."""
    low, wide = foot, w
    for k in range(steps):
        top = h if k == steps - 1 else foot + (h - foot) * (0.62 + 0.38 * (k + 1) / steps)
        s.box((x, y, (low + top) / 2), (wide, wide * 0.8, top - low), mat, 0.12)
        if glass:
            columns = max(1, int((wide - 0.7) / pitch[0]))
            for i in range(columns):
                for j in range(int(min(top - low, 15) / pitch[1])):
                    if s.rng.random() < share:
                        s.box((x + (i - (columns - 1) / 2) * pitch[0], y - wide * 0.4 - 0.05, top - 1.1 - j * pitch[1]), (size[0], 0.12, size[1]), glass, 0.04)
        low, wide = top, wide * 0.68


def bricks(s, x, y, w, h, mats, share=0.16, base=0.0):
    """Quelques briques qui dépassent : le mur se lit comme de la brique, sans en poser mille."""
    for j, z in enumerate(np.arange(base + 0.35, base + h - 0.3, 0.62)):
        for a in np.arange(x - w / 2 + 0.75 + (0.6 if j % 2 else 0), x + w / 2 - 0.6, 1.2):
            if s.rng.random() < share:
                s.box((a, y - 0.02, z), (1.08, 0.16, 0.5), mats[s.rng.integers(len(mats))], 0.08)


def car(s, x, y, paint, roof, checks=False):
    """Une berline ronde des années 1930, de profil, le nez à gauche."""
    chrome, tyre = "#EDE8F4|0.14|0|1", "#2A2338|0.7"
    s.box((x + 0.3, y, 1.75), (7.6, 3.0, 1.5), paint, 0.45)
    s.box((x - 2.7, y, 2.15), (3.4, 2.5, 1.5), paint, 0.55)
    s.box((x + 1.2, y, 3.3), (4.7, 2.7, 2.0), roof, 0.75)
    for a, w in ((-0.05, 1.5), (1.65, 1.45)):
        s.box((x + a + 0.1, y - 1.36, 3.35), (w, 0.16, 1.05), "#9FD6F0|0.08|0.35", 0.2)
    s.box((x - 1.02, y, 3.3), (0.3, 2.0, 1.0), "#9FD6F0|0.08|0.35", 0.1)
    s.box((x + 0.2, y - 1.55, 0.95), (4.2, 0.6, 0.22), chrome, 0.08)
    for wx in (-2.75, 3.0):
        s.sweep([V(x + wx + 1.5 * math.cos(a), y - 1.45, 1.0 + 1.42 * math.sin(a)) for a in np.linspace(-0.1, math.pi + 0.1, 24)], 0.42, paint, 16, flat=1.4, flat_dir=V(0, 1, 0))
        for side in (-1, 1):
            c = V(x + wx, y + side * 1.42, 1.02)
            s.lathe([(0.001, -0.3), (0.95, -0.3), (1.05, -0.18), (1.05, 0.18), (0.95, 0.3), (0.001, 0.3)], c, V(0, -1, 0), tyre, 40)
            s.lathe([(0.45, 0.31), (0.78, 0.31), (0.78, 0.36), (0.45, 0.36)], c, V(0, -1, 0), "#FFF6E4", 40)
            s.lathe([(0.44, 0.3), (0.4, 0.4), (0.001, 0.46)], c, V(0, -1, 0), chrome, 32)
    s.box((x - 4.5, y, 2.0), (0.3, 1.5, 1.3), chrome, 0.12)
    s.box((x - 4.75, y, 1.0), (0.35, 3.2, 0.4), chrome, 0.14)
    s.box((x + 4.3, y, 1.05), (0.35, 3.2, 0.4), chrome, 0.14)
    for side in (-1.05, 1.05):
        s.lathe([(0.001, -0.6), (0.3, -0.45), (0.46, 0), (0.5, 0.12)], V(x - 4.2, y + side, 2.75), V(-1, 0, 0), chrome, 32)
        s.ball(V(x - 4.32, y + side, 2.75), 0.4, "#FFF0C0|0.3|6")
    s.ball(V(x + 4.15, y - 1.2, 2.1), 0.2, "#FF5A4A|0.3|3")
    s.bulb((x - 6.2, y - 0.6, 2.4), 90, "#FFE9B8", 0.5)
    if checks:
        for k in range(20):
            s.box((x - 0.95 + 0.235 * k, y - 1.53, 2.2 + 0.12 * (1 if k % 2 else -1)), (0.225, 0.06, 0.23), "#2A2338|0.5", 0.01)
        s.box((x + 1.2, y, 4.5), (1.3, 0.8, 0.5), "#FFF6E4|0.4|2.2", 0.16)


# ---------------------------------------------------------------- les villes

def pont(s):
    """Saint-Louis : le quai pavé au soleil couchant, le grand pont d'acier, et un piano à ragtime."""
    s.backdrop("#FFE7A8", "#FFA070", "#A8568E")
    s.materials["eau"] = sax3d.material("eau", tuple(srgb("#6A90A8")), 0, 0.08, 0.5, bump=0.03)
    s.add([(-140, 7, -2.2), (140, 7, -2.2), (140, 60, -2.2), (-140, 60, -2.2)], [(0, 1, 2, 3)], "eau", smooth=False)
    s.ball(V(-7.5, 58, 5.6), 5.0, "#FFF3C4|0.8|2.4")
    for k, (x, w, h) in enumerate(((-38, 17, 3.0), (-17, 15, 1.6), (3, 17, 2.4), (24, 17, 1.8), (42, 15, 3.4))):
        s.blob((x, 53, -4), (w, 4, h + 4), ("#B8698A", "#A95F84")[k % 2] + "|0.9")
    for k, x in enumerate(np.arange(-44, 46, 3.4)):
        s.blob((x, 48 + k % 3, -1.4), (2.4, 2.0, 1.7 + 0.7 * math.sin(k * 1.9)), ("#8C5478", "#96597D", "#824E72")[k % 3] + "|0.9")
    # Le pont : trois grandes arches doubles, deux tabliers, des piles de pierre.
    steel, deep, stone, light = "#C0523A|0.4", "#9C3F36|0.45", "#F3D2A4|0.75", "#FFE6C0|0.7"
    y0, piers = 31.0, (-32.4, -15.0, 2.4, 19.8, 37.2)
    for x in piers:
        s.box((x, y0, 0.6), (2.5, 6.6, 7.4), stone, 0.25)
        s.box((x, y0, 4.5), (3.1, 7.2, 0.5), light, 0.12)
        s.box((x, y0, 6.2), (1.9, 6.0, 3.0), stone, 0.2)
        s.drum((x, y0 - 2.6, 7.8), 0.5, 0.9, light, 0.34, soft=0.08)
        s.ball(V(x, y0 - 2.6, 9.3), 0.62, "#FFF3C4|0.3|2.2")
    s.box((2.4, y0, 5.0), (72, 5.4, 0.4), deep, 0.1)
    s.box((2.4, y0, 7.6), (72, 6.2, 0.5), light, 0.12)
    for z in (8.5, 8.95):
        s.tube([(-36, y0 - 3.0, z), (40, y0 - 3.0, z)], 0.08, deep)
    for x in np.arange(-36, 40, 1.24):
        s.tube([(x, y0 - 3.0, 7.8), (x, y0 - 3.0, 8.95)], 0.06, deep)
        s.tube([(x, y0 - 2.7, 5.1), (x, y0 - 2.7, 7.5)], 0.1, steel)
    for a, b in zip(piers, piers[1:]):
        a, b = a + 1.1, b - 1.1
        for side in (-2.4, 2.4):
            arc = lambda t, up: (a + (b - a) * t, y0 + side, -0.6 + up + 4.3 * (1 - (2 * t - 1) ** 2))
            steps = np.linspace(0, 1, 15)
            for up in (0, 1.0):
                s.sweep([V(*arc(t, up)) for t in np.linspace(0, 1, 30)], 0.19, steel, 10)
            for k, (t, u) in enumerate(zip(steps, steps[1:])):
                s.tube([arc(t, k % 2), arc(u, 1 - k % 2)], 0.09, steel)
            for t in steps[1:-1:2]:
                if arc(t, 1)[2] < 4.6:
                    s.tube([arc(t, 1), (*arc(t, 1)[:2], 5.0)], 0.1, steel)
    # Un petit train passe dessus.
    for k, (w, color) in enumerate(((3.0, "#3E4F8C"), (3.6, "#E8604C"), (3.6, "#F2B24A"), (3.6, "#4FA39A"))):
        x = -12.6 + 4.1 * k + (0.3 if k == 0 else 0)
        s.box((x, y0, 9.0 if k else 8.8), (w, 2.2, 1.7 if k else 1.3), f"{color}|0.4", 0.2)
        if k:
            for dx in (-1.1, 0, 1.1):
                s.box((x + dx, y0 - 1.12, 9.2), (0.62, 0.1, 0.6), "#FFF1C4|0.3|1.6", 0.05)
            s.box((x, y0, 9.95), (w + 0.2, 2.4, 0.25), "#FFF3DC", 0.1)
        else:
            s.drum((x - 0.9, y0, 9.3), 0.28, 1.0, "#2F3A66", 0.42, soft=0.06)
            s.box((x + 0.95, y0, 9.5), (1.1, 2.2, 1.3), "#3E4F8C|0.4", 0.12)
    for k, (dx, dz, r) in enumerate(((0.1, 11.0, 0.5), (0.9, 11.7, 0.7), (2.2, 12.3, 0.95))):
        s.blob((-13.2 + dx, y0, dz), (r * 1.3, r, r), "#FFF6EC|0.9|0.35")
    # Le quai pavé et sa bordure.
    s.tiles(["#C98A6E", "#BE8068", "#D39678", "#B87A66"], -28, 28, -14, 6.4, 2.3, 1.7, 0.5, 0.16, 0.18, 0.5)
    s.box((0, 7.1, -0.7), (64, 1.5, 2.6), "#E8B78E|0.7", 0.2)
    for x in (-18.6, -9.2, 6.6, 16.0):
        s.drum((x, 7.0, 0.6), 0.42, 0.9, "#5A3558", soft=0.1)
        s.drum((x, 7.0, 1.4), 0.62, 0.36, "#5A3558", soft=0.14)
    # Le piano, à droite du canard, et ce qui l'attend sur le quai.
    s.upright(-1.9, 4.6)
    lamp_post(s, 5.6, 5.4, 8.2, "#4A2F56", "#FFDC96")
    for x, y, turn in ((-19.6, 3.6, 0), (-17.2, 4.6, 0)):
        s.lathe([(0.001, 0), (0.95, 0), (1.05, 0.1), (1.32, 1.35), (1.05, 2.6), (0.95, 2.7), (0.001, 2.7)], V(x, y, 0), UP, "#A8623C|0.6", 40)
        for z, r in ((0.45, 1.16), (2.25, 1.16)):
            s.lathe([(r, -0.13), (r + 0.09, -0.1), (r + 0.09, 0.1), (r, 0.13)], V(x, y, z), UP, "#5A3558|0.35|0|1", 40)
    for c, size, turn in (((12.4, 4.4, 1.1), 2.2, 12), ((15.0, 5.0, 1.1), 2.2, -8), ((13.6, 4.8, 3.1), 1.8, 20)):
        s.box(c, (size, size, size), "#D79A62|0.6", 0.12, turn)
    return ("#FFE2BC", 9500, "#FF9C86", 6500, 0.72)


def metro(s):
    """Chicago : le métro aérien passe entre les immeubles de brique, un matin de grand vent."""
    s.backdrop("#F2FAFA", "#B4E0F0", "#5AA9DC")
    for x, z, k_ in ((-22, 15.5, 1.0), (4, 17.5, 0.8), (27, 15, 1.1)):
        for dx, dz, r in ((-2.6, 0, 1.5), (0, 0.7, 2.1), (2.8, 0.1, 1.6)):
            s.blob((x + dx * k_, 57, z + dz * k_), (r * 1.6 * k_, 1, r * 0.8 * k_), "#FFFFFF|0.9|0.4")
    for x, y, w, h, steps, color in ((-31, 44, 6, 8, 1, "#9FC3D8"), (-24, 48, 6, 12.5, 3, "#8FB7D0"), (-16.5, 43, 5.4, 9, 2, "#A8CBDD"), (-9.5, 47, 6.4, 13.4, 3, "#94BBD3"), (-2.6, 44, 5, 8.6, 1, "#A8CBDD"),
                                     (4, 48, 6, 12, 2, "#8FB7D0"), (11, 44, 5.6, 9.6, 2, "#9FC3D8"), (18.6, 48, 6.4, 13, 3, "#94BBD3"), (27, 45, 6, 9.4, 1, "#A8CBDD"), (35, 48, 6, 12, 2, "#8FB7D0")):
        tower(s, x, y, w, h, color + "|0.8", "#DDF0F6|0.4", 0.45, steps)
    # Immeubles de brique, réservoirs d'eau, drapeaux tendus par le vent.
    red, trims = ("#C4503E", "#B44838", "#D0604A"), ("#FFE8CF", "#F6D9B4", "#FFE8CF")
    for k, (x, w, h) in enumerate(((-27, 9, 8.6), (-17.6, 9.2, 10.6), (-8.2, 9, 8.0), (1.4, 9.6, 9.8), (11.2, 9.4, 8.2), (21, 9.4, 10.8), (30.6, 9, 8.6))):
        y = 23
        s.house(x, y, w, h, f"{red[k % 3]}|0.8", trims[k % 3], "#BFE4F4", ("#7C3440", "#8C3E44")[k % 2], floors=3, bays=3, glow=0.35, awning=(("#FFF3E2", "#2F8F8A"), None, ("#FFF3E2", "#E8A23A"))[k % 3])
        bricks(s, x, y, w, h, ("#A83E34|0.8", "#D86C52|0.8"), 0.1)
    for x, h in ((-17.6, 10.6), (21, 10.8)):
        for a in (45, 135, 225, 315):
            s.tube([(x + 1.5 * math.cos(rad(a)), 25 + 1.2 * math.sin(rad(a)), h), (x + 1.2 * math.cos(rad(a)), 25 + math.sin(rad(a)), h + 1.6)], 0.14, "#5A3B4A")
        s.drum((x, 25, h + 1.5), 1.8, 2.4, "#B9825E|0.7", 1.7)
        s.drum((x, 25, h + 3.8), 2.05, 1.2, "#7C4A48", 0.15, soft=0.1)
    for x, h, color in ((-8.2, 8.0, "#FFC53D"), (11.2, 8.2, "#E8344E")):
        s.tube([(x, 24, h), (x, 24, h + 4.4)], 0.1, "#F4F0EA")
        s.plate([(0, 0), (1.3, 0.22), (2.6, -0.12), (3.8, 0.14), (3.8, 1.5), (2.6, 1.24), (1.3, 1.58), (0, 1.36)], V(x, 24, h + 2.9), V(0, -1, 0), UP, 0.08, color, bevel=0.02)
    # Le viaduc.
    steel, rail = "#2E7F86|0.45", "#256A72|0.45"
    for x in (-33, -21, -9, 3, 15, 27):
        for y in (13.4, 18.6):
            s.box((x, y, 3.2), (0.85, 0.85, 6.4), steel, 0.1)
            s.box((x, y, 0.3), (1.5, 1.5, 0.6), "#8FA0AC", 0.12)
            for q in (-1, 1):
                s.tube([(x + q * 0.2, y, 4.3), (x + q * 2.0, y, 6.2)], 0.17, steel)
        s.box((x, 16, 6.35), (0.8, 7.4, 0.7), steel, 0.1)
    for y in (13.2, 18.8):
        s.box((0, y, 6.7), (76, 0.5, 1.1), rail, 0.1)
    for x in np.arange(-34, 35, 0.85):
        s.box((x, 16, 7.2), (0.4, 6.6, 0.24), "#8C6A56|0.8", 0.05)
    for y in (12.95, 19.05):
        s.tube([(-36, y, 8.5), (36, y, 8.5)], 0.08, rail)
        for x in np.arange(-34, 35, 2.4):
            s.tube([(x, y, 7.1), (x, y, 8.5)], 0.07, rail)
    # La rame, le nez vers la droite.
    for k, x in enumerate((-31.2, -20.4, -9.6)):
        s.box((x, 16, 9.35), (10.3, 3.6, 3.3), "#F5B93E|0.35", 0.4)
        s.box((x, 16, 8.35), (10.36, 3.66, 0.75), "#D8432F|0.4", 0.12)
        s.box((x, 16, 11.15), (10.0, 3.1, 0.55), "#FFF3DC|0.5", 0.25)
        for j in range(6):
            s.box((x - 4.0 + 1.6 * j, 14.17, 9.8), (1.12, 0.12, 1.15), "#DFF6FF|0.1|0.55", 0.12)
        for wx in (-3.4, -2.0, 2.0, 3.4):
            s.drum((x + wx, 14.2, 7.7), 0.42, 0.3, "#3A3550", axis=V(0, -1, 0), soft=0.08, segments=24)
    s.box((-4.42, 16, 9.8), (0.16, 2.4, 1.2), "#DFF6FF|0.1|0.55", 0.1)
    for y in (14.9, 17.1):
        s.ball(V(-4.38, y, 8.75), 0.28, "#FFF3C4|0.3|6")
    # La rue.
    s.tiles(["#8FA6B6", "#879EAF", "#97AEBD"], -28, 28, -14, 7, 4.6, 3.3, 0.35, 0.1, 0.1, 0.5)
    s.box((0, 9.0, 0.1), (70, 4.0, 0.8), "#C9D6DC|0.6", 0.2)
    s.box((0, 16.0, -0.4), (90, 13.0, 0.8), "#7F95A6|0.6", 0.1)
    s.box((0, 21.6, -0.1), (90, 2.4, 0.8), "#C9D6DC|0.6", 0.15)
    # Une charrette à hot-dogs, son parasol, et un très gros hot-dog.
    x, y = -1.6, 2.6
    s.box((x, y, 2.0), (5.0, 2.4, 1.9), "#E8344E|0.35", 0.3)
    s.box((x, y, 3.05), (5.5, 2.9, 0.3), "#FFF3DC", 0.12)
    for k in range(7):
        s.box((x - 2.1 + 0.7 * k, y - 1.24, 2.0), (0.34, 0.08, 1.5), "#FFF3DC", 0.04)
    for wx in (-1.5, 1.5):
        s.lathe([(0.62, -0.12), (0.95, -0.12), (0.95, 0.12), (0.62, 0.12)], V(x + wx, y - 1.35, 0.95), V(0, -1, 0), "#3A3550", 40)
        for a in range(0, 180, 45):
            s.tube([(x + wx - 0.7 * math.cos(rad(a)), y - 1.35, 0.95 - 0.7 * math.sin(rad(a))), (x + wx + 0.7 * math.cos(rad(a)), y - 1.35, 0.95 + 0.7 * math.sin(rad(a)))], 0.06, "#FFC53D")
    s.tube([(x + 2.4, y, 2.6), (x + 3.4, y - 0.2, 3.0), (x + 3.9, y - 0.2, 3.0)], 0.13, "#FFC53D|0.25|0|1")
    s.sweep([V(x - 1.9, y - 0.5, 3.75), V(x - 0.6, y - 0.5, 3.62), V(x + 0.6, y - 0.5, 3.62), V(x + 1.9, y - 0.5, 3.75)], [0.5, 0.62, 0.62, 0.5], "#F0B060|0.6", 24)
    s.sweep([V(*p) for p in sax3d.spline([V(x - 2.35, y - 0.55, 4.25), V(x - 1.2, y - 0.6, 4.1), V(x, y - 0.6, 4.06), V(x + 1.2, y - 0.6, 4.1), V(x + 2.35, y - 0.55, 4.25)], 30)], [0.3] + [0.36] * 28 + [0.3], "#C8412E|0.22", 20)
    s.tube([(x - 1.8 + 0.3 * k, y - 0.72 + 0.2 * (-1) ** k, 4.44) for k in range(13)], 0.08, "#FFD23D")
    s.tube([(x + 0.9, y + 0.8, 3.0), (x + 0.9, y + 0.8, 8.2)], 0.12, "#F4F0EA")
    for k in range(10):
        a0, a1 = rad(36 * k), rad(36 * k + 36)
        rim = lambda a, r, z: (x + 0.9 + r * math.cos(a), y + 0.8 + r * math.sin(a), z)
        s.add([rim(a0, 2.9, 6.6), rim(a1, 2.9, 6.6), rim(a1, 1.6, 7.55), rim(a0, 1.6, 7.55), rim((a0 + a1) / 2, 0.02, 8.0)], [(0, 1, 2, 3), (3, 2, 4)], ("#E8344E", "#FFF3DC")[k % 2]).modifiers.new("e", "SOLIDIFY").thickness = 0.1
    s.ball(V(x + 0.9, y + 0.8, 8.25), 0.24, "#FFC53D|0.25|0|1")
    # Des partitions s'envolent.
    for px, py, pz, tilt, turn in ((-16.4, 6.0, 7.6, 0.5, 0.4), (-12.4, 4.6, 9.1, -0.4, -0.5), (-7.4, 5.4, 7.4, 0.35, 0.7), (4.6, 4.2, 6.6, -0.5, 0.3), (9.4, 5.0, 8.6, 0.45, -0.4), (16.2, 4.0, 6.2, -0.35, 0.5)):
        normal, up = unit(V(turn, -1, 0.4)), unit(V(tilt, 0.2, 1))
        s.plate([(-0.75, -1), (0.75, -1), (0.75, 1), (-0.75, 1)], V(px, py, pz), normal, up, 0.06, "#FFFDF6|0.7|0.15", dome=0.35, bevel=0.01)
    return ("#FFF6E6", 15500, "#CFEAFF", 6500, 0.95)


def vine(s):
    """Kansas City : un coin de rue tard dans la nuit, les néons d'un club, une berline devant."""
    s.backdrop("#2F9A92", "#176078", "#0C2650")
    for k in range(16):
        tower(s, -39 + 5.2 * k, 42 + 3 * (k % 3), 4.6, 4.4 + 3.4 * abs(math.sin(k * 1.9)), ("#1B5670", "#174B66", "#1F6076")[k % 3] + "|0.9", "#FFD98A|0.5|0.9", 0.24)
    s.ball(V(-19, 56, 14.0), 2.6, "#FFF3D0|0.8|1.6")
    s.tiles(["#23586A", "#1F5062", "#285F72"], -28, 28, -14, 5, 4.6, 3.2, 0.08, 0.1, 0.08, 0.5)
    s.box((0, 8.0, 0.15), (70, 6.0, 0.9), "#5C8C94|0.3", 0.2)
    # Le club, tout en brique, et ses voisins.
    brick, cream = "#A63E3C|0.75", "#FFE6C4"
    x, y, w, h = -3.6, 11.0, 15.0, 11.4
    s.box((x, y + 2, h / 2), (w, 4, h), brick, 0.25)
    bricks(s, x, y, w, h, ("#8E3236|0.75", "#BE5246|0.75", "#983839|0.75"), 0.3)
    s.box((x, y + 1.7, h + 0.2), (w + 0.8, 4.8, 0.8), cream, 0.2)
    for k in range(9):
        s.box((x - w / 2 + 0.95 + k * (w - 1.9) / 8, y - 0.25, h - 0.45), (0.5, 0.5, 0.6), cream, 0.1)
    for side in (-1, 1):
        s.box((x + side * 5.6, y - 0.05, 2.75), (2.9, 0.4, 3.6), cream, 0.12)
        s.box((x + side * 5.6, y - 0.24, 2.75), (2.4, 0.3, 3.1), "#FFB45C|0.2|2.6", 0.08)
        s.box((x + side * 5.6, y - 0.42, 2.75), (0.13, 0.12, 3.1), cream, 0.03)
        for bz in (7.6,):
            s.box((x + side * 5.6, y - 0.05, bz), (2.3, 0.4, 3.0), cream, 0.12)
            s.box((x + side * 5.6, y - 0.24, bz), (1.85, 0.3, 2.5), "#FF9A5C|0.2|1.5", 0.08)
            s.box((x + side * 5.6, y - 0.42, bz), (1.85, 0.12, 0.13), cream, 0.03)
    # La porte grande ouverte, sous une marquise d'ampoules.
    s.box((x, y - 0.05, 2.5), (5.2, 0.5, 5.0), cream, 0.15)
    s.box((x, y - 0.3, 2.4), (4.4, 0.3, 4.6), "#FFCE78|0.3|4.2", 0.08)
    for side in (-1, 1):
        s.box((x + side * 2.5, y - 1.1, 2.4), (0.3, 2.0, 4.5), "#7C2B3A", 0.08)
    s.box((x, y - 1.7, 5.35), (7.0, 3.6, 0.75), "#1E3A66|0.3", 0.25)
    bulbs(s, [(x - 3.3 + 0.6 * k, y - 3.55, 5.35) for k in range(12)], 0.2)
    bulbs(s, [(x + side * 3.55, y - 3.1 + 0.7 * k, 5.35) for side in (-1, 1) for k in range(4)], 0.2)
    s.bulb((x, y - 3.4, 3.4), 900, "#FFC878", 1.2)
    # Le saxophone de néon, sur son panneau sombre.
    s.box((x, y - 0.35, 8.3), (6.2, 0.5, 5.4), "#1B2450|0.35", 0.45)
    bulbs(s, around_box(x, y - 0.66, 8.3, 5.7, 4.9, 0.71), 0.13)
    neon_sax(s, x - 0.15, y - 0.8, 8.35, 0.92, "#FFC83A|0.3|9", "#63E6FF|0.3|8")
    s.bulb((x + 0.3, y - 2.4, 8.2), 520, "#FFB84A", 1.2)
    # L'enseigne en drapeau.
    sx, sy = x - w / 2 - 0.4, y - 1.6
    s.box((sx, sy, 8.6), (2.5, 0.8, 8.2), "#1E3A66|0.35", 0.35)
    neon(s, "JAZZ", sx - 0.44, sy - 0.55, 12.2, 1.45, "#63E6FF|0.3|8", 0.12, column=True)
    bulbs(s, around_box(sx, sy - 0.45, 8.6, 2.14, 7.84, 0.72), 0.13)
    s.bulb((sx - 0.3, sy - 2.0, 8.6), 420, "#63E6FF", 1.2)
    for hx, hw, hh, wall in ((-21.6, 9.6, 8.6, "#2E7B82"), (9.6, 10.4, 9.0, "#3C6FA0"), (20.4, 10.4, 10.2, "#7E4A78"), (30.6, 9.6, 8.4, "#2E7B82")):
        s.house(hx, 11.5, hw, hh, f"{wall}|0.7", cream, "#FFC878", "#143A54", floors=2, bays=3, glow=1.1)
    # Le poteau du coiffeur, les réverbères, la berline.
    s.drum((-15.4, 8.8, 0.5), 0.7, 0.35, "#FFC53D|0.25|0|1", soft=0.1)
    s.drum((-15.4, 8.8, 0.7), 0.2, 0.9, "#FFC53D|0.25|0|1")
    s.drum((-15.4, 8.8, 1.6), 0.5, 3.2, "#FFF6E4|0.3|0.4", soft=0.08)
    for k in range(5):
        s.sweep([V(-15.4 + 0.53 * math.cos(a), 8.8 + 0.53 * math.sin(a), 1.8 + 0.62 * k + 0.18 * a) for a in np.linspace(-math.pi, 0, 10)], 0.13, ("#E8344E|0.3|0.6", "#3F7FE8|0.3|0.6")[k % 2], 8)
    for z in (1.4, 4.8):
        s.drum((-15.4, 8.8, z), 0.66, 0.36, "#FFC53D|0.25|0|1", soft=0.1)
    lamp_post(s, 5.4, 6.4, 8.6, "#12304A", "#FFE0A0", 1.25)
    car(s, -0.4, 1.6, "#E04352|0.12", "#FFF0D4|0.2")
    return ("#FFD9C4", 4300, "#5FC8E8", 7000, 0.5)


def harlem(s):
    """Harlem : le soir, la grande salle de danse s'allume entre les maisons de grès."""
    s.backdrop("#F0A070", "#B04A6C", "#432058")
    for k in range(14):
        tower(s, -38 + 5.8 * k, 44 + 2 * (k % 3), 5.0, 5.0 + 3.0 * abs(math.sin(k * 2.3)), ("#8C3E66", "#7C365E", "#96466C")[k % 3] + "|0.9", "#FFD08A|0.5|0.8", 0.2)
    s.tiles(["#7A4A72", "#724469", "#83507A"], -28, 28, -14, 5, 4.6, 3.2, 0.16, 0.1, 0.08, 0.5)
    s.box((0, 8.0, 0.15), (70, 6.0, 0.9), "#C08A88|0.4", 0.2)
    gold, cream = "#FFC53D|0.28|0|1", "#FFE9CC"
    # Les maisons de grès et leurs perrons.
    for k, (x, w, h, wall) in enumerate(((-29.6, 8.2, 9.8, "#9C5648"), (-21.2, 8.2, 10.6, "#B0654E"), (-13.4, 6.8, 9.8, "#8C4A48"), (9.6, 8.2, 10.2, "#B0654E"), (18.0, 8.2, 9.6, "#9C5648"), (26.4, 8.2, 10.6, "#8C4A48"))):
        s.house(x, 11.6, w, h, f"{wall}|0.75", "#E8B48C", "#FFC878", "#5C2F48", floors=3, bays=2, glow=1.2)
        for j in range(5):
            s.box((x - w * 0.22, 10.8 - 0.62 * j, 0.95 - 0.19 * j + 0.3), (2.3, 0.7, 1.9 - 0.38 * j), "#D9A07C|0.7", 0.08)
        s.box((x - w * 0.22, 11.35, 3.3), (1.9, 0.3, 3.2), "#5C2438|0.4", 0.12)
        for side in (-1, 1):
            s.tube([(x - w * 0.22 + side * 1.2, 11.2, 3.0), (x - w * 0.22 + side * 1.2, 8.0, 1.6), (x - w * 0.22 + side * 1.2, 8.0, 0.5)], 0.1, "#3A1F3E")
    # La salle de danse.
    x, y, w, h = -3.4, 10.6, 13.0, 11.0
    s.box((x, y + 2, h / 2), (w, 4, h), "#F2D2A8|0.6", 0.25)
    s.box((x, y + 1.7, h + 0.25), (w + 1.0, 5.0, 0.9), "#C24A56", 0.25)
    s.box((x, y - 0.1, 10.2), (w + 0.3, 0.5, 0.5), gold, 0.1)
    for dx in (-6.0, -2.05, 2.05, 6.0):
        s.drum((x + dx, y - 0.2, 5.9), 0.42, 4.2, "#C24A56|0.45", soft=0.06)
        for z in (5.8, 9.9):
            s.drum((x + dx, y - 0.2, z), 0.6, 0.35, gold, soft=0.08)
    for dx in (-4.02, 0, 4.02):
        arch = [(-1.35, 0), (1.35, 0), *[(1.35 * math.cos(a), 2.0 + 1.35 * math.sin(a)) for a in np.linspace(0, math.pi, 14)]]
        s.plate([(a * 1.18, b * 1.06 - 0.12) for a, b in arch], V(x + dx, y - 0.02, 6.2), V(0, -1, 0), UP, 0.2, "#C24A56|0.45", bevel=0.05)
        s.plate(arch, V(x + dx, y - 0.2, 6.2), V(0, -1, 0), UP, 0.12, "#FFC46A|0.25|2.8", bevel=0.03)
        s.box((x + dx, y - 0.4, 7.7), (0.12, 0.12, 3.0), "#C24A56", 0.03)
        s.box((x + dx, y - 0.4, 8.1), (2.6, 0.12, 0.12), "#C24A56", 0.03)
    # Les portes, sous une grande marquise lumineuse.
    s.box((x, y - 0.1, 2.5), (9.6, 0.4, 5.0), "#7C2438|0.4", 0.12)
    for k in range(4):
        s.box((x - 3.3 + 2.2 * k, y - 0.35, 2.4), (1.75, 0.3, 4.2), "#FFD58A|0.25|3.4", 0.1)
        s.box((x - 3.3 + 2.2 * k + 0.55, y - 0.58, 2.3), (0.12, 0.12, 1.2), gold, 0.04)
    s.box((x, y - 2.0, 5.3), (11.4, 4.4, 1.5), "#C24A56|0.35", 0.3)
    s.box((x, y - 4.26, 5.3), (10.4, 0.16, 0.95), "#FFF3D6|0.4|2.6", 0.08)
    for k in range(9):
        s.star((x - 4.4 + 1.1 * k, y - 4.36, 5.3), 0.36, "#C2264E|0.5", 0.06)
    bulbs(s, [(x - 5.5 + 0.55 * k, y - 4.2, z) for k in range(21) for z in (4.56, 6.04)], 0.17)
    s.bulb((x, y - 4.6, 3.6), 1300, "#FFC878", 1.6)
    # L'enseigne en drapeau, avec son étoile.
    sx, sy = x + w / 2 + 0.5, y - 1.9
    s.box((sx, sy, 8.9), (1.9, 0.8, 5.4), "#6A1F4E|0.35", 0.3)
    bulbs(s, around_box(sx, sy - 0.45, 8.9, 1.5, 5.0, 0.62), 0.13)
    for k in range(3):
        s.note((sx - 0.42, sy - 0.62, 9.9 - 1.6 * k), 0.62, ("#FF8AC0", "#8FE9FF", "#FFE06A")[k] + "|0.3|7", 0.07)
    s.star((x, y - 0.7, 12.6), 1.75, "#FFD04A|0.3|3.4", 0.35)
    s.box((x, y + 0.4, 11.6), (1.2, 0.8, 1.4), "#C24A56", 0.15)
    s.bulb((x, y - 2.4, 12.0), 380, "#FFD04A", 1.0)
    # Le tapis rouge et ses cordons.
    s.box((x, 0.2, 0.06), (4.4, 19.0, 0.14), "#D42B45|0.9", 0.04)
    for side in (-1, 1):
        s.box((x + side * 2.05, 0.2, 0.09), (0.16, 19.0, 0.14), "#FFC53D|0.6", 0.03)
        posts = [(x + side * 3.0, b) for b in (6.6, 2.4, -1.8, -6.0)]
        for a, b in posts:
            s.drum((a, b, 0), 0.52, 0.18, gold, soft=0.06)
            s.drum((a, b, 0.1), 0.12, 2.5, gold, soft=0.04)
            s.ball(V(a, b, 2.72), 0.25, gold)
        for (a, b), (c, d) in zip(posts, posts[1:]):
            s.tube([(a + (c - a) * t, b + (d - b) * t, 2.4 - 3.2 * t * (1 - t)) for t in np.linspace(0, 1, 9)], 0.14, "#A81F46|0.8")
    lamp_post(s, -12.0, 6.2, 8.4, "#3A1F3E", "#FFE0A8", 1.2)
    lamp_post(s, 7.4, 6.2, 8.4, "#3A1F3E", "#FFE0A8", 1.2)
    return ("#FFDDC0", 5600, "#C08CFF", 6500, 0.55)


def broadway(s):
    """Broadway : la nuit, les théâtres, leurs panneaux d'ampoules, et un taxi jaune."""
    s.backdrop("#5A6CF0", "#2B2FB0", "#121258")
    for k in range(15):
        tower(s, -40 + 5.6 * k, 50 + 2 * (k % 3), 5.0, 6 + 5.0 * abs(math.sin(k * 1.7)), ("#3A3CC0", "#3336B0", "#4245CC")[k % 3] + "|0.9", "#FFE08A|0.5|1.2", 0.3, 1 + k % 3)
    # La grande tour du fond et sa flèche.
    tower(s, -5.4, 42, 7.0, 10.6, "#4C52DC|0.8", "#FFE59A|0.5|1.5", 0.5, 4)
    s.drum((-5.4, 42, 10.5), 0.8, 1.5, "#FFD04A|0.3|2.6", 0.4, soft=0.1)
    s.drum((-5.4, 42, 12.0), 0.16, 2.4, "#FFF3D6|0.3|2.6", 0.05)
    s.tiles(["#2A2C86", "#26287C", "#2F3190"], -28, 28, -14, 13, 5.0, 3.4, 0.07, 0.08, 0.08, 0.5)
    for k in range(13):
        s.box((-19.2 + 3.2 * k, -6.4, 0.03), (1.7, 6.0, 0.08), "#F4F2FF|0.3", 0.02)
    # Les deux côtés de l'avenue, en perspective.
    gold, cream = "#FFC53D|0.28|0|1", "#FFF3DC"
    walls = (((-19.0, 13), (8.6, 12.6), "#7A3BC4"), ((-15.4, 21), (7.4, 11.4), "#C23B7E"), ((-13.0, 29), (6.4, 10.6), "#3B62D8"),
             ((8.4, 21), (8.4, 11.8), "#3B62D8"), ((14.6, 13), (9.4, 12.6), "#C23B7E"), ((5.4, 29), (6.4, 10.4), "#7A3BC4"), ((25, 13), (9.4, 13.0), "#3B62D8"), ((-29, 13), (9.4, 13.0), "#3B62D8"))
    for (x, y), (w, h), wall in walls:
        s.box((x, y + 2, h / 2), (w, 4, h), f"{wall}|0.6", 0.25)
        s.box((x, y + 1.9, h + 0.2), (w + 0.6, 4.6, 0.6), cream, 0.15)
        for i in range(3):
            s.box((x + (i - 1) * w * 0.3, y - 0.05, h - 1.2), (w * 0.17, 0.3, 1.1), "#FFD98A|0.3|1.5", 0.06)

    def panel(x, y, z, w, h, back, posts=False, step=0.8, r=0.19):
        for side in ((-1, 1) if posts else ()):
            s.box((x + side * w * 0.36, y + 0.7, z / 2), (0.4, 0.5, z), "#8C94F0|0.5", 0.08)
        s.box((x, y, z), (w, 0.7, h), back, 0.25)
        bulbs(s, around_box(x, y - 0.42, z, w - 0.42, h - 0.42, step), r)

    # À gauche, un masque qui rit ; au milieu, une étoile ; plus loin, une note.
    x, y, z = -15.2, 11.6, 8.6
    panel(x, y, z, 7.4, 6.2, "#4A1F9C|0.3")
    face = [(1.9 * math.cos(a) * (1.0 if math.sin(a) > 0 else 0.92), 2.0 * math.sin(a) if math.sin(a) > -0.2 else 2.25 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 60, endpoint=False)]
    s.plate(face, V(x, y - 0.4, z), V(0, -1, 0), UP, 0.35, "#FFD04A|0.35|1.9", dome=0.2, bevel=0.1)
    for side in (-1, 1):
        s.tube([(x + side * 0.82 - 0.45, y - 0.86, z + 0.45), (x + side * 0.82, y - 0.9, z + 0.85), (x + side * 0.82 + 0.45, y - 0.86, z + 0.45)], 0.15, "#3A1470|0.5")
    s.plate([(-1.2, 0.2), (-0.6, -0.15), (0, -0.25), (0.6, -0.15), (1.2, 0.2), (0.75, -0.95), (0, -1.25), (-0.75, -0.95)], V(x, y - 0.72, z - 0.45), V(0, -1, 0), UP, 0.12, "#3A1470|0.5", bevel=0.03)
    s.bulb((x, y - 2.4, z), 600, "#FFD04A", 1.5)
    x, y, z = -6.0, 17.6, 6.9
    panel(x, y, z, 6.4, 6.4, "#D42B5C|0.3", posts=True)
    s.star((x, y - 0.42, z - 0.1), 2.3, "#FFF3D6|0.3|3.2", 0.3)
    s.star((x, y - 0.75, z - 0.1), 1.2, "#FF8A3D|0.3|3.2", 0.15)
    s.bulb((x, y - 2.4, z), 520, "#FFB0A0", 1.5)
    x, y, z = 1.2, 22.0, 7.4
    panel(x, y, z, 4.6, 6.6, "#0F7FB0|0.3", posts=True)
    s.note((x - 1.1, y - 0.7, z - 1.4), 2.2, "#FFFFFF|0.3|7", 0.2)
    s.bulb((x, y - 2.2, z), 420, "#7FE0FF", 1.5)
    x, y, z = 11.2, 11.8, 8.4
    panel(x, y, z, 8.4, 5.6, "#0F7FB0|0.3")
    for k, color in enumerate(("#FF5FA8", "#FFD04A", "#63F0B0")):
        s.star((x - 2.5 + 2.5 * k, y - 0.42, z), 1.15, f"{color}|0.3|3.2", 0.2)
    s.bulb((x, y - 2.4, z), 520, "#8FE0FF", 1.5)
    # Les marquises des théâtres.
    for x, w in ((-15.2, 8.6), (12.6, 11.0)):
        s.box((x, 10.4, 4.7), (w, 4.6, 1.1), "#D42B5C|0.35", 0.25)
        s.box((x, 8.05, 4.7), (w - 0.9, 0.14, 0.66), "#FFF3D6|0.4|2.6", 0.06)
        bulbs(s, [(x - w / 2 + 0.3 + 0.56 * k, 8.1, z) for k in range(int((w - 0.3) / 0.56) + 1) for z in (4.16, 5.24)], 0.15)
        s.box((x, 12.7, 2.1), (w - 1.6, 0.4, 4.0), "#FFCE78|0.3|2.6", 0.1)
        for k in range(int(w / 2.2)):
            s.box((x - w / 2 + 1.7 + 2.2 * k, 12.4, 2.1), (0.22, 0.3, 4.0), "#6A1F4E", 0.05)
        s.bulb((x, 8.6, 3.0), 700, "#FFC878", 1.4)
    car(s, -0.6, 3.4, "#FFC21F|0.12", "#FFC21F|0.12", checks=True)
    return ("#FFE3D6", 4300, "#7FA0FF", 7500, 0.5)


def tour_eiffel(s, x, y, foot, h, mat, r=0.05):
    """La tour, en vraie dentelle : quatre pieds qui se rejoignent, trois étages. h : hauteur totale."""
    k = h / 324
    at = lambda z, half, a, b: V(x + a * half * k, y + b * half * k, foot + z * k)
    # Demi-largeur du bord extérieur, et du bord intérieur des pieds, à chaque hauteur en mètres.
    outer = lambda z: float(np.interp(z, (0, 28, 57, 86, 115, 160, 210, 276), (62.5, 47, 35.5, 26, 19, 12.8, 8.4, 5)))
    inner = lambda z: float(np.interp(z, (0, 28, 57, 86, 115), (37.5, 25, 17.5, 10.5, 5.5)))
    corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    low = [0, 14, 28, 42, 57, 72, 86, 100, 115]
    for a, b in corners:
        post = lambda z, u, v: at(z, 1, a * (outer(z) if u else inner(z)), b * (outer(z) if v else inner(z)))
        for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)):
            s.sweep([post(z, u, v) for z in low], r * 1.5 if u and v else r, mat, 8)
        for z, top in zip(low, low[1:]):
            for (p, q), (m, n) in (((0, 1), (1, 1)), ((1, 0), (1, 1)), ((0, 0), (1, 0)), ((0, 0), (0, 1))):
                s.sweep([post(z, p, q), post(top, m, n)], r * 0.75, mat, 6)
                s.sweep([post(z, m, n), post(top, p, q)], r * 0.75, mat, 6)
                s.sweep([post(top, p, q), post(top, m, n)], r * 0.75, mat, 6)
    high = [115, 128, 142, 157, 173, 190, 208, 227, 247, 262, 276]
    for (a, b), (c, d) in zip(corners, (*corners[1:], corners[0])):
        s.sweep([at(z, outer(z), a, b) for z in high], r * 1.6, mat, 8)
        for z, top in zip(high, high[1:]):
            s.sweep([at(z, outer(z), a, b), at(top, outer(top), c, d)], r * 0.8, mat, 6)
            s.sweep([at(z, outer(z), c, d), at(top, outer(top), a, b)], r * 0.8, mat, 6)
        # L'arche entre deux pieds.
        for lift, thick in ((0, 1.3), (5, 0.8)):
            s.sweep([at(6 + lift + 34 * math.sin(t), 1, a * 0.5 * (1 - u) * 78 + c * 0.5 * (1 + u) * 78 if a != c else a * 46, b * 0.5 * (1 - u) * 78 + d * 0.5 * (1 + u) * 78 if b != d else b * 46)
                     for t in np.linspace(0.05, math.pi - 0.05, 20) for u in (-math.cos(t),)], r * thick, mat, 8)
    for z, half, thick in ((57, 38, 6), (115, 21, 5), (276, 8.5, 5)):
        s.box((x, y, foot + z * k), (2 * half * k, 2 * half * k, thick * k), mat, 0.04)
        s.box((x, y, foot + (z + thick * 0.9) * k), (2 * half * 0.9 * k, 2 * half * 0.9 * k, thick * 0.6 * k), mat, 0.03)
    s.drum((x, y, foot + 279 * k), 5 * k, 14 * k, mat, 2.4 * k, soft=0.04, segments=20)
    s.drum((x, y, foot + 290 * k), 1.6 * k, 34 * k, mat, 0.5 * k, soft=0.01, segments=12)


def paris(s):
    """Paris : les toits de zinc à l'heure rose, la tour Eiffel, une table de café et un chat noir."""
    s.backdrop("#FFE6C2", "#FFB3B8", "#8FA2DE")
    for x, z, k_ in ((-26, 13.0, 1.1), (-1, 15.6, 0.8), (22, 13.6, 1.2)):
        for dx, dz, r in ((-3.0, 0, 1.2), (0, 0.5, 1.7), (3.2, 0.1, 1.3)):
            s.blob((x + dx * k_, 58, z + dz * k_), (r * 2.0 * k_, 1, r * 0.62 * k_), "#FFE6E0|0.9|0.45")
    for k, x in enumerate(np.arange(-44, 46, 5.2)):
        s.box((x, 52, -3 + 0.5 * math.sin(k * 1.7)), (5.0, 4, 9), ("#D79AAE", "#CF92A9", "#DFA4B4")[k % 3] + "|0.9", 0.15)
    tour_eiffel(s, -8.0, 42, -4.4, 19.0, "#A85F52|0.5")
    zinc, seam, stone, terracotta = ("#8E9DC0|0.35", "#8494B8|0.35", "#98A6C6|0.35"), "#7584AA|0.4", ("#FFE4C8|0.8", "#F8D8BC|0.8", "#FFEBD2|0.8"), ("#D9694A|0.7", "#C95C42|0.7", "#E07A56|0.7")

    def roof(x, y, w, top, k):
        """Un immeuble : façade claire, toit de zinc en pente, lucarnes et cheminées. top : haut du mur."""
        wall, slope, d = stone[k % 3], 2.7, 5.0
        s.box((x, y + d / 2, top - 6), (w, d, 12), wall, 0.12)
        s.box((x, y + d / 2 - 0.1, top + 0.05), (w + 0.4, d + 0.5, 0.36), "#FFF3E2|0.7", 0.1)
        a, b = w / 2, w / 2 - 0.2
        s.add([(x - a, y, top + 0.2), (x + a, y, top + 0.2), (x + b, y + 1.5, top + slope), (x - b, y + 1.5, top + slope), (x - a, y + d, top + 0.2), (x + a, y + d, top + 0.2), (x + b, y + d - 0.6, top + slope), (x - b, y + d - 0.6, top + slope)],
              [(0, 1, 2, 3), (3, 2, 6, 7), (1, 5, 6, 2), (4, 0, 3, 7), (5, 4, 7, 6)], zinc[k % 3], bevel=0.08)
        for u in np.arange(x - a + 0.7, x + a - 0.3, 0.95):
            s.tube([(u, y - 0.04, top + 0.24), (x + (u - x) * b / a, y + 1.46, top + slope + 0.02)], 0.05, seam)
        count = max(1, int(w / 3.2))
        for i in range(count):
            u = x + (i - (count - 1) / 2) * w / count
            s.box((u, y + 0.6, top + 1.25), (1.45, 1.5, 1.7), "#FFF3E2|0.7", 0.1)
            s.box((u, y - 0.2, top + 1.2), (0.95, 0.16, 1.25), ("#FFD27A|0.3|2.0" if s.rng.random() < 0.7 else "#8FB2D8|0.2"), 0.05)
            s.box((u, y - 0.3, top + 1.2), (0.07, 0.08, 1.25), "#FFF3E2", 0.02)
            s.prism(u, y + 0.6, top + 2.05, 1.85, 1.8, 0.62, seam, 0.06)
            s.box((u, y - 0.05, top - 1.6), (1.05, 0.2, 1.9), ("#FFD27A|0.3|1.5" if s.rng.random() < 0.5 else "#8FB2D8|0.2"), 0.05)
        cx = x + a - 0.9
        s.box((cx, y + 2.6, top + slope + 0.7), (1.3, 3.0, 2.6), wall, 0.1)
        s.box((cx, y + 2.6, top + slope + 2.05), (1.6, 3.3, 0.28), "#FFF3E2|0.7", 0.06)
        for j in range(4):
            s.drum((cx, y + 1.5 + 0.75 * j, top + slope + 2.15), 0.24, 0.85 + 0.2 * (j % 2), terracotta[(j + k) % 3], 0.2, soft=0.05, segments=20)

    for k, (x, y, w, top) in enumerate(((-34, 33, 9, 0.6), (-24.6, 34, 9, -0.6), (-14.8, 33, 9, -1.4), (-4.8, 34, 9, -2.0), (5.0, 33, 9.4, -0.8), (15, 34, 9.4, 0.2), (25, 33, 9.4, -0.6), (35, 34, 9.4, 0.6),
                                        (-27.6, 20, 9.4, -0.4), (-17.6, 21, 9.2, -1.6), (-7.6, 20, 9.4, -3.4), (2.6, 21, 9.4, -2.6), (12.8, 20, 9.4, -0.8), (23, 21, 9.4, 0.4))):
        roof(x, y, w, top, k)
    # Notre terrasse, sur le toit d'en face.
    s.tiles(["#C99A86", "#C0917F", "#D2A48E"], -28, 28, -14, 8, 7, 1.7, 0.5, 0.07, 0.05, 0.5)
    s.box((0, 8.4, 0.1), (66, 1.0, 1.0), "#F2D6C0|0.7", 0.15)
    iron = "#4A3F6E|0.45"
    for z in (0.95, 3.3):
        s.tube([(-30, 8.3, z), (30, 8.3, z)], 0.12 if z > 1 else 0.09, iron)
    for x in np.arange(-29, 30, 1.45):
        s.tube([(x, 8.3, 0.6), (x, 8.3, 3.3)], 0.07, iron)
        s.lathe([(0.36, -0.06), (0.47, 0), (0.36, 0.06)], V(x + 0.72, 8.3, 2.2), V(0, -1, 0), iron, 24)
    # Table de café, deux tasses, une chaise.
    x, y = -1.4, 3.2
    s.drum((x, y, 0), 0.95, 0.18, iron, soft=0.07)
    s.drum((x, y, 0), 0.16, 3.0, iron)
    s.drum((x, y, 3.0), 1.75, 0.22, "#FFF6EC|0.3", soft=0.09)
    s.lathe([(1.7, -0.03), (1.8, 0.02), (1.8, 0.16), (1.7, 0.2)], V(x, y, 3.02), UP, "#FFC53D|0.28|0|1", 48)
    for dx, dy in ((-0.75, -0.3), (0.7, 0.2)):
        s.drum((x + dx, y + dy, 3.22), 0.46, 0.07, "#FFFFFF|0.2", soft=0.03, segments=32)
        s.lathe([(0.001, 0), (0.18, 0), (0.29, 0.34), (0.26, 0.34), (0.16, 0.05), (0.001, 0.05)], V(x + dx, y + dy, 3.28), UP, "#FFFFFF|0.2", 32)
        s.drum((x + dx, y + dy, 3.5), 0.25, 0.04, "#5A3226|0.2", soft=0.01, segments=32)
    s.sweep([V(x - 0.05, y - 0.95, 3.36), V(x + 0.3, y - 1.0, 3.42), V(x + 0.62, y - 0.85, 3.36)], [0.1, 0.2, 0.1], "#E0A052|0.5", 16)
    chair(s, 2.4, 3.6, "#C9452F|0.4", "#FFE4B8|0.8", 24)
    chair(s, -5.0, 4.0, "#C9452F|0.4", "#FFE4B8|0.8", -24)
    # Des géraniums, et le chat noir sur le muret.
    for px in (-19.4, 7.4, 16.8):
        s.box((px, 6.9, 1.1), (4.4, 1.3, 1.1), "#C9653F|0.7", 0.15)
        for k in range(26):
            gx, gy, gz = px + s.rng.uniform(-1.9, 1.9), 6.9 + s.rng.uniform(-0.5, 0.5), 1.9 + s.rng.uniform(0, 0.8)
            s.blob((gx, gy, gz), (0.42, 0.34, 0.3), ("#5FA06E", "#549464")[k % 2] + "|0.8")
        for k in range(15):
            gx, gy, gz = px + s.rng.uniform(-1.9, 1.9), 6.7 + s.rng.uniform(-0.4, 0.4), 2.7 + s.rng.uniform(0, 0.7)
            s.ball(V(gx, gy, gz), s.rng.uniform(0.24, 0.36), ("#FF4F6D", "#FF6F8A", "#F2385A")[k % 3] + "|0.6")
    cat(s, -6.9, 8.1, 3.4)
    return ("#FFE8D6", 11500, "#FFB0C8", 6500, 0.85)


def cat(s, x, y, z):
    """Un chat noir assis, de face, la queue qui pend."""
    fur = "#2A2140|0.6"
    s.blob((x, y, z + 0.85), (0.72, 0.62, 0.98), fur)
    s.blob((x, y - 0.12, z + 0.35), (0.86, 0.7, 0.42), fur)
    s.blob((x, y - 0.18, z + 2.05), (0.68, 0.58, 0.58), fur)
    for side in (-1, 1):
        s.add([(x + side * 0.12, y - 0.2, z + 2.42), (x + side * 0.62, y - 0.2, z + 2.3), (x + side * 0.36, y + 0.12, z + 2.36), (x + side * 0.5, y - 0.12, z + 3.0)], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)], fur, bevel=0.04)
        s.ball(V(x + side * 0.27, y - 0.66, z + 2.12), 0.16, "#FFE14A|0.2|1.6")
        s.box((x + side * 0.27, y - 0.82, z + 2.12), (0.06, 0.06, 0.2), "#1A1230", 0.02)
        s.blob((x + side * 0.3, y - 0.62, z + 0.12), (0.22, 0.3, 0.16), fur)
    s.ball(V(x, y - 0.77, z + 1.92), 0.07, "#FF9AAE|0.4")
    s.tube([(x + 0.6, y - 0.1, z + 0.25), (x + 1.15, y - 0.35, z - 0.1), (x + 1.2, y - 0.4, z - 1.0), (x + 0.85, y - 0.4, z - 1.6), (x + 1.1, y - 0.4, z - 1.95)], 0.15, fur)


# ---------------------------------------------------------------- ce qui mène d'une ville à l'autre

def wheel(s, x, y, z, r, mat, spokes=8):
    s.lathe([(r * 0.78, -0.14), (r, -0.14), (r, 0.14), (r * 0.78, 0.14)], V(x, y, z), V(0, -1, 0), mat, 48)
    s.lathe([(0.001, 0.2), (r * 0.24, 0.16), (r * 0.24, -0.14)], V(x, y, z), V(0, -1, 0), "#FFC53D|0.25|0|1", 24)
    for k in range(spokes):
        a = 2 * math.pi * k / spokes
        s.tube([(x, y, z), (x + r * 0.85 * math.cos(a), y, z + r * 0.85 * math.sin(a))], 0.08, mat)


def smoke(s, x, y, z, k=1.0):
    for dx, dz, r in ((0.2, 0.6, 0.62), (1.3, 1.5, 0.95), (3.0, 2.2, 1.25), (4.9, 2.6, 0.95)):
        s.blob((x + dx * k, y, z + dz * k), (r * 1.15 * k, r * 0.9 * k, r * 0.9 * k), "#FFFFFF|0.9|0.35")


def train(s):
    """Une petite locomotive à vapeur et sa voiture, l'avant à gauche."""
    green, red, gold, ink, cream = "#1F9E78|0.25", "#E8404E|0.3", "#FFC53D|0.25|0|1", "#33306A|0.4", "#FFF3DC|0.5"
    s.box((-1.2, 0, 1.75), (10.6, 2.0, 0.6), red, 0.12)
    s.lathe([(0.001, 0), (1.05, 0), (1.32, 0.12), (1.32, 5.7), (0.001, 5.7)], V(-5.4, 0, 3.4), V(1, 0, 0), green, 56)
    s.lathe([(1.34, -0.1), (1.42, 0), (1.42, 0.55), (1.34, 0.65)], V(-5.4, 0, 3.4), V(1, 0, 0), ink, 56)
    for dx in (1.7, 3.4, 4.9):
        s.lathe([(1.33, -0.1), (1.39, 0), (1.33, 0.1)], V(-5.4 + dx, 0, 3.4), V(1, 0, 0), gold, 56)
    s.lathe([(0.001, 0.12), (0.62, 0.08), (0.7, 0)], V(-5.42, 0, 3.4), V(-1, 0, 0), gold, 40)
    s.lathe([(0.42, 0), (0.42, 1.2), (0.82, 1.9), (0.86, 2.1), (0.6, 2.1), (0.5, 1.6)], V(-4.4, 0, 4.55), UP, ink, 40)
    s.lathe([(0.62, 0), (0.62, 0.5), (0.45, 0.85), (0.001, 0.98)], V(-2.6, 0, 4.6), UP, gold, 40)
    s.lathe([(0.3, 0), (0.3, 0.45), (0.001, 0.62)], V(-1.2, 0, 4.65), UP, red, 32)
    s.box((2.1, 0, 4.1), (3.2, 2.9, 4.4), green, 0.2)
    s.box((2.1, -1.48, 4.9), (2.0, 0.12, 1.5), "#FFE3A0|0.3|1.8", 0.12)
    s.box((2.1, 0, 6.45), (4.0, 3.5, 0.4), red, 0.16)
    s.drum((-5.3, 0, 4.85), 0.42, 0.5, gold, axis=V(-1, 0, 0), soft=0.08)
    s.ball(V(-5.85, 0, 4.85), 0.34, "#FFF3C4|0.3|5")
    for k in range(5):
        s.tube([(-6.2, -0.9 + 0.45 * k, 1.8), (-7.3, -0.55 + 0.28 * k, 0.45)], 0.12, red)
    s.tube([(-7.3, -0.6, 0.45), (-7.3, 0.6, 0.45)], 0.12, red)
    for x, r in ((-5.0, 0.62), (-2.9, 1.12), (-0.4, 1.12), (2.1, 1.12)):
        wheel(s, x, -1.3, r + 0.1, r, red, 8 if r > 1 else 6)
    s.box((-0.4, -1.62, 1.0), (5.4, 0.14, 0.28), gold, 0.05)
    # La voiture.
    s.box((8.6, 0, 3.4), (7.8, 2.9, 3.2), "#FFB23D|0.35", 0.3)
    s.box((8.6, 0, 2.35), (7.9, 3.0, 0.7), red, 0.12)
    s.box((8.6, 0, 5.2), (8.4, 3.3, 0.55), cream, 0.24)
    for k in range(4):
        s.box((5.9 + 1.8 * k, -1.48, 3.85), (1.2, 0.12, 1.3), "#FFF0C0|0.3|1.6", 0.12)
    for x in (6.3, 7.7, 9.6, 11.0):
        wheel(s, x, -1.3, 0.66, 0.6, ink, 6)
    s.box((4.2, 0, 1.6), (1.4, 0.6, 0.35), ink, 0.08)
    smoke(s, -4.4, 0, 6.6, 1.05)


def liner(s):
    """Un paquebot des années 1930, l'avant à gauche."""
    ink, white, red, gold = "#2C2F74|0.3", "#FFF9EE|0.5", "#E8404E|0.35", "#FFC53D|0.35"
    s.plate([(-12.6, 4.4), (-9.4, 3.6), (10.8, 3.6), (12.0, 4.0), (11.0, 0.7), (-10.4, 0.7)], V(0, 2.2, 0), V(0, -1, 0), UP, 4.4, ink, bevel=0.4)
    s.plate([(-10.4, 0.9), (11.0, 0.9), (10.4, -0.4), (-9.8, -0.4)], V(0, 2.1, 0), V(0, -1, 0), UP, 4.2, red, bevel=0.25)
    s.box((0.2, -2.32, 3.35), (20.6, 0.14, 0.18), white, 0.04)
    for k in range(15):
        s.lathe([(0.2, 0), (0.3, 0.05), (0.2, 0.1)], V(-8.4 + 1.26 * k, -2.3, 2.3), V(0, -1, 0), white, 20)
    for w, z, h, dx in ((17.4, 3.7, 1.35, 0.4), (14.4, 5.1, 1.2, 0.4), (4.0, 6.3, 1.1, -4.2)):
        s.box((dx, 0, z + h / 2), (w, 3.5, h), white, 0.16)
        s.box((dx, 0, z + h), (w + 0.5, 3.9, 0.18), white, 0.06)
        for k in range(int(w / 1.05)):
            s.box((dx - w / 2 + 0.75 + 1.05 * k, -1.78, z + h * 0.52), (0.58, 0.1, 0.55), "#FFD88A|0.3|1.6", 0.06)
    for x in (-2.0, 1.6, 5.2):
        s.lathe([(0.95, 0), (0.95, 2.5), (0.88, 2.5)], V(x, 0, 6.2), unit(V(0.16, 0, 1)), gold, 48)
        s.lathe([(0.97, 2.4), (0.97, 3.3), (0.8, 3.3), (0.78, 2.6)], V(x, 0, 6.2), unit(V(0.16, 0, 1)), ink, 48)
    for x in (-8.0, 8.6):
        s.tube([(x, 0, 3.8), (x + 0.5, 0, 9.6)], 0.12, "#B9825E")
    for a, b in (((-12.0, 0, 4.6), (-7.5, 0, 9.6)), ((-7.5, 0, 9.6), (9.1, 0, 9.6)), ((9.1, 0, 9.6), (11.6, 0, 4.4))):
        s.tube([a, b], 0.07, "#B9825E")
    for k, color in enumerate((red, gold, "#4AA8FF|0.4", white, red, gold, "#4AA8FF|0.4", white)):
        s.box((-6.6 + 2.0 * k, 0, 9.3), (0.7, 0.08, 0.5), color, 0.02)
    smoke(s, 6.2, 0.4, 9.2, 0.95)
    for k in range(24):
        s.blob((-11.4 + 1.0 * k, -2.5, -0.35 + 0.12 * math.sin(k * 2.1)), (0.8, 0.8, 0.42), ("#FFFFFF|0.7", "#BFE9FF|0.6")[k % 2])


def bouquet(s):
    """Les fleurs que lance le public quand il redemande un morceau."""
    d, out = unit(V(-0.5, 0, 0.87)), V(0, -1, 0)
    side = unit(np.cross(d, out))
    tip = V(2.6, 0, 0.2)
    at = lambda along, across, near=0.0: tip + d * along + side * across + out * near
    s.lathe([(0.001, 0), (0.25, 0.05), (2.5, 4.6), (2.75, 5.0), (2.6, 5.05), (0.3, 0.5)], tip, d, "#FFF6E4|0.8", 64)
    s.lathe([(0.98, 1.9), (1.32, 2.1), (1.32, 2.6), (1.2, 2.75)], tip, d, "#FF4F9A|0.35", 48)
    for k in (-1, 1):
        s.sweep([at(2.35, 0, 1.3), at(2.9, k * 0.9, 1.75), at(2.5, k * 1.7, 1.7)], [0.16, 0.42, 0.5], "#FF4F9A|0.35", 16, flat=0.45, flat_dir=out)
        s.sweep([at(2.3, 0, 1.3), at(1.6, k * 0.5, 1.6), at(0.8, k * 0.85, 1.5)], [0.16, 0.26, 0.3], "#FF4F9A|0.35", 16, flat=0.35, flat_dir=out)
    s.ball(at(2.35, 0, 1.45), 0.36, "#FF4F9A|0.35")
    for across, along, near in ((-2.9, 6.6, 0), (2.9, 6.5, 0), (-1.5, 8.3, -0.5), (1.6, 8.4, -0.5), (0, 8.9, -0.8)):
        s.sweep([at(4.6, across * 0.55, near), at((4.6 + along) / 2 + 0.3, across * 0.85, near), at(along + 0.5, across * 1.12, near)], [0.2, 0.62, 0.08], "#2FA84F|0.5", 16, flat=0.3, flat_dir=out)
    flowers = ((-2.0, 5.5, 0.9, "#FF3B52"), (0.1, 5.6, 1.7, "#FFD23D"), (2.1, 5.5, 0.9, "#FF7DB8"), (-1.1, 7.1, 0.5, "#FF7DB8"), (1.1, 7.2, 0.5, "#FF3B52"))
    for k, (across, along, near, color) in enumerate(flowers):
        c = at(along, across, near)
        for j in range(6):
            a = 2 * math.pi * j / 6 + k
            s.blob(tuple(c + (side * math.cos(a) + d * math.sin(a)) * 0.72), (0.62, 0.46, 0.62), f"{color}|0.55")
        s.ball(c + out * 0.32, 0.52, "#FFF3C4|0.5" if color != "#FFD23D" else "#FF8A3D|0.5")


#: Le modèle, puis son milieu, son pied et la largeur de l'image, en unités de la scène.
VEHICLES = {"vapeur": (lambda s: decors.steamboat(s, 0, 0), 2.6, -1.6, 34), "train": (train, 2.8, 0, 23), "paquebot": (liner, 0, -0.7, 26.5), "bouquet": (bouquet, 0, -0.9, 16.4)}


def vehicles(folder, names=VEHICLES, width=360, samples=64):
    folder.mkdir(parents=True, exist_ok=True)
    for name in names:
        build, x, foot, wide = VEHICLES[name]
        z = foot + wide * 0.28          # le pied est toujours à la même hauteur, un peu au-dessus du bas de l'image
        bpy.ops.wm.read_factory_settings(use_empty=True)
        build(decors.Set())
        scene = bpy.context.scene
        r = scene.render
        r.engine, r.film_transparent = "CYCLES", True
        r.resolution_x, r.resolution_y = width, width * 2 // 3
        r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
        c = scene.cycles
        c.device, c.samples, c.use_denoising, c.max_bounces = "CPU", samples, True, 5
        scene.view_settings.view_transform, scene.view_settings.look = "Khronos PBR Neutral", "None"
        cam = bpy.data.cameras.new("cam")
        cam.type, cam.ortho_scale, cam.clip_end = "ORTHO", wide, 500
        o = bpy.data.objects.new("cam", cam)
        o.location = (x - 6, -60, z + 12)
        o.rotation_euler = (Vector((x, 0, z)) - o.location).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(o)
        scene.camera = o
        decors.heros3d.light("face", V(-20, -30, 26), V(0, 0, 4), 14, 13000, "#FFF1DC")
        decors.heros3d.light("fond", V(24, 10, 24), V(0, 0, 4), 12, 6000, "#BFD8FF")
        decors.heros3d.sky("#DDE6FF", "#FFE2F0", "#B48AD8", 0.9)
        raw = folder / f"{name}.png"
        sax3d.render(raw)
        # La route va de gauche à droite : l'avant aussi.
        image = ImageOps.mirror(Image.open(raw).convert("RGBA"))
        raw.unlink()
        image.save(folder / f"{name}.webp", quality=90, method=6)
        print(name, (folder / f"{name}.webp").stat().st_size, flush=True)


#: Lieu, et part de calme donnée à la moitié haute.
VILLES = {"pont": (pont, 0.18), "vine": (vine, 0.18), "metro": (metro, 0.18), "harlem": (harlem, 0.18), "broadway": (broadway, 0.18), "paris": (paris, 0.18)}

if __name__ == "__main__":
    if sys.argv[1] == "vehicules":
        vehicles(Path(sys.argv[2]) if len(sys.argv) > 2 else sax3d.ROOT / "public" / "voyage", *([sys.argv[3].split(",")] if len(sys.argv) > 3 else []))
    else:
        decors.PLACES.clear()
        decors.PLACES.update(VILLES)
        decors.main()
