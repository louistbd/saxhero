#!/usr/bin/env python3
"""Le héros du jeu en 3D : un canard colvert qui joue du saxophone ou de la trompette, et ses canetons.

    pip install bpy==5.3.1 pillow scipy scikit-image        (Python 3.13)
    python3 tools/heros-3d.py apercu sortie.png pose taille échantillons
    python3 tools/heros-3d.py fixe                     public/heros/fixe.webp
    python3 tools/heros-3d.py boucles                  planche.webp, et src/render/heros-data.ts
    python3 tools/heros-3d.py boucles DOSSIER trompette   trompette.webp : le même canard à la trompette
    python3 tools/heros-3d.py canetons                 public/heros/canetons.webp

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
    raised: bool = False       # sax brandi par l'aile droite, l'autre aile en l'air
    feathers: float = 0.0      # plumes qui s'envolent, de 0 à 1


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
        "bec_uni": plain("bec_uni", tuple(JAUNE), 0, 0.3, 0.5),
        "casquette": plain("casquette", tuple(srgb("#18B7A8")), 0, 0.45, 0.2),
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

    def __init__(self, materials, fine=0.6, dressed=True):
        super().__init__(materials)
        self.fine, self.dressed = fine, dressed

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
    def wing(self, shoulder, hand, side, fingers, thumb, speculum, bend=(-3.5, 7.5, -7.5)):
        """`bend` : où part le coude, vers l'avant, vers l'extérieur et en hauteur."""
        shoulder, hand = np.asarray(shoulder, float), np.asarray(hand, float)
        elbow = (shoulder + hand) / 2 + V(bend[0], side * bend[1], bend[2])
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
        #: Repère du chapeau : dessous du bord, un peu de travers. Les chapeaux sont dans tools/chapeaux-3d.py.
        self.crown = (head @ Matrix.Translation((2.5, -2.5, 78.6 + q.hat)) @ turned(9, -8, 0))
        if self.dressed:
            self.part("chapeau", self.hat, self.crown)
        self.hold(q, torso, turn, head)
        if q.feathers:
            self.flying(q)
        self.group = None
        return self

    def hold(self, q, torso, turn, head):
        """Le sax, et les ailes qui le tiennent."""
        tip = put(head, BEAK) if q.lift is None else np.asarray(q.lift, float)
        spin = turn @ turned(q.roll, q.pitch, 0) if q.lift is None else turned(q.roll, q.pitch, 0)
        if q.raised:
            spin = turned(0, q.pitch, 0)
            tip = put(torso, (20, 37, 80)) + put(spin, SAX_TIP - V(-1, 3, -16))
        sax = Matrix.Translation(Vector(tip)) @ spin @ Matrix.Translation(-Vector(SAX_TIP))
        self.part("sax", self.sax, sax)
        self.bell = put(sax, (18.2, 0, -7))
        there = lambda *p: put(sax, p)
        self.group = "ailes"
        if q.raised:
            self.cheering(q, torso, there)
            return
        f = lambda k: 0.9 if q.fingers & (1 << k) else 0
        # Main gauche en haut, derrière le tube ; main droite en bas, devant.
        self.wing(put(torso, (7, 15.5, 38)), there(-4.2, 3.6, -11), 1,
                  [(there(-1.0, 5.2 + f(k), -8.6 - 3.3 * k), there(3.6, 2.4 + f(k), -8.4 - 3.3 * k)) for k in range(3)], there(-4.4, -2.6, -9.5), False)
        self.wing(put(torso, (7, -15.5, 38)), there(-4.6, -5.4, -21), -1,
                  [(there(-1.4, -7.4 - f(3 + k), -18.2 - 3.6 * k), there(3.4, -6.2 - f(3 + k), -18.0 - 3.6 * k)) for k in range(3)], there(-5.4, 1.0, -19), True)

    def cheering(self, q, torso, there):
        """Une aile brandit le sax, l'autre salue."""
        self.wing(put(torso, (4, 15.5, 40)), there(-4.4, 3.4, -16), 1,
                  [(there(-1.0, 5.4, -13.4 - 3.4 * k), there(3.6, 2.6, -13.2 - 3.4 * k)) for k in range(3)], there(-4.4, -2.6, -14), False)
        self.waving(q, torso)

    def waving(self, q, torso):
        free = put(torso, (2, -37 - q.tilt / 3, 72 + q.tilt / 2))
        self.wing(put(torso, (4, -15.5, 40)), free, -1, [(free + V(0.5, -2.6 * k, 4.8), free + V(1, -4.6 * k, 9.4 - 1.2 * abs(k))) for k in (-1, 0, 1)], free + V(3.5, 4.5, 1.5), True)

    def flying(self, q):
        """Plumes arrachées par le couac."""
        right, front = V(math.sin(rad(PHI)), math.cos(rad(PHI)), 0), sax3d.around(PHI)
        rng = np.random.default_rng(5)
        for k in range(9):
            a = rad(-12 + 25.5 * k)
            far = (24 + 21 * q.feathers) * rng.uniform(0.88, 1.08)
            c = right * (3 + math.cos(a) * far) + UP * (58 + math.sin(a) * far - 7 * q.feathers ** 2) - front * 24
            t = rng.uniform(0, 6.28) + 1.6 * q.feathers
            way = right * math.cos(t) + UP * math.sin(t) + front * 0.3
            bend = right * -math.sin(t) + UP * math.cos(t)
            s = np.linspace(0, 1, 14)
            self.painted_sweep([c + way * 11 * (u - 0.5) + bend * 1.8 * math.sin(math.pi * u) for u in s],
                               3.0 * np.interp(s, [0, 0.12, 0.45, 0.85, 1], [0.12, 0.45, 1, 0.8, 0.15]), (AILE, CREME, BLEU)[k % 3], "plume", flat=0.4, flat_dir=front)


