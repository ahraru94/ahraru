// 주인공: 움직이기, 공격, 맞기, 그리기
"use strict";

function newRun(who, diff) {
  return { who, diff: diff || saved.set.diff, dens: pickDens(), seed: Math.floor(Math.random() * 1e6), skills: [{ id: CHARS[who].skills[0], lv: 1 }], potions: 3, potMax: 3, shards: 0, hpUp: 0, rest: "hall", lit: { hall: 1 }, open: {}, beat: {}, clear: {}, crack: {}, seen: {}, dead: {}, told: {}, evo: false, guide: (diff || saved.set.diff) === "easy", time: 0, deaths: 0, kills: 0, grow: 0, picks: 0 };
}

function newHero(id) {
  const c = CHARS[id];
  return { id, c, x: 0, y: 0, vx: 0, vy: 0, hw: 5, h: 26, face: 1, ground: false, t: 0, runT: 0, coyote: 0, jumps: 1, dashN: c.dash.n, dashCd: 0, dashRe: 0, inv: 0, hurtT: 0, drop: 0, calm: 9, hp: 1, max: 1, atk: 1, critRate: .06, shield: 0, shieldT: 0, sand: 0, guard: 0, potT: 0, cds: {}, atkS: null, combo: 0, comboT: 0, move: null, pose: null, ghosts: [], shots: 0, frenzy: 0, frenzyT: 0, buff: {}, dead: false, combos: new Set() };
}

// 스킬이나 강화가 바뀔 때마다 능력치를 다시 센다
function recount(full) {
  const h = G.hero, r = G.run, c = h.c, old = h.max;
  h.combos = new Set(combosFor(h.id).filter((k) => !k.evo && k.need.every((n) => lvOf(n))).map((k) => k.id));
  h.max = Math.round(c.hp * (r.evo ? 1.25 : 1) * ultUp() * (lvOf("fstitch") ? 1.05 + .05 * lvOf("fstitch") : 1) + r.hpUp);
  h.atk = c.atk * (r.evo ? 1.22 : 1) * ultUp() * (1 + (r.atkUp || 0));
  h.critRate = .06 + (r.evo ? .04 : 0) + (ultOpen() ? .04 : 0);
  if (full) h.hp = h.max; else h.hp = Math.min(h.max, h.hp + Math.max(0, h.max - old));
  hudDirty(true);
}
const lvOf = (id) => { const s = G.run && G.run.skills.find((k) => k.id === id); return s ? s.lv : 0; };
const hasCombo = (id) => G.hero.combos && G.hero.combos.has(id);
const myHands = () => (G.run ? G.run.skills.filter((s) => SKILLS[s.id].kind === "hand") : []);
const myAutos = () => (G.run ? G.run.skills.filter((s) => SKILLS[s.id].kind === "auto") : []);

// 구역 우두머리를 이길 때마다 기본 공격이 세진다 (스킬이 늘어도 손으로 때리는 맛이 남게)
const HIT_UP = .5, hitUp = () => 1 + HIT_UP * (G.run ? ["warden", "vine", "wizard"].filter((b) => G.run.beat[b]).length : 0);

// 영혼들의 응원: 같은 우두머리에게 두 번 넘게 지면, 이길 때까지 한 번에 6%씩(30%까지) 세지고 덜 아프다
const cheer = () => { const c = G.run && G.run.cheer; return c && c.n > 1 && G.room && G.room.id === c.room && !G.run.beat[G.room.boss] ? Math.min(5, c.n - 1) * .06 : 0; };

// 지금 때리면 얼마나 세질까
function heroPower(f, o) {
  const h = G.hero, b = h.buff;
  let k = (1 + cheer()) * powerK(f);
  if (h.id === "gumiho") k *= 1 + .03 * Math.min(9, G.run.skills.length);
  if (h.id === "dokkaebi" && G.run.evo) k *= 1 + G.run.grow / 100;
  const will = lvOf("kwill");
  if (will && (b.will > 0 || h.hp < h.max / 2)) k *= 1.3 + .1 * will;
  if (b.howl > 0) k *= 1.3;
  if (b.charge > 0) k *= 1.3;
  if (f.wet > 0) k *= 1.2;
  if (f.dots && f.dots.bleed && f.dots.bleed.t > 0) k *= 1.12 + .02 * lvOf("wbleed");
  if (f.quick > 0 && hasCombo("tomb")) k *= 1.4;
  if (o.kind === "dot" && hasCombo("thorngarden") && o.poison) k *= 1.6;
  if (o.kind === "hit") k *= hitUp();
  if (o.kind === "hit" && h.ghat) { k *= 2; h.ghatUsed = true; }
  return k;
}
const haste = () => { const h = G.hero; return 1 + (h.id === "werewolf" ? (G.run.evo ? 5 : h.frenzyT > 0 ? h.frenzy : 0) * .06 : 0) + (h.buff.moon > 0 ? .45 : 0) + (ultOpen() ? .05 : 0); };

