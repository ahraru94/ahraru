// 적 도트 그림. 좌표는 발 가운데 (22, 39)를 기준으로 잡는다. 종류와 색은 enemies.js에서 고른다.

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

// 덩치에 맞는 크기의 도화지. wide, tall은 기본 크기를 넘는 큰 몬스터용
function makeBeast(scale, wide = 60, tall = 54) {
  return new Painter(Math.ceil(wide * scale) + 4, Math.ceil(tall * scale) + 4, { scale, x: 2 + 2 * scale, y: 2 + (tall - 42) * scale });
}

function paintHorns(p, b) {
  const horn = ["#fffbe8", "#d8c9a0", "#a08d60", "#5f5236"];
  p.part(horn[3], (q) => q.polygon([[15, 6 + b], [11, 1 + b], [12, -4 + b], [15, 0 + b], [19, 4 + b]], horn));
  p.part(horn[3], (q) => q.polygon([[30, 6 + b], [34, 1 + b], [33, -4 + b], [30, 0 + b], [26, 4 + b]], horn));
}

function paintBossCrown(p, x, y) {
  p.part(RAMPS.gold[3], (q) => {
    q.polygon([[x - 7, y + 3], [x - 8, y - 4], [x - 4, y - 1], [x, y - 6], [x + 4, y - 1], [x + 8, y - 4], [x + 7, y + 3]], RAMPS.gold);
    q.dot(x - 1, y - 0.4, "#e2404e", 2, 2).dot(x - 5, y + 0.6, "#5fd0ff").dot(x + 4.4, y + 0.6, "#5fd0ff");
  });
}

