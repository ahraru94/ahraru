// 새 캐릭터 다섯(네크로맨서, 쇠먹보, 메아리, 퇴마사, 광대)의 스킬. skills.js의 AUTO와 HAND에 더한다
"use strict";

const isMe = (who) => !!G.hero && G.hero.id === who;
const shootX = (o) => shoot({ sheet: "extra", n: 0, ...o });
const mirth = ["#f05060", "#50a0f0", "#f8c840", "#60d080", "#d080f0"];
const confetti = (x, y, n = 18, v = 130) => bits(x, y, n, { color: mirth, v, vy: -50, g: 240, life: 1, size: 2 });

// ---- 날아가는 기본 공격 ---- heroShot이 부른다. go(o)는 겨눈 쪽으로 쏜다
const SHOTS2 = {
  soul(go, big, dmg, on) {
    for (const off of big && on ? [-.16, .16] : [0]) go({ pic: "soulball", n: 2, v: big ? 310 : 350, r: big ? 13 : 9, s: big ? 1.5 : 1, life: .9, home: 3, off, pierce: big ? 2 : 0, dmg: dmg * (big && on ? .65 : 1), trail: "#80f0b0", end: (q) => boom("soul", q.x, q.y, big ? .8 : .5) });
  },
  paper(go, big, dmg, on) {
    for (const off of big ? [-.2, 0, .2] : [0]) go({ sheet: "extra", pic: "paper", n: 0, v: 400, r: 9, life: .85, home: 5, spin: 14, off, dmg: dmg * (big ? .45 : 1), trail: on ? "#fff0a0" : "#ffb060", o: { push: 40 } });
  },
  gift(go, big, dmg, on) {
    const n = (big ? 2 : 1) + (on ? 1 : 0), half = dmg * (n > 1 ? 1.25 / n : 1);
    for (let i = 0; i < n; i++) go({ sheet: "extra", pic: "gift" + Math.floor(rnd(0, 4)), n: 0, v: 330, off: n > 1 ? (i - (n - 1) / 2) * .26 : 0, r: 10, life: .7, spin: 7, grav: 0, home: 3, dmg: half * .5, end: (s) => openGift(s.x, s.y, half, big) });
  },
};
// 랜덤 상자: 열리면 무엇이든 나온다
function openGift(x, y, d, big) {
  const k = Math.floor(rnd(0, 7)), r = big ? 46 : 36, at = (dmg, o) => hitCircle(x, y, r, dmg, { kind: "skill", push: 60, quiet: true, ...o });
  confetti(x, y, 10, 90);
  if (evo() && !G.hero.soul) ultGain(1);
  if (k === 0) { boom("fire", x, y, 1); sfx("fire"); at(d * .8); for (const f of foesNear(x, y, r)) burn(f, 1.2); }
  else if (k === 1) { boom("ice", x, y, 1); sfx("ice"); at(d * .7); for (const f of foesNear(x, y, r)) slowFoe(f, 2.5, .45); }
  else if (k === 2) { boom("green", x, y, 1); at(d * .5); for (const f of foesNear(x, y, r)) dot(f, "poison", .4, 4); }
  else if (k === 3) { sfx("coin"); boom("gold", x, y, 1); at(d * 1.1); if (Math.random() < .35) dropLoot(x, y, "shard", 2); }
  else if (k === 4) { chainZap(x, y, nearFoe(x, y, 120), d * .6, 3); }
  else if (k === 5) { sfx("swing"); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; shoot({ x, y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, pic: "star", n: 2, s: .6, r: 9, dmg: d * .35, life: .45, wall: false, quiet: true }); } }
  else { sfx("boom"); boom("violet", x, y, 1.5); say(x, y - 14, "꽝!", "#ffb0d0", { size: 9 }); hitCircle(x, y, r * 1.4, d * 1.3, { kind: "skill", push: 180, lift: 120, stun: .4 }); }
}

