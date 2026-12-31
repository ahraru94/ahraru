# 새 캐릭터 다섯과 진화한 모습. 한 명은 draw(s, p) 하나: s에 자세 p대로 그린다
import math
from rig import *

HIP, NECK = -11, -21

def limb(s, x, y, a, bend, l0, l1, r0, r1, col, back=False):
    x1, y1 = tip(x, y, a, l0); x2, y2 = tip(x1, y1, a + bend, l1)
    s.paint([cap(x, y, x1, y1, r0, r0 * .95), cap(x1, y1, x2, y2, r0 * .95, r1)], col)
    return x2, y2, a + bend
def leg(s, x, a, k, col, shoe, l=5, r=2.6, big=1):
    x1, y1 = tip(x, HIP, a, l); x2, y2 = tip(x1, y1, a - k, l)
    s.paint([cap(x, HIP, x1, y1, r), cap(x1, y1, x2, y2, r, r * .85)], col)
    with s.push(x2, y2, -(a - k) * .55): s.paint([ell(1.2, 0, 3.5 * big, 2 * big), [(-2 * big, -1.6), (2.5, -1.6), (4.4 * big, 1.6), (-2.2 * big, 1.8)]], shoe)
def eye(s, x, y, p, col="#1c1428", w=2, h=4, glow=None, white=True):
    if p["eye"] == "shut": s.dots([(x + i, y + 2) for i in range(w + 1)], col); return
    s.dots([(x + i, y + j) for i in range(w) for j in range(h)], col if not glow else glow)
    if glow: s.dots([(x + w - 1, y)], "#ffffff")
    elif white: s.dots([(x, y)], "#ffffff")

def body(p, s): return s.push(p["x"], -p["up"], p["rot"])

# ---- 네크로맨서 → 하데스 ----
def necro(s, p, e=False):
    robe, trim, bone, soul = ("#2c2440", "#7ad0a0", "#e8e0cc", "#80f0b0") if not e else ("#191a2c", "#d8b04a", "#f0e8d0", "#70f4ff")
    with body(p, s):
        with s.push(0, HIP + p["hip"], p["lean"]):
            y = -HIP; sw = p["sway"]
            if e:  # 뒤로 날리는 큰 망토
                s.paint([[(-4, -10), (4, -10), (3, 6), (-6 - sw, 11), (-10 - sw * 1.4, 7), (-13 - sw * 1.5, 11), (-9, -2)]], "#3a2060")
            bx, by, ba = limb(s, -3, -8, p["ab"], p["eb"], 5, 5, 2.6, 2.8, robe); s.paint([ell(bx, by + .6, 1.9)], "#c8d0c0")
        for x, a, k in ((-2, p["lb"], p["kb"]), (2, p["lf"], p["kf"])): leg(s, x, a * .8, k * .7, "#1c1628", "#120e1c" if not e else "#4a3a1c")
        with s.push(0, HIP + p["hip"], p["lean"]):
            s.paint([[(-4.5, -11), (4.5, -11), (6, -3), (7.5, 7.5), (3, 6.4), (0, 8.4), (-3.5, 6.6), (-8 - sw * .5, 8.6), (-6, -3)]], robe, shade=2)
            s.paint([[(1.5, -10), (4, -10), (5.6, 6.6), (3.2, 6.2)]], trim, line=False)
            s.paint([[(-5.4, -2.4), (6, -2.4), (6.3, -.4), (-5.8, -.4)]], "#6a4a2c" if not e else "#d8b04a")
            s.paint([ell(3, -1.4, 1.9)], bone)
            if e:
                for q in (-4.5, 4.8): s.paint([ell(q, -10, 3.6, 2.8)], bone); s.dots([(q, -11), (q + 1, -10)], "#2a2036")
            with s.push(.8 + p["hx"], -11, p["head"]):  # 머리
                s.paint([ell(0, -9, 10.4, 10), [(-9, -12), (-15, -3 + sw * .3), (-7, 1), (4, .5)]], robe, shade=2)  # 두건
                s.paint([ell(3.4, -7.6, 6.6, 7)], "#0c0a16")
                s.paint([ell(4.2, -7.4, 5.4, 5.8)], "#cfd6cc" if not e else "#dfe6e4")
                s.paint([[(-2.4, -14), (9, -13), (8, -10.4), (5, -12), (3.4, -9), (1.6, -12), (-1, -8.6)]], "#e8e4f0" if not e else "#a8b8d8", line=False)
                eye(s, 6, -9, p, glow=soul); eye(s, 2, -9, p, glow=soul)
                s.dots([(5, -3.6), (6, -3.6), (7, -4)], "#5a5468")
                if e:  # 뼈 왕관
                    s.paint([[(-9, -15), (-10, -23), (-5.5, -18.4), (-3, -26), (0, -18.8), (4, -27), (6, -18.4), (11, -23), (9.4, -14.6), (0, -17)]], bone)
                    s.dots([(0, -18), (1, -18), (0, -17)], soul)
                else: s.paint([ell(3.4, -17.2, 2.8, 2.6)], bone); s.dots([(3, -18), (5, -18)], "#2a2036")
            hx, hy, ha = limb(s, 3, -8.4, p["af"], p["ef"], 5, 5, 2.7, 3.2, robe)
            with s.push(hx, hy, -(p["wp"] - 12)):  # 해골 지팡이. 진화하면 큰 낫
                s.paint([cap(0, 13, 0, -17, .9)], "#5c4030" if not e else "#3a3048")
                if not e: s.paint([ell(0, -20, 4, 3.8), [(-2, -18), (3, -18), (2.4, -14.6), (-1.4, -14.6)]], bone); s.dots([(-1, -21), (2, -21), (-1, -20), (2, -20)], soul)
                else: s.paint([[(-2, -18), (4, -20), (12, -18), (18, -10), (19, -4), (13, -11), (5, -14), (-2, -14)]], "#b8e8f0"); s.paint([ell(0, -17, 3, 3)], bone); s.dots([(0, -18), (1, -17)], soul)
            s.paint([ell(hx, hy, 2)], "#cfd6cc")

