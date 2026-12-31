// 캐릭터, 스킬, 시너지, 진화의 이름과 숫자. 실제 움직임은 hero.js와 skills.js에 있다
"use strict";

// 공격 한 동작: "그림 시간" 짝, 맞는 네모 [뒤, 위, 앞, 아래], 피해 배수
function hitStep(text, box, dmg, o) {
  const p = text.split(" "), f = [];
  for (let i = 0; i < p.length; i += 2) f.push([p[i], +p[i + 1]]);
  return { f, box, dmg, t: f.reduce((s, q) => s + q[1], 0), hit: f[0][1], step: 0, push: 70, ...o };
}
const DASH = { v: 370, t: .2, cd: .62, n: 1 };

const CHARS = {
  knight: {
    name: "기사", evo: "성기사", role: "칼과 방패로 버티며 싸우는 기본 캐릭터", level: 1, hp: 120, atk: 12, spd: 138, dash: DASH, col: "steel", evoCol: "gold", light: "190,215,255",
    trait: ["방패 막기", "6초마다 한 번, 맞는 공격을 방패로 막아요."], skills: ["kblade", "kshield", "kguard", "kwill"],
    evoInfo: "세 번째 공격마다 빛의 파도가 나가요. 방패 막기가 4초마다 되고, 막을 때 체력이 차요.",
    steps: [hitStep("a0 .05 a1 .06 a2 .06 a3 .1", [-8, -48, 46, 3], 1, { step: 50, snd: "swing" }), hitStep("b0 .05 b1 .07 b2 .07 b3 .1", [-10, -50, 50, 3], 1.1, { step: 60, snd: "swing" }), hitStep("c0 .09 c1 .04 c2 .07 c3 .1 c4 .1", [-26, -56, 52, 5], 1.9, { step: 50, snd: "swing2", push: 190, big: true })],
  },
  archer: {
    name: "궁수", evo: "신궁", role: "멀리서 활을 쏘고, 대쉬가 아주 길어요", level: 1, hp: 90, atk: 10.5, spd: 145, dash: { v: 520, t: .23, cd: .62, n: 1 }, col: "green", evoCol: "gold", light: "200,255,190", ranged: true,
    trait: ["바람 걸음", "대쉬가 훨씬 길고, 대쉬한 뒤 첫 화살은 두 배로 아파요."], skills: ["arain", "apierce", "ahawk", "atrap"],
    evoInfo: "화살을 쏠 때마다 적을 따라가는 빛 화살 두 개가 함께 나가요.",
    steps: [hitStep("a0 .03 a1 .1 a2 .07 a3 .09", null, 1, { hit: .13, shot: "arrow", snd: "bow" }), hitStep("b0 .03 b1 .1 b2 .07 b3 .09", null, 1, { hit: .13, shot: "arrow", snd: "bow" }), hitStep("c0 .04 c1 .12 c2 .06 c3 .1 c4 .1", null, 2, { hit: .22, shot: "arrow2", snd: "bow", big: true })],
  },
  mage: {
    name: "마법사", evo: "대마법사", role: "지팡이로 마법을 날려요. 약하지만 스킬이 빨라요", level: 2, hp: 80, atk: 10.2, spd: 130, dash: DASH, col: "violet", evoCol: "soul", light: "210,170,255", ranged: true,
    trait: ["마력의 흐름", "자동 스킬이 20% 더 자주 나가요."], skills: ["mblink", "mbarrage", "mcircle", "mseye"],
    evoInfo: "마법 구슬이 세 갈래로 나가고, 수동 스킬을 쓰면 작은 별 다섯 개와 마력 보호막이 함께 나와요.",
    steps: [hitStep("a0 .07 a1 .07 a2 .08 a3 .09", null, 1.05, { shot: "orb", snd: "magic" }), hitStep("b0 .07 b1 .07 b2 .08 b3 .09", null, 1.05, { shot: "orb", snd: "magic" }), hitStep("c0 .08 c1 .1 c2 .08 c3 .1 c4 .08", null, 1.9, { hit: .18, shot: "orb2", snd: "magic", big: true })],
  },
  assassin: {
    name: "암살자", evo: "야차", role: "빠른 단도와 대쉬 두 번. 스킬도 대쉬가 돼요", level: 3, hp: 95, atk: 10, spd: 160, dash: { v: 390, t: .18, cd: .7, n: 2 }, col: "violet", evoCol: "red", light: "190,170,255",
    trait: ["그림자 발", "대쉬를 두 번 해요. 등 뒤를 치면 꼭 치명타이고, 공용 수동 스킬을 쓰면 앞으로 파고들어요."], skills: ["sstrike", "sfan", "svenom", "sblade"],
    evoInfo: "대쉬가 세 번이 되고, 대쉬로 지나친 적을 모두 베며 체력을 되찾아요.",
    steps: [hitStep("a0 .03 a1 .04 a2 .05 a3 .05", [-6, -38, 38, 2], .85, { step: 70, fx: "s0", s: .8, snd: "swing", push: 40 }), hitStep("b0 .03 b1 .04 b2 .05 b3 .05", [-6, -40, 38, 2], .85, { step: 70, fx: "s1", s: .8, snd: "swing", push: 40 }), hitStep("c0 .05 c1 .04 c2 .06 c3 .07 c4 .06", [-14, -42, 46, 3], 1.5, { step: 130, fx: "s0", s: 1, snd: "swing2", big: true, twice: true })],
  },
  chain: {
    name: "사슬지기", evo: "저승사자", role: "사슬 낫으로 멀리 치고, 끌어당기고, 매달려요", level: 2, hp: 120, atk: 13.4, spd: 135, dash: DASH, col: "steel", evoCol: "soul", light: "180,240,255",
    trait: ["긴 사슬", "공격이 멀리 닿고, 맞은 적을 조금 끌어당겨요. 화면을 누르면 그쪽으로 사슬이 나가요."], skills: ["chook", "cjail", "csoul", "cflail"],
    evoInfo: "세 번째 공격이 맞거나 적을 쓰러뜨리면 영혼이 나와 적을 덮치고, 체력도 조금 돌려줘요.",
    steps: [hitStep("a0 .06 a1 .07 a2 .06 a3 .1", [-8, -44, 66, 3], 1, { step: 20, fx: "s0", s: 1.35, snd: "swing", push: -80, chain: 60 }), hitStep("b0 .06 b1 .07 b2 .06 b3 .1", [-8, -46, 66, 3], 1.05, { step: 20, fx: "s1", s: 1.35, snd: "swing", push: -80, chain: 60 }), hitStep("c0 .08 c1 .05 c2 .08 c3 .1 c4 .1", [0, -34, 98, 3], 1.8, { step: 20, fx: "th", s: 1.4, snd: "swing2", push: -150, big: true, chain: 92 })],
  },
  werewolf: {
    name: "늑대인간", evo: "펜리르", role: "발톱으로 몰아쳐요. 쓰러뜨릴수록 빨라져요", level: 2, hp: 115, atk: 10.5, spd: 155, dash: { v: 400, t: .2, cd: .6, n: 1 }, col: "red", evoCol: "ice", light: "255,190,170",
    trait: ["사냥 본능", "적을 쓰러뜨리면 6초 동안 공격과 이동이 빨라져요. 다섯 번까지 쌓여요."], skills: ["wpounce", "whowl", "wpack", "wbleed"],
    evoInfo: "사냥 본능이 늘 가득 차고, 발톱에서 얼음 바람이 나가요.",
    steps: [hitStep("a0 .04 a1 .05 a2 .05 a3 .07", [-6, -44, 42, 3], .95, { step: 95, fx: "cl", snd: "swing" }), hitStep("b0 .04 b1 .05 b2 .05 b3 .07", [-6, -44, 42, 3], .95, { step: 95, fx: "cl", up: true, snd: "swing" }), hitStep("c0 .07 c1 .04 c2 .07 c3 .09 c4 .06", [-10, -48, 50, 3], 1.7, { step: 130, fx: "cl", s: 1.25, snd: "swing2", push: 160, big: true })],
  },
  vampire: {
    name: "뱀파이어", evo: "드라큘라", role: "피로 싸워요. 때린 만큼 체력이 돌아와요", level: 2, hp: 95, atk: 11.2, spd: 142, dash: DASH, col: "red", evoCol: "red", light: "255,150,160",
    trait: ["피의 갈증", "공격으로 준 피해의 6%만큼 체력을 되찾아요."], skills: ["vlance", "vbat", "vpool", "vswarm"],
    evoInfo: "되찾는 체력이 두 배가 되고, 공격할 때마다 피 박쥐가 날아가요.",
    steps: [hitStep("a0 .05 a1 .06 a2 .06 a3 .09", [-8, -46, 50, 3], 1, { step: 50, fx: "s0", snd: "swing" }), hitStep("b0 .05 b1 .06 b2 .06 b3 .09", [-8, -46, 50, 3], 1, { step: 50, fx: "s1", snd: "swing" }), hitStep("c0 .08 c1 .04 c2 .07 c3 .1 c4 .08", [-20, -50, 56, 3], 1.8, { step: 70, fx: "s2", s: .95, snd: "swing2", push: 160, big: true })],
  },
  sandman: {
    name: "샌드맨", evo: "파라오", role: "모래로 큰 주먹을 만들어 때려요", level: 1, hp: 110, atk: 12, spd: 128, dash: { v: 350, t: .22, cd: .62, n: 1 }, col: "sand", evoCol: "gold", light: "255,225,160",
    trait: ["모래 갑옷", "4초 동안 안 맞으면 모래 보호막이 생겨요 (체력의 15%)."], skills: ["dfist", "dstorm", "dsoldier", "dquick"],
    evoInfo: "모래 병정 셋이 늘 곁을 지키고, 모래 갑옷이 두 배로 두꺼워져요.",
    steps: [hitStep("a0 .06 a1 .07 a2 .07 a3 .09", [0, -36, 62, 3], 1, { step: 20, fist: .85, snd: "swing", push: 110 }), hitStep("b0 .06 b1 .07 b2 .07 b3 .09", [0, -36, 62, 3], 1, { step: 20, fist: .85, snd: "swing", push: 110 }), hitStep("c0 .08 c1 .07 c2 .08 c3 .1 c4 .08", [0, -46, 82, 3], 2, { step: 30, fist: 1.5, snd: "swing2", push: 260, big: true })],
  },
  franken: {
    name: "프랑켄슈타인", evo: "프로메테우스", role: "느리지만 체력도 많고 아주 아프게 때려요", level: 1, hp: 200, atk: 20, spd: 95, dash: { v: 330, t: .2, cd: .9, n: 1 }, col: "steel", evoCol: "ice", light: "190,255,210",
    trait: ["큰 몸", "맞아도 움찔하지 않고, 받는 피해가 15% 줄어요."], skills: ["fcharge", "fthrow", "fstatic", "fstitch"],
    evoInfo: "때릴 때마다 번개가 둘레의 적에게 튀어요.",
    steps: [hitStep("a0 .11 a1 .09 a2 .09 a3 .13", [-10, -52, 48, 4], 1, { step: 60, fx: "s0", snd: "swing2", push: 170 }), hitStep("b0 .11 b1 .09 b2 .09 b3 .13", [-10, -52, 48, 4], 1, { step: 60, fx: "s1", snd: "swing2", push: 170 }), hitStep("c0 .13 c1 .08 c2 .1 c3 .13 c4 .1", [-20, -56, 62, 6], 1.9, { step: 60, snd: "slam", push: 260, big: true, quake: 1 })],
  },
  zombie: {
    name: "좀비", evo: "역병의 왕", role: "쓰러져도 한 번 다시 일어나요", level: 1, hp: 130, atk: 11, spd: 115, dash: { v: 340, t: .2, cd: .7, n: 1 }, col: "green", evoCol: "green", light: "200,255,170",
    trait: ["다시 일어나기", "쓰러지면 체력 절반으로 한 번 되살아나요. 쉬면 다시 채워져요."], skills: ["zburst", "zraise", "zplague", "zhand"],
    evoInfo: "늘 역병을 뿜고, 90초마다 되살아나는 힘이 다시 차요.",
    steps: [hitStep("a0 .06 a1 .07 a2 .06 a3 .09", [-8, -42, 42, 3], 1, { step: 60, fx: "s0", s: .9, snd: "swing" }), hitStep("b0 .06 b1 .07 b2 .06 b3 .09", [-8, -42, 42, 3], 1, { step: 60, fx: "s1", s: .9, snd: "swing" }), hitStep("c0 .09 c1 .05 c2 .07 c3 .1 c4 .08", [-12, -46, 48, 3], 1.8, { step: 80, fx: "s0", s: 1.15, snd: "swing2", push: 160, big: true })],
  },
  dokkaebi: {
    name: "도깨비", evo: "어둑시니", role: "방망이로 크게 때리고, 가끔 대박이 터져요", level: 1, hp: 125, atk: 13.5, spd: 132, dash: DASH, col: "gold", evoCol: "dark", light: "255,220,140",
    trait: ["도깨비 대박", "때릴 때 15% 확률로 대박! 피해가 2.5배가 되고 영혼 조각이 쏟아져요."], skills: ["gclub", "gwrestle", "gfire", "ghat"],
    evoInfo: "적을 쓰러뜨릴 때마다 몸이 커지고 세져요 (최대 40%). 둘레의 적은 어둠에 눌려 느려져요.",
    steps: [hitStep("a0 .08 a1 .07 a2 .07 a3 .11", [-12, -52, 52, 4], 1, { step: 50, fx: "s0", s: 1.1, snd: "swing2", push: 130 }), hitStep("b0 .08 b1 .07 b2 .07 b3 .11", [-12, -54, 52, 4], 1.05, { step: 50, fx: "s1", s: 1.1, snd: "swing2", push: 130 }), hitStep("c0 .12 c1 .06 c2 .09 c3 .12 c4 .1", [-16, -60, 60, 6], 2, { step: 60, fx: "s0", s: 1.35, snd: "slam", push: 240, big: true, quake: .7 })],
  },
  gumiho: {
    name: "구미호", evo: "천호", role: "여우불을 날려요. 진화한 뒤 적을 쓰러뜨리면 꼬리가 늘어요", level: 2, hp: 88, atk: 10.5, spd: 148, dash: { v: 400, t: .2, cd: .6, n: 1 }, col: "pink", evoCol: "ice", light: "190,215,255", ranged: true,
    trait: ["여우 기운", "가진 스킬 하나마다 피해가 3%씩 늘어요 (27%까지)."], skills: ["xcharm", "xrain", "xfire", "xpearl"],
    evoInfo: "꼬리들이 1.5초마다 여우불을 쏴요. 적을 네 마리 쓰러뜨릴 때마다 꼬리가 하나씩 늘고, 그때마다 체력과 공격이 2%씩 세져요.",
    steps: [hitStep("a0 .05 a1 .07 a2 .07 a3 .08", null, .95, { shot: "ffire", snd: "fire" }), hitStep("b0 .05 b1 .07 b2 .07 b3 .08", null, .95, { shot: "ffire", snd: "fire" }), hitStep("c0 .07 c1 .09 c2 .07 c3 .09 c4 .08", null, .8, { hit: .16, shot: "ffire3", snd: "fire", big: true })],
  },
  necro: {
    name: "네크로맨서", evo: "하데스", role: "뼈와 영혼을 다뤄요. 해골 병사들이 대신 싸워 줘요", level: 2, hp: 88, atk: 10.4, spd: 128, dash: DASH, col: "soul", evoCol: "soul", light: "150,255,200", ranged: true,
    trait: ["죽음의 부름", "쓰러진 적이 25% 확률로 해골 병사가 되어 함께 싸워요."], skills: ["nraise", "nbone", "nsoul", "ncurse"],
    evoInfo: "해골 병사 둘이 늘 곁을 지키고, 쓰러진 적의 절반이 해골 병사로 일어나요.",
    steps: [hitStep("a0 .07 a1 .07 a2 .08 a3 .09", null, 1.05, { shot: "soul", snd: "magic" }), hitStep("b0 .07 b1 .07 b2 .08 b3 .09", null, 1.05, { shot: "soul", snd: "magic" }), hitStep("c0 .08 c1 .1 c2 .08 c3 .1 c4 .08", null, 1.7, { hit: .18, shot: "soul", snd: "soul", big: true })],
  },
  iron: {
    name: "쇠먹보", evo: "불가사리", role: "쇠를 먹고 자라는 짐승. 긴 코로 세게 휘둘러요", level: 1, hp: 165, atk: 14.5, spd: 112, dash: { v: 340, t: .22, cd: .72, n: 1 }, col: "steel", evoCol: "steel", light: "210,225,255",
    trait: ["쇠 먹기", "적을 쓰러뜨리거나 항아리, 나무 상자를 부수면 쇳조각을 먹고 체력이 조금 차요."], skills: ["itusk", "ispike", "iskin", "imagnet"],
    evoInfo: "성 곳곳에 철덩어리가 나타나요! 하나 먹을 때마다 받는 피해가 2.5%씩 줄고, 열 개를 먹으면 궁극기가 열려요. 지도에 자리가 보여요.",
    steps: [hitStep("a0 .08 a1 .07 a2 .08 a3 .11", [-10, -46, 54, 4], 1, { step: 50, fx: "s0", s: 1.05, snd: "swing2", push: 130 }), hitStep("b0 .08 b1 .07 b2 .08 b3 .11", [-10, -54, 52, 4], 1.05, { step: 50, fx: "s1", s: 1.05, snd: "swing2", push: 130 }), hitStep("c0 .12 c1 .06 c2 .09 c3 .12 c4 .1", [-18, -56, 60, 6], 2, { step: 60, snd: "slam", push: 240, big: true, quake: 1 })],
  },
  echo: {
    name: "메아리", evo: "장산범", role: "남의 목소리를 흉내 내 홀리고, 발톱으로 할퀴어요", level: 3, hp: 98, atk: 10.4, spd: 156, dash: { v: 410, t: .2, cd: .58, n: 1 }, col: "ice", evoCol: "ice", light: "215,228,255",
    trait: ["목소리 흉내", "때린 적이 12% 확률로 홀려 잠깐 멍해져요. 홀린 적은 더 아파해요."], skills: ["elure", "epounce", "efog", "eecho"],
    evoInfo: "세 번째 공격마다 울음소리가 퍼져 적을 홀리고, 홀린 적은 40% 더 아파해요.",
    steps: [hitStep("a0 .04 a1 .05 a2 .05 a3 .07", [-6, -44, 42, 3], .95, { step: 90, fx: "cl", snd: "swing" }), hitStep("b0 .04 b1 .05 b2 .05 b3 .07", [-6, -44, 42, 3], .95, { step: 90, fx: "cl", up: true, snd: "swing" }), hitStep("c0 .07 c1 .04 c2 .07 c3 .09 c4 .06", [-10, -48, 50, 3], 1.7, { step: 120, fx: "cl", s: 1.25, snd: "swing2", push: 150, big: true })],
  },
  exor: {
    name: "퇴마사", evo: "전우치", role: "부적을 던져 붙이고, 세 장이 모이면 터뜨려요", level: 2, hp: 92, atk: 10.6, spd: 136, dash: DASH, col: "gold", evoCol: "gold", light: "255,235,170", ranged: true,
    trait: ["부적 붙이기", "공격이 맞으면 부적이 붙고, 세 장이 모이면 크게 터져요."], skills: ["tseal", "tward", "tfly", "tburn"],
    evoInfo: "부적이 터질 때 벼락이 떨어지고, 둘레의 적에게도 부적이 옮겨붙어요.",
    steps: [hitStep("a0 .05 a1 .06 a2 .07 a3 .09", null, 1, { shot: "paper", snd: "swing" }), hitStep("b0 .05 b1 .06 b2 .07 b3 .09", null, 1, { shot: "paper", snd: "swing" }), hitStep("c0 .07 c1 .08 c2 .07 c3 .1 c4 .08", null, 1.8, { hit: .15, shot: "paper", snd: "swing2", big: true })],
  },
  clown: {
    name: "광대", evo: "서커스 단장", role: "무엇이 나올지 모르는 상자를 던지고, 상자로 뿅 옮겨 다녀요", level: 3, hp: 100, atk: 11, spd: 142, dash: { v: 380, t: .2, cd: .6, n: 1 }, col: "violet", evoCol: "red", light: "255,200,225", ranged: true,
    trait: ["랜덤 상자", "던진 상자에서 불, 얼음, 독, 번개, 별, 금화 가운데 무엇이든 나와요. 가끔 '꽝!' 하고 크게 터져요."], skills: ["bwarp", "brocket", "bballoon", "bjuggle"],
    evoInfo: "상자를 하나씩 더 던져요.",
    steps: [hitStep("a0 .06 a1 .06 a2 .08 a3 .1", null, 1.1, { shot: "gift", snd: "swing" }), hitStep("b0 .06 b1 .06 b2 .08 b3 .1", null, 1.1, { shot: "gift", snd: "swing" }), hitStep("c0 .08 c1 .08 c2 .08 c3 .1 c4 .08", null, 1.9, { hit: .16, shot: "gift", snd: "swing2", big: true })],
  },
};
const CHAR_IDS = Object.keys(CHARS);