// step: 걷는 동작 0~3
function paintGoblin(skin, { scale, armored, horned, crown }, step) {
  const { steel, gold, wood, leather } = RAMPS;
  const p = makeBeast(scale);
  const stride = [-2.8, 0, 2.8, 0][step];
  const b = step % 2 ? -1.2 : 0;

  // 뒤쪽 팔
  p.part(skin[3], (q) => {
    q.line(14, 24 + b, 9.5 + stride * 0.5, 30 + b, 3.8, skin).ellipse(9.4 + stride * 0.5, 31 + b, 2.6, 2.4, skin);
    q.dots(skin[0], [8 + stride * 0.5, 32 + b], [10 + stride * 0.5, 33 + b]);
  });
  // 다리
  for (const [x, move] of [[17.4, stride], [26.4, -stride]]) {
    const lift = step % 2 && (step === 1) === (x === 17.4) ? 1.6 : 0;
    p.part(skin[3], (q) => {
      q.line(x, 31 + b, x + move, 36 - lift, 4.4, skin);
      q.ellipse(x + move + 1.2, 37.4 - lift, 4, 1.9, skin).dot(x + move + 3.6, 37 - lift, "#f4e6c0", 1, 1).dot(x + move + 1.6, 37.6 - lift, skin[3]);
      if (armored) q.line(x + move * 0.8 - 2, 33.6 - lift, x + move * 0.8 + 2, 33.6 - lift, 2.2, steel);
    });
  }
  // 몸통과 가죽옷
  p.part(leather[3], (q) => {
    q.polygon([[15, 21 + b], [29, 21 + b], [30.6, 31 + b], [28.4, 35.4 + b], [26, 33 + b], [23.4, 36.4 + b], [20.6, 33 + b], [17.6, 35.6 + b], [13.6, 31 + b]], leather);
    if (armored) {
      q.polygon([[16, 22 + b], [28.6, 22 + b], [28.6, 28 + b], [22, 30 + b], [15.4, 28 + b]], steel);
      q.line(22, 22.6 + b, 22, 29 + b, 1, steel[3]).dots(steel[0], [17.4, 24 + b], [24.6, 24 + b]).dots(steel[3], [17.4, 27 + b], [27, 27 + b]);
    } else {
      q.polygon([[19.6, 21 + b], [25, 21 + b], [22.4, 26 + b]], skin);
      q.dots("#e0bd8a", [18, 24 + b], [19.6, 25.6 + b], [26.4, 24 + b], [25, 25.6 + b]);
    }
    q.line(14.4, 30 + b, 30, 30 + b, 2, wood[3]).dot(20.8, 29 + b, gold[1], 3, 3).dot(21.8, 30 + b, wood[3]);
    q.dots(leather[3], [17, 33 + b], [27, 32.4 + b]);
  });
  // 귀
  const ear = [skin[1], skin[1], skin[2], skin[3]];
  p.part(skin[3], (q) => {
    q.polygon([[15, 11 + b], [2, 5 + b], [5, 12 + b], [14.6, 18 + b]], ear).polygon([[13.6, 12.4 + b], [5.6, 8 + b], [8, 12.6 + b], [13.4, 15.6 + b]], skin[3]);
    q.dot(5.4, 11 + b, gold[1], 2, 2);
  });
  p.part(skin[3], (q) => {
    q.polygon([[29.6, 11 + b], [42, 5 + b], [39, 12 + b], [30, 18 + b]], ear).polygon([[31, 12.4 + b], [38.6, 8 + b], [36, 12.6 + b], [31, 15.6 + b]], skin[3]);
  });
  // 머리
  p.part(skin[3], (q) => {
    q.ellipse(22.4, 13 + b, 9.6, 8.6, skin).ellipse(23, 18 + b, 7.6, 4.2, [skin[1], skin[1], skin[2], skin[3]]);
    q.dots(skin[2], [17, 7 + b], [19, 6 + b], [15.6, 15 + b]).dots(skin[0], [16, 8.4 + b], [17.4, 7.6 + b]);
  });
  // 눈썹, 눈, 코, 입
  p.line(16.6, 9.6 + b, 21.4, 12 + b, 1.4, skin[3]).line(30, 9.6 + b, 25.6, 12 + b, 1.4, skin[3]);
  for (const x of [18.8, 27.6]) {
    p.ellipse(x, 13.2 + b, 2.5, 2, ["#fffbd0", "#ffe45c", "#f0b030", "#b86f1c"]);
    p.dot(x, 12.4 + b, "#7a1212", 1, 2);
  }
  p.part(skin[3], (q) => q.ellipse(24, 15.8 + b, 2.2, 1.9, skin));
  p.polygon([[16.6, 18 + b], [30.2, 18 + b], [28, 21.6 + b], [19, 21.6 + b]], "#3c0f16");
  p.line(20.4, 21 + b, 26.6, 21 + b, 1, "#a53a48");
  p.dot(17.8, 18 + b, "#fff6e0", 1, 2).dot(21, 18 + b, "#fff6e0").dot(24, 18 + b, "#fff6e0").dot(28.4, 18 + b, "#fff6e0", 1, 2);
  p.dot(19.4, 19 + b, "#fff6e0", 1, 2).dot(26.6, 19 + b, "#fff6e0", 1, 2);

  if (armored) {
    // 뿔 달린 투구와 어깨 보호대
    for (const [root, bend, tip] of [[14, 8, 7], [31, 37, 38]]) {
      p.part("#6b5a3c", (q) => q.polygon([[root, 9 + b], [bend, 5 + b], [tip, -3 + b], [(root + bend) / 2, 1.6 + b], [root + (root - bend) * 0.35, 4 + b]], ["#fffbe8", "#e8dcb8", "#b8a678", "#7d6b45"]));
    }
    p.part(steel[3], (q) => {
      q.ellipse(22.4, 11 + b, 10.4, 9.4, steel, (x, y) => y < 9.4 + b);
      q.line(12.8, 9 + b, 32.2, 9 + b, 2, gold).line(22.4, 2 + b, 22.4, 8 + b, 1.8, gold[1]);
      q.polygon([[21, 9 + b], [24.4, 9 + b], [23.6, 13.4 + b], [22, 13.4 + b]], steel);
      q.dots(steel[3], [16.4, 6 + b], [28.4, 6 + b]).dot(17, 4 + b, "#ffffff", 2, 1);
    });
    for (const x of [13.6, 30.6]) {
      p.part(steel[3], (q) => q.ellipse(x, 23 + b, 3.8, 3, steel).polygon([[x - 1.4, 21 + b], [x, 16.8 + b], [x + 1.4, 21 + b]], steel));
    }
  }

  if (horned) paintHorns(p, b);
  if (crown) paintBossCrown(p, 22.4, 1 + b);

  // 무기
  const hand = [35 - stride * 0.3, 28.6 + b];
  const [hx, hy] = hand;
  if (armored) {
    p.part(wood[3], (q) => q.line(hx - 2.4, hy + 6, hx + 5.6, hy - 18, 2.2, wood));
    p.part(OUTLINE, (q) => {
      q.polygon([[hx + 4, hy - 17], [hx + 12, hy - 20], [hx + 14, hy - 13], [hx + 11, hy - 6], [hx + 2.4, hy - 10]], [steel[0], steel[1], steel[1], steel[0]]);
      q.line(hx + 5.4, hy - 15, hx + 9, hy - 11, 1, steel[2]).line(hx + 1.6, hy - 9.6, hx + 5, hy - 17, 2, leather);
    });
  } else {
    p.part(wood[3], (q) => {
      q.line(hx - 1.6, hy + 4, hx + 3.6, hy - 8, 2.6, wood);
      q.line(hx + 3.2, hy - 7, hx + 6, hy - 14, 6.6, wood);
      q.line(hx + 1.4, hy - 6.6, hx + 6, hy - 4.8, 1, leather[3]).dots(wood[3], [hx + 5, hy - 12], [hx + 3.6, hy - 9]);
    });
    for (const [x, y] of [[2, -13], [1, -9.4], [9, -9], [9.4, -14], [6, -18]]) p.dot(hx + x, hy + y, steel[0], 2, 1).dot(hx + x, hy + y + 1, steel[2]);
  }
  p.part(skin[3], (q) => q.line(30, 24 + b, hx - 0.6, hy, 3.8, skin).ellipse(hx, hy, 2.6, 2.5, skin));

  return p.outline(OUTLINE).toSprite(22, 39);
}

