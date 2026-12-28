// 레벨, 진화, 특징을 합쳐 실제 능력치를 계산한다.

const WORTH_PER_COIN = 0.54; // 배치 코인 1에 해당하는 값어치. 2차 진화부터 캐릭터끼리 공평하게 맞춘다.
const MIN_INTERVAL = 0.12; // 공격 간격은 이보다 짧아지지 않는다

// 특징 하나를 능력치에 더한다. 확률이나 비율은 더 큰 쪽이 남는다
function addTraits(stats, traits = {}) {
  const next = { ...stats };
  for (const [key, value] of Object.entries(traits)) {
    if (key === "p") continue; // formOf에서 쓴다
    else if (key === "i") next.interval *= value;
    else if (key === "r") next.range += value;
    else if (key === "k") Object.assign(next, { kind: value, areaRule: undefined }); // 공격 방식이 바뀌면 범위의 모양도 바뀐다
    else if (Array.isArray(value)) {
      const old = next[key];
      next[key] = old ? [Math.max(old[0], value[0]), Math.max(old[1], value[1]), value[2] ?? old[2]].filter((v) => v !== undefined) : value;
    } else next[key] = Math.max(next[key] ?? 0, value);
  }
  return next;
}

// 한 번에 n명을 때릴 수 있을 때 실제로 맞는 수. room은 보통 모여 있는 적의 수로, n이 커도 그 이상은 잘 안 맞는다
function crowd(n, room) {
  let hits = 1;
  for (let i = 1; i < n; i++) hits += Math.max(0, 1 - i / room);
  return hits;
}

// 공격력 1이 얼마나 값어치 있는지. 진화할 때 공격력을 공평하게 정하는 데 쓴다.
// 숫자는 여러 방식이 섞인 팀에 한 명씩 넣어 싸우게 해 보고 맞췄다
function worthOf(s, isTool = false) {
  const { shape, weight } = KINDS[s.kind];
  const interval = Math.max(MIN_INTERVAL, s.interval);
  const hits = {
    multi: crowd(s.n ?? 1, s.range * 1.3),
    cleave: crowd(s.n ?? 3, 2.6),
    chain: crowd(s.n ?? 3, 7),
    around: 1.1 + s.range * 0.6,
    line: 1.5 + s.range * 0.22,
    splash: 1 + (s.splash ?? 0.8) * 1.2,
    zone: 1.4 + (s.splash ?? 1) * 1.1,
  }[shape];
  let worth = ((hits * weight) / interval) * (0.34 + s.range * 0.33);
  if (s.crit) worth *= 1 + s.crit[0] * (s.crit[1] - 1);
  if (s.dot) worth *= 1 + s.dot[0] * Math.min(s.dot[1] * 0.65, interval * (1.1 + s.dot[1] * 0.5));
  if (s.exec) worth *= 1 + s.exec * 0.6;
  if (s.slow) worth *= 1 + Math.min(1.2, s.slow[0] * 2.6);
  if (s.stun) worth *= 1 + Math.min(0.9, ((s.stun[0] * s.stun[1]) / Math.max(0.4, interval)) * 1.4);
  if (s.brk) worth *= 1 + s.brk[0] * 1.8;
  if (s.boss) worth *= 1 + (s.boss - 1) * 0.42;
  if (s.knock) worth *= 1 + s.knock * 1.5;
  if (s.grow) worth *= 1 + s.grow * 60;
  if (s.coin) worth *= 1 + s.coin * 0.35;
  if (isTool) return worth;
  // 동료를 돕는 능력은 범위가 넓을수록 더 많은 동료에게 닿는다. 많이 도와도 자기 공격력은 어느 정도 남긴다
  const area = s.range ** 2;
  const help = (1 + (s.aura ?? 0) * area * 0.9) * (1 + (s.haste ?? 0) * area * 0.3) * (1 + (s.rig ?? 0) * area * 0.06)
    * (1 + (s.heal ?? 0) * 1.5) * (1 + (s.castle ?? 0) * 0.08);
  return worth * Math.min(2.4, help);
}