# ---- 쇠먹보 → 불가사리 ---- 코끼리 코, 곰 몸, 쇠를 먹고 자라는 짐승
def iron(s, p, e=False):
    fur, belly, met = ("#8a7058", "#d8c098", "#8c98ac") if not e else ("#4c5064", "#8890a4", "#c0cce0")
    k = 1 if not e else 1.18
    with body(p, s):
        with s.push(0, 0, 0, k):
            sw = p["sway"]
            with s.push(-6, HIP + p["hip"] + 1, 0):  # 소 꼬리
                s.paint([cap(0, 0, -7 - sw * .4, -3 + sw * .4, 1.2, .9)], fur); s.paint([ell(-8 - sw * .4, -4 + sw * .4, 2.4)], "#3a2c28" if not e else "#e08040")
            with s.push(0, HIP + p["hip"], p["lean"] * .8):
                hx, hy, _ = limb(s, -4, -6, p["ab"], p["eb"], 4, 4, 3, 3.2, fur)
            for x, a, kk in ((-3.4, p["lb"], p["kb"]), (3.2, p["lf"], p["kf"])): leg(s, x, a * .7, kk * .6, fur, "#5a463a" if not e else met, 5, 3.6, 1.1)
            with s.push(0, HIP + p["hip"], p["lean"] * .8):
                s.paint([ell(0, -3, 9, 8.6)], fur, shade=2); s.paint([ell(3, -1.8, 5.4, 6)], belly, line=False)
                if e:
                    for i, (x, y) in enumerate(((-8, -8), (-10, -3), (-9, 2))): s.paint([[(x + 2, y - 2.4), (x - 5, y - 2), (x + 2, y + 2.4)]], met)
                    s.paint([[(-5, -9.4), (5, -9.8), (6.6, -6), (-6.6, -5.4)]], met)
                else: s.paint([[(-5, -9), (5.4, -9.4), (6, -6.8), (-6, -6.4)]], "#a03c30")
                with s.push(2 + p["hx"], -9, p["head"] - p["lean"] * .3):
                    s.paint([ell(-7.6, -10, 5, 5.6)], fur); s.paint([ell(-7.6, -9.6, 2.8, 3.4)], "#c08878" if not e else "#6a7088", line=False)  # 귀
                    s.paint([ell(0, -7.6, 9.6, 8.8)], fur, shade=2)
                    a = p["af"] - 24  # 코는 앞팔을 따라 휘두른다
                    pts = [(7, -5.6)]; ang = 62 - a * .28
                    for i in range(6): ang += (13 if a < 40 else -3) - a * .05; x, y = pts[-1]; pts.append((x + math.sin(math.radians(ang)) * 2.9, y + math.cos(math.radians(ang)) * 2.9))
                    s.paint([cap(*pts[i], *pts[i + 1], 3.6 - i * .32, 3.3 - i * .32) for i in range(6)], fur)
                    for q in pts[2:6]: s.dots([(q[0], q[1] - 1)], "#5c4838" if not e else "#2c3044")
                    s.paint([[(4.6, -2.6), (8.4, -3.4), (13.6, .6 if not e else -3), (8, 1)]] if e else [[(5, -2.4), (8, -2.8), (10, .8), (6.6, .4)]], "#f4ecd8" if not e else met)  # 어금니
                    eye(s, 3, -10.6, p, glow="#ff9040" if e else None)
                    if e:
                        s.paint([[(-6, -13.4), (-3, -21), (0, -15.6), (3.4, -23), (5, -14), (0, -12.6)]], met); s.paint([[(-8.6, -12), (6.6, -13.6), (8, -11.4), (-8.6, -9.8)]], met)
                        pass
                    else: s.paint([ell(-1, -16, 4, 2)], "#6e5644"); s.dots([(-1, -5), (0, -5), (-1, -4)], "#d89080")
                hx, hy, _ = limb(s, 4, -6, p["af"], p["ef"], 4.4, 4.4, 3.2, 3.6, fur)
                s.paint([ell(hx, hy, 3.2)], fur if not e else met); s.dots([(hx + 1, hy + 2), (hx + 3, hy + 1), (hx - 1, hy + 2)], "#f4ecd8")

