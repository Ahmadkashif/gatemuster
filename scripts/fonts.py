# Makes the two fonts used in the PDF from the web font. Usage: python3 scripts/fonts.py (needs fonttools and brotli)
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
from fontTools.varLib.instancer import instantiateVariableFont
src = "node_modules/@fontsource-variable/overpass/files/overpass-latin-%swght-normal.woff2"
import os, tempfile
for name, w in (("Regular", 400), ("Bold", 750)):
    parts = []
    for ext in ("", "ext-"):
        f = TTFont(src % ext); f.flavor = None
        f = instantiateVariableFont(f, {"wght": w})
        for t in ("GSUB", "GPOS", "GDEF", "STAT"):
            if t in f: del f[t]
        p = os.path.join(tempfile.mkdtemp(), "a.ttf"); f.save(p); parts.append(p)
    m = Merger().merge(parts)
    for r in m["name"].names:
        if r.nameID in (1, 3, 4, 6, 16): r.string = f"GatemusterSheet-{name}"
    m.save(f"src/product/fonts/GatemusterSheet-{name}.ttf")
