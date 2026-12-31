// 게임의 한가운데: 지금 상태, 때리고 맞기, 날아가는 것, 효과, 카메라, 화면 그리기
"use strict";

const G = {
  mode: "title", room: null, parts: [], hero: null, run: null, t: 0, stop: 0, slow: 0, fade: 0, paused: false,
  foes: [], shots: [], zones: [], pets: [], fx: [], bits: [], texts: [], loot: [], timers: [], things: [], lights: [], labels: [],
  cam: { x: 0, y: 0, shake: 0 }, view: { w: 512, h: VIEW_H, k: 2 }, near: null, boss: null, locked: null, waveAt: -1, scene: 0, broken: {},
};
window.G = G;

const later = (t, fn) => { const id = G.cast; G.timers.push({ t, fn: id ? () => withCast(id, fn) : fn }); }; // 나중에 일어나도 어느 스킬인지 기억한다
function shake(n) { G.cam.shake = Math.max(G.cam.shake, n * saved.set.shake); }
function hitStop(t) { G.stop = Math.max(G.stop, t); }

// ---- 효과 ---- base: 그림 이름 앞부분, n: 장수
function fx(base, x, y, o) {
  const f = { sheet: "fx", base, n: 4, dur: .24, t: 0, x, y, ...o };
  if (G.fx.length < 160) G.fx.push(f);
  return f;
}
const boom = (col, x, y, s, o) => (flairBoom(col, x, y, s), fx(col + "-boom", x, y, { n: 6, dur: .38, s: s || 1, light: [BOOM_RGB[col] || "255,190,110", 60 * (s || 1)], ...o }));
const BOOM_RGB = { fire: "255,170,80", ice: "130,200,255", green: "170,240,110", soul: "120,240,230", violet: "200,150,255", gold: "255,215,120", sand: "250,215,150", red: "255,110,100", dark: "150,110,230" };

function bits(x, y, n, o) {
  if (!saved.set.flash && n > 8) n = 8;
  for (let i = 0; i < n && G.bits.length < 340; i++) {
    const a = rnd(0, TAU), v = rnd(.3, 1) * (o.v || 90);
    G.bits.push({ x: x + rnd(-1, 1) * (o.rx || 3), y: y + rnd(-1, 1) * (o.ry || 3), vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0), g: o.g === undefined ? 380 : o.g, t: 0, life: rnd(.5, 1) * (o.life || .5), size: o.size || (Math.random() < .35 ? 2 : 1), color: Array.isArray(o.color) ? pick(o.color) : o.color || "#ffffff", drag: o.drag || 0, glow: o.glow });
  }
}

function say(x, y, text, color, o) {
  if (G.texts.length > 60) G.texts.shift();
  G.texts.push({ x: x + rnd(-4, 4), y, text, color: color || "#ffffff", t: 0, life: .75, size: 8, vy: -46, ...o });
}

// ---- 날아가는 것 ----
function shoot(o) {
  const s = { x: 0, y: 0, vx: 0, vy: 0, r: 6, life: 1.6, t: 0, dmg: 1, mine: true, pic: "orb", n: 1, fps: 12, pierce: 0, grav: 0, home: 0, wall: true, seen: new Map(), spin: 0, a: 0, cast: G.cast, basic: G.basic, ...o };
  if (o.mine === false) { s.mine = false; s.dmg *= foeDamage(); }
  if (G.shots.length < 220) G.shots.push(s);
  return s;
}

function updateShots(dt0) {
  const h = G.hero;
  for (const s of G.shots) {
    const dt = s.mine ? dt0 : dt0 * foeTime();
    G.cast = s.cast;
    s.t += dt;
    if (s.wait > 0) { s.wait -= dt; continue; }
    if (s.home && s.t > (s.homeAfter || 0)) {
      const g = s.mine ? (s.aim && !s.aim.dead ? s.aim : (s.aim = nearFoe(s.x, s.y, 230))) : h;
      if (g && !(g.dead)) {
        const v = Math.hypot(s.vx, s.vy) || s.home, a = Math.atan2(s.vy, s.vx), b = Math.atan2((g.fly ? g.y - g.h / 2 : g.y - g.h * .55) - s.y, g.x - s.x);
        let d = b - a;
        while (d > Math.PI) d -= TAU;
        while (d < -Math.PI) d += TAU;
        const na = a + clamp(d, -s.home * dt, s.home * dt);
        s.vx = Math.cos(na) * v;
        s.vy = Math.sin(na) * v;
      }
    }
    s.vy += s.grav * dt;
    if (s.step) s.step(s, dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.trail && Math.random() < dt * 40) G.bits.push({ x: s.x, y: s.y, vx: rnd(-10, 10), vy: rnd(-10, 10), g: 0, t: 0, life: .35, size: 1, color: s.trail, glow: true });
    let gone = s.t > s.life || (!s.mine && safe(zoneAt(s.x, s.y)));
    if (!gone && s.wall && wallAt(s.x, s.y)) { gone = s.t > .03; if (s.mine) hitCracks([s.x - 5, s.y - 5, s.x + 5, s.y + 5]); }
    if (!gone && s.ground && s.vy > 0 && s.y >= floorY(s.x, s.y - 8) - 1) gone = true;
    if (!gone) {
      if (s.mine) {
        for (const f of G.foes) {
          if (!hittable(f) || (s.seen.get(f) || 0) > G.t) continue;
          if (!touch(f, s.x, s.y, s.r)) continue;
          s.seen.set(f, G.t + (s.again || 99));
          if (s.onHit) s.onHit(f, s);
          if (s.dmg) hurtFoe(f, s.dmg, { dir: Math.sign(s.vx) || h.face, push: s.push === undefined ? 50 : s.push, kind: s.kind || "skill", from: s, quiet: s.quiet, ...s.o });
          if (s.pierce-- <= 0) { gone = true; break; }
        }
        for (const t of G.things) if (t.kind === "pot" && !t.off && Math.abs(t.px - s.x) < 11 && s.y > t.py - 24 && s.y < t.py + 3) breakPot(t);
      } else if (!h.dead && Math.abs(h.x - s.x) < h.hw + s.r && s.y > h.y - h.h - s.r + 3 && s.y < h.y + s.r - 2) {
        if (hurtHero(s.dmg, s.x - s.vx, { shot: s }) !== "dodge") { gone = !s.through; if (s.onHero) s.onHero(s); }
      }
    }
    if (gone) { s.off = true; if (s.mine) flairEnd(s); if (s.end) s.end(s); else if (s.puff !== false) fx((s.mine ? "steel" : "red") + "-hit", s.x, s.y, { dur: .16, s: .7 }); }
  }
  G.cast = null;
  G.shots = G.shots.filter((s) => !s.off);
}

// ---- 자리에 남는 것 ---- 독 안개, 불길, 마법진
function zone(o) {
  const z = { x: 0, y: 0, w: 60, h: 30, life: 3, t: 0, every: .5, tick: 0, dmg: .3, mine: true, kind: "dot", cast: G.cast, ...o };
  if (z.mine === false) z.dmg *= foeDamage();
  if (G.zones.length < 60) G.zones.push(z);
  return z;
}

function updateZones(dt0) {
  const h = G.hero;
  for (const z of G.zones) {
    const dt = z.mine ? dt0 : dt0 * foeTime();
    G.cast = z.cast;
    z.t += dt;
    if (z.mine) flairZone(z, dt);
    if (z.follow) { z.x = z.follow.x; z.y = z.follow.y; }
    if (z.step) z.step(z, dt);
    if (z.t >= z.life) { z.off = true; if (z.end) z.end(z); continue; }
    if (z.t < (z.delay || 0)) continue;
    z.tick -= dt;
    const box = [z.x - z.w / 2, z.y - z.h, z.x + z.w / 2, z.y];
    if (z.mine) {
      if (z.tick <= 0) {
        z.tick += z.every;
        for (const f of G.foes) if (hittable(f) && inBox(f, box)) { if (z.onHit) z.onHit(f, z); if (z.dmg) hurtFoe(f, z.dmg, { kind: z.kind, dir: Math.sign(f.x - z.x) || 1, push: 0, ...z.o }); }
        if (z.onTick) z.onTick(z);
      }
    } else if (!h.dead && h.x + h.hw > box[0] && h.x - h.hw < box[2] && h.y > box[1] && h.y - h.h < box[3]) hurtHero(z.dmg, z.x, { zone: z });
  }
  G.cast = null;
  G.zones = G.zones.filter((z) => !z.off);
}

