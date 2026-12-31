// 화려한 효과: 스킬마다 색과 모양(마법진, 칼자국, 빛기둥, 꽃잎 ...)을 정해 두고, 쓸 때 · 맞을 때 · 날아갈 때 · 터질 때 덧그린다
// 보이기만 할 뿐 피해나 움직임은 바꾸지 않는다. 적의 예고 표시와 총알보다 아래에 그려서 가리지 않는다
"use strict";

// 색 세 가지: 짙은 색, 가운데 색, 밝은 색
const TONE = {
  gold: ["190,110,20", "255,200,80", "255,246,200"], steel: ["60,90,170", "150,190,255", "240,248,255"], holy: ["150,120,40", "255,236,150", "255,255,240"],
  green: ["30,120,50", "120,235,110", "235,255,200"], leaf: ["40,110,30", "170,230,80", "250,255,190"], sky: ["30,90,170", "110,210,255", "235,252,255"],
  violet: ["90,40,180", "190,120,255", "245,225,255"], star: ["70,60,190", "150,170,255", "255,250,210"], shade: ["50,20,110", "140,80,230", "220,190,255"],
  blood: ["130,0,30", "255,50,80", "255,200,190"], ruby: ["150,20,20", "255,100,70", "255,230,180"], soul: ["10,110,130", "80,240,225", "230,255,250"],
  sand: ["140,90,30", "240,195,105", "255,244,205"], volt: ["30,70,220", "110,200,255", "255,255,220"], toxic: ["50,110,10", "160,240,60", "245,255,180"],
  goblin: ["10,90,120", "70,230,190", "255,240,150"], pink: ["170,40,110", "255,140,200", "255,235,245"], moon: ["60,80,190", "160,190,255", "255,250,235"],
  ghost: ["10,100,60", "110,250,170", "235,255,240"], forge: ["170,60,10", "255,150,60", "255,240,190"], mist: ["80,100,160", "190,210,255", "255,255,255"],
  paper: ["180,40,20", "255,190,70", "255,250,200"], fire: ["170,30,0", "255,130,40", "255,240,160"], ice: ["40,100,200", "140,220,255", "245,255,255"], party: ["200,40,120", "255,200,60", "255,255,255"],
};
const PARTY = ["party", "sky", "green", "violet", "ruby", "gold"];

// 작은 조각 그림: # 가운데 색, o 밝은 색, x 짙은 색
const GLYPH = {
  star: "...#...|...#...|.##o##.|##ooo##|..#o#..|.#...#.", plus: "..#..|..#..|##o##|..#..|..#..|..#..", feather: "....##.|..##o#.|.##o#..|.#o#...|#x.....", leaf: "...##|.##o#|##o#.|#o#x.|.#x..", petal: ".##..|#oo#.|#o##.|.##x.",
  heart: ".#.#.|#o###|#####|.###.|..#..", skull: ".####.|#oooo#|#x##x#|#oooo#|.#oo#.|.x##x.", bat: "#.....#|##.#.##|#######|.##o##.|...#...", drop: "..#..|..#..|.###.|#o###|#####|.###.", flame: "..#...|..##..|.###..|.#oo#.|##oo##|.#oo#.|..##..",
  bolt: "..##.|.##..|####.|..##.|.##..|.#...", gear: "..#..|#.#.#|.###.|##x##|.###.|#.#.#|..#..", coin: ".###.|#ooo#|#o#o#|#ooo#|.###.", bone: "##...##|#ooooo#|##...##", snow: "..#..|#.#.#|.#o#.|#.#.#|..#..", paw: ".#.#.|#.#.#|.....|.###.|#####|.#.#.",
  moon: "..##.|.#o..|#o...|#o...|.#o..|..##.", rune: "#####|#...#|#.o.#|#.#..|#.###", eye: "..###..|.#ooo#.|#oo#oo#|.#ooo#.|..###..", card: "####|#oo#|o##o|o##o|#oo#|####", note: "..##|..#.|..#.|###.|##..", paper: "#####|#xox#|#oxo#|#xox#|#oxo#|#####", page: "#####|#ooo#|#xxo#|#oxx#|#####", sq: "##|#o", dot: "#",
  chain: ".##..|#..#.|#..##|.##.#|...##", shield: "#####|#o#o#|##o##|.###.|..#..", sand: "o#|##", wind: ".####.|#....#|...##.|.##...", cube: "#####|#ooo#|#o.o#|#ooo#|#####", web: "#.#.#|.#o#.|#o.o#|.#o#.|#.#.#", claw: "#..#..#|o#..#..|.o#..#.|..o...#", balloon: ".###.|#o###|#o###|.###.|..#..|.#...",
};
const glyphPics = {};
function glyphPic(g, tone) {
  const key = g + tone;
  if (glyphPics[key]) return glyphPics[key];
  const rows = GLYPH[g].split("|"), w = Math.max(...rows.map((r) => r.length)), [p, c] = canvasOf(w, rows.length), T = TONE[tone];
  rows.forEach((r, y) => [...r].forEach((k, x) => { if (k === ".") return; c.fillStyle = `rgb(${T[k === "o" ? 2 : k === "x" ? 0 : 1]})`; c.fillRect(x, y, 1, 1); }));
  return (glyphPics[key] = p);
}