function healHero(n, quiet) {
  const h = G.hero;
  if (h.dead || n <= 0) return;
  const was = h.hp;
  h.hp = Math.min(h.max, h.hp + n);
  if (!quiet && h.hp > was) { say(h.x, h.y - 40, "+" + Math.round(h.hp - was), "#90f0a0"); bits(h.x, h.y - 14, 6, { color: ["#90f0a0", "#ffffff"], v: 20, vy: -30, g: -30, rx: 8, ry: 10, life: .7, glow: true }); }
  hudDirty();
}
// 피해의 일부만큼 되찾기 (한 번에 너무 많이 차지 않게)
function leech(v, k) { const h = G.hero; h.hp = Math.min(h.max, h.hp + Math.min(v * k, h.max * .04)); if (h.id === "vampire") ultGain(Math.min(v * k, h.max * .04)); hudDirty(); }

// ---- 맞기 ----
function hurtHero(dmg, fromX, o = {}) {
  const h = G.hero, r = G.run;
  if (h.dead || h.soul || G.scene > 0 || G.mode === "lobby") return "none";
  const dir = Math.sign(h.x - fromX) || -h.face;
  if (h.inv > 0 || h.buff.hide > 0) {
    if (h.dashing && !h.dodged) { h.dodged = true; say(h.x, h.y - 36, "회피!", "#a4f2f2"); h.dashRe += .4; }
    return "dodge";
  }
  if (h.move && h.move.block && dir !== h.face) { sfx("block"); fx("steel-hit", h.x + h.face * 14, h.y - 18, { dur: .2, s: 1.4 }); h.inv = .15; return "block"; }
  if (h.id === "knight" && h.guard <= 0 && !o.spike) {
    h.guard = r && r.evo ? 4 : 6;
    h.inv = .45;
    h.buff.will = 3;
    sfx("block");
    say(h.x, h.y - 38, "막았어요!", "#d0ecfc");
    fx("bubble-" + (r && r.evo ? "gold" : "ice"), h.x, h.y - 18, { n: 0, dur: .3 });
    if (r && r.evo) healHero(h.max * .03);
    ultGain(1);
    return "block";
  }
  const run = r || newRun("knight");
  let v = dmg * DIFFS[run.diff].hurt * (1 - cheer()) * rnd(.95, 1.05);
  const thorn = lvOf("thornmail");
  if (thorn) v *= .92 - .03 * (thorn - 1);
  if (h.id === "franken") v *= .85;
  v *= guardK();
  if (G.mode === "tuto") v = Math.min(v, h.hp - 1, 8);
  v = Math.max(1, Math.round(v));
  if (thorn) { hitCircle(h.x, h.y - 16, 58, SKILLS.thornmail.d * skillPower(thorn), { kind: "skill", push: 130 }); fx("ring-green", h.x, h.y - 2, { n: 0, dur: .3, s: 1.3 }); }
  if (hasCombo("thorngarden")) thornBurst();
  if (h.sand > 0 || h.shield > 0) {
    const a = Math.min(h.shield, v);
    h.shield -= a;
    let rest = v - a;
    const s = Math.min(h.sand, rest);
    h.sand -= s;
    if (h.id === "sandman") ultGain(s);
    rest -= s;
    if (G.t - (h.blockT || -9) > 1.2) { h.blockT = G.t; say(h.x, h.y - 36, "막았어요", "#a4d8ff"); }
    if (rest <= 0) { h.inv = .35; h.calm = 0; sfx("block"); hudDirty(); return "hit"; }
    v = rest;
  }
  h.hp -= v;
  h.calm = 0;
  h.inv = .85;
  G.redT = .8;
  say(h.x, h.y - 36, "-" + v, "#ff7a70", { size: 10 });
  sfx("hurt");
  shake(4);
  hitStop(.06);
  if (h.id !== "franken" && !(h.buff.giant > 0) && !(h.move && h.move.steady)) { h.hurtT = .2; h.vx = dir * 150; h.vy = -140; h.atkS = null; if (h.move && h.move.end) h.move.end(true); h.move = null; h.dashing = false; }
  if (r) r.hurt = (r.hurt || 0) + v;
  if (h.hp <= 0) dieHero(dir);
  hudDirty();
  return "hit";
}

