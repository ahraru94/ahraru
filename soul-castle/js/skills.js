// 스킬이 실제로 하는 일. AUTO는 저절로, HAND는 눌러서 나간다. p는 레벨에 따른 세기, n은 개수
"use strict";

const evo = () => !!(G.run && G.run.evo);
const nearby = (r) => nearFoe(G.hero.x, G.hero.y - 16, r || 260);
// 가까운 적부터 n마리 (모자라면 되풀이)
function targets(n, r) {
  const h = G.hero, list = G.foes.filter((f) => hittable(f) && !(f.charm > 0) && !f.asleep && Math.hypot(f.x - h.x, midY(f) - h.y + 16) < (r || 280) && inSight(f)).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x));
  return list.length ? Array.from({ length: n }, (_, i) => list[i % list.length]) : [];
}
const aimAt = (x, y, f, v) => { const a = Math.atan2(midY(f) - y, f.x - x); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v }; };
const poseFor = (n, t) => { G.hero.pose = { n, t }; };

function zapLine(x0, y0, x1, y1, wide) { const seed = Math.random() * 99; G.fx.push({ t: 0, dur: .16, x: x1, y: y1, light: ["150,210,255", 50], draw: (c, f) => bolt(c, x0, y0, x1, y1, f.t < .08 ? wide || 3 : 1, seed + Math.floor(f.t * 25)) }); }
// 번개가 적에게서 적으로 튄다
function chainZap(x, y, first, dmg, jumps, kind) {
  const done = new Set();
  let f = first, px = x, py = y;
  sfx("zap");
  for (let i = 0; f && i <= jumps; i++) {
    zapLine(px, py, f.x, midY(f));
    done.add(f);
    if (G.hero.id === "franken") ultGain(1);
    px = f.x; py = midY(f);
    hurtFoe(f, dmg * .85 ** i, { kind: kind || "skill", quiet: i > 0 });
    f = nearFoe(px, py, 110, (q) => !done.has(q));
  }
}
function skyBolt(x, y, dmg) {
  zapLine(x + rnd(-8, 8), G.cam.y - 6, x, y - 4, 4);
  boom("ice", x, y - 6, .6);
  sfx("zap");
  hitCircle(x, y - 10, 24, dmg, { kind: "skill", push: 20, quiet: true });
}
function explode(x, y, r, dmg, col, o) { boom(col || "fire", x, y, r / 25); sfx("boom"); shake(r / 16); return hitCircle(x, y, r, dmg, { kind: "skill", push: 170, lift: 110, ...o }); }
const burn = (f, p) => dot(f, "burn", .24 * p, 3);
function thornBurst() { const h = G.hero; for (let i = 0; i < 10; i++) shoot({ x: h.x, y: h.y - 16, vx: Math.cos(i / 10 * TAU) * 260, vy: Math.sin(i / 10 * TAU) * 260, pic: "poisonball", n: 0, r: 7, dmg: 1, life: .5, wall: false, pierce: 2, onHit: (f) => dot(f, "poison", .5, 4) }); boom("green", h.x, h.y - 16, 1.5); }

// 불꽃 자국 (불의 길)
function flameTrail(x, y) {
  if (G.zones.some((z) => z.trail && Math.abs(z.x - x) < 15 && Math.abs(z.y - y) < 10)) return;
  zone({ trail: true, x, y, w: 22, h: 24, life: 2.6, every: .4, dmg: .45, light: ["255,160,70", 46], over: true, onHit: (f) => burn(f, 1), draw: (c, z) => draw(c, "props", "torch" + (Math.floor(G.t * 10 + x) % 4), z.x, z.y + 1, { a: clamp((z.life - z.t) * 2, 0, .95), s: 1.1 }) });
}
function drawFlames(c, z) { const n = Math.max(1, Math.round(z.w / 20)); for (let i = 0; i < n; i++) draw(c, "fx", "ffire" + (Math.floor(G.t * 9 + i) % 2), z.x + (i - (n - 1) / 2) * 18, z.y, { a: clamp((z.life - z.t) * 2, 0, 1) }); }

