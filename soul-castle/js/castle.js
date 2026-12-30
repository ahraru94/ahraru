// 거대한 성. 방의 자리 (가로 칸, 세로 칸)대로 한 장의 큰 판에 맞붙는다. 화면 하나가 40 x 18칸이고 바닥은 15번째 줄
// 새 맵을 넣을 때는 이런 파일을 하나 더 만들면 된다
"use strict";

const room = (...a) => new Room(...a);

// ---- 영혼의 뜰과 성문 앞 ----
room("lobby", "lobby", -9, -9, 3, 1, "영혼의 뜰", (b) => {
  CHAR_IDS.forEach((id, i) => b.T("body", 12 + i * 8 + (i > 5 ? 8 : 0), undefined, { who: id }));
  b.D("stall", 60); b.live.push({ pic: "merchant", x: 60, y: 15, behind: true });
  b.D("crates", 5); b.D("crate", 113); b.D("barrel", 116); b.D("sign", 9);
  for (const x of [16, 32, 48, 72, 88, 104]) b.live.push({ pic: "chand", x, y: 2 });
  for (const x of [24, 40, 80, 96]) b.D("banner-hall", x, 4);
});

room("gate", "gate", -7, 0, 6, 1, "성문 앞", (b) => {
  // 걷기 → 점프 → 두 번 점프 → 내려가기 → 대쉬 → 공격 → 스킬 → 상자 → 싸움 → 휴식 → 성문
  b.B(26, 13, 6, 2); b.B(32, 11, 6, 4);
  b.B(46, 10, 5, 5); b.P(42, 12, 4); b.B(51, 10, 4, 2); b.P(55, 10, 4); b.B(59, 10, 4, 2); b.B(61, 2, 3, 8);
  b.PIT(74, 9);
  b.B(158, 13, 4, 2); b.P(166, 11, 8);
  b.D("lamppost", 8); b.D("tree", 14); b.D("lamppost", 41); b.D("tree", 70); b.D("lamppost", 88); b.D("rosebush", 92); b.D("crates", 98); b.D("lamppost", 112); b.D("tree", 132); b.D("lamppost", 146); b.D("statue", 153); b.D("tree", 184); b.D("lamppost", 192); b.D("fountain", 212); b.D("lamppost", 219); b.D("statue", 223);
  // 성의 앞벽. 그 밑으로 걸어 들어가면 성 현관이다
  b.B(227, 0, 13, 8); b.face = { x: 227, w: 13, h: 8, win: [230, 236] }; b.GRILL(228, 8, 2); b.D("banner-hall", 216, 8); b.D("banner-hall", 226, 8);
  b.live.push({ pic: "torch", x: 231, y: 11, wall: true }, { pic: "torch", x: 236, y: 11, wall: true });
  b.T("dummy", 104); b.T("dummy", 118); b.T("dummy", 124); b.T("dummy", 130);
  b.C(140); b.T("rest", 200);
  b.F("skeleton", 172, undefined, { tuto: true }); b.F("skeleton", 180, undefined, { tuto: true });
}, { open: true });

// ---- 큰 홀 ----
room("e1", "hall", -1, 0, 1, 1, "성 현관", (b) => {
  b.P(24, 11, 7); b.P(10, 8, 8); b.P(16, 5, 9);
  b.SIGN(5, "← 성문 앞"); b.SIGN(26, "↑ 금지된 도서관"); b.SIGN(34, "큰 홀 →"); b.D("armor", 9); b.D("armor", 31);
});
room("hall", "hall", 0, 0, 2, 1, "큰 홀", (b) => {
  b.T("dummy", 71); b.T("rest", 50); b.T("shop", 31); b.D("stall", 31);
  b.P(64, 11, 6); b.P(55, 8, 7); b.P(61, 5, 6); b.P(56, 4, 4);
  // 왼쪽 천장의 쇠창살 문이 왕의 탑으로 가는 길. 열쇠 셋이 모여야 열린다
  b.P(8, 11, 7); b.P(3, 8, 7); b.P(11, 5, 14);
  b.SIGN(5, "← 도서관 · 성문"); b.SIGN(15, "↓ 지하 감옥"); b.SIGN(24, "↑ 왕의 탑"); b.SIGN(75, "달빛 정원 →");
  b.D("crates", 10); b.D("statue", 41); b.D("barrel", 63); b.D("crate", 68);
});
room("h2", "hall", 1, -1, 1, 1, "먼지 쌓인 다락", (b) => { b.C(32); b.F("bat", 12, 5); b.F("bat", 27, 5); b.P(8, 11, 6); b.POT(9, 12, 35, [10, 10]); b.D("crates", 5); });

