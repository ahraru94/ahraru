// 전투: 목표 고르기, 피해와 상태 이상, 적의 움직임, 보스 기술

// ---------- 적 ----------

function spawnEnemy(type, distance = 0, gate = MAIN) {
  const def = ENEMIES[type];
  const hp = Math.round(STAGE.enemyHp * def.hp * STAGE.hpScale(state.stage));
  const { x, y } = pointOnRoute(distance, gate);
  const enemy = {
    type, def, gate, distance, x, y, hp, maxHp: hp, shield: 0, dead: false, revived: false, facing: 1, walked: 0,
    slow: 0, slowUntil: 0, stunUntil: 0, stunGuard: 0, knockGuard: 0, brk: 0, brkUntil: 0, dots: {}, signs: {}, // dots 지속 피해, signs 몸에 붙는 표시(signs.js)가 사라질 때
    held: false, blowTimer: 0.5, blows: 0, swing: 0, // 환생자에게 막혔는지, 다음에 때릴 때까지 남은 시간, 때린 횟수
    slot: 0, lean: 0, // 막힌 적끼리 겹쳐 보이지 않게 벌려 서는 자리와, 그 자리로 옮겨 간 정도(0~1)
    mendTimer: 2, strikeTimer: 1.5, haste: 1, skillTimers: def.skills?.map((skill) => (skill.every ?? 0) * 0.7),
  };
  state.enemies.push(enemy);
  return enemy;
}

function enemiesNear(x, y, radius) {
  return state.enemies.filter((enemy) => !enemy.dead && Math.hypot(enemy.x - x, enemy.y - y) <= radius);
}

const CONTACT = 0.6; // 적은 환생자의 이만큼 앞에서 멈춘다(칸)

// 길을 막고 선 환생자. spot 서 있는 길 칸, stop 적이 멈추는 곳, room 더 막아 세울 수 있는 적의 수
function roadGuard() {
  const unit = state.units.find((u) => u.character.road && !isDown(u));
  if (!unit) return null;
  const spot = roadSpotAt(unit.x, unit.y);
  const stop = spot.at - CONTACT;
  const held = state.enemies.filter((enemy) => !enemy.dead && !enemy.def.boss && enemy.held && enemy.distance === stop);
  return { unit, spot, stop, room: statsOf(unit).hold - held.length };
}

// 적이 환생자에게 막히는지. 막을 수 있는 수를 넘은 적은 옆으로 지나가고, 보스는 언제나 멈춰 싸운다
function isBlocked(enemy, guard, step) {
  if (!guard || isDown(guard.unit) || !passes(enemy.gate, guard.spot) || enemy.distance > guard.stop || enemy.distance + step < guard.stop) return false;
  if (enemy.held && enemy.distance === guard.stop) return true;
  if (!enemy.def.boss && guard.room <= 0) return false;
  if (!enemy.def.boss) guard.room -= 1;
  return true;
}

function freeSlot() {
  const taken = state.enemies.filter((enemy) => !enemy.dead && enemy.held).map((enemy) => enemy.slot);
  let slot = 0;
  while (taken.includes(slot)) slot += 1;
  return slot;
}

