// 적의 종류. 숫자는 STAGE의 기본값에 곱한다.
// hp 체력, speed 속도, reward 코인, armor 방어(0.2 = 피해 20% 감소), size 덩치
// dodge 피할 확률, revive 쓰러진 뒤 되살아날 때의 체력 비율, mend 2초마다 주변 적을 고치는 비율, elite 핵을 주는 정예
const ENEMIES = {
  goblin: { name: "고블린", hp: 1, speed: 1, reward: 1, armor: 0, art: "goblin", skin: "rust" },
  wolf: { name: "늑대", hp: 0.55, speed: 1.75, reward: 0.9, armor: 0, art: "wolf", skin: "gray" },
  brute: { name: "뚱보 고블린", hp: 2.2, speed: 0.7, reward: 1.6, armor: 0.1, art: "goblin", skin: "yellow", size: 1.15 },
  greenGoblin: { name: "정예 고블린", hp: 2.5, speed: 1, reward: 1.5, armor: 0, elite: true, art: "goblin", skin: "green", armored: true, size: 1.2 },

  orc: { name: "오크", hp: 1.2, speed: 0.9, reward: 1.1, armor: 0.08, art: "orc", skin: "olive" },
  blackWolf: { name: "검은 늑대", hp: 0.6, speed: 1.9, reward: 0.9, armor: 0, art: "wolf", skin: "black" },
  shieldOrc: { name: "방패 오크", hp: 2, speed: 0.7, reward: 1.7, armor: 0.35, art: "orc", skin: "olive", gear: "shield", size: 1.05 },
  shaman: { name: "오크 주술사", hp: 1.3, speed: 0.85, reward: 2, armor: 0, mend: 0.06, art: "orc", skin: "teal", gear: "staff" },
  orcWarrior: { name: "정예 오크 전사", hp: 2.8, speed: 0.95, reward: 1.7, armor: 0.15, elite: true, art: "orc", skin: "red", gear: "axe", size: 1.2 },

  mudGolem: { name: "진흙 골렘", hp: 1.3, speed: 0.85, reward: 1.1, armor: 0.12, art: "golem", skin: "mud", size: 0.85 },
  bat: { name: "동굴 박쥐", hp: 0.5, speed: 2.1, reward: 0.9, armor: 0, dodge: 0.15, art: "bat", skin: "violet" },
  stoneGolem: { name: "바위 골렘", hp: 2.2, speed: 0.6, reward: 1.8, armor: 0.45, art: "golem", skin: "stone", size: 1.1 },
  crystal: { name: "수정 정령", hp: 1.3, speed: 0.85, reward: 2, armor: 0.2, mend: 0.07, art: "golem", skin: "crystal", size: 0.8 },
  ironGolem: { name: "정예 강철 골렘", hp: 2.8, speed: 0.8, reward: 1.8, armor: 0.4, elite: true, art: "golem", skin: "iron", size: 1.2 },

  skeleton: { name: "해골 병사", hp: 0.8, speed: 1, reward: 1.1, armor: 0.1, revive: 0.3, art: "skeleton", skin: "bone" },
  ghost: { name: "유령", hp: 0.5, speed: 1.6, reward: 1, armor: 0, dodge: 0.25, art: "ghost", skin: "pale" },
  boneKnight: { name: "해골 기사", hp: 1.6, speed: 0.75, reward: 1.8, armor: 0.35, revive: 0.25, art: "skeleton", skin: "bone", gear: "armor", size: 1.1 },
  necromancer: { name: "강령술사", hp: 1.3, speed: 0.8, reward: 2.2, armor: 0.1, mend: 0.06, art: "skeleton", skin: "bone", gear: "robe" },
  darkKnight: { name: "정예 암흑 기사", hp: 2.8, speed: 1, reward: 1.9, armor: 0.35, elite: true, art: "knight", skin: "dark", size: 1.15 },

  imp: { name: "꼬마 악마", hp: 1, speed: 1.15, reward: 1.1, armor: 0.12, art: "goblin", skin: "crimson", horned: true },
  hellhound: { name: "지옥 사냥개", hp: 0.65, speed: 2.1, reward: 1, armor: 0.05, art: "wolf", skin: "fire" },
  demon: { name: "거대 악마", hp: 2.6, speed: 0.7, reward: 1.9, armor: 0.35, art: "orc", skin: "crimson", gear: "axe", horned: true, size: 1.15 },
  warlock: { name: "악마 사제", hp: 1.5, speed: 0.85, reward: 2.3, armor: 0.15, mend: 0.1, art: "skeleton", skin: "crimson", gear: "robe" },
  demonKnight: { name: "정예 마왕군 기사", hp: 3.2, speed: 1, reward: 2, armor: 0.4, elite: true, art: "knight", skin: "crimson", size: 1.2 },

  // 보스. reach 도구를 공격하는 거리, strike 공격 간격, smash 도구에 주는 피해, skills 기술
  chief: { name: "고블린 대장", boss: true, hp: 12, speed: 0.45, reward: 12, armor: 0.1, art: "goblin", skin: "green", armored: true, crown: true, size: 2,
    reach: 2, strike: 2.4, smash: 1, shot: "axe",
    skills: [{ kind: "summon", every: 9, type: "goblin", count: 3, label: "부하를 부른다!" }] },
  champion: { name: "오크 대전사", boss: true, hp: 10, speed: 0.45, reward: 14, armor: 0.2, art: "orc", skin: "red", gear: "axe", crown: true, size: 2,
    reach: 1.8, strike: 1.9, smash: 1.25, shot: "axe",
    skills: [{ kind: "roar", every: 10, radius: 2.6, time: 2, label: "포효! 가까운 캐릭터가 얼어붙었다!" }, { kind: "rage", below: 0.4, label: "분노했다! 더 빨라진다!" }] },
  giant: { name: "자이언트 골렘", boss: true, hp: 6.5, speed: 0.4, reward: 16, armor: 0.4, art: "golem", skin: "stone", crown: true, size: 2.1,
    reach: 3.2, strike: 2.8, smash: 1.6, shot: "rock",
    skills: [{ kind: "shield", every: 13, amount: 0.1, label: "바위 갑옷을 둘렀다!" }, { kind: "roar", every: 16, radius: 2.2, time: 1.6, label: "땅을 울린다!" }] },
  lich: { name: "리치 왕", boss: true, hp: 10, speed: 0.4, reward: 18, armor: 0.25, art: "skeleton", skin: "lich", gear: "robe", crown: true, size: 1.9,
    reach: 3.2, strike: 2.2, smash: 1.3, shot: "dark",
    skills: [{ kind: "summon", every: 10, type: "skeleton", count: 4, label: "죽은 자를 일으킨다!" }, { kind: "heal", every: 15, amount: 0.03, label: "생명을 빨아들인다!" }] },
  dragon: { name: "재앙의 드래곤", boss: true, hp: 7, speed: 0.4, reward: 25, armor: 0.35, art: "dragon", skin: "red", size: 1.6,
    reach: 3.6, strike: 2, smash: 1.4, shot: "fire", breath: true, // 불길이 범위 안의 도구를 모두 태운다
    skills: [{ kind: "roar", every: 12, radius: 3, time: 2, label: "드래곤의 포효!" }, { kind: "summon", every: 14, type: "hellhound", count: 4, label: "지옥 사냥개가 몰려온다!" }, { kind: "rage", below: 0.35, label: "드래곤이 분노했다!" }] },
};

