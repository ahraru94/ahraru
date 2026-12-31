# 그림을 모두 찍어 img/에 넣고 자리표(js/art2.js)와 글자로 적은 그림(js/pics2.js)을 만든다: python3 art2/make.py
import base64, io, json, os
from cast import *
import things
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
art, pics = {}, {}
def save(name, im):
    f = io.BytesIO(); im.save(f, "PNG", optimize=True); open(f"{ROOT}/img/{name}.png", "wb").write(f.getvalue()); pics[name] = "data:image/png;base64," + base64.b64encode(f.getvalue()).decode()
def pack(name, sheets, wide):
    cut = []
    for n, s in sheets.items():
        im = Image.fromarray(s.px); b = im.getbbox(); cut.append((n, im.crop(b), b[0] - s.ox, b[1] - s.oy))
    cut.sort(key=lambda q: -q[1].height); x = y = row = 0; at = {}
    for n, im, ox, oy in cut:
        if x + im.width > wide: x, y, row = 0, y + row + 1, 0
        at[n] = [x, y, im.width, im.height, ox, oy]; row = max(row, im.height); x += im.width + 1
    out = Image.new("RGBA", (wide, y + row))
    for n, im, *_ in cut: out.paste(im, at[n][:2])
    save(name, out); art[name] = {n: at[n] for n in sheets}
for who, draw in CAST.items():
    got = {}
    for e in (False, True):
        for n, p in frames().items(): s = Sheet(); draw(s, p, e); got[("e-" if e else "") + n] = s
    pack(who, got, 800)
pack("extra", things.items(), 300)
I = things.icons(); out = Image.new("RGBA", (12 * 24, 2 * 24)); art["icons2"] = {}
for i, (n, s) in enumerate(I.items()): im = Image.fromarray(s.px); out.paste(im, (i % 12 * 24, i // 12 * 24)); art["icons2"][n] = [i % 12, i // 12]
save("icons2", out)
open(f"{ROOT}/js/art2.js", "w", encoding="utf8").write("// 새 캐릭터 다섯과 소품의 자리표. art2/make.py가 만들어 줘요\nObject.assign(ART, {\n" + "".join(f"  {json.dumps(k)}: {json.dumps(v, separators=(',', ':'))},\n" for k, v in art.items()) + "});\n")
open(f"{ROOT}/js/pics2.js", "w", encoding="utf8").write("// 서버 없이 index.html을 바로 열 때만 쓰는 그림. art2/make.py가 만들어 줘요\nObject.assign(PICS, {\n" + "".join(f"  {json.dumps(k)}: {json.dumps(v)},\n" for k, v in pics.items()) + "});\n")
print({k: len(v) for k, v in pics.items()}, len(I))
