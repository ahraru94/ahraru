// 공격 범위의 모양. by는 캐릭터의 range에 곱해 실제 길이(칸)를 정하는 수
const AREA = {
  circle: (by = 1) => ({ form: "circle", by }), // 둘레 어디든
  square: (by) => ({ form: "square", by }), // 둘레 네모
  diamond: (by) => ({ form: "diamond", by }), // 네 방향은 길고 대각선은 짧은 마름모
  cross: (width, by) => ({ form: "cross", width, by }), // 네 방향으로 뻗은 십자
  ring: (inner, by) => ({ form: "ring", inner, by }), // 고리. 바깥 길이의 inner배보다 가까운 곳은 못 맞힌다
  fan: (angle, by) => ({ form: "fan", angle, by }), // 보는 쪽으로 펼친 부채꼴
  line: (width, by) => ({ form: "line", width, by }), // 보는 쪽으로 곧게 뻗은 일직선
  none: { form: "none", reach: 0 }, // 공격하지 않는 건물
};

// 보는 방향의 번호: 오른쪽, 아래, 왼쪽, 위
const DIRECTIONS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const DIRECTION_NAMES = ["오른쪽", "아래", "왼쪽", "위"];

const tenth = (value) => Math.round(value * 10) / 10;

// 능력치에서 실제 범위를 구한다. 캐릭터만의 모양(areaRule)이 없으면 공격 방식의 모양을 쓴다
function areaOf({ range, kind, areaRule }) {
  const { by, ...shape } = areaRule ?? KINDS[kind].area;
  const area = { ...shape, reach: tenth(range * by) };
  if (area.inner) area.inner = tenth(area.reach * area.inner);
  return area;
}

// 보는 방향에 따라 범위가 달라지는 모양인지
function isAimed({ form }) {
  return form === "fan" || form === "line";
}

// 가운데에서 (dx, dy)칸 떨어진 곳이 범위 안인지
function inArea({ form, reach, width, angle, inner }, dir, dx, dy) {
  if (form === "none") return false;
  const far = Math.hypot(dx, dy);
  if (form === "circle") return far <= reach;
  if (form === "ring") return far <= reach && far >= inner;
  if (form === "square") return Math.max(Math.abs(dx), Math.abs(dy)) <= reach;
  if (form === "diamond") return Math.abs(dx) + Math.abs(dy) <= reach;
  if (form === "cross") return Math.min(Math.abs(dx), Math.abs(dy)) <= width / 2 && Math.max(Math.abs(dx), Math.abs(dy)) <= reach;
  const [ux, uy] = DIRECTIONS[dir];
  const ahead = dx * ux + dy * uy;
  const side = Math.abs(dx * uy - dy * ux);
  if (form === "line") return ahead >= -0.5 && ahead <= reach && side <= width / 2;
  return far <= reach && Math.atan2(side, ahead) <= (angle * Math.PI) / 360;
}

function areaName({ form, width, angle }) {
  if (form === "line") return width >= 1.8 ? "앞쪽 굵은 일직선" : "앞쪽 일직선";
  if (form === "fan") return angle > 180 ? "앞과 옆 부채꼴" : angle === 180 ? "앞쪽 반원" : angle <= 60 ? "앞쪽 좁은 부채꼴" : "앞쪽 부채꼴";
  return { circle: "둘레 원", square: "둘레 네모", diamond: "마름모", cross: "십자", ring: "고리" }[form];
}

function areaText(area) {
  return `${areaName(area)} ${area.inner ? `${area.inner}~` : ""}${area.reach}칸`;
}
