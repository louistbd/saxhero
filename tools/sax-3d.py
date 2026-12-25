#!/usr/bin/env python3
"""Modèle 3D du sax alto du jeu, calculé avec Blender.

Fabrique public/sax/ : l'instrument au repos, puis une petite image par clé enfoncée, et
src/render/sax-data.ts : la place exacte de chaque clé dans l'image.

    pip install bpy==5.3.1 pillow scipy        (Python 3.13)
    python3 tools/sax-3d.py apercu sortie.png  aperçu rapide
    python3 tools/sax-3d.py tout               toutes les images du jeu

Le modèle est entièrement original. Proportions relevées sur des photographies d'altos.
Unités : centimètres. z monte ; x va du musicien vers le pavillon ; -y est la droite du musicien.
Un angle `phi` tourne autour du corps : 0 = vers le pavillon, 90 = droite du musicien, 180 = dos.
"""
import math
import os
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent.parent
V = lambda *a: np.array(a, dtype=float)
UP = V(0, 0, 1)
rad = math.radians


def unit(v):
    return v / np.linalg.norm(v)


def around(phi):
    return V(math.cos(rad(phi)), -math.sin(rad(phi)), 0)


# --------------------------------------------------------------------- matières

def material(name, color, metallic=1.0, roughness=0.2, coat=0.0, bump=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = roughness
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.05
    if bump:
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 3
        node = nodes.new("ShaderNodeBump")
        node.inputs["Strength"].default_value = bump
        node.inputs["Distance"].default_value = 0.1
        links.new(noise.outputs[0], node.inputs["Height"])
        links.new(node.outputs[0], b.inputs["Normal"])
    return m


def pearl_material():
    m = material("nacre", (0.86, 0.84, 0.80), 0, 0.16, 0.8)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 1.1
    noise.inputs["Distortion"].default_value = 2.5
    ramp = nodes.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.32, (0.80, 0.72, 0.76, 1)
    e[1].position, e[1].color = 0.70, (0.72, 0.84, 0.82, 1)
    mid = e.new(0.5)
    mid.color = (0.92, 0.90, 0.86, 1)
    links.new(noise.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], b.inputs["Base Color"])
    return m


def make_materials():
    return {
        "laiton": material("laiton", (0.90, 0.64, 0.28), 1, 0.13, bump=0.012),
        "cle": material("cle", (0.91, 0.67, 0.32), 1, 0.16),
        "interieur": material("interieur", (0.86, 0.59, 0.24), 1, 0.34),
        "nickel": material("nickel", (0.80, 0.76, 0.68), 1, 0.2),
        "nacre": pearl_material(),
        "ebonite": material("ebonite", (0.012, 0.012, 0.015), 0, 0.22, 0.6),
        "liege": material("liege", (0.55, 0.33, 0.16), 0, 0.8, bump=0.3),
        "cuir": material("cuir", (0.42, 0.17, 0.07), 0, 0.6),
        "anche": material("anche", (0.78, 0.60, 0.32), 0, 0.5),
        "gravure": material("gravure", (0.30, 0.15, 0.04), 1, 0.5),
        "feutre": material("feutre", (0.45, 0.05, 0.05), 0, 0.9),
    }


# --------------------------------------------------------------------- volumes

class Builder:
    """Range les objets : décor fixe, ou parties mobiles d'une clé."""

    def __init__(self, materials):
        self.materials = materials
        self.group = None
        self.groups = {}

    def add(self, vertices, faces, mat, smooth=True, bevel=0.0):
        mesh = bpy.data.meshes.new("m")
        mesh.from_pydata([tuple(map(float, v)) for v in vertices], [], faces)
        mesh.validate()
        mesh.materials.append(self.materials[mat])
        o = bpy.data.objects.new(self.group or "decor", mesh)
        bpy.context.scene.collection.objects.link(o)
        if smooth:
            mesh.shade_smooth()
        if bevel:
            mod = o.modifiers.new("b", "BEVEL")
            mod.width, mod.segments, mod.limit_method = bevel, 3, "ANGLE"
            o.modifiers.new("n", "WEIGHTED_NORMAL")
        self.groups.setdefault(self.group, []).append(o)
        return o

    # Balayage d'une section ronde (ou aplatie) le long d'une ligne.
    def sweep(self, points, radii, mat="cle", segments=20, closed=False, caps=True, flat=None, flat_dir=None):
        pts = [np.asarray(p, float) for p in points]
        n = len(pts)
        radii = np.broadcast_to(radii, n)
        tangents = []
        for i in range(n):
            a = pts[(i - 1) % n] if closed or i > 0 else pts[i]
            b = pts[(i + 1) % n] if closed or i < n - 1 else pts[i]
            tangents.append(unit(b - a))
        ref = V(0, 1, 0) if flat_dir is None else np.asarray(flat_dir, float)
        if abs(np.dot(ref, tangents[0])) > 0.95:
            ref = V(1, 0, 0)
        normal = unit(ref - np.dot(ref, tangents[0]) * tangents[0])
        vertices, faces = [], []
        for i in range(n):
            t = tangents[i]
            if flat_dir is not None and abs(np.dot(unit(flat_dir), t)) < 0.98:
                normal = unit(flat_dir - np.dot(flat_dir, t) * t)
            else:
                normal = unit(normal - np.dot(normal, t) * t)
            side = np.cross(t, normal)
            for s in range(segments):
                a = 2 * math.pi * s / segments
                r = radii[i]
                vertices.append(pts[i] + normal * math.cos(a) * r * (flat or 1) + side * math.sin(a) * r)
        rings = n if closed else n - 1
        for i in range(rings):
            for s in range(segments):
                j = (i + 1) % n
                k = (s + 1) % segments
                faces.append((i * segments + s, i * segments + k, j * segments + k, j * segments + s))
        if caps and not closed:
            faces.append(tuple(reversed(range(segments))))
            faces.append(tuple((n - 1) * segments + s for s in range(segments)))
        return self.add(vertices, faces, mat)

    def rod(self, a, b, r, mat="cle"):
        o = self.sweep([a, b], r, mat, 16)
        return o

    def ball(self, p, r, mat="cle"):
        return self.lathe([(math.sin(t) * r, math.cos(t) * r) for t in np.linspace(math.pi, 0, 15)], p, UP, mat, 24)

    # Pièce tournée : profil (rayon, hauteur) autour d'un axe.
    def lathe(self, profile, origin, axis, mat="cle", segments=56, squash=1.0, squash_dir=None):
        axis = unit(np.asarray(axis, float))
        ref = UP if squash_dir is None else np.asarray(squash_dir, float)
        if abs(np.dot(ref, axis)) > 0.95:
            ref = V(1, 0, 0)
        a = unit(ref - np.dot(ref, axis) * axis)
        b = np.cross(axis, a)
        vertices, faces = [], []
        for r, h in profile:
            for s in range(segments):
                t = 2 * math.pi * s / segments
                vertices.append(origin + axis * h + a * math.cos(t) * r + b * math.sin(t) * r * squash)
        for i in range(len(profile) - 1):
            for s in range(segments):
                k = (s + 1) % segments
                faces.append((i * segments + s, i * segments + k, (i + 1) * segments + k, (i + 1) * segments + s))
        return self.add(vertices, faces, mat)

    # Plaque découpée, légèrement bombée.
    def plate(self, outline, origin, normal, up, thickness=0.22, mat="cle", dome=0.0, bevel=0.07):
        normal = unit(np.asarray(normal, float))
        up = unit(up - np.dot(up, normal) * normal)
        side = np.cross(up, normal)
        pts = resample(np.array(outline, float), 72)
        n = len(pts)
        centre = pts.mean(axis=0)
        reach = np.abs(pts - centre).max()
        rings = [1.0, 0.8, 0.55, 0.28]
        vertices, faces = [], []

        def put(q, h):
            d = np.linalg.norm(q - centre) / reach
            vertices.append(origin + side * q[0] + up * q[1] + normal * (h - dome * d * d))
        for q in pts:
            put(q, 0)
        for f in rings:
            for q in pts:
                put(centre + (q - centre) * f, thickness)
        put(centre, thickness)
        faces.append(tuple(reversed(range(n))))
        for layer in range(len(rings)):
            for s in range(n):
                k = (s + 1) % n
                faces.append((layer * n + s, layer * n + k, (layer + 1) * n + k, (layer + 1) * n + s))
        last = len(rings) * n
        for s in range(n):
            faces.append((last + s, last + (s + 1) % n, len(vertices) - 1))
        return self.add(vertices, faces, mat, bevel=bevel)


