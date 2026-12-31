// 성의 깊은 곳: castle.js의 방들 바깥으로 이어지는 방 110여 개와, 우두머리가 숨어 있을 수 있는 자리
// 방의 자리와 이어진 곳만 적어 두면 생김새는 방 이름(id)에 따라 늘 똑같이 지어진다
"use strict";

// [이름표, 가로 칸, 세로 칸, 너비, 높이, 이름, 꾸밈]  꾸밈: c 상자, C 큰 상자, w 싸움방, r 쉼터, s 금 간 벽 뒤의 비밀 방, b 우두머리가 있을 수 있는 방, o 하늘이 보임, f 지붕 있는 바깥
const DEEP_ROOMS = {
  prison: [
    ["d1", 0, 5, 1, 2, "물 새는 계단"], ["d2", 1, 5, 2, 1, "가라앉은 복도"], ["d3", 3, 5, 1, 1, "등불 쉼터", "r"], ["d4", 4, 5, 2, 1, "썩은 감방 줄", "c"], ["d5", 6, 4, 1, 2, "녹슨 승강기"], ["d6", 5, 3, 2, 1, "버려진 식당"], ["d7", 5, 2, 2, 1, "쥐들의 창고", "c"],
    ["pb2", 7, 3, 2, 1, "오래된 처형장", "b"], ["d8", 7, 5, 1, 2, "쇠사슬 절벽"], ["d9", 1, 6, 2, 1, "해골 방앗간"], ["d10", 3, 6, 2, 2, "큰 뼈 구덩이", "c"], ["d11", 5, 6, 2, 1, "사슬 투기장", "w"], ["d12", 0, 7, 1, 1, "죄수의 벽장"],
    ["d14", -1, 5, 1, 1, "쥐굴"], ["d15", -3, 5, 2, 1, "젖은 지하도"], ["d16", -4, 4, 1, 2, "말라붙은 저수조"], ["d17", -3, 4, 2, 1, "감시탑 밑", "c"], ["d18", -6, 5, 2, 1, "간수 숙소"], ["d19", -7, 5, 1, 2, "깊은 우물길"], ["d20", -7, 4, 1, 1, "버려진 예배당", "r"],
    ["pb3", -6, 6, 2, 1, "얼음 감옥", "b"], ["d21", -4, 6, 2, 1, "가시 저장고"], ["d22", -2, 6, 2, 1, "얼어붙은 물길"], ["d23", -3, 7, 1, 1, "탈옥수의 굴", "sC"], ["d30", -2, 7, 2, 1, "탈옥하던 길"], ["d24", -6, 4, 2, 1, "높은 창살 방"], ["d25", -5, 3, 3, 1, "죄수들의 운동장", "c"], ["d26", -2, 3, 1, 1, "비밀 통로"],
    ["d27", 1, 7, 2, 1, "깊은 광맥"], ["d28", 5, 7, 2, 1, "묻힌 무기고", "c"], ["d29", 7, 7, 1, 1, "바닥의 쉼터", "r"],
  ],
  garden: [
    ["h1", 9, -1, 2, 1, "바람 언덕", "o"], ["h2", 11, -2, 1, 2, "꽃 절벽", "o"], ["h3", 12, -2, 2, 1, "구름 다리", "oc"], ["h4", 12, -1, 1, 1, "달맞이 정자", "ofr"], ["h5", 14, -2, 1, 3, "큰 나무 속"], ["h6", 13, -1, 1, 1, "꿀벌 집"], ["h7", 10, 0, 2, 1, "연꽃 못"], ["h8", 12, 0, 2, 1, "반딧불 숲", "c"],
    ["gb2", 15, -2, 2, 1, "가시 왕관 언덕", "ofb"], ["h9", 15, -1, 2, 1, "하얀 자작나무 길"], ["h10", 17, -2, 1, 2, "별빛 사다리", "o"], ["h11", 18, -2, 2, 1, "잠자는 꽃밭", "oc"], ["h12", 18, -1, 1, 2, "무너진 온실 탑"], ["h13", 16, 0, 2, 1, "이슬 맺힌 길"], ["h14", 15, 0, 1, 1, "요정의 샘", "r"], ["h15", 19, -1, 1, 1, "달토끼 굴", "sC"],
    ["gb3", 19, 0, 2, 1, "달빛 호수", "b"], ["h16", 8, 1, 2, 1, "뿌리 굴"], ["h17", 10, 1, 1, 2, "버섯 동굴"], ["h18", 11, 1, 2, 1, "벌떼의 둥지", "w"], ["h19", 11, 2, 2, 1, "뿌리 미로"], ["h20", 13, 1, 1, 2, "덩굴 우물"], ["h21", 14, 1, 2, 1, "썩은 통나무 길", "c"], ["h22", 14, 2, 2, 1, "지하 꽃길"],
    ["h23", 16, 1, 1, 2, "이끼 계단"], ["h24", 17, 1, 2, 1, "수정 동굴", "c"], ["h25", 17, 2, 2, 1, "개미굴"], ["h26", 19, 1, 1, 2, "빛 드는 구멍"], ["h28", 20, 2, 1, 1, "반딧불 쉼터", "r"], ["h27", 8, 2, 2, 1, "젖은 동굴", "c"],
  ],
  library: [
    ["m1", -8, -2, 1, 2, "두루마리 계단"], ["m2", -10, -1, 2, 1, "잉크 강"], ["m3", -9, -2, 1, 1, "졸린 사서의 방", "r"], ["m4", -11, -2, 1, 2, "기울어진 책장"], ["m5", -10, -2, 1, 1, "읽다 만 책들"], ["m6", -10, -3, 2, 1, "속삭이는 복도"], ["m7", -12, -4, 1, 3, "끝없는 책탑"], ["m8", -11, -3, 1, 1, "지도 제작실", "c"],
    ["m9", -11, -4, 2, 1, "떠다니는 촛대"], ["m10", -9, -4, 2, 1, "글자들의 반란", "w"], ["m11", -7, -4, 1, 1, "별빛 서재", "r"], ["m12", -6, -4, 2, 1, "천문대 밑"], ["m13", -4, -4, 1, 1, "먼지 쌓인 열람실"], ["m14", -3, -4, 1, 1, "비밀 다락", "sC"], ["m15", -7, -6, 1, 2, "달력의 방"], ["m16", -9, -6, 2, 1, "거꾸로 복도"],
    ["lb2", -6, -6, 2, 1, "금지된 제단", "b"], ["m17", -9, -5, 2, 1, "타 버린 서가", "c"], ["m18", -10, -6, 1, 2, "사라진 층계"], ["m19", -12, -6, 2, 1, "거울 서재"], ["m20", -12, -5, 2, 1, "밀랍 공방"], ["m21", -13, -6, 1, 2, "도르래 탑"], ["lb3", -15, -6, 2, 1, "별을 삼킨 방", "b"], ["m22", -14, -5, 1, 1, "마지막 책장", "r"],
    ["m23", -14, -4, 2, 1, "모래시계 방"], ["m24", -14, -3, 2, 1, "젖은 문서고"], ["m25", -15, -4, 1, 2, "좁은 사다리", "c"], ["m26", -14, -2, 2, 1, "봉인된 방", "c"], ["m27", -6, -5, 2, 1, "구름 위 난간", "c"],
  ],
  tower: [
    ["n1", 4, -3, 2, 1, "깃발 회랑"], ["n2", 4, -4, 1, 1, "근위대 숙소", "r"], ["n3", 5, -5, 1, 2, "바람의 탑"], ["n4", 3, -5, 2, 1, "은빛 갑옷 길"], ["n5", 1, -5, 2, 1, "왕의 식탁", "c"], ["n6", 0, -6, 1, 2, "달 계단"], ["n7", 1, -6, 2, 1, "무도회장", "w"], ["n8", 3, -6, 1, 1, "시녀들의 방", "r"], ["n9", 4, -6, 2, 1, "초상화 복도"], ["n10", 6, -6, 1, 2, "종탑 아래"],
    ["tb2", 7, -6, 2, 1, "가짜 왕좌", "b"], ["n11", 7, -5, 2, 1, "얼어붙은 난간", "c"], ["n12", 6, -8, 1, 2, "큰 종"], ["n13", 4, -8, 2, 1, "지붕 밑 길"], ["n14", 4, -7, 2, 1, "톱니바퀴 방"], ["n15", 3, -8, 1, 2, "시계탑"], ["n16", 1, -8, 2, 1, "유령 합창단"], ["n17", 1, -7, 2, 1, "왕실 창고", "c"], ["n18", 0, -8, 1, 2, "금 간 탑"],
    ["tb3", 0, -9, 2, 1, "하늘 제단", "b"], ["n19", 7, -8, 2, 1, "까마귀 둥지"], ["n20", 7, -7, 2, 1, "왕의 목욕탕"], ["n21", 9, -8, 1, 2, "구름 사다리"], ["n22", 7, -9, 1, 1, "왕관 창고", "sC"], ["n24", 6, -9, 1, 1, "종지기의 방"], ["n23", 9, -6, 1, 2, "떨어지는 벽"],
  ],
};
const DEEP_LINKS = {
  prison: "p8 d1,d1 d2,d2 d3,d3 d4,d4 d5,d5 d6,d6 d7,x1 d7,d6 pb2,d5 d8,d1 d9,d9 d10,d3 d10,d10 d11,d11 d8,d1 d12,d1 d14,p10 d14,d14 d15,d15 d16,d16 d17,d17 p10,d16 d18,d18 d19,d19 d20,d19 pb3,pb3 d21,d16 d21,d21 d22,d14 d22,d22 d30,d30 d23,d30 d12,d20 d24,d24 d16,d24 d25,d25 d26,d26 p10,p7 d26,d12 d27,d27 d10,d10 d28,d28 d29,d8 d29",
  garden: "g10 h1,h1 h2,h2 h3,h2 h4,h3 h5,h4 h6,h6 h5,gb h7,h1 h7,h7 h8,h8 h5,h5 gb2,h5 h9,h9 h10,gb2 h10,h10 h11,h10 h12,h12 h13,h5 h14,h14 h13,h12 h15,h12 gb3,g9 h16,h16 h17,h17 h18,h17 h19,h18 h20,h19 h20,h20 h21,h20 h22,h21 h23,h22 h23,h13 h23,h23 h24,h23 h25,h24 h26,h25 h26,h26 h28,h17 h27",
  library: "l10 m1,m1 m2,m1 m3,m2 m4,m3 m5,m4 m5,lb m6,m5 m6,m4 m7,m6 m8,m8 m7,m7 m9,m9 m10,m10 m11,m11 m12,m12 l7,m12 m13,m13 l8,m13 m14,m11 m15,m15 m16,m15 lb2,m15 m17,m15 m27,m16 m18,m17 m18,m18 m19,m18 m20,m7 m20,m19 m21,m20 m21,m21 lb3,m21 m22,m22 m23,m23 m7,m24 m7,m23 m25,m24 m25,m7 m26",
  tower: "t3 n1,n1 n2,n2 n3,n3 n4,n4 n5,n5 n6,n6 n7,n7 n8,n8 n9,n9 n10,n3 n10,n10 tb2,n10 n11,n10 n12,n12 n13,n12 n14,n13 n15,n14 n15,n15 n16,n15 n17,n16 n18,n17 n18,n6 n18,n18 tb3,n12 n19,n12 n20,n19 n21,n20 n21,n12 n24,n24 n22,n21 n23,n11 n23",
};