// ---- 누구를 맞힐까 ----
const hittable = (f) => !f.dead && !f.hide && !f.asleepSafe;
const inBox = (f, b) => f.x + f.w > b[0] && f.x - f.w < b[2] && f.y > b[1] && f.y - f.h < b[3];
const touch = (f, x, y, r) => { const cx = clamp(x, f.x - f.w, f.x + f.w), cy = clamp(y, f.y - f.h, f.y); return (cx - x) ** 2 + (cy - y) ** 2 < r * r; };
const midY = (f) => f.y - f.h * .55;

// 주인공에게 보이는 몬스터인지: 같은 방에 있거나, 이어진 옆방에 있고 사이에 벽이 없을 때
function inSight(f) {
  if (G.t < (f.lookT || 0)) return f.look;
  const h = G.hero, y = midY(f);
  f.lookT = G.t + rnd(.1, .16);
  return (f.look = zoneAt(f.x, y) === G.room || (!G.locked && Math.abs(f.x - h.x) < 520 && Math.abs(y - h.y) < 300 && clear(h.x, h.y - 16, f.x, y)));
}

function nearFoe(x, y, r, ok) {
  let best = null, bd = r * r;
  for (const f of G.foes) {
    if (!hittable(f) || f.charm > 0 || (f.asleep && !f.boss) || (ok && !ok(f))) continue;
    const d = (f.x - x) ** 2 + (midY(f) - y) ** 2;
    if (d < bd && inSight(f)) { bd = d; best = f; }
  }
  return best;
}
function foesNear(x, y, r) { return G.foes.filter((f) => hittable(f) && touch(f, x, y, r)); }

function hitBox(b, dmg, o) {
  let n = 0;
  for (const f of G.foes) if (hittable(f) && inBox(f, b)) { hurtFoe(f, dmg, { dir: Math.sign(f.x - (o.cx === undefined ? G.hero.x : o.cx)) || G.hero.face, ...o }); n++; }
  for (const t of G.things) if (t.kind === "pot" && !t.off && t.px > b[0] - 6 && t.px < b[2] + 6 && t.py > b[1] && t.py - 18 < b[3]) breakPot(t);
  hitCracks(b);
  return n;
}
function hitCircle(x, y, r, dmg, o) {
  let n = 0;
  for (const f of G.foes) if (hittable(f) && touch(f, x, y, r)) { hurtFoe(f, dmg, { dir: Math.sign(f.x - x) || 1, ...o }); n++; }
  for (const t of G.things) if (t.kind === "pot" && !t.off && Math.hypot(t.px - x, t.py - 8 - y) < r + 6) breakPot(t);
  hitCracks([x - r, y - r, x + r, y + r]);
  return n;
}

function hitCracks(b) {
  for (const r of G.parts) for (const c of r.cracks) {
    if (c.off || G.t < (c.next || 0)) continue;
    const x = r.x0 + c.x * TILE, y = r.y0 + c.y * TILE, w = c.w * TILE, h = c.h * TILE;
    if (b[2] < x - 4 || b[0] > x + w + 4 || b[3] < y || b[1] > y + h) continue;
    c.next = G.t + .12;
    c.hp--;
    sfx("crack");
    bits(x + w / 2, y + h / 2, 10, { rx: w / 2, ry: h / 2, color: ["#8a8494", "#5c5668", "#3a3546"], v: 70 });
    if (c.hp <= 0) openCrack(r, c, true);
  }
}
function openCrack(r, c, loud) {
  c.off = true;
  r.fill(c.x, c.y, c.w, c.h, AIR);
  r.plan = null;
  if (!loud) return;
  if (G.run) G.run.crack[r.id] = 1;
  shake(5);
  bits(r.x0 + (c.x + c.w / 2) * TILE, r.y0 + (c.y + c.h / 2) * TILE, 36, { rx: c.w * 8, ry: c.h * 8, color: ["#a8a2b0", "#8a8494", "#5c5668"], v: 130, life: .8 });
  toast("숨은 길을 찾았어요!", "key");
}

function breakPot(t) {
  t.off = true;
  ironBite();
  (G.broken[t.room.id] = G.broken[t.room.id] || []).push(t.i); // 쉬기 전에는 다시 생기지 않는다
  sfx("crack");
  bits(t.px, t.py - 9, 14, { color: /barrel|crate/.test(t.pic) ? ["#b58353", "#85573a", "#ddb27c"] : ["#bc8c74", "#8c5e58", "#ecc8a0"], v: 110, vy: -60 });
  if (t.plain) { if (Math.random() < .35) dropLoot(t.px, t.py - 10, "shard", 1); return; } // 꾸미느라 놓은 상자
  dropLoot(t.px, t.py - 10, "shard", 1 + Math.floor(rnd(0, 3)));
  if (Math.random() < .08) dropLoot(t.px, t.py - 10, "heart", 1);
}

function dropLoot(x, y, kind, n) {
  for (let i = 0; i < Math.min(n, 14); i++) G.loot.push({ kind, x, y, vx: rnd(-90, 90), vy: rnd(-210, -80), t: 0, n: n > 14 ? n / 14 : 1 });
}

function updateLoot(dt) {
  const h = G.hero;
  for (const l of G.loot) {
    l.t += dt;
    const dx = h.x - l.x, dy = h.y - 14 - l.y, d = Math.hypot(dx, dy);
    if (l.t > .45 && !h.dead && (d < 130 || l.t > 1.6)) { const v = 160 + l.t * 220; l.vx = lerp(l.vx, dx / d * v, .2); l.vy = lerp(l.vy, dy / d * v, .2); l.x += l.vx * dt; l.y += l.vy * dt; }
    else { l.vy += 620 * dt; l.x += l.vx * dt; l.y += l.vy * dt; const f = floorY(l.x, l.y - 6) - 5; if (l.y > f) { l.y = f; l.vy *= -.4; l.vx *= .6; } if (wallAt(l.x, l.y - 2)) l.vx *= -1; }
    if (l.t > .3 && d < 13 && !h.dead) {
      l.off = true;
      if (l.kind === "heart") { healHero(h.max * .08); } else { G.run.shards += l.n; sfx("coin"); }
      hudDirty();
    }
  }
  G.loot = G.loot.filter((l) => !l.off);
}