// ---- 지하 감옥 ----
room("p1", "prison", 0, 1, 1, 2, "감옥으로 내려가는 길", (b) => {
  b.P(14, 6, 12); b.P(27, 10, 8); b.P(9, 12, 8); b.P(22, 15, 9); b.P(8, 19, 9); b.P(24, 22, 9); b.P(10, 26, 9); b.P(25, 29, 8);
  b.F("bat", 14, 9); b.F("bat", 28, 18); b.F("skeleton", 28); b.F("skeleton", 12, 25); b.POT(35, [27, 21], [10, 18]);
});
room("p2", "prison", 1, 2, 2, 1, "쇠창살 복도", (b) => {
  b.B(20, 13, 4, 2); b.B(24, 11, 3, 4); b.P(30, 10, 7); b.P(40, 7, 9); b.B(52, 12, 3, 3); b.P(57, 9, 8);
  b.F("skeleton", 14); b.F("jailer", 36); b.F("bonearcher", 42, 6); b.F("skeleton", 46); b.F("bonearcher", 61, 8); b.F("skeleton", 66); b.C(47, 6); b.POT(17, 49, 72, [59, 8]);
});
room("p3", "prison", 3, 2, 1, 2, "끝없는 계단", (b) => {
  b.P(18, 16, 10); b.P(9, 20, 8); b.P(24, 24, 8); b.P(12, 28, 8); b.S(23, 9);
  b.F("bat", 20, 8); b.F("bat", 14, 22); b.F("bonearcher", 28, 23); b.F("skeleton", 8); b.POT(4, [11, 19]);
});
room("p4", "prison", 1, 3, 2, 1, "가시 복도", (b) => {
  b.PIT(12, 6); b.PIT(25, 8); b.PIT(42, 9); b.PIT(59, 7); b.P(28, 11, 3); b.P(45, 11, 3); b.P(68, 11, 4); b.P(60, 7, 6);
  b.F("bat", 20, 6); b.F("bat", 46, 5); b.F("skeleton", 37); b.F("bonearcher", 55); b.F("bat", 66, 5); b.C(62, 6); b.POT(21, 38, 54, 74);
});
room("p5", "prison", 0, 3, 1, 1, "감옥의 쉼터", (b) => { b.T("rest", 30); b.P(24, 11, 7); b.P(10, 8, 7); b.P(16, 5, 9); b.D("barrel", 6); b.D("crate", 9); }, { rest: true });
room("p6", "prison", -1, 2, 1, 1, "간수들의 방", (b) => { b.P(7, 11, 7); b.P(26, 11, 7); b.P(16, 7, 8); b.ARENA(["skeleton", "bat", "skeleton", "bonearcher"], ["skeleton", "bat", "jailer", "bat", "skeleton"], ["bat", "jailer*", "bonearcher"]); });
room("p7", "prison", -2, 2, 1, 1, "숨겨진 감방", (b) => { b.B(18, 2, 3, 9); b.CR(18, 11, 3, 4); b.C(9, undefined, 1); b.F("skeleton", 28); b.F("skeleton", 33); b.POT(5, 13, 15, 24, 36); });
room("p8", "prison", 0, 4, 2, 1, "뼈 창고", (b) => {
  b.P(25, 11, 6); b.P(11, 8, 7); b.P(16, 5, 9); b.B(40, 12, 9, 3); b.P(52, 9, 7); b.B(62, 13, 5, 2);
  b.F("skeleton", 30); b.F("bonearcher", 45, 11); b.F("jailer", 56); b.F("bat", 50, 5); b.F("skeleton", 70); b.F("bonearcher", 55, 8); b.POT(6, 34, 42, 64, 73);
});
room("p9", "prison", 2, 4, 1, 1, "간수장의 문 앞", (b) => { b.B(16, 13, 8, 2); b.F("jailer", 24); b.F("jailer", 30); b.F("bonearcher", 20, 12); b.POT(7, 10, 34); });
room("p10", "prison", -1, 3, 1, 2, "버려진 우물", (b) => {
  b.P(24, 29, 8); b.P(11, 25, 8); b.P(24, 21, 7); b.P(12, 18, 7); b.P(25, 16, 7); b.P(6, 11, 7); b.C(8, 10); b.P(17, 13, 4);
  b.F("bat", 16, 14); b.F("bat", 26, 26); b.F("skeleton", 12); b.F("skeleton", 28, 28); b.POT(5, 9, 33);
});
room("pb", "prison", 3, 4, 2, 1, "간수장의 방", (b) => { b.P(12, 11, 7); b.P(61, 11, 7); b.T("boss", 54, undefined, { who: "warden" }); }, { boss: "warden" });
room("x1", "prison", 4, 2, 1, 1, "무너진 길", (b) => { b.P(9, 11, 6); b.P(24, 8, 7); b.P(15, 5, 8); b.S(22, 9); b.F("mushroom", 13); b.F("bat", 28, 5); b.C(35); b.POT(5); });
room("x2", "library", -1, 1, 1, 1, "비밀 계단", (b) => { b.P(24, 11, 7); b.P(10, 8, 8); b.P(16, 5, 9); b.F("ink", 14); b.F("bat", 30, 6); b.POT(5, 8, [12, 7], [27, 10]); });

