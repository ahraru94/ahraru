// 궁극기: 진화한 다음 캐릭터마다 다른 조건을 채우면 열린다. 이름과 조건은 data.js의 ULTS
"use strict";

const ULT_DMG = 28; // 한 번에 주는 피해를 모두 더한 세기. 범위 안의 적들이 나누어 받는다
const ULT_R = 340;  // 닿는 범위

const ultState = () => { const r = G.run; if (!r || !r.evo) return null; return r.ult || (r.ult = { n: r.who === "dokkaebi" ? Math.min(39, r.grow || 0) : 0, on: false }); };
const ultOpen = () => !!(G.run && G.run.evo && G.run.ult && G.run.ult.on);
const ultN = () => { const s = ultState(); return s ? Math.floor(s.n / (ULTS[G.run.who].per || 1)) : 0; }; // 모은 개수 (꼬리, 철덩어리 ...)
const ultMax = (id) => ULTS[id].goal / (ULTS[id].per || 1);
// 구미호의 꼬리: 처음에는 하나, 진화하면 모은 만큼 (아홉까지)
const tails = () => (G.run && G.run.who === "gumiho" && G.run.evo ? Math.max(1, ultN()) : 1);
const ultUp = () => (ultOpen() ? 1.1 : 1) * (G.run && G.run.who === "gumiho" && G.run.evo ? 1 + .02 * ultN() : 1);

function ultGain(v) {
  const s = ultState();
  if (!s || s.on || !(v > 0)) return;
  const U = ULTS[G.run.who], h = G.hero, was = ultN();
  s.n = Math.min(U.goal, s.n + v);
  if (U.per && ultN() > was) { recount(); sfx("pick"); fx("ring-soul", h.x, h.y - 8, { n: 0, dur: .4, s: 1.4 }); say(h.x, h.y - 50, `${U.unit} ${ultN()}개!`, "#ffd0f0", { size: 10, life: 1.1 }); }
  if (s.n >= U.goal) openUlt();
}
function openUlt() {
  const s = ultState(), h = G.hero, U = ULTS[h.id];
  s.on = true;
  recount();
  h.hp = h.max;
  G.white = .7; shake(8); sfx("evolve");
  boom("gold", h.x, h.y - 18, 2.6);
  fx("ring-gold", h.x, h.y - 6, { n: 0, dur: .7, s: 3 });
  bits(h.x, h.y - 18, 50, { color: ["#ffe890", "#ffffff", `rgb(${h.c.light})`], v: 170, g: -30, life: 1.3, glow: true });
  bossTitle("궁극기가 열렸어요!", U.name);
  toast(`<b>${U.name}</b> ${U.info} (${keyName("ult")})`, "ult", true);
  toast("체력과 공격이 10%, 치명타가 4% 늘었어요", "evolve", true);
  hudDirty(true);
  saveRun();
}
// 적을 쓰러뜨릴 때 조건을 센다
function ultKill(f) {
  if (!evo()) return;
  const h = G.hero, id = h.id;
  if (id === "archer") { if (Math.abs(f.x - h.x) > 110) ultGain(1); }
  else if (id === "assassin") { if (f.byCrit) ultGain(1); }
  else if (id === "werewolf") { if (h.lastKill && G.t - h.lastKill < 4) ultGain(1); h.lastKill = G.t; }
  else if (id === "zombie") { if (Object.values(f.dots).some((d) => d.t > 0)) ultGain(1); }
  else if (id === "echo") { if (f.lureT > G.t) ultGain(1); }
  else if (id === "dokkaebi" || id === "gumiho" || id === "necro") ultGain(1);
}

