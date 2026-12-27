// 풀밭, 길, 성 도트 그림

// 같은 자리는 새로고침해도 늘 같은 무늬가 나오게 하는 난수
function hash(x, y, salt = 0) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 0x100000000;
}

// 부드럽게 이어지는 얼룩. 칸 경계에서도 끊기지 않는다 (0~1)
function patchNoise(x, y, size, salt) {
  const gx = Math.floor(x / size);
  const gy = Math.floor(y / size);
  const smooth = (t) => t * t * (3 - 2 * t);
  const tx = smooth(x / size - gx);
  const ty = smooth(y / size - gy);
  const top = hash(gx, gy, salt) * (1 - tx) + hash(gx + 1, gy, salt) * tx;
  const bottom = hash(gx, gy + 1, salt) * (1 - tx) + hash(gx + 1, gy + 1, salt) * tx;
  return top * (1 - ty) + bottom * ty;
}

const CLIFF = 6; // 언덕 앞면의 높이(도트)

// 앞으로 길이 될 칸에 난 금. ways는 금이 이어지는 두 쪽 [dx, dy]
function drawCrack(put, tx, ty, ways) {
  const middle = TILE / 2;
  const wobble = (x, y, salt, size) => (hash(x, y, salt) - 0.5) * size;
  // 이웃한 두 칸은 맞닿은 변에서 같은 난수를 쓰므로 금이 끊기지 않는다
  const ends = ways.map(([dx, dy]) => {
    const slide = middle + wobble(tx * 2 + dx, ty * 2 + dy, 300, 12);
    return dx !== 0 ? [dx > 0 ? TILE : 0, slide] : [slide, dy > 0 ? TILE : 0];
  });
  let salt = 310;
  // 두 점 사이를 삐뚤빼뚤하게 잇는다
  const jagged = (a, b, rough) => {
    if (rough < 2) return [b];
    salt += 2;
    const mid = [(a[0] + b[0]) / 2 + wobble(tx, ty, salt, rough), (a[1] + b[1]) / 2 + wobble(tx, ty, salt + 1, rough)];
    return [...jagged(a, mid, rough / 2), ...jagged(mid, b, rough / 2)];
  };
  const trace = (points, paint) => points.slice(1).forEach(([x, y], i) => {
    const [fromX, fromY] = points[i];
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x - fromX), Math.abs(y - fromY))));
    for (let n = 0; n <= steps; n++) paint(Math.round(fromX + ((x - fromX) * n) / steps), Math.round(fromY + ((y - fromY) * n) / steps));
  });
  const center = [middle + wobble(tx, ty, 301, 8), middle + wobble(tx, ty, 302, 8)];
  const main = [ends[0], ...jagged(ends[0], center, 9), ...jagged(center, ends[1], 9)];
  const twigs = [0.25, 0.5, 0.75].map((at, i) => {
    const from = main[Math.floor(main.length * at)];
    const angle = hash(tx, ty, 303 + i) * Math.PI * 2;
    const reach = 7 + hash(tx, ty, 306 + i) * 6;
    return [from, ...jagged(from, [from[0] + Math.cos(angle) * reach, from[1] + Math.sin(angle) * reach], 5)];
  });
  const inside = (color, x, y, w, h) => { if (x >= 0 && y >= 0 && x < TILE && y < TILE) put(color, x, y, Math.min(w, TILE - x), Math.min(h, TILE - y)); };
  // 빛은 왼쪽 위에서 오므로 금의 아래쪽 가장자리가 밝다
  for (const line of [main, ...twigs]) trace(line, (x, y) => inside("#a9dc76", x, y + (line === main ? 2 : 1), 2, 1));
  trace(main, (x, y) => inside("#6b4a2b", x - 1, y - 1, 3, 3));
  for (const twig of twigs) trace(twig, (x, y) => inside("#5a4024", x, y, 1, 1));
  trace(main, (x, y) => inside("#2f2013", x, y, 1, 1));
}

