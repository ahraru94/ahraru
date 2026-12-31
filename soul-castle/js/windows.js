// 창: 상자, 상인, 휴식, 시너지 표, 지도, 멈춤, 설정, 쓰러졌을 때
"use strict";

const wins = []; // 겹쳐 열 수 있다. 맨 뒤가 지금 창
// 지도 단추를 누르는 순간 창이 뜨면, 손을 뗄 때 그 자리에 생긴 닫기 단추가 눌리지 않게 한다
let downInWin = true;
window.addEventListener("pointerdown", (e) => { downInWin = $("#layer").contains(e.target); }, true);
$("#layer").addEventListener("click", (e) => { if (e.detail && !downInWin) { e.stopPropagation(); e.preventDefault(); } }, true);
function openWin(html, o = {}) {
  startAudio();
  const w = el("div", "win " + (o.cls || ""), `<div class="box">${o.title ? `<h2>${o.title}</h2>` : ""}${o.close === false ? "" : `<button class="x" title="닫기">✕</button>`}<div class="in">${html}</div></div>`);
  $("#layer").append(w);
  const q = { e: w, box: $(".box", w), in: $(".in", w), ...o };
  wins.push(q);
  G.paused = true;
  document.body.classList.add("paused");
  clearInput();
  if (o.close !== false) { $(".x", w).onclick = () => closeWin(q); w.addEventListener("pointerdown", (e) => { if (e.target === w && !o.keep) closeWin(q); }); }
  if (o.sound !== false) sfx(o.sound || "open");
  if (o.setup) o.setup(q);
  focusFirst(q);
  return q;
}
function closeWin(q, quiet) {
  const i = wins.indexOf(q);
  if (i < 0) return;
  wins.splice(i, 1);
  q.e.remove();
  if (!quiet) sfx("click");
  if (!wins.length) { G.paused = false; document.body.classList.remove("paused"); clearInput(); input.down.clear(); }
  else focusFirst(wins[wins.length - 1]);
  if (q.onClose) q.onClose();
}
const closeAll = () => { while (wins.length) { const q = wins.pop(); q.e.remove(); } G.paused = false; document.body.classList.remove("paused"); clearInput(); };
const topWin = () => wins[wins.length - 1];
const focusBox = () => topWin() || (G.mode === "title" ? { box: $("#title"), close: false } : null); // 처음 화면의 단추도 창처럼 글쇠로 고른다
const btns = (q) => $$("button:not([disabled]):not(.x), input, select", q.box).filter((b) => b.offsetParent);
function focusFirst(q) { const list = btns(q), b = $(".first", q.box) || list[0]; if (b) b.focus({ preventScroll: true }); }

// 방향키로 가장 가까운 단추로 옮긴다
function moveFocus(dx, dy) {
  const q = focusBox(), list = btns(q), now = document.activeElement;
  if (!list.length) return;
  if (!list.includes(now)) { list[0].focus(); return; }
  if (now.type === "range" && dx) { now.value = +now.value + dx * (+now.step || 1); now.dispatchEvent(new Event("input", { bubbles: true })); return; }
  const a = now.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bd = 1e9;
  for (const b of list) {
    if (b === now) continue;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay, go = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx);
    // 옆으로 갈 때는 같은 줄에 있는 것만
    if (go < 4 || (dx && (r.bottom < a.top + 4 || r.top > a.bottom - 4))) continue;
    const d = go + off * 2.2;
    if (d < bd) { bd = d; best = b; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: "nearest" }); sfx("click"); }
}

// 창이 열려 있을 때 누른 키
function onKeyFirst(e) {
  const q = focusBox();
  if (!q) return false;
  if (q.key) return q.key(e) !== false;
  const c = e.code, t = document.activeElement;
  if (c === "Escape" || (q.toggle && keysFor(q.toggle).includes(c)) || (c === "KeyP" && q.toggle === "pause")) { if (q.close !== false) closeWin(q); return true; }
  if (/^(Digit|Numpad)[1-9]$/.test(c)) { const b = $$("[data-num]", q.box)[+c.slice(-1) - 1]; if (b && !b.disabled) b.click(); return true; }
  if (c === "Tab") { moveFocusBy(e.shiftKey ? -1 : 1); return true; }
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[c];
  if (dir) { moveFocus(...dir); return true; }
  if ((c === "Enter" || c === "Space" || c === "KeyZ" || c === "KeyJ" || c === "KeyF" || c === "KeyE") && !e.repeat) { if (t && q.box.contains(t) && t.click) t.click(); else focusFirst(q); return true; }
  return true;
}
function moveFocusBy(d) { const list = btns(focusBox()), i = list.indexOf(document.activeElement); if (list.length) list[(i + d + list.length) % list.length].focus(); }
// 게임패드로 창 다루기
let padWas = {};
function padWindows() {
  const p = input.pad, hit = (k) => p[k] && !padWas[k];
  const q = focusBox();
  if (q) {
    if (hit("left")) moveFocus(-1, 0);
    if (hit("right")) moveFocus(1, 0);
    if (hit("up")) moveFocus(0, -1);
    if (hit("down")) moveFocus(0, 1);
    if (hit("jump") || hit("attack")) { const t = document.activeElement; if (t && t.click) t.click(); }
    if ((hit("dash") || hit("pause")) && q.close !== false) closeWin(q);
  }
  padWas = { ...p };
}

// 창을 바로 닫고 다른 일을 하는 단추들
function wire(q, table) { for (const b of $$("[data-do]", q.box)) b.onclick = () => { const f = table[b.dataset.do]; if (f) f(b); }; }

// ---- 스킬 카드 ----
function comboHints(id) {
  return combosFor(G.run.who).filter((c) => c.need.includes(id) && !(c.evo && G.run.evo)).map((c) => ({ c, n: c.need.filter((k) => lvOf(k) || k === id).length })).sort((a, b) => b.n - a.n || (b.c.evo ? 1 : 0) - (a.c.evo ? 1 : 0));
}
function skillCard(id, o = {}) {
  const s = SKILLS[id], lv = lvOf(id), hints = lv ? [] : comboHints(id).slice(0, 2);
  const nums = lv ? `<div class="up">세기 ${Math.round(skillPower(lv) * 100)}% → <b>${Math.round(skillPower(lv + 1) * 100)}%</b>${skillCount(s, lv + 1) > skillCount(s, lv) ? ` · 개수 <b>+${skillCount(s, lv + 1) - skillCount(s, lv)}</b>` : ""}</div>` : "";
  return `<button class="card ${s.who ? "own" : ""} ${s.boss ? "bossy" : ""}" data-num data-id="${id}">
    ${o.tag ? `<span class="tag">${o.tag}</span>` : ""}<span class="kind ${s.kind}">${kindName(s)}</span>
    ${ic(id, "big")}<strong>${s.name}</strong><em>${lv ? `Lv ${lv} → ${lv + 1}` : s.who ? CHARS[s.who].name + "만의 스킬" : s.boss ? "우두머리의 스킬" : "새 스킬"}</em>
    <p>${s.info}</p>${nums}
    ${hints.map((h) => `<div class="hint ${h.n === 3 ? "full" : ""} ${h.c.evo ? "gold" : ""}">${h.c.evo ? ic("evolve") : ic("book")}${h.c.name} <b>${h.n}/3</b></div>`).join("")}</button>`;
}

