// 시작: 그림을 불러오고, 화면 크기를 맞추고, 손가락 조작을 붙이고, 게임을 돌린다
"use strict";

const STEP = 1 / 60;
let lastNow = 0, spare = 0, slowT = 0, idleN = 0;

function tick(dt) {
  if (G.mode === "title") { pollInput(dt); tickTitle(dt); return; }
  step(dt);
  tickTuto();
}
// 뜻밖의 잘못이 나도 게임이 멈춰 버리지 않게 한다. 자꾸 되풀이되면 날아다니는 것들을 치우고 이어 간다
let bad = 0;
function careful(job) {
  try { job(); bad = Math.max(0, bad - .01); } catch (e) {
    console.error(e);
    if (++bad < 12) return;
    bad = 0;
    G.zones = []; G.shots = []; G.timers = []; G.fx = [];
    for (const f of G.foes) f.script = f.ball = f.blade = null;
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - lastNow) / 1000 || 0);
  lastNow = now;
  spare += dt;
  readPad();
  padWindows();
  // 기기가 느려서 5초쯤 버벅이면 반짝이는 효과를 알아서 줄인다 (설정에서 다시 켜면 그대로 둔다)
  slowT = dt > .027 && !G.paused ? slowT + Math.min(dt, .05) : Math.max(0, slowT - dt * .4);
  if (slowT > 5 && saved.set.flash && !saved.set.keepFlash && G.run) { slowT = 0; saved.set.flash = false; toast("화면이 느려서 반짝이는 효과를 줄였어요. 설정에서 다시 켤 수 있어요", "book", true); }
  let n = 0;
  while (spare >= STEP && n < 6) { careful(() => tick(STEP)); spare -= STEP; n++; }
  if (n === 6) spare = 0;
  careful(render);
  careful(() => { drawHud(dt); tickTouch(); tickSong(); });
  if (++idleN % (G.paused || G.mode !== "play" ? 3 : 15) === 0) paintAhead(); // 틈틈이 다른 방을 그려 둔다
}

// ---- 화면 크기 ---- 넓은 창에서는 가득, 세로로 긴 창에서는 위에 게임, 아래에 단추나 안내
function fit() {
  document.documentElement.style.setProperty("--txt", saved.set.txt);
  const W = window.innerWidth, HH = window.innerHeight, stage = $("#stage"), app = $("#app");
  let w = W, h = HH;
  const tall = W / HH < 1.36;
  if (tall) h = Math.round(W / 1.39);
  else if (W / HH > COLS * TILE / VIEW_H) w = Math.round(HH * COLS * TILE / VIEW_H);
  const rest = HH - h;
  app.classList.toggle("tall", tall && rest > 130);
  stage.style.width = w + "px";
  stage.style.height = h + "px";
  document.documentElement.style.setProperty("--u", h / VIEW_H + "px");
  document.documentElement.style.setProperty("--rest", rest + "px");
  resize();
}

// ---- 손가락 조작 ----
function buildTouch() {
  const t = $("#touch");
  t.innerHTML = `<div class="stick"><i></i></div><div class="keys">
    <button data-act="attack" class="big">${ic("attack")}</button><button data-act="jump">${ic("jump")}</button><button data-act="dash">${ic("dash")}</button>
    <button data-act="s0" class="sk"></button><button data-act="s1" class="sk"></button><button data-act="s2" class="sk"></button><button data-act="act" class="act">${ic("hand")}</button></div>`;
  const stick = $(".stick", t), knob = $("i", stick);
  let id = null, ox = 0, oy = 0;
  const clear = () => { for (const a of ["left", "right", "up", "down"]) input.touch[a] = false; };
  stick.addEventListener("pointerdown", (e) => { e.preventDefault(); setDevice("touch"); startAudio(); id = e.pointerId; stick.setPointerCapture(id); const r = stick.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; move(e); });
  const move = (e) => {
    if (e.pointerId !== id) return;
    const r = stick.clientWidth / 2, dx = clamp((e.clientX - ox) / r, -1, 1), dy = clamp((e.clientY - oy) / r, -1, 1);
    knob.style.transform = `translate(${dx * r * .55}px, ${dy * r * .55}px)`;
    Object.assign(input.touch, { left: dx < -.26, right: dx > .26, up: dy < -.55, down: dy > .55 });
  };
  stick.addEventListener("pointermove", move);
  for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) stick.addEventListener(k, (e) => { if (e.pointerId !== id) return; id = null; clear(); knob.style.transform = ""; });
  for (const b of $$("[data-act]", t)) {
    const a = b.dataset.act;
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); setDevice("touch"); startAudio(); b.setPointerCapture(e.pointerId); input.touch[a] = input.tap[a] = true; b.classList.add("down"); });
    for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(k, () => { input.touch[a] = false; b.classList.remove("down"); });
  }
  t.addEventListener("contextmenu", (e) => e.preventDefault());
}
function fillTouch() {
  document.documentElement.style.setProperty("--big", saved.set.big);
  if (!G.run) return;
  const hands = myHands();
  $$("#touch .sk").forEach((b, i) => { const s = hands[i]; b.innerHTML = s ? ic(s.id) + "<em></em>" : ""; b.classList.toggle("empty", !s); });
}
function tickTouch() {
  if (input.device !== "touch" || !G.run) return;
  const hands = myHands(), h = G.hero;
  $$("#touch .sk").forEach((b, i) => { const s = hands[i]; if (!s) return; const cd = h.cds[s.id] || 0, v = Math.round(clamp(cd / ((h.cdMax && h.cdMax[s.id]) || 1), 0, 1) * 100); if (b.v !== v) { b.v = v; b.style.setProperty("--cd", v + "%"); $("em", b).textContent = cd > .05 ? Math.ceil(cd) : ""; } });
  $("#touch .act").classList.toggle("on", !!G.near);
}