// ---- 불가사리의 철덩어리 ---- 진화하면 성 곳곳에 나타난다
function spreadOres() {
  const run = G.run;
  if (run.ores) return;
  const out = [], by = {};
  for (const r of CASTLE) if (!r.den && r.area !== "tower" && !r.waves) { const s = r.spawns.filter((q) => !FOES[q.kind].fly && !q.tuto); if (s.length) (by[r.area] = by[r.area] || []).push([r, s]); }
  const near = (r) => Math.abs(r.cx - G.room.cx) + Math.abs(r.cy - G.room.cy) * 1.5;
  for (const a in by) {
    const list = by[a].sort((p, q) => near(p[0]) - near(q[0])), n = Math.min(list.length, a === G.room.area ? 9 : 5);
    for (let i = 0; i < n; i++) { const [r, s] = list[Math.floor((i + Math.random() * .9) * (a === G.room.area ? Math.min(list.length, 14) : list.length) / n)], q = pick(s); if (!out.some((o) => o.room === r.id)) out.push({ room: r.id, x: q.x, y: q.y === undefined ? r.floor(q.x) : q.y + 1 }); }
  }
  run.ores = out;
  for (const r of G.parts) for (const o of out) if (o.room === r.id) addOre(r, o);
}
function addOre(r, o) { if (!G.things.some((t) => t.ore === o)) G.things.push({ kind: "ore", ore: o, room: r, px: r.x0 + o.x * TILE + 8, py: r.y0 + o.y * TILE, t: rnd(0, 3) }); }
function tickOres(h) {
  spreadOres();
  for (const t of G.things) if (t.kind === "ore" && !t.off && Math.abs(t.px - h.x) < 20 && Math.abs(t.py - h.y) < 34) {
    t.off = true;
    G.run.ores = G.run.ores.filter((o) => o !== t.ore);
    healHero(h.max * .12);
    sfx("block"); sfx("potion"); shake(3);
    boom("sand", t.px, t.py - 8, 1); bits(t.px, t.py - 8, 20, { color: ["#c8d4e8", "#8894ac", "#ffffff"], v: 130, vy: -40 });
    ultGain(1);
    if (!ultOpen()) say(h.x, h.y - 46, `철 ${ultN()}/${ultMax("iron")} · 받는 피해 -${(ultN() * 2.5).toFixed(0)}%`, "#e0ecff", { size: 9, life: 1.4 });
    hudDirty(true);
    saveRun();
  }
}

// ---- 쓰기 ----
const ultSees = () => { const h = G.hero; return G.foes.filter((f) => hittable(f) && !f.asleep && f.kind !== "dummy" && Math.hypot(f.x - h.x, midY(f) - h.y + 16) < ULT_R && inSight(f)); };
// 모두 더해서 정해진 만큼의 피해를 나누어 주고, 준 만큼 체력을 되찾는다. share: 한 번 쓰는 동안의 몫
function ultDeal(share, o) {
  const h = G.hero, list = ultSees();
  if (!list.length || h.dead) return;
  const k = ULT_DMG * share * Math.max(1 / list.length, .3);
  let v = 0;
  for (const f of list) v += Math.min(f.hp + 40, hurtFoe(f, k, { kind: "skill", quiet: true, push: 0, dir: Math.sign(f.x - h.x) || 1, ...o }));
  const heal = Math.min(v * ULTS[h.id].heal, Math.max(0, h.max * .5 - (h.ultHeal || 0)));
  if (heal > 0) { h.ultHeal = (h.ultHeal || 0) + heal; healHero(heal, true); }
}
// 적들 머리 위로 차례로 내려친다. look(x, y, i): 보여 줄 것
function ultStrikes(n, gap, look, o) {
  for (let i = 0; i < n; i++) later(i * gap, () => {
    const h = G.hero, L = ultSees(), f = L.length ? L[i % L.length] : null, x = f ? f.x + rnd(-10, 10) : clamp(h.x + rnd(-170, 170), G.room.x0 + 20, G.room.x1 - 20);
    look(x, f && f.fly ? midY(f) + 12 : floorY(x, (f ? f.y : h.y) - 12), i, f);
    const A = ATTACK[h.id]; show(A.end, x, (f && f.fly ? midY(f) : floorY(x, (f ? f.y : h.y) - 12) - 17), toneOf(A), i % 2 ? 1 : -1, 1.3);
    ultDeal(1 / n, o);
  });
}
const paintFx = (dur, d, x, y, light) => G.fx.push({ t: 0, dur, x: x === undefined ? G.hero.x : x, y: y === undefined ? G.hero.y - 20 : y, light, draw: d });
const dusk = (rgb, dur, a = .5) => { paintFx(dur, (c, f) => { f.x = G.cam.x + 60; f.y = G.cam.y + 60; c.globalAlpha = a * clamp(Math.min(f.t * 4, (f.dur - f.t) * 3), 0, 1); c.fillStyle = rgb; c.fillRect(Math.floor(G.cam.x) - 10, Math.floor(G.cam.y) - 10, G.view.w + 20, VIEW_H + 20); c.globalAlpha = 1; }); };
// 하늘에서 떨어지는 그림
function dropPic(sheet, name, x, y, s, rot, dur, slant = 0) { paintFx(dur, (c, f) => { const k = 1 - f.t / f.dur; draw(c, sheet, name, x - slant * k * 190, y - k * 210, { rot, s }); }, x, y); }
const clearShots = () => { for (const s of G.shots) if (!s.mine) { s.off = true; s.t = 99; fx("gold-hit", s.x, s.y, { dur: .15 }); } };