// ---- 자동 스킬 ---- 쏠 상대가 없으면 false를 돌려주고 기다린다
const AUTO = {
  windblade(p, n) {
    const h = G.hero;
    if (!nearby(300)) return false;
    for (let i = 0; i < n; i++) later(i * .13, () => { sfx("swing"); const f = nearby(300), d = f ? Math.sign(f.x - h.x) || h.face : h.face; shoot({ x: h.x + d * 12, y: h.y - 18, vx: d * 400, pic: "soul-blade", n: 0, r: 17, dmg: SKILLS.windblade.d * p, pierce: 99, life: .75, push: 60, light: ["120,240,230", 44] }); });
  },
  icespear(p, n) {
    const h = G.hero, t = targets(n);
    if (!t.length) return false;
    t.forEach((f, i) => later(i * .1, () => { sfx("ice"); const x = h.x - h.face * 8, y = h.y - 34 - i * 5; shoot({ x, y, ...aimAt(x, y, f, 400), pic: "ice", n: 0, r: 8, dmg: SKILLS.icespear.d * p, life: 1.2, home: 3, wall: false, light: ["130,200,255", 34], trail: "#b0ecff", onHit: (q) => iceHit(q), end: (s) => { boom("ice", s.x, s.y, .5); } }); }));
  },
  firepillar(p, n) {
    const t = targets(n);
    if (!t.length) return false;
    t.forEach((f, i) => later(i * .2, () => firePillar(f.x + (i >= new Set(t).size ? rnd(-40, 40) : 0), f.fly ? floorY(f.x, f.y) : f.y, p)));
  },
  thunderorb(p, n) {
    const h = G.hero;
    if (!nearby(260)) return false;
    const x = h.x + h.face * 30, y = h.y - 44;
    zone({ x, y: y + 10, w: 1, h: 1, life: 3.2, every: .5, dmg: 0, over: true, light: ["150,210,255", 70], onTick: (z) => { const f = nearFoe(z.x, z.y - 10, 170); if (f) chainZap(z.x, z.y - 10, f, SKILLS.thunderorb.d * p, n); }, step: (z, dt) => { const f = nearFoe(z.x, z.y, 260); if (f) z.x = toward(z.x, f.x, 34 * dt); }, draw: (c, z) => { draw(c, "fx", "soulorb", z.x, z.y - 10 + Math.sin(G.t * 5) * 3, { s: 1.2 }); if (Math.floor(G.t * 14) % 3) bolt(c, z.x - 10, z.y - 10 + rnd(-7, 7), z.x + 10, z.y - 10 + rnd(-7, 7), 1, Math.random() * 9); } });
  },
  poisonfog(p) {
    const h = G.hero, f = nearby(240);
    if (!f) return false;
    poisonCloud(f.x, f.fly ? Math.min(f.y + 20, floorY(f.x, f.y)) : f.y, p, 4);
  },
  starfall(p, n0) {
    const h = G.hero, n = n0 * (hasCombo("meteorrain") ? 2 : 1);
    if (!nearby(320)) return false;
    for (let i = 0; i < n; i++) later(i * .16, () => {
      const list = targets(8, 320), f = list.length ? pick(list) : null, x = f ? f.x + rnd(-14, 14) : h.x + rnd(-120, 120), gy = floorY(x, (f ? f.y : h.y) - 6), d = pick([-1, 1]), H = gy - G.cam.y + 24;
      const v = 430, len = Math.hypot(H * .5, H);
      shoot({ x: x - d * H * .5, y: gy - H, vx: d * v * H * .5 / len, vy: v * H / len, pic: "star", n: 2, r: 11, dmg: 0, life: len / v, wall: false, pierce: 99, light: ["255,215,120", 60], trail: "#ffe890", end: (s) => { boom("gold", s.x, s.y - 4, 1); sfx("boom"); hitCircle(s.x, s.y - 8, 32, SKILLS.starfall.d * p, { kind: "skill", push: 60, lift: 80 }); if (hasCombo("meteorrain")) { const q = nearFoe(s.x, s.y - 8, 120); if (q) chainZap(s.x, s.y - 8, q, .7, 2); } } });
    });
  },
  lifeleaf(p, n, lv) { const h = G.hero; if (h.hp >= h.max) return false; healHero(h.max * (.04 + .01 * (lv - 1))); fx("leaf", h.x, h.y - 40, { n: 0, dur: .7, vy: -18, spin: 2 }); },
  minibomb(p, n) {
    const h = G.hero, t = targets(n, 220);
    if (!t.length) return false;
    t.forEach((f, i) => later(i * .18, () => { const dx = f.x - h.x; shoot({ x: h.x, y: h.y - 20, vx: clamp(dx / .62, -260, 260), vy: -230, grav: 760, pic: "bomb", n: 0, r: 7, dmg: 0, life: 1.1, ground: true, spin: 9 * Math.sign(dx || 1), pierce: 0, end: (s) => explode(s.x, s.y - 4, 38, SKILLS.minibomb.d * p) }); }));
  },
  guide(p, n0) {
    const n = n0 + (hasCombo("spiritwood") ? 2 : 0), t = targets(n, 250);
    if (!t.length) return false;
    t.forEach((f, i) => { const [x, y] = fairyAt(i, n); shoot({ x, y, ...aimAt(x, y, f, 380), pic: "spark", n: 0, r: 6, dmg: SKILLS.guide.d * p, life: 1, home: 5, wall: false, push: 10, quiet: true, trail: "#fff080", light: ["255,245,150", 24] }); });
  },
  kguard(p, n) {
    const h = G.hero, t = targets(n, 260);
    if (!t.length) return false;
    t.forEach((f, i) => later(i * .14, () => { sfx("magic"); const x = h.x - h.face * 16, y = h.y - 38 - i * 6; shoot({ x, y, ...aimAt(x, y, f, 470), pic: "gsword", n: 0, r: 10, dmg: SKILLS.kguard.d * p, life: 1, home: 6, wall: false, pierce: 1, light: ["255,215,120", 40], trail: "#ffe890" }); }));
  },
  ahawk(p, n) {
    const h = G.hero, t = targets(n, 300);
    if (!t.length) return false;
    t.forEach((f, i) => later(i * .2, () => shoot({ x: h.x, y: h.y - 40, ...aimAt(h.x, h.y - 40, f, 330), pic: "hawk", n: 2, fps: 9, r: 13, dmg: SKILLS.ahawk.d * p, life: 1.8, home: 7, wall: false, pierce: 2, again: .45, noTurn: true, push: 30, step: (s, dt) => { if (s.aim && s.seen.size && s.t > .4) s.vy -= 260 * dt; } })));
  },
  atrap(p, n) {
    const h = G.hero;
    if (!h.ground || !nearby(300)) return false;
    const mine = G.zones.filter((z) => z.trap);
    if (mine.length >= n + 2) mine[0].t = 99;
    // 적이 오는 길목에 던져 놓는다
    const f0 = targets(9, 230).find((q) => !q.fly), want = f0 ? h.x + clamp((f0.x - h.x) * (f0.fixed || f0.boss ? 1 : .55), -130, 130) : h.x, tx = Math.abs(floorY(want, h.y - 4) - h.y) < 3 ? want : h.x;
    if (tx !== h.x) G.fx.push({ t: 0, dur: .24, x: tx, y: h.y, draw: (c, q) => { const k = q.t / q.dur; draw(c, "fx", "trap1", lerp(h.x, tx, k), h.y - Math.sin(k * Math.PI) * 34, { rot: k * 6 }); } });
    zone({ trap: true, x: tx, y: h.y, w: 26, h: 14, life: 14, every: .05, delay: .3, dmg: 0, draw: (c, z) => { if (z.t > .24 || z.x === h.x) draw(c, "fx", "trap" + (z.shut ? 0 : 1), z.x, z.y); }, step: (z) => {
      if (z.shut) return;
      const f = G.foes.find((q) => hittable(q) && !q.fly && inBox(q, [z.x - 13, z.y - 14, z.x + 13, z.y]));
      if (!f || z.t < .3) return;
      z.shut = true; z.life = z.t + .8;
      sfx("block");
      hurtFoe(f, SKILLS.atrap.d * p, { kind: "skill", stun: 1.6, push: 0 });
      if (hasCombo("hunting")) { poisonCloud(z.x, z.y, 1.2, 3); arrowRain(z.x, 1, 6); }
    } });
  },
  mcircle(p) {
    const f = nearby(260);
    if (!f) return false;
    zone({ x: f.x, y: f.fly ? f.y + 14 : f.y, w: 84, h: 62, life: 3, every: .4, dmg: SKILLS.mcircle.d * p, kind: "skill", light: ["200,150,255", 80], o: { quiet: true, push: 0 }, draw: (c, z) => { draw(c, "fx", "ring-violet", z.x, z.y - 2, { sx: Math.min(1, z.t * 5) * (1 + Math.sin(G.t * 8) * .03), sy: 1, a: clamp((z.life - z.t) * 3, 0, 1) }); }, onTick: (z) => { for (let i = 0; i < 3; i++) bits(z.x, z.y - 4, 2, { rx: 36, color: ["#d0a0ff", "#ffffff"], v: 8, vy: -90, g: 0, life: .5, glow: true }); } });
    sfx("magic");
  },
  mseye(p, n) {
    const h = G.hero, t = targets(n, 270);
    if (!t.length) return false;
    h.eyeN = ((h.eyeN || 0) + 1) % 3;
    const [x, y] = eyeAt(), d = SKILLS.mseye.d * p;
    t.forEach((f, i) => later(i * .1, () => {
      if (h.eyeN === 0) { sfx("fire"); shoot({ x, y, ...aimAt(x, y, f, 330), pic: "fireball", n: 2, r: 9, dmg: d, home: 3, wall: false, life: 1.2, light: ["255,170,80", 40], onHit: (q) => fireHit(q, p), end: (s) => boom("fire", s.x, s.y, .6) }); }
      else if (h.eyeN === 1) { sfx("ice"); shoot({ x, y, ...aimAt(x, y, f, 380), pic: "ice", n: 0, r: 8, dmg: d, home: 3, wall: false, life: 1.2, light: ["130,200,255", 34], onHit: (q) => iceHit(q), end: (s) => boom("ice", s.x, s.y, .5) }); }
      else chainZap(x, y, f, d, 1);
    }));
  },
  csoul(p, n) {
    const t = [...new Set(targets(n + 1, 230))];
    if (!t.length) return false;
    sfx("chain");
    zone({ x: t[0].x, y: t[0].y, w: 1, h: 1, life: 4, every: .5, dmg: 0, over: true, onTick: () => { for (const f of t) if (hittable(f)) hurtFoe(f, SKILLS.csoul.d * p * (t.length > 1 ? 1 : 1.3), { kind: "skill", push: 0, quiet: true }); }, draw: (c, z) => { const live = t.filter((f) => !f.dead), h = G.hero; c.globalAlpha = .9; if (live.length === 1) chainLine(c, h.x, h.y - 16, live[0].x, midY(live[0]), "#90f4e8", "#28b4c0"); for (let i = 1; i < live.length; i++) chainLine(c, live[i - 1].x, midY(live[i - 1]), live[i].x, midY(live[i]), "#90f4e8", "#28b4c0"); c.globalAlpha = 1; if (!live.length) z.t = 99; } });
  },
  wpack(p, n) {
    const h = G.hero, f = nearby(300);
    if (!f) return false;
    const d = Math.sign(f.x - h.x) || h.face;
    for (let i = 0; i < n; i++) later(i * .22, () => { sfx("swing"); shoot({ x: h.x - d * 10, y: h.y, vx: d * 300, pic: "wolf", n: 3, fps: 11, r: 15, dmg: SKILLS.wpack.d * p, pierce: 3, life: 1.25, noTurn: true, push: 60, wall: false, light: ["150,210,255", 40], step: (s) => { const g = floorY(s.x, s.y - 26); s.y = Math.abs(g - s.y) < 40 ? toward(s.y, g, 5) : s.y; if (wallAt(s.x, s.y - 12)) s.t = 99; } }); });
  },
  vpool(p) {
    const f = nearby(240);
    if (!f) return false;
    zone({ x: f.x, y: f.fly ? floorY(f.x, f.y) : f.y, w: 76, h: 40, life: 4, every: .4, dmg: SKILLS.vpool.d * p, kind: "dot", light: ["255,90,110", 60], onHit: () => leech(1, G.hero.max * .006), draw: (c, z) => draw(c, "fx", "blood" + (Math.floor(G.t * 6) % 3), z.x, z.y, { sx: 1.6, sy: 1.2, a: clamp((z.life - z.t) * 3, 0, 1) }) });
  },
  vswarm(p, n) {
    const h = G.hero, t = targets(n, 270);
    if (!t.length) return false;
    t.forEach((f, i) => later(i * .1, () => batShot(h.x, h.y - 20, p, SKILLS.vswarm.d)));
  },
  dsoldier(p, n) {
    if (!nearby(280)) return false;
    const have = G.pets.filter((q) => q.kind === "soldier" && !q.stay).length;
    if (have >= n + 1) return false;
    addPet("soldier", { life: 6, dmg: SKILLS.dsoldier.d * p });
  },
  dquick(p) {
    const f = nearby(230);
    if (!f) return false;
    quicksand(f.x, f.fly ? floorY(f.x, f.y) : f.y, 96, p, 4);
  },
  fstatic(p, n) {
    const h = G.hero, t = [...new Set(targets(n, 130))];
    if (!t.length) return false;
    sfx("zap");
    for (const f of t) { zapLine(h.x, h.y - 26, f.x, midY(f)); hurtFoe(f, SKILLS.fstatic.d * p, { kind: "skill", push: 20 }); }
  },
  zhand(p, n) {
    const h = G.hero;
    if (!nearby(280)) return false;
    for (let i = 0; i < n; i++) shoot({ x: h.x + (i - (n - 1) / 2) * 20, y: h.y, vx: h.face * 70, pic: "hand", n: 2, fps: 6, r: 11, dmg: SKILLS.zhand.d * p, life: 4, noTurn: true, wall: false, pierce: 2, again: .6, push: 0, onHit: (f, s) => { stun(f, .7); s.grab = f; }, step: (s, dt) => { const f = nearFoe(s.x, s.y - 8, 260, (q) => !q.fly), g = floorY(s.x, s.y - 14); if (f) s.vx = Math.sign(f.x - s.x) * (Math.abs(f.x - s.x) < 6 ? 1 : 115); s.y = Math.min(g, s.y + 260 * dt); if (s.y > g - 1) s.y = g; } });
  },
  gfire(p, n) { return wispShots("gfire", p, n, SKILLS.gfire.d, "#80f0b0", (f) => burn(f, p)); },
  xfire(p, n) { return wispShots("ffire", p, n, SKILLS.xfire.d, "#90d0ff"); },
  ghat() {
    const h = G.hero;
    if (!nearby(150)) return false;
    h.buff.hide = 1.5;
    h.ghat = true;
    bits(h.x, h.y - 16, 16, { color: ["#7c70a0", "#4c4068"], v: 50, g: -20, life: .6 });
    say(h.x, h.y - 40, "감투!", "#e0d0ff");
  },
  xpearl(p, n) {
    const h = G.hero, f = nearby(260);
    if (!f) return false;
    const d = Math.sign(f.x - h.x) || h.face;
    for (let i = 0; i < n; i++) later(i * .2, () => shoot({ x: h.x, y: h.y - 18, vx: d * 300, vy: rnd(-30, 30), pic: "pearl", n: 0, r: 12, dmg: SKILLS.xpearl.d * p, life: 2.4, wall: false, pierce: 99, again: .4, push: 10, light: ["255,170,210", 50], trail: "#ffb0d0", onHit: () => healHero(h.max * .008, true), step: (s, dt) => { if (s.t > .5) { const a = Math.atan2(h.y - 18 - s.y, h.x - s.x), v = Math.min(420, 120 + s.t * 220); s.vx = lerp(s.vx, Math.cos(a) * v, .12); s.vy = lerp(s.vy, Math.sin(a) * v, .12); if (s.t > .8 && Math.hypot(h.x - s.x, h.y - 18 - s.y) < 14) s.t = 99; } else s.vx *= 1 - dt * 1.4; } }));
  },
};

function firePillar(x, y, p) {
  sfx("fire");
  fx("pillar", x, y, { dur: .5, light: ["255,160,70", 90] });
  for (let i = 0; i < 3; i++) later(i * .12, () => { for (const f of G.foes) if (hittable(f) && inBox(f, [x - 15, y - 78, x + 15, y + 2])) { fireHit(f, p); hurtFoe(f, SKILLS.firepillar.d * p / 3, { kind: "skill", push: 0, lift: i ? 0 : 130, quiet: i > 0 }); } });
}
// 원소 폭발: 느려진 적에게 불이 닿으면 터진다
function fireHit(f, p) { burn(f, p); if (hasCombo("element") && f.slowT > 0 && !(f.popT > G.t)) { f.popT = G.t + 1; explode(f.x, midY(f), 50, 2.4 * p, "violet"); } }
function iceHit(f) { slowFoe(f, 2.2, .5); if (hasCombo("element") && f.dots.burn && f.dots.burn.t > 0 && !(f.popT > G.t)) { f.popT = G.t + 1; explode(f.x, midY(f), 50, 2.4, "violet"); } }
function poisonCloud(x, y, p, life) {
  const red = hasCombo("redfog");
  zone({ x, y, w: 96, h: 58, life, every: .5, dmg: SKILLS.poisonfog.d * p, kind: "dot", o: { poison: true }, over: true, onHit: (f) => { dot(f, "poison", .2 * p, 3); if (red) leech(1, G.hero.max * .008); }, draw: (c, z) => { const a = clamp(Math.min(z.t * 3, (z.life - z.t) * 2), 0, .72); draw(c, "fx", (red ? "fog" : "poison") + (Math.floor(z.t * 4) % 3), z.x - 13, z.y - 20, { a }); draw(c, "fx", (red ? "fog" : "poison") + (Math.floor(z.t * 4 + 1) % 3), z.x + 15, z.y - 27, { a, flip: true }); } });
}
function quicksand(x, y, w, p, life) {
  zone({ x, y, w, h: 34, life, every: .5, dmg: SKILLS.dquick.d * p, kind: "dot", step: (z, dt) => { for (const f of G.foes) if (hittable(f) && !f.fly && inBox(f, [x - w / 2, y - 34, x + w / 2, y + 2])) { f.quick = .3; slowFoe(f, .3, .4); if (!f.boss && !f.fixed) f.x = toward(f.x, x, 40 * dt); } if (Math.random() < dt * 20) bits(x, y - 2, 1, { rx: w / 2, color: ["#e6c488", "#c4965a"], v: 20, vy: -26, life: .4 }); }, draw: (c, z) => { const a = clamp((z.life - z.t) * 3, 0, 1); c.globalAlpha = a; for (const [k, col] of [[1, "#8a6038"], [.72, "#6a4426"], [.42, "#4a2f20"]]) { c.fillStyle = col; const ww = w * k; for (let i = 0; i < 4; i++) c.fillRect(Math.round(x - ww / 2 + i * 3), Math.round(y - 1 + i * (k > .9 ? 1 : .8)), Math.round(ww - i * 6), 1); } c.globalAlpha = 1; } });
}
function batShot(x, y, p, d) { shoot({ x, y, vx: rnd(-160, 160), vy: rnd(-200, -60), pic: "minibat", n: 2, fps: 12, r: 8, dmg: d * p, life: 2.4, home: 7, homeAfter: .15, wall: false, noTurn: true, push: 10, quiet: true, onHit: () => healHero(G.hero.max * .006, true) }); }
function wispShots(pic, p, n, d, trail, onHit) {
  const h = G.hero;
  if (!nearby(280)) return false;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * .9; shoot({ x: h.x + Math.cos(a) * 16, y: h.y - 20 + Math.sin(a) * 16, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, pic, n: 2, r: 9, dmg: d * p, life: 2.2, home: 8, homeAfter: .25, wall: false, noTurn: true, push: 20, trail, light: [pic === "gfire" ? "120,240,180" : "120,180,255", 34], onHit, step: (s, dt) => { if (s.t > .25) { const v = Math.hypot(s.vx, s.vy), k = Math.min(340, v + 420 * dt) / (v || 1); s.vx *= k; s.vy *= k; } } }); }
  sfx("fire");
}
function arrowRain(x, p, n) {
  const gy = floorY(x, G.hero.y - 10);
  for (let i = 0; i < n; i++) later(i * .07, () => { const px = x + rnd(-48, 48), g = floorY(px, gy - 20); sfx("bow"); shoot({ x: px, y: G.cam.y - 10, vx: 0, vy: 620, pic: evo() ? "arrow2" : "arrow", n: 0, r: 11, dmg: SKILLS.arain.d * p, life: (g - G.cam.y + 10) / 620, wall: false, pierce: 2, push: 10, quiet: i % 3 > 0, end: (s) => fx("dust", s.x, s.y, { dur: .2, s: .6 }) }); });
}