// 둘레(range)에 있는 동료나 도구를 돕는 능력이 있는지
const helpsOthers = (s) => Boolean(s.aura || s.haste || s.rig || s.heal);

// 공격력, 빠르기, 범위, 맞히는 수를 모두 합친 세기. 화면에 '전투력'으로 보여준다.
// tune은 값어치 계산이 빗나간 만큼을 바로잡는 수. 진화 전에는 배치 코인에 맞추고, 2차부터는 거친 진화의 p를 모두 곱한 것이다
function powerOf(stats, isTool = false) {
  return (stats.damage * worthOf(stats, isTool) * 10) / (stats.tune ?? 1);
}

// 지금까지 거친 진화. path는 2차~5차에서 고른 번호
function nodesOf(character, path) {
  if (path.length === 0) return [];
  const list = [];
  const top = TREES[character.id][path[0]];
  list.push(top);
  if (path.length > 1) list.push(top.next[path[1]]);
  if (path.length > 2) list.push(top.next[path[1]].next[path[2]]);
  if (path.length > 3) list.push(top.finals[path[3]]);
  return list;
}

// 환생자는 진화 대신 환생한다. 되살아난 횟수(tier)만큼 LIVES를 내려간다
function liveAgain(stats, character, tier) {
  const { power, hp, hold } = character.lives[tier];
  const next = character.lives.slice(1, tier + 1).reduce((form, life) => addTraits(form, life.traits), stats);
  return { ...next, damage: stats.damage * power, hp: character.hp * hp, hold };
}

// 레벨 업 코인과 전투력을 셈하는 바탕이 되는 코인
const valueOf = ({ cost, value = cost }) => value;

const formCache = new Map();

// 레벨 1 기준의 능력치 (등급과 진화 갈래만 반영)
function formOf(character, tier, path) {
  const key = `${character.id}/${tier}/${path.join("")}`;
  if (formCache.has(key)) return formCache.get(key);
  const { attackInterval: interval, range, kind, area: areaRule } = character;
  let stats = addTraits({ interval, range, kind, areaRule }, character.traits);
  const grade = tier >= 1 && !character.lives ? EVOLUTIONS[0].power : 1;
  stats.damage = character.damage * grade;
  stats.tune = (stats.damage * worthOf(stats)) / (valueOf(character) * WORTH_PER_COIN * grade);
  if (character.lives) stats = liveAgain(stats, character, tier);
  nodesOf(character, path).forEach((step, i) => {
    const next = addTraits(stats, step.traits);
    const budget = (stats.damage * worthOf(stats)) / stats.tune;
    next.tune = (i === 0 ? 1 : stats.tune) * (step.traits.p ?? 1);
    next.damage = (budget * EVOLUTIONS[i + 1].power * next.tune) / worthOf(next);
    stats = next;
  });
  stats.interval = Math.max(MIN_INTERVAL, stats.interval);
  stats.range = Math.round(stats.range * 100) / 100;
  stats.area = areaOf(stats);
  formCache.set(key, stats);
  return stats;
}

function unitName(unit) {
  const { character, tier, path } = unit;
  return character.ranks[tier] ?? nodesOf(character, path)[path.length - 1].name;
}

// 건물 하나가 주는 힘. 맞는 캐릭터가 들어가 있으면 커진다
function boonsFrom({ def, level, rider }) {
  const more = rider ? RIDER_BOON : 1;
  return Object.fromEntries(Object.entries(def.boon).map(([key, [first, step]]) => [key, (first + step * (level - 1)) * more]));
}

// 세워 둔 건물들이 그 캐릭터에게 주는 힘의 합. 부서진 건물은 힘을 주지 않는다
function boonFor(id) {
  const sum = { power: 0, quick: 0, crit: 0, boss: 0, care: 0, hp: 0, back: 0 };
  for (const tool of state.tools) {
    if (!tool.def.boon || tool.broken || !tool.def.fits.includes(id)) continue;
    for (const [key, value] of Object.entries(boonsFrom(tool))) sum[key] += value;
  }
  return sum;
}

