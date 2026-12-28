// 화면의 버튼, 창, 글자
const $ = (id) => document.getElementById(id);
const ui = Object.fromEntries([
  "stage", "remaining", "coins", "cores", "castle-hp", "speed", "pause", "start", "field", "banner", "boss", "boss-name", "boss-hp",
  "panel", "panel-name", "panel-sub", "panel-life", "panel-hp", "panel-hp-text", "panel-hp-next", "panel-care", "panel-stats", "panel-traits", "panel-buttons", "panel-close",
  "roster", "info", "hint", "dialog", "dialog-title", "dialog-text", "dialog-body", "dialog-buttons", "book",
].map((id) => [id.replace(/-(\w)/g, (_, letter) => letter.toUpperCase()), $(id)]));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, action, { primary = false, disabled = false, wide = false } = {}) {
  const node = element("button", [primary && "primary", wide && "wide"].filter(Boolean).join(" "), text);
  node.type = "button";
  node.disabled = disabled;
  node.addEventListener("click", action);
  return node;
}

function setText(node, text) {
  if (node.textContent !== String(text)) node.textContent = text;
}

// ---------- 선택창 ----------

const cards = []; // { item, card, price 값을 적은 글자 }

function portraitOf(sprites, width, height) {
  const portrait = makeCanvas(width, height);
  portrait.setAttribute("aria-hidden", "true");
  const c = portrait.getContext("2d");
  for (const [sprite, x, y] of sprites) c.drawImage(sprite, x - sprite.anchor, y - sprite.foot);
  return portrait;
}

function cardPortrait(item) {
  if (item.boon) return portraitOf(toolArt(item, 1).idle.map((sprite) => [sprite, 28, 51]), 56, 52); // 건물은 키가 크다
  if (item.isTool) return portraitOf(toolArt(item, 1).idle.map((sprite) => [sprite, 24, 40]), 48, 44);
  return characterPortrait({ character: item, tier: 0 }, 48, 44);
}

function buildRoster() {
  for (const [label, items] of [["캐릭터", CHARACTERS], ["도구와 건물", TOOLS]]) {
    const group = element("div", "group");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", label);
    for (const item of items) {
      const card = button("", () => selectCard(state.selected === item ? null : item));
      card.className = `card${item.boon ? " building" : item.isTool ? " tool" : ""}`;
      card.title = item.about;
      const price = element("small", "", `${formatNumber(item.cost)}코인`);
      card.append(cardPortrait(item), element("span", "", item.name), price);
      group.append(card);
      cards.push({ item, card, price });
    }
    ui.roster.append(group);
  }
}

// ---------- 고른 카드의 설명 칸 ----------

let infoKey = "";

function infoStats(item, stats) {
  if (item.boon) {
    const boons = Object.entries(boonsFrom(thingOf(item))).map(([key, value]) => `${BOON_NAMES[key]}${boonNumber(value)}`);
    return [...boons, `체력 ${formatNumber(item.hp)}`];
  }
  return [
    `공격력 ${formatNumber(stats.damage)}`,
    `공격 간격 ${seconds(stats.interval)}${item.isTool ? ` (태우면 ${seconds(item.attackInterval)})` : ""}`,
    `범위 ${areaText(stats.area)}`,
    item.isTool ? `체력 ${formatNumber(item.hp)}` : null,
    ...(item.road ? [`체력 ${formatNumber(stats.hp)}`, `막는 적 ${stats.hold}명`, `살리는 값 ${priceText(revivePrice(thingOf(item)))}부터`] : []),
  ].filter(Boolean);
}

// 나중에 어떤 모습이 되는지
function infoFuture(item) {
  if (item.isTool) return "";
  if (item.lives) return `마지막 모습: ${item.lives.at(-1).name}`;
  return `${EVOLUTIONS[1].level}레벨 진화: ${TREES[item.id].map((branch) => branch.name).join(", ")}`;
}

// 카드를 고르면 어떤 캐릭터인지 보여준다. 코인이 모자라도 볼 수 있다
function updateInfo() {
  const item = state.selected;
  ui.info.hidden = !item;
  document.body.classList.toggle("choosing", Boolean(item));
  if (!item) {
    infoKey = "";
    return;
  }
  const stats = statsFor(thingOf(item));
  const lines = infoStats(item, stats);
  const key = JSON.stringify([item.id, lines]);
  if (key === infoKey) return;
  infoKey = key;

  const list = (className, texts) => {
    const node = element("ul", className);
    node.append(...texts.map((text) => element("li", "", text)));
    return node;
  };
  const pictures = element("div", "pictures");
  pictures.append(cardPortrait(item), ...(item.boon ? [] : [areaIcon(stats.area)]));
  const traits = item.boon ? [] : traitTexts(stats);
  const future = infoFuture(item);
  const words = element("div", "words");
  words.append(
    element("h2", "", item.name),
    element("p", "about", item.about),
    list("stats", lines),
    ...(traits.length > 0 ? [list("traits", traits)] : []),
    element("p", "tip", item.tip ?? `맵 어디에 세워도 돼요. ${withParticle(guestNames(item), "을", "를")} 넣으면 힘이 ${RIDER_BOON}배`),
    ...(future ? [element("p", "future", future)] : []),
  );
  ui.info.replaceChildren(pictures, words);
  ui.info.scrollIntoView({ block: "nearest" });
}

