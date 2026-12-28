// 게임의 상태와 진행: 배치, 레벨 업, 진화, 태우기, 스테이지, 저장
const COLS = STAGE.tiles[0].length;
const ROWS = STAGE.tiles.length;
const LIFT = CLIFF / TILE; // 언덕 높이 (칸 기준)
const HEADROOM = 1; // 맨 윗줄 캐릭터의 머리가 잘리지 않게 맵 위에 두는 여백 (칸 기준)
const STEP = 1 / 40; // 한 번에 계산하는 시간(초)
const SAVE_KEY = "evolution-defense-save";

// ---------- 길 ----------

// 꺾이는 지점들을 이은 길을 곧은 토막으로 나눈다
const segmentsOf = (points) => points.slice(1).map(([x, y], i) => {
  const [fromX, fromY] = points[i];
  return { fromX, fromY, x, y, length: Math.hypot(x - fromX, y - fromY) };
});
const lengthOf = (segments) => segments.reduce((sum, s) => sum + s.length, 0);

const mainRoad = segmentsOf(STAGE.route);
const routeLength = lengthOf(mainRoad);
const routeEnd = mainRoad[mainRoad.length - 1]; // 성이 있는 칸

// 적이 들어오는 입구. MAIN은 처음부터 열려 있고, 나머지는 after 스테이지가 끝나면 열려서 join에서 원래 길과 합쳐진다.
// start는 join에서 거꾸로 센 값이라, 어느 입구로 왔든 distance가 같으면 성까지 남은 길도 같다
const MAIN = { after: 0, road: mainRoad, start: 0, join: routeLength, cells: [] };
const GATES = [MAIN, ...STAGE.gates.map((data) => {
  const road = segmentsOf(data.path);
  const end = road[road.length - 1];
  const length = lengthOf(road);
  const join = Array.from({ length: routeLength }, (_, at) => cellOnRoute(at)).findIndex(({ x, y }) => x === end.x && y === end.y);
  const gate = { ...data, road, join, start: join - length };
  // 새로 길이 될 칸. ways는 길이 이어지는 두 쪽 [dx, dy]
  const cells = Array.from({ length: length + 1 }, (_, i) => cellOnRoute(gate.start + i, gate));
  const toward = (a, b) => [b.x - a.x, b.y - a.y];
  gate.cells = cells.slice(0, -1).map((cell, i) => {
    const out = toward(cell, cells[i + 1]);
    return { ...cell, after: data.after, ways: [i > 0 ? toward(cell, cells[i - 1]) : out.map((step) => -step), out] };
  });
  return gate;
})];

// gate로 들어온 적이 distance만큼 왔을 때의 위치. 길이 합쳐지기 전까지는 그 입구의 길을 걷는다
function pointOnRoute(distance, gate = MAIN) {
  const branch = distance < gate.join;
  const segments = branch ? gate.road : mainRoad;
  let left = Math.max(0, branch ? distance - gate.start : distance);
  for (const s of segments) {
    if (left <= s.length) {
      const t = left / s.length;
      return { x: s.fromX + (s.x - s.fromX) * t, y: s.fromY + (s.y - s.fromY) * t };
    }
    left -= s.length;
  }
  const last = segments[segments.length - 1];
  return { x: last.x, y: last.y };
}

function cellOnRoute(distance, gate) {
  const { x, y } = pointOnRoute(distance, gate);
  return { x: Math.round(x), y: Math.round(y) };
}

const ROAD_STEP = 0.1;

// 입구가 gates만큼 열렸을 때의 맵
//   tiles  칸의 종류
//   points 모든 길을 따라 ROAD_STEP마다 찍은 점
//   spots  환생자가 설 수 있는 길 칸. at은 거기까지 온 거리. 적이 나오는 칸과 거기서 이어지는 몇 칸은 뺀다
//   tables roadTable이 재 둔 목록
function makeMap(gates) {
  const tiles = STAGE.tiles.map((row) => [...row]);
  for (const { cells } of gates) cells.forEach(({ x, y }, i) => { tiles[y][x] = i === 0 ? "S" : "."; });
  const first = STAGE.spawnGap + 1;
  return {
    gates,
    tiles,
    points: gates.flatMap((gate) => Array.from({ length: Math.round((gate.join - gate.start) / ROAD_STEP) }, (_, i) => pointOnRoute(gate.start + i * ROAD_STEP, gate))),
    spots: gates.flatMap((gate) => Array.from({ length: gate.join - gate.start - first }, (_, i) => {
      const at = gate.start + first + i;
      return { ...cellOnRoute(at, gate), at, gate };
    })),
    tables: new Map(),
  };
}

