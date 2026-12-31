// 성을 짓는 도구와 성 그리기. 방의 생김새는 castle.js에 적혀 있다
// 모든 방은 큰 판(WORLD) 한 장에 맞붙어 있어서, 문이나 검은 화면 없이 그대로 걸어서 다닌다
"use strict";

const AIR = 0, SOLID = 1, PLAT = 2, SPIKE = 3, CRACK = 4, LOCK = 5;
const ROOMS = {}, CELLS = {};

// ---- 큰 판 ---- 왼쪽 위 칸이 (WX, WY)이고, 방 칸으로 WW x WH만큼 넓다. 방이 없는 자리는 모두 돌이다
// 게임 안의 자리(점)는 모두 이 판의 왼쪽 위에서 잰다. 방을 지을 때만 그 방의 왼쪽 위에서 잰 칸을 쓴다
const WX = -16, WY = -11, WW = 38, WH = 20;
const WORLD = {
  w: WW * COLS, h: WH * ROWS, t: new Uint8Array(WW * COLS * WH * ROWS).fill(SOLID), cells: new Array(WW * WH).fill(null),
  at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? SOLID : this.t[y * this.w + x]; },
  room(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.cells[Math.floor(y / ROWS) * WW + Math.floor(x / COLS)]; }, // 이 칸이 속한 방
};
const zoneAt = (x, y) => WORLD.room(Math.floor(x / TILE), Math.floor(y / TILE));
const GROUND_Y = (1 - WY) * VIEW_H; // 땅 위에 있는 방들(cy가 0)의 바닥. 하늘 그림을 여기에 맞춘다
const DEEP = { hall: "#080a16", prison: "#070a10", garden: "#0b0a10", library: "#0c070b", tower: "#0a0714", gate: "#090b14" };
const AREAS = {
  hall: { name: "큰 홀", song: "hall", dark: "rgb(112,98,134)" },
  prison: { name: "지하 감옥", song: "prison", dark: "rgb(84,102,124)", foes: 1 },
  garden: { name: "달빛 정원", song: "garden", dark: "rgb(108,126,166)", open: true, foes: 1 },
  library: { name: "금지된 도서관", song: "library", dark: "rgb(120,92,84)", foes: 1 },
  tower: { name: "왕의 탑", song: "tower", dark: "rgb(100,86,140)", foes: 1 },
  gate: { name: "성문 앞", song: "lobby", dark: "rgb(112,124,164)", open: true },
  lobby: { name: "영혼의 뜰", song: "lobby", dark: "rgb(88,76,110)", tiles: "hall" },
};