// ---- 스킬 ---- kind: auto 저절로 나감, hand 눌러서 씀 / cd 다시 쓰는 시간 / d 피해 배수 / n 개수
const SKILLS = {
  // 누구나 쓰는 자동 스킬
  windblade: { name: "바람 칼날", kind: "auto", cd: 2.6, d: 1.2, n: 1, info: "앞으로 바람 칼날을 날려 줄지어 선 적을 모두 베어요." },
  icespear: { name: "얼음 창", kind: "auto", cd: 3.2, d: .9, n: 2, info: "가까운 적에게 얼음 창을 쏘고, 맞은 적을 느리게 해요." },
  firepillar: { name: "불기둥", kind: "auto", cd: 4.4, d: 2.1, n: 1, info: "적의 발밑에서 불기둥이 솟고, 불이 옮겨붙어요." },
  thunderorb: { name: "번개 구슬", kind: "auto", cd: 5, d: 0.65, n: 2, unit: "번 튐", info: "번개 구슬이 떠서 3초 동안 가까운 적을 지져요." },
  shadow: { name: "그림자 분신", kind: "auto", cd: 0, d: 0.32, info: "공격할 때마다 그림자가 한 박자 늦게 따라 때려요.", always: true },
  orbitknife: { name: "맴도는 단검", kind: "auto", cd: 0, d: 0.45, n: 2, info: "단검이 몸 둘레를 돌며 닿는 적을 베어요.", always: true },
  poisonfog: { name: "독 안개", kind: "auto", cd: 6, d: 0.36, n: 1, info: "적이 있는 곳에 독 안개를 4초 동안 깔아요." },
  starfall: { name: "별똥별", kind: "auto", cd: 5, d: 1.5, n: 2, info: "하늘에서 별똥별이 적들 위로 떨어져요." },
  thornmail: { name: "가시 갑옷", kind: "auto", cd: 0, d: 2.6, info: "받는 피해가 8% 줄고(레벨마다 +3%), 맞으면 둘레의 적을 찔러요.", always: true },
  lifeleaf: { name: "생명의 잎", kind: "auto", cd: 9, d: 0, info: "잎이 하나 돋을 때마다 체력이 4%(레벨마다 +1%) 차요." },
  minibomb: { name: "꼬마 폭탄", kind: "auto", cd: 4, d: 1.8, n: 1, info: "가까운 적에게 폭탄을 굴려요." },
  guide: { name: "길잡이 정령", kind: "auto", cd: 1.1, d: .45, n: 1, info: "작은 정령이 따라다니며 적을 쏴요." },
  // 누구나 쓰는 수동 스킬
  whirl: { name: "회오리", kind: "hand", cd: 7, d: 1.35, info: "앞으로 가는 회오리가 적을 끌어모으며 여러 번 때려요." },
  charge: { name: "돌진", kind: "hand", cd: 5, d: 5, info: "앞으로 돌진해 지나친 적을 모두 베어요. 도중에는 맞지 않아요." },
  slam: { name: "내려찍기", kind: "hand", cd: 6, d: 6.4, info: "뛰어올랐다가 땅을 내려찍어 둘레의 적을 띄워요." },
  barrier: { name: "보호막", kind: "hand", cd: 12, d: 0, info: "5초 동안 체력의 25%만큼 막아 주는 보호막을 둘러요." },
  slowtime: { name: "느린 시간", kind: "hand", cd: 18, d: 0, info: "4초(레벨마다 +0.5초) 동안 적과 적의 공격만 아주 느려져요." },
  ray: { name: "빛줄기", kind: "hand", cd: 9, d: 1.4, info: "앞으로 긴 빛줄기를 쏴요. 벽도 뚫어요." },
  bigbomb: { name: "큰 폭탄", kind: "hand", cd: 8, d: 6.6, info: "큰 폭탄을 던져 넓은 곳을 날려 버려요." },
  // 보스에게 얻는 수동 스킬
  wardenchain: { name: "간수장의 사슬", kind: "hand", boss: "warden", cd: 9, d: 3.6, info: "쇠공을 두 바퀴 휘둘러 넓은 둘레를 쓸고, 적을 끌어와요." },
  vinehand: { name: "덩굴 손아귀", kind: "hand", boss: "vine", cd: 9, d: 3, n: 5, info: "가시 뿌리가 앞으로 줄지어 솟아 적을 붙잡아요." },
  banbook: { name: "금지된 책", kind: "hand", boss: "wizard", cd: 14, d: 0.75, info: "떠 있는 책이 5초 동안 빛을 쏘아 대요." },
  // 기사
  kblade: { name: "기사의 일격", kind: "hand", who: "knight", cd: 5, d: 4.8, info: "힘을 모아 크게 베고, 칼바람을 앞으로 날려요." },
  kshield: { name: "방패 돌격", kind: "hand", who: "knight", cd: 7, d: 4.8, info: "방패를 앞세워 밀고 나가 적을 기절시켜요. 앞에서 오는 공격도 막아요." },
  kguard: { name: "수호의 검", kind: "auto", who: "knight", cd: 4.5, d: 1.5, n: 1, info: "등 뒤에 떠 있던 빛의 검이 적에게 날아가 꽂혀요." },
  kwill: { name: "결의", kind: "auto", who: "knight", cd: 0, d: 0, info: "방패로 막으면 3초 동안 피해가 40%(레벨마다 +10%) 세져요. 체력이 절반 아래면 늘 켜져 있어요.", always: true },
  // 궁수
  arain: { name: "화살비", kind: "hand", who: "archer", cd: 7, d: 1, n: 9, info: "적이 있는 곳에 화살비를 쏟아요." },
  apierce: { name: "관통 화살", kind: "hand", who: "archer", cd: 6, d: 6.2, info: "모든 적을 꿰뚫는 큰 화살을 쏘고, 뒤로 살짝 물러나요." },
  ahawk: { name: "사냥매", kind: "auto", who: "archer", cd: 3.2, d: 1.2, n: 1, info: "매가 날아가 적을 할퀴고 돌아와요." },
  atrap: { name: "덫 놓기", kind: "auto", who: "archer", cd: 5, d: 2.8, n: 1, info: "적이 오는 길목에 덫을 던져 놓아요. 밟은 적은 다치고 묶여요." },
  // 마법사
  mblink: { name: "순간 이동", kind: "hand", who: "mage", cd: 5, d: 4.8, info: "앞으로 순간 이동해요. 떠난 자리와 닿은 자리가 터져요." },
  mbarrage: { name: "마력 난사", kind: "hand", who: "mage", cd: 9, d: .75, n: 10, info: "적을 따라가는 마법 구슬을 잔뜩 쏘아요." },
  mcircle: { name: "마법진", kind: "auto", who: "mage", cd: 6, d: 0.55, n: 1, info: "적의 발밑에 마법진을 그려 3초 동안 계속 때려요." },
  mseye: { name: "원소의 눈", kind: "auto", who: "mage", cd: 2.2, d: .8, n: 1, info: "떠다니는 눈이 불, 얼음, 번개를 번갈아 쏴요." },
  // 암살자
  sstrike: { name: "그림자 습격", kind: "hand", who: "assassin", cd: 5, d: 4.8, info: "가까운 적의 등 뒤로 순간 이동해 베어요." },
  sfan: { name: "칼날 부채", kind: "hand", who: "assassin", cd: 6, d: 1.15, n: 7, info: "단검을 부채처럼 던지며 앞으로 파고들어요. 가까울수록 많이 맞아요." },
  svenom: { name: "독 묻은 칼", kind: "auto", who: "assassin", cd: 0, d: 0.2, info: "공격할 때마다 독이 쌓여요. 다섯 번까지 쌓이면 터져요.", always: true },
  sblade: { name: "그림자 칼날", kind: "auto", who: "assassin", cd: 0, d: 1.3, n: 1, info: "대쉬한 자리에 그림자 칼날이 남아 잠시 뒤 적을 베어요.", always: true },
  // 사슬지기
  chook: { name: "사슬 갈고리", kind: "hand", who: "chain", cd: 1, d: .9, info: "앞이나 위, 마우스로 겨눈 곳에 사슬을 던져요. 가벼운 적과 상자는 끌어오고, 벽, 기둥, 쇠고리, 큰 적에게는 내가 날아가요. 발판에 걸면 그 위에 올라서요." },
  cjail: { name: "사슬 감옥", kind: "hand", who: "chain", cd: 9, d: 5.4, info: "둘레의 적을 사슬로 묶어 한곳에 모은 뒤 조여요." },
  csoul: { name: "영혼 사슬", kind: "auto", who: "chain", cd: 5, d: .4, n: 2, info: "적들을 사슬로 이어 함께 다치게 해요." },
  cflail: { name: "회전 철퇴", kind: "auto", who: "chain", cd: 0, d: 1.25, n: 1, info: "쇠공이 몸 둘레를 돌며 적을 밀쳐내요.", always: true },
  // 늑대인간
  wpounce: { name: "덮치기", kind: "hand", who: "werewolf", cd: 4.5, d: 5, info: "멀리 뛰어 적을 덮쳐요. 쓰러뜨리면 바로 다시 쓸 수 있어요." },
  whowl: { name: "포효", kind: "hand", who: "werewolf", cd: 12, d: 2, info: "울부짖어 둘레의 적을 멈추게 하고, 6초 동안 피해가 30% 세져요." },
  wpack: { name: "늑대 무리", kind: "auto", who: "werewolf", cd: 6, d: 1.6, n: 2, info: "늑대 영혼들이 달려 나가 적을 물어요." },
  wbleed: { name: "찢어진 상처", kind: "auto", who: "werewolf", cd: 0, d: .22, info: "공격할 때마다 피가 나게 해요. 피 나는 적은 더 아프게 맞아요.", always: true },
  // 뱀파이어
  vlance: { name: "피의 창", kind: "hand", who: "vampire", cd: 3.5, d: 4.8, info: "체력 5%를 써서 모든 적을 꿰뚫는 창을 던져요. 맞히면 체력을 되찾아요." },
  vbat: { name: "박쥐 변신", kind: "hand", who: "vampire", cd: 10, d: 1.4, info: "2초 동안 박쥐가 되어 날아다녀요. 맞지 않고, 지나친 적의 피를 빨아요." },
  vpool: { name: "피 웅덩이", kind: "auto", who: "vampire", cd: 6, d: 0.5, n: 1, info: "적의 발밑에 피 웅덩이를 만들어 피해를 주고 체력을 조금씩 되찾아요." },
  vswarm: { name: "박쥐 떼", kind: "auto", who: "vampire", cd: 4, d: 0.85, n: 3, info: "박쥐들이 적을 쫓아가 물어요." },
  // 샌드맨
  dfist: { name: "모래 주먹", kind: "hand", who: "sandman", cd: 5, d: 5.6, info: "엄청 큰 모래 주먹을 날려 적을 벽까지 밀어붙여요." },
  dstorm: { name: "모래 폭풍", kind: "hand", who: "sandman", cd: 11, d: 0.75, info: "4초 동안 몸 둘레에 모래 폭풍이 불어 적을 때려요. 움직일 수 있어요." },
  dsoldier: { name: "모래 병정", kind: "auto", who: "sandman", cd: 7, d: .9, n: 1, info: "창을 든 모래 병정이 나와 6초 동안 함께 싸워요." },
  dquick: { name: "흐르는 모래", kind: "auto", who: "sandman", cd: 6, d: 0.45, n: 1, info: "적의 발밑이 모래 늪이 되어 끌어당기고 느리게 해요." },
  // 프랑켄슈타인
  fcharge: { name: "번개 충전", kind: "hand", who: "franken", cd: 9, d: .7, info: "번개를 맞아 5초 동안 피해가 30% 세지고, 때릴 때마다 번개가 튀어요." },
  fthrow: { name: "던지기", kind: "hand", who: "franken", cd: 5, d: 3.6, info: "앞의 적이나 바위를 집어 던져요. 떨어진 곳이 울려요." },
  fstatic: { name: "떠도는 전기", kind: "auto", who: "franken", cd: 3, d: 1, n: 2, info: "몸에서 전기가 튀어 가까운 적들을 지져요." },
  fstitch: { name: "꿰맨 몸", kind: "auto", who: "franken", cd: 0, d: 0, info: "최대 체력이 10%(레벨마다 +5%) 늘고, 5초 동안 안 맞으면 체력이 천천히 차요.", always: true },
  // 좀비
  zburst: { name: "썩은 폭발", kind: "hand", who: "zombie", cd: 6, d: 4.6, info: "체력 4%를 써서 둘레를 터뜨리고 독을 묻혀요." },
  zraise: { name: "시체 일으키기", kind: "hand", who: "zombie", cd: 11, d: 0.6, n: 3, info: "땅에서 좀비들을 불러내 8초 동안 함께 싸워요." },
  zplague: { name: "전염", kind: "auto", who: "zombie", cd: 0, d: 0.45, info: "때린 적이 병에 걸리고, 쓰러지면 둘레로 옮아요.", always: true },
  zhand: { name: "떨어진 손", kind: "auto", who: "zombie", cd: 4, d: .7, n: 1, info: "손이 기어가 적을 붙잡고 할퀴어요." },
  // 도깨비
  gclub: { name: "방망이 뚝딱", kind: "hand", who: "dokkaebi", cd: 6, d: 3.2, info: "뚝딱! 큰 방망이, 금은보화, 도깨비불 가운데 하나가 나와요. 무엇이 나올지는 몰라요." },
  gwrestle: { name: "씨름 한판", kind: "hand", who: "dokkaebi", cd: 7, d: 4.4, info: "앞의 적을 붙잡아 뒤로 메쳐요. 떨어지면서 둘레도 다쳐요." },
  gfire: { name: "도깨비불", kind: "auto", who: "dokkaebi", cd: 3.4, d: .8, n: 2, info: "초록 불이 적을 쫓아가 태워요." },
  ghat: { name: "도깨비감투", kind: "auto", who: "dokkaebi", cd: 9, d: 0, info: "잠깐(1.5초) 모습이 사라져 맞지 않고, 다음 공격이 두 배로 아파요." },
  // 구미호
  xcharm: { name: "매혹", kind: "hand", who: "gumiho", cd: 9, d: 2.2, info: "앞의 적들을 홀려 5초 동안 서로 싸우게 해요. 보스는 잠깐 멍해져요." },
  xrain: { name: "여우비", kind: "hand", who: "gumiho", cd: 8, d: 0.38, n: 12, info: "맑은 하늘에서 비가 내려 적을 적시고, 젖은 적은 20% 더 아파해요." },
  xfire: { name: "여우불", kind: "auto", who: "gumiho", cd: 3, d: .75, n: 2, info: "푸른 불이 몸 둘레를 돌다가 적에게 날아가요." },
  xpearl: { name: "여우 구슬", kind: "auto", who: "gumiho", cd: 6, d: 1, n: 1, info: "구슬이 날아갔다 돌아오며 적을 치고 체력을 조금 가져와요." },
  // 네크로맨서
  nraise: { name: "해골 병사", kind: "hand", who: "necro", cd: 10, d: .75, n: 3, info: "땅에서 해골 병사들을 일으켜 9초 동안 함께 싸워요." },
  nbone: { name: "뼈 창", kind: "hand", who: "necro", cd: 5, d: 4.6, info: "모든 적을 꿰뚫는 뼈 창 세 자루를 던져요." },
  nsoul: { name: "영혼 수확", kind: "auto", who: "necro", cd: 0, d: 1, n: 1, info: "쓰러진 적의 영혼이 다른 적을 덮치고, 체력도 조금 가져와요.", always: true },
  ncurse: { name: "저주의 낙인", kind: "auto", who: "necro", cd: 5.5, d: .3, n: 2, info: "적에게 해골 낙인을 찍어 5초 동안 다치게 하고, 20% 더 아파하게 해요." },
  // 쇠먹보
  itusk: { name: "엄니 돌진", kind: "hand", who: "iron", cd: 6, d: 5, info: "엄니를 앞세워 돌진해 적을 들이받아 띄워요. 벽에 부딪히면 땅이 울려요." },
  ispike: { name: "쇠못 폭발", kind: "hand", who: "iron", cd: 8, d: 1.4, n: 8, info: "땅을 쿵 찍어 몸속의 쇠못을 사방으로 뿜어요." },
  iskin: { name: "무쇠 가죽", kind: "auto", who: "iron", cd: 0, d: 0, info: "받는 피해가 8%(레벨마다 +3%) 줄고, 잠시 안 맞으면 쇠 보호막이 생겨요.", always: true },
  imagnet: { name: "자석 코", kind: "auto", who: "iron", cd: 5, d: 1.3, info: "둘레의 적을 코앞으로 끌어당기며 다치게 해요. 떨어진 조각도 끌려와요." },
  // 메아리
  elure: { name: "거짓 목소리", kind: "hand", who: "echo", cd: 9, d: 4.4, info: "앞쪽에 가짜 모습을 세워 목소리로 적을 불러 모은 뒤 터뜨려요." },
  epounce: { name: "산그늘 습격", kind: "hand", who: "echo", cd: 5, d: 5.1, info: "적에게 뛰어들어 발톱으로 세 번 할퀴어요." },
  efog: { name: "산안개", kind: "auto", who: "echo", cd: 6, d: .36, info: "안개를 깔아 적을 느리게 하고 다치게 해요. 안에서 길을 잃고 홀리기도 해요." },
  eecho: { name: "되울림", kind: "auto", who: "echo", cd: 0, d: .4, info: "공격한 자리가 한 박자 뒤에 메아리쳐 한 번 더 때려요.", always: true },
  // 퇴마사
  tseal: { name: "봉인 부적", kind: "hand", who: "exor", cd: 7, d: 3.4, n: 5, info: "부적을 부채처럼 던져 맞은 적을 묶고, 잠시 뒤 터뜨려요." },
  tward: { name: "사방 결계", kind: "hand", who: "exor", cd: 12, d: .5, info: "부적으로 결계를 쳐요. 5초 동안 적의 총알을 지우고, 안에서는 40% 덜 아파요." },
  tfly: { name: "날아드는 부적", kind: "auto", who: "exor", cd: 3, d: .8, n: 2, info: "부적이 떠올라 적을 쫓아가 붙어요." },
  tburn: { name: "불 부적", kind: "auto", who: "exor", cd: 5, d: 1.6, n: 1, info: "적의 발밑에 부적을 깔아 불기둥을 일으켜요." },
  // 광대
  bwarp: { name: "깜짝 상자", kind: "hand", who: "clown", cd: 2.5, d: 2.2, info: "발밑에 상자를 놓고, 다시 누르면 그 상자로 뿅 옮겨 가요. 떠난 자리와 닿은 자리가 터지고, 떠난 자리에 상자가 남아요." },
  brocket: { name: "폭죽", kind: "hand", who: "clown", cd: 8, d: 8, info: "커다란 폭죽을 쏘아 넓은 곳을 아주 아프게 터뜨려요." },
  bballoon: { name: "풍선 폭탄", kind: "auto", who: "clown", cd: 4.5, d: 1.7, n: 1, info: "풍선이 둥실둥실 적을 쫓아가 뻥 터져요." },
  bjuggle: { name: "저글링", kind: "auto", who: "clown", cd: 0, d: .6, n: 2, info: "공들이 머리 위로 오르내리며 닿는 적을 때려요.", always: true },
};
for (const id in SKILLS) SKILLS[id].id = id;
const MAX_LV = 5, AUTO_MAX = 6, HAND_MAX = 3;
const skillPower = (lv) => 1 + .25 * (lv - 1);
const skillCount = (s, lv) => (s.n ? s.n + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0) + (s.n > 6 ? (lv - 1) * 2 : 0) : 0);