function paintWolf(skin, { scale }, step) {
  const p = makeBeast(scale);
  const b = step % 2 ? -1 : 0;
  const swing = [4, 1, -4, -1][step];
  const far = [skin[1], skin[2], skin[2], skin[3]];
  // 꼬리와 다리
  p.part(skin[3], (q) => q.polygon([[9, 23 + b], [1, 17 + b], [-1, 21 + b], [3, 26 + b], [10, 28 + b]], skin));
  for (const [x, move, ramp] of [[13, -swing, far], [29, swing, far], [11, swing, skin], [27, -swing, skin]]) {
    p.part(skin[3], (q) => q.line(x, 28 + b, x + move * 0.4, 33, 3.6, ramp).line(x + move * 0.4, 33, x + move, 38, 2.6, ramp).ellipse(x + move + 1, 38, 2.4, 1.3, ramp));
  }
  // 몸통
  p.part(skin[3], (q) => {
    q.ellipse(19, 25 + b, 12, 6.4, skin).ellipse(28, 23 + b, 6.6, 6.8, skin);
    q.line(12, 21 + b, 15, 24 + b, 1, skin[2]).line(18, 20 + b, 21, 23 + b, 1, skin[2]).line(24, 19 + b, 26, 23 + b, 1, skin[2]);
  });
  // 갈기와 머리
  p.part(skin[3], (q) => q.polygon([[24, 15 + b], [30, 12 + b], [34, 18 + b], [33, 26 + b], [27, 28 + b], [24, 22 + b]], far));
  p.part(skin[3], (q) => {
    q.polygon([[31, 13 + b], [31.6, 7 + b], [35, 11 + b], [37.6, 7.4 + b], [39, 13 + b]], skin);
    q.ellipse(35, 16.6 + b, 5.6, 5, skin).polygon([[37, 14.6 + b], [45, 17.4 + b], [44.6, 20 + b], [37, 21.4 + b]], skin);
  });
  p.dot(44, 17 + b, "#17131a", 2, 2).dot(35.6, 14.4 + b, "#ffd84a", 2, 2).dot(36.6, 14.4 + b, "#8a1a1a", 1, 2);
  p.line(38, 20.4 + b, 44, 20 + b, 1, "#3c0f16").dots("#ffffff", [40, 20.6 + b], [42.6, 20.4 + b]);
  return p.outline(OUTLINE).toSprite(22, 39);
}