function moveEnemies(dt) {
  const { time } = state;
  const guard = roadGuard();
  for (const enemy of [...state.enemies]) {
    if (enemy.dead) continue;
    const { def } = enemy;
    for (const [kind, dot] of Object.entries(enemy.dots)) {
      if (dot.until <= time) delete enemy.dots[kind];
      else loseHp(enemy, dot.dps * dt, dot.source, dot.coin);
    }
    if (enemy.dead) continue;

    if (def.mend) {
      enemy.mendTimer -= dt;
      if (enemy.mendTimer <= 0) {
        enemy.mendTimer = 2;
        for (const friend of enemiesNear(enemy.x, enemy.y, 1.6)) {
          if (!friend.def.boss) friend.hp = Math.min(friend.maxHp, friend.hp + friend.maxHp * def.mend);
        }
        addEffect({ kind: "ring", x: enemy.x, y: enemy.y, radius: 1.6, color: "wind" });
      }
    }
    if (def.boss) updateBoss(enemy, dt);
    if (enemy.stunUntil > time) continue;

    const slow = enemy.slowUntil > time ? enemy.slow * (def.boss ? 0.5 : 1) : 0;
    const step = STAGE.enemySpeed * def.speed * enemy.haste * (1 - slow) * dt;
    const held = isBlocked(enemy, guard, step);
    if (held && !enemy.held) enemy.slot = freeSlot();
    enemy.held = held;
    enemy.lean = Math.max(0, Math.min(1, enemy.lean + (held ? dt : -dt) * 4));
    if (enemy.held) {
      enemy.distance = guard.stop;
      if (!def.boss) fightGuard(enemy, guard.unit, dt * (1 - slow));
    } else {
      enemy.distance += step;
      enemy.walked += step;
    }
    const spot = pointOnRoute(enemy.distance, enemy.gate);
    if (Math.abs(spot.x - enemy.x) > 1e-4) enemy.facing = Math.sign(spot.x - enemy.x);
    enemy.x = spot.x;
    enemy.y = spot.y;
    if (enemy.distance >= routeLength) {
      enemy.dead = true;
      state.castleHp = Math.max(0, state.castleHp - strengthOf(def));
      state.hitFlash = 1;
      addEffect({ kind: "castleHit", x: routeEnd.x, y: routeEnd.y, amount: strengthOf(def) });
    }
  }
}

// ---------- 환생자가 맞고 쓰러지기 ----------

// 막힌 적이 환생자를 때린다. 보스는 updateBoss에서 때린다
function fightGuard(enemy, unit, dt) {
  enemy.blowTimer -= dt;
  if (enemy.blowTimer > 0) return;
  enemy.blowTimer = STAGE.enemyStrike;
  enemy.swing = 1;
  addEffect({ kind: "clash", x: unit.x, y: unit.y });
  hurtUnit(unit, STAGE.enemyDamage(state.stage) * strengthOf(enemy.def), enemy);
}

// 오래 막혀 있던 적일수록 세게 때린다
function hurtUnit(unit, amount, enemy) {
  if (isDown(unit)) return;
  unit.hp -= amount * (1 + STAGE.fury * enemy.blows);
  unit.hurt = 1;
  enemy.blows += 1;
  if (unit.hp > 0) return;
  Object.assign(unit, { hp: 0, stunUntil: 0, wait: reviveTime(unit), booked: false });
  addEffect({ kind: "soul", x: unit.x, y: unit.y });
  if (!unit.auto) showBanner("환생자가 쓰러졌어요", "무덤을 누르면 살릴 수 있어요");
}

// ---------- 보스 ----------

function updateBoss(boss, dt) {
  const { def } = boss;
  // 가까운 도구나 환생자 공격
  boss.strikeTimer -= dt;
  if (boss.strikeTimer <= 0 && boss.stunUntil <= state.time) {
    const near = [...state.tools.filter((tool) => !tool.broken), ...state.units.filter((unit) => unit.hp > 0)]
      .map((thing) => ({ thing, far: Math.hypot(thing.x - boss.x, thing.y - boss.y) }))
      .filter(({ far }) => far <= def.reach)
      .sort((a, b) => a.far - b.far);
    if (near.length > 0) {
      boss.strikeTimer = def.strike / boss.haste;
      boss.swing = 1;
      for (const { thing } of def.breath ? near : near.slice(0, 1)) bossStrike(boss, thing);
    }
  }
  // 기술
  def.skills.forEach((skill, i) => {
    if (skill.kind === "rage") {
      if (boss.haste === 1 && boss.hp < boss.maxHp * skill.below) {
        boss.haste = 1.5;
        shout(boss, skill.label);
      }
      return;
    }
    boss.skillTimers[i] -= dt;
    if (boss.skillTimers[i] > 0) return;
    boss.skillTimers[i] = skill.every;
    shout(boss, skill.label);
    if (skill.kind === "summon") {
      for (let n = 0; n < skill.count; n++) spawnEnemy(skill.type, Math.max(0, boss.distance - 0.6 - n * 0.6));
    } else if (skill.kind === "roar") {
      addEffect({ kind: "ring", x: boss.x, y: boss.y, radius: skill.radius, color: "fire" });
      for (const unit of state.units) {
        if (Math.hypot(unit.x - boss.x, unit.y - boss.y) <= skill.radius) unit.stunUntil = Math.max(unit.stunUntil, state.time + skill.time / (unit.power > 1 ? 2 : 1));
      }
    } else if (skill.kind === "shield") {
      boss.shield = boss.maxHp * skill.amount;
    } else if (skill.kind === "heal") {
      boss.hp = Math.min(boss.maxHp, boss.hp + boss.maxHp * skill.amount);
      addEffect({ kind: "ring", x: boss.x, y: boss.y, radius: 1.4, color: "wind" });
    }
  });
}