// 구역마다 사는 몬스터: 걷는 것과 나는 것. 싸움방의 무리도 여기에 적는다
const DEEP_FOES = {
  prison: { walk: ["skeleton", "bonearcher", "skeleton", "jailer"], fly: ["bat"], waves: [["skeleton", "bat", "bonearcher", "skeleton"], ["jailer", "bat", "bat", "skeleton"], ["bonearcher", "jailer*", "skeleton"]] },
  garden: { walk: ["thornwolf", "flower", "mushroom", "mushroom"], fly: ["hornet"], waves: [["hornet", "thornwolf", "hornet", "mushroom"], ["thornwolf", "hornet", "mushroom", "thornwolf"], ["mushroom", "thornwolf*", "hornet", "hornet"]] },
  library: { walk: ["candle", "ink", "candle", "ink"], fly: ["book", "librarian", "book"], waves: [["book", "candle", "ink", "book"], ["librarian", "book", "candle", "ink"], ["ink", "librarian*", "book", "candle"]] },
  tower: { walk: ["royal", "lancer", "courtmage", "gargoyle"], fly: [], waves: [["royal", "gargoyle", "courtmage", "royal"], ["lancer", "royal", "gargoyle", "courtmage"], ["courtmage", "royal*", "lancer", "gargoyle"]] },
};

