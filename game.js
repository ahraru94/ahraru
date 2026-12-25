const COLS = STAGE.tiles[0].length;
const ROWS = STAGE.tiles.length;
const LIFT = 0.22; // 언덕 높이 (칸 기준)

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const ui = {
  wave: document.getElementById("wave"),
  remaining: document.getElementById("remaining"),
  coins: document.getElementById("coins"),
  castleHp: document.getElementById("castle-hp"),
  start: document.getElementById("start"),
  pause: document.getElementById("pause"),
  speed: document.getElementById("speed"),
  roster: document.getElementById("roster"),
  hint: document.getElementById("hint"),
};

// ---------- 길 ----------

const segments = STAGE.route.slice(1).map(([x, y], i) => {
  const [fromX, fromY] = STAGE.route[i];
  return { fromX, fromY, x, y, length: Math.hypot(x - fromX, y - fromY) };
});
const routeLength = segments.reduce((sum, s) => sum + s.length, 0);

// 출발점에서 distance칸만큼 걸었을 때의 위치
function pointOnRoute(distance) {
  let left = distance;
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

// ---------- 게임 상태 ----------

const state = {
  running: false, // 적이 나오는 중이면 true, 다음 웨이브를 기다리는 중이면 false
  countdown: STAGE.waveDelay,
  paused: false,
  speed: 1,
  wave: 1, // 진행 중이거나 다음에 시작할 웨이브
  toSpawn: STAGE.enemyCount(1),
  spawnTimer: 0,
  coins: STAGE.startCoins,
  castleHp: STAGE.castleHp,
  hitFlash: 0, // 성이 맞은 직후 1에서 0으로 줄어든다
  enemies: [], // { distance, hp, maxHp, green }
  units: [], // { character, x, y, cooldown, swing, facing }
  effects: [], // { kind, x, y, age, fromX, fromY }
  selected: null, // 선택창에서 고른 캐릭터
  hover: null, // 마우스가 가리키는 초록색 칸 { x, y }
};

function prepareWave(wave) {
  state.running = false;
  state.wave = wave;
  state.countdown = STAGE.waveDelay;
  state.toSpawn = STAGE.enemyCount(wave);
  state.enemies = [];
}

// 성이 무너진 뒤 1웨이브 준비 시간부터 다시 시작한다
function restart() {
  state.castleHp = STAGE.castleHp;
  state.coins = STAGE.startCoins;
  state.units = [];
  state.effects = [];
  state.hitFlash = 0;
  state.paused = false;
  prepareWave(1);
  updateUi();
}

function startWave() {
  state.running = true;
  state.paused = false;
  state.spawnTimer = 0;
  updateUi();
}

// ---------- 캐릭터 배치 ----------

function selectCharacter(character) {
  state.selected = character;
  state.hover = null;
  updateUi();
}

function unitAt(x, y) {
  return state.units.find((u) => u.x === x && u.y === y);
}

function canPlace(x, y) {
  return state.castleHp > 0 && state.coins >= state.selected.cost && STAGE.tiles[y][x] === "H" && !unitAt(x, y);
}

// 화면 좌표가 가리키는 언덕 칸. 언덕은 위로 솟아 있어 앞줄이 뒷줄을 가린다
function hillAt(event) {
  const rect = canvas.getBoundingClientRect();
  const unit = rect.width / COLS;
  const x = Math.floor((event.clientX - rect.left) / unit);
  const py = (event.clientY - rect.top) / unit - LIFT;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (STAGE.tiles[y][x] === "H" && py >= y - LIFT && py < y + 1) return { x, y };
  }
  return null;
}

function placeAt(tile) {
  if (!state.selected || !tile || !canPlace(tile.x, tile.y)) return;
  state.coins -= state.selected.cost;
  state.units.push({ character: state.selected, x: tile.x, y: tile.y, cooldown: 0, swing: 0, facing: 1 });
  selectCharacter(null);
}

