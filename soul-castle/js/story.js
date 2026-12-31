// 게임의 흐름: 처음 화면, 영혼의 뜰, 몸에 들어가기, 튜토리얼, 진화, 끝
"use strict";

function saveRun() {
  const run = G.run;
  if (!run || wiping) return;
  run.hp = G.hero.hp;
  saved.runs[run.who] = run;
  saved.last = run.who;
  writeSave();
}

// ---- 처음 화면 ----
function toTitle() {
  saveRun();
  G.mode = "title";
  G.run = null;
  G.pets = [];
  G.dim = false;
  G.hero = newSoul(420, 196);
  enterRoom("lobby");
  H.tuto.hidden = true;
  const run = saved.runs[saved.last], t = $("#title"), c = run && CHARS[run.who];
  t.hidden = false;
  t.innerHTML = `<h1>영혼의 성</h1><p>몸을 잃은 영혼이 되어, 잠든 이들의 몸을 빌려 성을 되찾아요</p><div class="menu">
    ${run ? `<button class="first" data-do="go"><img src="${faceOf(run.who, run.evo)}" alt=""><span>이어하기<small>${run.evo ? c.evo : c.name} · ${ROOMS[run.rest].name} · ${Math.floor(run.time / 60)}분</small></span></button>` : ""}
    <button class="${run ? "" : "first"}" data-do="start">${run ? "다른 캐릭터 고르기" : "시작하기"}</button><div class="two"><button data-do="help">조작법</button><button data-do="set">설정</button></div></div>`;
  for (const b of $$("[data-do]", t)) b.onclick = () => { startAudio(); sfx("pick"); ({ go: () => { t.hidden = true; startRun(run.who, false); }, start: () => { t.hidden = true; toLobby(); }, help: openHelp, set: openSettings })[b.dataset.do](); };
  $(".first", t).focus();
}
function tickTitle(dt) {
  const h = G.hero;
  G.t += dt;
  G.fade = Math.max(0, G.fade - dt * 1.5);
  h.t += dt;
  h.x = 960 + Math.sin(G.t * .13) * 520;
  h.y = 218 + Math.sin(G.t * .7) * 6;
  h.face = Math.cos(G.t * .13) > 0 ? 1 : -1;
  if (Math.random() < dt * 14) bits(h.x, h.y - 6, 1, { color: ["#90f4e8", "#5ce8dc", "#ffffff"], v: 8, g: -26, life: .9, glow: true, rx: 6, ry: 6 });
  G.near = null;
  updateFx(dt);
  updateCam(dt);
}

// ---- 영혼의 뜰 ----
function toLobby() {
  saveRun();
  G.mode = "lobby";
  G.run = null;
  G.pets = [];
  G.dim = false;
  G.area = null;
  G.hero = newSoul(130, 206);
  G.fade = 1.2;
  H.tuto.hidden = true;
  enterRoom("lobby");
  areaTitle("영혼의 뜰", "마음에 드는 몸에게 다가가 보세요");
  lobbyHint();
}
function lobbyHint() {
  const touch = input.device === "touch";
  $("#hint").innerHTML = G.mode !== "lobby" ? "" : touch ? "왼쪽을 밀어 움직이고, 잠든 몸을 누르면 자세히 볼 수 있어요" : `${moveKeys()}${roAfter(lastKey("right"))} 떠다니고, 몸 앞에서 ${kbd("act")}${eulAfter(keyName("act"))} 누르거나 몸을 클릭하세요`;
}
function drawBody(c, t) {
  const id = t.who, ch = CHARS[id], on = G.near === t || t.awake, top = t.py - 12, beat = Math.floor(G.t * 5 + t.px);
  draw(c, "props", "pedestal", t.px, t.py);
  if (t.empty) return;
  const run = saved.runs[id], ev = run && run.evo ? "e-" : "", n = ev + (on ? "idle" + beat % 4 : "rest");
  if (on) glow(c, t.px, top - 20, 40, ch.light, .5);
  draw(c, id, n, t.px, top, { flip: t.px > 700 });
  if (!on) draw(c, id, n, t.px, top, { flip: t.px > 700, tint: "#181030", a: .38 });
  lightAt(t.px, top - 18, on ? 78 : 46, ch.light, on ? 1 : .6);
  label(t.px, t.py + 13, run && run.evo ? ch.evo : ch.name, on ? "#ffffff" : "#cbbfe0", on ? 9 : 8);
  const best = saved.best[id];
  if (best) label(t.px, t.py + 23, "★ 성을 되찾음", "#ffe070", 6.5);
  else if (run) label(t.px, t.py + 23, "하던 여행이 있어요", "#90e8dc", 6.5);
}