// ---- 달빛 정원 ----
const OUT = { open: true };
room("g1", "garden", 2, 0, 2, 1, "정원 입구", (b) => {
  b.B(18, 13, 5, 2); b.P(27, 11, 7); b.P(37, 8, 9); b.B(52, 12, 6, 3);
  b.F("thornwolf", 32); b.F("flower", 55, 11); b.F("hornet", 46, 5); b.F("mushroom", 66); b.F("mushroom", 42); b.C(44, 7); b.D("fountain", 68); b.POT(12, 48, 74);
}, OUT);
room("g2", "garden", 4, -1, 1, 2, "덩굴 담", (b) => {
  b.P(8, 29, 7); b.P(20, 26, 8); b.P(8, 22, 8); b.P(23, 19, 8); b.P(11, 15, 8); b.P(7, 11, 7); b.P(20, 8, 7); b.C(24, 7);
  b.F("hornet", 16, 17); b.F("hornet", 28, 8); b.F("flower", 27, 18); b.F("mushroom", 26); b.F("flower", 11, 21); b.POT(4, [10, 10]);
}, OUT);
room("g3", "garden", 5, -1, 2, 1, "하늘 정원", (b) => {
  b.PIT(13, 9); b.P(16, 11, 4); b.PIT(33, 14); b.SP(31); b.P(37, 9, 6); b.B(52, 12, 5, 3); b.P(61, 9, 7); b.C(39, 8);
  b.F("hornet", 24, 6); b.F("hornet", 46, 5); b.F("thornwolf", 28); b.F("mushroom", 64); b.F("flower", 54, 11); b.F("hornet", 66, 5); b.POT(26, 50, 72);
}, OUT);
room("g4", "garden", 7, -1, 1, 2, "버섯 기둥", (b) => {
  b.SP(8); b.P(24, 28, 8); b.P(6, 24, 7); b.P(14, 20, 9); b.SP(29, 27); b.P(26, 18, 5); b.P(10, 11, 6); b.P(24, 10, 6); b.P(10, 17, 4);
  b.F("mushroom", 30); b.F("hornet", 20, 12); b.F("hornet", 12, 27); b.F("mushroom", 18, 19); b.POT(35, [8, 23]);
}, OUT);
room("g5", "garden", 5, 0, 1, 1, "장미 쉼터", (b) => { b.T("rest", 28); b.D("rosebush", 7); b.D("rosebush", 35); b.D("lamppost", 14); }, { open: true, roof: true, rest: true });
room("g6", "garden", 6, 0, 1, 1, "가시나무 뜰", (b) => { b.P(7, 11, 7); b.P(26, 11, 7); b.ARENA(["thornwolf", "hornet", "hornet", "thornwolf"], ["thornwolf", "mushroom", "hornet", "mushroom", "hornet", "thornwolf"], ["hornet", "thornwolf*", "mushroom"]); }, { open: true, roof: true });
room("g7", "garden", 5, 1, 2, 1, "땅속 온실", (b) => {
  b.P(25, 11, 6); b.P(11, 8, 7); b.P(16, 5, 9); b.S(35, 6); b.P(36, 11, 4); b.PIT(47, 11); b.P(50, 11, 5); b.B(66, 13, 5, 2);
  b.F("flower", 43); b.F("mushroom", 61); b.F("thornwolf", 72); b.F("hornet", 54, 6); b.F("mushroom", 30); b.F("flower", 68, 12); b.POT(6, 33, 63);
});
room("g8", "garden", 4, 1, 1, 1, "잊힌 꽃방", (b) => { b.B(36, 2, 2, 9); b.CR(36, 11, 2, 4); b.C(8, undefined, 1); b.POT(12, 15, 30); b.P(24, 11, 6); b.D("rosebush", 30); });
room("g9", "garden", 7, 1, 1, 1, "독꽃밭", (b) => { b.P(24, 11, 7); b.P(10, 8, 8); b.P(16, 5, 9); b.F("flower", 12); b.F("flower", 27, 10); b.F("hornet", 30, 5); b.F("mushroom", 30); b.C(35); b.POT(6); });
room("g10", "garden", 8, -1, 1, 1, "가시 시험", (b) => { b.S(9, 21); b.P(8, 12, 3); b.P(14, 9, 3); b.P(20, 11, 3); b.P(26, 8, 3); b.C(35, undefined, 1); b.F("hornet", 17, 5); b.F("hornet", 28, 4); b.POT(33); }, OUT);
room("gb", "garden", 8, 0, 2, 1, "덩굴 괴물의 뜰", (b) => { b.P(12, 11, 8); b.P(35, 10, 8); b.P(60, 11, 8); b.T("boss", 58, undefined, { who: "vine" }); }, { open: true, roof: true, boss: "vine" });