// 상자에서 나올 셋을 고른다
function choices(n, o = {}) {
  const run = G.run, full = { auto: myAutos().length >= AUTO_MAX, hand: myHands().length >= HAND_MAX }, out = [];
  const pool = Object.values(SKILLS).filter((s) => !s.boss && (!s.who || s.who === run.who) && lvOf(s.id) < MAX_LV && !(o.not || []).includes(s.id)).map((s) => {
    const lv = lvOf(s.id);
    let w = s.who ? 1.5 : 1.1, key = false; // key: 진화에 꼭 필요한 조각
    if (lv) w = .7 + run.picks * .03;
    else {
      for (const c of combosFor(run.who)) if (c.need.includes(s.id) && !(c.evo && run.evo)) {
        const have = c.need.filter((k) => lvOf(k)).length;
        // 진화의 마지막 조각은 처음에는 드물고, 모험을 할수록 잘 나온다
        if (c.evo) { key = true; w += have === 2 ? clamp((run.picks - 5) * .9, -1.2, 11) : clamp((run.picks - 4) * .5, .3, 6); } else w += [0, .9, 3.2][have];
      }
      if (full[s.kind] && !key) w *= .3;
      if (s.kind === "hand" && myHands().length < 2 && run.picks > 1) w *= 1.6;
      if (s.kind === "auto" && myAutos().length < 2) w *= 1.4;
    }
    return { id: s.id, w: o.own && !s.who ? w * .25 : w, lv };
  });
  while (out.length < n && pool.length) {
    const ups = out.filter((p) => p.lv).length;
    const ok = pool.filter((p) => !(p.lv && ups >= 2 && pool.some((q) => !q.lv)));
    let r = Math.random() * ok.reduce((s, p) => s + p.w, 0), k = ok[0];
    for (const p of ok) { r -= p.w; if (r <= 0) { k = p; break; } }
    out.push(k);
    pool.splice(pool.indexOf(k), 1);
  }
  return out.map((p) => p.id);
}
// 무엇을 고르면 좋을지
function bestOf(ids) {
  let best = null, bs = -1;
  for (const id of ids) {
    const s = SKILLS[id], h = comboHints(id)[0];
    let v = lvOf(id) ? 1.2 : s.boss ? 2.6 : 1 + (h ? [0, .2, 1, 3][h.n] * (h.c.evo ? 1.4 : 1) : 0) + (s.who ? .4 : 0);
    if (!lvOf(id) && (s.kind === "auto" ? myAutos().length >= AUTO_MAX : myHands().length >= HAND_MAX)) v *= .5;
    if (v > bs) { bs = v; best = id; }
  }
  return best;
}

function openChest(t) {
  t.open = true;
  sfx("chest");
  boom(t.big ? "soul" : "gold", t.px, t.py - 14, t.big ? 1.3 : 1);
  bits(t.px, t.py - 16, 26, { color: ["#ffe890", "#ffffff", t.big ? "#90f4e8" : "#ffc060"], v: 130, vy: -110, life: .9, glow: true });
  const run = G.run;
  if (t.id) run.open[t.id] = 1;
  dropLoot(t.px, t.py - 14, "shard", t.big ? 24 : 12);
  later(.35, () => pickWindow({ title: t.boss ? `${BOSSES[t.boss].name}의 힘` : t.big ? "큰 보물 상자" : "보물 상자", n: t.big ? 4 : 3, boss: t.boss, own: t.big, done: t.done }));
}
// o: title, n 몇 장, boss 보스 스킬, done 고른 다음 할 일
function pickWindow(o) {
  const run = G.run, bossId = o.boss && Object.keys(SKILLS).find((k) => SKILLS[k].boss === o.boss);
  let ids, cost = o.cost || 20;
  const roll = (not) => { ids = choices(o.n || 3, { own: o.own, not }); if (bossId && lvOf(bossId) < MAX_LV) ids = [bossId, ...ids.slice(0, (o.n || 3) - 1)]; };
  roll();
  if (!ids.length) { toast("더 배울 스킬이 없어요. 대신 영혼 조각 100개!", "shard"); dropLoot(G.hero.x, G.hero.y - 40, "shard", 100); return; }
  // 고르던 중에 게임을 꺼도 다시 켜면 이어서 고를 수 있게 적어 둔다
  run.owe = { title: o.title, n: o.n, boss: o.boss, own: o.own };
  saveRun();
  const q = openWin("", { cls: "chest", title: o.title, close: false, sound: "pick" });
  const paint = () => {
    const best = bestOf(ids);
    q.in.innerHTML = `<p class="sub">하나를 골라요. ${input.device === "touch" ? "카드를 누르면 돼요." : `<kbd>1</kbd>~<kbd>${ids.length}</kbd> 숫자 키로도 고를 수 있어요.`}</p><div class="cards n${ids.length}">${ids.map((id) => skillCard(id, { tag: id === best && saved.set.hints ? "추천" : "" })).join("")}</div>
      <div class="row"><button data-do="again" ${run.shards < cost ? "disabled" : ""}>${ic("shard")} ${cost}개로 다시 뽑기</button><button data-do="book">${ic("book")} 시너지 표</button><button data-do="leave">안 고르고 조각 30개 받기</button><span class="have">${ic("shard")} ${Math.floor(run.shards)}</span></div>`;
    for (const b of $$(".card", q.box)) b.onclick = () => learn(b.dataset.id, () => { delete run.owe; closeWin(q, true); if (o.done) o.done(); });
    wire(q, { again: () => { run.shards -= cost; cost += 15; const old = ids; roll(old.filter((k) => k !== bossId)); if (ids.length < 2) roll(); sfx("chest"); hudDirty(); paint(); focusFirst(q); }, book: () => openBook(), leave: () => { delete run.owe; dropLoot(G.hero.x, G.hero.y - 40, "shard", 30); closeWin(q); saveRun(); if (o.done) o.done(); } });
  };
  paint();
  focusFirst(q);
}

