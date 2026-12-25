#!/usr/bin/env python3
"""Modèle 3D de la trompette du jeu, calculé avec Blender, avec la lumière du sax (sax-3d.py).

Fabrique public/trompette/repos.webp : l'instrument au repos et, dessous, ses trois boutons baissés ;
et src/render/trompette-data.ts : la place des boutons dans l'image.

    pip install bpy==5.3.1 pillow                     (Python 3.13)
    python3 tools/trompette-3d.py apercu sortie.png   aperçu rapide
    python3 tools/trompette-3d.py tout                l'image du jeu

Le modèle est entièrement original, aux dimensions d'une trompette en si♭.
Unités : centimètres. x va de l'embouchure au pavillon ; z monte ; -y est la droite du musicien.
"""
import importlib.util
import math
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix
from PIL import Image

spec = importlib.util.spec_from_file_location("sax3d", Path(__file__).with_name("sax-3d.py"))
sax3d = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sax3d)
V, UP, unit = sax3d.V, sax3d.UP, sax3d.unit

X = V(1, 0, 0)
VALVES = (20.4, 23.05, 25.7)
HIGH, SIDE, TUBE = 7.6, 1.55, 0.62     # écart entre les deux étages, écart au milieu, rayon du tube
LENGTH, RIM = 48.5, 6.1                # du bord de l'embouchure au pavillon, rayon du pavillon
STROKE = 1.55                          # course d'un piston
TOP = 3.75                             # dessus du capuchon