// 세로로 긴 창에서 키보드로 할 때, 아래 빈 곳에 스킬과 시너지를 보여 준다
function fillPanel() {
  const p = $("#panel"), run = G.run;
  if (!run) { p.innerHTML = ""; return; }
  const near = combosFor(run.who).map((c) => ({ c, n: c.need.filter((k) => lvOf(k)).length })).filter((q) => q.n && !(q.c.evo && run.evo)).sort((a, b) => b.n - a.n || (b.c.evo ? 1 : 0) - (a.c.evo ? 1 : 0)).slice(0, 5);
  p.innerHTML = `<div><h3>내 스킬</h3>${run.skills.map((s) => `<div class="line">${ic(s.id)}<span><b>${SKILLS[s.id].name}</b> <em>Lv${s.lv} ${kindName(SKILLS[s.id])}</em><small>${SKILLS[s.id].info}</small></span></div>`).join("")}</div>
    <div><h3>모으는 시너지</h3>${near.map(({ c, n }) => `<div class="line combo ${n === 3 ? "on" : ""}"><span class="three">${c.need.map((k) => `<span class="${lvOf(k) ? "on" : ""}">${ic(k)}</span>`).join("")}</span><span><b>${c.name}</b> <em>${n === 3 ? "켜짐" : n + "/3"}</em><small>${n === 3 ? c.info : c.need.filter((k) => !lvOf(k)).map((k) => SKILLS[k].name).join(", ") + " 필요"}</small></span></div>`).join("")}
    <h3 class="keyhelp">조작</h3><p class="keysline keyhelp">${[[moveKeys().replace(" 또는 ", " "), "움직이기"], [kbds("jump"), "점프"], [kbd("dash"), "대쉬"], [kbds("attack"), "공격"], [kbd("s0") + kbd("s1") + kbd("s2"), "스킬"], [kbd("act"), "열기"], [kbd("potion"), "물약"], [kbd("bag"), "가방"]].map(([k, name]) => `<span>${k} ${name}</span>`).join("")}</p></div>`;
}

function onDevice() {
  if (!H.hud) return;
  hudDirty(true);
  showTuto();
  lobbyHint();
}
function onAway() { if (G.mode !== "title" && !wins.length && !input.bot && G.hero && !G.hero.dead && !(G.scene > 0)) togglePause(); else saveRun(); }

// 마우스: 영혼일 때는 몸을 골라 누르고, 싸울 때는 왼쪽 단추가 공격, 오른쪽 단추가 대쉬
function buildMouse(cv) {
  cv.addEventListener("contextmenu", (e) => e.preventDefault());
  cv.addEventListener("pointerdown", (e) => {
    startAudio();
    if (e.pointerType === "touch") setDevice("touch");
    if (G.mode === "lobby" && G.hero.soul && !G.paused) {
      const r = cv.getBoundingClientRect(), x = G.cam.x + (e.clientX - r.left) / r.width * G.view.w, y = G.cam.y + (e.clientY - r.top) / r.height * VIEW_H;
      const t = G.things.filter((q) => q.kind === "body" && Math.abs(q.px - x) < 34 && y > 120).sort((a, b) => Math.abs(a.px - x) - Math.abs(b.px - x))[0];
      if (t) G.hero.goal = { x: t.px - Math.sign(t.px - G.hero.x || 1) * 24, y: G.hero.hover, fn: () => openBody(t.who) };
      else G.hero.goal = { x, y: clamp(y, 80, 214) };
      return;
    }
    if (e.pointerType !== "mouse" || !G.run) return;
    const a = e.button === 2 ? "dash" : "attack";
    input.touch[a] = input.tap[a] = true;
  });
  window.addEventListener("pointerup", (e) => { if (e.pointerType === "mouse") input.touch.attack = input.touch.dash = false; });
}

async function boot() {
  loadSave();
  document.body.dataset.device = input.device;
  if (window.matchMedia && matchMedia("(pointer: coarse)").matches && !matchMedia("(hover: hover)").matches) setDevice("touch");
  const bar = $("#load b");
  let n = 0;
  try { await loadPics(() => { bar.style.width = ++n / SHEETS.length * 100 + "%"; }); }
  catch (e) { $("#load p").textContent = e.message + " 새로 고침해 보세요."; throw e; }
  buildHud();
  buildTouch();
  const cv = $("#screen");
  screen = cv;
  setupScreen(cv);
  buildMouse(cv);
  fit();
  window.addEventListener("resize", fit);
  $(".skip", H.tuto).onclick = () => endTuto(true);
  toTitle();
  $("#load").remove();
  document.body.classList.add("ready");
  fillTouch();
  if (!window.NO_LOOP) requestAnimationFrame(frame);
}
window.booted = boot();