// ---- 조각 하나 ---- { t, dur, x, y, tone, draw(c, k, p) } k: 0에서 1까지. solid: 빛으로 더하지 않고 그대로 그린다
G.flair = [];
// 화면이 느려지면 조각 수를 저절로 줄이고, 다시 빨라지면 늘린다
const pace = { at: 0, ms: 16, cap: 150 };
function flairPace() { const now = performance.now(), d = now - pace.at; pace.at = now; if (d > 4 && d < 120) { pace.ms = lerp(pace.ms, d, .06); pace.cap = clamp(pace.cap + (pace.ms > 21 ? -2 : .5), 40, 150); } }
const flairMax = () => (saved.set.flash ? pace.cap : 40);
function flair(x, y, dur, tone, draw, o) {
  if (G.flair.length >= flairMax()) return;
  G.flair.push({ t: 0, dur, x, y, vx: 0, vy: 0, g: 0, tone, draw, ...o });
}
function flairUpdate(dt) {
  flairPace();
  for (const p of G.flair) { p.t += dt; if (p.t < 0) continue; p.vy += p.g * dt; if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; } p.x += p.vx * dt; p.y += p.vy * dt; }
  G.flair = G.flair.filter((p) => p.t < p.dur);
}
function flairDraw(c, cx, cy) {
  const on = (p) => p.t >= 0 && p.x > cx - 150 && p.x < cx + G.view.w + 150 && p.y > cy - 150 && p.y < cy + VIEW_H + 150;
  c.save();
  for (const p of G.flair) if (p.solid && on(p)) p.draw(c, p.t / p.dur, p);
  c.globalCompositeOperation = "lighter";
  for (const p of G.flair) if (!p.solid && on(p)) p.draw(c, p.t / p.dur, p);
  c.restore();
  c.globalAlpha = 1;
}
const ink = (c, rgb, a) => { c.globalAlpha = clamp(a, 0, 1); c.fillStyle = `rgb(${rgb})`; };
const dotAt = (c, x, y, s) => c.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
const ease = (k) => 1 - (1 - k) ** 3;
function pixRing(c, x, y, rx, ry, s, gap = 1) { // 점을 한꺼번에 모아서 칠한다
  const n = Math.min(150, Math.max(12, Math.round((rx + Math.max(ry, rx * .55)) * 3 / s))), h = s / 2;
  c.beginPath();
  for (let i = 0; i < n; i += gap) { const a = i / n * TAU; c.rect(Math.round(x + Math.cos(a) * rx - h), Math.round(y + Math.sin(a) * ry - h), s, s); }
  c.fill();
}
// 가운데가 두툼한 초승달
function moonCut(c, x, y, r, a0, a1, w) {
  c.beginPath();
  const n = 14;
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r, y + Math.sin(a) * r * .82); }
  for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n), q = r - w * Math.sin(i / n * Math.PI); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .82); }
  c.fill();
}
function blade(c, x, y, a, r0, r1, w) { const s = Math.sin(a), q = Math.cos(a), m = lerp(r0, r1, .25); c.beginPath(); c.moveTo(x + q * r0, y + s * r0); c.lineTo(x + q * m - s * w, y + s * m + q * w); c.lineTo(x + q * r1, y + s * r1); c.lineTo(x + q * m + s * w, y + s * m - q * w); c.fill(); }

