# 새 스킬에 쓰는 소품과 아이콘
import math
from rig import *

def skull(s, x, y, k=1, col="#e8e0cc", e="#80f0b0"):
    with s.push(x, y, 0, k): s.paint([ell(0, -1, 5, 4.6), [(-2.6, 1), (3.4, 1), (2.8, 5), (-2, 5)]], col)
    s.paint([ell(x - 1.6 * k, y - .6 * k, 1.2 * k), ell(x + 2.2 * k, y - .6 * k, 1.2 * k)], e, line=False, flat=True)
def gift(s, x, y, k=1, col="#8a48c8", rib="#f8d048", lid=0):
    with s.push(x, y, 0, k):
        s.paint([[(-6, -9), (6, -9), (6, 0), (-6, 0)]], col); s.paint([[(-1.4, -9), (1.4, -9), (1.4, 0), (-1.4, 0)]], rib, line=False)
        with s.push(-7 if lid else 0, -9 - lid, -34 if lid else 0):
            s.paint([[(-7, -3), (7, -3), (7, 0), (-7, 0)]], col); s.paint([[(-1.4, -3), (1.4, -3), (1.4, 0), (-1.4, 0)]], rib, line=False); s.paint([ell(-2.6, -4.6, 2.6, 1.7, 20), ell(2.6, -4.6, 2.6, 1.7, -20)], rib)
def paper(s, x, y, rot=0, k=1, col="#ffe078"):
    with s.push(x, y, rot, k):
        s.paint([[(-4, -7), (4, -7), (4, 7), (-4, 7)]], col); s.paint([cap(0, -5, 0, 5, .6), cap(-2.4, -3, 2.4, -3, .6), cap(-2.4, 1, 2.4, 1, .6), cap(-2, 4, 2, 3, .5)], "#d03028", line=False, flat=True)
def rocket(s, x, y, rot, k=1):
    with s.push(x, y, rot, k):
        s.paint([cap(-13, 1, 0, 1, .8)], "#b08050"); s.paint([[(-5, -4), (6, -4), (6, 4), (-5, 4)]], "#e84858"); s.paint([[(-2, -4), (1, -4), (1, 4), (-2, 4)]], "#ffffff", line=False); s.paint([[(6, -5), (13, 0), (6, 5)]], "#f8d048")
def balloon(s, x, y, col, k=1):
    with s.push(x, y, 0, k): s.paint([ell(0, -8, 6.4, 7.6), [(-1.6, -1.4), (1.6, -1.4), (0, -.6)]], col, shade=2); s.dots([(-3, -12), (-3, -11), (-2, -13)], "#ffffff"); s.dots([(0, 0), (0, 1), (1, 2), (1, 3), (0, 4), (0, 5)], "#d8d0e0")
def ore(s, x, y, k=1):
    with s.push(x, y, 0, k):
        s.paint([[(-10, 0), (-11, -6), (-6, -12), (1, -14), (8, -11), (11, -4), (9, 0)]], "#8894ac", shade=2); s.paint([[(-6, -10), (0, -12), (-1, -6), (-7, -5)]], "#c8d4e8", line=False); s.paint([[(3, -9), (7, -8), (6, -3), (2, -4)]], "#5c6680", line=False); s.dots([(-3, -9), (5, -7), (-8, -3)], "#ffffff")
def tent(s):
    red, cream = "#d03848", "#f8ecd0"; n = 10
    for i in range(n):  # 벽
        x0, x1 = -84 + i * 16.8, -84 + (i + 1) * 16.8; s.paint([[(x0, -58), (x1, -58), (x1 * 1.04, 0), (x0 * 1.04, 0)]], red if i % 2 else cream)
    s.paint([[(-13, 0), (-10, -34), (0, -42), (10, -34), (13, 0)]], "#241430")
    s.paint([[(-13, 0), (-10, -34), (-2, -42), (-6, -20), (-9, 0)]], "#e8b040"); s.paint([[(13, 0), (10, -34), (2, -42), (6, -20), (9, 0)]], "#e8b040")
    for i in range(n):  # 지붕
        x0, x1 = -94 + i * 18.8, -94 + (i + 1) * 18.8; s.paint([[(x0 * .06, -116), (x1 * .06, -116), (x1 * .5, -84), (x1, -58), (x0, -58), (x0 * .5, -84)]], cream if i % 2 else red, shade=2)
    for i in range(n): x = -94 + (i + .5) * 18.8; s.paint([[(x - 9.4, -59), (x + 9.4, -59), (x + 7, -52), (x, -48), (x - 7, -52)]], "#f0c040" if i % 2 else "#4870d0")
    s.paint([cap(0, -116, 0, -130, 1)], "#806040"); s.paint([[(0, -131), (18, -126), (0, -121)]], "#f0c040")
    for i in range(9): x = -76 + i * 19; s.paint([ell(x, -61, 1.7)], "#fff0a0", line=False, flat=True)