// 지금 스테이지의 맵. 입구가 열린 수마다 한 번만 만든다
const maps = [];
function currentMap() {
  const open = GATES.filter((gate) => state.stage > gate.after);
  return (maps[open.length] ??= makeMap(open));
}

const kindAt = (x, y) => currentMap().tiles[y][x];
const roadSpotAt = (x, y) => currentMap().spots.find((spot) => spot.x === x && spot.y === y);

// 앞으로 길이 될 '금 간 땅'이면 그 칸
const crackAt = (x, y) => GATES.flatMap(({ cells }) => cells).find((cell) => cell.x === x && cell.y === y && state.stage <= cell.after);

// gate로 들어온 적이 그 칸을 지나가는지. 다른 입구의 길에는 가지 않고, 원래 길은 합쳐진 뒤부터 지나간다
const passes = (gate, spot) => gate === spot.gate || (spot.gate === MAIN && spot.at >= gate.join);

// (x, y)에서 dir 쪽을 볼 때 공격이 닿는 길의 길이(칸)
function roadIn(area, x, y, dir) {
  return currentMap().points.filter((point) => inArea(area, dir, point.x - x, point.y - y)).length * ROAD_STEP;
}

// (x, y)에서 길에 가장 많이 닿는 방향
function bestDir(area, x, y) {
  if (!isAimed(area)) return 0;
  const roads = DIRECTIONS.map((_, dir) => roadIn(area, x, y, dir));
  return roads.indexOf(Math.max(...roads));
}

// 범위마다 언덕 칸별로 닿는 길을 재서, 많이 닿는 칸부터 늘어놓은 목록
function roadTable(area) {
  const { tiles, tables } = currentMap();
  const key = Object.values(area).join("/");
  if (!tables.has(key)) {
    const list = [];
    tiles.forEach((row, y) => row.forEach((kind, x) => {
      if (kind === "H") list.push({ x, y, road: roadIn(area, x, y, bestDir(area, x, y)) });
    }));
    tables.set(key, list.sort((a, b) => b.road - a.road));
  }
  return tables.get(key);
}

// ---------- 게임 상태 ----------

const state = {
  running: false, // 적이 나오는 중이면 true, 다음 스테이지를 기다리는 중이면 false
  countdown: STAGE.waveDelay,
  paused: false,
  dialog: false, // 진화 선택 같은 창이 떠 있는 동안 게임이 멈춘다
  speed: 1,
  time: 0, // 게임 안에서 흐른 시간(초)
  stage: 1,
  endless: false,
  queue: [], // 앞으로 나올 적의 종류
  spawnTimer: 0,
  auraTimer: 0,
  auraCount: 0, // 동료를 돕는 능력을 셈한 횟수
  coins: STAGE.startCoins,
  cores: 0,
  stageGain: { coins: 0, cores: 0 }, // 이번 스테이지에서 번 것. 무너져도 다시 도전할 때 가져간다
  castleHp: STAGE.castleHp,
  hitFlash: 0,
  enemies: [],
  units: [], // 땅에 서 있는 캐릭터. 도구에 탄 캐릭터는 tool.rider에 있다
  tools: [],
  zones: [], // 불바다, 독안개처럼 바닥에 남는 공격
  effects: [],
  selected: null, // 선택창에서 고른 캐릭터나 도구
  inspected: null, // 창을 띄운 캐릭터나 도구
  boarding: null, // 태우는 중: { unit } 또는 { tool }
  moving: null, // 새 자리를 고르는 중인 캐릭터나 도구: { thing }. 도구에서 내리는 중이면 { thing, tool }
  turn: null, // 놓을 자리를 고르는 동안 직접 돌린 방향. null이면 길에 가장 많이 닿는 쪽을 본다
  hover: null,
};

// tier는 진화한 횟수, 환생자는 되살아난 횟수
function newUnit(character, x, y) {
  const unit = { character, tier: 0, path: [], level: 1, x, y, dir: 0, kills: 0, spent: character.cost, cooldown: 0, swing: 0, facing: 1, stunUntil: 0, power: 1, haste: 1 };
  // 환생자: hp 남은 체력, wait 되살아날 수 있을 때까지 남은 시간(초), booked 살리는 값을 냈는지, auto 쓰러지면 저절로 값을 내고 살리는지, mended 채웠지만 아직 숫자로 띄우지 않은 체력
  return character.road ? Object.assign(unit, { hp: character.hp, wait: 0, booked: false, auto: false, hurt: 0, mended: 0 }) : unit;
}