function seeded(text) {
  let a = 7;
  for (const ch of text) a = (a * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

class Room {
  constructor(id, area, cx, cy, cw, ch, name, make, o) {
    Object.assign(this, { id, area, cx, cy, cw, ch, name, make, w: cw * COLS, h: ch * ROWS, doors: [], spawns: [], waves: null, things: [], deco: [], live: [], front: [], lifts: [], cracks: [], signs: [], grills: [], ...o });
    // 판에서의 자리: 칸(tx0, ty0)과 점(x0, y0부터 x1, y1까지)
    this.tx0 = (cx - WX) * COLS;
    this.ty0 = (cy - WY) * ROWS;
    this.x0 = this.tx0 * TILE;
    this.y0 = this.ty0 * TILE;
    this.x1 = this.x0 + this.px;
    this.y1 = this.y0 + this.py;
    this.t = new Uint8Array(this.w * this.h);
    this.fill(0, 0, this.w, this.h, AIR);
    if (!this.open || this.roof) this.B(0, 0, this.w, 2); // 하늘이 보이는 곳은 천장이 없다
    this.B(0, this.h - 3, this.w, 3);
    this.B(0, 0, 2, this.h);
    this.B(this.w - 2, 0, 2, this.h);
    ROOMS[id] = this;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      if (CELLS[cx + x + "," + (cy + y)]) throw new Error("방이 겹쳐요: " + id);
      CELLS[cx + x + "," + (cy + y)] = WORLD.cells[(cy + y - WY) * WW + cx + x - WX] = this;
    }
    make(this);
  }
  get px() { return this.w * TILE; }
  get py() { return this.h * TILE; }
  at(x, y) { return this.t[clamp(y, 0, this.h - 1) * this.w + clamp(x, 0, this.w - 1)]; }
  set(x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.t[y * this.w + x] = WORLD.t[(this.ty0 + y) * WORLD.w + this.tx0 + x] = v; }
  fill(x, y, w, h, v) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, v); }
  // ---- 방을 짓는 말 ---- 숫자는 모두 칸
  B(x, y, w, h) { this.fill(x, y, w, h, SOLID); }                 // 막힌 돌
  P(x, y, w) { this.fill(x, y, w, 1, PLAT); }                     // 아래에서 뛰어오를 수 있는 얇은 발판
  S(x, w, y) { this.fill(x, y === undefined ? this.h - 4 : y, w, 1, SPIKE); } // 가시
  PIT(x, w) { this.fill(x, this.h - 3, w, 2, AIR); this.fill(x, this.h - 2, w, 1, SPIKE); } // 가시 구덩이
  CR(x, y, w, h) { this.fill(x, y, w, h, CRACK); this.cracks.push({ x, y, w, h, hp: 3 }); } // 부서지는 벽
  floor(x, y) { // 이 자리에서 아래로 내려가 처음 닿는 바닥
    let j = y === undefined ? this.h - 4 : y;
    while (j > 1 && this.at(x, j) !== AIR) j--;
    while (j < this.h && this.at(x, j) === AIR) j++;
    return j;
  }
  F(kind, x, y, o) { this.spawns.push({ kind, x, y, ...o }); }    // 몬스터
  C(x, y, big) { this.things.push({ kind: "chest", id: this.id + ":" + x, x, y, big: !!big }); } // 보물 상자
  T(kind, x, y, o) { this.things.push({ kind, x, y, ...o }); }    // 그 밖에 만질 수 있는 것
  POT(...xs) { for (const x of xs) this.things.push({ kind: "pot", x: Array.isArray(x) ? x[0] : x, y: Array.isArray(x) ? x[1] : undefined, pic: ["pot0", "pot1", "pot2", "barrel", "crate"][(this.things.length * 7 + this.id.length) % 5] }); }
  SP(x, y) { this.things.push({ kind: "spring", x, y }); }        // 튀어 오르는 버섯
  L(x, y, w, x2, y2, time) { this.lifts.push({ x, y, w, x2, y2, time }); } // 움직이는 발판
  D(pic, x, y) { this.deco.push({ pic, x, y }); }                 // 장식 (y가 없으면 바닥)
  SIGN(x, text) { this.D("sign", x); this.signs.push({ x, text }); } // 갈림길의 알림판
  GRILL(x, y, w) { this.grills.push({ x, y, w }); }               // 위로 올려 둔 쇠창살 문 (장식)
  Z(pic, ...xs) { for (const x of xs) this.front.push({ pic, x }); } // 맨 앞에 그리는 장식
  ARENA(...waves) { this.waves = waves; }                         // 문이 잠기고 몬스터가 차례로 나온다. 이름 뒤의 *는 크고 센 대장
}

// 몬스터가 드나드는 사냥터인지. 쉼터, 우두머리의 방, 문이 잠기는 싸움방에는 다른 방의 몬스터가 들어오지 않는다
const plain = (r) => !r.rest && !r.boss && !r.waves && !r.den;
const wild = (r) => !!AREAS[r.area].foes && plain(r);
const safe = (r) => !!r && (!!r.rest || (r.area === "hall" && !r.spawns.length)); // 쉼터
const skyTop = (r, cy) => cy > 0 || (r.open && !r.roof); // 이 줄의 위가 트여 있는지
const BACK = { L: "R", R: "L", U: "D", D: "U" };

