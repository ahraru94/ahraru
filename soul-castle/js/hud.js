// 화면 위에 늘 떠 있는 것: 체력, 물약, 스킬 칸, 진화 막대, 보스 체력, 알림
"use strict";

const ic = (id, cls) => { const q = ART.icons2[id]; if (q) return `<i class="ic ic2 ${cls || ""}" style="background-position:${q[0] / 11 * 100}% ${q[1] * 100}%"></i>`; const p = ART.icons[id] || [0, 0]; return `<i class="ic ${cls || ""}" style="background-position:${p[0] / 11 * 100}% ${p[1] / 7 * 100}%"></i>`; };
const kindName = (s) => (s.kind === "auto" ? "자동" : "수동");
const Josa = (word, a, b) => { const k = word.charCodeAt(word.length - 1) - 0xac00; return word + (k >= 0 && k <= 11171 && k % 28 ? a : b); }; // 받침에 따라 이/가, 을/를

// 그림 한 장을 작은 그림 주소로 (얼굴, 카드)
const shots = {};
function snap(sheet, name, w, h, dx, dy, s = 1) {
  const key = [sheet, name, w, h, dx, dy, s].join();
  if (shots[key]) return shots[key];
  const [c, x] = canvasOf(w, h);
  draw(x, sheet, name, dx, dy, s === 1 ? undefined : { s });
  return (shots[key] = c.toDataURL());
}
const faceOf = (id, on) => { const r = ART[id][(on ? "e-" : "") + "idle0"], top = -r[5]; return snap(id, (on ? "e-" : "") + "idle0", 30, 30, 15 - (r[4] + r[2] / 2 > 6 ? 2 : 0), top + 1); };

const H = {}; // 화면 요소들
let hudFull = true, hudSoon = true, hudT = 0;
function hudDirty(full) { hudSoon = true; if (full) hudFull = true; }

function buildHud() {
  const hud = $("#hud");
  hud.innerHTML = `
    <div class="me"><div class="face"><img alt=""></div>
      <div class="bars"><div class="who"></div>
        <div class="hp"><u></u><b></b><s></s><span></span></div>
        <div class="small"><button class="potion" data-tap="potion" title="물약">${ic("potion")}<em></em><kbd></kbd></button><span class="shards">${ic("shard")}<em></em></span></div>
      </div>
      <div class="autos"></div>
    </div>
    <div class="bossbar" hidden><div class="bn"></div><div class="bb"><u></u><b></b><i></i></div></div>
    <div class="tools"><button data-tap="bag" title="가방">${ic("bag")}<kbd></kbd><small>가방</small></button><button data-tap="combos" title="시너지 표">${ic("book")}<kbd></kbd><small>시너지</small></button><button data-tap="map" title="지도">${ic("map")}<kbd></kbd><small>지도</small></button><button data-tap="pause" title="멈춤">${ic("pause")}<kbd></kbd><small>멈춤</small></button></div>
    <button class="mini" data-tap="map" title="지도" hidden><canvas></canvas></button>
    <div class="goal"></div>
    <button class="gear" data-tap="pause" title="메뉴">${ic("pause")}<kbd></kbd></button>
    <div class="evo"><div class="et"></div><div class="es"></div></div>
    <div class="hands"></div>
    <div class="toasts"></div>
    <div class="shout"></div>
    <div class="area"><b></b><span></span></div>
    <div class="btitle"><b></b><span></span></div>
    <div class="prompt" hidden></div>
    <div class="tuto" hidden><div class="tt"></div><button class="skip">튜토리얼 건너뛰기</button></div>`;
  Object.assign(H, { hud, shout: $(".shout", hud), mini: $(".mini", hud), miniC: $(".mini canvas", hud), gear: $(".gear", hud), me: $(".me", hud), face: $(".face img", hud), who: $(".who", hud), hp: $(".hp b", hud), hpLate: $(".hp u", hud), hpShield: $(".hp s", hud), hpText: $(".hp span", hud), potion: $(".potion", hud), shards: $(".shards em", hud), autos: $(".autos", hud), boss: $(".bossbar", hud), tools: $(".tools", hud), goal: $(".goal", hud), evo: $(".evo", hud), hands: $(".hands", hud), toasts: $(".toasts", hud), area: $(".area", hud), btitle: $(".btitle", hud), prompt: $(".prompt", hud), tuto: $(".tuto", hud) });
  // 손가락이나 마우스로도 누를 수 있게
  hud.addEventListener("pointerdown", (e) => {
    const b = e.target.closest("[data-tap]");
    if (!b) return;
    e.preventDefault();
    startAudio();
    input.tap[b.dataset.tap] = true;
    if (G.paused) return;
  });
  H.prompt.addEventListener("pointerdown", (e) => { e.preventDefault(); input.tap.act = true; });
}

