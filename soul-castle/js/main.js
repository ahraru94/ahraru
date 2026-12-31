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
  const stage = $("#stage"), app = $("#app"), W = app.clientWidth, HH = app.clientHeight; // 창 크기 대신 #app 크기를 쓴다. 휴대폰에서 화면이 확대되어도 이 값은 그대로다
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
  keepWhole();
}

// ---- 화면 확대 막기 ----
// 아이패드와 아이폰은 user-scalable=no를 따르지 않는다. 빈 곳을 두 번 누르면 touch-action: none이라고 적어 둔 곳도 화면을 키운다
// (웹킷은 두 번째 누르기를 받아 준 것이 body 안쪽에 없으면 확대한다. 이때는 touch-action을 보지 않는다). 그런데 한번 커진 뒤에는 touch-action을 지켜서,
// 두 번 누르거나 오므려도 돌아가지 못한다. 그래서 빈 곳을 누른 것은 아예 브라우저에 넘기지 않는다
function stopZoom() {
  const no = (e) => { if (e.cancelable) e.preventDefault(); };
  const on = (e, what) => { const q = e.target.closest ? e.target : e.target.parentElement; return q && q.closest(what); };
  const push = "button:not(:disabled), input, a, label", own = "#touch, #hud [data-tap]"; // 브라우저의 click이 있어야 하는 것들과, pointerdown만 쓰는 게임 단추들
  // 밀어 볼 것이 있는 칸은 닿을 때 막으면 밀리지 않으니 뗄 때만 막는다. 밀고 나서 뗄 때는 막히지 않아(cancelable이 아니다) 미끄러지는 것도 그대로다
  const rolls = (e) => { const q = on(e, ".in, #panel"); return q && q.scrollHeight > q.clientHeight + 1; };
  document.addEventListener("touchstart", (e) => { if (on(e, own) || !(on(e, push) || rolls(e))) no(e); }, { passive: false });
  document.addEventListener("touchend", (e) => { if (on(e, own) || !on(e, push)) no(e); }, { passive: false });
  for (const k of ["gesturestart", "gesturechange"]) document.addEventListener(k, no, { passive: false }); // 두 손가락으로 벌리기
  // 누르기를 게임이 다 받아 준 것으로 알린다. 창 단추를 빨리 두 번 눌러도 커지지 않고, 위에서 못 막은 누르기가 있어도 커지지 않는다. body에 달면 소용이 없다
  $("#app").addEventListener("click", (e) => { if (on(e, "button, [type=range]") || !on(e, "input, a, label")) no(e); });
  if (window.visualViewport) for (const k of ["resize", "scroll"]) visualViewport.addEventListener(k, keepWhole);
}
// 그래도 커졌다면(기기의 확대 기능 따위) 커진 만큼 게임을 줄이고 보이는 곳으로 옮겨서, 늘 화면에 꽉 차 보이게 한다.
// 배율(scale)이 아니라 보이는 폭으로 잰다. 2024년 6월 전의 사파리는 "페이지 확대/축소"를 115%로 해 두면, 커지지 않았는데도 배율이 1.15로 나온다
function keepWhole() {
  const v = window.visualViewport, app = $("#app"), k = v ? v.width / app.offsetWidth : 1;
  app.style.transform = k < .99 ? `translate(${v.offsetLeft}px, ${v.offsetTop}px) scale(${k})` : "";
}

// ---- 손가락 조작 ----
function buildTouch() {
  const t = $("#touch");
  t.innerHTML = `<div class="stick"><i></i></div><div class="keys">
    <button data-act="attack" class="big">${ic("attack")}</button><button data-act="jump">${ic("jump")}</button><button data-act="dash">${ic("dash")}</button>
    <button data-act="s0" class="sk"></button><button data-act="s1" class="sk"></button><button data-act="s2" class="sk"></button><button data-act="ult" class="ult" hidden>${ic("ult")}<em></em></button><button data-act="act" class="act">${ic("hand")}</button></div>`;
  const stick = $(".stick", t), knob = $("i", stick);
  let id = null, ox = 0, oy = 0, half = 1;
  const clear = () => { for (const a of ["left", "right", "up", "down"]) input.touch[a] = false; };
  stick.addEventListener("pointerdown", (e) => { e.preventDefault(); setDevice("touch"); startAudio(); id = e.pointerId; stick.setPointerCapture(id); const r = stick.getBoundingClientRect(); half = r.width / 2; ox = r.left + half; oy = r.top + half; move(e); });
  const move = (e) => {
    if (e.pointerId !== id) return;
    const dx = clamp((e.clientX - ox) / half, -1, 1), dy = clamp((e.clientY - oy) / half, -1, 1), far = stick.clientWidth * .275;
    knob.style.transform = `translate(${dx * far}px, ${dy * far}px)`;
    Object.assign(input.touch, { left: dx < -.26, right: dx > .26, up: dy < -.55, down: dy > .55 });
  };
  stick.addEventListener("pointermove", move);
  for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) stick.addEventListener(k, (e) => { if (e.pointerId !== id) return; id = null; clear(); knob.style.transform = ""; });
  for (const b of $$("[data-act]", t)) {
    const a = b.dataset.act;
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); setDevice("touch"); startAudio(); b.setPointerCapture(e.pointerId); if (input.aim) input.aim.on = false; input.touch[a] = input.tap[a] = true; b.classList.add("down"); });
    for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(k, () => { input.touch[a] = false; b.classList.remove("down"); });
  }
  t.addEventListener("contextmenu", (e) => e.preventDefault());
}
function fillTouch() {
  document.documentElement.style.setProperty("--big", saved.set.big);
  if (!G.run) return;
  const hands = myHands();
  $$("#touch .sk").forEach((b, i) => { const s = hands[i]; b.innerHTML = s ? ic(s.id) + "<em></em>" : ""; b.classList.toggle("empty", !s); });
  $("#touch .ult").hidden = !G.run.evo;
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

// 겨누는 곳을 적어 둔다 (화면에서의 자리). click: 방금 눌렀는지. 손가락으로 빈 화면을 누른 것도 여기로 온다
function aimPoint(e, click) {
  const q = input.aim;
  input.aim = { x: e.clientX, y: e.clientY, fx: q ? q.fx : e.clientX, fy: q ? q.fy : e.clientY, on: !!(q && q.on), tap: e.pointerType !== "mouse" };
  if (click || Math.hypot(e.clientX - input.aim.fx, e.clientY - input.aim.fy) > 24) Object.assign(input.aim, { on: true, fx: e.clientX, fy: e.clientY });
  if (click) input.click = input.aimed = performance.now();
}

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
    if (!G.run) return;
    if (e.button !== 2) aimPoint(e, true);
    if (e.pointerType !== "mouse") return;
    const a = e.button === 2 ? "dash" : "attack";
    input.touch[a] = input.tap[a] = true;
  });
  // 마우스를 조금이라도 옮기면 그때부터 커서가 겨누는 곳이 된다. 키보드나 게임패드로 공격하면 다시 보는 방향으로 돌아간다
  window.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") aimPoint(e); });
  window.addEventListener("pointerup", (e) => { if (e.pointerType === "mouse") input.touch.attack = input.touch.dash = false; });
}

async function boot() {
  stopZoom();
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