// 이웃한 두 방을 잇는다. 같은 구역의 방끼리는 벽을 크게 터서 한 곳처럼 이어진다. top: 구멍의 맨 윗줄을 따로 정할 때
function link(a, b, top) {
  const A = ROOMS[a], B = ROOMS[b];
  let f = null;
  if (!A || !B) throw new Error("없는 방: " + a + " " + b);
  for (let y = 0; y < A.ch; y++) for (let x = 0; x < A.cw; x++) for (const [s, dx, dy] of [["R", 1, 0], ["L", -1, 0], ["D", 0, 1], ["U", 0, -1]]) {
    const gx = A.cx + x + dx, gy = A.cy + y + dy;
    if (!f && CELLS[gx + "," + gy] === B) f = { s, ax: x, ay: y, bx: gx - B.cx, by: gy - B.cy };
  }
  if (!f) throw new Error("맞닿지 않은 방: " + a + " " + b);
  // 금이 간 벽으로 숨겨 둔 쪽은 좁은 길로 남긴다
  const hidden = (r, side) => r.cracks.some((c) => (side === "R" ? c.x > r.w - 13 : side === "L" && c.x < 12));
  if (top === undefined) top = A.area === B.area && plain(A) && plain(B) && !hidden(A, f.s) && !hidden(B, BACK[f.s]) ? (skyTop(A, f.ay) && skyTop(B, f.by) ? 0 : 2) : 11;
  carve(A, f.s, f.ax, f.ay, b, +top);
  carve(B, BACK[f.s], f.bx, f.by, a, +top);
}

function carve(r, side, cx, cy, to, top) {
  const ox = cx * COLS, oy = cy * ROWS;
  r.doors.push({ side, cx, cy, to, top });
  if (side === "L" || side === "R") {
    const x = side === "L" ? 0 : r.w - 2;
    // 부서지는 벽으로 막아 둔 문은 그대로 둔다
    for (let y = oy + top; y < oy + 15; y++) for (let i = x; i < x + 2; i++) if (r.at(i, y) !== CRACK) r.set(i, y, AIR);
    if (cy < r.ch - 1) r.B(side === "L" ? 0 : r.w - 6, oy + 15, 6, 2);
  } else if (side === "D") { r.fill(ox + 18, r.h - 3, 4, 3, AIR); r.P(ox + 18, r.h - 3, 4); r.P(ox + 18, r.h - 1, 4); } // 위아래로는 널빤지 셋을 딛고 오르내린다
  else { r.fill(ox + 18, 0, 4, 2, AIR); r.P(ox + 18, 1, 4); }
}

// ---- 부딪힘 ---- 살아 있는 것이 지나갈 수 없는 칸인지. foe: 움직이는 몬스터 (제 방과, 맞닿은 사냥터까지만 다닌다)
function solidAt(tx, ty, foe) {
  const v = WORLD.at(tx, ty);
  if (v === SOLID || v === CRACK || v === LOCK) return true;
  if (!foe) return false;
  const r = WORLD.room(tx, ty);
  return r !== foe.room && !(r && wild(r) && wild(foe.room));
}

// 몸 b(x, y는 발 가운데, hw 반폭, h 키)를 속도대로 움직인다
function moveBody(b, dt, foe) {
  const n = Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / 7) || 1, who = foe ? b : null;
  b.wall = 0;
  b.ceil = false;
  const wasGround = b.ground;
  b.ground = false;
  for (let i = 0; i < n; i++) {
    let dx = b.vx * dt / n, dy = b.vy * dt / n;
    if (dx) {
      const nx = b.x + dx, edge = nx + Math.sign(dx) * b.hw, tx = Math.floor(edge / TILE);
      let hit = false;
      for (let ty = Math.floor((b.y - b.h + 2) / TILE); ty <= Math.floor((b.y - 1) / TILE); ty++) if (solidAt(tx, ty, who)) { hit = true; break; }
      if (hit) { b.x = dx > 0 ? tx * TILE - b.hw - .01 : (tx + 1) * TILE + b.hw + .01; b.wall = Math.sign(dx); b.vx = 0; } else b.x = nx;
    }
    const x0 = Math.floor((b.x - b.hw + 1) / TILE), x1 = Math.floor((b.x + b.hw - 1) / TILE);
    if (dy >= 0) {
      const ny = b.y + dy, ty = Math.floor(ny / TILE), top = ty * TILE;
      let hit = false;
      if (b.y <= top + .5) for (let tx = x0; tx <= x1; tx++) if (solidAt(tx, ty, who) || (!(b.drop > 0) && WORLD.at(tx, ty) === PLAT)) { hit = true; break; }
      if (hit) { b.y = top; b.ground = true; b.vy = 0; } else b.y = ny;
    } else {
      const ny = b.y + dy, ty = Math.floor((ny - b.h) / TILE);
      let hit = false;
      for (let tx = x0; tx <= x1; tx++) if (solidAt(tx, ty, who)) { hit = true; break; }
      if (hit) { b.y = (ty + 1) * TILE + b.h + .01; b.vy = 0; b.ceil = true; } else b.y = ny;
    }
  }
  b.landed = b.ground && !wasGround;
}

