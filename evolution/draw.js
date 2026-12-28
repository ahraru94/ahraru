// 그리기. 도트 1개 = 1 단위, 한 칸 = TILE 도트. 도트가 어긋나지 않도록 위치는 항상 정수로 맞춘다
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const LIFT_DOTS = CLIFF;

// 체력 막대의 색: 위쪽 빛, 기본, 아래쪽 그늘
const BAR_COLORS = {
  red: ["#ffa287", "#ec5f45", "#a8352c"],
  green: ["#c9f29a", "#83c95a", "#4d8f3a"],
  white: ["#ffffff", "#ffffff", "#dfe6e8"],
  gold: ["#fff0a8", "#f2b63c", "#b57722"],
  shield: ["#e8fbff", "#8fd8f5", "#4a9cc8"],
  soul: RAMPS.soul,
};

// 공격 효과의 색. 가장 밝은 색부터
const FX_COLORS = {
  steel: ["#ffffff", "#d9f3ff", "#8fcdf0", "#4d7da8"],
  holy: ["#ffffff", "#fff3b0", "#f2c14e", "#b57722"],
  wind: ["#ffffff", "#c8fff0", "#5fd6b8", "#23806f"],
  fire: ["#fff6c8", "#ffc14a", "#f0702c", "#a0281e"],
  arcane: ["#ffffff", "#d6c8fb", "#9b78f0", "#5b35b8"],
  ice: ["#ffffff", "#d4f6ff", "#7cc8ee", "#3d7fb4"],
  storm: ["#ffffff", "#fff59a", "#ffd23a", "#c78a10"],
  poison: ["#efffc0", "#a8e05c", "#5fa83a", "#2f6428"],
  dark: ["#f0d0ff", "#a05ad0", "#5a2a86", "#2a1244"],
  soul: RAMPS.soul,
};

// 10스테이지마다 맵의 분위기가 바뀐다. [합성 방식, 색]
const THEMES = [
  [],
  [["multiply", "#ffe2a4"]],
  [["saturation", "#8f8a80"], ["multiply", "#dfe0ee"]],
  [["saturation", "#7c7a90"], ["multiply", "#a9a6dc"]],
  [["saturation", "#a07a70"], ["multiply", "#e29482"]],
];
const plainArt = []; // 열린 입구의 수마다, 분위기를 입히기 전의 칸 그림
const themeCache = new Map();

// 지금 스테이지의 칸 그림
function tileArt() {
  const { gates, tiles } = currentMap();
  const index = Math.floor((state.stage - 1) / 10) % THEMES.length;
  const key = `${index}/${gates.length}`;
  if (!themeCache.has(key)) {
    const plain = (plainArt[gates.length] ??= makeTileArt(tiles, crackAt));
    themeCache.set(key, plain.map((row) => row.map((tile) => {
      if (THEMES[index].length === 0) return tile;
      const copy = makeCanvas(tile.width, tile.height);
      const c = copy.getContext("2d");
      c.drawImage(tile, 0, 0);
      for (const [mode, color] of THEMES[index]) {
        c.globalCompositeOperation = mode;
        c.fillStyle = color;
        c.fillRect(0, 0, tile.width, tile.height);
      }
      c.globalCompositeOperation = "destination-in";
      c.drawImage(tile, 0, 0);
      return copy;
    })));
  }
  return themeCache.get(key);
}

function toDots(tiles) {
  return Math.round(tiles * TILE);
}

function put(x, y, color, width = 1, height = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), width, height);
}

function drawPixelLine(x0, y0, x1, y1, color, thick = 1) {
  // 굵은 선은 점이 크니 드문드문 찍어도 이어진다
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(1, thick * 0.6)));
  const shift = Math.floor(thick / 2);
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.fillRect(Math.round(x0 + (x1 - x0) * t) - shift, Math.round(y0 + (y1 - y0) * t) - shift, thick, thick);
  }
}

function drawPixelRing(cx, cy, radius, color, { squash = 1, size = 1, step = 1 } = {}) {
  const count = Math.max(12, Math.ceil((radius * 6.3) / step));
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(angle) * radius), Math.round(cy + Math.sin(angle) * radius * squash), size, size);
  }
}

// 발 가운데가 (x, y)에 오도록 그린다
function drawSprite(sprite, x, y, facing = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  const size = sprite.size ?? 1; // 캐릭터 그림은 도트보다 잘게 그려져 있다
  ctx.drawImage(sprite, -sprite.anchor, -sprite.foot, sprite.width * size, sprite.height * size);
  ctx.restore();
}

function drawShadow(x, y, half) {
  ctx.fillStyle = "rgba(30, 22, 12, 0.32)";
  for (const [dy, inset] of [[-2, 4], [-1, 1], [0, 0], [1, 1], [2, 4]]) {
    ctx.fillRect(x - half + inset, y + dy, (half - inset) * 2, 1);
  }
}

function drawBar(x, y, width, ratio, [light, base, dark]) {
  const left = x - width / 2;
  const filled = Math.ceil(width * Math.min(1, Math.max(0, ratio)));
  put(left - 1, y, OUTLINE, width + 2, 5);
  put(left, y + 1, "#4a3a3c", width, 3);
  [light, base, dark].forEach((color, row) => put(left, y + 1 + row, color, filled, 1));
}

// ---------- 캐릭터와 도구 ----------

const LEVEL_COLORS = ["#3b4a5e", "#d9e2ea", "#f2c14e", "#7fe0c8", "#c99bff", "#ff8f7a"]; // 진화 단계마다

function drawLevel(tier, level, left, top) {
  const text = String(level);
  const width = text.length * 6 + 1;
  put(left + 31 - width, top + 21, OUTLINE, width + 2, 11);
  put(left + 32 - width, top + 22, LEVEL_COLORS[tier], width, 9);
  drawPixelText(ctx, text, left + 33 - width, top + 23, tier > 0 ? OUTLINE : "#ffffff");
}

// 머리 위의 표시: 진화할 수 있으면 금색 느낌표
function drawReady(cx, y) {
  const bob = Math.round(Math.sin(performance.now() / 180));
  put(cx - 4, y + bob, OUTLINE, 9, 11);
  put(cx - 3, y + 1 + bob, "#f2c14e", 7, 9);
  put(cx - 1, y + 2 + bob, OUTLINE, 3, 4);
  put(cx - 1, y + 7 + bob, OUTLINE, 3, 2);
}

function drawStars(cx, y) {
  for (let i = 0; i < 3; i++) {
    const angle = performance.now() / 260 + (i * Math.PI * 2) / 3;
    const [x, dy] = [cx + Math.cos(angle) * 8, y + Math.sin(angle) * 3];
    put(x - 2, dy - 1, OUTLINE, 5, 3);
    put(x - 1, dy - 2, OUTLINE, 3, 5);
    put(x - 1, dy, "#ffe26a", 3, 1);
    put(x, dy - 1, "#ffe26a", 1, 3);
  }
}