// ---- 금지된 도서관 ----
room("l1", "library", -2, -1, 2, 1, "도서관 입구", (b) => {
  b.P(24, 11, 7); b.P(33, 8, 8); b.B(12, 12, 5, 3); b.P(46, 10, 6);
  b.F("book", 48, 6); b.F("candle", 40); b.F("librarian", 26, 6); b.F("book", 14, 6); b.F("ink", 22); b.C(38, 7); b.POT(6, 9, 52, 72); b.D("desk", 66);
});
room("l2", "library", -3, -2, 1, 2, "높은 책장", (b) => {
  b.P(24, 29, 8); b.P(10, 26, 8); b.P(23, 22, 8); b.P(9, 19, 8); b.P(20, 15, 8); b.P(9, 11, 7); b.P(24, 9, 7); b.P(15, 5, 8);
  b.F("book", 14, 14); b.F("book", 30, 24); b.F("librarian", 18, 8); b.F("ink", 28); b.F("candle", 14, 25); b.POT(5, 35, [26, 8]);
});
room("l3", "library", -5, -1, 2, 1, "촛불 복도", (b) => {
  b.B(12, 12, 4, 3); b.B(16, 9, 4, 6); b.P(24, 6, 6); b.B(34, 12, 10, 3); b.PIT(50, 9); b.P(53, 10, 4);
  b.F("candle", 26); b.F("candle", 38, 11); b.F("librarian", 46, 6); b.F("book", 60, 6); b.F("candle", 66); b.F("ink", 72); b.C(26, 5); b.POT(6, 22, 47, 62);
});
room("l4", "library", -4, -2, 1, 1, "조용한 서재", (b) => { b.T("rest", 30); b.P(25, 11, 6); b.P(11, 8, 7); b.P(16, 5, 9); b.D("globe", 7); b.D("bookpile", 10); }, { rest: true });
room("l5", "library", -5, -2, 1, 1, "날뛰는 책들", (b) => { b.P(7, 11, 7); b.P(26, 11, 7); b.P(16, 7, 8); b.ARENA(["candle", "book", "ink", "book", "candle"], ["ink", "book", "librarian", "book", "ink", "candle"], ["book", "librarian*", "candle"]); });
room("l6", "library", -6, -2, 1, 2, "책 두레박", (b) => {
  b.L(7, 31, 4, 7, 18, 5); b.P(24, 28, 8); b.P(13, 24, 7); b.P(25, 20, 7); b.P(14, 16, 10); b.P(25, 11, 6); b.P(10, 8, 8); b.P(16, 5, 9);
  b.F("ink", 28); b.F("book", 20, 12); b.F("book", 14, 21); b.F("librarian", 28, 6); b.F("candle", 18, 15); b.POT(35, [12, 7]);
});
room("l7", "library", -6, -3, 2, 1, "별 보는 회랑", (b) => {
  b.P(28, 11, 7); b.P(37, 8, 9); b.B(52, 12, 6, 3); b.P(61, 9, 7);
  b.F("librarian", 32, 6); b.F("candle", 44); b.F("book", 48, 5); b.F("ink", 55, 11); b.F("librarian", 64, 5); b.F("candle", 10); b.C(43, 7); b.POT(6, 26, 60, 74); b.D("globe", 70);
});
room("l8", "library", -4, -3, 1, 1, "어지러운 연구실", (b) => { b.D("desk", 11); b.D("bookpile", 30); b.F("ink", 13); b.F("candle", 27); b.F("book", 22, 5); b.B(36, 2, 2, 9); b.CR(36, 11, 2, 4); b.POT(6, 33); b.P(7, 11, 6); b.P(27, 10, 6); });
room("l9", "library", -3, -3, 1, 1, "숨겨진 서고", (b) => { b.C(29, undefined, 1); b.POT(8, 12, 33, 35); b.D("bookpile", 25); b.D("ladder", 10); });
room("l10", "library", -7, -2, 1, 1, "흔들리는 발판", (b) => { b.S(8, 23); b.L(27, 12, 4, 21, 12, 2.6); b.L(13, 11, 4, 18, 9, 3); b.P(8, 11, 3); b.C(4, undefined, 1); b.F("book", 20, 4); b.F("book", 12, 5); });
room("lb", "library", -8, -3, 2, 1, "미친 마법사의 방", (b) => { b.P(12, 11, 8); b.P(35, 8, 9); b.P(60, 11, 8); b.D("desk", 40); b.D("globe", 47); b.T("boss", 26, undefined, { who: "wizard" }); }, { boss: "wizard" });

