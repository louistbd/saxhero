#!/usr/bin/env python3
"""Le héros du jeu en 3D : un canard colvert qui joue du saxophone, et ses canetons.

    pip install bpy==5.3.1 pillow scipy scikit-image        (Python 3.13)
    python3 tools/heros-3d.py apercu sortie.png pose taille échantillons
    python3 tools/heros-3d.py fixe                     public/heros/fixe.webp

Personnage et modèle entièrement originaux. Les formes molles (corps, tête, ailes) sont des volumes fondus
les uns dans les autres, recalculés à chaque pose ; le chapeau, les lunettes et le sax sont des pièces tournées.
Repère : x devant le canard, y à sa gauche, z en haut, pieds à z = 0, environ 92 unités de haut.
"""
import importlib.util
import math
import sys
from dataclasses import dataclass, replace
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFilter
from skimage.measure import marching_cubes

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("sax3d", HERE / "sax-3d.py")
sax3d = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sax3d)
V, UP, unit, rad = sax3d.V, sax3d.UP, sax3d.unit, sax3d.rad


def srgb(code):
    """« #RRGGBB » → couleur linéaire."""
    c = np.array([int(code[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


VERT, SARCELLE = srgb("#0BAA45"), srgb("#0C86A0")
CREME, CHATAIN, AILE = srgb("#FFF1DA"), srgb("#C9602A"), srgb("#8E9CCB")
BLANC, BLEU, NOIR = srgb("#FFFFFF"), srgb("#2C62FF"), srgb("#23202B")
JAUNE, ORANGE = srgb("#FFD21C"), srgb("#FF7A12")


# --------------------------------------------------------------------- volumes fondus (distances signées)

def ellipsoid(p, c, r):
    q, r = p - np.asarray(c, float), np.asarray(r, float)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def cone(p, a, b, ra, rb):
    """Bâton arrondi, d'un rayon à l'autre."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)


def melt(k, first, *others):
    """Réunion fondue : k = largeur du raccord."""
    d = first
    for e in others:
        h = np.maximum(k - np.abs(d - e), 0) / k
        d = np.minimum(d, e) - h * h * k / 4
    return d


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return (t * t * (3 - 2 * t))[..., None]


def blend(a, b, t):
    return a * (1 - t) + b * t


# --------------------------------------------------------------------- pose

@dataclass(frozen=True)
class Pose:
    """Tout ce qui bouge. Angles en degrés, longueurs en unités."""
    squash: float = 0.0        # > 0 : tassé sur ses pattes ; < 0 : étiré
    lean: float = 0.0          # buste vers l'avant
    sway: float = 0.0          # buste vers sa gauche
    turn: float = 0.0          # buste tourné
    hop: float = 0.0           # hauteur du saut
    nod: float = 0.0           # tête vers le bas
    tilt: float = 0.0          # tête penchée vers sa gauche
    look: float = 0.0          # tête tournée
    cheeks: float = 0.0        # joues gonflées, de 0 à 1
    gape: float = 0.0          # bec ouvert, de 0 à 1
    shades: float = 0.0        # lunettes envolées, de 0 à 1
    hat: float = 0.0           # chapeau soulevé
    pitch: float = 10.0        # bas du sax vers le canard
    roll: float = 0.0
    lift: tuple = None         # sax loin du bec : place du bec du sax
    tap: float = 0.0           # patte avant levée, en degrés
    tail: float = 0.0          # queue relevée
    fingers: int = 0           # doigts qui bougent


def turned(x=0.0, y=0.0, z=0.0):
    return Matrix.Rotation(rad(z), 4, "Z") @ Matrix.Rotation(rad(y), 4, "Y") @ Matrix.Rotation(rad(x), 4, "X")


def about(point, m):
    return Matrix.Translation(Vector(point)) @ m @ Matrix.Translation(-Vector(point))


def put(m, p):
    return np.array(m @ Vector(p))


# --------------------------------------------------------------------- matières

def paint(name, roughness=0.4, coat=0.25, sheen=0.0, shimmer=None):
    """Plastique peint : la couleur vient des sommets."""
    m = sax3d.material(name, (1, 1, 1), 0, roughness, coat)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Coat Roughness"].default_value = 0.18
    b.inputs["Subsurface Weight"].default_value = 0.12
    b.inputs["Subsurface Radius"].default_value = (2.5, 1.2, 0.7)
    b.inputs["Sheen Weight"].default_value = sheen
    a = nodes.new("ShaderNodeAttribute")
    a.attribute_name = "teinte"
    out = a.outputs["Color"]
    if shimmer is not None:
        # Reflet du colvert : le vert tourne au bleu sur les bords.
        facing = nodes.new("ShaderNodeLayerWeight")
        facing.inputs["Blend"].default_value = 0.22
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        links.new(facing.outputs["Facing"], mix.inputs[0])
        links.new(out, mix.inputs[6])
        mix.inputs[7].default_value = (*shimmer, 1)
        out = mix.outputs[2]
    links.new(out, b.inputs["Base Color"])
    return m


def make_materials():
    plain = sax3d.material
    return {
        "plume": paint("plume", 0.5, 0.15, 0.3),
        "tete": paint("tete", 0.26, 0.6, shimmer=SARCELLE),
        "bec": paint("bec", 0.3, 0.5),
        "laiton": plain("laiton", tuple(srgb("#FFD05A")), 1, 0.2, 0.5),
        "cle": plain("cle", tuple(srgb("#FFDD6B")), 1, 0.16, 0.5),
        "interieur": plain("interieur", tuple(srgb("#FFA51F")), 1, 0.34),
        "nacre": plain("nacre", tuple(srgb("#FFFFFF")), 0, 0.18, 0.8),
        "cuir": plain("cuir", tuple(srgb("#7A3A1C")), 0, 0.6),
        "ebonite": plain("ebonite", tuple(srgb("#1C1A24")), 0, 0.2, 0.8),
        "verre": plain("verre", tuple(srgb("#12101C")), 0, 0.06, 1.0),
        "monture": plain("monture", tuple(srgb("#17141F")), 0, 0.25, 0.8),
        "feutre": plain("feutre", tuple(srgb("#FF3D7F")), 0, 0.5, 0.1),
        "ruban": plain("ruban", tuple(srgb("#4A22B8")), 0, 0.35, 0.3),
        "oeil": plain("oeil", tuple(srgb("#FFFFFF")), 0, 0.15, 1.0),
        "pupille": plain("pupille", tuple(srgb("#17141F")), 0, 0.1, 1.0),
    }


# --------------------------------------------------------------------- personnage

BEAK = V(37.0, 0, 57.8)       # là où se pose le bec du sax
NECK = V(4, 0, 46)            # articulation du cou
SAX_TIP = V(-16.0, 0, 1.2)    # bout du bec, dans le repère du sax (origine : haut du corps)


class Hero(sax3d.Builder):
    cup, chimney, pearl = sax3d.Sax.cup, sax3d.Sax.chimney, sax3d.Sax.pearl

    def __init__(self, materials, fine=0.6):
        super().__init__(materials)
        self.fine = fine

    def melted(self, distance, low, high, color, mat, fine=None):
        """Volume fondu → maillage peint : `color` est une couleur ou une fonction des points."""
        h = fine or self.fine
        axes = [np.arange(a, b + h, h, dtype=np.float32) for a, b in zip(low, high)]
        grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
        points, faces, _, _ = marching_cubes(distance(grid), 0, spacing=(h, h, h))
        points = points + np.asarray(low, float)
        o = self.add(points, [], mat)
        mesh = o.data
        mesh.clear_geometry()
        mesh.from_pydata(points.tolist(), [], faces[:, ::-1].tolist())
        mesh.shade_smooth()
        tint = color(points) if callable(color) else np.broadcast_to(color, points.shape)
        layer = mesh.color_attributes.new("teinte", "FLOAT_COLOR", "POINT")
        layer.data.foreach_set("color", np.concatenate([tint, np.ones((len(points), 1))], 1).astype(np.float32).ravel())
        return o

    def part(self, name, build, matrix):
        """Construit une partie dans son repère, puis la place."""
        self.group = name
        start = len(self.groups.get(name, []))
        build()
        for o in self.groups[name][start:]:
            o.matrix_world = matrix
        self.group = None

    # ---- corps
    def body(self, tail):
        def distance(p):
            up = V(-math.cos(rad(38 + tail)), 0, math.sin(rad(38 + tail)))
            root = V(-15, 0, 24)
            return melt(9, ellipsoid(p, (0, 0, 27), (21.5, 21, 21)), ellipsoid(p, (6, 0, 36), (15.5, 16.5, 15)),
                        cone(p, root, root + up * 17, 9.5, 2.6))

        def color(p):
            x, z = p[:, 0], p[:, 2]
            c = blend(np.broadcast_to(CREME, p.shape), CHATAIN, smooth(-0.6, 0.6, z - 33 + 0.55 * (x - 14) + 0.012 * p[:, 1] ** 2))
            return blend(c, NOIR, smooth(-0.6, 0.6, -x - 17.5 + 0.25 * (z - 27)))
        self.melted(distance, (-36, -24, 3), (26, 24, 54), color, "plume")
        # Accroche-cœurs de la queue.
        a = rad(38 + tail)
        tip = V(-15, 0, 24) + V(-math.cos(a), 0, math.sin(a)) * 14
        for y, size in ((0.0, 1.45),):
            turns = np.linspace(0, 1, 26)
            line = [tip + V(-2 - 5.5 * size * math.sin(4.6 * t), y * (1 + t), 1 + 8 * size * (1 - math.cos(4.6 * t)) * 0.62) for t in turns]
            self.painted_sweep(line, np.interp(turns, [0, 0.75, 1], [2.8, 2.2, 0.9]), NOIR, "plume")

    def painted_sweep(self, line, radii, color, mat, **kw):
        o = self.sweep(line, radii, mat, 20, **kw)
        self.ball(line[-1], radii[-1], mat) if radii[-1] > 0.3 else None
        for each in self.groups[self.group][-2:]:
            if "teinte" not in each.data.color_attributes:
                layer = each.data.color_attributes.new("teinte", "FLOAT_COLOR", "POINT")
                layer.data.foreach_set("color", np.tile([*color, 1], len(each.data.vertices)).astype(np.float32))
        return o

    def collar(self):
        self.melted(lambda p: melt(2, *(cone(p, NECK + V(1 + math.cos(a) * 10.4, math.sin(a) * 10.4, 1.8 + 1.2 * math.cos(a)),
                                             NECK + V(1 + math.cos(a + 0.35) * 10.4, math.sin(a + 0.35) * 10.4, 1.8 + 1.2 * math.cos(a + 0.35)), 3.5, 3.5)
                                        for a in np.arange(0, 2 * math.pi, 0.35))),
                    (-12, -16, 40), (22, 16, 55), BLANC, "plume")

    def leg(self, side):
        """Patte palmée, cheville à l'origine."""
        def distance(p):
            toes = [cone(p, (0, 0, 1.5), (13.5 * math.cos(a), 13.5 * math.sin(a), 0.6), 2.3, 2.5) for a in (-0.52, 0, 0.52)]
            web = np.maximum(ellipsoid(p, (5.5, 0, 0.2), (9.5, 7.6, 2.4)), -p[..., 2] - 1.6)
            return melt(2.5, web, *toes, cone(p, (0, 0, 1.5), (-1.5, 0, 11), 2.7, 2.9))
        self.melted(distance, (-6, -12, -3), (18, 12, 12), ORANGE, "bec", self.fine * 0.8)

    # ---- tête
    def head(self, cheeks):
        def distance(p):
            r = 6.0 + 5.4 * cheeks
            return melt(6, ellipsoid(p, (6, 0, 66), (18.2, 18.4, 17)), cone(p, NECK + V(0, 0, -4), NECK + V(1, 0, 10), 9.4, 10),
                        *(ellipsoid(p, (15.5 + cheeks, s * (10.5 + 2.5 * cheeks), 58.5), (r, r, r * 0.94)) for s in (-1, 1)))
        self.melted(distance, (-16, -26, 38), (30, 26, 86), VERT, "tete")
        # Épi sur la nuque.
        for k, (y, l) in enumerate(((0, 7.5), (-3, 5.5), (3, 5.5))):
            line = [V(-10.5 - t * l, y * (1 + t * 0.4), 71 - k + 4 * t * t + 2 * t) for t in np.linspace(0, 1, 9)]
            self.painted_sweep(line, np.linspace(2.4, 0.5, 9), VERT, "tete")

    def bill(self, gape):
        def upper(p):
            curl = p.copy()
            curl[..., 2] -= 0.012 * np.maximum(p[..., 0] - 24, 0) ** 2
            return melt(4, ellipsoid(curl, (28, 0, 60.8), (14, 12.5, 3.3)), ellipsoid(curl, (20.5, 0, 63.4), (7.5, 8.5, 6.2)))

        def lower(p):
            drop = p.copy()
            drop[..., 2] += np.maximum(p[..., 0] - 18, 0) * (0.05 + 0.5 * gape)
            return ellipsoid(drop, (27, 0, 56.4), (12.0, 10.2, 2.4))
        self.melted(upper, (10, -14, 54), (48, 14, 74), JAUNE, "bec", self.fine * 0.8)
        self.melted(lower, (12, -12, 38), (42, 12, 62), blend(JAUNE, ORANGE, 0.45), "bec", self.fine * 0.8)
        for s in (-1, 1):
            self.lathe([(math.sin(t) * 0.75, math.cos(t) * 0.75) for t in np.linspace(math.pi, 0, 11)], V(27.5, s * 4.0, 65.0), V(0.2, s * 0.5, 1), "cuir", 16)

    def eyes(self, wide):
        for s in (-1, 1):
            n = unit(V(0.93, s * 0.36, 0.08))
            c = V(6, 0, 66) + n * V(18.2, 18.4, 17) + V(-2.6, 0, 3.5)
            r = 5.4 + 1.6 * wide
            self.lathe([(math.sin(t) * r, math.cos(t) * r * 0.75) for t in np.linspace(math.pi, 0, 25)], c, n, "oeil", 40)
            q = 1.5 if wide else 2.6
            self.lathe([(math.sin(t) * q, math.cos(t) * q * 0.4) for t in np.linspace(math.pi, 0, 15)], c + n * r * 0.75, n, "pupille", 28)

    def shades(self):
        """Lunettes noires : deux verres épais, pont et branches."""
        corners = []
        for s in (-1, 1):
            n = unit(V(0.90, s * 0.42, -0.02))
            c = V(22.4, s * 9.6, 71.0)
            shape = [(x * (1 + 0.012 * y), y) for x, y in sax3d.rounded(18.5, 14.0, 5.4)]
            self.plate(shape, c, n, UP, 2.0, "monture", dome=0.5, bevel=0.5)
            inner = [(x * 0.80, y * 0.77) for x, y in shape]
            self.plate(inner, c + n * 1.75, n, UP, 0.7, "verre", dome=0.35, bevel=0.2)
            side = np.cross(UP, n)
            corners.append(c + unit(side) * (s * 8.6) + V(0, 0, 3) + n * 0.8)
            hinge = corners[-1]
            self.sweep(sax3d.spline([hinge, V(16, s * 19.0, 73.5), V(6, s * 19.4, 73), V(-3, s * 18.0, 70)], 20), 1.5, "monture", 16, flat=0.6, flat_dir=V(0, 1, 0))
        self.sweep(sax3d.spline([V(24.4, -3.4, 73), V(25.8, 0, 74), V(24.4, 3.4, 73)], 12), 1.6, "monture", 16)

    def hat(self):
        """Petit feutre à calotte plate, posé de travers ; origine : dessous du bord."""
        o, up = V(0, 0, 0), UP
        self.lathe([(8, 0.0), (13.2, 0.2), (15.2, 1.4), (16.0, 2.9), (15.6, 3.4), (14.6, 2.6), (12.6, 1.6), (10.3, 1.6),
                    (10.0, 3), (9.4, 9.6), (9.0, 10.8), (8.2, 11.2), (7.3, 10.7), (6.6, 9.7), (3, 9.5), (0.001, 9.5)], o, up, "feutre", 72)
        self.lathe([(10.0, 1.7), (10.75, 1.9), (10.45, 5.4), (9.6, 5.6)], o, up, "ruban", 72)

    # ---- sax jouet : le même alto, en plus rond, avec quelques grosses clés
    def sax(self):
        length, bow, low, x = 29.0, 6.4, 4.4, 12.8
        radius = lambda t: 2.3 + (low - 2.3) * t
        rows = [(V(0, 0, -length * t), V(0, 0, -1), radius(t)) for t in np.linspace(0, 1, 40)]
        for a in np.linspace(0, math.pi, 40)[1:]:
            rows.append((V(bow - math.cos(a) * bow, 0, -length - math.sin(a) * bow), V(math.sin(a), 0, -math.cos(a)), low + 0.5 * a / math.pi))
        p = [V(x, 0, -length), V(x, 0, -length + 10), V(x + 0.4, 0, -length + 15), V(x + 5.4, 0, -length + 22)]
        bell = []
        for t in np.linspace(0, 1, 70)[1:]:
            u = 1 - t
            c = u ** 3 * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t ** 3 * p[3]
            d = unit(u * u * (p[1] - p[0]) + 2 * u * t * (p[2] - p[1]) + t * t * (p[3] - p[2]))
            bell.append((c, d, 4.9 + 1.5 * t + 5.0 * t ** 5))
        skin = sax3d.Sax.skin
        skin(self, rows + bell, "laiton", 72)
        skin(self, [(c, d, r - 0.35) for c, d, r in reversed(bell)], "interieur", 72)
        c, d, r = bell[-1]
        a, b = unit(np.cross(d, V(0, 1, 0))), V(0, 1, 0)
        self.sweep([c + (a * math.cos(t) + b * math.sin(t)) * r for t in np.linspace(0, 2 * math.pi, 90, endpoint=False)], 0.85, "cle", 16, closed=True)
        ring = lambda at, axis, r, w=0.7: self.lathe([(r - 0.2, -w), (r + 0.35, -w * 0.8), (r + 0.55, 0), (r + 0.35, w * 0.8), (r - 0.2, w)], at, axis, "cle", 56)
        ring(V(0, 0, -length), UP, low)
        ring(V(x, 0, -length), UP, 4.9)
        ring(V(0, 0, -0.6), UP, 2.5, 1.1)
        # Bocal, liège, bec et ligature.
        line = sax3d.spline([V(0, 0, 0), V(0, 0, 2.6), V(-1.6, 0, 5.2), V(-5.2, 0, 5.6), V(-9.0, 0, 3.9)], 50)
        self.sweep(line, np.interp(np.linspace(0, 1, 50), [0, 1], [2.1, 1.35]), "laiton", 36)
        end, tip = line[-1], SAX_TIP
        way = unit(tip - end)
        self.sweep([end - way * 0.8, end + way * 1.2], 1.6, "cuir", 28)
        reach = np.linalg.norm(tip - end) + 3
        self.sweep([end + way * (0.8 + reach * t) for t in (0, 0.05, 0.5, 0.8, 1)], [1.9, 2.1, 2.05, 1.6, 0.9], "ebonite", 32)
        ring(end + way * 3.4, way, 2.0, 0.9)
        # Clés : cinq tampons sur le côté visible, une tringle, une garde sur le pavillon.
        for z, size, phi in ((-5.5, 1.9, 62), (-10.5, 2.1, 62), (-15.5, 2.2, 62), (-21.0, 2.5, 62), (-26.5, 2.7, 62)):
            n = sax3d.around(phi)
            foot = V(0, 0, z) + n * radius(-z / length)
            self.chimney(foot, n, size * 0.8, 0.7)
            self.cup(foot + n * 1.0, n, size, 0.6)
            self.pearl(foot + n * 2.0, n, size * 0.62)
        n = sax3d.around(20)
        self.rod(V(0, 0, -2.5) + n * 3.9, V(0, 0, -27) + n * 5.4, 0.5)
        for z in (-3, -14.5, -26.5):
            self.ball(V(0, 0, z) + n * (3.9 + 1.5 * (-z - 2.5) / 24.5), 0.95)
        for z in (-26.5, -19.5):
            n = sax3d.around(88)
            foot = V(x, 0, z) + n * 5.0
            self.chimney(foot, n, 2.2, 0.7)
            self.cup(foot + n * 1.0, n, 2.7, 0.7)

    # ---- aile qui sert de bras
    def wing(self, shoulder, hand, side, fingers, thumb, speculum):
        shoulder, hand = np.asarray(shoulder, float), np.asarray(hand, float)
        elbow = (shoulder + hand) / 2 + V(-3.5, side * 7.5, -7.5)
        back = unit(V(-0.55, side * 0.5, -0.8))
        fore = unit(hand - elbow)
        roots = lambda k: elbow + fore * (k * 5.6 - 4)

        def distance(p):
            arm = melt(5, cone(p, shoulder, elbow, 7.4, 5.6), cone(p, elbow, hand, 5.6, 4.0))
            feathers = [cone(p, roots(k), roots(k) + back * (15.5 - 2.4 * k), 4.4, 3.0) for k in range(4)]
            digits = [melt(1.5, cone(p, hand, a, 2.9, 2.5), cone(p, a, b, 2.5, 2.0)) for a, b in fingers]
            return melt(1.6, arm, *feathers, *digits, cone(p, hand, thumb, 2.9, 2.0))

        def color(p):
            # Plumes du bas : miroir bleu bordé de blanc.
            along = (p - elbow) @ back + 0.42 * ((p - elbow) @ fore + 4)
            c = np.broadcast_to(AILE, p.shape)
            c = blend(c, BLANC, smooth(-0.4, 0.4, along - 6.4))
            c = blend(c, BLEU, smooth(-0.4, 0.4, along - 8.2))
            return blend(c, BLANC, smooth(-0.4, 0.4, along - 14.4))
        spots = np.array([shoulder, elbow, hand, thumb, roots(0) + back * 17, roots(3) + back * 10, *[q for f in fingers for q in f]])
        self.melted(distance, spots.min(0) - 9, spots.max(0) + 9, color if speculum else AILE, "plume", self.fine * 0.85)

    # ---- assemblage
    def build(self, q: Pose):
        wide = 1 / math.sqrt(1 - 0.9 * q.squash) if q.squash < 1 else 1
        flat = Matrix.Diagonal((wide, wide, 1 - q.squash, 1))
        hop = Matrix.Translation((0, 0, q.hop))
        torso = hop @ about((0, 0, 8), turned(q.sway, q.lean, q.turn)) @ about((0, 0, 8), flat)
        turn = turned(q.sway, q.lean, q.turn)
        neck = Matrix.Translation(torso @ Vector(NECK)) @ turn
        head = neck @ turned(q.tilt, q.nod, q.look) @ Matrix.Translation(-Vector(NECK))
        self.part("corps", lambda: self.body(q.tail), torso)
        self.part("collier", self.collar, neck @ turned(q.tilt * 0.4, q.nod * 0.4, q.look * 0.4) @ Matrix.Translation(-Vector(NECK)))
        for side, x in ((-1, 5), (1, -1)):
            lifted = turned(0, -q.tap if side < 0 else 0, side * 14)
            self.part("pattes", lambda s=side: self.leg(s), hop @ Matrix.Translation((x, side * 10.5, 1.6)) @ lifted)
        self.part("tete", lambda: self.head(q.cheeks), head)
        self.part("bec", lambda: self.bill(q.gape), head)
        if q.shades:
            self.part("yeux", lambda: self.eyes(True), head)
        self.part("lunettes", self.shades, head @ Matrix.Translation((-3 * q.shades, 0, 13 * q.shades)) @ about((6, 0, 69), turned(0, -22 * q.shades, 0)))
        self.part("chapeau", self.hat, head @ Matrix.Translation((2.5, -2.5, 78.6 + q.hat)) @ turned(9, -8, 0))

        tip = put(head, BEAK) if q.lift is None else np.asarray(q.lift, float)
        spin = turn @ turned(q.roll, q.pitch, 0) if q.lift is None else turned(q.roll, q.pitch, 0)
        sax = Matrix.Translation(Vector(tip)) @ spin @ Matrix.Translation(-Vector(SAX_TIP))
        self.part("sax", self.sax, sax)
        there = lambda *p: put(sax, p)
        self.group = "ailes"
        f = lambda k: 0.9 if q.fingers & (1 << k) else 0
        # Main gauche en haut, derrière le tube ; main droite en bas, devant.
        self.wing(put(torso, (7, 15.5, 38)), there(-4.2, 3.6, -11), 1,
                  [(there(-1.0, 5.2 + f(k), -8.6 - 3.3 * k), there(3.6, 2.4 + f(k), -8.4 - 3.3 * k)) for k in range(3)], there(-4.4, -2.6, -9.5), False)
        self.wing(put(torso, (7, -15.5, 38)), there(-4.6, -5.4, -21), -1,
                  [(there(-1.4, -7.4 - f(3 + k), -18.2 - 3.6 * k), there(3.4, -6.2 - f(3 + k), -18.0 - 3.6 * k)) for k in range(3)], there(-5.4, 1.0, -19), True)
        self.group = None
        return self


POSES = {
    "joue": Pose(cheeks=0.9, lean=-6, turn=-8, look=-14, tilt=5, nod=2, pitch=10, tail=8, squash=0.02),
    "repos": Pose(),
}


# --------------------------------------------------------------------- lumière et cadre

PHI, TILT = 52.0, 7.0
FRAME = 132.0                 # hauteur du cadre, en unités
CENTRE = (15.0, 58.0)         # centre du cadre : vers la droite de l'image, et en hauteur


def light(name, position, target, size, energy, color):
    lamp = bpy.data.lights.new(name, "AREA")
    lamp.shape, lamp.size, lamp.energy, lamp.color = "DISK", size, energy, tuple(srgb(color))
    o = bpy.data.objects.new(name, lamp)
    o.location = position
    o.rotation_euler = (Vector(target) - Vector(position)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def sky(top, middle, bottom, strength):
    """Décor lointain en trois couleurs : il éclaire doucement et colore les reflets."""
    world = bpy.data.worlds.new("ciel")
    bpy.context.scene.world = world
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    back = next(n for n in nodes if n.type == "BACKGROUND")
    where = nodes.new("ShaderNodeTexCoord")
    split = nodes.new("ShaderNodeSeparateXYZ")
    scale = nodes.new("ShaderNodeMapRange")
    scale.inputs["From Min"].default_value = -1
    ramp = nodes.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.28, (*srgb(bottom), 1)
    e[1].position, e[1].color = 0.80, (*srgb(top), 1)
    e.new(0.52).color = (*srgb(middle), 1)
    links.new(where.outputs["Generated"], split.inputs[0])
    links.new(split.outputs[2], scale.inputs[0])
    links.new(scale.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], back.inputs[0])
    back.inputs[1].default_value = strength


def stage(size, samples, frame=FRAME, centre=CENTRE):
    scene = bpy.context.scene
    r = scene.render
    r.engine = "CYCLES"
    r.resolution_x = r.resolution_y = size
    r.film_transparent = True
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
    scene.cycles.device, scene.cycles.samples, scene.cycles.use_denoising = "CPU", samples, True
    scene.cycles.max_bounces, scene.cycles.sample_clamp_indirect = 6, 4
    scene.cycles.caustics_reflective = scene.cycles.caustics_refractive = False
    scene.view_settings.view_transform, scene.view_settings.look = "Khronos PBR Neutral", "None"
    d, right = sax3d.around(PHI), V(math.sin(rad(PHI)), math.cos(rad(PHI)), 0)
    target = right * centre[0] + V(0, 0, centre[1])
    cam = bpy.data.cameras.new("cam")
    distance = 420.0
    cam.angle, cam.clip_end = 2 * math.atan(frame / 2 / distance), 2000
    o = bpy.data.objects.new("cam", cam)
    o.location = target + d * distance * math.cos(rad(TILT)) + UP * distance * math.sin(rad(TILT))
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)
    scene.camera = o
    # Lumière principale douce d'en haut à gauche ; contre-jours rose et bleu.
    at = lambda r_, f, z: right * r_ + d * f + UP * z
    middle = at(10, 0, 45)
    light("face", at(-90, 150, 150), middle, 80, 520000, "#FFF6E8")
    light("rose", at(-120, -110, 90), middle, 60, 210000, "#FF4FA3")
    light("bleu", at(130, -110, 110), middle, 60, 300000, "#3FA9FF")
    sky("#D8ECFF", "#FFE3EE", "#D59AD0", 0.9)
    bpy.context.view_layer.update()


def scene_of(pose, size, samples, fine):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hero = Hero(make_materials(), fine).build(pose)
    stage(size, samples)
    return hero


def on_ground(path, hop=0.0):
    """Ajoute l'ombre douce sous les pattes ; elle rétrécit quand le canard saute."""
    image = Image.open(path).convert("RGBA")
    size = image.width
    x, y = sax3d.project([(6, -3, 0)])[0] * size
    k = 1 / (1 + hop / 14)
    w, h = 29 * k * size / FRAME, 5.6 * k * size / FRAME
    mask = Image.new("L", image.size)
    ImageDraw.Draw(mask).ellipse((x - w, y - h, x + w, y + h), fill=round(120 * k))
    shade = Image.new("RGBA", image.size, "#1A0F33")
    shade.putalpha(mask.filter(ImageFilter.GaussianBlur(size * 0.011)))
    shade.alpha_composite(image)
    return shade


HEROS = sax3d.ROOT / "public" / "heros"


def still():
    HEROS.mkdir(parents=True, exist_ok=True)
    raw = HEROS / "fixe.png"
    scene_of(POSES["joue"], 1200, 110, 0.4)
    sax3d.render(raw)
    on_ground(raw).save(HEROS / "fixe.webp", quality=90, method=6)
    raw.unlink()


if __name__ == "__main__":
    if sys.argv[1] == "fixe":
        still()
    else:
        path, name, size, samples = sys.argv[2:6]
        scene_of(POSES[name], int(size), int(samples), 0.9 if int(size) < 600 else 0.5)
        sax3d.render(path)
        on_ground(path).save(path)