// 공격 범위의 모양을 작게 그린 그림. 밝은 점이 캐릭터가 선 곳이고, 앞쪽만 때리면 오른쪽을 보고 있다
function areaIcon(area) {
  const { form, reach, width, angle = 360 } = area;
  const [w, h] = [84, 56];
  const icon = makeCanvas(w, h);
  icon.className = "area";
  icon.setAttribute("aria-hidden", "true");
  const half = (Math.min(180, angle / 2) * Math.PI) / 180;
  const back = form === "line" ? 0.5 : form === "fan" ? Math.max(0.5, -Math.cos(half) * reach) : reach;
  const tall = form === "line" ? width / 2 : form === "fan" && angle < 180 ? Math.sin(half) * reach : reach;
  const dot = Math.min(11, (w - 4) / (back + reach), (h - 4) / (tall * 2)); // 한 칸의 크기
  const left = Math.round((w - (back + reach) * dot) / 2 + back * dot);
  const c = icon.getContext("2d");
  const inside = (x, y) => inArea(area, 0, (x + 0.5 - left) / dot, (y + 0.5 - h / 2) / dot);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      c.fillStyle = edge ? "#ff8a55" : "rgba(255, 120, 70, 0.35)";
      c.fillRect(x, y, 1, 1);
    }
  }
  c.fillStyle = "#fff3b0";
  c.fillRect(left - 2, h / 2 - 2, 5, 5);
  return icon;
}

// ---------- 누른 캐릭터나 도구의 창 ----------

let panelKey = "";
let buttonsKey = "";

function statLine(name, now, next) {
  return next !== undefined && next !== now ? `${name} ${now} → ${next}` : `${name} ${now}`;
}

const seconds = (value) => `${Math.round(value * 100) / 100}초`;
const tilesText = (value) => `${Math.round(value * 100) / 100}칸`;

// 길에 훨씬 더 많이 닿는 빈 칸이 있으면 알려준다
function moveHint(area, road) {
  const best = roadTable(area).find(({ x, y }) => !occupantAt(x, y));
  return best && best.road > road * 1.5 + 0.5 ? ` (옮기면 ${tilesText(best.road)})` : "";
}

const priceText = ({ coins, cores }) => `${formatNumber(coins)}코인${cores ? ` + 핵 ${cores}개` : ""}`;
const shortPrice = ({ coins, cores }) => `${formatNumber(coins)}코인${cores ? ` 핵${cores}` : ""}`; // 좁은 버튼에 적는 값

// 지금 가진 코인으로 몇 레벨을 올릴 수 있고 모두 얼마인지
function levelsAffordable(thing) {
  let { coins, cores } = state;
  let level = thing.level;
  while (level < MAX_LEVEL && !pendingEvolution({ ...thing, level })) {
    const price = levelPrice({ ...thing, level });
    if (price.coins > coins || price.cores > cores) break;
    coins -= price.coins;
    cores -= price.cores;
    level += 1;
  }
  return { count: level - thing.level, price: { coins: state.coins - coins, cores: state.cores - cores } };
}

// 지금 능력치와, 레벨이 오르면 달라지는 값
function fightLines(now, next, isTool) {
  return [
    statLine("전투력", formatNumber(powerOf(now, isTool)), next ? formatNumber(powerOf(next, isTool)) : undefined),
    `${statLine("공격력", formatNumber(now.damage), next ? formatNumber(next.damage) : undefined)} · ${seconds(now.interval)}마다`,
  ];
}

// 금 간 땅에 서 있으면 그 칸이 언제 길이 되는지
function crackLine({ x, y }) {
  const crack = crackAt(x, y);
  return crack ? `${crack.after}스테이지 뒤에 길이 될 땅` : null;
}

// 입구가 여럿이면, 환생자가 선 자리로 그중 몇 곳의 적이 지나가는지
function guardLine({ x, y }) {
  const { gates } = currentMap();
  const met = gates.filter((gate) => passes(gate, roadSpotAt(x, y))).length;
  if (gates.length === 1) return null;
  return `지나가는 적: ${met === gates.length ? "모든 입구" : `입구 ${gates.length}곳 중 ${met}곳`}`;
}

function roadLine(thing, { area }) {
  const road = roadIn(area, thing.x, thing.y, thing.dir);
  return `범위 ${area.reach}칸 · 닿는 길 ${tilesText(road)}${moveHint(area, road)}`;
}