class Trumpeter(Hero):
    """Le même canard, les mêmes poses, donc les mêmes chapeaux ; il tient une trompette."""
    VALVES = (14.0, 18.4, 22.8)
    LENGTH, HIGH, SIDE, TUBE = 42.0, 8.5, 2.7, 1.3    # longueur, écart entre les deux étages, écart au milieu, rayon du tube

    def trumpet(self):
        """Embouchure à l'origine, pavillon vers x, pistons vers le haut. Branche d'embouchure à droite (−y), pavillon à gauche."""
        high, side, tube, valves = self.HIGH, self.SIDE, self.TUBE, self.VALVES
        x = V(1, 0, 0)
        bow = lambda cx, y, front: [V(cx + (1 if front else -1) * math.sin(a) * high / 2, y, -high / 2 + math.cos(a) * high / 2) for a in np.linspace(0, math.pi, 28)]
        ring = lambda at, axis, r, w=0.7: self.lathe([(r - 0.2, -w), (r + 0.35, -w * 0.8), (r + 0.55, 0), (r + 0.35, w * 0.8), (r - 0.2, w)], at, axis, "cle", 48)
        # Embouchure : un petit bol, puis la queue.
        self.lathe([(0.001, 1.6), (1.7, 0.9), (2.35, 0.1), (2.6, -0.1), (2.75, 0.3), (2.55, 1.5), (1.9, 3.0), (1.25, 4.4), (1.1, 7.0), (0.001, 7.0)], V(0, -side, 0), x, "cle", 48)
        ring(V(6.6, -side, 0), x, tube, 1.0)
        # Branche d'embouchure, coulisse d'accord, retour au troisième piston.
        self.sweep([V(6, -side, 0), *bow(31.5, -side, True), V(valves[2] + 1, -side * 0.7, -high)], tube, "laiton", 32)
        for z in (0, -high):
            self.sweep([V(28.4, -side, z), V(31.0, -side, z)], tube + 0.42, "cle", 32)
        # Pavillon : du premier piston vers l'arrière, une courbe, puis tout droit vers l'avant.
        back = [V(valves[0] - 1, side * 0.7, -high), *reversed(bow(9.0, side, False))]
        self.sweep([*back, V(24, side, 0)], tube, "laiton", 32)
        flare = [(t, tube + 0.9 * t + 1.3 * t ** 3 + 6.0 * t ** 11) for t in np.linspace(0, 1, 70)]
        bell = [(V(20 + (self.LENGTH - 20) * t, side, 0), x, r) for t, r in flare]
        sax3d.Sax.skin(self, bell, "laiton", 72)
        sax3d.Sax.skin(self, [(c, d, max(0.2, r - 0.3)) for c, d, r in reversed(bell)], "interieur", 72)
        rim = flare[-1][1]
        self.sweep([V(self.LENGTH, side + rim * math.cos(a), rim * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 90, endpoint=False)], 0.75, "cle", 16, closed=True)
        # Trois pistons : corps, capuchons, tige et bouton de nacre.
        for v in valves:
            self.sweep([V(v, 0, -12.4), V(v, 0, 3.6)], 2.05, "laiton", 40)
            for z, w in ((3.4, 1.0), (-12.2, 1.1)):
                ring(V(v, 0, z), UP, 2.1, w)
            self.lathe([(2.1, 0), (1.9, 0.9), (0.7, 1.3), (0.001, 1.3)], V(v, 0, 4.1), UP, "cle", 40)
            self.lathe([(2.0, 0), (1.8, 0.9), (0.6, 1.6), (0.001, 1.6)], V(v, 0, -12.9), -UP, "cle", 40)
            self.rod(V(v, 0, 4), V(v, 0, 7.0), 0.62)
            self.lathe([(0.6, -0.5), (1.75, -0.2), (1.85, 0.3), (1.6, 0.55)], V(v, 0, 7.1), UP, "cle", 40)
            self.pearl(V(v, 0, 7.4), UP, 1.5)
        for a, b in zip(valves, valves[1:]):
            for z in (0, -high):
                self.sweep([V(a, 0, z), V(b, 0, z)], tube, "laiton", 28)
        # Coulisses du premier et du troisième piston, avec leurs anneaux.
        for v, way, reach in ((valves[0], -1, 5.0), (valves[2], 1, 6.6)):
            u = [V(v + way * (1 + reach + math.sin(a) * 1.5), -0.4, -4.3 + math.cos(a) * 1.5) for a in np.linspace(0, math.pi, 16)]
            self.sweep([V(v, -0.4, -2.8), *u, V(v, -0.4, -5.8)], 0.85, "cle", 24)
        self.sweep([V(valves[2] + 4.6 + 1.5 * math.cos(a), -0.4, -8.7 + 1.5 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 30, endpoint=False)], 0.36, "cle", 12, closed=True)
        # Entretoises et crochet du petit doigt.
        for at in (11.0, 28.0):
            self.rod(V(at, -side, 0), V(at, side, 0), 0.55)
        self.sweep(sax3d.spline([V(25.6, -side, 1), V(26.2, -side, 3.2), V(27.8, -side, 3.9), V(29.0, -side, 2.6)], 16), 0.42, "cle", 12)

    def hold(self, q, torso, turn, head):
        # Un peu de côté : on voit la trompette en longueur, pas de face.
        aside = turned(0, 0, 34 + q.look)
        if q.raised:
            spin = turned(0, -38 + q.pitch, 14)
            tip = put(torso, (17, 34, 70)) - put(spin, V(18.4, 0, -6))
        elif q.lift is None:
            spin, tip = turn @ aside @ turned(q.roll, q.pitch - 12, 0), put(head, (38.2, 1.0, 58.4))
        else:
            spin, tip = turned(q.roll, q.pitch + 2, 22), np.asarray(q.lift, float) + V(-13, 1, -4)
        place = Matrix.Translation(Vector(tip)) @ spin @ Matrix.Scale(1.1, 4) @ Matrix.Translation((0, self.SIDE, 0))
        self.part("trompette", self.trumpet, place)
        self.bell = put(place, (self.LENGTH, self.SIDE, 0))
        there = lambda *p: put(place, p)
        self.group = "ailes"
        # L'aile gauche serre les pistons par-dessous, les doigts passent devant.
        grip = [(there(24.6 - 0.6 * k, 3.4, -2.2 - 3.4 * k), there(24.0 - 0.6 * k, -2.4, -2.6 - 3.4 * k)) for k in range(3)]
        self.wing(put(torso, (7, 15.5, 38)), there(18.4, 5.6, -5.6), 1, grip, there(15.0, 3.2, -1.6), False, (-2, 7, -13))
        if q.raised:
            self.waving(q, torso)
            return
        # Trois doigts de l'aile droite sur les boutons.
        f = lambda k: 1.5 if q.fingers & (0b1001 << k) else 0
        press = [(there(v - 0.4, -4.2, 9.2 + f(k)), there(v, -0.4, 8.6 + f(k))) for k, v in enumerate(self.VALVES)]
        self.wing(put(torso, (7, -15.5, 38)), there(17.6, -6.6, 2.6), -1, press, there(13.4, -4.6, -1.6), True, (2, 9, -15))