class Trumpet(sax3d.Builder):
    def ring(self, at, axis, r, w=0.4, mat="cle"):
        self.lathe([(r - 0.1, -w), (r + 0.12, -w * 0.85), (r + 0.2, 0), (r + 0.12, w * 0.85), (r - 0.1, w)], at, axis, mat, 72)

    def build(self):
        bow = lambda cx, y, front: [V(cx + (1 if front else -1) * math.sin(a) * HIGH / 2, y, -HIGH / 2 + math.cos(a) * HIGH / 2) for a in np.linspace(0, math.pi, 48)]
        # Embouchure : bord arrondi, bol, puis la queue qui entre dans la branche.
        self.lathe([(0.001, 1.15), (0.55, 0.8), (0.83, 0.25), (0.95, 0.04), (1.15, 0.0), (1.34, 0.1), (1.38, 0.3), (1.3, 0.55), (1.22, 1.5), (0.95, 2.3), (0.62, 3.0),
                    (0.5, 3.8), (0.46, 5.0), (0.52, 8.2), (0.001, 8.2)], V(0, -SIDE, 0), X, "nickel", 96)
        self.sweep([V(6.4, -SIDE, 0), V(9.6, -SIDE, 0)], TUBE + 0.12, "cle", 48)
        for at in (6.5, 9.5):
            self.ring(V(at, -SIDE, 0), X, TUBE + 0.1, 0.22)
        # Branche d'embouchure, coulisse d'accord, retour au troisième piston.
        self.sweep([V(6.4, -SIDE, 0), *bow(35.4, -SIDE, True), V(VALVES[2] + 1, -SIDE * 0.6, -HIGH)], TUBE, "laiton", 48)
        for z in (0, -HIGH):
            self.sweep([V(29.4, -SIDE, z), V(35.0, -SIDE, z)], TUBE + 0.1, "cle", 48)
            for at in (29.4, 32.0, 35.1):
                self.ring(V(at, -SIDE, z), X, TUBE + 0.1, 0.2)
        self.rod(V(36.6, -SIDE, -0.8), V(36.6, -SIDE, -HIGH + 0.8), 0.24)
        # Pavillon : du premier piston vers l'arrière, une courbe, puis tout droit vers l'avant.
        self.sweep([V(VALVES[0] - 1, SIDE * 0.6, -HIGH), *reversed(bow(14.2, SIDE, False)), V(26, SIDE, 0)], TUBE, "laiton", 48)
        self.ring(V(14.4, SIDE, -HIGH), X, TUBE + 0.02, 0.35)
        flare = [(t, TUBE + 0.75 * t + 0.95 * t ** 3 + (RIM - TUBE - 1.7) * t ** 13) for t in np.linspace(0, 1, 110)]
        bell = [(V(24 + (LENGTH - 24) * t, SIDE, 0), X, r) for t, r in flare]
        sax3d.Sax.skin(self, bell, "laiton", 128)
        sax3d.Sax.skin(self, [(c, d, max(0.1, r - 0.09)) for c, d, r in reversed(bell)], "interieur", 128)
        self.sweep([V(LENGTH, SIDE + RIM * math.cos(a), RIM * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 128, endpoint=False)], 0.17, "cle", 20, closed=True)
        for v in VALVES:
            self.valve(v)
        for a, b in zip(VALVES, VALVES[1:]):
            for z in (0.0, -HIGH):
                self.sweep([V(a, 0, z), V(b, 0, z)], TUBE + 0.06, "cle", 36)
        self.slides()
        self.fittings()
        return self

    def valve(self, v):
        self.sweep([V(v, 0, -9.4), V(v, 0, 2.7)], 1.18, "laiton", 72)
        self.sweep([V(v, 0, -5.4), V(v, 0, -2.2)], 1.24, "cle", 72)
        for z, w in ((2.75, 0.36), (-9.45, 0.4)):
            self.ring(V(v, 0, z), UP, 1.2, w)
        # Capuchons du haut et du bas.
        self.lathe([(1.24, 0), (1.3, 0.12), (1.26, 0.45), (1.0, 0.72), (0.45, 0.82), (0.001, 0.82)], V(v, 0, 2.95), UP, "cle", 72)
        self.lathe([(1.26, 0), (1.32, 0.15), (1.2, 0.6), (0.75, 0.95), (0.4, 1.05), (0.34, 1.35), (0.001, 1.4)], V(v, 0, -9.7), -UP, "cle", 72)
        # Tige et bouton : ce qui descend.
        self.group = f"p{VALVES.index(v) + 1}"
        self.rod(V(v, 0, TOP - STROKE), V(v, 0, 6.0), 0.27, "nickel")
        self.lathe([(0.3, -0.42), (0.86, -0.2), (0.95, 0.05), (0.93, 0.28), (0.8, 0.36)], V(v, 0, 6.2), UP, "cle", 72)
        self.lathe([(0.8, 0.34), (0.74, 0.44), (0.4, 0.5), (0.001, 0.52)], V(v, 0, 6.2), UP, "nacre", 72)
        self.group = None

    def slides(self):
        """Coulisses des trois pistons : la première vers l'arrière, la deuxième vers nous, la troisième vers l'avant."""
        for v, way, reach, z in ((VALVES[0], -1, 3.0, -3.0), (VALVES[2], 1, 6.2, -3.4)):
            u = [V(v + way * (reach + math.sin(a) * 1.05), 0, z - 1.05 + math.cos(a) * 1.05) for a in np.linspace(0, math.pi, 24)]
            self.sweep([V(v, 0, z), *u, V(v, 0, z - 2.1)], 0.6, "laiton", 36)
            for level in (z, z - 2.1):
                self.sweep([V(v + way * 1.2, 0, level), V(v + way * reach * 0.82, 0, level)], 0.7, "cle", 36)
                self.ring(V(v + way * reach * 0.82, 0, level), X, 0.68, 0.18)
        v = VALVES[1]
        self.sweep([V(v - 0.75, -1.0, -4.6), *[V(v - 0.75 * math.cos(a), -2.2 - 0.75 * math.sin(a), -4.6) for a in np.linspace(0, math.pi, 20)], V(v + 0.75, -1.0, -4.6)], 0.56, "cle", 36)

    def fittings(self):
        circle = lambda c, r, u, w: [c + u * r * math.cos(a) + w * r * math.sin(a) for a in np.linspace(0, 2 * math.pi, 48, endpoint=False)]
        # Anneau du troisième piston, crochet du petit doigt, crochet du pouce.
        self.sweep(circle(V(VALVES[2] + 4.4, 0, -1.45), 1.2, X, UP), 0.17, "cle", 16, closed=True)
        self.sweep(sax3d.spline([V(28.3, -SIDE, 0.6), V(28.7, -SIDE, 1.9), V(30.0, -SIDE, 2.5), V(31.1, -SIDE, 1.9), V(31.3, -SIDE, 1.0)], 40), 0.2, "cle", 16)
        self.sweep(sax3d.spline([V(VALVES[0] - 1.1, 0, -5.4), V(VALVES[0] - 2.3, 0, -5.9), V(VALVES[0] - 2.5, 0, -7.0), V(VALVES[0] - 1.6, 0, -7.4)], 30), 0.18, "cle", 14)
        # Entretoises entre la branche d'embouchure et le pavillon.
        for at in (13.0, 30.6):
            self.rod(V(at, -SIDE + 0.4, 0), V(at, SIDE - 0.4, 0), 0.22)
            for y in (-SIDE + 0.6, SIDE - 0.6):
                self.ball(V(at, y, 0), 0.42)
        # Clé d'eau, au bout de la coulisse d'accord.
        self.rod(V(37.2, -SIDE - 0.7, -HIGH + 0.5), V(33.4, -SIDE - 0.8, -HIGH + 0.4), 0.16)
        self.lathe([(0.45, 0), (0.45, 0.4), (0.001, 0.45)], V(37.4, -SIDE - 0.2, -HIGH + 1.0), V(0.6, 0, -1), "cle", 32)


