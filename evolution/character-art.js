// 캐릭터 도트 그림. 좌표는 발 가운데 (24, 39), 키 약 36을 기준으로 잡고 Painter가 점으로 찍는다.
// look: { tier 0~5, cloth 옷 색, trim 장식 색, metal 갑옷 색, glow 마법 빛, weapon, crown, wing, plain 진화 장식을 달지 않는지 }

const GLOWS = {
  red: "fire", crimson: "crimson", orange: "fire", gold: "gold", purple: "purple", green: "green", teal: "teal",
  ice: "ice", blue: "ice", black: "violet", brown: "gold", pink: "pink", soul: "soul",
};

function lookOf({ character, tier, path = [] }) {
  const top = path.length ? TREES[character.id][path[0]].look : character;
  return {
    tier,
    cloth: RAMPS[top.cloth],
    trim: path[1] === 1 ? RAMPS.steel : RAMPS.gold, // 3차에서 고른 쪽에 따라 장식이 금이나 은이 된다
    metal: tier >= 4 ? ["#ffffff", "#e6ecf5", "#a9b4c8", "#626d84"] : tier >= 1 ? ["#ffffff", "#d3dde8", "#97a5b8", "#586478"] : RAMPS.steel,
    glow: RAMPS[GLOWS[top.cloth]],
    weapon: top.weapon,
    crown: tier >= 4 ? path[2] : null, // 4차: 후광 또는 왕관
    wing: tier >= 5 ? path[3] : null, // 5차: 흰 날개 또는 옷 색 날개
    plain: Boolean(character.lives), // 환생자는 진화하지 않는다
  };
}

function paintWings(p, L, b) {
  if (L.wing === null) return;
  const ramp = L.wing === 0 ? RAMPS.white : L.cloth;
  for (const side of [-1, 1]) {
    const X = (d) => 24 + side * d;
    p.part(ramp[3], (q) => {
      q.polygon([[X(5), 22 + b], [X(10), 9 + b], [X(17), 1 + b], [X(23), -1 + b], [X(22), 7 + b], [X(24), 10 + b], [X(20), 14 + b], [X(21), 18 + b], [X(16), 21 + b], [X(16), 26 + b], [X(9), 27 + b]], ramp);
      q.line(X(8), 21 + b, X(20), 3 + b, 1, ramp[2]).line(X(9), 23 + b, X(21), 10 + b, 1, ramp[2]).line(X(10), 25 + b, X(18), 17 + b, 1, ramp[2]);
    });
  }
}

function paintCrown(p, L, b, top = 2) {
  if (L.tier === 1 || L.tier === 2) {
    for (const x of [16, 32]) p.part(L.trim[3], (q) => q.ellipse(x, 20 + b, 2.6, 2.2, L.trim));
  }
  if (L.tier >= 3) {
    for (const x of [15.6, 32.4]) p.part(L.glow[3], (q) => q.polygon([[x, 16.6 + b], [x + 2.4, 19.4 + b], [x, 22.4 + b], [x - 2.4, 19.4 + b]], L.glow));
  }
  if (L.crown === 0) {
    p.part(RAMPS.gold[3], (q) => {
      q.ellipse(24, top - 4 + b, 8, 2.4, RAMPS.gold);
    });
    p.ellipse(24, top - 4 + b, 5.6, 1, "#fff7cf");
  } else if (L.crown === 1) {
    p.part(RAMPS.gold[3], (q) => {
      q.polygon([[18, top + 3 + b], [17, top - 4 + b], [20.6, top - 0.6 + b], [24, top - 6 + b], [27.4, top - 0.6 + b], [31, top - 4 + b], [30, top + 3 + b]], RAMPS.gold);
      q.dot(23.4, top + b, L.glow[1], 2, 2);
    });
  }
}

function paintLegs(p, ramp, boots, xs = [20.5, 27]) {
  for (const x of xs) {
    p.part(boots[3], (q) => {
      q.polygon([[x - 2.6, 29], [x + 2.6, 29], [x + 2.2, 35], [x - 2.2, 35]], ramp);
      q.polygon([[x - 2.8, 33.6], [x + 2.8, 33.6], [x + 4.3, 39], [x - 2.8, 39]], boots);
      q.line(x - 2.4, 34, x + 2.4, 34, 1, boots[0]);
    });
  }
}

function paintEyes(p, b, color = "#2b3340", y = 11.6) {
  p.dot(24.6, y + b, "#ffffff", 2, 3).dot(25.6, y + b, color, 1, 3);
  p.dot(29, y + b, "#ffffff", 1, 3).dot(30, y + b, color, 1, 3);
}

function paintFace(p, b, ramp = RAMPS.skin) {
  p.part(ramp[3], (q) => q.ellipse(25.4, 12 + b, 6.6, 6.2, ramp));
  p.dot(26.6, 16.4 + b, "#a55a48", 2, 1).dots("#f0a18a", [23.4, 15.4 + b], [30.6, 15.4 + b]);
}

// 손에서 칼끝까지 이어지는 날붙이
function paintBlade(p, hand, tip, { width = 1.9, ramp, trim, guard = 4, grip = 4 }) {
  const reach = Math.hypot(tip[0] - hand[0], tip[1] - hand[1]);
  const [ux, uy] = [(tip[0] - hand[0]) / reach, (tip[1] - hand[1]) / reach];
  const at = (d, side = 0) => [hand[0] + ux * d - uy * side, hand[1] + uy * d + ux * side];
  p.part(ramp[3], (q) => {
    q.polygon([at(2.6, -width), at(reach - 3, -width * 0.9), at(reach), at(reach - 3, width * 0.9), at(2.6, width)], [ramp[0], ramp[1], ramp[1], ramp[2]]);
    if (width > 1.4) q.line(...at(4), ...at(reach - 4), 1, ramp[2]);
  });
  p.part(trim[3], (q) => {
    q.line(...at(-grip), ...at(1), 1.8, RAMPS.wood).line(...at(2.2, -guard), ...at(2.2, guard), 1.9, trim).ellipse(...at(-grip - 0.6), 1.4, 1.4, trim);
  });
}

const bladeRamp = (L) => (L.tier >= 2 ? [L.glow[0], L.glow[0], L.glow[1], L.glow[3]] : ["#ffffff", "#dfe8ee", "#9fb0bd", "#5b6976"]);

