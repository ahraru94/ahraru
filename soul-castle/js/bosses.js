// 보스 네 명. 공격마다 먼저 신호를 보내고, 끝나면 꼭 때릴 틈을 준다
"use strict";

const floorOf = (f) => floorY(f.x, f.room.y1 - 90);
// 둥근 것이 주인공에 닿았는지
function strike(f, x, y, r, k) {
  const h = G.hero, cx = clamp(x, h.x - h.hw, h.x + h.hw), cy = clamp(y, h.y - h.h, h.y);
  return !h.dead && (cx - x) ** 2 + (cy - y) ** 2 < r * r ? hurtHero(f.dmg * (k || 1), x, { foe: f }) : "none";
}
// 바닥을 따라 가는 물결: 뛰어넘는다
function groundWave(f, x, dir, col, v, k, life) {
  const y = floorY(x, f.y - 30);
  shoot({ mine: false, x, y: y - 2, vx: dir * v, pic: col + "-wave", n: 3, fps: 11, r: 12, dmg: f.dmg * k, life: life || 1.1, noTurn: true, puff: false, light: ["255,230,180", 40], step: (s) => { if (Math.random() < .4) bits(s.x, s.y, 1, { rx: 8, color: ["#8c849c", "#c8c0d8"], v: 40, vy: -60, life: .3 }); } });
}
// ---- 곧 맞을 자리를 붉게 알리기 ---- k는 0에서 1로 차오르고, 1이 되면 공격이 나간다. 크기는 정말로 맞는 자리에 맞춘다
const RED = "#ff3a30", beatRed = (k) => (k > .7 && Math.floor(G.t * 14) % 2 ? 1 : .7);
function warnRect(c, x0, y0, x1, y1, k) {
  const x = Math.round(Math.min(x0, x1)), y = Math.round(Math.min(y0, y1)), w = Math.round(Math.abs(x1 - x0)), h = Math.round(Math.abs(y1 - y0));
  c.fillStyle = RED;
  c.globalAlpha = (.14 + .2 * k) * beatRed(k);
  c.fillRect(x, y, w, h);
  c.globalAlpha = .9 * beatRed(k);
  for (const [a, b, m, n] of [[x, y, w, 1], [x, y + h - 2, w, 2], [x, y, 1, h], [x + w - 1, y, 1, h]]) c.fillRect(a, b, m, n);
  c.globalAlpha = 1;
}
const warnStrip = (c, x, y, w, k, h = 26) => warnRect(c, x - w / 2, y - h, x + w / 2, y, k);
// 보는 쪽 앞의 네모. 휘두르는 칼의 box와 같은 모양으로 적는다
const warnFace = (c, f, b, k, dir = f.face) => warnRect(c, f.x + b[0] * dir, f.y + b[1], f.x + b[2] * dir, f.y + b[3], k);
// 곧게 날아오는 것이 지나갈 길. w는 굵기
function warnLine(c, x0, y0, x1, y1, w = 14, k = 1) {
  c.save();
  c.translate(Math.round(x0), Math.round(y0));
  c.rotate(Math.atan2(y1 - y0, x1 - x0));
  const d = Math.hypot(x1 - x0, y1 - y0);
  c.fillStyle = RED;
  c.globalAlpha = (.14 + .2 * k) * beatRed(k);
  c.fillRect(0, -w / 2, d, w);
  c.globalAlpha = .85 * beatRed(k);
  c.fillRect(0, -w / 2, d, 1); c.fillRect(0, w / 2 - 1, d, 1);
  c.restore();
}
function warnRound(c, x, y, r, k) {
  c.fillStyle = c.strokeStyle = RED;
  c.lineWidth = 2;
  c.beginPath(); c.arc(Math.round(x), Math.round(y), r, 0, TAU);
  c.globalAlpha = (.14 + .2 * k) * beatRed(k); c.fill();
  c.globalAlpha = .9 * beatRed(k); c.stroke();
  c.globalAlpha = 1;
}
const chevron = (c, x, y, n, up) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) c.fillRect(Math.round(x + s * i) - 1, Math.round(y + (up ? i : -i)), 2, 3); };
// 위에서 떨어지는 공격: 화면 위에서 바닥까지 붉은 기둥이 서고 화살표가 흘러내린다. 그 아래에 있으면 주인공 머리 위에도 화살표가 뜬다
function warnDrop(c, x, y, w, k) {
  const top = Math.round(Math.max(G.cam.y, G.room.y0)), h = G.hero, n = clamp(Math.round(w * .28), 4, 12);
  c.fillStyle = RED;
  c.globalAlpha = (.12 + .18 * k) * beatRed(k);
  c.fillRect(Math.round(x - w / 2), top, Math.round(w), Math.max(0, Math.round(y - top)));
  c.globalAlpha = .65 * beatRed(k);
  for (const s of [-w / 2, w / 2 - 1]) c.fillRect(Math.round(x + s), top, 1, Math.max(0, Math.round(y - top)));
  c.globalAlpha = .85;
  for (let q = top + 14 + (G.t * 110) % 40; q < y - 12; q += 40) chevron(c, x, q, n);
  // 떨어질 자리는 가운데부터 차오른다
  c.globalAlpha = .55; c.fillRect(Math.round(x - w / 2), Math.round(y - 5), Math.round(w), 5);
  c.globalAlpha = 1; c.fillStyle = "#ffd0c0"; c.fillRect(Math.round(x - w / 2 * k), Math.round(y - 4), Math.round(w * k), 3);
  if (Math.abs(h.x - x) < w / 2 + h.hw && h.y > top && h.y < y + 6) G.dropT = G.t;
}
// 땅에서 솟는 공격: 화살표가 위로 흐른다
function warnRise(c, x, y, w, h, k) {
  warnRect(c, x - w / 2, y - h, x + w / 2, y, k);
  c.fillStyle = RED; c.globalAlpha = .9;
  for (let q = 8 + (G.t * 70) % 22; q < h; q += 22) chevron(c, x, y - q, clamp(Math.round(w * .2), 4, 9), true);
  c.globalAlpha = 1;
}
// 공격 뒤에 바닥을 따라 번질 물결
const warnWaves = (c, x, y, d, k) => { for (const s of [-1, 1]) warnRect(c, x + s * 14, y - 12, x + s * d, y, k * .5); };
// 보스가 준비하는 t초 동안 그린다. 보스가 느려지거나 굳으면 표시도 함께 늦춘다
function mark(f, t, fn) {
  zone({ mine: false, x: f.x, y: f.y, w: 1, h: 1, delay: 9, life: t, dmg: 0, over: true, step: (z, dt) => { if (f.dead || f.hide) z.t = 99; else if (f.stun > 0) z.t -= dt; else if (f.slowT > 0) z.t -= dt * (1 - f.slowK); }, draw: (c, z) => fn(c, clamp(z.t / t, 0, 1)) });
}
// 주인공을 따라가며 겨누는 길 (여러 갈래면 offs)
const markAim = (f, t, from, w, len, offs = [0]) => mark(f, t, (c, k) => { const [x, y] = from(), a = Math.atan2(G.hero.y - 14 - y, G.hero.x - x); for (const o of offs) warnLine(c, x, y, x + Math.cos(a + o) * len, y + Math.sin(a + o) * len, w, k); });
const pickMove = (f, list) => { const ok = list.filter((m) => m !== f.lastMove); f.moveN = (f.moveN || 0) + 1; return (f.lastMove = pick(ok.length ? ok : list)); };
function* glide(f, x, y, t) { const x0 = f.x, y0 = f.y; for (let k = 0; k < t;) { k += yield; const e = clamp(k / t, 0, 1), s = e * e * (3 - 2 * e); f.x = lerp(x0, x, s); f.y = lerp(y0, y, s); } }
function* rage(f, pose) { f.pose = pose; f.vx = 0; f.asleepSafe = true; sfx("roar"); shake(9); G.shots = G.shots.filter((s) => s.mine); for (let i = 0; i < 3; i++) later(i * .15, () => fx("ring-red", f.x, midY(f), { n: 0, dur: .5, s: 1.4 + i })); say(f.x, f.y - f.h - 10, "분노!", "#ff8a70", { size: 12, life: 1.2 }); yield 1; f.asleepSafe = false; }

