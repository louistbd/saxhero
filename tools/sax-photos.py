#!/usr/bin/env python3
"""Les photos du sax, une par morceau : l'instrument au soleil devant un grand papier de couleur unie.

    python3 tools/sax-photos.py apercu dossier [nom,nom…] [largeur] [échantillons]
    python3 tools/sax-photos.py tout [nom,nom…]        → public/photos/*.webp

Le modèle est celui de tools/sax-3d.py (mêmes dépendances). Le papier n'est pas dans l'image : seule l'ombre du sax
y est gardée, en transparence, pour que la page pose l'image sur la couleur exacte. Mais le laiton, lui, le reflète.
"""
import importlib.util
import math
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("sax3d", HERE / "sax-3d.py")
sax3d = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sax3d)
V, around = sax3d.V, sax3d.around

OUT = HERE.parent / "public" / "photos"
WIDTH, HEIGHT = 1920, 1200


def direction(phi, up):
    """Direction horizontale `phi` du modèle, relevée de `up` degrés."""
    return around(phi) * math.cos(math.radians(up)) + V(0, 0, 1) * math.sin(math.radians(up))


#: aim : point visé ; eye : d'où l'on regarde (phi, hauteur, distance) ; frame : largeur cadrée au point visé, en cm ;
#: at : place du point visé dans l'image ; roll : inclinaison ; sun : d'où vient le soleil (phi, hauteur) ;
#: sheets : papiers, (point, direction vers laquelle ils font face) ; front : bord du sol devant le sax, en cm ; blur : flou, en part de la largeur cadrée.
PHOTOS = {
    "vert": dict(paper="#1F4D3D", aim=(10.8, 0, 25), eye=(30, -7, 60), frame=23, at=(0.755, 0.33), roll=-11,
                 sun=(88, 40), sheets=[((-5, 3, 0), (34, 0))], blur=0.0),
    "rose": dict(paper="#E8A79C", aim=(3.6, -0.6, 40.5), eye=(20, 14, 42), frame=15.5, at=(0.71, 0.5), roll=28,
                 sun=(80, 34), sheets=[((-4, 2, 0), (20, 0))], blur=0.06),
    "nuit": dict(paper="#262B57", aim=(1.0, 0, 33), eye=(48, 4, 260), frame=101, at=(0.69, 0.535), roll=43,
                 sun=(112, 32), sheets=[((-8, 9, 0), (48, 0))], blur=0.0),
    "rouge": dict(paper="#D4452F", aim=(-6.5, 0, 60.5), eye=(66, -24, 70), frame=28, at=(0.68, 0.45), roll=-14,
                  sun=(108, 42), sheets=[((-3.4, 7.6, 0), (66, 0))], blur=0.02),
    "petrole": dict(paper="#17495C", aim=(3.0, -3, 15.5), eye=(58, 6, 60), frame=26, at=(0.735, 0.5), roll=5,
                    sun=(24, 51), sheets=[((-3, 5, 0), (56, 0))], blur=0.02),
    "ocre": dict(paper="#E0A32E", aim=(2, 0, 30), eye=(50, 26, 260), frame=117, at=(0.59, 0.53), roll=0,
                 sun=(88, 30), sheets=[((0, 0, 0.9), (0, 90))], front=16, blur=0.0),
}


