#!/usr/bin/env python3
"""Fabrique les trois polices de titres du jeu à partir d'Archivo, figée à trois largeurs et renommée :
large.woff2 pour les scores et les pochettes, titre.woff2 pour les titres et le nom des notes, serre.woff2 pour les longs titres.

Archivo est sous licence SIL OFL 1.1 : le copyright et la licence restent dans la police et à côté d'elle.

    npm pack @fontsource-variable/archivo      (version utilisée : 6.0.2)
    pip install fonttools brotli
    python3 tools/police-titres.py chemin/vers/le/dossier/package
"""
import shutil
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

FACES = {"large": ("Sax Hero Large", 125), "titre": ("Sax Hero Titre", 100), "serre": ("Sax Hero Serre", 66)}

source = Path(sys.argv[1])
target = Path(__file__).resolve().parent.parent / "public" / "polices"
for file, (name, width) in FACES.items():
    font = instancer.instantiateVariableFont(TTFont(source / "files" / "archivo-latin-wdth-normal.woff2"), {"wdth": width, "wght": 900})
    for record in font["name"].names:
        if record.nameID in (1, 3, 4, 16):
            record.string = name
        elif record.nameID == 6:
            record.string = name.replace(" ", "")
        elif record.nameID in (2, 17):
            record.string = "Regular"
    font.flavor = "woff2"
    font.save(target / f"{file}.woff2")
    print(file, (target / f"{file}.woff2").stat().st_size)
shutil.copy(source / "LICENSE", target / "LICENCE-titres.txt")