// 두 방이 맞닿은 곳: a의 어느 칸(ax, ay)의 어느 쪽(s)이 b의 어느 칸(bx, by)인지
function jointOf(A, B) {
  for (let y = 0; y < A.ch; y++) for (let x = 0; x < A.cw; x++) for (const [s, dx, dy] of [["R", 1, 0], ["L", -1, 0], ["D", 0, 1], ["U", 0, -1]]) {
    const bx = A.cx + x + dx - B.cx, by = A.cy + y + dy - B.cy;
    if (bx >= 0 && by >= 0 && bx < B.cw && by < B.ch) return { s, ax: x, ay: y, bx, by };
  }
  throw new Error("맞닿지 않은 방: " + A.id + " " + B.id);
}

// 바닥이 있는 한 칸(40 x 18)의 생김새. x는 이 칸의 왼쪽, y는 맨 위. 위아래로 난 길목(18~21칸)은 G와 H 두 가지만 지난다
const GROUNDS = [
  (b, x, y) => { b.B(x + 12, y + 13, 5, 2); b.B(x + 17, y + 11, 6, 4); b.P(x + 26, y + 9, 7); b.POT([x + 29, y + 8]); },
  (b, x, y) => { b.PIT(x + 13, 9); b.P(x + 16, y + 11, 4); b.P(x + 26, y + 9, 6); },
  (b, x) => { const y = b.h - 18; b.S(x + 14, 9); b.P(x + 15, y + 11, 5); b.P(x + 25, y + 8, 6); b.P(x + 9, y + 7, 4); },
  (b, x, y) => { b.B(x + 10, y + 12, 3, 3); b.B(x + 18, y + 10, 4, 5); b.B(x + 27, y + 12, 3, 3); b.POT([x + 19, y + 9]); },
  (b, x, y) => { b.PIT(x + 11, 17); b.L(x + 11, y + 12, 4, x + 23, y + 12, 2.8); b.P(x + 17, y + 9, 5); },
  (b, x, y) => { b.B(x + 9, y + 13, 3, 2); b.B(x + 16, y + 12, 3, 3); b.P(x + 21, y + 9, 5); b.B(x + 29, y + 13, 3, 2); },
  (b, x, y) => { b.PIT(x + 9, 6); b.PIT(x + 24, 7); b.P(x + 10, y + 11, 3); b.P(x + 26, y + 11, 3); b.P(x + 16, y + 8, 7); },
];
const PLAINS = [ // 바닥을 뚫지 않는 것. 아래로 난 길목이 있는 칸에 쓴다
  (b, x, y) => { b.P(x + 9, y + 11, 7); b.P(x + 25, y + 11, 7); b.P(x + 16, y + 7, 8); },
  (b, x, y) => { b.P(x + 7, y + 11, 8); b.P(x + 12, y + 8, 17); b.POT([x + 14, y + 7]); },
  (b, x, y) => { b.B(x + 8, y + 12, 4, 3); b.B(x + 28, y + 12, 4, 3); b.P(x + 15, y + 9, 10); },
];
const LADDER = (b, x, y, m) => { const P = (q, r, w) => b.P(x + (m ? 40 - q - w : q), y + r, w); P(24, 11, 7); P(10, 8, 8); P(16, 5, 9); }; // 천장의 길목으로 올라가는 발판