Object.assign(AUTO, {
  ncurse(p, n) {
    const t = [...new Set(targets(n, 260))];
    if (!t.length) return false;
    sfx("soul");
    for (const f of t) {
      f.curseT = G.t + 5; dot(f, "curse", SKILLS.ncurse.d * p, 5);
      zone({ x: f.x, y: f.y, w: 1, h: 1, life: 5, every: 9, dmg: 0, over: true, step: (z) => { if (f.dead) z.t = 99; }, draw: (c) => { if (!f.dead) draw(c, "extra", "skull0", f.x, f.y - f.h - 14 + Math.sin(G.t * 5) * 2, { s: .8, a: .9 }); } });
    }
  },
  imagnet(p) {
    const h = G.hero, t = foesNear(h.x, h.y - 16, 150).filter(inSight);
    if (!t.length) return false;
    sfx("chain"); fx("ring-violet", h.x, h.y - 6, { n: 0, dur: .35, s: 3 });
    for (const f of t) { hurtFoe(f, SKILLS.imagnet.d * p, { kind: "skill", push: 0, quiet: true }); zapLine(h.x, h.y - 20, f.x, midY(f), 1); if (!f.boss && !f.fixed && !f.d.heavy) { f.vx = Math.sign(h.x - f.x) * Math.min(330, Math.abs(h.x - f.x) * 3.2); if (!f.fly) f.vy = -90; f.hurtT = Math.max(f.hurtT || 0, .3); } }
    for (const l of G.loot) l.t = Math.max(l.t, 1.7);
  },
  efog(p) {
    const f = nearby(240);
    if (!f) return false;
    zone({ x: f.x, y: f.fly ? floorY(f.x, f.y) : f.y, w: 130, h: 70, life: 4.5, every: .5, dmg: SKILLS.efog.d * p, over: true, onHit: (q) => { slowFoe(q, .8, .5); if (Math.random() < .12) lure(q, 1); }, draw: (c, z) => { const a = clamp(Math.min(z.t * 2, (z.life - z.t) * 2), 0, .6); for (let i = 0; i < 3; i++) draw(c, "fx", "smoke" + (Math.floor(z.t * 4 + i) % 3), z.x + (i - 1) * 38, z.y - 18 - (i % 2) * 14, { a, flip: i % 2 > 0, s: 1.2 }); if (Math.floor(z.t * 2) % 3) { c.globalAlpha = a; c.fillStyle = "#ffe060"; c.fillRect(Math.round(z.x - 6), Math.round(z.y - 34), 3, 3); c.fillRect(Math.round(z.x + 4), Math.round(z.y - 34), 3, 3); c.globalAlpha = 1; } } });
  },
  tfly(p, n) {
    const h = G.hero, t = targets(n, 270);
    if (!t.length) return false;
    t.forEach((f, i) => later(i * .1, () => { sfx("swing"); const a = -Math.PI / 2 + (i - (n - 1) / 2) * .7; shootX({ x: h.x, y: h.y - 34, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, pic: "paper", r: 9, dmg: SKILLS.tfly.d * p, life: 2, home: 9, homeAfter: .2, wall: false, spin: 12, push: 20, trail: "#ffe078", onHit: (q) => stick(q), step: (s, dt) => { if (s.t > .2) { const v = Math.hypot(s.vx, s.vy), k = Math.min(400, v + 500 * dt) / (v || 1); s.vx *= k; s.vy *= k; } } }); }));
  },
  tburn(p, n) {
    const t = targets(n, 260);
    if (!t.length) return false;
    t.forEach((f, i) => later(i * .15, () => { const x = f.x + (i ? rnd(-30, 30) : 0), y = f.fly ? floorY(f.x, f.y) : f.y; zone({ x, y, w: 46, h: 60, life: 1, delay: .55, every: 9, dmg: 0, onTick: () => { firePillar(x, y, 1); hitBox([x - 24, y - 66, x + 24, y + 2], SKILLS.tburn.d * p, { kind: "skill", lift: 140, push: 0, cx: x }); for (const q of foesNear(x, y - 20, 36)) stick(q); if (hasCombo("thunderpaper")) skyBolt(x, y, 1.6); }, draw: (c, z) => { if (z.t < .6) draw(c, "extra", "paper", x, y - 8 - z.t * 12, { rot: z.t * 9, s: 1 + z.t * .5 }); } }); }));
  },
  bballoon(p, n) {
    const h = G.hero, t = targets(n, 280);
    if (!t.length) return false;
    t.forEach((f, i) => later(i * .16, () => { const k = Math.floor(rnd(0, 3)); shootX({ x: h.x + rnd(-12, 12), y: h.y - 34, vx: rnd(-50, 50), vy: -70, pic: "balloon" + k, noTurn: true, r: 12, dmg: 0, life: 3, home: 5, homeAfter: .35, wall: false, step: (s, dt) => { if (s.t > .35) { const v = Math.hypot(s.vx, s.vy), q = Math.min(210, v + 170 * dt) / (v || 1); s.vx *= q; s.vy *= q; } }, onHit: (q, s) => { s.t = 99; }, end: (s) => { confetti(s.x, s.y - 6, 12); explode(s.x, s.y - 4, 40, SKILLS.bballoon.d * p, ["red", "ice", "gold"][k]); } }); }));
  },
});

