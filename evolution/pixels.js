// 도트 그림 도구. 한 칸은 TILE x TILE 도트이고, 모든 그림이 같은 크기의 점을 쓴다.
const TILE = 32;
const OUTLINE = "#1d1518";

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// 색 묶음(ramp)은 [가장 밝은 색, 기본색, 그늘, 가장 어두운 색]. 빛은 왼쪽 위에서 온다.
function shadeOf(ramp, light) {
  if (typeof ramp === "string") return ramp;
  return ramp[light > 0.48 ? 0 : light > -0.2 ? 1 : light > -0.68 ? 2 : 3];
}

// 도형을 점으로 찍는 붓. scale로 크게 그려도 점의 크기는 그대로다
class Painter {
  constructor(width, height, { scale = 1, x = 0, y = 0 } = {}) {
    Object.assign(this, { width, height, scale, offsetX: x, offsetY: y });
    this.pixels = new Map(); // "줄 * width + 칸" → 색
  }

  toX(x) { return x * this.scale + this.offsetX; }
  toY(y) { return y * this.scale + this.offsetY; }

  set(px, py, color) {
    if (color && px >= 0 && py >= 0 && px < this.width && py < this.height) this.pixels.set(py * this.width + px, color);
  }

  has(px, py) {
    return px >= 0 && py >= 0 && px < this.width && py < this.height && this.pixels.has(py * this.width + px);
  }

  // colorAt(도트 가운데 x, y)이 색을 돌려주는 곳만 칠한다
  fill(left, top, right, bottom, colorAt) {
    for (let py = Math.floor(top); py <= Math.ceil(bottom); py++) {
      for (let px = Math.floor(left); px <= Math.ceil(right); px++) this.set(px, py, colorAt(px + 0.5, py + 0.5));
    }
    return this;
  }

  ellipse(cx, cy, rx, ry, ramp, clip) {
    const [X, Y, RX, RY] = [this.toX(cx), this.toY(cy), rx * this.scale, ry * this.scale];
    return this.fill(X - RX, Y - RY, X + RX, Y + RY, (x, y) => {
      const nx = (x - X) / RX;
      const ny = (y - Y) / RY;
      if (nx * nx + ny * ny > 1) return null;
      if (clip && !clip((x - this.offsetX) / this.scale, (y - this.offsetY) / this.scale)) return null;
      return shadeOf(ramp, -(nx * 0.6 + ny * 0.8));
    });
  }