// 힐러나 장인이 지금 자리에서 1초에 채워 주는 체력. seat는 타고 있는 도구
function careLine(unit, seat) {
  const helper = { unit, s: statsOf(unit) };
  const { heal, cure = 0, range } = helper.s;
  if (!heal) return null;
  const near = [...state.units, ...state.tools].filter((thing) => thing.hp > 0 && thing !== seat && (thing.def ? heal : cure) > 0 && reaches(helper, thing));
  if (near.length === 0) return seat ? null : `둘레 ${tilesText(range)} 안에 고칠 ${cure ? "도구나 환생자가" : "도구가"} 없어요`;
  const list = near.slice(0, 3).map((thing) => `${thing.def?.name ?? "환생자"} +${formatNumber(maxHpOf(thing) * (thing.def ? heal : cure))}`);
  return element("li", "care", `초당 채우는 체력: ${list.join(", ")}${near.length > 3 ? ` 외 ${near.length - 3}개` : ""}`);
}

const boonNumber = (value) => `${tenth(value * 100)}%`;
const boonText = (tool) => Object.entries(boonsFrom(tool)).map(([key, value]) => BOON_NAMES[key] + boonNumber(value)).join(", ");
// 건물에 들어갈 수 있는 캐릭터의 이름
const guestNames = ({ fits }) => CHARACTERS.filter((c) => fits.includes(c.id) && !c.road).map((c) => c.name).join("·");

function unitLines(unit, now, next) {
  if (unit.character.road) {
    return [
      ...fightLines(now, next),
      `한 번에 막는 적 ${now.hold}명`,
      guardLine(unit),
      unit.tier < unit.character.lives.length - 1 ? `다음 환생: ${nextLife(unit).name}` : "더 환생하지 않는 최종 형태",
    ];
  }
  return [
    ...fightLines(now, next),
    roadLine(unit, now) + (helpsOthers(now) && now.range !== now.area.reach ? ` · 돕는 범위 ${tilesText(now.range)}` : ""),
    careLine(unit),
    crackLine(unit),
  ];
}

// 쓰러진 환생자: 되살아나면 어떻게 달라지는지
function graveLines(unit) {
  const now = statsOf(unit);
  const next = statsOf({ ...unit, tier: Math.min(unit.tier + 1, unit.character.lives.length - 1) });
  return [
    `되살아나면 ${nextLife(unit).name}`,
    statLine("공격력", formatNumber(now.damage), formatNumber(next.damage)),
    statLine("체력", formatNumber(now.hp), formatNumber(next.hp)),
    statLine("한 번에 막는 적", `${now.hold}명`, `${next.hold}명`),
    unit.wait > 0 ? `${Math.ceil(unit.wait)}초 뒤에 살아날 수 있어요` : "지금 살릴 수 있어요",
  ];
}

function toolLines(tool, now, next) {
  return [
    ...fightLines(now, next, true),
    roadLine(tool, now),
    tool.rider ? careLine(tool.rider, tool) : null,
    crackLine(tool),
  ];
}

function buildingLines(tool, now, next) {
  const { def, rider } = tool;
  const boons = boonsFrom(tool);
  const better = next && boonsFrom({ ...tool, level: tool.level + 1 });
  const helped = everyone().filter((unit) => def.fits.includes(unit.character.id)).length;
  return [
    `${CHARACTERS.filter((c) => def.fits.includes(c.id)).map((c) => c.name).join("·")} ${helped}명${rider ? ` (힘 ${RIDER_BOON}배)` : "에게 주는 힘"}`,
    ...Object.entries(boons).map(([key, value]) => `${BOON_NAMES[key]}${boonNumber(value)}${better ? ` → ${boonNumber(better[key])}` : ""}`),
    rider ? null : `${withParticle(guestNames(def), "을", "를")} 넣으면 힘이 ${RIDER_BOON}배`,
    ...(rider ? [`${unitName(rider)} 전투력 ${formatNumber(powerOf(now))}`, roadLine(tool, now), careLine(rider, tool)] : []),
    crackLine(tool),
  ];
}

function levelButtons(thing) {
  const evolution = pendingEvolution(thing);
  if (evolution) return [button(`${evolution.tier}차 진화하기\n${priceText(evolution)}`, () => openEvolution(thing), { primary: true, wide: true })];
  if (thing.level >= MAX_LEVEL) return [button("최고 레벨", () => {}, { disabled: true })];
  const { count, price } = levelsAffordable(thing);
  const list = [button(`레벨 업\n${shortPrice(levelPrice(thing))}`, () => levelUp(thing), { primary: true, disabled: count === 0 })];
  if (count > 1) list.push(button(`+${count}레벨 업\n${shortPrice(price)}`, () => levelUp(thing, count)));
  return list;
}

