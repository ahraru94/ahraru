// 도구 도트 그림. 바닥 가운데는 (24, 39). 탄 캐릭터는 뒤판과 앞판 사이에 그려진다.
// 앞쪽만 공격하는 도구는 옆모습 말고도 아래(Down)와 위(Up)를 보는 그림이 따로 있다
// 10레벨마다 쇠 색이 좋아진다

function toolMetal(level) {
  return [RAMPS.steel, RAMPS.iron, RAMPS.gold, RAMPS.ice, RAMPS.purple, RAMPS.crimson][Math.floor(level / 10)] ?? RAMPS.steel;
}

function paintWheel(p, x, y, r, metal) {
  p.part(OUTLINE, (q) => {
    q.ellipse(x, y, r, r, RAMPS.wood).ellipse(x, y, r - 1.6, r - 1.6, RAMPS.wood[2]);
    q.line(x - r + 1.6, y, x + r - 1.6, y, 1.4, RAMPS.wood[0]).line(x, y - r + 1.6, x, y + r - 1.6, 1.4, RAMPS.wood[0]).ellipse(x, y, 1.6, 1.6, metal);
  });
}

// 앞이나 뒤에서 본 바퀴 두 개
function paintWheelPair(p, left, right, y, metal) {
  p.part(OUTLINE, (q) => {
    for (const x of [left, right]) q.ellipse(x, y, 2.6, 5, RAMPS.wood).ellipse(x, y, 1, 1.6, metal);
  });
}

function paintRamHead(p, y, r, metal) {
  const { bone } = RAMPS;
  p.part(bone[3], (q) => {
    for (const s of [-1, 1]) q.line(24 + s * (r - 1), y - 2, 24 + s * (r + 4), y - 5, 2.4, bone).line(24 + s * (r + 4), y - 5, 24 + s * (r + 5), y, 2, bone);
  });
  p.part(metal[3], (q) => q.ellipse(24, y, r, r * 0.92, metal));
}

function paintBow(p, y, bend, pull, metal) {
  p.line(8, y, 24, pull, 1, "#eef2f2").line(40, y, 24, pull, 1, "#eef2f2");
  p.part(metal[3], (q) => {
    let from = [8, y];
    for (let i = 1; i <= 12; i++) {
      const to = [8 + (32 * i) / 12, y + Math.sin((i / 12) * Math.PI) * bend];
      q.line(...from, ...to, 2.8, metal);
      from = to;
    }
  });
}

const FLAME = ["#ffffff", "#ffe27a", "#ffa63a", "#e2602c"];
const burstAt = (x, y, r) => Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  return [x + Math.cos(angle) * (i % 2 ? r * 0.55 : r), y + Math.sin(angle) * (i % 2 ? r * 0.55 : r)];
});