function dieHero(dir) {
  const h = G.hero, r = G.run;
  if (hasCombo("spiritwood") && !(h.cds.wood > 0)) { h.cds.wood = 60; h.hp = h.max * .25; h.inv = 1.6; sfx("heal"); boom("green", h.x, h.y - 16, 1.4); say(h.x, h.y - 44, "정령이 지켜 줬어요!", "#c0f078", { life: 1.4 }); return; }
  if (h.id === "zombie" && !h.revived) {
    h.revived = true;
    h.reviveT = 90;
    h.hp = h.max * .5;
    h.inv = 2.2;
    G.scene = .7;
    sfx("evolve");
    boom("green", h.x, h.y - 14, 1.6);
    hitCircle(h.x, h.y - 16, 90, 3, { kind: "skill", push: 240, stun: 1 });
    say(h.x, h.y - 44, "다시 일어났어요!", "#c0f078", { life: 1.6, size: 10 });
    return;
  }
  h.hp = 0;
  h.dead = true;
  h.deadT = 0;
  h.vx = dir * 170;
  h.vy = -210;
  h.move = h.atkS = null;
  h.shield = h.sand = 0;
  r.deaths++;
  if (G.room.boss && !r.beat[G.room.boss]) r.cheer = { room: G.room.id, n: r.cheer && r.cheer.room === G.room.id ? r.cheer.n + 1 : 1 };
  sfx("die");
  shake(8);
  G.stop = .16;
  playSong(null);
  writeSave();
}