function newTool(def, x, y) {
  return { def, level: 1, x, y, dir: 0, hp: def.hp, spent: def.cost, rider: null, broken: false, cooldown: 0, waited: 0, swing: 0, dash: 0, facing: 1, power: 1, haste: 1, hurt: 0, mended: 0 };
}

const statsFor = (thing) => (thing.def ? toolStats(thing) : statsOf(thing));

// 쓰러져서 무덤만 남은 환생자인지
const isDown = (thing) => thing.hp <= 0 && Boolean(thing.character);

// 땅에서 얼마나 높이 서 있는지(칸). 환생자는 길 위에, 나머지는 언덕 위에 선다
const heightOf = (thing) => (thing.character?.road ? 0 : LIFT);

function face(thing, dir) {
  thing.dir = dir;
  if (DIRECTIONS[dir][0] !== 0) thing.facing = DIRECTIONS[dir][0];
}

function prepareStage(stage) {
  state.running = false;
  state.stage = stage;
  state.countdown = STAGE.gates.some(({ after }) => after === stage - 1) ? STAGE.gateDelay : STAGE.waveDelay;
  state.queue = stagePlan(stage);
  state.enemies = [];
  state.zones = [];
}

// 성의 최대 체력. 힐러와 장인의 몇몇 진화가 늘려 준다
function castleMax() {
  return STAGE.castleHp + Math.min(5, everyone().reduce((sum, unit) => sum + (statsOf(unit).castle ?? 0), 0));
}

function restart() {
  Object.assign(state, {
    castleHp: STAGE.castleHp, coins: STAGE.startCoins, cores: 0, units: [], tools: [], effects: [],
    inspected: null, selected: null, boarding: null, moving: null, turn: null, hitFlash: 0, paused: false, endless: false,
  });
  prepareStage(1);
  updateUi();
}

function startStage() {
  if (state.moving && !state.moving.tool) state.moving = null; // 자리 옮기기는 스테이지 사이에만 된다
  saveGame();
  state.running = true;
  state.paused = false;
  state.stageGain = { coins: 0, cores: 0 };
  state.spawnTimer = 0;
  const { boss, name } = eraOf(state.stage);
  if (state.stage % 10 === 0) showBanner(`${state.stage}스테이지 보스`, ENEMIES[boss].name);
  else if (state.stage % 10 === 1) showBanner(`${state.stage}스테이지`, name);
  updateUi();
}

function clearStage() {
  const cleared = state.stage;
  // 성은 그대로 두고, 도구와 환생자만 조금 손본다
  for (const thing of [...state.tools, ...state.units]) if (thing.hp > 0) showMend(thing, fillHp(thing, 0.3));
  prepareStage(cleared + 1);
  const opened = GATES.find(({ after }) => after === cleared);
  if (opened) openGate(opened);
  saveGame();
  if (cleared === STAGE.lastStage && !state.endless) showWin();
}

// 새 입구가 열리면 그 자리에 있던 것들은 옆으로 비켜서고, 흙먼지가 일며 길이 난다
function openGate({ name, cells }) {
  const moved = leaveRoad();
  for (const { x, y } of cells) addEffect({ kind: "crumble", x, y });
  queueBanner(moved ? `새 입구가 열렸어요. ${moved}` : "새 입구가 열렸어요", `${name}에서도 적이 나와요`);
}

// 길이 된 칸에 서 있던 캐릭터와 도구를 가장 가까운 빈 칸으로 옮기고, 무엇을 옮겼는지 알리는 말을 돌려준다
function leaveRoad() {
  const stuck = [...state.units, ...state.tools].filter((thing) => !thing.character?.road && kindAt(thing.x, thing.y) !== "H");
  for (const thing of stuck) {
    const tile = freeTileNear(thing);
    if (tile) settle(thing, tile, bestDir(statsFor(thing).area, tile.x, tile.y));
  }
  const names = [...new Set(stuck.map(({ def }) => (def ? (def.boon ? "건물" : "도구") : "캐릭터")))].join(", ");
  return names && `길에 있던 ${withParticle(names, "은", "는")} 옆 칸으로 옮겼어요`;
}

