#!/usr/bin/env python3
"""Fabrique public/polices/musique.woff2 : la police Bravura réduite aux signes du jeu, et renommée.

« Bravura » est un nom réservé par sa licence (SIL OFL 1.1) : une version modifiée doit s'appeler
autrement. La mention de copyright et la licence sont conservées dans la police et à côté d'elle.

    npm pack @vexflow-fonts/bravura      (version utilisée : 1.0.2)
    pip install fonttools brotli
    python3 tools/police-musique.py chemin/vers/le/dossier/package
"""
import shutil
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

NAME = "Sax Hero Musique"
GLYPHS = [
    0xE050,  # clé de sol
    *range(0xE080, 0xE08A),  # chiffrage
    0xE0A2, 0xE0A3, 0xE0A4,  # têtes : ronde, blanche, noire
    0xE1E7,  # point
    *range(0xE240, 0xE246),  # crochets
    0xE260, 0xE261, 0xE262,  # bémol, bécarre, dièse
    *range(0xE4E3, 0xE4E9),  # silences
    0xE883,  # 3 du triolet
]

source = Path(sys.argv[1])
target = Path(__file__).resolve().parent.parent / "public" / "polices"
target.mkdir(parents=True, exist_ok=True)

font = TTFont(source / "bravura.otf")
options = subset.Options()
options.layout_features = []
options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
options.notdef_outline = True
cutter = subset.Subsetter(options)
cutter.populate(unicodes=GLYPHS)
cutter.subset(font)

missing = set(GLYPHS) - set(font.getBestCmap())
if missing:
    sys.exit(f"Signes absents de la police : {[hex(m) for m in missing]}")

for record in font["name"].names:
    if record.nameID in (1, 4):
        record.string = NAME
    elif record.nameID in (3, 6):
        record.string = NAME.replace(" ", "")
cff = font["CFF "].cff
cff.fontNames = [NAME.replace(" ", "")]
top = cff.topDictIndex[0]
top.FullName = top.FamilyName = NAME

font.flavor = "woff2"
font.save(target / "musique.woff2")
shutil.copy(source / "LICENSE.txt", target / "LICENCE-musique.txt")
print(f"{len(GLYPHS)} signes, {(target / 'musique.woff2').stat().st_size} octets")