function paintOrc(skin, { scale, gear, horned, crown }, step) {
  const { steel, wood, leather, gold } = RAMPS;
  const p = makeBeast(scale);
  const b = step % 2 ? -1 : 0;
  const stride = [-3, 0, 3, 0][step];
  p.part(skin[3], (q) => q.line(12, 21 + b, 7.6 + stride * 0.4, 29 + b, 5, skin).ellipse(7.4 + stride * 0.4, 31 + b, 3.2, 3, skin));
  for (const [x, move] of [[17, stride], [27.6, -stride]]) {
    p.part(leather[3], (q) => q.line(x, 31 + b, x + move, 35.6, 5.4, leather).ellipse(x + move + 1, 37.4, 4.2, 2, RAMPS.black));
  }
  // 떡 벌어진 몸
  p.part(skin[3], (q) => {
    q.polygon([[9, 17 + b], [35, 17 + b], [33, 27 + b], [30, 33 + b], [14, 33 + b], [11, 27 + b]], skin);
    q.line(22, 20 + b, 22, 27 + b, 1, skin[2]).line(15, 24 + b, 20.6, 25 + b, 1, skin[2]).line(23.6, 25 + b, 29, 24 + b, 1, skin[2]);
  });
  p.part(leather[3], (q) => {
    q.polygon([[13, 28.6 + b], [31, 28.6 + b], [31.6, 34 + b], [26, 33 + b], [22, 37 + b], [18, 33 + b], [12.6, 34 + b]], leather);
    q.line(13, 29 + b, 31, 29 + b, 2, wood[3]).ellipse(22, 29.4 + b, 2.2, 2, RAMPS.bone).line(12, 18 + b, 30, 28 + b, 2, leather);
  });
  for (const x of [10.6, 33.4]) p.part(steel[3], (q) => q.ellipse(x, 18 + b, 4.6, 3.6, crown || gear ? steel : leather).polygon([[x - 1.4, 16 + b], [x, 11.6 + b], [x + 1.4, 16 + b]], RAMPS.bone));
  // 머리: 튀어나온 아래턱과 엄니
  p.part(skin[3], (q) => q.polygon([[15, 9 + b], [9, 6 + b], [14, 13 + b]], skin).polygon([[29.6, 9 + b], [35.6, 6 + b], [30.6, 13 + b]], skin));
  p.part(skin[3], (q) => {
    q.ellipse(22.4, 9 + b, 8, 7.4, skin).polygon([[14.6, 11 + b], [30.6, 11 + b], [29.6, 18 + b], [26, 20 + b], [18.6, 20 + b], [15.4, 17.6 + b]], skin);
  });
  p.part(RAMPS.dark[3], (q) => q.polygon([[20.6, 1.4 + b], [24.6, 1.4 + b], [26, -3 + b], [22.4, -5 + b], [19, -2 + b]], RAMPS.dark));
  p.line(16.6, 7.4 + b, 21.4, 9 + b, 1.6, skin[3]).line(29.6, 7.4 + b, 25.4, 9 + b, 1.6, skin[3]);
  p.dot(18.4, 9.4 + b, "#fff0a0", 2, 2).dot(19.4, 9.4 + b, "#a01c1c", 1, 2).dot(26.6, 9.4 + b, "#fff0a0", 2, 2).dot(27.6, 9.4 + b, "#a01c1c", 1, 2);
  p.dot(22, 12 + b, skin[3], 3, 1);
  p.line(17.6, 15.6 + b, 28, 15.6 + b, 1.6, "#35121a");
  for (const x of [17.6, 26.4]) p.part("#6d6247", (q) => q.polygon([[x, 16 + b], [x + 1.4, 11.4 + b], [x + 2.6, 16 + b]], "#fffbe8"));
  if (horned) paintHorns(p, b);
  if (crown) paintBossCrown(p, 22.4, -1 + b);
  // 무기
  const hand = [37, 27 + b];
  if (gear === "axe") {
    p.part(wood[3], (q) => q.line(34, 36 + b, 42, 5 + b, 2.6, wood));
    p.part(OUTLINE, (q) => {
      q.polygon([[41, 5 + b], [49, 1 + b], [52, 9 + b], [48, 17 + b], [38.6, 13 + b]], [steel[0], steel[1], steel[1], steel[0]]);
      q.polygon([[39, 6 + b], [32, 3 + b], [30.6, 9 + b], [33, 15 + b], [38, 12.6 + b]], [steel[0], steel[1], steel[2], steel[2]]).line(38.6, 13 + b, 41.4, 4 + b, 2, gold);
    });
  } else if (gear === "staff") {
    p.part(wood[3], (q) => q.line(36, 38, 40, 6 + b, 2.2, wood));
    p.part(RAMPS.bone[3], (q) => q.ellipse(40.4, 4 + b, 4, 3.6, RAMPS.bone).dot(39, 3.4 + b, "#5dffb0", 1, 2).dot(41.8, 3.4 + b, "#5dffb0", 1, 2));
    p.polygon([[40, 9 + b], [46, 11 + b], [43, 14 + b]], RAMPS.red);
  } else if (gear !== "shield") {
    p.part(wood[3], (q) => q.line(36, 30 + b, 39.6, 20 + b, 2.8, wood).line(39.4, 20 + b, 42.4, 10 + b, 6.4, wood));
    p.dots(steel[0], [38, 12 + b], [43, 14 + b], [41, 8 + b], [38.6, 17 + b], [44, 10 + b]);
  }
  p.part(skin[3], (q) => q.line(33, 21 + b, ...hand, 5, skin).ellipse(...hand, 3.2, 3, skin));
  if (gear === "shield") {
    p.part(OUTLINE, (q) => {
      q.polygon([[29, 15 + b], [45, 15 + b], [45, 31 + b], [37, 37 + b], [29, 31 + b]], steel).polygon([[31, 17 + b], [43, 17 + b], [43, 30 + b], [37, 34.4 + b], [31, 30 + b]], RAMPS.red);
      q.ellipse(37, 24 + b, 3.4, 3.4, steel).dots(steel[0], [31.6, 17.6 + b], [42, 17.6 + b]);
    });
  }
  return p.outline(OUTLINE).toSprite(22, 39);
}