// ---- 왕의 탑 ----
room("t1", "tower", 0, -2, 1, 2, "탑의 바닥", (b) => {
  b.P(7, 29, 8); b.P(23, 26, 8); b.P(9, 22, 8); b.P(22, 19, 9); b.P(8, 15, 9); b.P(21, 11, 8); b.C(12, 14);
  b.F("gargoyle", 26, 25); b.F("gargoyle", 12, 21); b.F("royal", 30); b.F("courtmage", 24, 10); b.POT(5, 34, [24, 18]);
});
room("t2", "tower", 1, -2, 2, 1, "근위대 회랑", (b) => {
  b.B(20, 12, 4, 3); b.P(28, 9, 9); b.B(42, 12, 4, 3); b.P(52, 9, 9); b.B(66, 13, 5, 2);
  b.F("royal", 15); b.F("lancer", 34); b.F("courtmage", 32, 8); b.F("royal", 50); b.F("gargoyle", 56, 8); b.F("lancer", 62); b.F("courtmage", 68, 12); b.POT(7, 26, 48, 74);
});
room("t3", "tower", 3, -3, 1, 2, "바람 부는 나선 계단", (b) => {
  b.P(23, 29, 8); b.P(9, 26, 8); b.P(23, 22, 8); b.L(10, 21, 4, 10, 15, 3.4); b.P(18, 15, 8); b.P(28, 11, 6); b.P(12, 9, 8); b.P(17, 5, 8);
  b.F("gargoyle", 26, 28); b.F("gargoyle", 12, 25); b.F("courtmage", 26, 21); b.F("royal", 30); b.F("gargoyle", 22, 14); b.POT(34, [30, 10]);
});
room("t4", "tower", 1, -3, 2, 1, "왕의 마지막 시험", (b) => { b.P(14, 11, 8); b.P(36, 9, 9); b.P(58, 11, 8); b.ARENA(["royal", "courtmage", "gargoyle", "royal"], ["lancer", "gargoyle", "courtmage", "royal", "lancer"], ["royal", "gargoyle", "lancer*", "courtmage", "royal"]); });
room("t5", "tower", 0, -3, 1, 1, "왕좌 아래 쉼터", (b) => { b.T("rest", 30); b.P(25, 11, 6); b.P(11, 8, 7); b.P(16, 5, 9); b.D("statue", 7); }, { rest: true });
room("tb", "tower", 0, -4, 2, 1, "왕좌의 방", (b) => { b.P(28, 11, 7); b.P(60, 11, 7); b.D("throne", 72); b.T("boss", 66, undefined, { who: "king" }); for (const x of [30, 48, 64]) b.D("stained", x, 7); }, { boss: "king" });
room("ts", "tower", 3, -4, 1, 1, "왕의 보물 창고", (b) => { b.C(31, undefined, 1); b.POT(7, 9, 11, 27, 34, 36); b.D("crates", 5); b.D("armor", 14); });