// ---- 간수장 ---- 쇠공을 휘두른다
function* wardenBrain(f) {
  yield .3;
  while (true) {
    if (f.hp < f.max * .5 && !f.rage) { f.rage = true; yield* rage(f, "roar"); yield* wardenCages(f, 5, true); }
    const quick = f.rage ? .78 : 1;
    for (let t = 0; t < .8 && Math.abs(dxTo(f)) > 90;) { lookAt(f); f.pose = null; f.vx = f.face * (f.rage ? 74 : 54); t += yield; }
    f.vx = 0;
    lookAt(f);
    const far = Math.abs(dxTo(f)) > 170, high = G.hero.y < f.y - 40;
    const move = pickMove(f, far ? ["hook", "slam", "cages"] : high ? ["slam", "cages", "hook"] : f.rage ? ["sweep", "slam", "spin", "hook"] : ["sweep", "slam", "sweep", "hook"]);
    if (move === "sweep") {
      for (let i = 0; i < (f.rage ? 2 : 1); i++) {
        lookAt(f);
        const T0 = (i ? .46 : .62) * quick;
        mark(f, T0, (c, k) => warnFace(c, f, [4, -42, 202, 3], k));
        yield* wind(f, "w0", T0);
        sfx("swing2"); sfx("chain");
        f.pose = "k0";
        const T = .72 * quick;
        for (let t = 0; t < T;) { t += yield; const k = Math.sin(Math.min(1, t / T) * Math.PI); f.ball = { x: f.x + f.face * (20 + 165 * k), y: f.y - 14 - 8 * (1 - k) }; strike(f, f.ball.x, f.ball.y, 17); if (t > T * .55) f.pose = "k1"; }
        f.ball = null;
      }
      f.pose = "k1";
      yield .36 * quick;
    } else if (move === "slam") {
      for (let i = 0; i < (f.rage ? 3 : 1); i++) {
        lookAt(f);
        const x = f.x + f.face * clamp(Math.abs(dxTo(f)), 40, 230);
        const y = floorY(x, f.y - 20);
        mark(f, .62 * quick + .15, (c, k) => { warnWaves(c, x, y, 176, k); warnDrop(c, x, y, 62, k); });
        f.pose = "w1"; f.tell = f.tellMax = .62 * quick; sfx("warn");
        yield .26 * quick;
        f.pose = "w2";
        yield .36 * quick;
        f.pose = "k2"; f.tell = 0;
        for (let t = 0; t < .15;) { t += yield; const k = Math.min(1, t / .15); f.ball = { x: lerp(f.x, x, k), y: lerp(f.y - 92, y - 16, k * k) }; }
        sfx("slam"); shake(7);
        strike(f, x, y - 14, 30, 1.2);
        fx("dust", x, y, { dur: .35, s: 1.8 });
        bits(x, y, 18, { rx: 20, color: ["#8c849c", "#5c5470"], v: 130, vy: -90 });
        for (const d of [-1, 1]) groundWave(f, x + d * 18, d, "steel", 175, .7, .9);
        f.pose = "k3";
        yield i < (f.rage ? 2 : 0) ? .34 * quick : .58 * quick;
        f.ball = null;
      }
    } else if (move === "hook") {
      f.pose = "w0"; f.tell = f.tellMax = .6 * quick; sfx("warn");
      let a = 0;
      f.aim = true;
      for (let t = 0; t < .6 * quick;) { t += yield; if (t < .4 * quick) { lookAt(f); a = clamp(Math.atan2(G.hero.y - 14 - (f.y - 34), Math.abs(dxTo(f))), -.7, .25); } f.aimA = a; }
      f.aim = false; f.tell = 0;
      f.pose = "k0"; sfx("chain"); sfx("swing2");
      const x0 = f.x + f.face * 30, y0 = f.y - 34, dir = f.face;
      const s = shoot({ mine: false, x: x0, y: y0, vx: Math.cos(a) * 560 * dir, vy: Math.sin(a) * 560, r: 9, dmg: f.dmg * .55, life: .46, puff: false, onHero: () => { const h = G.hero; h.pullTo = { x: f.x + dir * 46, t: .24 }; }, draw: (c, q) => { chainLine(c, f.x + dir * 24, f.y - 32, q.x, q.y); draw(c, "fx", "hook", q.x, q.y, { rot: Math.atan2(q.vy, q.vx) }); } });
      yield .5;
      if (s.off && s.t < s.life && Math.abs(dxTo(f)) < 80) { mark(f, .5 * quick, (c, k) => warnFace(c, f, [16, -52, 88, 4], k)); yield* wind(f, "w1", .5 * quick); const bx = f.x + f.face * 52; f.pose = "k2"; f.ball = { x: bx, y: f.y - 16 }; sfx("slam"); shake(6); strike(f, bx, f.y - 16, 34, 1.1); fx("dust", bx, f.y, { dur: .3, s: 1.5 }); yield .5; f.ball = null; } else { f.pose = "k1"; yield .46 * quick; }
    } else if (move === "cages") yield* wardenCages(f, f.rage ? 7 : 4, false);
    else if (move === "spin") {
      // 둘레가 모두 붉어지면 멀리 물러나라는 뜻
      mark(f, .8, (c, k) => warnStrip(c, f.x, f.y, 236, k, 76));
      yield* wind(f, "w2", .8);
      sfx("roar");
      for (let t = 0; t < 2.6;) {
        t += yield;
        const r = 26 + 74 * Math.min(1, t * 2), a = t * 8.4;
        f.pose = Math.floor(t * 10) % 2 ? "k0" : "w0";
        if (Math.floor(t * 5) !== Math.floor((t - .02) * 5)) sfx("swing");
        f.ball = { x: f.x + Math.cos(a) * r, y: f.y - 24 + Math.sin(a) * r * .34 };
        strike(f, f.ball.x, f.ball.y, 18);
        f.vx = clamp(dxTo(f) * 1.2, -66, 66);
      }
      f.vx = 0; f.ball = null; f.pose = "hurt";
      say(f.x, f.y - f.h - 8, "어질어질", "#ffe070", { life: 1.2 });
      yield 1.1;
    }
    f.pose = null;
    yield (f.rage ? .15 : .28);
  }
}
function* wardenCages(f, n, foes) {
  f.pose = "roar"; f.tell = f.tellMax = .5; sfx("roar"); shake(5);
  yield .45;
  const x0 = G.hero.x;
  for (let i = 0; i < n; i++) {
    const x = clamp(i === 0 ? G.hero.x : x0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * rnd(62, 84), f.room.x0 + 60, f.room.x1 - 60), y0 = f.room.y0, y = floorY(x, y0 + 50), fall = .3;
    zone({ mine: false, x, y, w: 40, h: 58, delay: .78 + fall * .7, life: .78 + fall + .1, dmg: f.dmg * .9, over: true, draw: (c, z) => { if (z.t < .78 + fall) warnDrop(c, x, y, 44, z.t / (.78 + fall)); const k = clamp((z.t - .78) / fall, 0, 1), top = lerp(y0 - 60, y - 104, k * k); draw(c, "props", "cage", x, top + (z.t < .78 ? -40 + Math.sin(z.t * 40) * 2 : 0)); }, end: () => { sfx("slam"); shake(4); bits(x, y - 14, 16, { rx: 18, ry: 14, color: ["#8d93a8", "#555a72", "#c6cbd8"], v: 140, vy: -60 }); fx("dust", x, y, { dur: .3, s: 1.3 }); if (foes && i < 2) spawnFoe("skeleton", x, y, { angry: true, summon: true, room: f.room }); } });
    yield .12;
  }
  f.pose = null;
  yield .6;
}
function drawWarden(c, f) {
  const n = f.dead ? "dead" : f.pose || (Math.abs(f.vx) > 5 ? "m" + (Math.floor(f.t * 5) % 4) : "i" + (Math.floor(G.t * 4) % 4));
  const [hx, hy] = ART["warden@hand"][n] || [0, -20], x = f.x + hx * f.face, y = f.y + hy;
  bossDraw(c, f, n, f.x, f.y);
  if (f.aim) warnLine(c, f.x + f.face * 26, f.y - 34, f.x + f.face * (26 + Math.cos(f.aimA) * 262), f.y - 34 + Math.sin(f.aimA) * 262, 20, 1 - clamp(f.tell / f.tellMax, 0, 1));
  const up = n === "w2" || n === "w1", b = f.ball || (up ? { x: f.x - f.face * (n === "w1" ? 30 : 4), y: f.y - 104 } : { x: x - f.face * (n[0] === "k" ? -16 : 15), y: f.y - 15 });
  chainLine(c, x, y, b.x, b.y);
  draw(c, "fx", "bigiron", b.x, b.y, { rot: b.x * .03, s: .86 });
}
// 보스 그림 한 장 (맞으면 번쩍, 쓰러지면 깜박)
function bossDraw(c, f, n, x, y, o = {}) {
  o = { flip: f.face < 0, ...o };
  if (f.dead) { o.a = f.fade < .8 ? f.fade / .8 : undefined; if (Math.floor(f.fade * 14) % 2) o.tint = "#ffffff"; }
  draw(c, f.d.sheet, n, x, y, o);
  if (f.flash > 0 && !f.dead) draw(c, f.d.sheet, n, x, y, { ...o, tint: "#ffffff", a: .5 });
  if (f.slowT > 0 && !f.dead) draw(c, f.d.sheet, n, x, y, { ...o, tint: "#6ab4ff", a: .25 });
}