// ---- 수동 스킬 ---- false를 돌려주면 다시 쓰는 시간이 돌지 않는다
const HAND = {
  whirl(p) {
    const h = G.hero, d = h.face;
    sfx("swing2");
    poseFor("cast1", .25);
    zone({ x: h.x + d * 26, y: h.y, w: 58, h: 72, life: 1.7, every: .24, dmg: SKILLS.whirl.d * p, kind: "skill", o: { quiet: true, push: 0 }, over: true, light: ["130,240,230", 70], step: (z, dt) => { const nx = z.x + d * 125 * dt; if (!wallAt(nx + d * 14, z.y - 12)) z.x = nx; const g = floorY(z.x, z.y - 30); z.y = toward(z.y, g, 200 * dt); for (const f of G.foes) if (hittable(f) && !f.boss && !f.d.heavy && Math.abs(f.x - z.x) < 70 && Math.abs(f.y - z.y) < 80) { f.x = toward(f.x, z.x, 95 * dt); if (!f.fly) f.vy = Math.min(f.vy, -30); } }, draw: (c, z) => draw(c, "fx", "wind" + (Math.floor(z.t * 16) % 4), z.x, z.y, { a: clamp((z.life - z.t) * 4, 0, .95) }) });
  },
  charge(p) {
    const h = G.hero, seen = new Set();
    sfx("dash");
    h.dashing = true;
    h.move = { t: .3, vx: h.face * 440, vy: 0, inv: true, pose: "dash", each: () => { addGhost(h, "255,230,160"); for (const f of G.foes) if (!seen.has(f) && hittable(f) && inBox(f, [h.x - 20, h.y - 36, h.x + 20, h.y + 2])) { seen.add(f); hurtFoe(f, SKILLS.charge.d * p, { kind: "skill", push: 150, dir: h.face, big: true }); } hitCracks([h.x - 14, h.y - 30, h.x + 14, h.y]); if (hasCombo("firepath") && h.ground) flameTrail(h.x, h.y); } };
  },
  slam(p) {
    const h = G.hero;
    const land = () => {
      shake(8); sfx("slam");
      poseFor("c3", .22);
      const r = 74;
      hitCircle(h.x, h.y - 10, r, SKILLS.slam.d * p, { kind: "skill", lift: 240, push: 70, big: true, stun: .5 });
      for (const d of [-1, 1]) { fx("gold-wave", h.x + d * 34, h.y, { n: 3, dur: .3, flip: d < 0, vx: d * 90 }); fx("dust", h.x + d * 20, h.y, { dur: .35, s: 1.4 }); }
      if (hasCombo("tomb")) quicksand(h.x, h.y, 200, 1.3, 4.5);
      if (hasCombo("stormheart")) for (let i = 0; i < 6; i++) later(.06 * i, () => { const x = h.x + (i % 2 ? 1 : -1) * (26 + i * 16); skyBolt(x, floorY(x, h.y - 20), 1.5); });
    };
    const fall = () => { h.move = { t: 1.2, vx: 0, vy: 620, inv: true, pose: "c1", steady: true, each: () => { if (h.ground) h.move.t = 0; }, end: land }; };
    h.atkS = null;
    if (h.ground) { h.ground = false; h.move = { t: .2, vx: h.face * 60, vy: -330, inv: true, pose: "c0", steady: true, keep: true, end: fall }; sfx("jump"); } else fall();
  },
  barrier(p, n, lv) { const h = G.hero; h.shield = Math.max(h.shield, h.max * (.25 + .05 * (lv - 1))); h.shieldT = 5; sfx("heal"); fx("ring-soul", h.x, h.y - 2, { n: 0, dur: .4, s: 1.2 }); if (hasCombo("thorngarden")) thornBurst(); },
  slowtime(p, n, lv) { G.slow = 4 + .5 * (lv - 1); sfx("evolve"); toast("시간이 느려져요", "slowtime"); },
  ray(p) { beamFrom(() => [G.hero.x + G.hero.face * 14, G.hero.y - 18], () => G.hero.face, SKILLS.ray.d * p, .75, ["#f0b038", "#ffe890", "#ffffff"], "255,220,130"); const h = G.hero; h.move = { t: .75, vx: 0, vy: h.ground ? 0 : 20, pose: "cast1", steady: true }; },
  bigbomb(p) { const h = G.hero; poseFor("cast1", .2); sfx("swing2"); shoot({ x: h.x + h.face * 10, y: h.y - 30, vx: h.face * 210 + h.vx * .3, vy: -210, grav: 720, pic: "bigbomb", n: 0, r: 13, dmg: 0, life: 1.4, ground: true, spin: 5 * h.face, end: (s) => { explode(s.x, s.y - 6, 66, SKILLS.bigbomb.d * p, "fire", { big: true, stun: .4 }); for (let i = 0; i < 4; i++) later(.05 * i, () => boom("fire", s.x + rnd(-40, 40), s.y - rnd(0, 40), .9)); } }); },
  wardenchain(p) {
    const h = G.hero, R = 96;
    sfx("chain");
    zone({ follow: h, x: h.x, y: h.y, w: 1, h: 1, life: .95, every: .02, dmg: 0, over: true, step: (z) => { const a = -.4 + z.t / .95 * TAU * 2 * h.face, x = h.x + Math.cos(a) * R * Math.min(1, z.t * 6), y = h.y - 20 + Math.sin(a) * R * .55 * Math.min(1, z.t * 6); z.bx = x; z.by = y; for (const f of G.foes) if (hittable(f) && !(f.wcT > G.t) && (touch(f, x, y, 24) || touch(f, lerp(h.x, x, .55), lerp(h.y - 20, y, .55), 20))) { f.wcT = G.t + .34; hurtFoe(f, SKILLS.wardenchain.d * p, { kind: "skill", push: -170, dir: Math.sign(f.x - h.x) || 1, big: true }); } hitCracks([x - 12, y - 12, x + 12, y + 12]); }, draw: (c, z) => { if (z.bx === undefined) return; chainLine(c, h.x, h.y - 18, z.bx, z.by); draw(c, "fx", "bigiron", z.bx, z.by, { rot: z.t * 9 }); } });
    h.move = { t: .5, vx: 0, pose: "c1", steady: true };
  },
  vinehand(p, n) {
    const h = G.hero, d = h.face;
    poseFor("c3", .3);
    for (let i = 0; i < n; i++) later(.05 + i * .08, () => { const x = h.x0 + d * (32 + i * 30), y = floorY(x, h.y0 - 24); if (Math.abs(y - h.y0) > 60) return; sfx("crack"); rootAt(x, y); hitBox([x - 16, y - 52, x + 16, y + 2], SKILLS.vinehand.d * p, { kind: "skill", stun: 1.2, push: 0, cx: x }); });
    h.x0 = h.x; h.y0 = h.y;
  },
  banbook(p, n, lv) { addPet("book", { life: 5 + .5 * (lv - 1), dmg: SKILLS.banbook.d * p }); sfx("magic"); },
  kblade(p) {
    const h = G.hero, col = evo() ? "gold" : "steel";
    h.move = { t: .14, vx: h.face * 30, pose: "c0", steady: true, end: () => {
      poseFor("b1", .26); sfx("swing2"); shake(4); h.vx = h.face * 260;
      hitBox(faceBox(h, [-24, -62, 82, 5]), SKILLS.kblade.d * p, { kind: "skill", push: 230, lift: 90, big: true });
      fx(col + "-s0", h.x, h.y + 6, { dur: .22, flip: h.face < 0, s: 1.6 });
      shoot({ x: h.x + h.face * 24, y: h.y - 22, vx: h.face * 430, pic: col + "-blade", n: 0, s: 1.5, r: 24, dmg: SKILLS.kblade.d * p * .4, pierce: 99, life: .6, light: ["255,225,150", 60] });
    } };
  },
  kshield(p) {
    const h = G.hero, seen = new Set();
    sfx("dash");
    if (hasCombo("march")) { h.shield = Math.max(h.shield, h.max * .15); h.shieldT = Math.max(h.shieldT, 4); }
    h.move = { t: .36, vx: h.face * 390, vy: 0, block: true, inv: false, steady: true, stopWall: true, pose: "slide", each: () => { addGhost(h, "190,215,255"); for (const f of G.foes) if (!seen.has(f) && hittable(f) && inBox(f, [h.x - 22, h.y - 38, h.x + 22, h.y + 2])) { seen.add(f); hurtFoe(f, SKILLS.kshield.d * p, { kind: "skill", push: 330, dir: h.face, stun: 1, big: true }); } hitCracks([h.x - 16, h.y - 30, h.x + 16, h.y]); }, end: () => { if (!hasCombo("march")) return; explode(h.x + h.face * 20, h.y - 14, 70, 2.6 * p, "gold", { big: true }); for (const d of [-1, 1]) fx("gold-wave", h.x + d * 30, h.y, { n: 3, dur: .3, flip: d < 0, vx: d * 120 }); } };
  },
  arain(p, n) { const h = G.hero, f = nearby(300); poseFor("b1", .3); arrowRain(f ? f.x : h.x + h.face * 110, p, n); },
  apierce(p) {
    const h = G.hero;
    h.move = { t: .16, vx: 0, vy: h.ground ? undefined : 0, pose: "c1", steady: true, end: () => { sfx("bow"); shake(3); poseFor("c3", .2); shoot({ x: h.x + h.face * 14, y: h.y - 18, vx: h.face * 720, pic: "arrow2", n: 0, s: 2, r: 15, dmg: SKILLS.apierce.d * p, pierce: 99, life: .7, wall: false, push: 160, o: { big: true }, light: ["255,225,140", 70], trail: "#ffe890" }); h.vx = -h.face * 230; } };
  },
  mblink(p) {
    const h = G.hero, x0 = h.x;
    boom("violet", h.x, h.y - 16, 1.4); hitCircle(h.x, h.y - 16, 44, SKILLS.mblink.d * p, { kind: "skill", push: 120, big: true });
    let x = h.x;
    for (let i = 4; i <= 118; i += 4) { const q = h.x + h.face * i; if (wallAt(q + h.face * 6, h.y - 4) || wallAt(q + h.face * 6, h.y - 24)) break; x = q; }
    for (let i = 1; i < 5; i++) h.ghosts.push({ x: lerp(x0, x, i / 5), y: h.y, frame: "dash", face: h.face, t: .1 + i * .05, rgb: "200,150,255" });
    h.x = x; h.inv = Math.max(h.inv, .35); h.vy = Math.min(h.vy, 0);
    later(.02, () => { boom("violet", h.x, h.y - 16, 1.4); hitCircle(h.x, h.y - 16, 44, SKILLS.mblink.d * p, { kind: "skill", push: 120, big: true }); });
    sfx("soul");
  },
  mbarrage(p, n) {
    const h = G.hero;
    h.move = { t: .35, vx: 0, vy: h.ground ? undefined : 0, pose: "c1", steady: true };
    for (let i = 0; i < n; i++) later(i * .055, () => { sfx("magic"); const a = (h.face > 0 ? 0 : Math.PI) + h.face * rnd(-1.5, .2); shoot({ x: h.x + h.face * 8, y: h.y - 36, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, pic: evo() ? "soulball" : "orb", n: 2, r: 9, dmg: SKILLS.mbarrage.d * p, life: 2, home: 8, homeAfter: .12, wall: false, push: 20, quiet: i % 3 > 0, trail: "#d0a0ff", light: ["200,150,255", 30], end: (s) => boom("violet", s.x, s.y, .5) }); });
  },
  sstrike(p) {
    const h = G.hero, f = nearFoe(h.x + h.face * 50, h.y - 16, 210);
    sfx("dash");
    for (let i = 0; i < 4; i++) addGhost(h, "150,110,230");
    if (f) { const side = -(f.face || 1), x = f.x + side * (f.w + 12); if (!wallAt(x, f.y - 10)) { h.x = x; h.y = f.y; } h.face = Math.sign(f.x - h.x) || 1; h.vy = 0; if (wallAt(h.x, h.y - 4)) h.y = floorY(h.x, h.y - 30); } else h.vx = h.face * 300;
    h.inv = Math.max(h.inv, .4);
    poseFor("c2", .2);
    later(.05, () => { sfx("swing2"); fx((evo() ? "red" : "violet") + "-s0", h.x, h.y, { dur: .2, flip: h.face < 0, s: 1.3 }); hitBox(faceBox(h, [-14, -48, 62, 6]), SKILLS.sstrike.d * p, { kind: "skill", crit: true, push: 90, big: true }); });
  },
  sfan(p, n) {
    const h = G.hero, throwAll = () => { sfx("swing"); for (let i = 0; i < n; i++) { const a = (h.face > 0 ? 0 : Math.PI) + (i - (n - 1) / 2) * .13, back = hasCombo("thousand"); shoot({ x: h.x + h.face * 10, y: h.y - 18, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, pic: "knife2", n: 0, r: 7, dmg: SKILLS.sfan.d * p, life: back ? 1.1 : .55, pierce: back ? 99 : 1, again: .35, wall: !back, push: 20, quiet: i % 2 > 0, step: back ? (s, dt) => { if (s.t > .35) { const b = Math.atan2(h.y - 18 - s.y, h.x - s.x); s.vx = lerp(s.vx, Math.cos(b) * 520, .14); s.vy = lerp(s.vy, Math.sin(b) * 520, .14); if (Math.hypot(h.x - s.x, h.y - 18 - s.y) < 14) s.t = 99; } } : null }); } };
    h.dashing = true;
    // 먼저 던지고 파고들어야 코앞의 적도 여러 자루를 맞는다
    throwAll();
    h.move = { t: .12, vx: h.face * 380, vy: 0, inv: true, pose: "dash", each: () => addGhost(h, "150,110,230"), end: () => { poseFor("a1", .15); if (hasCombo("thousand")) later(.1, throwAll); } };
  },
  chook(p) {
    const h = G.hero, tap = !!(input.aim && input.aim.tap), at = chainAim(h), onFoe = at && G.foes.some((f) => hittable(f) && touch(f, at.x, at.y, tap ? 12 : 6)), spot = at && !onFoe && chainSpot(at, tap ? 16 : 5), to = spot || at, len = HOOK, ox = h.x, oy = h.y - 17;
    let up = held("up"), dx, dy;
    if (to) {
      const a = Math.atan2(to.y - oy, to.x - ox);
      dx = Math.cos(a); dy = Math.sin(a); up = dy < -.4;
      if (Math.abs(to.x - ox) > 4) h.face = Math.sign(to.x - ox);
    } else { const a = up ? (held("left") || held("right") ? -1.05 : -Math.PI / 2) : -.02; dx = Math.cos(a) * h.face; dy = Math.sin(a); }
    // 겨눈 기둥이나 상자가 있으면 그것에만 걸린다. 겨누지 않았으면 적이 먼저고, 적이 없을 때 지나는 길의 기둥이나 상자에 걸린다
    const stop = spot ? Math.hypot(spot.x - ox, spot.y - oy) : 1e9;
    let hitF = null, d = 0, wall = false, got = null, gotD = 0;
    for (d = 6; d < len; d += 5) {
      const x = ox + dx * d, y = oy + dy * d;
      hitF = G.foes.find((f) => hittable(f) && touch(f, x, y, 11));
      if (hitF) break;
      if (d >= stop) { got = spot; gotD = stop; break; }
      if (wallAt(x, y)) { wall = true; break; }
      if (!at && !got && d > 26 && (got = lineSpot(x, y, dy < -.4))) gotD = d;
    }
    if (hitF) got = null;
    if (got) { d = gotD; wall = false; }
    if (wall) got = ledgeAt(ox + dx * d, oy + dy * d, dx, dy); // 벽 윗모서리 가까이에 걸리면 그 위로 올라선다
    const X = ox + dx * Math.min(d, len), Y = oy + dy * Math.min(d, len), box = got && got.box;
    sfx("chain");
    G.fx.push({ t: 0, dur: .32, x: X, y: Y, draw: (c, f) => { const k = f.t < .08 ? f.t / .08 : 1, tx = hitF && !hitF.dead ? hitF.x : box ? box.px : X, ty = hitF && !hitF.dead ? midY(hitF) : box ? box.py - 12 : Y; chainLine(c, h.x, h.y - 17, lerp(h.x, tx, k), lerp(h.y - 17, ty, k), evo() ? "#90f4e8" : null, evo() ? "#28b4c0" : null); draw(c, "fx", "hook", lerp(h.x, tx, k), lerp(h.y - 17, ty, k), { rot: Math.atan2(dy, dx) }); } });
    if (box) { poseFor("a1", .25); later(.08, () => yankBox(box, p)); return 1; }
    if (hitF && !hitF.boss && !hitF.fixed && !hitF.d.heavy) {
      later(.08, () => { hurtFoe(hitF, SKILLS.chook.d * p, { kind: "skill", push: 0, stun: .35 }); if (!hitF.dead) hitF.pull = { x: h.x + h.face * 24, y: h.y, t: .22 }; });
      poseFor("a1", .25);
    } else if (hitF || got || (wall && !(dy > .3 && d < 30))) {
      const tx = hitF ? X - dx * (hitF.w + 8) : got && got.side ? got.side : got && got.land !== undefined ? got.x : X - dx * 10, ty = hitF ? Math.min(Y + 14, floorY(X, Math.min(Y, hitF.y - 4))) : got && got.land !== undefined ? got.land : got ? Math.min(Y + 17, floorY(X, Y)) : Y + 17 - dy * 16, dist = Math.hypot(tx - h.x, ty - h.y), t = clamp(dist / 560, .06, .4);
      h.move = { t, vx: (tx - h.x) / t, vy: (ty - h.y) / t, inv: true, steady: true, pose: "dash", each: () => addGhost(h, h.c.light), end: () => { h.jumps = 1; if (got && got.land !== undefined && landOn(h, got)) return; h.vy = got && up ? -230 : up ? -170 : -60; h.dashN = h.c.dash.n; if (got) { sfx("block"); bits(X, Y, 8, { color: ["#ffffff", "#c6cbd8", "#ffe890"], v: 80, life: .35 }); } if (hitF) { hurtFoe(hitF, SKILLS.chook.d * p, { kind: "skill", push: 0, big: true }); fx("steel-s0", h.x, h.y, { dur: .18, flip: h.face < 0, s: 1.2 }); } } };
    } else return .3;
  },
  cjail(p) {
    const h = G.hero, list = foesNear(h.x, h.y - 16, 150), big = list.find((f) => f.boss), y = h.y;
    let x = big ? big.x : h.x + h.face * 34; // 우두머리는 끌려오지 않으니 그 자리에서 조인다
    sfx("chain");
    poseFor("c1", .3);
    for (const f of list) { stun(f, 1.4); if (!f.boss && !f.fixed) f.pull = { x: x + rnd(-10, 10), y: f.fly ? y - 18 : y, t: .3 }; }
    zone({ x, y, w: 1, h: 1, life: .75, every: 9, dmg: 0, over: true, step: () => { if (big && !big.dead) x = big.x; }, draw: (c, z) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + z.t * 2, r = 120 * (1 - z.t / .75) + 12; chainLine(c, x + Math.cos(a) * r, y - 18 + Math.sin(a) * r * .6, x, y - 18, evo() ? "#90f4e8" : null, evo() ? "#28b4c0" : null); } }, end: () => { sfx("block"); shake(5); boom(evo() ? "soul" : "gold", x, y - 18, 1.5); hitCircle(x, y - 18, 56, SKILLS.cjail.d * p, { kind: "skill", push: 40, big: true, stun: .5 }); } });
  },
  wpounce(p) {
    const h = G.hero, f = nearFoe(h.x + h.face * 70, h.y - 16, 190), dx = f ? clamp(f.x - h.x, -190, 190) : h.face * 130, seen = new Set(), kills = G.run.kills;
    h.face = Math.sign(dx) || h.face;
    sfx("dash");
    h.ground = false;
    h.vy = -230;
    h.move = { t: .5, vx: dx / .42, inv: true, steady: true, pose: "b1", each: () => { addGhost(h, evo() ? "150,210,255" : "255,150,120"); for (const q of G.foes) if (!seen.has(q) && hittable(q) && inBox(q, [h.x - 24, h.y - 40, h.x + 24, h.y + 6])) { seen.add(q); fx((evo() ? "ice" : "red") + "-cl", h.x, h.y, { dur: .18, flip: h.face < 0, s: 1.3 }); hurtFoe(q, SKILLS.wpounce.d * p, { kind: "skill", push: 60, big: true }); if (q.dead) h.cds.wpounce = .15; } if (h.ground && h.move.t < .4) h.move.t = 0; }, end: () => { fx("dust", h.x, h.y, { dur: .3, s: 1.2 }); if (G.run.kills > kills) h.cds.wpounce = .15; } };
  },
  whowl(p) {
    const h = G.hero;
    h.move = { t: .42, vx: 0, pose: "cast0", steady: true, inv: true };
    sfx("roar"); shake(5);
    h.buff.howl = 6;
    for (let i = 0; i < 3; i++) later(i * .1, () => fx("ring-red", h.x, h.y - 16, { n: 0, dur: .35, s: 1 + i * .9 }));
    hitCircle(h.x, h.y - 16, 150, SKILLS.whowl.d * p, { kind: "skill", stun: 1.4, push: 60 });
  },
  vlance(p) {
    const h = G.hero;
    if (h.hp > h.max * .08) h.hp -= h.max * .05;
    let got = 0;
    poseFor("c2", .22); sfx("swing2");
    shoot({ x: h.x + h.face * 16, y: h.y - 19, vx: h.face * 640, pic: "bloodlance", n: 0, r: 13, dmg: SKILLS.vlance.d * p, pierce: 99, life: .65, push: 120, o: { big: true }, light: ["255,100,120", 60], trail: "#ff9a78", onHit: () => { if (got++ < 3) healHero(h.max * .035, true); } });
    hudDirty();
  },
  vbat(p) {
    const h = G.hero;
    h.asBat = true;
    h.atkS = null;
    sfx("soul");
    boom("red", h.x, h.y - 16, 1.2);
    h.move = { t: 2, inv: true, steady: true, vx: 0, vy: 0, each: (dt) => { const m = h.move; m.vx = lerp(m.vx, ((held("right") ? 1 : 0) - (held("left") ? 1 : 0)) * 235, .16); m.vy = lerp(m.vy, ((held("down") ? 1 : 0) - (held("up") || held("jump") ? 1 : 0)) * 190, .16); if (Math.abs(m.vx) > 20) h.face = Math.sign(m.vx); h.drop = .05; for (const f of G.foes) if (hittable(f) && !(f.batT > G.t) && inBox(f, [h.x - 26, h.y - 40, h.x + 26, h.y + 6])) { f.batT = G.t + .28; hurtFoe(f, SKILLS.vbat.d * p, { kind: "skill", push: 10, quiet: true }); healHero(h.max * .008, true); } if (m.t < 1.6 && (took("attack") || took("dash"))) m.t = 0; }, end: () => { h.asBat = false; boom("red", h.x, h.y - 16, 1); h.vy = Math.min(h.vy, -80); } };
  },
  dfist(p) {
    const h = G.hero, k = evo() ? 1.25 : 1;
    h.move = { t: .16, vx: 0, pose: "c1", steady: true, end: () => { poseFor("c2", .3); sfx("swing2"); shake(5); shoot({ x: h.x + h.face * 26, y: h.y - 22, vx: h.face * 400, pic: "fist", n: 0, s: 2.3 * k, r: 28 * k, dmg: SKILLS.dfist.d * p, pierce: 99, life: .52, keepUp: true, wall: false, o: { push: 430, big: true, lift: 60 }, step: (s) => { bits(s.x, s.y, 2, { rx: 18, ry: 16, color: ["#e6c488", "#c4965a", "#fff0c4"], v: 40, life: .5 }); }, end: (s) => bits(s.x, s.y, 24, { rx: 20, ry: 18, color: ["#e6c488", "#c4965a"], v: 90, life: .7 }) }); } };
  },
  dstorm(p) {
    const h = G.hero;
    sfx("fire");
    zone({ follow: h, x: h.x, y: h.y, w: 150, h: 84, life: 4, every: .3, dmg: SKILLS.dstorm.d * p, kind: "skill", over: true, o: { quiet: true, push: 24 }, light: ["250,215,150", 90], draw: (c, z) => { const a = clamp(Math.min(z.t * 4, (z.life - z.t) * 3), 0, .8); for (let i = 0; i < 3; i++) { const q = z.t * 5 + i * 2.1; draw(c, "fx", "sandwind" + (Math.floor(z.t * 15 + i) % 4), z.x + Math.cos(q) * 46, z.y + 2, { a: a * (Math.sin(q) > 0 ? 1 : .55), s: .95 + Math.sin(q) * .12 }); } } });
  },
  fcharge(p) {
    const h = G.hero;
    h.buff.charge = hasCombo("stormheart") ? 10 : 5;
    zapLine(h.x, G.cam.y - 6, h.x, h.y - 40, 6);
    sfx("boom"); shake(6); G.white = .35;
    h.move = { t: .3, vx: 0, pose: "cast0", steady: true, inv: true };
    hitCircle(h.x, h.y - 20, 70, 1.6 * p, { kind: "skill", push: 160, lift: 100, big: true });
  },
  fthrow(p) {
    const h = G.hero, f = G.foes.find((q) => hittable(q) && !q.boss && !q.fixed && !q.d.heavy && inBox(q, faceBox(h, [-6, -44, 56, 6])));
    poseFor("c1", .22);
    if (f) { f.hide = true; f.script = null; }
    later(.18, () => {
      poseFor("c2", .22); sfx("swing2");
      shoot({ x: h.x + h.face * 8, y: h.y - 46, vx: h.face * 330, vy: -120, grav: 640, pic: "rock", n: 0, s: 1.3, r: 14, dmg: 0, life: 1.3, ground: true, spin: 8 * h.face, draw: f ? (c, s) => draw(c, f.d.sheet, f.kind + "." + (ART[f.d.sheet][f.kind + ".hurt"] ? "hurt" : "m0"), s.x, s.y + f.h / 2, { rot: s.t * 9 * h.face }) : null, end: (s) => { if (f) { f.hide = false; f.x = s.x - h.face * 8; f.y = floorY(f.x, s.y - 24) - (f.fly ? 14 : 0); f.vx = f.vy = 0; } explode(s.x, s.y - 6, 56, SKILLS.fthrow.d * p * (f ? 1.25 : 1), "sand", { big: true, stun: .6 }); } });
    });
  },
  zburst(p) {
    const h = G.hero;
    if (h.hp > h.max * .08) h.hp -= h.max * .04;
    poseFor("cast0", .25);
    boom("green", h.x, h.y - 16, 3);
    for (let i = 0; i < 5; i++) later(.04 * i, () => boom("green", h.x + rnd(-60, 60), h.y - rnd(0, 50), .9));
    sfx("boom"); shake(6);
    hitCircle(h.x, h.y - 16, 84, SKILLS.zburst.d * p, { kind: "skill", push: 190, lift: 80, big: true });
    for (const f of foesNear(h.x, h.y - 16, 84)) dot(f, "poison", .5 * p, 4);
    hudDirty();
  },
  zraise(p, n0) { const h = G.hero, n = n0 + (hasCombo("graveyard") ? 2 : 0); poseFor("cast0", .4); sfx("roar"); for (let i = 0; i < n; i++) later(i * .1, () => addPet("zombie", { life: 8, dmg: SKILLS.zraise.d * p, x: h.x + (i - (n - 1) / 2) * 24 })); },
  gclub(p) {
    const h = G.hero, k = Math.floor(Math.random() * 3);
    sfx("combo");
    say(h.x, h.y - 50, ["큰 방망이 나와라!", "금 나와라 뚝딱!", "도깨비불 나와라!"][k], "#ffe070", { life: 1.2, size: 9 });
    if (k === 0) h.move = { t: .3, vx: 0, pose: "c1", steady: true, end: () => { poseFor("c3", .3); sfx("slam"); shake(9); const x = h.x + h.face * 48; hitCircle(x, h.y - 14, 66, SKILLS.gclub.d * p * 1.35, { kind: "skill", push: 200, lift: 230, stun: .8, big: true }); boom("gold", x, h.y - 10, 2); G.fx.push({ t: 0, dur: .3, x, y: h.y, draw: (c, f) => draw(c, "fx", "club", h.x + h.face * 40, h.y - 22, { s: 2.3, flip: h.face < 0, rot: h.face * lerp(-.5, .3, Math.min(1, f.t * 8)) }) }); } };
    else if (k === 1) { poseFor("cast1", .4); for (let i = 0; i < 12; i++) later(i * .06, () => { const f = nearby(230), x = (f ? f.x : h.x + h.face * 60) + rnd(-46, 46), g = floorY(x, h.y - 20); shoot({ x, y: g - 150, vy: 480, pic: "gold", n: 0, r: 11, dmg: SKILLS.gclub.d * p * .3, wall: false, life: 150 / 480, pierce: 2, spin: 6, quiet: i % 2 > 0, end: (s) => { fx("gold-hit", s.x, s.y - 4, { dur: .2 }); if (Math.random() < .5) dropLoot(s.x, s.y - 6, "shard", 1); } }); }); }
    else { poseFor("cast1", .3); wispShots("gfire", p, 7, SKILLS.gclub.d * .42, "#80f0b0", (f) => burn(f, 1.3 * p)); }
  },
  gwrestle(p) {
    const h = G.hero, f = G.foes.filter((q) => hittable(q) && inBox(q, faceBox(h, [-10, -46, 62, 6]))).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
    if (!f) { poseFor("a1", .2); h.vx = h.face * 220; say(h.x, h.y - 40, "잡을 적이 없어요", "#d8c8e0"); return .5; }
    const heavy = f.boss || f.fixed || f.d.heavy, land = () => { sfx("slam"); shake(8); const x = heavy ? f.x : h.x - h.face * 36; fx("dust", x, h.y, { dur: .35, s: 1.6 }); for (const d of [-1, 1]) fx("gold-wave", x + d * 20, h.y, { n: 3, dur: .26, flip: d < 0, vx: d * 80 }); hurtFoe(f, SKILLS.gwrestle.d * p, { kind: "skill", push: 60, dir: -h.face, stun: 1.2, big: true }); hitCircle(x, h.y - 12, 58, SKILLS.gwrestle.d * p * .5, { kind: "skill", lift: 130, push: 80 }); };
    h.move = { t: .34, vx: 0, pose: "c1", steady: true, inv: true, end: land };
    if (!heavy) { stun(f, 1); f.toss = { t: 0, dur: .34, x0: f.x, x1: h.x - h.face * 36, y: h.y }; }
  },
  xcharm(p) {
    const h = G.hero;
    poseFor("cast1", .35); sfx("soul");
    for (let i = -2; i <= 2; i++) { const a = (h.face > 0 ? 0 : Math.PI) + i * .16; shoot({ x: h.x + h.face * 12, y: h.y - 20, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, pic: "heartp", n: 0, noTurn: true, r: 12, dmg: SKILLS.xcharm.d * p * .5, pierce: 3, life: .75, wall: false, push: 0, trail: "#ffb0d0", onHit: (f) => { if (f.boss) stun(f, 4); else if (f.kind !== "dummy") { f.charm = 5; f.script = null; f.blade = null; } } }); }
  },
  xrain(p, n) {
    const h = G.hero, x = h.x + h.face * 40, long = hasCombo("moonfox") ? 2 : 1, total = Math.round(n * 2.4 * long);
    poseFor("cast0", .35); sfx("ice");
    for (let i = 0; i < total; i++) later(.1 + i * (2.6 * long / total), () => { const list = targets(6, 240), px = list.length && Math.random() < .6 ? pick(list).x + rnd(-14, 14) : x + rnd(-130, 130), g = floorY(px, h.y - 20); shoot({ x: px, y: g - 170, vy: 560, pic: "shardice", n: 0, r: 13, dmg: SKILLS.xrain.d * p, wall: false, life: 170 / 560, pierce: 3, push: 0, quiet: i % 3 > 0, onHit: (f) => { f.wet = 4; if (hasCombo("moonfox") && Math.random() < .4) chainZap(f.x, midY(f) - 40, f, .5, 1); }, end: (s) => bits(s.x, s.y - 2, 4, { color: ["#b0ecff", "#4ca0e0"], v: 50, vy: -30, life: .3 }) }); });
  },
};