function buildDeep(b, s) {
  const rand = seeded(b.id + "deep"), at = (x, y, side) => s.doors.some((d) => d.x === x && d.y === y && d.s === side), any = (list) => list[Math.floor(rand() * list.length)], has = (k) => s.flags.includes(k);
  const wide = b.cw > 1, first = s.doors[0].s;
  if (has("r")) { b.T("rest", 30); LADDER(b, 0, 0); return; }
  if (has("b")) { b.P(12, 11, 7); b.P(61, 11, 7); if (at(0, 0, "U")) LADDER(b, 0, 0); b.T("boss", first === "R" ? 26 : 54, undefined, { who: s.who }); return; }
  if (has("w")) { if (wide) { b.P(14, 11, 8); b.P(36, 9, 9); b.P(58, 11, 8); } else { b.P(7, 11, 7); b.P(26, 11, 7); b.P(16, 7, 8); } return; }
  if (has("s")) { const r = first === "R"; b.B(r ? b.w - 4 : 2, 2, 2, 9); b.CR(r ? b.w - 4 : 2, 11, 2, 4); b.C(r ? 9 : 30, undefined, 1); b.POT(...(r ? [6, 13, 22] : [17, 26, 34])); return; }
  let last = null;
  for (let cy = b.ch - 1; cy >= 0; cy--) for (let cx = 0; cx < b.cw; cx++) {
    const x = cx * 40, y = cy * 18, low = cy === b.ch - 1, m = rand() < .5;
    if (low && b.ch === 1) {
      if (at(cx, cy, "U")) LADDER(b, x, y, m);
      else { let f; do f = any(at(cx, cy, "D") ? PLAINS : rand() < .2 ? PLAINS : GROUNDS); while (f === last); last = f; f(b, x, y); }
    } else if (low) { // 높은 방의 바닥
      const P = (q, r, w) => b.P(x + (m ? 40 - q - w : q), y + r, w);
      P(24, 11, 8); P(9, 8, 8); P(23, 4, 8); P(9, 1, 8);
      if (rand() < .4 && !at(cx, cy, "D")) b.S(x + 17, 6);
    } else { // 위로 이어지는 칸. 가운데 발판은 양옆 문턱과 아래층을 잇는다
      const P = (q, r, w) => b.P(x + (m ? 40 - q - w : q), y + r, w);
      P(15, 15, 10); P(25, 12, 8); P(9, 9, 8);
      if (cy > 0) { P(23, 5, 8); P(10, 1, 8); } else P(16, 5, 9);
      if (rand() < .5) b.POT([x + (m ? 12 : 27), y + 11]);
    }
    if (b.ch === 1 && wide && rand() < .5 && cx < b.cw - 1 && !at(cx, cy, "R")) b.POT(x + 38 + Math.floor(rand() * 3));
  }
  // 몬스터: 설 수 있는 자리를 골라 띄엄띄엄 놓는다
  const spot = (tries = 40) => { while (tries--) { const x = 7 + Math.floor(rand() * (b.w - 14)), y0 = Math.floor(rand() * b.ch) * 18 + 3 + Math.floor(rand() * 11); if (b.at(x, y0) !== AIR) continue; let y = y0; while (y < b.h - 1 && b.at(x, y) === AIR) y++; const ok = (q) => { const v = b.at(q, y); return (v === SOLID || v === PLAT) && b.at(q, y - 1) === AIR && b.at(q, y - 2) === AIR; }; if (ok(x) && ok(x - 1) && ok(x + 1) && !used.some((u) => Math.hypot(u[0] - x, u[1] - y) < 7)) { used.push([x, y]); return [x, y - 1]; } } return null; };
  const used = [], pool = DEEP_FOES[b.area], n = Math.round(b.cw * b.ch * (b.cw * b.ch > 2 ? 2.2 : 2.7));
  if (/c/i.test(s.flags)) { // 상자는 되도록 높은 자리에
    const list = []; for (let i = 0; i < 9; i++) { const q = spot(); if (q) list.push(q); used.length = 0; }
    list.sort((p, q) => p[1] - q[1]); used.push([list[0][0], list[0][1] + 1]); b.C(list[0][0], list[0][1], has("C"));
  }
  for (let i = 0; i < n; i++) {
    if (pool.fly.length && rand() < .36) { const x = 9 + Math.floor(rand() * (b.w - 18)), y = Math.floor(rand() * b.ch) * 18 + 5; if (b.at(x, y) === AIR) { b.F(any(pool.fly), x, y); continue; } }
    const q = spot(); if (q) b.F(any(pool.walk), q[0], q[1]);
  }
  for (let i = 0; i < b.cw * b.ch + 1; i++) { const q = spot(); if (q) b.POT(q); }
  if (b.area === "garden" && !s.doors.some((d) => d.s === "D") && b.ch > 1) { const q = spot(); if (q && q[1] > b.h - 6) b.SP(q[0]); }
}