function breathing(art, x, y) {
  // 숨 쉬는 박자를 자리마다 조금씩 어긋나게 한다
  return art.idle[Math.floor(performance.now() / 520 + x * 0.7 + y * 0.4) % art.idle.length];
}

// 그림을 그리기 시작하는 높이. 언덕은 솟아 있고, 환생자는 적과 같은 높이의 길에 선다
const topOf = ({ character, y }) => y * TILE - (character?.road ? 2 : LIFT_DOTS);

const tallOf = (unit) => characterArt(unit).idle[0].tall;

// 머리 위에 띄우는 표시의 높이. 맨 윗줄에서도 화면 밖으로 나가지 않게 한다
const overHead = (unit, foot, gap) => Math.max(foot - tallOf(unit) - gap, 1 - HEADROOM * TILE);

// 도구에 탄 캐릭터의 발 높이(칸의 위에서 아래로). 맨 윗줄에서는 머리가 잘리지 않게 낮춰 앉힌다
const seatOf = ({ def, rider, y }) => def.boon ? BUILDING_SEAT.y : Math.max(17, tallOf(rider) + LIFT_DOTS - (y + HEADROOM) * TILE);

function drawUnit(unit) {
  const { character, x, y, swing = 0, facing = 1, tier } = unit;
  const left = x * TILE;
  const top = topOf(unit);
  if (isDown(unit)) return drawGrave(unit, left, top);
  const art = characterArt(unit);
  const lunge = swing > 0.5 && character.range < 1.9 ? facing * 3 : 0; // 가까이서 싸우면 한 발 나간다
  const shake = unit.hurt > 0.4 ? Math.round(Math.sin(unit.hurt * 40)) : 0;
  drawShadow(left + 16, top + 25, 13);
  if (unit.power > 1.05) drawPixelRing(left + 16, top + 25, 14, "#ffe07a", { squash: 0.35, step: 2 });
  if (character.lives && tier < character.lives.length - 1) drawSouls(left + 16, top + 8, tier);
  const sprite = swing > 0 ? art.attack : breathing(art, x, y);
  drawSprite(sprite, left + 16 + lunge + shake, top + 26, facing);
}

function drawFlame(x, y, [, light, base, dark]) {
  const flicker = Math.floor(performance.now() / 140 + x) % 2;
  put(x - 2, y - 2, dark, 5, 5);
  put(x - 1, y - 4 - flicker, dark, 3, 3 + flicker);
  put(x - 1, y - 2, base, 3, 4);
  put(x, y - 3 - flicker, base, 1, 2 + flicker);
  put(x, y - 1, light, 1, 2);
}

// 환생자 둘레를 떠도는 불꽃. 되살아난 횟수만큼 늘어난다
const SOUL_SPOTS = [[-19, 2], [20, 4], [-15, -14], [17, -13]];
function drawSouls(cx, cy, count) {
  SOUL_SPOTS.slice(0, count).forEach(([dx, dy], i) => drawFlame(cx + dx, Math.round(cy + dy + Math.sin(performance.now() / 300 + i * 1.7) * 1.5), RAMPS.soul));
}

function drawGrave(unit, left, top) {
  drawShadow(left + 16, top + 25, 13);
  drawSprite(graveArt(), left + 16, top + 26);
  if (unit.booked) drawFlame(left + 16, Math.round(top - 9 + Math.sin(performance.now() / 260) * 2), RAMPS.soul); // 살리는 값을 냈다
}

// 돌진한 공성추가 제자리에서 나가 있는 거리(칸). 빠르게 나갔다가 천천히 돌아온다
function dashOf(tool) {
  if (!tool.dash) return 0;
  const t = 1 - tool.dash;
  return (toolStats(tool).area.reach - 0.8) * (t < 0.3 ? t / 0.3 : 1 - (t - 0.3) / 0.7);
}

function drawTool(tool) {
  const { def, level, rider, x, y, dir, swing } = tool;
  const [dx, dy] = DIRECTIONS[dir];
  const view = !def.boon && isAimed(KINDS[def.kind].area) ? { 1: "Down", "-1": "Up" }[dy] ?? "" : "";
  const facing = view || def.boon ? 1 : tool.facing;
  const out = dashOf(tool);
  const left = x * TILE + toDots(dx * out);
  const top = y * TILE - LIFT_DOTS + toDots(dy * out);
  const [back, front] = toolArt(def, level, view)[swing > 0 || out > 0 ? "attack" : "idle"];
  const shake = tool.hurt > 0 ? Math.round(Math.sin(tool.hurt * 30) * 2) : 0;
  drawShadow(left + 16, top + 26, 15);
  if (tool.broken) ctx.globalAlpha = 0.45;
  drawSprite(back, left + 16 + shake, top + 27, facing);
  if (rider) {
    const art = characterArt(rider);
    const sprite = swing > 0 ? art.attack : breathing(art, x, y);
    if (def.boon) drawSprite(sprite, left + 16 + BUILDING_SEAT.x, top + seatOf(tool), tool.facing);
    else drawSprite(sprite, left + 16 - (view ? 0 : facing * 3) + shake, top + seatOf(tool), view ? rider.facing : facing);
  }
  drawSprite(front, left + 16 + shake, top + 27, facing);
  if (!tool.broken) return;
  // 부서진 도구에서 피어오르는 연기
  for (let i = 0; i < 6; i++) {
    const rise = (performance.now() / 60 + i * 6) % 34;
    ctx.globalAlpha = 0.6 * (1 - rise / 34);
    fillPixelCircle(ctx, left + 9 + i * 3 + Math.round(Math.sin(rise / 5 + i) * 2), Math.round(top + 14 - rise), 3, 1, i % 2 ? "#4a4650" : "#6f6a75");
  }
  ctx.globalAlpha = 1;
}

// 앞쪽만 공격하는 캐릭터와 도구가 보는 쪽. 레벨의 맞은편인 왼쪽 아래에 화살표로 보여준다
function drawDirection(area, dir, left, top) {
  if (!isAimed(area)) return;
  const [dx, dy] = DIRECTIONS[dir];
  put(left - 1, top + 21, OUTLINE, 11, 11);
  put(left, top + 22, "#5b3a86", 9, 9);
  for (let i = 0; i < 4; i++) {
    const [x, y] = [left + 4 + dx * (i - 1), top + 26 + dy * (i - 1)];
    if (dx) put(x, y - 3 + i, "#ffe07a", 1, 7 - i * 2);
    else put(x - 3 + i, y, "#ffe07a", 7 - i * 2, 1);
  }
}

