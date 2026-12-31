// 영혼의 성 — 모든 파일이 함께 쓰는 도구: 계산, 그림, 소리, 조작, 저장
"use strict";

const TILE = 16, VIEW_H = 288, COLS = 40, ROWS = 18;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const near0 = (v, step) => (Math.abs(v) <= step ? 0 : v - Math.sign(v) * step);
const toward = (v, goal, step) => (Math.abs(goal - v) <= step ? goal : v + Math.sign(goal - v) * step);
const $ = (sel, from) => (from || document).querySelector(sel);
const $$ = (sel, from) => [...(from || document).querySelectorAll(sel)];

// 화면 요소를 짧게 만드는 도구
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

// ---- 그림 ----
const pics = {}, tints = {};
// index.html에 적힌 판 번호(?v=8). 게임을 고치면 번호를 올려서 브라우저가 예전 파일을 섞어 쓰지 않게 한다 (style.css의 icons.png 번호도 함께)
const VER = ((document.currentScript && document.currentScript.src.match(/\?.*$/)) || [""])[0];
const SHEETS = Object.keys(ART).filter((k) => !k.includes("@"));

// index.html을 두 번 눌러 바로 열면 브라우저가 그림을 오려 쓰지 못하게 막는다.
// 그때는 같은 그림을 글자로 적어 둔 js/pics.js를 쓴다 (art/make.py가 함께 만들어 준다)
function picPlace() {
  const plain = (k) => "img/" + k + ".png" + VER;
  if (location.protocol !== "file:") return Promise.resolve(plain);
  return new Promise((ok) => {
    const s = el("script");
    s.onload = () => { const more = el("script"); more.onload = more.onerror = () => ok((k) => PICS[k] || plain(k)); more.src = "js/pics2.js" + VER; document.head.append(more); }; // 새 캐릭터의 그림은 pics2.js에 있다
    s.onerror = () => ok(plain);
    s.src = "js/pics.js" + VER;
    document.head.append(s);
  });
}
async function loadPics(step) {
  const place = await picPlace();
  // 인터넷이 잠깐 끊겨도 세 번까지 다시 불러온다
  return Promise.all(SHEETS.map((k) => new Promise((ok, no) => {
    const get = (left) => {
      const im = new Image();
      im.onload = () => { pics[k] = im; step(); ok(); };
      im.onerror = () => (left ? setTimeout(get, 700, left - 1) : no(new Error("그림을 못 불러왔어요: " + k)));
      im.src = place(k);
    };
    get(3);
  })));
}

function canvasOf(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = false;
  return [c, x];
}

// 한 가지 색으로 칠한 그림 (맞았을 때 번쩍이는 데 쓴다)
function tinted(sheet, color) {
  const key = sheet + color;
  if (tints[key]) return tints[key];
  const im = pics[sheet], [c, x] = canvasOf(im.width, im.height);
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "source-atop";
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  return (tints[key] = c);
}

// (x, y)는 발 가운데. o: flip 좌우 뒤집기, rot 회전, s 크기, a 투명도, tint 색
function draw(c, sheet, name, x, y, o) {
  const r = ART[sheet][name];
  if (!r) return;
  const im = o && o.tint ? tinted(sheet, o.tint) : pics[sheet];
  x = Math.round(x);
  y = Math.round(y);
  if (!o || !(o.flip || o.rot || o.s || o.sx || o.sy || o.a !== undefined)) {
    c.drawImage(im, r[0], r[1], r[2], r[3], x + r[4], y + r[5], r[2], r[3]);
    return;
  }
  c.save();
  if (o.a !== undefined) c.globalAlpha *= clamp(o.a, 0, 1);
  c.translate(x, y);
  if (o.rot) c.rotate(o.rot);
  c.scale((o.flip ? -1 : 1) * (o.sx || o.s || 1), o.sy || o.s || 1);
  c.drawImage(im, r[0], r[1], r[2], r[3], r[4], r[5], r[2], r[3]);
  c.restore();
}

// 점으로 찍는 선 (번개, 사슬, 빛줄기가 도트처럼 보이게)
function pline(c, x0, y0, x1, y1, w, color) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / Math.max(1, w * .7)));
  c.fillStyle = color;
  for (let i = 0; i <= n; i++) c.fillRect(Math.round(lerp(x0, x1, i / n) - w / 2), Math.round(lerp(y0, y1, i / n) - w / 2), w, w);
}

function bolt(c, x0, y0, x1, y1, wide, seed) {
  // 들쭉날쭉한 번개
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14));
  const pts = [[x0, y0]];
  for (let i = 1; i < n; i++) {
    const k = Math.sin(seed * 12.9 + i * 78.2) * 43758.5, j = (k - Math.floor(k) - .5) * 14;
    pts.push([lerp(x0, x1, i / n) + (y1 - y0 ? j : 0), lerp(y0, y1, i / n) + (Math.abs(y1 - y0) < Math.abs(x1 - x0) ? j : 0)]);
  }
  pts.push([x1, y1]);
  for (const [w, col] of [[wide + 2, "#3c7cf0"], [wide, "#a8e4ff"], [Math.max(1, wide - 2), "#ffffff"]]) for (let i = 1; i < pts.length; i++) pline(c, ...pts[i - 1], ...pts[i], w, col);
}