class Duckling(Hero):
    """Caneton du public, vu de dos : un corps rond, une grosse tête, deux moignons d'ailes qui se lèvent."""

    def build(self, model, up, squash):
        yellow = (srgb("#FFE000"), srgb("#FFEC4A"), srgb("#FFD000"))[model]
        wide = 1 / math.sqrt(1 - 0.9 * squash)
        hop = Matrix.Translation((0, 0, 9 * up))
        torso = hop @ turned((3, -4, 2)[model] * (1 - 2 * up)) @ Matrix.Diagonal((wide, wide, 1 - squash, 1))
        head = Matrix.Translation(torso @ Vector((1, 0, 28))) @ turned((-5, 6, 0)[model] * (0.4 + up), -8 * up, (12, -14, 0)[model])

        def trunk(p):
            wings = [cone(p, (0, s * 15, 17), (0, s * (24 + 2 * up), 11 + 18 * up), 5.4, 3.6) for s in (-1, 1)]
            return melt(3.5, melt(6, ellipsoid(p, (0, 0, 15), (17, 18, 14.5)), cone(p, (-13, 0, 16), (-23, 0, 26), 7.5, 2.6)), *wings)
        self.part("corps", lambda: self.melted(trunk, (-28, -34, -1), (20, 34, 38), yellow, "plume"), torso)

        def skull(p):
            tuft = [cone(p, (0, 0, 31), (-3 - 2 * k, 2.6 * k, 38.5 - abs(k)), 2.6, 1.0) for k in (-1, 0, 1)] if model == 1 else []
            return melt(3, ellipsoid(p, (0, 0, 15), (17.5, 18.5, 17)), *tuft)
        self.part("tete", lambda: self.melted(skull, (-22, -22, -4), (22, 22, 44), yellow, "plume"), head)
        self.part("bec", lambda: self.melted(lambda p: ellipsoid(p, (19, 0, 11), (9, 8, 3)), (8, -10, 6), (30, 10, 16), ORANGE, "bec"), head)
        for side in (-1, 1):
            self.part("pattes", lambda s=side: self.leg(s), hop @ Matrix.Translation((2, side * 8, 1.2)) @ Matrix.Scale(0.62, 4))
        self.part("tenue", (self.cone_hat, self.headphones, self.cap)[model], head)
        return self

    def cone_hat(self):
        """Chapeau de fête, un peu de travers."""
        axis = unit(V(-0.12, -0.22, 1))
        self.lathe([(8.6, -0.4), (9.2, 0.0), (0.9, 14.5), (0.001, 15)], V(0, -4, 29.6), axis, "feutre", 48)
        for h, r in ((3.6, 7.2), (8.8, 4.25)):
            self.lathe([(r + 0.1, -1.1), (r + 0.5, -0.9), (r - 0.4, 0.9), (r - 0.9, 1.1)], V(0, -4, 29.6) + axis * h, axis, "nacre", 48)
        self.ball(V(0, -4, 29.6) + axis * 15.5, 2.6, "bec_uni")

    def headphones(self):
        line = [V(-1, 19.6 * math.cos(a), 15 + 18.6 * math.sin(a)) for a in np.linspace(0, math.pi, 40)]
        self.sweep(line, 1.7, "feutre", 18)
        for s in (-1, 1):
            self.lathe([(0.001, -2.6), (6.0, -2.6), (7.4, -1.6), (7.4, 1.2), (6.2, 2.6), (3.4, 3.0), (0.001, 3.0)], V(-1, s * 19.6, 14), V(0, s, 0), "feutre", 40)
            self.lathe([(4.2, 2.9), (4.0, 3.6), (0.001, 3.7)], V(-1, s * 19.6, 14), V(0, s, 0), "ruban", 40)

    def cap(self):
        """Casquette à l'envers : la visière est de notre côté."""
        dome = [(18.6 * math.cos(a), 17.6 * math.sin(a)) for a in np.linspace(0.02, math.pi / 2, 24)]
        self.lathe([(17.6, -0.6), (18.9, -0.4), *dome], V(0, 0, 16.5), V(0.08, 0, 1), "casquette", 60)
        shape = [(12.5 * math.sin(a), 9 * math.cos(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 24)]
        self.plate([(x, y) for x, y in shape], V(-15.5, 0, 17.8), V(-0.25, 0, 1), V(-1, 0, -0.25), 1.4, "casquette", dome=1.5, bevel=0.5)
        self.ball(V(1.4, 0, 34.4), 2.0, "ruban")


def wave(k, n, shift=0.0):
    return math.sin(2 * math.pi * (k / n + shift))


def idle(k, n):
    """Attente : il marque le temps de la tête et de la patte. Image 0 = le temps."""
    beat = 0.5 + 0.5 * math.cos(2 * math.pi * k / n)
    return Pose(squash=0.05 * beat - 0.01, lean=-3 + 3 * beat, turn=-8, look=-14, tilt=4 * wave(k, n), nod=1 + 9 * beat, gape=0.12,
                pitch=16 + 4 * beat, tail=6 * wave(k, n, 0.2), tap=16 * (1 - beat), hat=0.6 * (1 - beat),
                lift=(41 + beat, -5, 53.5 - 2.4 * beat))


def playing(k, n):
    """Joue : il se balance d'un côté à l'autre, un rebond par temps, deux temps par boucle."""
    side, bounce = wave(k, n), abs(math.cos(2 * math.pi * k / n))
    return Pose(cheeks=0.75 + 0.35 * bounce, squash=0.07 * bounce - 0.03, lean=-7 + 3 * bounce, sway=6 * side, turn=-8 + 7 * side,
                look=-14 - 3 * side, tilt=5 + 5 * side, nod=2 + 3 * bounce, pitch=8 - 7 * side, tail=8 + 14 * side,
                hat=1.2 * (1 - bounce), fingers=(0b010100, 0, 0b100010, 0, 0b001001, 0, 0b110000, 0)[k % 8])


def quack(k, n):
    """Couac : le bec s'ouvre, les lunettes sautent, les yeux sortent."""
    a = (0.75, 1.0, 0.7)[k]
    return Pose(squash=(0.10, -0.10, -0.03)[k], hop=(0, 5, 1.5)[k], lean=(4, -12, -9)[k], turn=-8, look=-14, tilt=(-4, 7, -5)[k], nod=(4, -8, -4)[k],
                gape=a, shades=a, hat=(8, 18, 12)[k], pitch=(20, 26, 22)[k], tail=(10, 34, 22)[k],
                lift=[(45, -5, 51), (48, -5, 57), (46, -5, 52)][k], feathers=(0.35, 0.7, 1.0)[k])


def cheer(k, n):
    """Fête : sax levé à bout d'aile, il saute une fois par boucle. Image 0 = au sol, tassé."""
    air = math.sin(math.pi * k / n) if k else 0
    return Pose(squash=(0.13, -0.07, -0.05, 0.0, -0.04, 0.05)[k], hop=9 * air, lean=-6, turn=-6, look=-12, tilt=6 * wave(k, n, 0.1), nod=-6, gape=0.65,
                tail=10 + 26 * air, hat=3.5 * air, raised=True, pitch=-10 + 8 * wave(k, n), roll=0)


#: Boucle : (pose, images, durée d'un tour en temps). L'image 0 tombe toujours sur le temps.
LOOPS = {"attente": (idle, 6, 1), "joue": (playing, 8, 2), "couac": (quack, 3, 1), "fete": (cheer, 6, 1)}


PLAYERS = {"sax": Hero, "trompette": Trumpeter}


def pose_named(name):
    """« fixe », ou une image d'une boucle : « joue3 »."""
    if name == "fixe":
        return Pose(cheeks=0.9, lean=-6, turn=-8, look=-14, tilt=5, nod=2, pitch=10, tail=8, squash=0.02)
    make, count, _ = LOOPS[name[:-1]]
    return make(int(name[-1]), count)


# --------------------------------------------------------------------- lumière et cadre

PHI, TILT = 52.0, 7.0
FRAME = 132.0                 # hauteur du cadre, en unités
CENTRE = (15.0, 55.5)         # centre du cadre : vers la droite de l'image, et en hauteur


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


def stage(size, samples, frame=FRAME, centre=CENTRE, phi=PHI, tilt=TILT):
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
    d, right = sax3d.around(phi), V(math.sin(rad(phi)), math.cos(rad(phi)), 0)
    target = right * centre[0] + V(0, 0, centre[1])
    cam = bpy.data.cameras.new("cam")
    distance = 420.0
    cam.angle, cam.clip_end = 2 * math.atan(frame / 2 / distance), 2000
    o = bpy.data.objects.new("cam", cam)
    o.location = target + d * distance * math.cos(rad(tilt)) + UP * distance * math.sin(rad(tilt))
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


def scene_of(pose, size, samples, fine, dressed=True, player=Hero):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hero = player(make_materials(), fine, dressed).build(pose)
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


CELL, COLUMNS = 800, 6        # case du héros, et cases par ligne
TALL = 584                    # du bas des pattes au haut du chapeau rose : fixe la taille du canard dans le jeu
CHICK, CHICK_FRAME = 320, 92.0
CHICK_BOX = (46, 6, 276, 306) # partie gardée de l'image d'un caneton, sur 320


def clean(path):
    """Image rendue → transparente là où il n'y a presque rien : la planche pèse moins."""
    a = np.asarray(Image.open(path).convert("RGBA")).copy()
    a[a[..., 3] < 3] = 0
    return Image.fromarray(a)


#: Dans heros-data.ts, tout ce qui suit KEPT_MARK est recopié tel quel : décors, attribués à la main, et chapeaux, écrits par tools/chapeaux-3d.py.
KEPT_MARK, HATS_MARK = "\n/** Décor de chaque morceau", "\n/** Chapeaux du canard"
#: Entre TRUMPET_MARK et KEPT_MARK : ce qui change quand il tient une trompette.
TRUMPET_MARK = "\n/** Le même canard à la trompette"


def loops(work, player="sax"):
    """Rend chaque image dans `work` (reprend où il s'était arrêté), tête nue, puis assemble la planche."""
    work = Path(work)
    work.mkdir(parents=True, exist_ok=True)
    HEROS.mkdir(parents=True, exist_ok=True)
    frames, bells, acts = [], {}, {}
    for name, (make, count, beats) in LOOPS.items():
        acts[name] = (len(frames), count, beats)
        for k in range(count):
            raw, pose = work / f"{name}{k}.png", make(k, count)
            if not (raw.exists() and raw.with_suffix(".txt").exists()):
                hero = scene_of(pose, CELL, 72, 0.45, dressed=False, player=PLAYERS[player])
                sax3d.render(raw)
                on_ground(raw, pose.hop).save(raw)
                raw.with_suffix(".txt").write_text("%f %f" % tuple(sax3d.project([hero.bell])[0]))
                print(name, k, flush=True)
            bells.setdefault(name, []).append([float(v) * CELL for v in raw.with_suffix(".txt").read_text().split()])
            frames.append(clean(raw))
    sheet = Image.new("RGBA", (COLUMNS * CELL, -(-len(frames) // COLUMNS) * CELL))
    for k, image in enumerate(frames):
        sheet.paste(image, (k % COLUMNS * CELL, k // COLUMNS * CELL))
    sheet.save(HEROS / ("planche.webp" if player == "sax" else f"{player}.webp"), quality=84, alpha_quality=90, method=6)
    first, count, _ = acts["joue"]
    bell, marks = np.mean(bells["joue"], axis=0), measure(frames[first:first + count])
    if player == "sax":
        write_data(acts, bell, *marks)
    else:
        write_trumpet(bell, marks[2])


def write_trumpet(bell, right):
    data = sax3d.ROOT / "src" / "render" / "heros-data.ts"
    old = data.read_text()
    start = old.index(TRUMPET_MARK) if TRUMPET_MARK in old else old.index(KEPT_MARK)
    data.write_text(old[:start] + "\n".join([
        TRUMPET_MARK + " : mêmes cases et mêmes poses que HERO, donc mêmes chapeaux. */",
        f'export const TRUMPETER = {{ file: "heros/trompette.webp", right: {right:.0f}, bellX: {bell[0]:.0f}, bellY: {bell[1]:.0f} }} as const;', ""]) + old[old.index(KEPT_MARK):])


def measure(frames):
    """Repères relevés sur les images, ombre exclue, en moyenne sur la boucle : milieu des pattes, bas, bord droit."""
    rows = []
    for image in frames:
        solid = np.asarray(image)[..., 3] > 200
        ys, xs = np.nonzero(solid)
        sole = np.nonzero(solid[ys.max() - 45:ys.max() - 5].any(axis=0))[0]
        rows.append((sole[sole < CELL * 0.56].min(), sole[sole < CELL * 0.56].max(), ys.max(), xs.max()))
    left, end, low, right = np.mean(rows, axis=0)
    return (left + end) / 2, low, right


def write_data(acts, bell, middle, sole, right):
    rows = [f"    {name}: {{ first: {first}, frames: {count}, beats: {beats} }}," for name, (first, count, beats) in acts.items()]
    data = sax3d.ROOT / "src" / "render" / "heros-data.ts"
    old = data.read_text()
    kept = old[old.index(TRUMPET_MARK if TRUMPET_MARK in old else KEPT_MARK):]
    data.write_text("\n".join([
        "/** Planches d'images des personnages : tailles des cases et repères, en pixels de l'image.",
        " *  Écrit par tools/heros-3d.py : ne pas modifier à la main. */",
        'export type HeroAct = "attente" | "joue" | "couac" | "fete";', "",
        "interface Act { readonly first: number; readonly frames: number; /** Durée d'un tour, en temps. */ readonly beats: number }", "",
        "export const HERO = {", '  file: "heros/planche.webp",', f"  width: {CELL}, height: {CELL}, columns: {COLUMNS},",
        "  /** Hauteur du canard dans sa case, des pattes au haut du chapeau rose, et son bord droit quand il joue. */", f"  tall: {TALL}, right: {right:.0f},",
        "  /** Milieu des pieds, et centre du pavillon quand il joue. */", f"  footX: {middle:.0f}, footY: {sole - 12:.0f}, bellX: {bell[0]:.0f}, bellY: {bell[1]:.0f},",
        "  /** L'image 0 de chaque boucle tombe sur le temps. */", "  acts: {", *rows, "  } as Record<HeroAct, Act>,", "} as const;", ""]) + kept)


def ducklings(size=CHICK, samples=64, path=None):
    """Planche des canetons : une ligne par modèle."""
    box = [round(v * size / 320) for v in CHICK_BOX]
    w, h = box[2] - box[0], box[3] - box[1]
    sheet = Image.new("RGBA", (4 * w, 3 * h))
    raw = HEROS / "caneton.png"
    for model in range(3):
        for k, (up, squash) in enumerate(((0, 0.16), (0.7, -0.06), (1, -0.02), (0.5, 0.02))):
            bpy.ops.wm.read_factory_settings(use_empty=True)
            Duckling(make_materials(), 0.7).build(model, up, squash)
            stage(size, samples, CHICK_FRAME, (0, 41.5), 180, 10)
            sax3d.render(raw)
            sheet.paste(clean(raw).crop(box), (k * w, model * h))
    raw.unlink()
    sheet.save(path or HEROS / "canetons.webp", quality=86, method=6)


def still():
    HEROS.mkdir(parents=True, exist_ok=True)
    raw = HEROS / "fixe.png"
    scene_of(pose_named("fixe"), 1200, 110, 0.4)
    sax3d.render(raw)
    on_ground(raw).save(HEROS / "fixe.webp", quality=90, method=6)
    raw.unlink()


if __name__ == "__main__":
    if sys.argv[1] == "fixe":
        still()
    elif sys.argv[1] == "boucles":
        loops(sys.argv[2] if len(sys.argv) > 2 else sax3d.ROOT / "captures" / "heros", *sys.argv[3:4])
    elif sys.argv[1] == "canetons":
        ducklings(*(int(a) for a in sys.argv[2:4]), *sys.argv[4:5])
    else:
        path, name, size, samples = sys.argv[2:6]
        scene_of(pose_named(name), int(size), int(samples), 0.9 if int(size) < 600 else 0.5, player=PLAYERS[sys.argv[6] if len(sys.argv) > 6 else "sax"])
        sax3d.render(path)
        on_ground(path).save(path)