// ---- 적이 아파할 때 ---- dmg는 공격력에 곱하는 배수
// kind: hit 기본 공격, skill 스킬, dot 독이나 불
function hurtFoe(f, dmg, o = {}) {
  if (!hittable(f)) return 0;
  const h = G.hero;
  if (f.asleep && f.wake) f.wake();
  let v = dmg * h.atk * heroPower(f, o) * rnd(.93, 1.07), crit = !!o.crit, tag = "";
  if (o.kind !== "dot") {
    if (!crit && Math.random() < h.critRate) crit = true;
    if (o.kind === "hit" && h.id === "assassin" && Math.sign(f.x - h.x) === f.face && f.kind !== "dummy") crit = true;
    if (crit) v *= 1.7;
    if (o.kind === "hit" && h.id === "dokkaebi" && Math.random() < (hasCombo("feast") ? .3 : .15)) { v *= 2.5; tag = "대박!"; jackpot(f); }
    if (f.shieldUp && !o.pierceShield && Math.sign((o.from ? o.from.x : h.x) - f.x) === f.face) { v *= .22; tag = "막음"; sfx("block"); fx("steel-hit", f.x + f.face * 12, midY(f), { dur: .18 }); }
  }
  if (f.boss && f.armor) v *= f.armor;
  v = Math.max(1, Math.round(v));
  f.hp -= v;
  if (o.kind !== "dot" && G.t > (f.flashNext || 0)) { f.flash = .08; f.flashNext = G.t + (f.boss ? .3 : .16); }
  f.lastHit = G.t;
  if (o.kind !== "dot") flairHit(f, o, crit);
  if (saved.set.numbers || tag) say(f.x, f.y - f.h - 2, tag ? tag + " " + v : String(v), tag === "대박!" ? "#ffe070" : o.kind === "dot" ? "#c8f090" : crit ? "#ffb04a" : "#ffffff", crit || tag === "대박!" ? { size: 11, life: .95 } : o.kind === "dot" ? { size: 7 } : null);
  if (o.kind !== "dot") {
    const x = clamp(o.from ? o.from.x : f.x, f.x - f.w, f.x + f.w);
    fx((crit ? "gold" : "steel") + "-hit", x + rnd(-3, 3), midY(f) + rnd(-6, 6), { dur: .18, s: crit ? 1.2 : .9, rot: rnd(0, 1.5) });
    if (!o.quiet) { sfx(crit ? "crit" : "hit"); hitStop(o.big ? .065 : crit ? .05 : o.kind === "hit" ? .03 : 0); if (o.big) shake(2.5); }
  }
  // 밀려나고 움찔하기
  if (o.kind !== "dot" && !f.boss && !f.fixed) {
    f.poise = (f.poise || 0) + v / f.max;
    if (!f.d.heavy || f.poise > .4 || o.stun) {
      if (o.push) f.vx = (o.dir || 1) * o.push * (f.d.heavy ? .6 : 1);
      if (o.lift && !f.fly) { f.vy = -o.lift; f.ground = false; }
      f.hurtT = Math.max(f.hurtT || 0, f.d.heavy ? .4 : .2);
      if (f.d.heavy) f.poise = 0;
      f.script = null;
      f.blade = null;
      f.tell = 0;
    } else if (o.push) f.vx += (o.dir || 1) * o.push * .15;
  }
  if (o.stun) stun(f, o.stun);
  if (o.kind !== "dot" && f.kind !== "dummy" && !f.boss) f.angry = true;
  if (o.kind === "hit") onHeroHit(f, v, o);
  else if (o.kind === "skill") onSkillHit(f, v, o);
  if (f.hp <= 0) { f.byCrit = crit; killFoe(f, o); }
  return v;
}

function stun(f, t) { if (f.boss) t *= .25; f.stun = Math.max(f.stun || 0, t); if (!f.boss) { f.script = null; f.blade = null; f.tell = 0; } }
function slowFoe(f, t, k) { f.slowT = Math.max(f.slowT || 0, t); f.slowK = f.boss ? Math.max(.75, k || .5) : k || .5; }
function dot(f, kind, dps, t) { const d = f.dots[kind] || (f.dots[kind] = { dps: 0, t: 0, tick: 0 }); d.dps = Math.max(d.dps, dps); d.t = Math.max(d.t, t); }

function killFoe(f, o = {}) {
  if (f.dead) return;
  if (f.kind === "dummy") { f.hp = f.max; return; }
  if (f.boss) { bossDown(f); return; }
  f.dead = true;
  f.fade = .32;
  G.run.kills++;
  sfx("kill");
  bits(f.x, midY(f), 16, { rx: f.w, ry: f.h * .4, color: f.d.blood || ["#ffffff", "#c8b8e0", "#8070a8"], v: 120, life: .6 });
  fx("dust", f.x, f.y, { dur: .3 });
  if (f.idx !== undefined) (G.run.dead[f.from] = G.run.dead[f.from] || []).push(f.idx);
  if (!f.summon) {
    dropLoot(f.x, midY(f), "shard", (f.elite ? 14 : 0) + (f.d.gold || 3));
    if (Math.random() < .07) dropLoot(f.x, midY(f), "heart", 1);
  }
  if (f.d.onDie) f.d.onDie(f);
  onHeroKill(f, o);
}

const foeTime = () => (G.slow > 0 ? .3 : 1);
const foeDamage = () => 1;

// ---- 방 깨우기와 재우기 ---- 화면 가까이 온 방만 깨어서 움직인다
const nearView = (r, m) => r.x1 > G.cam.x - m && r.x0 < G.cam.x + G.view.w + m && r.y1 > G.cam.y - m && r.y0 < G.cam.y + VIEW_H + m;
function wakeRoom(r) {
  if (r.on) return;
  const run = G.run, broken = G.broken[r.id] || [], dead = (run && run.dead[r.id]) || [];
  r.on = true;
  G.parts.push(r);
  paintRoom(r);
  // 만질 수 있는 것들을 제자리에
  r.things.forEach((t, i) => {
    if (broken.includes(i)) return;
    const q = { ...t, i, room: r, px: r.x0 + t.x * TILE + 8, py: r.y0 + (t.y === undefined ? r.floor(t.x) : t.y + 1) * TILE, t: 0 };
    if (t.kind === "chest" && run && (run.open[t.id] || (r.id === "gate" && G.mode !== "tuto"))) q.open = true;
    G.things.push(q);
    if (t.kind === "dummy") spawnFoe("dummy", q.px, q.py, { room: r });
    if (t.kind === "boss" && r.boss && !(run && run.beat[t.who])) spawnBoss(t.who, q.px, q.py, r);
  });
  if (run && run.clear[r.id] && r.waves) addArenaChest(r);
  if (run && run.ores) for (const o of run.ores) if (o.room === r.id) addOre(r, o);
  if (r.boss && run && run.beat[r.boss]) bossPrize(r);
  r.spawns.forEach((s, i) => {
    // 다른 방까지 쫓아온 채 살아 있으면 또 만들지 않는다
    if (dead.includes(i) || (s.tuto && G.mode !== "tuto") || G.foes.some((f) => f.from === r.id && f.idx === i)) return;
    const f = spawnFoe(s.kind, r.x0 + s.x * TILE + 8, r.y0 + (s.y === undefined ? r.floor(s.x) : s.y + 1) * TILE, { idx: i, from: r.id, room: r });
    if (run && !s.tuto && seeded(r.id + i + (run.seed || 0))() < .07 + tier(r) * .035) makeElite(f);
  });
}
function sleepRoom(r, all) {
  r.on = false;
  G.parts = G.parts.filter((q) => q !== r);
  G.things = G.things.filter((t) => t.room !== r);
  // 주인공 곁까지 쫓아온 몬스터는 남겨 둔다
  G.foes = G.foes.filter((f) => f.room !== r || (!all && !f.fixed && !f.boss && Math.abs(f.x - G.cam.x - G.view.w / 2) < G.view.w && Math.abs(f.y - G.cam.y - VIEW_H / 2) < VIEW_H));
}
let partT = 0;
function updateParts(now) {
  if (!now && --partT > 0) return;
  partT = 6;
  for (const r of G.parts) if (r !== G.room && !nearView(r, 420)) sleepRoom(r);
  for (const id in ROOMS) { const r = ROOMS[id]; if (!r.on && nearView(r, 140) && (G.run || r === G.room)) wakeRoom(r); }
}
// 푸른 불에서 쉬면 성의 몬스터와 항아리가 다시 돌아온다
function renewRooms() {
  G.broken = {};
  if (G.run) G.run.dead = {};
  for (const r of [...G.parts]) if (r !== G.room) sleepRoom(r, true);
  updateParts(true);
}
// 아직 안 그린 방을 가까운 것부터 한 장씩 미리 그려 둔다. 걸어가다 멈칫하지 않게
function paintAhead() {
  let best = null, bd = 1e9;
  const x = G.room ? G.room.cx : 0, y = G.room ? G.room.cy : 0;
  let all = 0, far = null, fd = 7;
  for (const id in ROOMS) {
    const r = ROOMS[id], d = Math.abs(r.cx - x) + Math.abs(r.cy - y) * 1.5;
    if (!r.pic) { if (d < bd && d < 6) { bd = d; best = r; } continue; }
    all += r.cw * r.ch;
    if (!r.on && d > fd) { fd = d; far = r; }
  }
  // 성이 아주 커서 다 들고 있으면 기기의 기억 자리가 모자란다. 먼 방의 그림은 버렸다가 가까이 가면 다시 그린다
  if (all > 70 && far) { far.pic.width = far.pic.height = 0; far.pic = null; }
  if (best) paintRoom(best);
  return !!best;
}