def resample(pts, count):
    """Points régulièrement espacés sur un contour fermé : évite les plis sur les plaques bombées."""
    closed = np.vstack([pts, pts[:1]])
    lengths = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(closed, axis=0), axis=1))])
    at = np.linspace(0, lengths[-1], count, endpoint=False)
    return np.stack([np.interp(at, lengths, closed[:, k]) for k in (0, 1)], axis=1)


def rounded(w, h, r, steps=7):
    """Rectangle arrondi, sens direct."""
    out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(steps):
            a = rad(a0 + 90 * i / (steps - 1))
            out.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return out


def drop(length, wide, narrow, steps=14):
    """Goutte : large en bas, étroite en haut."""
    out = []
    top, bottom = length / 2 - narrow, -length / 2 + wide
    for i in range(steps):
        a = rad(180 * i / (steps - 1))
        out.append((math.cos(a) * narrow, top + math.sin(a) * narrow))
    for i in range(steps):
        a = rad(180 + 180 * i / (steps - 1))
        out.append((math.cos(a) * wide, bottom + math.sin(a) * wide))
    return out


def spline(points, count):
    """Courbe lisse passant par les points (Catmull-Rom centripète simplifié)."""
    p = [np.asarray(q, float) for q in points]
    p = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]
    out = []
    spans = len(p) - 3
    for i in range(count):
        t = i / (count - 1) * spans
        k = min(int(t), spans - 1)
        f = t - k
        a, b, c, d = p[k:k + 4]
        out.append(0.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return out


# --------------------------------------------------------------------- instrument

TOP, JOINT = 57.0, 8.6
BOW = 4.15
BELL_X = 2 * BOW
CAMERA_PHI = 55.0
CAMERA_TILT = 6


def body_radius(z):
    return 1.3 + (3.0 - 1.3) * (TOP - z) / (TOP - JOINT)


def bell_axis(t):
    """Axe du pavillon, de la culasse (0) au bord (1)."""
    p = [V(BELL_X, 0, JOINT), V(BELL_X, 0, 16.5), V(BELL_X + 0.35, 0, 22.5), V(BELL_X + 3.1, 0, 28.0)]
    u = 1 - t
    point = u ** 3 * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t ** 3 * p[3]
    slope = 3 * (u * u * (p[1] - p[0]) + 2 * u * t * (p[2] - p[1]) + t * t * (p[3] - p[2]))
    return point, unit(slope)


def bell_radius(t):
    return 3.4 + 0.75 * t + 0.2 * t ** 3 + 2.15 * t ** 9


class Sax(Builder):
    def __init__(self, materials):
        super().__init__(materials)
        #: clé → [(objets, pivot, axe, angle)] ; et objets qui forment la touche elle-même.
        self.moves = {}
        self.touches = {}

    # ---- repères
    def at(self, phi, z, lift=0.0):
        return around(phi) * (body_radius(z) + lift) + V(0, 0, z)

    # ---- pièces de mécanique
    def post(self, phi, z, lift=0.75, r=0.17):
        self.lathe([(0.42, -0.1), (0.42, 0.06), (0.2, 0.14), (0.13, 0.25), (0.13, lift)], self.at(phi, z), around(phi), segments=24)
        self.ball(self.at(phi, z, lift), 0.27)

    def cup(self, centre, normal, r, thickness=0.24):
        """Tampon : cuvette de laiton et cuir dessous."""
        self.lathe([(0, 0), (r * 0.93, 0), (r * 0.93, -0.17), (0, -0.17)], centre, normal, "cuir")
        self.lathe([(r * 0.9, 0), (r, 0.0), (r * 1.01, thickness * 0.55), (r * 0.965, thickness), (r * 0.80, thickness * 1.25),
                    (r * 0.74, thickness * 1.12), (r * 0.4, thickness * 1.3), (0.001, thickness * 1.4)], centre, normal)

    def chimney(self, foot, normal, r, height):
        self.lathe([(r * 0.86, -0.7), (r * 0.86, height), (r * 0.9, height + 0.02), (r * 0.78, height), (r * 0.74, height - 0.05),
                    (r * 0.74, height - 0.25), (0.001, height - 0.3)], foot, normal, "laiton")

    def pearl(self, centre, normal, r):
        """Nacre sertie : bague de laiton et pastille creusée."""
        self.lathe([(0, -0.34), (r * 0.5, -0.32), (r * 0.98, -0.12), (r * 1.1, 0.06), (r * 1.1, 0.16), (r * 1.03, 0.2), (r * 0.98, 0.15)], centre, normal)
        self.lathe([(r * 0.99, 0.1), (r * 0.97, 0.2), (r * 0.86, 0.225), (r * 0.5, 0.17), (0.001, 0.145)], centre, normal, "nacre")

    # ---- parties mobiles
    def begin(self, key):
        self.group = key
        self.mark = len(self.groups.get(key, []))

    def touch(self, *objects):
        self.touches.setdefault(self.group, []).extend(objects)

    def slide(self, direction, distance):
        """Ferme un groupe : glissera tout droit."""
        self.moves.setdefault(self.group, []).append((self.groups[self.group][self.mark:], None, unit(np.asarray(direction, float)), distance))
        self.group = None

    def end(self, pivot, axis, point, direction, distance):
        """Ferme un groupe : tournera autour de `axis` pour amener `point` de `distance` vers `direction`."""
        objects = self.groups[self.group][self.mark:]
        axis = unit(np.asarray(axis, float))
        arm = np.asarray(point, float) - pivot
        swing = np.cross(axis, arm)
        gain = float(np.dot(swing, unit(np.asarray(direction, float))))
        self.moves.setdefault(self.group, []).append((objects, pivot, axis, float(np.clip(distance / gain, -0.3, 0.3))))
        self.group = None

    # ---- construction
    def build(self):
        self.tubes()
        self.neck()
        self.mouthpiece()
        self.stacks()
        self.palm_keys()
        self.side_keys()
        self.left_table()
        self.right_pinky()
        self.bell_keys()
        self.octave()
        self.fittings()
        self.engraving()
        return self

    def tubes(self):
        rows = []
        for z in np.linspace(TOP, JOINT, 60):
            rows.append((V(0, 0, z), V(0, 0, -1), body_radius(z)))
        for i in range(1, 60):
            a = math.pi * i / 60
            centre = V(BOW - math.cos(a) * BOW, 0, JOINT - math.sin(a) * BOW)
            rows.append((centre, V(math.sin(a), 0, -math.cos(a)), 3.0 + 0.4 * i / 60))
        for t in np.linspace(0, 1, 110):
            p, d = bell_axis(t)
            rows.append((p, d, bell_radius(t)))
        self.skin(rows, "laiton")
        inside = []
        for t in np.linspace(1, 0.05, 80):
            p, d = bell_axis(t)
            inside.append((p, d, bell_radius(t) - 0.07))
        self.skin(inside, "interieur")
        p, d = bell_axis(1)
        a, b = unit(np.cross(d, V(0, 1, 0))), V(0, 1, 0)
        r = bell_radius(1)
        self.sweep([p + (a * math.cos(t) + b * math.sin(t)) * r for t in np.linspace(0, 2 * math.pi, 120, endpoint=False)], 0.16, "laiton", 14, closed=True)
        # Bagues : culasse, haut du corps.
        for dz, w in ((-0.55, 0.10), (-0.18, 0.12), (0.18, 0.12), (0.55, 0.10)):
            self.band(V(0, 0, JOINT + dz), UP, body_radius(JOINT + dz), w)
            self.band(V(BELL_X, 0, JOINT + 0.2 + dz), UP, 3.44, w)
        self.lathe([(1.3, -2.6), (1.5, -2.5), (1.52, -0.2), (1.66, -0.1), (1.66, 0.2), (1.5, 0.3), (1.2, 0.3)], V(0, 0, TOP), UP, "laiton")

    def band(self, centre, axis, r, w):
        self.lathe([(r - 0.05, -w), (r + 0.05, -w), (r + 0.09, 0), (r + 0.05, w), (r - 0.05, w)], centre, axis, "laiton", 72)

    def skin(self, rows, mat, segments=112):
        vertices, faces = [], []
        for p, d, r in rows:
            a = unit(np.cross(V(0, 1, 0), d))
            for s in range(segments):
                t = 2 * math.pi * s / segments
                vertices.append(p + (a * math.cos(t) + V(0, 1, 0) * math.sin(t)) * r)
        for i in range(len(rows) - 1):
            for s in range(segments):
                k = (s + 1) % segments
                faces.append((i * segments + s, i * segments + k, (i + 1) * segments + k, (i + 1) * segments + s))
        return self.add(vertices, faces, mat)

    NECK = [(0, 57.0), (0, 59.3), (-0.75, 61.7), (-2.9, 63.35), (-6.0, 63.75), (-9.4, 63.35), (-12.6, 62.75)]

    def neck_line(self, count=90):
        return spline([V(x, 0, z) for x, z in self.NECK], count)

    def neck(self):
        line = self.neck_line()
        radii = np.interp(np.linspace(0, 1, len(line)), [0, 0.25, 0.6, 1], [1.24, 1.16, 0.93, 0.66])
        self.sweep(line, radii, "laiton", 48)
        self.lathe([(1.2, -0.2), (1.42, -0.1), (1.46, 0.5), (1.36, 0.75), (1.2, 0.8)], V(0, 0, TOP + 0.3), UP, "laiton")
        # Liège au bout, bague.
        end = line[-1]
        d = unit(line[-1] - line[-4])
        self.rod(end - d * 1.4, end + d * 0.6, 0.82, "liege")
        self.band(end - d * 1.5, d, 0.74, 0.14)
        # Vis de serrage.
        self.rod(V(0, 0, TOP - 1.2) + around(-35) * 1.4, V(0, 0, TOP - 1.2) + around(-35) * 2.7, 0.13)
        self.lathe([(0, 0), (0.42, 0.02), (0.45, 0.12), (0.42, 0.24), (0, 0.26)], V(0, 0, TOP - 1.2) + around(-35) * 2.6, around(-35))

    def mouthpiece(self):
        line = self.neck_line()
        d = unit(line[-1] - line[-4])
        o = line[-1] - d * 0.4
        up = unit(np.cross(V(0, 1, 0), d))
        up = up if up[2] > 0 else -up
        # Sections : distance, demi-hauteur au-dessus et en dessous de l'axe, demi-largeur.
        rows = [(0, 1.02, 1.02, 1.02), (0.12, 1.1, 1.1, 1.1), (0.55, 1.1, 1.1, 1.1), (0.65, 1.03, 1.03, 1.03), (2.6, 1.14, 1.14, 1.14),
                (4.6, 1.16, 1.14, 1.16), (5.3, 0.98, 1.12, 1.12), (6.3, 0.52, 1.08, 1.04), (7.4, 0.02, 1.02, 0.95), (8.25, -0.45, 0.95, 0.86), (8.5, -0.62, 0.88, 0.8)]
        seg = 40
        vertices, faces = [], []
        for dist, top, bottom, wide in rows:
            for s in range(seg):
                a = 2 * math.pi * s / seg
                c = math.cos(a)
                h = c * top if c > 0 else c * bottom
                if top < 0 and c > 0:
                    h = -c * -top - (1 - c) * 0
                vertices.append(o + d * dist + up * h + V(0, 1, 0) * math.sin(a) * wide)
        for i in range(len(rows) - 1):
            for s in range(seg):
                k = (s + 1) % seg
                faces.append((i * seg + s, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + s))
        faces.append(tuple(range(seg)))
        faces.append(tuple((len(rows) - 1) * seg + s for s in range(seg)))
        self.add(vertices, faces, "ebonite", bevel=0.04)
        # Anche dessous, ligature à deux vis.
        self.sweep([o + d * 2.4 - up * 1.12, o + d * 5 - up * 1.12, o + d * 7.4 - up * 1.0, o + d * 8.45 - up * 0.86], [0.62, 0.68, 0.7, 0.62], "anche", 20, flat=0.22, flat_dir=up)
        self.lathe([(1.18, 0), (1.25, 0.02), (1.25, 2.1), (1.18, 2.12)], o + d * 2.7, d, "cle")
        for dist in (2.78, 4.72):
            self.band(o + d * dist, d, 1.24, 0.1)
        for dist in (3.15, 4.35):
            p = o + d * dist - up * 1.3
            self.rod(p - V(0, 0.55, 0), p + V(0, 0.55, 0), 0.2)
            self.rod(p, p - V(0, 1.15, 0) - up * 0.1, 0.12)
            self.lathe([(0, 0), (0.3, 0), (0.34, 0.12), (0.3, 0.3), (0, 0.32)], p - V(0, 1.1, 0), V(0, -1, 0))

    # Doigts principaux ------------------------------------------------------------
    def stack_key(self, key, phi, z, r, rod_phi, rod_lift, gap, pearl=None, arm_z=0.0):
        """Tampon ouvert au repos, porté par un bras depuis une tringle ; nacre éventuelle."""
        n = around(phi)
        foot = self.at(phi, z)
        self.group = None
        self.chimney(foot, n, r, 0.28)
        lift = 0.28 + 0.17 + gap
        pivot = self.at(rod_phi, z, rod_lift)
        self.group, mark = key, len(self.groups.get(key, []))
        self.mark = mark
        centre = foot + n * lift
        self.cup(centre, n, r)
        # Tube de la clé sur la tringle, et bras en arête sur la cuvette.
        self.rod(pivot + V(0, 0, arm_z - 0.8), pivot + V(0, 0, arm_z + 0.8), 0.27)
        crest = centre + n * 0.42
        self.sweep([pivot + V(0, 0, arm_z), pivot * 0.35 + crest * 0.65 + n * 0.18 + V(0, 0, arm_z * 0.4), crest + n * 0.02, crest + (crest - pivot) * 0.18 - n * 0.06],
                   [0.24, 0.2, 0.17, 0.07], flat=0.8, flat_dir=n)
        if pearl:
            p_phi, p_z, p_lift, p_r, face = pearl
            p = self.at(p_phi, p_z, p_lift)
            pn = unit(around(face) + V(0, 0, 0.06))
            self.sweep([crest - n * 0.1, (crest + p) / 2 - pn * 0.25, p - pn * 0.28], [0.24, 0.26, 0.3])
            before = len(self.groups[key])
            self.pearl(p, pn, p_r)
            self.touch(*self.groups[key][before:])
        self.end(pivot, UP, centre, -n, gap)

    def stacks(self):
        upper, lower = 72, -12
        # Main gauche. Les nacres regardent un peu plus vers nous que sur un vrai sax, pour rester lisibles.
        self.stack_key("g1", 24, 43.9, 0.95, upper, 0.85, 0.78, pearl=(8, 43.6, 1.75, 1.0, 32))
        self.stack_key("g2", 24, 39.5, 1.12, upper, 0.85, 0.78, pearl=(8, 39.3, 1.8, 1.0, 32))
        self.stack_key("g3", 24, 35.6, 1.2, upper, 0.85, 0.78, pearl=(7, 36.25, 1.85, 1.0, 32))
        self.bis(upper)
        # Tampons que le mécanisme ferme tout seul : ils restent fixes ici.
        for z, r, phi in ((47.6, 0.8, 26), (31.9, 1.28, 24), (28.0, 1.38, 24)):
            self.fixed_cup(phi, z, r, upper, 0.85, 0.35)
        # Main droite.
        self.stack_key("d1", 26, 20.9, 1.62, lower, 0.95, 0.9, pearl=(56, 20.6, 1.75, 1.0, 50))
        self.stack_key("d2", 26, 16.9, 1.72, lower, 0.95, 0.9, pearl=(56, 16.8, 1.75, 1.0, 50))
        self.stack_key("d3", 26, 12.6, 1.82, lower, 0.95, 0.9, pearl=(56, 13.0, 1.75, 1.0, 50))
        self.fixed_cup(26, 24.6, 1.52, lower, 0.95, 0.4)

        # Tringles des deux mains et leurs colonnettes.
        for phi, lift, z0, z1, zs in (
            (upper, 0.85, 26.6, 49.6, (26.6, 33.8, 37.6, 41.6, 45.8, 49.6)),
            (lower, 0.95, 10.6, 26.8, (10.6, 14.8, 18.9, 22.8, 26.8)),
        ):
            self.group = None
            self.rod(self.at(phi, z0, lift), self.at(phi, z1, lift), 0.19)
            for z in zs:
                self.post(phi, z, lift)

    def bis(self, rod_phi):
        pivot = self.at(rod_phi, 41.6, 0.85)
        self.begin("bis")
        p = self.at(14, 41.42, 1.8)
        n = unit(around(34) + V(0, 0, 0.04))
        self.sweep([pivot, self.at(45, 41.5, 1.35), p - n * 0.3], [0.2, 0.2, 0.26])
        before = len(self.groups["bis"])
        self.pearl(p, n, 0.74)
        self.touch(*self.groups["bis"][before:])
        self.end(pivot, UP, p, -n, 0.75)

    def fixed_cup(self, phi, z, r, rod_phi, rod_lift, gap):
        self.group = None
        n = around(phi)
        foot = self.at(phi, z)
        self.chimney(foot, n, r, 0.28)
        centre = foot + n * (0.45 + gap)
        self.cup(centre, n, r)
        pivot = self.at(rod_phi, z, rod_lift)
        crest = centre + n * 0.42
        self.rod(pivot - V(0, 0, 0.7), pivot + V(0, 0, 0.7), 0.27)
        self.sweep([pivot, pivot * 0.35 + crest * 0.65 + n * 0.18, crest, crest + (crest - pivot) * 0.18 - n * 0.06], [0.24, 0.2, 0.17, 0.07], flat=0.8, flat_dir=n)

    # Paume gauche : trois gouttes bombées, de l'autre côté du haut du corps ---------
    def palm_keys(self):
        for key, z, pad_z, pad_phi, phi in (("paumeFa", 53.0, 55.0, -30, -62), ("paumeRe", 50.0, 51.8, -40, -58), ("paumeMib", 46.9, 48.6, -50, -60)):
            normal = unit(around(-8) + V(0, 0, 0.12))
            c = self.at(phi, z, 2.15)
            hinge = self.at(phi, (z + pad_z) / 2 + 0.35, 0.8)
            tangent = unit(np.cross(UP, around(phi)))
            pad_n = around(pad_phi)
            pad = self.at(pad_phi, pad_z)
            self.group = None
            self.chimney(pad, pad_n, 0.8, 0.22)
            self.rod(hinge - tangent * 0.75, hinge + tangent * 0.75, 0.2)
            for s in (-0.8, 0.8):
                self.rod(self.at(phi, hinge[2]) + tangent * s, hinge + tangent * s, 0.14)
                self.ball(hinge + tangent * s, 0.26)
            self.begin(key)
            leaf = self.plate(drop(2.8, 1.0, 0.5), c, normal, V(0, 0, 1) + around(phi) * 0.18, 0.3, dome=0.28, bevel=0.1)
            self.touch(leaf)
            self.sweep([c + V(0, 0, 0.5) - normal * 0.22, (c + hinge) / 2 + V(0, 0, 0.55) - normal * 0.35, hinge], [0.26, 0.25, 0.22])
            self.end(hinge, tangent, c, -around(phi), 0.45)
            self.begin(key)
            self.cup(pad + pad_n * 0.42, pad_n, 0.84)
            self.sweep([hinge, (hinge + pad + pad_n * 0.9) / 2 + pad_n * 0.15, pad + pad_n * 0.85], [0.2, 0.18, 0.12])
            self.end(hinge, tangent, pad + pad_n * 0.42, pad_n, 0.4)

    # Côté droit : trois longues touches sur le bord, leurs tringles montent jusqu'en haut --
    def side_keys(self):
        for i, (key, z, pad_z, pad_phi, phi) in enumerate((("coteMi", 27.4, 53.6, 100, 88), ("coteDo", 24.0, 46.6, 88, 96), ("coteSib", 20.6, 42.6, 92, 104))):
            lift = 0.8
            low, high = self.at(phi, z - 0.4, lift), self.at(phi, pad_z + 0.2, lift + 0.1)
            axis = unit(high - low)
            self.group = None
            for z0 in (z + 2.2, (z + pad_z) / 2 + 1.5, pad_z + 1.0):
                self.post(phi, z0, lift)
            pad_n = around(pad_phi)
            pad = self.at(pad_phi, pad_z)
            r = 0.86
            self.chimney(pad, pad_n, r, 0.22)
            self.begin(key)
            self.rod(low, high, 0.17)
            n = unit(around(112))
            c = self.at(114, z, 1.2)
            leaf = self.plate(rounded(1.2, 3.0, 0.5), c, unit(around(80)), UP, 0.34, dome=0.22, bevel=0.1)
            self.touch(leaf)
            self.sweep([low + V(0, 0, 1.2), (low + c) / 2 + around(80) * 0.25 + V(0, 0, 0.6), c + around(84) * 0.05], [0.22, 0.24, 0.3])
            self.cup(pad + pad_n * 0.42, pad_n, r)
            self.sweep([self.at(phi, pad_z, lift + 0.1), pad + pad_n * 0.86], [0.2, 0.13])
            self.end(low, axis, c, -around(84), 0.42)

    # Table de l'auriculaire gauche, au-dessus du bord du pavillon ---------------------
    def left_table(self):
        n = unit(around(22) + V(0, 0, 0.1))
        side = unit(np.cross(UP, n))
        origin = V(0, 0, 33.0) + around(-27) * 5.75
        rod_bottom, rod_top = self.at(-48, 9.5, 1.0), self.at(-48, 35.2, 1.5)
        axis = unit(rod_top - rod_bottom)
        self.group = None
        for k, phi in enumerate((-40, -54)):
            a, b = self.at(phi, 10.5, 1.0), self.at(phi, 35.4, 1.3)
            self.rod(a, b, 0.17)
            for z in (10.5, 18.5, 27.0, 35.4):
                self.post(phi, z, 1.0 + 0.3 * (z - 10.5) / 25)
        for key, x, y, w, h in (("solDiese", 0.0, 1.95, 3.5, 1.3), ("doDieseGrave", -0.92, 0.18, 1.66, 1.95), ("siGrave", 0.92, 0.18, 1.66, 1.95), ("siBemolGrave", 0.0, -1.55, 3.5, 1.22)):
            c = origin + side * x + UP * y
            self.begin(key)
            self.touch(self.plate(rounded(w, h, 0.36), c, n, UP, 0.26, dome=0.1, bevel=0.08))
            hinge = V(0, 0, c[2]) + around(-47) * (body_radius(c[2]) + 1.2)
            self.sweep([hinge, (hinge + c) / 2 - n * 0.55, c - n * 0.02], [0.24, 0.22, 0.26])
            self.slide(-n, 0.55)
        # Tampon du sol♯ : s'ouvre quand on appuie.
        pad_n = around(-4)
        pad = self.at(-14, 30.2)
        self.group = None
        self.chimney(pad, around(-14), 1.0, 0.22)
        self.begin("solDiese")
        self.cup(pad + around(-14) * 0.42, around(-14), 1.04)
        hinge = self.at(-47, 30.2, 1.2)
        self.sweep([hinge, pad + around(-14) * 0.9], [0.2, 0.13])
        self.end(hinge, UP, pad, around(-14), 0.4)

    # Auriculaire droit, fa♯ aigu et fa♯ de trille -----------------------------------------
    def right_pinky(self):
        hinge_phi = 100
        self.group = None
        self.rod(self.at(hinge_phi, 5.6 + 3.2, 0.95), self.at(hinge_phi, 12.6, 0.95), 0.19)
        for z in (8.9, 12.6):
            self.post(hinge_phi, z, 0.95)
        n = unit(around(66))
        for key, z, h in (("cleMib", 11.35, 1.55), ("cleDo", 9.35, 1.75)):
            c = self.at(74, z, 1.35)
            hinge = self.at(hinge_phi, z, 0.95)
            self.begin(key)
            self.touch(self.plate(rounded(2.5, h, 0.45), c, n, UP, 0.3, dome=0.16, bevel=0.09))
            self.sweep([hinge, c - n * 0.02], [0.27, 0.32])
            self.end(hinge, UP, c, -n, 0.42)
        # Rouleaux entre les deux touches.
        self.group = None
        side = unit(np.cross(UP, n))
        r = self.at(74, 10.42, 1.55)
        self.rod(r - side * 0.75, r + side * 0.75, 0.2, "ebonite")

        # Mi♭ grave : tampon fermé au dos, sous sa garde.
        pn = around(112)
        self.guarded_pad("cleMib", V(0, 0, 6.6) + pn * 3.05, pn, 1.45, self.at(hinge_phi, 9.2, 0.95), opens=True)
        # Do grave, sur la culasse : ouvert, se ferme.
        a = rad(52)
        centre = V(BOW - math.cos(a) * BOW, 0, JOINT - math.sin(a) * BOW)
        out = unit(V(-math.cos(a) * 0.55, -1.0, -math.sin(a) * 0.45))
        self.guarded_pad("cleDo", centre + out * 3.12, out, 1.75, self.at(hinge_phi, 9.0, 0.95), opens=False)

        # Fa♯ aigu : palette à côté de D1 et D2, tringle jusqu'en haut du corps.
        phi = 80
        low, high = self.at(phi, 17.6, 0.8), self.at(phi, 54.6, 0.85)
        self.group = None
        self.post(phi, 22.4, 0.8)
        pad_n = around(72)
        pad = self.at(72, 54.4)
        self.chimney(pad, pad_n, 0.72, 0.22)
        self.begin("faDieseAigu")
        self.rod(low, high, 0.14)
        c = self.at(77, 18.9, 1.35)
        self.touch(self.plate(drop(3.0, 0.68, 0.5), c, unit(around(62)), UP + around(150) * 0.1, 0.3, dome=0.16, bevel=0.1))
        self.sweep([low + V(0, 0, 1.6), c], [0.2, 0.28])
        self.cup(pad + pad_n * 0.42, pad_n, 0.75)
        self.sweep([self.at(phi, 54.4, 0.85), pad + pad_n * 0.82], [0.16, 0.12])
        self.end(low, unit(high - low), c, -around(62), 0.4)

        # Fa♯ de trille : petite palette ovale entre D2 et D3.
        self.begin("faDieseTrille")
        c = self.at(80, 14.6, 1.25)
        hinge = self.at(98, 15.6, 0.7)
        self.touch(self.plate(rounded(1.75, 1.25, 0.62), c, unit(around(64)), UP, 0.28, dome=0.12, bevel=0.09))
        self.sweep([hinge, c], [0.2, 0.28])
        self.end(hinge, UP, c, -around(64), 0.38)
        self.group = None
        self.post(98, 16.2, 0.7)
        self.post(98, 14.9, 0.7)

    def guarded_pad(self, key, foot, n, r, hinge, opens, second=None):
        """Grand tampon sous une garde ajourée."""
        self.group = None
        self.chimney(foot, n, r, 0.25)
        gap = 0.0 if opens else 0.5
        c = foot + n * (0.45 + gap)
        if key:
            self.begin(key)
        self.cup(c, n, r)
        self.sweep([hinge, (hinge + c) / 2 + n * 0.75, c + n * 0.42], [0.26, 0.24, 0.16], flat=0.8, flat_dir=n)
        if key:
            axis = unit(np.cross(n, unit(c - hinge)))
            self.end(hinge, axis, c, n if opens else -n, 0.45)
        self.group = None
        self.guard(foot, n, r)

    def guard(self, foot, n, r, long_dir=UP):
        up = unit(long_dir - np.dot(long_dir, n) * n)
        side = np.cross(up, n)
        h = 1.75
        top = foot + n * h
        loop = [top + (up * math.cos(t) * r * 1.02 + side * math.sin(t) * r * 0.62) for t in np.linspace(0, 2 * math.pi, 48, endpoint=False)]
        self.sweep(loop, 0.2, "cle", 14, closed=True, flat=0.5, flat_dir=n)
        self.sweep([top - side * r * 0.62, top + side * r * 0.62], 0.2, flat=0.5, flat_dir=n)
        self.lathe([(0, -0.3), (0.55, -0.28), (0.62, -0.05), (0.6, 0.16), (0.46, 0.2), (0.36, 0.1), (0.001, 0.08)], top, n)
        self.lathe([(0, 0.02), (0.33, 0.02), (0.3, 0.16), (0, 0.18)], top, n, "feutre", 28)
        for s in (-1, 1):
            a = top + up * s * r * 1.02
            self.ball(a, 0.26)
            self.rod(a, foot + up * s * (r + 0.35) - n * 0.4, 0.19)

    # Pavillon -------------------------------------------------------------------------
    def bell_keys(self):
        n = around(70)
        spots = []
        for z in (15.6, 10.9):
            t = (z - JOINT) / 19.0
            foot = V(BELL_X + 0.05, 0, z) + n * bell_radius(max(0, t) * 0.8)
            spots.append(foot)
            self.group = None
            self.chimney(foot, n, 1.92, 0.3)
            c = foot + n * 0.95
            self.cup(c, n, 1.92, 0.28)
            hinge = V(3.4, -1.2, z - 0.9)
            self.sweep([hinge, (hinge + c) / 2 + n * 0.9 + V(0, 0, -0.35), c + n * 0.45], [0.26, 0.26, 0.17], flat=0.8, flat_dir=n)
        self.rod(V(3.4, -1.2, 8.8), V(3.3, -1.2, 26), 0.18)
        # Garde commune aux deux tampons : deux bossages reliés par une lame.
        side = np.cross(UP, n)
        h = 2.05
        for foot in spots:
            top = foot + n * h
            self.lathe([(0, -0.35), (0.62, -0.33), (0.72, -0.05), (0.7, 0.18), (0.52, 0.22), (0.42, 0.1), (0.001, 0.08)], top, n)
            self.lathe([(0, 0.02), (0.38, 0.02), (0.34, 0.18), (0, 0.2)], top, n, "feutre", 28)
        a, b = spots[0] + n * h, spots[1] + n * h
        out = side * 1.35
        spine = spline([a + V(0, 0, 1.75) - n * 0.2, a + out + V(0, 0, 0.8), a + out * 1.08 - V(0, 0, 0.9), (a + b) / 2 + out * 1.1, b + out * 1.08 + V(0, 0, 0.9), b + out - V(0, 0, 0.8), b - V(0, 0, 1.75) - n * 0.2], 60)
        self.sweep(spine, 0.34, flat=0.42, flat_dir=n)
        for p in (a, b):
            for dz in (-0.75, 0.75):
                self.sweep([p + V(0, 0, dz * 0.6), p + out * 0.62 + V(0, 0, dz * 0.9), p + out * 1.02 + V(0, 0, dz)], 0.24, flat=0.5, flat_dir=n)
        for end, s in ((a, 1), (b, -1)):
            e = end + V(0, 0, 1.75 * s) - n * 0.2
            self.ball(e, 0.3)
            self.rod(e, e + V(0, 0, 0.35 * s) - n * 2.4, 0.2)
        mid = (a + b) / 2 + out * 1.1
        self.rod(mid, mid + side * 0.35 - n * 2.6, 0.2)
        # Do♯ grave, au bas du pavillon, face au corps.
        cn = unit(around(100) + V(-0.35, 0, 0.12))
        foot = V(BELL_X - 1.1, 0, 5.6) + cn * 3.1
        self.chimney(foot, cn, 1.6, 0.2)
        self.cup(foot + cn * 0.42, cn, 1.62)
        self.sweep(spline([V(3.4, -1.2, 9.0), (V(3.4, -1.2, 9.0) + foot + cn * 0.9) / 2 + cn * 0.7, foot + cn * 0.88, foot + cn * 0.84 + (foot - V(3.4, -1.2, 9.0)) * 0.08], 16), np.linspace(0.26, 0.14, 16))
        # Entretoise entre le corps et le pavillon.
        z = 23.6
        inner = V(BELL_X + 0.4 - 4.2, 0, z)
        self.sweep([V(body_radius(z) - 0.2, 0, z), V((body_radius(z) + inner[0]) / 2, 0, z + 0.05), inner + V(0.3, 0, 0)], [0.42, 0.28, 0.42])
        self.sweep([V((body_radius(z) + inner[0]) / 2, 0, z) + V(0, math.cos(t), math.sin(t)) * 0.62 for t in np.linspace(0, 2 * math.pi, 30, endpoint=False)], 0.17, closed=True)
        # Porte-lyre et cercle de protection sous la culasse.
        self.sweep([V(BOW - math.cos(t) * (BOW + 3.36), 0, JOINT - math.sin(t) * (BOW + 3.36)) for t in np.linspace(rad(48), rad(158), 40)], 0.17, "laiton", flat=0.8)

    # Octave, dans le dos ------------------------------------------------------------------
    def octave(self):
        phi = 176
        z = 44.4
        hinge = self.at(152, z + 1.6, 0.95)
        axis = unit(np.cross(UP, around(phi)))
        self.group = None
        self.post(152, z + 1.6, 0.9)
        self.post(150, z + 8.6, 0.8)
        # Repose-pouce noir.
        n = around(phi)
        self.lathe([(0.95, -0.4), (0.98, 0.3), (0.86, 0.42), (0.001, 0.36)], self.at(phi, z - 1.9, 0.4), n, "ebonite")
        # La touche : une grande palette en croissant qui dépasse derrière le corps.
        self.begin("octave")
        c = self.at(phi - 8, z + 0.6, 1.75)
        face = unit(around(118) + V(0, 0, 0.1))
        self.touch(self.plate([(x * 1.0, y) for x, y in drop(4.3, 1.15, 0.75)], c, face, UP + around(phi) * -0.06, 0.34, dome=0.28, bevel=0.12))
        self.sweep([c + V(0, 0, 0.8), hinge], [0.4, 0.26])
        self.slide(-n, 0.6)
        # Tige qui monte vers la bague du bocal.
        self.group = None
        self.rod(self.at(150, z + 1.4, 0.9), self.at(150, TOP + 0.9, 0.75), 0.15)
        # Clé du bocal : anneau autour du tenon, levier et petit tampon.
        line = self.neck_line()
        ring_z = TOP + 1.75
        self.begin("octave")
        ring = []
        for t in np.linspace(0, 2 * math.pi, 60, endpoint=False):
            tilt = 0.55 * math.cos(t)
            ring.append(V(math.cos(t) * 1.85, math.sin(t) * 1.75, ring_z + tilt))
        self.sweep(ring, 0.17, closed=True, segments=14)
        i_hinge, i_pad = 48, 71
        up_at = lambda i: unit(np.cross(V(0, 1, 0), unit(line[i + 1] - line[i - 1]))) * (1 if np.cross(V(0, 1, 0), unit(line[i + 1] - line[i - 1]))[2] > 0 else -1)
        lever = [V(1.85, 0, ring_z + 0.55), V(1.95, 0, ring_z + 2.2)]
        for i in (16, 26, 36, i_hinge, 60, i_pad):
            u = up_at(i) if i > 20 else unit(up_at(i) + V(0.5, 0, 0.2))
            lever.append(line[i] + u * np.interp(i, [16, 48, 71], [2.0, 1.75, 1.35]))
        path = spline(lever, 60)
        self.sweep(path, np.interp(np.linspace(0, 1, 60), [0, 0.5, 1], [0.2, 0.3, 0.2]), flat=0.55, flat_dir=V(0.2, 0, 1))
        pad_up = up_at(i_pad)
        pad = line[i_pad] + pad_up * 1.12
        self.lathe([(0, 0), (0.4, 0), (0.4, -0.14), (0, -0.14)], pad, pad_up, "cuir", 28)
        self.lathe([(0.38, 0), (0.44, 0.02), (0.42, 0.2), (0.001, 0.28)], pad, pad_up, segments=32)
        hinge2 = line[i_hinge] + up_at(i_hinge) * 1.7
        self.end(hinge2, V(0, 1, 0), pad, pad_up, 0.55)
        self.group = None
        u = up_at(i_hinge)
        for s in (-0.42, 0.42):
            self.rod(line[i_hinge] + u * 0.7 + V(0, s, 0), hinge2 + V(0, s, 0), 0.13)
            self.ball(hinge2 + V(0, s, 0), 0.22)
        self.rod(line[i_pad] + pad_up * 0.4, pad - pad_up * 0.16, 0.24)

    # Fourche, anneau, crochet du pouce droit -----------------------------------------------
    def fittings(self):
        self.begin("faFourche")
        pivot = self.at(72, 46.2, 0.85)
        c = self.at(12, 45.95, 1.75)
        n = unit(around(34) + V(0, 0, 0.1))
        self.touch(self.plate(drop(1.75, 0.72, 0.45), c, n, UP + around(100) * 0.35, 0.28, dome=0.12, bevel=0.09))
        self.sweep([pivot, self.at(45, 46.1, 1.4), c], [0.2, 0.2, 0.24])
        self.end(pivot, UP, c, -n, 0.4)
        self.group = None
        # Anneau du cordon, au dos.
        p = self.at(180, 31.0, 0.75)
        self.sweep([p + V(math.cos(t) * 0.72, 0, math.sin(t) * 0.72) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)], 0.15, closed=True)
        self.lathe([(0.7, -0.1), (0.7, 0.1), (0.3, 0.2)], self.at(180, 31.0), around(180), segments=30)
        # Crochet du pouce droit.
        q = self.at(180, 20.5)
        self.sweep([q, q + V(-1.3, 0, 0.1), q + V(-2.1, 0, -0.5), q + V(-2.3, 0, -1.5)], [0.4, 0.36, 0.36, 0.3], "ebonite", flat=0.5, flat_dir=V(0, 0, 1))


    # Gravure florale sur le pavillon, en traits fins posés sur la surface --------------------
    def engraving(self):
        self.group = None

        def bezier(p):
            p = [np.array(q, float) for q in p]
            out = []
            for i in range(0, len(p) - 1, 3):
                a, b, c, d = p[i:i + 4]
                for t in np.linspace(0, 1, 12):
                    u = 1 - t
                    out.append(u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d)
            return out

        def on_bell(q):
            # q : centimètres le long de l'axe et autour du pavillon.
            t = 0.67 + q[1] / 21.0
            p, d = bell_axis(t)
            a = unit(np.cross(V(0, 1, 0), d))
            r = bell_radius(t) + 0.004
            turn = rad(-60) + q[0] / r
            return p + (a * -math.cos(turn) * -1 + V(0, 1, 0) * math.sin(turn)) * r

        scroll = [
            [(0.1, 0.3), (0.5, 1.6), (2.1, 2.2), (2.3, 3.3), (2.4, 4.1), (1.5, 4.3), (1.4, 3.6), (1.35, 3.1), (1.9, 3.0), (1.95, 3.4)],
            [(0.7, 1.3), (1.7, 1.3), (2.6, 1.6), (3.2, 2.5), (2.9, 1.7), (2.6, 0.9), (1.9, 0.5), (1.4, 0.3), (0.8, 0.5), (0.3, 0.6)],
            [(0.0, 0.5), (0.7, 1.8), (0.6, 2.9), (0.0, 4.2)],
        ]
        drawn = [[(x * sx, y * sy) for x, y in line] for sx in (-1, 1) for sy in (1, -0.55) for line in bezier_all(scroll, bezier)]
        for k in range(6):
            turn = rad(60 * k + 30)
            drawn.append([(0.42 * math.cos(turn) + 0.3 * math.cos(t) * math.cos(turn) - 0.17 * math.sin(t) * math.sin(turn),
                           0.42 * math.sin(turn) + 0.3 * math.cos(t) * math.sin(turn) + 0.17 * math.sin(t) * math.cos(turn)) for t in np.linspace(0, 2 * math.pi, 20)])
        for line in drawn:
            pts = [on_bell((q[0] * 0.66, q[1] * 0.72)) for q in line]
            keep = [pts[0]] + [b for a, b in zip(pts, pts[1:]) if np.linalg.norm(b - a) > 1e-4]
            self.sweep(keep, 0.032, "gravure", 8, caps=False)