Object.assign(HAND, {
  nbone(p) {
    const h = G.hero;
    h.move = { t: .16, vx: 0, vy: h.ground ? undefined : 0, pose: "c0", steady: true, end: () => {
      poseFor("c2", .25); sfx("crack"); shake(4);
      for (const off of [-.13, 0, .13]) { const a = (h.face > 0 ? 0 : Math.PI) + off; shootX({ x: h.x + h.face * 16, y: h.y - 20, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, pic: "bonespear", r: 12, dmg: SKILLS.nbone.d * p * .5, pierce: 99, life: .62, push: 120, light: ["120,240,180", 44], trail: "#c8f4dc", o: { big: off === 0 }, step: (s) => { if (hasCombo("bonepath") && s.t > (s.nx || .08)) { s.nx = s.t + .22; poisonCloud(s.x, floorY(s.x, s.y), 1, 2.5); } } }); }
    } };
  },
  nraise(p, n) { const h = G.hero; poseFor("cast0", .4); sfx("roar"); fx("seal-green", h.x, h.y - 18, { n: 0, dur: .5, spin: 3, grow: true }); for (let i = 0; i < n; i++) later(i * .1, () => addPet("bones", { life: 9, dmg: SKILLS.nraise.d * p, x: h.x + (i - (n - 1) / 2) * 26 })); },
  itusk(p) {
    const h = G.hero, seen = new Set();
    sfx("roar"); sfx("dash");
    h.move = { t: .42, vx: h.face * 380, vy: 0, inv: true, steady: true, stopWall: true, pose: "dash", each: () => { addGhost(h, "200,215,240"); fx("dust", h.x, h.y, { dur: .2, s: .8 }); for (const f of G.foes) if (!seen.has(f) && hittable(f) && inBox(f, [h.x - 24, h.y - 40, h.x + 24, h.y + 2])) { seen.add(f); hurtFoe(f, SKILLS.itusk.d * p, { kind: "skill", push: 260, lift: 170, dir: h.face, big: true }); } hitCracks([h.x - 18, h.y - 32, h.x + 18, h.y]); }, end: () => { if (h.wall) { shake(8); sfx("slam"); hitCircle(h.x + h.face * 14, h.y - 14, 60, SKILLS.itusk.d * p * .5, { kind: "skill", stun: 1, push: 40 }); } } };
  },
  ispike(p, n) {
    const h = G.hero;
    poseFor("c3", .35); shake(7); sfx("slam"); fx("ring-violet", h.x, h.y - 4, { n: 0, dur: .3, s: 2 });
    hitCircle(h.x, h.y - 12, 62, SKILLS.ispike.d * p * 2, { kind: "skill", lift: 170, push: 80, big: true });
    for (let i = 0; i < n; i++) { const a = -Math.PI * (i + .5) / n; shootX({ x: h.x, y: h.y - 16, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, grav: 260, pic: "nail", s: 1.2, r: 9, dmg: SKILLS.ispike.d * p, life: .8, pierce: 2, push: 90, quiet: i % 3 > 0, onHit: (f) => { if (hasCombo("forge")) { burn(f, 1.8); boom("fire", f.x, midY(f), .7); } } }); }
  },
  elure(p) {
    const h = G.hero, x = clamp(h.x + h.face * 90, G.room.x0 + 30, G.room.x1 - 30), y = floorY(x, h.y - 30);
    poseFor("cast1", .35); sfx("soul");
    say(x, y - 42, pick(["여기야, 여기!", "살려 주세요...", "거기 누구 없어요?"]), "#c8d8ff", { life: 1.6, size: 9 });
    zone({ x, y, w: 1, h: 1, life: 2.4, every: .3, dmg: 0, light: ["190,210,255", 60], onTick: (z) => { fx("ring-soul", x, y - 14, { n: 0, dur: .5, s: 1 + z.t * .6 }); for (const f of foesNear(x, y - 16, 170)) { lure(f, .6); hurtFoe(f, SKILLS.elure.d * p * .12, { kind: "skill", push: 0, quiet: true }); if (!f.boss && !f.fixed) f.x = toward(f.x, x, 26); } }, draw: (c) => draw(c, "echo", (evo() ? "e-" : "") + "cast" + (Math.floor(G.t * 4) % 2), x, y, { a: .5 + Math.sin(G.t * 16) * .15, tint: "#a8c8ff" }), end: () => { boom("soul", x, y - 16, 2.4); sfx("boom"); shake(5); hitCircle(x, y - 16, 80, SKILLS.elure.d * p, { kind: "skill", push: 160, lift: 120, big: true }); } });
  },
  epounce(p) {
    const h = G.hero, f = nearFoe(h.x + h.face * 90, h.y - 16, 150), d = f ? Math.sign(f.x - h.x) || h.face : h.face, far = f ? clamp(Math.abs(f.x - h.x) / .3, 120, 520) : 420;
    h.face = d; sfx("jump"); sfx("swing2");
    h.move = { t: .3, vx: d * far, vy: f ? clamp((f.y - h.y) / .3, -320, 260) - 60 : -90, inv: true, steady: true, pose: "jump", each: () => addGhost(h, "230,240,255"), end: () => {
      poseFor("c2", .24); shake(5); sfx("crit");
      for (let i = 0; i < 3; i++) later(i * .06, () => { fx("ice-cl", h.x + d * 6, h.y - i * 6, { dur: .2, flip: d < 0, s: 1.5, rot: (i - 1) * .4 * d }); hitBox(faceBox(h, [-16, -54, 70, 5]), SKILLS.epounce.d * p / 3, { kind: "skill", push: i === 2 ? 180 : 10, big: i === 2, quiet: i < 2 }); });
      if (hasCombo("mountainnight")) for (let i = 0; i < 3; i++) later(.15 + i * .12, () => { const q = nearby(220) || h, x = q.x + rnd(-20, 20), y = q.fly ? q.y + 8 : q.y; G.fx.push({ t: 0, dur: .25, x, y, draw: (c, k) => draw(c, "echo", "e-c2", x, y, { a: .7 * (1 - k.t / k.dur), tint: "#38406a", flip: i % 2 > 0 }) }); fx("ice-cl", x, y, { dur: .18, s: 1.2 }); hitCircle(x, y - 16, 40, 1.6 * p, { kind: "skill", push: 30 }); });
    } };
  },
  tseal(p, n) {
    const h = G.hero;
    poseFor("b2", .3); sfx("swing2");
    for (let i = 0; i < n; i++) { const a = (h.face > 0 ? 0 : Math.PI) + (i - (n - 1) / 2) * .15; shootX({ x: h.x + h.face * 12, y: h.y - 20, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, pic: "paper", s: 1.2, r: 12, dmg: SKILLS.tseal.d * p * .3, life: .7, wall: false, home: 2.5, trail: "#ffe078", push: 0, onHit: (f) => { stun(f, 1.1); later(.7, () => { if (f.dead) return; fx("seal-gold", f.x, midY(f), { n: 0, dur: .3, spin: 6 }); explode(f.x, midY(f), 42, SKILLS.tseal.d * p * .7, "gold", { push: 60 }); }); } }); }
  },
  tward(p) {
    const h = G.hero, x = h.x, y = h.ground ? h.y : floorY(h.x, h.y), R = 92;
    poseFor("cast0", .4); sfx("magic");
    zone({ x, y, w: R * 2, h: 90, life: 5, every: .4, dmg: SKILLS.tward.d * p, kind: "skill", o: { quiet: true }, light: ["255,220,120", 120], onHit: (f) => { slowFoe(f, .5, .5); if (!f.boss && !f.fixed) f.vx = Math.sign(f.x - x) * 60; }, step: () => { for (const s of G.shots) if (!s.mine && Math.hypot(s.x - x, s.y - y + 30) < R) { s.off = true; s.t = 99; fx("gold-hit", s.x, s.y, { dur: .15 }); } if (Math.abs(h.x - x) < R && Math.abs(h.y - y) < 80) h.buff.ward = .1; }, draw: (c, z) => { const a = clamp(Math.min(z.t * 4, (z.life - z.t) * 3), 0, 1); draw(c, "fx", "ring-gold", x, y - 3, { sx: R / 41, sy: 1.2, a }); for (let i = 0; i < 8; i++) { const q = G.t * 1.2 + i / 8 * TAU; draw(c, "extra", "paper", x + Math.cos(q) * R, y - 34 + Math.sin(q) * 26, { a: a * (Math.sin(q) > 0 ? 1 : .6) }); } } });
  },
  brocket(p) {
    const h = G.hero, many = hasCombo("fireworks") ? 4 : 1, d = h.face;
    poseFor("cast1", .35); sfx("fire");
    for (let i = 0; i < many; i++) later(i * .14, () => { const k = i ? .45 : 1, a = (d > 0 ? 0 : Math.PI) - d * (i ? rnd(-.1, .6) : .08); shootX({ x: h.x + d * 14, y: h.y - 24, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, pic: "rocket", s: i ? .9 : 1.4, r: 13, dmg: 0, life: 1, home: 3, trail: "#ffe060", light: ["255,210,110", 60], pierce: 0, onHit: (f, s) => { s.t = 99; }, end: (s) => { const col = pick(["red", "gold", "ice", "violet"]); explode(s.x, s.y, i ? 58 : 88, SKILLS.brocket.d * p * k, col, { big: !i, stun: .5 }); for (let q = 0; q < 6; q++) later(q * .05, () => boom(pick(["red", "gold", "ice", "violet", "green"]), s.x + rnd(-60, 60) * k, s.y + rnd(-50, 40) * k, .9)); confetti(s.x, s.y, 40, 220); } }); });
  },
  bwarp(p) {
    const h = G.hero, z = G.zones.find((q) => q.warp);
    const pop = (x, y) => { sfx("spring"); boom("violet", x, y - 12, 1.2); confetti(x, y - 14, 20); hitCircle(x, y - 14, 50, SKILLS.bwarp.d * p, { kind: "skill", push: 140, lift: 120 }); };
    const place = (x, y) => zone({ warp: true, x, y, w: 1, h: 1, life: 90, every: 9, dmg: 0, step: (q, dt) => { q.pop = Math.max(0, (q.pop || 0) - dt); if (Math.abs(q.x - h.x) > 900 || Math.abs(q.y - h.y) > 620) q.t = 99; }, draw: (c, q) => { draw(c, "extra", q.pop > 0 ? "warp1" : "warp0", q.x, q.y); glow(c, q.x, q.y - 14, 22, "255,130,190", .3 + Math.sin(G.t * 5) * .1); } });
    if (z && Math.hypot(z.x - h.x, z.y - h.y) > 34 && !G.locked === !z.locked) { // 상자로 뿅! 있던 자리에는 새 상자가 놓인다
      const x0 = h.x, y0 = h.ground ? h.y : floorY(h.x, h.y - 6), x = z.x, y = z.y;
      z.t = 99; z.off = true; G.zones = G.zones.filter((q) => q !== z);
      pop(h.x, h.y); h.x = x; h.y = y - .5; h.vx = 0; h.vy = -120; h.inv = Math.max(h.inv, .5); pop(x, y); poseFor("cast0", .3);
      const q = place(x0, y0); q.pop = .5; q.locked = !!G.locked; return;
    }
    if (z) z.t = 99;
    const y = h.ground ? h.y : floorY(h.x, h.y - 6), q = place(h.x, y);
    q.locked = !!G.locked; sfx("chest"); if (!G.run.toldBox) { G.run.toldBox = true; toast("상자를 놓았어요. 다시 누르면 상자로 뿅!", "bwarp"); }
  },
});