// 화살 따위가 벽에 닿았는지
const wallAt = (x, y) => solidAt(Math.floor(x / TILE), Math.floor(y / TILE));
// 두 점 사이에 벽이 없는지
function clear(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8);
  for (let i = 1; i < n; i++) if (wallAt(lerp(x0, x1, i / n), lerp(y0, y1, i / n))) return false;
  return true;
}
// 이 자리 아래의 바닥 높이(점)
function floorY(x, y) {
  const tx = Math.floor(x / TILE);
  let ty = Math.floor(y / TILE);
  while (ty < WORLD.h && !solidAt(tx, ty) && WORLD.at(tx, ty) !== PLAT) ty++;
  return ty * TILE;
}
// 돌 속이면 위로 올라가서 설 자리를 찾는다
function landY(x, y) { while (y > TILE && (wallAt(x, y) || wallAt(x, y - TILE))) y -= TILE; return floorY(x, y); }

// ---- 빛 ---- 물건마다 내는 빛 [색, 크기, 세로 어긋남, 흔들림]
const LAMPS = { torch: ["255,168,88", 100, -6, .1], candles: ["255,190,120", 78, -44, .08], chand: ["255,190,120", 135, 36, .05], lamp: ["255,186,110", 84, 18, .06], fire: ["110,235,225", 135, -40, .08], lamppost: ["255,196,120", 105, -88, .04], window: ["130,170,240", 90, 0, 0], stained: ["225,150,220", 95, 0, 0], bars: ["120,170,230", 62, 0, 0], fountain: ["130,200,235", 62, -30, .03], stall: ["255,180,110", 105, -66, .05] };
const GRIPS = new Set(["statue", "tree", "lamppost", "crates", "cage", "chain", "chand", "lamp"]);
const SOFT = /^(torch|bars|shackle|banner-.*|candles|armor|ladder|bookpile|globe|desk|sign|rosebush)$/; // 콕 집어 겨눴을 때만 걸리는 것
const MOVING = new Set(["torch", "candles", "fire", "chand", "lamp", "merchant"]);

// 네모 자리가 모두 비었는지 (벽 장식을 달 때)
function empty(r, x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (r.at(x, y) !== AIR) return false;
  return true;
}

function wallProp(r, pic, tx, ty, w, h0, h1) {
  if (!empty(r, tx - w, ty - h0, tx + w, ty + h1)) return false;
  for (const d of r.deco) if (d.wall && Math.abs(d.x - tx) < w + (d.wide || 1) + 1 && Math.abs(d.y - ty) < 6) return false;
  r.deco.push({ pic, x: tx, y: ty, wall: true, wide: w });
  return true;
}