def bezier_all(lines, bezier):
    return [bezier(line) for line in lines]


# --------------------------------------------------------------------- scène

HEIGHT_CM = 66.6
CENTRE_Z = 32.75
CENTRE_U = -0.55
ASPECT = 0.5


def surroundings(paper, right, sun):
    """Tout ce que le métal reflète hors du papier : pénombre de la même couleur, et une grande baie claire côté soleil."""
    world = bpy.data.worlds.new("autour")
    bpy.context.scene.world = world
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    bg = next(n for n in nodes if n.type == "BACKGROUND")
    coord = nodes.new("ShaderNodeTexCoord")

    def ramp(axis, stops):
        dot = nodes.new("ShaderNodeVectorMath")
        dot.operation = "DOT_PRODUCT"
        dot.inputs[1].default_value = tuple(axis)
        links.new(coord.outputs["Generated"], dot.inputs[0])
        remap = nodes.new("ShaderNodeMapRange")
        remap.inputs["From Min"].default_value = -1
        links.new(dot.outputs["Value"], remap.inputs["Value"])
        r = nodes.new("ShaderNodeValToRGB")
        links.new(remap.outputs["Result"], r.inputs[0])
        e = r.color_ramp.elements
        e[0].position, e[1].position = stops[0][0], stops[-1][0]
        e[0].color, e[1].color = (*stops[0][1], 1), (*stops[-1][1], 1)
        for at, color in stops[1:-1]:
            e.new(at).color = (*color, 1)
        return r.outputs[0]

    soft = paper * 0.4 + V(0.36, 0.32, 0.28) * 0.6
    white = V(1.0, 0.94, 0.86)
    # Pénombre d'un côté, mur clair de l'autre, et une baie aux bords nets : c'est elle qui sculpte le métal.
    window = ramp(unit(sun + right * 0.25), [
        (0.0, soft * 0.03), (0.35, soft * 0.10), (0.55, soft * 0.45), (0.74, soft * 1.0),
        (0.80, soft * 0.7), (0.812, white * 1.5), (0.90, white * 1.7), (0.91, soft * 0.9), (1.0, soft * 1.1)])
    # Deux bandes lumineuses étroites de part et d'autre de l'appareil : un trait net le long de chaque tube.
    dark = V(0, 0, 0)
    strips = ramp(right, [(0.0, dark), (0.20, dark), (0.205, white * 1.1), (0.27, white * 1.1), (0.275, dark), (0.60, dark),
                          (0.605, white * 1.3), (0.665, white * 1.3), (0.67, dark), (1.0, dark)])
    both = nodes.new("ShaderNodeMix")
    both.data_type, both.blend_type = "RGBA", "LIGHTEN"
    both.inputs[0].default_value = 1
    links.new(window, both.inputs[6])
    links.new(strips, both.inputs[7])
    links.new(both.outputs[2], bg.inputs["Color"])
    # Le métal a besoin d'un décor clair à refléter ; le papier, lui, d'une ombre franche.
    rays = nodes.new("ShaderNodeLightPath")
    strength = nodes.new("ShaderNodeMapRange")
    strength.inputs["To Min"].default_value, strength.inputs["To Max"].default_value = 0.75, 1.5
    links.new(rays.outputs["Is Glossy Ray"], strength.inputs["Value"])
    links.new(strength.outputs["Result"], bg.inputs["Strength"])


