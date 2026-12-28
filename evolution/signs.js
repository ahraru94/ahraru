// 지속 피해를 받는 적에게 붙는 표시. 몸이 물들고 불꽃, 독거품, 핏방울, 전기 같은 것이 붙어서 무엇에 당하고 있는지 보인다.
// 적이 많아도 느려지지 않게 그림은 미리 만들어 두고 붙이기만 한다

const TURNS = [0, 1, 2, 3]; // 흔들리는 그림은 네 장씩

// 불꽃. 아래는 둥글고 위로 갈수록 가늘다
function makeFlame(width, height, frame) {
  const [w, h] = [width + 6, height + 3];
  const p = new Painter(w, h);
  for (const [size, color] of [[1, "#e5492a"], [0.68, "#ff9a2e"], [0.36, "#fff0a0"]]) {
    p.fill(0, 0, w, h, (x, y) => {
      const up = (h - 1 - y) / (height * size); // 바닥이 0, 꼭대기가 1
      if (up < 0 || up > 1) return null;
      const half = (width / 2) * size * (up < 0.3 ? 0.6 + up * 1.33 : 1 - ((up - 0.3) / 0.7) ** 1.3);
      const sway = Math.sin(up * 4 + frame * 1.57) * up * width * 0.2;
      return Math.abs(x - w / 2 - sway) <= half ? color : null;
    });
  }
  return p.outline("#7a1c14").toSprite(w / 2, h - 1);
}

// 가운데에서 angle 쪽으로 튀는, 세 번 꺾인 전기
function makeSpark(angle, seed) {
  const p = new Painter(34, 34);
  const points = [[17, 17]];
  for (let i = 0; i < 3; i++) {
    const bend = angle + (hash(seed, i, 7) - 0.5) * 2.6;
    points.push([points[i][0] + Math.cos(bend) * 4.5, points[i][1] + Math.sin(bend) * 4.5]);
  }
  for (const [color, width] of [["#ffe14a", 2.4], ["#ffffff", 1]]) points.slice(1).forEach((point, i) => p.line(...points[i], ...point, width, color));
  return p.outline("#a8640c").toSprite(17, 17);
}

// 발을 휘감는 덩굴. side 쪽으로 휜다
function makeVine(height, side, frame) {
  const p = new Painter(24, height + 5);
  const at = (t) => [12 + Math.sin(t * 3 + frame * 1.57) * 2.5 * t + side * t * t * 5, height + 3 - t * height];
  for (let i = 0; i < 5; i++) p.line(...at(i / 5), ...at((i + 1) / 5), 1.8, "#6cc04a");
  const [x, y] = at(0.6);
  return p.dot(x + side * 2, y - 1, "#b4e888", 3, 2).outline("#1c4426").toSprite(12, height + 3);
}

// 발밑에 돋는 얼음 송곳
function makeCrystal(height) {
  return new Painter(9, height + 3).fill(0, 0, 8, height + 2, (x, y) => {
    const up = (height + 1 - y) / height;
    return up >= 0 && Math.abs(x - 4.5) <= 0.5 + 2.2 * (1 - up) ? (x < 4.5 ? "#e9fbff" : "#8fd3ef") : null;
  }).outline("#2f6f9e").toSprite(4.5, height + 1);
}

const SMALL_FLAMES = TURNS.map((frame) => makeFlame(7, [11, 9, 12, 10][frame], frame));
const TALL_FLAMES = TURNS.map((frame) => makeFlame(10, [17, 15, 18, 16][frame], frame));
const BUBBLES = [1.6, 2.6, 3.4].map((radius) => new Painter(10, 10).ellipse(5, 5, radius, radius, ["#e9ffb0", "#9be04c", "#6cb83a", "#3f8a34"]).outline("#25501f").toSprite(5, 5));
const BLOOD = new Painter(7, 8).dot(3, 1, "#f0364a", 1, 2).dot(2, 3, "#f0364a", 3, 3).dot(2, 4, "#ffb0b8").outline("#5e0c18").toSprite(3, 6);
const SPARKS = Array.from({ length: 16 }, (_, i) => makeSpark((i / 16) * Math.PI * 2, i));
const VINES = [14, 9, 12, 16].map((height, i) => TURNS.map((frame) => makeVine(height, i % 2 ? -1 : 1, frame)));
const CRYSTALS = [7, 5, 6, 8].map(makeCrystal);

const tints = new WeakMap(); // 그림 → { 색: 그 색으로 칠한 그림 }