# ---- 메아리 → 장산범 ---- 흰 털과 남의 목소리
def echo(s, p, e=False):
    white, shade, robe = "#eef2fa", "#b8c4dc", ("#4a6a9c" if not e else "#eef2fa")
    with body(p, s):
        sw = p["sway"]
        with s.push(-4, HIP + p["hip"], 0): s.paint([cap(0, 0, -7 - sw * .5, 1 + sw * -.3, 2.2, 2.6), cap(-7 - sw * .5, 1 - sw * .3, -13 - sw * .8, -5 - sw * .4, 2.6, 1.4)], white); s.dots([(-9 - sw * .6, -2 - sw * .3), (-9 - sw * .6, -1 - sw * .3), (-11 - sw * .7, -4), (-11 - sw * .7, -3)], "#4c5878")
        with s.push(0, HIP + p["hip"], p["lean"]):
            if e: s.paint([[(-5, -14), (3, -12), (2, 2), (-3, 9), (-6 - sw * .4, 5), (-9 - sw, 10), (-10 - sw, 3), (-15 - sw, 4), (-11, -5)]], shade, shade=2)  # 등의 긴 털
            hx, hy, _ = limb(s, -3, -8, p["ab"], p["eb"], 5, 5, 2.6 if not e else 3.2, 2.2 if not e else 3.6, shade if e else robe); s.paint([ell(hx, hy, 2.1 if not e else 3)], "#e8c8b0" if not e else "#a8b4d0")
        for x, a, k in ((-2.4, p["lb"], p["kb"]), (2.4, p["lf"], p["kf"])): leg(s, x, a, k, "#d8dce8" if not e else white, "#3c3450" if not e else "#a8b4d0", big=1 if not e else 1.15)
        with s.push(0, HIP + p["hip"], p["lean"]):
            if e:
                s.paint([[(-6, -12), (6, -12), (8, -4), (7.4, 4), (5, 1.6), (3, 6), (0, 2.4), (-3, 6.4), (-5, 2), (-8.4, 4.6), (-8, -4)]], white, shade=2)
                for q in ((-5, -5), (-6, -1), (6, -4), (5, -1)): s.dots([q, (q[0] + 1, q[1])], "#4c5878")
            else:
                s.paint([[(-4.6, -11), (4.6, -11), (5.6, -2), (7, 4.4), (0, 5.6), (-7 - sw * .3, 4.8), (-5.6, -2)]], robe, shade=2)
                s.paint([[(-1.4, -11), (3.6, -11), (1.6, -5), (4.4, 4.6), (2.4, 5), (-.6, -5)]], "#f0ece0", line=False); s.paint([[(-5.6, -3.6), (5.8, -3.6), (6, -1.8), (-5.8, -1.8)]], "#c84848")
            with s.push(.8 + p["hx"], -11, p["head"]):
                if e:
                    s.paint([[(2, -22), (-6, -21), (-13, -16), (-17, -8), (-14 - sw * .5, 4), (-10, 0), (-8 - sw * .4, 8), (-4, 1), (3, 3), (9, -1), (11, -8), (9, -17)]], white, shade=2)
                    for ex in (-5, 6): s.paint([[(ex - 3, -18), (ex - .6, -26), (ex + 3.4, -19)]], white); s.dots([(ex, -21), (ex, -20), (ex + 1, -20)], "#e0a0b0")
                    s.paint([ell(4, -8, 6.6, 6.6)], "#38406a")
                    s.paint([[(0, -4.6), (10, -5.4), (9, -1.6), (5, -.6), (1, -1.8)]], "#1a1830", line=False); s.dots([(2, -4), (4, -4), (6, -4), (8, -5), (3, -2), (7, -2)], "#ffffff")
                    for q in ((0, -15), (3, -16), (6, -15)): s.dots([(q[0], q[1]), (q[0], q[1] + 1), (q[0], q[1] + 2)], "#4c5878")
                    eye(s, 6, -11, p, glow="#ffe060", w=3, h=3); eye(s, 1, -11, p, glow="#ffe060", w=3, h=3)
                else:
                    s.paint([[(-9, -14), (-12, -4), (-10 - sw * .5, 6), (-5, 3), (-3, -4)]], white, shade=2)
                    s.paint([ell(1, -8, 9, 8.8)], "#f0d0b8")
                    s.paint([[(-9.4, -3), (-10, -12), (-5, -18.4), (3, -19), (9.6, -14.6), (10.4, -9.6), (7, -12), (5, -9), (2, -12.6), (-1, -8.6), (-4, -10), (-5, -2)]], white, shade=2)
                    s.dots([(8, -4), (3, -4)], "#f09090"); eye(s, 7, -8.6, p, "#2c4a80"); eye(s, 2.6, -8.6, p, "#2c4a80"); s.dots([(6, -2), (7, -2)], "#a05048")
                    with s.push(-4, -15.4, -20):  # 옆머리에 비껴 쓴 범 탈
                        s.paint([ell(0, 0, 5.2, 4.8), [(-5, -2), (-4, -7), (-1, -4)], [(1, -4), (4, -7), (5, -2)]], "#f4a03c"); s.dots([(-2, -1), (2, -1), (-2, 0), (2, 0), (0, 2), (-1, 3), (1, 3)], "#2a1c28"); s.dots([(0, -4), (0, -3), (-3, 2), (3, 2)], "#2a1c28")
            hx, hy, _ = limb(s, 3, -8.6, p["af"], p["ef"], 5, 5, 2.7 if not e else 3.4, 2.4 if not e else 4, robe)
            s.paint([ell(hx, hy, 2.2 if not e else 3.6)], "#f0d0b8" if not e else "#c8d2e8")
            a = math.radians(p["af"] + p["ef"]); n = 3 if not e else 5
            for i in (-1, 0, 1): b = a + i * .5; s.paint([cap(hx + math.sin(b) * 2, hy + math.cos(b) * 2, hx + math.sin(b) * (2 + n), hy + math.cos(b) * (2 + n), .9, .4)], "#8890b0" if not e else "#5a6ab0")