function rootAt(x, y) { G.fx.push({ t: 0, dur: .5, x, y, draw: (c, f) => { const k = f.t < .08 ? f.t / .08 : f.t > .35 ? 1 - (f.t - .35) / .15 : 1, r = ART.vine.root, hh = Math.max(1, Math.round(r[3] * clamp(k, 0, 1))); c.drawImage(pics.vine, r[0], r[1], r[2], hh, Math.round(x + r[4]), Math.round(y - hh + 2), r[2], hh); } }); bits(x, y, 6, { color: ["#5c5470", "#8c849c", "#403440"], v: 70, vy: -60 }); }

// 앞으로 뻗는 빛줄기
function beamFrom(from, face, dmg, life, cols, rgb, len = 300) {
  sfx("boom");
  zone({ x: 0, y: 0, w: 1, h: 1, life, every: .1, dmg: 0, over: true, onTick: () => { const [x, y] = from(), d = face(); hitBox(d > 0 ? [x, y - 16, x + len, y + 14] : [x - len, y - 16, x, y + 14], dmg, { kind: "skill", push: 24, quiet: true }); shake(2); }, draw: (c, z) => { const [x, y] = from(), d = face(), w = Math.min(1, z.t * 9) * Math.min(1, (z.life - z.t) * 8); [[22, cols[0], .55], [14, cols[1], .9], [6, cols[2], 1]].forEach(([t, col, a]) => { const q = Math.max(1, Math.round((t + Math.sin(G.t * 50) * 2) * w)); c.globalAlpha = a; c.fillStyle = col; c.fillRect(Math.round(d > 0 ? x : x - len), Math.round(y - q / 2), len, q); }); c.globalAlpha = 1; glow(c, x, y, 26 * w, rgb, .9); for (let i = 0; i < 3; i++) lightAt(x + d * (50 + i * 100), y, 90, rgb, .9); } });
}

