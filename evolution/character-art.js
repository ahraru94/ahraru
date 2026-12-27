// 캐릭터 그림. 몸, 무기, 장식으로 나눠 둔 그림(sprites.js)을 진화 단계에 맞게 겹쳐서 만든다.
// 기사, 궁수, 마법사, 도적, 힐러는 받은 그림이 바탕이고, 나머지는 같은 그림체로 새로 그렸다. 원래 그림은 모두 왼쪽을 본다.
const PICTURE_DOTS = 0.36; // 그림의 점 하나가 맵의 도트 몇 개만 한지. 키우면 캐릭터가 커진다
const PICTURE = { width: 224, height: 148, left: 68, top: 16, footX: 60, footY: 121 }; // 겹쳐 그리는 판. 128x128 그림을 (left, top)에 놓고, 왼쪽은 무기를 뻗을 자리

// hand 무기를 쥔 손, crown과 halo 4차 진화 장식을 놓는 자리, gems 갈래마다 왕관에 박는 보석(sprites.js의 crown 색판)
const CHARACTER_SPOTS = {
  knight: { hand: [36, 102], crown: [58, 30], halo: [58, 12], gems: [0, 1, 2] },
  archer: { hand: [22, 81], crown: [62, 24], halo: [68, 8], gems: [3, 0, 4] },
  mage: { hand: [36, 82], crown: [75, 27], halo: [80, 7], gems: [4, 5, 6] },
  rogue: { hand: [33, 98], crown: [58, 25], halo: [62, 7], gems: [6, 3, 1] },
  monk: { hand: [19, 88], crown: [56, 33], halo: [48, 14], gems: [0, 4, 7] },
  healer: { hand: [87, 82], crown: [47, 25], halo: [52, 8], gems: [2, 6, 3] },
  artisan: { hand: [34, 93], crown: [61, 23], halo: [62, 6], gems: [7, 4, 2] },
  hero: { hand: [32, 97], crown: [60, 37], halo: [62, 6], gems: [7, 1, 6] },
  reborn: { hand: [33, 98] },
};

// 공격할 때 무기의 움직임: 손을 중심으로 turn도 돌리고 (dx, dy)만큼 옮긴다. 빼기가 앞쪽
const WEAPON_SWINGS = {
  sword: [-62, -3, 0], great: [-60, -2, 0], rapier: [-46, -7, 1], spear: [-44, -7, 1], dagger: [-28, -5, 1], hammer: [-68, -2, 0], wrench: [-62, -2, 0],
  bow: [0, 4, 0], longbow: [0, 5, 0], gun: [7, 7, 0], staff: [-24, -4, -2], fist: [0, -13, 0], orb: [0, -9, -4],
};

const WING_COLORS = ["white", "teal", "red", "gold", "green", "black", "ice", "purple", "violet", "blue", "orange", "brown", "crimson", "soul"]; // wing 색판의 순서
const REBORN_SWORDS = [0, 0, 1, 1, 2, 3]; // 환생자가 삶마다 드는 칼

const layerCache = new Map();

// 글자로 적어 둔 그림 한 겹을 캔버스로 바꾼다. set은 색판 번호
function layerCanvas(layer, set) {
  if (!layerCache.has(layer)) layerCache.set(layer, []);
  const made = layerCache.get(layer);
  if (!made[set]) {
    const colors = { ".": 0, ",": 0x4d0c0507, ";": 0x8c0c0507, ":": 0xcc0c0507 }; // 빈 곳과 점점 짙어지는 가장자리. 색은 투명도, 파랑, 초록, 빨강 순서
    layer.sets[set].match(/.{6}/g).forEach((hex, i) => {
      const value = parseInt(hex, 16);
      colors[SPRITE_SYMBOLS[i]] = (0xff000000 | ((value & 255) << 16) | (value & 0xff00) | (value >> 16)) >>> 0;
    });
    made[set] = makeCanvas(layer.w, layer.h);
    const c = made[set].getContext("2d");
    const image = c.createImageData(layer.w, layer.h);
    const pixels = new Uint32Array(image.data.buffer);
    let at = 0;
    for (const [, symbol, count] of layer.dots.matchAll(/(\D)(\d*)/g)) pixels.fill(colors[symbol], at, (at += Number(count || 1)));
    c.putImageData(image, 0, 0);
  }
  return made[set];
}