// ---- 덩굴 괴물 ---- 땅에서 돋은 목이 긴 괴물. f.bx는 뿌리 자리
function vineHead(f, x, y) { f.x = x; f.y = y + 26; }
function* vineTo(f, x, y, t) { yield* glide(f, x, y + 26, t); }
function* vineIdle(f, t) { const g = floorOf(f); for (let k = 0; k < t;) { k += yield; lookAt(f); f.x = lerp(f.x, f.bx + f.face * 26 + Math.sin(G.t * 1.3) * 12, .07); f.y = lerp(f.y, g - 60 + 26 + Math.sin(G.t * 2.1) * 7, .07); } }
function* vineBrain(f) {
  yield .3;
  while (true) {
    if (f.hp < f.max * .5 && !f.rage) { f.rage = true; yield* rage(f, "roar"); yield* vineBurrow(f); }
    const quick = f.rage ? .8 : 1, g = floorOf(f);
    f.pose = null;
    yield* vineIdle(f, .35 * quick);
    const far = Math.abs(G.hero.x - f.bx) > 260;
    const move = pickMove(f, far ? ["roots", "seeds", f.rage || Math.random() < .5 ? "burrow" : "roots"] : f.rage ? ["bite", "roots", "breath", "claws", "seeds", "burrow"] : ["bite", "roots", "breath", "seeds", "claws"]);
    if (move === "bite") {
      for (let i = 0; i < (f.rage ? 2 : 1); i++) {
        lookAt(f);
        f.pose = "w0"; f.tell = f.tellMax = .6 * quick; sfx("warn");
        yield* vineTo(f, f.bx - f.face * 26, g - 92, .3 * quick);
        const tx = clamp(G.hero.x, f.bx - 210, f.bx + 210), ty = Math.max(g - 130, G.hero.y - 16), dir = Math.sign(tx - f.x) || f.face;
        mark(f, .4 * quick, (c, k) => { warnLine(c, f.x, f.y - 26, tx, ty, 50, k); warnRound(c, tx + dir * 14, ty, 28, k); });
        yield .4 * quick;
        f.tell = 0; f.face = dir; f.pose = "k0"; sfx("swing2");
        const x0 = f.x, y0 = f.y - 26, T = clamp(Math.hypot(tx - x0, ty - y0) / 640, .12, .34);
        for (let t = 0; t < T;) { t += yield; const k = Math.min(1, t / T); vineHead(f, lerp(x0, tx + dir * 14, k), lerp(y0, ty, k)); strike(f, f.x, f.y - 26, 27, 1.1); }
        f.pose = "k1"; shake(5); sfx("slam"); fx("dust", f.x, g, { dur: .3, s: 1.5 });
        if (f.y - 26 < g - 40) yield* vineTo(f, f.x, g - 34, .16);
        yield i < (f.rage ? 1 : 0) ? .25 : .72 * quick;
      }
    } else if (move === "roots") {
      f.pose = "roar"; f.tell = f.tellMax = .5; sfx("roar");
      yield .42;
      const n = f.rage ? 7 : 4;
      for (let i = 0; i < n; i++) { vineRoot(f, clamp(G.hero.x + G.hero.vx * .32 * (i % 2), f.room.x0 + 44, f.room.x1 - 44), .56); if (f.rage && i % 2) for (const d of [-56, 56]) vineRoot(f, clamp(G.hero.x + d, f.room.x0 + 44, f.room.x1 - 44), .62); yield .36 * quick; }
      f.pose = null;
      yield* vineIdle(f, .5);
    } else if (move === "seeds") {
      f.pose = "w0"; f.tell = f.tellMax = .5; sfx("warn");
      yield* vineTo(f, f.bx - f.face * 10, g - 96, .5);
      f.tell = 0; f.pose = "k0";
      const n = f.rage ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const t = .95 + i * .04, dx = G.hero.x + (i - (n - 1) / 2) * 46 - f.x, tx = f.x + f.face * 24 + dx, ty = floorY(tx, G.hero.y - 20);
        mark(f, t, (c, k) => warnDrop(c, tx, ty, 24, k));
        shoot({ mine: false, x: f.x + f.face * 24, y: f.y - 30, vx: dx / t, vy: (G.hero.y - 8 - f.y + 30) / t - 230 * t, grav: 460, pic: "seed", sheet: "vine", n: 0, spin: 7, r: 7, life: 2.6, ground: true, dmg: f.dmg * .65, light: ["190,240,130", 30], end: (s) => { boom("green", s.x, s.y - 4, .6); if (f.rage) spore(s.x, floorY(s.x, s.y - 14), f.dmg * .45); } });
        if (i % 2) { sfx("bow"); yield .07; }
      }
      f.pose = "k1";
      yield* vineTo(f, f.bx + f.face * 24, g - 48, .4);
      yield .68 * quick;
    } else if (move === "breath") {
      lookAt(f);
      const dir = f.face;
      f.pose = "w0"; f.tell = f.tellMax = .8; sfx("warn");
      mark(f, .95, (c, k) => warnStrip(c, f.bx + dir * 118, g, 196, k, 54));
      yield* vineTo(f, f.bx + dir * 8, g - 56, .45);
      for (let i = 0; i < 6; i++) { bits(f.x + dir * 30, f.y - 26, 4, { rx: 22, ry: 18, color: ["#c0f078", "#8cc850"], v: 30, vx: -dir * 80, g: 0, life: .4, glow: true }); yield .065; }
      f.tell = 0; f.pose = "k0"; sfx("fire");
      const z = zone({ mine: false, x: f.bx + dir * 118, y: g, w: 196, h: 54, life: 1.5, delay: .12, dmg: f.dmg * .8, over: true, light: ["170,240,110", 120], draw: (c, q) => { const a = clamp(Math.min(q.t * 6, (q.life - q.t) * 4), 0, .85); for (let i = 0; i < 5; i++) { const k = ((q.t * 1.7 + i / 5) % 1); draw(c, "fx", "poison" + (Math.floor(q.t * 8 + i) % 3), f.x + dir * (26 + k * 170), g - 24 - Math.sin(i * 2 + q.t * 5) * 6 - (1 - k) * 10, { a: a * (1 - k * .5), s: .6 + k * .6, flip: i % 2 > 0 }); } } });
      yield 1.5;
      f.pose = "k1";
      yield .58 * quick;
    } else if (move === "claws") {
      f.pose = "roar"; f.tell = f.tellMax = .5; sfx("warn");
      const n = f.rage ? 4 : 2;
      for (let i = 0; i < n; i++) { vineClaw(f, clamp(G.hero.x + (i % 2 ? G.hero.face * 30 : 0), f.room.x0 + 50, f.room.x1 - 50), i % 2 ? -1 : 1, .7 * quick); yield .5 * quick; }
      f.pose = null;
      yield* vineIdle(f, .6);
    } else if (move === "burrow") yield* vineBurrow(f);
    yield .1;
  }
}
function* vineBurrow(f) {
  const g = floorOf(f);
  f.pose = "hurt"; sfx("door"); shake(5);
  yield* vineTo(f, f.bx, g - 40, .25);
  f.sink = true;
  yield* vineTo(f, f.bx, g + 50, .4);
  f.asleepSafe = true;
  let x = f.bx;
  for (let t = 0; t < 1.15;) { t += yield; x = toward(x, clamp(G.hero.x, f.room.x0 + 90, f.room.x1 - 90), 520 * .0167); f.bx = x; if (Math.random() < .5) bits(x, g, 2, { rx: 16, color: ["#5c5470", "#8c849c", "#8a5a48"], v: 60, vy: -80, life: .4 }); shake(1.2); }
  zone({ mine: false, x, y: g, w: 84, h: 90, delay: .6, life: .85, dmg: f.dmg, draw: (c, z) => { if (z.t < .6) warnRise(c, x, g, 88, 90, z.t / .6); }, over: true });
  sfx("warn");
  yield .58;
  sfx("slam"); shake(9); boom("green", x, g - 20, 2); bits(x, g, 26, { rx: 30, color: ["#5c5470", "#8c849c", "#8a5a48"], v: 190, vy: -130 });
  f.asleepSafe = false; f.x = x; f.pose = "roar";
  yield* vineTo(f, x, g - 96, .18);
  f.sink = false; f.pose = null;
  if (f.rage) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) later(i * .12, () => vineRoot(f, clamp(x + d * (74 + i * 46), f.room.x0 + 44, f.room.x1 - 44), .4));
  yield* vineIdle(f, .4);
}
function vineRoot(f, x, warn) {
  const y = floorY(x, G.hero.y - 24);
  zone({ mine: false, x, y, w: 20, h: 50, delay: warn, life: warn + .34, dmg: f.dmg * .85, over: true, draw: (c, z) => { if (z.t < warn) { warnRise(c, x, y, 24, 50, z.t / warn); if (Math.random() < .3) bits(x, y, 1, { rx: 9, color: "#8a5a48", v: 30, vy: -50, life: .3 }); } else if (!z.up) { z.up = true; sfx("crack"); rootAt(x, y); } } });
}
function vineClaw(f, x, side, warn) {
  const g = floorY(x, f.room.y1 - 90);
  zone({ mine: false, x, y: g, w: 54, h: 44, delay: warn, life: warn + .55, dmg: f.dmg, over: true, step: (z) => { if (z.t > warn && !z.down) { z.down = true; sfx("slam"); shake(6); fx("dust", x, g, { dur: .3, s: 1.5 }); } if (z.t > warn + .12) z.dmg = 0, z.w = 0; }, draw: (c, z) => { const k = z.t < warn ? Math.min(1, z.t / warn) : 1, d = z.t < warn ? 0 : Math.min(1, (z.t - warn) / .07), back = z.t > warn + .4 ? (z.t - warn - .4) / .15 : 0; if (z.t < warn) warnDrop(c, x, g, 58, k); const top = lerp(lerp(g + 30, g - 118, Math.min(1, k * 2.2)), g - 16, d) + back * 60, bx = x + side * 62; vineStem(c, bx, g + 4, x + side * 34, lerp(g - 130, g - 60, d) + back * 60, x, top, 5); draw(c, "vine", d > .5 ? "claw1" : "claw0", x, top, { flip: side < 0 }); } });
}
// 덩굴 한 줄기: 굽은 선을 따라 굵은 점을 찍는다
function vineStem(c, x0, y0, x1, y1, x2, y2, w) {
  const n = 26, p = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t; p.push([a * x0 + b * x1 + d * x2, a * y0 + b * y1 + d * y2]); }
  for (const [ww, col, dx, dy] of [[w + 2, "#0d1410", 0, 0], [w, "#2c5a3c", 0, 0], [w * .55, "#4c8a4c", -w * .18, -w * .18], [w * .2, "#8cc070", -w * .3, -w * .3]]) for (let i = 1; i <= n; i++) pline(c, p[i - 1][0] + dx, p[i - 1][1] + dy, p[i][0] + dx, p[i][1] + dy, Math.max(1, Math.round(ww)), col);
  for (let i = 4; i < n - 2; i += 5) draw(c, "vine", "knot", p[i][0], p[i][1], { flip: i % 2 > 0 });
}
function drawVine(c, f) {
  const g = floorY(f.bx, f.room.y1 - 90), hx = f.x, hy = f.y - 26, n = f.dead ? "hurt" : f.pose || "i" + (Math.floor(G.t * 5) % 4);
  c.save();
  if (f.sink || f.dead) { c.beginPath(); c.rect(f.bx - 400, f.room.y0, 800, g + 2 - f.room.y0); c.clip(); }
  if (!f.asleepSafe || !f.sink) {
    vineStem(c, f.bx, g + 6, f.bx - f.face * 34, (g + hy) / 2 - 10, hx - f.face * 14, hy + 6, 11);
    bossDraw(c, f, n, hx, hy);
  }
  c.restore();
  if (!f.sink) draw(c, "vine", "bulb", f.bx, g + 2, f.dead ? { a: f.fade } : undefined);
}