// ---- 곁에서 싸우는 것들 ----
function addPet(kind, o) {
  const h = G.hero, p = { kind, x: h.x, y: h.y, vx: 0, vy: 0, hw: 5, h: 22, face: h.face, t: 0, atkT: rnd(0, .4), ...o };
  if (kind === "zombie" || kind === "soldier" || kind === "bones") { if (wallAt(p.x, h.y - 8)) p.x = h.x; p.y = floorY(p.x, h.y - 20); bits(p.x, p.y, 12, { color: kind === "bones" ? ["#e8e0cc", "#80f0b0"] : kind === "zombie" ? ["#5f4340", "#3a272b"] : ["#e6c488", "#c4965a"], v: 80, vy: -70 }); }
  G.pets.push(p);
  return p;
}

function updatePets(dt) {
  const h = G.hero;
  for (const p of G.pets) {
    p.t += dt;
    p.atkT -= dt;
    p.hitT = Math.max(0, (p.hitT || 0) - dt);
    if (p.life && p.t > p.life) { p.off = true; bits(p.x, p.y - 12, 12, { color: p.kind === "zombie" ? ["#6f8e6a", "#44604e"] : p.kind === "soldier" ? ["#e6c488", "#c4965a"] : ["#c0f078", "#8a63b4"], v: 60 }); continue; }
    if (p.kind === "book") {
      p.x = lerp(p.x, h.x - h.face * 22, .08);
      p.y = lerp(p.y, h.y - 46 + Math.sin(p.t * 4) * 4, .1);
      if (p.atkT <= 0) { const f = nearFoe(p.x, p.y, 240); if (f) { p.atkT = .3; const x0 = p.x, y0 = p.y, x1 = f.x, y1 = midY(f); sfx("magic"); G.fx.push({ t: 0, dur: .16, x: x1, y: y1, light: ["170,240,110", 50], draw: (c, q) => { const w = 5 * (1 - q.t / q.dur) + 1; pline(c, x0, y0, x1, y1, Math.round(w + 2), "#58b848"); pline(c, x0, y0, x1, y1, Math.round(w), "#eaffc0"); } }); hurtFoe(f, p.dmg, { kind: "skill", push: 0, quiet: true }); } }
      continue;
    }
    // 걸어 다니며 싸우는 것
    const f = nearFoe(p.x, p.y - 14, 240, (q) => Math.abs(q.y - p.y) < 90), reach = p.kind === "soldier" ? 34 : 24, slot = G.pets.filter((q) => q.stay).indexOf(p);
    const goal = f ? f.x : h.x - h.face * (22 + (slot > 0 ? slot * 16 : 0)), dx = goal - p.x;
    if (Math.abs(p.x - h.x) > 330 || Math.abs(p.y - h.y) > 170) { p.x = h.x; p.y = h.y - 4; p.vy = 0; }
    if (p.hitT <= 0) { p.vx = Math.abs(dx) > (f ? reach - 6 : 12) ? Math.sign(dx) * (p.kind === "soldier" ? 105 : 85) : 0; if (Math.abs(dx) > 3) p.face = Math.sign(dx); } else p.vx = 0;
    p.vy = Math.min(420, p.vy + 1000 * dt);
    if (p.ground && ((p.wall && p.vx) || (f && f.y < p.y - 34 && Math.abs(dx) < 60) || (!f && h.ground && h.y < p.y - 30))) p.vy = -355;
    p.drop = p.ground && (f ? f.y : h.y) > p.y + 26 ? .15 : Math.max(0, (p.drop || 0) - dt);
    moveBody(p, dt);
    if (f && p.atkT <= 0 && Math.abs(dx) < reach + f.w && Math.abs(f.y - p.y) < 40) { p.atkT = .8; p.hitT = .28; later(.1, () => { if (hittable(f)) hurtFoe(f, p.dmg, { kind: "skill", push: 40, dir: p.face, from: p, quiet: true }); }); }
  }
  G.pets = G.pets.filter((p) => !p.off);
}