WIDTH_CM, HEIGHT_CM = 53.0, 20.8


def scene(width, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sax3d.CAMERA_PHI, sax3d.CAMERA_TILT = 74, 11
    sax3d.HEIGHT_CM, sax3d.ASPECT = HEIGHT_CM, WIDTH_CM / HEIGHT_CM
    right = V(math.sin(math.radians(74)), math.cos(math.radians(74)), 0)
    sax3d.CENTRE_U, sax3d.CENTRE_Z = float(np.dot(V(LENGTH / 2 + 0.7, 0, 0), right)), -2.5
    trumpet = Trumpet(sax3d.make_materials()).build()
    sax3d.setup_scene(round(width * HEIGHT_CM / WIDTH_CM), samples)
    bpy.context.view_layer.update()
    return trumpet


def press(trumpet, amount):
    for name in ("p1", "p2", "p3"):
        for o in trumpet.groups[name]:
            o.matrix_world = Matrix.Translation((0, 0, -STROKE * amount))


#: Largeur de l'image du jeu, et place gardée au-dessus des capuchons pour chaque bouton.
SIZE = 1500


def everything():
    folder = sax3d.ROOT / "public" / "trompette"
    folder.mkdir(parents=True, exist_ok=True)
    trumpet = scene(SIZE, 160)
    with tempfile.TemporaryDirectory() as work:
        for name, amount in (("repos", 0), ("bas", 1)):
            press(trumpet, amount)
            sax3d.render(Path(work) / f"{name}.png")
        rest, down = (Image.open(Path(work) / f"{name}.png").convert("RGBA") for name in ("repos", "bas"))
    w, h = rest.size
    at = lambda points: sax3d.project(points) * [w, h]
    caps, sunk = at([(v, 0, 6.7) for v in VALVES]), at([(v, 0, 6.7 - STROKE) for v in VALVES])
    half = (caps[1][0] - caps[0][0]) / 2
    # Rien d'autre que les boutons ne change au-dessus des capuchons : chaque bouton a sa bande, à échanger.
    top, low = round(min(caps[:, 1]) - half * 1.2), round(min(at([(v, 0, TOP - 0.75) for v in VALVES])[:, 1]))
    left, right = round(caps[0][0] - half), round(caps[2][0] + half)
    sheet = Image.new("RGBA", (w, h + low - top))
    sheet.paste(rest, (0, 0))
    sheet.paste(down.crop((left, top, right, low)), (left, h))
    pixels = np.asarray(sheet).copy()
    pixels[pixels[..., 3] < 3] = 0
    Image.fromarray(pixels).save(folder / "repos.webp", quality=86, alpha_quality=92, method=6)
    mouth, bell = at([(0, -SIDE, 0), (LENGTH, SIDE, 0)])
    show = lambda p: "{ x: %d, y: %d }" % tuple(round(float(v)) for v in p)
    (sax3d.ROOT / "src" / "render" / "trompette-data.ts").write_text("\n".join([
        "/** L'image de la trompette, en pixels. Écrit par tools/trompette-3d.py : ne pas modifier à la main. */",
        "export const TRUMPET = {",
        '  file: "trompette/repos.webp",', f"  width: {w}, height: {h},",
        "  /** La bande des boutons, et la même, boutons baissés, sous l'instrument. */",
        f"  top: {top}, low: {low}, left: {left}, right: {right},",
        "  /** Dessus de chaque bouton, levé puis baissé. */",
        f"  up: [{', '.join(show(p) for p in caps)}],", f"  down: [{', '.join(show(p) for p in sunk)}],",
        f"  mouth: {show(mouth)}, bell: {show(bell)},", "} as const;", ""]))


if __name__ == "__main__":
    if sys.argv[1] == "apercu":
        press(scene(int(sys.argv[3]) if len(sys.argv) > 3 else 700, 24), 0)
        sax3d.render(sys.argv[2])
    else:
        everything()