const stars = (n) => "●".repeat(n) + "○".repeat(3 - n);
const DMG_WORD = (c) => c.steps.reduce((s, q) => s + q.dmg * (q.twice ? 1.9 : 1), 0) / c.steps.reduce((s, q) => s + q.t, 0) * c.atk;
function openBody(who) {
  const c = CHARS[who], run = saved.runs[who], evo = evoOf(who), far = c.dash.v * c.dash.t * c.dash.n;
  const bar = (name, v) => `<div class="bar"><span>${name}</span><u><b style="width:${clamp(v, .06, 1) * 100}%"></b></u></div>`;
  openWin(`<div class="body"><div class="pose"><canvas width="96" height="84"></canvas><div class="lv">다루기 <b>${{ 1: "쉬움", 2: "보통", 3: "어려움" }[c.level]}</b></div>${bar("체력", c.hp / 200)}${bar("공격", DMG_WORD(c) / 66)}${bar("빠르기", (c.spd - 60) / 100)}${bar("대쉬", far / 145)}</div>
    <div class="text"><p class="role">${c.role}</p><p class="trait"><b>${c.trait[0]}</b> ${c.trait[1]}</p>
      <div class="skills">${c.skills.map((s, i) => `<div>${ic(s, "mid")}<span><b>${SKILLS[s].name}</b> <em>${i === 0 ? "처음부터" : kindName(SKILLS[s])}</em><small>${SKILLS[s].info}</small></span></div>`).join("")}</div>
      <p class="evoline">${ic("evolve")}<span><b>${c.evo}</b>${/[가-힣]$/.test(c.evo) ? Josa(c.evo, "으로", "로").slice(c.evo.length).replace("으로", (c.evo.charCodeAt(c.evo.length - 1) - 0xac00) % 28 === 8 ? "로" : "으로") : "로"} 진화 — ${evo.need.map((k) => SKILLS[k].name).join(" + ")}<small>${c.evoInfo}</small></span></p><div class="ultline">${ultLine(who)}</div></div></div>
    <div class="row"><div class="diff"><span>난이도</span><span class="seg">${Object.keys(DIFFS).map((d) => `<button data-diff="${d}" class="${(run ? run.diff : saved.set.diff) === d ? "on" : ""}">${DIFFS[d].name}</button>`).join("")}</span></div>${run ? `<button data-do="new">처음부터</button><button class="first main" data-do="go">이어하기 <small>${ROOMS[run.rest].name} · ${Math.floor(run.time / 60)}분</small></button>` : `<button class="first main" data-do="new">이 몸에 들어가기</button>`}</div>`, { title: run && run.evo ? `${c.evo} <small>(${c.name})</small>` : c.name, cls: "who", setup: (q) => {
    let diff = run ? run.diff : saved.set.diff;
    for (const b of $$("[data-diff]", q.box)) b.onclick = () => { diff = b.dataset.diff; saved.set.diff = diff; if (run) run.diff = diff; $$("[data-diff]", q.box).forEach((k) => k.classList.toggle("on", k === b)); sfx("click"); };
    wire(q, { go: () => { closeAll(); possess(who, () => startRun(who, false)); }, new: () => { const go = () => { closeAll(); possess(who, () => startRun(who, true, diff)); }; if (!run || run.time < 60) return go(); openWin(`<p class="sub">${c.name}의 지금까지 여행(${Math.floor(run.time / 60)}분)은 사라져요.</p><div class="row"><button class="first" data-do="no">그만두기</button><button class="bad" data-do="yes">처음부터 시작</button></div>`, { title: "처음부터 할까요?", setup: (w) => wire(w, { no: () => closeWin(w), yes: go }) }); } });
    posing($("canvas", q.box), who, () => wins.includes(q));
  } });
}
// 창 안에서 캐릭터가 움직이는 모습을 보여 준다 (서 있기 → 세 번 공격 → 진화한 모습으로 되풀이)
function posing(cv, who, alive) {
  const c = cv.getContext("2d"), ch = CHARS[who], list = [];
  c.imageSmoothingEnabled = false;
  for (const e of ["", "e-"]) { for (let i = 0; i < 8; i++) list.push([e + "idle" + i % 4, .18]); for (const s of ch.steps) for (const [n, t] of s.f) list.push([e + n, t * 1.25]); for (let i = 0; i < 4; i++) list.push([e + "idle" + i % 4, .18]); for (let i = 0; i < 8; i++) list.push([e + "run" + i, .08]); }
  let i = 0, left = 0, last = performance.now();
  (function go(now) {
    if (!alive()) return;
    requestAnimationFrame(go);
    left -= Math.min(.1, (now - last) / 1000);
    last = now;
    if (left > 0) return;
    i = (i + 1) % list.length;
    left = list[i][1];
    c.clearRect(0, 0, 96, 84);
    glow(c, 48, 52, 44, ch.light, .3);
    draw(c, "props", "pedestal", 46, 84);
    if (ch.id === "gumiho" || who === "gumiho") for (let k = -1; k <= 1; k++) draw(c, "fx", (list[i][0].startsWith("e-") ? "stail" : "tail") + (i + k + 3) % 3, 41, 61, { rot: k * .6 - .2, s: .82 });
    draw(c, who, list[i][0], 46, 72);
  })(last);
}

