// 몬스터: 생각하는 법(brain)은 "yield 초"로 쉬어 가며 차례대로 적는다. 그냥 yield는 한 순간만 쉰다
"use strict";

const hero = () => G.hero;
const dxTo = (f) => G.hero.x - f.x;
// 주인공을 쫓아갈 수 있는지: 같은 방이거나, 서로 이어진 사냥터일 때. 쉼터에는 들어가지 못한다
const canReach = (f) => f.room === G.room || (wild(f.room) && wild(G.room));
const sees = (f, r = 215, h = 70) => !G.hero.dead && Math.abs(dxTo(f)) < r && Math.abs(G.hero.y - f.y) < h && canReach(f) && inSight(f);
// 놓쳤는지: 멀리 달아났거나, 못 가는 곳으로 갔거나, 벽 너머로 사라진 지 한참 되었을 때
function lostHero(f, far) {
  if (G.hero.dead || Math.abs(dxTo(f)) > far || !canReach(f) || (f.room !== G.room && Math.abs(G.hero.y - f.y) > 300)) return true;
  if (!f.seenT || inSight(f)) f.seenT = G.t;
  return G.t - f.seenT > 3;
}
const lookAt = (f) => { f.face = Math.sign(dxTo(f)) || f.face; };

function* wind(f, pose, t) { f.pose = pose; f.vx = 0; if (f.fly) f.vy = 0; f.tell = f.tellMax = t; if (f.boss) sfx("warn"); yield t; f.tell = 0; }
function blade(f, pose, box, k, t) { if (pose) f.pose = pose; f.blade = { box, dmg: f.dmg * (k || 1), t: t || .12 }; }
const foeShot = (f, o) => shoot({ mine: false, x: f.x + f.face * f.w, y: midY(f), dmg: f.dmg * (o.k || 1), wall: true, light: ["255,130,110", 26], ...o });
function aimHero(x, y, v, off = 0) { const h = G.hero, a = Math.atan2(h.y - 15 - y, h.x - x) + off; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v }; }

// 앞이 낭떠러지나 가시인지
function cliff(f, d) {
  const tx = Math.floor((f.x + d * (f.hw + 5)) / TILE), ty = Math.floor((f.y + 3) / TILE);
  if (WORLD.at(tx, ty - 1) === SPIKE) return true;
  if (WORLD.at(tx, ty) !== AIR && WORLD.at(tx, ty) !== SPIKE) return false;
  if (!f.angry || G.hero.y < f.y + 18) return true;
  for (let y = ty; y < ty + 9; y++) { const v = WORLD.at(tx, y); if (v === SPIKE) return true; if (v !== AIR) return false; }
  return true;
}

// 걸어 다니는 몬스터의 기본: 어슬렁거리다 보이면 다가와 공격
function* walker(f, reach, attack, o = {}) {
  let turn = rnd(1, 3), rest = rnd(0, .4);
  while (true) {
    const dx = dxTo(f), adx = Math.abs(dx);
    if (!f.angry) {
      f.pose = null;
      f.vx = turn > .8 ? f.face * f.spd * .35 : 0;
      // 놓치고 나면 제자리로 돌아간다
      if (f.back) { const d = f.home.x - f.x; if (Math.abs(d) < 24 || f.wall || cliff(f, Math.sign(d))) f.back = false; else { f.face = Math.sign(d); f.vx = f.face * f.spd * .7; } }
      if ((turn -= 1 / 60) < 0 && !f.back) { turn = rnd(1.4, 3.6); if (Math.random() < .5) f.face *= -1; }
      if (f.wall || cliff(f, f.face)) f.face *= -1;
      if (sees(f)) { f.angry = true; f.vx = 0; lookAt(f); f.alert = .5; yield .28; }
      yield;
      continue;
    }
    if (lostHero(f, 460)) { f.angry = false; f.back = true; f.seenT = 0; yield .4; continue; }
    lookAt(f);
    rest -= 1 / 60;
    if (rest <= 0 && adx < reach && Math.abs(G.hero.y - f.y) < (o.high || 42)) { yield* attack(f); f.vx = 0; f.pose = null; rest = (o.rest || .5) * rnd(.8, 1.25); continue; }
    f.pose = null;
    const keep = o.keep || 0, dir = adx < keep ? -f.face : f.face;
    if (adx < (keep ? keep : reach * .7) && !keep) f.vx = 0;
    else if (keep && adx > keep && adx < reach) f.vx = 0;
    else if (cliff(f, dir) || f.wall === dir) f.vx = 0;
    else f.vx = dir * f.spd;
    yield;
  }
}