def linear(hex_color):
    c = np.array([int(hex_color[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def shoot(name, path, width, samples):
    p = PHOTOS[name]
    sax3d.new_sax(100, samples)
    scene = bpy.context.scene
    bpy.data.objects.remove(bpy.data.objects["soleil"])
    r = scene.render
    r.resolution_x, r.resolution_y = width, round(width * HEIGHT / WIDTH)
    c = scene.cycles
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    c.max_bounces = 10
    paper = linear(p["paper"])
    for point, facing in p["sheets"]:
        point = np.asarray(point, float)
        if "front" in p:
            # Le sol s'arrête juste devant le sax : le métal reflète alors autre chose que lui, et s'en détache.
            point = point + around(p["eye"][0]) * (p["front"] - 400)
        sax3d.sheet(point, direction(*facing), paper, around(p["eye"][0]))

    toward = direction(*p["eye"][:2])
    distance, frame = p["eye"][2], p["frame"]
    aim = np.asarray(p["aim"], float)
    cam = scene.camera
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.angle = 2 * math.atan(frame / 2 / distance)
    cam.data.shift_x = 0.5 - p["at"][0]
    cam.data.shift_y = (p["at"][1] - 0.5) * HEIGHT / WIDTH
    look = Vector(-toward).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    cam.matrix_world = Matrix.Translation(Vector(aim + toward * distance)) @ look @ Matrix.Rotation(math.radians(p["roll"]), 4, "Z")
    if p["blur"]:
        cam.data.dof.use_dof = True
        cam.data.dof.focus_distance = distance
        # Diamètre de l'ouverture : flou voulu pour ce qui est deux fois plus loin que le sujet.
        cam.data.dof.aperture_fstop = cam.data.lens / 10 / (p["blur"] * frame * 10) * 10 / 10
        cam.data.dof.aperture_blades = 0

    sun = direction(*p["sun"])
    right = np.array(cam.matrix_world.to_3x3().col[0])
    sax3d.surroundings(paper, right, sun)
    sax3d.sunlight(sun)
    sax3d.render(path)
    # Même prise de vue sans papier ni lumière : la découpe du sax seul, pour savoir ce qui est ombre.
    for o in scene.objects:
        o.hide_render = o.hide_render or o.name.startswith("papier") or o.type == "LIGHT"
    c.max_bounces, c.samples, c.use_denoising = 0, max(16, samples // 3), False
    cut = path.with_name(f"{path.stem}-sax.png")
    sax3d.render(cut)
    finish(path, cut, p["paper"])


def finish(path, cut, color):
    """Teinte l'ombre dans la couleur du papier et rend le fond parfaitement uni là où il n'y a pas d'ombre."""
    from PIL import Image
    image = np.asarray(Image.open(path).convert("RGBA")).astype(float) / 255
    sax = np.asarray(Image.open(cut).convert("RGBA")).astype(float)[..., 3] / 255
    alpha = np.maximum(image[..., 3], sax)
    shadow = np.clip((alpha - sax) / np.maximum(1 - sax, 1e-3), 0, 1)
    shadow[sax > 0.98] = 0
    # Le papier nu garde un léger voile, plus fort près du sax : on l'enlève, et le bord gauche finit à zéro.
    veil = np.median(shadow[:, : shadow.shape[1] // 5])
    shadow = np.clip((shadow - veil - 0.02) / (1 - veil - 0.02), 0, 1)
    shadow *= np.clip(np.linspace(0, 1, shadow.shape[1]) / 0.12, 0, 1)
    paper = np.array([int(color[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    dark = np.clip((paper + (paper - paper.mean()) * 0.35) * 0.26, 0, 1)
    out = sax + (1 - sax) * shadow
    # Ce que l'appareil a vu du sax, sans l'ombre noire du dessous.
    metal = image[..., :3] * image[..., 3:]
    rgb = (metal + dark * ((1 - sax) * shadow)[..., None]) / np.maximum(out, 1e-3)[..., None]
    Image.fromarray(np.rint(np.dstack([np.clip(rgb, 0, 1), out]) * 255).astype("uint8")).save(path)


def on_paper(path, color):
    """L'image posée sur sa couleur, comme dans la page."""
    from PIL import Image
    image = Image.open(path).convert("RGBA")
    page = Image.new("RGBA", image.size, color)
    page.alpha_composite(image)
    return page.convert("RGB")


if __name__ == "__main__":
    mode, args = sys.argv[1], sys.argv[2:]
    if mode == "apercu":
        folder = Path(args[0]).resolve()
        for name in args[1].split(",") if len(args) > 1 else PHOTOS:
            path = folder / f"photo-{name}.png"
            shoot(name, path, int(args[2]) if len(args) > 2 else 640, int(args[3]) if len(args) > 3 else 24)
            on_paper(path, PHOTOS[name]["paper"]).save(folder / f"page-{name}.png")
    elif mode == "tout":
        from PIL import Image
        OUT.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as folder:
            for name in args[0].split(",") if args else PHOTOS:
                path = Path(folder) / f"{name}.png"
                shoot(name, path, WIDTH, 110)
                for quality in range(90, 50, -4):
                    Image.open(path).save(OUT / f"{name}.webp", quality=quality, method=6)
                    if (OUT / f"{name}.webp").stat().st_size <= 220_000:
                        break
                print(name, quality, (OUT / f"{name}.webp").stat().st_size, flush=True)