// 그림의 모양 그대로 한 색으로 칠한 그림. 흐리게 겹치면 몸이 그 색으로 물든다
function tintOf(sprite, color) {
  if (!tints.has(sprite)) tints.set(sprite, {});
  const made = tints.get(sprite);
  if (!made[color]) {
    const copy = makeCanvas(sprite.width, sprite.height);
    const c = copy.getContext("2d");
    c.drawImage(sprite, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = color;
    c.fillRect(0, 0, copy.width, copy.height);
    made[color] = Object.assign(copy, { anchor: sprite.anchor, foot: sprite.foot });
  }
  return made[color];
}

// (x, y)를 바닥으로 삼아 그림을 size배로 그린다
function drawSign(sprite, x, y, size) {
  ctx.drawImage(sprite, Math.round(x) - sprite.anchor * size, Math.round(y) - sprite.foot * size, sprite.width * size, sprite.height * size);
}

// 표시마다: tint 몸을 물들이는 색, back 몸 뒤에 그리는 것, front 몸 앞에 그리는 것.
// (x, y) 발 가운데, half 몸 너비의 절반, tall 키, size 보스면 2, now 흐른 시간(밀리초), seed 적마다 다른 수
const SIGNS = {
  burn: {
    tint: "#ff5a14",
    back({ x, y, half, tall, size, now, seed }) {
      [[-0.95, 0.2], [0.95, 0.14], [0.1, 0.62]].forEach(([side, up], i) =>
        drawSign(TALL_FLAMES[Math.floor(now / 95 + i * 1.7 + seed) % 4], x + side * half, y - up * tall, size));
    },
    front({ x, y, half, tall, size, now, seed }) {
      [[-0.6, 0], [0.55, 0.02], [0, -0.03]].forEach(([side, up], i) =>
        drawSign(SMALL_FLAMES[Math.floor(now / 80 + i * 1.3 + seed) % 4], x + side * half, y - up * tall, size));
      for (let i = 0; i < 4; i++) {
        const rise = (now / 700 + i * 0.25 + seed) % 1;
        put(x + Math.sin(rise * 7 + i * 2) * half * 0.9, y - tall * (0.3 + rise * 0.85), rise < 0.5 ? "#ffe27a" : "#ff8a3a", 2 * size, 2 * size);
      }
    },
  },
  poison: {
    tint: "#58c22a",
    front({ x, y, half, tall, size, now, seed }) {
      for (let i = 0; i < 5; i++) {
        const rise = (now / 1300 + i * 0.2 + seed) % 1;
        const bubble = BUBBLES[rise > 0.88 ? 0 : (i * 2 + 1) % 3]; // 꼭대기에서는 터져서 작아진다
        drawSign(bubble, x + Math.sin(i * 2.4 + rise * 5) * half, y - 3 - tall * rise * 0.95, size);
      }
    },
  },
  bleed: {
    tint: "#d01830",
    front({ x, y, half, tall, size, now, seed }) {
      put(x - half * 0.7, y, "rgba(122, 14, 30, 0.7)", half * 1.4, 2 * size); // 바닥에 고인 피
      put(x - half * 0.45, y - size, "rgba(122, 14, 30, 0.7)", half * 0.9, 4 * size);
      for (let i = 0; i < 4; i++) {
        const fall = (now / 620 + i * 0.27 + seed) % 1;
        drawSign(BLOOD, x + [-0.7, 0.45, -0.1, 0.8][i] * half, y - tall * [0.62, 0.7, 0.5, 0.45][i] * (1 - fall * fall), size);
      }
    },
  },
  shock: {
    tint: "#ffe95a",
    front({ x, y, half, tall, size, now, seed }) {
      const beat = Math.floor(now / 75 + seed * 9); // 이만큼마다 다른 자리에서 튄다
      for (let i = 0; i < 3; i++) {
        const turn = Math.floor(hash(beat, i, 3) * SPARKS.length);
        const angle = (turn / SPARKS.length) * Math.PI * 2;
        drawSign(SPARKS[turn], x + Math.cos(angle) * half * 0.7, y - tall * 0.45 + Math.sin(angle) * tall * 0.35, size);
      }
    },
  },
  frost: {
    tint: "#6cc4f4",
    front({ x, y, half, tall, size, now, seed }) {
      CRYSTALS.forEach((crystal, i) => drawSign(crystal, x + [-0.9, -0.35, 0.3, 0.85][i] * half, y + 2, size));
      for (let i = 0; i < 4; i++) {
        const fall = (now / 1500 + i * 0.25 + seed) % 1;
        put(x + Math.sin(i * 2.1 + fall * 4) * half, y - tall * (1 - fall), i % 2 ? "#ffffff" : "#bfeaff", 2 * size, 2 * size);
      }
    },
  },
  thorn: {
    tint: "#3f9a3a",
    front({ x, y, half, size, now, seed }) {
      VINES.forEach((frames, i) => drawSign(frames[Math.floor(now / 260 + i + seed) % 4], x + [-0.95, -0.35, 0.35, 0.95][i] * half, y + 2, size));
    },
  },
};

// 지금 붙어 있는 표시들. 지속 피해(dots)와, 방금 번개를 맞았거나 불바다 같은 장판 위에 있는 것(signs)
const signsOf = ({ dots, signs }) => Object.keys(SIGNS).filter((kind) => dots[kind] || signs[kind] > state.time);
