// 환생자의 삶. 쓰러졌다가 되살아날 때마다 한 줄씩 내려가고, 마지막 줄이 최종 형태다.
// power 공격력, hp 체력(둘 다 처음의 몇 배), hold 한 번에 막아 세우는 적의 수, wait 쓰러진 뒤 되살아날 때까지의 시간(초)
// price 살리는 값(배치 코인의 몇 배), cores 살릴 때 드는 핵, traits 달라지는 공격(evolutions.js와 같은 뜻)
const LIVES = [
  { name: "떠돌이 환생자", power: 1, hp: 1, hold: 2 },
  { name: "돌아온 환생자", power: 1.3, hp: 1.3, hold: 2, wait: 15, price: 0.2, cores: 0 },
  { name: "끈질긴 환생자", power: 1.5, hp: 1.6, hold: 3, wait: 20, price: 0.25, cores: 0, traits: { k: "sweep", n: 2 } },
  { name: "죽음을 넘은 환생자", power: 1.8, hp: 2, hold: 3, wait: 25, price: 0.3, cores: 20, traits: { n: 3 } },
  { name: "죽음을 비웃는 환생자", power: 2.2, hp: 2.6, hold: 4, wait: 30, price: 0.35, cores: 40, traits: { n: 4 } },
  { name: "불멸의 환생왕", power: 3, hp: 5, hold: 5, wait: 35, price: 0.4, cores: 60, traits: { k: "reap", r: 0.4 } },
];

// 캐릭터 목록과 성장 규칙. 숫자를 바꾸면 바로 게임에 반영된다.
// cost 배치 코인, damage 공격력, range 공격 범위의 크기(1 = 한 칸), attackInterval 공격 간격(초)
// area 공격 범위의 모양(areas.js). 없으면 공격 방식의 모양을 쓰고, 공격 방식이 바뀌는 진화를 하면 모양도 바뀐다
// kind 공격 방식(evolutions.js의 KINDS), cloth 옷 색(pixels.js의 RAMPS), traits 타고난 능력
// cure 도구를 고치는 힘(heal)의 이만큼으로 다친 캐릭터도 치료한다, about과 tip 카드를 고르면 설명 칸에 나오는 소개와 쓰는 요령
// 환생자만 쓰는 값: hp 체력, road 길 위에 선다, only 하나만 둘 수 있다, growth 레벨마다 공격력에 곱하는 수, lives 진화 대신 거치는 삶
//   value 값어치. 배치 코인이 유난히 비싸서, 레벨 업 코인과 전투력은 cost 대신 이 수로 셈한다
const CHARACTERS = [
  { id: "knight", name: "기사", ranks: ["하급 기사", "중급 기사"], cost: 50, damage: 40, range: 1.5, attackInterval: 0.9,
    kind: "slash", cloth: "red", weapon: "sword", about: "가까운 적을 강하게 베어요", tip: "처음에 세우기 좋아요. 길이 꺾이는 곳 옆이면 오래 때려요" },
  { id: "archer", name: "궁수", ranks: ["하급 궁수", "중급 궁수"], cost: 60, damage: 17, range: 2.5, attackInterval: 0.5,
    kind: "arrow", cloth: "orange", weapon: "bow", about: "멀리서 빠르게 쏴요", tip: "앞쪽으로만 쏴요. 길이 길게 보이는 곳에 세우세요" },
  { id: "mage", name: "마법사", ranks: ["초급 마법사", "중급 마법사"], cost: 80, damage: 120, range: 2, attackInterval: 2.5,
    kind: "orb", cloth: "blue", weapon: "staff", about: "느리지만 한 방이 세요", tip: "어느 쪽이든 맞혀요. 체력이 많은 적을 잡기 좋아요" },
  { id: "rogue", name: "도적", ranks: ["좀도둑", "중급 도적"], cost: 70, damage: 16, range: 1.6, attackInterval: 0.4,
    kind: "stab", area: AREA.cross(1.1, 1.7), cloth: "black", weapon: "dagger", traits: { crit: [0.2, 2], coin: 0.1 }, about: "치명타를 노리고 코인을 더 훔쳐요", tip: "네 방향으로 곧게 찔러요. 일찍 세울수록 코인이 많이 모여요" },
  { id: "monk", name: "무도가", ranks: ["수련생", "중급 무도가"], cost: 75, damage: 34, range: 1.5, attackInterval: 0.7,
    kind: "fist", cloth: "orange", weapon: "fist", traits: { knock: 0.12 }, about: "주먹으로 적을 뒤로 밀어내요", tip: "적을 늦춰 시간을 벌어요. 힘센 캐릭터 가까이에 세우세요" },
  { id: "healer", name: "힐러", ranks: ["견습 힐러", "중급 힐러"], cost: 90, damage: 30, range: 2.2, attackInterval: 1.1,
    kind: "holy", cloth: "teal", weapon: "staff", traits: { aura: 0.1, heal: 0.03 }, cure: 0.6, about: "동료를 강하게 하고, 다친 캐릭터와 도구를 고쳐요", tip: "동료가 여럿 모인 곳 가운데에 세우세요" },
  { id: "artisan", name: "장인", ranks: ["견습 장인", "중급 장인"], cost: 90, damage: 60, range: 1.6, attackInterval: 1.4,
    kind: "hammer", cloth: "brown", weapon: "hammer", traits: { stun: [0.15, 0.6], rig: 0.15, heal: 0.03 }, about: "가까운 도구를 강하게 하고 고쳐요", tip: "공성추나 대포 같은 도구 옆에 세우세요" },
  { id: "hero", name: "전생자", ranks: ["평범한 전생자", "각성한 전생자"], cost: 150, damage: 70, range: 1.8, attackInterval: 0.9,
    kind: "slash", area: AREA.diamond(1.3), cloth: "black", weapon: "sword", traits: { grow: 0.004 }, about: "적을 쓰러뜨릴수록 계속 강해져요", tip: "처음엔 평범해요. 일찍 세워서 많이 잡게 하세요" },
  { id: "reborn", name: "환생자", ranks: LIVES.map((life) => life.name), cost: 1000, value: 1000, damage: 400, range: 1.5, attackInterval: 1, hp: 1500,
    kind: "slash", area: AREA.circle(), cloth: "soul", weapon: "sword", road: true, only: true, growth: 1.13, lives: LIVES,
    about: "길을 막고 싸워요. 죽었다 살아날 때마다 강해져요", tip: "하나만 세울 수 있어요. 다섯 번 되살아나면 최종 형태가 돼요" },
];