function riderButtons(tool) {
  const { rider, def } = tool;
  if (!rider) {
    const label = def.boon ? `${guestNames(def)} 넣기` : "캐릭터 태우기";
    return [button(state.boarding ? `${def.boon ? "넣을" : "태울"} 캐릭터를\n누르세요` : label, () => startBoarding({ tool }), { disabled: !state.units.some((unit) => canRide(unit, tool)) })];
  }
  const { name } = rider.character;
  const step = pendingEvolution(rider);
  const list = [];
  if (step) list.push(button(`${name} ${step.tier}차 진화`, () => openEvolution(rider)));
  else if (rider.level < MAX_LEVEL) list.push(button(`${name} 레벨 업\n${shortPrice(levelPrice(rider))}`, () => levelUp(rider), { disabled: levelsAffordable(rider).count === 0 }));
  list.push(button(`${name} 내리기`, () => startMoving(rider, tool)));
  return list;
}

function boardButtons(unit) {
  const seats = state.tools.filter((tool) => canRide(unit, tool));
  if (seats.length === 0) return [];
  const buildings = seats.filter((tool) => tool.def.boon).length;
  const label = buildings === 0 ? "도구에 태우기" : buildings === seats.length ? "건물에 넣기" : "도구나 건물에\n태우기";
  return [button(state.boarding ? "반짝이는 곳을\n누르세요" : label, () => startBoarding({ unit }))];
}

function reviveButtons(unit) {
  const price = revivePrice(unit);
  const list = [];
  if (isDown(unit)) {
    list.push(unit.booked
      ? button(`${Math.ceil(unit.wait)}초 뒤에\n살아나요`, () => {}, { disabled: true, wide: true })
      : button(`${unit.wait > 0 ? "미리 값 내기" : "살리기"}\n${priceText(price)}`, () => bookRevival(unit), { primary: true, disabled: !canAfford(price), wide: true }));
  }
  list.push(button(`저절로 살리기\n${unit.auto ? "켜짐" : "꺼짐"}`, () => {
    unit.auto = !unit.auto;
    updateUi();
  }));
  return list;
}

function panelButtons(thing, area) {
  const { def, character } = thing;
  const down = isDown(thing);
  const fix = def ? repairPrice(thing) : 0;
  const list = [];
  if (!down && !thing.broken) list.push(...levelButtons(thing)); // 부서진 도구는 수리부터 해야 한다
  if (character?.road) list.push(...reviveButtons(thing));
  else if (character) list.push(...boardButtons(thing));
  else if (!thing.broken) list.push(...riderButtons(thing));
  if (fix > 0) list.push(button(`수리 ${formatNumber(fix)}코인`, () => repair(thing), { primary: thing.broken, disabled: state.coins < fix }));
  if (isAimed(area)) list.push(button(`방향 돌리기\n지금 ${DIRECTION_NAMES[thing.dir]}`, turn));
  if (!down) list.push(button(state.running ? "자리 옮기기\n전투 뒤에" : "자리 옮기기", () => startMoving(thing), { disabled: state.running }));
  list.push(button(`팔기\n+${formatNumber(Math.floor(thing.spent * SELL_RATE))}코인`, () => sell(thing)));
  return list;
}

function panelSub(thing) {
  const { def, rider, tier } = thing;
  const level = `Lv.${thing.level}`;
  if (def) {
    if (thing.broken) return `${level} · 부서짐`;
    if (!rider) return `${level} · ${def.boon ? "안에 아무도 없음" : "아무도 안 탐"}`;
    return `${level} · ${unitName(rider)} Lv.${rider.level} ${def.boon ? "들어감" : "탑승"}`;
  }
  const step = thing.character.lives ? (tier === 0 ? "환생 전" : `${tier}번 환생`) : tier === 0 ? "진화 전" : `${tier}차 진화`;
  return `${level} · ${step} · ${thing.kills}명 처치`;
}

// 체력 막대와 숫자. 체력이 없는 캐릭터와 무덤에는 없다. max는 가득 찼을 때, next는 레벨이 오르면 달라지는 값
function updateLife(thing, max, next) {
  ui.panelLife.hidden = max === 0 || isDown(thing);
  if (ui.panelLife.hidden) return;
  const ratio = thing.hp / max;
  ui.panelHp.style.width = `${Math.min(1, ratio) * 100}%`;
  ui.panelHp.classList.toggle("low", ratio <= 0.35);
  setText(ui.panelHpText, `체력 ${formatNumber(thing.hp)} / ${formatNumber(max)}`);
  setText(ui.panelHpNext, next ? `→ ${formatNumber(next)}` : "");
  const care = thing.broken ? 0 : max * careFor(thing);
  setText(ui.panelCare, care > 0 ? `초당 +${formatNumber(care)}` : "");
}