// ---- 이어지는 힘 ----
// 홀리기: 목소리에 홀린 적은 멍해지고 더 아파한다
function lure(f, t) { if (f.kind === "dummy") return; f.lureT = Math.max(f.lureT || 0, G.t + t); stun(f, t); }
// 부적 붙이기: 세 장이 모이면 터진다
function stick(f) {
  if (!isMe("exor") || f.kind === "dummy" || f.dead) return;
  f.papers = (f.papers || 0) + 1;
  if (f.papers < 3) return;
  f.papers = 0;
  if (evo()) { ultGain(1); skyBolt(f.x, f.y, .9); for (const q of foesNear(f.x, midY(f), 70)) if (q !== f) q.papers = Math.min(2, (q.papers || 0) + 1); }
  fx("seal-gold", f.x, midY(f), { n: 0, dur: .3, spin: 5 }); boom("gold", f.x, midY(f), 1.2); sfx("boom");
  hitCircle(f.x, midY(f), 40, 1.7, { kind: "skill", push: 60, quiet: true });
}
// 메아리: 때린 자리가 한 박자 뒤에 또 울린다
function echoWave(h, a) {
  const lv = lvOf("eecho"), x = h.x + h.face * 34, y = h.y - 18, d = h.face;
  if (lv) later(.3, () => { fx("ring-soul", x, y, { n: 0, dur: .3, s: .9, vx: d * 80 }); hitCircle(x + d * 10, y, 38, a.s.dmg * SKILLS.eecho.d * skillPower(lv), { kind: "skill", push: 20, quiet: true }); });
  if (evo() && a.i === 2) { sfx("roar"); shoot({ x: h.x + d * 16, y, vx: d * 320, pic: "soul-blade", n: 0, s: 1.4, r: 22, dmg: 1, pierce: 99, life: .7, wall: false, light: ["190,220,255", 60], onHit: (f) => lure(f, 1.1) }); }
}
// 쇠를 먹는다
function ironBite() { if (isMe("iron") && G.run) healHero(G.hero.max * .015, true); }
// 받는 피해를 줄이는 것들
function guardK() {
  const h = G.hero, n = lvOf("iskin");
  let k = 1;
  if (n) k *= .92 - .03 * (n - 1);
  if (isMe("iron") && evo()) k *= 1 - .025 * Math.min(10, ultN());
  if (h.buff.ward > 0) k *= .6;
  if (h.buff.iron > 0) k *= .5;
  return k;
}
function powerK(f) { let k = 1; if (f.curseT > G.t) k *= 1.2; if (f.lureT > G.t) k *= evo() ? 1.4 : 1.15; return k; }