function drawHud(dt) {
  if (!H.hud) return;
  const h = G.hero, run = G.run, on = !!run && !h.soul && G.mode !== "title" && G.mode !== "lobby";
  if (H.hud.dataset.on !== String(on)) H.hud.dataset.on = on;
  if (H.hud.dataset.mode !== G.mode) { H.hud.dataset.mode = document.body.dataset.mode = G.mode; $("kbd", H.gear).textContent = keyName("pause"); }
  movePrompt();
  if (!on) return;
  hudT -= dt;
  if (hudFull) { hudFull = false; hudSoon = true; fullHud(); }
  if (hudSoon) {
    hudSoon = false;
    const k = clamp(h.hp / h.max, 0, 1), sh = clamp((h.shield + h.sand) / h.max, 0, 1);
    H.hp.style.width = k * 100 + "%";
    H.hpLate.style.width = k * 100 + "%";
    H.hpShield.style.width = sh * 100 + "%";
    H.hpText.textContent = Math.ceil(h.hp) + " / " + h.max;
    H.me.classList.toggle("low", k < .3 && !h.dead);
    $("em", H.potion).textContent = run.potions + "/" + run.potMax;
    H.potion.classList.toggle("none", run.potions <= 0);
    H.shards.textContent = Math.floor(run.shards);
  }
  if (hudT > 0) return;
  hudT = .05;
  drawMini();
  for (const s of $$("[data-id]", H.hud)) {
    const id = s.dataset.id, cd = h.cds[id] || 0, all = (h.cdMax && h.cdMax[id]) || (SKILLS[id].cd || 1), k = SKILLS[id].always ? 0 : clamp(cd / all, 0, 1), v = Math.round(k * 100);
    if (s.v !== v) { s.v = v; s.style.setProperty("--cd", v + "%"); if (s.classList.contains("hand")) { $("em", s).textContent = cd > .05 ? (cd < 1 ? cd.toFixed(1) : Math.ceil(cd)) : ""; if (v === 0) { s.classList.remove("ready"); void s.offsetWidth; s.classList.add("ready"); } } }
    if (s.classList.contains("auto")) { const p = h.popped === id && G.t - h.poppedT < .25; if (s.p !== p) { s.p = p; s.classList.toggle("pop", p); } }
  }
  const b = G.boss;
  if (!H.boss.hidden !== !!b) { H.boss.hidden = !b; H.goal.hidden = !!b; }
  if (b) { const k = Math.max(0, b.hp / b.max) * 100; $(".bn", H.boss).textContent = b.d.name; $("b", H.boss).style.width = k + "%"; $("u", H.boss).style.width = k + "%"; }
  const evo = evoOf(run.who), wide = run.evo && run.who === "dokkaebi";
  drawUlt(run, h);
  if (wide && H.evo.grow !== run.grow) { H.evo.grow = run.grow; $(".et", H.evo).textContent = CHARS[run.who].evo + " · 커진 힘 +" + run.grow + "%"; }
}
// 궁극기 칸: 진화하면 나타나고, 조건을 얼마나 채웠는지와 다시 쓸 때까지를 보여 준다
function drawUlt(run, h) {
  const b = $(".ult", H.hands), U = ULTS[run.who];
  if (!run.evo || !b) return;
  const on = ultOpen(), n = ultN(), all = ultMax(run.who), cd = h.cds.ult || 0, v = Math.round((on ? cd / U.cd : 1 - n / all) * 100), text = on ? (cd > .05 ? Math.ceil(cd) : "") : `${n}/${all}`, key = on + "|" + v + "|" + text;
  if (H.evo.ult === key) return;
  H.evo.ult = key;
  for (const e of [b, $("#touch .ult")]) if (e) { e.style.setProperty("--cd", v + "%"); $("em", e).textContent = text; e.classList.toggle("shut", !on); e.classList.toggle("full", on && cd <= .05); }
  const es = $(".es", H.evo);
  es.innerHTML = on ? "" : `<span class="ubar" title="${U.need}"><i style="width:${n / all * 100}%"></i><b>${U.unit} ${n}/${all}</b></span>`;
}