function makeGrassTile(tiles, tx, ty, crack) {
  const kindOf = (x, y) => tiles[y]?.[x];
  const tile = makeCanvas(TILE, TILE + CLIFF);
  const c = tile.getContext("2d");
  const put = (color, x, y, w = 1, h = 1) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  const random = (n) => hash(tx, ty, 100 + n);

  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const wx = tx * TILE + x;
      const wy = ty * TILE + y;
      const tone = patchNoise(wx, wy, 26, 1) * 0.6 + patchNoise(wx, wy, 7, 2) * 0.3 + hash(wx, wy, 3) * 0.1;
      put(tone > 0.62 ? "#86be58" : tone > 0.47 ? "#79b14f" : tone > 0.33 ? "#6da548" : "#629a42", x, y);
    }
  }
  // 풀잎
  for (let i = 0; i < 15; i++) {
    const x = Math.floor(random(i) * 30);
    const y = 3 + Math.floor(random(i + 40) * 26);
    put("#558b3a", x, y, 1, 2);
    put("#94cc64", x + 1, y - 1, 1, 2);
  }
  // 풀 포기
  for (let i = 0; i < 2; i++) {
    const x = 3 + Math.floor(random(60 + i) * 22);
    const y = 8 + Math.floor(random(70 + i) * 18);
    put("#3f7431", x, y + 1, 6, 1);
    for (const [dx, height, color] of [[0, 3, "#4d8637"], [1, 5, "#5f9c41"], [2, 4, "#a3d96e"], [3, 6, "#5f9c41"], [4, 4, "#8cc65c"], [5, 3, "#4d8637"]]) {
      put(color, x + dx, y + 1 - height, 1, height);
    }
  }
  // 꽃, 버섯, 돌 가운데 하나
  const extra = random(80);
  const ex = 5 + Math.floor(random(81) * 20);
  const ey = 8 + Math.floor(random(82) * 17);
  if (extra < 0.24) {
    const petal = ["#ffffff", "#ffd75e", "#f59ac0", "#b9a4ff"][Math.floor(random(83) * 4)];
    for (const [dx, dy] of [[0, 0], [6, 3], [2, 6]].slice(0, 2 + Math.floor(random(84) * 2))) {
      put("#3f7431", ex + dx, ey + dy + 2, 1, 2);
      put(petal, ex + dx - 1, ey + dy, 3, 1);
      put(petal, ex + dx, ey + dy - 1, 1, 3);
      put("#e8913a", ex + dx, ey + dy);
    }
  } else if (extra < 0.31) {
    put("#3f7431", ex - 2, ey + 4, 7, 1);
    put("#f4ead2", ex, ey + 1, 2, 3);
    put("#d9473d", ex - 2, ey - 1, 6, 2);
    put("#f0705c", ex - 1, ey - 2, 4, 1);
    put("#ffffff", ex, ey - 1);
    put("#ffffff", ex + 2, ey);
  } else if (extra < 0.4) {
    put("#3f7431", ex - 1, ey + 3, 7, 1);
    put("#7d8584", ex, ey, 5, 3);
    put("#a9b1ae", ex + 1, ey - 1, 3, 2);
    put("#cfd5cf", ex + 1, ey - 1, 2, 1);
  }

  if (crack) drawCrack(put, tx, ty, crack.ways);

  // 길과 만나는 가장자리
  const meetsRoad = (dx, dy) => (kindOf(tx + dx, ty + dy) ?? "H") !== "H";
  for (let i = 0; i < TILE; i++) {
    const jag = hash(tx * TILE + i, ty, 5) < 0.4 ? 2 : 1;
    if (meetsRoad(0, -1)) { put("#b4e07e", i, 0); put("#94cc64", i, 1, 1, jag); }
    if (meetsRoad(-1, 0)) { put("#3f7431", 0, i); put("#578f3c", 1, i, jag, 1); }
    if (meetsRoad(1, 0)) { put("#3f7431", TILE - 1, i); put("#578f3c", TILE - 1 - jag, i, jag, 1); }
  }

  // 아래 칸도 풀밭이면 앞면이 보이지 않으니 그리지 않는다
  if (kindOf(tx, ty + 1) === "H") return tile;
  for (let y = 0; y < CLIFF; y++) {
    for (let x = 0; x < TILE; x++) {
      const tone = patchNoise(tx * TILE + x, y * 2, 4, 6);
      put(y === CLIFF - 1 ? "#3e2919" : tone > 0.6 ? "#96693f" : tone > 0.35 ? "#7c5432" : "#644126", x, TILE + y);
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = 2 + Math.floor(random(90 + i) * 12) + i * 14;
    put("#8d8c84", x, TILE + 2, 4, 2);
    put("#b5b4a8", x, TILE + 2, 3, 1);
  }
  for (let x = 0; x < TILE; x++) {
    const hang = 1 + Math.floor(hash(tx * TILE + x, ty, 7) * 4);
    put("#3f7431", x, TILE - 1, 1, hang);
    put("#578f3c", x, TILE - 2, 1, Math.max(1, hang - 1));
  }
  return tile;
}