function buildRoster() {
  for (const character of CHARACTERS) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.dataset.id = character.id;

    const portrait = document.createElement("canvas");
    portrait.width = portrait.height = 128;
    portrait.setAttribute("aria-hidden", "true");
    const c = portrait.getContext("2d");
    c.setTransform(128, 0, 0, 128, 64, 116);
    character.draw(c);

    const cost = document.createElement("small");
    cost.textContent = `${character.cost}코인`;
    card.append(portrait, character.name, cost);
    card.addEventListener("click", () => {
      selectCharacter(state.selected === character ? null : character);
    });
    ui.roster.append(card);
  }
}

// ---------- 전투 ----------

function inRange(unit, position) {
  const reach = unit.character.range + 0.5;
  return Math.abs(position.x - unit.x) <= reach && Math.abs(position.y - unit.y) <= reach;
}

// 범위 안에서 성에 가장 가까이 간 적 하나만 공격한다
function attack(unit) {
  let target = null;
  for (const enemy of state.enemies) {
    if (!inRange(unit, pointOnRoute(enemy.distance))) continue;
    if (!target || enemy.distance > target.distance) target = enemy;
  }
  if (!target) return;

  const { x, y } = pointOnRoute(target.distance);
  unit.cooldown = unit.character.attackInterval;
  unit.swing = 1;
  if (Math.abs(x - unit.x) > 0.1) unit.facing = Math.sign(x - unit.x);
  target.hp -= unit.character.damage;
  const kind = unit.character.attack ?? "slash";
  state.effects.push({ kind, x, y, age: 0, fromX: unit.x, fromY: unit.y - LIFT });

  if (target.hp <= 0) {
    state.enemies.splice(state.enemies.indexOf(target), 1);
    state.coins += STAGE.enemyReward;
    state.effects.push({ kind: "coin", x, y, age: 0 });
  }
}

const EFFECT_TIME = { slash: 0.2, arrow: 0.15, coin: 0.9 }; // 초

function updateEffects(dt) {
  state.hitFlash = Math.max(0, state.hitFlash - dt * 3);
  for (const unit of state.units) unit.swing = Math.max(0, unit.swing - dt * 5);
  for (const effect of state.effects) effect.age += dt;
  state.effects = state.effects.filter((e) => e.age < EFFECT_TIME[e.kind]);
}

// ---------- 진행 ----------

function update(dt) {
  if (state.paused) return;
  updateEffects(dt);
  if (state.castleHp === 0) return;
  for (const unit of state.units) unit.cooldown = Math.max(0, unit.cooldown - dt);

  if (!state.running) {
    // 준비 시간은 배속과 상관없이 실제 시간으로 흐른다
    state.countdown -= dt / state.speed;
    if (state.countdown <= 0) startWave();
    else updateUi();
    return;
  }

  for (const enemy of state.enemies) enemy.distance += STAGE.enemySpeed * dt;

  const before = state.enemies.length;
  state.enemies = state.enemies.filter((e) => e.distance < routeLength);
  const arrived = before - state.enemies.length;
  if (arrived > 0) {
    state.castleHp = Math.max(0, state.castleHp - arrived);
    state.hitFlash = 1;
    if (state.castleHp === 0) {
      state.running = false;
      updateUi();
      return;
    }
  }

  state.spawnTimer -= dt;
  while (state.toSpawn > 0 && state.spawnTimer <= 0) {
    const green = state.toSpawn <= (STAGE.greenCount[state.wave] ?? 0);
    const hp = green ? STAGE.greenHp : STAGE.enemyHp;
    state.enemies.push({ distance: 0, hp, maxHp: hp, green });
    state.toSpawn -= 1;
    state.spawnTimer += STAGE.spawnInterval;
  }

  for (const unit of state.units) {
    if (unit.cooldown === 0) attack(unit);
  }

  if (state.toSpawn === 0 && state.enemies.length === 0) prepareWave(state.wave + 1);
  updateUi();
}