// ---- 미친 마법사 ---- 순간 이동하며 마법을 쏟는다
function* poof(f, x, y) {
  sfx("soul"); boom("violet", f.x, midY(f), 1.2); f.hide = true;
  yield .28;
  f.x = clamp(x, f.room.x0 + 56, f.room.x1 - 56); f.y = y; f.hide = false; lookAt(f); f.pose = null;
  boom("violet", f.x, midY(f), 1.2); sfx("magic");
  yield .22;
}
function* wizardBrain(f) {
  let n = 0;
  yield .3;
  while (true) {
    if (f.hp < f.max * .5 && !f.rage) { f.rage = true; yield* rage(f, "cast1"); yield* wizardClones(f); }
    const quick = f.rage ? .8 : 1, g = floorOf(f), h = G.hero, L = f.room.x0, R = f.room.x1, C = (L + R) / 2;
    const move = pickMove(f, f.rage ? ["pages", "beams", "laser", "ink", "clones", "orbs"] : ["pages", "beams", "laser", "ink", "orbs"]);
    const side = h.x < C ? 1 : -1;
    if (move === "pages") {
      yield* poof(f, h.x + side * rnd(130, 190), g - 34);
      f.pose = "w0"; f.tell = f.tellMax = .7 * quick; sfx("warn");
      const m = f.rage ? 12 : 8, list = [];
      markAim(f, .7 * quick + m * .13 * quick, () => [f.x, midY(f)], 26, 420);
      for (let i = 0; i < m; i++) list.push(shoot({ mine: false, x: f.x, y: midY(f), pic: "page", n: 0, s: 1.2, spin: 8, r: 7, life: 5, dmg: f.dmg * .6, wall: false, light: ["220,190,255", 24], step: (s) => { if (s.go) return; const a = G.t * 4 + i / m * TAU, r = 34 * Math.min(1, s.t * 3); s.x = f.x + Math.cos(a) * r; s.y = midY(f) + Math.sin(a) * r * .8; s.vx = s.vy = 0; if (f.dead || f.hide) s.t = 99; } }));
      yield .7 * quick;
      f.tell = 0;
      for (const s of list) { lookAt(f); f.pose = "k0"; if (s.off) continue; s.go = true; s.wall = true; s.t = Math.min(s.t, 3.4); Object.assign(s, aimHero(s.x, s.y, f.rage ? 320 : 270)); sfx("bow"); yield .13 * quick; }
      yield* wizardRest(f, .9 * quick);
    } else if (move === "beams") {
      yield* poof(f, h.x + side * rnd(150, 210), g - 60);
      f.pose = "w1"; f.tell = f.tellMax = .5; sfx("warn");
      yield .4;
      f.pose = "k1"; f.tell = 0;
      const m = f.rage ? 7 : 5;
      for (let i = 0; i < m; i++) { skyBeam(f, clamp(h.x + h.vx * .25 * (i % 2), L + 40, R - 40), .62); if (f.rage && i % 3 === 2) for (const d of [-78, 78]) skyBeam(f, clamp(h.x + d, L + 40, R - 40), .7); yield .42 * quick; }
      yield .3;
      yield* wizardRest(f, 1 * quick);
    } else if (move === "laser") {
      const x = side > 0 ? Math.min(R - 70, h.x + 260) : Math.max(L + 70, h.x - 260);
      yield* poof(f, x, g - 4);
      lookAt(f);
      const dir = f.face;
      for (let i = 0; i < (f.rage ? 2 : 1); i++) {
        const y = i ? g - 62 : g - 20, x0 = f.x + dir * 34;
        f.pose = "w0"; f.tell = f.tellMax = .8 * quick; sfx("warn");
        mark(f, .8 * quick, (c, k) => { warnRect(c, x0, y - 10, x0 + dir * 620, y + 10, k); glow(c, x0, y, 18, "255,110,200", .8); });
        yield .8 * quick;
        f.tell = 0; f.pose = "k0"; sfx("boom"); shake(5);
        const z = zone({ mine: false, x: x0 + dir * 310, y: y + 10, w: 620, h: 20, life: .42, dmg: f.dmg * 1.1, over: true, light: ["255,140,220", 150], draw: (c, q) => { const w = Math.round(20 * Math.min(1, (q.life - q.t) * 7)); for (const [ww, col] of [[w + 6, "#8a2a86"], [w, "#f07ad8"], [w * .4, "#ffffff"]]) { c.fillStyle = col; c.fillRect(Math.round(dir > 0 ? x0 : x0 - 620), Math.round(y - ww / 2), 620, Math.max(1, Math.round(ww))); } } });
        yield i || !f.rage ? .55 : .3;
      }
      yield* wizardRest(f, 1.1 * quick);
    } else if (move === "ink") {
      yield* poof(f, C + side * 60, g - 96);
      f.pose = "w1"; f.tell = f.tellMax = .6; sfx("warn");
      yield .5;
      f.pose = "k1"; f.tell = 0;
      const T = f.rage ? 3 : 2.3;
      for (let t = 0, i = 0; t < T; t += .1 * quick, i++) { const x = i % 5 === 0 ? h.x : G.cam.x + rnd(0, G.view.w), ix = clamp(x, L + 34, R - 34), iy = floorY(ix, f.room.y0 + 40), fall = (Math.sqrt(3600 + 840 * (iy - f.room.y0 - 34)) - 60) / 420; mark(f, .35 + fall, (c, k) => warnDrop(c, ix, iy, 18, k)); shoot({ mine: false, x: ix, y: f.room.y0 + 34, vy: 60, grav: 420, wait: .35, pic: "ink", n: 0, r: 7, life: 2, ground: true, dmg: f.dmg * .6, light: ["140,150,255", 26], end: (s) => { bits(s.x, s.y - 2, 8, { color: ["#4c5698", "#2c3064", "#8c98e0"], v: 80, vy: -60, life: .4 }); } }); if (i % 3 === 0) sfx("ice"); yield .1 * quick; }
      yield* poof(f, h.x + side * 90, g - 4);
      yield* wizardRest(f, 1.2 * quick);
    } else if (move === "orbs") {
      yield* poof(f, h.x + side * rnd(120, 170), g - 44);
      f.pose = "w1"; f.tell = f.tellMax = .6; sfx("warn");
      markAim(f, .6 * quick, () => [f.x, f.y - 84], 20, 300, [-.5, 0, .5]);
      yield .6 * quick;
      f.pose = "k1"; f.tell = 0; sfx("magic");
      for (let i = 0; i < (f.rage ? 5 : 3); i++) { const a = -Math.PI / 2 + (i - 1) * .8; shoot({ mine: false, x: f.x, y: f.y - 84, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, pic: "darkorb", n: 0, s: 1.4, r: 9, home: 1.9, homeAfter: .4, life: 4.4, wall: false, dmg: f.dmg * .7, light: ["190,130,255", 46], trail: "#b98be8", end: (s) => boom("violet", s.x, s.y, .7) }); yield .22; }
      yield* wizardRest(f, 1.2 * quick);
    } else yield* wizardClones(f);
    if (++n % 3 === 0) {
      // 자랑하며 웃는 동안이 때리기 가장 좋은 때
      yield* poof(f, h.x + side * 84, g - 2);
      f.pose = "laugh"; say(f.x, f.y - 96, "하하하!", "#e0c0ff", { life: 1.2, size: 10 });
      yield 1.3 * quick;
    }
  }
}
function* wizardRest(f, t) { f.pose = null; yield* glide(f, f.x, floorOf(f) - 4, .25); yield t * .68; }
function skyBeam(f, x, warn) {
  const top = f.room.y0 + 34, g = floorY(x, f.room.y1 - 90);
  zone({ mine: false, x, y: g, w: 24, h: g - top, delay: warn, life: warn + .3, dmg: f.dmg, over: true, light: ["230,170,255", 60], draw: (c, z) => {
    if (z.t < warn) { warnDrop(c, x, g, 28, z.t / warn); draw(c, "fx", "seal-violet", x, top + 10, { rot: z.t * 4, s: Math.min(.8, z.t * 3) }); return; }
    if (!z.on) { z.on = true; sfx("zap"); shake(3); boom("violet", x, g - 8, 1); }
    const w = 24 * Math.min(1, (z.life - z.t) * 8);
    for (const [ww, col] of [[w + 6, "#6a2a96"], [w, "#d08af8"], [w * .4, "#ffffff"]]) { c.fillStyle = col; c.fillRect(Math.round(x - ww / 2), top, Math.max(1, Math.round(ww)), g - top); }
  } });
}
function* wizardClones(f) {
  const h = G.hero, g = floorOf(f), spots = [h.x - 170, h.x + 170, h.x + (Math.random() < .5 ? -80 : 80)].map((x) => clamp(x, f.room.x0 + 70, f.room.x1 - 70)), me = Math.floor(rnd(0, 3));
  yield* poof(f, spots[me], g - (me === 2 ? 92 : 8));
  spots.forEach((x, i) => {
    if (i === me) return;
    const q = { kind: "wizard", d: CLONE, boss: false, summon: true, clone: true, free: true, room: f.room, x, y: g - (i === 2 ? 92 : 8), vx: 0, vy: 0, w: 14, h: 68, hw: 7, face: 1, hp: 1, max: 1, dmg: f.dmg * .6, spd: 0, t: rnd(0, 5), dots: {}, fly: true, home: { x, y: g }, wait: 0, slowT: 0, stun: 0, charm: 0, flash: 0, angry: true, draw: drawWizard };
    boom("violet", x, midY(q), 1.2);
    G.foes.push(q);
  });
  for (let i = 0; i < 2; i++) { markAim(f, .6, () => [f.x + f.face * 30, midY(f) - 6], 16, 320, [-.25, 0, .25]); yield* wind(f, "w0", .6); lookAt(f); f.pose = "k0"; sfx("magic"); for (const o of [-.25, 0, .25]) shoot({ mine: false, x: f.x + f.face * 30, y: midY(f) - 6, ...aimHero(f.x + f.face * 30, midY(f) - 6, 220, o), pic: "darkorb", n: 0, s: 1.2, r: 8, life: 2.6, dmg: f.dmg * .6, light: ["190,130,255", 40] }); yield .5; }
  for (const q of G.foes) if (q.clone && !q.dead) { boom("violet", q.x, midY(q), 1); q.dead = true; q.fade = 0; }
  yield* wizardRest(f, 1);
}
const CLONE = { name: "마법사의 허상", sheet: "wizard", gold: 1, blood: ["#8a63b4", "#c0a0e8"], brain: function* (f) { yield rnd(.2, .5); while (true) { markAim(f, .7, () => [f.x + f.face * 30, midY(f) - 6], 14, 320); yield* wind(f, "w0", .7); lookAt(f); f.pose = "k0"; sfx("magic"); shoot({ mine: false, x: f.x + f.face * 30, y: midY(f) - 6, ...aimHero(f.x + f.face * 30, midY(f) - 6, 200), pic: "darkorb", n: 0, r: 7, life: 2.6, dmg: f.dmg, light: ["190,130,255", 36] }); yield .4; f.pose = null; yield .3; } } };
function drawWizard(c, f) {
  if (f.hide) return;
  const n = f.dead ? "hurt" : f.pose || "i" + (Math.floor(G.t * 5 + f.t) % 4), y = f.y + (f.pose || f.dead ? 0 : Math.round(Math.sin(G.t * 3 + f.t) * 2));
  bossDraw(c, f, n, f.x, y, f.clone && !f.dead ? { a: .62, tint: f.flash > 0 ? "#ffffff" : undefined } : {});
  const hand = ART["wizard@hand"][n];
  if (hand && !f.clone) glow(c, f.x + hand[0] * f.face, y + hand[1], f.tell > 0 ? 24 : 13, "200,150,255", .75);
}