// 가지고 있을 값어치: 낮을수록 새 스킬에 자리를 내줘도 아깝지 않다
function keepWorth(k, by) {
  let v = k.lv * .8 + (SKILLS[k.id].who ? .4 : 0) + (SKILLS[k.id].boss ? .6 : 0);
  for (const c of combosFor(G.run.who)) if (c.need.includes(k.id) && !(c.evo && G.run.evo)) v += c.evo ? (c.need.includes(by) ? 9 : 4) : c.need.every((n) => lvOf(n)) ? 3.2 : c.need.includes(by) ? 1.4 : .2;
  return v;
}

// 스킬을 배운다. 칸이 가득하면 바꿀 것을 고른다
function learn(id, done) {
  const run = G.run, have = run.skills.find((s) => s.id === id), s = SKILLS[id], before = new Set(G.hero.combos);
  const finish = () => {
    run.picks++;
    recount();
    sfx("pick");
    bits(G.hero.x, G.hero.y - 18, 22, { color: ["#ffe890", "#ffffff"], v: 80, vy: -40, g: -40, life: .9, glow: true });
    if (done) done();
    if (!have) toast(s.kind === "hand" ? `${kbd("s" + myHands().findIndex((k) => k.id === id))}${roAfter(keyName("s" + myHands().findIndex((k) => k.id === id)))} <b>${s.name}</b> 스킬을 써 보세요` : `<b>${s.name}</b> 스킬은 저절로 나가요`, id);
    const fresh = [...G.hero.combos].filter((c) => !before.has(c));
    fresh.forEach((c, i) => later(.4 + i, () => comboDone(comboOf(c))));
    const e = evoOf(run.who);
    if (!run.evo && e.need.every((k) => lvOf(k))) later(.6 + fresh.length, evolve);
    saveRun();
  };
  if (have) { have.lv++; finish(); return; }
  const list = s.kind === "auto" ? myAutos() : myHands(), max = s.kind === "auto" ? AUTO_MAX : HAND_MAX;
  if (list.length < max) { run.skills.push({ id, lv: 1 }); finish(); return; }
  const gain = comboHints(id).filter((h) => h.n === 3)[0], order = saved.set.hints ? [...list].sort((a, b) => keepWorth(a, id) - keepWorth(b, id)) : list; // 내려놓아도 아깝지 않은 것부터
  const q = openWin(`<p class="sub"><b>${s.name}</b>${/[가-힣]$/.test(s.name) ? Josa(s.name, "을", "를").slice(s.name.length) : "을(를)"} 배우려면 ${kindName(s)} 스킬 하나를 내려놓아야 해요. 레벨은 반만 옮겨져요.${gain ? ` <b class="good">배우면 ${gain.c.evo ? gain.c.name + (/진화$/.test(gain.c.name) ? "가" : " 진화가") : gain.c.name + " 시너지가"} 완성돼요!</b>` : ""}</p><div class="list two">${order.map((k, i) => {
    const lose = combosFor(run.who).filter((c) => !c.evo && c.need.includes(k.id) && c.need.every((n) => lvOf(n))), key = !run.evo && evoOf(run.who).need.includes(k.id);
    return `<button data-num data-id="${k.id}">${ic(k.id, "mid")}<span><b>${SKILLS[k.id].name}</b> <em>Lv ${k.lv}</em>${saved.set.hints && !i ? `<i class="pickme">추천</i>` : ""}<small>${SKILLS[k.id].info}</small>${key ? `<small class="bad">진화에 필요한 스킬이에요</small>` : ""}${lose.length ? `<small class="bad">${lose.map((c) => c.name).join(", ")} 시너지가 사라져요</small>` : ""}</span></button>`;
  }).join("")}</div><div class="row"><button data-do="no">그만두기</button></div>`, { title: "무엇과 바꿀까요?", cls: "swap" });
  for (const b of $$("[data-id]", q.box)) b.onclick = () => { const i = run.skills.findIndex((k) => k.id === b.dataset.id), old = run.skills[i]; run.skills[i] = { id, lv: Math.max(1, Math.ceil(old.lv / 2)) }; delete G.hero.cds[old.id]; G.pets = G.pets.filter((p) => p.stay); closeWin(q, true); finish(); };
  wire(q, { no: () => closeWin(q) });
}
function comboDone(c) {
  sfx("combo");
  shake(3);
  saved.seenCombos[c.id] = 1;
  const h = G.hero;
  boom("gold", h.x, h.y - 18, 2);
  say(h.x, h.y - 50, "시너지 완성!", "#ffe070", { size: 11, life: 1.6 });
  toast(`<b>${c.name}</b> ${c.info}`, "book", true);
}

// ---- 시너지 표 ---- 아무 때나 볼 수 있다
function openBook() {
  if (wins.some((w) => w.book)) return;
  const run = G.run, own = combosFor(run.who).sort((a, b) => (b.evo ? 9 : b.need.filter((k) => lvOf(k)).length) - (a.evo ? 9 : a.need.filter((k) => lvOf(k)).length));
  if (G.onBook) G.onBook();
  const row = (c) => {
    const n = c.need.filter((k) => lvOf(k)).length, on = c.evo ? run.evo : n === 3;
    return `<button class="combo ${on ? "on" : ""} ${c.evo ? "gold" : ""}" data-c="${c.id}"><span class="need">${c.need.map((k) => `<span class="${lvOf(k) ? "on" : ""}">${ic(k)}<small>${SKILLS[k].name}</small></span>`).join("")}</span><span class="what"><b>${c.name}</b><em>${on ? "켜짐" : n + "/3"}</em>${c.who && !c.evo ? `<i>${CHARS[c.who].name} 전용</i>` : ""}<small>${c.info}</small></span></button>`;
  };
  openWin(`<p class="sub">스킬 셋을 모두 가지면 저절로 켜져요. 줄을 누르면 필요한 스킬을 자세히 볼 수 있어요.</p>
    <div class="mine"><h3>내 스킬 <small>자동 ${myAutos().length}/${AUTO_MAX} · 수동 ${myHands().length}/${HAND_MAX}${hitUp() > 1 ? ` · 기본 공격 +${Math.round((hitUp() - 1) * 100)}%` : ""}</small></h3><div class="icons">${run.skills.map((s) => `<span title="${SKILLS[s.id].info}" class="${SKILLS[s.id].kind}">${ic(s.id, "mid")}<small>${SKILLS[s.id].name}<b> Lv${s.lv}</b></small></span>`).join("")}</div></div>
    <div class="ultline">${ultLine(run.who)}</div><div class="combos">${own.map(row).join("")}</div>`, { title: "시너지 표", cls: "book", toggle: "combos", book: true, setup: (q) => {
    for (const b of $$(".combo", q.box)) b.onclick = () => { const c = comboOf(b.dataset.c); openWin(`<p class="sub">${c.info}</p><div class="list">${c.need.map((k) => `<div class="${lvOf(k) ? "got" : ""}">${ic(k, "mid")}<span><b>${SKILLS[k].name}</b> <em>${kindName(SKILLS[k])}${lvOf(k) ? " · 있어요" : " · 상자에서 나와요"}</em><small>${SKILLS[k].info}</small></span></div>`).join("")}</div><div class="row"><button class="first" data-do="ok">알겠어요</button></div>`, { title: c.name, setup: (w) => wire(w, { ok: () => closeWin(w) }) }); };
  } });
}