function updateUi() {
  const lost = state.castleHp === 0;
  ui.wave.textContent = state.wave;
  ui.remaining.textContent = state.toSpawn + state.enemies.length;
  ui.castleHp.textContent = `${state.castleHp} / ${STAGE.castleHp}`;
  ui.coins.textContent = state.coins;
  ui.start.textContent = lost
    ? "다시 시작"
    : state.running
      ? `${state.wave}웨이브 진행 중`
      : `${state.wave}웨이브 시작 (${Math.ceil(state.countdown)}초)`;
  const affordable = CHARACTERS.filter((c) => c.cost <= state.coins);
  for (const card of ui.roster.children) {
    card.setAttribute("aria-pressed", String(card.dataset.id === state.selected?.id));
    card.disabled = lost || !affordable.some((c) => c.id === card.dataset.id);
  }
  const hint = state.selected
    ? `${state.selected.name} 선택됨: 세울 초록색 칸을 누르세요`
    : affordable.length > 0
      ? "세울 캐릭터를 고르세요"
      : "코인이 부족합니다. 적을 쓰러뜨려 코인을 모으세요";
  if (ui.hint.textContent !== hint) ui.hint.textContent = hint;
  canvas.classList.toggle("placing", state.selected !== null);
  ui.start.disabled = state.running;
  ui.pause.disabled = lost;
  ui.pause.textContent = state.paused ? "계속하기" : "일시정지";
  ui.speed.textContent = `${state.speed}배속`;
}

// ---------- 그리기 (1칸 = 1 단위) ----------

const TOP = {
  "#": ["#2a3b3c", "#2a3b3c"],
  ".": ["#cdb68c", "#c5ad82"],
  S: ["#c4694f", "#c4694f"],
  B: ["#4f93a8", "#4f93a8"],
  H: ["#7f9b66", "#77935f"],
};

function drawTile(kind, x, y) {
  const gap = 0.02;
  const lift = kind === "H" ? LIFT : 0;
  if (lift) {
    ctx.fillStyle = "#4b6143";
    ctx.fillRect(x + gap, y + 1 - gap - lift, 1 - gap * 2, lift);
  }
  ctx.fillStyle = TOP[kind][(x + y) % 2];
  ctx.fillRect(x + gap, y + gap - lift, 1 - gap * 2, 1 - gap * 2);
}

function drawUnit({ character, x, y, swing = 0, facing = 1 }) {
  ctx.save();
  ctx.translate(x + 0.5 + swing * facing * 0.1, y + 0.82 - LIFT);
  ctx.scale(facing, 1);
  ctx.rotate(swing * 0.15);
  character.draw(ctx);
  ctx.restore();
}

// 세우려는 칸이나 가리킨 캐릭터의 공격 범위
function drawRange() {
  if (!state.hover) return;
  const { x, y } = state.hover;
  const placing = state.selected && canPlace(x, y);
  const character = placing ? state.selected : unitAt(x, y)?.character;
  if (!character) return;
  const left = Math.max(0, x - character.range);
  const top = Math.max(0, y - character.range);
  const right = Math.min(COLS, x + character.range + 1);
  const bottom = Math.min(ROWS, y + character.range + 1);
  ctx.fillStyle = "rgba(255, 120, 70, 0.18)";
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.strokeStyle = "#ff8a55";
  ctx.lineWidth = 0.04;
  ctx.strokeRect(left, top, right - left, bottom - top);
}

function drawEffect({ kind, x, y, age, fromX, fromY }) {
  const t = age / EFFECT_TIME[kind];
  ctx.save();
  ctx.translate(x + 0.5, y + 0.5);
  ctx.globalAlpha = 1 - t * t;
  if (kind === "slash") {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.07 * (1 - t);
    ctx.beginPath();
    ctx.arc(-0.1, 0.1, 0.36, -1.5 + t * 0.6, 0.2 + t * 0.6);
    ctx.stroke();
  } else if (kind === "arrow") {
    ctx.globalAlpha = 1;
    ctx.translate((fromX - x) * (1 - t), (fromY - y) * (1 - t));
    ctx.rotate(Math.atan2(y - fromY, x - fromX));
    ctx.fillStyle = "#fff8e8";
    ctx.fillRect(-0.3, -0.02, 0.3, 0.04);
    ctx.beginPath();
    ctx.moveTo(0.1, 0);
    ctx.lineTo(-0.02, -0.07);
    ctx.lineTo(-0.02, 0.07);
    ctx.fill();
  } else {
    ctx.fillStyle = "#ffd35c";
    ctx.strokeStyle = "#2a2210";
    ctx.lineWidth = 0.05;
    ctx.lineJoin = "round";
    ctx.font = '700 0.28px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = "center";
    ctx.strokeText(`+${STAGE.enemyReward}`, 0, -0.1 - t * 0.5);
    ctx.fillText(`+${STAGE.enemyReward}`, 0, -0.1 - t * 0.5);
  }
  ctx.restore();
}