for (const l of ["gate e1 8", "e1 hall", "e1 l1", "e1 x2", "hall h2", "hall g1", "hall p1", "hall t1", "p1 p2", "p1 p5", "p1 p6", "p1 x2", "p6 p7", "p2 p3", "p3 p4", "p3 x1", "p4 p5", "p5 p8", "p5 p10", "p10 p8", "p8 p9", "p9 pb", "x1 g8",
  "g1 g2", "g2 g3", "g2 g5", "g3 g4", "g4 g6", "g4 g10", "g4 g9", "g4 gb", "g5 g6", "g5 g7", "g7 g8", "g7 g9",
  "l1 l2", "l2 l3", "l2 l4", "l2 l9", "l3 l6", "l4 l5", "l4 l8", "l5 l6", "l6 l7", "l6 l10", "l7 l8", "l7 lb", "l8 l9",
  "t1 t2", "t2 t3", "t3 t4", "t3 ts", "t4 t5", "t5 tb"]) link(...l.split(" "));

const BOSS_ROOMS = { warden: "pb", vine: "gb", wizard: "lb", king: "tb" };
const RESTS = ["hall", "p5", "g5", "l4", "t5"];
const CASTLE = Object.values(ROOMS).filter((r) => r.area !== "gate" && r.area !== "lobby"); // 성 안의 방들
const CHEST_TOTAL = CASTLE.reduce((n, r) => n + r.things.filter((t) => t.kind === "chest").length + (r.waves ? 1 : 0), 0);