// ---------- 저장 ----------

function packUnit(unit) {
  if (!unit) return unit;
  const { character, tier, path, level, x, y, dir, home, kills, spent, hp, wait, booked, auto } = unit;
  return { id: character.id, tier, path, level, x, y, dir, home, kills, spent, hp, wait, booked, auto };
}

function unpackUnit(data) {
  const character = data && CHARACTERS.find((c) => c.id === data.id);
  if (!character) return null;
  const { tier, path, level, kills, spent, home } = data;
  const unit = Object.assign(newUnit(character, data.x, data.y), { tier, path, level, kills, spent, home });
  if (character.road) Object.assign(unit, { hp: data.hp, wait: data.wait, booked: data.booked, auto: data.auto });
  return faceSaved(unit, data.dir);
}

// 방향을 저장하지 않던 때의 기록이면 길에 가장 많이 닿는 쪽을 보게 한다
function faceSaved(thing, dir) {
  face(thing, dir ?? bestDir(statsFor(thing).area, thing.x, thing.y));
  return thing;
}

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      stage: state.stage, coins: state.coins, cores: state.cores, castleHp: state.castleHp, endless: state.endless,
      units: state.units.map(packUnit),
      tools: state.tools.map((tool) => ({ id: tool.def.id, level: tool.level, x: tool.x, y: tool.y, dir: tool.dir, hp: tool.hp, spent: tool.spent, rider: packUnit(tool.rider) })),
    }));
  } catch { /* 저장할 수 없는 환경이면 저장 없이 계속한다 */ }
}

function readSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    return data && data.stage >= 1 && Array.isArray(data.units) ? data : null;
  } catch {
    return null;
  }
}

function loadGame(data) {
  restart();
  state.coins = data.coins;
  state.cores = data.cores;
  state.castleHp = data.castleHp;
  state.endless = data.endless;
  state.units = data.units.map(unpackUnit).filter(Boolean);
  state.tools = data.tools.flatMap((saved) => {
    const def = TOOLS.find((t) => t.id === saved.id);
    if (!def) return [];
    const tool = Object.assign(newTool(def, saved.x, saved.y), { level: saved.level, hp: saved.hp, spent: saved.spent, rider: unpackUnit(saved.rider), broken: saved.hp <= 0 });
    return [faceSaved(tool, saved.dir)];
  });
  state.castleHp = Math.min(state.castleHp, castleMax());
  refundCheap();
  prepareStage(data.stage);
  const moved = leaveRoad(); // 입구가 늘어나기 전에 저장한 판이면 길이 된 칸에 서 있을 수 있다
  if (moved) queueBanner("새 길이 났어요", moved);
  updateUi();
}

// 배치 코인이 오르기 전에 싸게 세운 캐릭터는, 쓴 코인을 돌려주고 뺀다
function refundCheap() {
  const cheap = state.units.find((unit) => unit.spent < unit.character.cost);
  if (!cheap) return;
  state.units = state.units.filter((unit) => unit !== cheap);
  state.coins += cheap.spent;
  showBanner(`${cheap.character.name}의 값이 올랐어요`, `쓴 코인 ${formatNumber(cheap.spent)}개를 돌려받았어요`);
}

// 무너진 스테이지를 시작하기 전으로 돌아간다. 그 판에서 번 코인과 핵은 그대로 가져간다
function retryStage() {
  const { coins, cores } = state.stageGain;
  const data = readSave();
  if (!data) return restart();
  loadGame(data);
  state.coins += coins;
  state.cores += cores + STAGE.retryCores;
  state.castleHp = castleMax();
  saveGame();
  updateUi();
}

// ---------- 배치 ----------

// 땅에 있는 캐릭터와 도구에 탄 캐릭터 모두
function everyone() {
  return [...state.units, ...state.tools.map((tool) => tool.rider).filter(Boolean)];
}

// 하나만 둘 수 있는 것(환생자, 건물)을 이미 세웠는지
function isTaken(item) {
  return Boolean(item.only) && [...state.units.map((unit) => unit.character), ...state.tools.map((tool) => tool.def)].includes(item);
}

function occupantAt(x, y) {
  return state.units.find((u) => u.x === x && u.y === y) ?? state.tools.find((t) => t.x === x && t.y === y);
}