function paintStaff(p, L, x, lift, shape = "fork") {
  p.part(RAMPS.wood[3], (q) => {
    q.line(x, 38 + lift, x, 10 + lift, 2.2, RAMPS.wood).dot(x - 1, 14 + lift, L.trim[1], 2, 2);
    if (shape === "fork") {
      q.line(x, 11 + lift, x - 4, 7 + lift, 1.8, RAMPS.wood).line(x - 4, 7 + lift, x - 3.4, 2 + lift, 1.6, RAMPS.wood);
      q.line(x, 11 + lift, x + 4, 7 + lift, 1.8, RAMPS.wood).line(x + 4, 7 + lift, x + 3.4, 2 + lift, 1.6, RAMPS.wood);
    }
  });
  if (shape === "ring") {
    p.part(L.trim[3], (q) => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const c = ((i + 1) / 16) * Math.PI * 2;
        q.line(x + Math.cos(a) * 4.6, 5 + lift + Math.sin(a) * 4.6, x + Math.cos(c) * 4.6, 5 + lift + Math.sin(c) * 4.6, 1.5, L.trim);
      }
    });
  }
  p.part(L.glow[3], (q) => q.polygon([[x, 0.4 + lift], [x + 2.8, 4.4 + lift], [x, 8.8 + lift], [x - 2.8, 4.4 + lift]], ["#ffffff", L.glow[0], L.glow[1], L.glow[2]]));
}

function paintKnight(p, L, { b, attacking }) {
  const { gold, blue, leather } = RAMPS;
  const { cloth, metal, trim } = L;
  const helmet = L.tier >= 2 ? trim : metal;
  // 망토
  p.part(cloth[3], (q) => {
    q.polygon([[17, 19 + b], [30, 19 + b], [30, 34], [26, 37], [21, 35], [16, 38], [10, 36], [13, 27]], cloth);
    q.line(15, 25, 13, 36, 1, cloth[3]).line(19, 26, 18, 35, 1, cloth[2]);
    if (L.tier) q.line(11, 35, 16, 37, 1, trim[1]).line(16, 37, 21, 34, 1, trim[1]);
  });
  for (const x of [20, 27.5]) {
    p.part(metal[3], (q) => {
      q.polygon([[x - 2.8, 29], [x + 2.8, 29], [x + 2.4, 37], [x - 2.4, 37]], metal).ellipse(x, 32, 2.6, 2, metal);
      q.polygon([[x - 3, 36], [x + 3, 36], [x + 4.4, 39], [x - 3, 39]], leather);
    });
  }
  // 갑옷과 겉옷
  p.part(metal[3], (q) => {
    q.polygon([[16, 19 + b], [32, 19 + b], [30.5, 31], [17.5, 31]], metal);
    q.polygon([[20.5, 20 + b], [28, 20 + b], [28.5, 34], [24.3, 36], [20, 34]], cloth);
    q.line(20.5, 21 + b, 20, 34, 1, trim[1]).line(28, 21 + b, 28.5, 34, 1, trim[2]);
    q.line(17, 28.5, 31, 28.5, 2, leather).dot(23, 27.6, trim[0], 3, 2);
    q.polygon([[24.3, 21.5 + b], [26.4, 23.8 + b], [24.3, 26.4 + b], [22.2, 23.8 + b]], trim);
  });
  // 깃털
  p.part(cloth[3], (q) => {
    q.ellipse(23, 2 + b, 4, 3, cloth).ellipse(18.5, 3 + b, 4, 2.8, cloth).ellipse(14.5, 6 + b, 2.8, 3.2, cloth);
    q.line(24, 3 + b, 17, 3 + b, 1, cloth[2]).line(17, 3 + b, 14, 8 + b, 1, cloth[2]);
  });
  // 투구
  p.part(helmet[3], (q) => {
    q.ellipse(24, 11 + b, 7.8, 7.8, helmet);
    q.polygon([[16.4, 11 + b], [31.6, 11 + b], [30.6, 17.5 + b], [27, 19 + b], [18, 18.5 + b]], helmet);
    q.line(24.5, 4 + b, 26, 10 + b, 1.4, L.tier >= 2 ? cloth[1] : gold[1]);
    q.polygon([[19.5, 10 + b], [32, 10 + b], [31.6, 13 + b], [20.5, 13 + b]], "#15161c").line(19, 9.2 + b, 32, 9.2 + b, 1, L.tier >= 2 ? helmet[0] : trim[1]);
    q.dots(L.tier >= 2 ? L.glow[0] : "#ffe9a8", [23.5, 11 + b], [28.5, 11 + b]);
    q.dots("#2a2d36", [23, 15 + b], [25.3, 15 + b], [27.6, 15 + b], [24.2, 16.8 + b], [26.5, 16.8 + b]);
  });
  if (L.tier >= 1) {
    for (const [root, tip] of [[17, 10], [28.5, 36]]) {
      p.part(gold[3], (q) => q.polygon([[root, 10 + b], [tip, 2 + b], [tip + (root - tip) * 0.18, 8 + b], [root, 13.5 + b]], RAMPS.white).line(root, 11.5 + b, tip + (root - tip) * 0.25, 6 + b, 1, gold[1]));
    }
  }
  for (const x of [15.5, 32.5]) p.part(metal[3], (q) => q.ellipse(x, 21 + b, 4, 3.6, L.tier >= 2 ? trim : metal).line(x - 3, 23 + b, x + 3, 23 + b, 1, trim[1]));
  // 무기
  const hand = attacking ? [40, 25] : [37, 27 + b];
  p.part(metal[3], (q) => q.line(33, 22 + b, hand[0] - 1, hand[1], 3.6, metal));
  const ramp = bladeRamp(L);
  if (L.weapon === "rapier") paintBlade(p, hand, attacking ? [62, 23] : [43, 0 + b], { width: 1.1, ramp, trim, guard: 3 });
  else if (L.weapon === "great") paintBlade(p, hand, attacking ? [61, 21] : [45, -3 + b], { width: 3.4, ramp, trim, guard: 5.4, grip: 6 });
  else if (L.weapon === "spear") {
    const [from, to] = attacking ? [[24, 27], [61, 23.6]] : [[35, 39], [40.6, 1 + b]];
    p.part(RAMPS.wood[3], (q) => q.line(...from, ...to, 1.8, RAMPS.wood));
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const at = (d, s) => [to[0] + Math.cos(angle) * d - Math.sin(angle) * s, to[1] + Math.sin(angle) * d + Math.cos(angle) * s];
    p.part(ramp[3], (q) => q.polygon([at(3, 0), at(-3, 3), at(-7, 0), at(-3, -3)], ramp));
  } else paintBlade(p, hand, attacking ? [60, 22] : [41, 3 + b], { ramp, trim });
  p.part(metal[3], (q) => q.ellipse(...hand, 2.4, 2.3, metal));
  // 방패
  if (L.weapon === "sword" || L.weapon === "spear") {
    p.part(OUTLINE, (q) => {
      const y = 20 + b;
      q.polygon([[5, y], [18, y], [18, y + 8.5], [11.5, y + 16.5], [5, y + 8.5]], trim);
      q.polygon([[6.6, y + 1.6], [16.4, y + 1.6], [16.4, y + 8], [11.5, y + 14.4], [6.6, y + 8]], L.tier >= 2 ? cloth : blue);
      q.line(11.5, y + 3, 11.5, y + 12, 1.6, trim[0]).line(8, y + 6, 15, y + 6, 1.6, trim[0]);
    });
  } else {
    p.part(metal[3], (q) => q.line(16, 22 + b, 13, 28 + b, 3.6, metal).ellipse(13, 29 + b, 2.3, 2.2, metal));
  }
}