// 그 방의 한 자리에 바로 세운다. 시작할 때, 쓰러졌다 일어날 때, 휴식 방 사이를 옮겨 갈 때만 쓴다 (x, y는 방 안에서 잰 점)
function enterRoom(id, x, y) {
  const r = ROOMS[id], h = G.hero, run = G.run;
  if (G.locked) setLocks(false, G.locked);
  for (const q of G.parts) q.on = false;
  for (const k of ["parts", "foes", "shots", "zones", "fx", "bits", "texts", "loot", "things"]) G[k] = [];
  G.pets = G.pets.filter((p) => p.stay);
  G.timers = G.timers.filter((t) => t.keep);
  G.boss = G.camAt = G.near = null;
  G.scene = 0;
  G.room = r;
  if (x !== undefined) { h.x = r.x0 + x; h.y = r.y0 + y; }
  for (const p of G.pets) { p.x = h.x; p.y = h.y; }
  if (run) for (const q of Object.values(ROOMS)) for (const c of q.cracks) { if (!c.off && run.crack[q.id]) openCrack(q, c); else if (c.off && !run.crack[q.id]) { c.off = false; c.hp = 3; q.plan = null; q.fill(c.x, c.y, c.w, c.h, CRACK); } }
  syncTower();
  wakeRoom(r);
  arrive(r);
  newArea(r);
  snapCam();
  updateParts(true);
}
// 이 방에 들어섰다. 걸어서 넘어왔을 때도 여기로 온다
function arrive(r) {
  const run = G.run;
  G.room = r;
  G.waveWait = false;
  G.waveAt = -1;
  if (!r.on) wakeRoom(r);
  if (run) {
    if (!run.seen[r.id]) { run.seen[r.id] = 1; run.lost = 0; writeSave(); }
    if (run.way === r.id) { run.way = null; toast("고른 곳에 도착했어요", "map"); }
    if (G.mode === "tuto" && r.id !== "gate") endTuto(false);
  }
  G.areaT = .4; // 조금 머물러야 이름과 노래가 바뀐다. 문턱에서 자꾸 바뀌지 않게
  hudDirty();
}
function newArea(r) {
  const run = G.run;
  G.areaT = 0;
  if (!G.boss) playSong(AREAS[r.area].song);
  if (run && G.mode !== "tuto" && !G.boss) { if (G.area !== r.area) areaTitle(AREAS[r.area].name, AREAS[r.area].name === r.name ? "" : r.name); else if (!run.told[r.id]) areaTitle("", r.name); }
  if (run) run.told[r.id] = 1;
  G.area = r.area;
}
// 어느 방에 있는지 살핀다. 문턱에서 왔다 갔다 해도 자꾸 바뀌지 않게 조금 넘어가야 바뀐다
function updateZone(dt) {
  const h = G.hero, r = G.room, y = h.y - 10;
  if (G.areaT > 0 && (G.areaT -= dt) <= 0) newArea(r);
  if (h.x > r.x0 - 12 && h.x < r.x1 + 12 && y > r.y0 - 4 && y < r.y1 + 4) return;
  const to = zoneAt(h.x, y), d = to && r.doors.find((k) => k.to === to.id);
  if (d && walled(r, d)) return; // 아직 안 부순 금 간 벽 앞
  if (to) { arrive(to); return; }
  // 벽에 끼는 것 같은 뜻밖의 일이 생기면 방 안으로 돌려보낸다
  h.x = clamp(h.x, r.x0 + 20, r.x1 - 20);
  h.y = clamp(h.y, r.y0 + 60, r.y1 - 49);
  h.vy = 0;
}

// 성이 얼마나 무서워졌는지 (우두머리를 이길수록, 탑에서는 조금 더)
const tier = (r) => (G.run ? keysGot() + ((r || G.room).area === "tower" ? .6 : 0) : 0);
const towerOpen = () => !!G.run && (keysGot() >= 3 || !!G.run.beat.king);

function setLocks(on, room) {
  const r = room || G.room;
  G.locked = on ? r : null;
  for (const d of r.doors) {
    const ox = d.cx * COLS, oy = d.cy * ROWS;
    if (d.side === "L" || d.side === "R") { const x = d.side === "L" ? 1 : r.w - 2; for (let y = oy + d.top; y < oy + 15; y++) if (r.at(x, y) !== CRACK && r.at(x, y) !== SOLID) r.set(x, y, on ? LOCK : AIR); }
    else r.fill(ox + 18, d.side === "D" ? r.h - 3 : 1, 4, 1, on ? LOCK : PLAT);
  }
}
// 큰 홀 천장의 쇠창살 문: 열쇠 셋이 모이면 열린다
function syncTower() { ROOMS.hall.fill(18, 1, 4, 1, !G.run || towerOpen() ? PLAT : LOCK); }

function addArenaChest(r) {
  const x = Math.floor(r.w / 2), id = r.id + ":arena";
  if (G.things.some((t) => t.id === id)) return;
  G.things.push({ kind: "chest", id, arena: true, room: r, px: r.x0 + x * TILE + 8, py: r.y0 + r.floor(x) * TILE, t: 0, open: !!(G.run && G.run.open[id]) });
}

// 문이 잠기고 차례로 몬스터가 나오는 방
function updateArena() {
  const r = G.room, h = G.hero;
  if (!r.waves || !G.run || G.run.clear[r.id] || h.dead) return;
  if (G.waveAt < 0) {
    if (h.x < r.x0 + 70 || h.x > r.x1 - 70) return;
    setLocks(true);
    sfx("door");
    shake(4);
    G.waveAt = 0;
    toast("문이 잠겼어요! 모두 쓰러뜨리세요", "skull");
    spawnWave(r.waves[0]);
  } else if (!G.foes.some((f) => !f.dead && f.room === r) && !G.waveWait) {
    G.waveAt++;
    if (G.waveAt < r.waves.length) { G.waveWait = true; later(.7, () => { G.waveWait = false; spawnWave(r.waves[G.waveAt]); }); }
    else {
      setLocks(false);
      sfx("door");
      G.run.clear[r.id] = 1;
      addArenaChest(r);
      const t = G.things.find((q) => q.arena && q.room === r);
      boom("gold", t.px, t.py - 12, 1);
      toast("이겼어요! 상자가 나타났어요", "evolve");
      writeSave();
    }
  }
}
function spawnWave(list) {
  const r = G.room, h = G.hero, n = r.waves.length, last = G.waveAt === n - 1;
  G.waveWait = true;
  if (G.waveAt > 0) areaTitle("", last ? "마지막 무리! 대장이 나타났어요" : `${G.waveAt + 1}번째 무리 (모두 ${n}번)`);
  list.forEach((name, i) => {
    const k = name.replace("*", "");
    let x = ((i + .7) / (list.length + .4)) * (r.w - 14) + 7;
    if (Math.abs(r.x0 + x * TILE - h.x) < 60) x += x < r.w / 2 ? 6 : -6;
    x = Math.floor(x);
    const fly = FOES[k].fly, y = r.y0 + (fly ? 6 : r.floor(x, 9)) * TILE, px = r.x0 + x * TILE + 8;
    fx("seal-violet", px, y - 16, { n: 0, dur: .6, spin: 4, grow: true });
    later(.6, () => { const f = spawnFoe(k, px, y, { angry: true, room: r }); if (name !== k) makeElite(f); fx("dust", f.x, f.y, { dur: .3 }); G.waveWait = false; });
  });
}