  polygon(points, ramp) {
    const P = points.map(([x, y]) => [this.toX(x), this.toY(y)]);
    const ys = P.map(([, y]) => y);
    for (let py = Math.floor(Math.min(...ys)); py <= Math.max(...ys); py++) {
      const y = py + 0.5;
      const cuts = [];
      P.forEach(([ax, ay], i) => {
        const [bx, by] = P[(i + 1) % P.length];
        if (ay <= y !== by <= y) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      });
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        for (let px = Math.ceil(cuts[i] - 0.5); px + 0.5 < cuts[i + 1]; px++) {
          const across = (px + 0.5 - cuts[i]) / (cuts[i + 1] - cuts[i]);
          this.set(px, py, shadeOf(ramp, 0.75 - across * 1.55));
        }
      }
    }
    return this;
  }

  line(x0, y0, x1, y1, width, ramp) {
    const [ax, ay, bx, by] = [this.toX(x0), this.toY(y0), this.toX(x1), this.toY(y1)];
    const half = Math.max(0.5, (width * this.scale) / 2);
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const [dx, dy] = [(bx - ax) / length, (by - ay) / length];
    // 선의 두 옆면 중 왼쪽 위를 향한 쪽이 밝다
    const lit = dy * 0.6 - dx * 0.8 < 0 ? 1 : -1;
    return this.fill(Math.min(ax, bx) - half, Math.min(ay, by) - half, Math.max(ax, bx) + half, Math.max(ay, by) + half, (x, y) => {
      const along = Math.max(0, Math.min(length, (x - ax) * dx + (y - ay) * dy));
      const side = (x - ax) * dy - (y - ay) * dx;
      if (Math.hypot(x - ax - dx * along, y - ay - dy * along) > half) return null;
      return shadeOf(ramp, half < 0.8 ? 0 : (side / half) * lit * -0.8);
    });
  }

  // 점 단위의 세부 묘사. 크기는 늘 도트 그대로
  dot(x, y, color, width = 1, height = 1) {
    const [px, py] = [Math.floor(this.toX(x)), Math.floor(this.toY(y))];
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) this.set(px + i, py + j, color);
    return this;
  }

  dots(color, ...points) {
    for (const [x, y] of points) this.dot(x, y, color);
    return this;
  }

  outline(color) {
    const edge = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (!this.has(x, y) && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1))) edge.push([x, y]);
      }
    }
    for (const [x, y] of edge) this.set(x, y, color);
    return this;
  }

  // 따로 그려 테두리를 두른 뒤 겹친다. 부위끼리 구별된다
  part(color, paint) {
    const layer = new Painter(this.width, this.height, { scale: this.scale, x: this.offsetX, y: this.offsetY });
    paint(layer);
    layer.outline(color);
    for (const [key, value] of layer.pixels) this.pixels.set(key, value);
    return this;
  }

  // (anchorX, groundY): 발 가운데의 위치
  toSprite(anchorX, groundY) {
    const sprite = makeCanvas(this.width, this.height);
    const c = sprite.getContext("2d");
    let [top, bottom] = [this.height, 0];
    for (const [key, color] of this.pixels) {
      const y = Math.floor(key / this.width);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
      c.fillStyle = color;
      c.fillRect(key % this.width, y, 1, 1);
    }
    sprite.anchor = Math.round(this.toX(anchorX));
    sprite.foot = Math.round(this.toY(groundY));
    sprite.tall = sprite.foot - top; // 발에서 머리끝까지
    sprite.gap = Math.max(0, sprite.foot - bottom); // 떠 있으면 땅에서 떨어진 높이
    return sprite;
  }
}

// 여러 그림이 함께 쓰는 색
const RAMPS = {
  steel: ["#f7fbfd", "#c3ced6", "#8a98a4", "#54616d"],
  gold: ["#fff3b0", "#f2c14e", "#c58a2b", "#7a4f17"],
  wood: ["#c98f55", "#96633a", "#6b4427", "#432816"],
  leather: ["#b67d4b", "#875632", "#613b22", "#3c2314"],
  skin: ["#ffe3c4", "#f2c59b", "#cf9468", "#8e5a3c"],
  blue: ["#7fb4ee", "#4478c8", "#2c5296", "#1a315f"],
  purple: ["#b993f7", "#7f51cf", "#573296", "#331b5e"],
  red: ["#f07a68", "#c93f3f", "#922a35", "#5b1824"],
  white: ["#ffffff", "#eceee8", "#c2c8c6", "#8d9696"],
};

// 가로 5, 세로 7도트 글자. 한 줄이 두 자리 16진수
const GLYPHS = {
  0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1f02040201110e", 4: "02060a121f0202",
  5: "1f101e0101110e", 6: "0608101e11110e", 7: "1f010204080808", 8: "0e11110e11110e", 9: "0e11110f01020c",
  "+": "0004041f040400", "-": "0000001f000000", M: "111b1511111111", I: "0e04040404040e", S: "0f10100e01011e",
};

function drawPixelText(c, text, x, y, color) {
  c.fillStyle = color;
  [...text].forEach((letter, i) => {
    for (let row = 0; row < 7; row++) {
      const bits = parseInt(GLYPHS[letter].slice(row * 2, row * 2 + 2), 16);
      for (let column = 0; column < 5; column++) {
        if (bits & (16 >> column)) c.fillRect(x + i * 6 + column, y + row, 1, 1);
      }
    }
  });
}

const textCache = new Map();