function tickNew(h, dt) {
  const mid = h.y - 18;
  if (isMe("necro") && evo() && G.pets.filter((q) => q.stay && q.kind === "bones").length < 2) addPet("bones", { stay: true, dmg: .9 });
  if (lvOf("iskin") && h.calm > 4 && !(h.cds.skin > 0) && h.shield <= 0) { h.cds.skin = 8; h.shield = h.max * (.1 + .02 * lvOf("iskin")); h.shieldT = 8; hudDirty(); }
  if (lvOf("bjuggle")) { const n = balls(), d = SKILLS.bjuggle.d * skillPower(lvOf("bjuggle")); for (let i = 0; i < n; i++) { const [x, y] = ballAt(i, n); for (const f of G.foes) if (hittable(f) && !(f.jugT > G.t) && touch(f, x, y, 10)) { f.jugT = G.t + .4; hurtFoe(f, d, { kind: "skill", push: 50, dir: Math.sign(f.x - h.x) || 1, quiet: true }); } } }
  if (isMe("iron") && evo()) tickOres(h);
  if (h.volt > 0) { h.volt -= dt; if (!(h.voltT > G.t)) { h.voltT = G.t + .6; const f = nearby(200); if (f) chainZap(h.x, mid, f, .7, 4); } } // 궁극기 뒤의 번개 충전
}
const balls = () => { const n = lvOf("bjuggle"); return n ? skillCount(SKILLS.bjuggle, n) : 0; };
const ballAt = (i, n) => { const h = G.hero, k = (G.t * .9 + i / n) % 1, side = k < .5 ? k * 4 - 1 : 3 - k * 4; return [h.x + side * 40, h.y - 24 - Math.sin((k % .5) * TAU) * 46]; };
function drawNew(c, h, mid) {
  for (let i = 0, n = balls(); i < n; i++) { const [x, y] = ballAt(i, n); draw(c, "extra", "ball" + i % 3, x, y, { rot: G.t * 6 }); }
  if (isMe("exor")) for (const f of G.foes) if (f.papers && !f.dead) for (let i = 0; i < f.papers; i++) draw(c, "extra", "paper", f.x - 5 + i * 10, midY(f) + i * 3, { rot: i ? .3 : -.2, s: .8 });
}
function onKillNew(f) {
  const h = G.hero;
  if (lvOf("nsoul")) { const n = skillCount(SKILLS.nsoul, lvOf("nsoul")); for (let i = 0; i < n; i++) shoot({ x: f.x, y: midY(f), vx: rnd(-140, 140), vy: -170, pic: "soulball", n: 2, r: 10, dmg: SKILLS.nsoul.d * skillPower(lvOf("nsoul")), life: 2.4, home: 8, homeAfter: .3, wall: false, trail: "#80f0b0", light: ["120,240,180", 36], onHit: () => healHero(h.max * .01, true) }); }
  if (isMe("necro") && G.pets.length < 8 && Math.random() < (evo() ? .5 : .25)) addPet("bones", { life: 9, dmg: .8, x: f.x });
  ironBite();
}