// 구역마다 벽과 바닥을 꾸민다
function decorate(r) {
  if (r.decorated) return;
  r.decorated = true;
  const rand = seeded(r.id), th = r.area, floors = (x, y) => r.at(x, y) === AIR && r.at(x, y + 1) === SOLID;
  for (let cy = 0; cy < r.ch; cy++) {
    const top = cy * ROWS;
    for (let i = 0, x = 5 + Math.floor(rand() * 3); x < r.w - 4; i++, x += 7 + Math.floor(rand() * 3)) {
      const y = top + 8 + Math.floor(rand() * 2);
      if (th === "hall") i % 3 === 1 ? wallProp(r, "banner-hall", x, y - 4, 1, 0, 3) : wallProp(r, "torch", x, y, 0, 1, 1);
      else if (th === "prison") [() => wallProp(r, "torch", x, y, 0, 1, 1), () => wallProp(r, "bars", x, y, 2, 2, 2), () => wallProp(r, "shackle", x, y - 1, 1, 0, 3), () => wallProp(r, "banner-prison", x, y - 4, 1, 0, 3)][(i * 2 + cy) % 4]();
      else if (th === "library") [() => wallProp(r, "torch", x, y, 0, 1, 1), () => wallProp(r, "banner-library", x, y - 4, 1, 0, 3)][i % 3 === 1 ? 1 : 0]();
      else if (th === "tower") [() => wallProp(r, "torch", x, y, 0, 1, 1), () => wallProp(r, "stained", x, y - 1, 2, 4, 4), () => wallProp(r, "banner-tower", x, y - 4, 1, 0, 3)][i % 3]();
      else if (th === "garden" && !r.open) i % 2 ? wallProp(r, "torch", x, y, 0, 1, 1) : wallProp(r, "banner-garden", x, y - 4, 1, 0, 3);
      else if (th === "lobby") i % 2 ? wallProp(r, "torch", x, y - 1, 0, 1, 1) : 0;
    }
  }
  // 천장에 매다는 것
  for (let x = 9 + Math.floor(rand() * 5); x < r.w - 8; x += 13 + Math.floor(rand() * 8)) {
    if (r.at(x, 1) !== SOLID) continue;
    if (th === "prison") rand() < .5 ? r.open || (empty(r, x - 2, 2, x + 2, 8) && r.deco.push({ pic: rand() < .5 ? "cage" : "chain", x, y: 2 })) : empty(r, x, 2, x, 5) && r.live.push({ pic: "lamp", x, y: 2 });
    else if ((th === "hall" || th === "tower" || th === "library") && empty(r, x - 3, 2, x + 3, 6)) r.live.push({ pic: "chand", x, y: 2 });
  }
  // 바닥에 놓는 것
  const stuff = { hall: ["crate", "barrel", "armor", "candles"], prison: ["bones", "barrel", "bones", "crate"], garden: ["rosebush", "tree", "bush", "lamppost", "statue"], library: ["bookpile", "globe", "desk", "candles", "ladder"], tower: ["armor", "statue", "candles"], gate: [], lobby: [] }[th];
  if (stuff.length) for (let x = 6 + Math.floor(rand() * 4); x < r.w - 5; x += 6 + Math.floor(rand() * 7)) {
    for (let y = 4; y < r.h - 2; y++) {
      if (!floors(x, y) || !floors(x - 1, y) || !floors(x + 1, y) || rand() > .62) continue;
      const pic = stuff[Math.floor(rand() * stuff.length)], tall = pic === "tree" || pic === "lamppost" || pic === "ladder" || pic === "statue" ? 7 : 3;
      if (!empty(r, x - 1, Math.max(0, y - tall), x + 1, y) || r.things.some((t) => Math.abs(t.x - x) < 4) || r.deco.some((d) => !d.wall && Math.abs(d.x - x) < 5)) continue;
      if ((pic === "tree" || pic === "lamppost") && !r.open) continue;
      if (MOVING.has(pic)) r.live.push({ pic, x, y: y + 1, floor: true }); else r.deco.push({ pic, x, y: y + 1, floor: true });
    }
  }
  const bush = { garden: "bush", hall: "bush", lobby: "bush", gate: "bush" }[th];
  if (bush) for (let x = 3 + Math.floor(rand() * 5); x < r.w - 3; x += 9 + Math.floor(rand() * 13)) if (r.at(x, r.h - 3) === SOLID && r.at(x - 2, r.h - 3) === SOLID && r.at(x + 2, r.h - 3) === SOLID) r.front.push({ pic: bush, x });
  // 나무 상자와 통은 부수고 사슬로 끌 수 있는 것으로 바꾼다
  const box = (d) => /^(crate|barrel)$/.test(d.pic);
  for (const d of r.deco) if (box(d)) r.things.push({ kind: "pot", plain: true, pic: d.pic, x: d.x, y: d.y === undefined ? undefined : d.y - 1 });
  r.deco = r.deco.filter((d) => !box(d));
  // 움직이는 불은 매번 그리고, 나머지는 한 장에 구워 둔다
  for (const d of r.deco) if (MOVING.has(d.pic)) r.live.push(d);
  r.deco = r.deco.filter((d) => !MOVING.has(d.pic));
  r.lamps = [];
  for (const d of [...r.deco, ...r.live]) {
    const l = LAMPS[d.pic];
    if (l) r.lamps.push({ x: r.x0 + d.x * TILE + 8, y: r.y0 + propY(r, d) + l[2], rgb: l[0], r: l[1], wob: l[3], seed: d.x * 1.7 });
  }
}
// 장식의 높이 (방의 위에서 잰 점)
const propY = (r, d) => (d.y === undefined ? r.floor(d.x) : d.y) * TILE + (d.wall && !/banner|shackle/.test(d.pic) ? 8 : 0);