// 날아다니는 몬스터의 기본: 주인공 둘레의 자리로 다가간다
function* flyer(f, dist, high, attack, o = {}) {
  let rest = rnd(.3, 1.2), side = Math.sign(f.x - G.hero.x) || 1;
  while (true) {
    if (!f.angry) {
      f.vx = Math.cos(f.t * .9) * 18 + clamp(f.home.x - f.x, -50, 50); f.vy = Math.sin(f.t * 1.7) * 14 + (f.home.y - f.y) * .8;
      f.pose = o.perch || null;
      if (o.perch) { f.vx = f.vy = 0; }
      if (sees(f, o.see || 200, o.seeH || 120)) { f.angry = true; f.alert = .5; f.pose = null; yield .3; }
      yield;
      continue;
    }
    if (lostHero(f, 480)) { f.angry = false; f.seenT = 0; if (canReach(f)) f.home = { x: f.x, y: f.y }; yield .5; continue; }
    lookAt(f);
    f.pose = null;
    if (Math.random() < .004) side *= -1;
    const gx = G.hero.x + side * dist, gy = G.hero.y - high + Math.sin(f.t * 2.3) * 9;
    f.vx = lerp(f.vx, clamp((gx - f.x) * 2.2, -f.spd, f.spd), .06);
    f.vy = lerp(f.vy, clamp((gy - f.y) * 2.4, -f.spd, f.spd), .07);
    rest -= 1 / 60;
    if (rest <= 0 && Math.hypot(gx - f.x, gy - f.y) < 58) { yield* attack(f); f.pose = null; side = Math.sign(f.x - G.hero.x) || side; rest = (o.rest || 1.1) * rnd(.8, 1.3); }
    yield;
  }
}
function* dive(f, w, v, t) {
  yield* wind(f, "w0", w);
  const a = Math.atan2(G.hero.y - 12 - midY(f), dxTo(f));
  f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v;
  blade(f, "k0", [-f.w, -f.h, f.w, 2], 1, t);
  yield t * .6;
  f.pose = "k1";
  yield t * .4;
  f.vx *= .2; f.vy = -60;
  yield .25;
}

function spore(x, y, dmg) { zone({ mine: false, x, y: y + 6, w: 74, h: 48, life: 2.2, delay: .25, dmg, over: true, draw: (c, z) => draw(c, "fx", "poison" + (Math.floor(z.t * 5) % 3), z.x, z.y - 22, { a: clamp(Math.min(z.t * 3, (z.life - z.t) * 2), 0, .8), tint: undefined }) }); }