function shout(boss, text) {
  showBanner(boss.def.name, text);
}

function bossStrike(boss, thing) {
  const { smash } = boss.def;
  addEffect({ kind: "enemyShot", x: thing.x, y: thing.y - heightOf(thing), fromX: boss.x, fromY: boss.y - 0.8, shot: boss.def.shot });
  if (thing.def) hurtTool(thing, STAGE.toolDamage(state.stage) * smash);
  else hurtUnit(thing, STAGE.enemyDamage(state.stage) * strengthOf(boss.def) * smash, boss);
}

function hurtTool(tool, amount) {
  if (tool.broken) return;
  tool.hp -= amount;
  tool.hurt = 1;
  if (tool.hp > 0) return;
  // 부서진 도구는 그 자리에 남고, 수리하면 다시 쓸 수 있다
  tool.hp = 0;
  tool.broken = true;
  addEffect({ kind: "boom", x: tool.x, y: tool.y - LIFT });
  showBanner(`${withParticle(tool.def.name, "이", "가")} 부서졌어요`, "눌러서 수리하세요");
  getOff(tool);
}

// ---------- 피해 ----------

function loseHp(enemy, amount, source, coin = 0) {
  if (enemy.dead) return;
  if (enemy.shield > 0) {
    const blocked = Math.min(enemy.shield, amount);
    enemy.shield -= blocked;
    amount -= blocked;
  }
  enemy.hp -= amount;
  if (enemy.hp <= 0) defeat(enemy, source, coin);
}

function defeat(enemy, source, coin = 0) {
  const { def, x, y } = enemy;
  if (def.revive && !enemy.revived) {
    enemy.revived = true;
    enemy.hp = enemy.maxHp * def.revive;
    enemy.stunUntil = state.time + 0.6;
    enemy.dots = {};
    addEffect({ kind: "ring", x, y, radius: 0.7, color: "ice" });
    return;
  }
  enemy.dead = true;
  if (source) source.kills = (source.kills ?? 0) + 1;
  const reward = Math.round(STAGE.enemyReward * def.reward * STAGE.rewardScale(state.stage) * (1 + coin));
  state.coins += reward;
  state.stageGain.coins += reward;
  addEffect({ kind: "coin", x, y, amount: reward });
  const cores = def.boss ? STAGE.bossCores : def.elite ? 1 : 0;
  if (cores > 0) {
    state.cores += cores;
    state.stageGain.cores += cores;
    addEffect({ kind: "core", x, y, amount: cores });
  }
  if (def.boss) {
    // 보스를 쓰러뜨리면 성이 가득 찬다
    addEffect({ kind: "boom", x, y });
    addEffect({ kind: "mend", x: routeEnd.x, y: routeEnd.y, amount: castleMax() - state.castleHp });
    state.castleHp = castleMax();
    showBanner(`${def.name} 처치!`, `핵 ${cores}개를 얻고 성을 모두 고쳤어요`);
  }
}

// 공격 한 번에 맞은 적 하나를 처리한다
const SHOCK_TIME = 1; // 번개를 맞은 적에게서 전기가 튀는 시간(초)

