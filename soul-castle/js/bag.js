// 가방: 지금 가진 것을 모두 보여 준다. 스킬, 물약과 조각, 열쇠, 산 것, 몸에 깃든 힘
"use strict";

// 우두머리를 이기면 얻는 열쇠. 셋이 모이면 왕의 탑이 열린다
const TOWER_KEYS = {
  warden: { icon: "key-prison", name: "감옥 열쇠", area: "지하 감옥", rgb: "140,205,255" },
  vine: { icon: "key-garden", name: "정원 열쇠", area: "달빛 정원", rgb: "170,240,110" },
  wizard: { icon: "key-library", name: "도서관 열쇠", area: "금지된 도서관", rgb: "200,150,255" },
};
const keysGot = () => Object.keys(TOWER_KEYS).filter((b) => G.run && G.run.beat[b]).length;

// 가방에 든 것들. 칸 하나: { icon, name, tag, n 오른쪽 위 숫자, key 누르는 키, text, more, off 아직 없음, empty 빈 칸, act 할 수 있는 일 }
function bagGroups() {
  const run = G.run, h = G.hero, c = h.c, buy = run.buy || {}, autos = myAutos(), hands = myHands();
  const skill = (s, i) => {
    const k = SKILLS[s.id], n = skillCount(k, s.lv), sets = combosFor(run.who).filter((q) => q.need.includes(s.id)).map((q) => ({ q, got: q.need.filter((id) => lvOf(id)).length }));
    return {
      icon: s.id, name: k.name, own: !!k.who, n: "Lv" + s.lv, key: k.kind === "hand" ? "s" + i : null,
      tag: `${kindName(k)} 스킬 · Lv ${s.lv}${s.lv >= MAX_LV ? " (최고)" : ""}${k.who ? " · " + c.name + "만의 스킬" : k.boss ? " · 우두머리의 스킬" : ""}`, text: k.info,
      more: [k.d ? `세기 ${Math.round(skillPower(s.lv) * 100)}%` : "", n ? `개수 ${n}` : "", k.always ? "늘 켜져 있어요" : `${+(cdOf(s) / (k.kind === "auto" ? autoRate() : 1)).toFixed(1)}초마다`].filter(Boolean).map((t) => `<span>${t}</span>`).join("")
        + sets.map(({ q, got }) => { const on = q.evo ? run.evo : got === 3; return `<span class="set ${on ? "on" : ""}">${ic(q.evo ? "evolve" : "book")}${q.name} ${on ? "켜짐" : got + "/3"}</span>`; }).join(""),
      act: k.kind === "hand" && hands.length > 1 ? { name: "키 자리 바꾸기", fn: () => { const a = run.skills.indexOf(s), b = run.skills.indexOf(hands[(i + 1) % hands.length]); [run.skills[a], run.skills[b]] = [run.skills[b], run.skills[a]]; return "1." + (i + 1) % hands.length; } } : null,
    };
  };
  const room = (list, max, kind) => [...list.map(skill), ...Array.from({ length: Math.max(0, max - list.length) }, () => ({ empty: true, name: "빈 칸", tag: kind + " 스킬 자리", text: `상자에서 ${kind} 스킬을 얻으면 여기에 들어와요. ${kind} 스킬은 ${max}개까지 가질 수 있어요.` }))];
  const things = [
    { icon: "potion", name: "물약", n: run.potions + "/" + run.potMax, off: !run.potions, tag: `${run.potions}개 있어요 (${run.potMax}개까지)`, text: `마시면 체력이 ${lvOf("lifeleaf") ? 50 : 40}% 차요. 푸른 불에서 쉬면 다시 가득 차요.`, act: run.potions > 0 && h.hp < h.max && !h.dead ? { name: "마시기", fn: drinkPotion } : null },
    { icon: "shard", name: "영혼 조각", n: Math.floor(run.shards), off: run.shards < 1, tag: `${Math.floor(run.shards)}개 있어요`, text: "적과 항아리, 상자에서 나와요. 큰 홀의 너구리 상인에게서 물건을 사거나, 상자의 카드를 다시 뽑을 때 써요." },
    ...Object.entries(TOWER_KEYS).map(([b, k]) => (run.beat[b]
      ? { icon: k.icon, name: k.name, own: true, tag: Josa(BOSSES[b].name, "을", "를") + " 이기고 얻었어요", text: `큰 홀 위 왕의 탑을 여는 열쇠예요. 셋이 모이면 열려요. (지금 ${keysGot()}/3) 우두머리의 힘으로 기본 공격도 ${Math.round(HIT_UP * 100)}% 세졌어요.` }
      : { icon: k.icon, name: k.name, off: true, tag: "아직 없어요", text: `${k.area}의 우두머리를 이기면 얻어요. 열쇠 셋이 모이면 왕의 탑이 열려요.` })),
    run.beat.king && { icon: "crown", name: "왕의 왕관", own: true, tag: "저주받은 왕을 이기고 얻었어요", text: "성이 다시 평화로워졌어요." },
    buy.pot && { icon: "pouch", name: "물약 주머니", n: "×" + buy.pot, tag: "너구리 상인에게서 샀어요", text: `물약을 ${buy.pot}개 더 들고 다녀요.` },
    buy.hp && { icon: "heart", name: "튼튼한 심장", n: "×" + buy.hp, tag: "너구리 상인에게서 샀어요", text: `최대 체력이 ${run.hpUp} 늘었어요.` },
    buy.atk && { icon: "whet", name: "날 세우기", n: "×" + buy.atk, tag: "너구리 상인에게서 샀어요", text: `모든 피해가 ${Math.round((run.atkUp || 0) * 100)}% 세졌어요.` },
  ].filter(Boolean);
  const e = evoOf(run.who), got = e.need.filter((k) => lvOf(k)).length;
  const powers = [
    { icon: c.skills[0], name: c.trait[0], own: true, tag: c.name + "의 타고난 힘", text: c.trait[1] },
    run.evo ? { icon: "evolve", name: c.evo, own: true, tag: "진화했어요!", text: c.evoInfo + (run.who === "dokkaebi" ? ` (커진 힘 +${run.grow}%)` : "") }
      : { icon: "evolve", name: c.evo + " 진화", off: true, n: got + "/3", tag: `진화 조각 ${got}/3`, text: `${e.need.map((k) => (lvOf(k) ? `<b>${SKILLS[k].name}</b>` : SKILLS[k].name)).join(", ")} 셋을 모으면 진화해요. ${c.evoInfo}` },
    { icon: "ult", name: ULTS[run.who].name, own: ultOpen(), off: !ultOpen(), key: run.evo ? "ult" : null, n: ultOpen() ? "" : run.evo ? ultN() + "/" + ultMax(run.who) : "", tag: ultOpen() ? `궁극기 · ${ULTS[run.who].cd}초마다` : "궁극기 · 아직 잠겨 있어요", text: ULTS[run.who].info + (ultOpen() ? " 열린 뒤로 체력과 공격이 10%, 치명타가 4% 늘었어요." : ` 여는 법: 진화한 뒤 ${ULTS[run.who].need}.`) },
    ...combosFor(run.who).filter((q) => !q.evo && hasCombo(q.id)).map((q) => ({ icon: q.need[0], name: q.name, tag: "시너지 · 켜짐", text: q.info, more: q.need.map((k) => `<span class="set on">${ic(k)}${SKILLS[k].name}</span>`).join("") })),
  ];
  return [["자동 스킬", `${autos.length}/${AUTO_MAX}`, room(autos, AUTO_MAX, "자동")], ["수동 스킬", `${hands.length}/${HAND_MAX}`, room(hands, HAND_MAX, "수동")], ["물건과 열쇠", "", things], ["몸에 깃든 힘", "", powers]];
}