// 스킬이 바뀌었을 때 통째로 다시 그린다
function fullHud() {
  const run = G.run, h = G.hero, c = h.c;
  H.face.src = faceOf(h.id, run.evo);
  H.who.textContent = run.evo ? c.evo : c.name;
  H.me.classList.toggle("evolved", run.evo);
  const autos = myAutos(), hands = myHands();
  H.autos.innerHTML = Array.from({ length: AUTO_MAX }, (_, i) => { const s = autos[i]; return s ? `<div class="slot auto${SKILLS[s.id].who ? " own" : ""}" data-id="${s.id}" title="${SKILLS[s.id].name}: ${SKILLS[s.id].info}">${ic(s.id)}<b>${s.lv}</b></div>` : `<div class="slot empty"></div>`; }).join("");
  H.hands.innerHTML = [0, 1, 2].map((i) => { const s = hands[i]; return s ? `<button class="slot hand${SKILLS[s.id].who ? " own" : ""}" data-id="${s.id}" data-tap="s${i}" title="${SKILLS[s.id].name}: ${SKILLS[s.id].info}">${ic(s.id)}<em></em><kbd>${keyName("s" + i)}</kbd><small>${SKILLS[s.id].name}</small></button>` : `<div class="slot hand empty"><kbd>${keyName("s" + i)}</kbd></div>`; }).join("") + (run.evo ? `<button class="slot hand ult" data-tap="ult" title="${ULTS[run.who].name} ${ULTS[run.who].info}">${ic("ult")}<em></em><kbd>${keyName("ult")}</kbd><small>궁극기</small></button>` : "");
  H.evo.ult = null;
  const e = evoOf(run.who), n = e.need.filter((k) => lvOf(k)).length;
  H.evo.classList.toggle("done", run.evo);
  $(".et", H.evo).innerHTML = run.evo ? c.evo : `${c.evo} 진화 <b>${n}/3</b>`;
  H.evo.grow = -1;
  $(".es", H.evo).innerHTML = e.need.map((k) => `<span class="${lvOf(k) || run.evo ? "on" : ""}" title="${SKILLS[k].name}">${ic(k)}</span>`).join("");
  $("kbd", H.potion).textContent = keyName("potion");
  $$("button", H.tools).forEach((b) => { $("kbd", b).textContent = keyName(b.dataset.tap); });
  H.goal.innerHTML = goalText();
  if (window.fillTouch) fillTouch();
  if (window.fillPanel) fillPanel();
}

// ---- 작은 지도 ---- 지금 있는 자리와 둘레만 보여 준다
const MAP_COL = { gate: "#6b7ba6", hall: "#8a6fa8", prison: "#5f86a0", garden: "#5f9a6a", library: "#b07a58", tower: "#8c6cd0" };
const STONE = "#150f22";
// 성을 자른 그림: 방의 생김새를 한 칸에 한 점씩 찍어 둔다. 작은 지도와 큰 지도가 함께 쓴다
function roomPlan(r) {
  if (r.plan) return r.plan;
  const [pic, c] = canvasOf(r.w, r.h), v = parseInt(MAP_COL[r.area].slice(1), 16), rgb = [v >> 16, (v >> 8) & 255, v & 255], q = c.createImageData(r.w, r.h);
  for (let i = 0; i < r.t.length; i++) {
    const k = r.t[i], a = k === PLAT ? .5 : 0, dark = k === SOLID || k === CRACK;
    for (let j = 0; j < 3; j++) q.data[i * 4 + j] = k === SPIKE ? [190, 60, 70][j] : rgb[j] + (255 - rgb[j]) * a;
    q.data[i * 4 + 3] = dark ? 0 : 255;
  }
  c.putImageData(q, 0, 0);
  return (r.plan = pic);
}
// 지도에 나오는 방: 가 본 방과 그 이웃. 왕의 탑은 열리고 나서 보인다
const knownRooms = (run) => { const set = new Set(Object.keys(run.seen).filter((id) => ROOMS[id] && MAP_COL[ROOMS[id].area])); for (const id of [...set]) for (const d of ROOMS[id].doors) if (d.to !== "t1" || towerOpen()) set.add(d.to); if (run.who === "iron" && run.ores && !ultOpen()) for (const o of run.ores) set.add(o.room); return set; };
const mapSpot = (h) => [WX + h.x / (COLS * TILE), WY + (h.y - 20) / VIEW_H]; // 주인공이 지도의 어디쯤인지
const MINI = { w: 66, h: 40, cw: 14, ch: 10, k: 3 };
function drawMini() {
  const run = G.run, h = G.hero, show = saved.set.mini && G.mode === "play";
  if (H.mini.hidden === show) { H.mini.hidden = !show; H.hud.classList.toggle("has-mini", show); }
  if (!show || (H.mini.t = (H.mini.t || 0) + 1) % 4) return;
  const cv = H.miniC, { w, h: hh, cw, ch, k } = MINI;
  if (!cv.width || cv.width !== w * k) { cv.width = w * k; cv.height = hh * k; }
  const c = cv.getContext("2d"), [hx, hy] = mapSpot(h), known = knownRooms(run), dot = (x, y, s, col) => { c.fillStyle = col; c.fillRect(x * cw - s / 2, y * ch - s / 2, s, s); };
  c.setTransform(k, 0, 0, k, 0, 0);
  c.clearRect(0, 0, w, hh);
  c.translate(w / 2 - hx * cw, hh / 2 - hy * ch);
  for (const id of known) {
    const r = ROOMS[id], seen = run.seen[id], X = r.cx * cw, Y = r.cy * ch, W = r.cw * cw, HH = r.ch * ch;
    if (Math.abs(r.cx + r.cw / 2 - hx) > 3 + r.cw / 2 || Math.abs(r.cy + r.ch / 2 - hy) > 2.6 + r.ch / 2) continue;
    if (seen) { c.fillStyle = STONE; c.fillRect(X, Y, W, HH); c.globalAlpha = r === G.room ? 1 : .66; c.drawImage(roomPlan(r), X, Y, W, HH); c.globalAlpha = 1; } else { c.fillStyle = "rgba(190,170,220,.2)"; c.fillRect(X + .6, Y + .6, W - 1.2, HH - 1.2); }
    if (seen) for (const t of r.things) {
      const x = r.cx + (t.x + .5) / COLS, y = r.cy + ((t.y === undefined ? r.floor(t.x) : t.y) - 3) / ROWS;
      if (t.kind === "chest" && !run.open[t.id] && id !== "gate") dot(x, y, 2.4, "#ffd060");
      if (t.kind === "rest") dot(x, y, 2.4, "#5ce8dc");
      if (t.kind === "shop") dot(x, y, 2.4, "#ff9a4a");
    }
    if (r.den && !run.beat[r.den] && !seen) { c.globalAlpha = .6; dot(r.cx + r.cw / 2, r.cy + r.ch / 2, 3.4, "#ff9a5a"); c.globalAlpha = 1; } else if (r.boss && !run.beat[r.boss]) dot(r.cx + r.cw / 2, r.cy + r.ch / 2, 3.4, "#ff4a5a");
    if (run.ores && !ultOpen() && run.ores.some((o) => o.room === id)) dot(r.cx + r.cw / 2, r.cy + r.ch * .7, 2.8, "#c8d8ff");
    if (run.way === id) dot(r.cx + r.cw / 2, r.cy + r.ch / 2, 3, "#ffe070");
  }
  if (G.t % .7 < .5) { dot(hx, hy, 3.6, "#1a1026"); dot(hx, hy, 2.4, "#ffffff"); }
}