function paintArcher(p, L, { b, attacking }) {
  const { leather, skin, wood, gold } = RAMPS;
  const hood = L.cloth;
  const tunic = L.tier >= 1 ? ["#ffffff", "#d5e3f2", "#9bb1cc", "#5b7090"] : ["#f6e6bd", "#d9bf86", "#a98c58", "#6b5532"];
  const bow = L.tier >= 2 ? L.trim : L.tier === 1 ? gold : wood;
  const big = L.weapon === "longbow" ? 4 : 0;
  p.part(hood[3], (q) => {
    q.polygon([[17, 18 + b], [29, 18 + b], [28, 32], [23, 34], [18, 32], [13, 35], [13.5, 26]], hood).line(17, 24, 15, 33, 1, hood[3]);
  });
  p.part(leather[3], (q) => {
    q.polygon([[8, 16 + b], [14, 14 + b], [19, 29 + b], [14, 31 + b]], leather).line(9, 18 + b, 15, 16 + b, 1.4, gold[2]);
  });
  for (const [x, y] of [[7, 10], [9.7, 8.4], [12.4, 9.3]]) {
    p.part(OUTLINE, (q) => q.line(x + 1.6, 16 + b, x + 0.4, y + 3 + b, 1, wood[1]).polygon([[x - 1.2, y + b], [x + 1.4, y - 1 + b], [x + 2, y + 3.5 + b], [x - 0.4, y + 4 + b]], L.tier >= 2 ? L.glow : RAMPS.red));
  }
  paintLegs(p, ["#9a8264", "#75604a", "#544233", "#33271d"], leather);
  p.part(tunic[3], (q) => {
    q.polygon([[18, 18 + b], [30, 18 + b], [31, 31], [28, 33], [24, 31.5], [20, 33], [17, 31]], tunic);
    q.line(17.5, 27, 30.5, 27, 2, leather).dot(23, 26, gold[0], 3, 2).line(19, 19 + b, 29, 26, 1.6, leather);
    if (L.tier) q.line(18, 30.5, 30, 30.5, 1, L.trim[1]);
  });
  p.part(hood[3], (q) => {
    q.ellipse(24, 11 + b, 8.6, 8.6, hood).polygon([[16, 8 + b], [11, 9 + b], [15.6, 16 + b]], hood);
    q.polygon([[16, 14 + b], [32, 14 + b], [30, 20.5 + b], [18, 20.5 + b]], hood).line(18, 5 + b, 16.5, 14 + b, 1, hood[2]);
  });
  p.part(hood[3], (q) => q.ellipse(26, 12 + b, 5.6, 5.4, skin));
  p.polygon([[20.4, 9.6 + b], [23, 6.6 + b], [30.5, 7 + b], [31, 9.4 + b], [27, 8.6 + b], [24, 11 + b], [21, 13.6 + b]], L.tier ? ["#fff3c4", "#f0d27a", "#c79f47", "#8a6a28"] : RAMPS.brown);
  paintEyes(p, b, "#2b3b2a");
  p.dot(26.6, 16.2 + b, "#a55a48", 2, 1);
  if (L.tier) p.part(OUTLINE, (q) => q.polygon([[17, 6 + b], [9, -2 + b], [15, 0 + b], [20, 4 + b]], RAMPS.white));
  const pull = attacking ? 36 : 30.5;
  const ends = [[36, 9 - big + b], [36, 37 + b]];
  p.line(...ends[0], pull, 23 + b, 0.8, "#eef2f2").line(...ends[1], pull, 23 + b, 0.8, "#eef2f2");
  p.part(bow[3], (q) => {
    let from = ends[0];
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      const to = [36 + Math.sin(t * Math.PI) * 7, ends[0][1] + (ends[1][1] - ends[0][1]) * t];
      q.line(...from, ...to, big ? 2.8 : 2.1, bow);
      from = to;
    }
    q.line(42.6, 20.5 + b, 42.6, 25.5 + b, 2.6, leather);
  });
  p.part(tunic[3], (q) => q.line(29.5, 21 + b, 39, 23 + b, 3.2, tunic).line(36, 22.6 + b, 39.5, 23 + b, 3.4, leather));
  p.part(skin[3], (q) => q.ellipse(42, 23 + b, 2, 2.1, skin));
  if (!attacking) {
    p.part(OUTLINE, (q) => q.line(30, 22.4 + b, 47, 22.4 + b, 1, wood[0]).polygon([[46, 20.2 + b], [51, 22.6 + b], [46, 25 + b]], L.tier >= 2 ? ["#ffffff", ...L.glow] : RAMPS.steel));
  }
  p.part(tunic[3], (q) => q.line(19.5, 21 + b, pull - 5, 26 + b, 3.2, tunic).line(pull - 5, 26 + b, pull - 1, 23.5 + b, 3, leather));
  p.part(skin[3], (q) => q.ellipse(pull, 23.2 + b, 1.9, 1.9, skin));
}