function updatePanel() {
  const thing = state.inspected;
  ui.panel.hidden = !thing;
  document.body.classList.toggle("inspecting", Boolean(thing));
  if (!thing) {
    panelKey = "";
    buttonsKey = "";
    return;
  }
  const { def, rider } = thing;
  // 보이는 내용이 바뀔 때만 다시 만든다
  const key = JSON.stringify([thing.x, thing.y, thing.dir, state.running, state.coins, state.cores, thing.level, thing.tier, thing.path, thing.kills, rider?.level, rider?.tier, rider?.path,
    Math.round(thing.hp ?? 0), Math.ceil(thing.wait ?? 0), thing.booked, thing.auto, thing.broken, state.boarding !== null, state.units.length, state.tools.map((tool) => [tool.level, tool.broken, Boolean(tool.rider)])]);
  if (key === panelKey) return;
  panelKey = key;

  const down = isDown(thing);
  const now = statsFor(thing);
  const next = down || thing.level >= MAX_LEVEL || pendingEvolution(thing) ? null : statsFor({ ...thing, level: thing.level + 1 });
  const lines = down ? graveLines(thing) : def?.boon ? buildingLines(thing, now, next) : def ? toolLines(thing, now, next) : unitLines(thing, now, next);
  // 건물에서 힘을 받는 캐릭터는 그 힘도 보여준다
  const helpers = def ? [] : state.tools.filter((tool) => tool.def.boon && !tool.broken && tool.def.fits.includes(thing.character.id));
  const traits = [
    ...(def?.boon && !rider ? [] : [kindText(now), ...traitTexts(now)]),
    ...(rider && !def.boon ? [`탑승 효과: ${RIDERS[rider.character.id].label}`] : []),
    ...helpers.map((tool) => `${tool.def.name}: ${boonText(tool)}`),
  ];
  setText(ui.panelName, down ? "쓰러진 환생자" : def ? def.name : unitName(thing));
  setText(ui.panelSub, state.boarding ? hintText() : panelSub(thing));
  ui.panelSub.classList.toggle("asking", state.boarding !== null); // 태울 상대를 고르는 중에는 안내 글이 보인다
  updateLife(thing, maxHpOf(thing), next && maxHpOf({ ...thing, level: thing.level + 1 }));
  ui.panelStats.replaceChildren(...lines.filter(Boolean).map((line) => (typeof line === "string" ? element("li", "", line) : line)));
  ui.panelTraits.replaceChildren(...traits.map((text) => element("li", "", text)));

  // 버튼은 글자가 바뀔 때만 새로 만든다. 누르는 도중에 사라지면 눌리지 않기 때문이다
  const buttons = panelButtons(thing, now.area);
  const shown = JSON.stringify([thing.x, thing.y, ...buttons.map((node) => [node.textContent, node.disabled, node.className])]);
  if (shown !== buttonsKey) {
    buttonsKey = shown;
    ui.panelButtons.replaceChildren(...buttons);
  }
}

function startBoarding(target) {
  state.boarding = state.boarding ? null : target;
  updateUi();
}

// ---------- 가운데 창 (진화 선택, 이어하기, 승리, 패배, 진화표) ----------

let dialogLocked = false; // 반드시 골라야 하는 창이면 true

function openDialog({ title, text = "", body = [], buttons = [], locked = false, wide = false }) {
  ui.dialogTitle.textContent = title;
  ui.dialogText.textContent = text;
  ui.dialogBody.replaceChildren(...body);
  ui.dialogButtons.replaceChildren(...buttons);
  ui.dialog.classList.toggle("wide", wide);
  dialogLocked = locked;
  state.dialog = true;
  if (!ui.dialog.open) ui.dialog.showModal();
  ui.dialog.scrollTop = 0;
}

function closeDialog() {
  state.dialog = false;
  if (ui.dialog.open) ui.dialog.close();
  updateUi();
}

function openEvolution(unit) {
  const step = pendingEvolution(unit);
  if (!step) return;
  const now = statsOf(unit);
  const rich = canAfford(step);
  const seat = state.tools.find((tool) => tool.rider === unit);
  const riding = Boolean(seat && !seat.def.boon); // 도구에 타면 도구의 범위로 싸운다
  const { dir } = seat ?? unit;
  const roadOf = ({ area }) => roadIn(area, unit.x, unit.y, area.form === now.area.form ? dir : bestDir(area, unit.x, unit.y));
  const cards = step.choices.map(({ name, path }, i) => {
    const evolved = { ...unit, tier: step.tier, path };
    const stats = statsOf(evolved);
    const card = element("article", "choice");
    const list = element("ul");
    const speed = stats.interval / now.interval;
    for (const line of [
      statLine("전투력", formatNumber(powerOf(now)), formatNumber(powerOf(stats))),
      `공격 방식: ${kindText(stats)}`,
      statLine("공격력", formatNumber(now.damage), formatNumber(stats.damage)),
      statLine("공격 간격", seconds(now.interval), seconds(stats.interval)) + (speed < 0.95 ? " (빨라짐)" : speed > 1.05 ? " (느려짐)" : ""),
      statLine("범위", areaText(now.area), areaText(stats.area)),
      riding ? null : statLine("이 자리에서 닿는 길", tilesText(roadOf(now)), tilesText(roadOf(stats))) + moveHint(stats.area, roadOf(stats)),
    ].filter(Boolean)) list.append(element("li", "", line));
    const traits = element("ul", "traits");
    for (const line of traitTexts(stats)) traits.append(element("li", "", line));
    const pictures = element("div", "pictures");
    pictures.append(characterPortrait(evolved, 60, 52), areaIcon(stats.area));
    card.append(pictures, element("h3", "", name), list, traits);
    const after = pendingEvolution({ ...evolved, level: MAX_LEVEL });
    if (after) card.append(element("p", "after", `다음 진화: ${after.choices.map((choice) => choice.name).join(", ")}`));
    card.append(button(`${name} 고르기`, () => {
      evolve(unit, i);
      closeDialog();
    }, { primary: true, disabled: !rich }));
    return card;
  });
  openDialog({
    title: `${unitName(unit)}의 ${step.tier}차 진화`,
    text: `비용 ${priceText(step)}${rich ? "" : " (아직 부족해요. 미리 구경만 할 수 있어요)"}`,
    body: cards,
    buttons: [button("나중에", closeDialog)],
    wide: cards.length > 1,
  });
}

