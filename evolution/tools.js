// 설치하는 도구. 캐릭터를 태우면 그 캐릭터의 공격력과 능력이 더해진다. 보스는 도구를 공격한다.
// hp 내구도, kind 공격 방식, traits 특징(evolutions.js와 같은 뜻), gather 적이 더 모이기를 기다리는 시간(초), tip 설명 칸에 나오는 쓰는 요령
const TOOLS = [
  { id: "ram", isTool: true, name: "공성추", cost: 120, damage: 190, range: 3.3, attackInterval: 8, hp: 420, gather: 1.2,
    kind: "ram", traits: { knock: 1, stun: [0.8, 1] }, about: "보는 쪽으로 곧게 돌진해 길 위의 적을 모두 들이받아요", tip: "길을 따라 곧게 보도록 세우세요. 캐릭터를 태우면 더 세져요" },
  { id: "ballista", isTool: true, name: "발리스타", cost: 140, damage: 45, range: 3.4, attackInterval: 3.6, hp: 260,
    kind: "bolt", traits: { boss: 1.4 }, about: "앞쪽 멀리까지 굵은 화살로 꿰뚫어요", tip: "정예와 보스를 잡기 좋아요. 캐릭터를 태우면 더 세져요" },
  { id: "catapult", isTool: true, name: "투석기", cost: 160, damage: 75, range: 4, attackInterval: 5.5, hp: 280,
    kind: "rock", traits: { splash: 1.2 }, about: "멀리 바위를 던져요. 바로 옆은 못 맞혀요", tip: "길에서 두 칸쯤 떨어뜨려 세우세요. 캐릭터를 태우면 더 세져요" },
  { id: "cannon", isTool: true, name: "대포", cost: 220, damage: 100, range: 2.8, attackInterval: 4.5, hp: 340,
    kind: "shell", traits: { splash: 0.9, brk: [0.2, 3] }, about: "앞쪽으로 포탄을 쏴 방어를 깎아요", tip: "단단한 적이 많을 때 좋아요. 캐릭터를 태우면 더 세져요" },
];

Object.assign(KINDS, {
  ram: { shape: "line", weight: 0.11, area: AREA.line(1.2, 1.6), fx: "charge", label: "곧게 돌진해 모두 들이받기" },
  bolt: { shape: "line", weight: 0.7, area: AREA.fan(50, 1.7), fx: "beam", color: "steel", label: "한 줄 꿰뚫는 화살" },
  rock: { shape: "splash", weight: 0.5, area: AREA.ring(0.42, 1.1), fx: "lob", color: "steel", label: "바위 던지기" },
  shell: { shape: "splash", weight: 0.24, area: AREA.fan(100, 1.35), fx: "burst", color: "fire", label: "포탄 쏘기" },
});

// 건물. 스스로 싸우지 않지만, 세워 두면 맞는 캐릭터(fits) 모두가 맵 어디에 있든 힘을 얻는다. 종류마다 하나만 세운다.
// 맞는 캐릭터가 들어가면 건물의 힘이 커지고, 그 캐릭터는 건물에서 계속 싸운다
// boon 주는 힘: [1레벨일 때, 레벨마다 더해지는 만큼]
//   power 공격력, quick 공격 간격 줄이기, crit 치명타 확률, boss 정예와 보스에게 주는 피해, care 치료와 수리, hp 체력, back 되살아나는 시간 줄이기
TOOLS.push(
  { id: "tower", isTool: true, only: true, name: "마탑", cost: 160, hp: 360, fits: ["mage"],
    boon: { power: [0.12, 0.01], quick: [0.04, 0.002] }, about: "모든 마법사의 공격력이 오르고 공격이 조금 빨라져요" },
  { id: "camp", isTool: true, only: true, name: "훈련소", cost: 160, hp: 420, fits: ["knight", "monk"],
    boon: { power: [0.1, 0.008], boss: [0.1, 0.008] }, about: "모든 기사와 무도가의 공격력이 오르고 정예와 보스에게 더 세져요" },
  { id: "archery", isTool: true, only: true, name: "활터", cost: 160, hp: 340, fits: ["archer", "rogue"],
    boon: { quick: [0.07, 0.004], crit: [0.05, 0.003] }, about: "모든 궁수와 도적의 공격이 빨라지고 치명타가 자주 나요" },
  { id: "shrine", isTool: true, only: true, name: "신전", cost: 140, hp: 380, fits: ["healer", "reborn"],
    boon: { care: [0.2, 0.012], hp: [0.12, 0.008], back: [0.1, 0.004] }, about: "힐러가 더 잘 고치고, 환생자는 튼튼해지고 빨리 살아나요" },
);

const RIDER_BOON = 1.5; // 맞는 캐릭터가 들어가 있으면 건물의 힘에 곱하는 수
const TOOL_GROWTH = 1.15; // 도구 레벨이 1 오를 때마다 공격력에 곱하는 수
const TOOL_HP_GROWTH = 1.1; // 내구도에 곱하는 수
const EMPTY_TOOL = 1.6; // 아무도 안 탔을 때 공격 간격이 길어지는 배수
const RIDER_POWER = 1.4; // 탄 캐릭터의 힘이 도구에 실리는 비율. 1보다 크면 땅에서 싸울 때보다 세진다. 탑승 효과(d, i)가 여기에 더 곱해진다

// 누가 타느냐에 따라 달라지는 효과. d 공격력, i 공격 간격, 나머지는 특징과 같다
const RIDERS = {
  knight: { label: "돌격 지휘", d: 1.5, stun: [0.35, 0.9] },
  archer: { label: "정밀 조준", i: 0.75, r: 1, crit: [0.25, 2] },
  mage: { label: "마법 장전", d: 1.15, dot: [0.5, 3, "burn"], splash: 0.4 },
  rogue: { label: "재빠른 손놀림", i: 0.75, coin: 0.2 },
  monk: { label: "기합 발사", d: 1.4, knock: 0.6 },
  healer: { label: "축복받은 도구", repair: 0.05, slow: [0.35, 2] },
  artisan: { label: "장인의 개조", d: 1.4, i: 0.8, repair: 0.04 },
  hero: { label: "치트 능력", d: 1.6, brk: [0.35, 4], crit: [0.3, 2.5] },
};