// 레벨과 표시는 앞줄 캐릭터에 가려지지 않도록 모두 그린 뒤에 얹는다
function drawUnitMarks(unit) {
  const left = unit.x * TILE;
  const top = topOf(unit);
  if (isDown(unit)) return drawGraveMarks(unit, left, top);
  drawDirection(statsOf(unit).area, unit.dir, left, top);
  drawLevel(unit.tier, unit.level, left, top);
  if (unit.character.road) {
    const ratio = unit.hp / maxHpOf(unit);
    drawBar(left + 16, overHead(unit, top + 26, 6), 28, ratio, unit.hurt > 0.6 ? BAR_COLORS.white : ratio > 0.3 ? BAR_COLORS.soul : BAR_COLORS.red);
  }
  if (unit.stunUntil > state.time) drawStars(left + 16, overHead(unit, top + 26, 1));
  else if (canEvolve(unit)) drawReady(left + 16, overHead(unit, top + 26, 12));
}

// 무덤 위의 표시: 기다려야 하는 시간, 지금 살릴 수 있으면 느낌표
function drawGraveMarks(unit, left, top) {
  const text = String(Math.ceil(unit.wait));
  if (unit.wait > 0) drawOutlinedText(ctx, text, left + 17 - text.length * 3, top - (unit.booked ? 24 : 14), "#7df0dd");
  else if (canAfford(revivePrice(unit))) drawReady(left + 16, top - 18);
}

function drawToolMarks(tool) {
  const { level, rider, x, y } = tool;
  if (tool.dash > 0) return;
  const left = x * TILE;
  const top = y * TILE - LIFT_DOTS;
  drawDirection(toolStats(tool).area, tool.dir, left, top);
  drawLevel(0, level, left, top);
  const max = toolMaxHp(tool);
  if (tool.hp < max - 0.5 || tool === state.inspected) {
    drawBar(left + 16, top + 33, 26, tool.hp / max, tool.hurt > 0.5 ? BAR_COLORS.white : tool.hp > max * 0.35 ? BAR_COLORS.green : BAR_COLORS.red);
  }
  if (rider && canEvolve(rider)) drawReady(left + 16 + (tool.def.boon ? BUILDING_SEAT.x : 0), overHead(rider, top + seatOf(tool), 12));
}

function canEvolve(unit) {
  const step = pendingEvolution(unit);
  return Boolean(step && canAfford(step));
}

const areaImages = new Map();

// 공격 범위를 도트로 찍은 그림. 한가운데가 캐릭터가 선 칸의 가운데
function areaImage(area, dir) {
  const key = [...Object.values(area), isAimed(area) ? dir : ""].join("/");
  if (!areaImages.has(key)) {
    const half = Math.ceil(area.reach * TILE) + 2;
    const size = half * 2;
    const image = makeCanvas(size, size);
    const c = image.getContext("2d");
    const pixels = c.createImageData(size, size);
    const inside = (x, y) => inArea(area, dir, (x + 0.5 - half) / TILE, (y + 0.5 - half) / TILE);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!inside(x, y)) continue;
        const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        pixels.data.set(edge ? [255, 138, 85, 255] : [255, 120, 70, 56], (y * size + x) * 4);
      }
    }
    c.putImageData(pixels, 0, 0);
    areaImages.set(key, image);
  }
  return areaImages.get(key);
}

// 놓으려는 칸에 미리 세워 본 모습
function previewAt(x, y) {
  const ghost = { ...placing(), x, y };
  face(ghost, aimAt(ghost, x, y));
  return ghost;
}

// 놓으려는 칸, 가리킨 캐릭터, 창을 띄운 캐릭터의 공격 범위. 건물이면 힘을 받는 캐릭터를 테두리로 알려준다
function drawRange() {
  let thing = state.inspected;
  if (state.hover) {
    const { x, y } = state.hover;
    thing = placing() && canPlace(x, y) ? previewAt(x, y) : (occupantAt(x, y) ?? thing);
  }
  if (!thing || isDown(thing)) return;
  if (thing.def?.boon) [...state.units, ...state.tools.filter((tool) => tool !== thing && tool.rider)].filter((other) => thing.def.fits.includes((other.rider ?? other).character.id)).forEach(drawFrame);
  const stats = statsFor(thing);
  const cx = thing.x * TILE + TILE / 2;
  const cy = thing.y * TILE + TILE / 2;
  const image = areaImage(stats.area, thing.dir);
  ctx.drawImage(image, cx - image.width / 2, cy - image.height / 2);
  if (helpsOthers(stats)) drawPixelRing(cx, cy, toDots(stats.range), "#7fe0c8", { step: 5, size: 2 }); // 동료를 돕는 범위
}

// 자리를 고르는 동안에만 놓을 수 있는 칸을 나눠 밝히고, 가리킨 칸에는 미리 보여준다
function drawPlacementHint(x, y) {
  const hovered = state.hover && state.hover.x === x && state.hover.y === y;
  const tint = crackAt(x, y) ? "255, 150, 90" : "255, 230, 140"; // 금 간 땅은 다른 색으로
  ctx.fillStyle = `rgba(${tint}, ${hovered ? 0.6 : 0.25})`;
  ctx.fillRect(x * TILE + 1, y * TILE - LIFT_DOTS + 1, TILE - 2, TILE - 2);
  if (!hovered) return;
  const ghost = previewAt(x, y);
  ctx.globalAlpha = 0.6;
  if (ghost.def) drawTool(ghost);
  else drawUnit(ghost);
  ctx.globalAlpha = 1;
  drawDirection(statsFor(ghost).area, ghost.dir, x * TILE, topOf(ghost));
}

// 환생자를 놓는 동안에는 길을 밝힌다. 모든 입구의 적이 지나가는 칸은 더 밝다.
// 적이 나오는 곳에 가까워서 세울 수 없는 칸은 붉게 칠한다
function drawRoadHints() {
  const { gates, spots } = currentMap();
  for (const gate of gates) {
    for (let step = 0; step <= STAGE.spawnGap; step++) {
      const { x, y } = cellOnRoute(gate.start + step, gate);
      put(x * TILE + 1, y * TILE + 1, "rgba(200, 40, 40, 0.45)", TILE - 2, TILE - 2);
      for (let i = 0; i < 12; i++) for (const side of [i, 11 - i]) put(x * TILE + 10 + side, y * TILE + 8 + i, "rgba(255, 220, 210, 0.7)", 2, 1);
    }
  }
  for (const spot of spots) {
    const light = gates.every((gate) => passes(gate, spot)) ? 0.38 : 0.16;
    if (canPlace(spot.x, spot.y)) put(spot.x * TILE + 1, spot.y * TILE + 1, `rgba(125, 240, 221, ${light})`, TILE - 2, TILE - 2);
  }
}

function drawFrame(thing) {
  const [left, top] = [thing.x * TILE, thing.y * TILE - (thing.character?.road ? 0 : LIFT_DOTS)];
  const color = Math.floor(performance.now() / 300) % 2 ? "#ffe07a" : "#ffffff";
  put(left, top, color, TILE, 2);
  put(left, top + TILE - 2, color, TILE, 2);
  put(left, top, color, 2, TILE);
  put(left + TILE - 2, top, color, 2, TILE);
}