// ---- 모양들 ---- (x, y, 색, 방향, 크기, 숫자들...)
const SHAPE = {
  wave(x, y, t, d, s, r = 40, flat = 1, wait = 0) { flair(x, y, .42, t, (c, k, p) => { const R = r * s * ease(k), T = TONE[t]; ink(c, T[1], (1 - k) * .95); pixRing(c, p.x, p.y, R, R * flat, k < .35 ? 4 : k < .65 ? 3 : 2); ink(c, T[2], (1 - k * 1.6)); pixRing(c, p.x, p.y, R * .86, R * .86 * flat, 1, 2); }, { t: -wait }); },
  ripple(x, y, t, d, s, n = 3, r = 60, flat = .35) { for (let i = 0; i < n; i++) SHAPE.wave(x, y, t, d, s, r * (.55 + i / n * .6), flat, i * .1); },
  rays(x, y, t, d, s, n = 8, r = 44) { const a0 = rnd(0, TAU), L = Array.from({ length: n }, () => rnd(.6, 1.15)); flair(x, y, .34, t, (c, k, p) => { const T = TONE[t]; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, R = r * s * L[i]; ink(c, T[1], (1 - k) * .75); blade(c, p.x, p.y, a, R * k * .7, R * ease(Math.min(1, k * 1.6)), 3.2 * (1 - k)); } ink(c, T[2], 1 - k * 2); for (let i = 0; i < n; i++) blade(c, p.x, p.y, a0 + i / n * TAU, 0, r * s * L[i] * .5, 1.6); }); },
  fan(x, y, t, d, s, n = 6, r = 70) { const L = Array.from({ length: n }, () => rnd(.6, 1.1)); flair(x, y, .28, t, (c, k, p) => { for (let i = 0; i < n; i++) { const a = (d > 0 ? 0 : Math.PI) + (i - (n - 1) / 2) * .17; ink(c, TONE[t][i % 2 ? 1 : 2], (1 - k) * .8); blade(c, p.x, p.y, a, r * s * L[i] * k * .8, r * s * L[i] * ease(k), 2.6 * (1 - k)); } }); },
  glint(x, y, t, d, s, r = 16) { const a0 = rnd(-.3, .3); flair(x, y, .22, t, (c, k, p) => { const R = r * s * Math.sin(Math.min(1, k * 1.5 + .25) * Math.PI); ink(c, TONE[t][1], .8); for (let i = 0; i < 4; i++) blade(c, p.x, p.y, a0 + i * Math.PI / 2, 0, R, 3); ink(c, TONE[t][2], 1); for (let i = 0; i < 4; i++) blade(c, p.x, p.y, a0 + i * Math.PI / 2, 0, R * .75, 1.4); }); },
  cut(x, y, t, d, s, r = 46, tilt = 0, wait = 0) { flair(x, y, .27, t, (c, k, p) => { const T = TONE[t], R = r * s, open = ease(Math.min(1, k * 2.4)), m = (d > 0 ? 0 : Math.PI) + tilt * d, a0 = m - 1.5 * d, a1 = lerp(a0, m + 1.35 * d, open), f = 1 - Math.max(0, k - .3) / .7; ink(c, T[0], f * .8); moonCut(c, p.x, p.y, R * 1.12, a0, a1, R * .5 * f); ink(c, T[1], f * .9); moonCut(c, p.x, p.y, R, a0, a1, R * .32 * f); ink(c, T[2], f); moonCut(c, p.x, p.y, R * .99, a0, a1, R * .13 * f); }, { t: -wait }); },
  cross(x, y, t, d, s, r = 46) { SHAPE.cut(x, y, t, d, s, r, -.45); SHAPE.cut(x, y, t, d, s, r, .55, .07); },
  slit(x, y, t, d, s, r = 50, a = -.5) { const q = (d > 0 ? a : Math.PI - a) + rnd(-.2, .2); flair(x, y, .24, t, (c, k, p) => { const R = r * s, f = 1 - k; for (const [i, w] of [[0, 6], [1, 4], [2, 1.8]]) { ink(c, TONE[t][i], f); const X = p.x - Math.cos(q) * R, Y = p.y - Math.sin(q) * R; blade(c, X, Y, q, 0, R * 2 * ease(Math.min(1, k * 4)), w * f + .5); } }); },
  claw(x, y, t, d, s, n = 3, r = 34) { for (let i = 0; i < n; i++) flair(x + (i - (n - 1) / 2) * 11 * s, y, .26, t, (c, k, p) => { const R = r * s, f = 1 - k, q = Math.PI / 2 + .5 * d; for (const [j, w] of [[0, 5], [1, 3.4], [2, 1.5]]) { ink(c, TONE[t][j], f); blade(c, p.x + R * .5 * d, p.y - R, q, 0, R * 2.2 * ease(Math.min(1, k * 3)), w * f + .4); } }, { t: -i * .035 }); },
  // 땅에 눕는 마법진과 서 있는 마법진
  sigil(x, y, t, d, s, r = 44, n = 5, up = 0) { flair(x, up ? y : y + 17, .75, t, (c, k, p) => { const T = TONE[t], R = r * s * ease(Math.min(1, k * 4)), fl = up ? 1 : .3, a = Math.min(1, (1 - k) * 2.2), w = k * 2.4 * d; c.save(); c.translate(p.x, p.y); c.scale(1, fl); glow(c, 0, 0, R * 1.25, T[1], a * .38); c.restore(); ink(c, T[1], a * .9); pixRing(c, p.x, p.y, R, R * fl, 3); ink(c, T[2], a * .8); pixRing(c, p.x, p.y, R, R * fl, 1); ink(c, T[1], a * .55); pixRing(c, p.x, p.y, R * .84, R * .84 * fl, 1, 2); const P = Array.from({ length: n }, (_, i) => { const q = w + i / n * TAU; return [p.x + Math.cos(q) * R * .84, p.y + Math.sin(q) * R * .84 * fl]; }), st = n > 4 ? 2 : 1; c.strokeStyle = `rgb(${T[1]})`; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < n; i++) { c.moveTo(...P[i]); c.lineTo(...P[(i + st) % n]); } c.stroke(); ink(c, T[2], a); for (const [X, Y] of P) dotAt(c, X, Y, 3); for (let i = 0; i < 8; i++) { const q = -w * 1.4 + i / 8 * TAU; dotAt(c, p.x + Math.cos(q) * R * 1.1, p.y + Math.sin(q) * R * 1.1 * fl, 2); } }); },
  seal(x, y, t, d, s, r = 34, n = 6) { SHAPE.sigil(x, y, t, d, s, r, n, 1); },
  pillar(x, y, t, d, s, w = 16, h = 130) { flair(x, y + 17, .5, t, (c, k, p) => { const f = Math.sin(Math.min(1, k * 1.15 + .12) * Math.PI), H = h * s * ease(Math.min(1, k * 3)); for (const [i, m, a] of [[0, 1, .4], [1, .62, .6], [2, .28, .9]]) { const W = Math.max(1, Math.round(w * s * m * f)); for (let j = 0; j < 6; j++) { ink(c, TONE[t][i], a * f * (1 - j / 6)); c.fillRect(Math.round(p.x - W), Math.round(p.y - H * (j + 1) / 6), W * 2, Math.ceil(H / 6)); } } }); },
  flash(x, y, t, d, s, r = 46) { flair(x, y, .22, t, (c, k, p) => { glow(c, p.x, p.y, r * s * (1 + k * .4), TONE[t][1], (1 - k) * .85); glow(c, p.x, p.y, r * s * .5, TONE[t][2], (1 - k)); }); },
  // 튀어 나가는 빛줄기 조각
  spark(x, y, t, d, s, n = 8, v = 190) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), q = rnd(.4, 1) * v; flair(x, y, rnd(.25, .5), t, (c, k, p) => { ink(c, TONE[t][k < .35 ? 2 : 1], 1 - k); for (let j = 0; j < 4; j++) dotAt(c, p.x - p.vx * j * .011, p.y - p.vy * j * .011, j ? 1 : 2); }, { vx: Math.cos(a) * q, vy: Math.sin(a) * q - 30, g: 300, drag: 1.5 }); } },
  streak(x, y, t, d, s, n = 6, r = 60) { for (let i = 0; i < n; i++) { const L = rnd(.5, 1.1) * r * s; flair(x - d * rnd(0, 26), y + rnd(-17, 15), rnd(.18, .32), t, (c, k, p) => { ink(c, TONE[t][i % 3 ? 1 : 2], (1 - k) * .9); const w = L * (1 - k); c.fillRect(Math.round(d > 0 ? p.x - w : p.x), Math.round(p.y), Math.round(w), i % 3 ? 1 : 2); }, { vx: d * 130, t: -i * .012 }); } },
  gather(x, y, t, d, s, n = 12, r = 60) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), R = r * s * rnd(.6, 1); flair(x, y, rnd(.26, .42), t, (c, k, p) => { const q = R * (1 - k * k); ink(c, TONE[t][k > .5 ? 2 : 1], .3 + k * .7); for (let j = 0; j < 4; j++) dotAt(c, p.x + Math.cos(a + k) * (q + j * 3), p.y + Math.sin(a + k) * (q + j * 3), j ? 1 : 2); }); } },
  swirl(x, y, t, d, s, n = 3, r = 46) { flair(x, y, .5, t, (c, k, p) => { for (let i = 0; i < n; i++) for (let j = 0; j < 14; j++) { const a = (i / n * TAU + k * 9 - j * .16) * d, R = r * s * ease(k) * (1 - j * .03); ink(c, TONE[t][j < 3 ? 2 : 1], (1 - k) * (1 - j / 14)); dotAt(c, p.x + Math.cos(a) * R, p.y + Math.sin(a) * R * .7, j < 5 ? 3 : 2); } }); },
  zap(x, y, t, d, s, n = 5, r = 44) { const A = Array.from({ length: n }, (_, i) => [i / n * TAU + rnd(-.4, .4), rnd(.6, 1.2) * r * s, rnd(0, 99)]); flair(x, y, .24, t, (c, k, p) => { c.globalAlpha = 1 - k; for (const [a, R, sd] of A) bolt(c, p.x, p.y, p.x + Math.cos(a) * R, p.y + Math.sin(a) * R * .8, k < .4 ? 2 : 1, sd + Math.floor(k * 5)); }); },
  smoke(x, y, t, d, s, n = 6, r = 30) { for (let i = 0; i < n; i++) { const R = rnd(5, 11) * s; flair(x + rnd(-r, r) * .5, y + rnd(-r, r) * .5, rnd(.4, .75), t, (c, k, p) => { ink(c, TONE[t][0], (1 - k) * .5); const q = Math.round(R * (1 + k * .7)); c.fillRect(Math.round(p.x - q), Math.round(p.y - q * .6), q * 2, Math.round(q * 1.2)); c.fillRect(Math.round(p.x - q * .6), Math.round(p.y - q), Math.round(q * 1.2), q * 2); }, { vx: rnd(-40, 40), vy: rnd(-45, -8), solid: true, drag: 2 }); } },
  // 조각 그림이 흩어지기(motif), 떠오르기(rise), 내리기(fall), 둘레를 돌기(orbit)
  motif(x, y, t, d, s, g = "star", n = 8, v = 120, grav = 90) { bitsOf(g, t, n, () => { const a = rnd(0, TAU), q = rnd(.45, 1) * v; return { x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40, g: grav, drag: 1.8, life: rnd(.55, 1) }; }, s); },
  toss(x, y, t, d, s, g = "star", n = 6, v = 190) { bitsOf(g, t, n, () => { const a = rnd(-.5, .35), q = rnd(.5, 1) * v; return { x, y: y + rnd(-10, 10), vx: Math.cos(a) * q * d, vy: Math.sin(a) * q, g: 60, drag: 2, life: rnd(.4, .8) }; }, s); },
  rise(x, y, t, d, s, g = "star", n = 6, w = 40) { bitsOf(g, t, n, () => ({ x: x + rnd(-w, w), y: y + rnd(0, 18), vx: rnd(-10, 10), vy: rnd(-75, -30), g: -10, life: rnd(.6, 1.1), sway: 1 }), s); },
  fall(x, y, t, d, s, g = "petal", n = 6, w = 60) { bitsOf(g, t, n, () => ({ x: x + rnd(-w, w), y: y - rnd(40, 90), vx: rnd(-12, 12), vy: rnd(45, 90), g: 20, life: rnd(.7, 1.2), sway: 1 }), s); },
  orbit(x, y, t, d, s, g = "star", n = 6, r = 40) { for (let i = 0; i < n; i++) flair(x, y, .6, t, (c, k, p) => { const a = i / n * TAU + k * 5 * d, R = r * s * (k < .3 ? ease(k / .3) : 1 + (k - .3) * .5), im = glyphPic(g, t); c.globalAlpha = Math.min(1, (1 - k) * 2.5); c.drawImage(im, Math.round(p.x + Math.cos(a) * R - im.width / 2), Math.round(p.y + Math.sin(a) * R * .72 - im.height / 2)); }, { solid: true }); },
};
function bitsOf(g, t, n, make, s) {
  if (!saved.set.flash) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    const q = make(), tone = t === "party" ? pick(PARTY) : t, im = glyphPic(g, tone), spin = rnd(-7, 7), a0 = rnd(0, TAU), up = /note|skull|heart|flame|drop|page|card|paw|bat|balloon|moon|eye|cube|shield/.test(g), z = (Math.random() < .3 ? 1.5 : 1) * (s > 1.2 ? 1.25 : 1);
    flair(q.x, q.y, q.life, tone, (c, k, p) => { c.globalAlpha = Math.min(1, (1 - k) * 3); const X = Math.round(p.x + (q.sway ? Math.sin(p.t * 5 + a0) * 6 : 0)), Y = Math.round(p.y); if (up) { c.drawImage(im, X - im.width * z / 2, Y - im.height * z / 2, im.width * z, im.height * z); return; } c.save(); c.translate(X, Y); c.rotate(Math.round((a0 + spin * p.t) * 2.55) / 2.55); c.drawImage(im, -im.width * z / 2, -im.height * z / 2, im.width * z, im.height * z); c.restore(); }, { vx: q.vx, vy: q.vy, g: q.g, drag: q.drag, solid: true });
  }
}