const FOES = {
  skeleton: { name: "해골 병사", sheet: "foes0", hp: 46, dmg: 11, spd: 46, w: 8, h: 36, gold: 3, blood: ["#ebe0c2", "#cbbb98", "#ffffff"], brain: (f) => walker(f, 42, function* () { yield* wind(f, "w0", .44); blade(f, "k0", [-4, -38, 40, 2]); f.vx = f.face * 70; yield .1; f.pose = "k1"; f.vx = 0; yield .24; if (Math.random() < .35) { yield* wind(f, "w1", .3); blade(f, "k2", [-4, -42, 42, 2], 1.1); yield .12; f.pose = "k3"; yield .25; } }, { rest: .6 }) },
  bonearcher: { name: "해골 궁수", sheet: "foes1", hp: 34, dmg: 10, spd: 44, w: 8, h: 36, gold: 4, blood: ["#ebe0c2", "#cbbb98", "#ffffff"], brain: (f) => walker(f, 250, function* () { yield* wind(f, "w0", .62); lookAt(f); f.pose = "k0"; sfx("bow"); foeShot(f, { ...aimHero(f.x + f.face * 10, midY(f), 300), pic: "arrow", n: 0, r: 4, life: 1.4 }); yield .16; f.pose = "k1"; yield .3; }, { rest: 1.1, keep: 92, high: 110 }) },
  jailer: { name: "방패 간수", sheet: "foes2", hp: 88, dmg: 15, spd: 32, w: 10, h: 40, gold: 7, heavy: true, blood: ["#8d93a8", "#555a72", "#f0b878"], brain: function* (f) { f.shieldUp = true; yield* walker(f, 54, function* () { f.shieldUp = false; yield* wind(f, "w0", .56); blade(f, "k0", [-4, -38, 40, 2], 1, .2); f.vx = f.face * 210; yield .18; f.pose = "k1"; f.vx = 0; yield .7; f.shieldUp = true; }, { rest: .7 }); } },
  royal: { name: "왕실 근위병", sheet: "foes0", hp: 84, dmg: 15, spd: 62, w: 9, h: 40, gold: 7, heavy: true, blood: ["#d4a045", "#a93436", "#8d93a8"], brain: (f) => walker(f, 48, function* () { yield* wind(f, "w0", .38); blade(f, "k0", [-4, -42, 44, 2]); f.vx = f.face * 120; yield .12; f.pose = "k1"; f.vx = 0; yield .16; lookAt(f); yield* wind(f, "w1", .26); blade(f, "k2", [-4, -46, 48, 2], 1.2); f.vx = f.face * 150; yield .13; f.pose = "k3"; f.vx = 0; yield .4; }, { rest: .7 }) },
  lancer: { name: "창기병", sheet: "foes1", hp: 76, dmg: 17, spd: 54, w: 9, h: 40, gold: 7, heavy: true, blood: ["#8d93a8", "#d4a045"], brain: (f) => walker(f, 128, function* () { yield* wind(f, "w0", .62); blade(f, "k0", [0, -28, 60, -4], 1, .3); f.vx = f.face * 330; sfx("swing2"); yield .3; f.vx = 0; f.pose = "k1"; yield .75; }, { rest: .9 }) },
  courtmage: { name: "궁정 마법사", sheet: "foes2", hp: 58, dmg: 14, spd: 40, w: 9, h: 40, gold: 8, blood: ["#8a63b4", "#5b3a86"], brain: (f) => walker(f, 280, function* () {
    if (Math.abs(dxTo(f)) < 64) { fx("violet-boom", f.x, midY(f), { n: 6, dur: .3 }); f.hide = true; yield .3; const r = f.room, d = Math.sign(G.hero.x - (r.x0 + r.x1) / 2) || 1; f.x = clamp(G.hero.x - d * 170, r.x0 + 60, r.x1 - 60); f.y = landY(f.x, clamp(G.hero.y - 30, r.y0 + 60, r.y1 - 60)); f.hide = false; fx("violet-boom", f.x, midY(f), { n: 6, dur: .3 }); lookAt(f); yield .35; }
    yield* wind(f, "w0", .7); lookAt(f); f.pose = "k0"; sfx("magic");
    if (Math.random() < .5) for (const o of [-.28, 0, .28]) foeShot(f, { ...aimHero(f.x, midY(f) - 8, 190, o), y: midY(f) - 8, pic: "darkorb", n: 0, r: 7, life: 2.4, light: ["170,120,255", 40] });
    else foeShot(f, { ...aimHero(f.x, midY(f) - 8, 120), y: midY(f) - 8, pic: "orb", n: 2, s: 1.4, r: 9, life: 3.4, home: 1.7, wall: false, light: ["200,150,255", 46] });
    yield .2; f.pose = "k1"; yield .35;
  }, { rest: 1.2, keep: 70, high: 120 }) },
  bat: { name: "박쥐", sheet: "foes0", hp: 20, dmg: 9, spd: 118, w: 9, h: 18, gold: 2, fly: true, blood: ["#504b69", "#211e2e"], brain: (f) => flyer(f, 62, 58, () => dive(f, .36, 270, .5), { rest: .9 }) },
  hornet: { name: "말벌", sheet: "foes1", hp: 26, dmg: 9, spd: 130, w: 9, h: 18, gold: 3, fly: true, blood: ["#f3d27a", "#3a272b"], brain: (f) => flyer(f, 108, 54, function* () { if (Math.random() < .35) { yield* dive(f, .42, 320, .42); return; } yield* wind(f, "w0", .44); f.pose = "k0"; sfx("bow"); foeShot(f, { ...aimHero(f.x, midY(f), 270), x: f.x, pic: "stinger", n: 0, r: 4, life: 1.6 }); yield .2; }, { rest: 1.2 }) },
  book: { name: "날뛰는 책", sheet: "foes2", hp: 30, dmg: 11, spd: 110, w: 10, h: 20, gold: 3, fly: true, blood: ["#f6ecd0", "#7a6248", "#ffffff"], brain: (f) => flyer(f, 66, 38, () => dive(f, .4, 250, .4), { rest: 1 }) },
  gargoyle: { name: "석상 괴물", sheet: "foes0", hp: 80, dmg: 16, spd: 105, w: 12, h: 32, gold: 7, fly: true, heavy: true, blood: ["#959cac", "#64697c"], brain: (f) => flyer(f, 84, 78, function* () { if (Math.random() < .4) { yield* wind(f, "w0", .5); f.pose = "k0"; for (const o of [-.2, .2]) foeShot(f, { ...aimHero(f.x, midY(f), 230, o), pic: "rock", n: 0, s: .55, r: 6, spin: 8, life: 2 }); yield .3; } else yield* dive(f, .5, 330, .55); }, { rest: 1.2, perch: "i0", see: 130, seeH: 150 }) },
  librarian: { name: "유령 사서", sheet: "foes0", hp: 56, dmg: 12, spd: 70, w: 10, h: 38, gold: 6, fly: true, ghost: true, blood: ["#c4f4e8", "#80d0cc"], brain: (f) => flyer(f, 132, 40, function* () { yield* wind(f, "w0", .56); for (let i = 0; i < 3; i++) { lookAt(f); f.pose = i % 2 ? "k1" : "k0"; sfx("magic"); foeShot(f, { ...aimHero(f.x + f.face * 10, midY(f), 215), pic: "page", n: 0, spin: 9, r: 7, life: 2, s: 1.1 }); yield .22; } }, { rest: 1.5 }) },
  flower: { name: "독꽃", sheet: "foes1", hp: 48, dmg: 10, spd: 0, w: 11, h: 34, gold: 4, fixed: true, blood: ["#e888b0", "#3a7a42", "#b8468c"], brain: function* (f) { while (true) { f.pose = null; if (!sees(f, 240, 130)) { yield .2; continue; } lookAt(f); const near = Math.abs(dxTo(f)) < 44 && Math.abs(G.hero.y - f.y) < 40; yield* wind(f, "w0", near ? .42 : .6); lookAt(f); if (near) { blade(f, "k0", [-4, -40, 44, 2], 1.2); sfx("swing2"); } else { f.pose = "k0"; sfx("bow"); for (let i = -1; i <= 1; i++) { const t = .85, dx = dxTo(f) + i * 34; foeShot(f, { x: f.x, y: f.y - 28, vx: dx / t, vy: (G.hero.y - 12 - (f.y - 28)) / t - 210 * t, grav: 420, pic: "poisonball", n: 0, r: 5, life: 2.4, light: ["230,130,190", 24] }); } } yield .2; f.pose = "k1"; yield .25; f.pose = null; yield rnd(1.1, 1.6); } } },
  thornwolf: { name: "가시 늑대", sheet: "foes2", hp: 52, dmg: 13, spd: 104, w: 13, h: 26, gold: 4, blood: ["#3a7a42", "#a8bc94", "#26383a"], brain: (f) => walker(f, 108, function* () { yield* wind(f, "w0", .4); f.vy = -205; f.vx = f.face * 262; f.ground = false; blade(f, "k0", [-8, -28, 24, 2], 1, .5); sfx("swing2"); yield .2; while (!f.ground) yield; f.pose = "k1"; f.vx = 0; f.blade = null; yield .45; }, { rest: .7 }) },
  mushroom: { name: "버섯 도깨비", sheet: "foes0", hp: 46, dmg: 9, spd: 50, w: 11, h: 26, gold: 3, blood: ["#e85a48", "#ffe0b0"], onDie: (f) => { const d = f.dmg * .6, x = f.x, y = f.y; later(.15, () => spore(x, y, d)); }, brain: (f) => walker(f, 46, function* () { yield* wind(f, "w0", .6); f.pose = "k0"; sfx("fire"); spore(f.x, f.y, f.dmg * .7); yield .2; f.pose = "k1"; yield .6; }, { rest: 1.4 }) },
  ink: { name: "먹물 덩어리", sheet: "foes1", hp: 40, dmg: 10, spd: 0, w: 11, h: 20, gold: 3, blood: ["#2c3064", "#4c5698", "#0a0a1a"], brain: function* (f) { while (true) { f.pose = null; f.vx = 0; if (!sees(f, 230, 100)) { yield .25; if (Math.random() < .2) f.face *= -1; continue; } f.angry = true; lookAt(f); yield* wind(f, "w0", .38); const d = cliff(f, f.face) && G.hero.y <= f.y ? 0 : 1; f.vy = -240; f.vx = f.face * clamp(Math.abs(dxTo(f)) * 1.9, 60, 165) * d; f.ground = false; blade(f, "k0", [-10, -20, 10, 2], 1, .6); yield .15; while (!f.ground) yield; f.blade = null; f.vx = 0; f.pose = "k1"; fx("inkpool", f.x, f.y, { n: 3, dur: .3 }); zone({ mine: false, dmg: 0, x: f.x, y: f.y, w: 46, h: 8, life: 3, step: (z) => { const h = G.hero; if (h.ground && Math.abs(h.x - z.x) < 24 && Math.abs(h.y - z.y) < 6) h.buff.slow = .15; }, draw: (c, z) => draw(c, "fx", "inkpool" + (Math.floor(z.t * 3) % 3), z.x, z.y, { a: clamp((z.life - z.t) * 2, 0, .85) }) }); yield rnd(.55, .9); } } },
  candle: { name: "촛불 병정", sheet: "foes2", hp: 36, dmg: 11, spd: 40, w: 9, h: 32, gold: 3, light: ["255,180,100", 60], blood: ["#fdf0d8", "#ff9a34", "#ffe07a"], brain: (f) => walker(f, 190, function* () { yield* wind(f, "w0", .58); lookAt(f); f.pose = "k0"; sfx("fire"); const t = .7, dx = dxTo(f); foeShot(f, { x: f.x, y: f.y - 30, vx: dx / t, vy: (G.hero.y - (f.y - 30)) / t - 230 * t, grav: 460, pic: "fireball", n: 2, r: 6, life: 2, ground: true, light: ["255,160,70", 44], end: (s) => { const gy = floorY(s.x, s.y - 12); zone({ mine: false, x: s.x, y: gy, w: 30, h: 22, life: 1.5, dmg: s.dmg * .7, over: true, light: ["255,160,70", 50], draw: (c, z) => { for (const q of [-7, 6]) draw(c, "props", "torch" + (Math.floor(G.t * 10 + q) & 3), z.x + q, z.y + 2, { a: clamp((z.life - z.t) * 3, 0, 1) }); } }); } }); yield .2; f.pose = "k1"; yield .3; }, { rest: 1.3, keep: 60, high: 100 }) },
  dummy: { name: "허수아비", sheet: "foes1", hp: 9999, dmg: 0, spd: 0, w: 10, h: 38, gold: 0, fixed: true, brain: function* (f) { while (true) { f.pose = f.t - (f.hitAt || -9) < .22 ? "hurt" : "m0"; yield; } } },
};
for (const k in FOES) FOES[k].kind = k;