// ---- 카메라 ---- 지금 방을 가득 비추고, 트인 쪽으로는 옆방까지 따라간다
function snapCam() { const [x, y] = camGoal(); G.cam.x = x; G.cam.y = y; }
function camGoal() {
  const h = G.hero, v = G.view, r = G.room;
  let lo = r.x0, hi = r.x1 - v.w, x = h.x + (h.soul ? 0 : h.face * 22) - v.w / 2, y = h.y - 178;
  if (G.camAt) { x = G.camAt.x - v.w / 2; y = G.camAt.y - 160; }
  y = clamp(y, r.y0, r.y1 - VIEW_H);
  if (!G.locked && !G.camAt) for (const d of r.doors) {
    const q = ROOMS[d.to];
    if (d.side === "L" || d.side === "R") {
      // 문이 있는 줄에서 멀어지면 옆방을 조금씩 덜 보여 준다. 금 간 벽 너머는 숨긴다
      const row = r.y0 + d.cy * VIEW_H, off = Math.max(0, row - h.y + 20, h.y - 20 - row - VIEW_H), see = clamp(1 - off / 60, 0, 1) * (walled(r, d) ? 64 : 640);
      const over = d.side === "L" ? r.x0 - x : x + v.w - r.x1;
      if (see > 100 && over > 0) y = lerp(y, clamp(y, Math.max(r.y0, q.y0), Math.min(r.y1, q.y1) - VIEW_H), clamp(over / 160, 0, 1));
      if (d.side === "L") lo = r.x0 - see; else hi = r.x1 + see - v.w;
    } else {
      // 위아래로 뚫린 길목을 지나는 만큼 화면도 따라 오르내린다
      const px = r.x0 + (d.cx * COLS + 20) * TILE, edge = d.side === "D" ? r.y1 : r.y0;
      if (Math.abs(h.x - px) > 44 || h.y < edge - 46 || h.y > edge + 33) continue;
      const k = clamp((h.y - edge + 48) / 80, 0, 1);
      y = edge - VIEW_H + VIEW_H * k * k * (3 - 2 * k);
      lo = Math.max(r.x0, q.x0); hi = Math.min(r.x1, q.x1) - v.w;
      break;
    }
  }
  return [clamp(x, lo, Math.max(lo, hi)), y];
}
function updateCam(dt) {
  const [x, y] = camGoal(), c = G.cam, h = G.hero, top = 780 * dt;
  c.x += clamp((x - c.x) * (1 - Math.exp(-dt * 6.5)), -top, top); // 방을 옮겨도 화면이 한 번에 튀지 않게 빠르기를 묶는다
  c.y += clamp((y - c.y) * (1 - Math.exp(-dt * 8)), -top, top);
  if (Math.abs(c.x - x) < .3) c.x = x;
  if (Math.abs(c.y - y) < .3) c.y = y;
  // 빨리 떨어져도 주인공은 늘 화면 안에 있다
  if (!G.camAt) { c.x += clamp(clamp(c.x, h.x - G.view.w + 60, h.x - 60) - c.x, -20, 20); c.y += clamp(clamp(c.y, h.y - VIEW_H + 12, h.y - 50) - c.y, -16, 16); }
  c.shake = Math.max(0, c.shake - dt * 18);
}

// ---- 한 걸음 ----
function step(dt) {
  pollInput(dt);
  if (took("pause") && G.mode !== "title") { togglePause(); return; }
  if (G.paused || G.mode === "title") return;
  if (took("bag") && G.run) { openBag(); return; }
  if (took("combos") && G.run) { openBook(); return; }
  if (took("map") && G.run && G.mode === "play") { openMap(); return; }
  if (G.stop > 0) { G.stop -= dt; return; }
  G.cast = null;
  G.t += dt;
  if (G.run && !G.hero.dead) G.run.time += dt;
  if (G.run && G.mode === "play" && !G.boss && !G.locked && !G.run.guide && !G.run.way && !G.run.lostTold && (G.run.lost = (G.run.lost || 0) + dt) > 150) { G.run.lostTold = true; toast(`길을 모르겠으면 지도(${kbd("map")})에서 <b>길잡이</b>를 켜 보세요`, "map", true); }
  G.fade = Math.max(0, G.fade - dt * 4.5);
  G.slow = Math.max(0, G.slow - dt);
  const timers = G.timers;
  for (const t of timers) { t.t -= dt; if (t.t <= 0) { t.off = true; t.fn(); if (G.timers !== timers) break; } } // 도중에 다른 데로 옮겨 가면 멈춘다
  G.timers = G.timers.filter((t) => !t.off);
  if (G.scene > 0) { G.scene -= dt; if (G.sceneStep) G.sceneStep(dt); updateFx(dt); updateCam(dt); return; }
  moveLifts(dt);
  updateHero(dt);
  if (G.paused) return;
  updateFoes(dt * foeTime());
  updateShots(dt);
  updateZones(dt);
  updatePets(dt);
  updateLoot(dt);
  updateThings(dt);
  updateArena();
  updateFx(dt);
  if (!G.hero.dead) updateZone(dt);
  updateCam(dt);
  updateParts();
}

function updateFx(dt) {
  flairUpdate(dt);
  for (const f of G.fx) { f.t += dt; if (f.vx) f.x += f.vx * dt; if (f.vy) f.y += f.vy * dt; if (f.move) f.move(f, dt); }
  G.fx = G.fx.filter((f) => f.t < f.dur);
  for (const b of G.bits) { b.t += dt; b.vy += b.g * dt; if (b.drag) { b.vx *= 1 - b.drag * dt; b.vy *= 1 - b.drag * dt; } b.x += b.vx * dt; b.y += b.vy * dt; }
  G.bits = G.bits.filter((b) => b.t < b.life);
  for (const t of G.texts) { t.t += dt; t.y += t.vy * dt; t.vy *= 1 - 3.5 * dt; }
  G.texts = G.texts.filter((t) => t.t < t.life);
}

function moveLifts() {
  for (const r of G.parts) for (const l of r.lifts) {
    const k = (1 - Math.cos((G.t / l.time) * Math.PI)) / 2, x = r.x0 + lerp(l.x, l.x2, k) * TILE, y = r.y0 + lerp(l.y, l.y2, k) * TILE;
    l.dx = l.px === undefined ? 0 : x - l.px;
    l.dy = l.py === undefined ? 0 : y - l.py;
    l.px = x;
    l.py = y;
  }
}

// ---- 만질 수 있는 것 ----
const CAN_USE = {
  chest: (t) => (t.open ? null : "상자 열기"), rest: () => "쉬기", shop: () => "너구리 상인", body: (t) => (G.hero.soul ? CHARS[t.who].name : null),
};
function updateThings(dt) {
  const h = G.hero;
  G.near = null;
  let best = h.soul ? 46 : 30;
  for (const t of G.things) {
    t.t += dt;
    if (t.off) continue;
    if (t.kind === "spring") {
      if (!h.soul && h.vy > 40 && Math.abs(h.x - t.px) < 20 && h.y > t.py - 24 && h.y < t.py + 4) { h.vy = -615; h.ground = false; h.jumps = 1; h.dashN = h.c.dash.n; h.act = null; t.push = .25; sfx("spring"); fx("dust", t.px, t.py - 18, { dur: .25 }); }
      t.push = Math.max(0, (t.push || 0) - dt);
    }
    const can = CAN_USE[t.kind];
    if (!can || h.dead) continue;
    const d = Math.abs(h.x - t.px) + (h.soul ? 0 : Math.abs(h.y - t.py) * .5);
    if (d < best && (h.ground || h.soul)) { const label = can(t); if (label) { best = d; G.near = t; t.label = label; } }
  }
  if (G.near && took("act") && !G.locked) useThing(G.near);
}

// ---- 화면 그리기 ----
var screen, sctx, low, lc, shade, sc;
function setupScreen(canvas) {
  screen = canvas;
  sctx = canvas.getContext("2d");
  resize();
}
function resize() {
  const stage = $("#stage"), box = { width: stage.clientWidth, height: stage.clientHeight }, dpr = Math.min(3, window.devicePixelRatio || 1);
  const v = G.view, wide = clamp(Math.round(VIEW_H * box.width / Math.max(1, box.height) / 2) * 2, 400, COLS * TILE);
  v.w = wide;
  const scale = Math.max(box.height * dpr / VIEW_H, box.width * dpr / wide);
  v.k = clamp(Math.ceil(scale - .02), 1, 5);
  screen.width = wide * v.k;
  screen.height = VIEW_H * v.k;
  [low, lc] = canvasOf(wide, VIEW_H);
  [shade, sc] = canvasOf(wide, VIEW_H);
  sctx.imageSmoothingEnabled = false;
  v.css = box.height / VIEW_H;
  if (G.room) snapCam();
}