// 태우는 중에 누를 수 있는 대상, 내리는 중이면 타기 전에 있던 자리를 표시한다
function drawChoices() {
  const { boarding, moving } = state;
  if (boarding) (boarding.unit ? state.tools.filter((tool) => canRide(boarding.unit, tool)) : state.units.filter((unit) => canRide(unit, boarding.tool))).forEach(drawFrame);
  const home = moving?.tool && moving.thing.home;
  if (home && canPlace(home.x, home.y)) drawFrame(home);
}

// ---------- 적과 성 ----------

// 환생자에게 막힌 적이 벌려 서는 자리: [뒤로 물러난 거리, 길 옆으로 벗어난 거리] (도트)
const HELD_SPOTS = [[0, 0], [3, -8], [3, 8], [9, -4], [9, 5], [13, 0]];

// 막힌 적은 자리를 벌려 서고, 때릴 때는 환생자 쪽으로 몸을 내민다
function leanOf(enemy) {
  if (!enemy.lean) return [0, 0];
  const ahead = pointOnRoute(enemy.distance + 0.25, enemy.gate);
  const [dx, dy] = [(ahead.x - enemy.x) * 4, (ahead.y - enemy.y) * 4];
  const [back, side] = enemy.def.boss ? [14, 0] : HELD_SPOTS[enemy.slot % HELD_SPOTS.length]; // 덩치가 큰 보스는 더 물러선다
  const push = enemy.swing * 5 - back * enemy.lean;
  return [Math.round(dx * push - dy * side * enemy.lean), Math.round(dy * push + dx * side * enemy.lean * 0.7)];
}

function drawEnemy(enemy) {
  const { def } = enemy;
  const frames = enemyArt(enemy.type);
  const frame = frames[Math.floor(enemy.walked * (def.boss ? 5 : 4)) % frames.length];
  const [leanX, leanY] = leanOf(enemy);
  const footX = toDots(enemy.x) + TILE / 2 + leanX;
  const footY = toDots(enemy.y) + 24 + leanY;
  const half = Math.round(10 * (def.size ?? 1));
  drawShadow(footX, footY - 1, half);
  if (def.boss && enemy.haste > 1) drawPixelRing(footX, footY - 1, half + 4, "#ff5a3a", { squash: 0.35, size: 2, step: 3 });
  // 지속 피해의 표시는 몸의 앞뒤에 그린다. 여러 가지에 당하고 있으면 몸의 색이 번갈아 바뀐다
  const now = performance.now();
  const signs = signsOf(enemy);
  const spot = { x: footX, y: footY - frame.gap, half, tall: frame.tall - frame.gap, size: def.boss ? 2 : 1, now, seed: (enemy.seed ??= Math.random()) };
  for (const kind of signs) SIGNS[kind].back?.(spot);
  drawSprite(frame, footX, footY, enemy.facing);
  if (signs.length > 0) {
    ctx.globalAlpha = 0.34 + Math.sin(now / 110) * 0.1;
    drawSprite(tintOf(frame, SIGNS[signs[Math.floor(now / 350) % signs.length]].tint), footX, footY, enemy.facing);
    ctx.globalAlpha = 1;
    for (const kind of signs) SIGNS[kind].front(spot);
  }

  const slowed = enemy.slowUntil > state.time;
  if (slowed) for (const [dx, dy] of [[-8, -2], [-2, 0], [5, -1], [9, -3]]) put(footX + dx, footY + dy, "#a8ecff", 2, 2);
  const top = footY - frames[0].tall - 6;
  const width = def.boss ? 44 : def.elite ? 22 : 16;
  drawBar(footX, top, width, enemy.hp / enemy.maxHp, def.boss ? BAR_COLORS.gold : BAR_COLORS.red);
  if (enemy.shield > 0) drawBar(footX, top - 5, width, enemy.shield / (enemy.maxHp * 0.1), BAR_COLORS.shield);
  if (!def.boss) drawGrade(footX, top - 4, gradeOf(def));
  if (enemy.stunUntil > state.time) drawStars(footX, top + 6);
}

// 2등급과 3등급 적은 체력 막대 위에 등급만큼 표식을 단다. 등급이 높을수록 성을 많이 깎는다
function drawGrade(cx, y, grade) {
  if (grade < 2) return;
  const left = cx - grade * 2;
  put(left - 1, y - 1, OUTLINE, grade * 4 + 1, 5);
  for (let i = 0; i < grade; i++) put(left + i * 4, y, grade > 2 ? "#ff9a4a" : "#d9e2ea", 3, 3);
}

// 성은 기지 칸을 바닥으로 삼아 위로 솟는다
function drawCastle([tileX, tileY]) {
  const ruined = state.castleHp === 0;
  const shake = Math.round(Math.sin(state.hitFlash * 25) * state.hitFlash * 2);
  const footX = tileX * TILE + TILE / 2 + shake;
  const footY = tileY * TILE + TILE - LIFT_DOTS; // 앞줄 언덕에 가려지지 않는 높이
  drawSprite(ruined ? CASTLE_ART.ruined : CASTLE_ART.standing, footX, footY);
  const ratio = state.castleHp / castleMax();
  const color = state.hitFlash > 0.5 ? BAR_COLORS.white : ratio > 0.3 ? BAR_COLORS.green : BAR_COLORS.red;
  drawBar(tileX * TILE + TILE / 2, footY - CASTLE_ART.standing.tall - 6, 28, ratio, color);
}

// 적이 가는 방향으로 흐르는 점선
function drawRouteHint(time) {
  for (const gate of currentMap().gates) {
    for (let distance = gate.start + ((time * 0.4) % 0.5); distance < gate.join; distance += 0.5) {
      const { x, y } = pointOnRoute(distance, gate);
      put(toDots(x) + 15, toDots(y) + 14, "rgba(110, 72, 40, 0.35)", 3, 3);
    }
  }
}

function drawZone(zone) {
  const cx = toDots(zone.x) + TILE / 2;
  const cy = toDots(zone.y) + 16;
  const colors = FX_COLORS[zone.color] ?? FX_COLORS.arcane;
  const radius = toDots(zone.radius);
  ctx.globalAlpha = Math.min(1, (zone.until - state.time) * 2) * 0.4;
  fillPixelCircle(ctx, cx, cy, radius, 0.8, colors[2]);
  ctx.globalAlpha = Math.min(1, (zone.until - state.time) * 2) * 0.9;
  for (let i = 0; i < 26; i++) {
    const angle = i * 2.4;
    const distance = radius * Math.sqrt((i + 0.5) / 26);
    const beat = (performance.now() / 90 + i * 3) % 10;
    put(cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance * 0.8 - beat * 0.6, colors[beat < 5 ? 1 : 2], 2, 2);
  }
  ctx.globalAlpha = 1;
}