function spawnFoe(kind, x, y, o = {}) {
  const d = FOES[kind], t = tier(o.room), diff = DIFFS[G.run ? G.run.diff : "normal"], hp = d.hp * (kind === "dummy" ? 1 : diff.hp * (1 + .5 * t));
  const f = { kind, d, x, y, vx: 0, vy: 0, w: d.w, h: d.h, hw: Math.min(8, d.w - 1), face: x > G.hero.x ? -1 : 1, hp, max: hp, dmg: d.dmg * (1 + .2 * t), spd: d.spd * rnd(.92, 1.08), t: rnd(0, 9), dots: {}, fly: d.fly, fixed: d.fixed, home: { x, y }, wait: 0, slowT: 0, stun: 0, charm: 0, flash: 0, room: G.room, ...o };
  G.foes.push(f);
  return f;
}
const ELITE = { swift: ["날쌘", "#7ad0ff"], tough: ["단단한", "#ffd060"], blaze: ["불타는", "#ff7a40"] };
function makeElite(f) {
  if (f.kind === "dummy" || f.boss) return;
  const k = pick(Object.keys(ELITE));
  f.elite = k;
  f.s = 1.25;
  f.w *= 1.2;
  f.h *= 1.2;
  f.max = f.hp = f.max * (k === "tough" ? 3.2 : 2.3);
  f.dmg *= 1.25;
  if (k === "swift") f.spd *= 1.4;
}