// 테두리 있는 글자. 같은 글자를 자주 그리므로 한 번 만든 그림을 다시 쓴다
function drawOutlinedText(c, text, x, y, color) {
  const key = `${text}/${color}`;
  if (!textCache.has(key)) {
    if (textCache.size > 300) textCache.clear();
    const image = makeCanvas(text.length * 6 + 3, 10);
    const paint = image.getContext("2d");
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) drawPixelText(paint, text, 1 + dx, 1 + dy, OUTLINE);
    drawPixelText(paint, text, 1, 1, color);
    textCache.set(key, image);
  }
  c.drawImage(textCache.get(key), x - 1, y - 1);
}

const ICONS = {
  coin: new Painter(12, 12)
    .ellipse(6, 6, 4.9, 4.9, RAMPS.gold)
    .ellipse(6, 6, 3.2, 3.2, "#d99a30")
    .ellipse(6.4, 6.4, 2.8, 2.8, "#f7cd5c")
    .dot(5, 4, "#a86d1e", 2, 4).dot(5, 4, "#fff3b0", 1, 3)
    .outline(OUTLINE).toSprite(6, 12),
  core: new Painter(12, 12)
    .polygon([[6, 1], [10.6, 4], [6, 11], [1.4, 4]], ["#e6c0ff", "#b86bff", "#8a3fd6", "#5c2499"])
    .polygon([[3.5, 3.6], [8.5, 3.6], [6, 10]], ["#fbeaff", "#d49bff", "#a558ee", "#7a35c0"])
    .dot(4, 3, "#ffffff", 2, 1).outline(OUTLINE).toSprite(6, 12),
};

// 진화 갈래, 새 적, 도구에 쓰는 색
Object.assign(RAMPS, {
  orange: ["#ffbe7a", "#dd7a35", "#a14d22", "#632c14"],
  green: ["#a8dd7c", "#5a9f46", "#36703a", "#1c4426"],
  teal: ["#9cf0e0", "#36a99e", "#21746f", "#124745"],
  ice: ["#e9fbff", "#8fd3ef", "#4f98c4", "#2a5a85"],
  black: ["#7d8296", "#474b5e", "#2d303f", "#171923"],
  brown: ["#d0a070", "#97683f", "#694427", "#402817"],
  crimson: ["#ff8a7a", "#b8263a", "#7a1530", "#420a1e"],
  rust: ["#ef8f62", "#c9583a", "#963826", "#5a1f18"],
  yellow: ["#f6e28a", "#cfae45", "#977a2c", "#5d4818"],
  goblin: ["#a6e06a", "#62b53e", "#3c8030", "#1f4d22"],
  olive: ["#bccb7e", "#82954d", "#586a36", "#334122"],
  gray: ["#d5dae0", "#9299a5", "#626977", "#3a3f4c"],
  mud: ["#c49a72", "#8d6545", "#614430", "#3a281d"],
  stone: ["#d0d3cf", "#959c9b", "#666f72", "#3e464b"],
  crystal: ["#ffffff", "#9deaf2", "#4fb0d0", "#256a90"],
  iron: ["#dfe9f5", "#8292ab", "#556179", "#313a4e"],
  violet: ["#c7a3e6", "#7d57a8", "#523775", "#301e4a"],
  bone: ["#fffdf0", "#e6dfc6", "#b6ab8c", "#776c54"],
  lich: ["#dcfff0", "#a5dcc4", "#689a88", "#3a5f56"],
  pale: ["#ffffff", "#d5e4f7", "#9fb5d9", "#6478a4"],
  fire: ["#ffd06a", "#e2602c", "#992a22", "#4f1318"],
  dark: ["#6d6a86", "#3a3850", "#242236", "#121120"],
  pink: ["#ffd9ee", "#f08abf", "#b5508c", "#702a58"],
  soul: ["#e6fffa", "#7df0dd", "#2fb5ae", "#14606a"],
});
RAMPS.rustSkin = RAMPS.rust;