const BOSS_OF = { prison: "warden", garden: "vine", library: "wizard", tower: "king" };
for (const area in DEEP_ROOMS) {
  const spec = {}, links = DEEP_LINKS[area].split(",").map((l) => l.split(" "));
  for (const [id, cx, cy, cw, ch, name, flags = ""] of DEEP_ROOMS[area]) spec[id] = { id, cx, cy, cw, ch, name, flags, doors: [], who: BOSS_OF[area] };
  for (const [a, b] of links) { const j = jointOf(spec[a] || ROOMS[a], spec[b] || ROOMS[b]); if (spec[a]) spec[a].doors.push({ s: j.s, x: j.ax, y: j.ay }); if (spec[b]) spec[b].doors.push({ s: BACK[j.s], x: j.bx, y: j.by }); }
  for (const s of Object.values(spec)) {
    const has = (k) => s.flags.includes(k), o = {};
    if (has("o")) o.open = true;
    if (has("f")) o.roof = true;
    if (has("r")) o.rest = true;
    if (has("w")) o.waves = DEEP_FOES[area].waves;
    if (has("b")) o.den = s.who;
    room(s.id, area, s.cx, s.cy, s.cw, s.ch, s.name, (b) => buildDeep(b, s), o);
  }
  for (const [a, b] of links) link(a, b);
}