// 환생자의 여섯 번의 삶
function lifeCards(character) {
  return character.lives.map((life, tier) => {
    const stats = formOf(character, tier, []);
    const card = element("article", "choice life");
    const pictures = element("div", "pictures");
    pictures.append(characterPortrait({ character, tier }, 60, 52));
    const list = element("ul");
    for (const line of [
      `공격력 ${formatNumber(stats.damage)}, 체력 ${formatNumber(stats.hp)}`,
      `한 번에 막는 적 ${stats.hold}명`,
      `공격 방식: ${kindText(stats)}`,
      tier > 0 ? `쓰러지고 ${life.wait}초 뒤에 살아나요` : "길 위에 하나만 세울 수 있어요",
      tier > 0 ? `살리는 값 ${priceText(revivePrice({ character, tier: tier - 1, level: 1 }))}부터` : null,
    ].filter(Boolean)) list.append(element("li", "", line));
    card.append(pictures, element("h3", "", life.name), element("small", "", tier === 0 ? "처음 모습" : tier === character.lives.length - 1 ? `${tier}번째 환생 · 최종 형태` : `${tier}번째 환생`), list);
    return card;
  });
}

function openBook(id = CHARACTERS[0].id) {
  const character = CHARACTERS.find((c) => c.id === id);
  const tabs = element("div", "tabs");
  for (const other of CHARACTERS) {
    const tab = button(other.name, () => openBook(other.id));
    tab.setAttribute("aria-pressed", String(other === character));
    tabs.append(tab);
  }
  if (character.lives) {
    openDialog({
      title: "진화표",
      text: "환생자는 진화하지 않아요. 쓰러졌다가 되살아날 때마다 강해지고, 다섯 번째에 최종 형태가 돼요. 숫자는 1레벨일 때예요.",
      body: [tabs, ...lifeCards(character)],
      buttons: [button("닫기", closeDialog, { primary: true })],
      wide: true,
    });
    return;
  }
  const columns = TREES[id].map((top, a) => {
    const column = element("article", "choice");
    const rangeOf = (...path) => areaName(formOf(character, path.length + 1, path).area);
    const entry = (tag, className, text, range) => {
      const node = element(tag, className, text);
      node.append(element("small", "", ` ${range}`));
      return node;
    };
    const pictures = element("div", "pictures");
    pictures.append(characterPortrait({ character, tier: 2, path: [a] }, 60, 52), areaIcon(formOf(character, 2, [a]).area));
    column.append(pictures, element("h3", "", top.name), element("small", "", `2차 · 10레벨 · ${rangeOf(a)}`));
    top.next.forEach((third, b) => {
      column.append(entry("p", "third", `3차 ${third.name}`, rangeOf(a, b)));
      const list = element("ul");
      third.next.forEach((fourth, i) => list.append(entry("li", "", `4차 ${fourth.name}`, rangeOf(a, b, i))));
      column.append(list);
    });
    top.finals.forEach((final, i) => column.append(entry("p", i === 0 ? "final" : "", `5차 ${final.name}`, final.traits.k ? areaName(KINDS[final.traits.k].area) : "4차와 같음")));
    return column;
  });
  openDialog({
    title: "진화표",
    text: `${character.name}: ${character.ranks[0]} → 5레벨 ${character.ranks[1]} → 아래 셋 중 하나 → 20레벨 3차 → 30레벨 4차 → 40레벨 5차`,
    body: [tabs, ...columns],
    buttons: [button("닫기", closeDialog, { primary: true })],
    wide: true,
  });
}