# ---- 퇴마사 → 전우치 ---- 갓과 도포, 부적
def exor(s, p, e=False):
    robe, trim, sash = ("#e8e8f0", "#30405c", "#c83c3c") if not e else ("#3050a0", "#f0c858", "#e84848")
    with body(p, s):
        sw = p["sway"]
        with s.push(0, HIP + p["hip"], p["lean"]):
            if e: s.paint([cap(-3, -9, -12 - sw, -13 + sw * .3, 1.6, 1.2), cap(-12 - sw, -13 + sw * .3, -18 - sw, -8, 1.2, .7)], "#ffe890")  # 휘날리는 띠
            hx, hy, _ = limb(s, -3, -8, p["ab"], p["eb"], 5, 5, 2.8, 4, robe); s.paint([ell(hx, hy + 1, 1.9)], "#f0d0b0")
        for x, a, k in ((-2, p["lb"], p["kb"]), (2, p["lf"], p["kf"])): leg(s, x, a, k, "#f0f0f4" if not e else "#e8e0d0", "#2a2434")
        with s.push(0, HIP + p["hip"], p["lean"]):
            s.paint([[(-4.6, -11), (4.6, -11), (5.6, -3), (7.6, 5), (3.4, 6.4), (1, 4.6), (-3, 6.8), (-8 - sw * .5, 6), (-5.8, -3)]], robe, shade=2)
            s.paint([[(-2, -11), (3.8, -11), (1.4, -4.4), (-.4, -4.4)]], trim if not e else "#f4f0e4", line=False)
            s.paint([[(-5.6, -4), (5.8, -4), (6, -2), (-5.8, -2)]], sash); s.paint([[(1.6, -3), (3.6, -3), (4.6, 3.6), (2.4, 3.8)]], sash)
            with s.push(.8 + p["hx"], -11, p["head"]):
                s.paint([ell(-7, -5, 3.4, 5)], "#241c2c")
                s.paint([ell(1, -7.4, 8.8, 8.2)], "#f4d4b4")
                s.paint([[(-8.6, -3), (-9, -11), (9.6, -11.6), (8, -8.8), (4, -10), (0, -8.4), (-4.6, -8.6), (-5.6, -2.6)]], "#241c2c" if not e else "#3a2a24")
                eye(s, 7, -8, p); eye(s, 2.6, -8, p); s.dots([(6, -10), (7, -10), (2, -10), (3, -10)] if e else [], "#241c2c"); s.dots([(5, -2), (6, -2), (7, -2.4)], "#a05048"); s.dots([(8, -4), (2, -4)], "#f0a890")
                s.paint([ell(1, -12.4, 14.4 if not e else 15, 2.3)], "#1c1826"); s.paint([[(-5, -13), (-4, -22), (5.6, -22), (6.6, -13), (1, -12)]], "#262032" if not e else "#1c1826", shade=2)
                s.paint([[(-5, -15.4), (6.4, -15.4), (6.6, -13), (-5.2, -13)]], sash if not e else "#f0c858", line=False)
                if e: s.paint([[(-4, -20), (-14 - sw * .5, -25), (-9, -18)]], "#f06850"); s.paint([[(-3, -21), (-9 - sw * .3, -29), (-2, -23)]], "#ffe890"); s.dots([(1, -18), (0, -17), (1, -17), (2, -17), (1, -16)], "#ffe890")
                else: s.dots([(-6, -6), (-6, -4), (-6, -2), (9, -10), (9, -8)], "#d8b050")
            hx, hy, _ = limb(s, 3, -8.6, p["af"], p["ef"], 5, 5, 2.8, 4.2, robe)
            with s.push(hx, hy, -(p["af"] + p["ef"]) + 180):
                s.paint([[(-2.6, -12), (2.6, -12), (2.6, -2), (-2.6, -2)]], "#ffe078"); s.dots([(0, -10), (-1, -9), (0, -9), (1, -9), (0, -8), (0, -7), (-1, -6), (1, -6), (0, -5)], "#d03028")
                if e: s.paint([[(-7, -11), (-2.4, -12.4), (-1.4, -3), (-3.4, -2.6)]], "#ffe078"); s.dots([(-4, -9), (-4, -8), (-3, -7), (-4, -6)], "#d03028")
            s.paint([ell(hx, hy, 2)], "#f4d4b4")