// 캐릭터를 고른 동안 세울 수 있는 칸을 밝히고, 가리킨 칸에는 미리 보여준다
function drawPlacementHint(x, y) {
  const hovered = state.hover && state.hover.x === x && state.hover.y === y;
  ctx.fillStyle = hovered ? "rgba(255, 230, 140, 0.6)" : "rgba(255, 230, 140, 0.25)";
  ctx.fillRect(x + 0.06, y + 0.06 - LIFT, 0.88, 0.88);
  if (hovered) {
    ctx.save();
    ctx.globalAlpha = 0.6;
    drawUnit({ character: state.selected, x, y });
    ctx.restore();
  }
}

function drawRouteHint(time) {
  ctx.save();
  ctx.strokeStyle = "rgba(110, 72, 40, 0.45)";
  ctx.lineWidth = 0.05;
  ctx.setLineDash([0.18, 0.22]);
  ctx.lineDashOffset = -(time * 0.4) % 0.4;
  ctx.beginPath();
  for (const [x, y] of STAGE.route) ctx.lineTo(x + 0.5, y + 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawLabel(text, [x, y]) {
  ctx.fillStyle = "#fff8e8";
  ctx.font = '700 0.26px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 0.5, y + 0.5);
}

function drawEnemy(enemy) {
  const { x, y } = pointOnRoute(enemy.distance);
  const next = pointOnRoute(Math.min(enemy.distance + 0.1, routeLength));
  const look = { x: Math.sign(next.x - x) * 0.05, y: Math.sign(next.y - y) * 0.03 };
  const hop = Math.abs(Math.sin(enemy.distance * Math.PI * 2)) * 0.07;

  ctx.save();
  ctx.translate(x + 0.5, y + 0.5);

  ctx.fillStyle = "rgba(40, 25, 15, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 0.2, 0.24, 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -hop);
  ctx.fillStyle = enemy.green ? "#2c8a4b" : "#4a2f4f";
  ctx.beginPath();
  ctx.moveTo(-0.24, 0.2);
  ctx.bezierCurveTo(-0.3, -0.42, 0.3, -0.42, 0.24, 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffd98a";
  for (const side of [-0.08, 0.08]) {
    ctx.beginPath();
    ctx.arc(side + look.x, -0.07 + look.y, 0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#141d1e";
  ctx.fillRect(-0.27, -0.42, 0.54, 0.09);
  ctx.fillStyle = "#ef6a4c";
  ctx.fillRect(-0.25, -0.4, 0.5 * (enemy.hp / enemy.maxHp), 0.05);
  ctx.restore();
}

// 성은 기지 칸을 바닥으로 삼아 위로 솟는다
function drawCastle([tileX, tileY]) {
  const ruined = state.castleHp === 0;
  const shake = Math.sin(state.hitFlash * 25) * state.hitFlash * 0.04;

  ctx.save();
  ctx.translate(tileX + 0.5 + shake, tileY + 0.9);

  const wall = ruined ? "#6c7072" : "#d9dcd2";
  const shade = ruined ? "#54585a" : "#b3bab3";
  const roof = ruined ? "#454a4c" : "#2f6f86";

  // 가운데 탑
  if (!ruined) {
    ctx.fillStyle = shade;
    ctx.fillRect(-0.15, -1.0, 0.3, 0.6);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(-0.2, -1.0);
    ctx.lineTo(0, -1.3);
    ctx.lineTo(0.2, -1.0);
    ctx.fill();
  }

  // 양쪽 탑. 무너지면 높이가 달라진다
  for (const [x, height] of [[-0.42, ruined ? 0.45 : 0.75], [0.2, ruined ? 0.3 : 0.75]]) {
    ctx.fillStyle = wall;
    ctx.fillRect(x, -height, 0.22, height);
    ctx.fillStyle = roof;
    if (!ruined) {
      ctx.beginPath();
      ctx.moveTo(x - 0.03, -height);
      ctx.lineTo(x + 0.11, -height - 0.22);
      ctx.lineTo(x + 0.25, -height);
      ctx.fill();
    }
  }

  // 성벽과 성문
  ctx.fillStyle = wall;
  ctx.fillRect(-0.22, -0.42, 0.44, 0.42);
  for (const x of [-0.2, -0.05, 0.1]) ctx.fillRect(x, -0.5, 0.1, 0.09);
  ctx.fillStyle = "#4a3426";
  ctx.beginPath();
  ctx.moveTo(-0.1, 0);
  ctx.lineTo(-0.1, -0.17);
  ctx.arc(0, -0.17, 0.1, Math.PI, 0);
  ctx.lineTo(0.1, 0);
  ctx.fill();

  // 체력 막대
  const ratio = state.castleHp / STAGE.castleHp;
  ctx.fillStyle = "#141d1e";
  ctx.fillRect(-0.45, -1.48, 0.9, 0.12);
  ctx.fillStyle = state.hitFlash > 0.5 ? "#ffffff" : ratio > 0.3 ? "#8fd06a" : "#ef6a4c";
  ctx.fillRect(-0.43, -1.46, 0.86 * ratio, 0.08);
  ctx.restore();
}

function drawGameOver() {
  ctx.fillStyle = "rgba(20, 29, 30, 0.72)";
  ctx.fillRect(0, -LIFT, COLS, ROWS + LIFT);
  ctx.fillStyle = "#fff8e8";
  ctx.font = '700 0.6px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("성이 무너졌습니다", COLS / 2, ROWS / 2);
}

function draw(time) {  const scale = canvas.width / COLS;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, 0, LIFT * scale);

  // 바닥을 먼저, 그 위에 언덕과 적을 뒤쪽 줄부터 그려 앞뒤가 맞게 한다
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (STAGE.tiles[y][x] !== "H") drawTile(STAGE.tiles[y][x], x, y);
    }
  }
  drawRouteHint(time);
  drawLabel("출현", STAGE.route[0]);
  const base = STAGE.route[STAGE.route.length - 1];

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (STAGE.tiles[y][x] !== "H") continue;
      drawTile("H", x, y);
      if (state.selected && canPlace(x, y)) drawPlacementHint(x, y);
      const unit = unitAt(x, y);
      if (unit) drawUnit(unit);
    }
    for (const enemy of state.enemies) {
      if (Math.ceil(pointOnRoute(enemy.distance).y) === y) drawEnemy(enemy);
    }
    if (base[1] === y) drawCastle(base);
  }
  drawRange();
  state.effects.forEach(drawEffect);
  if (state.castleHp === 0) drawGameOver();
}

function resize() {
  const width = canvas.clientWidth;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round((canvas.width * (ROWS + LIFT)) / COLS);
}

// ---------- 실행 ----------

ui.start.addEventListener("click", () => (state.castleHp === 0 ? restart() : startWave()));
ui.pause.addEventListener("click", () => {
  state.paused = !state.paused;
  updateUi();
});
ui.speed.addEventListener("click", () => {
  state.speed = state.speed === 1 ? 2 : 1;
  updateUi();
});
canvas.addEventListener("click", (event) => placeAt(hillAt(event)));
canvas.addEventListener("pointermove", (event) => { state.hover = hillAt(event); });
canvas.addEventListener("pointerleave", () => { state.hover = null; });
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") selectCharacter(null);
});
window.addEventListener("resize", resize);

let previous = performance.now();
function frame(now) {
  // 다른 탭에 다녀와도 적이 순간이동하지 않게 한 번에 흐르는 시간을 제한한다
  const dt = Math.min((now - previous) / 1000, 0.1);
  previous = now;
  update(dt * state.speed);
  draw(now / 1000);
  requestAnimationFrame(frame);
}

buildRoster();
resize();
updateUi();
requestAnimationFrame(frame);