function paintGolem(skin, { scale, crown }, step) {
  const p = makeBeast(scale);
  const b = step % 2 ? -1 : 0;
  const stride = [-2.6, 0, 2.6, 0][step];
  const glow = skin === RAMPS.crystal ? RAMPS.pink : skin === RAMPS.iron ? RAMPS.fire : skin === RAMPS.mud ? RAMPS.green : RAMPS.ice;
  const rock = (points) => p.part(skin[3], (q) => q.polygon(points, skin));
  // 뒤쪽 팔
  rock([[5, 16 + b], [12, 15 + b], [12, 25 + b], [5, 26 + b]]);
  rock([[3 + stride * 0.3, 26 + b], [11 + stride * 0.3, 25 + b], [12 + stride * 0.3, 34 + b], [6 + stride * 0.3, 36 + b], [1 + stride * 0.3, 32 + b]]);
  for (const [x, move] of [[15.6, stride], [28, -stride]]) rock([[x - 3.6 + move, 30], [x + 3.6 + move, 30], [x + 5 + move, 39], [x - 5 + move, 39]]);
  // 몸통과 빛나는 심장
  p.part(skin[3], (q) => {
    q.polygon([[10, 13 + b], [22, 10 + b], [35, 13 + b], [37, 21 + b], [32, 32 + b], [13, 32 + b], [7.6, 21 + b]], skin);
    q.line(12, 18 + b, 17, 21 + b, 1, skin[3]).line(33, 17 + b, 28, 21 + b, 1, skin[3]).line(15, 28 + b, 20, 30 + b, 1, skin[3]).line(28, 29 + b, 31, 25 + b, 1, skin[2]);
    q.dots(skin[0], [14, 15 + b], [15, 15 + b], [24, 12 + b], [25, 12 + b], [12, 23 + b]);
  });
  p.part(glow[3], (q) => q.polygon([[22, 17 + b], [26.4, 21.6 + b], [22, 27 + b], [17.6, 21.6 + b]], glow)).dot(21, 19.6 + b, "#ffffff", 2, 2);
  p.line(26, 22 + b, 31, 25 + b, 1, glow[1]).line(18, 22 + b, 13, 20 + b, 1, glow[1]).line(22, 27 + b, 23, 31 + b, 1, glow[1]);
  if (skin === RAMPS.stone || skin === RAMPS.mud) p.dots(RAMPS.green[1], [11, 14 + b], [12, 13.4 + b], [13, 14 + b], [34, 15 + b], [35, 16 + b], [16, 11.4 + b]);
  // 머리
  p.part(skin[3], (q) => q.polygon([[15, 4 + b], [21, 0.6 + b], [29, 3 + b], [31, 9 + b], [28, 14 + b], [17, 14 + b], [13.6, 9 + b]], skin).line(20, 2.4 + b, 22, 6 + b, 1, skin[3]));
  p.line(16, 7.6 + b, 29.6, 7.6 + b, 1.8, skin[3]);
  p.dot(18, 8 + b, glow[0], 3, 2).dot(25.4, 8 + b, glow[0], 3, 2);
  if (crown) paintBossCrown(p, 22, -1 + b);
  // 앞쪽 팔과 주먹
  rock([[32, 15 + b], [39.6, 16 + b], [40, 26 + b], [32.6, 25 + b]]);
  p.part(skin[3], (q) => {
    const x = 32 - stride * 0.4;
    q.polygon([[x, 26 + b], [x + 9, 25 + b], [x + 11, 32 + b], [x + 6, 37 + b], [x - 1, 34 + b]], skin).line(x + 3, 31 + b, x + 3, 35 + b, 1, skin[3]).line(x + 6, 31 + b, x + 6, 35 + b, 1, skin[3]);
  });
  return p.outline(OUTLINE).toSprite(22, 39);
}

function paintBat(skin, { scale }, step) {
  const p = makeBeast(scale);
  const flap = [-9, -2, 7, -2][step];
  const y = 17 - flap * 0.2;
  for (const side of [-1, 1]) {
    const X = (d) => 22 + side * d;
    p.part(skin[3], (q) => {
      q.polygon([[X(4), y], [X(12), y + flap], [X(21), y + flap * 0.6], [X(18), y + 5 + flap * 0.4], [X(14), y + 4 + flap * 0.3], [X(11), y + 8 + flap * 0.1], [X(7), y + 5]], [skin[1], skin[1], skin[2], skin[3]]);
      q.line(X(5), y + 1, X(12), y + flap, 1, skin[0]).line(X(12), y + flap, X(18), y + 4 + flap * 0.4, 1, skin[3]);
    });
  }
  p.part(skin[3], (q) => {
    q.polygon([[17, y - 3], [15.6, y - 10], [20, y - 6]], skin).polygon([[27, y - 3], [28.4, y - 10], [24, y - 6]], skin).ellipse(22, y + 1, 6, 6.8, skin);
  });
  p.dot(19, y - 2, "#ff5a5a", 2, 2).dot(24, y - 2, "#ff5a5a", 2, 2).dot(20.4, y + 2, "#ffffff", 1, 2).dot(23, y + 2, "#ffffff", 1, 2);
  return p.outline(OUTLINE).toSprite(22, 39);
}

function paintGhost(skin, { scale }, step) {
  const p = makeBeast(scale);
  const b = [0, -1.4, -2.4, -1.4][step];
  const wave = step % 2 ? 2 : 0;
  p.part(skin[3], (q) => {
    q.ellipse(22, 14 + b, 9.6, 10, skin);
    q.polygon([[12.4, 14 + b], [31.6, 14 + b], [33, 30 + b], [30, 35 + b - wave], [27, 31 + b], [23.6, 37 + b - wave], [20, 31.6 + b], [16, 36 + b - wave], [13, 31 + b], [9, 34 + b]], skin);
    q.line(16, 22 + b, 15, 30 + b, 1, skin[2]).line(26, 24 + b, 27, 30 + b, 1, skin[2]);
  });
  p.part(skin[3], (q) => q.polygon([[12, 18 + b], [4, 21 + b], [3, 25 + b], [12, 24 + b]], skin).polygon([[32, 18 + b], [41, 19 + b], [42, 23 + b], [32, 24 + b]], skin));
  p.ellipse(19, 12.6 + b, 2, 2.8, "#1c1a3a").ellipse(27, 12.6 + b, 2, 2.8, "#1c1a3a").dot(18.4, 11.6 + b, "#7ff0ff", 1, 2).dot(26.4, 11.6 + b, "#7ff0ff", 1, 2);
  p.ellipse(23, 19 + b, 2.4, 2.8, "#1c1a3a");
  return p.outline("#3d4a78").toSprite(22, 39);
}