const lightAt = (x, y, r, rgb, a) => G.lights.push([x, y, r, rgb, a]);
const label = (x, y, text, color, size) => G.labels.push({ x, y, text, color, size, t: 1, life: 9 });

let rock = null;
function rockFill(c) {
  if (rock) return rock;
  const p = document.createElement("canvas"), q = ART["tile-hall"].ground, k = p.getContext("2d");
  p.width = p.height = 128;
  k.drawImage(pics["tile-hall"], q[0], q[1], 128, 128, 0, 0, 128, 128);
  k.fillStyle = "rgba(5,4,10,.62)";
  k.fillRect(0, 0, 128, 128);
  return (rock = c.createPattern(p, "repeat"));
}
function render() {
  if (!G.room || !low) return;
  const c = lc, v = G.view, r = G.room, h = G.hero, w = v.w;
  let cx = Math.round(G.cam.x), cy = Math.round(G.cam.y);
  if (G.cam.shake > .2) { cx += Math.round(rnd(-1, 1) * Math.min(7, G.cam.shake)); cy += Math.round(rnd(-1, 1) * Math.min(5, G.cam.shake)); }
  G.lights = [];
  G.labels = [];
  const view = G.parts.filter((q) => q.x1 > cx && q.x0 < cx + w && q.y1 > cy && q.y0 < cy + VIEW_H), sky = view.filter((q) => q.open);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.translate(-cx, -cy);
  c.fillStyle = rockFill(c); // 방이 없는 곳은 성의 돌 속
  c.fillRect(cx, cy, w, VIEW_H);
  c.setTransform(1, 0, 0, 1, 0, 0);
  // 하늘은 한 번만 그리고, 하늘이 보이는 방에만 비치게 한다
  if (sky.length) {
    c.save();
    c.beginPath();
    for (const q of sky) c.rect(q.x0 - cx, q.y0 - cy, q.px, q.py);
    c.clip();
    for (const [name, k, dy] of [["sky", .03, 0], ["far", .12, 18], ["mid", .24, 6], ["near", .4, 0]]) {
      const q = ART.back[name], off = -((cx * k) % 640), up = name === "sky" ? 0 : Math.round((GROUND_Y - VIEW_H - cy) * k * .7) - dy;
      for (let x = off; x < w; x += 640) c.drawImage(pics.back, q[0], q[1], q[2], q[3], Math.round(x), q[5] + up, q[2], q[3]);
    }
    c.restore();
  }
  c.translate(-cx, -cy);
  for (const q of view) {
    const sx = Math.max(q.x0, cx), sy = Math.max(q.y0, cy), sw = Math.min(q.x1, cx + w) - sx, sh = Math.min(q.y1, cy + VIEW_H) - sy;
    c.drawImage(paintRoom(q), sx - q.x0, sy - q.y0, sw, sh, sx, sy, sw, sh);
  }
  const seen = (x, m, y) => x > cx - (m || 60) && x < cx + w + (m || 60) && (y === undefined || (y > cy - (m || 60) && y < cy + VIEW_H + (m || 60)));
  const beat = Math.floor(G.t * 8);
  for (const q of view) for (const d of q.live) {
    const x = q.x0 + d.x * TILE + 8;
    if (!seen(x, 90)) continue;
    if (d.pic === "merchant") drawStall(c, x, q.y0 + propY(q, d), beat);
    else draw(c, "props", d.pic + ((beat + d.x) % 4), x, q.y0 + propY(q, d));
  }
  for (const q of G.parts) for (const l of q.lamps) if (seen(l.x, 170, l.y)) lightAt(l.x, l.y, l.r * (1 + Math.sin(G.t * 9 + l.seed) * l.wob * .5 + Math.sin(G.t * 23 + l.seed * 3) * l.wob * .3), l.rgb, .95);
  for (const q of view) for (const s of q.signs) if (seen(q.x0 + s.x * TILE, 60)) label(q.x0 + s.x * TILE + 8, q.y0 + q.floor(s.x) * TILE - 41, s.text, "#ffe9c0", 7.5);
  if (h && h.id === "chain" && lvOf("chook")) for (const q of view) for (const g of q.grips) if (g.ring && seen(g.x, 20, g.y)) drawRing(c, g);
  drawThings(c, seen, beat);
  for (const q of view) {
    for (const l of q.lifts) { draw(c, "props", "lift", l.px + l.w * 8, l.py, { sx: l.w * 16 / 48 }); lightAt(l.px + l.w * 8, l.py, 34, "110,235,225", .5); }
    const tiles = "tile-" + (AREAS[q.area].tiles || q.area), g = ART[tiles].ground;
    for (const k of q.cracks) if (!k.off) for (let y = k.y; y < k.y + k.h; y++) for (let x = k.x; x < k.x + k.w; x++) { c.drawImage(pics[tiles], g[0] + ((x * 16) % 128), g[1] + ((y * 16) % 128), 16, 16, q.x0 + x * 16, q.y0 + y * 16, 16, 16); draw(c, "props", "crack", q.x0 + x * 16, q.y0 + y * 16, { a: .55 + (3 - k.hp) * .2 }); }
  }
  if (G.locked) drawLocks(c, G.locked);
  if (ROOMS.hall.on && G.run) drawHatch(c);
  for (const z of G.zones) if (z.draw && !z.over) z.draw(c, z);
  for (const p of G.pets) if (!p.over) drawPet(c, p);
  for (const f of G.foes) if (seen(f.x, 160)) drawFoe(c, f);
  if (!h.gone) drawHero(c, h);
  for (const b of G.bits) if (!b.glow) { c.fillStyle = b.color; c.globalAlpha = clamp((b.life - b.t) * 5, 0, 1); c.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size); }
  c.globalAlpha = 1;
  for (const q of view) for (const d of q.front) if (seen(q.x0 + d.x * TILE, 60)) draw(c, "props", d.pic, q.x0 + d.x * TILE, q.y1 - 4 + ((d.x * 7) % 5));

  // 빛: 어두운 판에 불빛을 더한 다음 곱한다
  for (const s of G.shots) if (s.light && !(s.wait > 0)) lightAt(s.x, s.y, s.light[1], s.light[0], .8);
  for (const f of G.fx) if (f.light) lightAt(f.x, f.y, f.light[1] * 1.6, f.light[0], 1 - f.t / f.dur);
  for (const z of G.zones) if (z.light) lightAt(z.x, z.y - z.h / 2, z.light[1], z.light[0], .8);
  for (const l of G.loot) if (l.kind === "shard") lightAt(l.x, l.y, 15, "110,235,225", .7);
  // 어두운 방에서도 적이 잘 보이게 옅은 빛을 준다
  for (const f of G.foes) if (!f.dead && !f.hide && f.kind !== "dummy" && seen(f.x, 60)) lightAt(f.x, midY(f), f.boss ? 100 : 46, "255,232,210", f.boss ? .5 : .42);
  if (h && !h.dead) lightAt(h.x, h.y - 18, h.soul ? 80 : 92, h.soul ? "120,240,232" : h.c.light, h.soul ? .9 : .5);
  sc.setTransform(1, 0, 0, 1, 0, 0);
  sc.globalCompositeOperation = "source-over";
  sc.fillStyle = G.scene > 0 && G.dim ? "rgb(40,34,60)" : ambient(AREAS[r.area].dark);
  sc.fillRect(0, 0, w, VIEW_H);
  if (!(G.scene > 0 && G.dim) && view.some((q) => q.area !== r.area)) blendAreas(view, cx, cy);
  sc.globalCompositeOperation = "lighter";
  sc.translate(-cx, -cy);
  for (const [x, y, rr, rgb, a] of G.lights) if (rr > 1 && seen(x, rr)) glow(sc, x, y, rr, rgb, a);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "multiply";
  c.drawImage(shade, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.translate(-cx, -cy);

  // 불빛 둘레가 은은하게 번지게
  c.globalCompositeOperation = "lighter";
  if (saved.set.flash) for (const q of view) for (const l of q.lamps) if (seen(l.x, 60, l.y)) glow(c, l.x, l.y, l.r * .42, l.rgb, .16 + Math.sin(G.t * 11 + l.seed) * .02);
  c.globalCompositeOperation = "source-over";
  flairDraw(c, cx, cy); // 적의 예고 표시(zone)와 총알보다 아래에 그린다
  for (const z of G.zones) if (z.draw && z.over) z.draw(c, z);
  for (const p of G.pets) if (p.over) drawPet(c, p);
  for (const l of G.loot) draw(c, "props", l.kind === "heart" ? "heart" : "shard" + (Math.floor(G.t * 10 + l.x) % 4), l.x, l.y);
  for (const s of G.shots) if (!(s.wait > 0) && seen(s.x)) drawShot(c, s);
  for (const f of G.fx) if (seen(f.x, 120)) drawFx(c, f);
  if (h && !h.dead) drawHeroOver(c, h);
  for (const f of G.foes) if (seen(f.x, 100)) drawFoeOver(c, f);
  for (const b of G.bits) if (b.glow) { c.fillStyle = b.color; c.globalAlpha = clamp((b.life - b.t) * 5, 0, 1); c.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size); }
  c.globalAlpha = 1;
  if (G.paint) G.paint(c, cx, cy);
  drawWay(c, cx, cy, w);
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (G.slow > 0) { c.fillStyle = "rgba(60,110,220,.13)"; c.fillRect(0, 0, w, VIEW_H); }
  if (G.redT > 0) { c.fillStyle = `rgba(200,20,40,${.22 * G.redT})`; c.fillRect(0, 0, w, VIEW_H); }
  if (G.white > 0) { c.fillStyle = `rgba(255,255,255,${clamp(G.white, 0, 1)})`; c.fillRect(0, 0, w, VIEW_H); }
  if (G.fade > 0) { c.fillStyle = `rgba(4,3,8,${clamp(G.fade, 0, 1)})`; c.fillRect(0, 0, w, VIEW_H); }
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(low, 0, 0, screen.width, screen.height);
  drawTexts(cx, cy);
}