function paintMage(p, L, { b, attacking }) {
  const { skin, gold, white, wood } = RAMPS;
  const robe = L.cloth;
  const lining = L.glow;
  p.part(robe[3], (q) => {
    q.polygon([[18.5, 19 + b], [30, 19 + b], [33, 30], [35.5, 39], [12.5, 39], [15.5, 30]], robe);
    q.polygon([[22.6, 20 + b], [26.4, 20 + b], [28.6, 39], [20.6, 39]], lining);
    q.line(22.4, 21 + b, 20.4, 38, 1, L.trim[1]).line(26.8, 21 + b, 28.8, 38, 1, L.trim[2]);
    q.line(13.2, 37.6, 20, 37.6, 1.4, L.trim[1]).line(29, 37.6, 35, 37.6, 1.4, L.trim[2]);
    q.line(17, 29, 16, 36, 1, robe[2]).line(31.4, 28, 32.6, 36, 1, robe[3]);
    q.line(17, 28, 31.6, 28, 2, wood).dot(23, 27, gold[0], 3, 3);
    if (L.tier >= 1) q.dots(gold[0], [16, 33], [18, 35], [31, 32], [33, 35]);
  });
  p.part(OUTLINE, (q) => {
    q.polygon([[9, 24 + b], [17, 23 + b], [18, 32 + b], [10, 33 + b]], L.tier >= 1 ? RAMPS.red : RAMPS.green).line(10.4, 33 + b, 17.6, 32 + b, 1, white[1]).dot(12.6, 27 + b, gold[1], 3, 3);
  });
  p.part(robe[3], (q) => q.line(19, 21.5 + b, 14.5, 28 + b, 4.4, robe));
  p.part(skin[3], (q) => q.ellipse(14, 30 + b, 1.9, 1.7, skin));
  p.part(skin[3], (q) => q.ellipse(25, 14 + b, 6, 5.4, skin));
  p.part(white[3], (q) => {
    q.polygon([[18.6, 14 + b], [21.4, 16.6 + b], [30, 16.6 + b], [31.4, 14 + b], [31, 20 + b], [28, 25 + b], [26, 29 + b], [23, 25 + b], [19.6, 20.5 + b]], white);
    q.line(23, 19 + b, 24.6, 26 + b, 1, white[2]).line(27.6, 19 + b, 26.6, 25 + b, 1, white[2]);
  });
  p.ellipse(27, 15.4 + b, 1.6, 1.4, skin);
  p.dot(23.4, 12.8 + b, "#ffffff", 2, 2).dot(24.4, 12.8 + b, "#22304a", 1, 2).dot(28.4, 12.8 + b, "#ffffff", 1, 2).dot(29.4, 12.8 + b, "#22304a", 1, 2);
  p.part(robe[3], (q) => {
    q.polygon([[17.4, 9.4 + b], [20, 1 + b], [16.6, -4 + b], [13, -3 + b], [18, -7 + b], [24, -4 + b], [28.4, 2 + b], [32, 9.4 + b]], robe);
    q.line(20.6, 1 + b, 26, 2.6 + b, 1, robe[2]).line(19, -4.6 + b, 22.6, -1 + b, 1, robe[0]);
    q.polygon([[17.6, 5.8 + b], [30.8, 5.8 + b], [31.8, 9 + b], [17, 9 + b]], lining).dot(23.6, 5.8 + b, gold[0], 3, 3);
  });
  p.part(robe[3], (q) => q.ellipse(24.5, 9.8 + b, 12, 2.6, robe).line(14, 10.4 + b, 35, 10.4 + b, 1, L.tier ? L.trim[1] : robe[2]));
  const lift = attacking ? -3 : b;
  const x = attacking ? 40 : 38;
  paintStaff(p, L, x, lift);
  p.part(robe[3], (q) => q.line(30, 21.5 + b, x - 3, 23 + lift, 4.6, robe));
  p.part(skin[3], (q) => q.ellipse(x, 23 + lift, 2, 2.1, skin));
}

function paintRogue(p, L, { b, attacking }) {
  const { leather, skin } = RAMPS;
  const { cloth, trim } = L;
  const ramp = bladeRamp(L);
  // 휘날리는 목도리와 망토
  p.part(cloth[3], (q) => {
    q.polygon([[18, 18 + b], [29, 18 + b], [28, 33], [22, 36], [16, 33], [9, 36], [13, 27]], cloth).line(16, 24, 13, 34, 1, cloth[3]);
  });
  p.part(L.glow[3], (q) => q.polygon([[18, 17 + b], [9, 15 + b], [2, 19 + b], [7, 20 + b], [3, 24 + b], [12, 21 + b], [19, 21 + b]], L.glow));
  // 뒤쪽 손의 단검
  paintBlade(p, [13, 27 + b], attacking ? [3, 31 + b] : [8, 37 + b], { width: 1.3, ramp, trim, guard: 2.4, grip: 2.6 });
  p.part(leather[3], (q) => q.line(18, 21 + b, 13.4, 27 + b, 3.2, leather).ellipse(13, 27.6 + b, 1.9, 1.9, skin));
  paintLegs(p, RAMPS.black, leather, attacking ? [18, 30] : [20.5, 27]);
  p.part(leather[3], (q) => {
    q.polygon([[18, 18 + b], [30, 18 + b], [30, 31], [24, 33], [18, 31]], leather);
    q.line(18.6, 20 + b, 29, 29, 1.6, RAMPS.black).line(18, 28.6, 30, 28.6, 2, RAMPS.black).dot(23, 27.6, trim[0], 3, 2);
    q.dots(trim[1], [21, 22 + b], [24, 24.6 + b], [27, 27 + b]);
  });
  // 두건, 얼굴, 복면
  p.part(cloth[3], (q) => {
    q.ellipse(24, 11 + b, 8.6, 8.4, cloth).polygon([[17, 5 + b], [12, 4 + b], [16, 14 + b]], cloth);
    q.polygon([[16, 13 + b], [32, 13 + b], [30, 20 + b], [18, 20 + b]], cloth).line(18, 5 + b, 16.6, 14 + b, 1, cloth[0]);
  });
  p.part(cloth[3], (q) => q.ellipse(26, 12 + b, 5.6, 4.8, L.tier >= 2 ? ["#4a4458", "#322d40", "#221e2e", "#15121d"] : skin));
  if (L.tier >= 2) p.dot(24, 11.4 + b, L.glow[0], 2, 2).dot(29, 11.4 + b, L.glow[0], 2, 2);
  else paintEyes(p, b, "#2b3340", 10.6);
  p.part(L.glow[3], (q) => q.polygon([[20.4, 14.4 + b], [32, 14.4 + b], [30, 19.6 + b], [22, 19.6 + b]], L.glow));
  // 앞쪽 손의 단검
  const hand = attacking ? [42, 23] : [36, 26 + b];
  p.part(leather[3], (q) => q.line(30, 21 + b, hand[0] - 1, hand[1], 3.2, leather));
  paintBlade(p, hand, attacking ? [57, 21] : [43, 14 + b], { width: 1.5, ramp, trim, guard: 2.6, grip: 2.6 });
  p.part(skin[3], (q) => q.ellipse(...hand, 2, 2, skin));
}

