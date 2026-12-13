"""Builds app/fonts/doto-vn.woff2: Doto plus the Vietnamese letters it lacks.

Doto (SIL OFL 1.1) draws every letter as dots on a 100-unit grid, so the
missing letters are put together from its own letters and the same dots.

    uv run --no-project --with fonttools --with brotli \
        python scripts/build-doto-vn.py app/fonts/doto-vn.woff2 DOTO_FILES...

DOTO_FILES are the Doto latin and latin-ext files from Google Fonts.
"""

import sys
import unicodedata

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

PITCH, ORIGIN, ADVANCE = 100, 50, 600

GRAVE, ACUTE, CIRCUMFLEX, TILDE = "̀", "́", "̂", "̃"
BREVE, HOOK, HORN, DOT_BELOW = "̆", "̉", "̛", "̣"
TONES = (GRAVE, ACUTE, HOOK, TILDE)

# Marks as (column, row) dots. Rows 0-4 are lowercase, 0-5 an accented capital.
ABOVE = {
    GRAVE: [(1, 7), (2, 6)],
    ACUTE: [(3, 7), (2, 6)],
    HOOK: [(2, 7), (3, 7), (2, 6)],
    TILDE: [(2, 7), (4, 7), (1, 6), (3, 6)],
    CIRCUMFLEX: [(2, 7), (1, 6), (3, 6)],
    BREVE: [(0, 7), (4, 7), (1, 6), (2, 6), (3, 6)],
}
# Under a tone the breve is narrower, to leave room on the right.
NARROW_BREVE = [(0, 7), (3, 7), (1, 6), (2, 6)]
# A tone sharing the line with a circumflex or breve sits to its right.
BESIDE = {
    GRAVE: [(4, 8), (5, 7)],
    ACUTE: [(5, 8), (4, 7)],
    HOOK: [(4, 8), (5, 8), (4, 7)],
    TILDE: [(1, 10), (4, 10), (0, 9), (2, 9), (3, 9)],
}


def at(column, row):
    return (ORIGIN + PITCH * column, ORIGIN + PITCH * row)


def read(paths):
    """Every glyph as the centres of its dots, and the outline of one dot."""
    letters, dot = {}, None
    for path in paths:
        font = instantiateVariableFont(TTFont(path), {"ROND": 100, "wght": 700})
        glyphs = font["glyf"]
        for code, name in font.getBestCmap().items():
            coords, ends, flags = glyphs[name].getCoordinates(glyphs)
            centres, start = [], 0
            for end in ends:
                points = list(coords[start : end + 1])
                xs, ys = [p[0] for p in points], [p[1] for p in points]
                cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
                centres.append((round(cx), round(cy)))
                if dot is None:
                    dot = [
                        (x - cx, y - cy, flags[start + i] & 1)
                        for i, (x, y) in enumerate(points)
                    ]
                start = end + 1
            letters.setdefault(chr(code), centres)
        names = font["name"]
    legal = {i: names.getDebugName(i) for i in (0, 13, 14)}
    return letters, dot, legal


def compose(char, letters):
    parts = unicodedata.normalize("NFD", char)
    base, marks = parts[0], parts[1:]
    if base not in "AEIOUYaeiouy" or not marks:
        return None
    tone = next((m for m in marks if m in TONES), None)
    hat = next((m for m in marks if m in (CIRCUMFLEX, BREVE)), None)
    above = tone or hat

    if base == "i" and above:
        dots = list(letters["ı"])
    elif base.isupper() and above:
        # Doto's accented capitals are one row shorter: borrow that body.
        accented = letters[unicodedata.normalize("NFC", base + ACUTE)]
        dots = [p for p in accented if p[1] < at(0, 6)[1]]
    else:
        dots = list(letters[base])

    if HORN in marks:
        top = 4 if base.islower() else (5 if above else 6)
        dots += [at(4 if base in "Oo" else 5, top), at(5, top + 1)]
    if hat:
        shape = NARROW_BREVE if hat == BREVE and tone else ABOVE[hat]
        dots += [at(*p) for p in shape]
    if tone:
        dots += [at(*p) for p in (BESIDE if hat else ABOVE)[tone]]
    if DOT_BELOW in marks:
        dots.append(at(0 if base == "y" else 2, -2))
    return list(dict.fromkeys(dots))


def build(out, paths):
    letters, dot, legal = read(paths)
    wanted = [*range(0xC0, 0x1B1), *range(0x1EA0, 0x1EFA)]
    for char in map(chr, wanted):
        composed = compose(char, letters)
        if composed:
            letters[char] = composed

    pen = TTGlyphPen(None)
    # A dot is a closed run of quadratic points.
    start = next(i for i, p in enumerate(dot) if p[2])
    ring = dot[start:] + dot[:start]
    pen.moveTo(ring[0][:2])
    off = []
    for x, y, on in ring[1:] + ring[:1]:
        if on:
            pen.qCurveTo(*off, (x, y)) if off else pen.lineTo((x, y))
            off = []
        else:
            off.append((x, y))
    pen.closePath()
    glyphs = {".notdef": TTGlyphPen(None).glyph(), "dot": pen.glyph()}

    cmap = {}
    for char, centres in sorted(letters.items()):
        name = f"u{ord(char):04X}"
        pen = TTGlyphPen(glyphs)
        for x, y in centres:
            pen.addComponent("dot", (1, 0, 0, 1, x, y))
        glyphs[name] = pen.glyph()
        cmap[ord(char)] = name

    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap(cmap)
    builder.setupGlyf(glyphs)
    table = builder.font["glyf"]
    metrics = {}
    for name in glyphs:
        table[name].recalcBounds(table)
        metrics[name] = (ADVANCE, getattr(table[name], "xMin", 0))
    builder.setupHorizontalMetrics(metrics)
    builder.setupHorizontalHeader(ascent=1000, descent=-250)
    builder.setupOS2(
        sTypoAscender=1000,
        sTypoDescender=-250,
        usWinAscent=1100,
        usWinDescent=250,
        sxHeight=500,
        sCapHeight=700,
    )
    builder.setupNameTable(
        {"familyName": "Doto VN", "styleName": "Regular"},
    )
    for name_id, value in legal.items():
        if value:
            builder.font["name"].setName(value, name_id, 3, 1, 0x409)
    builder.setupPost()
    builder.font.flavor = "woff2"
    builder.save(out)
    print(f"{out}: {len(cmap)} characters")


if __name__ == "__main__":
    build(sys.argv[1], sys.argv[2:])