// ---------- 공격 효과. t는 0에서 1로 흐른다 ----------

// 가운데가 두꺼운 초승달 모양의 칼자국
function drawCrescent(cx, cy, radius, start, sweep, thickness, colors) {
  const size = radius > 20 ? 2 : 1; // 큰 칼자국은 굵은 점으로 찍는다
  const count = Math.ceil((radius * sweep * 1.4) / size);
  for (let depth = 0; depth <= thickness; depth += size) {
    ctx.fillStyle = colors[depth === 0 ? 0 : depth < thickness * 0.55 ? 1 : 2];
    for (let i = 0; i <= count; i++) {
      const along = i / count;
      if (Math.round(Math.sin(along * Math.PI) * thickness) < depth) continue;
      const angle = start + along * sweep;
      ctx.fillRect(Math.round(cx + Math.cos(angle) * (radius - depth)), Math.round(cy + Math.sin(angle) * (radius - depth)), size, size);
    }
  }
}

function drawShot(cx, cy, fromX, fromY, t, colors) {
  const angle = Math.atan2(cy - fromY, cx - fromX);
  const tipX = fromX + (cx - fromX) * t;
  const tipY = fromY + (cy - fromY) * t;
  const at = (back, side, color) => put(tipX - Math.cos(angle) * back - Math.sin(angle) * side, tipY - Math.sin(angle) * back + Math.cos(angle) * side, color);
  for (let i = 0; i < 18; i += 0.5) {
    at(i, 1, OUTLINE);
    at(i, 0, i > 4 ? "#c98f55" : colors[0]);
  }
  for (let i = 1; i < 5; i += 0.5) for (const side of [-1, 1]) at(i, side * i * 0.5, colors[i < 3 ? 1 : 2]); // 화살촉
  for (let i = 13; i < 18; i += 0.5) for (const side of [-2, -1, 1, 2]) at(i + Math.abs(side), side, Math.abs(side) > 1 ? "#c93f3f" : "#f07a68"); // 깃
}

function drawSparks(cx, cy, t, colors, count, reach) {
  const size = t < 0.4 ? 3 : t < 0.75 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.2;
    const distance = reach * (0.35 + t * [0.75, 0.45, 0.6][i % 3]);
    put(cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance, colors[i % 3], size, size);
  }
}

function drawExplosion(cx, cy, t, radius, colors) {
  if (t < 0.6) {
    const grow = Math.min(1, 0.45 + t * 1.3);
    const see = radius > 30 ? 0.7 : 1; // 큰 폭발은 조금 옅게
    ctx.globalAlpha = (0.75 - t * 0.6) * see;
    fillPixelCircle(ctx, cx, cy, Math.round(radius * grow), 1, colors[2]);
    ctx.globalAlpha = (1 - t) * see;
    fillPixelCircle(ctx, cx, cy, Math.round(radius * grow * 0.65), 1, colors[1]);
    fillPixelCircle(ctx, cx, cy, Math.max(1, Math.round(radius * 0.35 * (1 - t))), 1, colors[0]);
    ctx.globalAlpha = 1;
  }
  drawPixelRing(cx, cy, radius * (0.5 + t * 0.5), colors[1], { size: t < 0.5 ? 2 : 1, step: 3 });
  drawSparks(cx, cy, t, colors, 14, radius);
}

function drawBall(cx, cy, fromX, fromY, t, colors, size = 5) {
  for (let i = 4; i >= 0; i--) {
    const behind = Math.max(0, t - i * 0.07);
    const x = Math.round(fromX + (cx - fromX) * behind);
    const y = Math.round(fromY + (cy - fromY) * behind);
    fillPixelCircle(ctx, x, y, Math.max(1, size - i), 1, colors[i === 0 ? 2 : 3]);
    if (i === 0) {
      fillPixelCircle(ctx, x, y, size - 2, 1, colors[1]);
      fillPixelCircle(ctx, x - 1, y - 1, 1, 1, colors[0]);
    }
  }
}

function drawGain(icon, amount, color, cx, y) {
  const text = `+${amount}`;
  const left = cx - Math.round((14 + text.length * 6) / 2);
  ctx.drawImage(icon, left, y - 2);
  drawOutlinedText(ctx, text, left + 14, y, color);
}

