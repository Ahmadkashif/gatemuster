# Draws the brand files. Usage: python3 scripts/logo.py (needs fonttools and brotli)
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f = instantiateVariableFont(TTFont("node_modules/@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2"), {"wght": 860})
gs, cm, s = f.getGlyphSet(), f.getBestCmap(), 38 / f["head"].unitsPerEm
INK, VIOLET, VEST = "#2B1B3D", "#5B2A86", "#E4F222"
# A guard's vest between two gate posts, in a box of 60 by 52. The band runs from post to post like a closed gate.
def symbol(post, vest, band, x=0, y=0, k=1.0):
    return (f'<g transform="translate({x} {y}) scale({k})"><path fill="{post}" d="M0 0h8v52H0zM52 0h8v52h-8z"/>'
            f'<path fill="{vest}" d="M13.500 6 23 1.500 30 17 37 1.500 46.500 6 44.500 24V50.500H15.500V24Z"/><path fill="{band}" d="M8 28.500h44v7.500H8z"/></g>')
def word(x, fill):
    d = ""
    for c in "Gatemuster":
        g = cm[ord(c)]; pen = SVGPathPen(gs, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))
        gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 41))); d += pen.getCommands(); x += gs[g].width * s - .5
    return f'<path fill="{fill}" d="{d}"/>', round(x + 1)
def save(name, box, body): open(name, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" role="img" aria-label="Gatemuster">{body}</svg>\n')
save("brand/symbol.svg", "0 0 60 52", symbol(INK, VIOLET, VEST))
save("brand/symbol-white.svg", "0 0 60 52", symbol("#fff", VEST, INK))
save("brand/symbol-one-colour.svg", "0 0 60 52", '<path fill="currentColor" fill-rule="evenodd" d="M0 0h8v52H0zM52 0h8v52h-8zM13.500 6 23 1.500 30 17 37 1.500 46.500 6 44.500 24V26.500H15.500V24ZM15.500 38H44.500V50.500H15.500Z"/>')
for name, ink, post, vest, band in (("logo", INK, INK, VIOLET, VEST), ("logo-white", "#fff", "#fff", VEST, INK)):
    w, width = word(72, ink); save(f"brand/{name}.svg", f"0 0 {width} 52", symbol(post, vest, band) + w)
save("brand/favicon.svg", "0 0 64 64", f'<rect width="64" height="64" rx="12" fill="{VIOLET}"/>' + symbol("#fff", VEST, INK, 6, 9.500, .87))