// 궁극기 설명 한 줄. 시너지 표와 몸 고르는 창에 쓴다
function ultLine(who) {
  const U = ULTS[who], mine = G.run && G.run.who === who && G.run.evo;
  return `${ic("ult", "mid")}<span><b>“${U.name}”</b> <em>${mine ? (ultOpen() ? "열렸어요 · " + keyName("ult") : `${U.unit} ${ultN()}/${ultMax(who)}`) : "궁극기"}</em><small>${U.info}</small><small class="cond">여는 법: 진화한 뒤 ${U.need}</small></span>`;
}

// ---- 상인 ----
function openShop() {
  const run = G.run;
  run.buy = run.buy || {};
  const q = openWin("", { title: "너구리 상인", cls: "shop" });
  const items = () => [
    { id: "box", icon: "key", name: "신기한 상자", info: "스킬 셋 가운데 하나를 골라요.", cost: 130 + 35 * (run.buy.box || 0) },
    { id: "pot", icon: "pouch", name: "물약 주머니", info: `물약을 하나 더 들고 다녀요. (지금 ${run.potMax}개)`, cost: 110 + 60 * (run.buy.pot || 0), stop: run.potMax >= 6 && "더 못 늘려요" },
    { id: "hp", icon: "heart", name: "튼튼한 심장", info: "최대 체력이 12 늘어요.", cost: 70 + 40 * (run.buy.hp || 0), stop: (run.buy.hp || 0) >= 8 && "다 샀어요" },
    { id: "atk", icon: "whet", name: "날 세우기", info: "모든 피해가 5% 세져요.", cost: 90 + 45 * (run.buy.atk || 0), stop: (run.buy.atk || 0) >= 8 && "다 샀어요" },
  ];
  const paint = () => {
    q.in.innerHTML = `<p class="sub">“어서 와! 영혼 조각이면 뭐든 바꿔 주지.” <span class="have">${ic("shard")} ${Math.floor(run.shards)}</span></p>
      <div class="list">${items().map((i) => `<button data-buy="${i.id}" ${i.stop || run.shards < i.cost ? "disabled" : ""}>${ic(i.icon, "mid")}<span><b>${i.name}</b><small>${i.info}</small></span><em class="cost">${i.stop || ic("shard") + " " + i.cost}</em></button>`).join("")}</div>
      <h3>스킬 갈고닦기</h3><div class="list two">${run.skills.map((s) => { const c = 55 * s.lv; return `<button data-up="${s.id}" ${s.lv >= MAX_LV || run.shards < c ? "disabled" : ""}>${ic(s.id, "mid")}<span><b>${SKILLS[s.id].name}</b><small>Lv ${s.lv}${s.lv < MAX_LV ? " → " + (s.lv + 1) : ""}</small></span><em class="cost">${s.lv >= MAX_LV ? "최고" : ic("shard") + " " + c}</em></button>`; }).join("")}</div>`;
    const pay = (c) => { run.shards -= c; sfx("coin"); hudDirty(true); };
    for (const b of $$("[data-buy]", q.box)) b.onclick = () => { const i = items().find((k) => k.id === b.dataset.buy); if (run.shards < i.cost) return; pay(i.cost); run.buy[i.id] = (run.buy[i.id] || 0) + 1; if (i.id === "pot") { run.potMax++; run.potions++; } if (i.id === "hp") run.hpUp += 12; if (i.id === "atk") run.atkUp = (run.atkUp || 0) + .05; recount(); saveRun(); if (i.id === "box") { closeWin(q, true); pickWindow({ title: "신기한 상자" }); } else { paint(); refocus(q, `[data-buy="${i.id}"]`); } };
    for (const b of $$("[data-up]", q.box)) b.onclick = () => { const s = run.skills.find((k) => k.id === b.dataset.up); pay(55 * s.lv); s.lv++; sfx("pick"); recount(); saveRun(); paint(); refocus(q, `[data-up="${s.id}"]`); };
  };
  paint();
  focusFirst(q);
}
const refocus = (q, sel) => { const b = $(sel + ":not([disabled])", q.box); if (b) b.focus(); else focusFirst(q); };

// ---- 휴식 ----
function restHere(t) {
  const run = G.run, h = G.hero;
  h.hp = h.max;
  run.potions = run.potMax;
  h.revived = false;
  renewRooms();
  if (G.mode === "play") { run.rest = G.room.id; run.lit = { ...run.lit, [G.room.id]: 1 }; }
  sfx("rest");
  boom("soul", t.px, t.py - 30, 1.6);
  bits(h.x, h.y - 16, 30, { color: ["#90f4e8", "#ffffff"], v: 40, vy: -40, g: -40, life: 1.3, rx: 16, ry: 18, glow: true });
  hudDirty(true);
  saveRun();
}
function openRest(t) {
  restHere(t);
  if (G.mode === "tuto") { if (G.onRest) G.onRest(); toast("체력과 물약이 가득 찼어요", "fire"); return; }
  const lit = Object.keys(G.run.lit).filter((id) => id !== G.room.id);
  openWin(`<p class="sub">체력과 물약이 가득 찼어요. 쓰러지면 여기서 다시 시작해요.<br>쉬는 동안 성의 몬스터들도 다시 깨어났어요.</p>
    <div class="menu"><button class="first" data-do="go">다시 떠나기</button><button data-do="fly" ${lit.length ? "" : "disabled"}>${ic("map")} 다른 휴식 방으로 옮겨 가기${lit.length ? "" : " (아직 없어요)"}</button><button data-do="book">${ic("book")} 시너지 표 보기</button><button data-do="lobby">${ic("hand")} 몸에서 나와 영혼의 뜰로</button></div>`, { title: G.room.name, setup: (q) => wire(q, { go: () => closeWin(q), fly: () => { closeWin(q, true); openMap(true); }, book: openBook, lobby: () => { closeAll(); toLobby(); } }) });
}

