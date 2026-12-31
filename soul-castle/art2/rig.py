# 새 캐릭터를 그리는 인형 틀: 몸의 조각(팔, 다리, 머리...)을 관절로 이어 놓고, 자세마다 돌려서 점 그림으로 찍는다
import math
import numpy as np
from PIL import Image, ImageDraw

W, H, OX, OY, K = 112, 104, 52, 92, 6   # 한 장의 크기, 발이 놓이는 자리, 크게 그렸다 줄이는 배수

def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def ramp(c, line="#120c1c"):
    c = rgb(c); warm = (255, 244, 214); cool = (24, 12, 48)
    return dict(hi=mix(c, warm, .38), base=c, lo=mix(c, cool, .36), deep=mix(c, cool, .58), line=mix(rgb(line), c, .10))

class Sheet:
    def __init__(s, w=W, h=H, ox=OX, oy=OY): s.w, s.h, s.ox, s.oy = w, h, ox, oy; s.px = np.zeros((h, w, 4), np.uint8); s.stack = [(1, 0, 0, 1, 0, 0)]
    # 자리 바꾸기
    def push(s, x=0, y=0, rot=0, k=1, ky=None):
        a, b, c, d, e, f = s.stack[-1]; r = math.radians(rot); ky = k if ky is None else ky
        p, q, u, v = math.cos(r) * k, math.sin(r) * k, -math.sin(r) * ky, math.cos(r) * ky
        s.stack.append((a * p + c * q, b * p + d * q, a * u + c * v, b * u + d * v, a * x + c * y + e, b * x + d * y + f))
        return s
    def pop(s): s.stack.pop()
    def __enter__(s): return s
    def __exit__(s, *a): s.pop()
    def at(s, x, y): a, b, c, d, e, f = s.stack[-1]; return a * x + c * y + e, b * x + d * y + f
    def mask(s, polys):
        im = Image.new("L", (s.w * K, s.h * K)); d = ImageDraw.Draw(im)
        for p in polys: d.polygon([((X + s.ox) * K, (Y + s.oy) * K) for X, Y in (s.at(*q) for q in p)], fill=255)
        return np.asarray(im.resize((s.w, s.h), Image.BOX)) > 118
    def paint(s, polys, col, line=True, shade=1, flat=False):
        m = s.mask(polys); r = ramp(col) if isinstance(col, str) else col
        if line:
            o = m.copy(); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; o &= ~m
            s.px[o] = (*r["line"], 255)
        s.px[m] = (*r["base"], 255)
        if flat: return m
        def sh(dx, dy): return np.roll(np.roll(m, dy, 0), dx, 1)
        s.px[m & ~sh(-1 - shade, -2 * shade)] = (*r["lo"], 255)
        s.px[m & ~sh(-1, -1)] = (*r["deep"], 255) if shade > 1 else (*r["lo"], 255)
        s.px[m & ~sh(1, 1) & sh(-2, -2)] = (*r["hi"], 255)
        return m
    def dots(s, pts, col):  # 점 하나하나
        for x, y in pts:
            X, Y = s.at(x, y); X, Y = int(math.floor(X + s.ox)), int(math.floor(Y + s.oy))
            if 0 <= X < s.w and 0 <= Y < s.h: s.px[Y, X] = (*rgb(col), 255)

def ell(x, y, rx, ry=None, rot=0, n=28):
    ry = rx if ry is None else ry; r = math.radians(rot); out = []
    for i in range(n):
        a = i / n * math.tau; p, q = math.cos(a) * rx, math.sin(a) * ry
        out.append((x + p * math.cos(r) - q * math.sin(r), y + p * math.sin(r) + q * math.cos(r)))
    return out
def cap(x0, y0, x1, y1, r0, r1=None):  # 끝이 둥근 막대
    r1 = r0 if r1 is None else r1; a = math.atan2(y1 - y0, x1 - x0); out = []
    for i in range(9): t = a + math.pi / 2 + i / 8 * math.pi; out.append((x0 + math.cos(t) * r0, y0 + math.sin(t) * r0))
    for i in range(9): t = a - math.pi / 2 + i / 8 * math.pi; out.append((x1 + math.cos(t) * r1, y1 + math.sin(t) * r1))
    return out
def tip(x, y, ang, r, side=1): t = math.radians(ang); return x + math.sin(t) * r * side, y + math.cos(t) * r

