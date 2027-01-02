#!/usr/bin/env python3
"""Les chapeaux du canard : une planche transparente par chapeau, à poser sur celle du héros.

    python3 tools/chapeaux-3d.py apercu sortie.png [pose] [noms]   tous les chapeaux sur une pose
    python3 tools/chapeaux-3d.py tout [noms]                       public/heros/chapeaux/, et HATS dans heros-data.ts

Le canard est rendu en réserve : ce qui passe devant le chapeau (lunettes, plumes, sax) y laisse un trou.
Repère d'un chapeau : dessous du bord à l'origine, x devant, z en haut. La tête monte à z = 4,4 au milieu.
Toutes les formes sont originales.
"""
import importlib.util
import math
import re
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

HERE = Path(__file__).resolve().parent


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, HERE / file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


decors3d = load("decors3d", "decors-3d.py")
heros3d, sax3d = decors3d.heros3d, decors3d.sax3d
V, UP, unit, rad = sax3d.V, sax3d.UP, sax3d.unit, sax3d.rad
OR = "#FFC53D|0.22|0|1"
AXIS = V(2.6, 1.8, 0)      # milieu de la tête, à hauteur du bord


class Hats(decors3d.Set):
    def ring(self, r, z, thick, mat, c=AXIS, **kw):
        return self.sweep([V(*c) + V(r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, 2 * math.pi, 72, endpoint=False)], thick, mat, 18, closed=True, **kw)

    def bend(self, o, move):
        """Déforme une pièce : move(points) → points."""
        n = len(o.data.vertices)
        p = np.empty(n * 3, np.float32)
        o.data.vertices.foreach_get("co", p)
        o.data.vertices.foreach_set("co", np.asarray(move(p.reshape(n, 3).astype(float)), np.float32).ravel())
        o.data.update()
        return o

    def feather(self, line, wide, mat, flat_dir, quill=None, soft=False):
        pts = sax3d.spline([V(*p) for p in line], 26)
        t = np.linspace(0, 1, 26)
        shape = np.sin(math.pi * t ** 0.8) ** 0.7 if soft else np.interp(t, [0, 0.15, 0.55, 0.85, 1], [0.18, 0.55, 1, 0.75, 0.12])
        self.sweep(pts, np.maximum(wide * shape, 0.05), mat, 18, flat=0.32, flat_dir=V(*flat_dir))
        if quill:
            self.sweep(pts[:22], np.linspace(0.34, 0.1, 22), quill, 10)

    # ---- les douze
    def rose(self):
        self.lathe([(8, 0.0), (13.2, 0.2), (15.2, 1.4), (16.0, 2.9), (15.6, 3.4), (14.6, 2.6), (12.6, 1.6), (10.3, 1.6),
                    (10.0, 3), (9.4, 9.6), (9.0, 10.8), (8.2, 11.2), (7.3, 10.7), (6.6, 9.7), (3, 9.5), (0.001, 9.5)], V(0, 0, 0), UP, "#FF3D7F|0.5", 72)
        self.lathe([(10.0, 1.7), (10.75, 1.9), (10.45, 5.4), (9.6, 5.6)], V(0, 0, 0), UP, "#4A22B8|0.35", 72)

    def jingle(self):
        """Bonnet de Noël, la pointe qui retombe derrière."""
        line = sax3d.spline([V(2.4, 1.8, 0.5), V(1.6, 1.6, 7), V(-2.4, 1.0, 13.6), V(-10.5, -0.6, 15.6), V(-18.0, -2.6, 9.4)], 46)
        self.sweep(line, np.interp(np.linspace(0, 1, 46), [0, 0.22, 0.5, 0.75, 1], [12.8, 11.4, 7.6, 4.6, 2.0]), "#F0243C|0.65", 44)
        for k in range(26):
            a = 2 * math.pi * k / 26
            self.ball(AXIS + V(12.9 * math.cos(a), 12.9 * math.sin(a), 1.3 + 0.35 * math.sin(3.1 * k)), 2.75 + 0.25 * math.sin(2.3 * k), "#FFFFFF|0.9")
        tip = line[-1] + V(-0.8, -0.3, -1.6)
        self.ball(tip, 3.5, "#FFFFFF|0.9")
        for k in range(14):
            d = unit(self.rng.normal(0, 1, 3))
            self.ball(tip + d * 2.2, 1.9, "#FFFFFF|0.9")

    def lumiere(self):
        """Béret, bien tiré sur le côté."""
        o = self.lathe([(11.6, -0.2), (12.7, 0.1), (12.9, 1.6), (12.4, 2.4), (15.6, 3.2), (18.0, 5.4), (17.6, 7.6), (13.6, 9.4), (7, 10.4), (0.001, 10.6)], AXIS, UP, "#DB1F45|0.75", 72)
        self.bend(o, lambda p: p + np.stack([-0.16 * p[:, 2], -0.42 * np.maximum(p[:, 2] - 2, 0), -0.17 * np.maximum(p[:, 2] - 1.5, 0) * np.clip(-(p[:, 1]) / 14, -0.6, 1.4) * 1.4], 1))
        self.sweep(sax3d.spline([AXIS + V(-1.7, -3.4, 9.6), AXIS + V(-1.8, -3.5, 12), AXIS + V(-2.8, -4.4, 13.6)], 12), [1.0] * 6 + [0.95] * 5 + [0.5], "#DB1F45|0.75", 16)

    def trottoir(self):
        """Suroît jaune : le bord descend dans la nuque."""
        o = self.lathe([(12.0, 0.6), (17.4, -0.4), (18.2, 0.0), (17.4, 0.6), (13.2, 1.9), (12.7, 3.2), (12.2, 6.4), (10.0, 10.6), (6.0, 13.2), (2.0, 14.0), (0.001, 14.1)], AXIS, UP, "#FFD000|0.16", 72)

        def droop(p):
            q = p - AXIS
            r = np.hypot(q[:, 0], q[:, 1])
            back = np.clip(-q[:, 0] / np.maximum(r, 1), -0.25, 1)
            out = np.maximum(r - 12.4, 0)
            p = p.copy()
            p[:, 2] -= out * (0.28 + 0.8 * np.maximum(back, 0))
            p[:, 0] -= out * 0.55 * np.maximum(back, 0)
            return p
        self.bend(o, droop)
        for a in range(0, 360, 60):
            pts = [AXIS + V(r * math.cos(rad(a)), r * math.sin(rad(a)), z) for r, z in ((12.75, 3.0), (12.3, 6.4), (10.1, 10.6), (6.1, 13.2), (1.4, 14.1))]
            self.sweep(sax3d.spline(pts, 24), 0.3, "#E8A800|0.25", 10)
        self.ring(12.65, 2.7, 0.5, "#E8A800|0.25")
        self.ball(AXIS + V(0, 0, 14.2), 1.1, "#E8A800|0.25")

    def saints(self):
        """Casquette de fanfare : visière noire, galons d'or et plumet."""
        self.lathe([(12.0, -0.2), (12.9, 0.0), (12.9, 2.4), (12.3, 2.7), (12.4, 6), (13.2, 9.4), (12.9, 10.4), (11.6, 10.7), (0.001, 10.9)], AXIS, UP, "#6A2BE0|0.45", 72)
        self.ring(13.0, 2.6, 0.55, OR)
        self.ring(13.15, 9.7, 0.6, OR)
        visor = [(9.8 * math.sin(a), 6.2 * math.cos(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 30)]
        self.plate(visor, AXIS + V(11.4, 0, 0.5), V(0.42, 0, 1), V(1, 0, -0.42), 0.9, "#1C1830|0.12", dome=1.6, bevel=0.3)
        self.sweep([AXIS + V(13.6 * math.cos(a), 13.6 * math.sin(a), 3.4 - 1.0 * math.cos(a * 1.5)) for a in np.linspace(-1.05, 1.05, 24)], 0.45, OR, 12)
        front = V(1, 0, 0)
        self.star(tuple(AXIS + V(12.5, 0, 6.4)), 3.1, OR, 0.8, tuple(front))
        root = AXIS + V(10.6, 0, 10.2)
        self.lathe([(0.001, 0), (1.3, 0), (1.5, 0.8), (0.9, 1.8), (0.001, 1.9)], root, UP, OR, 28)
        for k in range(7):
            a = 2 * math.pi * k / 7
            self.feather([root + V(0, 0, 1), root + V(1.0 * math.cos(a), 1.0 * math.sin(a), 7.0), root + V(2.9 * math.cos(a) - 0.8, 2.9 * math.sin(a), 13.0)], 2.3, ("#FFFFFF|0.8", "#FF4F6D|0.8")[k % 2], (math.sin(a), -math.cos(a), 0))

    def facettes(self):
        """Casque boule à facettes."""
        c, R = V(3.0, 2.0, -9.6), V(20.4, 20.8, 20.6)
        limit = lambda d: 0.36 + 0.24 * d[0]          # le bord remonte devant, au-dessus des lunettes
        rows, reach = 13, 1.42
        for i in range(1, rows):
            t = reach * i / rows
            n = max(5, int(48 * math.sin(t)))
            for j in range(n):
                a = 2 * math.pi * (j + 0.5 * (i % 2)) / n
                d = V(math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t))
                if d[2] < limit(d):
                    continue
                w = 20.4 * reach / rows * 0.43
                mat = ("#FFFFFF|0.12|0.32|1", "#FFFFFF|0.12|0.12|1", "#7FD4FF|0.12|0.4|1", "#FF86D0|0.12|0.4|1", "#D9C4FF|0.12|0.3|1")[self.rng.integers(5)]
                self.plate([(-w, -w), (w, -w), (w, w), (-w, w)], c + d * R, unit(d / R) + self.rng.normal(0, 0.055, 3), UP + V(0.01, 0, 0), 0.5, mat, bevel=0.09)
        shell, faces, m = [], [], 72
        for i in range(16):
            for j in range(m):
                a = 2 * math.pi * j / m
                low = 0.0
                for t in np.linspace(0, 1.5, 900):
                    d = V(math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t))
                    if d[2] >= limit(d) - 0.02:
                        low = t
                t = low * i / 15
                shell.append(c + V(math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)) * R * 0.995)
        for i in range(15):
            for j in range(m):
                k = (j + 1) % m
                faces.append((i * m + j, (i + 1) * m + j, (i + 1) * m + k, i * m + k))
        self.add(shell, faces, "#8E86D8|0.3|0.1|1")
        self.sweep(shell[-m:], 1.05, "#FF4FB0|0.3", 14, closed=True)
        self.lathe([(0.001, 0), (1.9, 0), (1.9, 1.0), (0.9, 1.5), (0.9, 2.4), (0.001, 2.5)], c + V(0, 0, R[2] + 0.2), UP, OR, 32)

    def velours(self):
        """Fedora bleu nuit, calotte pincée, bord rabattu devant."""
        o = self.lathe([(9, 0.0), (15.8, 0.0), (18.6, 0.7), (19.0, 1.2), (18.4, 1.5), (15.6, 1.1), (11.9, 1.3), (11.6, 3), (10.9, 9.6), (10.2, 12.4), (8.4, 13.8), (5, 14.2), (0.001, 14.2)], AXIS, UP, "#2B3FC0|0.6", 80)

        def pinch(p):
            q = p - AXIS
            r = np.hypot(q[:, 0], q[:, 1])
            high = np.clip((q[:, 2] - 4) / 10, 0, 1)
            out = np.maximum(r - 12, 0)
            p = p.copy()
            p[:, 1] -= q[:, 1] * high * 0.34 * np.clip(0.55 + q[:, 0] / 14, 0, 1.2)
            p[:, 2] -= high ** 2 * 3.4 * np.exp(-(q[:, 1] / 3.4) ** 2) * np.clip(1 - np.abs(q[:, 0]) / 13, 0, 1) - high * 0.10 * q[:, 0]
            p[:, 2] += out * (-0.22 * np.clip(q[:, 0] / 14, 0, 1) + 0.42 * np.clip(-q[:, 0] / 14, 0, 1))
            return p
        self.bend(o, pinch)
        self.lathe([(11.7, 1.3), (12.4, 1.5), (12.1, 4.9), (11.3, 5.1)], AXIS, UP, "#9DB4FF|0.3", 72)
        a = rad(-78)
        root = AXIS + V(12.1 * math.cos(a), 12.1 * math.sin(a), 3.0)
        self.feather([root, root + V(-2.0, -1.0, 4.6), root + V(-6.0, -1.2, 9.6)], 1.7, "#FF6A3D|0.7", (math.cos(a), math.sin(a), 0), "#FFE3B8")

    def lac(self):
        """Un petit cygne couronné, assis sur la tête comme sur un nid."""
        white = "#FFFFFF|0.5"
        self.blob(tuple(AXIS + V(-2.0, 0, 6.6)), (11.0, 8.6, 5.8), white)
        self.sweep([AXIS + V(-9.5, 0, 8.0), AXIS + V(-13.0, 0, 10.4), AXIS + V(-15.4, 0, 13.2)], [4.4, 3.0, 0.8], white, 24)
        for side in (-1, 1):
            for j in range(3):
                self.feather([AXIS + V(4.6 - 2.2 * j, side * 7.0, 6.4 + 0.5 * j), AXIS + V(-3.0 - 1.6 * j, side * 9.8, 9.2 + 1.3 * j), AXIS + V(-11.0 - 0.6 * j, side * 8.6, 11.4 + 2.0 * j)],
                             3.3, white, (0.1, side, 0.35))
        neck = sax3d.spline([AXIS + V(5.2, 0, 7.0), AXIS + V(10.6, 0, 9.6), AXIS + V(9.0, 0, 14.0), AXIS + V(8.0, 0, 17.4), AXIS + V(11.6, 0, 19.0)], 40)
        self.sweep(neck, np.interp(np.linspace(0, 1, 40), [0, 0.3, 1], [3.6, 2.5, 2.1]), white, 24)
        head = AXIS + V(12.0, 0, 18.7)
        self.blob(tuple(head), (3.4, 2.8, 2.7), white)
        self.drum(tuple(head + V(2.2, 0, -0.3)), 1.5, 4.4, "#FF8A1E|0.35", 0.5, V(1, 0, -0.22), 0.3, 24)
        for side in (-1, 1):
            self.ball(head + V(1.7, side * 2.2, 0.7), 0.62, "#1F1B33|0.15")
        self.lathe([(1.5, 0), (1.8, 0.1), (1.8, 0.9), (1.5, 1.0)], head + V(-0.4, 0, 2.2), UP, OR, 28)
        for k in range(5):
            a = 2 * math.pi * k / 5
            self.drum(tuple(head + V(-0.4 + 1.55 * math.cos(a), 1.55 * math.sin(a), 2.9)), 0.55, 1.6, OR, 0.08, soft=0.05, segments=16)

    def gem(self, c, r, color):
        o = self.lathe([(0.001, -r), (r * 0.8, -r * 0.25), (r * 0.8, r * 0.25), (0.001, r * 1.15)], c, UP, f"{color}|0.05|0.6", 8)
        for f in o.data.polygons:
            f.use_smooth = False

    def carmen(self):
        """Chapeau cordouan : bord plat, calotte droite, une rose sur le côté."""
        self.lathe([(9, 0.0), (18.6, 0.0), (19.3, 0.5), (19.3, 1.0), (18.6, 1.5), (11.6, 1.5), (11.4, 2.2), (11.1, 8.6), (10.6, 9.4), (9.6, 9.6), (0.001, 9.6)], AXIS, UP, "#2E2347|0.5", 80)
        self.ring(19.1, 0.75, 0.5, "#E8213F|0.4")
        self.lathe([(11.4, 1.5), (12.1, 1.7), (11.95, 4.6), (11.1, 4.8)], AXIS, UP, "#E8213F|0.35", 72)
        a = rad(-62)
        out = V(math.cos(a), math.sin(a), 0)
        c, n = AXIS + out * 13.4 + V(0, 0, 4.6), unit(out + V(0, 0, 0.55))
        side = unit(np.cross(UP, n))
        up = np.cross(n, side)
        for angle in (200, 320):
            d = side * math.cos(rad(angle)) + up * math.sin(rad(angle))
            self.feather([c, c + d * 4, c + d * 8], 2.4, "#2FA84F|0.4", tuple(n))
        for ring_, count, size, lift in ((4.3, 6, 2.9, -0.5), (2.9, 5, 2.4, 0.9), (1.4, 3, 1.8, 2.1)):
            for k in range(count):
                b = 2 * math.pi * k / count + ring_
                d = side * math.cos(b) + up * math.sin(b)
                o = self.ball(V(0, 0, 0), 1.0, ("#FF2E4F|0.45", "#E3173C|0.45")[k % 2])
                turn = np.stack([np.cross(n, d), d * 0.72 + n * 0.69, n * 0.72 - d * 0.69], 1)
                self.bend(o, lambda p, m=turn, z=size, w=c + d * ring_ * 0.72 + n * lift: (p * V(z, z * 0.86, z * 0.34)) @ m.T + w)
        self.ball(c + n * 3.0, 1.35, "#FF5A6E|0.45")

    def entertainer(self):
        """Canotier de paille, ruban rayé."""
        ripple = lambda r0, r1, z, up, n: [(r0 + (r1 - r0) * k / n, z + up * (0.28 if k % 2 else 0)) for k in range(n + 1)]
        self.lathe([(9, 0.1), *ripple(10, 18.4, 0.1, -1, 12), (19.0, 0.5), (19.0, 1.3), *ripple(18.4, 12.2, 1.7, 1, 10), *[(11.9 + 0.18 * (k % 2), 1.8 + 0.62 * k) for k in range(12)],
                    (11.4, 9.2), *ripple(10.8, 0.001, 9.4, 1, 14)], AXIS, UP, "#FFD98A|0.7", 80)
        for z0, z1, c in ((1.9, 3.4, "#E8283F|0.35"), (3.4, 4.7, "#FFF6E4|0.35"), (4.7, 6.2, "#2B4FD0|0.35")):
            self.lathe([(12.0, z0), (12.75, z0 + 0.08), (12.75, z1 - 0.08), (12.0, z1)], AXIS, UP, c, 72)
        a = rad(-88)
        out = V(math.cos(a), math.sin(a), 0)
        side = V(-out[1], out[0], 0)
        c = AXIS + out * 13.2 + V(0, 0, 4.0)
        for s_ in (-1, 1):
            self.sweep([c, c + side * s_ * 2.4 + UP * 0.9, c + side * s_ * 5.0 + UP * 1.3], [0.8, 1.9, 2.3], "#E8283F|0.35", 18, flat=0.45, flat_dir=out)
        self.ball(c + out * 0.5, 1.4, "#FFF6E4|0.35")

    def montagne(self):
        """Couronne du roi de la montagne : cristaux dressés sur un cercle d'or."""
        self.lathe([(12.3, -0.2), (13.4, -0.1), (13.7, 0.5), (13.4, 1.1), (13.2, 3.4), (13.6, 3.9), (13.3, 4.5), (12.3, 4.6)], AXIS, UP, OR, 72)
        colors = ("#22D8F0", "#FF4FC0", "#8A5BFF")
        for k in range(9):
            a = 2 * math.pi * k / 9
            out = V(math.cos(a), math.sin(a), 0)
            tall = (13.4, 10.0, 11.6)[k % 3] + 1.8 * math.cos(a)
            self.shard(AXIS + out * 12.7 + V(0, 0, 3.0), unit(UP + out * 0.12), tall, (3.5, 2.9, 3.2)[k % 3], colors[k % 3])
        for k in range(7):
            a = 0.42 * (k - 3)
            self.gem(AXIS + V(13.6 * math.cos(a), 13.6 * math.sin(a), 2.1), 1.05, colors[(k + 1) % 3])

    def shard(self, c, axis, tall, wide, color):
        o = self.lathe([(0.001, 0), (wide * 0.74, 0), (wide, tall * 0.25), (wide * 0.92, tall * 0.66), (0.001, tall)], c, axis, f"{color}|0.12|0.28", 6)
        for f in o.data.polygons:
            f.use_smooth = False

    def cancan(self):
        """Haut-de-forme violet, grande plume rose."""
        o = self.lathe([(9, 0.0), (14.4, 0.0), (16.6, 1.0), (17.4, 2.6), (16.9, 3.0), (15.2, 1.7), (11.9, 1.5), (11.2, 3), (10.8, 8), (11.8, 14.6), (12.2, 16.2), (11.6, 16.9), (0.001, 16.9)], AXIS, UP, "#7A22D0|0.28", 80)
        self.bend(o, lambda p: p + np.stack([0 * p[:, 0], 0 * p[:, 1], np.maximum(np.hypot(p[:, 0] - AXIS[0], p[:, 1] - AXIS[1]) - 12, 0) * 0.35 * (np.abs(p[:, 1] - AXIS[1]) / 14 - 0.5)], 1))
        self.lathe([(11.2, 1.6), (12.2, 1.8), (11.6, 6.0), (10.8, 6.2)], AXIS, UP, "#FFC53D|0.3", 72)
        a = rad(-70)
        root = AXIS + V(12.2 * math.cos(a), 12.2 * math.sin(a), 3.6)
        spine = sax3d.spline([root, root + V(0.4, -2.4, 6.5), root + V(-3.4, -3.4, 12.6), root + V(-10.6, -3.0, 13.0), root + V(-14.0, -2.6, 8.6)], 60)
        self.sweep(spine, np.linspace(0.5, 0.2, 60), "#FFD6EA|0.6", 10)
        for k in range(4, 60, 2):
            along = unit(spine[min(k + 1, 59)] - spine[k - 1])
            wing = unit(np.cross(along, V(0.5, -0.86, 0.1)))
            size = 4.4 * math.sin(math.pi * min(1, 0.16 + 0.8 * k / 60)) + 0.7
            for s_ in (-1, 1):
                self.sweep([spine[k], spine[k] + wing * s_ * size * 0.55 + along * size * 0.3, spine[k] + wing * s_ * size * 0.9 + along * size * 0.85], [0.75, 0.95, 0.3], ("#FF4FA3|0.8", "#FF74BC|0.8")[(k // 2) % 2], 10)
        self.gem(root + V(0.4, -0.8, 0.2), 1.6, "#3FE8F0")

    def joie(self):
        """Perruque de compositeur, bien en bataille : de grandes mèches ondulées, rejetées en arrière."""
        c, R = V(3.0, 2.0, -9.6), V(19.4, 19.8, 19.2)
        low = lambda d: -0.30 + 0.92 * max(d[0], -0.1) + 0.10 * abs(d[1])      # front dégagé, nuque couverte
        greys = ("#E9ECF6|0.6", "#C6CDE2|0.6", "#FAFBFF|0.6", "#A9B2CE|0.6")
        n = 104
        for k in range(n):
            z = 1 - 1.34 * (k + 0.5) / n
            a = 2.39996 * k
            d = V(math.sqrt(max(0, 1 - z * z)) * math.cos(a), math.sqrt(max(0, 1 - z * z)) * math.sin(a), z)
            if z < low(d):
                continue
            root = c + d * R
            back = V(-0.9, 0.55 * d[1], -0.15 - 0.5 * max(0, -d[0])) + self.rng.normal(0, 0.22, 3)
            flow = unit(back - d * np.dot(back, d))
            wild = 1.0 if d[2] > 0.25 else 0.75
            size, lift = self.rng.uniform(10.5, 16.5) * wild, self.rng.uniform(2.2, 6.0) * wild
            side = unit(np.cross(d, flow)) * self.rng.choice([-1, 1]) * self.rng.uniform(0.8, 2.2)
            pts = sax3d.spline([root - d * 1.6 - flow * 1.5, root + d * 2.3 + flow * size * 0.18, root + d * (1.6 + lift * 0.25) + flow * size * 0.5 + side, root + d * (1.4 + lift * 0.75) + flow * size * 0.82 - side * 0.6,
                                root + d * (1.4 + lift * 1.5) + flow * size + side * 0.8], 26)
            self.sweep(pts, 3.7 * np.interp(np.linspace(0, 1, 26), [0, 0.2, 0.5, 0.8, 1], [0.75, 1.0, 0.86, 0.5, 0.07]), greys[self.rng.integers(4)], 18, flat=0.72, flat_dir=d)

    def aurevoir(self):
        """Cône de fête doré, étoiles et pompon."""
        tall, wide = 21.0, 10.2
        self.lathe([(wide - 0.5, 0.0), (wide, 0.1), (wide * 0.5, tall * 0.5), (0.5, tall), (0.001, tall)], AXIS, UP, OR, 72)
        for k in range(26):
            a = 2 * math.pi * k / 26
            self.ball(AXIS + V((wide + 0.2) * math.cos(a), (wide + 0.2) * math.sin(a), 0.4), 1.7, ("#FF4F9A|0.8", "#FFFFFF|0.8")[k % 2])
        turns = np.linspace(0, 1, 90)
        self.sweep([AXIS + V((wide * (1 - t) + 0.12) * math.cos(9.5 * t * math.pi / 2 - 2.6), (wide * (1 - t) + 0.12) * math.sin(9.5 * t * math.pi / 2 - 2.6), 1.6 + (tall - 2.4) * t) for t in turns * 0.93],
                   np.linspace(1.0, 0.35, 90), "#FF3D8F|0.35", 14, flat=0.55, flat_dir=UP)
        slope = math.atan2(wide, tall)
        for t, a, r_, color in ((0.20, -1.95, 1.9, "#3FD0F0"), (0.24, -0.62, 1.9, "#8A4DFF"), (0.50, -1.35, 1.6, "#8A4DFF"), (0.46, -0.05, 1.5, "#3FD0F0"), (0.72, -0.85, 1.1, "#3FD0F0")):
            n = V(math.cos(a) * math.cos(slope), math.sin(a) * math.cos(slope), math.sin(slope))
            self.star(tuple(AXIS + V(wide * (1 - t) * math.cos(a), wide * (1 - t) * math.sin(a), tall * t) + n * 0.05), r_, f"{color}|0.3", 0.55, tuple(n))
        for k in range(46):
            d = unit(self.rng.normal(0, 1, 3))
            self.sweep([AXIS + UP * tall, AXIS + UP * tall + d * 2.4, AXIS + UP * tall + d * 4.4 - UP * 0.5], [0.5, 0.6, 0.3], ("#FF4F9A|0.8", "#FFFFFF|0.8", "#FFD23D|0.8")[k % 3], 10)

    def grace(self):
        """Auréole d'ange, qui flotte un peu penchée."""
        tilt = unit(V(0.26, -0.46, 1))
        side = unit(np.cross(tilt, V(0, 1, 0)))
        front = np.cross(tilt, side)
        c = AXIS + V(-0.6, 0, 11.6)
        ring = lambda r, up=0.0: [c + side * r * math.cos(a) + front * r * math.sin(a) + tilt * up for a in np.linspace(0, 2 * math.pi, 96, endpoint=False)]
        self.sweep(ring(11.4), 2.0, "#FFCB3D|0.2|0.55", 26, closed=True)
        self.sweep(ring(11.4, 1.75), 0.55, "#FFF3B8|0.3|1.6", 12, closed=True)

    def glory(self):
        """Bob de pêcheur, un petit poisson installé dessus."""
        o = self.lathe([(11.8, 0.4), (17.8, -3.0), (18.6, -3.0), (18.3, -2.2), (13.0, 1.2), (12.4, 2.4), (11.6, 8.8), (10.8, 9.9), (9.6, 10.2), (0.001, 10.2)], AXIS, UP, "#D9C07A|0.75", 80)

        def wave(p):
            q = p - AXIS
            r, a = np.hypot(q[:, 0], q[:, 1]), np.arctan2(q[:, 1], q[:, 0])
            p = p.copy()
            p[:, 2] += np.maximum(r - 13, 0) * (0.13 * np.sin(3 * a + 0.6) + 0.24 * np.clip(q[:, 0] / 14, 0, 1))
            return p
        self.bend(o, wave)
        self.lathe([(12.2, 1.3), (13.0, 1.5), (12.7, 4.6), (11.9, 4.8)], AXIS, UP, "#2F8F7F|0.6", 72)
        # Bouchon et hameçons piqués dans le ruban.
        for a, kind in ((-0.62, 0), (-1.28, 1), (-1.95, 0)):
            out = V(math.cos(a), math.sin(a), 0)
            p = AXIS + out * 13.2 + V(0, 0, 3.4)
            if kind:
                self.ball(p, 1.9, "#FFFFFF|0.25")
                self.lathe([(2.0, 0.0), (1.85, 0.75), (1.25, 1.5), (0.001, 1.95)], p, UP, "#FF3D4F|0.25", 28)
                self.drum(tuple(p - UP * 3.0), 0.35, 6.0, "#33306A", soft=0.1, segments=14)
            else:
                self.feather([p, p + V(-0.6, 0, 2.2), p + V(-2.0, 0, 4.4)], 1.0, "#FF7A3D|0.7", tuple(out))
                self.ball(p, 0.7, OR)
        # Le poisson : corps arqué, queue en l'air, gros œil.
        base = AXIS + V(0.8, -1.0, 15.6)
        spine = sax3d.spline([base + V(8.6, 0, 0.6), base + V(5.0, 0, -0.5), base + V(0, 0, -0.9), base + V(-5.0, 0, 0.8), base + V(-8.2, 0, 4.6)], 36)
        orange = "#FF7A1E|0.2"
        self.sweep(spine, np.interp(np.linspace(0, 1, 36), [0, 0.08, 0.3, 0.55, 0.85, 1], [1.4, 3.0, 4.5, 4.0, 1.9, 1.2]), orange, 32, flat=0.72, flat_dir=V(0, 1, 0))
        for up in (V(-2.6, 0, 5.8), V(-6.2, 0, 1.6)):
            self.sweep([spine[-1], spine[-1] + up * 0.5, spine[-1] + up], [0.9, 2.0, 1.1], "#FFB02E|0.25", 20, flat=0.35, flat_dir=V(0, 1, 0))
        self.sweep([base + V(3.6, 0, 3.2), base + V(0.6, 0, 6.4), base + V(-3.8, 0, 5.4)], [0.9, 1.9, 0.6], "#FFB02E|0.25", 18, flat=0.35, flat_dir=V(0, 1, 0))
        for k, x in enumerate((1.4, -2.2)):
            self.sweep([base + V(x + 0.25 * z, -math.sqrt(max(0.1, 1 - (z / 4.6) ** 2)) * 3.28, z - 0.7 + 0.3 * k) for z in np.linspace(-3.4, 3.4, 12)], [0.35, *[0.75] * 10, 0.35], "#FFFFFF|0.25", 12)
        self.ball(base + V(5.6, -2.5, 0.9), 1.6, "#FFFFFF|0.15")
        self.ball(base + V(6.0, -3.75, 1.0), 0.85, "#1F1B33|0.1")
        self.ball(base + V(8.9, -0.4, 0.2), 1.15, "#FF9A6A|0.3")

    def hongroise(self):
        """Toque de danseur : fourrure noire, fleurs brodées et deux grandes plumes."""
        self.lathe([(11.4, 0), (11.9, 0.5), (12.0, 5), (12.3, 11.6), (11.7, 12.5), (0.001, 12.8)], AXIS, UP, "#FFF6E6|0.6", 72)
        self.ring(12.35, 11.5, 0.75, "#E8213F|0.4")
        for k in range(30):
            a = 2 * math.pi * k / 30
            self.ball(AXIS + V(12.4 * math.cos(a), 12.4 * math.sin(a), 1.6 + 0.25 * math.sin(2.7 * k)), 2.35 + 0.2 * math.sin(1.9 * k), "#3A2A4A|0.85")
        for k in range(12):
            a = 2 * math.pi * k / 12 + 0.12
            out, side = V(math.cos(a), math.sin(a), 0), V(-math.sin(a), math.cos(a), 0)
            c = AXIS + out * 12.25 + V(0, 0, 7.3)
            if k % 2:
                for s_ in (-1, 1):
                    self.sweep([c - UP * 1.9, c + side * s_ * 0.9, c + side * s_ * 0.5 + UP * 2.2], [0.25, 0.75, 0.15], "#2FA84F|0.5", 12, flat=0.4, flat_dir=out)
                self.ball(c + UP * 2.3, 0.75, "#FFC53D|0.4")
            else:
                for j in range(6):
                    b = 2 * math.pi * j / 6
                    self.ball(c + side * 1.45 * math.cos(b) + UP * 1.45 * math.sin(b), 1.05, ("#E8213F|0.45", "#FF7A2E|0.45", "#D8328A|0.45")[(k // 2) % 3])
                self.ball(c + out * 0.5, 0.95, "#FFD23D|0.4")
        a = rad(-58)
        root = AXIS + V(12.8 * math.cos(a), 12.8 * math.sin(a), 4.2)
        for lean, tall, color in ((0.5, 25.0, "#2FB85A|0.6"), (-19.0, 17.0, "#FF5A3D|0.6")):
            self.feather([root, root + V(0.12 * lean, -0.8, tall * 0.42), root + V(0.45 * lean, -0.6, tall * 0.80), root + V(lean * 1.25, 0, tall)], 3.2, color, (math.cos(a), math.sin(a), 0), "#FFF1D0", soft=True)
        self.gem(root + V(0.5, -0.9, 0), 2.0, "#3FC8FF")

    def tournee(self):
        """Le souvenir de la tournée : une tour Eiffel dorée, sur trois étages bleu, blanc, rouge."""
        for r, z, h, color in ((13.8, -0.2, 3.5, "#E8283F"), (12.1, 3.2, 3.0, "#FFFFFF"), (10.4, 6.1, 2.8, "#2B4FD0")):
            self.lathe([(r - 1.6, z), (r - 0.4, z), (r, z + 0.4), (r, z + h - 0.7), (r - 0.7, z + h), (0.001, z + h)], AXIS, UP, f"{color}|0.45", 72)
        before = set(bpy.data.objects)
        load("villes3d", "villes-3d.py").tour_eiffel(self, AXIS[0], AXIS[1], 8.6, 25, OR, 0.42)
        # Une tour de poche : plus trapue que la vraie, pour se lire de loin.
        for o in set(bpy.data.objects) - before:
            self.bend(o, lambda p: AXIS + (p - AXIS) * V(1.6, 1.6, 1))

    def echo(self):
        """Casque de studio : un arceau crème et deux gros coussins. Il se règle sur la tête, pas sur la place des chapeaux."""
        to_hat = (Matrix.Translation((2.5, -2.5, 78.6)) @ heros3d.turned(9, -8, 0)).inverted()
        at = lambda x, y, z: V(*(to_hat @ Vector((x, y, z))))
        way = lambda d: unit(V(*(to_hat.to_3x3() @ Vector(d))))
        cream, gold, pink = "#FFF3DC|0.25", OR, "#E8308C|0.7"
        arc = lambda r, h, reach: [at(4.5, r * math.sin(a), 66.5 + h * math.cos(a)) for a in np.linspace(-reach, reach, 56)]
        self.sweep(arc(21.6, 21.4, rad(92)), 2.5, cream, 24, flat=0.5, flat_dir=way((0, 0, 1)))
        self.sweep(arc(19.4, 19.2, rad(48)), np.interp(np.linspace(0, 1, 56), [0, 0.12, 0.88, 1], [1.2, 2.9, 2.9, 1.2]), pink, 24, flat=0.6, flat_dir=way((0, 0, 1)))
        for s in (-1, 1):
            out, c = way((0, s, -0.06)), at(4.5, s * 20.0, 63.5)
            # Le coussin contre l'oreille, la coque, puis son bouton doré.
            self.lathe([(0.001, -3.4), (6.4, -3.4), (8.6, -2.6), (9.4, -0.9), (9.2, 0.6), (8.0, 1.2), (0.001, 1.2)], c, out, pink, 56)
            self.lathe([(8.6, 0.8), (9.0, 1.4), (8.8, 3.4), (7.4, 5.0), (0.001, 5.6)], c, out, cream, 56)
            self.lathe([(5.6, 4.9), (5.6, 6.3), (4.9, 6.8), (4.3, 6.3), (4.3, 5.2)], c, out, gold, 56)
            self.star(tuple(c + out * 5.9), 3.3, gold, 0.8, tuple(out))
            # Le coulisseau qui tient la coque à l'arceau.
            self.sweep([at(4.5, s * 21.4, 74.5), at(4.5, s * 22.6, 70.0), at(4.5, s * 23.4, 66.0)], 1.7, gold, 18, flat=0.55, flat_dir=out)

    def duo(self):
        """Casquette de détective : deux visières, une devant et une derrière, et un nœud qui tient les rabats."""
        tweed, line, bow = "#E09A3C|0.8", "#8E3B2A|0.8", "#7A35E0|0.45"
        R, H = 12.9, 12.2
        before = set(bpy.data.objects)
        at = lambda a, t, lift=0.0: AXIS + V((R + lift) * math.cos(t) * math.cos(a), (R + lift) * math.cos(t) * math.sin(a), 0.3 + (H + lift) * math.sin(t))
        self.lathe([(R - 1.2, -0.3), (R - 0.2, -0.3), *[((R * math.cos(t)), 0.3 + H * math.sin(t)) for t in np.linspace(0, math.pi / 2 - 0.02, 22)], (0.001, 0.3 + H)], AXIS, UP, tweed, 72)
        # Les carreaux du tissu : des lignes qui montent, d'autres qui font le tour.
        for k in range(12):
            a = math.pi * (k + 0.5) / 6
            self.sweep([at(a, t) for t in np.linspace(0.02, 1.45, 16)], np.linspace(0.42, 0.14, 16), line if k % 2 else "#FFE3B0|0.8", 10)
        for t, color in ((0.30, "#FFE3B0|0.8"), (0.62, line), (0.94, "#FFE3B0|0.8")):
            self.ring(R * math.cos(t), 0.3 + H * math.sin(t), 0.36, color)
        for s in (-1, 1):
            # La visière, bombée, qui plonge un peu.
            brim = [(11.6 * math.sin(a), 11.8 * math.cos(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 34)]
            self.plate(brim, AXIS + V(s * 9.6, 0, 1.0), V(s * 0.27, 0, 1), V(s, 0, -0.27), 1.3, "#C06A24|0.8", dome=2.2, bevel=0.45)
            self.ring(R + 0.15, 0.7, 0.8, line)
            # Le rabat d'oreille, relevé jusqu'au nœud.
            flap = [at(s * math.pi / 2, t, 0.7) for t in np.linspace(0.04, 1.30, 18)]
            self.sweep(flap, np.interp(np.linspace(0, 1, 18), [0, 0.12, 0.55, 0.9, 1], [3.6, 4.6, 4.2, 2.4, 1.4]), "#F2B45A|0.8", 26, flat=0.2, flat_dir=V(0, s * 0.8, 0.6))
        # Le nœud, tout en haut : deux boucles et deux bouts.
        top = AXIS + V(0, 0, H + 1.6)
        for s in (-1, 1):
            loop = [top, top + V(0.8, s * 3.2, 2.9), top + V(0.4, s * 6.4, 2.6), top + V(-0.3, s * 6.9, 0.4), top + V(0, s * 3.4, -0.5), top]
            self.sweep(sax3d.spline(loop, 34), np.interp(np.linspace(0, 1, 34), [0, 0.2, 0.55, 0.85, 1], [0.7, 1.5, 1.7, 1.3, 0.7]), bow, 20, flat=0.45, flat_dir=V(1, 0, 0))
            self.sweep(sax3d.spline([top, top + V(2.6, s * 2.0, -0.4), top + V(5.8, s * 3.2, -2.9)], 18), np.linspace(0.8, 1.7, 18), bow, 18, flat=0.4, flat_dir=V(0.5, 0, 1))
        self.ball(top + V(0.3, 0, 0.3), 1.75, bow)
        # Portée un peu de travers : de trois quarts, on voit ainsi les deux visières.
        turn = np.array(Matrix.Rotation(rad(34), 3, "Z"))
        for o in set(bpy.data.objects) - before:
            self.bend(o, lambda p: AXIS + (p - AXIS) @ turn.T)

    def idee(self):
        """L'ampoule des bonnes idées, vissée sur la tête, avec ses rayons."""
        z, silver = 0.4, "#D9DEEA|0.22|0|1"
        self.lathe([(10.8, z - 0.6), (11.6, z), (11.2, z + 1.4), (8.4, z + 2.8), (6.2, z + 3.4), (0.001, z + 3.6)], AXIS, UP, "#E8308C|0.4", 72)
        self.ring(11.4, z + 0.5, 0.7, OR)
        # Le culot et son pas de vis.
        self.lathe([(5.0, z + 3.0), (5.0, z + 8.4), (4.4, z + 9.2), (0.001, z + 9.2)], AXIS, UP, silver, 48)
        for k in range(3):
            self.sweep([AXIS + V(5.15 * math.cos(a), 5.15 * math.sin(a), z + 4.2 + 1.55 * k + 0.75 * a / (2 * math.pi)) for a in np.linspace(0, 2 * math.pi, 48)], 0.62, silver, 14)
        glass = [(4.4, 8.8), (4.9, 10.2), (6.6, 13.0), (8.6, 16.0), (9.4, 19.2), (8.9, 22.4), (7.0, 25.2), (4.2, 26.9), (1.8, 27.5), (0.001, 27.6)]
        t = np.linspace(0, 1, 60)
        smooth = sax3d.spline([V(r, 0, h) for r, h in glass], 60)
        self.lathe([(max(0.001, p[0]), z + p[2]) for p in smooth], AXIS, UP, "#FFCB2E|0.07|0.22", 72)
        # Le joueur regarde le canard de trois quarts : ce qui doit se lire de face se tourne vers lui.
        ahead, along, aside = V(0.90, -0.44, 0), V(0.44, 0.90, 0), V(0.78, 0.62, 0)
        widths, heights = [p[0] for p in smooth], [z + p[2] for p in smooth]
        def front(y, h, out=0.1):
            r = float(np.interp(h, heights, widths)) + out
            return AXIS + ahead * math.sqrt(max(0.0, r * r - y * y)) + along * y + UP * h
        # Le filament, en relief : il se lit même en petit.
        wire = [(-2.2, 10.6), (-3.2, 15.8), (-4.2, 20.6), (-2.0, 17.0), (0, 21.4), (2.0, 17.0), (4.2, 20.6), (3.2, 15.8), (2.2, 10.6)]
        self.sweep(sax3d.spline([front(y, h) for y, h in wire], 80), 0.85, "#E23B1E|0.4", 14)
        self.sweep(sax3d.spline([front(-4.6, 25.0), front(-7.0, 22.8), front(-7.9, 20.0)], 20), np.interp(np.linspace(0, 1, 20), [0, 0.5, 1], [0.4, 1.0, 0.4]), "#FFFFFF|0.1|0.6", 12)
        # Les rayons, autour, dans le plan que voit le joueur.
        for k in range(7):
            a = rad(-15 + 35 * k)
            way = aside * math.cos(a) + UP * math.sin(a)
            self.sweep([AXIS + UP * (z + 18.6) + way * d for d in (12.6, 13.8, 16.6, 17.8)], [0.6, 1.2, 1.2, 0.6], "#FFD23A|0.35|0.3", 14)

    def concert(self):
        """Le gramophone : la caisse en bois posée sur la tête, le disque, et le grand pavillon tourné vers le public."""
        z = 0.2
        wood, dark, red = "#B5622E|0.32", "#6E3216|0.35", "#E5324B|0.28"
        ahead, along = V(0.90, -0.44, 0), V(0.44, 0.90, 0)
        # La caisse, ronde comme la tête, et ses deux moulures dorées.
        self.lathe([(11.6, z - 0.8), (12.2, z), (12.2, z + 1.2), (10.9, z + 1.7), (10.9, z + 6.4), (11.7, z + 6.9), (11.7, z + 7.8), (0.001, z + 7.8)], AXIS, UP, wood, 72)
        self.ring(11.9, z + 1.5, 0.45, OR)
        self.ring(11.5, z + 7.7, 0.45, OR)
        for k in range(9):
            a = 2 * math.pi * k / 9
            out = V(math.cos(a), math.sin(a), 0)
            self.lathe([(1.5, -0.3), (1.5, 0.3), (0.9, 0.75), (0.001, 0.8)], AXIS + out * 10.9 + UP * (z + 4.1), out, dark, 24)
        # Le disque et son étiquette.
        self.lathe([(9.9, z + 7.8), (9.9, z + 8.6), (0.001, z + 8.6)], AXIS, UP, "#17131F|0.25", 72)
        for r in (5.2, 6.6, 8.0, 9.2):
            self.ring(r, z + 8.6, 0.13, "#4A4358|0.3")
        self.lathe([(3.4, z + 8.6), (3.4, z + 8.85), (0.001, z + 8.85)], AXIS, UP, OR, 48)
        # Le col : il part de derrière, monte, et s'ouvre en fleur.
        face = unit(ahead * 0.50 + UP * 0.42 + along * 0.72)
        throat = AXIS + UP * (z + 16.0) - along * 7.5
        start = AXIS - along * 8.6 + ahead * 3.0 + UP * (z + 7.4)
        self.lathe([(1.9, 0), (1.9, 1.3), (1.1, 1.8), (0.001, 1.8)], start, UP, OR, 32)
        neck = sax3d.spline([start + UP * 1.2, start + UP * 3.4 - along * 1.6, start + UP * 6.4 - along * 1.8, throat - face * 1.6, throat + face * 0.6], 50)
        self.sweep(neck, np.linspace(1.0, 2.1, 50), OR, 24)
        horn = [(2.0, 0), (2.7, 4.0), (3.9, 8.0), (5.7, 11.4), (8.4, 14.2), (11.4, 15.9), (12.8, 16.3)]
        out = [(float(p[0]), float(p[2])) for p in sax3d.spline([V(r, 0, k) for r, k in horn], 40)]
        inner = [(max(0.001, r - 0.45), k + 0.35) for r, k in reversed(out)]
        segments = 96
        def petals(p):
            """Huit pétales : le bord ondule, le fond reste rond."""
            d = p - throat
            k = d @ face
            flat = d - np.outer(k, face)
            r = np.linalg.norm(flat, axis=1)
            side = unit(np.cross(face, UP))
            top = np.cross(side, face)
            a = np.arctan2(flat @ top, flat @ side)
            much = np.clip((r - 4.5) / 9.0, 0, 1) ** 1.5
            wave = np.abs(np.cos(4 * a))
            return p + flat * (0.10 * much * (wave - 0.6))[:, None] - np.outer(1.2 * much * (1 - wave), face)
        self.bend(self.lathe(out, throat, face, red, segments), petals)
        self.bend(self.lathe(inner, throat, face, "#FFB92E|0.25|0.1", segments), petals)
        rim = [throat + face * 16.4 + (math.cos(a) * unit(np.cross(face, UP)) + math.sin(a) * np.cross(unit(np.cross(face, UP)), face)) * 12.8 for a in np.linspace(0, 2 * math.pi, 160, endpoint=False)]
        self.bend(self.sweep(rim, 0.5, OR, 14, closed=True), petals)
        self.lathe([(2.5, -0.5), (2.9, 0), (2.5, 0.6)], throat, face, OR, 40)
        # La manivelle, sur le côté que voit le joueur.
        hub = AXIS + along * 10.6 + ahead * 2.5 + UP * (z + 4.2)
        way = unit(along + ahead * 0.35)
        self.sweep([hub, hub + way * 3.6], 0.6, OR, 14)
        self.sweep([hub + way * 3.6, hub + way * 3.9 + UP * 4.0], 0.55, OR, 14)
        self.lathe([(0.9, 0), (1.15, 1.2), (0.9, 2.6), (0.001, 2.8)], hub + way * 3.9 + UP * 4.0, way, dark, 24)


NAMES = ("rose", "jingle", "lumiere", "trottoir", "facettes", "saints", "velours", "lac", "carmen", "montagne", "entertainer", "cancan",
         "joie", "aurevoir", "grace", "glory", "hongroise", "tournee", "echo", "duo", "idee", "concert")
FRAMES = [(name, k) for name, (_, count, _) in heros3d.LOOPS.items() for k in range(count)]
FOLDER = heros3d.HEROS / "chapeaux"
HEAVY = {"joie": 200_000, "tournee": 170_000}  # la perruque et la tour, pleines de détails, s'abîment si on les serre trop
ABOVE = 200                # pixels ajoutés au-dessus de la case de 800


def wear(hero, name):
    """Pose un chapeau sur le canard déjà en scène ; rend ses objets."""
    before = set(bpy.data.objects)
    getattr(Hats(), name)()
    pieces = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    for o in pieces:
        o.matrix_world = hero.crown @ o.matrix_world
    bpy.context.view_layer.update()
    return pieces


def raise_frame():
    """Prolonge le cadre du héros vers le haut (ABOVE) : les chapeaux hauts y tiennent même quand ils s'envolent."""
    r, cam = bpy.context.scene.render, bpy.context.scene.camera.data
    more = r.resolution_x * ABOVE / heros3d.CELL
    cam.sensor_fit, cam.shift_y = "HORIZONTAL", more / 2 / r.resolution_x
    r.resolution_y = round(r.resolution_x + more)
    bpy.context.view_layer.update()


def shoot(pieces, path):
    """Rend le chapeau seul, dans le cadre du héros prolongé ; seule la zone utile est calculée."""
    points = [o.matrix_world @ Vector(c) for o in pieces for c in o.bound_box]
    p = sax3d.project(points)
    r = bpy.context.scene.render
    r.use_border, r.use_crop_to_border = True, False
    (x0, y0), (x1, y1) = np.clip(p.min(0) - 0.015, 0, 1), np.clip(p.max(0) + 0.015, 0, 1)
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0
    sax3d.render(path)


def reserve():
    """Le canard ne se voit plus, mais il cache toujours ce qui est derrière lui."""
    raise_frame()
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.is_holdout = True


def strip(pieces):
    for o in pieces:
        bpy.data.objects.remove(o)


def sheets(names, work, samples=40):
    """Une scène par image, tous les chapeaux l'un après l'autre ; reprend où il s'était arrêté."""
    work = Path(work)
    work.mkdir(parents=True, exist_ok=True)
    for loop, k in FRAMES:
        todo = [n for n in names if not (work / f"{n}-{loop}{k}.png").exists()]
        if not todo:
            continue
        hero = heros3d.scene_of(heros3d.pose_named(f"{loop}{k}"), heros3d.CELL, samples, 0.6, dressed=False)
        reserve()
        for name in todo:
            pieces = wear(hero, name)
            shoot(pieces, work / f"{name}-{loop}{k}.png")
            strip(pieces)
        print(loop, k, flush=True)
    FOLDER.mkdir(parents=True, exist_ok=True)
    for name in names:
        images = [heros3d.clean(work / f"{name}-{loop}{k}.png") for loop, k in FRAMES]
        boxes = np.array([i.getbbox() for i in images])
        x, y = np.maximum(boxes[:, :2].min(0) - 2, 0)
        w, h = np.minimum(boxes[:, 2:].max(0) + 2, (heros3d.CELL, heros3d.CELL + ABOVE)) - (x, y)
        columns = heros3d.COLUMNS
        sheet = Image.new("RGBA", (int(columns * w), int(-(-len(images) // columns) * h)))
        for k, image in enumerate(images):
            sheet.paste(image.crop((int(x), int(y), int(x + w), int(y + h))), (int(k % columns * w), int(k // columns * h)))
        for quality in range(86, 40, -4):
            sheet.save(FOLDER / f"{name}.webp", quality=quality, alpha_quality=88, method=6)
            if (FOLDER / f"{name}.webp").stat().st_size <= HEAVY.get(name, 110_000):
                break
        record(name, int(x), int(y) - ABOVE, int(w), int(h))
        print("planche", name, int(w), int(h), quality, (FOLDER / f"{name}.webp").stat().st_size, flush=True)


def record(name, x, y, w, h):
    """Met à jour une ligne de HATS dans heros-data.ts."""
    data = sax3d.ROOT / "src" / "render" / "heros-data.ts"
    text = data.read_text()
    if heros3d.HATS_MARK not in text:
        text += (heros3d.HATS_MARK + ", par identifiant : mêmes images et même ordre que la planche du héros, 6 par ligne.\n"
                 " *  x, y : coin haut gauche par rapport à la case de 800 (y peut être négatif : le chapeau dépasse) ; width, height : case du chapeau. Écrit par tools/chapeaux-3d.py. */\n"
                 "export const HATS: Readonly<Record<string, { readonly file: string; readonly x: number; readonly y: number; readonly width: number; readonly height: number }>> = {\n};\n")
    head, tail = text.split(heros3d.HATS_MARK)
    line = f'  {name}: {{ file: "heros/chapeaux/{name}.webp", x: {x}, y: {y}, width: {w}, height: {h} }},\n'
    tail = re.sub(rf"  {name}: .*\n", "", tail)
    at = tail.rindex("};")
    data.write_text(head + heros3d.HATS_MARK + tail[:at] + line + tail[at:])


def preview(path, pose="joue1", names=NAMES, size=420):
    folder = Path(path).parent
    hero = heros3d.scene_of(heros3d.pose_named(pose), size, 12, 0.9, dressed=False)
    sax3d.render(folder / "nu.png")
    base = Image.open(folder / "nu.png").convert("RGBA")
    reserve()
    up = round(size * ABOVE / heros3d.CELL)
    sheet = Image.new("RGBA", (4 * size, -(-len(names) // 4) * (size + up)), "#3A7BD8")
    for k, name in enumerate(names):
        pieces = wear(hero, name)
        shoot(pieces, folder / "hat.png")
        strip(pieces)
        both = Image.new("RGBA", (size, size + up))
        both.paste(base, (0, up))
        both.alpha_composite(Image.open(folder / "hat.png").convert("RGBA"))
        sheet.alpha_composite(both, (k % 4 * size, k // 4 * (size + up)))
    sheet.convert("RGB").save(path)


if __name__ == "__main__":
    if sys.argv[1] == "apercu":
        preview(sys.argv[2], *(sys.argv[3:4] or ["joue1"]), *([sys.argv[4].split(",")] if len(sys.argv) > 4 else []))
    else:
        sheets(sys.argv[2].split(",") if len(sys.argv) > 2 else NAMES, sys.argv[3] if len(sys.argv) > 3 else sax3d.ROOT / "captures" / "chapeaux")