// 각 효과: (cx, cy) 맞은 곳, (sx, sy) 쏜 곳, r 도트로 바꾼 반지름, c 색 묶음
const EFFECTS = {
  slash({ cx, cy, t, c }) {
    drawCrescent(cx, cy, 14, -1.8 + t * 1.1, 2.1, 5 * (1 - t * 0.6), c);
    for (const [x, y] of [[6, -5], [9, 1], [3, 5], [-2, -7]]) put(cx + x * (1 + t), cy + y * (1 + t), "#fff3b0", 2, 2);
  },
  bigslash({ cx, cy, t, c }) {
    drawCrescent(cx, cy, 30, -2.4 + t * 1.8, 2.6, 9 * (1 - t * 0.7), c);
    drawCrescent(cx, cy, 22, -2.6 + t * 1.8, 2, 4 * (1 - t), c);
    drawSparks(cx, cy, t, c, 10, 30);
  },
  spin({ cx, cy, t, r, c }) {
    for (let i = 0; i < 3; i++) drawCrescent(cx, cy, r * (0.55 + i * 0.2), t * 7 + i * 2.1, 2.2, 7 * (1 - t * 0.7), c);
    drawPixelRing(cx, cy, r, c[2], { step: 5, size: 2 });
  },
  stab({ cx, cy, sx, sy, t, c }) {
    const angle = Math.atan2(cy - sy, cx - sx);
    for (const [side, delay] of [[-5, 0], [4, 0.15], [0, 0.3]]) {
      const push = Math.max(0, t - delay) * 16;
      const x = cx - Math.sin(angle) * side + Math.cos(angle) * (push - 12);
      const y = cy + Math.cos(angle) * side + Math.sin(angle) * (push - 12);
      drawPixelLine(x, y, x + Math.cos(angle) * 12, y + Math.sin(angle) * 12, c[1], 2);
      put(x + Math.cos(angle) * 13, y + Math.sin(angle) * 13, "#ffffff", 2, 2);
    }
    if (t > 0.4) drawSparks(cx, cy, t, c, 5, 12);
  },
  quake({ cx, cy, t, r }) {
    const radius = (r || 14) * (0.35 + t * 0.65);
    drawPixelRing(cx, cy + 8, radius, "#fff0c0", { squash: 0.8, size: 2, step: 3 });
    drawPixelRing(cx, cy + 8, radius * 0.8, "#c98f55", { squash: 0.8, size: 2, step: 4 });
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4;
      const distance = radius * (0.5 + (i % 4) * 0.15);
      put(cx + Math.cos(angle) * distance, cy + 8 + Math.sin(angle) * distance * 0.8 - Math.sin(t * Math.PI) * (8 + (i % 3) * 5), i % 2 ? "#8a6a48" : "#d8b98a", 3, 3);
    }
  },
  beam({ cx, cy, sx, sy, t, c }) {
    const thick = Math.max(1, Math.round(7 * (1 - t)));
    drawPixelLine(sx, sy, cx, cy, c[2], thick + 2);
    drawPixelLine(sx, sy, cx, cy, c[1], thick);
    drawPixelLine(sx, sy, cx, cy, c[0], Math.max(1, thick - 3));
    drawSparks(sx + (cx - sx) * t, sy + (cy - sy) * t, t, c, 8, 12);
  },
  // 돌진이 지나간 자리에 이는 흙먼지와 끝에서 부딪히는 불꽃
  charge({ cx, cy, sx, sy, t }) {
    for (let i = 0; i < 22; i++) {
      const at = (i + 0.5) / 22;
      const age = t * 1.5 - at * 0.3;
      if (age <= 0 || age >= 1) continue;
      const size = age < 0.35 ? 4 : age < 0.7 ? 3 : 2;
      ctx.globalAlpha = 1 - age;
      put(sx + (cx - sx) * at + ((i * 7) % 13) - 6, sy + (cy - sy) * at + 8 + ((i * 5) % 9) - 4 - age * 12, i % 3 ? "#d8b98a" : "#f3e2c0", size, size);
    }
    ctx.globalAlpha = 1;
    if (t > 0.18 && t < 0.6) drawExplosion(cx, cy, (t - 0.18) / 0.42, 18, FX_COLORS.storm);
  },
  wave({ cx, cy, sx, sy, t, c }) {
    const angle = Math.atan2(cy - sy, cx - sx);
    for (const behind of [0.12, 0]) {
      const at = Math.max(0, t - behind);
      drawCrescent(sx + (cx - sx) * at, sy + (cy - sy) * at, 17, angle - 1.15, 2.3, behind ? 3 : 7, behind ? [c[2], c[2], c[3]] : c);
    }
  },
  arrow: ({ cx, cy, sx, sy, t, c }) => drawShot(cx, cy, sx, sy, t, c),
  snipe({ cx, cy, sx, sy, t }) {
    drawPixelLine(sx, sy, sx + (cx - sx) * t, sy + (cy - sy) * t, "rgba(255, 240, 180, 0.6)", 2);
    drawShot(cx, cy, sx, sy, t, FX_COLORS.fire);
    if (t > 0.7) drawPixelRing(cx, cy, 10, "#ff6a4a", { step: 2 });
  },
  dagger({ cx, cy, sx, sy, t }) {
    const [x, y] = [sx + (cx - sx) * t, sy + (cy - sy) * t];
    const turn = t * 14;
    drawPixelLine(x - Math.cos(turn) * 5, y - Math.sin(turn) * 5, x + Math.cos(turn) * 6, y + Math.sin(turn) * 6, OUTLINE, 3);
    drawPixelLine(x - Math.cos(turn) * 5, y - Math.sin(turn) * 5, x + Math.cos(turn) * 6, y + Math.sin(turn) * 6, "#eef6fb", 1);
  },
  gun({ cx, cy, sx, sy, t }) {
    drawPixelLine(sx + (cx - sx) * Math.max(0, t - 0.3), sy + (cy - sy) * Math.max(0, t - 0.3), sx + (cx - sx) * t, sy + (cy - sy) * t, "#ffe27a", 2);
    drawSparks(cx, cy, t, FX_COLORS.fire, 6, 9);
  },
  shadow({ cx, cy, t }) {
    const reach = 15 * Math.min(1, t * 2.4);
    for (const side of [-1, 1]) {
      drawPixelLine(cx - reach * side, cy - reach, cx + reach * side, cy + reach, "#3a1a5c", t < 0.6 ? 5 : 3);
      drawPixelLine(cx - reach * side, cy - reach, cx + reach * side, cy + reach, "#e2b8ff", t < 0.6 ? 2 : 1);
    }
  },
  burst({ cx, cy, sx, sy, t, r, c }) {
    if (t < 0.35) drawBall(cx, cy, sx, sy - 6, t / 0.35, c, 6);
    else drawExplosion(cx, cy, (t - 0.35) / 0.65, r, c);
  },
  rain({ cx, cy, t, r }) {
    for (let i = 0; i < 16; i++) {
      const angle = i * 2.4;
      const distance = r * Math.sqrt((i + 0.5) / 16);
      const fall = Math.min(1, Math.max(0, t * 2 - (i % 5) * 0.18));
      const x = cx + Math.cos(angle) * distance;
      const y = cy + Math.sin(angle) * distance + 6 - (1 - fall) * 60;
      if (fall > 0) drawPixelLine(x + 3, y - 9, x, y, fall < 1 ? "#f7fbfd" : "#b98a58", 1);
    }
    drawPixelRing(cx, cy, r, "#d9f3ff", { step: 5 });
  },
  fall({ cx, cy, t, r, c, color }) {
    const radius = r || 10;
    if (color === "fire") {
      // 비스듬히 떨어지는 운석
      if (t < 0.45) drawBall(cx, cy, cx - 50, cy - 110, t / 0.45, c, Math.max(7, Math.round(radius * 0.35)));
      else drawExplosion(cx, cy, (t - 0.45) / 0.55, radius, c);
      return;
    }
    const half = Math.max(1, Math.round(radius * 0.5 * Math.sin(Math.min(1, t * 1.4) * Math.PI)));
    ctx.globalAlpha = 0.55;
    put(cx - half, cy - 90, c[1], half * 2, 96);
    ctx.globalAlpha = 0.95;
    put(cx - Math.ceil(half / 2), cy - 90, c[0], half, 98);
    ctx.globalAlpha = 1;
    drawPixelRing(cx, cy + 6, radius * (0.4 + t * 0.6), c[1], { squash: 0.6, size: 2, step: 3 });
  },
  lob({ cx, cy, sx, sy, t, r, c }) {
    if (t < 0.6) {
      const at = t / 0.6;
      const x = Math.round(sx + (cx - sx) * at);
      const y = Math.round(sy + (cy - sy) * at - Math.sin(at * Math.PI) * 44);
      fillPixelCircle(ctx, x, y, 6, 1, OUTLINE);
      fillPixelCircle(ctx, x, y, 5, 1, "#8b9295");
      fillPixelCircle(ctx, x - 1, y - 2, 2, 1, "#d0d3cf");
      return;
    }
    const after = (t - 0.6) / 0.4;
    drawPixelRing(cx, cy + 6, r * (0.4 + after * 0.6), "#e8d6b0", { squash: 0.8, size: 3, step: 5 });
    drawSparks(cx, cy, after, ["#d0d3cf", "#959c9b", "#c98f55"], 14, r);
  },
  // 앞 절반은 날아가는 구슬, 뒤 절반은 터지는 불꽃
  magic({ cx, cy, sx, sy, t, c }) {
    if (t < 0.5) drawBall(cx, cy, sx, sy - 10, t * 2, c);
    else drawExplosion(cx, cy, (t - 0.5) * 2, 17, c);
  },
  chain({ sx, sy, t, c, points }) {
    let from = [sx, sy];
    points.forEach(([x, y], n) => {
      const to = [toDots(x) + TILE / 2, toDots(y) + 11];
      let last = from;
      for (let i = 1; i <= 5; i++) {
        const jag = i === 5 ? 0 : (hash(i + n * 7, Math.floor(t * 5), 3) - 0.5) * 16;
        const next = [from[0] + ((to[0] - from[0]) * i) / 5 + jag, from[1] + ((to[1] - from[1]) * i) / 5 - jag];
        drawPixelLine(...last, ...next, c[2], 3);
        drawPixelLine(...last, ...next, c[0], 1);
        last = next;
      }
      drawSparks(...to, t, c, 5, 9);
      from = to;
    });
  },
  // 발밑에서 퍼지는 고리와 위로 떠오르는 별
  levelup({ cx, cy, t }) {
    drawPixelRing(cx, cy + 13, 8 + t * 10, "#fff3b0", { squash: 0.4 });
    for (let i = 0; i < 10; i++) {
      const x = Math.round(cx - 15 + i * 3.3);
      const y = Math.round(cy + 12 - t * (16 + ((i * 7) % 15)));
      const arm = i % 3 === 0 ? 2 : 1;
      put(x - arm, y, "#ffd35c", arm * 2 + 1, 1);
      put(x, y - arm, "#ffd35c", 1, arm * 2 + 1);
      put(x, y, "#ffffff");
    }
  },
  // 진화는 금빛, 환생은 영혼의 빛
  evolve({ cx, cy, t, c, color }) {
    const [, glow, base] = color ? c : FX_COLORS.holy;
    const half = Math.round(15 * Math.sin(Math.min(1, t * 1.2) * Math.PI));
    if (half > 0) {
      ctx.globalAlpha = 0.45;
      put(cx - half, cy - 70, base, half * 2, 88);
      ctx.globalAlpha = 0.8;
      put(cx - Math.ceil(half / 2), cy - 70, "#ffffff", half, 88);
      ctx.globalAlpha = 1;
    }
    for (const delay of [0, 0.2, 0.4]) if (t > delay) drawPixelRing(cx, cy + 14, (t - delay) * 46, glow, { squash: 0.45, size: 2, step: 3 });
    drawSparks(cx, cy - 6, t, color ? c : FX_COLORS.holy, 20, 44);
  },
  crit({ cx, cy, t }) {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const [near, far] = [4 + t * 8, (i % 2 ? 9 : 15) + t * 6];
      drawPixelLine(cx + Math.cos(angle) * near, cy + Math.sin(angle) * near, cx + Math.cos(angle) * far, cy + Math.sin(angle) * far, i % 2 ? "#ffd35c" : "#fff8d8", 1);
    }
  },
  miss({ cx, cy, t }) {
    drawOutlinedText(ctx, "MISS", cx - 12, cy - 14 - Math.round(t * 8), "#dfe8ee");
  },
  ring({ cx, cy, t, r, c }) {
    drawPixelRing(cx, cy + 6, r * t, c[1], { squash: 0.8, size: 2, step: 3 });
    drawPixelRing(cx, cy + 6, r * t * 0.85, c[2], { squash: 0.8, step: 3 });
  },
  boom({ cx, cy, t }) {
    drawExplosion(cx, cy, t, 34, FX_COLORS.fire);
    drawExplosion(cx - 12, cy - 10, Math.max(0, t * 1.3 - 0.3), 18, FX_COLORS.storm);
  },
  enemyShot({ cx, cy, sx, sy, t, shot }) {
    const at = Math.min(1, t / 0.7);
    const [x, y] = [sx + (cx - sx) * at, sy + (cy - sy) * at];
    if (t > 0.7) return drawExplosion(cx, cy, (t - 0.7) / 0.3, 16, shot === "dark" ? FX_COLORS.dark : FX_COLORS.fire);
    if (shot === "axe") {
      const turn = t * 16;
      drawPixelLine(x - Math.cos(turn) * 8, y - Math.sin(turn) * 8, x + Math.cos(turn) * 8, y + Math.sin(turn) * 8, "#96633a", 2);
      put(x + Math.cos(turn) * 8 - 3, y + Math.sin(turn) * 8 - 3, OUTLINE, 8, 8);
      put(x + Math.cos(turn) * 8 - 2, y + Math.sin(turn) * 8 - 2, "#dfe8ee", 6, 6);
    } else if (shot === "rock") {
      fillPixelCircle(ctx, Math.round(x), Math.round(y), 8, 1, OUTLINE);
      fillPixelCircle(ctx, Math.round(x), Math.round(y), 7, 1, "#8b9295");
      fillPixelCircle(ctx, Math.round(x) - 2, Math.round(y) - 2, 3, 1, "#d0d3cf");
    } else drawBall(cx, cy, sx, sy, at, shot === "dark" ? FX_COLORS.dark : FX_COLORS.fire, 8);
  },
  // 땅이 무너져 길이 날 때 튀는 흙덩이와 먼지
  crumble({ cx, cy, t, x, y }) {
    const spin = hash(x, y) * Math.PI * 2; // 칸마다 다르게 흩어진다
    ctx.globalAlpha = 0.75 * (1 - t);
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4 + spin;
      const reach = 6 + (i % 3) * 5 + t * 8;
      fillPixelCircle(ctx, Math.round(cx + Math.cos(angle) * reach), Math.round(cy + 6 + Math.sin(angle) * reach * 0.6 - t * 10), Math.round(4 + (i % 3) * 2 + t * 4), 0.8, i % 2 ? "#d8b98a" : "#f3e2c0");
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 12; i++) {
      const at = Math.min(1, t * 1.35);
      if (at >= 1) break;
      const angle = i * 2.4 + spin + 0.7;
      const reach = (7 + (i % 4) * 5) * (0.4 + at);
      const lift = Math.sin(at * Math.PI) * (12 + (i % 3) * 7);
      const size = 2 + (i % 3);
      put(cx + Math.cos(angle) * reach, cy + 8 + Math.sin(angle) * reach * 0.6 - lift, i % 4 === 0 ? "#6da548" : i % 2 ? "#8a6a48" : "#5a4024", size + 1, size);
    }
  },
  // 적이 환생자를 때리는 불똥
  clash({ cx, cy, t }) {
    drawSparks(cx, cy + 2, t, FX_COLORS.storm, 6, 13);
  },
  // 쓰러진 환생자에게서 빠져나가는 영혼
  soul({ cx, cy, t, c }) {
    drawPixelRing(cx, cy + 12, t * 30, c[1], { squash: 0.45, size: 2, step: 3 });
    ctx.globalAlpha = 1 - t * 0.8;
    const y = Math.round(cy - t * 34);
    const x = Math.round(cx + Math.sin(t * 9) * 4);
    fillPixelCircle(ctx, x, y, 7, 1, c[2]);
    fillPixelCircle(ctx, x, y - 1, 5, 1, c[1]);
    for (let i = 1; i < 6; i++) put(x - 5 + i, y + 5 + i * 2, c[i < 4 ? 1 : 2], 10 - i * 2, 2);
    put(x - 3, y - 2, c[3], 2, 3);
    put(x + 2, y - 2, c[3], 2, 3);
    ctx.globalAlpha = 1;
  },
  castleHit({ cx, cy, t, amount }) {
    ctx.save();
    ctx.translate(cx - 12, cy - 54 - Math.round(t * 12));
    ctx.scale(2, 2);
    drawOutlinedText(ctx, `-${amount}`, 0, 0, t < 0.7 ? "#ff8f7a" : "#c95a4a");
    ctx.restore();
  },
  // 다친 곳을 고치는 초록 더하기와, 채운 체력
  mend({ cx, cy, t, amount }) {
    ctx.globalAlpha = t < 0.7 ? 1 : 0.5;
    [[-9, 6, 0], [7, 9, 0.2], [-1, 1, 0.35]].forEach(([dx, dy, delay]) => {
      const at = t - delay;
      if (at <= 0) return;
      const [x, y] = [cx + dx, cy + dy - Math.round(at * 26)];
      put(x - 3, y - 1, OUTLINE, 7, 3);
      put(x - 1, y - 3, OUTLINE, 3, 7);
      put(x - 2, y, "#a8f07c", 5, 1);
      put(x, y - 2, "#a8f07c", 1, 5);
    });
    const text = `+${amount}`;
    ctx.globalAlpha = t < 0.88 ? 1 : 0.5;
    if (amount) drawOutlinedText(ctx, text, cx + 1 - text.length * 3, cy - 12 - Math.round(t * 10), "#c9ff9c");
    ctx.globalAlpha = 1;
  },
  coin({ cx, cy, t, amount }) {
    ctx.globalAlpha = t < 0.7 ? 1 : 0.5;
    drawGain(ICONS.coin, amount, "#ffe07a", cx, cy - 5 - Math.round(t * 16));
    ctx.globalAlpha = 1;
  },
  core({ cx, cy, t, amount }) {
    ctx.globalAlpha = t < 0.7 ? 1 : 0.5;
    drawGain(ICONS.core, amount, "#e2b8ff", cx, cy - 20 - Math.round(t * 16));
    ctx.globalAlpha = 1;
  },
};