// ---- 움직이기 ----
function updateHero(dt) {
  const h = G.hero;
  if (h.soul) return updateSoul(h, dt);
  h.t += dt;
  G.redT = Math.max(0, (G.redT || 0) - dt * 3);
  G.white = Math.max(0, (G.white || 0) - dt * 2.5);
  for (const k of ["inv", "hurtT", "drop", "dashCd", "comboT", "guard", "shieldT", "frenzyT", "potT"]) h[k] = Math.max(0, h[k] - dt);
  for (const k in h.buff) h.buff[k] = Math.max(0, h.buff[k] - dt);
  for (const g of h.ghosts) g.t -= dt;
  h.ghosts = h.ghosts.filter((g) => g.t > 0);
  h.calm += dt;
  if (h.shieldT <= 0) h.shield = 0;
  if (h.pose && (h.pose.t -= dt) <= 0) h.pose = null;
  const r = G.room;
  if (h.dead) {
    h.deadT += dt;
    h.vy += 900 * dt;
    if (h.ground) h.vx = near0(h.vx, 500 * dt);
    moveBody(h, dt);
    h.x = clamp(h.x, r.x0 + 14, r.x1 - 14); // 옆방으로 미끄러져 나가지 않게
    if (h.deadT > 1.5 && !G.askedDeath) { G.askedDeath = true; openDeath(); }
    return;
  }
  if (saved.set.autoPot && G.run && h.hp < h.max * .3 && G.run.potions > 0 && !(h.potT > 0)) { h.potT = 1.2; drinkPotion(); }
  tickBody(h, dt);
  if (h.pullTo) {
    // 갈고리에 걸려 끌려간다
    const p = h.pullTo;
    p.t -= dt;
    h.vx = clamp((p.x - h.x) * 9, -520, 520);
    h.vy = 0;
    moveBody(h, dt);
    if (p.t <= 0) h.pullTo = null;
    return;
  }
  const lock = h.hurtT > 0;
  if (h.ground) { h.coyote = .1; h.jumps = 1; } else h.coyote = Math.max(0, h.coyote - dt);
  const most = h.c.dash.n + (h.id === "assassin" && G.run && G.run.evo ? 1 : 0);
  if (h.dashN < most && !h.dashing && (h.dashRe += dt * haste()) >= h.c.dash.cd) { h.dashRe = 0; h.dashN = most; }
  const ix = (held("right") ? 1 : 0) - (held("left") ? 1 : 0);

  if (!lock) {
    if (wants("dash") && h.dashCd <= 0 && h.dashN > 0 && !(h.move && !h.dashing) && took("dash")) startDash(ix);
    for (let i = 0; i < 3; i++) if (wants("s" + i) && !(h.move && !h.dashing) && took("s" + i)) useHand(i);
    if (took("ult")) useUlt();
    if (took("potion")) drinkPotion();
    chainClick(h);
  }
  if (h.move) {
    const m = h.move;
    m.t -= dt;
    if (m.vx !== undefined) h.vx = m.vx;
    if (m.vy !== undefined) h.vy = m.vy; else h.vy += 1100 * dt;
    if (m.inv) h.inv = Math.max(h.inv, .06);
    moveBody(h, dt);
    if (m.each) m.each(dt);
    if (h.move === m && (m.t <= 0 || (m.stopWall && h.wall))) { h.move = null; h.dashing = false; if (m.vy !== undefined && !m.keep) h.vy = 0; if (!m.keep) h.vx *= .45; if (m.end) m.end(); }
  } else {
    // 걷기
    let top = h.c.spd * haste() * (h.buff.slow > 0 ? .55 : 1), acc = h.ground ? 1500 : 1050;
    if (h.atkS) top *= h.ground ? (h.c.ranged ? .5 : .32) : .85;
    if (!lock) {
      h.vx = ix ? toward(h.vx, ix * top, acc * dt) : near0(h.vx, (h.ground ? 1500 : 600) * dt);
      if (ix && !h.atkS) h.face = ix;
      // 아래로 내려가기
      if (h.ground && held("down") && (h.t > (h.downT || 0) || wants("jump")) && onPlat(h)) { took("jump"); h.drop = .16; h.ground = false; h.coyote = 0; h.y += 1; h.downT = h.t + .3; }
      if (wants("jump")) {
        if (h.coyote > 0 && !held("down")) { took("jump"); h.vy = -400; h.coyote = 0; h.ground = false; h.cut = true; sfx("jump"); fx("dust", h.x, h.y, { dur: .22, s: .8 }); }
        else if (h.jumps > 0 && h.coyote <= 0) { took("jump"); h.jumps--; h.vy = -365; h.cut = true; sfx("jump2"); fx("dust", h.x, h.y, { dur: .22, s: .8 }); bits(h.x, h.y, 6, { color: ["#d0ecfc", "#ffffff"], v: 40, g: 60, life: .35 }); }
      }
      if (h.cut && h.vy < -130 && !held("jump")) h.vy = lerp(h.vy, -110, .5);
      if (h.vy >= 0) h.cut = false;
    }
    h.vy = Math.min(h.vy + (h.vy > 0 ? 1180 : 1100) * dt, 470);
    if (h.atkS && !h.ground && h.vy > 40) h.vy = Math.max(40, h.vy - 1500 * dt);
    const vy = h.vy;
    moveBody(h, dt);
    if (h.landed && vy > 180) { sfx("land"); fx("dust", h.x, h.y, { dur: .24, s: .8 }); }
    if (!lock) updateAttack(h, dt, ix);
  }
  rideLifts(h);
  // 가시
  if (touchSpike(h)) { const was = h.hp; if (hurtHero(h.max * .1, h.x + h.face, { spike: true }) !== "dodge" || was !== h.hp) { h.vy = -330; h.jumps = 1; } }
  if (h.ground && Math.abs(h.vx) > 30) { const was = Math.floor(h.runT * 2); h.runT += dt * Math.abs(h.vx) / 62; if (Math.floor(h.runT * 2) !== was) sfx("step"); } else if (h.ground) h.runT = 0;
  updateSkills(dt);
}

// 아래로 내려갈 수 있는 발판 위인지. 몸이 단단한 바닥에 조금 걸쳐 있으면 옆으로 살짝 비켜 준다
function onPlat(h) {
  if (h.lift) return true;
  const ty = Math.floor((h.y + 2) / TILE);
  const fits = (x) => {
    let plat = false;
    for (let tx = Math.floor((x - h.hw + 1) / TILE); tx <= Math.floor((x + h.hw - 1) / TILE); tx++) { const v = WORLD.at(tx, ty); if (v === SOLID || v === SPIKE) return false; if (v === PLAT) plat = true; }
    return plat;
  };
  for (let d = 0; d <= 12; d += 2) for (const s of d ? [d, -d] : [0]) if (fits(h.x + s)) { h.x += s; return true; }
  return false;
}
function touchSpike(h) {
  const ty = Math.floor((h.y - 3) / TILE);
  for (let tx = Math.floor((h.x - h.hw + 3) / TILE); tx <= Math.floor((h.x + h.hw - 3) / TILE); tx++) if (WORLD.at(tx, ty) === SPIKE) return true;
  return false;
}
function rideLifts(h) {
  h.lift = null;
  if (h.vy < 0 || h.drop > 0) return;
  for (const r of G.parts) for (const l of r.lifts) if (h.x > l.px - 3 && h.x < l.px + l.w * TILE + 3 && h.y > l.py - 5 - Math.max(0, -l.dy) && h.y < l.py + 8 + Math.max(0, l.dy)) { h.y = l.py; h.vy = 0; h.ground = true; h.x += l.dx; h.lift = l; }
}