function paintSkeleton(skin, { scale, gear, crown }, step) {
  const { steel, purple, wood, gold } = RAMPS;
  const p = makeBeast(scale);
  const b = step % 2 ? -1 : 0;
  const stride = [-3, 0, 3, 0][step];
  const robe = skin === RAMPS.crimson ? RAMPS.dark : skin === RAMPS.lich ? RAMPS.teal : purple;
  const bone = skin === RAMPS.crimson ? skin : skin;
  if (gear === "robe") {
    p.part(robe[3], (q) => {
      q.polygon([[14, 17 + b], [31, 17 + b], [33, 28], [37, 39], [30, 36], [25, 39], [19, 36], [13, 39], [7, 38], [12, 28]], robe);
      q.line(17, 24, 14, 36, 1, robe[2]).line(27, 25, 30, 35, 1, robe[3]).line(22.6, 18 + b, 22.6, 35, 1.4, gold[1]);
      if (crown) q.line(12, 18 + b, 33, 18 + b, 2, gold);
    });
  } else {
    for (const [x, move] of [[18.6, stride], [25.4, -stride]]) p.part(bone[3], (q) => q.line(x, 30 + b, x + move * 0.5, 34, 1.8, bone).line(x + move * 0.5, 34, x + move, 38, 1.6, bone).ellipse(x + move + 1.2, 38.2, 2.6, 1.1, bone));
    p.part(bone[3], (q) => {
      q.line(22, 17 + b, 22, 30 + b, 1.8, bone).ellipse(22, 30 + b, 4.4, 2, bone);
      for (const y of [19, 22, 25]) q.line(16.4, y + 1 + b, 22, y + b, 1.5, bone).line(27.6, y + 1 + b, 22, y + b, 1.5, bone);
    });
  }
  if (gear === "armor") {
    p.part(steel[3], (q) => {
      q.polygon([[14.6, 17 + b], [29.6, 17 + b], [28, 29 + b], [16.4, 29 + b]], RAMPS.iron).line(22, 18 + b, 22, 28 + b, 1, steel[3]).ellipse(14.4, 18.6 + b, 3.8, 3.2, RAMPS.iron).ellipse(30, 18.6 + b, 3.8, 3.2, RAMPS.iron);
    });
  }
  // 두개골
  p.part(bone[3], (q) => q.ellipse(22.4, 9 + b, 8.2, 7.4, bone).polygon([[17.6, 13 + b], [28.4, 13 + b], [27.6, 18 + b], [18.6, 18 + b]], bone));
  p.ellipse(19, 9.6 + b, 2.2, 2.4, "#1d1722").ellipse(26.6, 9.6 + b, 2.2, 2.4, "#1d1722");
  const eye = gear === "robe" ? "#7dffb8" : "#ff6a4a";
  p.dot(18.8, 9 + b, eye, 2, 2).dot(26.4, 9 + b, eye, 2, 2).dot(22.4, 12.4 + b, "#1d1722", 1, 2);
  p.line(19.4, 16 + b, 27, 16 + b, 1, "#1d1722").dots("#1d1722", [20.4, 17 + b], [22.6, 17 + b], [24.8, 17 + b]);
  if (gear === "armor") p.part(steel[3], (q) => q.ellipse(22.4, 6.6 + b, 9, 7, RAMPS.iron, (x, y) => y < 6 + b).line(13.6, 6 + b, 31.2, 6 + b, 1.8, steel));
  if (gear === "robe" && !crown) p.part(robe[3], (q) => q.polygon([[13.6, 14 + b], [13, 5 + b], [19, -1 + b], [27, -1 + b], [32, 5 + b], [31, 14 + b], [29.4, 6 + b], [22.4, 2.6 + b], [15.4, 6 + b]], robe));
  if (crown) paintBossCrown(p, 22.4, 0 + b);
  // 팔과 무기
  p.part(bone[3], (q) => q.line(15.6, 19 + b, 11 + stride * 0.4, 27 + b, 1.8, bone).ellipse(11 + stride * 0.4, 28 + b, 1.8, 1.8, bone));
  if (gear === "robe") {
    p.part(wood[3], (q) => q.line(36, 39, 38, 6 + b, 2, wood));
    p.part("#1d6b52", (q) => q.ellipse(38.4, 3.4 + b, 4.2, 4.2, ["#ffffff", "#8dffcb", "#37c78e", "#1d6b52"]));
    p.line(33.6, 6 + b, 36, 9 + b, 1.4, gold[1]).line(43, 6 + b, 40.4, 9 + b, 1.4, gold[1]);
  } else {
    paintBlade(p, [34, 26 + b], [42, 6 + b], { width: gear === "armor" ? 2.4 : 1.6, ramp: gear === "armor" ? RAMPS.iron : ["#e9e3d0", "#b7b3a4", "#84826f", "#4a493e"], trim: RAMPS.wood, guard: 3 });
  }
  p.part(bone[3], (q) => q.line(28.6, 19 + b, gear === "robe" ? 36 : 33.4, 25 + b, 1.8, bone).ellipse(gear === "robe" ? 36.8 : 34, 25.6 + b, 1.9, 1.9, bone));
  return p.outline(OUTLINE).toSprite(22, 39);
}