function goalText() {
  const run = G.run;
  if (G.mode === "tuto") return "";
  const left = ["warden", "vine", "wizard"].filter((b) => !run.beat[b]);
  if (run.beat.king) return "성의 저주가 풀렸어요";
  if (!left.length) return G.room.area === "tower" ? "<b>목표</b> 탑 어딘가에 숨은 왕 찾기" : "<b>목표</b> 큰 홀의 천장 문으로 왕의 탑에 올라가기";
  return `<b>목표</b> ${left.map((b) => ({ warden: "감옥", vine: "정원", wizard: "도서관" })[b]).join(" · ")}의 우두머리 <b>${3 - left.length}/3</b>`;
}

// 상자나 불 가까이에서 뜨는 말풍선
function movePrompt() {
  const t = G.near, show = !!t && !G.paused && !G.locked && !(G.scene > 0), p = H.prompt;
  if (p.hidden === show) p.hidden = !show;
  if (!show) return;
  const text = `<kbd>${keyName("act")}</kbd> ${t.label}`;
  if (p.text !== text) { p.text = text; p.innerHTML = text; }
  const u = G.view.css, high = { chest: 46, rest: 76, shop: 126, body: 78 }[t.kind] || 50;
  p.style.transform = `translate(${((t.px - G.cam.x) * u * stageFit()).toFixed(1)}px, ${((t.py - high - G.cam.y) * u).toFixed(1)}px) translate(-50%, -100%)`;
}
const stageFit = () => { const s = $("#stage"); return s.clientWidth / (G.view.w * G.view.css); };

// ---- 알림 ----
function toast(text, icon, long) {
  const e = el("div", "toast", (icon ? ic(icon) : "") + `<span>${text}</span>`);
  H.toasts.append(e);
  while (H.toasts.children.length > 3) H.toasts.firstChild.remove();
  setTimeout(() => e.classList.add("bye"), long ? 5200 : 2600);
  setTimeout(() => e.remove(), long ? 5700 : 3100);
}
function flash2(e, big, small, ms) {
  $("b", e).textContent = big;
  $("span", e).textContent = small || "";
  e.classList.remove("show");
  void e.offsetWidth;
  e.classList.add("show");
  clearTimeout(e.timer);
  e.timer = setTimeout(() => e.classList.remove("show"), ms);
}
const areaTitle = (big, small) => { H.area.classList.toggle("minor", !big); flash2(H.area, big || small, big ? small : "", big ? 2600 : 1500); };
const bossTitle = (big, small) => { H.area.classList.remove("show"); flash2(H.btitle, big, small, 2300); };