const MAX_LEVEL = 50;
const LEVEL_GROWTH = 1.09; // 레벨이 1 오를 때마다 공격력에 곱하는 수
const HP_GROWTH = 1.1; // 레벨이 1 오를 때마다 체력에 곱하는 수
const REVIVE_GROWTH = 1.12; // 레벨이 1 오를 때마다 환생자를 살리는 값에 곱하는 수
const LEVEL_COST = 0.25; // 첫 레벨 업 코인 = 배치 코인 x 이 수
const LEVEL_COST_GROWTH = 1.16; // 레벨이 1 오를 때마다 레벨 업 코인에 곱하는 수
const GROW_LIMIT = 3; // 전생자가 쓰러뜨린 수로 늘릴 수 있는 공격력의 한계 (3 = +300%)
const SELL_RATE = 0.6; // 팔 때 돌려받는 비율

// 1차~5차 진화. level에 도달하면 진화할 수 있고, 진화해야 다음 레벨로 갈 수 있다
// cost: 배치 코인의 몇 배, cores: 필요한 핵, power: 강해지는 정도
const EVOLUTIONS = [
  { level: 5, cost: 2, cores: 0, power: 1.5 },
  { level: 10, cost: 6, cores: 2, power: 1.6 },
  { level: 20, cost: 25, cores: 4, power: 1.6 },
  { level: 30, cost: 110, cores: 7, power: 1.7 },
  { level: 40, cost: 500, cores: 12, power: 2 },
];
const CORE_LEVEL = 3; // 3 → 4레벨로 올릴 때는 핵 1개가 더 든다