// ---- 우두머리의 자리 ---- 구역마다 세 곳 가운데 하나. 여행을 새로 시작할 때 정해지고, 그 여행 동안은 그대로다. 비어 있는 곳은 싸움방이 된다
const LAIR = { warden: "간수장의 방", vine: "덩굴 괴물의 뜰", wizard: "미친 마법사의 방", king: "왕좌의 방" };
const DENS = {};
for (const r of Object.values(ROOMS)) if (r.den) { (DENS[r.den] = DENS[r.den] || []).push(r.id); r.plainName = r.name; }
const pickDens = () => Object.fromEntries(Object.keys(DENS).map((who) => [who, pick(DENS[who])]));
function placeDens(run) {
  if (!run.dens) run.dens = { warden: "pb", vine: "gb", wizard: "lb", king: "tb" }; // 예전 저장에서는 늘 같은 자리였다
  for (const who in DENS) for (const id of DENS[who]) {
    const r = ROOMS[id], here = run.dens[who] === id;
    r.boss = here ? who : undefined;
    r.waves = here ? null : DEEP_FOES[r.area].waves;
    r.name = here ? LAIR[who] : r.plainName;
  }
}
placeDens({});

const RESTS = Object.values(ROOMS).filter((r) => r.id === "hall" || r.rest).map((r) => r.id);
const CASTLE = Object.values(ROOMS).filter((r) => r.area !== "gate" && r.area !== "lobby"); // 성 안의 방들
const CHEST_TOTAL = CASTLE.reduce((n, r) => n + r.things.filter((t) => t.kind === "chest").length + (r.waves ? 1 : 0), 0);