// ---- 효과표 ---- 색 | 쓸 때 | 맞을 때 | 터지거나 사라질 때 | 자리에 남아 있는 동안 | 꼬리의 두께. "모양:숫자:숫자"
const SPEC = {
  // 함께 쓰는 스킬
  windblade: "sky|swirl:2:30 toss:wind:3|slit:26 motif:wind:2:70|||7",
  icespear: "ice|seal:22:6 rise:snow:4:20|glint:14 motif:snow:3:80|rays:6:26 motif:snow:4||6",
  firepillar: "fire|gather:8:40|pillar:12:90 motif:flame:3:80 spark:4:140|||6",
  thunderorb: "volt|gather:12:50 seal:26:4|zap:3:24 motif:bolt:1:60||zap:3:26|5",
  poisonfog: "toxic|motif:skull:3:70||ripple:2:50|rise:skull:1:36|5",
  starfall: "gold|orbit:star:6:36 rise:star:4:30|glint:18|wave:40 rays:8:40 motif:star:6:130||8",
  lifeleaf: "leaf|sigil:34:6 rise:leaf:9:26 pillar:12:70|||||",
  minibomb: "fire|motif:sq:4:60|spark:4:150|rays:8:36 wave:34 motif:flame:3:90||4",
  guide: "holy|orbit:dot:8:26|glint:12 motif:star:1:50|||4",
  whirl: "sky|swirl:4:60 streak:8:50|slit:22||swirl:3:40 motif:wind:1:90|6",
  charge: "gold|streak:12:90 cut:50 wave:30|rays:6:34 glint:18 spark:5:170|||6",
  slam: "gold|flash:40 motif:sq:5:90|ripple:2:46 rays:6:36 motif:sq:4:120|||6",
  barrier: "ice|seal:36:6 orbit:shield:6:34 wave:44 rise:plus:5:26|||||",
  slowtime: "star|sigil:80:8 seal:54:12 ripple:3:120:1 motif:moon:6:90|||||",
  ray: "holy|gather:16:60 flash:60 seal:24:6|glint:16 spark:3:160||fan:5:90|6",
  bigbomb: "fire|flash:26 spark:6:120|rays:6:40|ripple:3:90:.8 rays:14:90 motif:flame:12:200 pillar:20:120||7",
  wardenchain: "steel|swirl:3:70 orbit:chain:8:60|glint:16 motif:chain:2:90||swirl:2:80|6",
  vinehand: "leaf|sigil:40:5 toss:leaf:6|motif:leaf:5:110 slit:24:-1.3|||6",
  banbook: "violet|seal:34:7 orbit:rune:7:40 motif:page:7:100|glint:12 motif:rune:1:50|||5",
  // 기사: 빛과 방패
  kblade: "holy|sigil:46:6 gather:10:50 cut:66:-.2 pillar:10:100|rays:8:44 glint:22 motif:plus:4:120|wave:30||12",
  kshield: "steel|orbit:shield:6:32 streak:12:90 wave:36|wave:34 motif:shield:3:110 spark:5:170|||6",
  kguard: "holy|seal:20:6 rise:plus:3:14|glint:18 slit:22 motif:plus:2:80|||8",
  // 궁수: 바람과 깃털
  arain: "green|sigil:40:8 rise:feather:8:30 pillar:10:120|motif:leaf:2:80 glint:10|motif:feather:1:50||5",
  apierce: "leaf|seal:30:8 gather:12:50 fan:7:110 streak:8:80|rays:8:44 motif:feather:5:140 wave:26|||12",
  ahawk: "gold|motif:feather:6:90 swirl:2:26|claw:3:18 motif:feather:3:90|||7",
  atrap: "leaf|motif:leaf:4:60|rays:6:30 motif:gear:4:100 wave:28||rise:leaf:1:14|4",
  // 마법사: 마법진과 별
  mblink: "violet|sigil:42:6 seal:36:7 motif:star:8:130 pillar:12:110|glint:16 motif:rune:2:80|||6",
  mbarrage: "star|sigil:56:7 orbit:rune:8:44 rise:star:7:34|glint:13 motif:star:2:90|motif:star:1:60||7",
  mcircle: "violet|rise:rune:4:24|glint:12||seal:30:7 rise:rune:2:36 rise:star:1:36|5",
  mseye: "star|orbit:eye:3:20 seal:16:5|rays:6:26 motif:star:3:90|wave:24||7",
  // 암살자: 그림자와 붉은 선
  sstrike: "shade|smoke:9:40 streak:10:80 slit:70:-.4 slit:70:.5|slit:44:-.7 slit:44:.7 motif:petal:5:140|||6",
  sfan: "blood|fan:9:90 smoke:5:24 toss:petal:5|slit:26:-.6 motif:petal:2:80|||6",
  // 사슬지기: 저승의 푸른 불
  chook: "soul|streak:6:60 motif:chain:3:80 seal:18:4|glint:18 motif:chain:3:100 wave:26|||6",
  cjail: "soul|sigil:80:8 orbit:chain:8:70 pillar:12:90|rays:7:36 motif:chain:4:120 motif:flame:2:80||swirl:3:60|6",
  csoul: "soul|motif:flame:4:70 seal:20:5|motif:flame:1:50 glint:9||rise:flame:2:30|5",
  // 늑대인간: 발톱과 붉은 달
  wpounce: "ruby|streak:10:80 motif:paw:4:80 claw:3:30|claw:3:38 motif:drop:4:130 spark:4:160|||6",
  whowl: "ruby|ripple:5:170:.8 rays:14:100 motif:paw:7:150 flash:80 pillar:14:110|motif:paw:2:70 glint:12|||6",
  wpack: "moon|motif:moon:3:60 rise:paw:3:20|claw:3:26 motif:paw:2:80|||9",
  // 뱀파이어: 피와 박쥐
  vlance: "blood|sigil:40:5 gather:14:60 fan:6:120 motif:drop:6:110|slit:50:0 motif:drop:6:150 glint:18|||13",
  vbat: "blood|smoke:7:34 motif:bat:10:160 wave:50 seal:30:5|claw:2:20 motif:drop:2:90|||6",
  vpool: "blood|ripple:2:44|motif:drop:1:60||ripple:1:40 rise:drop:2:32 rise:bat:1:28|5",
  vswarm: "blood|motif:bat:6:110 smoke:3:20|motif:drop:2:80 glint:9|||5",
  // 샌드맨: 모래와 무덤
  dfist: "sand|sigil:44:4 swirl:3:44 gather:12:60 flash:40|ripple:2:44:.9 rays:8:50 motif:sand:9:200|motif:sand:8:150||14",
  dstorm: "sand|sigil:70:8 swirl:4:80 pillar:18:120|slit:18 motif:sand:2:90||swirl:3:64 motif:sand:3:130|6",
  dsoldier: "sand|sigil:30:4 rise:sand:8:20 pillar:9:70|||||",
  dquick: "sand|ripple:3:60|motif:sand:1:60||ripple:1:50 rise:eye:1:36|5",
  // 프랑켄슈타인: 번개와 톱니
  fcharge: "volt|zap:9:90 rays:12:80 ripple:3:110:.6 motif:bolt:9:170 pillar:18:200 flash:80|zap:3:30|||6",
  fthrow: "volt|motif:gear:5:90 zap:4:30|glint:16|ripple:3:80 zap:7:70 motif:gear:8:180 rays:8:60||8",
  fstatic: "volt|zap:5:34 orbit:bolt:5:28|zap:4:26 motif:bolt:2:80|||5",
  // 좀비: 독과 뼈
  zburst: "toxic|ripple:4:110:.8 rays:12:84 motif:skull:9:160 smoke:8:70 pillar:16:90|motif:skull:1:70 glint:14|||6",
  zraise: "toxic|sigil:64:6 rise:bone:7:44 rise:skull:3:40 pillar:12:90|||||",
  zhand: "toxic|smoke:3:20 motif:bone:3:60|motif:skull:2:70 slit:16|||5",
  // 도깨비: 방망이, 동전, 푸른 불
  gclub: "goblin|sigil:54:8 orbit:coin:8:44 motif:star:7:140 flash:50|rays:8:50 motif:coin:5:150 wave:36||rise:flame:1:20|8",
  gwrestle: "goblin|streak:8:50 wave:40 motif:flame:5:90|ripple:3:70 rays:9:54 motif:star:7:170|||6",
  gfire: "goblin|orbit:flame:6:30 rise:flame:3:20|motif:flame:3:80 wave:18|||8",
  ghat: "shade|smoke:8:30 seal:26:6 motif:star:4:60|||||",
  // 구미호: 꽃잎과 달
  xcharm: "pink|sigil:48:5 fan:7:100 motif:heart:8:130 fall:petal:5:50|motif:heart:4:90 wave:22|||9",
  xrain: "moon|sigil:70:9 pillar:16:140 fall:petal:10:80 rise:moon:2:24|glint:12 motif:drop:1:60|wave:16:.4||5",
  xfire: "moon|orbit:flame:7:30 fall:petal:3:30|motif:flame:3:80 motif:petal:2:70 wave:20|||8",
  xpearl: "pink|seal:22:9 orbit:petal:5:26|motif:petal:2:70 glint:12|motif:petal:5:90||11",
  // 네크로맨서: 뼈와 초록 영혼
  nraise: "ghost|sigil:80:6 rise:skull:5:54 rise:bone:6:54 pillar:16:120|||||",
  nbone: "ghost|sigil:44:5 fan:7:120 motif:bone:7:130 gather:10:50|motif:bone:4:140 glint:18 slit:30:0|motif:bone:2:80||10",
  ncurse: "shade|seal:30:6 orbit:skull:5:34|glint:8 motif:skull:1:50|||5",
  // 쇠먹보: 불똥과 쇠
  itusk: "forge|streak:14:100 cut:54:.2 motif:gear:4:100 flash:36|rays:9:54 spark:8:220 motif:gear:3:140 wave:32|||8",
  ispike: "forge|ripple:4:90 rays:14:80 motif:gear:7:170 spark:10:230 pillar:14:80|spark:4:170 glint:14|||6",
  imagnet: "steel|gather:18:130 zap:5:50 seal:30:4 ripple:2:110:.6|zap:2:20 motif:gear:1:60|||5",
  // 메아리: 안개와 소리의 물결
  elure: "mist|ripple:4:110:1 orbit:note:6:40 rise:note:4:30|motif:note:2:80 glint:11|ripple:3:90:.9 rays:10:80 motif:note:8:160|ripple:1:70:1|6",
  epounce: "mist|smoke:5:30 streak:10:80 claw:3:34|claw:4:36 motif:claw:2:90 spark:4:160|||6",
  efog: "mist|ripple:2:60|motif:eye:1:40 glint:8||rise:eye:1:50 rise:note:1:40|5",
  // 퇴마사: 부적과 금빛 진
  tseal: "paper|seal:40:8 fan:7:90 orbit:paper:8:40|motif:paper:3:90 seal:16:4 glint:12|||8",
  tward: "paper|sigil:96:8 pillar:18:150 orbit:paper:8:70 ripple:2:100|glint:10 zap:2:18||rise:rune:2:80|5",
  tfly: "paper|orbit:paper:5:26 motif:rune:3:60|seal:16:4 motif:paper:2:80|||7",
  tburn: "fire|motif:paper:3:60|motif:flame:4:110 rays:6:36|||6",
  // 광대: 색종이와 카드
  bwarp: "party|motif:star:9:150 orbit:card:6:36 swirl:3:40 rays:8:50|motif:card:3:100 glint:16|||6",
  brocket: "party|spark:9:150 flash:36 toss:star:6|rays:8:44 motif:star:3:120|rays:16:100 ripple:3:110:1 motif:star:16:230 motif:card:6:170||11",
  bballoon: "party|motif:balloon:4:60|motif:heart:2:80|rays:9:44 wave:42 motif:star:8:150||5",
};
// 기본 공격: 색(진화하면 둘째 색) | 휘두르거나 쏠 때 | 맞을 때 | 셋째 공격에 더하는 것 | 꼬리의 두께
const BASE = {
  knight: "steel,holy|cut:40|glint:14 motif:plus:1:70|cut:56:.3 wave:26 motif:plus:4:110|8", archer: "green,leaf|fan:3:34 toss:feather:1|glint:10 motif:leaf:1:60|seal:20:6 fan:6:60|6",
  mage: "violet,star|seal:14:5|motif:star:2:70 glint:10|seal:26:7 orbit:star:5:26|8", assassin: "shade,blood|slit:34:-.4|slit:18 motif:petal:1:80|slit:46:-.5 slit:46:.5 toss:petal:4|6",
  chain: "steel,soul|streak:4:50|glint:12 motif:chain:1:70|streak:8:90 motif:flame:4:90|6", werewolf: "ruby,moon|claw:3:22|motif:drop:1:80 spark:2:130|claw:4:34 motif:paw:3:90|6",
  vampire: "blood,blood|cut:38|motif:drop:2:90|cross:48 motif:bat:4:110|6", sandman: "sand,gold|swirl:2:24 toss:sand:3|motif:sand:3:110 glint:10|ripple:2:44 motif:sand:7:150|7",
  franken: "volt,volt|cut:40:.2|zap:2:18 motif:bolt:1:70|ripple:2:50 zap:5:40 motif:gear:3:110|6", zombie: "toxic,toxic|cut:36|motif:skull:1:60 glint:9|cut:48 smoke:3:20 motif:bone:3:90|6",
  dokkaebi: "goblin,shade|cut:42|motif:star:2:90 glint:12|cut:58:.3 rays:7:44 motif:coin:4:120|6", gumiho: "pink,moon|toss:petal:3|motif:petal:2:70 wave:14|fan:5:50 motif:petal:6:100 orbit:flame:4:22|8",
  necro: "ghost,ghost|seal:14:6|motif:bone:1:70 glint:10|seal:28:6 rise:skull:2:16|9", iron: "steel,forge|cut:44:.2|spark:4:170 glint:12|ripple:3:56 rays:8:50 motif:gear:4:140|6",
  echo: "mist,mist|claw:3:24|glint:10 motif:note:1:60|claw:4:36 ripple:2:60:1 motif:note:3:90|6", exor: "paper,paper|seal:13:4|glint:10 motif:rune:1:60|seal:28:8 orbit:paper:5:26|7",
  clown: "party,party|toss:star:3|motif:star:2:90|rays:6:32 motif:card:4:110|7",
};
const readShapes = (t) => (t || "").trim().split(/\s+/).filter(Boolean).map((q) => { const [n, ...a] = q.split(":"); return [n, a.map((v) => (v === "" || isNaN(v) ? v : +v))]; });
const readSpec = (t) => { const [tone, cast, hit, end, loop, wide] = t.split("|"); return { tone: tone.split(","), cast: readShapes(cast), hit: readShapes(hit), end: readShapes(end), loop: readShapes(loop), wide: +wide || 0 }; };
const LOOK = {}, ATTACK = {};
for (const id in SPEC) LOOK[id] = readSpec(SPEC[id]);
for (const id in BASE) { const [tone, cast, hit, end, wide] = BASE[id].split("|"); ATTACK[id] = readSpec([tone, cast, hit, end, "", wide].join("|")); }
const strong = () => (G.run && G.run.evo ? 1.3 : 1); // 진화하면 더 크게
const toneOf = (L) => L.tone[G.run && G.run.evo && L.tone[1] ? 1 : 0];
function show(list, x, y, tone, d, s) { for (const [n, a] of list) SHAPE[n](x, y, tone, d, s, ...a); }