function hit(enemy, stats, amount, source) {
  if (enemy.dead) return;
  const { def } = enemy;
  const { time } = state;
  const strong = def.boss || def.elite;
  if (def.dodge && Math.random() < def.dodge) {
    addEffect({ kind: "miss", x: enemy.x, y: enemy.y });
    return;
  }
  if (stats.kind === "chain") enemy.signs.shock = time + SHOCK_TIME;
  if (stats.crit && Math.random() < stats.crit[0]) {
    amount *= stats.crit[1];
    addEffect({ kind: "crit", x: enemy.x, y: enemy.y });
  }
  if (strong && stats.boss) amount *= stats.boss;
  if (stats.brk) {
    enemy.brk = enemy.brkUntil > time ? Math.max(enemy.brk, stats.brk[0]) : stats.brk[0];
    enemy.brkUntil = time + stats.brk[1];
  }
  const armor = def.armor * (enemy.brkUntil > time ? 1 - enemy.brk : 1);
  amount *= 1 - armor;

  if (stats.slow) {
    enemy.slow = enemy.slowUntil > time ? Math.max(enemy.slow, stats.slow[0]) : stats.slow[0];
    enemy.slowUntil = time + stats.slow[1];
  }
  if (stats.stun && enemy.stunGuard <= time && Math.random() < stats.stun[0]) {
    const length = stats.stun[1] * (def.boss ? 0.25 : 1);
    enemy.stunUntil = time + length;
    enemy.stunGuard = time + length + 1.6; // 계속 묶어 둘 수는 없게 한다
  }
  if (stats.knock && enemy.knockGuard <= time) {
    enemy.distance = Math.max(enemy.gate.start, enemy.distance - stats.knock * (def.boss ? 0.1 : def.elite ? 0.5 : 1));
    enemy.knockGuard = time + 0.9;
  }
  if (stats.dot) {
    const [ratio, length, kind] = stats.dot;
    const dps = amount * ratio;
    const old = enemy.dots[kind];
    if (!old || old.dps <= dps || old.until < time + 0.5) enemy.dots[kind] = { dps, until: time + length, source, coin: stats.coin };
    else old.until = Math.max(old.until, time + length * 0.5);
  }
  loseHp(enemy, amount, source, stats.coin);
  if (stats.exec && !enemy.dead && !def.boss && enemy.hp < enemy.maxHp * stats.exec) {
    addEffect({ kind: "crit", x: enemy.x, y: enemy.y });
    loseHp(enemy, enemy.hp + enemy.shield, source, stats.coin);
  }
}

// ---------- 공격 ----------

// 성에 가장 가까이 간 적부터. strongest면 가장 튼튼한 적부터
function targetsOf(attacker, stats) {
  const list = state.enemies.filter((enemy) => !enemy.dead && inArea(stats.area, attacker.dir, enemy.x - attacker.x, enemy.y - attacker.y));
  return KINDS[stats.kind].strongest
    ? list.sort((a, b) => b.hp - a.hp)
    : list.sort((a, b) => b.distance - a.distance);
}

// 공격 간격이 될 때마다 attacker(캐릭터나 도구)가 공격한다
function work(attacker, stats, source, dt) {
  attacker.cooldown -= dt;
  const interval = stats.interval / attacker.haste;
  for (let i = 0; i < 4 && attacker.cooldown <= 0; i++) {
    const targets = targetsOf(attacker, stats);
    if (targets.length === 0 || isGathering(attacker, targets, dt)) {
      attacker.cooldown = 0;
      return;
    }
    strike(attacker, stats, source, targets);
    attacker.cooldown += interval;
  }
}

// 한 번 쓰면 오래 쉬는 도구(gather)는 적이 더 모이기를 잠깐 기다린다
function isGathering(attacker, targets, dt) {
  const gather = attacker.def?.gather;
  if (!gather) return false;
  attacker.waited += dt;
  if (attacker.waited < gather && targets.length < 4) return true;
  attacker.waited = 0;
  return false;
}