function drawEffect(effect) {
  const { kind, x, y, age, fromX = 0, fromY = 0, color, radius } = effect;
  EFFECTS[kind]({
    ...effect,
    t: age / EFFECT_TIME[kind],
    cx: toDots(x) + TILE / 2,
    cy: toDots(y) + 11,
    sx: toDots(fromX) + TILE / 2,
    sy: toDots(fromY) + 12,
    r: radius ? toDots(radius) : 0,
    c: FX_COLORS[color] ?? (kind === "magic" ? FX_COLORS.arcane : FX_COLORS.steel),
  });
}

// 큰 폭발은 땅에 그려서 적과 캐릭터를 가리지 않게 한다. 숫자는 날아오던 것이 터지는 때
const BLAST_FROM = { burst: 0.35, fall: 0.45 };
function isGroundBlast({ kind, color, age, radius = 0 }) {
  if (radius < 1 || !(kind in BLAST_FROM) || (kind === "fall" && color !== "fire")) return false;
  return age / EFFECT_TIME[kind] >= BLAST_FROM[kind];
}

// ---------- 한 장면 ----------

function drawThing(thing) {
  ctx.globalAlpha = thing === state.moving?.thing ? 0.4 : 1; // 옮기는 중이면 흐리게
  if (thing.def) drawTool(thing);
  else drawUnit(thing);
  ctx.globalAlpha = 1;
}