function selectCard(item) {
  Object.assign(state, { selected: item, inspected: null, boarding: null, moving: null, turn: null, hover: null });
  updateUi();
}

// 카드를 지금 세울 수 있는지. 코인이 모자라거나 이미 세운 카드는 골라도 설명만 나온다
function canBuy(item) {
  return state.castleHp > 0 && state.coins >= item.cost && !isTaken(item);
}

const thingOf = (item) => (item.isTool ? newTool(item, 0, 0) : newUnit(item, 0, 0));

// 지금 놓을 자리를 고르는 중인 것: 새로 사는 카드, 또는 옮기거나 내리는 중인 캐릭터나 도구
function placing() {
  const { selected, moving } = state;
  if (moving) return moving.thing;
  return selected && canBuy(selected) ? thingOf(selected) : null;
}

// 환생자는 길에, 나머지는 언덕에 놓는다
function canPlace(x, y) {
  const { selected, moving } = state;
  const road = moving ? moving.thing.character?.road : selected.road;
  const free = (road ? roadSpotAt(x, y) : kindAt(x, y) === "H") && !occupantAt(x, y);
  return state.castleHp > 0 && Boolean(free) && (moving !== null || canBuy(selected));
}

// 놓을 때 바라볼 방향. 직접 돌렸으면 그쪽, 내릴 때 원래 자리면 원래 방향, 환생자는 적이 오는 쪽
function aimAt(thing, x, y) {
  const { home } = thing;
  if (state.turn !== null) return state.turn;
  const road = thing.character?.road && roadSpotAt(x, y);
  if (road) {
    const from = pointOnRoute(road.at - 1, road.gate);
    return DIRECTIONS.findIndex(([dx, dy]) => dx === Math.round(from.x) - x && dy === Math.round(from.y) - y);
  }
  if (home && home.x === x && home.y === y) return home.dir;
  return bestDir(statsFor(thing).area, x, y);
}

function placeAt(tile) {
  if (!tile || !canPlace(tile.x, tile.y)) return;
  const { selected } = state;
  const thing = Object.assign(placing(), tile);
  face(thing, aimAt(thing, tile.x, tile.y));
  state.coins -= selected.cost;
  (selected.isTool ? state.tools : state.units).push(thing);
  selectCard(null);
  explainCrack(tile, "금 간 땅에 세웠어요");
}

// 맵 위의 것을 다른 칸에 놓는다
function settle(thing, tile, dir) {
  Object.assign(thing, tile);
  if (thing.rider) Object.assign(thing.rider, tile);
  face(thing, dir);
}

// 금 간 땅이면 언제 길이 되는지 알려준다
function explainCrack({ x, y }, title) {
  const crack = crackAt(x, y);
  if (crack) showBanner(title, `${crack.after}스테이지가 끝나면 길이 돼요`);
}

// 자리 옮기기와 도구에서 내리기. 다른 캐릭터나 도구를 누르면 그만둔다
function startMoving(thing, tool) {
  Object.assign(state, { moving: { thing, tool }, turn: null, inspected: null, boarding: null, hover: null });
  updateUi();
}

function moveTo(tile) {
  const { thing, tool } = state.moving;
  if (!canPlace(tile.x, tile.y)) return;
  const dir = aimAt(thing, tile.x, tile.y);
  if (tool) getOff(tool, tile);
  settle(thing, tile, dir);
  inspect(thing);
  explainCrack(tile, "금 간 땅으로 옮겼어요");
}

// 보는 방향을 시계 방향으로 돌린다. 자리를 고르는 중이면 미리 보이는 방향을 돌린다
function turn() {
  const thing = placing();
  if (thing) {
    const { x, y } = state.hover ?? thing;
    state.turn = (aimAt(thing, x, y) + 1) % 4;
  } else if (state.inspected && isAimed(statsFor(state.inspected).area)) face(state.inspected, (state.inspected.dir + 1) % 4);
  updateUi();
}

function inspect(thing) {
  Object.assign(state, { inspected: thing ?? null, selected: null, boarding: null, moving: null, turn: null });
  updateUi();
}

// ---------- 레벨 업, 진화, 판매 ----------

function canAfford(price) {
  return state.coins >= price.coins && state.cores >= price.cores;
}

function pay(thing, price) {
  state.coins -= price.coins;
  state.cores -= price.cores;
  thing.spent += price.coins;
}