function startDash(ix) {
  const h = G.hero, d = h.c.dash;
  if (ix) h.face = ix;
  h.atkS = null;
  h.dashN--;
  h.dashRe = 0;
  h.dashCd = d.t + .08;
  h.dashing = true;
  h.dodged = false;
  h.dashShot = 1.2;
  sfx("dash");
  fx("dust", h.x - h.face * 6, h.y, { dur: .26 });
  const from = { x: h.x, y: h.y };
  h.move = { t: d.t, vx: h.face * d.v, vy: 0, inv: true, pose: "dash", each: () => { if (h.ghosts.length < 6 && (h.ghosts.length === 0 || Math.abs(h.x - h.ghosts[h.ghosts.length - 1].x) > 16)) addGhost(h, h.c.light); onDashing(from); }, end: () => onDashEnd(from) };
}
function addGhost(h, rgb) { h.ghosts.push({ x: h.x, y: h.y, frame: heroFrame(h), face: h.face, t: .24, rgb }); }

function drinkPotion() {
  const h = G.hero, r = G.run;
  if (!r) return;
  if (r.potions <= 0) { sfx("no"); say(h.x, h.y - 38, "물약이 없어요", "#d8c8e0"); return; }
  if (h.hp >= h.max) { say(h.x, h.y - 38, "체력이 가득해요", "#d8c8e0"); return; }
  r.potions--;
  sfx("potion");
  healHero(h.max * (.4 + (lvOf("lifeleaf") ? .1 : 0)));
  fx("ring-green", h.x, h.y - 2, { n: 0, dur: .4 });
  if (G.onPotion) G.onPotion();
}

// ---- 공격 ----
function updateAttack(h, dt, ix) {
  h.dashShot = Math.max(0, (h.dashShot || 0) - dt);
  const press = took("attack") || (saved.set.hold && held("attack"));
  let a = h.atkS;
  if (a) {
    a.t += dt * haste();
    if (!a.done && a.t >= a.s.hit) { a.done = true; doHit(h, a); }
    if (a.s.twice && a.done && !a.two && a.t >= a.s.hit + .08) { a.two = true; doHit(h, a); }
    if (press) a.more = true;
    if (a.done && a.more && a.t > a.s.t * .72) { h.combo = (a.i + 1) % h.c.steps.length; h.atkS = a = null; }
    else if (a.t >= a.s.t) { h.combo = (a.i + 1) % h.c.steps.length; h.comboT = .35; h.atkS = null; return; }
    else return;
  } else if (!press) return;
  if (!h.comboT && !h.lastAtk) h.combo = 0;
  if (h.t - (h.lastAtk || 0) > .75) h.combo = 0;
  h.lastAtk = h.t;
  const at = chainAim(h, true);
  if (at) { if (Math.abs(at.x - h.x) > 4) h.face = Math.sign(at.x - h.x); }
  else if (ix) h.face = ix;
  else if (saved.set.aim && !h.c.ranged) { const f = nearFoe(h.x, h.y - 16, 62); if (f && Math.abs(f.x - h.x) > 6) h.face = Math.sign(f.x - h.x); }
  const s = h.c.steps[h.combo];
  h.atkS = { s, i: h.combo, t: 0, done: false, at };
  if (s.step && h.ground) h.vx = h.face * s.step * 2.2;
  sfx(s.snd);
}

const faceBox = (h, b, s = 1) => (h.face > 0 ? [h.x + b[0] * s, h.y + b[1] * s, h.x + b[2] * s, h.y + b[3]] : [h.x - b[2] * s, h.y + b[1] * s, h.x - b[0] * s, h.y + b[3]]);