// ---- 게임에서 부르는 곳 ----
// 이 스킬을 쓰는 동안(나중에 일어나는 일까지) G.cast에 이름을 적어 둔다
function withCast(id, fn) { const old = G.cast; G.cast = id; try { return fn(); } finally { G.cast = old; } }
function castMove(h, before, id) { // 움직이며 쓰는 스킬의 뒷부분도 같은 스킬로 친다
  const m = h.move;
  if (!m || m === before || m.cast) return;
  m.cast = id;
  for (const k of ["end", "each"]) if (m[k]) { const fn = m[k]; m[k] = (...a) => { const r = withCast(id, () => fn(...a)); if (k === "end") castMove(h, m, id); return r; }; }
}
function flairCast(id) { const h = G.hero, L = LOOK[id]; if (L) show(L.cast, h.x, h.y - 18, toneOf(L), h.face, strong() * (SKILLS[id].kind === "auto" ? 1 : 1.2)); }
function flairHit(f, o, crit) {
  if ((f.flairT || 0) > G.t) return;
  const L = LOOK[G.cast] || (o.kind === "hit" || (o.from && o.from.basic) ? ATTACK[G.hero.id] : null);
  if (!L) return;
  f.flairT = G.t + .13;
  const y = midY(f), s = (crit ? 1.3 : 1) * (f.boss ? 1.2 : 1) * (o.big ? 1.2 : 1);
  show(L.hit, clamp(o.from ? o.from.x : f.x, f.x - f.w, f.x + f.w), y, toneOf(L), o.dir || G.hero.face, s);
  if (crit) SHAPE.rays(f.x, y, toneOf(L), 1, 1, 6, 34);
}
function flairSwing(h, a) {
  const L = ATTACK[h.id], last = a.i === 2 && !a.two, s = strong() * (h.s || 1), x = h.x + h.face * (a.s.box ? 12 : 20);
  if (!L) return;
  show(last ? L.end : L.cast, x, h.y - 18, toneOf(L), h.face, s);
}
function flairEnd(s) { const L = LOOK[s.cast]; if (L && L.end.length) show(L.end, s.x, s.y, toneOf(L), Math.sign(s.vx) || 1, strong() * .9); }
function flairZone(z, dt) {
  const L = LOOK[z.cast];
  if (!L || !L.loop.length || z.t < (z.delay || 0) || (z.loopT = (z.loopT || 0) - dt) > 0) return;
  z.loopT = .26;
  const h = G.hero, at = z.x || z.y ? [z.x, z.y - 18] : [h.x + h.face * 14, h.y - 18];
  show(L.loop, at[0], at[1], toneOf(L), h.face, strong() * .85);
}
// 터질 때 물결과 불똥을 더한다
const BOOM_TONE = { fire: "fire", ice: "ice", green: "toxic", soul: "soul", violet: "violet", gold: "gold", sand: "sand", red: "blood", dark: "shade" };
function flairBoom(col, x, y, s = 1) { if (!G.cast) return; const t = BOOM_TONE[col] || "gold"; SHAPE.wave(x, y, t, 1, 1, 30 * s); if (s > .7) SHAPE.spark(x, y, t, 1, 1, Math.min(9, Math.round(4 * s)), 120 + 50 * s); }
// 날아가는 것의 빛 꼬리
function flairTrail(c, s) {
  if (!s.mine) return;
  const L = LOOK[s.cast] || (s.basic ? ATTACK[G.hero.id] : null), h = s.tr || (s.tr = []);
  if (!L || !L.wide) return;
  h.push(s.x, s.y);
  if (h.length > 24) h.splice(0, 2);
  const n = h.length / 2, tone = TONE[toneOf(L)], w = L.wide * Math.min(1.5, s.s || 1) * (strong() > 1 ? 1.15 : 1), party = toneOf(L) === "party";
  c.save();
  c.globalCompositeOperation = "lighter";
  // 뒤로 갈수록 가늘어지는 띠
  const S = [];
  for (let i = 0; i < n; i++) {
    const x = h[i * 2], y = h[i * 2 + 1], j = Math.min(n - 1, i + 1), m = Math.max(0, i - 1), dx = h[j * 2] - h[m * 2], dy = h[j * 2 + 1] - h[m * 2 + 1], l = Math.hypot(dx, dy) || 1;
    S.push([x, y, -dy / l, dx / l, (i + 1) / n]);
  }
  if (n > 1) for (const [j, q, a] of [[0, 1, .45], [1, .55, .6], [2, .2, .8]]) {
    const T = party ? TONE[PARTY[(j + Math.floor(s.t * 14)) % PARTY.length]] : tone;
    c.globalAlpha = a; c.fillStyle = `rgb(${T[j]})`; c.beginPath();
    for (let i = 0; i < n; i++) c[i ? "lineTo" : "moveTo"](S[i][0] + S[i][2] * w * q * S[i][4] * .5, S[i][1] + S[i][3] * w * q * S[i][4] * .5);
    for (let i = n - 1; i >= 0; i--) c.lineTo(S[i][0] - S[i][2] * w * q * S[i][4] * .5, S[i][1] - S[i][3] * w * q * S[i][4] * .5);
    c.fill();
  }
  glow(c, s.x, s.y, w * 2.4, tone[1], .5);
  c.restore();
  c.globalAlpha = 1;
}
// 맴도는 것들의 꼬리와, 진화한 몸에서 피어오르는 기운
function orbitTrail(c, n, r, sp, w, tone) {
  const h = G.hero, mid = h.y - 18, T = TONE[tone];
  c.save();
  c.globalCompositeOperation = "lighter";
  for (let i = 0; i < n; i++) for (let j = 1; j < 12; j++) { const a = G.t * sp + i / n * TAU - j * .07; ink(c, T[j < 4 ? 2 : 1], (1 - j / 12) * .75); dotAt(c, h.x + Math.cos(a) * r, mid + Math.sin(a) * r * .72, Math.max(1, Math.round(w * (1 - j / 12)))); }
  c.restore();
  c.globalAlpha = 1;
}
const AURA = { knight: "plus", archer: "feather", mage: "star", assassin: "petal", chain: "flame", werewolf: "moon", vampire: "bat", sandman: "sand", franken: "bolt", zombie: "skull", dokkaebi: "flame", gumiho: "petal", necro: "skull", iron: "gear", echo: "note", exor: "rune", clown: "star" };
function flairBody(h, dt) {
  if (!G.run || h.soul || h.dead) return;
  if (h.dashing && !h.wasDash) { const t = toneOf(ATTACK[h.id]); SHAPE.streak(h.x, h.y - 16, t, h.face, strong(), 9, 70); SHAPE.wave(h.x - h.face * 8, h.y - 16, t, h.face, strong(), 20); }
  h.wasDash = h.dashing;
  if (!G.run.evo || (h.auraFx = (h.auraFx || 0) - dt) > 0) return;
  h.auraFx = ultOpen() ? .3 : .55;
  SHAPE.rise(h.x, h.y - 16, toneOf(ATTACK[h.id]), 1, 1, AURA[h.id], 1, 14);
}