function draw(time) {
  const scale = canvas.width / (COLS * TILE);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, 0, HEADROOM * TILE * scale);
  ctx.imageSmoothingEnabled = false;

  // 바닥을 먼저, 그 위에 언덕과 적을 뒤쪽 줄부터 그려 앞뒤가 맞게 한다
  const { tiles } = currentMap();
  const art = tileArt();
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (tiles[y][x] !== "H") ctx.drawImage(art[y][x], x * TILE, y * TILE);
    }
  }
  drawRouteHint(time);
  const base = STAGE.route[STAGE.route.length - 1];
  const chosen = state.selected || state.moving ? placing() : null;
  if (chosen?.character?.road) drawRoadHints();

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (tiles[y][x] !== "H") continue;
      ctx.drawImage(art[y][x], x * TILE, y * TILE - LIFT_DOTS);
      if (chosen && canPlace(x, y)) drawPlacementHint(x, y);
    }
  }
  if (chosen?.character?.road && state.hover && canPlace(state.hover.x, state.hover.y)) drawPlacementHint(state.hover.x, state.hover.y);
  state.zones.forEach(drawZone);
  state.effects.filter(isGroundBlast).forEach(drawEffect);
  for (let y = 0; y < ROWS; y++) {
    const row = [...state.tools, ...state.units].filter((thing) => thing.y === y && !thing.dash);
    for (const thing of row) if (!thing.character?.road) drawThing(thing);
    for (const enemy of state.enemies) if (Math.ceil(enemy.y) === y) drawEnemy(enemy);
    // 길에 선 환생자는 맞붙은 적보다 앞에 보인다. 적이 아래에서 올라오면 그 줄까지 그린 뒤에 그린다
    for (const unit of state.units) if (unit.character.road && unit.y + (unit.dir === 1 ? 1 : 0) === y) drawThing(unit);
    if (base[1] === y) drawCastle(base);
  }
  for (const tool of state.tools) if (tool.dash) drawTool(tool);
  state.tools.forEach(drawToolMarks);
  state.units.forEach(drawUnitMarks);
  drawChoices();
  drawRange();
  state.effects.filter((effect) => !isGroundBlast(effect)).forEach(drawEffect);
}

// 도트 하나가 화면 픽셀 정수 개가 되도록 캔버스 크기를 정한다
function resize() {
  const width = canvas.clientWidth * (window.devicePixelRatio || 1);
  const scale = Math.max(2, Math.ceil(width / (COLS * TILE))); // 캐릭터 그림이 뭉개지지 않게 두 배 아래로는 줄이지 않는다
  canvas.width = COLS * TILE * scale;
  canvas.height = (ROWS + HEADROOM) * TILE * scale;
  setArtScale(scale);
}