const TOOL_PAINTERS = {
  ram(back, p, metal, firing) {
    const { wood, leather, red } = RAMPS;
    const x = firing ? 9 : 0;
    p.part(wood[3], (q) => q.polygon([[7, 31], [40, 31], [40, 35], [7, 35]], wood).line(9, 24, 9, 32, 2, wood).line(37, 24, 37, 32, 2, wood));
    // 앞뒤로 움직이는 통나무와 쇠머리
    p.part(wood[3], (q) => {
      q.line(5 + x, 27.6, 40 + x, 27.6, 5.6, wood);
      for (const at of [10, 18, 26, 34]) q.line(at + x, 25, at + x, 30, 1.4, metal[2]);
    });
    p.part(metal[3], (q) => {
      q.polygon([[39 + x, 23.4], [45 + x, 24], [49 + x, 27.6], [45 + x, 31.4], [39 + x, 32]], metal);
      q.line(41 + x, 24, 38 + x, 20, 1.8, RAMPS.bone).line(38 + x, 20, 42 + x, 18.6, 1.6, RAMPS.bone);
    });
    p.dot(43 + x, 26, "#ff7a4a", 1, 2);
    p.part(leather[3], (q) => q.line(12, 24, 14 + x * 0.4, 27, 1.2, leather).line(32, 24, 32 + x * 0.4, 27, 1.2, leather));
    p.polygon([[6, 22.6], [41, 22.6], [41, 24.8], [6, 24.8]], red);
    paintWheel(p, 13, 35.4, 4.4, metal);
    paintWheel(p, 34, 35.4, 4.4, metal);
  },
  ramDown(back, p, metal, firing) {
    const { wood, red } = RAMPS;
    const y = firing ? 34 : 30.5;
    p.part(wood[3], (q) => q.polygon([[10, 27], [38, 27], [38, 34], [10, 34]], wood).line(12, 21, 12, 29, 2.2, wood).line(36, 21, 36, 29, 2.2, wood));
    p.polygon([[8, 19.6], [40, 19.6], [40, 22.4], [8, 22.4]], red);
    paintWheelPair(p, 9.5, 38.5, 34.5, metal);
    paintRamHead(p, y, 7, metal);
    p.dot(21, y - 2.4, "#ff7a4a", 1, 2).dot(26, y - 2.4, "#ff7a4a", 1, 2);
    p.part(metal[3], (q) => q.polygon([[21.4, y + 1.4], [26.6, y + 1.4], [24, y + 5]], metal));
  },
  ramUp(back, p, metal, firing) {
    const { wood, red } = RAMPS;
    const y = firing ? 5 : 11;
    paintRamHead(back, y, 5.6, metal);
    back.part(wood[3], (q) => {
      q.line(24, y + 5, 24, 30, 7, wood);
      for (const at of [y + 7, y + 13]) q.line(20.6, at, 27.4, at, 1.4, metal[2]);
    });
    p.part(wood[3], (q) => q.polygon([[10, 27], [38, 27], [38, 34], [10, 34]], wood).line(12, 21, 12, 29, 2.2, wood).line(36, 21, 36, 29, 2.2, wood));
    p.polygon([[8, 19.6], [40, 19.6], [40, 22.4], [8, 22.4]], red);
    p.part(wood[3], (q) => q.ellipse(24, 30, 4.8, 4.6, wood).ellipse(24, 30, 3, 2.8, wood[0]).ellipse(24, 30, 1.2, 1.1, wood[2]));
    paintWheelPair(p, 9.5, 38.5, 34.5, metal);
  },
  ballista(back, p, metal, firing) {
    const { wood } = RAMPS;
    p.part(wood[3], (q) => q.polygon([[21, 28], [27, 28], [33, 38], [15, 38]], wood).line(14, 38, 34, 38, 2.4, wood));
    const pull = firing ? 34 : 19;
    p.line(38, 13, pull, 25, 1, "#eef2f2").line(38, 37, pull, 25, 1, "#eef2f2");
    p.part(metal[3], (q) => {
      let from = [37, 12];
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        const to = [37 + Math.sin(t * Math.PI) * 6, 12 + 26 * t];
        q.line(...from, ...to, 2.8, metal);
        from = to;
      }
    });
    p.part(wood[3], (q) => q.line(12, 26, 43, 25, 4.2, wood).line(14, 25, 40, 24, 1, wood[0]));
    if (!firing) {
      p.part(OUTLINE, (q) => q.line(20, 23.6, 47, 23, 1.6, RAMPS.wood[0]).polygon([[46, 19.8], [54, 23], [46, 26]], metal).polygon([[18, 21], [22, 23.4], [18, 26]], RAMPS.red));
    }
    paintWheel(p, 17, 36, 3.4, metal);
    paintWheel(p, 31, 36, 3.4, metal);
  },
  ballistaDown(back, p, metal, firing) {
    const { wood, red } = RAMPS;
    p.part(wood[3], (q) => q.polygon([[19, 26], [29, 26], [33, 37], [15, 37]], wood).line(13, 37.4, 35, 37.4, 2.4, wood));
    paintWheelPair(p, 11, 37, 36, metal);
    p.part(wood[3], (q) => q.line(24, 15, 24, 33, 4.4, wood));
    paintBow(p, 22, 8, firing ? 23 : 15, metal);
    if (firing) return;
    p.part(OUTLINE, (q) => q.line(24, 14, 24, 36, 1.6, wood[0]).polygon([[20.6, 34.6], [27.4, 34.6], [24, 41]], metal).polygon([[21.6, 12], [26.4, 12], [24, 17]], red));
  },
  ballistaUp(back, p, metal, firing) {
    const { wood, red } = RAMPS;
    back.part(wood[3], (q) => q.line(24, 11, 24, 32, 4.4, wood));
    paintBow(back, 20, -8, firing ? 19 : 27, metal);
    if (!firing) back.part(OUTLINE, (q) => q.line(24, 28, 24, 5, 1.6, wood[0]).polygon([[20.6, 6], [27.4, 6], [24, -1]], metal).polygon([[21.6, 30], [26.4, 30], [24, 25]], red));
    p.part(wood[3], (q) => q.polygon([[19, 28], [29, 28], [33, 37], [15, 37]], wood).line(13, 37.4, 35, 37.4, 2.4, wood));
    paintWheelPair(p, 11, 37, 36, metal);
  },
  catapult(back, p, metal, firing) {
    const { wood, stone } = RAMPS;
    back.part(wood[3], (q) => q.line(30, 34, 30, 14, 3, wood).line(26, 14, 34, 14, 2.6, wood));
    const tip = firing ? [30, 3] : [7, 19];
    back.part(wood[3], (q) => q.line(30, 29, ...tip, 3, wood));
    back.part(metal[3], (q) => q.ellipse(tip[0], tip[1], 5, 3.6, metal));
    if (!firing) back.part(stone[3], (q) => q.ellipse(tip[0], tip[1] - 3.4, 4.2, 3.8, stone));
    p.part(wood[3], (q) => {
      q.polygon([[7, 30], [41, 30], [41, 34.6], [7, 34.6]], wood).line(8, 31, 40, 31, 1, wood[0]);
      q.line(36, 31, 30.6, 17, 2.2, wood).dots(metal[0], [10, 32], [20, 32], [30, 32], [38, 32]);
    });
    paintWheel(p, 13, 35, 4.6, metal);
    paintWheel(p, 35, 35, 4.6, metal);
  },
  cannon(back, p, metal, firing) {
    const { wood, black } = RAMPS;
    const x = firing ? -3 : 0;
    p.part(wood[3], (q) => q.polygon([[9 + x, 30], [30 + x, 27], [35 + x, 35], [7 + x, 36]], wood));
    const barrel = metal === RAMPS.steel ? black : metal;
    p.part(barrel[3], (q) => {
      q.line(14 + x, 28.4, 43 + x, 20, 10.4, barrel).ellipse(12.6 + x, 28.8, 5.6, 5.6, barrel);
      q.line(41 + x, 14.6, 45 + x, 25, 3, RAMPS.gold).line(24 + x, 20, 27 + x, 30, 2, RAMPS.gold);
    });
    p.ellipse(46.4 + x, 19.4, 1.8, 3.6, "#120f16");
    p.part(OUTLINE, (q) => q.line(10 + x, 24, 7 + x, 19, 1.2, RAMPS.bone[1])).dot(6 + x, 17.4, firing ? "#fff3b0" : "#ff9a4a", 2, 2);
    if (firing) p.polygon([[45, 14], [52, 9], [52, 14], [59, 13], [54, 18], [59, 23], [51, 22], [48, 26]], ["#ffffff", "#ffe27a", "#ffa63a", "#e2602c"]);
    paintWheel(p, 21, 34.4, 5.2, metal);
  },
};