function canLevelUp(thing) {
  return thing.level < MAX_LEVEL && !thing.broken && !isDown(thing) && !pendingEvolution(thing) && canAfford(levelPrice(thing));
}

function levelUp(thing, times = 1) {
  let done = 0;
  while (done < times && state.castleHp > 0 && canLevelUp(thing)) {
    pay(thing, levelPrice(thing));
    const before = maxHpOf(thing);
    thing.level += 1;
    if (thing.hp > 0) thing.hp += maxHpOf(thing) - before;
    done += 1;
  }
  if (done > 0) addEffect({ kind: "levelup", x: thing.x, y: thing.y - heightOf(thing) });
  updateUi();
}

function evolve(unit, choice) {
  const step = pendingEvolution(unit);
  if (!step || !canAfford(step)) return;
  pay(unit, step);
  const { form } = statsOf(unit).area;
  const castle = castleMax();
  unit.tier = step.tier;
  unit.path = step.choices[choice].path;
  state.castleHp += castleMax() - castle; // 성의 최대 체력이 늘면 늘어난 만큼 채워 준다
  // 범위의 모양이 달라지면 길에 가장 많이 닿는 쪽을 다시 본다. 건물에 들어가 있으면 건물의 방향이 그 캐릭터의 방향이다
  const { area } = statsOf(unit);
  const seat = state.tools.find((tool) => tool.rider === unit && tool.def.boon) ?? unit;
  if (area.form !== form) face(seat, bestDir(area, unit.x, unit.y));
  addEffect({ kind: "evolve", x: unit.x, y: unit.y - LIFT });
  showBanner(`${step.tier}차 진화`, unitName(unit));
}

function removeThing(thing) {
  state.units = state.units.filter((u) => u !== thing);
  state.tools = state.tools.filter((t) => t !== thing);
  for (const tool of state.tools) if (tool.rider === thing) tool.rider = null;
  if (state.inspected === thing) state.inspected = null;
  state.castleHp = Math.min(state.castleHp, castleMax());
}

function sell(thing) {
  if (thing.rider && !getOff(thing)) return;
  state.coins += Math.floor(thing.spent * SELL_RATE);
  removeThing(thing);
  updateUi();
}

function repairPrice(tool) {
  return Math.ceil((1 - tool.hp / toolMaxHp(tool)) * tool.spent * 0.3);
}

function repair(tool) {
  const price = repairPrice(tool);
  if (price <= 0 || state.coins < price) return;
  state.coins -= price;
  tool.hp = toolMaxHp(tool);
  tool.broken = false;
  updateUi();
}

// ---------- 환생자 살리기 ----------

// 값을 미리 내 두면 기다리는 시간이 끝나는 대로 되살아난다. 팔 때 돌려받는 값에는 넣지 않는다
function bookRevival(unit) {
  const price = revivePrice(unit);
  if (!isDown(unit) || unit.booked || !canAfford(price)) return;
  state.coins -= price.coins;
  state.cores -= price.cores;
  unit.booked = true;
  updateUi();
}

function updateGrave(dt) {
  const unit = state.units.find(isDown);
  if (!unit) return;
  unit.wait = Math.max(0, unit.wait - dt);
  if (unit.wait > 0) return;
  if (unit.auto) bookRevival(unit);
  if (unit.booked) revive(unit);
}

function revive(unit) {
  const last = LIVES.length - 1;
  const already = unit.tier === last;
  unit.tier = Math.min(last, unit.tier + 1);
  Object.assign(unit, { hp: statsOf(unit).hp, booked: false, cooldown: 0, stunUntil: 0 });
  addEffect({ kind: "evolve", x: unit.x, y: unit.y, color: "soul" });
  showBanner(already ? "다시 살아났어요" : unit.tier === last ? "최종 형태" : `${unit.tier}번째 환생`, unitName(unit));
}

// ---------- 도구에 태우기 ----------

// 건물에는 맞는 캐릭터만 들어간다. 환생자는 아무것도 못 탄다
function canRide(unit, { def, broken }) {
  return !broken && !unit.character.road && (!def.fits || def.fits.includes(unit.character.id));
}

function board(unit, tool) {
  if (!canRide(unit, tool)) return inspect(tool);
  unit.home = { x: unit.x, y: unit.y, dir: unit.dir };
  state.units = state.units.filter((u) => u !== unit);
  getOff(tool); // 먼저 타고 있던 캐릭터는 내린다
  tool.rider = unit;
  unit.x = tool.x;
  unit.y = tool.y;
  if (tool.def.boon) face(tool, bestDir(statsOf(unit).area, tool.x, tool.y));
  addEffect({ kind: "levelup", x: tool.x, y: tool.y - LIFT });
  inspect(tool);
}