function showLoss() {
  const advice = currentMap().gates.length > 1
    ? "시작하기 전에 센 캐릭터와 도구를 길이 합쳐진 뒤쪽으로 옮겨 보세요. 거기는 모든 입구의 적이 지나가요."
    : "시작하기 전에 남은 코인으로 캐릭터를 더 키워 보세요.";
  openDialog({
    title: "성이 무너졌습니다",
    text: `${state.stage}스테이지까지 왔어요. 이번에 번 코인 ${formatNumber(state.stageGain.coins)}개와 핵 ${state.stageGain.cores}개에, 핵 ${STAGE.retryCores}개를 더 받고, 성을 모두 고쳐서 다시 도전할 수 있어요. ${advice}`,
    buttons: [
      button("이 스테이지 다시 도전", () => {
        closeDialog();
        retryStage();
      }, { primary: true }),
      button("1스테이지부터", () => {
        closeDialog();
        restart();
      }),
    ],
    locked: true,
  });
}

function showWin() {
  openDialog({
    title: `${STAGE.lastStage}스테이지를 모두 막아냈습니다!`,
    text: "마왕의 문이 닫히고 성에 평화가 찾아왔어요. 무한 모드에서는 적이 끝없이 강해져요.",
    buttons: [
      button("무한 모드로 계속하기", () => {
        state.endless = true;
        saveGame();
        closeDialog();
      }, { primary: true }),
      button("1스테이지부터", () => {
        closeDialog();
        restart();
      }),
    ],
    locked: true,
  });
}

// ---------- 알림 띠 ----------

let bannerTimer = 0;
let nextBanner = null; // 지금 띠가 사라지면 이어서 보여 줄 [제목, 글]

function showBanner(title, text) {
  ui.banner.replaceChildren(element("strong", "", title), element("span", "", text));
  ui.banner.hidden = false;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    ui.banner.hidden = true;
    const next = nextBanner;
    nextBanner = null;
    if (next) showBanner(...next);
  }, 2200);
}

// 보스 처치처럼 먼저 뜬 알림을 덮지 않고 그 뒤에 보여준다
function queueBanner(title, text) {
  if (ui.banner.hidden) showBanner(title, text);
  else nextBanner = [title, text];
}

// ---------- 숫자와 버튼 상태 ----------

function previewText() {
  const counts = new Map();
  for (const type of state.queue) counts.set(type, (counts.get(type) ?? 0) + 1);
  // 등급이 높아 성을 많이 깎는 적은 얼마나 깎는지도 알려준다
  return [...counts].map(([type, count]) => {
    const def = ENEMIES[type];
    const harm = strengthOf(def) > 1 ? `(성 -${strengthOf(def)})` : "";
    return (def.boss ? `보스 ${def.name}` : `${def.name} ${count}`) + harm;
  }).join(", ");
}

function graveHint(unit) {
  const price = revivePrice(unit);
  if (unit.booked) return `환생자가 ${Math.ceil(unit.wait)}초 뒤에 되살아나요`;
  if (unit.wait > 0) return `환생자는 ${Math.ceil(unit.wait)}초 뒤에 살릴 수 있어요. 무덤을 눌러 값을 미리 낼 수도 있어요`;
  return canAfford(price) ? "무덤을 누르면 환생자를 살릴 수 있어요" : `환생자를 살리려면 ${priceText(price)}${price.cores ? "가" : "이"} 필요해요`;
}

function hintText() {
  if (state.boarding) return state.boarding.unit ? "반짝이는 도구나 건물을 누르세요" : "반짝이는 캐릭터를 누르세요";
  const ghost = placing();
  const turning = ghost && isAimed(statsFor(ghost).area) && matchMedia("(hover: hover)").matches ? " (R 키: 방향 돌리기)" : "";
  const road = ghost?.character?.road;
  if (state.moving && road) return "옮길 길을 누르세요";
  const crack = ghost && !road && state.hover && crackAt(state.hover.x, state.hover.y);
  if (crack) return `금 간 땅이에요. ${crack.after}스테이지가 끝나면 길이 되고, 여기 선 캐릭터와 도구는 옆 칸으로 옮겨져요`;
  if (state.moving) return `${state.moving.tool ? `내릴 칸을 누르세요${ghost.home && canPlace(ghost.home.x, ghost.home.y) ? ". 반짝이는 칸이 타기 전 자리예요" : ""}` : "옮길 칸을 누르세요"}${turning}`;
  if (state.selected) {
    const { name, cost } = state.selected;
    const everyGate = currentMap().gates.length > 1 ? ". 밝은 칸은 모든 적이 지나가요" : "";
    if (ghost) return `${name}: ${road ? `길을 눌러 세우세요. 붉은 칸에는 못 세워요${everyGate}` : "세울 초록색 칸을 누르세요"}${turning}`;
    return isTaken(state.selected) ? `${name}: 이미 세웠어요. 하나만 세울 수 있어요` : `${name}: 코인이 ${formatNumber(cost - state.coins)}개 더 있어야 세울 수 있어요`;
  }
  const grave = state.units.find(isDown);
  if (grave && (state.running || grave.wait === 0)) return graveHint(grave);
  const opened = GATES.find(({ after }) => after === state.stage - 1 && after > 0);
  if (!state.running) return `${opened ? `${opened.name}에도 입구가 열렸어요. ` : ""}다음 적: ${previewText()}`;
  if (state.tools.some((tool) => tool.broken)) return "연기가 나는 도구는 부서진 거예요. 눌러서 수리하세요";
  if (everyone().some(canEvolve)) return "머리 위에 느낌표가 뜬 캐릭터는 진화할 수 있어요";
  if (state.castleHp < castleMax()) return `깎인 성은 보스를 쓰러뜨려야 다시 차요. 다음 보스는 ${Math.ceil(state.stage / 10) * 10}스테이지`;
  return "세운 캐릭터나 도구를 누르면 레벨 업, 진화, 태우기를 할 수 있어요";
}