// 영혼이 몸에 스며든다
function possess(who, then) {
  const t = G.things.find((q) => q.who === who), h = G.hero;
  $("#hint").innerHTML = "";
  G.scene = 1.75;
  G.dim = true;
  G.camAt = { x: t.px, y: t.py - 10 };
  sfx("soul");
  const x0 = h.x, y0 = h.y;
  let k = 0;
  G.sceneStep = (dt) => {
    k += dt;
    const s = clamp(k / .9, 0, 1), e = s * s * (3 - 2 * s);
    h.t += dt;
    h.x = lerp(x0, t.px, e) + Math.sin(e * 9) * 16 * (1 - e);
    h.y = lerp(y0, t.py - 26, e) - Math.sin(e * Math.PI) * 46;
    if (k < .95) bits(h.x, h.y - 6, 1, { color: ["#90f4e8", "#ffffff"], v: 14, g: -20, life: .8, glow: true, rx: 6, ry: 6 });
    else if (!t.awake) { t.awake = true; h.gone = true; G.white = .9; sfx("combo"); boom("soul", t.px, t.py - 28, 2); bits(t.px, t.py - 28, 40, { color: ["#90f4e8", "#ffffff", "#5ce8dc"], v: 130, g: -30, life: 1.1, glow: true }); }
    G.white = Math.max(0, (G.white || 0) - dt * 2.2);
  };
  later(1.7, () => { G.dim = false; G.sceneStep = null; G.camAt = null; G.white = 0; then(); });
}