// ---- 지도 ----
function openMap(fly) {
  const run = G.run, q = openWin(`<div class="mapbox"><canvas></canvas><div class="pins"></div></div><p class="legend"><span class="k me"></span>나 <span class="k rest"></span>휴식 방 <span class="k chest"></span>안 연 상자 <span class="k fight"></span>싸움방 <span class="k boss"></span>우두머리 <span class="k boss maybe"></span>있을지도 <span class="k shop"></span>상인 ${run.ores && !ultOpen() ? `<span class="k ore"></span>철덩어리 ` : ""}<span class="found"></span></p>${fly ? '<p class="sub">옮겨 갈 휴식 방을 골라요.</p>' : `<div class="guide"><p class="sub">방을 누르면 그곳까지 화살표로 알려 줘요. 길잡이를 켜면 안 가 본 방을 차례로 알려 줘요.</p><button data-do="guide" class="${run.guide ? "on" : ""}">길잡이 ${run.guide ? "켜짐" : "꺼짐"}</button></div>`}`, { title: fly ? "어디로 갈까요?" : "지도", cls: "map", toggle: "map" });
  const known = knownRooms(run), list = Object.values(ROOMS).filter((r) => known.has(r.id)), wide = (a, b, n) => { const m = Math.max(0, n - (b - a)) / 2; return [a - m, b + m]; }; // 성이 아주 커서, 알고 있는 만큼만 크게 보여 준다
  const [x0, x1] = wide(  Math.min(...list.map((r) => r.cx)), Math.max(...list.map((r) => r.cx + r.cw)), 12), [y0, y1] = wide(Math.min(...list.map((r) => r.cy)) - .6, Math.max(...list.map((r) => r.cy + r.ch)) + .6, 7); // 위아래로 이름 적을 자리
  const CW = 40, CH = 26, cv = $("canvas", q.box), c = cv.getContext("2d"), dpr = 2;
  cv.width = (x1 - x0) * CW * dpr;
  cv.height = (y1 - y0) * CH * dpr;
  $(".mapbox", q.box).style.maxWidth = `calc((100dvh - 11.5em) * ${(cv.width / cv.height).toFixed(3)})`; // 낮은 화면에서도 아래 단추까지 한눈에 들어오게
  c.scale(dpr, dpr);
  c.translate(-x0 * CW, -y0 * CH);
  for (const r of list) {
    if (!known.has(r.id)) continue;
    const seen = run.seen[r.id], here = r === G.room, X = r.cx * CW, Y = r.cy * CH, W = r.cw * CW, HH = r.ch * CH;
    if (seen) {
      c.fillStyle = STONE;
      c.fillRect(X, Y, W, HH);
      c.globalAlpha = here ? 1 : .78;
      c.drawImage(roomPlan(r), X, Y, W, HH);
      c.globalAlpha = 1;
      if (here) { c.strokeStyle = "rgba(255,243,192,.8)"; c.lineWidth = 1.5; c.strokeRect(X + 1, Y + 1, W - 2, HH - 2); }
      continue;
    }
    // 아직 안 가 본 곳은 점선으로
    c.fillStyle = "rgba(255,255,255,.05)";
    c.fillRect(X + 2, Y + 2, W - 4, HH - 4);
    c.strokeStyle = "rgba(200,180,230,.35)";
    c.lineWidth = 1;
    c.setLineDash([3, 3]);
    c.strokeRect(X + 2.5, Y + 2.5, W - 5, HH - 5);
    c.setLineDash([]);
    c.fillStyle = "rgba(230,215,255,.5)"; c.font = "700 11px sans-serif"; c.textAlign = "center"; c.fillText("?", X + W / 2, Y + HH / 2 + 4);
  }
  // 구역 이름은 그 구역에서 가 본 방 가운데 가장 위 왼쪽 방 위에
  for (const a in MAP_COL) {
    const top = list.filter((r) => r.area === a && run.seen[r.id]).sort((p, k) => p.cy - k.cy || p.cx - k.cx)[0];
    if (!top || a === "hall") continue;
    c.font = "800 12px sans-serif"; c.textAlign = "left"; c.lineWidth = 3; c.strokeStyle = "#140e24"; c.fillStyle = "#ffe9c0";
    // 감옥은 홀 바로 밑이라 가장 아래 방 밑에 적는다
    const low = a === "prison" && list.filter((r) => r.area === a && known.has(r.id)).sort((p, k) => (k.cy + k.ch) - (p.cy + p.ch) || p.cx - k.cx)[0], X = (low || top).cx * CW + 3, Y = low ? (low.cy + low.ch) * CH + 13 : top.cy * CH - 4;
    c.strokeText(AREAS[a].name, X, Y); c.fillText(AREAS[a].name, X, Y);
  }
  wire(q, { guide: (b) => { run.guide = !run.guide; run.way = null; b.classList.toggle("on", run.guide); b.textContent = "길잡이 " + (run.guide ? "켜짐" : "꺼짐"); $$(".rm.way", q.box).forEach((k) => k.classList.remove("way")); sfx("click"); saveRun(); } });
  const pins = $(".pins", q.box), pct = (x, y) => `left:${((x - x0) / (x1 - x0) * 100).toFixed(2)}%;top:${((y - y0) / (y1 - y0) * 100).toFixed(2)}%`;
  // 방마다 누를 수 있는 단추를 깔아 둔다: 누르면 길 안내
  if (!fly) for (const r of list) {
    if (!known.has(r.id)) continue;
    const here = r.id === G.room.id, b = el("button", "rm" + (here ? " first" : "") + (run.way === r.id ? " way" : ""));
    b.style.cssText = pct(r.cx, r.cy) + `;width:${r.cw / (x1 - x0) * 100}%;height:${r.ch / (y1 - y0) * 100}%`;
    b.title = here ? r.name + " (지금 있는 방)" : (run.seen[r.id] ? r.name : "아직 안 가 본 방") + " — 누르면 길 안내";
    b.onclick = () => {
      if (here) return;
      run.way = run.way === r.id ? null : r.id;
      closeWin(q);
      toast(run.way ? `${run.seen[r.id] ? `<b>${r.name}</b>까지` : "그 방까지"} 화살표를 따라가세요` : "길 안내를 껐어요", "map");
      saveRun();
    };
    pins.append(b);
  }
  const tileAt = (r, tx, ty) => [r.cx + tx / COLS, r.cy + ty / ROWS];
  for (const r of list) {
    if (!known.has(r.id)) continue;
    const seen = run.seen[r.id];
    if (seen) for (const t of r.things) {
      const [mx, my] = tileAt(r, t.x + .5, (t.y === undefined ? r.floor(t.x) : t.y) - 2);
      if (t.kind === "chest" && !run.open[t.id] && r.id !== "gate") pins.append(pin("chest", mx, my, r.name + ": 안 연 상자"));
      if (t.kind === "rest") pins.append(pin("rest", mx, my, r.name, r.id));
      if (t.kind === "shop") pins.append(pin("shop", mx, my, "너구리 상인"));
    }
    if (seen && r.waves && run.clear[r.id] && !run.open[r.id + ":arena"]) pins.append(pin("chest", ...tileAt(r, r.w / 2, 12), r.name + ": 안 연 상자"));
    if (seen && r.waves && !run.clear[r.id]) pins.append(pin("fight", ...tileAt(r, r.w / 2, 10), r.name + ": 싸움방"));
    if (run.ores && !ultOpen()) for (const o of run.ores) if (o.room === r.id) pins.append(pin("ore", ...tileAt(r, o.x + .5, o.y - 2), "철덩어리"));
    if (r.den && !seen && !run.beat[r.den]) pins.append(pin("boss maybe", ...tileAt(r, r.w / 2, 10), "우두머리가 있을지도 모르는 방"));
    else if (r.boss) pins.append(pin(run.beat[r.boss] ? (r.id === G.room.id || run.lit && run.lit[r.id] ? "rest" : "won") : "boss", ...tileAt(r, r.w / 2, 10), run.beat[r.boss] ? r.name : "우두머리의 방", r.id));
  }
  pins.append(pin("me", ...mapSpot(G.hero), "지금 있는 곳"));
  function pin(kind, x, y, title, id) {
    const can = fly && id && run.lit && run.lit[id] && id !== G.room.id, b = el(can ? "button" : "span", "pin " + kind + (can ? " can" : ""), can ? `<small>${ROOMS[id].name}</small>` : "");
    b.style.cssText = pct(x, y);
    b.title = title;
    if (can) b.onclick = () => { closeAll(); travel(id); };
    return b;
  }
  $(".found", q.box).textContent = `가 본 곳 ${CASTLE.filter((r) => run.seen[r.id]).length}/${CASTLE.length} · 연 상자 ${chestsOpen(run)}/${CHEST_TOTAL}`;
  focusFirst(q);
}
// 휴식 방의 불 앞으로 옮겨 간다. 여행을 이어 할 때, 쓰러졌을 때, 휴식 방 사이를 오갈 때만 쓴다
function travel(id) {
  const r = ROOMS[id], t = r.things.find((q) => q.kind === "rest");
  let x = 60, y = r.floor(4) * TILE;
  if (t) { x = (t.x + 1.6) * TILE + 8; y = r.floor(t.x + 2) * TILE; }
  else if (r.boss) { const b = r.things.find((q) => q.kind === "boss"), tx = clamp(b.x, 12, r.w - 12) + (b.x > r.w / 2 ? -11 : 11); x = tx * TILE; y = r.floor(tx) * TILE; }
  G.fade = 1.4;
  G.hero.vx = G.hero.vy = 0;
  G.hero.move = null;
  G.hero.inv = Math.max(G.hero.inv, .6);
  sfx("soul");
  enterRoom(id, x, y);
}