// ---- 왕 ---- 절반이 깎이면 영혼의 왕으로 바뀐다
function* kingBrain(f) {
  yield .3;
  while (true) {
    if (f.hp <= f.max * .5) { yield* kingChange(f); yield* soulKingBrain(f); return; }
    const quick = f.hp < f.max * .72 ? .86 : 1;
    for (let t = 0; t < .72 && Math.abs(dxTo(f)) > 82;) { lookAt(f); f.pose = null; f.vx = f.face * 82; t += yield; }
    f.vx = 0;
    lookAt(f);
    const adx = Math.abs(dxTo(f)), high = G.hero.y < f.y - 46;
    const move = pickMove(f, adx > 170 ? ["dash", "waves", "leap", "rain"] : high ? ["leap", "rain", "dash"] : ["combo", "combo2", "dash", "leap", "waves"]);
    if (move === "combo" || move === "combo2") {
      mark(f, .5 * quick, (c, k) => warnFace(c, f, [-24, -70, 108, 4], k));
      yield* wind(f, "w0", .5 * quick);
      f.vx = f.face * 190; blade(f, "k0", [-24, -70, 84, 4], 1, .14); sfx("swing2");
      yield .13; f.vx = 0; f.pose = "k1"; yield .14 * quick;
      lookAt(f);
      mark(f, .4 * quick, (c, k) => warnFace(c, f, [-30, -84, 104, 4], k));
      yield* wind(f, "w1", .4 * quick);
      f.vx = f.face * 210; blade(f, "k2", [-30, -84, 78, 4], 1, .14); sfx("swing2");
      yield .13; f.vx = 0; f.pose = "k3"; yield .16;
      if (move === "combo2") {
        lookAt(f);
        mark(f, .56 * quick, (c, k) => { warnWaves(c, f.x + f.face * 62, f.y, 220, k); warnFace(c, f, [-6, -96, 82, 4], k); });
        f.pose = "w2"; yield .2 * quick;
        yield* wind(f, "w3", .36 * quick);
        blade(f, "k4", [-6, -96, 82, 4], 1.3, .13); sfx("slam"); shake(8);
        const x = f.x + f.face * 62; fx("dust", x, f.y, { dur: .35, s: 1.7 });
        for (const d of [-1, 1]) groundWave(f, x, d, "gold", 220, .7, 1);
        yield .14; f.pose = "k5"; yield .36 * quick;
      }
      yield .36 * quick;
    } else if (move === "dash") {
      for (let i = 0; i < (f.hp < f.max * .75 ? 2 : 1); i++) {
        lookAt(f);
        const dir = f.face;
        f.pose = "w4"; f.tell = f.tellMax = (i ? .42 : .66) * quick; sfx("warn");
        mark(f, f.tell, (c, k) => warnFace(c, f, [-20, -56, 360, 2], k, dir));
        yield f.tell;
        f.tell = 0; f.pose = "dash"; sfx("dash"); sfx("swing2");
        for (let t = 0; t < .4;) { t += yield; f.vx = dir * 780; f.blade = { box: [-60, -56, 48, 2], dmg: f.dmg * 1.1, t: .05, done: f.dashed }; fx("dust", f.x, f.y, { dur: .2, s: .8 }); if (f.wall) break; }
        f.vx = 0; f.blade = null; f.pose = "k1";
        yield i || f.hp >= f.max * .75 ? .5 * quick : .2;
      }
    } else if (move === "leap") {
      yield* wind(f, "w3", .42 * quick);
      f.vy = -560; f.ground = false; sfx("jump");
      yield .34;
      const x = clamp(G.hero.x, f.room.x0 + 60, f.room.x1 - 60), y = floorOf(f);
      f.asleepSafe = true;
      mark(f, .68, (c, k) => { warnWaves(c, x, y, 300, k); warnDrop(c, x, y, 112, k); });
      for (let t = 0; t < .5;) { t += yield; f.x = lerp(f.x, x, .2); f.vy = 0; f.y = Math.max(f.room.y0 + 30, f.y - 3); }
      f.x = x; f.asleepSafe = false; f.pose = "w3"; f.vy = 430;
      while (!f.ground) { f.vy = 760; yield; }
      f.pose = "k4"; sfx("slam"); shake(11);
      strike(f, x, y - 18, 56, 1.3);
      fx("dust", x, y, { dur: .4, s: 2.2 }); bits(x, y, 26, { rx: 34, color: ["#8c849c", "#d4a045", "#5c5470"], v: 180, vy: -120 });
      for (const d of [-1, 1]) { groundWave(f, x + d * 40, d, "gold", 240, .75, 1.3); if (f.hp < f.max * .72) later(.32, () => { if (!f.dead) groundWave(f, x + d * 40, d, "gold", 240, .75, 1.3); }); }
      yield .16; f.pose = "k5"; yield .54 * quick;
    } else if (move === "waves") {
      for (let i = 0; i < 3; i++) { lookAt(f); const T0 = (i ? .36 : .55) * quick; mark(f, T0, (c, k) => (i === 1 ? warnFace(c, f, [30, -68, 440, -36], k) : warnFace(c, f, [40, -22, 480, 2], k))); yield* wind(f, "w4", T0); f.pose = "k6"; sfx("swing2"); const high2 = i === 1; if (high2) shoot({ mine: false, x: f.x + f.face * 40, y: f.y - 52, vx: f.face * 330, pic: "gold-blade", n: 0, s: 1.2, r: 15, dmg: f.dmg * .8, life: 1.3, light: ["255,215,120", 50] }); else groundWave(f, f.x + f.face * 48, f.face, "gold", 300, .8, 1.5); yield .2 * quick; }
      yield .44 * quick;
    } else if (move === "rain") yield* swordRow(f, 6, .62, 260);
    f.pose = null;
    yield .16 * quick;
  }
}
// 머리 위에 검들이 나타났다가 차례로 떨어진다
function* swordRow(f, n, warn, wide) {
  f.pose = f.soul ? "cast" : "cast"; f.tell = f.tellMax = .5; sfx("magic");
  yield .4;
  for (let i = 0; i < n; i++) { dropSword(f, clamp(i % 2 ? G.hero.x : G.hero.x + rnd(-wide / 2, wide / 2), f.room.x0 + 40, f.room.x1 - 40), warn); yield .2; }
  f.pose = null;
  yield .5;
}
function dropSword(f, x, warn, k) {
  const g = floorY(x, f.room.y0 + 40), y0 = f.room.y0 + 46;
  shoot({ mine: false, x, y: y0, vx: 0, vy: .01, r: 9, dmg: f.dmg * (k || .8), life: warn + 1, wall: false, puff: false, light: ["130,220,255", 40], step: (s) => { if (s.t < warn) { s.vy = 0; } else { if (!s.go) { s.go = true; sfx("bow"); } s.vy = 760; if (s.y > g - 14) { s.t = 99; s.y = g; } } }, end: (s) => { bits(s.x, s.y - 2, 8, { color: ["#b0ecff", "#ffffff"], v: 90, vy: -70, life: .35, glow: true }); fx("soul-hit", s.x, s.y - 8, { dur: .2 }); }, draw: (c, s) => { if (s.t < warn) warnDrop(c, x, g, 22, s.t / warn); draw(c, "fx", "ssword", s.x, s.y + 8, { rot: Math.PI / 2, s: 1.15, a: Math.min(1, s.t * 5) }); } });
}
function* kingChange(f) {
  G.shots = G.shots.filter((s) => s.mine);
  G.zones = G.zones.filter((z) => z.mine);
  f.asleepSafe = true; f.vx = 0; f.blade = null; f.tell = 0;
  f.pose = "hurt"; sfx("roar"); shake(8);
  yield .8;
  f.pose = "dead";
  G.camAt = { x: f.x, y: f.y };
  G.hero.inv = 4;
  bossTitle("왕은 아직 쓰러지지 않았다", "");
  for (let i = 0; i < 14; i++) { const a = rnd(0, TAU); bits(f.x + Math.cos(a) * 70, f.y - 30 + Math.sin(a) * 60, 3, { color: ["#90f4e8", "#5ce8dc", "#ffffff"], v: 10, vx: -Math.cos(a) * 130, vy: -Math.sin(a) * 110, g: 0, life: .6, glow: true }); fx("soul-hit", f.x + rnd(-24, 24), f.y - rnd(0, 60), { dur: .25 }); if (i % 4 === 0) sfx("soul"); yield .1; }
  sfx("evolve");
  G.white = 1.2; shake(12);
  f.d = SOUL_KING; f.fly = true; f.free = true; f.w = 19; f.h = 96; f.soul = true; f.pose = "cast"; f.vy = 0; f.rage = true;
  f.y = floorOf(f) - 36;
  playSong("king");
  yield .9;
  bossTitle("영혼의 왕", "성의 모든 영혼을 삼킨 자");
  yield* glide(f, f.x, f.y - 18, .5);
  G.camAt = null;
  yield .5;
  f.asleepSafe = false;
  f.pose = null;
}
function* soulKingBrain(f) {
  const base = () => floorOf(f) - 38;
  while (true) {
    const last = f.hp < f.max * .2, quick = last ? .76 : f.hp < f.max * .35 ? .88 : 1, h = G.hero, L = f.room.x0, R = f.room.x1, C = (L + R) / 2;
    f.pose = null;
    const side = Math.sign(f.x - h.x) || 1;
    yield* glide(f, clamp(h.x + side * 130, L + 70, R - 70), base(), .55 * quick);
    lookAt(f);
    const move = pickMove(f, ["wings", "rain", "cross", "orbs", "pillars", "slash"]);
    if (move === "slash") {
      yield* glide(f, clamp(h.x + side * 74, L + 60, R - 60), base(), .28);
      lookAt(f);
      mark(f, .52 * quick, (c, k) => warnFace(c, f, [-34, -96, 98, 40], k));
      yield* wind(f, "w0", .52 * quick);
      blade(f, "k0", [-34, -96, 98, 40], 1.1, .15); sfx("swing2"); shake(4);
      fx("soul-s0", f.x + f.face * 20, f.y + 10, { dur: .22, flip: f.face < 0, s: 1.9 });
      yield .16; f.pose = "k1"; yield .2;
      lookAt(f);
      mark(f, .44 * quick, (c, k) => { warnWaves(c, f.x + f.face * 60, floorOf(f), 280, k); warnFace(c, f, [-34, -96, 100, 42], k); });
      yield* wind(f, "w2", .44 * quick);
      blade(f, "k2", [-34, -96, 100, 42], 1.2, .15); sfx("slam"); shake(7);
      fx("soul-s2", f.x + f.face * 24, f.y + 24, { dur: .24, flip: f.face < 0, s: 1.9 });
      for (const d of [-1, 1]) groundWave(f, f.x + f.face * 60, d, "soul", 250, .75, 1.2);
      yield .16; f.pose = "k3"; yield .64 * quick;
    } else if (move === "wings") {
      f.pose = "cast"; f.tell = f.tellMax = .6; sfx("magic");
      const n = last ? 10 : 7, list = [];
      for (let i = 0; i < n; i++) list.push(shoot({ mine: false, x: f.x, y: f.y - 70, pic: "ssword", n: 0, r: 7, dmg: f.dmg * .7, life: 8, wall: false, light: ["130,220,255", 34], a0: -Math.PI + (i + .5) / n * Math.PI, step: (s) => { if (s.go) return; if (f.dead) { s.t = 99; return; } s.x = lerp(s.x, f.x + Math.cos(s.a0) * 74, .16); s.y = lerp(s.y, f.y - 58 + Math.sin(s.a0) * 58, .16); s.look = Math.atan2(h.y - 14 - s.y, h.x - s.x); s.vx = s.vy = 0; }, draw: (c, s) => { if (s.ready && !s.go) warnLine(c, s.x, s.y, s.x + Math.cos(s.look) * 420, s.y + Math.sin(s.look) * 420, 14); draw(c, "fx", "ssword", s.x, s.y, { rot: s.go ? Math.atan2(s.vy, s.vx) : s.look || 0, s: 1.1 }); } }));
      yield .75 * quick;
      f.tell = 0; f.pose = "cast1";
      for (const s of list) { s.ready = true; const next = list[list.indexOf(s) + 1]; if (next) next.ready = true; yield .2 * quick; s.go = true; s.t = 6.4; s.wall = true; s.vx = Math.cos(s.look) * 520; s.vy = Math.sin(s.look) * 520; sfx("bow"); }
      yield .6 * quick;
    } else if (move === "rain") {
      f.pose = "cast"; f.tell = f.tellMax = .5; sfx("warn");
      yield* glide(f, clamp(C + (h.x < C ? 120 : -120), L + 70, R - 70), base() - 26, .4);
      const waves = last ? 4 : 3;
      for (let i = 0; i < waves; i++) { const safe = clamp(h.x + rnd(-90, 90), L + 90, R - 90); for (let x = L + 48; x < R - 40; x += 34) if (Math.abs(x - safe) > 30 && Math.abs(x - h.x) < 420) dropSword(f, x, .82 * quick, .75); G.fx.push({ t: 0, dur: .8 * quick, x: safe, y: floorOf(f), draw: (c, q) => { c.globalAlpha = .3 + .2 * Math.sin(q.t * 20); c.fillStyle = "#5ce8dc"; c.fillRect(Math.round(safe - 28), Math.round(q.y - 3), 56, 3); c.globalAlpha = 1; }, light: ["110,235,225", 50] }); yield 1.25 * quick; }
      f.pose = null;
      yield* glide(f, f.x, base(), .3);
      yield .6 * quick;
    } else if (move === "cross") {
      for (let i = 0; i < (last ? 4 : 3); i++) {
        const d = i % 2 ? -1 : 1, from = clamp(h.x - d * 240, L + 60, R - 60), dir = Math.sign(h.x - from) || 1;
        fx("soul-boom", f.x, midY(f), { n: 6, dur: .3, s: 1.5 }); f.hide = true; sfx("soul");
        yield .16;
        f.hide = false; f.x = from; f.y = Math.min(base(), h.y + 26); f.face = dir; f.pose = "w1"; f.tell = f.tellMax = .46 * quick; sfx("warn");
        const y = f.y;
        mark(f, .46 * quick, (c, k) => warnRect(c, f.x - dir * 20, y - 78, clamp(f.x + dir * 480, L, R), y + 6, k));
        yield .46 * quick;
        f.tell = 0; f.pose = "dash"; sfx("swing2"); sfx("dash");
        for (let t = 0; t < .34;) { const q = yield; t += q; f.x = clamp(f.x + dir * 1250 * q, L + 50, R - 50); f.blade = { box: [-80, -78, 60, 6], dmg: f.dmg, t: .05 }; fx("soul-hit", f.x - dir * 40, f.y - rnd(10, 80), { dur: .25 }); }
        f.blade = null; f.pose = "k3";
        yield .3 * quick;
      }
      yield* glide(f, f.x, base(), .2);
      yield .68 * quick;
    } else if (move === "orbs") {
      yield* glide(f, C + (h.x < C ? 90 : -90), base() - 30, .5);
      f.pose = "cast"; f.tell = f.tellMax = .5; sfx("warn");
      mark(f, .5, (c, k) => warnRound(c, f.x, f.y - 60, 30 + 66 * k, k));
      yield .5;
      f.tell = 0; f.pose = "cast1";
      const turn = pick([-1, 1]);
      for (let i = 0; i < (last ? 30 : 22); i++) { const a = i * .52 * turn; for (const o of [0, Math.PI]) shoot({ mine: false, x: f.x, y: f.y - 60, vx: Math.cos(a + o) * 135, vy: Math.sin(a + o) * 135, pic: "darkorb", n: 0, r: 7, life: 4, dmg: f.dmg * .6, light: ["170,120,255", 28], puff: false }); if (i % 3 === 0) sfx("magic"); yield .1; }
      f.pose = null;
      yield* glide(f, f.x, base(), .3);
      yield .68 * quick;
    } else if (move === "pillars") {
      f.pose = "w2"; f.tell = f.tellMax = .5; sfx("warn");
      yield .45;
      f.pose = "k2"; f.tell = 0; sfx("slam"); shake(6);
      const n = last ? 3 : 2;
      for (let i = 0; i < n; i++) { const d = i % 2 ? -1 : 1, x0 = h.x - d * 200; for (let j = 0; j < 9; j++) later(j * .11, () => soulPillar(f, x0 + d * j * 50, .5)); yield 1.15 * quick; }
      f.pose = "k3";
      yield .6 * quick;
    }
    yield .12;
  }
}
function soulPillar(f, x, warn) {
  if (x < f.room.x0 + 36 || x > f.room.x1 - 36 || f.dead) return;
  const y = floorY(x, f.room.y1 - 90);
  zone({ mine: false, x, y, w: 24, h: 66, delay: warn, life: warn + .3, dmg: f.dmg * .8, over: true, light: ["110,235,225", 50], draw: (c, z) => { if (z.t < warn) warnRise(c, x, y, 26, 66, z.t / warn); else { if (!z.on) { z.on = true; sfx("fire"); } draw(c, "fx", "spillar" + Math.min(3, Math.floor((z.t - warn) / .3 * 4)), x, y); } } });
}
function drawKing(c, f) {
  if (f.hide) return;
  const n = f.dead ? "hurt" : f.pose || (!f.soul && Math.abs(f.vx) > 5 ? "m" + (Math.floor(f.t * 6) % 4) : "i" + (Math.floor(G.t * 5) % 4));
  const y = f.y + (f.soul && !f.pose ? Math.round(Math.sin(G.t * 2.6) * 3) : 0);
  if (f.soul) { glow(c, f.x, y - 54, 74, "110,200,255", .35); if (!f.dead && Math.random() < .4) bits(f.x, y - 40, 1, { rx: 26, ry: 40, color: ["#90f4e8", "#5ce8dc", "#b98be8"], v: 8, vy: -40, g: -20, life: .9, glow: true }); }
  bossDraw(c, f, n, f.x, y);
}