function openBag() {
  if (!G.run || wins.some((w) => w.bag)) return;
  if (G.onBag) G.onBag();
  const q = openWin("", { title: "가방", cls: "bag", toggle: "bag", bag: true });
  let now = "0.0";
  const paint = (focus) => {
    const run = G.run, h = G.hero, c = h.c, groups = bagGroups(), find = (id) => { const [a, b] = id.split("."); return groups[a][2][b]; }, all = CASTLE;
    if (!find(now)) now = "0.0";
    const stat = [["체력", Math.ceil(h.hp) + "/" + h.max], ["공격력", Math.round(h.atk * 10) / 10], hitUp() > 1 && ["기본 공격", `+${Math.round((hitUp() - 1) * 100)}%`], ["치명타", Math.round(h.critRate * 100) + "%"], ["빠르기", c.spd], ["대쉬", (c.dash.n + (h.id === "assassin" && run.evo ? 1 : 0)) + "번"]].filter(Boolean);
    const note = [`${Math.floor(run.time / 60)}분째 여행`, `쓰러뜨린 적 ${run.kills}`, `연 상자 ${chestsOpen(run)}/${CHEST_TOTAL}`, `가 본 곳 ${all.filter((r) => run.seen[r.id]).length}/${all.length}`, `찾은 휴식 방 ${RESTS.filter((id) => run.lit[id]).length}/${RESTS.length}`];
    q.in.innerHTML = `<div class="bagbox"><div class="bagme"><img src="${faceOf(run.who, run.evo)}" alt=""><div><b>${run.evo ? c.evo : c.name}</b><div class="stats">${stat.map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join("")}</div></div></div>
      <div class="bags">${groups.map(([name, count, list], i) => `<h3>${name} <small>${count}</small></h3><div class="cells">${list.map((t, j) => `<button data-t="${i}.${j}" class="cell${t.own ? " own" : ""}${t.empty ? " empty" : ""}${t.off ? " off" : ""}${i + "." + j === now ? " first" : ""}">${t.key ? `<kbd>${keyName(t.key)}</kbd>` : ""}${t.empty ? `<i class="ic none"></i>` : ic(t.icon)}${t.n !== undefined ? `<b>${t.n}</b>` : ""}<small>${t.name}</small></button>`).join("")}</div>`).join("")}</div><div class="tell"></div>
      <div class="bagfoot"><p class="sub dim">${note.map((n) => `<span>${n}</span>`).join(" · ")}</p><div class="row"><button data-do="book">${ic("book")} 시너지 표</button><button data-do="ok">닫기</button></div></div></div>`;
    const tell = (id) => {
      const t = find(id), box = $(".tell", q.box);
      now = id;
      $$(".cell", q.box).forEach((b) => b.classList.toggle("on", b.dataset.t === id));
      box.innerHTML = `<div class="th">${t.empty ? "" : ic(t.icon, "big")}<div><b>${t.name}</b><small>${t.tag}</small></div></div><p>${t.text}</p>${t.more ? `<div class="more">${t.more}</div>` : ""}${t.act ? `<button data-do="act">${t.act.name}</button>` : ""}`;
      if (t.act) $("[data-do=act]", box).onclick = () => { now = t.act.fn() || now; hudDirty(true); saveRun(); paint(true); };
    };
    for (const b of $$(".cell", q.box)) {
      b.onclick = b.onfocus = () => { if (now !== b.dataset.t || !$(".tell b", q.box)) tell(b.dataset.t); };
      b.onpointerenter = (e) => { if (e.pointerType === "mouse") tell(b.dataset.t); };
    }
    wire(q, { ok: () => closeWin(q), book: openBook });
    tell(now);
    if (focus) focusFirst(q);
  };
  paint(true);
}
// 이제까지 연 상자 수 (성문 앞 연습 상자와 우두머리의 상자는 빼고)
const chestsOpen = (run) => Object.keys(run.open).filter((k) => !k.startsWith("gate") && !k.endsWith(":boss")).length;