// ---- 멈춤과 설정 ----
function togglePause() {
  if (wins.length) return;
  const lobby = G.mode === "lobby", tuto = G.mode === "tuto", run = G.run, min = run ? Math.floor(run.time / 60) : 0;
  openWin(`${run ? `<p class="sub">${run.evo ? CHARS[run.who].evo : CHARS[run.who].name} · ${DIFFS[run.diff].name} · ${min}분 ${Math.floor(run.time % 60)}초 · 쓰러뜨린 적 ${run.kills}</p>` : ""}
    <div class="menu"><button class="first" data-do="go">계속하기</button>${run && !tuto ? `<button data-do="map">${ic("map")} 지도</button>` : ""}${run ? `<button data-do="bag">${ic("bag")} 가방</button><button data-do="book">${ic("book")} 시너지 표</button>` : ""}<button data-do="help">${ic("hand")} 조작법과 도움말</button><button data-do="set">설정</button>${run && !tuto ? `<button data-do="back">${ic("fire")} 마지막 휴식 방으로 돌아가기</button>` : ""}${tuto ? '<button data-do="skip">튜토리얼 건너뛰기</button>' : ""}${lobby ? '<button data-do="title">처음 화면으로</button>' : '<button data-do="lobby">다른 캐릭터 고르러 가기</button>'}</div>${run ? '<p class="sub dim">여기까지 한 것은 저절로 저장돼요.</p>' : ""}`, { title: "잠깐 멈춤", toggle: "pause", setup: (q) => wire(q, {
    go: () => closeWin(q), map: () => { closeWin(q, true); openMap(); }, bag: openBag, book: openBook, help: openHelp, set: openSettings, skip: () => { closeAll(); endTuto(true); },
    back: () => { closeAll(); G.run.dead = {}; G.broken = {}; travel(G.run.rest); }, lobby: () => { closeAll(); toLobby(); }, title: () => { closeAll(); toTitle(); } }) });
}