# ---- 자세 ---- 각도: 0은 아래, 90은 앞, 180은 위
BASE = dict(lean=0, hip=0, lf=6, lb=-6, kf=0, kb=0, af=24, ef=22, ab=-14, eb=16, wp=0, head=0, hx=0, sway=0, rot=0, up=0, eye="open", x=0)
def pose(**k): return {**BASE, **k}
def frames():
    P = {}
    for i in range(4):
        b = [0, 0, 1, 1][i]; P[f"idle{i}"] = pose(hip=b * .8, af=22 + b * 4, ab=-12 - b * 4, sway=[0, 1, 2, 1][i], eye="open")
    for i in range(8):
        a = i / 8 * math.tau; s, c = math.sin(a), math.cos(a)
        P[f"run{i}"] = pose(lean=11, lf=44 * s, lb=-44 * s, kf=max(0, -c) * 55, kb=max(0, c) * 55, hip=-abs(c) * 1.6 + .6, af=-42 * s + 14, ab=42 * s, ef=48, eb=48, sway=7 + 2 * s, head=-3)
    P["jump"] = pose(lean=5, lf=48, kf=70, lb=-16, kb=20, af=110, ef=20, ab=-50, eb=10, sway=-3, up=2)
    P["fall"] = pose(lean=-3, lf=22, kf=22, lb=-24, kb=28, af=128, ef=14, ab=-108, eb=8, sway=-7, up=2)
    P["dash"] = pose(lean=42, lf=30, kf=40, lb=-60, kb=20, af=70, ef=10, ab=-88, eb=6, sway=14, head=-22, hip=3)
    P["hurt"] = pose(lean=-20, lf=26, lb=-4, af=58, ef=30, ab=-62, eb=20, sway=-5, head=12, eye="shut")
    P["dead0"] = pose(lean=-24, lf=34, kf=50, lb=-8, kb=30, hip=3, af=70, ab=-80, head=18, eye="shut")
    P["dead1"] = pose(rot=-52, lf=30, kf=30, lb=0, af=90, ab=-70, head=8, eye="shut", up=4, x=8)
    P["dead2"] = pose(rot=-88, lf=14, kf=10, lb=-6, af=40, ab=-24, head=0, eye="shut", up=9, x=18)
    P["cast0"] = pose(af=140, ef=16, ab=-150, eb=6, hip=-.6, lean=-5, wp=-20, sway=-2)
    P["cast1"] = pose(af=96, ef=2, ab=-40, eb=30, lean=9, lf=20, lb=-22, wp=40, sway=4)
    P["rest"] = pose(hip=4, lf=52, kf=88, lb=34, kb=90, af=30, ef=40, ab=10, head=14, lean=7, eye="shut")
    P["a0"] = pose(af=-52, ef=20, ab=40, eb=30, lean=-8, wp=-50, sway=-2)
    P["a1"] = pose(af=52, ef=22, ab=-30, lean=9, lf=22, lb=-20, wp=20, sway=5)
    P["a2"] = pose(af=92, ef=2, ab=-52, lean=14, lf=28, kf=12, lb=-28, wp=62, sway=7)
    P["a3"] = pose(af=70, ef=16, ab=-34, lean=9, lf=20, lb=-20, wp=40, sway=4)
    P["b0"] = pose(af=20, ef=60, ab=-40, lean=8, lf=22, lb=-18, wp=80, sway=4)
    P["b1"] = pose(af=72, ef=16, ab=-20, lean=8, lf=24, lb=-22, wp=30, sway=5)
    P["b2"] = pose(af=128, ef=4, ab=-44, lean=2, lf=24, lb=-24, wp=-20, sway=6)
    P["b3"] = pose(af=112, ef=14, ab=-30, lean=2, lf=16, lb=-16, wp=-6, sway=2)
    P["c0"] = pose(af=196, ef=-4, ab=150, eb=10, lean=-12, lf=12, lb=-14, wp=-60, sway=-4, hip=1)
    P["c1"] = pose(af=150, ef=0, ab=120, eb=10, lean=2, lf=26, lb=-20, wp=-20, up=2, sway=0)
    P["c2"] = pose(af=84, ef=0, ab=60, eb=6, lean=22, lf=40, kf=40, lb=-32, wp=60, hip=3, sway=9, head=-6)
    P["c3"] = pose(af=60, ef=4, ab=36, eb=6, lean=24, lf=40, kf=46, lb=-32, wp=80, hip=4, sway=6, head=-6)
    P["c4"] = pose(af=44, ef=16, ab=0, eb=16, lean=12, lf=24, kf=20, lb=-20, wp=40, hip=2, sway=3)
    return P