// 적의 등급. 체력이 높을수록 높고, 보스가 가장 높다
function gradeOf(def) {
  return def.boss ? STAGE.gradeDamage.length : STAGE.gradeHp.filter((hp) => def.hp >= hp).length;
}

// 등급이 높을수록 성과 환생자를 세게 때린다
const strengthOf = (def) => STAGE.gradeDamage[gradeOf(def) - 1];

// 10스테이지마다 바뀌는 적의 무리
const ERAS = [
  { name: "고블린 숲", grunt: "goblin", fast: "wolf", tank: "brute", special: null, elite: "greenGoblin", boss: "chief" },
  { name: "오크 군단", grunt: "orc", fast: "blackWolf", tank: "shieldOrc", special: "shaman", elite: "orcWarrior", boss: "champion" },
  { name: "골렘 유적", grunt: "mudGolem", fast: "bat", tank: "stoneGolem", special: "crystal", elite: "ironGolem", boss: "giant" },
  { name: "죽은 자의 땅", grunt: "skeleton", fast: "ghost", tank: "boneKnight", special: "necromancer", elite: "darkKnight", boss: "lich" },
  { name: "마왕의 문", grunt: "imp", fast: "hellhound", tank: "demon", special: "warlock", elite: "demonKnight", boss: "dragon" },
];

function eraOf(stage) {
  return ERAS[Math.floor((stage - 1) / 10) % ERAS.length];
}

// 그 스테이지에 나오는 적을 나오는 차례대로 돌려준다
function stagePlan(stage) {
  const era = eraOf(stage);
  const step = ((stage - 1) % 10) + 1;
  const first = stage <= 10;
  const boss = step === 10;
  const elites = stage >= 2 ? STAGE.eliteCount + Math.floor((stage - 1) / 10) : 0;
  const total = Math.round(STAGE.enemyCount(stage) * (boss ? 0.6 : 1));
  const plan = [];
  for (let i = 0; i < total - elites; i++) {
    // 앞 무리의 졸병은 새 무리의 첫 두 스테이지까지 섞여 나온다
    let type = !first && step <= 2 && i % 2 === 0 ? eraOf(stage - 10).grunt : era.grunt;
    if (step >= (first ? 4 : 3) && i % 4 === 2) type = era.fast;
    if (step >= (first ? 6 : 4) && i % 5 === 3) type = era.tank;
    if (era.special && step >= 4 && i % 11 === 6) type = era.special;
    plan.push(type);
  }
  for (let i = 0; i < elites; i++) plan.push(era.elite);
  if (boss) plan.push(era.boss);
  return plan;
}