function openHelp() {
  const k = (...a) => a.map((x) => kbd(x)).join(" ");
  const rows = input.device === "touch" ? [["왼쪽 동그라미를 밀기", "움직이기 (아래로 밀고 점프하면 발판 아래로)"], ["오른쪽 단추들", "공격, 점프, 대쉬, 스킬 셋, 물약"], ["별 단추", "궁극기 (진화하고 조건을 채우면 열려요)"], ["손 단추", "상자 열기, 쉬기, 말 걸기"], ["위쪽 가방 단추", "가진 것 모두 보기"]] : [[moveKeys(), "움직이기 (둘 다 언제나 돼요)"], [orKeys("jump"), "점프 (공중에서 한 번 더)"], [orKeys("down"), "발판 아래로 내려가기"], [k("dash"), "대쉬 — 하는 동안은 맞지 않아요"], [orKeys("attack"), "공격 (누르고 있으면 이어서)"], [k("s0", "s1", "s2"), "수동 스킬 셋"], [k("act"), "상자 열기, 쉬기, 말 걸기"], [k("potion"), "물약 마시기"], [k("bag"), "가방 — 가진 것 모두 보기"], [k("combos"), "시너지 표"], [k("map"), "지도"]];
  openWin(`<table class="keys">${rows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</table>${input.device === "keys" ? `<p class="sub">마우스 왼쪽 단추로 공격, 오른쪽 단추로 대쉬할 수도 있어요. 스킬은 <kbd>U</kbd><kbd>I</kbd><kbd>O</kbd>, 대쉬는 <kbd>L</kbd>이나 <kbd>C</kbd>로도 돼요.</p>` : ""}
    <ul class="tips"><li>진화한 다음 캐릭터마다 다른 조건을 채우면 <b>궁극기</b>가 열려요${input.device === "touch" ? "" : ` (${kbd("ult")})`}. 여는 법은 시너지 표에 있어요.</li>${G.run && G.run.who === "chain" ? `<li>사슬지기는 ${input.device === "touch" ? "화면의 빈 곳을 누르면 그쪽으로 사슬을 던져요. 쇠고리와 기둥에는 날아가고, 발판에는 올라서요" : "마우스로 누른 쪽으로 공격해요. 갈고리 스킬도 커서 쪽으로 나가고, 멀리 있는 적이나 상자, 그리고 기둥, 쇠고리, 발판을 누르면 바로 갈고리를 던져요"}.</li>` : ""}<li>적 머리 위에 <b class="red">!</b>가 뜨면 곧 공격해요. 대쉬로 지나가면 맞지 않아요.</li><li>자동 스킬은 저절로, 수동 스킬은 눌러야 나가요. 정해진 셋을 모으면 시너지가 켜져요.</li><li>자기만의 스킬 셋을 모으면 진화해요. 한 번 진화하면 스킬을 바꿔도 그대로예요.</li><li>금이 간 벽은 때리면 부서져요. 뒤에 큰 상자가 있어요.</li><li>성은 하나로 이어져 있어요. 감옥, 정원, 도서관은 어디부터 가도 돼요. 우두머리 셋의 열쇠를 모으면 큰 홀 천장의 문이 열려요.</li></ul><div class="row">${G.run ? "" : '<button data-do="tuto">튜토리얼 다시 보기</button>'}<button class="first" data-do="ok">알겠어요</button></div>`, { title: "조작법과 도움말", setup: (q) => wire(q, { ok: () => closeWin(q), tuto: () => { saved.tuto = false; writeSave(); closeWin(q); toast("다음에 새로 시작하면 튜토리얼부터 나와요", "hand", true); } }) });
}

function openSettings() {
  const s = saved.set;
  const q = openWin("", { title: "설정", cls: "set", onClose: () => { writeSave(); hudDirty(true); } });
  const sw = (id, name, info) => `<label class="sw"><span><b>${name}</b><small>${info}</small></span><button data-sw="${id}" class="${s[id] ? "on" : ""}">${s[id] ? "켜짐" : "꺼짐"}</button></label>`;
  const paint = () => {
    q.in.innerHTML = `<div class="sws"><label class="sw"><span><b>배경 음악</b></span><input type="range" min="0" max="1" step=".1" value="${s.music}" data-r="music"></label><label class="sw"><span><b>효과음</b></span><input type="range" min="0" max="1" step=".1" value="${s.sound}" data-r="sound"></label>
      <label class="sw"><span><b>화면 흔들림</b><small>어지러우면 줄여요</small></span><input type="range" min="0" max="1" step=".5" value="${s.shake}" data-r="shake"></label>
      <label class="sw"><span><b>화면 밝기</b><small>어두워서 안 보이면 올려요</small></span><input type="range" min="0" max="1" step=".1" value="${s.bright}" data-r="bright"></label>
      <div class="sw wide"><span><b>난이도</b><small>${DIFFS[G.run ? G.run.diff : s.diff].info}. 하는 도중에도 바꿀 수 있어요</small></span><span class="seg">${Object.keys(DIFFS).map((d) => `<button data-diff="${d}" class="${(G.run ? G.run.diff : s.diff) === d ? "on" : ""}">${DIFFS[d].name}</button>`).join("")}</span></div>
      <div class="sw"><span><b>글자 크기</b></span><span class="seg">${[[1, "보통"], [1.15, "크게"], [1.3, "더 크게"]].map(([v, n]) => `<button data-txt="${v}" class="${s.txt === v ? "on" : ""}">${n}</button>`).join("")}</span></div>${sw("autoPot", "물약 저절로 마시기", "체력이 30% 아래면 알아서 마셔요")}
      ${sw("hold", "누르고 있으면 계속 공격", "연달아 누르지 않아도 돼요")}${sw("aim", "조준 돕기", "가까운 적 쪽으로 공격이 살짝 향해요")}${sw("numbers", "피해 숫자", "때릴 때 숫자가 떠요")}${sw("hints", "추천 표시", "상자에서 좋은 카드를 알려 줘요")}${sw("mini", "작은 지도", "오른쪽 위에 둘레의 방을 보여 줘요")}${sw("flash", "반짝이는 효과", "끄면 조각이 덜 튀고 느린 기기에서 빨라져요")}
      <div class="sw only-touch"><span><b>단추 크기</b></span><input type="range" min=".8" max="1.4" step=".1" value="${s.big}" data-r="big"></div></div>
      <div class="row"><button data-do="keys">키 바꾸기</button><button data-do="full">전체 화면</button><button data-do="wipe" class="bad">저장 지우기</button><button class="first" data-do="ok">다 됐어요</button></div>`;
    for (const r of $$("[data-r]", q.box)) r.oninput = () => { s[r.dataset.r] = +r.value; setVolume(); if (r.dataset.r === "sound") sfx("hit"); if (r.dataset.r === "big" && window.fillTouch) fillTouch(); };
    for (const b of $$("[data-sw]", q.box)) b.onclick = () => { const k = b.dataset.sw; s[k] = !s[k]; if (k === "flash") s.keepFlash = true; b.classList.toggle("on", s[k]); b.textContent = s[k] ? "켜짐" : "꺼짐"; sfx("click"); };
    for (const b of $$("[data-txt]", q.box)) b.onclick = () => { s.txt = +b.dataset.txt; fit(); sfx("click"); paint(); refocus(q, `[data-txt="${s.txt}"]`); };
    for (const b of $$("[data-diff]", q.box)) b.onclick = () => { s.diff = b.dataset.diff; if (G.run) G.run.diff = s.diff; sfx("click"); paint(); refocus(q, `[data-diff="${s.diff}"]`); };
    wire(q, { ok: () => closeWin(q), keys: openKeys, full: () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => toast("이 브라우저에서는 전체 화면을 쓸 수 없어요")); }, wipe: () => openWin(`<p class="sub">모든 캐릭터의 진행과 설정이 사라져요. 되돌릴 수 없어요.</p><div class="row"><button class="first" data-do="no">그만두기</button><button class="bad" data-do="yes">모두 지우기</button></div>`, { title: "정말 지울까요?", setup: (w) => wire(w, { no: () => closeWin(w), yes: () => { wiping = true; localStorage.removeItem(SAVE_KEY); location.reload(); } }) }) });
  };
  paint();
  focusFirst(q);
}
let wiping = false;