const SOUL_KING = { name: "영혼의 왕", sheet: "soulking", heavy: true, brain: soulKingBrain, tip: "검이 떨어질 때 푸른 바닥으로 가면 안전해요. 공격이 끝나 내려왔을 때 몰아쳐요." };
const BOSSES = {
  warden: { name: "간수장", title: "지하 감옥을 지키는 쇠공", sheet: "warden", hp: 3300, dmg: 17, w: 17, h: 66, song: "boss", heavy: true, brain: wardenBrain, draw: drawWarden, tip: "쇠공이 낮게 날아오면 뛰어넘고, 바닥이 붉어지면 비켜요. 쇠공이 땅에 박혔을 때가 기회예요!" },
  vine: { name: "덩굴 괴물", title: "정원을 삼킨 배고픈 꽃", sheet: "vine", hp: 3200, dmg: 16, w: 27, h: 54, song: "boss", heavy: true, free: true, brain: vineBrain, draw: drawVine, tip: "물려고 덤빈 뒤 머리가 땅에 닿아 있을 때 마음껏 때려요. 독 안개는 발판 위로 피해요." },
  wizard: { name: "미친 마법사", title: "금지된 책을 읽어 버린 자", sheet: "wizard", hp: 2450, dmg: 16, w: 15, h: 74, song: "boss", heavy: true, free: true, brain: wizardBrain, draw: drawWizard, tip: "마법이 끝나면 땅으로 내려와요. 크게 웃을 때가 가장 좋은 기회! 허상은 한 대면 사라져요." },
  king: { name: "성의 왕", title: "영혼을 가둔 자", sheet: "king", hp: 3000, dmg: 18, w: 15, h: 72, song: "king", heavy: true, brain: kingBrain, draw: drawKing, tip: "큰 칼을 휘두른 뒤 잠깐 멈춰요. 절반이 깎이면 모습이 바뀌니 물약을 아껴 둬요." },
};
for (const k in BOSSES) BOSSES[k].kind = k;