function paintMonk(p, L, { b, attacking }) {
  const { skin, white } = RAMPS;
  const { cloth, trim, glow } = L;
  const hair = L.tier >= 4 ? white : RAMPS.black;
  // 머리띠 꼬리
  p.part(cloth[3], (q) => q.polygon([[18, 8 + b], [9, 5 + b], [5, 9 + b], [11, 9.6 + b], [7, 14 + b], [18, 11 + b]], cloth));
  paintLegs(p, white, RAMPS.black, attacking ? [17, 30] : [20, 27.6]);
  p.part(cloth[3], (q) => {
    q.polygon([[17, 18 + b], [31, 18 + b], [31, 30], [33, 35], [15, 35], [17, 30]], cloth);
    q.polygon([[21, 18 + b], [28, 18 + b], [25, 27 + b]], skin).line(21, 18 + b, 25, 27, 1.4, trim[1]).line(28, 18 + b, 25, 27, 1.4, trim[1]);
    q.line(17, 28.6, 31, 28.6, 2.4, RAMPS.black).line(26, 29, 28, 35, 1.6, RAMPS.black).line(24, 29, 23, 34, 1.6, RAMPS.black);
  });
  if (L.tier >= 2) {
    // 염주
    for (let i = 0; i <= 8; i++) p.ellipse(19 + i * 1.5, 20 + b + Math.sin((i / 8) * Math.PI) * 5.5, 1.2, 1.2, RAMPS.wood);
  }
  p.part(hair[3], (q) => q.ellipse(23.6, 9.4 + b, 8, 7.4, hair).ellipse(23, 1.6 + b, 3, 2.6, hair));
  paintFace(p, b);
  p.part(hair[3], (q) => q.polygon([[18, 8 + b], [22, 4 + b], [31, 5 + b], [31.6, 8 + b], [26, 7.6 + b], [20, 11 + b]], hair));
  p.line(18, 8.8 + b, 32, 8.8 + b, 2, cloth).dot(27, 8.2 + b, trim[0], 2, 2);
  paintEyes(p, b, "#3a2418");
  p.line(23.6, 10.8 + b, 26, 11 + b, 1, hair[2]);
  // 주먹
  const fists = attacking ? [[13, 25 + b], [45, 22]] : [[33, 27 + b], [38, 22 + b]];
  const shoulders = attacking ? [[18, 21 + b], [30, 21 + b]] : [[19, 21 + b], [30, 21 + b]];
  fists.forEach(([x, y], i) => {
    p.part(skin[3], (q) => q.line(...shoulders[i], x, y, 3.6, skin));
    p.part(cloth[3], (q) => q.line(...shoulders[i], shoulders[i][0] + (x > 24 ? 3 : -2), shoulders[i][1] + 1, 5, cloth));
    p.part(L.tier >= 2 ? glow[3] : skin[3], (q) => q.ellipse(x, y, 3.2, 3, L.tier >= 2 ? glow : skin).line(x + 1.6, y - 1.6, x + 1.6, y + 1.6, 1, L.tier >= 2 ? glow[2] : skin[2]));
  });
  if (attacking) p.line(49, 17, 55, 14, 1.4, glow[0]).line(50, 22, 57, 22, 1.4, glow[0]).line(49, 27, 55, 30, 1.4, glow[0]);
}

function paintHealer(p, L, { b, attacking }) {
  const { skin, white } = RAMPS;
  const { cloth, trim } = L;
  const hair = L.tier >= 3 ? ["#ffffff", "#f3e6c4", "#d1b98a", "#8f7750"] : ["#ffe9a6", "#eec05c", "#b98836", "#74521c"];
  // 긴 머리
  p.part(hair[3], (q) => q.polygon([[17, 8 + b], [31, 8 + b], [32, 20 + b], [30, 28 + b], [25, 25 + b], [19, 30 + b], [14, 27 + b], [15, 16 + b]], hair).line(17, 14 + b, 17, 27 + b, 1, hair[2]));
  p.part(white[3], (q) => {
    q.polygon([[19, 19 + b], [30, 19 + b], [32, 29], [35, 39], [13, 39], [17, 29]], white);
    q.polygon([[22.6, 19 + b], [27, 19 + b], [29, 39], [21, 39]], cloth);
    q.line(13.6, 37.4, 34.4, 37.4, 1.8, trim[1]).line(18, 27.6, 31, 27.6, 1.8, trim).line(17, 30, 16, 36, 1, white[2]).line(31.6, 30, 33, 36, 1, white[2]);
    q.line(25, 30, 25, 35.4, 1.6, trim[0]).line(23, 32, 27, 32, 1.6, trim[0]);
  });
  p.part(cloth[3], (q) => q.polygon([[17.6, 18 + b], [31, 18 + b], [32.4, 23 + b], [25, 21.4 + b], [16.4, 23 + b]], cloth).dot(24, 19 + b, trim[0], 2, 2));
  p.part(hair[3], (q) => q.ellipse(24, 10 + b, 8.2, 8, hair));
  paintFace(p, b);
  paintEyes(p, b, "#2c6a7a");
  p.part(hair[3], (q) => q.polygon([[18.4, 13 + b], [18, 6 + b], [24, 3 + b], [31, 5 + b], [32, 9.4 + b], [28, 7.4 + b], [23, 8 + b], [20.4, 13 + b]], hair));
  p.line(18.4, 6.6 + b, 31.4, 6.6 + b, 1.2, trim[1]).dot(25.6, 5.6 + b, L.glow[0], 2, 3);
  p.part(white[3], (q) => q.line(19, 21 + b, 14.6, 28 + b, 4, white).line(13.4, 27.4 + b, 16, 29.4 + b, 1.2, cloth[1]));
  p.part(skin[3], (q) => q.ellipse(14.4, 30 + b, 1.8, 1.7, skin));
  const lift = attacking ? -3 : b;
  const x = attacking ? 40 : 37.6;
  paintStaff(p, L, x, lift, "ring");
  p.part(white[3], (q) => q.line(30, 21 + b, x - 3, 23 + lift, 4, white));
  p.part(skin[3], (q) => q.ellipse(x, 23 + lift, 1.9, 2, skin));
}