function drawPet(c, p) {
  const fade = p.life && p.life - p.t < .6 ? .4 + .6 * (Math.floor(p.t * 14) % 2) : undefined;
  if (p.kind === "soldier") draw(c, "fx", "soldier" + (p.hitT > .12 ? 1 : p.hitT > 0 ? 2 : 0), p.x, p.y - (p.vx && p.ground ? Math.floor(G.t * 9) % 2 : 0), { flip: p.face < 0, a: fade });
  else if (p.kind === "bones") { draw(c, "foes0", "skeleton." + (p.hitT > 0 ? (p.hitT > .16 ? "k0" : "k1") : p.vx ? "m" + (Math.floor(G.t * 8 + p.x) % 4) : "i" + (Math.floor(G.t * 3) % 2)), p.x, p.y, { flip: p.face < 0, s: .9, a: fade }); glow(c, p.x, p.y - 30, 14, "120,240,170", .45); }
  else if (p.kind === "zombie") draw(c, "zombie", p.hitT > 0 ? (p.hitT > .16 ? "a1" : "a2") : !p.ground ? "fall" : p.vx ? "run" + (Math.floor(G.t * 9 + p.x) % 8) : "idle" + (Math.floor(G.t * 5) % 4), p.x, p.y, { flip: p.face < 0, s: .82, a: fade });
  else if (p.kind === "book") { draw(c, "foes2", "book.m" + (Math.floor(G.t * 9) % 4), p.x, p.y + 10, { flip: p.x > (nearFoe(p.x, p.y, 240) || { x: p.x + 1 }).x, a: fade }); glow(c, p.x, p.y, 18, "170,240,110", .4); }
}

// ---- 매 순간 ----
const fairyAt = (i, n) => { const h = G.hero, a = G.t * 1.6 + i / Math.max(1, n) * TAU; return [h.x + Math.cos(a) * 26, h.y - 38 + Math.sin(a * 2) * 6]; };
const eyeAt = () => { const h = G.hero; return [h.x - h.face * 20, h.y - 46 + Math.sin(G.t * 2.6) * 4]; };
const autoRate = () => (G.hero.id === "mage" ? 1.25 : 1);
const cdOf = (s) => SKILLS[s.id].cd * (1 - .05 * (s.lv - 1));

function useHand(i) {
  const h = G.hero, s = myHands()[i];
  if (!s) return;
  if (h.cds[s.id] > 0) { sfx("no"); return; }
  const k = SKILLS[s.id];
  h.atkS = null;
  // 암살자는 공용 스킬을 쓰면서 앞으로 파고든다
  if (h.id === "assassin" && !k.who && s.id !== "charge") { h.inv = Math.max(h.inv, .25); for (let q = 0; q < 12; q++) { const x = h.x + h.face * 5; if (wallAt(x + h.face * 6, h.y - 6) || wallAt(x + h.face * 6, h.y - 24)) break; h.x = x; if (q % 3 === 0) addGhost(h, "150,110,230"); } }
  const before = h.move, r = withCast(s.id, () => { flairCast(s.id); return HAND[s.id](skillPower(s.lv), skillCount(k, s.lv), s.lv); });
  castMove(h, before, s.id);
  h.cds[s.id] = typeof r === "number" ? r : cdOf(s);
  if (typeof r !== "number") { if (h.id === "mage") ultGain(1); if (inTent()) perform(true); }
  h.cdMax = h.cdMax || {};
  h.cdMax[s.id] = h.cds[s.id];
  if (h.id === "mage" && evo() && typeof r !== "number") { h.shield = Math.max(h.shield, h.max * .13); h.shieldT = Math.max(h.shieldT || 0, 5); fx("ring-soul", h.x, h.y - 2, { n: 0, dur: .3 }); }
  if (h.id === "mage" && evo() && typeof r !== "number") for (let q = 0; q < 5; q++) later(.1 + q * .07, () => { const a = -Math.PI / 2 + rnd(-1.2, 1.2); shoot({ x: h.x, y: h.y - 30, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, pic: "star", n: 2, s: .7, r: 9, dmg: .8, life: 1.8, home: 8, homeAfter: .15, wall: false, push: 20, quiet: true, trail: "#ffe890", light: ["255,225,140", 34] }); });
  if (G.onHand) G.onHand(s.id);
  hudDirty();
}

function updateSkills(dt) {
  const h = G.hero, run = G.run;
  if (!run) return;
  for (const k in h.cds) h.cds[k] = Math.max(0, h.cds[k] - dt * (SKILLS[k] && SKILLS[k].kind === "auto" ? autoRate() : 1));
  for (const s of myAutos()) {
    const k = SKILLS[s.id];
    if (k.always || h.cds[s.id] > 0) continue;
    const r = withCast(s.id, () => AUTO[s.id](skillPower(s.lv), skillCount(k, s.lv), s.lv));
    if (r !== false) flairCast(s.id);
    h.cds[s.id] = r === false ? .25 : cdOf(s);
    if (r !== false) { h.cdMax = h.cdMax || {}; h.cdMax[s.id] = h.cds[s.id]; h.popped = s.id; h.poppedT = G.t; }
  }
  // 시간마다 터지는 시너지
  if (hasCombo("blizzard") && !(h.cds.cBliz > 0) && nearby(320)) { h.cds.cBliz = 8; blizzard(); }
  if (hasCombo("bladestorm") && !(h.cds.cBlade > 0) && nearby(200)) { h.cds.cBlade = 5; sfx("swing"); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; shoot({ x: h.x, y: h.y - 18, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, pic: "knife", n: 0, r: 8, dmg: 1, life: .5, pierce: 2, wall: false, quiet: i % 3 > 0 }); } }
}

function blizzard() {
  sfx("ice");
  say(G.hero.x, G.hero.y - 48, "눈보라!", "#b0ecff", { life: 1.1, size: 10 });
  zone({ x: 0, y: 0, w: 1, h: 1, life: 3, every: .4, dmg: 0, over: true, onTick: () => { const c = G.cam; for (const f of G.foes) if (hittable(f) && !f.asleep && f.x > c.x - 10 && f.x < c.x + G.view.w + 10 && f.y > c.y && f.y < c.y + VIEW_H + 40 && inSight(f)) { slowFoe(f, 1.4, .55); hurtFoe(f, .4, { kind: "skill", push: 0, quiet: true }); } }, step: (z, dt) => { for (let i = 0; i < 4; i++) if (Math.random() < dt * 60) G.bits.push({ x: G.cam.x + rnd(-40, G.view.w), y: G.cam.y - 4, vx: rnd(90, 190), vy: rnd(150, 260), g: 0, t: 0, life: 1.6, size: pick([1, 2, 2]), color: pick(["#ffffff", "#b0ecff"]), glow: true }); }, draw: (c, z) => { c.globalAlpha = .1 * clamp(Math.min(z.t * 3, (z.life - z.t) * 3), 0, 1); c.fillStyle = "#a8d8ff"; c.fillRect(G.cam.x - 10, G.cam.y - 10, G.view.w + 20, VIEW_H + 20); c.globalAlpha = 1; } });
}