# ---- 광대 → 서커스 단장 ----
def clown(s, p, e=False):
    a, b = ("#d84858", "#3c60c0") if not e else ("#c02838", "#241c34")
    with body(p, s):
        sw = p["sway"]
        with s.push(0, HIP + p["hip"], p["lean"]):
            if e: s.paint([[(-4, -8), (2, -8), (0, 2), (-4 - sw * .5, 12), (-8 - sw, 5), (-12 - sw, 9), (-8, -2)]], a, shade=2)  # 연미복 꼬리
            hx, hy, _ = limb(s, -3, -8, p["ab"], p["eb"], 5, 5, 2.7, 2.6, b if not e else a); s.paint([ell(hx, hy, 2.3)], "#ffffff")
        for x, q, k, c in ((-2.2, p["lb"], p["kb"], a if not e else "#f0ece4"), (2.2, p["lf"], p["kf"], b if not e else "#f0ece4")): leg(s, x, q, k, c, "#f0b030" if not e else "#241c34", 5, 2.8, 1.15)
        with s.push(0, HIP + p["hip"], p["lean"]):
            if e:
                s.paint([[(-5, -11), (5, -11), (6, -2), (6, 1.4), (-6, 1.4), (-5.6, -2)]], a, shade=2); s.paint([[(1, -11), (5, -11), (5.6, 1), (2.4, 1)]], "#f8f0dc", line=False); s.dots([(4, -8), (4, -5), (4, -2)], "#f0c040")
                s.paint([ell(-5, -10.4, 3, 1.8)], "#f0c040")
            else:
                s.paint([[(-5.4, -11), (0, -11), (0, 2), (-7, 1.6)]], a, shade=2); s.paint([[(0, -11), (5.4, -11), (7, 1.6), (0, 2)]], b, shade=2)
                for q in (-8, -4, 0): s.paint([ell(1, q, 1.5)], "#f8d048", line=False)
            for i in range(5): s.paint([ell(-5 + i * 2.7, -11 + (i % 2) * .7, 2.1, 1.7)], "#f8f0e0" if not e else "#f8f0dc")  # 목 주름
            with s.push(.8 + p["hx"], -12, p["head"]):
                hair = "#f08030" if not e else "#6a2c80"
                s.paint([ell(-8, -8, 4.6, 5), ell(-7, -12, 3.6)], hair)
                s.paint([ell(1, -8, 9, 8.6)], "#fbf4ee")
                eye(s, 7, -9.4, p, "#241c34"); eye(s, 2.6, -9.4, p, "#241c34")
                s.dots([(3, -12), (3, -5), (3, -4), (8, -12), (8, -5)] if not e else [(3, -5), (3, -4), (4, -11), (8, -11), (2, -11), (7, -11)], "#4080e0" if not e else "#241c34")
                s.paint([ell(9.4, -5.6, 2.3)], "#e83c3c"); s.dots([(9, -7)], "#ffffff"); s.dots([(3, -2), (4, -1), (5, -1), (6, -1), (7, -1), (8, -2)], "#d03038")
                if e:
                    s.dots([(9, -3), (10, -3), (11, -4), (12, -5), (12, -6)], "#6a2c80")
                    with s.push(0, -14.6, -8): s.paint([ell(0, 0, 11, 2.2)], b); s.paint([[(-6.4, 0), (-7, -12), (7.4, -12), (6.6, 0)]], b, shade=2); s.paint([[(-6.4, -3.6), (6.8, -3.6), (6.6, -.4), (-6.2, -.4)]], "#e83c4c", line=False); s.dots([(4, -7), (3, -6), (4, -6), (5, -6), (4, -5)], "#f8d048")
                else:  # 두 뿔 모자
                    s.paint([[(-9, -12), (-8, -17), (-15 - sw * .4, -21), (-18 - sw * .5, -14), (-12, -15)]], a); s.paint([[(-9, -12), (-4, -19.4), (1, -19), (2, -12.6)]], a)
                    s.paint([[(1, -12.6), (1, -19), (6, -19), (15 - sw * .2, -23), (17 - sw * .2, -15), (10, -16), (9.6, -12.4)]], b)
                    for q in ((-18 - sw * .5, -13), (17 - sw * .2, -14)): s.paint([ell(*q, 2)], "#f8d048")
            hx, hy, _ = limb(s, 3, -8.6, p["af"], p["ef"], 5, 5, 2.8, 2.7, a)
            with s.push(hx, hy, -(p["af"] + p["ef"]) + 180):
                if e:
                    s.paint([cap(0, 5, 0, -14, 1)], "#241c34"); s.paint([ell(0, -15, 2.2)], "#f8d048")
                else:
                    s.paint([[(-4, -10), (4, -10), (4, -2.6), (-4, -2.6)]], "#8a48c8"); s.paint([[(-.9, -10), (.9, -10), (.9, -2.6), (-.9, -2.6)]], "#f8d048", line=False); s.paint([ell(-1.8, -11, 1.8, 1.2), ell(1.8, -11, 1.8, 1.2)], "#f8d048")
            s.paint([ell(hx, hy, 2.4)], "#ffffff")

CAST = dict(necro=necro, iron=iron, echo=echo, exor=exor, clown=clown)