function useUlt() {
  const h = G.hero, U = ULTS[h.id];
  if (!G.run) return;
  if (!ultOpen()) { sfx("no"); toast(evo() ? `궁극기까지: ${U.need} (${U.unit} ${ultN()}/${ultMax(h.id)})` : "궁극기는 진화한 다음에 열려요", "ult"); return; }
  if (h.cds.ult > 0) { sfx("no"); return; }
  h.cds.ult = U.cd;
  h.cdMax = { ...h.cdMax, ult: U.cd };
  h.ultHeal = 0;
  h.atkS = null;
  h.dashing = false;
  h.inv = Math.max(h.inv, 1.9);
  h.move = { t: .75, vx: 0, vy: 0, inv: true, steady: true, pose: "cast0" };
  ultShout(U.name);
  sfx("evolve"); shake(5);
  G.white = .35;
  fx("ring-gold", h.x, h.y - 6, { n: 0, dur: .6, s: 3 });
  const T = toneOf(ATTACK[h.id]), Y = h.y - 18; // 온 화면에 펼쳐지는 마법진
  SHAPE.sigil(h.x, Y, T, h.face, 1, 120, 9); SHAPE.seal(h.x, Y, T, -h.face, 1, 70, 7); SHAPE.pillar(h.x, Y, T, 1, 1, 26, 230); SHAPE.gather(h.x, Y, T, 1, 1, 30, 130); SHAPE.orbit(h.x, Y, T, h.face, 1, AURA[h.id], 9, 56); SHAPE.ripple(h.x, Y, T, 1, 1, 3, 150, 1);
  later(.7, () => { SHAPE.rays(h.x, Y, T, 1, 1, 18, 150); SHAPE.flash(h.x, Y, T, 1, 1, 120); SHAPE.motif(h.x, Y, T, 1, 1.4, AURA[h.id], 18, 260); });
  for (let i = 0; i < 30; i++) { const a = rnd(0, TAU), r = 80; G.bits.push({ x: h.x + Math.cos(a) * r, y: h.y - 18 + Math.sin(a) * r, vx: -Math.cos(a) * r / .5, vy: -Math.sin(a) * r / .5, g: 0, t: 0, life: .5, size: 2, color: pick(["#ffe890", "#ffffff", `rgb(${h.c.light})`]), glow: true }); }
  later(.7, () => { if (!h.dead) { poseFor("cast1", .5); ULT[h.id](h); hudDirty(); } });
}
// 얼굴과 함께 외치는 말
let shoutT = 0;
function ultShout(text) {
  const e = H.shout;
  e.innerHTML = `<img src="${faceOf(G.hero.id, true)}" alt=""><b>${text}</b>`;
  e.classList.remove("show"); void e.offsetWidth; e.classList.add("show");
  clearTimeout(shoutT);
  shoutT = setTimeout(() => e.classList.remove("show"), 2100);
}