// 늘 켜져 있는 것들: 맴도는 단검, 철퇴, 모래 갑옷, 진화한 힘
const orbits = () => { const n = lvOf("orbitknife"); return n ? skillCount(SKILLS.orbitknife, n) + (hasCombo("bladestorm") ? 3 : 0) : 0; };
const flails = () => { const n = lvOf("cflail"); return n ? skillCount(SKILLS.cflail, n) + (hasCombo("flailstorm") ? 2 : 0) : 0; };
const flailR = () => (hasCombo("flailstorm") ? 92 : 62);
function tickBody(h, dt) {
  const mid = h.y - 18, run = G.run, on = evo();
  if (!run) return;
  tickNew(h, dt);
  flairBody(h, dt);
  const touchRing = (n, r, sp, rad, dmg, key, gap, push) => { for (let i = 0; i < n; i++) { const a = G.t * sp + i / n * TAU, x = h.x + Math.cos(a) * r, y = mid + Math.sin(a) * r * .72; for (const f of G.foes) if (hittable(f) && !(f[key] > G.t) && touch(f, x, y, rad)) { f[key] = G.t + gap; hurtFoe(f, dmg, { kind: "skill", push, dir: Math.sign(f.x - h.x) || 1, quiet: true }); } } };
  if (orbits()) touchRing(orbits(), 34, 4, 9, SKILLS.orbitknife.d * skillPower(lvOf("orbitknife")), "orbT", .38, 16);
  if (flails()) touchRing(flails(), flailR(), 3.4, 13, SKILLS.cflail.d * skillPower(lvOf("cflail")), "flT", .6, 130);
  if (h.id === "sandman") { const full = h.max * (on ? .3 : .15); if (h.calm > 4 && h.sand < full) { h.sand = Math.min(full, h.sand + full * dt * 2); hudDirty(); } }
  if (lvOf("fstitch") && h.calm > 5 && h.hp < h.max) { h.hp = Math.min(h.max, h.hp + h.max * .02 * dt); hudDirty(); }
  if (h.id === "zombie" && on) { if (h.revived && (h.reviveT -= dt) <= 0) { h.revived = false; toast("다시 일어날 힘이 찼어요", "zraise"); } if (!(h.auraT > G.t)) { h.auraT = G.t + .5; for (const f of foesNear(h.x, mid, 62)) { dot(f, "plague", .3, 3); } bits(h.x, h.y - 6, 3, { rx: 40, ry: 12, color: ["#c0f078", "#58b848"], v: 8, vy: -26, g: 0, life: .8, glow: true }); } }
  if (h.id === "sandman" && on) { const have = G.pets.filter((p) => p.stay).length; if (have < 3) addPet("soldier", { stay: true, dmg: 1 }); }
  if (h.id === "gumiho" && on && !(h.cds.tails > 0)) { const n = Math.max(3, tails()), t = targets(n, 260); if (t.length) { h.cds.tails = 1.5; t.forEach((f, i) => later(i * .06, () => { const a = -Math.PI / 2 - h.face * .5 + (i - n / 2) * .22; shoot({ x: h.x - h.face * 10, y: h.y - 26, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, pic: "ffire", n: 2, r: 8, dmg: .34, life: 2, home: 9, homeAfter: .15, wall: false, noTurn: true, push: 8, quiet: true, trail: "#b0ecff" }); })); } }
  if (h.id === "dokkaebi" && on) { h.s = (1 + run.grow * .007) * (h.buff.giant > 0 ? 1.9 : 1); for (const f of foesNear(h.x, mid, 92)) slowFoe(f, .2, .65); if (Math.random() < dt * 16) bits(h.x, h.y - 10, 1, { rx: 60, ry: 30, color: ["#3a2470", "#8060d0", "#0c0818"], v: 10, g: -20, life: .9 }); } else h.s = 1;
  if (h.id === "archer" && h.dashShot > 0 && Math.random() < dt * 30) bits(h.x, mid, 1, { rx: 8, ry: 12, color: "#ffe890", v: 10, g: -20, life: .4, glow: true });
}
function drawSkillsOver(c, h, mid) {
  drawChainMark(c, h);
  drawNew(c, h, mid);
  const no = orbits(), nf = flails();
  if (no) orbitTrail(c, no, 34, 4, 5, "steel");
  if (nf) orbitTrail(c, nf, flailR(), 3.4, 9, evo() ? "soul" : "steel");
  for (let i = 0; i < no; i++) { const a = G.t * 4 + i / no * TAU; draw(c, "fx", "knife", h.x + Math.cos(a) * 34, mid + Math.sin(a) * 34 * .72, { rot: a + Math.PI / 2 }); }
  for (let i = 0; i < nf; i++) { const a = G.t * 3.4 + i / nf * TAU, x = h.x + Math.cos(a) * flailR(), y = mid + Math.sin(a) * flailR() * .72; chainLine(c, h.x, mid, x, y); draw(c, "fx", "iron", x, y, { rot: a * 2 }); }
  const ng = lvOf("guide") ? skillCount(SKILLS.guide, lvOf("guide")) + (hasCombo("spiritwood") ? 2 : 0) : 0;
  for (let i = 0; i < ng; i++) { const [x, y] = fairyAt(i, ng); draw(c, "fx", "fairy" + (Math.floor(G.t * 10 + i) % 2), x, y); glow(c, x, y, 14, "255,245,150", .45); }
  if (lvOf("mseye")) { const [x, y] = eyeAt(); draw(c, "fx", "eye", x, y, { flip: h.face < 0 }); glow(c, x, y, 16, "200,150,255", .4); }
  if (lvOf("kguard") && h.cds.kguard < 1.2) for (let i = 0; i < skillCount(SKILLS.kguard, lvOf("kguard")); i++) draw(c, "fx", "gsword", h.x - h.face * (16 + i * 7), h.y - 38 - i * 5 + Math.sin(G.t * 3 + i) * 2, { rot: -Math.PI / 2 + h.face * .5, a: .85 });
  if (h.id === "knight" && h.guard <= 0) draw(c, "fx", "bubble-" + (evo() ? "gold" : "ice"), h.x, mid, { s: .8, a: .16 + Math.sin(G.t * 3) * .05 });
  if (h.buff.charge > 0 && Math.floor(G.t * 12) % 2) bolt(c, h.x - 14, mid + rnd(-16, 16), h.x + 14, mid + rnd(-16, 16), 1, Math.random() * 99);
  if (h.buff.howl > 0) glow(c, h.x, mid, 26, "255,90,70", .3);
  if ((h.buff.will > 0 || (lvOf("kwill") && h.hp < h.max / 2)) && lvOf("kwill")) glow(c, h.x, mid, 28, "255,170,90", .32);
}

// ---- 때렸을 때, 쓰러뜨렸을 때 ----
function attackExtra(h, a, col) {
  const on = evo(), last = a.i === 2 && !a.two;
  if (h.id === "knight" && on && last) shoot({ x: h.x + h.face * 20, y: h.y - 20, vx: h.face * 380, pic: "gold-blade", n: 0, s: 1.2, r: 20, dmg: .9, pierce: 99, life: .7, light: ["255,215,120", 50] });
  if (h.id === "werewolf" && on) shoot({ x: h.x + h.face * 18, y: h.y - 18, vx: h.face * 340, pic: "ice-blade", n: 0, s: last ? 1 : .7, r: last ? 16 : 12, dmg: last ? .6 : .3, pierce: 99, life: .38, quiet: true, onHit: (f) => slowFoe(f, 1, .7) });
  if (h.id === "vampire" && on) batShot(h.x + h.face * 10, h.y - 20, 1, .4);
}
function onHeroHit(f, v, o) {
  const h = G.hero, on = evo();
  if (f.kind === "dummy" && G.onDummy) G.onDummy();
  if (h.id === "exor") stick(f);
  if (h.id === "echo" && Math.random() < .12) lure(f, .9);
  if (h.buff.moon > 0) leech(v, .1);
  if (h.id === "vampire") leech(v / Math.sqrt(hitUp()), on ? .12 : .06);
  if (h.id === "chain" && on && h.atkS && h.atkS.i === 2 && f.kind !== "dummy" && !(h.cds.reap > 0)) { h.cds.reap = .7; reap(f, 1); }
  const ven = lvOf("svenom"), bl = lvOf("wbleed"), pl = lvOf("zplague");
  if (ven) { f.venom = (f.venom || 0) + 1; dot(f, "poison", SKILLS.svenom.d * skillPower(ven) * f.venom * .5, 4); if (f.venom >= 5) { f.venom = 0; boom("green", f.x, midY(f), 1.3); sfx("boom"); hitCircle(f.x, midY(f), 40, 2 * skillPower(ven), { kind: "skill", push: 40, quiet: true }); } }
  if (bl) dot(f, "bleed", SKILLS.wbleed.d * skillPower(bl), 4);
  if (pl) dot(f, "plague", SKILLS.zplague.d * skillPower(pl), 5);
  if ((h.buff.charge > 0 || (h.id === "franken" && on)) && !(h.cds.spark > 0)) { h.cds.spark = .12; const q = nearFoe(f.x, midY(f), 120, (k) => k !== f); if (q) chainZap(f.x, midY(f), q, h.buff.charge > 0 ? .7 : .4, 1); }
}
function onSkillHit() {}
function jackpot(f) {
  sfx("coin");
  if (f.kind !== "dummy") dropLoot(f.x, midY(f), "shard", 3);
  bits(f.x, midY(f), 14, { color: ["#ffe070", "#fff3c0", "#d4a045"], v: 130, vy: -60, life: .7, glow: true });
  if (hasCombo("feast")) { const x = f.x, g = f.fly ? floorY(f.x, f.y) : f.y; shoot({ x, y: g - 160, vy: 520, pic: "gold", n: 0, s: 1.7, r: 16, dmg: 0, wall: false, life: 160 / 520, end: () => explode(x, g - 8, 46, 1.8, "gold") }); }
}
// 저승사자: 영혼을 거두면 다른 적을 덮치고 체력을 조금 돌려준다
function reap(f, n) {
  const h = G.hero;
  healHero(h.max * (f.boss ? .022 : .014), true);
  if (h.id === "chain") ultGain(n);
  for (let i = 0; i < n; i++) shoot({ x: f.x, y: midY(f), vx: rnd(-120, 120), vy: -160, pic: "soulball", n: 2, r: 10, dmg: 1.1, life: 2.2, home: 8, homeAfter: .3, wall: false, trail: "#90f4e8", light: ["120,240,230", 36] });
}
function onHeroKill(f) {
  const h = G.hero, on = evo();
  if (h.id === "werewolf") { h.frenzy = Math.min(5, h.frenzyT > 0 ? h.frenzy + 1 : 1); h.frenzyT = 6; }
  if (h.id === "dokkaebi" && on) G.run.grow = Math.min(40, G.run.grow + 1);
  onKillNew(f);
  ultKill(f);
  if (h.id === "chain" && on) reap(f, 2);
  if (hasCombo("bloodhunt") && f.dots.bleed) healHero(h.max * .06);
  if (hasCombo("chainblast")) { const x = f.x, y = midY(f); later(.1, () => explode(x, y, 48, 1.9)); }
  if (lvOf("zplague") && f.dots.plague) for (const q of foesNear(f.x, midY(f), 90)) { dot(q, "plague", f.dots.plague.dps, 5); fx("poison", q.x, midY(q), { n: 3, dur: .3, s: .5 }); }
  if (hasCombo("graveyard") && Math.random() < .3 && G.pets.length < 9) addPet("zombie", { life: 8, dmg: .9, x: f.x });
}
function onDashing(from) {
  const h = G.hero;
  if (hasCombo("firepath") && h.ground) flameTrail(h.x, h.y);
  if (h.id === "assassin" && evo()) for (const f of G.foes) if (hittable(f) && !(f.cutT > G.t) && inBox(f, [h.x - 14, h.y - 34, h.x + 14, h.y + 2])) { f.cutT = G.t + .3; fx("red-hit", f.x, midY(f), { dur: .2, s: 1.4 }); hurtFoe(f, 1.4, { kind: "skill", push: 0 }); if (f.kind !== "dummy") healHero(h.max * (f.boss ? .024 : .01), true); }
}
function onDashEnd(from) {
  const lv = lvOf("sblade"), h = G.hero;
  if (!lv) return;
  const x0 = Math.min(from.x, h.x), x1 = Math.max(from.x, h.x), y = from.y, n = skillCount(SKILLS.sblade, lv);
  for (let i = 0; i < n; i++) later(.28 + i * .12, () => { sfx("swing"); for (let x = x0 + 14; x < x1 + 14; x += 34) fx("violet-s0", x, y, { dur: .18, s: .75, flip: i % 2 > 0 }); hitBox([x0 - 14, y - 42, x1 + 14, y + 4], SKILLS.sblade.d * skillPower(lv), { kind: "skill", push: 20 }); });
}