// 구역마다 다른 어둠의 빛깔이 경계에서 부드럽게 섞이게 한다: 32점을 한 점으로 줄여 칠하고 늘려서 덮는다
let small, smallC;
function blendAreas(view, cx, cy) {
  const n = 32, ox = Math.floor(cx / n) * n - n, oy = Math.floor(cy / n) * n - n;
  if (!small) [small, smallC] = canvasOf(24, 13);
  smallC.fillStyle = ambient(AREAS[G.room.area].dark);
  smallC.fillRect(0, 0, 24, 13);
  for (const q of view) { smallC.fillStyle = ambient(AREAS[q.area].dark); smallC.fillRect((q.x0 - ox) / n, (q.y0 - oy) / n, q.px / n, q.py / n); }
  sc.imageSmoothingEnabled = true;
  sc.drawImage(small, ox - cx, oy - cy, 24 * n, 13 * n);
}

// 설정의 화면 밝기만큼 어둠을 걷어 낸다
const ambients = {};
function ambient(rgb) {
  const key = rgb + saved.set.bright;
  return ambients[key] || (ambients[key] = "rgb(" + rgb.match(/\d+/g).map((v) => Math.round(+v + (255 - v) * saved.set.bright * .55)).join() + ")");
}

// ---- 길 안내 ---- 지도에서 고른 방(run.way)까지, 이 방에서는 어느 쪽으로 가야 하는지
// 아직 안 부순 금 간 벽에 가려진 문인가
function walled(r, d) {
  const hit = (q, k) => k && q.cracks.length && !(G.run && G.run.crack[q.id]) && q.cracks.some((c) => Math.floor(c.y / ROWS) === k.cy && (k.side === "R" ? c.x > k.cx * COLS + 27 : k.side === "L" && c.x < k.cx * COLS + 12));
  return hit(r, d) || hit(ROOMS[d.to], ROOMS[d.to].doors.find((k) => k.to === r.id));
}
// 지금 방에서 다른 방들까지의 길. 가 본 방만 지나간다. { 방: { far, first: 처음 나갈 문 } }
function pathsFrom(id) {
  const run = G.run, got = { [id]: { far: 0, first: null } }, done = new Set();
  for (;;) {
    let now = null;
    for (const k in got) if (!done.has(k) && (now === null || got[k].far < got[now].far)) now = k;
    if (now === null) return got;
    done.add(now);
    if (now !== id && !run.seen[now]) continue;
    for (const d of ROOMS[now].doors) {
      if (d.to === "t1" && now === "hall" && !towerOpen()) continue;
      const far = got[now].far + 1 + (walled(ROOMS[now], d) ? 50 : 0);
      if (!got[d.to] || far < got[d.to].far) got[d.to] = { far, first: got[now].first || d };
    }
  }
}
// 길잡이: 가까운 안 가 본 방부터, 우두머리의 방은 둘레를 다 본 다음에, 그것도 없으면 남은 상자로
function nextRoom(got) {
  const run = G.run, want = (id) => { const r = ROOMS[id]; if (id === "gate") return null; if (r.den && !run.beat[r.den] && (r.boss || !run.seen[id])) return 4; if (!run.seen[id]) return 0; return r.things.some((t) => t.kind === "chest" && !run.open[t.id]) || (r.waves && !run.open[id + ":arena"]) ? 30 : null; };
  let best = null, cost = 50;
  for (const id in got) {
    const w = id === G.room.id ? null : want(id), far = got[id].far + (G.room.area === "hall" || ROOMS[id].area === G.room.area ? 0 : 8); // 한 구역을 마친 다음에 다른 구역으로
    if (w !== null && far + w < cost) { cost = far + w; best = id; }
  }
  return best;
}
function wayPoint() {
  const run = G.run, r = G.room;
  if (!run || !(run.way || run.guide) || G.mode !== "play" || G.boss || G.locked) return null;
  if (G.wayRoom === r.id + run.way + run.guide && Math.abs(G.t - G.wayT) < .3) return G.wayAt;
  G.wayRoom = r.id + run.way + run.guide;
  G.wayT = G.t;
  const got = pathsFrom(r.id), to = run.way || nextRoom(got), one = to && to !== r.id && got[to] && got[to].first;
  if (!one) return (G.wayAt = null);
  const x = r.x0 + (one.cx * COLS + 20) * TILE, y = r.y0 + one.cy * VIEW_H + 204;
  return (G.wayAt = one.side === "L" ? { x: r.x0 + 22, y, dir: "L" } : one.side === "R" ? { x: r.x1 - 22, y, dir: "R" } : one.side === "U" ? { x, y: r.y0 + 44, dir: "U" } : { x, y: r.y1 - 66, dir: "D" });
}
function drawWay(c, cx, cy, w) {
  if (G.scene > 0 || !G.hero || G.hero.dead) return;
  const p = wayPoint();
  if (p) arrow(c, cx, cy, w, p, "#ffe070", "255,224,112");
  // 문이 잠긴 싸움에서 남은 적이 화면 밖에 있으면 빨간 화살표로
  if (!G.locked) return;
  const live = G.foes.filter((f) => !f.dead && !f.hide && !(f.charm > 0) && f.room === G.locked);
  if (!live.length || live.length > 3 || live.some((f) => f.x > cx && f.x < cx + w && f.y > cy && midY(f) < cy + VIEW_H)) return;
  const f = live.reduce((a, b) => (Math.abs(a.x - G.hero.x) < Math.abs(b.x - G.hero.x) ? a : b));
  arrow(c, cx, cy, w, { x: f.x, y: midY(f), dir: "D" }, "#ff7a68", "255,110,90");
}
function arrow(c, cx, cy, w, p, color, rgb) {
  const x = clamp(p.x, cx + 18, cx + w - 18), y = clamp(p.y, cy + 66, cy + VIEW_H - 62), dx = p.x - x, dy = p.y - y;
  const dir = Math.abs(dx) < 4 && Math.abs(dy) < 4 ? p.dir : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : dy > 0 ? "D" : "U";
  const side = dir === "L" || dir === "R", s = dir === "L" || dir === "U" ? -1 : 1, bob = Math.round(Math.sin(G.t * 6) * 3) * s, X = Math.round(x) + (side ? bob : 0), Y = Math.round(y) + (side ? 0 : bob);
  glow(c, X, Y, 26, rgb, .4 + Math.sin(G.t * 6) * .12);
  // 점으로 찍은 세모: 테두리 먼저, 그 위에 색
  for (const [grow, col] of [[2, "#1a1026"], [0, color]]) { c.fillStyle = col; for (let i = -grow; i < 10 + grow; i++) { const half = Math.max(1, 10 - i + (grow ? 1 : 0)), k = (i - 4) * s; if (side) c.fillRect(X + k, Y - half, 1, half * 2); else c.fillRect(X - half, Y + k, half * 2, 1); } }
}

