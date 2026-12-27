#!/usr/bin/env python3
"""Les petites planches du jeu calme : la première image de chaque geste, pour les canards et les chapeaux.

    pip install pillow
    python3 tools/poses.py            public/heros/poses/…, d'après les grandes planches

Une grande planche pèse 61 Mo une fois décompressée. Le jeu calme, celui du début, n'en montre que quatre cases.
À relancer après tools/heros-3d.py ou tools/chapeaux-3d.py.
"""
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
HEROS = ROOT / "public" / "heros"
DATA = (ROOT / "src" / "render" / "heros-data.ts").read_text()
CELL, COLUMNS = (int(re.search(rf"\b{key}: (\d+)", DATA)[1]) for key in ("width", "columns"))
#: Le numéro de la première image de chaque geste, dans l'ordre du jeu.
FIRSTS = [int(n) for n in re.findall(r"\{ first: (\d+)", DATA)]


def cut(path, width, height):
    sheet = Image.open(HEROS / path).convert("RGBA")
    poses = Image.new("RGBA", (width * len(FIRSTS), height))
    for k, frame in enumerate(FIRSTS):
        x, y = frame % COLUMNS * width, frame // COLUMNS * height
        poses.paste(sheet.crop((x, y, x + width, y + height)), (k * width, 0))
    target = HEROS / "poses" / path
    target.parent.mkdir(parents=True, exist_ok=True)
    poses.save(target, quality=91, alpha_quality=95, method=6)
    print(f"{path} : {(HEROS / path).stat().st_size // 1024} Ko → {target.stat().st_size // 1024} Ko")


for name in ("planche.webp", "trompette.webp"):
    cut(name, CELL, CELL)
HATS = re.findall(r'file: "heros/(chapeaux/[^"]+)", x: -?\d+, y: -?\d+, width: (\d+), height: (\d+)', DATA)
assert len(HATS) == len(list((HEROS / "chapeaux").glob("*.webp"))), "un chapeau manque dans heros-data.ts"
for name, w, h in HATS:
    cut(name, int(w), int(h))