// 동료의 도움(buff)을 뺀 캐릭터의 능력치. 건물이 주는 힘은 들어 있다
function statsOf(unit) {
  const { character, level } = unit;
  const form = formOf(character, unit.tier, unit.path);
  const boon = boonFor(character.id);
  const grown = 1 + Math.min(GROW_LIMIT, (form.grow ?? 0) * (unit.kills ?? 0));
  const stats = {
    ...form,
    damage: form.damage * (character.growth ?? LEVEL_GROWTH) ** (level - 1) * grown * (1 + boon.power),
    interval: Math.max(MIN_INTERVAL, form.interval * (1 - boon.quick)),
  };
  if (boon.crit) stats.crit = [Math.min(1, (form.crit?.[0] ?? 0) + boon.crit), form.crit?.[1] ?? 2];
  if (boon.boss) stats.boss = (form.boss ?? 1) + boon.boss;
  if (form.hp) stats.hp = Math.round(form.hp * HP_GROWTH ** (level - 1) * (1 + boon.hp));
  if (character.cure) {
    stats.heal = form.heal * (1 + boon.care);
    stats.cure = stats.heal * character.cure;
  }
  return stats;
}

function toolStats(tool) {
  const { def, level, rider } = tool;
  // 건물은 스스로 싸우지 않는다. 안에 든 캐릭터가 자기 힘 그대로 싸운다
  if (def.boon) return rider ? statsOf(rider) : { damage: 0, interval: 1, range: 0, area: AREA.none };
  let stats = addTraits({ interval: def.attackInterval, range: def.range, kind: def.kind }, def.traits);
  stats.damage = def.damage * TOOL_GROWTH ** (level - 1);
  if (!rider) return { ...stats, interval: stats.interval * EMPTY_TOOL, area: areaOf(stats) };

  // 탄 캐릭터의 능력이 도구의 공격에 실린다. 힘은 공격 방식의 값어치에 맞춰 옮긴다
  const own = statsOf(rider);
  const { d = 1, splash, label, ...bonus } = RIDERS[rider.character.id];
  const carried = {};
  for (const key of ["crit", "dot", "slow", "stun", "brk", "exec", "boss", "coin", "knock"]) if (own[key]) carried[key] = own[key];
  // 도구는 한 번에 크고 넓게 맞히므로 독과 화상은 일부만 실린다
  if (own.dot) carried.dot = [Math.min(0.6, own.dot[0] * 0.5), own.dot[1], own.dot[2]];
  stats = addTraits(stats, carried);
  stats.damage = (stats.damage + (own.damage * worthOf(own, true) * RIDER_POWER) / own.tune / worthOf(stats, true)) * d;
  stats = addTraits(stats, bonus);
  if (splash && stats.splash) stats.splash += splash;
  stats.area = areaOf(stats);
  return stats;
}

function toolMaxHp(tool) {
  return Math.round(tool.def.hp * TOOL_HP_GROWTH ** (tool.level - 1));
}

// 도구나 환생자의 체력이 가득 찼을 때의 값. 체력이 없는 캐릭터는 0
const maxHpOf = (thing) => (thing.def ? toolMaxHp(thing) : statsOf(thing).hp ?? 0);

// ---------- 레벨 업, 진화, 부활 비용 ----------

function levelPrice(thing) {
  return {
    coins: Math.round(valueOf(thing.character ?? thing.def) * LEVEL_COST * LEVEL_COST_GROWTH ** (thing.level - 1)),
    cores: thing.character && thing.level === CORE_LEVEL ? 1 : 0,
  };
}

// 환생자가 다음에 되살아나면 맞이할 삶. 최종 형태가 된 뒤로는 계속 최종 형태다
const nextLife = ({ character, tier }) => character.lives[Math.min(tier + 1, character.lives.length - 1)];

function revivePrice(unit) {
  const { price, cores } = nextLife(unit);
  return { coins: Math.round(unit.character.cost * price * REVIVE_GROWTH ** (unit.level - 1)), cores };
}

const reviveTime = (unit) => nextLife(unit).wait * (1 - boonFor(unit.character.id).back);