function paintArtisan(p, L, { b, attacking }) {
  const { skin, leather, steel, wood } = RAMPS;
  const { cloth, trim } = L;
  const beard = L.tier >= 4 ? RAMPS.white : ["#ffb56a", "#d9742e", "#9d481d", "#5f280f"];
  paintLegs(p, RAMPS.black, leather, [19, 28.6]);
  // 다부진 몸과 앞치마
  p.part(cloth[3], (q) => {
    q.polygon([[14.6, 19 + b], [33.4, 19 + b], [34, 31], [14, 31]], cloth);
  });
  p.part(leather[3], (q) => {
    q.polygon([[18, 21 + b], [30, 21 + b], [31.6, 35], [16.6, 35]], leather);
    q.line(17, 28.4, 31, 28.4, 2, wood[3]).dot(22.6, 27.4, trim[0], 4, 3).dot(19, 31, steel[1], 1, 3).dot(28.6, 31, steel[1], 1, 3);
  });
  p.part(skin[3], (q) => q.ellipse(24.6, 12 + b, 7.4, 6.8, skin));
  // 수염
  p.part(beard[3], (q) => {
    q.polygon([[17, 13 + b], [20, 16 + b], [30, 16 + b], [32.4, 13 + b], [33, 20 + b], [29, 26 + b], [25, 29 + b], [20, 26 + b], [16.4, 20 + b]], beard);
    q.line(21, 19 + b, 22.6, 25 + b, 1, beard[2]).line(28.4, 19 + b, 27.4, 25 + b, 1, beard[2]).line(22.6, 17 + b, 29.4, 17 + b, 1.6, beard[0]);
  });
  p.ellipse(27, 14.4 + b, 2, 1.7, ["#ffd0b0", "#eb9f78", "#c4714f", "#8a4430"]);
  p.dot(23, 11.2 + b, "#ffffff", 2, 2).dot(24, 11.2 + b, "#2b2a33", 1, 2).dot(29, 11.2 + b, "#ffffff", 1, 2).dot(30, 11.2 + b, "#2b2a33", 1, 2);
  // 안전모와 고글
  const cap = L.tier >= 2 ? trim : steel;
  p.part(cap[3], (q) => q.ellipse(24.4, 7.6 + b, 8.6, 6.4, cap, (x, y) => y < 8.6 + b).line(15.6, 8.4 + b, 33.4, 8.4 + b, 1.8, cap));
  p.part(OUTLINE, (q) => q.ellipse(22.4, 5.4 + b, 2.6, 2.3, L.glow).ellipse(28.6, 5.4 + b, 2.6, 2.3, L.glow));
  p.part(cloth[3], (q) => q.line(16, 21.6 + b, 13, 28 + b, 4.6, cloth));
  p.part(skin[3], (q) => q.ellipse(12.8, 30 + b, 2.6, 2.4, skin));
  // 연장
  const hand = attacking ? [41, 24] : [37, 27 + b];
  p.part(cloth[3], (q) => q.line(32, 21.6 + b, hand[0] - 1, hand[1], 4.6, cloth));
  if (L.weapon === "gun") {
    const y = attacking ? 22 : 24 + b;
    p.part(steel[3], (q) => q.line(34, y, 53, y - 1, 3.4, steel).line(33, y + 1, 38, y + 5, 3, wood).line(46, y - 1, 53, y - 1, 4.6, trim));
    if (attacking) p.polygon([[54, 21], [58, 17], [57, 21], [62, 21], [57, 23], [58, 27], [54, 23]], "#ffe27a");
  } else {
    const tip = attacking ? [54, 18] : [42, 8 + b];
    p.part(wood[3], (q) => q.line(hand[0] - (tip[0] - hand[0]) * 0.3, hand[1] - (tip[1] - hand[1]) * 0.3, ...tip, 2.2, wood));
    const head = L.tier >= 2 ? [L.glow[0], ...steel.slice(1)] : steel;
    if (L.weapon === "wrench") {
      p.part(steel[3], (q) => q.ellipse(...tip, 4.6, 4.6, head).polygon([[tip[0] - 1.6, tip[1] - 6], [tip[0] + 1.6, tip[1] - 6], [tip[0] + 1.4, tip[1] - 0.6], [tip[0] - 1.4, tip[1] - 0.6]], "#46525e"));
    } else {
      p.part(steel[3], (q) => q.polygon([[tip[0] - 7, tip[1] - 5], [tip[0] + 6, tip[1] - 4], [tip[0] + 6, tip[1] + 5], [tip[0] - 7, tip[1] + 4]], head).line(tip[0] - 4, tip[1] - 4, tip[0] - 4, tip[1] + 3.6, 1.4, trim[1]).line(tip[0] + 3, tip[1] - 3.6, tip[0] + 3, tip[1] + 4, 1.4, trim[1]));
    }
  }
  p.part(skin[3], (q) => q.ellipse(...hand, 2.7, 2.5, skin));
}

function paintHero(p, L, { b, attacking }) {
  const { skin } = RAMPS;
  const { cloth, trim, glow } = L;
  const hair = L.tier >= 5 ? RAMPS.white : RAMPS.dark;
  const coat = L.tier === 0 ? RAMPS.black : cloth;
  // 긴 외투
  p.part(coat[3], (q) => {
    q.polygon([[16, 18 + b], [31, 18 + b], [31, 30], [34, 37], [27, 35], [22, 38], [16, 35], [9, 38], [13, 28]], coat);
    q.line(15, 26, 12, 36, 1, coat[3]).line(19, 28, 18, 35, 1, coat[2]);
    if (L.tier >= 1) q.line(9.6, 37, 16, 34.4, 1, trim[1]).line(16, 34.4, 22, 37, 1, trim[1]);
  });
  paintLegs(p, RAMPS.dark, RAMPS.black);
  p.part(coat[3], (q) => {
    q.polygon([[17, 18 + b], [31, 18 + b], [31, 32], [17, 32]], coat);
    q.polygon([[22, 18 + b], [28, 18 + b], [27.4, 32], [22.6, 32]], RAMPS.white);
    q.line(21.8, 19 + b, 22.4, 31, 1.2, trim[1]).line(28.2, 19 + b, 27.6, 31, 1.2, trim[1]).line(25, 19 + b, 25, 25 + b, 1.6, glow[1]);
    q.line(17.6, 28.6, 30.6, 28.6, 1.8, RAMPS.leather).dot(24, 27.6, trim[0], 3, 2);
  });
  // 삐죽한 머리
  p.part(hair[3], (q) => {
    q.ellipse(23.6, 10 + b, 8.2, 7.6, hair);
    q.polygon([[16, 12 + b], [10.6, 10 + b], [15, 7 + b], [11.6, 2.6 + b], [18, 4 + b], [18, -1.6 + b], [23, 2 + b], [27, -2.4 + b], [28.4, 3 + b], [34, 1.6 + b], [31.6, 7 + b]], hair);
  });
  paintFace(p, b);
  p.part(hair[3], (q) => q.polygon([[18, 12.6 + b], [18, 6 + b], [31.4, 5.4 + b], [32, 9 + b], [29.4, 11 + b], [28.4, 8 + b], [26, 11.4 + b], [24.6, 8 + b], [22, 12 + b], [21, 9 + b]], hair));
  paintEyes(p, b, L.tier >= 2 ? glow[2] : "#2b3340");
  if (L.tier >= 1) p.part(glow[3], (q) => q.polygon([[17, 17 + b], [31.6, 17 + b], [31, 20.6 + b], [18, 21 + b]], glow).polygon([[18, 18 + b], [8, 17 + b], [4, 21 + b], [11, 21 + b], [17, 21.4 + b]], glow));
  p.part(coat[3], (q) => q.line(17.6, 21 + b, 14, 28 + b, 3.8, coat));
  p.part(skin[3], (q) => q.ellipse(13.8, 29.6 + b, 2, 1.9, skin));
  const hand = attacking ? [40, 24] : [36.6, 26 + b];
  p.part(coat[3], (q) => q.line(30.6, 21 + b, hand[0] - 1, hand[1], 3.8, coat));
  if (L.weapon === "orb") {
    const [x, y] = attacking ? [47, 20] : [41, 15 + b];
    p.part(skin[3], (q) => q.ellipse(...hand, 2, 2, skin));
    p.part(glow[3], (q) => q.ellipse(x, y, attacking ? 7 : 5.4, attacking ? 7 : 5.4, glow).ellipse(x - 1, y - 1, 2.4, 2.4, "#ffffff"));
    p.dots(glow[0], [x - 7, y - 5], [x + 6, y - 7], [x + 8, y + 3], [x - 6, y + 6]);
  } else {
    paintBlade(p, hand, attacking ? [60, 21] : [43, 1 + b], { width: L.tier >= 3 ? 2.6 : 1.9, ramp: L.tier >= 1 ? [glow[0], glow[0], glow[1], glow[3]] : bladeRamp(L), trim, guard: 4.6 });
    p.part(skin[3], (q) => q.ellipse(...hand, 2.1, 2.1, skin));
  }
}