function doHit(h, a) {
  const s = a.s, tone = G.run && G.run.evo ? h.c.evoCol : h.c.col, col = ART.fx[tone + "-s00"] ? tone : "soul", big = h.s || 1;
  h.ghatUsed = false;
  h.shots++;
  flairSwing(h, a);
  G.basic = true;
  const slant = a.at && Math.abs(a.at.y - h.y + 17) > Math.abs(a.at.x - h.x) * .36;
  if (slant) chainHit(h, a, col); // 거의 옆으로 겨눴으면 원래 공격이 그대로 닿는다
  else if (s.box) {
    const fxs = (s.s || 1) * big;
    if (s.fx === "cl") fx((tone === "ice" ? "ice" : "red") + "-cl", h.x, h.y, { dur: .17, flip: h.face < 0, s: fxs, rot: s.up ? -.7 * h.face : 0 });
    else if (s.fx) fx(col + "-" + s.fx, h.x, h.y, { n: s.fx === "th" ? 3 : 4, dur: .17, flip: h.face < 0, s: fxs, a: a.two ? .7 : undefined });
    if (s.fist) { const y = h.y - 17 * (s.fist > 1 ? 1.15 : 1); fx("fist", h.x + h.face * 18, y, { n: 0, dur: .2, s: s.fist, flip: h.face < 0, vx: h.face * 190 }); bits(h.x + h.face * 40, y, 6, { color: ["#e6c488", "#c4965a"], v: 60 }); }
    if (s.chain) G.fx.push({ t: 0, dur: .15, x: h.x, y: h.y, draw: (c, f) => { const k = Math.sin(Math.min(1, f.t / f.dur * 1.2) * Math.PI / 2); chainLine(c, h.x + h.face * 8, h.y - 15, h.x + h.face * (10 + s.chain * k), h.y - 13 - (a.i === 0 ? 14 * (1 - k) : a.i === 1 ? -4 : 0)); } });
    const n = hitBox(faceBox(h, s.box, big), s.dmg, { kind: "hit", push: s.push, lift: s.big ? 90 : 0, big: s.big });
    if (s.quake) { shake(3 * s.quake + 1); fx("dust", h.x + h.face * 34, h.y, { dur: .3, s: 1.3 }); if (h.ground) { fx("steel-wave", h.x + h.face * 44, h.y, { n: 3, dur: .22, flip: h.face < 0 }); sfx("slam"); } }
    if (n && s.big) shake(2.5);
    attackExtra(h, a, col);
    if (h.id === "echo") echoWave(h, a);
  } else heroShot(h, s, 1, h.x, h.y, h.face);
  if (lvOf("shadow")) shadowCopy(h, a);
  if (h.ghatUsed || (h.ghat && !s.box)) { h.ghat = false; }
  h.dashShot = 0;
  G.basic = false;
  if (G.onAttack) G.onAttack();
}

// 활, 지팡이, 부채에서 날아가는 것
function heroShot(h, s, k, x, y, face, soft) {
  const col = G.run && G.run.evo ? h.c.evoCol : h.c.col, evo = G.run && G.run.evo;
  const ox = x + face * 14, oy = y - (h.c.id === "archer" ? 18 : 17);
  let ang = face > 0 ? 0 : Math.PI;
  if (saved.set.aim) {
    // 앞쪽의 가까운 적에게 살짝 맞춰 준다
    const f = nearFoe(ox + face * 90, oy, 170, (q) => (q.x - ox) * face > -4 && Math.abs(midY(q) - oy) < Math.abs(q.x - ox) * .95 + 14);
    if (f) ang = Math.atan2(midY(f) - oy, f.x - ox);
  }
  let dmg = s.dmg * k;
  if (h.id === "archer" && h.dashShot > 0 && !soft) { dmg *= 2; fx("gold-hit", ox, oy, { dur: .2, s: 1.2 }); }
  const go = (o) => { const v = o.v; shoot({ x: ox, y: oy, vx: Math.cos(ang + (o.off || 0)) * v, vy: Math.sin(ang + (o.off || 0)) * v, dmg, kind: soft ? "skill" : "hit", light: [h.c.light, 34], ...o }); };
  if (s.shot === "arrow") go({ pic: evo ? "arrow2" : "arrow", n: 0, v: 590, r: 7, life: .62 });
  else if (SHOTS2[s.shot]) SHOTS2[s.shot](go, !!s.big, dmg, evo);
  else if (s.shot === "arrow2") go({ pic: "arrow2", n: 0, v: 680, r: 9, life: .62, pierce: 3, s: 1.25, o: { big: true, push: 130 }, trail: "#ffe890" });
  else if (s.shot === "orb" || s.shot === "orb2") {
    const big = s.shot === "orb2", pic = evo ? "soulball" : "orb", offs = evo ? [-.24, 0, .24] : [0];
    for (const off of offs) go({ pic, n: 2, v: big ? 330 : 370, r: big ? 12 : 8, life: .95, home: 2.4, s: big ? 1.6 : 1, off, dmg: dmg * (evo ? .6 : 1), trail: evo ? "#90f4e8" : "#d0a0ff", end: (q) => { boom(evo ? "soul" : "violet", q.x, q.y, big ? .95 : .55); hitCircle(q.x, q.y, big ? 36 : 22, dmg * .3, { kind: "skill", push: 20, quiet: true }); } });
  } else if (s.shot === "ffire" || s.shot === "ffire3") for (const off of s.shot === "ffire" ? [0] : [-.3, 0, .3]) go({ pic: "ffire", n: 2, v: 330, r: 8, life: .85, home: 4, off, noTurn: true, trail: "#90d0ff", o: { push: 40 } });
  if (evo && h.id === "archer" && !soft) for (const off of [-.5, .5]) go({ pic: "spark", n: 0, v: 320, r: 6, life: 1.4, home: 8, homeAfter: .1, off, dmg: .4, kind: "skill", trail: "#ffe890", wall: false });
}