function paintDragon(skin, { scale }, step) {
  const { bone, gold } = RAMPS;
  const p = makeBeast(scale, 74, 58);
  const b = step % 2 ? -1 : 0;
  const flap = [-8, -2, 6, -2][step];
  const belly = ["#fff0b8", "#eec46a", "#bb8538", "#74491d"];
  const wing = (dx, ramp) => p.part(skin[3], (q) => {
    q.polygon([[22 + dx, 19 + b], [15 + dx, 6 + flap], [4 + dx, -6 + flap], [1 + dx, 6 + flap * 0.7], [-3 + dx, 12 + flap * 0.4], [3 + dx, 14 + flap * 0.3], [5 + dx, 21 + b], [12 + dx, 20 + b], [16 + dx, 26 + b]], ramp);
    q.line(21 + dx, 19 + b, 5 + dx, -5 + flap, 1.8, skin[0]).line(15 + dx, 7 + flap, 4 + dx, 14 + flap * 0.3, 1, skin[3]).line(17 + dx, 12 + flap * 0.8, 11 + dx, 20 + b, 1, skin[3]);
  });
  wing(9, [skin[2], skin[2], skin[3], skin[3]]);
  // 꼬리
  p.part(skin[3], (q) => q.line(12, 31 + b, 3, 34, 5, skin).line(3, 34, -2, 30, 3.4, skin).polygon([[-2, 31], [-2.6, 25], [2, 28.6]], gold));
  for (const [x, move] of [[15, [-3, 0, 3, 0][step]], [28, [3, 0, -3, 0][step]]]) {
    p.part(skin[3], (q) => q.line(x, 30 + b, x + move, 35.6, 5.6, skin).ellipse(x + move + 1.6, 37.6, 4.6, 1.9, skin)).dots(bone[0], [x + move + 4, 38], [x + move + 2, 38.4]);
  }
  // 몸통, 목, 배
  p.part(skin[3], (q) => {
    q.ellipse(21, 27 + b, 12, 8.6, skin).line(29, 23 + b, 36, 11 + b, 8, skin);
    for (const [x, y] of [[13, 19], [18, 17.6], [24, 17.4]]) q.polygon([[x - 1.6, y + 2 + b], [x, y - 2.6 + b], [x + 1.8, y + 2 + b]], gold);
    q.dots(skin[0], [14, 23 + b], [18, 21 + b], [16, 26 + b], [22, 24 + b]).dots(skin[2], [15, 29 + b], [19, 28 + b], [23, 28 + b]);
  });
  p.polygon([[30, 17 + b], [35, 11 + b], [39.6, 14 + b], [36, 22 + b], [31, 32 + b], [24, 35 + b], [27, 28 + b]], belly);
  for (const [x, y] of [[29, 30], [31.6, 26], [33.6, 21.6], [35.6, 17.4]]) p.line(x - 2.4, y + b, x + 2, y + 0.8 + b, 1, belly[2]);
  wing(0, [skin[0], skin[1], skin[1], skin[2]]);
  // 머리
  p.part(bone[3], (q) => q.polygon([[33, 5 + b], [26, -1 + b], [24, -5 + b], [31, -3 + b], [37, 2 + b]], bone).polygon([[38, 3 + b], [34, -4 + b], [34.6, -8 + b], [39, -4 + b], [41.6, 1.6 + b]], bone));
  p.part(skin[3], (q) => {
    q.ellipse(38, 7 + b, 6.4, 5.4, skin).polygon([[40, 3 + b], [52, 6.6 + b], [53, 10 + b], [41, 11.4 + b]], skin);
    q.polygon([[39, 12 + b], [50, 12.6 + b], [48.6, 15 + b], [39, 15 + b]], [skin[1], skin[2], skin[2], skin[3]]);
  });
  p.line(41, 12 + b, 51.6, 11.6 + b, 1.2, "#3c0f16");
  p.dots("#ffffff", [44, 11 + b], [47, 11.2 + b], [50, 11 + b], [45.4, 12.6 + b], [48.4, 12.6 + b]);
  p.dot(40.4, 5 + b, "#ffe45c", 3, 2).dot(41.8, 5 + b, "#7a1212", 1, 2).dot(51, 7.6 + b, "#2a0a10").line(38.6, 3.6 + b, 43, 4.4 + b, 1, skin[3]);
  return p.outline(OUTLINE).toSprite(22, 39);
}

