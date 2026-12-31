# 그린 것을 한눈에 보기: python3 look.py 저장할곳.png
import sys
from cast import *
F = frames(); names = ["idle0", "run1", "run5", "jump", "dash", "a0", "a2", "c0", "c2", "cast0", "hurt", "dead2", "rest"]
out = Image.new("RGBA", (76 * len(names), 72 * 10), (62, 52, 84, 255))
for r, (n, f) in enumerate((n, e) for n in CAST for e in (False, True)):
    for c, k in enumerate(names):
        s = Sheet(); CAST[n](s, F[k], f); im = Image.fromarray(s.px); out.paste(im.crop((14, 26, 90, 98)), (c * 76, r * 72), im.crop((14, 26, 90, 98)))
out.resize((out.width * 2, out.height * 2), 0).save(sys.argv[1])