// ---- 사슬지기가 겨누기 ---- 마우스 커서나 손가락으로 누른 곳으로 사슬을 보낸다
const HOOK = 210; // 갈고리가 닿는 거리
// 지금 겨누는 곳(성 안의 자리). 공격이면 마우스로 누른 공격일 때만 준다
function chainAim(h, attack) {
  const a = input.aim;
  if (h.id !== "chain" || !a || !a.on) return null;
  if (attack) {
    const mine = performance.now() - (input.aimed || -1e9) < 500 || (!a.tap && input.touch.attack);
    input.aimed = 0;
    if (!mine) { a.on = false; return null; }
  }
  const r = $("#screen").getBoundingClientRect(), at = { x: G.cam.x + (a.x - r.left) / r.width * G.view.w, y: G.cam.y + (a.y - r.top) / r.height * VIEW_H };
  if (a.tap) a.on = false; // 손가락은 한 번 누를 때마다 한 번만
  return Math.hypot(at.x - h.x, at.y - h.y + 17) < 10 ? null : at;
}
// 이 자리에 사슬을 걸 만한 것 가운데 가장 가까운 것. 상자와 항아리(box)는 끌려오고, 나머지에는 내가 날아간다. 발판이면 land가 올라설 높이다. more만큼 넉넉하게 찾는다
function chainSpot(at, more = 5) {
  const h = G.hero;
  let best = null, bd = more + .01;
  const tryIt = (x0, y0, x1, y1, extra, q) => { const d = Math.max(x0 - at.x, at.x - x1, y0 - at.y, at.y - y1, 0) + extra; if (d < bd) { bd = d; best = q(); } };
  for (const t of G.things) if (!t.off && !t.yank && (t.kind === "pot" || (t.kind === "chest" && !t.open))) tryIt(t.px - 15, t.py - 30, t.px + 15, t.py, 0, () => ({ x: t.px, y: t.py - 12, box: t.kind === "pot" ? t : null }));
  for (const r of G.parts) {
    for (const g of r.grips || []) tryIt(g.x - g.w, g.y0, g.x + g.w, g.y1, g.ring ? 0 : .5, () => ({ x: g.x, y: clamp(at.y, g.y0, g.y1) }));
    for (const l of r.lifts) tryIt(l.px, l.py - 3, l.px + l.w * TILE, l.py + 9, .2, () => ({ x: clamp(at.x, l.px + 8, l.px + l.w * TILE - 8), y: l.py + 4, land: l.py, lift: l }));
  }
  for (let ty = Math.floor((at.y - more) / TILE); ty <= Math.floor((at.y + more) / TILE); ty++) for (let tx = Math.floor((at.x - more) / TILE); tx <= Math.floor((at.x + more) / TILE); tx++) {
    if (!platAt(tx, ty) || (Math.abs(ty * TILE - h.y) < 4 && Math.abs(at.x - h.x) < 40)) continue; // 지금 딛고 선 자리는 뺀다
    tryIt(tx * TILE, ty * TILE - 2, (tx + 1) * TILE, ty * TILE + 8, .3, () => ({ x: clamp(at.x, tx * TILE + 6, (tx + 1) * TILE - 6), y: ty * TILE + 4, land: ty * TILE }));
  }
  return best;
}
const platAt = (tx, ty) => WORLD.at(tx, ty) === PLAT && WORLD.at(tx, ty - 1) === AIR && !solidAt(tx, ty - 2);
// 겨누지 않고 던진 사슬이 지나다 걸리는 것. 발판은 위로 던졌을 때만
function lineSpot(x, y, up) {
  for (const t of G.things) if (!t.off && !t.yank && (t.kind === "pot" || (t.kind === "chest" && !t.open)) && Math.abs(t.px - x) < 10 && y > t.py - 24 && y < t.py) return { x: t.px, y: t.py - 12, box: t.kind === "pot" ? t : null };
  for (const r of G.parts) {
    for (const g of r.grips || []) if (!g.soft && Math.abs(g.x - x) < (g.ring ? 14 : g.w - 6) && y > g.y0 && y < g.y1) return { x: g.x, y };
    if (up) for (const l of r.lifts) if (x > l.px && x < l.px + l.w * TILE && Math.abs(y - l.py - 4) < 6) return { x, y, land: l.py, lift: l };
  }
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  return up && platAt(tx, ty) ? { x, y, land: ty * TILE } : null;
}
// 벽 옆면의 윗모서리 두 칸 안에 걸렸으면 올라설 자리
function ledgeAt(x, y, dx, dy) {
  const s = Math.sign(dx), tx = Math.floor(x / TILE);
  if (Math.abs(dx) < .2 || Math.floor((x - dx * 6) / TILE) === tx || dy > .3) return null;
  for (let ty = Math.floor(y / TILE), k = 0; k < 3; k++, ty--) if (WORLD.at(tx, ty) === SOLID && WORLD.at(tx, ty - 1) === AIR && WORLD.at(tx, ty - 2) === AIR) return ty * TILE < G.hero.y - 6 ? { x: tx * TILE + 8, y, land: ty * TILE, side: (s > 0 ? tx * TILE : (tx + 1) * TILE) - s * (G.hero.hw + 1) } : null;
  return null;
}
// 날아간 끝에 발판 위로 올라선다
function landOn(h, q) {
  const l = q.lift, x = l ? clamp(h.x, l.px + 6, l.px + l.w * TILE - 6) : q.x, y = l ? l.py : q.land;
  if (Math.hypot(h.x - x, h.y - y) > 30 || wallAt(x - h.hw, y - 4) || wallAt(x + h.hw, y - 4) || wallAt(x, y - 24)) return false;
  Object.assign(h, { x, y, vx: 0, vy: 0, ground: true, coyote: .1, dashN: h.c.dash.n });
  sfx("land");
  fx("dust", x, y, { dur: .24, s: .8 });
  return true;
}
// 쇠고리: 사슬지기일 때만 보인다
const RING = [
  "......######......", ".....#aaaaab#.....", ".....#abccbb#.....", ".....#abccbb#.....", ".....#bbbbbb#.....", "....###aabb###....", "...#aaa####bbb#...", "..#aa##....##bb#..", ".#aa#........#bb#.", ".#a#..........#b#.",
  "#aa#..........#bb#", "#a#............#b#", "#a#............#b#", "#a#............#b#", "#aa#..........#bb#", ".#a#..........#b#.", ".#aa#........#bb#.", "..#aa##....##bb#..", "...#aabbbbbbbb#...", "....###bbbb###....", ".......####.......",
];
function drawRing(c, g) {
  const x = Math.round(g.x), y = Math.round(g.y), far = Math.hypot(g.x - G.hero.x, g.y - G.hero.y + 17) > HOOK;
  RING.forEach((row, b) => { for (let a = 0; a < row.length; a++) { const k = row[a]; if (k === ".") continue; c.fillStyle = k === "#" ? "#14121f" : k === "a" ? "#c6cbd8" : k === "b" ? "#7c839c" : far ? "#4a7c8c" : "#a4f2f2"; c.fillRect(x + a - 9, y + b - 12, 1, 1); } });
  lightAt(x, y, far ? 16 : 30, "120,225,235", far ? .4 : .75);
}
// 끌려온 상자는 지나는 길의 적을 치고 부서진다
function yankBox(t, p) {
  if (t.off) return;
  const h = G.hero, x0 = t.px, y0 = t.py, seen = new Set();
  t.yank = true;
  zone({ x: x0, y: y0, w: 1, h: 1, life: .26, every: 9, dmg: 0, step: (z) => {
    if (t.off) return;
    const k = Math.min(1, z.t / .24) ** 2;
    t.px = lerp(x0, h.x + h.face * 14, k);
    t.py = lerp(y0, h.y, k) - Math.sin(k * Math.PI) * 14;
    for (const f of G.foes) if (!seen.has(f) && hittable(f) && touch(f, t.px, t.py - 12, 15)) { seen.add(f); hurtFoe(f, SKILLS.chook.d * p * .5, { kind: "skill", push: 60, dir: Math.sign(h.x - x0) || 1 }); }
  }, end: () => { if (!t.off) breakPot(t); } });
}
// 막 누른 것을 갈고리로 던질지 정한다. 마우스는 공격이 안 닿는 먼 적이나 기둥, 상자를 눌렀을 때만, 손가락은 언제나
function chainClick(h) {
  if (!input.click) return;
  if (h.id !== "chain" || performance.now() - input.click > 300) { input.click = 0; return; }
  if (h.move) return;
  input.click = 0;
  const a = input.aim, tap = a.tap, i = myHands().findIndex((s) => s.id === "chook");
  let go = i >= 0 && !(h.cds.chook > 0);
  if (go && !tap) {
    const at = chainAim(h), far = at && Math.hypot(at.x - h.x, at.y - h.y + 17), foe = at && G.foes.some((f) => hittable(f) && touch(f, at.x, at.y, 8));
    const q = at && !foe && chainSpot(at);
    go = !!at && far < HOOK + 14 && (foe ? far > 112 : !!q && far > (q.box ? 112 : 36) && !foesNear(h.x, h.y - 17, 112).length);
  }
  if (go) { took("attack"); input.aimed = 0; useHand(i); } else if (tap) input.tap.attack = true; // 갈고리를 아직 못 쓰면 그쪽으로 공격
}
// 비스듬히 겨눈 공격: 사슬이 뻗은 줄에 닿은 것을 모두 친다
function chainHit(h, a, col) {
  const s = a.s, ox = h.x, oy = h.y - 17, ang = Math.atan2(a.at.y - oy, a.at.x - ox), dx = Math.cos(ang), dy = Math.sin(ang), len = s.box[2] + 6, rot = h.face > 0 ? ang : Math.atan2(-dy, -dx), hit = new Set();
  fx(col + "-" + s.fx, ox - 17 * Math.sin(rot), oy + 17 * Math.cos(rot), { n: s.fx === "th" ? 3 : 4, dur: .17, flip: h.face < 0, s: s.s, rot });
  G.fx.push({ t: 0, dur: .15, x: ox, y: oy, draw: (c, f) => { const k = Math.sin(Math.min(1, f.t / f.dur * 1.2) * Math.PI / 2) * len; chainLine(c, h.x + dx * 8, h.y - 17 + dy * 8, h.x + dx * k, h.y - 17 + dy * k); } });
  for (let d = 0; d <= len; d += 8) {
    const x = ox + dx * d, y = oy + dy * d;
    for (const f of G.foes) if (!hit.has(f) && hittable(f) && touch(f, x, y, 15)) { hit.add(f); hurtFoe(f, s.dmg, { kind: "hit", dir: Math.sign(dx) || h.face, push: s.push * Math.abs(dx), big: s.big }); }
    for (const t of G.things) if (t.kind === "pot" && !t.off && Math.abs(t.px - x) < 18 && y > t.py - 32 && y < t.py + 6) breakPot(t);
  }
  const X = ox + dx * len, Y = oy + dy * len;
  hitCracks([Math.min(ox, X), Math.min(oy, Y), Math.max(ox, X), Math.max(oy, Y)]);
  if (hit.size && s.big) shake(2.5);
}
// 커서 아래에 사슬을 걸 수 있는 것이 있으면 네 귀퉁이로 알려 준다
function drawChainMark(c, h) {
  if (h.id !== "chain" || !lvOf("chook") || input.device !== "keys" || !input.aim || input.aim.tap) return;
  const at = chainAim(h), q = at && chainSpot(at);
  if (!q || Math.hypot(q.x - h.x, q.y - h.y + 17) > HOOK) return;
  c.fillStyle = h.cds.chook > 0 ? "#8a84a0" : "#a4f2f2";
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = Math.round(q.x + sx * 11), y = Math.round(q.y + sy * 11); c.fillRect(x - (sx > 0 ? 4 : 0), y, 5, 1); c.fillRect(x, y - (sy > 0 ? 4 : 0), 1, 5); }
}