function tilePiece(c, sheet, name, sx, sw, dx, dy) {
  const r = ART[sheet][name];
  c.drawImage(pics[sheet], r[0] + sx, r[1], sw, r[3], dx, dy + r[5], sw, r[3]);
}

// 사슬을 걸 쇠고리를 방마다 고르게 달아 둔다. 바닥이나 발판에서 네 칸 넘게 뜬 빈 곳에만 단다
function hangRings(r) {
  const rand = seeded(r.id + "ring"), put = [];
  for (let cy = 0; cy < r.ch; cy++) for (let x = 5 + Math.floor(rand() * 4); x < r.w - 4; x += 5 + Math.floor(rand() * 3)) {
    const top = cy * ROWS + (r.open && !cy ? 8 : 3), ys = [];
    for (let y = top; y < Math.min((cy + 1) * ROWS, r.h - 6); y++) if (empty(r, x - 1, y - 1, x + 1, y + 3)) ys.push(y);
    if (!ys.length) continue;
    const y = ys[Math.floor(rand() * ys.length)], px = r.x0 + x * TILE + 8, py = r.y0 + y * TILE + 8;
    if (put.some((q) => Math.hypot(q.x - px, q.y - py) < 68) || r.grips.some((g) => Math.abs(g.x - px) < g.w + 16 && py > g.y0 - 14 && py < g.y1 + 14)) continue;
    put.push({ x: px, y: py, y0: py - 9, y1: py + 9, w: 9, ring: true });
  }
  r.grips.push(...put);
}