// 원래 크기의 그림 한 장. pose는 rest 가만히, sink 숨을 내쉬어 낮아진 모습, strike 공격
// 돌려주는 top은 가장 높은 곳, spare는 무기를 뻗지 않아서 비어 있는 왼쪽 폭
function paintPicture({ character, tier, path = [] }, pose) {
  const art = SPRITES[character.id];
  const { wing, halo, crown } = SPRITES.shared;
  const spots = CHARACTER_SPOTS[character.id];
  const look = tier >= 2 && path.length ? TREES[character.id][path[0]].look : character;
  const branch = look === character ? 0 : path[0] + 1; // 0은 갈래를 고르기 전
  const { left, footX, footY } = PICTURE;
  const canvas = makeCanvas(PICTURE.width, PICTURE.height);
  const c = canvas.getContext("2d");
  let top = footY;
  const put = (layer, set = 0, x = 0, y = 0) => {
    top = Math.min(top, layer.y + y);
    c.drawImage(layerCanvas(layer, set), layer.x + x, layer.y + y);
  };
  const turn = (x, y, degrees) => {
    c.translate(x, y);
    c.rotate((degrees * Math.PI) / 180);
    c.translate(-x, -y);
  };
  // 발은 붙인 채로 숨을 쉬고, 공격할 때는 앞으로 기운다
  const squash = pose === "sink" ? 0.965 : 1;
  c.translate(left + footX, PICTURE.top + footY);
  c.scale(2 - squash, squash);
  c.translate(-footX, -footY);
  if (pose === "strike") turn(footX, footY, -5);

  const feathers = character.lives ? (tier === 5 ? "soul" : null) : tier >= 5 ? (path[3] === 0 ? "white" : look.cloth) : null;
  if (feathers) {
    for (const side of [1, -1]) {
      c.save();
      c.translate(footX, 90); // 날개가 붙는 등. 날개 그림에서는 (4, 104)가 이 자리에 온다
      c.scale(side * 0.94, 0.94);
      if (pose !== "rest") c.rotate(0.09); // 날갯짓
      c.drawImage(layerCanvas(wing, WING_COLORS.indexOf(feathers)), wing.x - 4, wing.y - 104);
      c.restore();
    }
    top = Math.min(top, 90 + (wing.y - 104) * 0.94);
  }
  if (character.lives) put(art.body[tier]);
  else {
    put(art.body, branch);
    if (tier >= 1) put(art.first);
    if (tier >= 3) put(art.third, (branch - 1) * 2 + path[1]); // 3차에서 고른 쪽에 따라 장식이 금이나 은이 된다
    if (tier >= 4 && path[2] === 0) put(halo, 0, ...spots.halo);
    if (tier >= 4 && path[2] === 1) put(crown, spots.gems[branch - 1], ...spots.crown);
  }
  if (art.second) put(art.second[branch]);
  if (pose === "strike") {
    const [degrees, dx, dy] = WEAPON_SWINGS[look.weapon];
    c.translate(dx, dy);
    turn(...spots.hand, degrees);
  }
  put(art.front[character.lives ? REBORN_SWORDS[tier] : branch]);
  return { canvas, top, spare: pose === "strike" ? 0 : 44 };
}

// 맵에 놓을 크기로 줄이고 오른쪽을 보게 뒤집는다. 화면 픽셀에 딱 맞춰 만들어 두어서, 그릴 때마다 다시 줄이지 않는다
let artScale = 2; // 맵의 도트 하나가 화면 픽셀 몇 개인지 (draw.js의 resize가 알려 준다)
function toSprite({ canvas, top, spare }) {
  const { width, height, left, footX, footY } = PICTURE;
  const k = PICTURE_DOTS * artScale;
  const sprite = makeCanvas(Math.ceil((width - spare) * k), Math.ceil(height * k));
  const anchor = Math.round((width - left - footX) * k);
  const foot = Math.round((PICTURE.top + footY) * k);
  const c = sprite.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.setTransform(-k, 0, 0, k, anchor + (left + footX) * k, foot - (PICTURE.top + footY) * k);
  c.drawImage(canvas, 0, 0);
  // anchor, foot 발 가운데의 자리, tall 발에서 머리끝까지 (도트), size 이 그림의 픽셀 하나가 도트 몇 개만 한지
  return Object.assign(sprite, { anchor: anchor / artScale, foot: foot / artScale, tall: Math.round((footY - top) * PICTURE_DOTS), size: 1 / artScale });
}

const characterArtCache = new Map();

function setArtScale(scale) {
  if (scale === artScale) return;
  artScale = scale;
  characterArtCache.clear();
}

// 처음 쓰일 때 만들어서 보관한다. { idle: [숨 쉬는 모습 2장], attack }
function characterArt(unit) {
  const key = `${unit.character.id}/${unit.tier}/${(unit.path ?? []).join("")}`;
  if (!characterArtCache.has(key)) {
    const make = (pose) => toSprite(paintPicture(unit, pose));
    characterArtCache.set(key, { idle: [make("rest"), make("sink")], attack: make("strike") });
  }
  return characterArtCache.get(key);
}

// 환생자가 쓰러진 자리에 남는 무덤
function graveArt() {
  if (!characterArtCache.has("grave")) {
    const { grave } = SPRITES.reborn;
    const canvas = makeCanvas(PICTURE.width, PICTURE.height);
    canvas.getContext("2d").drawImage(layerCanvas(grave, 0), PICTURE.left + grave.x, PICTURE.top + grave.y);
    characterArtCache.set("grave", toSprite({ canvas, top: grave.y, spare: 44 }));
  }
  return characterArtCache.get("grave");
}

// 카드와 진화 창에 넣는 큰 그림. width, height는 창에서 차지하는 비율이고, 실제로는 세 배로 자세하게 그린다
function characterPortrait(unit, width, height) {
  const { left, footX, footY } = PICTURE;
  const { canvas } = paintPicture(unit, "rest");
  const [wide, high] = unit.tier >= (unit.character.lives ? 5 : 4) ? [160, 140] : [134, 126]; // 왕관이나 날개까지 들어가는 크기
  const portrait = makeCanvas(width * 3, height * 3);
  const k = Math.min(portrait.width / wide, portrait.height / high);
  portrait.className = "smooth";
  const c = portrait.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.setTransform(-k, 0, 0, k, portrait.width / 2 + (left + footX + 2) * k, portrait.height - (PICTURE.top + footY + 3) * k);
  c.drawImage(canvas, 0, 0);
  return portrait;
}