// ---- 매 순간 ----
function updateFoes(dt) {
  for (const f of G.foes) {
    if (f.dead) { f.fade -= dt; continue; }
    f.t += dt;
    f.flash = Math.max(0, f.flash - dt);
    f.alert = Math.max(0, (f.alert || 0) - dt);
    for (const k of ["wet", "quick", "charm"]) if (f[k] > 0) f[k] -= dt;
    for (const k in f.dots) {
      const d = f.dots[k];
      d.t -= dt;
      d.tick -= dt;
      if (d.tick <= 0) { d.tick += .5; hurtFoe(f, d.dps * .5, { kind: "dot", poison: k === "poison" }); if (f.dead) break; bits(f.x, midY(f), 1, { rx: f.w, ry: 8, color: { burn: "#ff9a34", poison: "#8cc850", bleed: "#e03c3c", plague: "#c0f078" }[k], v: 14, vy: -14, g: 40, life: .5 }); }
      if (d.t <= 0) delete f.dots[k];
    }
    if (f.dead) continue;
    if (f.hide) { f.hurtT = f.stun = f.charm = 0; f.pull = f.toss = null; }
    if (f.asleep) { if (f.watch) f.watch(f, dt); continue; }
    if (f.pull) { const p = f.pull; p.t -= dt; f.x = lerp(f.x, p.x, .28); f.y = lerp(f.y, p.y, .28); if (p.t <= 0) { f.pull = null; f.vy = 0; if (!f.fly) f.y = Math.min(f.y, floorY(f.x, f.y - 14)); } continue; }
    if (f.toss) { const q = f.toss; q.t += dt; const k = Math.min(1, q.t / q.dur); f.x = lerp(q.x0, q.x1, k); f.y = q.y - Math.sin(k * Math.PI) * 62; if (k >= 1) { f.toss = null; f.vy = 0; } continue; }
    const sdt = dt * (f.slowT > 0 ? f.slowK : 1);
    f.slowT = Math.max(0, f.slowT - dt);
    const far = !f.boss && !f.angry && (Math.abs(f.x - G.hero.x) > 560 || Math.abs(f.y - G.hero.y) > 400);
    if (f.stun > 0) { f.stun -= dt; f.vx = near0(f.vx, 500 * dt); if (f.fly) f.vy = near0(f.vy, 300 * dt); f.pose = null; }
    else if (f.hurtT > 0) { f.hurtT -= dt; f.vx = near0(f.vx, 420 * dt); if (f.fly) f.vy = near0(f.vy, 300 * dt); f.pose = "hurt"; if (f.hurtT <= 0) f.pose = null; }
    else if (f.charm > 0) charmed(f, sdt);
    else if (!far) {
      if (!f.script) { f.script = f.d.brain(f); f.wait = f.d.heavy || f.boss ? 0 : rnd(0, .15); f.pose = null; }
      f.wait -= sdt;
      if (f.tell > 0) f.tell -= sdt;
      if (f.wait <= 0) { const r = f.script.next(sdt); if (r.done) f.script = null; else f.wait = r.value || 0; }
    }
    if (f.each) f.each(f, sdt);
    if (f.hide) continue;
    if (f.free) { if (f.blade) hitBlade(f, sdt); continue; } // 보스가 스스로 움직일 때
    // 움직이기
    if (f.fly) {
      if (f.d.ghost) { f.x = clamp(f.x + f.vx * sdt, f.room.x0 + 30, f.room.x1 - 30); f.y = clamp(f.y + f.vy * sdt, f.room.y0 + 50, f.room.y1 - 46); }
      else { f.drop = 1; const slow = sdt / dt || 0; f.vx *= slow || 1; f.vy *= slow || 1; moveBody(f, dt, true); if (slow) { f.vx /= slow; f.vy /= slow; } }
    } else if (!f.fixed) {
      f.vy = Math.min(430, f.vy + 1000 * sdt);
      const keep = f.vx;
      f.vx *= sdt / dt;
      moveBody(f, dt, true);
      if (!f.wall) f.vx = keep;
    }
    if (f.blade) hitBlade(f, sdt);
  }
  // 서로 겹치지 않게 살짝 밀어 준다
  for (let i = 0; i < G.foes.length; i++) for (let j = i + 1; j < G.foes.length; j++) {
    const a = G.foes[i], b = G.foes[j], dx = b.x - a.x;
    if (a.dead || b.dead || a.fixed || b.fixed || a.boss || b.boss || Math.abs(dx) > 14 || Math.abs(a.y - b.y) > 18) continue;
    const p = (dx >= 0 ? 1 : -1) * 16 * dt;
    if (!wallAt(a.x - p - Math.sign(p) * a.hw, a.y - 6)) a.x -= p;
    if (!wallAt(b.x + p + Math.sign(p) * b.hw, b.y - 6)) b.x += p;
  }
  G.foes = G.foes.filter((f) => !f.dead || f.fade > 0);
}