function strike(attacker, stats, source, targets) {
  const { area } = stats;
  const { shape, fx, color, fade = 1 } = KINDS[stats.kind];
  const amount = stats.damage * attacker.power;
  const main = targets[0];
  const { x, y } = main;
  const from = { fromX: attacker.x, fromY: attacker.y - heightOf(attacker) };
  attacker.swing = 1;
  if (Math.abs(x - attacker.x) > 0.1) attacker.facing = Math.sign(x - attacker.x);

  if (shape === "multi" || shape === "cleave") {
    const count = stats.n ?? (shape === "cleave" ? 3 : 1);
    const victims = shape === "cleave" ? [main, ...enemiesNear(x, y, 1.3).filter((enemy) => enemy !== main)] : targets;
    if (shape === "cleave") addEffect({ kind: fx, x, y, color, ...from });
    for (const enemy of victims.slice(0, count)) {
      if (shape === "multi") addEffect({ kind: fx, x: enemy.x, y: enemy.y, color, ...from });
      hit(enemy, stats, amount, source);
    }
  } else if (shape === "around") {
    addEffect({ kind: fx, x: attacker.x, y: attacker.y, radius: area.reach, color, around: true });
    for (const enemy of targets) hit(enemy, stats, amount, source);
  } else if (shape === "line") {
    // 일직선 범위면 보는 쪽으로, 부채꼴이면 겨눈 적 쪽으로 곧게 꿰뚫는다
    const { reach } = area;
    const far = Math.hypot(x - attacker.x, y - attacker.y) || 1;
    const [dx, dy] = area.form === "line" ? DIRECTIONS[attacker.dir] : [(x - attacker.x) / far, (y - attacker.y) / far];
    const half = area.form === "line" ? area.width / 2 : 0.55;
    if (fx === "charge") attacker.dash = 1;
    addEffect({ kind: fx, x: attacker.x + dx * reach, y: attacker.y + dy * reach, color, ...from });
    for (const enemy of [...state.enemies]) {
      const along = (enemy.x - attacker.x) * dx + (enemy.y - attacker.y) * dy;
      const side = Math.abs((enemy.x - attacker.x) * dy - (enemy.y - attacker.y) * dx);
      if (along >= 0 && along <= reach && side <= half) hit(enemy, stats, enemy === main ? amount : amount * fade, source);
    }
  } else if (shape === "chain") {
    const points = [main];
    while (points.length < (stats.n ?? 3)) {
      const last = points[points.length - 1];
      const next = enemiesNear(last.x, last.y, 1.8).filter((enemy) => !points.includes(enemy))
        .sort((a, b) => Math.hypot(a.x - last.x, a.y - last.y) - Math.hypot(b.x - last.x, b.y - last.y))[0];
      if (!next) break;
      points.push(next);
    }
    addEffect({ kind: fx, x, y, color, points: points.map((enemy) => [enemy.x, enemy.y]), ...from });
    points.forEach((enemy, i) => hit(enemy, stats, amount * 0.92 ** i, source));
  } else {
    const radius = stats.splash ?? 0.8;
    addEffect({ kind: fx, x, y, color, radius, ...from });
    for (const enemy of enemiesNear(x, y, radius)) hit(enemy, stats, shape === "zone" ? amount * 0.5 : amount, source);
    if (shape === "zone") {
      state.zones = state.zones.filter((zone) => zone.owner !== attacker);
      state.zones.push({ owner: attacker, source, x, y, radius, color, slow: stats.slow, coin: stats.coin, dps: (amount / stats.interval) * 0.6, until: state.time + Math.max(2.5, stats.interval) });
    }
  }
}

const ZONE_SIGNS = { fire: "burn", poison: "poison", ice: "frost", wind: "thorn" }; // 장판의 색마다 그 위의 적에게 붙는 표시

function updateZones(dt) {
  state.zones = state.zones.filter((zone) => zone.until > state.time);
  for (const zone of state.zones) {
    for (const enemy of enemiesNear(zone.x, zone.y, zone.radius)) {
      if (zone.slow) {
        enemy.slow = Math.max(enemy.slowUntil > state.time ? enemy.slow : 0, zone.slow[0]);
        enemy.slowUntil = Math.max(enemy.slowUntil, state.time + 0.3);
      }
      enemy.signs[ZONE_SIGNS[zone.color]] = state.time + 0.2;
      loseHp(enemy, zone.dps * (1 - enemy.def.armor) * dt, zone.source, zone.coin);
    }
  }
}

// ---------- 동료를 돕는 능력 ----------

const AURA_TICK = 0.5;

// 동료를 돕는 캐릭터들과 그 능력치
const helpersNow = () => everyone().map((unit) => ({ unit, s: statsOf(unit) })).filter(({ s }) => helpsOthers(s));

// 돕는 캐릭터의 둘레에 thing이 있는지
const reaches = ({ unit, s }, thing) => unit !== thing && Math.hypot(unit.x - thing.x, unit.y - thing.y) <= s.range;