function openKeys() {
  let wait = null;
  const q = openWin("", { title: "키 바꾸기", cls: "set" });
  const paint = () => {
    q.in.innerHTML = `<p class="sub">바꿀 칸을 누른 다음 새 키를 눌러요. 적힌 키는 모두 함께 쓸 수 있어요.</p><div class="keygrid">${ACTS.map((a) => `<button data-a="${a}" class="${wait === a ? "on" : ""}"><span>${ACT_NAME[a]}</span>${wait === a ? "<kbd>누르세요</kbd>" : `<i>${[...new Set(keysFor(a).map(codeName))].slice(0, 3).map((n) => `<kbd>${n}</kbd>`).join("")}</i>`}</button>`).join("")}</div><div class="row"><button data-do="reset">처음대로</button><button data-do="ok" class="first">다 됐어요</button></div>`;
    for (const b of $$("[data-a]", q.box)) b.onclick = () => { wait = b.dataset.a; paint(); };
    wire(q, { reset: () => { saved.set.keys = {}; keyMemo = null; wait = null; paint(); }, ok: () => closeWin(q) });
  };
  q.key = (e) => {
    if (!wait) { const k = q.key; q.key = null; onKeyFirst(e); q.key = k; return true; }
    if (e.code !== "Escape") {
      const own = saved.set.keys = { ...saved.set.keys }, old = keysFor(wait)[0], pair = { up: "jump", jump: "up" }[wait];
      own[wait] = e.code;
      for (const a of ACTS) if (a !== wait && a !== pair && own[a] === e.code) delete own[a];
      keyMemo = null;
      // 그 키 하나로만 하던 일이 있었다면 내가 쓰던 키를 넘겨준다
      const left = ACTS.find((a) => !keysFor(a).length);
      if (left) { own[left] = old; keyMemo = null; }
    }
    const a = wait;
    wait = null;
    sfx("pick");
    paint();
    refocus(q, `[data-a="${a}"]`);
    return true;
  };
  paint();
  focusFirst(q);
}

// ---- 쓰러졌을 때 ----
function openDeath() {
  const run = G.run, r = G.room, b = r.boss && !run.beat[r.boss] ? BOSSES[r.boss] : null, boss = G.foes.find((f) => f.boss);
  const tips = ["대쉬하는 동안은 어떤 공격도 맞지 않아요.", "느낌표가 뜨면 한 박자 쉬고 대쉬해 보세요.", "영혼 조각이 모이면 큰 홀의 너구리 상인에게 들러 보세요.", "막히면 다른 구역부터 가도 돼요. 상자를 더 찾으면 훨씬 세져요.", "설정에서 난이도를 언제든 바꿀 수 있어요."];
  openWin(`<p class="sub">스킬은 모두 그대로예요.${b && boss && boss.hp < boss.max * .95 ? ` 우두머리의 체력을 <b>${Math.round((1 - boss.hp / boss.max) * 100)}%</b> 깎았어요!` : ""}${b && cheer() ? `<br><b class="good">영혼들이 응원해요! 다음 싸움은 공격 +${Math.round(cheer() * 100)}%, 받는 피해 -${Math.round(cheer() * 100)}%</b>` : ""}</p><p class="tipbox">${ic("book")}${b ? b.tip : pick(tips)}</p>
    <div class="menu">${b ? `<button class="first" data-do="again">${ic("skull")} 바로 다시 도전하기</button>` : ""}<button class="${b ? "" : "first"}" data-do="rest">${ic("fire")} ${ROOMS[run.rest].name}에서 다시 시작</button>${run.diff !== "easy" && run.deaths % 3 === 0 ? '<button data-do="easy">난이도를 "편하게"로 낮추기</button>' : ""}${run.potions > 0 && !saved.set.autoPot ? `<button data-do="auto">물약이 ${run.potions}개 남아 있었어요 — 저절로 마시기 켜기</button>` : ""}</div>`, { title: "쓰러졌어요", cls: "death", close: false, sound: false, setup: (q) => {
    const back = (id) => { closeAll(); wakeUp(); run.dead = {}; if (id === "boss") { const d = r.doors[0]; G.fade = 1.4; const left = d.side === "L" || (d.side === "D" && d.cx === 0), x = d.side === "D" ? (d.cx * COLS + 24) * TILE : left ? 64 : r.px - 64; enterRoom(r.id, x, r.floor(Math.floor(x / TILE)) * TILE); } else travel(run.rest); saveRun(); };
    wire(q, { again: () => back("boss"), rest: () => back("rest"), easy: (e) => { run.diff = saved.set.diff = "easy"; e.disabled = true; e.textContent = "이제 편하게 할 수 있어요"; focusFirst(q); }, auto: (e) => { saved.set.autoPot = true; e.disabled = true; e.textContent = "이제 위험하면 저절로 마셔요"; focusFirst(q); } });
  } });
}
function wakeUp() {
  const h = G.hero;
  Object.assign(h, { dead: false, hp: h.max, hurtT: 0, inv: 1.5, move: null, atkS: null, pose: null, dashing: false, vx: 0, vy: 0, revived: false, shield: 0, sand: 0, asBat: false, ghosts: [], calm: 9, buff: {}, cds: {} });
  G.run.potions = G.run.potMax;
  G.askedDeath = false;
  G.slow = 0;
  G.boss = null;
  hudDirty(true);
}

// ---- 손에 닿는 것을 쓸 때 ----
function useThing(t) {
  if (t.kind === "chest") { if (!t.open) openChest(t); }
  else if (t.kind === "rest") openRest(t);
  else if (t.kind === "shop") openShop();
  else if (t.kind === "body") openBody(t.who);
}