Object.assign(TOOL_PAINTERS, {
  cannonDown(back, p, metal, firing) {
    const { wood, black, gold } = RAMPS;
    const barrel = metal === RAMPS.steel ? black : metal;
    const y = firing ? 26 : 29;
    p.part(wood[3], (q) => q.polygon([[14, 25], [34, 25], [37, 35], [11, 35]], wood));
    paintWheelPair(p, 10, 38, 33.6, metal);
    p.part(barrel[3], (q) => q.line(24, y - 13, 24, y - 3, 11, barrel).line(18.6, y - 9, 29.4, y - 9, 1.8, gold));
    p.part(gold[3], (q) => q.ellipse(24, y, 7.4, 6.4, gold).ellipse(24, y, 5.8, 5, barrel).ellipse(24, y + 0.3, 4, 3.4, "#120f16"));
    if (firing) p.polygon(burstAt(24, 33, 9), FLAME);
  },
  cannonUp(back, p, metal, firing) {
    const { wood, black, gold, bone } = RAMPS;
    const barrel = metal === RAMPS.steel ? black : metal;
    const y = firing ? 13 : 10;
    if (firing) back.polygon(burstAt(24, 5, 9), FLAME);
    back.part(barrel[3], (q) => q.line(24, y + 2, 24, y + 17, 10.4, barrel).line(18, y + 1, 30, y + 1, 3, gold).line(18.6, y + 11, 29.4, y + 11, 1.8, gold));
    p.part(wood[3], (q) => q.polygon([[14, 26], [34, 26], [37, 35], [11, 35]], wood));
    p.part(barrel[3], (q) => q.ellipse(24, y + 19, 6.2, 5.6, barrel).ellipse(24, y + 25, 2, 2, barrel));
    p.part(OUTLINE, (q) => q.line(24, y + 15, 26, y + 11, 1.2, bone[1])).dot(26, y + 9, firing ? "#fff3b0" : "#ff9a4a", 2, 2);
    paintWheelPair(p, 10, 38, 33.6, metal);
  },
});