// thing이 둘레의 동료들에게 받는 도움의 합. key는 도움의 종류, limit은 한계
function helpFor(thing, key, limit, helpers) {
  return Math.min(limit, helpers.reduce((sum, helper) => (helper.s[key] && reaches(helper, thing) ? sum + helper.s[key] : sum), 0));
}

// 힐러와 장인이 thing의 체력을 1초에 얼마나 채우는지. 최대 체력의 몇 배인지로 돌려준다
function careFor(thing, helpers = helpersNow()) {
  if (thing.character) return helpFor(thing, "cure", 0.15, helpers);
  return helpFor(thing, "heal", 0.4, helpers) + (thing.rider ? toolStats(thing).repair ?? 0 : 0);
}

function updateAuras(dt) {
  state.auraTimer -= dt;
  if (state.auraTimer > 0) return;
  state.auraTimer = AURA_TICK;
  state.auraCount += 1;
  const helpers = helpersNow();
  for (const unit of state.units) {
    unit.power = 1 + helpFor(unit, "aura", 1, helpers);
    unit.haste = 1 + helpFor(unit, "haste", 0.6, helpers);
    if (unit.hp > 0) mend(unit, careFor(unit, helpers));
  }
  for (const tool of state.tools) {
    const inside = tool.def.boon && tool.rider; // 건물에 든 캐릭터는 땅에 있을 때와 똑같이 도움을 받는다
    tool.power = 1 + (inside ? helpFor(inside, "aura", 1, helpers) : helpFor(tool, "aura", 1, helpers) * 0.5 + helpFor(tool, "rig", 2, helpers));
    tool.haste = 1 + helpFor(inside || tool, "haste", 0.6, helpers);
    if (!tool.broken) mend(tool, careFor(tool, helpers));
  }
}

// 최대 체력의 rate만큼을 1초에 걸쳐 고친다. 채운 체력은 1초마다 모아서 숫자로 띄운다
function mend(thing, rate) {
  thing.mended += fillHp(thing, rate * AURA_TICK);
  if (state.auraCount % 2 === 1) return;
  showMend(thing, thing.mended);
  thing.mended = 0;
}

// 최대 체력의 part배만큼 채우고, 실제로 채운 체력을 돌려준다
function fillHp(thing, part) {
  const before = thing.hp;
  thing.hp = Math.min(maxHpOf(thing), before + maxHpOf(thing) * part);
  return thing.hp - before;
}

function showMend(thing, amount) {
  if (amount >= 0.5) addEffect({ kind: "mend", x: thing.x, y: thing.y - heightOf(thing), amount: Math.round(amount) });
}

// ---------- 효과 ----------

const EFFECT_TIME = {
  slash: 0.2, bigslash: 0.28, spin: 0.3, stab: 0.16, quake: 0.4, beam: 0.2, wave: 0.3, arrow: 0.15, snipe: 0.22, dagger: 0.15,
  gun: 0.12, shadow: 0.28, burst: 0.42, rain: 0.45, fall: 0.45, lob: 0.5, magic: 0.4, chain: 0.22, coin: 0.9, core: 1.2,
  charge: 0.6, crumble: 1.1, levelup: 0.7, evolve: 1.3, miss: 0.5, crit: 0.35, ring: 0.6, boom: 0.7, enemyShot: 0.35,
  clash: 0.25, castleHit: 1, mend: 1, soul: 1.2,
}; // 초

function addEffect(effect) {
  if (state.effects.length < 220) state.effects.push({ age: 0, ...effect });
}

function updateEffects(dt) {
  state.hitFlash = Math.max(0, state.hitFlash - dt * 3);
  for (const thing of [...state.units, ...state.tools]) thing.swing = Math.max(0, thing.swing - dt * 5);
  for (const tool of state.tools) {
    tool.hurt = Math.max(0, tool.hurt - dt * 3);
    tool.dash = Math.max(0, tool.dash - dt / EFFECT_TIME.charge);
  }
  for (const unit of state.units) if (unit.hurt) unit.hurt = Math.max(0, unit.hurt - dt * 3);
  for (const enemy of state.enemies) if (enemy.swing) enemy.swing = Math.max(0, enemy.swing - dt * 5);
  for (const effect of state.effects) effect.age += dt;
  state.effects = state.effects.filter((effect) => effect.age < EFFECT_TIME[effect.kind]);
}