// 환생자. 붕대를 감은 떠돌이로 길을 막다가, 마지막 삶에서는 영혼의 불꽃을 두른 왕이 된다
function paintReborn(p, L, pose) {
  if (L.tier >= 5) return paintUndying(p, L, pose);
  const { b, attacking } = pose;
  const { skin, leather, wood, steel, gold } = RAMPS;
  const { glow } = L;
  const rags = ["#a9b4bd", "#74808d", "#4c5665", "#2c3441"];
  const linen = ["#fff8e4", "#e6d8b8", "#b9a67f", "#776749"];
  const hair = ["#ffffff", "#dde6ee", "#a5b3c4", "#626f82"];
  // 끝이 해진 망토
  p.part(rags[3], (q) => {
    q.polygon([[16, 18 + b], [30, 18 + b], [31, 30], [33, 36], [29.6, 34], [28, 38], [24.6, 34.6], [21, 38.4], [19, 34.6], [14, 38], [14, 33], [9, 34.6], [13, 26]], rags);
    q.line(15, 25, 13, 34, 1, rags[3]).line(19, 27, 18, 34, 1, rags[2]);
  });
  paintLegs(p, linen, leather, attacking ? [18.6, 29] : [20.5, 27]);
  // 붕대를 감은 몸
  p.part(linen[3], (q) => {
    q.polygon([[17, 18.6 + b], [31, 18.6 + b], [30.4, 32], [17.6, 32]], linen);
    for (const y of [21, 23.6, 26.2]) q.line(17.4, y + b + 1, 30.6, y + b - 1, 1, linen[2]);
    q.line(17.6, 29.4, 30.4, 29.4, 2.2, leather).dot(23, 28.4, gold[0], 3, 2);
    q.polygon([[27, 30], [31, 30], [31.6, 35], [28, 34]], glow);
  });
  p.part(glow[3], (q) => q.polygon([[17, 17 + b], [31.4, 17 + b], [31, 20.8 + b], [18, 21.2 + b]], glow).polygon([[18, 18 + b], [10, 17 + b], [5, 20.6 + b], [11, 21.4 + b], [8, 25 + b], [17, 21.8 + b]], glow));
  // 흐트러진 은빛 머리와 한쪽 눈을 가린 붕대
  p.part(hair[3], (q) => {
    q.ellipse(23.6, 9.6 + b, 8.2, 7.4, hair);
    q.polygon([[16, 13 + b], [11.6, 15 + b], [14, 9 + b], [10.8, 7 + b], [16, 4.6 + b], [16.6, 0.4 + b], [21.4, 2.6 + b], [26, -0.6 + b], [28.4, 3 + b], [33, 4 + b], [31.6, 9 + b]], hair);
  });
  paintFace(p, b);
  p.part(hair[3], (q) => q.polygon([[18, 14 + b], [17.6, 6 + b], [31.6, 5.6 + b], [32, 9.4 + b], [28.6, 8.6 + b], [26.4, 11 + b], [24.4, 8.4 + b], [21.6, 13 + b], [20.6, 9.4 + b]], hair));
  p.line(18, 7.6 + b, 32, 10.6 + b, 2.4, linen).line(18, 6.8 + b, 31.6, 9.6 + b, 1, linen[0]).line(18.4, 9 + b, 31, 11.8 + b, 1, linen[2]);
  p.dot(24.6, 12 + b, "#ffffff", 2, 3).dot(25.6, 12 + b, glow[2], 1, 3);
  // 칼
  const hand = attacking ? [40, 24] : [37, 26.6 + b];
  p.part(linen[3], (q) => q.line(30.6, 21.4 + b, hand[0] - 1, hand[1], 3.6, linen));
  paintBlade(p, hand, attacking ? [59, 21] : [42.4, 4 + b], { width: 1.8, ramp: bladeRamp(L), trim: steel, guard: 3.6 });
  p.part(skin[3], (q) => q.ellipse(...hand, 2.1, 2.1, skin));
  // 여기저기 부서진 나무 방패
  p.part(OUTLINE, (q) => {
    const y = 27 + b;
    q.ellipse(11.4, y, 7.4, 8, steel).ellipse(11.4, y, 5.9, 6.5, wood);
    q.line(9, y - 5.6, 9, y + 5.6, 1, wood[3]).line(13.6, y - 5.6, 13.6, y + 5.6, 1, wood[3]);
    q.ellipse(11.4, y, 2.4, 2.4, steel).line(6.4, y - 3.4, 8.6, y - 0.6, 1, wood[0]).line(14, y + 2, 16.6, y + 4.6, 1, wood[0]);
  });
}