// 그림자 분신: 한 박자 뒤에 같은 공격을 한다
function shadowCopy(h, a) {
  const lv = lvOf("shadow"), at = { x: h.x - h.face * 13, y: h.y, face: h.face }, s = a.s, k = SKILLS.shadow.d + .08 * (lv - 1);
  later(.13, () => {
    const names = s.f.map((q) => q[0]);
    G.fx.push({ t: 0, dur: .24, x: at.x, y: at.y, draw: (c, f) => draw(c, h.id, (G.run.evo ? "e-" : "") + names[Math.min(names.length - 1, 1 + Math.floor(f.t / f.dur * (names.length - 1)))], at.x, at.y, { flip: at.face < 0, tint: "#4a2f90", a: .75 * (1 - f.t / f.dur) + .1 }) });
    if (s.box) {
      fx("dark-s0", at.x, at.y, { dur: .16, flip: at.face < 0, s: .9 });
      const b = faceBox(at, s.box);
      for (const f of G.foes) if (hittable(f) && inBox(f, b)) { hurtFoe(f, s.dmg * k, { kind: "skill", push: 20, dir: at.face, quiet: true }); if (hasCombo("shadowbolt")) skyBolt(f.x, f.y, .8); }
    } else {
      heroShot(h, s, k, at.x, at.y, at.face, true);
      if (hasCombo("shadowbolt")) { const f = nearFoe(at.x, at.y - 16, 260); if (f) skyBolt(f.x, f.y, .8); }
    }
  });
}

// ---- 그리기 ----
function heroFrame(h) {
  if (h.dead) return "dead" + (h.ground && h.deadT > .25 ? (h.deadT > .5 ? 2 : 1) : 0);
  if (h.pose) return h.pose.n;
  if (h.move && h.move.pose) return h.move.pose;
  if (h.hurtT > 0) return "hurt";
  if (h.atkS) { let t = h.atkS.t; for (const [n, d] of h.atkS.s.f) { if (t < d) return n; t -= d; } return h.atkS.s.f[h.atkS.s.f.length - 1][0]; }
  if (!h.ground && !(h.coyote > .06)) return h.vy < 20 ? "jump" : "fall";
  if (Math.abs(h.vx) > 24) return "run" + (Math.floor(h.runT * 4) % 8);
  return "idle" + (Math.floor(h.t * 5) % 4);
}