// (x, y)에서 가장 가까운 빈 언덕 칸
function freeTileNear({ x, y }) {
  const free = currentMap().tiles.flatMap((row, ty) => row.map((kind, tx) => ({ kind, x: tx, y: ty }))).filter((tile) => tile.kind === "H" && !occupantAt(tile.x, tile.y));
  if (free.length === 0) return null;
  const far = (tile) => Math.hypot(tile.x - x, tile.y - y);
  const best = free.reduce((a, b) => (far(b) < far(a) ? b : a));
  return { x: best.x, y: best.y };
}

function getOff(tool, spot) {
  const unit = tool.rider;
  if (!unit) return true;
  const tile = spot ?? freeTileNear(unit.home ?? tool); // 자리를 고르지 않고 내리면(도구가 부서지거나 팔릴 때) 타기 전에 있던 칸으로 돌아간다
  if (!tile) return false;
  const { home } = unit;
  tool.rider = null;
  if (state.moving?.tool === tool) state.moving = null;
  Object.assign(unit, tile, { home: undefined });
  face(unit, home?.x === tile.x && home.y === tile.y ? home.dir : bestDir(statsOf(unit).area, tile.x, tile.y));
  state.units.push(unit);
  updateUi();
  return true;
}

// 맵을 눌렀을 때
function clickTile(tile) {
  const thing = tile && occupantAt(tile.x, tile.y);
  if (state.selected && (placing() || !thing)) placeAt(tile);
  else if (state.moving && !thing) {
    if (tile) moveTo(tile);
  } else if (state.boarding) {
    const { unit, tool } = state.boarding;
    if (unit && thing?.def) board(unit, thing);
    else if (tool && thing?.character) board(thing, tool);
    else inspect(thing);
  } else {
    inspect(thing);
    if (tile && !thing) explainCrack(tile, "금 간 땅이에요");
  }
}

// ---------- 진행 ----------

function update(dt) {
  if (state.paused || state.dialog) return;
  updateEffects(dt);
  if (state.castleHp === 0) return;
  if (!state.running) {
    updateGrave(dt / state.speed);
    // 준비 시간은 배속과 상관없이 실제 시간으로 흐른다. 첫 캐릭터를 세우기 전과 자리를 옮기는 동안에는 기다려 준다
    if (!state.moving && (state.stage > 1 || everyone().length + state.tools.length > 0)) state.countdown -= dt / state.speed;
    if (state.countdown <= 0) startStage();
    else updateUi();
    return;
  }
  for (let left = dt; left > 1e-6 && state.running; left -= STEP) fight(Math.min(left, STEP));
  updateUi();
}

// 적의 절반은 처음 입구로, 나머지는 새 입구들이 나눠서 나온다. 종류마다 따로 세어서 고르게 섞는다.
// 보스는 언제나 처음 입구로 온다
function nextGate(type) {
  const [first, ...others] = currentMap().gates;
  const left = state.queue.filter((other) => other === type).length;
  if (ENEMIES[type].boss || others.length === 0 || left % 2 === 0) return first;
  return others[((left - 1) / 2) % others.length];
}

function fight(dt) {
  state.time += dt;
  state.spawnTimer -= dt;
  while (state.queue.length > 0 && state.spawnTimer <= 0) {
    const type = state.queue.shift();
    const gate = nextGate(type);
    spawnEnemy(type, gate.start, gate);
    state.spawnTimer += STAGE.spawnInterval(state.stage);
  }
  updateAuras(dt);
  updateGrave(dt);
  moveEnemies(dt);
  if (state.castleHp === 0) {
    state.running = false;
    state.inspected = null;
    showLoss();
    return;
  }
  updateZones(dt);
  for (const unit of state.units) if (unit.stunUntil <= state.time && !isDown(unit)) work(unit, statsOf(unit), unit, dt);
  for (const tool of state.tools) if (!tool.broken && (tool.rider || !tool.def.boon)) work(tool, toolStats(tool), tool.rider, dt);
  state.enemies = state.enemies.filter((enemy) => !enemy.dead);
  if (state.queue.length === 0 && state.enemies.length === 0) clearStage();
}