function drawTexts(cx, cy) {
  const k = G.view.k;
  sctx.textAlign = "center";
  sctx.lineJoin = "round";
  for (const t of G.labels.length ? [...G.labels, ...G.texts] : G.texts) {
    const p = t.t < .08 ? .6 + t.t * 8 : 1;
    sctx.globalAlpha = clamp((t.life - t.t) * 4, 0, 1);
    sctx.font = `800 ${t.size * k * p}px "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
    sctx.lineWidth = 2.6 * k;
    sctx.strokeStyle = "rgba(14,10,24,.92)";
    sctx.strokeText(t.text, (t.x - cx) * k, (t.y - cy) * k);
    sctx.fillStyle = t.color;
    sctx.fillText(t.text, (t.x - cx) * k, (t.y - cy) * k);
  }
  sctx.globalAlpha = 1;
}

function drawLocks(c, r) {
  for (const d of r.doors) {
    if (d.side === "L" || d.side === "R") barsV(c, d.side === "L" ? r.x0 + 16 : r.x1 - 32, r.y0 + d.cy * VIEW_H + d.top * TILE, (15 - d.top) * TILE);
    else barsH(c, r.x0 + d.cx * COLS * TILE + 288, d.side === "D" ? r.y1 - 48 : r.y0 + 16);
  }
}
function barsV(c, x, y, h) {
  for (let i = 0; i < 3; i++) { c.fillStyle = "#16161f"; c.fillRect(x + 1 + i * 5, y, 4, h); c.fillStyle = "#7c849c"; c.fillRect(x + 2 + i * 5, y, 2, h); }
  c.fillStyle = "#4c5268";
  for (let k = 14; k < h; k += 32) c.fillRect(x, y + k, 16, 3);
}
function barsH(c, x, y) { for (let i = 0; i < 2; i++) { c.fillStyle = "#16161f"; c.fillRect(x, y + 1 + i * 6, 64, 5); c.fillStyle = "#7c849c"; c.fillRect(x, y + 2 + i * 6, 64, 2); } }
// 왕의 탑으로 가는 천장 문: 잠겨 있으면 쇠창살로 막혀 있고, 얻은 열쇠는 그 옆의 제자리에서 빛난다
function drawHatch(c) {
  const r = ROOMS.hall, x = r.x0 + 288, y = r.y0 + 16, open = towerOpen();
  if (!open) { barsH(c, x, y); c.fillStyle = "#4c5268"; for (const k of [8, 30, 52]) c.fillRect(x + k, y, 4, 14); }
  Object.entries(TOWER_KEYS).forEach(([b, k], i) => {
    const on = !!G.run.beat[b], p = ART.icons[k.icon], X = x + 86 + i * 26, Y = y + 30;
    c.fillStyle = "#0d0a16"; c.fillRect(X - 11, Y - 11, 22, 22);
    c.fillStyle = on ? "#c79a4c" : "#4c5268"; for (const [a, d, w, h] of [[-11, -11, 22, 2], [-11, 9, 22, 2], [-11, -11, 2, 22], [9, -11, 2, 22]]) c.fillRect(X + a, Y + d, w, h);
    c.globalAlpha = on ? 1 : .2;
    c.drawImage(pics.icons, p[0] * 24, p[1] * 24, 24, 24, X - 9, Y - 9, 18, 18);
    c.globalAlpha = 1;
    if (on) lightAt(X, Y, 34, k.rgb, 1);
  });
  label(x + 112, y + 53, open ? "← 왕의 탑으로 올라가는 길" : `왕의 탑 · 열쇠 ${keysGot()}/3`, open ? "#ffe070" : "#d8c8e8", 7.5);
}

function drawFx(c, f) {
  if (f.draw) { f.draw(c, f); return; }
  const i = f.n ? Math.min(f.n - 1, Math.floor(f.t / f.dur * f.n)) : "", k = f.t / f.dur;
  const s = (f.s || 1) * (f.grow ? Math.min(1, k * 3) : 1);
  draw(c, f.sheet, f.base + i, f.follow ? f.follow.x + f.x : f.x, f.follow ? f.follow.y + f.y : f.y, { flip: f.flip, rot: (f.rot || 0) + (f.spin || 0) * f.t, s, a: f.a !== undefined ? f.a : f.n ? undefined : clamp((1 - k) * 3, 0, 1) });
}

function drawShot(c, s) {
  flairTrail(c, s);
  if (s.draw) { s.draw(c, s); return; }
  const n = s.n > 1 ? Math.floor(s.t * s.fps) % s.n : s.n === 0 ? "" : s.frames ? Math.floor(s.t * s.fps) % s.frames : "";
  const rot = s.spin ? s.t * s.spin : s.noTurn ? 0 : Math.atan2(s.vy, s.vx);
  if (s.noTurn) draw(c, s.sheet || "fx", s.pic + n, s.x, s.y, { flip: s.vx < 0, s: s.s || 1 });
  else if (s.vx < 0 && s.keepUp) draw(c, s.sheet || "fx", s.pic + n, s.x, s.y, { flip: true, rot: rot + Math.PI, s: s.s || 1 });
  else draw(c, s.sheet || "fx", s.pic + n, s.x, s.y, { rot, s: s.s || 1 });
}

// 너구리 상인: 가게 안에 서 있고, 앞 판자가 다리를 가린다
function drawStall(c, x, y, beat) {
  const q = ART.props.stall;
  draw(c, "props", "merchant" + (beat >> 1) % 4, x + 2, y - 12);
  c.drawImage(pics.props, q[0], q[1] + 104, q[2], q[3] - 104, x + q[4], y + q[5] + 104, q[2], q[3] - 104);
  lightAt(x, y - 66, 105, "255,180,110", .9);
}

function drawThings(c, seen, beat) {
  for (const t of G.things) {
    if (t.off || !seen(t.px, 90, t.py)) continue;
    if (t.kind === "chest") { draw(c, "props", (t.big ? "bigchest" : "chest") + (t.open ? 1 : 0), t.px, t.py); if (!t.open) { lightAt(t.px, t.py - 12, 42 + Math.sin(G.t * 3) * 5, t.big ? "120,235,230" : "255,205,120", .8); if (Math.random() < .03) bits(t.px, t.py - 18, 1, { rx: 14, color: t.big ? "#90f4e8" : "#ffe890", v: 8, vy: -16, g: -10, life: .9, glow: true }); } }
    else if (t.kind === "pot") draw(c, "props", t.pic, t.px, t.py);
    else if (t.kind === "spring") draw(c, "props", "spring" + (t.push > 0 ? 1 : 0), t.px, t.py);
    else if (t.kind === "rest") { draw(c, "props", "fire" + beat % 4, t.px, t.py); lightAt(t.px, t.py - 40, 140 + Math.sin(G.t * 5) * 5, "110,235,225", 1); if (Math.random() < .08) bits(t.px, t.py - 50, 1, { rx: 9, color: ["#90f4e8", "#ffffff"], v: 6, vy: -34, g: -20, life: 1.2, glow: true }); }
    else if (t.kind === "shop") drawStall(c, t.px, t.py, beat);
    else if (t.kind === "body") drawBody(c, t);
    else if (t.kind === "ore") { draw(c, "extra", "ore", t.px, t.py + 1); lightAt(t.px, t.py - 10, 40 + Math.sin(G.t * 3) * 6, "190,215,255", .9); if (Math.random() < .05) bits(t.px, t.py - 10, 1, { rx: 10, color: "#ffffff", v: 6, vy: -18, g: -10, life: .8, glow: true }); }
  }
}