function makeFlatTile(tiles, tx, ty) {
  const kind = tiles[ty][tx];
  const tile = makeCanvas(TILE, TILE);
  const c = tile.getContext("2d");
  const put = (color, x, y, w = 1, h = 1) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  const random = (n) => hash(tx, ty, 200 + n);
  const tones = kind === "#" ? ["#566164", "#475255", "#3a4447", "#2e3739"] : ["#e0c58e", "#d4b47c", "#c7a56c", "#b8945c"];

  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const wx = tx * TILE + x;
      const wy = ty * TILE + y;
      const tone = patchNoise(wx, wy, 18, 11) * 0.5 + patchNoise(wx, wy, 5, 12) * 0.35 + hash(wx, wy, 13) * 0.15;
      put(tones[tone > 0.63 ? 0 : tone > 0.45 ? 1 : tone > 0.3 ? 2 : 3], x, y);
    }
  }
  if (kind === "#") return tile;

  // 자갈과 잔금
  for (let i = 0; i < 4; i++) {
    const x = 2 + Math.floor(random(i) * 25);
    const y = 5 + Math.floor(random(i + 10) * 18);
    const wide = 2 + Math.floor(random(i + 20) * 3);
    put("#94744a", x, y + 2, wide + 1, 1);
    put("#8b8375", x, y, wide, 2);
    put("#bcb4a2", x, y, wide - 1, 1);
  }
  for (let i = 0; i < 3; i++) put("#a98652", 3 + Math.floor(random(30 + i) * 22), 6 + Math.floor(random(40 + i) * 18), 4, 1);

  if (kind === "B") {
    // 성 앞 돌바닥
    for (let row = 0; row < 6; row++) {
      for (let column = -1; column < 4; column++) {
        const x = column * 10 + (row % 2) * 5;
        const tone = hash(column, row, 21);
        put("#6f746f", x, row * 6, 10, 6);
        put(tone > 0.6 ? "#b3b7ad" : tone > 0.3 ? "#a2a69c" : "#91968c", x, row * 6, 9, 5);
        put("#c8ccc2", x, row * 6, 8, 1);
      }
    }
  } else if (kind === "S") {
    // 고블린이 나오는 소용돌이 문
    fillPixelCircle(c, 16, 15, 14, 0.86, "#463c4e");
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      put(i % 2 ? "#8d8396" : "#6d6377", Math.round(16 + Math.cos(angle) * 13) - 1, Math.round(15 + Math.sin(angle) * 11) - 1, 3, 3);
    }
    for (let y = 4; y < 27; y++) {
      for (let x = 4; x < 29; x++) {
        const dx = (x - 16) / 11;
        const dy = (y - 15) / 9.4;
        const far = Math.hypot(dx, dy);
        if (far > 1) continue;
        const swirl = Math.sin(Math.atan2(dy, dx) * 2 + far * 9);
        put(far < 0.16 ? "#ffffff" : far < 0.32 ? "#eab8ff" : swirl > 0.45 ? "#b45cf0" : swirl > -0.2 ? "#7a34b8" : "#3a1758", x, y);
      }
    }
  }
  if (tiles[ty - 1]?.[tx] === "H") put("rgba(60, 34, 16, 0.32)", 0, 0, TILE, 2), put("rgba(60, 34, 16, 0.16)", 0, 2, TILE, 2);
  return tile;
}

// 가로줄을 쌓아 만든 원. squash가 1보다 작으면 납작해진다
function fillPixelCircle(c, cx, cy, radius, squash = 1, color) {
  if (color) c.fillStyle = color;
  const tall = Math.round(radius * squash);
  for (let dy = -tall; dy <= tall; dy++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - (dy / (tall + 0.5)) ** 2)) * radius);
    c.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

// 맵의 칸 그림. crackAt(x, y)는 앞으로 길이 될 칸이면 그 칸을 돌려준다
function makeTileArt(tiles, crackAt) {
  return tiles.map((row, y) => row.map((kind, x) => (kind === "H" ? makeGrassTile(tiles, x, y, crackAt(x, y)) : makeFlatTile(tiles, x, y))));
}