function startRun(who, fresh, diff) {
  let run = saved.runs[who];
  if (fresh || !run) run = saved.runs[who] = newRun(who, diff);
  G.run = run;
  placeDens(run);
  G.area = null;
  G.pets = [];
  G.askedDeath = false;
  G.hero = newHero(who);
  recount(true);
  $("#hint").innerHTML = "";
  if (!saved.tuto && !run.toured) { startTuto(); return; }
  run.toured = true;
  G.mode = "play";
  run.dead = {};
  run.potions = run.potMax;
  travel(run.rest);
  hudDirty(true);
  saveRun();
  if (run.owe) later(.9, () => { if (G.run === run && run.owe && !wins.length) pickWindow(run.owe); }); else firstGift();
}
// 튜토리얼 상자를 못 열었으면 첫 스킬을 선물로 준다
function firstGift() { if (G.run.picks === 0) later(.9, () => { if (G.run && G.run.picks === 0 && !wins.length) pickWindow({ title: "여행 선물: 첫 스킬을 골라요" }); }); }

// ---- 튜토리얼 ----
const past = (h, x) => h.x > ROOMS.gate.x0 + x * TILE, at = (x) => (h) => past(h, x);
const TUTO = [
  { say: () => `몸을 얻었어요! ${moveKeys()}${roAfter(lastKey("right"))} 걸어 보세요.`, ok: at(18) },
  { say: () => `${orKeys("jump")}${roAfter(lastKey("jump"))} 뛰어올라요. 누르고 있으면 더 높이 뛰어요.`, ok: at(34) },
  { say: () => `공중에서 ${orKeys("jump")}${eulAfter(lastKey("jump"))} 한 번 더 누르면 두 번 뛸 수 있어요. 높은 곳으로 올라가요!`, ok: (h) => past(h, 46) && h.y < ROOMS.gate.y0 + 11 * TILE },
  { say: () => `얇은 발판 위에서 ${orKeys("down")}${eulAfter(lastKey("down"))} 누르면 아래로 내려가요.`, ok: at(60) },
  { say: () => `가시는 뛰면서 ${kbd("dash")}(대쉬)로 넘어요. 대쉬하는 동안은 어떤 공격도 맞지 않아요.`, ok: at(85) },
  { say: () => `허수아비를 ${orKeys("attack")}${input.device === "keys" ? "(마우스 왼쪽 단추)로" : roAfter(lastKey("attack"))} 때려 보세요. 세 번 이어지면 마지막이 가장 아파요. <b>${Math.min(3, tut.hits)}/3</b>`, ok: (h) => tut.hits >= 3 || past(h, 114) },
  { say: () => `수동 스킬은 눌러야 나가요. ${kbd("s0")}${roAfter(keyName("s0"))} <b>${SKILLS[myHands()[0].id].name}</b> 스킬을 써 보세요!`, ok: (h) => tut.hand || past(h, 137) },
  { say: () => `상자 앞에서 ${kbd("act")}${eulAfter(keyName("act"))} 눌러 열고, 마음에 드는 스킬을 골라요.`, ok: (h) => G.run.picks > 0 || past(h, 150) },
  { say: () => `얻은 것은 모두 가방에 들어가요. ${kbd("bag")}${roAfter(keyName("bag"))} 가방을 열어 보세요.`, ok: (h) => tut.bag || past(h, 157) },
  { say: () => `정해진 스킬 셋을 모으면 <b>시너지</b>가 켜져요. ${kbd("combos")}${roAfter(keyName("combos"))} 언제든 표를 볼 수 있어요.`, ok: (h) => tut.book || past(h, 165) },
  { say: () => `적 머리 위에 <b class="red">!</b>가 뜨면 곧 공격해요. 대쉬로 피하고 때려요!`, ok: () => !G.foes.some((f) => f.kind === "skeleton" && !f.dead) },
  { say: () => `푸른 불에서 ${kbd("act")}${roAfter(keyName("act"))} 쉬면 체력과 물약이 가득 차요. 다쳤을 때는 ${kbd("potion")}${roAfter(keyName("potion"))} 물약을 마셔요.`, ok: (h) => tut.rest || past(h, 212) },
  { say: () => `이제 준비가 끝났어요. 성문 안으로 걸어 들어가면 여행이 시작돼요!`, ok: () => false },
];
let tut = null;
function startTuto() {
  G.mode = "tuto";
  tut = { i: 0, t: 0, hits: 0 };
  G.fade = 1.2;
  enterRoom("gate", 7 * TILE, ROOMS.gate.floor(7) * TILE);
  G.onHand = () => { if (tut) tut.hand = true; };
  G.onBook = () => { if (tut) tut.book = true; };
  G.onRest = () => { if (tut) tut.rest = true; };
  G.onBag = () => { if (tut) tut.bag = true; };
  G.onDummy = () => { if (tut) { tut.hits++; showTuto(); } };
  hudDirty(true);
  showTuto(true);
}
function showTuto(fresh) {
  const e = H.tuto, on = G.mode === "tuto" && !!tut;
  e.hidden = !on;
  if (!on) return;
  $(".tt", e).innerHTML = TUTO[tut.i].say();
  if (fresh) { e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop"); }
}
function tickTuto() {
  if (G.mode !== "tuto" || !tut || G.paused) return;
  let moved = false;
  while (TUTO[tut.i].ok(G.hero)) { tut.i++; moved = true; }
  if (moved) { sfx("pick"); showTuto(true); }
}
// 성문 안으로 걸어 들어가면 그대로 이어진다. 건너뛰면(skip) 큰 홀에서 시작한다
function endTuto(skip) {
  saved.tuto = true;
  tut = null;
  G.onHand = G.onBook = G.onRest = G.onBag = G.onDummy = null;
  G.mode = "play";
  H.tuto.hidden = true;
  G.run.dead = {};
  G.run.rest = "hall";
  G.run.lit = { hall: 1 };
  G.run.toured = true;
  G.run.potions = G.run.potMax;
  G.hero.hp = G.hero.max;
  for (const t of G.things) if (t.kind === "chest" && t.room.id === "gate") t.open = true;
  if (skip) travel("hall");
  hudDirty(true);
  saveRun();
  toast("감옥, 정원, 도서관 가운데 어디부터 가도 좋아요!", "map", true);
  firstGift();
}

// ---- 진화 ----
function evolve() {
  const run = G.run, h = G.hero, c = h.c;
  if (run.evo || h.dead) return;
  closeAll();
  h.atkS = null;
  h.move = null;
  h.dashing = false;
  h.vx = 0;
  h.pose = { n: "cast0", t: 9 };
  h.inv = 5;
  G.scene = 2.9;
  G.dim = true;
  sfx("evolve");
  let k = 0;
  G.sceneStep = (dt) => {
    k += dt;
    h.t += dt;
    G.white = Math.max(0, (G.white || 0) - dt * 1.3);
    if (k < 1.45) {
      for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), r = 70; G.bits.push({ x: h.x + Math.cos(a) * r, y: h.y - 18 + Math.sin(a) * r, vx: -Math.cos(a) * r / .5, vy: -Math.sin(a) * r / .5, g: 0, t: 0, life: .5, size: 2, color: pick(["#ffe890", "#ffffff", `rgb(${c.light})`]), glow: true }); }
      if (Math.random() < dt * 9) fx("ring-gold", h.x, h.y - 4, { n: 0, dur: .4, s: rnd(.6, 1.6) });
      shake(1.5 + k * 2);
    }
  };
  later(1.45, () => {
    run.evo = true;
    run.ult = null;
    recount();
    h.hp = h.max;
    h.pose = { n: "cast1", t: 9 };
    G.white = 1.4;
    shake(12);
    sfx("boom");
    boom("gold", h.x, h.y - 18, 3);
    fx("ring-gold", h.x, h.y - 6, { n: 0, dur: .8, s: 3 });
    bits(h.x, h.y - 18, 70, { color: ["#ffe890", "#ffffff", `rgb(${c.light})`], v: 190, g: -30, life: 1.4, glow: true });
    bossTitle(c.evo, "진화했어요!");
  });
  later(2.8, () => { G.dim = false; G.sceneStep = null; h.pose = null; h.inv = 1.5; toast(`<b>${c.evo}</b> ${c.evoInfo}`, "evolve", true); toast(`궁극기를 열려면: ${ULTS[h.id].need}`, "ult", true); hitCircle(h.x, h.y - 16, 120, 4, { kind: "skill", push: 260, lift: 120, big: true }); saveRun(); hudDirty(true); });
}