function hitBlade(f, dt) {
  const b = f.blade, h = G.hero, q = b.box, k = f.s || 1;
  b.t -= dt;
  const x0 = f.face > 0 ? f.x + q[0] * k : f.x - q[2] * k, x1 = f.face > 0 ? f.x + q[2] * k : f.x - q[0] * k;
  if (!b.done && !h.dead && canReach(f) && h.x + h.hw > x0 && h.x - h.hw < x1 && h.y > f.y + q[1] * k && h.y - h.h < f.y + q[3]) {
    const r = hurtHero(b.dmg, f.x, { foe: f });
    if (r === "hit" || r === "block") { b.done = true; if (r === "block" && !f.boss && !f.d.heavy) { f.hurtT = .4; f.vx = -f.face * 120; f.script = null; f.blade = null; return; } if (f.elite === "blaze") zoneFire(h.x, h.y, f.dmg * .4); }
  }
  if (b.t <= 0) f.blade = null;
}
function zoneFire(x, y, dmg) { const gy = floorY(x, y - 10); zone({ mine: false, x, y: gy, w: 40, h: 20, life: 1.6, delay: .5, dmg, over: true, light: ["255,150,60", 50], draw: (c, z) => { for (const q of [-12, 0, 12]) draw(c, "props", "torch" + (Math.floor(G.t * 10 + q) & 3), z.x + q, z.y + 2, { a: clamp(Math.min(z.t * 2, (z.life - z.t) * 3), 0, 1) }); } }); }