def items():
    D = {}
    def mk(n, w, h, f, ox=None, oy=None): s = Sheet(w, h, w // 2 if ox is None else ox, h // 2 if oy is None else oy); f(s); D[n] = s
    mk("bonespear", 60, 22, lambda s: (s.paint([cap(-20, 0, 12, 0, 2)], "#e8e0cc"), s.paint([ell(-21, -2.6, 3), ell(-21, 2.6, 3)], "#e8e0cc"), s.paint([[(10, -5), (25, 0), (10, 5), (13, 0)]], "#c8f4dc")))
    mk("skull0", 20, 20, lambda s: skull(s, 0, 0)); mk("nail", 26, 12, lambda s: s.paint([[(-10, -3.4), (-7, -3.4), (-7, -1.6), (10, 0), (-7, 1.6), (-7, 3.4), (-10, 3.4)]], "#b0bcd4"))
    for i, c in enumerate(("#8a48c8", "#e84858", "#3c80e0", "#38b070")): mk(f"gift{i}", 24, 26, lambda s: gift(s, 0, 7, .9, c))
    mk("warp0", 40, 40, lambda s: gift(s, 0, 0, 1.5, "#c03060"), 20, 36); mk("warp1", 46, 48, lambda s: gift(s, 0, 0, 1.5, "#c03060", lid=5), 26, 44)
    mk("rocket", 40, 20, lambda s: rocket(s, 0, 0, 0)); mk("paper", 18, 22, lambda s: paper(s, 0, 0)); mk("ore", 32, 24, lambda s: ore(s, 0, 0), 16, 20)
    for i, c in enumerate(("#f05060", "#50a0f0", "#f8c840")): mk(f"balloon{i}", 20, 32, lambda s: balloon(s, 0, 0, c), 10, 20); mk(f"ball{i}", 16, 16, lambda s: (s.paint([ell(0, 0, 5)], c, shade=2), s.paint([[(-4, -1), (4, -1), (4, 1), (-4, 1)]], "#ffffff", line=False)))
    mk("tent", 210, 140, tent, 105, 136)
    return D

def icons():
    G = {}
    def ic(n):
        def go(f): s = Sheet(24, 24, 12, 12); f(s); G[n] = s
        return go
    P = lambda s, pts, c, **k: s.paint([pts], c, **k)
    @ic("nbone")
    def _(s):
        with s.push(0, 0, -45): s.paint([cap(-7, 0, 4, 0, 1.6)], "#e8e0cc"); s.paint([ell(-9, -2, 2.2), ell(-9, 2, 2.2)], "#e8e0cc"); P(s, [(3, -4), (12, 0), (3, 4)], "#a0f0c8")
    @ic("nraise")
    def _(s): skull(s, 0, -2, 1.5); s.paint([cap(-9, 9, 9, 9, 1.4)], "#6a4a34")
    @ic("nsoul")
    def _(s): P(s, [(-7, 3), (-6, -4), (0, -9), (6, -4), (7, 3), (4, 9), (1, 5), (-2, 10), (-4, 6)], "#80f0d0", shade=2); s.paint([ell(-2, -1, 1.4), ell(3, -1, 1.4)], "#143038", line=False, flat=True)
    @ic("ncurse")
    def _(s): s.paint([ell(0, 0, 9.6)], "#6a38a0", shade=2); s.paint([ell(0, 0, 7)], "#1c1030", line=False, flat=True); skull(s, 0, 0, .95, "#d8b0ff", "#ff5080")
    @ic("itusk")
    def _(s): P(s, [(-10, 5), (-8, -3), (0, -2), (6, -5), (11, -10), (9, -1), (3, 6), (-5, 9)], "#f4ecd8", shade=2); s.paint([cap(-10, -7, -3, -7, .8), cap(-9, -10, -1, -10, .8)], "#a0d8ff")
    @ic("ispike")
    def _(s):
        for a in range(0, 360, 60):
            with s.push(0, 0, a): P(s, [(3, -2.4), (11, 0), (3, 2.4)], "#b8c4dc")
        s.paint([ell(0, 0, 4)], "#6c7890")
    @ic("iskin")
    def _(s): P(s, [(0, -10), (9, -7), (8, 3), (0, 10), (-8, 3), (-9, -7)], "#7c88a0", shade=2); s.dots([(-5, -5), (5, -5), (0, 0), (-4, 3), (4, 3)], "#e0ecff")
    @ic("imagnet")
    def _(s):
        s.paint([[(-9, 8), (-9, -1), (-5, -8), (0, -10), (5, -8), (9, -1), (9, 8), (4, 8), (4, 0), (0, -4), (-4, 0), (-4, 8)]], "#e04850", shade=2); P(s, [(-9, 4), (-4, 4), (-4, 9), (-9, 9)], "#e0e8f4"); P(s, [(4, 4), (9, 4), (9, 9), (4, 9)], "#e0e8f4")
    @ic("elure")
    def _(s):
        P(s, [(-10, -3), (-5, -3), (0, -8), (0, 8), (-5, 3), (-10, 3)], "#c8d4f0")
        for r in (4, 8): s.paint([cap(*(math.cos(a / 5) * r + 1, math.sin(a / 5) * r), *(math.cos((a + 1) / 5) * r + 1, math.sin((a + 1) / 5) * r), .7) for a in range(-4, 4)], "#80c0ff")
    @ic("epounce")
    def _(s):
        for i in range(3): P(s, [(-8 + i * 6, -10), (-3 + i * 6, -8), (-5 + i * 5, 2), (-9 + i * 4, 10), (-7 + i * 4.6, 0)], "#e8f0ff")
    @ic("efog")
    def _(s): s.paint([ell(-5, 2, 5), ell(1, -2, 6), ell(6, 3, 4.6), cap(-8, 5, 8, 5, 2.4)], "#b0c0dc", shade=2); s.dots([(-1, 0), (-1, 1), (3, 0), (3, 1)], "#ffe060")
    @ic("eecho")
    def _(s):
        for r, c in ((10, "#5878c0"), (6.6, "#90b0f0"), (3.2, "#e8f4ff")): s.paint([ell(0, 0, r)], c); s.paint([ell(0, 0, r - 1.8)], "#1c2040", line=False, flat=True)
        s.paint([ell(0, 0, 1.6)], "#ffffff", line=False)
    @ic("tseal")
    def _(s): paper(s, -5, 1, -24, .9); paper(s, 5, 1, 24, .9); paper(s, 0, -1, 0, 1.1)
    @ic("tward")
    def _(s):
        s.paint([ell(0, 0, 10)], "#ffd860"); s.paint([ell(0, 0, 8.2)], "#30203c", line=False, flat=True)
        for a in range(0, 360, 90): x, y = tip(0, 0, a + 45, 7); paper(s, x, y, -a - 45, .5)
        s.paint([ell(0, 0, 2.4)], "#ff7050")
    @ic("tfly")
    def _(s): paper(s, 3, -2, 34, 1.1); s.paint([cap(-10, 4, -4, 1, .9), cap(-8, 9, -2, 6, .9)], "#fff0b0")
    @ic("tburn")
    def _(s): P(s, [(-8, 3), (-6, -4), (-3, -2), (-1, -10), (4, -4), (6, -6), (8, 3), (4, 10), (-4, 10)], "#f07030", shade=2); paper(s, 0, 4, 0, .75)
    @ic("brocket")
    def _(s): rocket(s, 0, 1, -45, .95); s.dots([(-9, -7), (-7, -9), (8, 8), (10, 5), (-10, -4), (6, 10)], "#ffe060")
    @ic("bwarp")
    def _(s): gift(s, 0, 9, 1.15, "#c03060", lid=3); s.paint([ell(3, -5, 1.2), ell(7, -7, 1), ell(1, -9, .9)], "#90f4ff")
    @ic("bjuggle")
    def _(s):
        for x, y, c in ((-7, 4, "#f05060"), (0, -7, "#50a0f0"), (7, 4, "#f8c840")): s.paint([ell(x, y, 4)], c)
        s.dots([(-6, -3), (-5, -5), (5, -5), (6, -3), (-2, 6), (0, 7), (2, 6)], "#ffffff")
    @ic("bballoon")
    def _(s): balloon(s, -4, 5, "#50a0f0", .85); balloon(s, 4, 3, "#f05060", .95)
    @ic("ult")
    def _(s):
        pts = []
        for i in range(16): r = 11 if i % 2 == 0 else 5; pts.append((math.sin(i / 16 * math.tau) * r, -math.cos(i / 16 * math.tau) * r))
        P(s, pts, "#ffb030", shade=2); s.paint([ell(0, 0, 4)], "#fff4c0")
    @ic("ore")
    def _(s): ore(s, 0, 7, .95)
    return G