function spawnBoss(who, x, y, room) {
  const d = BOSSES[who], t = tier(room), diff = DIFFS[G.run ? G.run.diff : "normal"], hp = Math.round(d.hp * diff.hp * (1 + .75 * t));
  const f = { kind: who, who, d, boss: true, room, x, y, vx: 0, vy: 0, w: d.w, h: d.h, hw: 9, face: x > G.hero.x ? -1 : 1, hp, max: hp, dmg: d.dmg * (1 + .16 * t), t: 0, dots: {}, free: d.free, fly: d.free, home: { x, y }, wait: 0, slowT: 0, stun: 0, charm: 0, flash: 0, asleep: true, asleepSafe: true, draw: d.draw, bx: x, tip: d.tip };
  if (who === "vine") { f.y = y - 34; f.sink = false; }
  if (who === "wizard") f.y = y - 4;
  f.watch = () => { const h = G.hero; if (!h.dead && G.room === room && Math.abs(h.x - f.x) < 250 && h.x > room.x0 + 60 && h.x < room.x1 - 60) bossIntro(f); };
  G.foes.push(f);
  return f;
}
function bossIntro(f) {
  const run = G.run, first = !run.met || !run.met[f.who];
  run.met = { ...run.met, [f.who]: 1 };
  f.asleep = false;
  f.watch = null;
  G.boss = f;
  setLocks(true, f.room);
  sfx("door"); sfx("roar"); shake(7);
  playSong(f.d.song);
  bossTitle(f.d.name, f.d.title);
  if (cheer()) later(1.2, () => toast(`<b>영혼들의 응원</b> 공격 +${Math.round(cheer() * 100)}%, 받는 피해 -${Math.round(cheer() * 100)}%`, "fire", true));
  f.pose = { warden: "roar", vine: "roar", wizard: "laugh", king: "cast" }[f.who];
  G.scene = first ? 1.5 : .5;
  G.camAt = { x: f.x, y: f.y };
  later(G.scene * .9, () => { G.camAt = null; f.asleepSafe = false; f.pose = null; });
  clearInput();
  hudDirty();
}