// 바닥 가운데는 (20, 50)
function makeCastle(ruined) {
  const stone = ruined ? ["#8d9294", "#73797b", "#585e61", "#3c4144"] : ["#f1f2ea", "#ced3cd", "#a0a9aa", "#69757a"];
  const roof = ["#6cc0d8", "#36879f", "#24617a", "#143c50"];
  const { gold, wood, red } = RAMPS;
  const p = new Painter(34, 54, { scale: 0.82, x: 0.6, y: 10 });

  const bricks = (q, left, top, right, bottom) => {
    for (let y = top + 2, row = 0; y < bottom - 1; y += 3.7, row++) {
      for (let x = left + 1.5 + (row % 2) * 2.4; x < right - 2; x += 5) q.dot(x, y, hash(Math.round(x), row, 31) > 0.5 ? stone[2] : stone[0], 2, 1);
    }
  };
  const tower = (left, right, top, bottom) => p.part(stone[3], (q) => {
    q.polygon([[left, top], [right, top], [right, bottom], [left, bottom]], stone);
    bricks(q, left, top, right, bottom);
  });
  const collar = (left, right, y) => p.part(stone[3], (q) => {
    q.polygon([[left, y], [right, y], [right, y + 3], [left, y + 3]], stone);
    for (let x = left; x < right - 1; x += 4) q.polygon([[x, y - 2.4], [x + 2.4, y - 2.4], [x + 2.4, y], [x, y]], stone[1]);
  });
  const cone = (left, right, top, bottom) => p.part(roof[3], (q) => {
    const middle = (left + right) / 2;
    q.polygon([[middle, top], [right, bottom], [left, bottom]], roof);
    for (let y = top + 5; y < bottom; y += 3.6) {
      const half = ((y - top) / (bottom - top)) * (right - left) * 0.5;
      for (let x = middle - half + 1; x < middle + half - 1; x += 3) q.dot(x, y, roof[2]);
    }
    q.dot(middle - 0.5, top - 1, gold[1], 1, 2);
  });
  const windowAt = (x, y) => p.dot(x, y, OUTLINE, 3, 5).dot(x + 1.2, y + 1.2, ruined ? "#23282a" : "#ffd96a", 1, 3);

  if (ruined) {
    p.part(stone[3], (q) => {
      q.polygon([[3, 34], [6, 30], [9, 33], [12, 31], [12, 50], [3, 50]], stone);
      bricks(q, 3, 34, 12, 50);
    });
    p.part(stone[3], (q) => q.polygon([[28, 41], [31, 38], [34, 40], [37, 37], [37, 50], [28, 50]], stone));
    p.part(stone[3], (q) => {
      q.polygon([[11, 42], [15, 38], [18, 40], [23, 37], [26, 42], [29, 43], [29, 50], [11, 50]], stone);
      bricks(q, 11, 42, 29, 50);
    });
    p.part(OUTLINE, (q) => q.polygon([[16, 50], [16, 45], [20, 42], [24, 45], [24, 50]], "#201a1b"));
    p.line(17, 50, 22, 44, 1.4, wood).line(5, 30, 7, 38, 1, OUTLINE).line(32, 39, 31, 46, 1, OUTLINE);
    p.part(stone[3], (q) => q.ellipse(12, 49, 2.6, 1.8, stone).ellipse(27, 49, 3, 2, stone).ellipse(8, 50, 1.8, 1.2, stone));
    return p.outline(OUTLINE).toSprite(20, 50);
  }

  p.part(red[3], (q) => q.polygon([[21, -6], [30, -4.6], [27.6, -2.6], [30, -0.4], [21, -1]], red));
  p.line(20, 8, 20, -7, 1.2, wood[1]);
  tower(14, 26, 17, 40);
  collar(13, 27, 17);
  cone(12, 28, 3, 16);
  windowAt(18, 22);
  tower(9, 31, 33, 50);
  collar(9, 31, 32);
  for (const [left, right] of [[3, 12], [28, 37]]) {
    tower(left, right, 25, 50);
    collar(left - 1, right + 1, 24);
    cone(left - 2, right + 2, 11, 23);
    windowAt((left + right) / 2 - 1.6, 30);
  }
  // 성문
  p.part(stone[3], (q) => q.ellipse(20, 42, 5.8, 5.6, stone).polygon([[14.2, 42], [25.8, 42], [25.8, 50], [14.2, 50]], stone));
  p.part(OUTLINE, (q) => {
    q.ellipse(20, 42.6, 4, 4, wood).polygon([[16, 42], [24, 42], [24, 50], [16, 50]], wood);
    q.line(20, 39, 20, 50, 1, wood[3]).line(16, 43, 24, 43, 1, "#4b5358").line(16, 47, 24, 47, 1, "#4b5358").dot(21.4, 45, gold[0], 1, 1);
  });
  // 깃발 천과 담쟁이
  for (const x of [11.6, 26]) p.polygon([[x, 36], [x + 2.6, 36], [x + 2.6, 42.6], [x + 1.3, 41], [x, 42.6]], red);
  p.dots("#5c9a40", [3.4, 49], [4.6, 48], [3.4, 46.6], [4.8, 45], [3.6, 43], [36, 48.6], [35, 47], [36, 45.4]);
  p.dots("#86c25a", [4.2, 47.4], [3.4, 44.4], [35.4, 48.4]);
  return p.outline(OUTLINE).toSprite(20, 50);
}

const CASTLE_ART = { standing: makeCastle(false), ruined: makeCastle(true) };