const ULT = {
  knight(h) {
    h.shield = Math.max(h.shield, h.max * .35); h.shieldT = 8;
    dusk("#fff0b0", 2.2, .16);
    ultStrikes(10, .16, (x, y, i) => { dropPic("fx", "gsword", x, y - 22, 3, Math.PI / 2, .16); later(.15, () => { sfx("slam"); shake(4); fx("spillar", x, y, { dur: .4, s: 1.1, light: ["255,230,140", 90] }); boom("gold", x, y - 10, 1.2); }); }, { lift: 90 });
  },
  archer() {
    sfx("bow");
    for (let i = 0; i < 70; i++) later(rnd(0, 2), () => { const x = G.cam.x + rnd(0, G.view.w), y = floorY(x, G.hero.y - 30); dropPic("fx", "arrow2", x, y - 8, 1.1, Math.PI / 2 - .25, .2, .25); });
    ultStrikes(12, .17, (x, y, i) => { sfx("bow"); dropPic("fx", "arrow2", x, y - 10, 2, Math.PI / 2 - .25, .14, .25); later(.13, () => fx("green-hit" in ART.fx ? "green-hit" : "gold-hit", x, y - 14, { dur: .2, s: 1.8 })); });
  },
  mage(h) {
    for (const s of myHands()) h.cds[s.id] = 0;
    dusk("#201048", 2.8, .45);
    ultStrikes(8, .28, (x, y) => { dropPic("fx", "meteor0", x, y - 14, 2.4, Math.PI * .3, .3, .7); later(.28, () => { sfx("boom"); shake(8); boom("fire", x, y - 14, 2.6); boom("violet", x, y - 24, 1.5); fx("dust", x, y, { dur: .4, s: 2 }); }); }, { push: 90, lift: 130 });
  },
  assassin(h) {
    h.buff.hide = 2.2; h.inv = Math.max(h.inv, 2.2);
    dusk("#0a0618", 2.1, .6);
    ultStrikes(12, .14, (x, y, i) => { sfx("swing2"); const d = i % 2 ? 1 : -1; paintFx(.22, (c, f) => draw(c, "assassin", "e-a2", x - d * (26 - f.t * 220), y, { flip: d < 0, a: 1 - f.t / f.dur }), x, y); fx("violet-s" + i % 3, x, y + 4, { dur: .2, s: 1.5, flip: d < 0 }); }, { crit: true });
  },
  chain(h) {
    dusk("#06202a", 2.2, .5);
    sfx("chain");
    const L = ultSees();
    for (const f of L) { stun(f, 2); paintFx(1.5, (c, q) => { if (!f.dead) chainLine(c, G.hero.x, G.hero.y - 20, f.x, midY(f), "#c8fff8", "#2a6a70"); }, f.x, f.y); }
    ultStrikes(6, .22, (x, y) => { sfx("chain"); fx("seal-soul", x, y - 18, { n: 0, dur: .3, spin: 5 }); boom("soul", x, y - 16, 1.2); for (const f of L) if (!f.dead && !f.boss && !f.fixed && !f.d.heavy) f.vx = Math.sign(G.hero.x - f.x) * 130; });
    later(1.5, () => { shake(8); sfx("boom"); for (const f of ultSees()) if (!f.boss && f.hp < f.max * .25) { boom("soul", f.x, midY(f), 1.6); say(f.x, f.y - f.h - 8, "데려가마", "#90f4e8", { size: 10 }); hurtFoe(f, 99, { kind: "skill" }); } });
  },
  werewolf(h) {
    h.buff.moon = 9; h.frenzy = 5; h.frenzyT = 9;
    sfx("roar"); shake(9);
    dusk("#600818", 9, .22);
    paintFx(9, (c, f) => { const x = G.cam.x + G.view.w * .5, y = G.cam.y + 52, a = clamp(Math.min(f.t * 3, (f.dur - f.t) * 2), 0, 1); f.x = x; f.y = y; glow(c, x, y, 95, "255,70,60", a * .8); c.globalAlpha = a; c.fillStyle = "#d83838"; c.beginPath(); c.arc(x, y, 30, 0, TAU); c.fill(); c.fillStyle = "#a82030"; for (const [p, q, r] of [[-9, -7, 7], [10, 6, 9], [-4, 13, 5], [12, -12, 4]]) { c.beginPath(); c.arc(x + p, y + q, r, 0, TAU); c.fill(); } c.globalAlpha = 1; });
    ultStrikes(8, .14, (x, y, i) => { sfx("swing2"); fx("red-cl", x, y, { dur: .22, s: 1.8, flip: i % 2 > 0 }); });
  },
  vampire(h) {
    dusk("#30040c", 2.6, .5); sfx("soul");
    for (let i = 0; i < 26; i++) { const s = rnd(120, 230), y0 = rnd(20, VIEW_H - 60), d = i % 2 ? 1 : -1, w = rnd(0, 6); paintFx(2.2, (c, f) => { f.x = G.cam.x + 80; f.y = G.cam.y + 80; draw(c, "fx", "minibat" + (Math.floor(f.t * 12 + w) % 2), G.cam.x + (d > 0 ? -40 : G.view.w + 40) + d * f.t * s * 1.6, G.cam.y + y0 + Math.sin(f.t * 5 + w) * 18, { flip: d < 0, s: 1.4 }); }); }
    ultStrikes(10, .2, (x, y) => { boom("red", x, y - 16, 1.3); for (let i = 0; i < 7; i++) G.bits.push({ x, y: y - 16, vx: (h.x - x) * 2 + rnd(-30, 30), vy: (h.y - y) * 2 + rnd(-40, 10), g: 0, t: 0, life: .5, size: 3, color: pick(["#ff4050", "#c01830", "#ff90a0"]), glow: true }); });
  },
  sandman(h) {
    dusk("#604010", 2.6, .28);
    quicksand(h.x, floorY(h.x, h.y - 8), 420, 1, 5);
    for (const f of ultSees()) slowFoe(f, 5, .4);
    ultStrikes(6, .36, (x, y) => { dropPic("fx", "fist", x, y - 26, 3, Math.PI / 2, .22); later(.2, () => { sfx("slam"); shake(10); boom("sand", x, y - 14, 2.4); fx("sandwind", x, y, { dur: .4, s: 1.3 }); }); }, { stun: .4 });
  },
  franken(h) {
    h.buff.charge = Math.max(h.buff.charge || 0, 10); h.volt = 10;
    dusk("#081838", 2.4, .5);
    zapLine(h.x, G.cam.y - 6, h.x, h.y - 40, 7);
    ultStrikes(12, .16, (x, y) => { zapLine(x + rnd(-20, 20), G.cam.y - 6, x, y - 4, 6); sfx("zap"); shake(5); boom("ice", x, y - 12, 1.4); }, { stun: .4 });
  },
  zombie(h) {
    dusk("#183008", 2.6, .4); sfx("roar");
    for (let i = 0; i < 6; i++) later(.1 + i * .1, () => addPet("zombie", { life: 12, dmg: 1.1, x: h.x + (i - 2.5) * 26 }));
    for (let i = 0; i < 4; i++) later(i * .3, () => fx("ring-green", h.x, h.y - 8, { n: 0, dur: .7, s: 3.4, grow: true }));
    ultStrikes(8, .24, (x, y) => { boom("green", x, y - 14, 1.7); fx("poison", x, y - 20, { n: 3, dur: .6, s: 1.2 }); for (const f of ultSees()) dot(f, "plague", .5, 5); });
  },
  dokkaebi(h) {
    h.buff.giant = 7; h.inv = Math.max(h.inv, 1); sfx("roar"); shake(12);
    boom("dark", h.x, h.y - 24, 3);
    for (let i = 0; i < 9; i++) later(.3 + i * .72, () => { if (h.dead) return; sfx("slam"); shake(10); const y = floorY(h.x, h.y - 8); for (const d of [-1, 1]) { fx("dark-wave", h.x + d * 40, y, { n: 3, dur: .4, flip: d < 0, vx: d * 170, s: 1.6 }); fx("dust", h.x + d * 26, y, { dur: .4, s: 2 }); } ultDeal(1 / 9, { lift: 170, push: 60 }); });
  },
  gumiho(h) {
    dusk("#201048", 2.8, .45);
    paintFx(2.6, (c, f) => { const a = clamp(Math.min(f.t * 3, (f.dur - f.t) * 2), 0, 1); f.x = G.hero.x; f.y = G.hero.y - 60; glow(c, G.hero.x, G.hero.y - 64, 90, "190,210,255", a * .7); c.globalAlpha = a * .9; c.fillStyle = "#f0f4ff"; c.beginPath(); c.arc(G.hero.x, G.hero.y - 74, 24, 0, TAU); c.fill(); c.globalAlpha = 1; for (let i = 0; i < 9; i++) { const q = -Math.PI / 2 + (i - 4) * .36; draw(c, "fx", "ffire" + (Math.floor(f.t * 10 + i) % 2), G.hero.x + Math.cos(q) * 62, G.hero.y - 26 + Math.sin(q) * 62, { s: 1.8, a }); } });
    ultStrikes(9, .22, (x, y, i) => { const q = -Math.PI / 2 + (i - 4) * .36, x0 = h.x + Math.cos(q) * 62, y0 = h.y - 26 + Math.sin(q) * 62; sfx("fire"); paintFx(.18, (c, f) => { const k = f.t / f.dur; draw(c, "fx", "ffire0", lerp(x0, x, k), lerp(y0, y - 14, k), { s: 2.4 }); }, x, y); later(.17, () => { boom("soul", x, y - 14, 2); fx("spillar", x, y, { dur: .45, light: ["150,190,255", 80] }); shake(4); }); });
  },
  necro(h) {
    dusk("#06180e", 3, .5); sfx("roar");
    for (let i = 0; i < 6; i++) later(.1 + i * .1, () => addPet("bones", { life: 12, dmg: 1.1, x: h.x + (i - 2.5) * 26 }));
    const L = ultSees(), cx = L.length ? L.reduce((s, f) => s + f.x, 0) / L.length : h.x + h.face * 120, cy = h.y - 70;
    paintFx(2.5, (c, f) => { const a = clamp(Math.min(f.t * 3, (f.dur - f.t) * 3), 0, .92); glow(c, cx, cy, 110, "110,255,180", a * .6); draw(c, "extra", "skull0", cx, cy + Math.sin(f.t * 14) * 5, { s: 7, a }); }, cx, cy);
    ultStrikes(9, .24, (x, y) => { boom("soul", x, y - 16, 1.4); shake(3); for (let i = 0; i < 6; i++) G.bits.push({ x, y: y - 16, vx: (cx - x) * 2, vy: (cy - y) * 2 + rnd(-20, 20), g: 0, t: 0, life: .5, size: 3, color: pick(["#80f0b0", "#e8fff0"]), glow: true }); });
  },
  iron(h) {
    h.buff.iron = 8; sfx("roar"); shake(8);
    ultStrikes(10, .2, (x, y, i) => { dropPic("extra", "ore", x, y, 1.7 + (i % 3) * .4, i, .2); later(.19, () => { sfx("slam"); shake(7); boom("sand", x, y - 10, 1.6); bits(x, y - 8, 12, { color: ["#c8d4e8", "#8894ac"], v: 150, vy: -60 }); }); }, { lift: 110, stun: .3 });
  },
  echo(h) {
    dusk("#a8b8d8", 3, .35); sfx("soul");
    for (let i = 0; i < 9; i++) { const x = h.x + (i - 4) * 58, y = h.y; paintFx(3, (c, f) => draw(c, "fx", "smoke" + (Math.floor(f.t * 4 + i) % 3), x, y - 16 - (i % 2) * 22, { a: clamp(Math.min(f.t * 2, (f.dur - f.t) * 2), 0, .6), s: 1.6 }), x, y); }
    ultStrikes(11, .2, (x, y, i) => { sfx("swing2"); if (i % 3 === 0) say(x, y - 50, pick(["거기 누구 있어요?", "이리 와...", "나야, 나."]), "#dce8ff", { size: 9, life: 1.2 }); paintFx(.3, (c, f) => draw(c, "echo", "e-c2", x - 14, y, { a: .85 * (1 - f.t / f.dur), tint: "#28305a", flip: i % 2 > 0 }), x, y); for (let k = -1; k < 2; k++) fx("ice-cl", x + k * 8, y - k * 6, { dur: .22, s: 1.5, flip: i % 2 > 0 }); for (const f of ultSees()) lure(f, .8); });
  },
  exor(h) {
    dusk("#30200a", 2.8, .45); clearShots(); sfx("magic");
    const x0 = h.x, y0 = h.y - 30;
    paintFx(2.5, (c, f) => { const a = clamp(Math.min(f.t * 3, (f.dur - f.t) * 3), 0, 1); draw(c, "fx", "seal-gold", x0, y0, { s: 3.6, rot: f.t * .8, a: a * .8 }); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU - f.t * 1.5; draw(c, "extra", "paper", x0 + Math.cos(q) * 118, y0 + Math.sin(q) * 74, { s: 1.5, a, rot: q + Math.PI / 2 }); } }, x0, y0, ["255,220,120", 160]);
    for (const f of ultSees()) { stun(f, 2); paintFx(2.2, (c) => { if (!f.dead) draw(c, "extra", "paper", f.x, midY(f), { s: 1.7 }); }, f.x, f.y); }
    ultStrikes(9, .22, (x, y) => { clearShots(); zapLine(x + rnd(-14, 14), G.cam.y - 6, x, y - 4, 5); sfx("zap"); boom("gold", x, y - 14, 1.8); shake(4); });
  },
  clown(h) {
    const y = floorY(h.x, h.y - 8), x = clamp(h.x, G.room.x0 + 130, G.room.x1 - 130);
    sfx("combo"); shake(8); confetti(x, y - 90, 60, 260); boom("violet", x, y - 40, 3); boom("gold", x, y - 60, 2.4);
    zone({ tent: true, x, y, w: 1, h: 1, life: 12, every: .7, dmg: 0, light: ["255,220,170", 190], onTick: (z) => { if (z.t > .4) perform(); }, draw: (c, z) => { const k = Math.min(1, z.t * 4), up = z.life - z.t < .4 ? (z.life - z.t) / .4 : k < 1 ? k * 1.12 : 1; draw(c, "extra", "tent", x, y, { sx: 1.35 * (2 - up), sy: 1.35 * up }); if (Math.random() < .3) bits(x + rnd(-120, 120), y - 170, 1, { color: mirth, v: 20, vy: 20, g: 50, life: 2.4 }); }, end: () => { confetti(x, y - 60, 60, 240); boom("gold", x, y - 40, 3); sfx("boom"); } });
    ultStrikes(6, .15, (px, py) => boom(pick(["red", "gold", "ice", "violet", "green"]), px, py - 14, 1.4));
  },
};