// 방 한 장을 미리 그려 둔다. 옆방의 돌까지 보고 그려서, 나란히 놓으면 이음매 없이 이어진다
function paintRoom(r) {
  if (r.pic) return r.pic;
  decorate(r);
  const th = AREAS[r.area].tiles || r.area, sheet = "tile-" + th, W = r.px, H = r.py, M = 5; // M: 둘레를 몇 칸까지 볼지
  const at = (x, y) => WORLD.at(r.tx0 + x, r.ty0 + y), block = (x, y) => at(x, y) === SOLID;
  const [pic, c] = canvasOf(W, H), rand = seeded(r.id + "paint");
  const wall = ART[sheet].wall, wallTop = r.open ? 7 * TILE : 0;
  for (let y = -(r.y0 % 192); y < H; y += 192) for (let x = -(r.x0 % 240); x < W; x += 240) c.drawImage(pics[sheet], wall[0], wall[1], 240, 192, x, y, 240, 192);
  if (r.open) {
    // 바깥은 하늘이 보이게 위를 비우고, 담장 끝을 톱니처럼
    c.clearRect(0, 0, W, wallTop);
    for (let x = 0; x < W; x += 32) c.clearRect(x, wallTop, 16, 10);
    c.fillStyle = "rgba(0,0,0,.55)";
    for (let x = 0; x < W; x += 32) { c.fillRect(x + 16, wallTop, 16, 2); c.fillRect(x, wallTop + 10, 16, 2); }
  }
  // 벽 기둥. 위아래로 뚫린 자리에는 세우지 않는다
  const pil = { hall: "hall", lobby: "hall", prison: "prison", library: "library", tower: "tower", garden: "garden" }[r.area], q0 = pil && ART.props["pillar-" + pil];
  r.grips = []; // 사슬을 걸 수 있는 것: 기둥, 동상, 샹들리에 따위
  for (const d of [...r.deco, ...r.live]) {
    const soft = SOFT.test(d.pic), g = (soft || GRIPS.has(d.pic)) && (ART.props[d.pic] || ART.props[d.pic + "0"]);
    if (g) r.grips.push({ x: r.x0 + d.x * TILE + 8, y0: r.y0 + propY(r, d) + g[5] + 4, y1: r.y0 + propY(r, d) + g[5] + g[3] - 4, w: g[2] * .35, soft });
  }
  const pillar = (x, y0, y1, cap) => {
    r.grips.push({ x: r.x0 + x, y0: r.y0 + y0 + 4, y1: r.y0 + y1 - 4, w: 14 });
    for (let y = y0; y < y1; y += 40) c.drawImage(pics.props, q0[0], q0[1], q0[2], Math.min(40, y1 - y), x + q0[4], y, q0[2], Math.min(40, y1 - y));
    if (cap) draw(c, "props", "pillar-" + pil + "-cap", x, y0);
    draw(c, "props", "pillar-" + pil + "-base", x, y1);
  };
  if (pil && !r.open) for (let x = 20 * TILE; x < W - 40; x += 20 * TILE) {
    if (r.things.some((t) => Math.abs(t.x * TILE - x) < 70 && /shop|rest/.test(t.kind)) || r.doors.some((d) => /[UD]/.test(d.side) && (d.cx * COLS + 20) * TILE === x)) continue;
    pillar(x, 32, H - 48, true);
  }
  // 크게 튼 자리에는 두 방 사이에 기둥을 하나 세운다 (양쪽 방이 반씩 그린다)
  if (pil) for (const d of r.doors) if ((d.side === "L" || d.side === "R") && d.top < 8) {
    const q = ROOMS[d.to], k = q.doors.find((e) => e.to === r.id) || { cy: 0 }, bare = (o, cy) => o.open && cy === 0;
    if (bare(r, d.cy) && bare(q, k.cy)) continue;
    pillar(d.side === "L" ? 0 : W, d.cy * VIEW_H + d.top * TILE, d.cy * VIEW_H + 240, d.top > 0);
  }
  hangRings(r);
  // 벽 위아래를 어둡게
  c.globalCompositeOperation = "source-atop";
  for (let cy = 0; cy < r.ch; cy++) {
    const g = c.createLinearGradient(0, cy * VIEW_H, 0, (cy + 1) * VIEW_H);
    g.addColorStop(0, cy || r.open ? "rgba(4,3,12,.18)" : "rgba(4,3,12,.62)"); g.addColorStop(.3, "rgba(4,3,12,.1)"); g.addColorStop(.62, "rgba(4,3,12,.08)"); g.addColorStop(.84, "rgba(4,3,12,.5)");
    c.fillStyle = g;
    c.fillRect(0, cy * VIEW_H, W, VIEW_H);
  }
  c.globalCompositeOperation = "source-over";
  for (const d of r.deco) draw(c, "props", d.pic, d.x * TILE + 8, propY(r, d), { flip: rand() < .3 && !/banner|bars|window|stained|stall|sign/.test(d.pic) });

  // 막힌 돌. 속으로 들어갈수록 어둡다
  const [lay, k] = canvasOf(W, H), q = ART[sheet].ground, DW = r.w + 2 * M, DH = r.h + 2 * M;
  const depth = new Uint8Array(DW * DH).fill(9);
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) if (!block(x - M, y - M)) depth[y * DW + x] = 0;
  for (let pass = 0; pass < 5; pass++) for (let y = 1; y < DH - 1; y++) for (let x = 1; x < DW - 1; x++) {
    const i = y * DW + x;
    if (depth[i]) depth[i] = Math.min(depth[i], 1 + Math.min(depth[i - 1], depth[i + 1], depth[i - DW], depth[i + DW], depth[i - DW - 1], depth[i - DW + 1], depth[i + DW - 1], depth[i + DW + 1]));
  }
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (block(x, y)) k.drawImage(pics[sheet], q[0] + (((r.tx0 + x) * 16) % 128), q[1] + (((r.ty0 + y) * 16) % 128), 16, 16, x * 16, y * 16, 16, 16);
  const [m, mc] = canvasOf(DW, DH);
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) { const d = depth[y * DW + x]; if (d) { mc.fillStyle = `rgba(0,0,0,${clamp((d - .6) * .3, 0, .96)})`; mc.fillRect(x, y, 1, 1); } }
  mc.globalCompositeOperation = "source-in"; mc.fillStyle = DEEP[th]; mc.fillRect(0, 0, DW, DH);
  k.globalCompositeOperation = "source-atop"; k.imageSmoothingEnabled = true; k.imageSmoothingQuality = "high"; k.drawImage(m, -M * 16, -M * 16, DW * 16, DH * 16); k.imageSmoothingEnabled = false; k.globalCompositeOperation = "source-over";
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    if (!block(x, y)) continue;
    const X = x * 16, Y = y * 16;
    if (!block(x - 1, y)) { k.fillStyle = "rgba(255,255,255,.13)"; k.fillRect(X + 1, Y, 2, 16); k.fillStyle = "#07060d"; k.fillRect(X, Y, 1, 16); }
    if (!block(x + 1, y)) { k.fillStyle = "rgba(0,0,0,.35)"; k.fillRect(X + 13, Y, 2, 16); k.fillStyle = "#07060d"; k.fillRect(X + 15, Y, 1, 16); }
    if (!block(x, y + 1)) { k.fillStyle = "rgba(0,0,0,.4)"; k.fillRect(X, Y + 12, 16, 3); k.fillStyle = "#07060d"; k.fillRect(X, Y + 15, 16, 1); }
  }
  // 돌이 벽에 드리우는 그늘
  c.globalAlpha = .34;
  c.drawImage(tintCanvas(lay, "#04030a"), 3, 5);
  c.globalAlpha = 1;
  c.drawImage(lay, 0, 0);
  if (r.face) paintFace(c, r);
  for (let y = -1; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const v = at(x, y), X = x * 16, Y = y * 16;
    if (v === SOLID && !block(x, y - 1)) tilePiece(c, sheet, "top", (x % 4) * 16, 16, X, Y - 6);
    else if (v === PLAT) {
      const l = at(x - 1, y) !== PLAT, e = at(x + 1, y) !== PLAT;
      c.fillStyle = "rgba(4,3,10,.3)"; c.fillRect(X + 2, Y + 7, 16, 4);
      tilePiece(c, sheet, "ledge", l ? 0 : e ? 48 : 16 + (x % 2) * 16, 16, X, Y - 2);
    } else if (v === SPIKE) tilePiece(c, sheet, "spike", (x % 2) * 16, 16, X, Y + 1);
  }
  // 문이 잠기는 방의 문틀과 성문에는 올려진 쇠창살의 끝이 보인다
  if ((r.boss || r.waves) && !r.grilled) for (const d of r.doors) if (d.side === "L" || d.side === "R") r.grills.push({ x: d.side === "L" ? 1 : r.w - 2, y: d.cy * ROWS + 11, w: 1 });
  r.grilled = true;
  for (const g of r.grills) for (let i = 0; i < g.w * 3; i++) { const X = g.x * 16 + 1 + i * 5 + Math.floor(i / 3), Y = g.y * 16; c.fillStyle = "#16161f"; c.fillRect(X, Y, 4, 11); c.fillRect(X + 1, Y + 11, 2, 2); c.fillStyle = "#7c849c"; c.fillRect(X + 1, Y, 2, 10); c.fillRect(X + 1, Y + 10, 1, 2); }
  return (r.pic = pic);
}