// 매혹된 몬스터는 다른 몬스터를 때린다
function charmed(f, dt) {
  const q = G.foes.filter((k) => k !== f && hittable(k) && !(k.charm > 0) && k.kind !== "dummy").sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  f.pose = null;
  if (Math.random() < dt * 5) bits(f.x, f.y - f.h, 1, { color: "#ffb0d0", v: 10, g: -30, life: .6, glow: true });
  if (!q || f.fixed) { f.vx = 0; return; }
  const dx = q.x - f.x;
  f.face = Math.sign(dx) || 1;
  f.vx = Math.abs(dx) > 22 ? f.face * Math.max(60, f.spd) : 0;
  if (f.fly) f.vy = clamp((midY(q) - midY(f)) * 2, -90, 90);
  if (Math.abs(dx) < 34 && Math.abs(q.y - f.y) < 50 && !(f.charmHit > G.t)) { f.charmHit = G.t + .7; f.pose = "k0"; hurtFoe(q, 1.1 * skillPower(lvOf("xcharm") || 1), { kind: "skill", push: 60, dir: f.face, from: f }); }
}

// ---- 그리기 ----
function foeFrame(f) {
  const has = (n) => ART[f.d.sheet][f.kind + "." + n];
  if (f.pose && has(f.pose)) return f.pose;
  if (f.fly || Math.abs(f.vx) > 6 || (f.fixed && has("m1") && f.kind !== "dummy")) return "m" + (Math.floor(f.t * (f.fly ? 10 : f.fixed ? 4 : 4 + Math.abs(f.vx) / 16)) % 4);
  return has("i0") && f.kind !== "gargoyle" ? "i" + (Math.floor(f.t * 2.4) % 2) : "m0";
}
function drawFoe(c, f) {
  if (f.hide) return;
  if (f.draw) { f.draw(c, f); return; }
  const o = { flip: f.face < 0, s: f.s || undefined }, name = f.kind + "." + foeFrame(f), y = f.y + (f.fly && !f.d.ghost ? 0 : 0);
  if (f.dead) { o.a = f.fade * 3; o.tint = "#ffffff"; draw(c, f.d.sheet, name, f.x, y, o); return; }
  if (f.elite) { const t = { ...o, tint: ELITE[f.elite][1] }; for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) draw(c, f.d.sheet, name, f.x + dx, y + dy, t); }
  if (f.d.ghost) o.a = .88;
  const shakeX = f.tell > 0 && f.tell < f.tellMax * .5 ? Math.floor(f.t * 40) % 2 : 0;
  draw(c, f.d.sheet, name, f.x + shakeX, y, o);
  if (f.flash > 0) draw(c, f.d.sheet, name, f.x + shakeX, y, { ...o, tint: "#ffffff", a: .8 });
  if (f.slowT > 0 && !(f.flash > 0)) draw(c, f.d.sheet, name, f.x + shakeX, y, { ...o, tint: "#6ab4ff", a: .32 });
  if (f.d.light) lightAt(f.x, f.y - 24, f.d.light[1], f.d.light[0], .9);
}
// 붉은 바탕의 느낌표. s는 점 하나의 크기, 보스의 것은 화면 밖으로 나가지 않는다
function bang(c, x, y, s, on) {
  const box = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), w * s, h * s); };
  box("#1a0a10", -2.5, -9, 5, 9); box("#1a0a10", -3.5, -8, 7, 7);
  box(on ? "#ff3a30" : "#c81e24", -2.5, -8, 5, 7);
  box("#ffffff", -.5, -7, 1, 3); box("#ffffff", -.5, -3, 1, 1);
}
function drawFoeOver(c, f) {
  if (f.dead || f.hide || f.asleep) return;
  const top = Math.round(f.y - f.h * (f.boss ? 1 : 1)) - 9, x = Math.round(f.x);
  if (f.tell > 0 && !f.quietTell) {
    // 곧 공격한다는 느낌표
    bang(c, f.boss ? clamp(x, G.cam.x + 16, G.cam.x + G.view.w - 16) : x, f.boss ? Math.max(top - 2, G.cam.y + 62) : top, f.boss ? 3 : 2, Math.floor(f.t * 10) % 2);
  } else if (f.alert > 0) { c.fillStyle = "#1a0a10"; c.fillRect(x - 3, top - 13, 6, 13); c.fillStyle = "#ffe070"; c.fillRect(x - 1, top - 12, 3, 7); c.fillRect(x - 1, top - 3, 3, 2); }
  if (f.stun > 0) for (let i = 0; i < 3; i++) { const a = G.t * 6 + i * 2.1; c.fillStyle = i ? "#ffe070" : "#ffffff"; c.fillRect(Math.round(x + Math.cos(a) * 9), Math.round(top + Math.sin(a) * 3), 2, 2); }
  if (!f.boss && f.kind !== "dummy" && f.hp < f.max && G.t - (f.lastHit || -9) < 4) {
    const w = f.elite ? 34 : 24, k = clamp(f.hp / f.max, 0, 1);
    c.fillStyle = "#0d0b14"; c.fillRect(x - w / 2 - 1, top + 3, w + 2, 4);
    c.fillStyle = "#4a1c28"; c.fillRect(x - w / 2, top + 4, w, 2);
    c.fillStyle = f.elite ? ELITE[f.elite][1] : "#ee5a50"; c.fillRect(x - w / 2, top + 4, Math.max(1, Math.round(w * k)), 2);
  }
}