function paintDarkKnight(skin, { scale }, step) {
  const fierce = skin === RAMPS.crimson;
  const cloth = fierce ? RAMPS.crimson : RAMPS.violet;
  const trim = fierce ? RAMPS.fire : RAMPS.violet;
  const glow = fierce ? RAMPS.fire : RAMPS.purple;
  const { dark: metal, gold, leather, white } = RAMPS;
  const b = step % 2 ? -1 : 0;
  const ratio = scale / 0.9;
  const p = new Painter(Math.ceil(60 * ratio), Math.ceil(52 * ratio), { scale, x: 2 * ratio, y: 14 * ratio });
  // 망토
  p.part(cloth[3], (q) => {
    q.polygon([[17, 19 + b], [30, 19 + b], [30, 34], [26, 37], [21, 35], [16, 38], [10, 36], [13, 27]], cloth);
    q.line(15, 25, 13, 36, 1, cloth[3]).line(19, 26, 18, 35, 1, cloth[2]).line(11, 35, 16, 37, 1, trim[1]).line(16, 37, 21, 34, 1, trim[1]);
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
  // 깃털과 투구
  p.part(cloth[3], (q) => {
    q.ellipse(23, 2 + b, 4, 3, cloth).ellipse(18.5, 3 + b, 4, 2.8, cloth).ellipse(14.5, 6 + b, 2.8, 3.2, cloth);
    q.line(24, 3 + b, 17, 3 + b, 1, cloth[2]).line(17, 3 + b, 14, 8 + b, 1, cloth[2]);
  });
  p.part(trim[3], (q) => {
    q.ellipse(24, 11 + b, 7.8, 7.8, trim);
    q.polygon([[16.4, 11 + b], [31.6, 11 + b], [30.6, 17.5 + b], [27, 19 + b], [18, 18.5 + b]], trim);
    q.line(24.5, 4 + b, 26, 10 + b, 1.4, cloth[1]);
    q.polygon([[19.5, 10 + b], [32, 10 + b], [31.6, 13 + b], [20.5, 13 + b]], "#15161c").line(19, 9.2 + b, 32, 9.2 + b, 1, trim[0]);
    q.dots(glow[0], [23.5, 11 + b], [28.5, 11 + b]);
    q.dots("#2a2d36", [23, 15 + b], [25.3, 15 + b], [27.6, 15 + b], [24.2, 16.8 + b], [26.5, 16.8 + b]);
  });
  for (const [root, tip] of [[17, 10], [28.5, 36]]) {
    p.part(gold[3], (q) => q.polygon([[root, 10 + b], [tip, 2 + b], [tip + (root - tip) * 0.18, 8 + b], [root, 13.5 + b]], white).line(root, 11.5 + b, tip + (root - tip) * 0.25, 6 + b, 1, gold[1]));
  }
  for (const x of [15.5, 32.5]) p.part(metal[3], (q) => q.ellipse(x, 21 + b, 4, 3.6, trim).line(x - 3, 23 + b, x + 3, 23 + b, 1, trim[1]));
  // 대검
  p.part(metal[3], (q) => q.line(33, 22 + b, 36, 27 + b, 3.6, metal));
  paintBlade(p, [37, 27 + b], [45, -3 + b], { width: 3.4, ramp: [glow[0], glow[0], glow[1], glow[3]], trim, guard: 5.4, grip: 6 });
  p.part(metal[3], (q) => q.ellipse(37, 27 + b, 2.4, 2.3, metal));
  p.part(metal[3], (q) => q.line(16, 22 + b, 13, 28 + b, 3.6, metal).ellipse(13, 29 + b, 2.3, 2.2, metal));
  for (const x of [16, 32]) p.part(trim[3], (q) => q.ellipse(x, 20 + b, 2.6, 2.2, trim));
  return p.outline(OUTLINE).toSprite(24, 39);
}

const ENEMY_PAINTERS = {
  goblin: paintGoblin, wolf: paintWolf, orc: paintOrc, golem: paintGolem, bat: paintBat,
  ghost: paintGhost, skeleton: paintSkeleton, dragon: paintDragon, knight: paintDarkKnight,
};

const enemyArtCache = new Map();

// 걷는 동작 4장. 처음 나올 때 그려서 보관한다
function enemyArt(type) {
  if (!enemyArtCache.has(type)) {
    const def = ENEMIES[type];
    const skin = RAMPS[def.skin === "green" && def.art === "goblin" ? "goblin" : def.skin];
    const options = { ...def, scale: 0.8 * (def.size ?? 1) };
    enemyArtCache.set(type, [0, 1, 2, 3].map((step) => ENEMY_PAINTERS[def.art](skin, options, step)));
  }
  return enemyArtCache.get(type);
}