// ---- 시너지 ---- 스킬 셋을 함께 가지면 켜진다. evo가 있으면 진화
const COMBOS = [
  { id: "blizzard", name: "눈보라", need: ["icespear", "windblade", "whirl"], cd: 8, info: "8초마다 화면 가득 눈보라가 몰아쳐 모든 적을 얼리고 때려요." },
  { id: "firepath", name: "불의 길", need: ["firepillar", "starfall", "charge"], info: "대쉬하거나 돌진하면 지나간 자리에 불길이 남아요." },
  { id: "shadowbolt", name: "그림자 번개", need: ["thunderorb", "shadow", "slam"], info: "그림자가 때릴 때마다 하늘에서 번개가 떨어져요." },
  { id: "thorngarden", name: "독가시 정원", need: ["poisonfog", "thornmail", "barrier"], info: "맞거나 보호막을 켜면 독가시가 터져 나오고, 독이 60% 더 아파요." },
  { id: "bladestorm", name: "칼날 폭풍", need: ["orbitknife", "windblade", "slowtime"], cd: 5, info: "맴도는 단검이 셋 늘고, 5초마다 사방으로 칼날이 날아가요." },
  { id: "meteorrain", name: "유성우", need: ["starfall", "thunderorb", "ray"], info: "별똥별이 두 배로 떨어지고, 떨어진 자리에서 번개가 튀어요." },
  { id: "chainblast", name: "연쇄 폭발", need: ["minibomb", "firepillar", "bigbomb"], info: "쓰러진 적이 폭발해요. 그 폭발로 쓰러진 적도 또 폭발해요." },
  { id: "spiritwood", name: "정령의 숲", need: ["lifeleaf", "guide", "barrier"], info: "정령이 둘 늘고, 쓰러질 공격을 60초에 한 번 정령이 대신 막아 줘요." },
  // 진화
  { id: "evo-knight", evo: true, who: "knight", need: ["kblade", "kguard", "kwill"] },
  { id: "evo-archer", evo: true, who: "archer", need: ["arain", "apierce", "ahawk"] },
  { id: "evo-mage", evo: true, who: "mage", need: ["mblink", "mcircle", "mseye"] },
  { id: "evo-assassin", evo: true, who: "assassin", need: ["sstrike", "svenom", "sblade"] },
  { id: "evo-chain", evo: true, who: "chain", need: ["chook", "cjail", "csoul"] },
  { id: "evo-werewolf", evo: true, who: "werewolf", need: ["wpounce", "whowl", "wpack"] },
  { id: "evo-vampire", evo: true, who: "vampire", need: ["vlance", "vpool", "vswarm"] },
  { id: "evo-sandman", evo: true, who: "sandman", need: ["dfist", "dstorm", "dsoldier"] },
  { id: "evo-franken", evo: true, who: "franken", need: ["fcharge", "fstatic", "fstitch"] },
  { id: "evo-zombie", evo: true, who: "zombie", need: ["zburst", "zraise", "zplague"] },
  { id: "evo-dokkaebi", evo: true, who: "dokkaebi", need: ["gclub", "gfire", "ghat"] },
  { id: "evo-gumiho", evo: true, who: "gumiho", need: ["xcharm", "xfire", "xpearl"] },
  { id: "evo-necro", evo: true, who: "necro", need: ["nraise", "nsoul", "ncurse"] },
  { id: "evo-iron", evo: true, who: "iron", need: ["itusk", "iskin", "imagnet"] },
  { id: "evo-echo", evo: true, who: "echo", need: ["elure", "efog", "eecho"] },
  { id: "evo-exor", evo: true, who: "exor", need: ["tseal", "tfly", "tburn"] },
  { id: "evo-clown", evo: true, who: "clown", need: ["bwarp", "brocket", "bballoon"] },
  // 캐릭터마다 하나씩 더
  { id: "march", name: "철벽 진군", who: "knight", need: ["kshield", "thornmail", "barrier"], info: "방패 돌격이 끝나는 곳에서 큰 충격파가 터지고, 돌격할 때마다 보호막이 생겨요." },
  { id: "hunting", name: "사냥터", who: "archer", need: ["atrap", "poisonfog", "arain"], info: "덫이 밟히면 독 안개와 화살비가 함께 터져요." },
  { id: "element", name: "원소 폭발", who: "mage", need: ["mseye", "icespear", "firepillar"], info: "느려진 적에게 불이 닿으면 크게 폭발해요." },
  { id: "thousand", name: "천 개의 칼", who: "assassin", need: ["sfan", "orbitknife", "shadow"], info: "칼날 부채가 두 번 나가고, 던진 단검이 되돌아오며 또 베어요." },
  { id: "flailstorm", name: "철퇴 폭풍", who: "chain", need: ["cflail", "whirl", "windblade"], info: "철퇴가 둘 늘고, 두 배로 넓게 돌아요." },
  { id: "bloodhunt", name: "사냥 축제", who: "werewolf", need: ["wpounce", "wbleed", "lifeleaf"], info: "피 나는 적을 쓰러뜨리면 체력이 6% 차요." },
  { id: "redfog", name: "붉은 안개", who: "vampire", need: ["vbat", "poisonfog", "vpool"], info: "독 안개가 피 안개로 바뀌어, 안에서 준 피해만큼 체력이 차요." },
  { id: "tomb", name: "사막의 무덤", who: "sandman", need: ["dquick", "slam", "windblade"], info: "내려찍으면 둘레가 모두 모래 늪이 되고, 늪 속 적은 40% 더 아파해요." },
  { id: "stormheart", name: "폭풍의 심장", who: "franken", need: ["fcharge", "thunderorb", "slam"], info: "내려찍으면 사방에 번개가 떨어지고, 번개 충전이 두 배로 오래가요." },
  { id: "graveyard", name: "묘지의 밤", who: "zombie", need: ["zraise", "zhand", "shadow"], info: "불러낸 좀비가 둘 늘고, 쓰러진 적이 30% 확률로 내 좀비가 돼요." },
  { id: "feast", name: "도깨비 잔치", who: "dokkaebi", need: ["gwrestle", "starfall", "minibomb"], info: "대박 확률이 두 배가 되고, 대박이 나면 금덩이가 떨어져 둘레를 때려요." },
  { id: "moonfox", name: "달빛 여우", who: "gumiho", need: ["xrain", "thunderorb", "slowtime"], info: "여우비가 두 배로 오래 오고, 빗방울마다 번개가 튀어요." },
  { id: "bonepath", name: "죽음의 행진", who: "necro", need: ["nbone", "poisonfog", "shadow"], info: "뼈 창이 지나간 자리마다 독 안개가 피어나요." },
  { id: "forge", name: "대장간의 불", who: "iron", need: ["ispike", "firepillar", "thornmail"], info: "쇠못이 벌겋게 달아올라, 맞은 적이 불타요." },
  { id: "mountainnight", name: "산그늘의 밤", who: "echo", need: ["epounce", "shadow", "windblade"], info: "산그늘 습격을 하면 그림자 범 셋이 나타나 함께 할퀴어요." },
  { id: "thunderpaper", name: "벼락 부적", who: "exor", need: ["tburn", "thunderorb", "guide"], info: "불 부적이 터질 때마다 하늘에서 벼락이 떨어져요." },
  { id: "fireworks", name: "불꽃놀이", who: "clown", need: ["brocket", "firepillar", "starfall"], info: "폭죽을 쏘면 작은 폭죽 셋이 뒤따라 날아가요." },
];
for (const c of COMBOS) if (c.evo) { c.name = CHARS[c.who].evo + " 진화"; c.info = CHARS[c.who].evoInfo; }
const comboOf = (id) => COMBOS.find((c) => c.id === id);
const combosFor = (who) => COMBOS.filter((c) => !c.who || c.who === who);
const evoOf = (who) => COMBOS.find((c) => c.evo && c.who === who);

