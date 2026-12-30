#!/usr/bin/env python3
"""Les décors du jeu, en jouets 3D : un par morceau. Modèles entièrement originaux.

    python3 tools/decors-3d.py apercu dossier noms largeur échantillons
    python3 tools/decors-3d.py tout [noms]                 public/decors/, 1920×1080, 200 Ko au plus

Repère : x vers la droite, y vers le fond, z en haut. Le héros se tient en bas à gauche ; la moitié haute
reste calme, car la portée passe devant. Une matière s'écrit « #couleur|rugosité|lumière|métal ».
"""
import importlib.util
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("heros3d", HERE / "heros-3d.py")
heros3d = importlib.util.module_from_spec(spec)
spec.loader.exec_module(heros3d)
sax3d, srgb, V, UP, unit, rad = heros3d.sax3d, heros3d.srgb, heros3d.V, heros3d.UP, heros3d.unit, heros3d.rad


class Paints(dict):
    def __missing__(self, key):
        color, *rest = key.split("|")
        rough, glow, metal = ([float(v) for v in rest] + [0.45, 0, 0][len(rest):])
        m = sax3d.material(key, tuple(srgb(color)), metal, rough, 0.0 if rough > 0.6 else 0.25)
        if glow:
            b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            b.inputs["Emission Color"].default_value = (*srgb(color), 1)
            b.inputs["Emission Strength"].default_value = glow
        self[key] = m
        return m