// ---- 우두머리를 이겼을 때 ----
function onBossDown(who) {
  const run = G.run;
  if (who !== "king") {
    const n = ["warden", "vine", "wizard"].filter((b) => run.beat[b]).length;
    bossTitle(Josa(BOSSES[who].name, "을", "를") + " 이겼어요", n === 3 ? "왕의 탑이 열렸어요!" : `왕의 탑까지 ${n}/3`);
    toast(n === 3 ? "열쇠 셋이 모였어요! 큰 홀 천장의 문으로 올라가세요" : "상자에서 우두머리의 힘을 얻고, 푸른 불에서 쉬어 가요", n === 3 ? "crown" : "fire", true);
    later(1.6, () => toast(`<b>기본 공격이 세졌어요!</b> 처음보다 ${Math.round((hitUp() - 1) * 100)}% 더 아프게 때려요`, "attack", true));
    hudDirty(true);
    return;
  }
  const old = saved.best[run.who];
  saved.best[run.who] = { time: old ? Math.min(old.time, run.time) : run.time, diff: run.diff, deaths: old ? Math.min(old.deaths, run.deaths) : run.deaths };
  saveRun();
  playSong("end");
  bossTitle("성의 저주가 풀렸어요", "갇혀 있던 영혼들이 하늘로 돌아가요");
  const room = G.room;
  for (let i = 0; i < 40; i++) later(i * .1, () => { const x = G.cam.x + rnd(0, G.view.w); G.fx.push({ t: 0, dur: 2.6, x, y: G.room.y0 + 250, vy: -90, light: ["110,235,225", 40], draw: (c, f) => draw(c, "props", "soul" + (Math.floor(f.t * 8 + i) % 6), f.x + Math.sin(f.t * 3 + i) * 8, f.y, { s: .7, a: clamp(Math.min(f.t * 3, (f.dur - f.t) * 2), 0, .85) }) }); });
  later(4.2, () => { if (G.room === room) openEnding(); });
}
function openEnding() {
  const run = G.run, c = CHARS[run.who], m = Math.floor(run.time / 60), left = CHAR_IDS.filter((k) => !saved.best[k]).length;
  openWin(`<div class="end"><img src="${faceOf(run.who, run.evo)}" alt=""><p><b>${run.evo ? c.evo : c.name}</b>${/[가-힣]$/.test(run.evo ? c.evo : c.name) ? Josa(run.evo ? c.evo : c.name, "이", "가").slice(-1) : "가"} 왕을 쓰러뜨리고 성을 되찾았어요.</p></div>
    <table class="keys"><tr><th>걸린 시간</th><td>${m}분 ${Math.floor(run.time % 60)}초</td></tr><tr><th>난이도</th><td>${DIFFS[run.diff].name}</td></tr><tr><th>쓰러뜨린 적</th><td>${run.kills}</td></tr><tr><th>쓰러진 횟수</th><td>${run.deaths}</td></tr><tr><th>완성한 시너지</th><td>${[...G.hero.combos].map((k) => comboOf(k).name).join(", ") || "없음"}${run.evo ? " · " + c.evo + " 진화" : ""}</td></tr></table>
    <p class="sub">${left ? `아직 ${left}명의 몸이 영혼의 뜰에서 기다리고 있어요.` : "모든 몸으로 성을 되찾았어요. 정말 대단해요!"}</p>
    <div class="menu"><button class="first" data-do="lobby">영혼의 뜰로 가서 다른 몸 고르기</button><button data-do="stay">남은 상자를 찾으러 성 더 둘러보기</button></div>`, { title: "성을 되찾았어요!", cls: "ending", close: false, sound: "combo", setup: (q) => wire(q, { lobby: () => { closeAll(); toLobby(); }, stay: () => { closeWin(q); playSong(AREAS[G.room.area].song); } }) });
}