// ---- 궁극기 ---- 진화한 다음 조건(goal)을 채우면 열린다. per: 몇 번에 하나씩 세는지, unit: 모으는 것, need: 조건, cd: 다시 쓰는 시간, heal: 준 피해에서 되찾는 몫
const ULTS = {
  knight: { name: "빛이여, 길을 열어라!", goal: 12, unit: "방패", need: "방패로 공격을 12번 막기", cd: 45, heal: .1, info: "하늘에서 거대한 빛의 검들이 쏟아지고, 튼튼한 보호막이 생겨요." },
  archer: { name: "내 화살은 빗나가지 않아!", goal: 25, unit: "명중", need: "멀리 있는 적 25마리 쓰러뜨리기", cd: 45, heal: .08, info: "화면 가득 빛의 화살비가 내려 모든 적을 꿰뚫어요." },
  mage: { name: "별들이여, 내게로 쏟아져라!", goal: 40, unit: "마력", need: "수동 스킬 40번 쓰기", cd: 42, heal: .08, info: "커다란 운석이 줄지어 떨어지고, 수동 스킬이 바로 다시 채워져요." },
  assassin: { name: "눈 깜짝할 사이에 끝내 주지.", goal: 25, unit: "급소", need: "치명타로 25마리 쓰러뜨리기", cd: 42, heal: .12, info: "모습을 감추고 둘레의 적을 차례로 베어 넘겨요." },
  chain: { name: "네 이름은 이미 명부에 있다.", goal: 40, unit: "영혼", need: "영혼 40개 거두기", cd: 45, heal: .14, info: "사슬이 모든 적을 묶어 끌어오고, 약해진 적은 그대로 데려가요." },
  werewolf: { name: "오늘 밤, 달을 삼키겠다!", goal: 20, unit: "사냥", need: "4초 안에 이어서 쓰러뜨리기 20번", cd: 45, heal: .1, info: "붉은 달이 뜨고, 9초 동안 훨씬 빠르게 공격하며 때릴 때마다 체력이 차요." },
  vampire: { name: "오늘 밤은 피의 만찬이다!", goal: 800, unit: "피", need: "공격과 피 웅덩이로 피 800만큼 마시기", cd: 45, heal: .25, info: "박쥐 떼가 모든 적의 피를 빨아 와요. 체력이 아주 많이 차요." },
  sandman: { name: "내 무덤 앞에 무릎 꿇어라!", goal: 150, unit: "모래", need: "모래 갑옷으로 피해 150 막기", cd: 45, heal: .1, info: "온 땅이 모래 늪이 되고, 거대한 모래 주먹이 하늘에서 내리쳐요." },
  franken: { name: "살아 있다! 나는 살아 있다!", goal: 300, unit: "번개", need: "번개로 적을 300번 지지기", cd: 45, heal: .1, info: "하늘의 벼락을 끌어와 모든 적을 지지고, 10초 동안 번개 충전이 돼요." },
  zombie: { name: "모두 나와 하나가 되어라...", goal: 30, unit: "역병", need: "병에 걸린 적 30마리 쓰러뜨리기", cd: 45, heal: .12, info: "역병의 파도가 퍼지고, 땅에서 좀비 여섯이 일어나요." },
  dokkaebi: { name: "올려다볼수록 나는 커진다!", goal: 40, unit: "어둠", need: "어둠을 먹고 40%까지 커지기", cd: 45, heal: .1, info: "7초 동안 거인이 되어, 쿵쿵 밟을 때마다 땅이 뒤집혀요. 움찔하지 않아요." },
  gumiho: { name: "아홉 꼬리의 달빛을 보여 줄게.", goal: 36, per: 4, unit: "꼬리", need: "적 네 마리마다 꼬리 하나씩, 아홉 개 모으기", cd: 40, heal: .22, info: "아홉 꼬리의 여우불이 둘레의 적을 태우고, 준 피해만큼 체력을 많이 되찾아요." },
  necro: { name: "죽음조차 내 허락이 필요하지.", goal: 30, unit: "영혼", need: "적의 영혼 30개 모으기", cd: 45, heal: .12, info: "커다란 해골이 적들을 삼키고, 해골 병사 여섯이 일어나요." },
  iron: { name: "쇠를 다오, 몽땅 먹어 치우마!", goal: 10, unit: "철", need: "성에 나타난 철덩어리 10개 먹기", cd: 42, heal: .1, info: "하늘에서 쇳덩이가 쏟아지고, 8초 동안 받는 피해가 절반이 돼요." },
  echo: { name: "거기... 누구 있어요?", goal: 20, unit: "목소리", need: "홀린 적 20마리 쓰러뜨리기", cd: 42, heal: .14, info: "짙은 안개가 깔리고, 겁에 질린 적들을 보이지 않는 발톱이 찢어요." },
  exor: { name: "악귀야, 썩 물러가거라!", goal: 25, unit: "부적", need: "부적 석 장을 모아 25번 터뜨리기", cd: 42, heal: .12, info: "거대한 부적 진이 적을 모두 묶고, 적의 총알을 지운 뒤 벼락과 함께 터져요." },
  clown: { name: "자, 서커스를 시작합시다!", goal: 60, unit: "상자", need: "랜덤 상자 60개 열기", cd: 60, heal: .12, info: "12초 동안 서커스 천막을 세워요. 다른 캐릭터들이 나와 자기 스킬을 뽐내고, 천막 안에서 스킬을 쓰면 묘기가 하나 더 나가요." },
};

const DIFFS = { easy: { name: "편하게", hurt: .6, hp: .85, info: "이야기와 구경을 즐기고 싶을 때" }, normal: { name: "보통", hurt: 1, hp: 1, info: "처음 하기에 알맞아요" }, hard: { name: "어렵게", hurt: 1.45, hp: 1.25, info: "액션 게임에 자신 있을 때" } };