class Set(sax3d.Builder):
    def __init__(self):
        super().__init__(Paints())
        self.rng = np.random.default_rng(3)

    # ---- briques
    def box(self, c, size, mat, bevel=0.25, turn=0.0):
        w, d, h = (v / 2 for v in size)
        corners = [(x * w, y * d, z * h) for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        k, s = math.cos(rad(turn)), math.sin(rad(turn))
        o = self.add([(c[0] + x * k - y * s, c[1] + x * s + y * k, c[2] + z) for x, y, z in corners],
                     [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, bevel=min(bevel, w * 0.95, d * 0.95, h * 0.95))
        return o

    def drum(self, base, r, h, mat, top=None, axis=UP, soft=0.2, segments=48):
        """Cylindre ou cône aux bords doux."""
        t = r if top is None else top
        e = min(soft, r * 0.5, h * 0.4)
        return self.lathe([(0.001, 0), (r - e, 0), (r - e * 0.3, e * 0.3), (r, e), (max(t, 0.02), h - e), (max(t - e * 0.3, 0.01), h - e * 0.3), (max(t - e, 0.005), h), (0.001, h)],
                          V(*base), axis, mat, segments)

    def tube(self, points, r, mat, **kw):
        return self.sweep(sax3d.spline([V(*p) for p in points], 40) if len(points) > 2 else [V(*p) for p in points], r, mat, 14, **kw)

    def wall(self, low, high, y, mat, thick=1.0):
        self.box(((low[0] + high[0]) / 2, y + thick / 2, (low[1] + high[1]) / 2), (high[0] - low[0], thick, high[1] - low[1]), mat)

    def tiles(self, colors, x0, x1, y0, y1, w, d, rough=0.4, gap=0.12, bevel=0.1, stagger=0.0, choose=None, glow=0.0):
        for j, y in enumerate(np.arange(y0, y1, d)):
            for i, x in enumerate(np.arange(x0 - (stagger * w if j % 2 else 0), x1, w)):
                k = choose(i, j) if choose else self.rng.integers(len(colors))
                self.box((x + w / 2, y + d / 2, -0.5), (w - gap, d - gap, 1), f"{colors[k]}|{rough}|{glow}", bevel)

    def note(self, c, size, mat, r=0.2):
        """Deux croches en tube de néon."""
        x, y, z = c
        for dx in (0, 0.95):
            self.ball(V(x + dx * size, y, z + 0.12 * dx * size), 0.24 * size, mat)
            self.tube([(x + (dx + 0.22) * size, y, z + 0.12 * dx * size), (x + (dx + 0.22) * size, y, z + (1.25 + 0.12 * dx) * size)], r, mat)
        self.tube([(x + 0.22 * size, y, z + 1.25 * size), (x + 1.17 * size, y, z + 1.364 * size)], r * 1.7, mat)

    def star(self, c, r, mat, thick=0.3, normal=(0, -1, 0)):
        shape = [((r if k % 2 == 0 else r * 0.5) * math.sin(k * math.pi / 5), (r if k % 2 == 0 else r * 0.5) * math.cos(k * math.pi / 5)) for k in range(10)]
        self.plate(shape, V(*c), V(*normal), UP, thick, mat, bevel=0.08)

    def garland(self, a, b, sag, count, colors, glow, size=0.22, wire="#2A2140"):
        a, b = V(*a), V(*b)
        at = lambda t: a + (b - a) * t - UP * sag * 4 * t * (1 - t)
        self.tube([at(t) for t in np.linspace(0, 1, 12)], 0.05, wire)
        for k in range(count):
            self.ball(at((k + 0.5) / count) - UP * size, size, f"{colors[k % len(colors)]}|0.3|{glow}")

    def backdrop(self, low, middle, top, y=60, bottom=-16.0, height=46.0):
        """Ciel peint : dégradé lumineux du bas vers le haut."""
        m = bpy.data.materials.new("fond")
        m.use_nodes = True
        nodes, links = m.node_tree.nodes, m.node_tree.links
        nodes.clear()
        glow, out = nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeOutputMaterial")
        place, split, span, ramp = (nodes.new(n) for n in ("ShaderNodeNewGeometry", "ShaderNodeSeparateXYZ", "ShaderNodeMapRange", "ShaderNodeValToRGB"))
        span.inputs["From Min"].default_value, span.inputs["From Max"].default_value = bottom, bottom + height
        ramp.color_ramp.interpolation = "EASE"
        e = ramp.color_ramp.elements
        e[0].position, e[0].color = 0.25, (*srgb(low), 1)
        e[1].position, e[1].color = 0.92, (*srgb(top), 1)
        e.new(0.55).color = (*srgb(middle), 1)
        for a, b in ((place.outputs["Position"], split.inputs[0]), (split.outputs[2], span.inputs[0]), (span.outputs[0], ramp.inputs[0]),
                     (ramp.outputs[0], glow.inputs[0]), (glow.outputs[0], out.inputs[0])):
            links.new(a, b)
        self.materials["fond"] = m
        self.add([(-90, y, bottom - 30), (90, y, bottom - 30), (90, y, bottom + height + 30), (-90, y, bottom + height + 30)], [(0, 1, 2, 3)], "fond")

    def bulb(self, at, energy, color, size=0.6):
        lamp = bpy.data.lights.new("ampoule", "POINT")
        lamp.energy, lamp.color, lamp.shadow_soft_size = energy, tuple(srgb(color)), size
        o = bpy.data.objects.new("ampoule", lamp)
        o.location = at
        bpy.context.scene.collection.objects.link(o)

    def spot(self, at, target, energy, color, angle=40, blend=0.6):
        lamp = bpy.data.lights.new("projecteur", "SPOT")
        lamp.energy, lamp.color, lamp.spot_size, lamp.spot_blend, lamp.shadow_soft_size = energy, tuple(srgb(color)), rad(angle), blend, 1.0
        o = bpy.data.objects.new("projecteur", lamp)
        o.location = at
        o.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(o)

    # ---- accessoires
    def speaker(self, x, y, w, h, body, cone, turn=0.0):
        self.box((x, y, h / 2), (w, w * 0.8, h), body, 0.35)
        for z, r in ((h * 0.32, w * 0.36), (h * 0.74, w * 0.24)):
            self.lathe([(r * 1.12, 0), (r * 1.12, 0.22), (r, 0.26), (r * 0.9, 0.1), (r * 0.4, -0.1), (r * 0.36, 0.12), (0.001, 0.2)], V(x, y - w * 0.4, z), V(0, -1, 0), cone, 48)

    def house(self, x, y, w, h, wall, trim, glass, roof, floors=2, bays=2, awning=None, glow=1.6, balcony=None):
        """Façade de jouet : fenêtres encadrées, corniche, store ou balcon."""
        self.box((x, y + 2, h / 2), (w, 4, h), wall, 0.35)
        self.box((x, y + 1.9, h + 0.25), (w + 0.7, 4.6, 0.7), roof, 0.25)
        level = h / floors
        for f in range(floors):
            for b in range(bays):
                cx = x + (b - (bays - 1) / 2) * w / bays
                z = f * level + level * (0.52 if f else 0.45)
                ww, hh = w / bays * 0.52, level * (0.56 if f else 0.66)
                self.box((cx, y - 0.05, z), (ww + 0.45, 0.4, hh + 0.45), trim, 0.12)
                self.box((cx, y - 0.22, z), (ww, 0.3, hh), f"{glass}|0.15|{glow}", 0.08)
                self.box((cx, y - 0.4, z), (0.12, 0.12, hh), trim, 0.03)
                self.box((cx, y - 0.4, z), (ww, 0.12, 0.12), trim, 0.03)
            if f and balcony:
                z = f * level + 0.1
                self.box((x, y - 0.9, z), (w, 1.9, 0.25), trim, 0.08)
                for bx in np.linspace(x - w / 2 + 0.2, x + w / 2 - 0.2, int(w * 1.6)):
                    self.tube([(bx, y - 1.7, z), (bx, y - 1.7, z + 1.35)], 0.07, balcony)
                self.tube([(x - w / 2 + 0.1, y - 1.7, z + 1.4), (x + w / 2 - 0.1, y - 1.7, z + 1.4)], 0.13, balcony)
        if awning:
            n = max(4, int(w * 1.1))
            for k in range(n):
                bw = w / n
                bx = x - w / 2 + (k + 0.5) * bw
                a = self.add([(bx - bw / 2, y - 0.1, level * 0.98), (bx + bw / 2, y - 0.1, level * 0.98), (bx + bw / 2, y - 2.2, level * 0.72), (bx - bw / 2, y - 2.2, level * 0.72)], [(3, 2, 1, 0)], awning[k % 2], smooth=False)
                a.modifiers.new("e", "SOLIDIFY").thickness = 0.16
                self.drum((bx, y - 2.2, level * 0.72 - 0.28), bw / 2, 0.36, awning[k % 2], axis=V(0, 0, 1), soft=0.1, segments=20)

    def table(self, x, y, cloth, lamp):
        self.drum((x, y, 0), 1.0, 0.2, "#2A2350", soft=0.08)
        self.drum((x, y, 0), 0.22, 2.5, "#2A2350")
        self.drum((x, y, 2.5), 1.9, 0.3, cloth, soft=0.12)
        self.drum((x, y, 2.8), 0.35, 0.3, "#FFC53D|0.25|0|1")
        self.drum((x, y, 3.1), 0.62, 0.85, f"{lamp}|0.4|5", 0.34)
        self.bulb((x, y - 0.2, 4.6), 160, lamp, 0.4)

    def upright(self, x, y):
        """Piano droit, clavier vers nous, avec ses bougies, sa partition et son tabouret."""
        self.box((x, y + 0.6, 3.4), (8.6, 2.4, 6.8), "#7A2E4E", 0.3)
        self.box((x, y + 0.5, 6.95), (9.2, 3.0, 0.45), "#A8406A", 0.15)
        self.box((x, y - 1.5, 3.05), (8.6, 2.2, 0.6), "#A8406A", 0.15)
        for k in range(24):
            self.box((x - 3.85 + k * 0.335, y - 1.8, 3.5), (0.31, 1.4, 0.3), "#FFF9EE|0.2", 0.05)
            if k % 7 in (0, 1, 3, 4, 5):
                self.box((x - 3.68 + k * 0.335, y - 1.5, 3.72), (0.19, 0.85, 0.3), "#231A33|0.2", 0.04)
        for dx in (-3.9, 3.9):
            self.drum((x + dx, y - 2.1, 0), 0.32, 2.9, "#A8406A", 0.42)
            self.tube([(x + dx * 0.72, y - 0.75, 5.0), (x + dx * 0.72, y - 1.3, 5.0)], 0.1, "#FFC53D|0.25|0|1")
            self.drum((x + dx * 0.72, y - 1.3, 5.0), 0.18, 0.7, "#FFF6E4")
            self.ball(V(x + dx * 0.72, y - 1.3, 5.95), 0.24, "#FFD36B|0.3|14")
            self.bulb((x + dx * 0.72, y - 2.0, 6.2), 120, "#FFC46B", 0.3)
        self.box((x, y - 0.75, 5.1), (2.9, 0.2, 2.0), "#FFF6E4", 0.08)
        for z in (4.6, 5.0, 5.4, 5.8):
            self.box((x, y - 0.88, z), (2.2, 0.05, 0.09), "#7A2E4E", 0.01)
        self.drum((x - 0.6, y - 4.6, 0), 0.3, 1.9, "#7A2E4E", 0.2)
        self.drum((x - 0.6, y - 4.6, 1.8), 1.35, 0.5, "#E8344E", soft=0.2)

    def prism(self, x, y, z, w, d, h, mat, bevel=0.2):
        """Toit à deux pans, pignon vers nous."""
        a, b = y - d / 2, y + d / 2
        return self.add([(x - w / 2, a, z), (x + w / 2, a, z), (x, a, z + h), (x - w / 2, b, z), (x + w / 2, b, z), (x, b, z + h)],
                        [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], mat, bevel=bevel)

    def blob(self, c, r, mat):
        """Boule aplatie ou étirée : r = demi-tailles."""
        o = self.ball(V(0, 0, 0), 1.0, mat)
        o.scale, o.location = r, c
        return o


# --------------------------------------------------------------------- les lieux

def toit(s):
    """Lumière basse : un toit la nuit, au milieu des enseignes."""
    s.backdrop("#F06A9B", "#6A3FC0", "#1B1C63")
    s.tiles(["#2C7F86", "#2A757F", "#318A8D"], -26, 26, -14, 8, 4, 3.6, 0.55)
    s.box((0, 8.6, 1.0), (60, 1.4, 2.6), "#3E4FA8")
    s.box((0, 8.6, 2.5), (60, 2.0, 0.5), "#8E8BF0")
    for x, y, w, h, c in ((-27, 26, 9, 7, "#4A3AA8"), (-17, 30, 8, 10, "#5640B4"), (-7.5, 25, 8, 5.5, "#43349C"), (2, 31, 9, 8.5, "#5640B4"), (12, 26, 8, 6, "#43349C"), (21, 30, 9, 10.5, "#5640B4"), (31, 26, 9, 7, "#4A3AA8")):
        s.box((x, y, h - 12), (w, 5, 24), c, 0.5)
        for i in range(3):
            for j in range(4):
                if s.rng.random() < 0.55:
                    s.box((x + (i - 1) * w * 0.27, y - 2.55, h - 1.9 - 2.1 * j), (w * 0.13, 0.2, 1.05), f"{('#FFC96B', '#FF9A8A')[s.rng.integers(2)]}|0.4|0.9", 0.05)
    s.ball(V(24, 52, 13.5), 5.2, "#FFE9B8|0.8|1.5")
    # Château d'eau.
    x, y = 14.6, 5.0
    for a in (45, 135, 225, 315):
        s.tube([(x + 2.6 * math.cos(rad(a)), y + 2.2 * math.sin(rad(a)), 0), (x + 1.9 * math.cos(rad(a)), y + 1.6 * math.sin(rad(a)), 4.4)], 0.22, "#5B2F6E")
    s.drum((x, y, 4.2), 3.1, 4.6, "#E8604C", 2.9)
    for z in (5.2, 6.6, 8.0):
        s.lathe([(3.0, -0.14), (3.22, -0.1), (3.22, 0.1), (3.0, 0.14)], V(x, y, z), UP, "#FFB53D")
    s.drum((x, y, 8.7), 3.6, 2.2, "#7A3BC4", 0.2, soft=0.15)
    # Enseignes.
    s.box((6.6, 6.6, 4.4), (4.8, 0.6, 4.4), "#241B57", 0.4)
    s.tube([(6.6, 6.9, 0), (6.6, 6.9, 2.4)], 0.25, "#241B57")
    s.note((5.7, 6.0, 3.3), 1.5, "#FF5FA8|0.3|7", 0.17)
    s.bulb((6.4, 4.4, 4.2), 420, "#FF5FA8", 1)
    for k, c in enumerate(("#4FE3FF", "#FFD23D", "#4FE3FF")):
        s.box((10.4, 6.4, 6.2 - 1.75 * k), (1.35, 0.5, 1.45), f"{c}|0.4|3.2", 0.3)
    s.bulb((10.2, 4.8, 4.4), 260, "#4FE3FF", 1)
    # À gauche : cheminée et plante.
    s.box((-17.6, 5.8, 2.2), (3.2, 2.6, 4.4), "#D9573F")
    s.box((-17.6, 5.8, 4.6), (3.9, 3.2, 0.6), "#FFB08A")
    s.drum((-13.6, 6.0, 0), 0.9, 1.5, "#FF8A4C", 1.2)
    for a in range(0, 360, 60):
        s.tube([(-13.6, 6.0, 1.3), (-13.6 + 0.6 * math.cos(rad(a)), 6 + 0.6 * math.sin(rad(a)), 2.9), (-13.6 + 1.5 * math.cos(rad(a)), 6 + 1.5 * math.sin(rad(a)), 3.2)], 0.22, "#35C46B")
    s.garland((-21, 7.2, 5.4), (3.6, 7.2, 5.4), 1.7, 15, ("#FFD36B", "#FF8FB0", "#8FE9FF"), 5)
    return ("#FFDCC2", 5200, "#7C6BFF", 9000, 0.55)


def rue(s):
    """Trottoir mouillé : une petite rue sous la pluie."""
    s.backdrop("#FFC9A8", "#F093B4", "#8E6BD0")
    s.tiles(["#8A5B9E", "#80548F", "#9364A8"], -28, 28, -14, 6, 5, 3.4, 0.07, 0.08, 0.06, 0.5)
    s.box((0, 8.0, 0.1), (64, 4, 0.9), "#E8A0B4|0.12", 0.2)
    colors = (("#FF7E6B", "#FFF0DC", "#8C2F55", ("#FFF3E2", "#E23B5A")), ("#FFC24A", "#FFF6E0", "#B4552F", None), ("#58C7B8", "#FFF6E0", "#2B6A8E", ("#FFF3E2", "#2F9E8F")),
              ("#F59AC0", "#FFF6E0", "#8A3A86", None), ("#7FA6F5", "#FFF6E0", "#3F4FA0", ("#FFF3E2", "#4F6FE0")))
    for k, (x, w, h) in enumerate(((-19, 8.4, 8.6), (-10.2, 8, 10.4), (-1.6, 8, 8.0), (7, 8, 10.0), (15.8, 8.4, 8.4))):
        wall, trim, roof, awning = colors[k]
        s.house(x, 10, w, h, wall, trim, "#FFDf8A".upper(), roof, awning=awning, glow=1.5)
    s.house(25, 10, 9, 10.6, "#FF9B5C", "#FFF6E0", "#FFDF8A", "#8C2F55", glow=1.5)
    # Réverbère, parapluie, bouche à incendie.
    x, y = 12.4, 4.6
    s.drum((x, y, 0), 0.8, 0.6, "#3A2A6B")
    s.drum((x, y, 0.4), 0.26, 8.0, "#3A2A6B")
    s.drum((x, y, 8.2), 0.75, 1.5, "#FFE08A|0.3|5", 1.05)
    s.drum((x, y, 9.6), 1.4, 0.7, "#3A2A6B", 0.2)
    s.bulb((x, y - 1.6, 8.6), 900, "#FFCF7A", 1)
    c = V(16.2, 1.6, 2.5)
    axis = unit(V(-0.62, -0.12, 0.8))
    for k in range(8):
        color = ("#FF3D6E", "#FFF3E2")[k % 2]
        pts, faces = [], []
        for i in range(9):
            for j in range(7):
                t, a = i / 8 * 1.25, rad(45 * k + 45 * j / 6)
                side = unit(np.cross(axis, V(0, 1, 0)))
                pts.append(c + axis * (3.1 * math.cos(t) - 1.4) + (side * math.cos(a) + np.cross(axis, side) * math.sin(a)) * 3.1 * math.sin(t))
        for i in range(8):
            for j in range(6):
                faces.append((i * 7 + j, i * 7 + j + 1, i * 7 + j + 8, i * 7 + j + 7))
        s.add(pts, faces, color).modifiers.new("e", "SOLIDIFY").thickness = 0.08
    s.tube([tuple(c + axis * 2.0), tuple(c - axis * 2.6)], 0.12, "#5B2F2A")
    s.drum((-17.6, 3.6, 0), 0.95, 2.2, "#E8344E", 0.85)
    s.ball(V(-17.6, 3.6, 2.3), 0.85, "#E8344E")
    for dx in (-1, 1):
        s.drum((-17.6 + 0.7 * dx, 3.6, 1.5), 0.4, 0.6, "#FFC53D", axis=V(dx, 0, 0))
    return ("#FFE3EC", 9000, "#8FA8FF", 6000, 0.8)


def disco(s):
    """Boule à facettes : une piste de danse lumineuse."""
    s.backdrop("#FF4F9E", "#8A2BD8", "#3A1290")
    tints = ["#FF3D8B", "#FFB52E", "#22C7F0", "#8A4DFF", "#FF6A3D"]
    s.tiles(tints, -28, 28, -14, 9, 4, 3.8, 0.16, 0.22, 0.12, choose=lambda i, j: (2 * i + 3 * j + (i * j) % 3) % 5, glow=0.75)
    # Mur en grands plis, et gradin arrondi.
    for k, x in enumerate(np.arange(-34, 35, 3.4)):
        s.drum((x, 14, -1), 2.0, 26, ("#6A22C0", "#7A2BD0")[k % 2], soft=0.1)
    s.box((0, 11, 0.6), (70, 3, 1.4), "#FF7AB8", 0.5)
    for k, x in enumerate(np.arange(-24, 25, 1.6)):
        s.ball(V(x, 9.4, 0.8), 0.3, f"{('#FFE27A', '#FFFFFF')[k % 2]}|0.3|5")
    # Boule à facettes, en haut à droite.
    c, r = V(12.5, 8.5, 12.0), 2.7
    s.ball(c, r * 0.97, "#8E8AC8|0.3|0|1")
    for i in range(1, 14):
        t = math.pi * i / 14
        n = max(4, int(26 * math.sin(t)))
        for j in range(n):
            a = 2 * math.pi * (j + 0.5 * (i % 2)) / n
            d = V(math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t))
            if d[1] < 0.35:
                w = r * math.pi / 14 * 0.42
                s.plate([(-w, -w), (w, -w), (w, w), (-w, w)], c + d * r * 0.97, d + s.rng.normal(0, 0.05, 3), V(0, 0.01, 1), 0.1, ("#FFFFFF|0.06|0.12|1", "#BFE6FF|0.06|0.1|1", "#FFC9E6|0.06|0.1|1")[s.rng.integers(3)], bevel=0.03)
    s.tube([tuple(c + V(0, 0, r)), tuple(c + V(0, 0, 9))], 0.12, "#2A1250")
    s.speaker(16.6, 6.4, 4.4, 8.2, "#2B1466", "#FF5FA8")
    s.speaker(11.8, 7.4, 3.4, 5.0, "#371A80", "#22C7F0")
    s.speaker(-18.4, 6.8, 4.4, 7.4, "#2B1466", "#FFB52E")
    s.star((6.2, 10.4, 3.6), 1.5, "#FFD23D|0.4|2.4")
    s.star((-12.6, 10.4, 4.2), 1.1, "#5CE1FF|0.4|2.4")
    s.spot((-14, -4, 22), (-8, 1, 0), 26000, "#FFE0F0", 34)
    s.bulb((12.5, 4.5, 12), 900, "#FFFFFF", 1)
    return ("#FFC6E8", 4200, "#48C8FF", 9000, 0.5)


def parade(s):
    """Saints : la parade dans une rue de La Nouvelle-Orléans."""
    s.backdrop("#FFF0B8", "#7FE0E8", "#2FA9E8")
    s.tiles(["#FFCF8A", "#FFC87C", "#FFD698"], -28, 28, -14, 6, 3.4, 2.4, 0.6, 0.14, 0.1, 0.5)
    s.box((0, 8.2, 0.15), (64, 4.4, 1.0), "#FFE7C2", 0.2)
    colors = (("#FF6F7D", "#FFF6E4", "#7A2E9A"), ("#3FC6A8", "#FFF6E4", "#1F7F8E"), ("#FFB02E", "#FFF6E4", "#C24A2A"), ("#9A6BF0", "#FFF6E4", "#4C2B9A"), ("#FF8A4C", "#FFF6E4", "#A8323E"))
    for k, (x, w, h) in enumerate(((-19.5, 9, 9.4), (-10, 9, 10.4), (-0.6, 9, 9.2), (8.8, 9, 10.6), (18.4, 9.2, 9.6), (28, 9, 10.4))):
        wall, trim, roof = colors[k % 5]
        s.house(x, 11, w, h, wall, trim, "#5B8FD8", roof, bays=3, glow=0.12, balcony="#2E2552")
    for k, x in enumerate(np.arange(-23, 24, 1.55)):
        z = 8.3 - 1.0 * math.sin(math.pi * ((x + 23) % 11.6) / 11.6)
        s.plate([(-0.62, 0), (0.62, 0), (0, -1.5)], V(x, 6.6, z), V(0, -1, 0.05), UP, 0.1, ("#FFD21C", "#8A3BE0", "#1FB86A")[k % 3], bevel=0.03)
    for i in range(4):
        a = -23 + 11.6 * i
        s.tube([(a + 11.6 * t, 6.7, 8.35 - 1.0 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 9)], 0.07, "#FFF6E4")
        s.tube([(a, 6.7, 0), (a, 6.7, 8.6)], 0.16, "#2E2552")
        s.ball(V(a, 6.7, 8.8), 0.35, "#FFD21C|0.25|0|1")
    # Grosse caisse et ballons.
    c = V(15.2, 2.0, 2.7)
    s.lathe([(0.001, -1.2), (2.5, -1.2), (2.7, -1.0), (2.7, 1.0), (2.5, 1.2), (0.001, 1.2)], c, V(-0.25, -1, 0.05), "#E8344E", 64)
    s.lathe([(0.001, 1.22), (2.3, 1.22), (2.3, 1.3), (0.001, 1.32)], c, V(-0.25, -1, 0.05), "#FFF6E4", 64)
    for h in (-1.05, 1.1):
        s.lathe([(2.6, -0.2), (2.9, -0.15), (2.9, 0.15), (2.6, 0.2)], c + unit(V(-0.25, -1, 0.05)) * h, V(-0.25, -1, 0.05), "#FFC53D|0.25|0|1", 64)
    s.star(tuple(c + unit(V(-0.25, -1, 0.05)) * 1.3), 1.35, "#8A3BE0", 0.12, (-0.25, -1, 0.05))
    for (x, y, z, r), color in zip(((19.2, 4.0, 7.6, 1.35), (17.6, 4.6, 9.3, 1.25), (20.6, 4.8, 9.7, 1.3), (-19.4, 3.8, 7.4, 1.3), (-17.4, 4.4, 8.8, 1.2)), ("#FF4F7D", "#FFD21C", "#22C7F0", "#8A3BE0", "#FF8A2E")):
        s.lathe([(math.sin(t) * r * (1 - 0.1 * math.cos(t)), math.cos(t) * r * 1.15) for t in np.linspace(math.pi, 0, 24)], V(x, y, z), UP, f"{color}|0.18", 40)
        s.tube([(x, y, z - r * 1.15), (x * 0.985, y, z - 4), (18.9 if x > 0 else -18.6, y, 0)], 0.04, "#FFF6E4")
    for _ in range(110):
        p = V(s.rng.uniform(-21, 21), s.rng.uniform(-6, 7), 0.06)
        s.box(tuple(p), (0.42, 0.26, 0.05), ("#FF4F7D", "#8A3BE0", "#1FB86A", "#22C7F0", "#FFFFFF")[s.rng.integers(5)], 0.02, s.rng.uniform(0, 180))
    return ("#FFF3D6", 15000, "#FFC27A", 5000, 0.95)


def club(s):
    """Blues : un petit club, tard le soir."""
    s.backdrop("#1C2A7A", "#1A2468", "#121848")
    s.tiles(["#9A4E3A", "#8E4634", "#A6573F"], -28, 28, -14, 9, 6, 1.5, 0.28, 0.06, 0.05, 0.5)
    for j, z in enumerate(np.arange(0.5, 18, 1.15)):
        for x in np.arange(-26 + (1.3 if j % 2 else 0), 27, 2.6):
            s.box((x, 10.5, z), (2.45, 0.8, 1.0), ("#2B49A8", "#2844A0", "#3050B2")[s.rng.integers(3)], 0.16)
    s.box((0, 9.8, 0.7), (60, 0.8, 1.6), "#1C2670")
    # Rideau, à gauche.
    for k, x in enumerate(np.arange(-23, -14.6, 1.05)):
        s.drum((x, 8.7 + 0.25 * (k % 2), 0), 0.72, 18, ("#C2264E", "#A81F46")[k % 2], soft=0.1)
    # Bar et bouteilles, à droite.
    s.box((15.4, 7.2, 2.0), (11, 2.6, 4.0), "#B4552F", 0.3)
    s.box((15.4, 7.0, 4.2), (11.8, 3.4, 0.5), "#FFB53D", 0.2)
    for z in (6.6, 9.1):
        s.box((15.8, 9.6, z), (9.6, 1.3, 0.3), "#FFB53D", 0.1)
        for k, x in enumerate(np.arange(11.8, 20, 1.15)):
            color = ("#35C46B", "#FF7A3D", "#4FC3FF", "#FF5FA8", "#FFD23D")[(k + int(z)) % 5]
            s.lathe([(0.001, 0), (0.36, 0), (0.38, 0.1), (0.38, 0.95), (0.15, 1.3), (0.15, 1.7), (0.19, 1.72), (0.19, 1.85), (0.001, 1.85)], V(x, 9.5, z + 0.15), UP, f"{color}|0.12|0.45", 24)
    for x in (11.8, 15.0, 18.2):
        s.drum((x, 4.0, 0), 0.75, 0.2, "#FFC53D|0.25|0|1", soft=0.08)
        s.drum((x, 4.0, 0), 0.15, 2.4, "#FFC53D|0.25|0|1", soft=0.05)
        s.drum((x, 4.0, 2.4), 0.95, 0.55, "#E8344E", soft=0.22)
    for x in (8.6,):
        s.tube([(x, 5.6, 9.0), (x, 5.6, 20)], 0.06, "#0E1238")
        s.drum((x, 5.6, 8.0), 1.35, 1.1, "#FF8A2E", 0.3, soft=0.1)
        s.ball(V(x, 5.6, 8.0), 0.55, "#FFE9A8|0.3|9")
        s.bulb((x, 5.2, 7.0), 700, "#FFB25A", 0.6)
    s.table(5.2, 5.4, "#FFF0DC", "#FF9A5C")
    s.table(-11.2, 6.6, "#FFF0DC", "#FF9A5C")
    s.lathe([(1.75, 0), (1.75, 0.1), (1.62, 0.1)], V(-1.6, 10.0, 6.2), V(0, -1, 0), "#7FD8FF|0.3|3", 60)
    s.note((-2.3, 9.8, 5.6), 1.05, "#7FD8FF|0.3|6", 0.12)
    s.bulb((-1.6, 8.2, 6.2), 260, "#7FD8FF", 1)
    s.spot((-12, -10, 24), (-8.5, 0, 0), 30000, "#FFE6B8", 26, 0.5)
    return ("#A9B8FF", 4000, "#5A7BFF", 6000, 0.5)


def saloon(s):
    """The Entertainer : un saloon et son piano droit."""
    s.backdrop("#FFD98A", "#FFB45C", "#E8804A")
    s.tiles(["#C97A3D", "#BE7036", "#D28545"], -28, 28, -14, 9, 7, 1.7, 0.35, 0.06, 0.05, 0.5)
    for k, x in enumerate(np.arange(-27, 28, 1.8)):
        s.box((x, 10.4, 9), (1.74, 0.7, 20), ("#2F9C8C", "#2B9282")[k % 2], 0.12)
    s.box((0, 9.9, 2.1), (60, 0.7, 4.2), "#8E3F2A", 0.1)
    for x in np.arange(-26, 28, 3.6):
        s.box((x, 9.5, 2.1), (2.7, 0.3, 2.9), "#A84E32", 0.12)
    s.box((0, 9.6, 4.35), (60, 1.1, 0.4), "#FFC861", 0.12)
    # Portes battantes, au milieu à gauche.
    s.box((-15.4, 9.4, 5.0), (8.2, 0.9, 10.2), "#FFC861", 0.2)
    s.box((-15.4, 9.0, 4.8), (6.6, 0.4, 9.6), "#FFE9A8|0.5|1.6", 0.1)
    for side in (-1, 1):
        s.box((-15.4 + side * 1.65, 8.6, 4.4), (3.1, 0.35, 4.6), "#C9452F", 0.3)
        for z in np.arange(2.9, 6.2, 0.62):
            s.box((-15.4 + side * 1.65, 8.38, z), (2.3, 0.18, 0.36), "#F0694A", 0.08)
    s.upright(13.6, 6.2)
    # Affiche et appliques.
    s.box((2.6, 9.7, 8.0), (4.0, 0.3, 5.2), "#FFC861", 0.15)
    s.box((2.6, 9.5, 8.0), (3.4, 0.2, 4.6), "#FFF1D6", 0.06)
    s.star((2.6, 9.4, 8.7), 1.15, "#E8344E", 0.12)
    for z in (6.7, 6.2):
        s.box((2.6, 9.4, z), (2.3, 0.1, 0.22), "#7A2E4E", 0.04)
    for px in (-7.0, 7.4):
        s.drum((px, 9.2, 7.6), 0.2, 0.9, "#FFC53D|0.25|0|1")
        s.drum((px, 9.2, 8.4), 0.55, 1.2, "#FFE2A0|0.3|5", 0.9)
        s.bulb((px, 7.8, 9.0), 420, "#FFC46B", 0.6)
    return ("#FFE6C0", 9000, "#FF9A5C", 4500, 0.7)


def village(s):
    """Jingle Bells : la place du village sous la neige, la nuit de Noël."""
    s.backdrop("#8FC2FF", "#3E62D8", "#141C66")
    s.tiles(["#CFE3FF", "#C2DAFF", "#DBEAFF"], -28, 28, -14, 7, 3.6, 2.6, 0.5, 0.16, 0.14, 0.5)
    for x, y, w, h in ((-22, 7, 9, 1.5), (-9, 8, 8, 1.1), (3, 8, 9, 1.3), (14, 7.5, 9, 1.6), (24, 6, 8, 1.6)):
        s.blob((x, y, 0), (w, 2.6, h), "#F4F9FF|0.7")
    for x, w, h in ((-30, 16, 9), (-12, 18, 7.5), (8, 18, 9), (28, 17, 8)):
        s.blob((x, 40, -8), (w, 6, h + 8), "#5F86E6|0.8")
    # Chalets aux toits blancs.
    walls = (("#D9533F", "#FFE9C9"), ("#B4642F", "#FFF1DA"), ("#2F8F7F", "#FFF1DA"), ("#C9405F", "#FFE9C9"), ("#8A5BD0", "#FFF1DA"))
    for k, (x, w, h) in enumerate(((-19.5, 8, 5.4), (-10.4, 7.6, 6.2), (-1.4, 8, 5.2), (7.4, 7.8, 6.4), (17.4, 8.4, 5.6))):
        wall, trim = walls[k]
        s.box((x, 13, h / 2), (w, 4, h), wall, 0.3)
        s.prism(x, 13, h - 0.1, w, 4.0, w * 0.46, wall, 0.1)
        for side in (-1, 1):
            a, b = V(x + side * (w / 2 + 0.8), 0, h - 0.7), V(x, 0, h + w * 0.46 + 0.25)
            slope = math.degrees(math.atan2(b[2] - a[2], abs(b[0] - a[0])))
            o = s.box((0, 0, 0), (np.linalg.norm(b - a) + 0.5, 5.2, 0.95), "#F7FBFF|0.7", 0.42)
            o.rotation_euler, o.location = (0, rad(slope) * side, 0), ((a[0] + b[0]) / 2, 12.8, (a[2] + b[2]) / 2 + 0.2)
        s.box((x + w * 0.27, 13.4, h + w * 0.4), (1.1, 1.1, 3.0), "#8C4A3A", 0.12)
        s.box((x + w * 0.27, 13.4, h + w * 0.4 + 1.6), (1.5, 1.5, 0.55), "#F7FBFF|0.7", 0.25)
        for dx in (-0.25, 0.25):
            s.box((x + dx * w, 10.95, h * 0.55), (w * 0.27 + 0.4, 0.4, 2.5), trim, 0.1)
            s.box((x + dx * w, 10.75, h * 0.55), (w * 0.27, 0.3, 2.1), "#FFD56B|0.3|2.4", 0.06)
            s.box((x + dx * w, 10.6, h * 0.55), (0.14, 0.12, 2.1), trim, 0.03)
            s.box((x + dx * w, 10.6, h * 0.55), (w * 0.27, 0.12, 0.14), trim, 0.03)
            s.box((x + dx * w, 10.6, h * 0.55 - 1.35), (w * 0.27 + 0.7, 0.8, 0.4), "#F7FBFF|0.7", 0.18)
        s.lathe([(0.55, -0.12), (0.8, -0.1), (0.8, 0.1), (0.55, 0.12)], V(x, 10.9, h + w * 0.17), V(0, -1, 0), "#2FAE5B", 32)
        s.ball(V(x, 10.7, h + w * 0.17 - 0.75), 0.22, "#FF3D5E")
    # Grand sapin : étages de branches, neige, boules allumées, étoile.
    x, y = 13.4, 4.2
    s.drum((x, y, 0), 0.8, 2.2, "#7A4326")
    for k in range(5):
        r_, z = 4.5 - 0.82 * k, 1.5 + 1.9 * k
        s.lathe([(0.001, 0.5), (r_ * 0.86, 0.12), (r_, 0.0), (r_ * 1.02, 0.28), (r_ * 0.72, 1.15), (r_ * 0.34, 2.5), (0.05, 3.1)], V(x, y, z), UP, ("#1E9B55", "#1B8E4E")[k % 2], 40)
        s.lathe([(r_ * 0.62, 1.42), (r_ * 0.70, 1.28), (r_ * 0.66, 1.52), (r_ * 0.36, 2.52), (0.05, 3.2)], V(x, y, z), UP, "#F7FBFF|0.7", 40)
        for j in range(9 - k):
            a = rad(360 * j / (9 - k) + 23 * k)
            color = ("#FF4F6D", "#FFD23D", "#4FD8FF", "#FF8AD0")[(j + k) % 4]
            s.ball(V(x + r_ * math.cos(a), y + r_ * math.sin(a), z + 0.02), 0.34, f"{color}|0.25|3.2")
    s.star((x, y - 0.2, 13.1), 1.15, "#FFE066|0.3|5", 0.45)
    s.bulb((x - 1, y - 6, 5), 700, "#FFD9A0", 1.5)
    # Cadeaux au pied du sapin.
    for gx, gy, w, h, c, b in ((9.3, 0.8, 1.9, 1.6, "#FF4F6D", "#FFE9C9"), (17.4, 0.4, 2.2, 1.9, "#8A4DFF", "#FFD23D"), (11.4, -0.4, 1.4, 1.1, "#22B8E0", "#FFFFFF")):
        s.box((gx, gy, h / 2), (w, w, h), c, 0.14, 14)
        s.box((gx, gy, h / 2), (0.34, w + 0.08, h + 0.08), b, 0.04, 14)
        s.box((gx, gy, h / 2), (w + 0.08, 0.34, h + 0.08), b, 0.04, 14)
        for side in (-1, 1):
            s.blob((gx + side * 0.34, gy, h + 0.24), (0.36, 0.18, 0.24), b)
    # Bonhomme de neige, à gauche.
    x, y = -17.4, 4.2
    s.ball(V(x, y, 1.7), 2.0, "#F7FBFF|0.7")
    s.ball(V(x, y - 0.1, 4.5), 1.45, "#F7FBFF|0.7")
    s.lathe([(1.2, -0.3), (1.5, -0.25), (1.55, 0.15), (1.2, 0.35)], V(x, y, 3.35), UP, "#FF4F6D", 36)
    s.drum((x + 0.15, y - 1.4, 4.45), 0.24, 1.1, "#FF8A2E", 0.04, V(0.25, -1, -0.05), 0.05, 20)
    for dx in (-0.45, 0.6):
        s.ball(V(x + dx, y - 1.42, 4.95), 0.17, "#1F1B33|0.2")
    s.drum((x, y, 5.6), 1.5, 0.25, "#2B2560", soft=0.08)
    s.drum((x, y, 5.7), 0.95, 1.5, "#2B2560", soft=0.15)
    s.lathe([(0.96, 0.05), (1.02, 0.08), (1.02, 0.4), (0.96, 0.43)], V(x, y, 5.8), UP, "#FF4F6D", 36)
    # Réverbères et guirlandes de la place.
    for x in (-13.2, 7.6):
        s.drum((x, 5.0, 0), 0.7, 0.6, "#2B2560")
        s.drum((x, 5.0, 0.4), 0.22, 7.0, "#2B2560")
        s.drum((x, 5.0, 7.2), 0.6, 1.3, "#FFE08A|0.3|5", 0.85)
        s.drum((x, 5.0, 8.4), 1.1, 0.7, "#F7FBFF|0.7", 0.35, soft=0.25)
        s.bulb((x, 3.4, 7.6), 520, "#FFCF7A", 1)
    for a, b in (((-27, 6.6, 8.2), (-13.2, 5.0, 7.6)), ((-13.2, 5.0, 7.6), (7.6, 5.0, 7.6))):
        s.garland(a, b, 1.7, 13, ("#FF4F6D", "#FFD23D", "#5CF09A", "#5CC8FF"), 5, 0.27)
    return ("#FFE6CC", 5200, "#8FB4FF", 8000, 0.6)


def swan(s, x, y, k, way):
    """Un cygne sur l'eau ; k : échelle, way : 1 s'il regarde à droite, -1 à gauche."""
    white, shade, black = "#FFFFFF|0.5", "#E4E9FA|0.55", "#1F1B33|0.25"
    at = lambda a, b, z: V(x + way * a * k, y + b * k, z * k)
    s.blob(at(0.1, 0, 0), (2.45 * k, 1.5 * k, 1.3 * k), white)
    s.sweep(sax3d.spline([at(1.3, 0, 0.2), at(2.45, 0, 1.25), at(2.2, 0, 2.7), at(2.2, 0, 3.9), at(3.0, 0, 4.4), at(3.4, 0, 4.25)], 40), np.interp(np.linspace(0, 1, 40), [0, 0.2, 0.5, 1], [0.95, 0.62, 0.44, 0.42]) * k, white, 24)
    s.blob(at(3.35, 0, 4.28), (0.66 * k, 0.5 * k, 0.5 * k), white)
    s.sweep([at(3.72, 0, 4.24), at(3.95, 0, 4.17)], np.array([0.37, 0.27]) * k, black, 20)
    s.sweep(sax3d.spline([at(3.9, 0, 4.18), at(4.3, 0, 4.03), at(4.72, 0, 3.93)], 12), np.linspace(0.27, 0.13, 12) * k, "#FF8A2E|0.4", 20)
    s.ball(at(3.56, -0.44, 4.42), 0.1 * k, black)
    # Aile relevée : trois rangs de plumes, du bas vers le haut.
    for row, (count, z, long) in enumerate(((5, 0.35, 2.7), (4, 0.85, 2.4), (3, 1.3, 2.0))):
        for j in range(count):
            a, lift = 1.15 - 0.42 * j - 0.1 * row, 0.16 * j
            for side in (-1, 1):
                b = side * (1.32 - 0.2 * row)
                points = sax3d.spline([at(a, b * 0.9, z), at(a - long * 0.5, b, z + 0.28 + lift), at(a - long, b * 0.72, z + 0.85 + lift * 1.6)], 14)
                s.sweep(points, np.interp(np.linspace(0, 1, 14), [0, 0.12, 0.5, 0.85, 1], [0.08, 0.34, 0.44, 0.28, 0.06]) * k, (shade, white, white)[row], 20, flat=0.45, flat_dir=V(0, 1, 0))
    for j in (-1, 0, 1):
        s.sweep([at(-1.7, 0.4 * j, 0.5), at(-2.5, 0.45 * j, 1.0), at(-3.0, 0.4 * j, 1.5)], np.array([0.5, 0.36, 0.08]) * k, shade, 14)


def lac(s):
    """Le Lac des cygnes : une scène de bois posée sur l'eau, au clair de lune.
    Un cygne nage au centre, sous la partition ; l'autre à droite de la tête du canard, visible au choix du morceau."""
    s.backdrop("#7FD6E8", "#3A6FD0", "#1A1F6E")
    water = sax3d.material("eau", tuple(srgb("#1C6FA8")), 0, 0.06, 0.6, bump=0.035)
    s.materials["eau"] = water
    s.add([(-120, -40, -0.9), (120, -40, -0.9), (120, 60, -0.9), (-120, 60, -0.9)], [(0, 1, 2, 3)], "eau", smooth=False)
    for x, w, h, c in ((-34, 17, 11, "#2C57B8"), (-14, 16, 7, "#3563C4"), (7, 17, 9.5, "#2C57B8"), (27, 17, 12, "#3563C4"), (44, 14, 9, "#2C57B8")):
        s.blob((x, 52, -6), (w, 5, h + 5), f"{c}|0.8")
    for k, x in enumerate(np.arange(-40, 42, 3.4)):
        h = 4.2 + 2.0 * math.sin(k * 1.9)
        s.lathe([(0.001, 0), (1.5, 0), (1.65, 0.3), (1.0, h * 0.55), (0.05, h)], V(x, 40 + (k % 3), -1.2), UP, ("#1F6F7A", "#1A6170")[k % 2] + "|0.8", 24)
    s.ball(V(9, 56, 15.0), 5.0, "#FFF3C9|0.8|1.7")
    # Scène flottante : planches rondes, bord clair, lampions.
    c, r_ = V(-15.3, -3.4, 0), 11.2
    s.drum((c[0], c[1], -1.0), r_ + 0.35, 0.85, "#7A3F6E", soft=0.25, segments=96)
    for k, y in enumerate(np.arange(-r_ + 0.55, r_, 1.12)):
        half = math.sqrt(max(r_ ** 2 - y ** 2, 0.5))
        s.box((c[0], c[1] + y, -0.12), (2 * half - 0.7, 1.04, 0.36), ("#D98A5B", "#CF7E50", "#E0966A")[k % 3] + "|0.4", 0.1)
    s.sweep([c + V(r_ * math.cos(a), r_ * math.sin(a), 0.02) for a in np.linspace(0, 2 * math.pi, 120, endpoint=False)], 0.42, "#A85A7A|0.4", 16, closed=True)
    for a in (22, 62, 118, 158):
        px, py = c[0] + r_ * 0.985 * math.cos(rad(a)), c[1] + r_ * 0.985 * math.sin(rad(a))
        s.drum((px, py, -0.4), 0.2, 3.0, "#7A3F6E", soft=0.06)
        s.blob((px, py, 3.05), (0.62, 0.62, 0.72), "#FFD27A|0.3|4.5")
        s.bulb((px, py - 0.9, 3.0), 90, "#FFC46B", 0.5)
    swan(s, 0.0, -3.8, 0.8, -1)
    swan(s, -6.6, 18, 0.8, 1)
    # Nénuphars et leurs fleurs.
    for k, (x, y, q) in enumerate(((7.4, 0.6, 1.5), (10.6, -2.6, 1.9), (14.6, 1.8, 1.7), (12.8, -5.6, 1.3), (17.4, -2.2, 2.0), (-9.2, 9.4, 1.7), (-16.6, 10.4, 1.4), (4.4, 10.4, 1.3), (-3, 12.6, 1.2))):
        cut = rad(40 + 77 * k)
        rim = [(q * math.cos(cut + a), q * math.sin(cut + a)) for a in np.linspace(0.25, 2 * math.pi - 0.25, 40)] + [(0, 0)]
        s.plate(rim, V(x, y, -0.86), V(0, 0, 1), V(0, 1, 0), 0.16, ("#35C46B", "#2BAF6E")[k % 2], bevel=0.05)
        if k % 2 == 1:
            for ring, count, tilt in ((0.62, 8, 0.45), (0.36, 6, 0.95)):
                for j in range(count):
                    a = 2 * math.pi * (j + 0.5 * (ring < 0.5)) / count
                    out = V(math.cos(a), math.sin(a), 0)
                    s.sweep([V(x, y, -0.6) + out * ring * u * 1.5 + UP * tilt * u * 1.3 for u in (0, 0.35, 0.7, 1)], [0.1, 0.27, 0.24, 0.05], "#FF9AC8|0.4", 14, flat=0.45, flat_dir=UP)
            s.ball(V(x, y, -0.3), 0.24, "#FFD23D|0.4|0.6")
    # Roseaux, sur les deux bords.
    for x0, y0, count in ((-20.2, 9.8, 9), (18.4, 5.0, 9), (20.6, -1.5, 6)):
        for j in range(count):
            x, y, h = x0 + s.rng.uniform(-1.9, 1.9), y0 + s.rng.uniform(-1.5, 1.5), s.rng.uniform(4.6, 8.0)
            lean = s.rng.uniform(-0.9, 0.9)
            s.tube([(x, y, -1), (x + lean * 0.35, y, h * 0.5), (x + lean, y, h)], 0.1, "#2FA36B")
            if j % 2 == 0:
                s.sweep([V(x + lean, y, h - 0.2), V(x + lean * 1.03, y, h + 0.1), V(x + lean * 1.12, y, h + 1.3), V(x + lean * 1.15, y, h + 1.55)], [0.12, 0.33, 0.33, 0.1], "#8C4A3A|0.7", 18)
            else:
                s.sweep([V(x, y, -1), V(x - lean * 0.6, y, h * 0.4), V(x - lean * 1.6, y, h * 0.8)], [0.24, 0.2, 0.03], "#3FBF7A", 12, flat=0.3)
    return ("#E6EEFF", 6500, "#FFB3DC", 5000, 0.6)


def place(s):
    """Carmen : une place andalouse au soleil couchant."""
    s.backdrop("#FFD36B", "#FF8A5C", "#B04A9A")
    s.tiles(["#E8784A", "#DE6C42", "#F08654"], -28, 28, -14, 7, 3.2, 3.2, 0.45, 0.14, 0.1, choose=lambda i, j: (i * 2 + j) % 3)
    s.box((0, 0, -1.2), (70, 34, 1.0), "#A8452F")
    for i, x in enumerate(np.arange(-27.2, 28, 6.4)):
        for y in (-9.2, -2.8, 3.6):
            s.plate([(0.62, 0), (0, 0.62), (-0.62, 0), (0, -0.62)], V(x - 0.0, y, 0.0), V(0, 0, 1), V(0, 1, 0), 0.06, "#2F7FD8|0.25", bevel=0.02)
    # Maisons blanches à toits de tuiles, arcades et volets bleus.
    whites = ("#FFF3DC", "#FFE3B8", "#FFF3DC", "#FFD9A8", "#FFF3DC")
    for k, (x, w, h) in enumerate(((-20.5, 9, 9.0), (-11.2, 9, 10.6), (-1.6, 9.6, 8.6), (8.0, 9, 10.4), (17.6, 9.6, 9.2))):
        s.box((x, 12, h / 2), (w, 4, h), whites[k] + "|0.7", 0.3)
        s.box((x, 9.85, 0.8), (w, 0.35, 1.6), ("#2F7FD8", "#1FA39A")[k % 2] + "|0.3", 0.08)
        for j in range(int(w / 0.8)):
            tx = x - w / 2 + 0.4 + j * w / int(w / 0.8)
            s.sweep([V(tx, 8.9, h + 0.1), V(tx, 13.5, h + 1.7)], 0.46, ("#D9532F", "#E86238")[j % 2], 14)
        for dx in (-0.25, 0.25):
            cx = x + dx * w
            arch = [(-1.0, 0), (1.0, 0), (1.0, 2.6), *[(math.cos(a), 2.6 + math.sin(a)) for a in np.linspace(0.15, math.pi - 0.15, 14)], (-1.0, 2.6)]
            grow = lambda q, e: [(px * e, py * (1 + (e - 1) * 0.5)) for px, py in q]
            s.plate(grow(arch, 1.24), V(cx, 9.95, 0.0), V(0, -1, 0), UP, 0.25, "#FFB53D", bevel=0.06)
            s.plate(arch, V(cx, 9.75, 0.0), V(0, -1, 0), UP, 0.12, ("#2456B8", "#17807A")[k % 2], bevel=0.03)
            z = h * 0.68
            s.box((cx, 9.9, z), (1.7, 0.4, 2.5), "#FFC46B|0.3|1.3", 0.1)
            for side in (-1, 1):
                s.box((cx + side * 1.25, 9.75, z), (0.75, 0.3, 2.6), ("#2F7FD8", "#1FA39A")[k % 2], 0.08)
            s.box((cx, 9.3, z - 1.55), (2.6, 1.0, 0.55), "#B4552F", 0.12)
            for f in range(5):
                s.ball(V(cx - 1.0 + 0.5 * f, 9.0, z - 1.15 + 0.12 * (f % 2)), 0.32, ("#FF3D6E", "#FF7AA8", "#FFD23D")[(f + k) % 3])
    # Orangers en pot.
    for x, y, k in ((-17.8, 4.6, 1.0), (16.8, 3.4, 1.15), (8.2, 6.6, 0.85)):
        s.drum((x, y, 0), 1.15 * k, 1.9 * k, "#2F7FD8|0.25", 1.5 * k)
        s.lathe([(1.35 * k, -0.2), (1.66 * k, -0.16), (1.66 * k, 0.16), (1.35 * k, 0.2)], V(x, y, 1.75 * k), UP, "#FFF3DC", 40)
        s.drum((x, y, 1.6 * k), 0.3 * k, 3.0 * k, "#8C4A2A")
        for dx, dy, dz, q in ((0, 0, 6.4, 2.1), (-1.3, 0.2, 5.5, 1.5), (1.35, 0, 5.6, 1.5), (0.1, -0.9, 5.3, 1.5)):
            s.ball(V(x + dx * k, y + dy * k, dz * k), q * k, "#2FA84F|0.7")
        for j in range(13):
            a, t = 2.4 * j, 0.25 + 0.11 * j
            d = V(math.cos(a) * math.sin(t), -abs(math.sin(a) * math.sin(t)) - 0.35, math.cos(t) * 0.8)
            s.ball(V(x, y - 0.3 * k, 5.9 * k) + unit(d) * 2.25 * k, 0.36 * k, "#FF8A1E|0.35")
    # Éventails.
    for x, y, z, q, tilt, (one, two) in ((12.6, 1.4, 0.1, 3.4, -10, ("#E8213F", "#FF5A4C")), (-13.4, 7.4, 0.1, 2.5, 12, ("#8A3BE0", "#B06BFF"))):
        n, count = unit(V(0.05, -1, 0.22)), 13
        side = unit(np.cross(V(0, 0, 1), n))
        top = np.cross(n, side)
        for j in range(count):
            a = rad(90 + tilt + (j - (count - 1) / 2) * 12.2)
            d = -side * math.cos(a) + top * math.sin(a)
            half = q * math.tan(rad(6.1))
            s.plate([(-half * 0.42, q * 0.42), (half * 0.42, q * 0.42), (half, q * 0.97), (0, q * 1.04), (-half, q * 0.97)], V(x, y, z) + n * 0.03 * (j % 2), n, d, 0.09, (one, two)[j % 2], bevel=0.02)
            s.plate([(-half * 0.95, q * 0.90), (half * 0.95, q * 0.90), (half, q * 0.97), (0, q * 1.04), (-half, q * 0.97)], V(x, y, z) + n * (0.1 + 0.03 * (j % 2)), n, d, 0.05, "#FFD23D", bevel=0.01)
            s.tube([V(x, y, z), V(x, y, z) + d * q * 0.45], 0.085, "#FFD9A0")
        s.ball(V(x, y, z) + n * 0.1, 0.24, "#FFC53D|0.25|0|1")
    s.garland((-23, 7.4, 9.6), (-3, 7.4, 9.6), 1.9, 9, ("#FF4F6D", "#FFD23D", "#FF8A2E"), 2.2, 0.42)
    s.garland((-3, 7.4, 9.6), (22, 7.4, 9.6), 1.9, 11, ("#FFD23D", "#FF8A2E", "#FF4F6D"), 2.2, 0.42)
    return ("#FFEBD0", 15000, "#FF6FA8", 7000, 0.8)


def grotte(s):
    """Dans l'antre du roi de la montagne : une grotte aux cristaux, et son trône."""
    s.backdrop("#3FD0D8", "#4A3AC0", "#1E1460")
    s.tiles(["#4B3E9E", "#443894", "#5547AC"], -28, 28, -14, 9, 4.4, 3.2, 0.22, 0.18, 0.2, 0.5)
    rock = ("#6A4FC8|0.8", "#7A5AD0|0.8", "#5C46BC|0.8", "#8464DC|0.8")
    for k in range(46):
        a = k / 45
        x = -32 + 64 * a
        s.blob((x, 19 + 3 * math.sin(k * 2.1), 3.5 + 2.4 * math.sin(k * 1.3) - 3.2 * math.exp(-((x - 7) / 5) ** 2)), (3.6, 3.0, 5.4 + 1.5 * math.sin(k * 0.9)), rock[k % 4])
    for k, x in enumerate(np.arange(-27, 28, 2.5)):
        edge = abs(x) / 27
        h = 2.6 + 4.4 * edge ** 1.5 + 1.5 * math.sin(k * 2.3)
        s.lathe([(0.001, 0.4), (1.5, 0.4), (1.45, 0), (1.05, -h * 0.35), (0.5, -h * 0.75), (0.16, -h), (0.001, -h - 0.1)], V(x, 9 + 2 * math.sin(k * 1.7), 17.6), UP, rock[k % 4], 28)
    for x, y, h, w in ((-21.5, 6, 9.5, 2.6), (-18.6, 7.6, 5.4, 1.7), (21, 6.4, 9.0, 2.6), (18.0, 8.0, 5.6, 1.7), (-14.4, 9.2, 3.0, 1.2)):
        s.lathe([(0.001, 0), (w, 0), (w * 0.95, 0.4), (w * 0.62, h * 0.35), (w * 0.34, h * 0.75), (w * 0.13, h), (0.001, h + 0.1)], V(x, y, -0.2), UP, rock[int(abs(x)) % 4], 32)

    def crystal(x, y, z, h, w, lean, color, glow=1.6):
        axis = unit(V(lean, -0.12, 1))
        o = s.lathe([(0.001, 0), (w * 0.72, 0), (w, h * 0.22), (w * 0.86, h * 0.74), (0.001, h)], V(x, y, z), axis, f"{color}|0.1|{glow}", 6)
        for face in o.data.polygons:
            face.use_smooth = False

    for x, y, color, q in ((-17.0, 3.6, "#3FE8F0", 1.0), (16.2, 2.2, "#FF5FC8", 1.15), (-10.6, 9.6, "#A06BFF", 0.8), (1.2, 10.4, "#3FE8F0", 0.7), (18.8, 5.2, "#FFC23D", 0.9)):
        for dx, dy, h, w, lean in ((0, 0, 4.6, 0.82, 0.05), (-1.1, 0.2, 3.1, 0.62, -0.42), (1.15, 0.1, 3.4, 0.66, 0.45), (0.45, -0.8, 2.0, 0.48, 0.2), (-0.6, -0.7, 1.6, 0.42, -0.25)):
            crystal(x + dx * q, y + dy * q, -0.2, h * q, w * q, lean, color)
        s.bulb((x, y - 2.2, 2.4 * q), 420 * q, color, 1.2)
    # Trône sur trois marches.
    x, y = 8.2, 8.4
    for k, (w, z) in enumerate(((9.4, 0.0), (7.4, 0.7), (5.4, 1.4))):
        s.box((x, y + 0.4 * k, z + 0.35), (w, 5.2 - 0.7 * k, 0.72), ("#7A66D0", "#8A76E0", "#9A86F0")[k], 0.16)
    s.box((x, y + 1.0, 3.1), (3.7, 2.6, 2.0), "#6A3BC8", 0.25)
    s.box((x, y + 0.7, 4.2), (3.0, 2.4, 0.5), "#E8344E", 0.22)
    s.box((x, y + 2.3, 6.4), (4.0, 0.9, 6.0), "#6A3BC8", 0.3)
    s.box((x, y + 1.85, 6.5), (2.7, 0.4, 4.2), "#E8344E", 0.18)
    for side in (-1, 1):
        s.box((x + side * 1.95, y + 0.7, 4.7), (0.7, 2.8, 0.6), "#FFC53D|0.25|0|1", 0.2)
        s.ball(V(x + side * 1.95, y - 0.7, 4.75), 0.52, "#FFC53D|0.25|0|1")
        s.box((x + side * 1.95, y + 0.4, 3.4), (0.5, 0.5, 2.4), "#FFC53D|0.25|0|1", 0.1)
    for dx, h, color in ((-1.55, 1.5, "#FF5FC8"), (-0.8, 2.1, "#FFC23D"), (0, 2.9, "#3FE8F0"), (0.8, 2.1, "#FFC23D"), (1.55, 1.5, "#FF5FC8")):
        crystal(x + dx, y + 2.3, 9.2, h, 0.42, dx * 0.12, color, 2.4)
    s.spot((x, -4, 17), (x, y, 4), 5200, "#FFE3B0", 34)
    # Des yeux dans le noir.
    for ex, ey, ez, q in ((-7.2, 13.0, 4.6, 1.25), (-2.6, 11.8, 5.6, 0.95), (15.6, 13.0, 5.4, 1.15), (-13.2, 13.4, 6.6, 1.0)):
        s.blob((ex, ey + 0.9, ez - 0.1), (1.5 * q, 0.9, 1.2 * q), "#241A66|0.9")
        for side in (-1, 1):
            s.blob((ex + side * 0.52 * q, ey, ez), (0.42 * q, 0.2, 0.46 * q), "#FFE84A|0.3|2.6")
            s.blob((ex + side * 0.46 * q, ey - 0.2, ez), (0.14 * q, 0.08, 0.24 * q), "#1F1B33|0.2")
    return ("#FFD0F0", 8500, "#48E0E8", 9000, 0.8)


def cabaret(s):
    """Galop infernal : la scène d'un cabaret imaginaire."""
    s.backdrop("#FF8A5C", "#D8345E", "#7A1650")
    s.tiles(["#E89A4C", "#DE8E42", "#F0A658"], -28, 28, -14, 8, 7, 1.7, 0.16, 0.06, 0.05, 0.5)
    for k, x in enumerate(np.arange(-28, 29, 2.0)):
        s.drum((x, 12.6 + 0.35 * (k % 2), 0), 1.3, 20, ("#D8224E", "#C01C46")[k % 2] + "|0.6", soft=0.1)
    # Rideaux ouverts, sur les côtés, retenus par une embrasse.
    for side in (-1, 1):
        for k in range(8):
            x = side * (22.4 - 1.05 * k)
            pinch = side * (22.4 - 0.62 * k)
            line = sax3d.spline([V(x, 8.0 + 0.3 * (k % 2), 19), V(x, 8.0 + 0.3 * (k % 2), 10), V(pinch + side * 0.4, 7.9 + 0.3 * (k % 2), 5.6), V(x, 8.0 + 0.3 * (k % 2), 0)], 40)
            s.sweep(line, 0.86, ("#8A2BD0", "#7A22BE")[k % 2] + "|0.6", 20)
        s.sweep([V(side * 23, 6.9, 5.9), V(side * 20, 6.7, 5.5), V(side * 17.6, 7.4, 5.9)], 0.34, "#FFC53D|0.25|0|1", 16)
        s.blob((side * 18.0, 6.9, 4.6), (0.5, 0.5, 1.2), "#FFC53D|0.3|0|1")
    # Lambrequin en festons.
    for k, x in enumerate(np.arange(-24, 25, 4.0)):
        for j in range(4):
            line = [V(x - 2.0 + 4.0 * t, 7.0 - 0.12 * j, 15.6 - 0.45 * j - (1.1 + 0.42 * j) * math.sin(math.pi * t)) for t in np.linspace(0, 1, 18)]
            s.sweep(line, 0.42, ("#8A2BD0", "#7A22BE")[j % 2] + "|0.6", 14)
        s.sweep([V(x - 2.0 + 4.0 * t, 6.5, 13.8 - 2.8 * math.sin(math.pi * t) + 0.35) for t in np.linspace(0, 1, 18)], 0.16, "#FFC53D|0.25|0|1", 12)
    # Rampe de lumières et arche d'ampoules.
    s.box((0, 9.4, 0.6), (60, 1.8, 1.5), "#7A1F6E", 0.35)
    for k, x in enumerate(np.arange(-25, 26, 1.7)):
        s.ball(V(x, 8.4, 0.9), 0.34, "#FFE27A|0.3|6")
    c, r_ = V(4.6, 10.6, 1.2), 7.0
    for q, mat in ((r_, "#FFC53D|0.3|0|1"), (r_ - 1.5, "#FFC53D|0.3|0|1")):
        s.sweep([c + V(q * math.cos(a), 0, q * math.sin(a)) for a in np.linspace(0, math.pi, 60)], 0.26, mat, 14)
    s.sweep([c + V((r_ - 0.75) * math.cos(a), 0.3, (r_ - 0.75) * math.sin(a)) for a in np.linspace(0, math.pi, 60)], 0.72, "#7A1F6E", 16)
    for a in np.linspace(0.06, math.pi - 0.06, 21):
        s.ball(c + V((r_ - 0.75) * math.cos(a), -0.62, (r_ - 0.75) * math.sin(a)), 0.34, "#FFF0B0|0.3|6")
    s.star(tuple(c + V(0, -0.2, 3.0)), 1.9, "#FFD23D|0.3|1.8", 0.4)
    for side in (-1, 1):
        s.star(tuple(c + V(side * 3.2, 0, 1.9)), 0.85, "#FF8AD0|0.3|1.8", 0.3)
    # Haut-de-forme géant, canne et gants de scène.
    x, y = 15.6, 3.2
    s.lathe([(0.001, 0), (3.2, 0.0), (3.7, 0.5), (3.6, 0.72), (3.1, 0.4), (2.15, 0.42), (2.0, 1.4), (2.12, 4.3), (2.3, 4.7), (2.1, 4.85), (0.001, 4.85)], V(x, y, 0), V(0.1, -0.12, 1), "#2B1B4E|0.35", 64)
    s.lathe([(2.1, 0.5), (2.26, 0.55), (2.14, 1.6), (2.0, 1.62)], V(x, y, 0), V(0.1, -0.12, 1), "#FF3D7F", 64)
    s.tube([(9.6, 2.0, 0.3), (11.6, 1.2, 3.4), (12.6, 0.8, 5.0)], 0.2, "#2B1B4E|0.3")
    s.ball(V(12.7, 0.76, 5.2), 0.46, "#FFC53D|0.25|0|1")
    s.ball(V(9.5, 2.05, 0.25), 0.27, "#FFF6E4")
    # Projecteurs.
    s.spot((-14, -6, 22), (-8, 0, 0), 26000, "#FFE9C0", 30, 0.4)
    s.spot((16, -6, 22), (13, 3, 0), 15000, "#FFC0E0", 30, 0.4)
    s.bulb((4.6, 7.0, 4), 700, "#FFC46B", 1.5)
    return ("#FFD9C8", 5200, "#FF7AC0", 6000, 0.55)


def concert(s):
    """L'Hymne à la joie : une grande salle de concert dorée, son orgue et un piano à queue."""
    s.backdrop("#FFE2A0", "#FFC26A", "#D9793F")
    s.tiles(["#D98A48", "#CF7E40", "#E39654"], -28, 28, -14, 9, 7, 1.7, 0.18, 0.06, 0.05, 0.5)
    gold, cream = "#FFC53D|0.28|0|1", "#FFE9C4|0.6"
    s.box((0, 14, 9), (64, 1, 24), "#C8453E|0.7")
    # Gradins du chœur, vides.
    for k in range(3):
        s.box((0, 11.6 - 0.9 * (2 - k), 0.45 + 0.75 * k), (64, 1.8, 0.95), ("#A8324A", "#B83A52", "#C8465E")[k], 0.15)
    # Colonnes et arches.
    for x in (-24.5, -15.5, -4.6, 13.8, 23.4):
        s.drum((x, 11.8, 2.3), 1.35, 0.9, gold, 1.05)
        s.drum((x, 11.8, 3.1), 0.95, 9.7, cream, 0.85)
        for a in range(0, 360, 36):
            px, py = x + 0.9 * math.cos(rad(a)), 11.8 + 0.9 * math.sin(rad(a))
            s.tube([(px, py, 3.4), (px, py, 12.4)], 0.12, cream)
        s.lathe([(0.8, 0), (1.1, 0.3), (1.0, 0.6), (1.5, 1.3), (1.5, 1.7), (0.001, 1.7)], V(x, 11.8, 12.5), UP, gold, 40)
    s.box((0, 11.8, 14.9), (64, 2.6, 1.4), cream, 0.25)
    s.box((0, 11.4, 15.8), (64, 3.2, 0.5), gold, 0.15)
    for a, b in ((-24.5, -15.5), (-15.5, -4.6), (13.8, 23.4)):
        m, w = (a + b) / 2, (b - a) / 2 - 1.5
        s.sweep([V(m + w * math.cos(t), 12.9, 7.2 + w * 0.9 * math.sin(t)) for t in np.linspace(0, math.pi, 30)], 0.32, gold, 14)
        for side in (-1, 1):
            s.tube([(m + side * w, 12.9, 1.6), (m + side * w, 12.9, 7.2)], 0.32, gold)
        s.sweep([V(m, 13.0, 3.2), V(m, 13.0, 6.4)], 0.14, gold)
        for side in (-1, 1):
            s.tube([(m, 13.0, 4.6), (m + side * 1.1, 12.7, 4.7), (m + side * 1.1, 12.7, 5.6)], 0.12, gold)
            s.ball(V(m + side * 1.1, 12.7, 6.1), 0.46, "#FFE2A0|0.3|4")
        s.bulb((m, 11.4, 6.2), 260, "#FFC46B", 0.8)
    # Orgue : tuyaux en deux ailes et une tour.
    for k in range(17):
        u = (k - 8) / 8
        x, h = 4.6 + 7.4 * u, 5.4 + 3.6 * abs(math.cos(u * math.pi * 1.5)) + 1.2 * (1 - abs(u))
        y = 11.4 - 0.5 * math.cos(u * math.pi * 1.5) ** 2
        r_ = 0.38
        s.drum((x, y, 4.1), 0.12, 1.0, gold, r_, soft=0.05, segments=24)
        s.drum((x, y, 5.0), r_, h, ("#FFD978", "#FFCB55")[k % 2] + "|0.2|0|1", r_, soft=0.08, segments=28)
        s.blob((x, y - r_ * 0.86, 5.75), (0.2, 0.1, 0.3), "#7A3F1E")
    s.box((4.6, 11.4, 3.2), (17.0, 2.4, 2.2), "#8E3F2A", 0.3)
    s.box((4.6, 10.9, 4.35), (17.6, 2.4, 0.4), gold, 0.12)
    for x in np.arange(-2.6, 12.5, 2.4):
        s.box((x, 10.15, 3.2), (1.9, 0.2, 1.5), "#B45A34", 0.1)
    grand(s, 14.2, 3.4)
    # Lustres.
    for lx, lz in ((-10.2, 12.2), (9.0, 13.4)):
        s.tube([(lx, 6, lz + 1.4), (lx, 6, 24)], 0.09, gold)
        s.lathe([(0.001, 0), (0.7, 0.3), (0.3, 0.9), (0.5, 1.5), (0.001, 1.8)], V(lx, 6, lz - 0.4), UP, gold, 32)
        for a in range(0, 360, 45):
            dx, dy = 2.1 * math.cos(rad(a)), 2.1 * math.sin(rad(a))
            s.tube([(lx, 6, lz + 0.3), (lx + dx * 0.6, 6 + dy * 0.6, lz - 0.3), (lx + dx, 6 + dy, lz + 0.3)], 0.09, gold)
            s.blob((lx + dx, 6 + dy, lz + 0.75), (0.26, 0.26, 0.42), "#FFF0B8|0.3|5")
        s.bulb((lx, 4.4, lz), 500, "#FFD08A", 1.5)
    s.spot((-12, -8, 22), (-8, 0, 0), 24000, "#FFE9C0", 30, 0.5)
    return ("#FFE6C4", 8500, "#FF9A6C", 5000, 0.65)


def burst(s, c, r, colors, rays, glow):
    """Une fusée qui s'ouvre : traits de lumière qui retombent un peu."""
    for ring, share, count in ((0, 1.0, rays), (1, 0.62, rays * 2 // 3)):
        for k in range(count):
            a = 2 * math.pi * (k + 0.5 * ring) / count
            d = V(math.cos(a), 0, math.sin(a))
            q = r * share * (1 + 0.08 * math.sin(k * 2.7))
            at = lambda u: V(*c) + d * q * u - UP * 0.10 * q * u * u
            s.sweep([at(u) for u in (0.34, 0.6, 0.8, 0.95)], np.array([0.03, 0.09, 0.15, 0.2]) * r / 5, f"{colors[(k + ring) % len(colors)]}|0.4|{glow}", 10)
            s.ball(at(1.06), 0.2 * r / 5, f"{colors[(k + ring) % len(colors)]}|0.4|{glow}")


def minuit(s):
    """Ce n'est qu'un au revoir : les toits de la ville à minuit, au Nouvel An."""
    s.backdrop("#6F7BFF", "#3A2FA8", "#120F4A")
    s.tiles(["#4B57B8", "#4450AC", "#5561C6"], -28, 28, -14, 7, 3.4, 3.4, 0.35, 0.12, 0.12)
    s.box((0, 7.6, 0.9), (64, 1.3, 2.0), "#6A5BD0")
    s.box((0, 7.6, 2.05), (64, 1.9, 0.45), "#A79BFF")
    for x in (-24, -14.6, -5.2, 4.2, 13.6, 23):
        s.box((x, 7.4, 1.5), (1.5, 1.7, 3.0), "#7A6BE0")
        s.box((x, 7.4, 3.1), (2.0, 2.2, 0.4), "#B9AEFF", 0.12)
    # Immeubles et toits pointus.
    for k, (x, y, w, h, c) in enumerate(((-29, 24, 8, 8, "#5140B8"), (-20.5, 21, 7, 5.4, "#6350CC"), (-13, 26, 7, 8.6, "#4A3AAE"), (-5.4, 22, 7.4, 5.0, "#5C49C4"), (2.6, 27, 7, 7.6, "#4A3AAE"), (24.6, 22, 8, 6.4, "#6350CC"), (32, 26, 8, 9, "#5140B8"))):
        s.box((x, y, h / 2 - 5), (w, 5, h + 10), c, 0.3)
        s.prism(x, y, h - 0.1, w + 0.9, 5.4, 2.7 + (k % 3) * 0.6, ("#E0567E", "#3F8FD8", "#D9705A")[k % 3], 0.2)
        s.box((x + w * 0.26, y - 0.4, h + 1.9), (0.9, 0.9, 2.4), "#8A6BE0", 0.12)
        for i in range(3):
            for j in range(3):
                if s.rng.random() < 0.72:
                    s.box((x + (i - 1) * w * 0.29, y - 2.55, h - 1.6 - 2.3 * j), (w * 0.14, 0.2, 1.25), f"{('#FFD56B', '#FFB27A')[s.rng.integers(2)]}|0.4|1.6", 0.05)
    # Beffroi : il est minuit pile.
    x, y = 13.2, 17.0
    s.box((x, y, 3), (6.2, 5, 18), "#F0A878|0.6", 0.3)
    for z in (6.0, 11.6):
        s.box((x, y, z), (7.0, 5.8, 0.6), "#FFD9A8", 0.18)
    for dx in (-2.8, 2.8):
        s.box((x + dx, y - 2.5, 3), (0.8, 0.5, 17), "#FFC48E", 0.15)
    s.drum((x, y - 2.5, 8.8), 2.5, 0.5, "#FFC53D|0.3|0|1", axis=V(0, -1, 0), soft=0.15, segments=64)
    s.drum((x, y - 2.95, 8.8), 2.15, 0.15, "#FFF6DC|0.5|1.3", axis=V(0, -1, 0), soft=0.05, segments=64)
    for k in range(12):
        a = rad(30 * k)
        s.ball(V(x + 1.78 * math.sin(a), y - 3.12, 8.8 + 1.78 * math.cos(a)), 0.2 if k % 3 == 0 else 0.12, "#4A2A86")
    s.box((x - 0.06, y - 3.2, 9.35), (0.32, 0.12, 1.2), "#4A2A86", 0.05)
    s.box((x + 0.06, y - 3.3, 9.6), (0.2, 0.12, 1.75), "#E0325E", 0.04)
    s.lathe([(4.5, 0), (4.6, 0.3), (2.7, 1.9), (1.5, 4.4), (0.12, 7.2), (0.001, 7.2)], V(x, y, 11.8), UP, "#3F8FD8|0.4", 4, squash=1.0)
    s.ball(V(x, y, 19.0), 0.45, "#FFC53D|0.25|0|1")
    s.bulb((x, y - 6, 8.6), 500, "#FFD9A0", 1.5)
    # Feux d'artifice.
    burst(s, (-20.5, 46, 14.5), 6.6, ("#FF5FA8", "#FFB3D6"), 18, 2.6)
    burst(s, (-5.5, 50, 19.5), 5.4, ("#FFD23D", "#FFF0A0"), 16, 2.6)
    burst(s, (4.6, 48, 11.4), 4.0, ("#4FE3FF", "#C0F6FF"), 14, 2.6)
    burst(s, (27.5, 46, 17.5), 6.4, ("#7CF0A0", "#FFD23D"), 18, 2.6)
    # Ballons à droite, deux à gauche, guirlande et confettis.
    colors = ("#FF4F6D", "#FFC53D", "#2FC6F0", "#A05BFF", "#FF7AC0", "#3FD08A")
    for k, (bx, by, bz, r_, foot) in enumerate(((14.6, 2.0, 6.4, 1.45, 15.4), (16.9, 2.8, 7.6, 1.5, 15.4), (15.6, 1.2, 4.4, 1.25, 15.4), (18.4, 1.8, 5.4, 1.4, 15.4), (13.1, 2.8, 8.4, 1.3, 15.4), (-17.6, 3.6, 6.8, 1.45, -17.4), (-19.4, 4.2, 5.2, 1.3, -17.4))):
        s.lathe([(0.001, -1.22), (0.2, -1.2), (0.12, -1.1), (0.55, -0.85), (0.9, -0.35), (1.0, 0.1), (0.86, 0.55), (0.5, 0.88), (0.001, 1.0)], V(0, 0, 0), UP, f"{colors[k % 6]}|0.12", 40).matrix_world = Matrix.Translation((bx, by, bz)) @ Matrix.Scale(r_, 4)
        s.tube([(bx, by, bz - 1.2 * r_), ((bx + foot) / 2 + 0.2, by - 0.3, (bz - 1.2 * r_) * 0.5), (foot, 2.0, 0.7)], 0.045, "#EDE6FF")
    for gx in (15.4, -17.4):
        s.box((gx, 2.0, 0.55), (1.5, 1.5, 1.1), "#FF4F6D" if gx > 0 else "#2FC6F0", 0.12, 18)
        s.box((gx, 2.0, 0.55), (0.3, 1.56, 1.16), "#FFE9A8", 0.04, 18)
    s.garland((-24, 6.6, 6.6), (4.2, 6.6, 6.6), 1.9, 17, ("#FFD36B", "#FF8FC0", "#8FE9FF"), 5, 0.26)
    for gx in (-24, 4.2):
        s.drum((gx, 6.6, 2.0), 0.16, 4.8, "#B9AEFF")
    for k in range(150):
        cx, cy = s.rng.uniform(-20, 20), s.rng.uniform(-11, 6)
        s.box((cx, cy, 0.06), (0.42, 0.26, 0.08), colors[k % 6], 0.03, s.rng.uniform(0, 180))
    return ("#FFE2D0", 6200, "#8FA0FF", 8500, 0.65)


def chapelle(s):
    """Amazing Grace : une petite église de bois, ses vitraux et leur lumière."""
    s.backdrop("#FFD9A0", "#FFB070", "#C9604A")
    s.tiles(["#C98552", "#BF7A48", "#D3905C"], -28, 28, -14, 10, 7, 1.7, 0.22, 0.06, 0.05, 0.5)
    for k, x in enumerate(np.arange(-28, 29, 1.7)):
        s.box((x, 11.4, 9), (1.64, 0.8, 22), ("#FFE3BC|0.7", "#FBDAB0|0.7")[k % 2], 0.1)
    s.box((0, 10.8, 1.5), (62, 0.7, 3.0), "#A85A3C", 0.12)
    s.box((0, 10.5, 3.1), (62, 1.2, 0.4), "#D9905C", 0.12)
    # Trois vitraux : un soleil, chacun ses couleurs.
    palettes = (("#FF5A6E", "#FFC23D", "#3FB8FF", "#8A5BFF", "#FF8AC0"), ("#FFD23D", "#FF7A4A", "#3FD0A0", "#4F9BFF", "#FF6FA8"), ("#4FC8FF", "#8A5BFF", "#FFC23D", "#FF5A6E", "#5FE0B0"))
    for w_, x in enumerate((-15.0, -2.4, 10.2)):
        half, foot, spring = 3.0, 4.4, 9.8
        edge = lambda q: [V(x - q, 10.5, foot - (q - half)), *[V(x + q * math.cos(a), 10.5, spring + q * math.sin(a)) for a in np.linspace(math.pi, 0, 30)], V(x + q, 10.5, foot - (q - half))]
        s.plate([(p[0] - x, p[2] - 8) for p in edge(half + 0.1)], V(x, 10.95, 8), V(0, -1, 0), UP, 0.12, "#4A2A5E", bevel=0.02)
        s.sweep([*edge(half + 0.45), edge(half + 0.45)[0]], 0.42, "#B4643E|0.5", 16)
        inside = lambda px, pz: foot + 0.12 < pz and abs(px - x) < half - 0.1 and (pz < spring or math.hypot(px - x, pz - spring) < half - 0.1)
        # Rayons autour d'un cœur rond : chaque verre est une petite plaque.
        mid = V(x, 0, 8.4)
        for ring in range(5):
            r0, r1, n = (0.0, 1.05, 2.0, 3.1, 4.3)[ring], (1.0, 1.95, 3.05, 4.25, 5.8)[ring], (1, 8, 12, 16, 16)[ring]
            for j in range(n):
                a0, a1 = 2 * math.pi * (j + 0.5 * (ring % 2)) / n, 2 * math.pi * (j + 1 + 0.5 * (ring % 2)) / n
                gap = 0.05
                if ring == 0:
                    shape = [(r1 * math.cos(a), r1 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 30, endpoint=False)]
                else:
                    arc = np.linspace(a0 + gap / r1, a1 - gap / r1, 7)
                    shape = [(r0 * math.cos(a), r0 * math.sin(a)) for a in arc] + [(r1 * math.cos(a), r1 * math.sin(a)) for a in arc[::-1]]
                pts = []
                for p, q in shape:
                    px, pz = min(max(p, -half + 0.12), half - 0.12), max(q + mid[2], foot + 0.14)
                    d = math.hypot(px, pz - spring)
                    if pz > spring and d > half - 0.12:
                        px, pz = px * (half - 0.12) / d, spring + (pz - spring) * (half - 0.12) / d
                    pts.append((px, pz - 8))
                q = np.array(pts)
                if abs(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - q[:, 1] * np.roll(q[:, 0], -1))) < 0.25:
                    continue
                color = palettes[w_][(ring + (j % 2) * 2 + (0 if ring else 0)) % 5]
                s.plate(pts, V(x, 10.8, 8), V(0, -1, 0), UP, 0.14, f"{color}|0.2|1.5", bevel=0.02)
        s.spot((x, 9.6, 13), (x + 2.6, -1, 0), 7000, palettes[w_][1], 34, 0.7)
    # Charpente.
    for x in (-21.4, -8.7, 3.9, 16.6):
        s.box((x, 9.8, 7), (1.1, 1.6, 18), "#B4643E", 0.2)
        s.sweep(sax3d.spline([V(x, 9.4, 11.0), V(x + 1.2, 8.8, 13.6), V(x + 4.0, 8.2, 15.4)], 16), 0.45, "#B4643E", 14)
        s.sweep(sax3d.spline([V(x, 9.4, 11.0), V(x - 1.2, 8.8, 13.6), V(x - 4.0, 8.2, 15.4)], 16), 0.45, "#B4643E", 14)
    s.box((0, 8.4, 15.6), (62, 1.6, 1.0), "#A85A3C", 0.2)
    # Orgue de salon, à droite.
    x, y = 15.0, 5.0
    s.box((x, y + 0.6, 3.0), (7.6, 2.2, 6.0), "#8E4230", 0.3)
    s.box((x, y + 0.5, 6.15), (8.2, 2.8, 0.45), "#C06A44", 0.15)
    s.box((x, y - 1.5, 2.9), (7.6, 2.2, 0.6), "#C06A44", 0.15)
    for row in range(2):
        for k in range(19):
            s.box((x - 3.3 + k * 0.365, y - 1.95 + 0.95 * row, 3.35 + 0.5 * row), (0.33, 1.0, 0.24), "#FFF9EE|0.2", 0.04)
            if k % 7 in (0, 1, 3, 4, 5):
                s.box((x - 3.12 + k * 0.365, y - 1.72 + 0.95 * row, 3.52 + 0.5 * row), (0.2, 0.6, 0.22), "#231A33|0.2", 0.03)
    for k in range(9):
        s.drum((x - 2.8 + 0.7 * k, y - 0.6, 5.0), 0.2, 0.5, ("#FFF6E4", "#FF6F7E", "#FFC53D")[k % 3], axis=V(0, -1, 0.2), soft=0.08, segments=20)
    s.drum((x - 0.2, y - 4.5, 0), 0.26, 1.7, "#8E4230", 0.2)
    s.drum((x - 0.2, y - 4.5, 1.6), 1.25, 0.5, "#8A3FD0|0.6", soft=0.2)
    # Fleurs et bougies.
    for px, count in ((x - 2.7, 0), (x + 2.6, 0)):
        s.drum((px, y + 0.3, 6.35), 0.42, 0.18, "#FFC53D|0.25|0|1")
        s.drum((px, y + 0.3, 6.5), 0.22, 1.1, "#FFF6E4")
        s.blob((px, y + 0.3, 7.9), (0.17, 0.17, 0.32), "#FFD36B|0.3|12")
        s.bulb((px, y - 0.6, 8.0), 130, "#FFC46B", 0.3)
    for fx, fy, k_ in ((-17.6, 5.4, 1.0), (7.6, 7.4, 0.8)):
        s.drum((fx, fy, 0), 1.0 * k_, 2.2 * k_, "#6A5BE0|0.2", 1.35 * k_)
        for j in range(17):
            d = unit(V(s.rng.normal(0, 1), s.rng.normal(-0.2, 0.7), abs(s.rng.normal(0.8, 0.6))))
            p = V(fx, fy, 3.1 * k_) + d * V(1.9, 1.5, 1.7) * k_
            s.tube([(fx, fy, 2.0 * k_), tuple(p)], 0.09, "#2FA36B")
            for a in range(6):
                s.ball(p + V(0.34 * math.cos(a * 1.047), -0.1, 0.34 * math.sin(a * 1.047)) * k_, 0.26 * k_, ("#FFFFFF", "#FF9AC8", "#FFE27A")[j % 3] + "|0.5")
            s.ball(p + V(0, -0.28, 0) * k_, 0.2 * k_, "#FFB52E")
    for lx in (-8.7, 3.9, 16.6):
        s.tube([(lx, 7.2, 13.0), (lx, 7.2, 20)], 0.07, "#8E4230")
        s.drum((lx, 7.2, 11.9), 0.75, 1.1, "#FFE2A0|0.3|4.5", 0.45)
        s.bulb((lx, 5.6, 12.0), 420, "#FFC46B", 1)
    s.spot((-13, -8, 22), (-8, 0, 0), 24000, "#FFEBC8", 30, 0.5)
    return ("#FFEBD0", 8500, "#FF9AB0", 5000, 0.65)


def steamboat(s, x, y):
    """Bateau à roue à aubes, l'avant à gauche."""
    white, red = "#FFF9EE|0.5", "#E8404E|0.4"
    hull = [(-9.0, 0), (-8.2, 1.5), (9.4, 1.5), (9.4, 0), (8.6, -0.7), (-8.0, -0.7)]
    s.plate(hull, V(x, y + 2.6, -0.9), V(0, -1, 0), UP, 5.2, "#3A62C8|0.4", bevel=0.25)
    s.box((x + 0.3, y, 0.85), (18.4, 6.0, 0.35), red, 0.12)
    for d, (w, z, h) in enumerate(((15.6, 1.0, 2.6), (12.6, 4.0, 2.4), (5.0, 6.8, 1.9))):
        cx = x + (0.6, 0.2, -1.6)[d]
        s.box((cx, y, z + h / 2), (w - 1.6, 3.8, h), white, 0.15)
        s.box((cx, y, z + h + 0.15), (w, 5.8, 0.35), (red, red, "#3A62C8|0.4")[d], 0.12)
        n = int(w / 1.5)
        for k in range(n + 1):
            px = cx - w / 2 + 0.3 + (w - 0.6) * k / n
            if d < 2:
                s.tube([(px, y - 2.7, z), (px, y - 2.7, z + h)], 0.1, white)
            if k < n and d < 2:
                s.box((px + (w - 0.6) / n / 2, y - 1.95, z + h * 0.5), (0.72, 0.16, h * 0.5), "#FFD56B|0.3|1.4", 0.06)
        if d < 2:
            for z_ in (0.75, 0.4):
                s.tube([(cx - w / 2 + 0.3, y - 2.7, z + z_), (cx + w / 2 - 0.3, y - 2.7, z + z_)], 0.07, white)
    for dx in (-0.9, 0.9):
        s.box((x - 1.6 + dx * 1.2, y - 1.95, 7.9), (1.1, 0.16, 0.9), "#8FE0F0|0.1|0.6", 0.06)
    for dx in (2.6, 5.0):
        s.drum((x + dx, y, 6.6), 0.55, 6.4, "#33306A", soft=0.1)
        s.lathe([(0.55, 0), (1.05, 0.9), (0.9, 0.95), (0.5, 0.2)], V(x + dx, y, 12.6), UP, "#FFC53D|0.3|0|1", 32)
        for j, (sx, sz, r_) in enumerate(((0.5, 14.6, 0.9), (1.7, 15.9, 1.2), (3.4, 17.0, 1.5))):
            s.blob((x + dx + sx, y + 1, sz), (r_, r_ * 0.8, r_ * 0.85), "#FFFFFF|0.9|0.3")
    wx, wz = x + 11.0, 1.7
    for side in (-1.9, 1.9):
        s.sweep([V(wx + 3.2 * math.cos(a), y + side, wz + 3.2 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 48, endpoint=False)], 0.2, red, 12, closed=True)
        for k in range(6):
            a = math.pi * k / 6
            s.tube([(wx - 3.2 * math.cos(a), y + side, wz - 3.2 * math.sin(a)), (wx + 3.2 * math.cos(a), y + side, wz + 3.2 * math.sin(a))], 0.13, red)
    for k in range(12):
        a = 2 * math.pi * k / 12
        o = s.box((0, 0, 0), (1.3, 4.2, 0.2), "#FF6A5E|0.4", 0.06)
        o.location, o.rotation_euler = (wx + 2.9 * math.cos(a), y, wz + 2.9 * math.sin(a)), (0, -a, 0)
    for k in range(9):
        s.blob((wx + 0.6 + 0.62 * k, y - 1 + 0.5 * math.sin(k * 2), -1.3), (0.8, 1.5, 0.35 + 0.1 * math.sin(k)), "#FFFFFF|0.7")


def fleuve(s):
    """Glory Hallelujah : un ponton au bord du Mississippi, un bateau à aubes au loin."""
    s.backdrop("#FFF0C0", "#8FE0E8", "#3FA6E0")
    s.materials["eau"] = sax3d.material("eau", tuple(srgb("#2FA8BE")), 0, 0.08, 0.5, bump=0.035)
    s.add([(-140, -40, -1.4), (140, -40, -1.4), (140, 60, -1.4), (-140, 60, -1.4)], [(0, 1, 2, 3)], "eau", smooth=False)
    for k, (x, w, h) in enumerate(((-36, 15, 8), (-18, 15, 5.5), (0, 16, 6.5), (20, 16, 5.5), (38, 15, 8.5))):
        s.blob((x, 54, -5), (w, 5, h + 4), ("#5FC48A", "#4FB880")[k % 2] + "|0.8")
    for k, x in enumerate(np.arange(-42, 44, 4.6)):
        s.blob((x, 46 + k % 3, 1.0 + 0.8 * math.sin(k * 2.3)), (3.0, 2.4, 2.8 + 0.7 * math.sin(k * 1.7)), ("#3FA872", "#4FBC80", "#37986A")[k % 3] + "|0.8")
    for x, z, k_ in ((-19, 17.5, 1.1), (3, 20.5, 0.9), (30, 19, 1.2)):
        for dx, dz, r_ in ((-2.6, 0, 1.7), (0, 0.8, 2.4), (2.8, 0.1, 1.8), (0.6, -0.5, 2.0)):
            s.blob((x + dx * k_, 55, z + dz * k_), (r_ * 1.3 * k_, 1, r_ * k_), "#FFFFFF|0.9|0.35")
    # Ponton de planches, pieux et cordage.
    s.box((0, -4.6, -1.0), (64, 18.6, 0.8), "#8E5436")
    for k, x in enumerate(np.arange(-28, 29, 1.9)):
        s.box((x, -4.6 + 0.25 * math.sin(k * 2.9), -0.25), (1.78, 19.0, 0.5), ("#D69560", "#CB8852", "#E0A26E")[k % 3] + "|0.5", 0.12)
    posts = (-21.5, -13.0, -4.5, 4.0, 12.5, 21)
    for x in posts:
        s.drum((x, 4.8, -2.4), 0.62, 5.2, "#A8643E", 0.56, soft=0.2)
        s.lathe([(0.6, -0.3), (0.72, -0.2), (0.72, 0.2), (0.6, 0.3)], V(x, 4.8, 2.1), UP, "#FFF1D6", 32)
    for a, b in zip(posts, posts[1:]):
        s.tube([(a + (b - a) * t, 4.7, 2.0 - 4 * 0.8 * t * (1 - t)) for t in np.linspace(0, 1, 9)], 0.16, "#FFE3B0|0.8")
    steamboat(s, 6.8, 20.0)
    # À droite : roseaux, caisse, canne à pêche. À gauche : saule.
    for x0, y0, count in ((19.6, 8.2, 12), (-20.0, 8.6, 9)):
        for j in range(count):
            rx, ry, h = x0 + s.rng.uniform(-2.4, 2.4), y0 + s.rng.uniform(-1.2, 1.2), s.rng.uniform(3.4, 6.4)
            lean = s.rng.uniform(-0.9, 0.9)
            if j % 3 == 0:
                s.tube([(rx, ry, -1.4), (rx + lean * 0.35, ry, h * 0.5), (rx + lean, ry, h)], 0.1, "#2FA36B")
                s.sweep([V(rx + lean, ry, h - 0.2), V(rx + lean, ry, h + 0.1), V(rx + lean * 1.1, ry, h + 1.2), V(rx + lean * 1.1, ry, h + 1.45)], [0.12, 0.33, 0.33, 0.1], "#8C4A3A|0.7", 18)
            else:
                s.sweep([V(rx, ry, -1.4), V(rx - lean * 0.6, ry, h * 0.45), V(rx - lean * 1.7, ry, h * 0.85)], [0.26, 0.22, 0.03], ("#3FBF7A", "#55CC88")[j % 2], 12, flat=0.3)
    bx, by = 15.4, 0.8
    s.drum((bx, by, 0), 1.25, 2.3, "#4F8FE8|0.35", 1.55, soft=0.1)
    for z in (0.5, 1.7):
        s.lathe([(1.3 + 0.13 * z, -0.12), (1.42 + 0.13 * z, 0), (1.3 + 0.13 * z, 0.12)], V(bx, by, z), UP, "#FFE9C4", 48)
    for dx, dy, turn, c in ((-0.5, 0.1, -0.35, "#FF8A3D"), (0.55, -0.2, 0.3, "#FFC53D")):
        s.sweep([V(bx + dx, by + dy, 1.8), V(bx + dx + turn * 0.4, by + dy, 2.7), V(bx + dx + turn, by + dy, 3.5)], [0.5, 0.5, 0.16], f"{c}|0.3", 18, flat=0.5)
        for side in (-1, 1):
            s.sweep([V(bx + dx + turn, by + dy, 3.45), V(bx + dx + turn + side * 0.5, by + dy, 4.1)], [0.14, 0.24], f"{c}|0.3", 14, flat=0.4)
    s.tube([(18.2, 1.6, 0), (16.4, 3.6, 5.2), (13.4, 6.2, 9.0)], 0.13, "#A8643E")
    s.tube([(13.4, 6.2, 9.0), (12.9, 7.4, 4.0), (12.8, 7.8, -1.0)], 0.035, "#FFFFFF")
    s.ball(V(12.8, 7.8, -0.95), 0.42, "#FF4F6D|0.3")
    return ("#FFF2D8", 17000, "#BFE8FF", 6000, 0.95)


def auberge(s):
    """Danse hongroise : une auberge un soir de fête, lanternes, tonneaux et piments."""
    s.backdrop("#FFC27A", "#E0704A", "#8A3440")
    s.tiles(["#D09A5C", "#C68E50", "#DAA668"], -28, 28, -14, 10, 7, 1.7, 0.3, 0.06, 0.05, 0.5)
    s.box((0, 11.6, 9), (64, 1, 24), "#FFF0CC|0.8")
    s.box((0, 10.9, 1.5), (64, 0.7, 3.0), "#8A5A38", 0.12)
    # Colombages.
    for x in (-22.5, -11.6, 1.0, 12.0, 23):
        s.box((x, 10.7, 8), (1.2, 1.1, 18), "#8A4630", 0.2)
    for z in (3.3, 13.4):
        s.box((0, 10.6, z), (64, 1.2, 0.95), "#9A5236", 0.18)
    # Frise brodée de fleurs, peinte sur le mur.
    for k, x in enumerate(np.arange(-26, 27, 2.6)):
        for a in range(6):
            s.blob((x + 0.52 * math.cos(a * 1.047), 11.0, 11.9 + 0.52 * math.sin(a * 1.047)), (0.36, 0.14, 0.36), ("#E8344E", "#FF8A2E", "#D83A8A")[k % 3])
        s.blob((x, 10.9, 11.9), (0.28, 0.16, 0.28), "#FFD23D")
        s.blob((x + 1.3, 11.0, 11.9), (0.2, 0.12, 0.5), "#2FA36B")
    # Deux fenêtres sur la nuit, et la cheminée au milieu à droite.
    for x in (-17.0, -5.2):
        s.box((x, 10.9, 7.4), (5.4, 0.5, 5.6), "#8A4630", 0.2)
        s.box((x, 10.6, 7.4), (4.5, 0.3, 4.7), "#3A4FB8|0.2|0.7", 0.1)
        s.box((x, 10.4, 7.4), (0.26, 0.2, 4.7), "#A85A3C", 0.05)
        s.box((x, 10.4, 7.4), (4.5, 0.2, 0.26), "#A85A3C", 0.05)
        s.box((x, 10.1, 4.45), (6.0, 1.3, 0.4), "#A85A3C", 0.12)
        for k in range(9):
            s.blob((x - 2.3 + 0.58 * k, 9.9, 5.0 + 0.16 * (k % 2)), (0.38, 0.38, 0.36), ("#E8344E", "#2FA36B", "#FF8AC0")[k % 3])
        for side in (-1, 1):
            s.box((x + side * 3.6, 10.6, 7.4), (1.7, 0.3, 5.2), "#2F9C7C", 0.12)
            s.blob((x + side * 3.6, 10.4, 8.2), (0.34, 0.12, 0.42), "#E8344E")
            s.blob((x + side * 3.6, 10.4, 6.4), (0.34, 0.12, 0.42), "#FFD23D")
    x = 6.5
    s.box((x, 9.8, 3.6), (7.4, 2.4, 7.2), "#F3DCB4|0.8", 0.3)
    s.box((x, 9.4, 7.3), (8.4, 3.4, 0.6), "#8A4630", 0.2)
    s.box((x, 9.9, 13), (5.2, 2.0, 11), "#F3DCB4|0.8", 0.3)
    s.plate([(-2.5, -2.6), (2.5, -2.6), (2.5, 0.2), *[(2.5 * math.cos(a), 0.2 + 1.9 * math.sin(a)) for a in np.linspace(0.2, math.pi - 0.2, 12)], (-2.5, 0.2)], V(x, 8.62, 2.9), V(0, -1, 0), UP, 0.12, "#5A2230", bevel=0.03)
    for k, (dx, h, c) in enumerate(((-1.1, 1.7, "#FF7A1E"), (0.0, 2.7, "#FF8A2E"), (1.1, 1.9, "#FF7A1E"), (-0.45, 1.5, "#FFD23D"), (0.5, 1.3, "#FFD23D"))):
        s.sweep([V(x + dx, 8.2 - 0.1 * k, 0.6), V(x + dx * 1.05, 8.2 - 0.1 * k, 0.6 + h * 0.35), V(x + dx * 0.7, 8.2 - 0.1 * k, 0.6 + h * 0.75), V(x + dx * 0.8 + 0.15, 8.2 - 0.1 * k, 0.6 + h)], [0.35, 0.62, 0.32, 0.03], f"{c}|0.4|1.7", 16)
    for dz, dy in ((0.35, 0), (0.35, -0.7)):
        s.tube([(x - 1.9, 8.1 + dy, dz), (x + 1.9, 8.0 + dy, dz + 0.1)], 0.32, "#7A3A26")
    s.bulb((x, 6.6, 2.4), 900, "#FF9A4A", 1)
    for k, px in enumerate((3.4, 4.7, 8.2, 9.5)):
        s.drum((px, 8.8, 7.6), 0.42, 0.95, ("#4F8FE8", "#E8344E", "#FFC53D", "#2FA36B")[k] + "|0.25", 0.5)
    # Tresses de piments.
    for px, pz in ((-11.6, 12.4), (12.0, 12.4), (1.0, 12.4)):
        s.tube([(px, 9.9, pz), (px, 9.9, pz - 5.2)], 0.09, "#C9A05A")
        for k in range(26):
            a, z = 2.4 * k, pz - 0.5 - 0.19 * k
            d = V(math.cos(a), -abs(math.sin(a)) * 0.8, 0)
            s.sweep([V(px, 9.8, z), V(px, 9.8, z) + d * 0.55 - UP * 0.25, V(px, 9.8, z) + d * 0.8 - UP * 1.0], [0.1, 0.24, 0.04], ("#E8263C|0.2", "#FF4A2E|0.2")[k % 2], 12)
    # Tonneaux et violon, à droite.
    def barrel(c, axis, k=1.0):
        c, axis = V(*c), unit(V(*axis))
        s.lathe([(0.001, 0.12), (1.35, 0.12), (1.4, 0), (1.55, 0.02), (1.9, 1.2), (1.98, 2.0), (1.9, 2.8), (1.55, 3.98), (1.4, 4.0), (1.35, 3.88), (0.001, 3.88)], c, axis, "#D08A4C|0.5", 40)
        for z, r_ in ((0.45, 1.69), (1.25, 1.92), (2.75, 1.92), (3.55, 1.69)):
            s.lathe([(r_, -0.2), (r_ + 0.13, -0.16), (r_ + 0.13, 0.16), (r_, 0.2)], c + axis * z, axis, "#5A4A8E|0.3", 40)
    barrel((13.0, 5.2, 0), (0, 0, 1))
    barrel((17.2, 5.8, 0), (0, 0, 1))
    barrel((15.0, 7.4, 5.7), (0, -1, 0))
    vx, vy = 14.9, 1.9
    tilt = V(0.22, -0.45, 1)
    side = unit(np.cross(tilt, V(0, -1, -0.45)))
    body = [(1.15 * math.cos(a) * (1 - 0.30 * math.exp(-((math.sin(a) - 0.12) / 0.26) ** 2)) * (1.0 if math.sin(a) < 0 else 0.86), 1.75 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 60, endpoint=False)]
    n = unit(np.cross(side, unit(tilt)))
    n = n if n[1] < 0 else -n
    o_ = V(vx, vy, 1.95)
    s.plate(body, o_, n, unit(tilt), 0.55, "#E8702E|0.18", dome=0.12, bevel=0.12)
    at = lambda u, h=0.62: o_ + unit(tilt) * u + n * h
    s.sweep([at(-0.6), at(3.6, 0.5)], [0.2, 0.13], "#33203E|0.3", 14, flat=0.5, flat_dir=n)
    s.sweep([at(3.5, 0.45), at(4.1, 0.4), at(4.3, 0.15)], [0.18, 0.22, 0.2], "#B4501E|0.3", 14)
    s.sweep([at(-0.75), at(-1.5)], [0.16, 0.26], "#33203E|0.3", 14, flat=0.4, flat_dir=n)
    # Lanternes et guirlandes.
    for k, (lx, ly, lz) in enumerate(((-19.5, 6.8, 10.4), (-12.4, 6.4, 11.8), (-1.6, 6.4, 11.6), (12.0, 6.4, 11.2), (18.6, 6.8, 9.8))):
        s.tube([(lx, ly, lz + 1.2), (lx, ly, 22)], 0.06, "#5A2F2E")
        s.drum((lx, ly, lz + 0.85), 0.75, 0.5, "#5A4A8E|0.3", 0.25, soft=0.1)
        s.lathe([(0.001, -0.95), (0.5, -0.9), (0.85, -0.3), (0.85, 0.35), (0.6, 0.9), (0.001, 0.95)], V(lx, ly, lz), UP, ("#FFC04A", "#FF9A4A", "#FFD66B")[k % 3] + "|0.3|4", 32)
        s.bulb((lx, ly - 1.6, lz), 260, "#FFCF8A", 1)
    for a, b in (((-26, 7.4, 13.6), (-6, 7.4, 13.8)), ((-6, 7.4, 13.8), (12, 7.4, 13.8)), ((12, 7.4, 13.8), (27, 7.4, 13.6))):
        a, b = V(*a), V(*b)
        at = lambda t: a + (b - a) * t - UP * 5.2 * t * (1 - t)
        s.tube([tuple(at(t)) for t in np.linspace(0, 1, 12)], 0.06, "#5A2F2E")
        for k in range(11):
            p = at((k + 0.5) / 11)
            s.plate([(-0.62, 0), (0.62, 0), (0, -1.35)], p, V(0, -1, 0), UP, 0.08, ("#E8344E", "#FFF1D6", "#2FA36B")[k % 3], bevel=0.02)
    s.spot((-13, -8, 22), (-8, 0, 0), 24000, "#FFE0B0", 30, 0.5)
    return ("#FFF0D8", 9500, "#FFB0C8", 4500, 0.75)


# ---- instruments et meubles partagés

BASS = [(0, 0), (0.15, 0.006), (0.262, 0.065), (0.305, 0.18), (0.290, 0.30), (0.222, 0.385), (0.176, 0.45), (0.168, 0.52), (0.186, 0.585), (0.222, 0.635),
        (0.235, 0.70), (0.220, 0.78), (0.168, 0.865), (0.098, 0.935), (0.05, 0.985), (0.04, 1.0)]
GUITAR = [(0, 0), (0.14, 0.004), (0.30, 0.05), (0.385, 0.17), (0.385, 0.29), (0.33, 0.41), (0.268, 0.50), (0.252, 0.57), (0.272, 0.66), (0.300, 0.76), (0.285, 0.87), (0.21, 0.955), (0.10, 0.99), (0.04, 1.0)]
CUTAWAY = [*GUITAR[:9], (0.292, 0.73), (0.272, 0.80), (0.205, 0.838), (0.128, 0.865), (0.085, 0.925), (0.066, 1.0)]


def strings(s, foot, lean, face, size, right, left, paint, trim, neck, deep, guitar):
    """Contrebasse ou guitare debout. foot : bas de la caisse ; lean : direction du manche ; face : direction de la table.
    right, left : moitiés du contour, du bas vers le haut, pour une caisse de hauteur 1 ; size : sa vraie hauteur."""
    dark, brass, ivory = "#33243A|0.35", "#D9A84E|0.3|0|1", "#F4E4C4|0.4"
    up = unit(V(*lean))
    n = unit(V(*face) - up * np.dot(V(*face), up))
    side, foot, end, dome = np.cross(up, n), V(*foot), 1 + neck, 0.05
    smooth = lambda half: [tuple(p[:2]) for p in sax3d.spline([V(x, z, 0) for x, z in half], 60)]
    line = np.array(smooth(right) + [(-x, z) for x, z in reversed(smooth(left)[1:])])
    pts = sax3d.resample(line, 72)
    mid = pts.mean(axis=0)
    reach = np.abs(pts - mid).max()
    put = lambda x, z, h: foot + (side * x + up * z + n * h) * size                                                      # h : hauteur au-dessus du fond
    on = lambda x, z, h=0.0: put(x, z, deep - dome * (math.hypot(x - mid[0], z - mid[1]) / reach) ** 2 + h)               # posé sur la table
    shape = lambda points: [(x * size, z * size) for x, z in points]
    s.plate(line * size, foot, n, up, deep * size, paint, dome=dome * size, bevel=0.02 * size)
    s.sweep([on(x, z, -0.004) for x, z in pts], 0.013 * size, trim, 12, closed=True)
    s.sweep([put(0, 0.92, deep * 0.45), put(0, 1.02, deep * 0.70), put(0, end, deep * 0.78)], np.array([0.055, 0.036, 0.03]) * size, paint, 18)
    s.plate(shape([(-0.045, 0.62), (0.045, 0.62), (0.029, end), (-0.029, end)]), put(0, 0, deep + 0.004), n, up, 0.026 * size, dark, bevel=0.007 * size)
    high = deep + (0.05 if guitar else 0.105)
    if guitar:
        oval = lambda a, b: [(a * math.cos(t), 0.70 + b * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
        s.plate(shape(oval(0.092, 0.062)), put(0, 0, deep - 0.004), n, up, 0.004 * size, dark, bevel=0.001)
        s.sweep([put(x, z, deep + 0.001) for x, z in oval(0.104, 0.074)], 0.009 * size, ivory, 10, closed=True)
        s.sweep(sax3d.spline([on(x, z, 0.006) for x, z in ((-0.19, 0.275), (-0.11, 0.305), (0, 0.31), (0.11, 0.305), (0.19, 0.275))], 24), np.interp(np.linspace(0, 1, 24), [0, 0.3, 0.5, 0.7, 1], [0.008, 0.02, 0.022, 0.02, 0.008]) * size, dark, 14)
        s.plate(shape([(-0.02, 0.0), (0.02, 0.0), (0.036, 0.11), (-0.036, 0.11)]), put(0, 0, deep - 0.012), n, up, 0.012 * size, brass, bevel=0.004)
        s.plate(shape([(-0.034, end - 0.01), (0.034, end - 0.01), (0.056, end + 0.06), (0.05, end + 0.21), (-0.05, end + 0.21), (-0.056, end + 0.06)]), put(0, 0, deep * 0.72), n, up, 0.03 * size, dark, bevel=0.008 * size)
        for q in (-1, 1):
            for k in range(3):
                s.sweep([put(q * 0.05, end + 0.055 + 0.055 * k, deep * 0.72 + 0.012), put(q * 0.085, end + 0.055 + 0.055 * k, deep * 0.72 + 0.012)], 0.006 * size, brass, 8)
                s.ball(put(q * 0.094, end + 0.055 + 0.055 * k, deep * 0.72 + 0.012), 0.016 * size, ivory)
        for k in range(9):
            z = end - (end - 0.80) * (1 - 0.86 ** (k + 1)) * 1.1
            s.sweep([put(-0.034, z, deep + 0.031), put(0.034, z, deep + 0.031)], 0.0032 * size, brass, 6)
    else:
        s.plate([(x * size, z * size) for x, z in ((-0.09, 0), (-0.055, 0), (-0.03, 0.035), (0.03, 0.035), (0.055, 0), (0.09, 0), (0.062, 0.07), (0.045, 0.10), (-0.045, 0.10), (-0.062, 0.07))], on(0, 0.35), up, n, 0.02 * size, "#EDC38C|0.5", bevel=0.004 * size)
        s.plate(shape([(-0.022, 0.05), (0.022, 0.05), (0.052, 0.25), (-0.052, 0.25)]), put(0, 0, deep + 0.03), n, up, 0.016 * size, dark, bevel=0.005 * size)
        for q in (-1, 1):
            hole = sax3d.spline([on(q * x, z, 0.0) for x, z in ((0.150, 0.335), (0.160, 0.365), (0.138, 0.415), (0.122, 0.465), (0.100, 0.515), (0.110, 0.545))], 22)
            s.sweep(hole, np.interp(np.linspace(0, 1, 22), [0, 0.5, 1], [0.007, 0.013, 0.007]) * size, dark, 10, flat=0.35, flat_dir=n)
            for tip in (hole[0], hole[-1]):
                s.ball(tip, 0.014 * size, dark)
        head = sax3d.spline([put(0, end + a, deep * b) for a, b in ((-0.03, 0.78), (0.06, 0.78), (0.13, 0.62), (0.155, 0.25), (0.115, -0.02), (0.075, 0.18), (0.10, 0.36))], 34)
        s.sweep(head, np.interp(np.linspace(0, 1, 34), [0, 0.3, 1], [0.032, 0.036, 0.017]) * size, paint, 18)
        for q in (-1, 1):
            for k in range(2):
                a, b = put(q * 0.02, end + 0.025 + 0.05 * k, deep * 0.78), put(q * 0.10, end + 0.03 + 0.05 * k, deep * 0.78)
                s.sweep([a, b], 0.009 * size, brass, 10)
                s.ball(b, 0.019 * size, brass)
        s.sweep([put(0, 0.02, deep * 0.5), put(0, -0.13, deep * 0.5)], 0.013 * size, brass, 14)
    for k in range(4):
        q = (k - 1.5) / 1.5
        start = put(q * 0.03, 0.10, deep + 0.004) if guitar else put(q * 0.036, 0.24, deep + 0.046)
        s.sweep([start, put(q * 0.036, 0.31 if guitar else 0.36, high), put(q * 0.019, end + 0.01, deep + 0.038)], 0.0042 * size, ivory, 6)


def grand(s, x, y, k=1.0, black="#2B2352|0.1", seat="#E8344E|0.6"):
    """Piano à queue, clavier à gauche, couvercle ouvert vers nous ; k : échelle."""
    gold = "#FFC53D|0.28|0|1"
    at = lambda dx, dy, z: (x + dx * k, y + dy * k, z * k)
    of = lambda *size: tuple(v * k for v in size)
    curve = [tuple(p[:2]) for p in sax3d.spline([V(3.4, 2.4, 0), V(4.7, 1.7, 0), V(4.6, 0.3, 0), V(3.0, -0.5, 0), V(1.2, -1.2, 0), V(-0.4, -2.3, 0), V(-2.0, -2.6, 0)], 40)]
    shape = [(-4.4, -2.6), (-4.4, 2.4), *curve]
    big = lambda f=1.0, g=1.0: [(a * f * k, b * g * k) for a, b in shape]
    s.plate(big(), V(x, y, 3.0 * k), UP, V(0, 1, 0), 1.35 * k, black, bevel=0.12 * k)
    s.plate(big(0.94, 0.92), V(x, y, 4.32 * k), UP, V(0, 1, 0), 0.08 * k, gold, bevel=0.02 * k)
    c_, s_ = math.cos(rad(38)), math.sin(rad(38))
    up = V(0, c_, -s_)
    s.plate(big(), V(x, y + 2.4 * k, 4.38 * k) - up * 2.4 * k, V(0, s_, c_), up, 0.24 * k, black, bevel=0.08 * k)
    s.tube([at(1.6, -0.4, 4.3), at(1.4, -0.7, 6.3)], 0.1 * k, gold)
    s.box(at(-5.0, -0.1, 3.45), of(1.7, 4.6, 0.7), black, 0.15 * k)
    s.box(at(-5.1, -0.1, 3.86), of(1.2, 4.2, 0.16), "#FFF9EE|0.2", 0.04 * k)
    for j in range(12):
        if j % 7 not in (2, 6):
            s.box(at(-4.85, -2.0 + j * 0.35, 3.98), of(0.7, 0.18, 0.16), "#231A33|0.2", 0.03 * k)
    for dx, dy in ((-3.7, -1.9), (-3.7, 1.7), (3.4, 1.2)):
        s.drum(at(dx, dy, 0.3), 0.24 * k, 2.8 * k, black, 0.4 * k)
        s.ball(V(*at(dx, dy, 0.26)), 0.26 * k, gold)
    s.box(at(-7.6, -0.4, 1.9), of(1.7, 3.0, 0.6), seat, 0.25 * k)
    for dy in (-1.1, 1.1):
        s.drum(at(-7.6, -0.4 + dy, 0), 0.16 * k, 1.7 * k, black)


def chair(s, x, y, wood, seat, turn=0.0):
    """Chaise de bistrot en bois courbé ; turn : angle, 0 quand elle nous fait face."""
    c, q = math.cos(rad(turn)), math.sin(rad(turn))
    p = lambda a, b, z: (x + a * c - b * q, y + a * q + b * c, z)
    s.drum(p(0, 0, 2.5), 1.32, 0.22, wood, soft=0.1)
    s.drum(p(0, 0, 2.68), 1.12, 0.14, seat, soft=0.06)
    for a, b in ((-0.85, -0.8), (0.85, -0.8), (-0.8, 0.85), (0.8, 0.85)):
        s.tube([p(a * 0.95, b * 0.95, 2.6), p(a, b, 1.3), p(a * 1.2, b * 1.25, 0)], 0.13, wood)
    s.lathe([(0.98, -0.07), (1.1, -0.05), (1.1, 0.05), (0.98, 0.07)], V(*p(0, 0, 1.2)), UP, wood, 40)
    s.tube([p(-1.05, 0.95, 2.6), p(-1.15, 1.15, 4.3), p(-0.78, 1.3, 5.6), p(0, 1.36, 6.0), p(0.78, 1.3, 5.6), p(1.15, 1.15, 4.3), p(1.05, 0.95, 2.6)], 0.15, wood)
    s.tube([p(-0.6, 1.05, 2.6), p(-0.62, 1.15, 3.9), p(-0.36, 1.22, 4.8), p(0, 1.25, 5.0), p(0.36, 1.22, 4.8), p(0.62, 1.15, 3.9), p(0.6, 1.05, 2.6)], 0.1, wood)


# ---- trois lieux de jazz, sobres. À l'écran, la liste des morceaux puis les touches cachent la droite, et le papier le milieu :
# l'objet principal est donc à gauche du centre (x de -5 à 2), posé assez près pour que sa base dépasse sous la partition.

def cave(s):
    """Jazz : une cave voûtée, brique douce, petite scène, contrebasse et une seule lampe."""
    s.backdrop("#544038", "#443430", "#342A2C")
    s.tiles(["#8A7672", "#84706C", "#907C77"], -28, 28, -14, 11, 4.6, 3.1, 0.65, 0.1, 0.12, 0.5)
    niches, ring, spring = (-19.7, -4.6, 10.5), (5.2, 6.4), 4.2
    w, h = 2.4, 1.0

    def half(z, q):
        return q if z < spring else math.sqrt(max(0.0, q * q - (z - spring) ** 2))
    for j in range(18):
        z = (j + 0.5) * h
        for x0 in np.arange(-26 - (w / 2 if j % 2 else 0), 26, w):
            pieces = [(x0, x0 + w)]
            for c in niches:
                d = half(z, 5.8)
                if d > 0:
                    pieces = [piece for a, b in pieces for piece in ((a, min(b, c - d)), (max(a, c + d), b)) if piece[1] - piece[0] > 0.12]
            for a, b in pieces:
                s.box(((a + b) / 2, 12.0, z), (b - a, 1.4, h), "#826A5C|0.9", 0.02)
                s.box(((a + b) / 2, 11.9, z), (b - a - 0.13, 1.5, h - 0.13), ("#9A7664", "#94705F", "#A07C69", "#8F6B5B")[s.rng.integers(4)] + "|0.85", 0.1)
            for c in niches:
                d = half(z, 5.9)
                a, b = max(x0, c - d), min(x0 + w, c + d)
                if b - a > 0.12:
                    s.box(((a + b) / 2, 14.0, z), (b - a - 0.1, 0.6, h - 0.1), ("#7C6052", "#775B4E", "#816556")[s.rng.integers(3)] + "|0.9", 0.08)
    s.box((0, 14.8, 8), (70, 0.6, 20), "#6E584B|0.9")
    for c in niches:
        angles = np.linspace(0, math.pi, 20)
        for k, (a0, a1) in enumerate(zip(angles, angles[1:])):
            a0, a1 = a0 + 0.008, a1 - 0.008
            s.plate([(q * math.cos(a), q * math.sin(a)) for q, a in ((ring[0], a0), (ring[1], a0), (ring[1], a1), (ring[0], a1))], V(c, 12.0, spring), V(0, -1, 0), UP, 1.0, ("#AE8B77", "#A68370")[k % 2] + "|0.85", bevel=0.08)
        for q in (-1, 1):
            for k in range(4):
                s.box((c + q * 5.8, 11.5, 0.52 + 1.05 * k), (1.2, 1.0, 1.0), ("#A68370", "#AE8B77")[k % 2] + "|0.85", 0.1)
    # Nervures de la voûte, qui viennent vers nous.
    for x in (-12.15, 2.95):
        s.sweep(sax3d.spline([V(x, 11.0, 0), V(x, 11.0, 6), V(x, 10.6, 10), V(x, 8.4, 13.6), V(x, 3.5, 16.4), V(x, -4, 17.6)], 40), 0.85, "#A17E6B|0.85", 20)
    # Petite scène et son tapis.
    cx, cy, wide, deep = -3.4, 2.4, 14.4, 8.4
    s.plate(sax3d.rounded(wide, deep, 1.3), V(cx, cy, 0), UP, V(0, 1, 0), 0.75, "#6E5044|0.6", bevel=0.12)
    for k, dy in enumerate(np.arange(-deep / 2 + 0.6, deep / 2 - 0.3, 1.05)):
        out = max(0.0, abs(dy) + 0.42 - (deep / 2 - 1.3))          # suit l'arrondi des coins
        reach = wide / 2 - 1.42 + math.sqrt(max(0.0, 1.3 ** 2 - out ** 2))
        s.box((cx, cy + dy, 0.8), (2 * reach, 1.0, 0.16), ("#AC8468", "#A67E62", "#B28A6E")[k % 3] + "|0.55", 0.05)
    oval = lambda a, b: [(a * math.cos(t), b * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 60, endpoint=False)]
    s.plate(oval(5.0, 2.7), V(cx + 0.4, cy - 0.9, 0.88), UP, V(0, 1, 0), 0.08, "#86404E|0.95", bevel=0.03)
    s.sweep([V(cx + 0.4 + a, cy - 0.9 + b, 0.97) for a, b in oval(4.5, 2.3)], 0.09, "#CFA06A|0.8", 10, closed=True)
    # Contrebasse, appuyée sur un haut tabouret.
    lean = unit(V(0.10, 0.20, 1))
    size, tip = 5.0, V(-3.55, 0.6, 0.98)
    strings(s, tip + lean * 0.13 * size - V(0, -0.35, 0), lean, (-0.16, -1, 0.15), size, BASS, BASS, "#C9743A|0.25", "#8A4526|0.4", 0.60, 0.19, False)
    bx, by = -2.2, 3.2
    s.drum((bx, by, 4.2), 1.05, 0.35, "#86404E|0.8", soft=0.15)
    for a in (45, 135, 225, 315):
        s.tube([(bx + 0.55 * math.cos(rad(a)), by + 0.55 * math.sin(rad(a)), 4.2), (bx + 1.0 * math.cos(rad(a)), by + 1.0 * math.sin(rad(a)), 1.0)], 0.13, "#5E3A34")
    # La lampe : un globe opalin pendu à la voûte.
    lx, ly, lz = -7.0, 3.2, 9.7
    s.tube([(lx, ly, lz + 1.0), (lx, ly, 22)], 0.06, "#3A2E30")
    s.drum((lx, ly, lz + 0.85), 0.5, 0.5, "#C9A468|0.35|0|1", 0.3, soft=0.08)
    s.ball(V(lx, ly, lz), 1.1, "#FFD9A0|0.5|1.5")
    s.spot((lx, ly, lz - 0.3), (lx + 2.4, ly - 1.0, 0), 7000, "#FFD3A0", 100, 0.9)
    s.bulb((lx, ly - 1.4, lz - 0.6), 330, "#FFD3A0", 1.0)
    # Le reste, discret : un ampli à gauche, une table à droite.
    s.speaker(-17.4, 6.4, 4.4, 4.8, "#7A6052|0.7", "#4A3C3E|0.6")
    s.table(11.4, 3.4, "#86404E|0.8", "#FFC98A")
    for x, y in ((8.8, 3.0), (14.0, 4.4)):
        s.drum((x, y, 1.9), 0.95, 0.35, "#A67356", soft=0.12)
        for a in (30, 150, 270):
            s.tube([(x + 0.4 * math.cos(rad(a)), y + 0.4 * math.sin(rad(a)), 1.9), (x + 0.85 * math.cos(rad(a)), y + 0.85 * math.sin(rad(a)), 0)], 0.12, "#5E3A34")
    return ("#FFECD8", 4400, "#C0B4F0", 2600, 0.55)


def terrasse(s):
    """Jazz manouche : une guinguette au bord de l'eau, le soir, une guitare contre une chaise."""
    s.backdrop("#F0B79E", "#9A8FC2", "#46548E")
    s.materials["eau"] = sax3d.material("eau", tuple(srgb("#5C78A2")), 0, 0.16, 0.4, bump=0.03)
    s.add([(-140, 10, -1.7), (140, 10, -1.7), (140, 60, -1.7), (-140, 60, -1.7)], [(0, 1, 2, 3)], "eau", smooth=False)
    for k, (x, wide, h) in enumerate(((-38, 16, 9), (-19, 15, 6), (0, 16, 7.5), (20, 16, 6), (39, 15, 9))):
        s.blob((x, 55, -5), (wide, 4, h + 4), ("#7682B0", "#7F8AB6")[k % 2] + "|0.9")
    for k, x in enumerate(np.arange(-42, 44, 3.9)):
        s.blob((x, 48 + k % 3, 0.6), (2.7, 2.2, 3.0 + 1.1 * math.sin(k * 1.7)), ("#5E7396", "#667B9C", "#596D91")[k % 3] + "|0.9")
    wood, beam = "#7C6478|0.7", "#6E586C|0.7"
    s.tiles(["#A98578", "#A27E72", "#B08C7F"], -28, 28, -14, 10, 7, 1.7, 0.55, 0.06, 0.05, 0.5)
    s.box((0, 10.2, -1.0), (64, 0.5, 1.9), beam)
    for x in np.arange(-27.5, 28, 5.0):
        s.drum((x, 9.6, 0), 0.26, 2.8, wood, soft=0.08)
        s.ball(V(x, 9.6, 2.95), 0.36, wood)
    for z in (1.2, 2.45):
        s.tube([(-30, 9.6, z), (30, 9.6, z)], 0.14, wood)
    # Tonnelle et feuillage.
    for x in (-13.6, 14.6):
        s.box((x, 8.2, 6.3), (0.95, 0.95, 12.6), beam, 0.15)
    s.box((0, 8.2, 12.9), (64, 1.0, 0.9), beam, 0.15)
    for x in np.arange(-27, 28, 3.6):
        s.box((x, 5.0, 13.6), (0.45, 8.0, 0.5), beam, 0.1)
    greens = ("#6A9080", "#5F8576", "#769C8A", "#587C70")
    for k in range(230):
        x = s.rng.uniform(-27, 27)
        o = s.blob((x, 7.6 + s.rng.uniform(-0.9, 0.7), 13.2 + s.rng.uniform(-0.9, 1.5) - 0.9 * max(0.0, math.sin(x * 0.9)) ** 3), (0.8, 0.55, 0.42), greens[k % 4] + "|0.8")
        o.rotation_euler = (s.rng.uniform(-0.7, 0.7), s.rng.uniform(-0.7, 0.7), s.rng.uniform(0, 3))
    # Guirlandes d'ampoules, toutes de la même couleur chaude.
    for a, b, sag, count in (((-28, 7.0, 12.2), (-13.6, 7.4, 12.0), 1.9, 11), ((-13.6, 7.4, 12.0), (0.6, 7.0, 12.2), 2.5, 12), ((0.6, 7.0, 12.2), (14.6, 7.4, 12.0), 2.5, 12), ((14.6, 7.4, 12.0), (28, 7.0, 12.2), 1.9, 11)):
        s.garland(a, b, sag, count, ("#FFC874",), 2.6, 0.27, "#54465E")
    for x in (-17, -7, 3, 13):
        s.bulb((x, 5.0, 9.4), 330, "#FFC98E", 1.5)
    # La guitare, posée contre une chaise de bistrot.
    chair(s, -2.75, 3.3, "#7A4A3C|0.45", "#D8B684|0.8", -14)
    strings(s, (-3.75, 0.95, 0.06), (0.10, 0.36, 1), (-0.14, -1, 0.3), 3.6, CUTAWAY, GUITAR, "#E0A052|0.22", "#6E3B26|0.4", 0.78, 0.15, True)
    # Une petite table et son photophore.
    for x, y in ((2.0, 3.4), (13.2, 4.6)):
        s.drum((x, y, 0), 1.0, 0.18, "#5E4C60", soft=0.07)
        s.drum((x, y, 0), 0.18, 3.0, "#5E4C60")
        s.drum((x, y, 3.0), 1.7, 0.24, "#E8D8C4|0.6", soft=0.1)
        s.drum((x, y, 3.24), 0.5, 0.14, "#D9A84E|0.3|0|1", soft=0.05)
        s.lathe([(0.42, 0), (0.62, 0.4), (0.62, 0.9), (0.44, 1.25), (0.38, 1.25), (0.55, 0.88), (0.55, 0.42), (0.36, 0.05)], V(x, y, 3.38), UP, "#FFC27A|0.3|0.55", 32)
        s.bulb((x, y - 0.4, 4.9), 110, "#FFC98E", 0.5)
    chair(s, 16.4, 5.6, "#7A4A3C|0.45", "#D8B684|0.8", 30)
    # À gauche, un laurier en pot.
    x, y = -17.4, 5.6
    s.drum((x, y, 0), 1.25, 2.2, "#8C7A96|0.6", 1.6)
    s.drum((x, y, 2.0), 0.24, 2.4, "#7A5A50")
    for k in range(60):
        d = unit(s.rng.normal(0, 1, 3))
        o = s.blob(tuple(V(x, y, 5.6) + d * 1.75), (0.75, 0.6, 0.45), greens[k % 4] + "|0.8")
        o.rotation_euler = tuple(s.rng.uniform(-1, 1, 3))
    s.ball(V(x, y, 5.6), 1.8, "#587C70|0.8")
    return ("#FFE0C8", 4600, "#9FB0FF", 4600, 0.62)


def salon(s):
    """Jazz : le bar feutré d'un grand hôtel, un piano à queue, la ville la nuit derrière la vitre."""
    s.backdrop("#7780BC", "#4A5798", "#2B3670")
    for k in range(26):
        y, h = 34 + 4 * (k % 3), 4.6 + 2.6 * math.sin(k * 2.1) + 1.6 * math.sin(k * 0.7)
        far = (y + 34) / 72                                        # place et largeur suivent la distance : ni fente entre deux tours, ni fenêtre coupée
        x = (-37 + 3.0 * k) * far
        s.box((x, y, h - 14), (3.3 * far, 1.6, 28), ("#4A5796", "#525F9E", "#44508C")[k % 3] + "|0.9", 0.15)
        for i in range(3):
            for j in range(6):
                a, z = x + (0.8 * i - 0.8) * far, h - 1.1 - 1.35 * j
                lamp = -16.2 < a / far < -8.6 and 0.6 < z < 6.6     # rien au ras de l'abat-jour, qui en paraîtrait bosselé
                if s.rng.random() < 0.34 and not lamp:
                    s.box((a, y - 0.85, z), (0.4, 0.1, 0.62), "#FFDDAA|0.5|0.75", 0.04)
    wall, panel, brass = "#3F6070|0.8", "#476A7A|0.8", "#C9A468|0.4|0|1"
    x0, x1, z0, z1 = -11.4, 8.6, 2.4, 13.4
    s.wall((-32, -0.2), (x0, 20), 11, wall)
    s.wall((x1, -0.2), (32, 20), 11, wall)
    s.wall((x0, z1), (x1, 20), 11, wall)
    s.wall((x0, -0.2), (x1, z0), 11, wall)
    for x, wide in ((-19.6, 5.4), (-26.4, 5.4), (24.6, 5.4)):
        s.box((x, 10.95, 8.2), (wide, 0.2, 10.4), brass, 0.05)
        s.box((x, 10.85, 8.2), (wide - 0.26, 0.24, 10.14), panel, 0.08)
    s.box((0, 10.8, 1.1), (64, 0.5, 2.2), "#35525F|0.8", 0.1)
    s.box((0, 10.6, 2.3), (64, 0.9, 0.22), brass, 0.06)
    # Cadre de la grande fenêtre.
    for x in np.linspace(x0, x1, 5):
        s.box((x, 10.9, (z0 + z1) / 2), (0.5 if x in (x0, x1) else 0.26, 0.6, z1 - z0), "#5C5668|0.5", 0.08)
    for z, t in ((z0, 0.5), (9.9, 0.26), (z1, 0.5)):
        s.box(((x0 + x1) / 2, 10.9, z), (x1 - x0, 0.6, t), "#5C5668|0.5", 0.08)
    for side, edge in ((-1, x0), (1, x1)):
        for k in range(5):
            s.drum((edge + side * (0.2 + 0.95 * k), 10.0 - 0.25 * (k % 2), 0.1), 0.66, 16.4, ("#72506C", "#6A4964")[k % 2] + "|0.9", soft=0.1, segments=28)
    s.box(((x0 + x1) / 2, 9.7, 14.7), (x1 - x0 + 10.6, 1.6, 1.7), "#644460|0.9", 0.35)
    # Parquet sombre et grand tapis.
    s.tiles(["#7A6068", "#745A63", "#80666E"], -28, 28, -14, 11, 5.4, 1.5, 0.42, 0.05, 0.05, 0.5)
    cx, cy = -0.9, -2.0
    s.plate(sax3d.rounded(17.6, 8.6, 2.2), V(cx, cy, 0.0), UP, V(0, 1, 0), 0.08, "#56628E|0.95", bevel=0.03)
    for inset, t in ((0.7, 0.09), (1.2, 0.05)):
        s.sweep([V(cx + a, cy + b, 0.09) for a, b in sax3d.rounded(17.6 - 2 * inset, 8.6 - 2 * inset, 2.2 - inset * 0.7, 12)], t, "#C9A880|0.8", 8, closed=True)
    grand(s, cx, -2.1, 0.84, "#362C50|0.16", "#72506C|0.8")
    # Lampadaire, entre le canard et la fenêtre.
    lx, ly = -6.7, 4.4
    s.drum((lx, ly, 0), 1.0, 0.24, brass, soft=0.1)
    s.drum((lx, ly, 0.2), 0.12, 7.4, brass, soft=0.05)
    s.lathe([(1.55, 0), (1.6, 0.05), (0.95, 1.9), (0.9, 1.9), (1.5, 0.08)], V(lx, ly, 7.0), UP, "#FFDDAE|0.6|1.5", 48)
    s.bulb((lx, ly - 0.2, 6.6), 420, "#FFCF98", 1.2)
    s.bulb((lx, ly, 9.6), 260, "#FFCF98", 1.0)
    # Fauteuil à gauche, bar à droite.
    x, y, velvet = -17.4, 4.6, "#4F7F86|0.9"
    s.box((x, y, 1.45), (4.4, 3.8, 1.3), velvet, 0.4)
    s.box((x, y - 0.2, 2.3), (3.0, 3.2, 0.7), "#5A8C92|0.9", 0.32)
    s.box((x, y + 1.6, 3.2), (4.6, 1.2, 4.4), velvet, 0.5)
    for q in (-1, 1):
        s.box((x + q * 2.0, y - 0.1, 2.2), (1.0, 3.8, 2.6), velvet, 0.45)
        s.drum((x + q * 1.7, y - 1.5, 0), 0.16, 0.9, brass)
    s.box((17.2, 7.4, 2.3), (12.4, 2.4, 4.6), "#6A4E58|0.6", 0.2)
    s.box((17.2, 7.2, 4.75), (13.0, 3.0, 0.32), "#9A7466|0.3", 0.12)
    s.tube([(11.0, 5.7, 1.0), (23.4, 5.7, 1.0)], 0.12, brass)
    for z in (7.0, 9.6):
        s.box((17.6, 10.3, z), (8.6, 0.9, 0.22), brass, 0.06)
        for k in range(9):
            s.drum((13.9 + 0.92 * k, 10.2, z + 0.1), 0.3, 1.1, ("#7FA8A0", "#B98A78", "#8C86B4", "#C2A878")[(k * 3 + int(z)) % 4] + "|0.25", soft=0.08, segments=24)
            s.drum((13.9 + 0.92 * k, 10.2, z + 1.1), 0.11, 0.55, "#D8CDBE", soft=0.04, segments=16)
    for x in (12.4, 15.8):
        s.drum((x, 4.4, 0), 0.7, 0.16, brass, soft=0.06)
        s.drum((x, 4.4, 0), 0.13, 3.0, brass)
        s.drum((x, 4.4, 3.0), 1.0, 0.5, "#72506C|0.9", soft=0.2)
    return ("#FFE6D0", 4300, "#A8B4FF", 4600, 0.6)


#: Lieu, et part de calme donnée à la moitié haute (flou et couleur d'ensemble).
PLACES = {"toit": (toit, 0.25), "rue": (rue, 0.35), "disco": (disco, 0.35), "parade": (parade, 0.35), "club": (club, 0.3), "saloon": (saloon, 0.35),
          "village": (village, 0.3), "lac": (lac, 0.25), "place": (place, 0.35), "grotte": (grotte, 0.3), "cabaret": (cabaret, 0.35),
          "concert": (concert, 0.35), "minuit": (minuit, 0.3), "chapelle": (chapelle, 0.35), "fleuve": (fleuve, 0.3), "auberge": (auberge, 0.35),
          "cave": (cave, 0.18), "terrasse": (terrasse, 0.18), "salon": (salon, 0.18)}


# --------------------------------------------------------------------- prise de vue

def shoot(name, path, width, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build, _ = PLACES[name]
    face, power, back, rim, ambient = build(Set())
    scene = bpy.context.scene
    r = scene.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y = width, width * 9 // 16
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGB"
    c = scene.cycles
    c.device, c.samples, c.use_denoising, c.max_bounces, c.sample_clamp_indirect = "CPU", samples, True, 5, 3
    c.caustics_reflective = c.caustics_refractive = False
    scene.view_settings.view_transform, scene.view_settings.look = "Khronos PBR Neutral", "None"
    cam = bpy.data.cameras.new("cam")
    cam.angle, cam.clip_end = rad(50), 500
    o = bpy.data.objects.new("cam", cam)
    o.location = (0, -34, 13)
    o.rotation_euler = (Vector((0, 0, 6.2)) - o.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)
    scene.camera = o
    heros3d.light("face", V(-20, -26, 26), V(0, 2, 2), 14, power, face)
    heros3d.light("fond", V(22, -6, 24), V(4, 6, 3), 12, rim, back)
    heros3d.sky("#DDE6FF", "#FFE2F0", "#B48AD8", ambient)
    sax3d.render(path)


def rain(image):
    """Pluie fine, en traits clairs penchés."""
    w, h = image.size
    layer = Image.new("RGBA", image.size)
    draw, rng = ImageDraw.Draw(layer), np.random.default_rng(11)
    for _ in range(230):
        x, y, l = rng.uniform(0, w * 1.05), rng.uniform(-0.05, 0.98) * h, rng.uniform(0.025, 0.06) * h
        draw.line((x, y, x - l * 0.16, y + l), fill=(255, 255, 255, int(rng.uniform(45, 120))), width=max(1, round(w / 960)))
    for _ in range(26):
        x, y, l = rng.uniform(0, w), rng.uniform(0.74, 0.98) * h, rng.uniform(0.008, 0.02) * w
        draw.ellipse((x - l, y - l * 0.26, x + l, y + l * 0.26), outline=(255, 255, 255, 110), width=max(1, round(w / 960)))
    image = image.convert("RGBA")
    image.alpha_composite(layer)
    return image.convert("RGB")


def calm(image, share):
    """Moitié haute plus douce : un peu floue, et ramenée vers sa couleur d'ensemble."""
    a = np.asarray(image).astype(float)
    h, w = a.shape[:2]
    soft = np.asarray(image.filter(ImageFilter.GaussianBlur(w / 700))).astype(float)
    wash = np.asarray(image.filter(ImageFilter.GaussianBlur(w / 14))).astype(float)
    y = np.linspace(0, 1, h)[:, None, None]
    k = 1 - np.clip((y - 0.42) / 0.26, 0, 1)
    k = k * k * (3 - 2 * k)
    return Image.fromarray(np.clip(a * (1 - k) + (soft * (1 - share) + wash * share) * k, 0, 255).astype(np.uint8))


def finish(name, raw):
    image = calm(Image.open(raw).convert("RGB"), PLACES[name][1])
    return rain(image) if name == "rue" else image


def main():
    if sys.argv[1] == "apercu":
        folder, names, width, samples = sys.argv[2:6]
        for each in names.split(","):
            out = Path(folder) / f"{each}.png"
            shoot(each, out, int(width), int(samples))
            finish(each, out).save(out)
    else:
        folder = sax3d.ROOT / "public" / "decors"
        folder.mkdir(parents=True, exist_ok=True)
        for each in (sys.argv[2].split(",") if len(sys.argv) > 2 else PLACES):
            raw = folder / f"{each}.png"
            shoot(each, raw, 1920, 48)
            image = finish(each, raw)
            raw.unlink()
            for quality in range(90, 40, -4):
                image.save(folder / f"{each}.webp", quality=quality, method=6)
                if (folder / f"{each}.webp").stat().st_size <= 200_000:
                    break
            print(each, quality, (folder / f"{each}.webp").stat().st_size, flush=True)


if __name__ == "__main__":
    main()