function drawHero(c, h) {
  if (!h) return;
  if (h.soul) return drawSoul(c, h);
  if (h.asBat) return;
  const evo = G.run && G.run.evo ? "e-" : "", s = h.s || 1;
  for (const g of h.ghosts) draw(c, h.id, evo + g.frame, g.x, g.y, { flip: g.face < 0, a: g.t * 2.2, tint: `rgb(${g.rgb})`, s });
  if (h.inv > 0 && !h.dashing && !h.move && !h.dead && Math.floor(h.t * 16) % 2 && h.hurtT <= 0) return;
  if (h.id === "gumiho") drawTails(c, h, evo);
  const a = h.buff.hide > 0 ? .35 : undefined;
  draw(c, h.id, evo + heroFrame(h), h.x, h.y, { flip: h.face < 0, s: s === 1 ? undefined : s, a, tint: h.hurtT > .13 ? "#ffffff" : undefined });
}
function drawTails(c, h, evo) {
  const n = Math.max(1, tails()), lean = clamp(-h.vx / 400, -.5, .5);
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? .2 : i / (n - 1) - .5, wob = Math.sin(G.t * 3 + i * .9) * .07;
    draw(c, "fx", (evo ? "stail" : "tail") + Math.floor((G.t * 5 + i * .7) % 3), h.x - h.face * 5, h.y - 11 + (heroFrame(h).startsWith("dead") ? 6 : 0), { flip: h.face < 0, rot: (k * 1.75 - .28) * h.face + wob + lean, s: .82 });
  }
}

// 빛보다 위에 그리는 것: 보호막, 맴도는 것
function drawHeroOver(c, h) {
  if (h.soul) return;
  const mid = h.y - 18;
  if (h.shield > 0) draw(c, "fx", "bubble-ice", h.x, mid, { s: 1 + Math.sin(G.t * 6) * .03 });
  if (h.sand > 0) draw(c, "fx", "bubble-sand", h.x, mid, { s: .94, a: .35 + .5 * h.sand / (h.max * .15) });
  if (h.asBat) { draw(c, "fx", "minibat" + (Math.floor(G.t * 14) % 2), h.x, mid, { s: 1.7, flip: h.face < 0 }); for (let i = 0; i < 4; i++) draw(c, "fx", "minibat" + (Math.floor(G.t * 14 + i) % 2), h.x + Math.cos(G.t * 7 + i * 1.6) * 20, mid + Math.sin(G.t * 9 + i * 1.6) * 13); }
  drawSkillsOver(c, h, mid);
  if (G.t - (G.dropT || -9) < .05 && !h.dead) { // 바로 위에서 무엇이 떨어진다
    const y = h.y - 46 + Math.sin(G.t * 22) * 3;
    for (const [col, d, n] of [["#1a0a10", 2, 11], ["#ff3a30", 0, 9], ["#ffffff", -5, 5]]) { c.fillStyle = col; chevron(c, h.x, y + d, n); chevron(c, h.x, y + d + 1, n); }
  }
}

// ---- 영혼 ---- 처음에는 몸 없이 떠다니다가 몸을 고른다
function newSoul(x, y) { return { soul: true, x, y, vx: 0, vy: 0, hw: 5, h: 22, face: 1, t: 0, buff: {}, combos: new Set(), ghosts: [], ground: true, hover: y }; }
function updateSoul(h, dt) {
  h.t += dt;
  let ix = (held("right") ? 1 : 0) - (held("left") ? 1 : 0), iy = (held("down") ? 1 : 0) - (held("up") || held("jump") ? 1 : 0);
  if (ix || iy) h.goal = null;
  if (h.goal) { const dx = h.goal.x - h.x, dy = h.goal.y - h.y; if (Math.hypot(dx, dy) < 10) { const g = h.goal; h.goal = null; if (g.fn) g.fn(); } else { ix = clamp(dx / 30, -1, 1); iy = clamp(dy / 30, -1, 1); } }
  h.vx = lerp(h.vx, ix * (h.goal ? 250 : 175), 1 - Math.exp(-dt * 7));
  h.vy = lerp(h.vy, iy * 130 + (iy ? 0 : (h.hover - h.y) * 2), 1 - Math.exp(-dt * 6));
  h.x = clamp(h.x + h.vx * dt, G.room.x0 + 30, G.room.x1 - 30);
  h.y = clamp(h.y + h.vy * dt, G.room.y0 + 60, G.room.y1 - 54);
  if (Math.abs(ix) > .1) h.face = Math.sign(ix);
  if (Math.random() < dt * 14) bits(h.x - h.face * 4, h.y - 6, 1, { color: ["#90f4e8", "#5ce8dc", "#ffffff"], v: 8, g: -26, life: .9, glow: true, rx: 6, ry: 6 });
}
function drawSoul(c, h) { draw(c, "props", "soul" + (Math.floor(h.t * 8) % 6), h.x, h.y - 6 + Math.sin(h.t * 2.4) * 3, { flip: h.face < 0 }); }