// 지금 진화할 차례면 그 진화의 정보를, 아니면 null. 환생자는 진화하지 않는다
function pendingEvolution(unit) {
  const step = EVOLUTIONS[unit.tier];
  if (!unit.character || unit.character.lives || !step || unit.level < step.level) return null;
  const { character, tier, path } = unit;
  let choices;
  if (tier === 0) choices = [{ name: character.ranks[1], path: [] }];
  else {
    const top = TREES[character.id][path[0]];
    const list = tier === 1 ? TREES[character.id] : tier === 2 ? top.next : tier === 3 ? top.next[path[1]].next : top.finals;
    choices = list.map((option, i) => ({ name: option.name, path: [...path, i] }));
  }
  return { tier: tier + 1, coins: Math.round(character.cost * step.cost), cores: step.cores, choices };
}

// ---------- 설명 글 ----------

function formatNumber(value) {
  for (const [size, unit] of [[1e12, "조"], [1e8, "억"], [1e4, "만"]]) {
    if (value >= size) {
      const short = value / size;
      return `${short >= 100 ? Math.round(short) : Math.round(short * 10) / 10}${unit}`;
    }
  }
  return Math.round(value).toLocaleString("ko-KR");
}

const percent = (value) => `${Math.round(value * 100)}%`;
const BOON_NAMES = {
  power: "공격력 +", quick: "공격 간격 -", crit: "치명타 확률 +", boss: "정예·보스 피해 +",
  care: "치료와 수리 +", hp: "체력 +", back: "부활 시간 -",
};
const DOT_NAMES = { burn: "화상", poison: "독", bleed: "출혈" };

// 낱말의 마지막 글자에 받침이 있으면 앞의 조사를, 없으면 뒤의 조사를 붙인다
const withParticle = (word, closed, open) => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0 ? closed : open);

function kindText(s) {
  const { shape, label, fade } = KINDS[s.kind];
  const count = s.n ?? (shape === "cleave" || shape === "chain" ? 3 : 1);
  if (shape === "splash" || shape === "zone") return `${label} (반지름 ${s.splash ?? 0.8}칸)`;
  if (["multi", "cleave", "chain"].includes(shape) && count > 1) return `${label} (${count}명)`;
  if (fade) return `${label} (겨눈 적 말고는 피해 ${percent(fade)})`;
  return label;
}

function traitTexts(s) {
  const list = [];
  if (s.crit) list.push(`치명타 ${percent(s.crit[0])} 확률로 ${s.crit[1]}배`);
  if (s.exec) list.push(`체력 ${percent(s.exec)} 이하면 즉시 처치`);
  if (s.dot) list.push(`${DOT_NAMES[s.dot[2]]} ${s.dot[1]}초`);
  if (s.slow) list.push(`${percent(s.slow[0])} 느리게 ${s.slow[1]}초`);
  if (s.stun) list.push(`${percent(s.stun[0])} 확률로 ${s.stun[1]}초 기절`);
  if (s.brk) list.push(`방어 ${percent(s.brk[0])} 깎기`);
  if (s.boss) list.push(`정예·보스 피해 ${Math.round(s.boss * 100) / 100}배`);
  if (s.knock) list.push(`${s.knock}칸 밀어내기`);
  if (s.coin) list.push(`코인 +${percent(s.coin)}`);
  if (s.aura) list.push(`동료 공격력 +${percent(s.aura)}`);
  if (s.haste) list.push(`동료 공격 속도 +${percent(s.haste)}`);
  if (s.rig) list.push(`도구 공격력 +${percent(s.rig)}`);
  if (s.cure) list.push(`캐릭터 치료 초당 체력 ${tenth(s.cure * 100)}%`);
  if (s.heal || s.repair) list.push(`도구 수리 초당 체력 ${percent(Math.max(s.heal ?? 0, s.repair ?? 0))}`);
  if (s.castle) list.push(`성 최대 체력 +${s.castle}`);
  if (s.grow) list.push(`처치할 때마다 공격력 +${Math.round(s.grow * 1000) / 10}%`);
  return list;
}
