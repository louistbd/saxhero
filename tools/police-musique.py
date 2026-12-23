#!/usr/bin/env python3
"""Fabrique les polices de signes du jeu à partir de Bravura, réduite et renommée :
musique.woff2 pour la portée, signes.woff2 pour les dièses et bémols au milieu d'un texte.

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
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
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

# Dans un texte, les signes sont plus petits que sur une portée et posés sur la ligne.
SIGNS = {0x266D: (0xE260, 1.2, 0.24), 0x266E: (0xE261, 1.12, 0.38), 0x266F: (0xE262, 1.12, 0.38)}
music = TTFont(target / "musique.woff2")
glyphs, cmap, unit = music.getGlyphSet(), music.getBestCmap(), music["head"].unitsPerEm
order, shapes, widths = [".notdef"], {".notdef": T2CharStringPen(500, None).getCharString()}, {".notdef": (500, 0)}
for code, (glyph, scale, lift) in SIGNS.items():
    name = f"uni{code:04X}"
    width = round((music["hmtx"][cmap[glyph]][0] / unit * scale + 0.06) * 1000)
    pen = T2CharStringPen(width, None)
    k = scale * 1000 / unit
    glyphs[cmap[glyph]].draw(TransformPen(pen, (k, 0, 0, k, 40, lift * 1000)))
    order.append(name)
    shapes[name], widths[name] = pen.getCharString(), (width, 0)
SMALL = "Sax Hero Signes"
builder = FontBuilder(1000, isTTF=False)
builder.setupGlyphOrder(order)
builder.setupCharacterMap({code: f"uni{code:04X}" for code in SIGNS})
builder.setupCFF(SMALL.replace(" ", ""), {"FullName": SMALL, "FamilyName": SMALL}, shapes, {})
builder.setupHorizontalMetrics(widths)
builder.setupHorizontalHeader(ascent=900, descent=-250)
builder.setupNameTable({"familyName": SMALL, "styleName": "Regular", "copyright": font["name"].getDebugName(0) or "",
                        "licenseDescription": "SIL Open Font License 1.1"})
builder.setupOS2(sTypoAscender=900, sTypoDescender=-250, usWinAscent=1000, usWinDescent=300)
builder.setupPost()
builder.font.flavor = "woff2"
builder.font.save(target / "signes.woff2")
shutil.copy(source / "LICENSE.txt", target / "LICENCE-musique.txt")
print(f"{len(GLYPHS)} signes, {(target / 'musique.woff2').stat().st_size} octets")