function bossDown(f) {
  if (f.who === "king" && !f.soul) { f.hp = Math.max(1, Math.round(f.max * .5)); return; }
  const run = G.run, h = G.hero;
  Object.assign(f, { dead: true, fade: 1.9, blade: null, ball: null, tell: 0, aim: false, hide: false, vx: 0, sink: false });
  run.beat[f.who] = 1;
  syncTower();
  run.kills++;
  h.inv = 3;
  G.boss = null;
  G.camAt = null;
  G.shots = G.shots.filter((s) => s.mine);
  G.zones = G.zones.filter((z) => z.mine);
  for (const q of G.foes) if (q !== f && !q.dead && q.room === f.room) killFoe(q);
  hitStop(.28); shake(13); sfx("boom"); sfx("crit");
  G.white = .8;
  playSong(null);
  const col = { warden: "fire", vine: "green", wizard: "violet", king: "soul" }[f.who];
  for (let i = 0; i < 10; i++) later(.15 + i * .16, () => { boom(col, f.x + rnd(-34, 34), midY(f) + rnd(-34, 34), rnd(.8, 1.6)); sfx("boom"); shake(4); });
  const room = f.room;
  later(1.9, () => {
    sfx("evolve"); G.white = .5;
    dropLoot(f.x, midY(f), "shard", 150);
    for (let i = 0; i < 3; i++) dropLoot(f.x, midY(f), "heart", 1);
    setLocks(false, room); sfx("door");
    playSong(AREAS[room.area].song);
    bossPrize(room, true);
    writeSave();
    onBossDown(f.who);
  });
  hudDirty();
}
// 보스를 쓰러뜨린 방에는 상자와 쉬는 불이 생긴다
function bossPrize(r, fresh) {
  const who = r.boss, t = r.things.find((q) => q.kind === "boss"), y = r.floor(t.x) * TILE, id = who + ":boss", x = clamp(t.x, 12, r.w - 12);
  if (who !== "king") G.things.push({ kind: "chest", id, big: true, boss: who, room: r, px: r.x0 + x * TILE + 8, py: r.y0 + y, t: 0, open: !!G.run.open[id] });
  const fx0 = x + (x > r.w / 2 ? -9 : 9);
  const px = r.x0 + fx0 * TILE + 8, py = r.y0 + r.floor(fx0) * TILE;
  G.things.push({ kind: "rest", room: r, px, py, t: 0 });
  if (fresh) boom("soul", px, py - 20, 1.6);
}