// 건물. 왼쪽에 건물이 서고, 들어간 캐릭터는 오른쪽 앞(BUILDING_SEAT)에 선다
Object.assign(TOOL_PAINTERS, {
  // 보랏빛 지붕을 얹은 돌탑과 떠 있는 수정
  tower(back, p, metal, firing) {
    const { stone, purple, violet, crystal, wood } = RAMPS;
    const lamp = firing ? "#ffffff" : "#ffe27a";
    p.part(stone[3], (q) => q.polygon([[4, 34], [44, 34], [46, 39], [2, 39]], stone).line(4, 35, 44, 35, 1, stone[0]));
    p.part(stone[3], (q) => {
      q.polygon([[9, 6], [29, 6], [31, 36], [7, 36]], stone);
      for (const [x, y, w] of [[11, 12, 5], [20, 15, 6], [10, 20, 4], [23, 22, 5], [12, 28, 5], [24, 30, 4]]) q.line(x, y, x + w, y, 1, stone[2]);
    });
    p.part(stone[3], (q) => q.polygon([[5.6, 3], [32.4, 3], [31, 8], [7, 8]], stone).line(6, 7.4, 32, 7.4, 1.4, metal));
    p.part(purple[3], (q) => {
      q.polygon([[19, -13.6], [34, 4], [4, 4]], purple);
      q.line(9, 0.6, 29, 0.6, 1, violet[2]).line(12.6, -4, 25.4, -4, 1, violet[2]);
    });
    p.part(metal[3], (q) => q.ellipse(19, -13, 2, 2, metal));
    p.part(wood[3], (q) => q.polygon([[14.4, 26], [16, 22.6], [19, 21.4], [22, 22.6], [23.6, 26], [23.6, 36], [14.4, 36]], wood).line(19, 23, 19, 35, 1, wood[2]).dot(21, 29, metal[0], 1, 2));
    for (const x of [13.4, 21.6]) p.part(stone[3], (q) => q.polygon([[x, 12], [x + 1.6, 10], [x + 3.4, 12], [x + 3.4, 17], [x, 17]], lamp));
    // 마력을 모으는 수정
    p.part(stone[3], (q) => q.polygon([[34, 27], [42, 27], [41, 36], [35, 36]], stone).line(33.6, 27.4, 42.4, 27.4, 1.6, metal));
    const y = firing ? 11 : 13;
    p.part(purple[3], (q) => q.polygon([[38, y - 5], [42.4, y + 2], [38, y + 10], [33.6, y + 2]], firing ? crystal : purple).polygon([[38, y - 3], [40, y + 2], [38, y + 6], [36, y + 2]], "#efe0ff"));
    p.dots("#d6b8ff", [31.6, y - 2], [44, y + 7], [33, y + 11], [43, y - 5]);
  },
  // 붉은 줄무늬 천막과 짚으로 만든 허수아비
  camp(back, p, metal, firing) {
    const { red, white, wood, leather, yellow, steel, bone } = RAMPS;
    p.part(wood[3], (q) => q.line(17, 8, 17, -11, 1.6, wood));
    p.part(red[3], (q) => q.polygon([[17.6, -11], [30, -8.4], [26.6, -5.6], [30, -2.4], [17.6, -3.6]], red).polygon([[20, -8.6], [23.4, -7.8], [23.4, -5.4], [20, -5.8]], metal));
    p.part(red[3], (q) => {
      q.polygon([[17, 3], [33, 36], [1, 36]], bone);
      q.polygon([[17, 3], [8, 36], [1, 36]], red).polygon([[17, 3], [33, 36], [26, 36]], red).polygon([[17, 3], [19.6, 36], [14.4, 36]], red);
    });
    p.part(leather[3], (q) => q.polygon([[17, 17], [22.4, 36], [11.6, 36]], "#2a1a18").polygon([[17, 17], [13.4, 27], [8.6, 36], [12.4, 36]], white));
    p.part(metal[3], (q) => q.ellipse(17, 3, 2.2, 2.2, metal));
    // 방패와 엇갈린 칼
    p.part(OUTLINE, (q) => q.line(1, 38, 10, 24, 1.8, steel).line(10, 38, 1, 24, 1.8, steel).line(1.4, 34, 4.6, 36.4, 1.6, metal).line(9.6, 34, 6.4, 36.4, 1.6, metal));
    // 허수아비
    const lean = firing ? 2 : 0;
    p.part(wood[3], (q) => q.line(37, 38, 37 + lean, 14, 2.2, wood).line(29 + lean, 19, 45 + lean, 19, 2, wood));
    p.part(yellow[3], (q) => {
      q.polygon([[32 + lean, 17], [42 + lean, 17], [41, 31], [33, 31]], yellow).ellipse(37 + lean, 11.4, 4.6, 4.8, yellow);
      q.line(32.6 + lean, 21, 41.4 + lean, 21, 1, yellow[3]).line(33, 27, 41, 27, 1, yellow[3]).dots(yellow[0], [35, 24], [39, 25], [36, 30], [40, 18]);
    });
    p.part(steel[3], (q) => q.polygon([[32 + lean, 10.4], [33.6 + lean, 6], [37 + lean, 4.6], [40.4 + lean, 6], [42 + lean, 10.4]], metal));
    p.part(red[3], (q) => q.ellipse(37 + lean, 24, 3, 3, red).ellipse(37 + lean, 24, 1.4, 1.4, white));
  },
  // 초록 지붕의 망루에 걸린 큰 과녁
  archery(back, p, metal, firing) {
    const { wood, green, white, red, bone, leather } = RAMPS;
    p.part(wood[3], (q) => q.line(6, 38, 9, 2, 2.6, wood).line(30, 38, 27, 2, 2.6, wood).line(7, 34, 28, 22, 1.6, wood).line(29, 34, 8, 22, 1.6, wood));
    p.part(wood[3], (q) => q.polygon([[4, 5], [32, 5], [32, 9], [4, 9]], wood).line(5, 6, 31, 6, 1, wood[0]).dots(metal[0], [7, 7], [18, 7], [29, 7]));
    p.part(green[3], (q) => {
      q.polygon([[18, -12], [35, 0], [35, 3], [1, 3], [1, 0]], green);
      for (const [x, y] of [[9, -2], [15, -6], [21, -6], [27, -2], [5, 1], [12, 1], [19, 1], [26, 1]]) q.line(x, y, x + 2.4, y, 1, green[2]);
    });
    p.part(metal[3], (q) => q.polygon([[18, -14], [20, -11.6], [18, -9], [16, -11.6]], metal));
    // 과녁과 꽂힌 화살
    p.part(OUTLINE, (q) => {
      q.ellipse(18, 21, 11, 11, white).ellipse(18, 21, 8.6, 8.6, red).ellipse(18, 21, 6, 6, white).ellipse(18, 21, 3.4, 3.4, red).ellipse(18, 21, 1.4, 1.4, RAMPS.gold);
    });
    for (const [x, y] of firing ? [[18, 21], [21, 17], [13, 24]] : [[21, 17], [13, 24]]) {
      p.part(OUTLINE, (q) => q.line(x, y, x - 6, y - 4, 1, bone).line(x - 6.6, y - 6, x - 5, y - 3, 1.6, RAMPS.orange));
    }
    // 화살이 가득한 통
    p.part(OUTLINE, (q) => {
      for (const [x, tip] of [[34.6, 13], [37, 10], [39.4, 12], [41.6, 14]]) q.line(38, 28, x, tip, 1, wood[0]).polygon([[x - 1.6, tip + 3], [x, tip - 2], [x + 1.6, tip + 3]], x === 37 ? RAMPS.orange : white);
    });
    p.part(leather[3], (q) => q.polygon([[32.4, 22], [43.6, 22], [42, 38], [34, 38]], leather).line(32.8, 26, 43, 26, 1.6, metal).line(33.6, 34, 42.4, 34, 1.6, metal));
  },
  // 하얀 기둥과 금빛 지붕, 꺼지지 않는 생명의 불
  shrine(back, p, metal, firing) {
    const { white, gold, teal, stone, soul } = RAMPS;
    const trim = metal === RAMPS.steel ? gold : metal;
    p.part(stone[3], (q) => q.polygon([[4, 32], [44, 32], [45, 35], [3, 35]], white).polygon([[2, 35], [46, 35], [47, 39], [1, 39]], stone).line(2, 35.6, 46, 35.6, 1, white[0]));
    p.part(stone[3], (q) => q.polygon([[7, 6], [41, 6], [41, 32], [7, 32]], ["#5d7f86", "#3f5d68", "#2b434f", "#1c2d38"]));
    p.part(stone[3], (q) => {
      for (const x of [7, 17, 31, 41]) {
        q.polygon([[x - 2.4, 8], [x + 2.4, 8], [x + 2.4, 31], [x - 2.4, 31]], white).line(x, 11, x, 28, 1, white[2]);
        q.line(x - 3, 8, x + 3, 8, 1.8, trim).line(x - 3, 31, x + 3, 31, 1.8, white);
      }
    });
    p.part(stone[3], (q) => q.polygon([[24, -10], [46, 3], [46, 6.6], [2, 6.6], [2, 3]], white).polygon([[24, -6], [37, 2.4], [11, 2.4]], teal).line(3, 5.4, 45, 5.4, 1.4, trim));
    p.part(trim[3], (q) => {
      q.ellipse(24, -9.4, 2.8, 2.8, trim).ellipse(24, -9.4, 1.2, 1.2, "#ffffff");
      q.line(24, -2.8, 24, 2, 1.8, trim).line(21.8, -0.8, 26.2, -0.8, 1.8, trim);
    });
    const y = firing ? 12 : 14;
    p.part(soul[3], (q) => q.polygon([[24, y], [27.6, y + 7], [27, y + 12], [21, y + 12], [20.4, y + 7]], soul).polygon([[24, y + 4], [25.8, y + 8], [24, y + 12], [22.2, y + 8]], "#ffffff"));
    p.part(trim[3], (q) => q.polygon([[19, 25], [29, 25], [27, 29], [21, 29]], trim).line(24, 29, 24, 32, 2.4, trim));
  },
});
const BUILDING_SEAT = { x: 8, y: 25 }; // 칸의 가운데에서 오른쪽으로, 칸의 위에서 아래로 (도트)

const toolArtCache = new Map();

// { idle: [뒤판, 앞판], attack: [뒤판, 앞판] }. view는 옆모습이면 "", 아니면 "Down"이나 "Up".
// 건물은 앞판이 비어 있어 캐릭터가 건물 앞에 선다
function toolArt(def, level, view = "") {
  const metal = toolMetal(level);
  const key = `${def.id}${view}/${Math.floor(level / 10)}`;
  if (!toolArtCache.has(key)) {
    const make = (firing) => {
      const [back, front] = [0, 1].map(() => (def.boon ? new Painter(50, 56, { scale: 0.95, x: 1, y: 16 }) : new Painter(62, 46, { scale: 0.95, x: 1, y: 5 })));
      if (def.boon) TOOL_PAINTERS[def.id](front, back, metal, firing);
      else TOOL_PAINTERS[def.id + view](back, front, metal, firing);
      return [back, front].map((p) => p.outline(OUTLINE).toSprite(24, 39));
    };
    toolArtCache.set(key, { idle: make(false), attack: make(true) });
  }
  return toolArtCache.get(key);
}
