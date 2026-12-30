"""Makes the font files and src/glyphs.json. Run it only to change the fonts.

    pip install fonttools brotli skia-pathops
    python3 fonts/build.py InterVariable.woff2 <folder with jetbrains-mono-latin-*-normal.woff2>

Doomed has no letter spacing and five text sizes, so the spacing is in the files, and large titles are drawn from outlines.
"""
import json, math, sys
from pathlib import Path
from fontTools import subset
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import pathops

inter, jetbrains = Path(sys.argv[1]), Path(sys.argv[2])
here = Path(__file__).parent
LATIN = [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2039, 0x203A, 0x20AC]
MORE = [*range(0x180, 0x250), *range(0x370, 0x530), 0x2007, 0x2009, *range(0x2190, 0x2194), 0x2212, 0x2713, 0xD7]


def keep(font, codes, features):
    options = subset.Options(layout_features=features, hinting=False, notdef_outline=True)
    cut = subset.Subsetter(options)
    cut.populate(unicodes=codes)
    cut.subset(font)


def track(font, em):
    by = round(em * font["head"].unitsPerEm)
    for name, (advance, left) in font["hmtx"].metrics.items():
        if advance:
            font["hmtx"].metrics[name] = (max(0, advance + by), left)


def rename(font, family, style):
    for record in font["name"].names:
        if record.nameID in (1, 16): record.string = family
        if record.nameID in (2, 17): record.string = style
        if record.nameID == 4: record.string = f"{family} {style}"
        if record.nameID == 6: record.string = f"{family}-{style}".replace(" ", "")


def inter_at(weight, optical):
    return instantiateVariableFont(TTFont(inter), {"wght": weight, "opsz": optical})


for style, weight in (("Regular", 420), ("Medium", 560), ("Bold", 660)):
    font = inter_at(weight, 18)
    keep(font, LATIN + MORE, ["kern", "mark", "mkmk", "ccmp", "tnum"])
    track(font, -0.011)
    rename(font, "Curiosity Sans", style)
    font.flavor = None
    font.save(here / f"sans-{style.lower()}.ttf")

# As wide and as high as the Mac's own monospace font, because the lessons are drawn for that.
for style, weight in (("Regular", 400), ("Medium", 600), ("Bold", 700)):
    font = TTFont(jetbrains / f"jetbrains-mono-latin-{weight}-normal.woff2")
    keep(font, LATIN + MORE, ["mark", "mkmk", "ccmp"])
    em = font["head"].unitsPerEm
    track(font, 0.002)
    for table, up, down, gap in (("hhea", "ascent", "descent", "lineGap"), ("OS/2", "sTypoAscender", "sTypoDescender", "sTypoLineGap")):
        setattr(font[table], up, round(0.928 * em)); setattr(font[table], down, -round(0.236 * em)); setattr(font[table], gap, 0)
    font["OS/2"].usWinAscent, font["OS/2"].usWinDescent = round(0.928 * em), round(0.236 * em)
    rename(font, "Curiosity Mono", style)
    font.flavor = None
    font.save(here / f"mono-{style.lower()}.ttf")

BEND = 1.6


class Flat(BasePen):
    """Turns curves into short lines."""
    def __init__(self, glyphs):
        super().__init__(glyphs); self.areas = []
    def _moveTo(self, p): self.areas.append([p])
    def _lineTo(self, p): self.areas[-1].append(p)
    def _qCurveToOne(self, c, e):
        s = self._getCurrentPoint()
        off = math.hypot(s[0] - 2 * c[0] + e[0], s[1] - 2 * c[1] + e[1]) / 4
        n = max(1, math.ceil(math.sqrt(off / BEND)))
        for i in range(1, n + 1):
            t = i / n
            self.areas[-1].append(tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * d for a, b, d in zip(s, c, e)))
    def _curveToOne(self, a, b, e): raise NotImplementedError
    def _closePath(self): pass


def size(area): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(area, area[1:] + area[:1])) / 2


def inside(point, area):
    x, y = point; hit = False
    for (x1, y1), (x2, y2) in zip(area, area[1:] + area[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: hit = not hit
    return hit


def joined(areas):
    """One area for each shape. A hole is reached over a line that is walked both ways."""
    areas = [[tuple(map(round, p)) for p in area] for area in areas]
    areas = [area[:-1] if area[0] == area[-1] else area for area in areas]
    if not areas: return []
    sign = math.copysign(1, size(max(areas, key=lambda a: abs(size(a)))))
    solid = [a for a in areas if size(a) * sign > 0]
    for hole in (a for a in areas if size(a) * sign < 0):
        home = min((s for s in range(len(solid)) if inside(hole[0], solid[s])), key=lambda s: abs(size(solid[s])))
        outer = solid[home]
        i, j = min(((i, j) for i in range(len(outer)) for j in range(len(hole))), key=lambda ij: math.dist(outer[ij[0]], hole[ij[1]]))
        solid[home] = outer[: i + 1] + hole[j:] + hole[: j + 1] + outer[i:]
    return solid


sets = {}
for name, weight, tracking in (("title", 650, -0.05), ("note", 540, -0.018)):
    font = inter_at(weight, 32)
    keep(font, LATIN, ["kern", "ccmp"])
    em, glyphs, names = font["head"].unitsPerEm, font.getGlyphSet(), font.getBestCmap()
    out = {}
    for code, glyph in names.items():
        path = pathops.Path()
        glyphs[glyph].draw(path.getPen(glyphSet=glyphs))
        path.simplify(fix_winding=True, keep_starting_points=False)
        flat = Flat(None); path.draw(flat)
        out[chr(code)] = [round(glyphs[glyph].width + tracking * em), *[[v for p in area for v in p] for area in joined(flat.areas)]]
    kerns = {}
    by_glyph = {}
    for code, glyph in names.items(): by_glyph.setdefault(glyph, chr(code))
    for lookup in font["GPOS"].table.LookupList.Lookup if "GPOS" in font else []:
        for table in lookup.SubTable:
            table = getattr(table, "ExtSubTable", table)
            if table.LookupType != 2: continue
            for index, first in enumerate(table.Coverage.glyphs):
                a = by_glyph.get(first)
                if a is None or ord(a) > 0x2FF and a not in "’‘“”–—": continue
                pairs = {}
                if table.Format == 1:
                    pairs = {r.SecondGlyph: r.Value1.XAdvance for r in table.PairSet[index].PairValueRecord if r.Value1 and getattr(r.Value1, "XAdvance", 0)}
                else:
                    row = table.Class1Record[table.ClassDef1.classDefs.get(first, 0)].Class2Record
                    for glyph in by_glyph:
                        value = row[table.ClassDef2.classDefs.get(glyph, 0)].Value1
                        if value and getattr(value, "XAdvance", 0): pairs[glyph] = value.XAdvance
                for second, by in pairs.items():
                    b = by_glyph.get(second)
                    # Only what titles use, and only what people can see.
                    if b and ord(a) < 0x7F or a in "’“”":
                        if b and (ord(b) < 0x7F or b in "’“”") and abs(by) >= 12: kerns.setdefault(a + b, by)
    sets[name] = {"em": em, "glyphs": out, "kerns": kerns}
    print(name, len(out), "glyphs", len(kerns), "kerns")
(here.parent / "src" / "glyphs.json").write_text(json.dumps(sets, ensure_ascii=False, separators=(",", ":")) + "\n")