def sheet(point, n, color, along=(1, 0, 0)):
    """Grand papier de couleur : invisible sur l'image, sauf l'ombre qu'il reçoit. Le métal, lui, le reflète."""
    m = material("papier", color, 0, 1)
    next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Specular IOR Level"].default_value = 0
    a = unit(np.cross(n, V(0.3, 0.2, 1) if abs(n[2]) < 0.9 else V(*along)))
    b = np.cross(n, a)
    mesh = bpy.data.meshes.new("papier")
    mesh.from_pydata([tuple(point + (a * x + b * y) * 400) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [], [(0, 1, 2, 3)])
    mesh.materials.append(m)
    o = bpy.data.objects.new("papier", mesh)
    o.is_shadow_catcher = True
    bpy.context.scene.collection.objects.link(o)


def sunlight(sun, energy=3.6):
    light = bpy.data.lights.new("soleil", "SUN")
    light.energy, light.color, light.angle = energy, (1.0, 0.90, 0.76), math.radians(1.1)
    o = bpy.data.objects.new("soleil", light)
    o.rotation_euler = Vector(-sun).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def from_left(left, front, up):
    """Direction donnée par rapport à l'image du jeu : vers la gauche, vers nous, vers le haut."""
    right = V(math.sin(rad(CAMERA_PHI)), math.cos(rad(CAMERA_PHI)), 0)
    return unit(-right * left + around(CAMERA_PHI) * front + UP * up)


def setup_scene(height, samples):
    scene = bpy.context.scene
    r = scene.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y = round(height * ASPECT), height
    r.film_transparent = True
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.sample_clamp_indirect = 4
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.view_settings.look = "None"

    d = around(CAMERA_PHI)
    right = V(math.sin(rad(CAMERA_PHI)), math.cos(rad(CAMERA_PHI)), 0)
    target = right * CENTRE_U + V(0, 0, CENTRE_Z)
    cam = bpy.data.cameras.new("cam")
    distance = 330.0
    cam.sensor_fit = "VERTICAL"
    cam.angle = 2 * math.atan(HEIGHT_CM / 2 / distance)
    cam.clip_end = 1000
    o = bpy.data.objects.new("cam", cam)
    position = target + d * distance * math.cos(rad(CAMERA_TILT)) + UP * distance * math.sin(rad(CAMERA_TILT))
    o.location = position
    o.rotation_euler = (Vector(target) - Vector(position)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)
    scene.camera = o

    # Soleil d'en haut à gauche, dans un décor neutre : le même sax va sur toutes les couleurs du jeu.
    sun = from_left(0.62, 0.95, 0.72)
    surroundings(V(0.40, 0.38, 0.35), right, sun)
    sunlight(sun)
    scene.cycles.caustics_reflective = scene.cycles.caustics_refractive = False


#: Place de l'image de l'ombre : elle déborde de l'instrument, à droite et en bas.
SHADOW = (1.3, 1.14)


def cast_shadow(path):
    """L'ombre seule, sur un papier dressé derrière le sax. À faire en dernier : change la scène."""
    scene = bpy.context.scene
    d = around(CAMERA_PHI)
    metal = [o for o in scene.objects if o.type == "MESH"]
    back = min(float(np.dot(o.matrix_world @ v.co, d)) for o in metal for v in o.data.vertices)
    for o in metal:
        o.visible_camera = False
    sheet(d * (back - 0.6), d, V(0.4, 0.4, 0.4))
    # Soleil un peu plus de face que sur l'instrument, pour que l'ombre ne parte pas trop loin.
    bpy.data.objects["soleil"].rotation_euler = Vector(-from_left(0.36, 1, 0.42)).to_track_quat("-Z", "Y").to_euler()
    r, cam = scene.render, scene.camera.data
    w, h = r.resolution_x, r.resolution_y
    r.use_border = False
    r.resolution_x, r.resolution_y, r.resolution_percentage = round(w * SHADOW[0]), round(h * SHADOW[1]), 50
    cam.angle = 2 * math.atan(math.tan(cam.angle / 2) * SHADOW[1])
    cam.shift_x = (SHADOW[0] - 1) / 2 * ASPECT / SHADOW[1]
    cam.shift_y = -(SHADOW[1] - 1) / 2 / SHADOW[1]
    render(path)


def press(sax, key, amount=1.0):
    for objects, pivot, axis, angle in sax.moves[key]:
        if pivot is None:
            m = Matrix.Translation(Vector(axis * angle * amount))
        else:
            m = Matrix.Translation(Vector(pivot)) @ Matrix.Rotation(angle * amount, 4, Vector(axis)) @ Matrix.Translation(-Vector(pivot))
        for o in objects:
            o.matrix_world = m


def render(path):
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def new_sax(height, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sax = Sax(make_materials()).build()
    setup_scene(height, samples)
    bpy.context.view_layer.update()  # sans quoi la caméra n'est pas encore à sa place
    return sax


def project(points):
    """Points du modèle → coordonnées dans l'image, de 0 à 1."""
    from bpy_extras.object_utils import world_to_camera_view
    scene = bpy.context.scene
    out = []
    for p in points:
        c = world_to_camera_view(scene, scene.camera, Vector(p))
        out.append((c.x, 1 - c.y))
    return np.array(out)


def outline_of(objects, count, scale=6000):
    """Vraie silhouette d'une touche, creux compris : on peint ses faces, puis on suit le bord depuis le centre."""
    from PIL import Image, ImageDraw
    faces = []
    for o in objects:
        points = project([o.matrix_world @ v.co for v in o.data.vertices]) * (ASPECT * scale, scale)
        faces += [points[list(f.vertices)] for f in o.data.polygons]
    corner = np.min([f.min(axis=0) for f in faces], axis=0) - 2
    size = np.max([f.max(axis=0) for f in faces], axis=0) - corner + 3
    image = Image.new("1", tuple(int(v) for v in size))
    pen = ImageDraw.Draw(image)
    for f in faces:
        pen.polygon([tuple(p) for p in f - corner], fill=1)
    mask = np.asarray(image)
    ys, xs = np.nonzero(mask)
    centre = np.array([xs.mean(), ys.mean()])
    edge = []
    for t in np.linspace(0, 2 * math.pi, 240, endpoint=False):
        ray = centre + np.arange(0, max(size), 0.5)[:, None] * (math.cos(t), math.sin(t))
        ray = ray[((ray >= 0) & (ray < size.astype(int))).all(axis=1)].astype(int)
        inside = np.nonzero(mask[ray[:, 1], ray[:, 0]])[0]
        edge.append(ray[inside[-1]])
    return (resample(np.array(edge, float), count) + corner) / (ASPECT * scale, scale)


def key_shapes(sax, keys=None):
    return {key: outline_of(objects, 32) for key, objects in sax.touches.items() if keys is None or key in keys}


SIZE, SAMPLES = int(os.environ.get("SAX_TAILLE", 2000)), int(os.environ.get("SAX_ECHANTILLONS", 96))


def everything(folder):
    """Image au repos, puis une image par clé enfoncée, réduite à ce qui change."""
    from PIL import Image
    from scipy import ndimage

    out = ROOT / "public" / "sax"
    out.mkdir(parents=True, exist_ok=True)
    folder.mkdir(parents=True, exist_ok=True)
    sax = new_sax(SIZE, SAMPLES)
    # Nacres un peu plus grises que nature : une clé attendue s'éclaire, il faut voir la différence.
    ramp = next(n for n in sax.materials["nacre"].node_tree.nodes if n.type == "VALTORGB").color_ramp
    for e in ramp.elements:
        e.color = (*(c * 0.64 for c in e.color[:3]), 1)
    scene = bpy.context.scene
    width, height = scene.render.resolution_x, scene.render.resolution_y
    shapes = key_shapes(sax)

    def load(path):
        return np.asarray(Image.open(path).convert("RGBA")).astype(float)

    def premultiplied(a):
        return np.concatenate([a[..., :3] * a[..., 3:] / 255, a[..., 3:]], axis=-1)

    base_path = folder / "repos.png"
    render(base_path)
    base = load(base_path)
    Image.fromarray(base.astype("uint8")).save(out / "repos.webp", quality=90, method=6)

    def silhouette(objects):
        from PIL import ImageDraw
        image = Image.new("1", (width, height))
        pen = ImageDraw.Draw(image)
        for o in objects:
            points = project([o.matrix_world @ v.co for v in o.data.vertices]) * (width, height)
            for f in o.data.polygons:
                pen.polygon([tuple(points[i]) for i in f.vertices], fill=1)
        return np.asarray(image)

    # Place de chaque touche, au repos et enfoncée. Une pièce ne recouvre pas la touche d'une autre clé :
    # sinon, enfoncées ensemble, la seconde remettrait la première au repos.
    zones = {}
    for key, objects in sax.touches.items():
        at_rest = silhouette(objects)
        press(sax, key)
        zones[key] = ndimage.binary_dilation(at_rest | silhouette(objects), iterations=3)
        press(sax, key, 0)

    sprites, pressed = {}, {}
    for key in shapes:
        # Zone touchée : les objets mobiles avant et après le mouvement.
        moving = [o for objects, *_ in sax.moves[key] for o in objects]
        corners = [o.matrix_world @ v.co for o in moving for v in list(o.data.vertices)[::3]]
        press(sax, key)
        corners += [o.matrix_world @ v.co for o in moving for v in list(o.data.vertices)[::3]]
        pressed[key] = key_shapes(sax, [key])[key]
        box = project(corners)
        x0, y0 = np.floor(box.min(axis=0) * (width, height) - 40).astype(int)
        x1, y1 = np.ceil(box.max(axis=0) * (width, height) + 40).astype(int)
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(width, x1), min(height, y1)
        r = scene.render
        r.use_border, r.use_crop_to_border = True, True
        r.border_min_x, r.border_max_x = x0 / width, x1 / width
        r.border_min_y, r.border_max_y = 1 - y1 / height, 1 - y0 / height
        path = folder / f"{key}.png"
        render(path)
        press(sax, key, 0)
        after = load(path)
        h, w = after.shape[:2]
        before = base[y0:y0 + h, x0:x0 + w]
        change = np.abs(premultiplied(after) - premultiplied(before)).max(axis=-1)
        mask = ndimage.gaussian_filter(change, 1.5) > 9
        mask = ndimage.binary_opening(mask, iterations=2)
        mask = ndimage.binary_dilation(mask, iterations=6)
        others = np.any([zone for other, zone in zones.items() if other != key], axis=0) & ~zones[key]
        mask &= ~others[y0:y0 + h, x0:x0 + w]
        # Le masque dit où remplacer l'image de repos : bord progressif, pour ne pas voir de couture.
        soft = np.clip(ndimage.gaussian_filter(mask.astype(float), 2) * 2 - 0.6, 0, 1)
        labels, count = ndimage.label(mask)
        smallest = 500 * (height / 2000) ** 2
        parts = [(i + 1, box) for i, box in enumerate(ndimage.find_objects(labels)) if (labels == i + 1).sum() > smallest]
        # Chaque pixel du bord appartient à une seule pièce, pour ne jamais être collé deux fois.
        near = ndimage.distance_transform_edt(labels == 0, return_distances=False, return_indices=True)
        owner = labels[tuple(near)]
        assert parts, key
        sprites[key] = []
        for label, (ys, xs) in parts:
            # Tout est calé sur des multiples de 4 pixels : l'image réduite de moitié deux fois reste alignée.
            left, right = (x0 + xs.start - 5) // 4 * 4, -(-(x0 + xs.stop + 5) // 4) * 4
            top, bottom = (y0 + ys.start - 5) // 4 * 4, -(-(y0 + ys.stop + 5) // 4) * 4
            left, top, right, bottom = max(0, left), max(0, top), min(width, right), min(height, bottom)
            veil, piece = np.zeros((height, width)), base.copy()
            veil[y0:y0 + h, x0:x0 + w], piece[y0:y0 + h, x0:x0 + w] = soft * (owner == label), after
            veil, piece = veil[top:bottom, left:right], piece[top:bottom, left:right]
            piece[..., 3] *= veil
            hole = np.zeros_like(piece)
            hole[..., 3] = veil * 255
            sprites[key].append((piece, hole, int(left), int(top)))
        print(key, len(parts), flush=True)

    # Toutes les pièces dans une seule image : à gauche la pièce, à droite le trou à percer.
    flat = sorted(((key, *part) for key, parts in sprites.items() for part in parts), key=lambda s: -s[1].shape[0])
    sheet_width, x, y, row, placed = 1024, 0, 0, 0, {}
    for key, piece, hole, px, py in flat:
        h, w = piece.shape[:2]
        if x + 2 * w + 8 > sheet_width:
            x, y, row = 0, y + row + 4, 0
        placed.setdefault(key, []).append((x, y, w, h, px, py, piece, hole))
        x, row = x + 2 * w + 8, max(row, h)
    sheet = np.zeros((y + row, sheet_width, 4))
    for parts in placed.values():
        for x, y, w, h, _, _, piece, hole in parts:
            sheet[y:y + h, x:x + w] = piece
            sheet[y:y + h, x + w + 4:x + 2 * w + 4] = hole
    Image.fromarray(np.rint(sheet).astype("uint8")).save(out / "cles.webp", quality=90, method=6)

    p, d = bell_axis(1)
    a, b = unit(np.cross(d, V(0, 1, 0))), V(0, 1, 0)
    mouth = project([p + (a * math.cos(t) + b * math.sin(t)) * (bell_radius(1) - 0.1) for t in np.linspace(0, 2 * math.pi, 32, endpoint=False)])

    cast_shadow(folder / "ombre.png")
    dark = load(folder / "ombre.png")
    # Le papier nu garde un léger voile : on l'enlève.
    veil = np.median(dark[:, : dark.shape[1] // 10, 3])
    dark[..., :3] = 0
    dark[..., 3] = np.clip((dark[..., 3] - veil - 12) / (255 - veil - 12), 0, 1) * 255
    # Rien ne doit toucher le bord droit ni le bas de l'image : on y verrait un trait.
    h, w = dark.shape[:2]
    dark[..., 3] *= np.clip((w - 1 - np.arange(w)) / (0.05 * w), 0, 1) * np.clip((h - 1 - np.arange(h)) / (0.05 * h), 0, 1)[:, None]
    Image.fromarray(np.rint(dark).astype("uint8")).save(out / "ombre.webp", quality=80, method=6)

    nums = lambda pts: "[" + ", ".join(f"{v:.4f}" for v in np.asarray(pts).ravel()) + "]"
    lines = [
        "/** Fabriqué par tools/sax-3d.py : ne pas modifier à la main. */",
        'import type { SaxKey } from "../core/keys";',
        "",
        "/** Taille de l'image au repos, en pixels. */",
        f"export const SAX_IMAGE = {{ width: {width}, height: {height} }} as const;",
        "",
        "/** Taille de l'image de l'ombre, par rapport à celle du sax ; même coin en haut à gauche. */",
        f"export const SAX_SHADOW = {{ width: {SHADOW[0]}, height: {SHADOW[1]} }} as const;",
        "",
        "/** Contour de chaque touche au repos : x, y, x, y…, de 0 à 1 dans l'image. */",
        "export const KEY_OUTLINES: Record<SaxKey, readonly number[]> = {",
        *(f"  {key}: {nums(pts)}," for key, pts in shapes.items()),
        "};",
        "",
        "/** Le même contour, touche enfoncée. */",
        "export const PRESSED_OUTLINES: Record<SaxKey, readonly number[]> = {",
        *(f"  {key}: {nums(pts)}," for key, pts in pressed.items()),
        "};",
        "",
        "/** Bord du pavillon, de 0 à 1 dans l'image. */",
        f"export const BELL_MOUTH: readonly number[] = {nums(mouth)};",
        "",
        "/** Pièces enfoncées : x, y, largeur, hauteur dans cles.webp, puis x, y dans l'image au repos. Le trou à percer suit, 4 pixels à droite. */",
        "export const KEY_PIECES: Record<SaxKey, readonly (readonly number[])[]> = {",
        *(f"  {key}: [{', '.join(str([int(v) for v in part[:6]]) for part in parts)}]," for key, parts in placed.items()),
        "};",
        "",
    ]
    (ROOT / "src" / "render" / "sax-data.ts").write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "apercu":
        height = int(sys.argv[3]) if len(sys.argv) > 3 else 1000
        s = new_sax(height, int(sys.argv[4]) if len(sys.argv) > 4 else 24)
        for k in (sys.argv[5].split(",") if len(sys.argv) > 5 and sys.argv[5] != "ombre" else []):
            press(s, k)
        render(Path(sys.argv[2]).resolve())
        if "ombre" in sys.argv:
            cast_shadow(Path(sys.argv[2]).resolve().with_suffix(".ombre.png"))
    elif mode == "tout":
        import tempfile
        with tempfile.TemporaryDirectory() as folder:
            everything(Path(folder))