// 밖에서 보이는 성의 앞면: 돌 속을 까맣게 두지 않고 벽돌과 불 켜진 창문을 그린다
function paintFace(c, r) {
  const f = r.face, X = f.x * 16, W = f.w * 16, HH = f.h * 16, q = ART["tile-hall"].ground;
  c.save();
  c.beginPath(); c.rect(X, 0, W, HH); c.clip();
  for (let y = 0; y < HH; y += 128) for (let x = 0; x < W; x += 128) c.drawImage(pics["tile-hall"], q[0], q[1], 128, 128, X + x, y, 128, 128);
  c.fillStyle = "rgba(6,5,14,.42)"; c.fillRect(X, 0, W, HH);
  c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(X + 1, 0, 2, HH);
  c.fillStyle = "#07060d"; c.fillRect(X, 0, 1, HH); c.fillRect(X, HH - 1, W, 1);
  c.fillStyle = "rgba(0,0,0,.4)"; c.fillRect(X, HH - 5, W, 4);
  for (const x of f.win) { glow(c, x * 16 + 8, 64, 46, "255,190,110", .5); draw(c, "props", "stained", x * 16 + 8, 74); }
  c.restore();
}
function tintCanvas(src, color) {
  const [c, x] = canvasOf(src.width, src.height);
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}