function paintUndying(p, L, { b, attacking }) {
  const { dark, gold, white } = RAMPS;
  const { glow } = L;
  const pale = ["#f4fffb", "#cfeae2", "#93bdb6", "#4c7c7c"];
  // 불꽃 날개
  for (const side of [-1, 1]) {
    const X = (d) => 24 + side * d;
    p.part(glow[3], (q) => {
      q.polygon([[X(5), 25 + b], [X(9), 12 + b], [X(12), 14 + b], [X(14), 3 + b], [X(17), 8 + b], [X(20), -3 + b], [X(21), 6 + b], [X(25), 4 + b], [X(22), 13 + b], [X(25.6), 15 + b], [X(20), 20 + b], [X(22), 25 + b], [X(16), 25 + b], [X(15), 31 + b], [X(9), 29 + b]], glow);
      q.polygon([[X(8), 23 + b], [X(12), 16 + b], [X(15), 11 + b], [X(18.6), 6 + b], [X(18), 13 + b], [X(16), 19 + b], [X(12), 24 + b]], glow[0]);
    });
  }
  // 안감이 빛나는 검은 망토
  p.part(dark[3], (q) => {
    q.polygon([[15, 18 + b], [33, 18 + b], [35, 30], [38, 39], [31, 37], [24, 39], [17, 37], [10, 39], [13, 30]], dark);
    q.polygon([[16, 27], [19, 27], [18, 37], [13, 37.6]], glow).polygon([[29, 27], [32, 27], [35, 37.6], [30, 37]], glow);
  });
  for (const x of [20, 28]) {
    p.part(dark[3], (q) => {
      q.polygon([[x - 3, 28], [x + 3, 28], [x + 2.6, 37], [x - 2.6, 37]], dark).polygon([[x - 3.2, 36], [x + 3.2, 36], [x + 4, 39], [x - 3.4, 39]], gold);
      q.line(x - 2.6, 32, x + 2.6, 32, 1.2, gold);
    });
  }
  // 금테를 두른 검은 갑옷과 가슴에서 타는 영혼
  p.part(dark[3], (q) => {
    q.polygon([[15.6, 18.4 + b], [32.4, 18.4 + b], [30.6, 31], [17.4, 31]], dark);
    q.line(16.4, 20 + b, 24, 30, 1.4, gold).line(31.6, 20 + b, 24, 30, 1.4, gold).line(17.4, 30.4, 30.6, 30.4, 1.8, gold);
  });
  p.part(gold[3], (q) => q.polygon([[24, 19.4 + b], [27.4, 23.4 + b], [24, 28 + b], [20.6, 23.4 + b]], glow).polygon([[24, 21 + b], [25.8, 23.4 + b], [24, 26 + b], [22.2, 23.4 + b]], glow[0]));
  // 위로 타오르는 흰 머리
  p.part(glow[3], (q) => {
    q.ellipse(24, 10 + b, 8.4, 7.6, white);
    q.polygon([[15.6, 13 + b], [12, 18 + b], [11.6, 10 + b], [9, 6 + b], [14, 5 + b], [13.4, -2 + b], [18.6, 1 + b], [21, -6 + b], [25, -1 + b], [29.6, -5 + b], [30, 1.4 + b], [35, 0 + b], [33, 7 + b], [36.6, 11 + b], [33, 12 + b], [35, 18 + b], [31.6, 14 + b]], white);
    q.line(14, 6 + b, 17, 9 + b, 1, glow[1]).line(21, -3 + b, 22, 2 + b, 1, glow[1]).line(29, -2 + b, 27.6, 2 + b, 1, glow[1]).line(33, 3 + b, 31, 6 + b, 1, glow[1]);
  });
  p.part(pale[3], (q) => q.ellipse(25, 12.4 + b, 6.6, 6, pale));
  p.dot(22.6, 11.6 + b, glow[3], 3, 3).dot(23.6, 11.6 + b, "#ffffff", 1, 2).dot(28.4, 11.6 + b, glow[3], 3, 3).dot(29.2, 11.6 + b, "#ffffff", 1, 2);
  p.dot(25.6, 16.4 + b, pale[3], 3, 1);
  // 왕관
  p.part(gold[3], (q) => {
    q.polygon([[17.4, 8.6 + b], [16, 1.6 + b], [20, 4.6 + b], [24.6, -0.4 + b], [29, 4.6 + b], [33, 1.6 + b], [31.8, 8.6 + b]], gold);
    q.dot(23.6, 4.6 + b, glow[0], 2, 2).dot(19.4, 6 + b, glow[1], 1, 1).dot(29, 6 + b, glow[1], 1, 1);
  });
  for (const x of [14.8, 33.2]) p.part(gold[3], (q) => q.ellipse(x, 20.4 + b, 4.4, 3.8, dark).line(x - 3.6, 22.6 + b, x + 3.6, 22.6 + b, 1.4, gold).polygon([[x - 1.6, 17.6 + b], [x + 1.6, 17.6 + b], [x + (x > 24 ? 3 : -3), 12.6 + b]], gold));
  // 영혼의 대검
  const hand = attacking ? [40, 25] : [37.4, 27 + b];
  p.part(dark[3], (q) => q.line(33, 22 + b, hand[0] - 1, hand[1], 3.8, dark));
  paintBlade(p, hand, attacking ? [61, 20] : [44, -3 + b], { width: 3.2, ramp: ["#ffffff", glow[0], glow[1], glow[3]], trim: gold, guard: 5, grip: 5 });
  p.part(gold[3], (q) => q.ellipse(...hand, 2.4, 2.3, gold));
  // 영혼의 방패
  p.part(gold[3], (q) => {
    const y = 27 + b;
    q.polygon([[4, y - 8], [11.6, y - 10.4], [19, y - 8], [18, y + 3], [11.6, y + 10], [5, y + 3]], gold);
    q.polygon([[5.8, y - 6.4], [11.6, y - 8.2], [17.2, y - 6.4], [16.4, y + 2.4], [11.6, y + 7.6], [6.6, y + 2.4]], glow);
    q.polygon([[11.6, y - 5.4], [13.8, y - 1.6], [11.6, y + 4], [9.4, y - 1.6]], "#ffffff");
  });
}

const CHARACTER_PAINTERS = {
  knight: paintKnight, archer: paintArcher, mage: paintMage, rogue: paintRogue,
  monk: paintMonk, healer: paintHealer, artisan: paintArtisan, hero: paintHero, reborn: paintReborn,
};
const HEAD_TOPS = { mage: -7, hero: -1, monk: 0, knight: 0 };

function paintCharacter(id, look, pose, { scale = 0.9 } = {}) {
  const ratio = scale / 0.9;
  const p = new Painter(Math.ceil(60 * ratio), Math.ceil(52 * ratio), { scale, x: 2 * ratio, y: 14 * ratio });
  if (!look.plain) paintWings(p, look, pose.b);
  CHARACTER_PAINTERS[id](p, look, pose);
  if (!look.plain) paintCrown(p, look, pose.b, HEAD_TOPS[id] ?? 2);
  return p.outline(OUTLINE).toSprite(24, 39);
}

// 환생자가 쓰러진 자리에 남는 무덤
const GRAVE_ART = (() => {
  const { stone, soul } = RAMPS;
  const p = new Painter(36, 36);
  p.part("#4a2f1c", (q) => q.ellipse(18, 30, 13, 4, RAMPS.brown).ellipse(12, 28.6, 5, 2, RAMPS.brown[0]));
  p.part(stone[3], (q) => {
    q.ellipse(18, 13, 8.6, 8.6, stone).polygon([[9.4, 13], [26.6, 13], [26.6, 29], [9.4, 29]], stone);
    q.line(18, 8.6, 18, 18.6, 2, stone[3]).line(13.6, 12, 22.4, 12, 2, stone[3]);
    q.line(13, 23, 23, 23, 1, stone[2]).line(14, 25.4, 21, 25.4, 1, stone[2]).line(24.6, 14, 22.6, 19, 1, stone[3]).line(22.6, 19, 24.4, 22, 1, stone[3]);
  });
  p.part(soul[3], (q) => q.polygon([[8.4, 18], [27.6, 18], [27.6, 21], [23, 21.6], [22, 26], [19, 21.6], [8.4, 21]], soul)); // 묘비에 둘러 둔 목도리
  p.dots("#5c9a40", [6, 30], [7, 28], [8, 31], [28, 30], [29.6, 28.4], [30, 31]).dots("#ffffff", [6, 27], [30, 27.4]).dots("#f2c14e", [7, 27], [29, 27.4]);
  return p.outline(OUTLINE).toSprite(18, 31);
})();

const characterArtCache = new Map();

// 처음 쓰일 때 그려서 보관한다. { idle: [숨 쉬는 모습 2장], attack }
function characterArt(unit) {
  const key = `${unit.character.id}/${unit.tier}/${(unit.path ?? []).join("")}`;
  if (!characterArtCache.has(key)) {
    const look = lookOf(unit);
    const { id } = unit.character;
    characterArtCache.set(key, {
      idle: [paintCharacter(id, look, { b: 0 }), paintCharacter(id, look, { b: 1.12 })],
      attack: paintCharacter(id, look, { b: 0, attacking: true }),
    });
  }
  return characterArtCache.get(key);
}