function updateUi() {
  const lost = state.castleHp === 0;
  document.body.classList.toggle("moving", state.moving !== null);
  setText(ui.stage, `${state.stage} / ${state.endless ? "∞" : STAGE.lastStage}`);
  setText(ui.remaining, state.queue.length + state.enemies.length);
  setText(ui.castleHp, `${state.castleHp} / ${castleMax()}`);
  setText(ui.coins, formatNumber(state.coins));
  setText(ui.cores, state.cores);
  setText(ui.start, state.running ? `${state.stage}스테이지 진행 중` : `${state.stage}스테이지 시작 (${Math.max(0, Math.ceil(state.countdown))}초)`);
  ui.start.disabled = state.running || lost;
  ui.pause.disabled = lost;
  setText(ui.pause, state.paused ? "계속하기" : "일시정지");
  setText(ui.speed, `${state.speed}배속`);

  for (const { item, card, price } of cards) {
    const taken = isTaken(item);
    card.setAttribute("aria-pressed", String(item === state.selected));
    card.disabled = lost;
    card.classList.toggle("locked", !canBuy(item)); // 지금 못 세우는 카드도 눌러서 설명은 볼 수 있다
    setText(price, taken ? "세웠음" : `${formatNumber(item.cost)}코인`);
  }
  setText(ui.hint, hintText());
  canvas.classList.toggle("placing", placing() !== null);
  updateInfo();

  const boss = state.enemies.find((enemy) => enemy.def.boss && !enemy.dead);
  ui.boss.hidden = !boss;
  if (boss) {
    setText(ui.bossName, boss.def.name);
    ui.bossHp.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
  }
  updatePanel();
}

// ---------- 입력 ----------

// 화면 좌표가 가리키는 언덕이나 길 칸. 언덕은 위로 솟아 있어 앞줄이 뒷줄을 가린다
function tileAt(event) {
  const rect = canvas.getBoundingClientRect();
  const unit = rect.width / COLS;
  const x = Math.floor((event.clientX - rect.left) / unit);
  const py = (event.clientY - rect.top) / unit - HEADROOM;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (py >= y - (kindAt(x, y) === "H" ? LIFT : 0) && py < y + 1) return { x, y };
  }
  return null;
}

ui.start.addEventListener("click", () => {
  if (!state.running) startStage();
});
ui.pause.addEventListener("click", () => {
  state.paused = !state.paused;
  updateUi();
});
ui.speed.addEventListener("click", () => {
  state.speed = (state.speed % 3) + 1;
  updateUi();
});
ui.book.addEventListener("click", () => openBook());
ui.panelClose.addEventListener("click", () => selectCard(null));
ui.dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  if (!dialogLocked) closeDialog();
});
canvas.addEventListener("click", (event) => clickTile(tileAt(event)));
canvas.addEventListener("pointermove", (event) => {
  state.hover = tileAt(event);
  canvas.classList.toggle("over-unit", Boolean(state.hover && occupantAt(state.hover.x, state.hover.y)));
});
canvas.addEventListener("pointerleave", () => { state.hover = null; });
window.addEventListener("keydown", (event) => {
  if (state.dialog) return;
  if (event.key === "Escape") selectCard(null);
  if (event.code === "KeyR" && !event.ctrlKey && !event.metaKey) turn();
});
window.addEventListener("resize", resize);
// 준비 중에 창을 닫아도 배치가 남도록 한다
window.addEventListener("pagehide", () => {
  if (!state.running && !state.dialog && state.castleHp > 0) saveGame();
});

// ---------- 실행 ----------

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
prepareStage(1);
resize();
updateUi();
requestAnimationFrame(frame);

const saved = readSave();
if (saved && (saved.stage > 1 || saved.units.length + saved.tools.length > 0)) {
  openDialog({
    title: "이어서 할까요?",
    text: `${saved.stage}스테이지에서 멈춘 게임이 있어요. 코인 ${formatNumber(saved.coins)}, 핵 ${saved.cores}개, 캐릭터 ${saved.units.length + saved.tools.filter((tool) => tool.rider).length}명.`,
    buttons: [
      button("이어하기", () => {
        closeDialog();
        loadGame(saved);
      }, { primary: true }),
      button("처음부터", closeDialog),
    ],
    locked: true,
  });
}