function chainLine(c, x0, y0, x1, y1, a, b) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / 4));
  for (let i = 0; i <= n; i++) {
    const x = Math.round(lerp(x0, x1, i / n)), y = Math.round(lerp(y0, y1, i / n));
    c.fillStyle = "#14121f";
    c.fillRect(x - 2, y - 2, 4, 4);
    c.fillStyle = i % 2 ? a || "#c6cbd8" : b || "#6a7088";
    c.fillRect(x - 1, y - 1, 2, 2);
  }
}

// 빛 번짐. 색마다 한 번만 만든다
const glows = {};
function glowPic(rgb) {
  if (glows[rgb]) return glows[rgb];
  const [c, x] = canvasOf(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, a] of [[0, 1], [.18, .82], [.4, .44], [.65, .17], [.85, .05], [1, 0]]) g.addColorStop(t, `rgba(${rgb},${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return (glows[rgb] = c);
}

function glow(c, x, y, r, rgb, a) {
  c.globalAlpha = a === undefined ? 1 : a;
  c.drawImage(glowPic(rgb), x - r, y - r, r * 2, r * 2);
  c.globalAlpha = 1;
}

// ---- 저장 ----
const SAVE_KEY = "soul-castle-save";
const saved = {
  v: 1, tuto: false, last: "", runs: {}, best: {}, seenCombos: {},
  set: { music: .5, sound: .7, shake: 1, numbers: true, hold: true, aim: true, big: 1, diff: "normal", hints: true, flash: true, mini: true, bright: .2, txt: 1, autoPot: false, keys: {} },
};

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 1) {
      const set = { ...saved.set, ...s.set };
      Object.assign(saved, s);
      saved.set = set;
    }
  } catch (e) { /* 저장이 막힌 브라우저에서는 그냥 새로 시작 */ }
  // 예전 저장에는 방향키용과 WASD용 키가 따로 적혀 있었다
  delete saved.set.scheme;
  if (Object.values(saved.set.keys || {}).some((k) => typeof k !== "string")) saved.set.keys = {};
  keyMemo = null;
}

function writeSave() {
  if (wiping) return; // 저장 지우기를 누른 뒤에는 다시 쓰지 않는다
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (e) { /* 저장이 막혀 있으면 넘어간다 */ }
}

// ---- 조작 ----
const ACTS = ["left", "right", "up", "down", "jump", "attack", "dash", "s0", "s1", "s2", "ult", "act", "potion", "bag", "combos", "map", "pause"];
const ACT_NAME = { left: "왼쪽", right: "오른쪽", up: "위", down: "아래", jump: "점프", attack: "공격", dash: "대쉬", s0: "스킬 1", s1: "스킬 2", s2: "스킬 3", ult: "궁극기", act: "말 걸기·열기", potion: "물약", bag: "가방", combos: "시너지 표", map: "지도", pause: "멈춤" };
// WASD와 방향키가 언제나 함께 된다. 앞의 것이 왼손(WASD), 다음 것이 오른손(방향키)으로 움직일 때 쓰기 좋은 키
const KEYS = {
  left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"], up: ["KeyW", "ArrowUp"], down: ["KeyS", "ArrowDown"], jump: ["KeyW", "ArrowUp", "Space", "KeyX", "KeyK"],
  attack: ["KeyJ", "KeyZ"], dash: ["ShiftLeft", "ShiftRight", "KeyL", "KeyC"], s0: ["Digit1", "KeyU", "Numpad1"], s1: ["Digit2", "KeyI", "Numpad2"], s2: ["Digit3", "KeyO", "Numpad3"], ult: ["KeyR", "Digit4", "Numpad4"],
  act: ["KeyF", "KeyE", "Enter"], potion: ["KeyQ"], bag: ["KeyB"], combos: ["Tab"], map: ["KeyM"], pause: ["Escape", "KeyP"],
};
const input = { device: "keys", down: new Set(), tap: {}, touch: {}, pad: {}, now: {}, was: {}, buf: {}, bot: null };

// 직접 바꾼 키가 맨 앞에 오고, 다른 일에 가져간 키는 빠진다 (위와 점프는 같은 키를 함께 쓴다)
let keyMemo = null;
function keysFor(act) {
  if (!keyMemo) {
    const own = saved.set.keys, both = (a, b) => (a === "up" && b === "jump") || (a === "jump" && b === "up");
    keyMemo = {};
    for (const a of ACTS) { const taken = ACTS.filter((b) => b !== a && own[b] && !both(a, b)).map((b) => own[b]); keyMemo[a] = [...(own[a] ? [own[a]] : []), ...KEYS[a].filter((k) => k !== own[a] && !taken.includes(k))]; }
  }
  return keyMemo[act];
}

const KEY_LABEL = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Space: "스페이스", ShiftLeft: "Shift", ShiftRight: "Shift", Escape: "Esc", Enter: "Enter", Tab: "Tab" };
const PAD_LABEL = { left: "왼쪽 스틱", right: "왼쪽 스틱", up: "위", down: "아래", jump: "A", attack: "X", dash: "B", s0: "Y", s1: "LB", s2: "RB", ult: "오른쪽 스틱 누르기", act: "위", potion: "LT", bag: "왼쪽 스틱 누르기", combos: "보기", map: "RT", pause: "메뉴" };
const TOUCH_LABEL = { left: "◀", right: "▶", up: "▲", down: "▼", jump: "점프 단추", attack: "공격 단추", dash: "대쉬 단추", s0: "스킬 1 단추", s1: "스킬 2 단추", s2: "스킬 3 단추", ult: "궁극기 단추", act: "손 단추", potion: "물약 단추", bag: "가방 단추", combos: "시너지 단추", map: "지도 단추", pause: "멈춤 단추" };
const codeName = (k) => KEY_LABEL[k] || k.replace(/^Key|^Digit/, "").replace("Numpad", "숫자판 ");
function keyName(act) {
  if (input.device === "touch") return TOUCH_LABEL[act];
  if (input.device === "pad") return PAD_LABEL[act];
  return codeName(keysFor(act)[0]);
}
const kbd = (act) => `<kbd>${keyName(act)}</kbd>`;
// 같은 일을 하는 키를 n개까지 나란히 (WASD와 방향키를 함께 보여 줄 때)
const keyNames = (act, n = 2) => (input.device === "keys" ? [...new Set(keysFor(act).map(codeName))].slice(0, n) : [keyName(act)]);
const kbds = (act, n) => keyNames(act, n).map((k) => `<kbd>${k}</kbd>`).join("");
// 움직이는 키 한 벌: "A D 또는 ← →"
const moveKeys = () => (input.device === "keys" ? [0, 1].map((i) => ["left", "right"].map((a) => keyNames(a)[i]).filter(Boolean).map((k) => `<kbd>${k}</kbd>`).join("")).filter(Boolean).join(" 또는 ") : kbd("left") + (input.device === "pad" ? "" : " " + kbd("right")));
const orKeys = (act) => keyNames(act).map((k) => `<kbd>${k}</kbd>`).join(" 또는 ");
// 키 이름에 맞춰 붙는 말: "B로 Tab으로", "F를 M을" (끝소리 번호: 0은 없음, 8은 ㄹ)
const tailOf = (name) => { const k = name.charCodeAt(name.length - 1) - 0xac00, c = name.split(" ").pop(); return k >= 0 && k < 11172 ? k % 28 : "LR178".includes(c) ? 8 : "MN036".includes(c) || c === "Tab" ? 1 : 0; };
const roAfter = (name) => ([0, 8].includes(tailOf(name)) ? "로" : "으로"), eulAfter = (name) => (tailOf(name) ? "을" : "를");
const lastKey = (act) => keyNames(act).pop();

function setDevice(d) {
  if (input.device === d) return;
  input.device = d;
  document.body.dataset.device = d;
  if (window.onDevice) onDevice();
}

window.addEventListener("keydown", (e) => {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (window.onKeyFirst && onKeyFirst(e)) { e.preventDefault(); return; }
  setDevice("keys");
  let used = false;
  for (const a of ACTS) if (keysFor(a).includes(e.code)) { used = true; if (!e.repeat) input.tap[a] = true; }
  input.down.add(e.code);
  if (used && !(e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))) e.preventDefault();
});
window.addEventListener("keyup", (e) => input.down.delete(e.code));
window.addEventListener("blur", () => { input.down.clear(); input.touch = {}; if (window.onAway) onAway(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && window.onAway) onAway(); });

function readPad() {
  const p = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null;
  const out = {};
  if (p) {
    const b = (i) => p.buttons[i] && p.buttons[i].pressed;
    const [x, y] = p.axes;
    Object.assign(out, { left: x < -.4 || b(14), right: x > .4 || b(15), up: y < -.6 || b(12), down: y > .6 || b(13), jump: b(0), dash: b(1), attack: b(2), s0: b(3), s1: b(4), s2: b(5), potion: b(6), map: b(7), combos: b(8), pause: b(9), bag: b(10), ult: b(11) });
    out.act = out.up;
    if (Object.values(out).some(Boolean)) setDevice("pad");
  }
  input.pad = out;
}

// 한 걸음(1/60초)마다 누른 상태를 정리한다
function pollInput(dt) {
  for (const a of ACTS) {
    const held = input.bot ? !!input.bot[a] : !!(keysFor(a).some((k) => input.down.has(k)) || input.touch[a] || input.pad[a]);
    input.was[a] = input.now[a];
    input.now[a] = held;
    if (input.tap[a] || (held && !input.was[a])) input.buf[a] = .13;
    else input.buf[a] = Math.max(0, (input.buf[a] || 0) - dt);
    input.tap[a] = false;
  }
}
const held = (a) => !!input.now[a];
const wants = (a) => input.buf[a] > 0;
const took = (a) => (input.buf[a] > 0 ? ((input.buf[a] = 0), true) : false);
function clearInput() { for (const a of ACTS) { input.buf[a] = 0; input.tap[a] = false; input.was[a] = input.now[a]; } }