// ---- 광대의 서커스 ---- 다른 캐릭터가 천막에서 나와 자기 스킬을 하나씩 보여 준다
const tentNow = () => G.zones.find((z) => z.tent && !z.off);
const inTent = () => { const z = tentNow(); return !!z && Math.abs(z.x - G.hero.x) < 230 && Math.abs(z.y - G.hero.y) < 170; };
const SHOW_HAND = ["whirl", "bigbomb", "arain", "vinehand", "dstorm", "zburst", "zraise", "xrain", "vlance", "nraise", "ispike", "tseal", "brocket", "elure"]; // 광대가 움직이지 않아도 되는 수동 스킬
const showList = () => Object.keys(SKILLS).filter((id) => SKILLS[id].who !== "clown" && (SHOW_HAND.includes(id) || (SKILLS[id].kind === "auto" && !SKILLS[id].always && AUTO[id])));
function perform(extra) {
  const h = G.hero, z = tentNow();
  if (!z || h.dead || G.perf) return;
  const x0 = h.x, y0 = h.y, keep = { vx: h.vx, vy: h.vy, face: h.face, move: h.move, pose: h.pose, atkS: h.atkS, inv: h.inv };
  const f = nearFoe(z.x, z.y - 20, 300), all = showList();
  let px = z.x + rnd(-90, 90);
  if (wallAt(px, z.y - 10)) px = z.x;
  G.perf = true;
  h.x = px; h.y = z.y; h.face = f ? Math.sign(f.x - px) || 1 : Math.random() < .5 ? 1 : -1;
  // 쓸 곳이 없는 스킬이면 다른 것을 고른다
  for (let i = 0; i < 6; i++) {
    const id = pick(all), s = SKILLS[id], who = s.who || pick(CHAR_IDS.filter((k) => k !== "clown")), face = h.face, p = skillPower(3) * 1.15;
    if (withCast(id, () => (s.kind === "hand" ? HAND : AUTO)[id](p, skillCount(s, 3), 3)) === false) continue;
    flairCast(id);
    paintFx(.75, (c, q) => { const k = q.t / q.dur, a = clamp(Math.min(q.t * 9, (q.dur - q.t) * 6), 0, 1); draw(c, who, "e-" + (k < .35 ? "cast0" : "cast1"), px, z.y - Math.abs(Math.sin(k * Math.PI)) * 7, { flip: face < 0, a }); }, px, z.y, ["255,240,200", 40]);
    confetti(px, z.y - 40, 6, 80);
    say(px, z.y - 58, s.name + "!", "#ffe890", { size: 9, life: .9 });
    break;
  }
  G.perf = false;
  Object.assign(h, keep, { x: x0, y: y0 });
  if (inTent()) healHero(h.max * .015, true);
}
