// 진화 갈래. 이름과 특징만 적으면 공격력은 특징의 가치에 맞춰 자동으로 정해진다(growth.js).
//
// 특징  i 공격 간격에 곱하는 수(작을수록 빠름)   r 늘어나는 범위   k 공격 방식   n 한 번에 맞히는 수
//       splash 폭발 반지름   crit [확률, 배수]   exec 이 체력 비율 아래의 적을 바로 처치
//       dot [초당 피해 비율, 초, 종류]   slow [느려지는 비율, 초]   stun [확률, 초]   brk [깎는 방어, 초]
//       boss 정예와 보스에게 주는 피해 배수   knock 밀어내는 거리(칸)   coin 추가 코인 비율
//       aura 동료 공격력, haste 동료 공격 속도, rig 도구 공격력을 올리는 비율   heal 도구를 1초에 고치는 비율(힐러는 캐릭터도 치료한다)
//       castle 늘어나는 성의 최대 체력   grow 한 명 처치할 때마다 늘어나는 공격력
//       p 공격력에 더 곱하는 수(실제로 싸워 보고 너무 약하거나 센 갈래를 맞춘 값)
// 공격 방식. weight는 실제로 싸우게 해서 잰 값어치로, 클수록 한 방의 공격력을 낮게 잡는다
// area는 그 방식에 맞는 공격 범위의 모양(areas.js), fade는 겨눈 적과 함께 꿰뚫린 적이 받는 피해의 비율
const KINDS = {
  slash: { shape: "multi", weight: 0.5, area: AREA.fan(180, 1.2), fx: "slash", label: "베기" },
  stab: { shape: "multi", weight: 1.37, area: AREA.fan(100, 1.45), fx: "stab", label: "빠르게 찌르기" },
  cleave: { shape: "cleave", weight: 1.25, area: AREA.fan(240, 1.15), fx: "bigslash", label: "넓게 휘두르기" },
  spin: { shape: "around", weight: 0.707, area: AREA.circle(), fx: "spin", label: "둘레 전체 회전 공격" },
  quake: { shape: "around", weight: 0.679, area: AREA.circle(), fx: "quake", label: "땅을 내리쳐 둘레 전체 공격" },
  thrust: { shape: "line", weight: 0.839, fade: 0.45, area: AREA.line(1.2, 2.2), fx: "beam", color: "steel", label: "한 줄 꿰뚫기" },
  wave: { shape: "line", weight: 0.633, fade: 0.45, area: AREA.line(1.6, 1.9), fx: "wave", color: "holy", label: "검기 날리기" },
  arrow: { shape: "multi", weight: 1.13, area: AREA.fan(90, 1.7), fx: "arrow", label: "화살 쏘기" },
  snipe: { shape: "multi", weight: 0.905, area: AREA.fan(45, 1.7), fx: "snipe", strongest: true, label: "가장 튼튼한 적 저격" },
  pierce: { shape: "line", weight: 1.02, area: AREA.fan(40, 1.6), fx: "beam", color: "wind", label: "꿰뚫는 화살" },
  blast: { shape: "splash", weight: 0.565, area: AREA.fan(90, 1.6), fx: "burst", color: "fire", label: "터지는 탄" },
  rain: { shape: "splash", weight: 0.93, area: AREA.ring(0.42, 1.25), fx: "rain", color: "steel", label: "쏟아지는 화살비" },
  orb: { shape: "multi", weight: 0.5, area: AREA.circle(), fx: "magic", label: "마법 구슬" },
  fireball: { shape: "splash", weight: 0.586, area: AREA.fan(120, 1.4), fx: "burst", color: "fire", label: "터지는 불덩이" },
  meteor: { shape: "splash", weight: 1, area: AREA.ring(0.45, 1.3), fx: "fall", color: "fire", label: "운석 떨어뜨리기" },
  lava: { shape: "zone", weight: 0.346, area: AREA.circle(), fx: "burst", color: "fire", label: "바닥을 불바다로 만들기" },
  frost: { shape: "splash", weight: 0.57, area: AREA.circle(), fx: "burst", color: "ice", label: "얼음 폭발" },
  blizzard: { shape: "zone", weight: 0.969, area: AREA.circle(), fx: "burst", color: "ice", label: "눈보라 장판" },
  chain: { shape: "chain", weight: 0.635, area: AREA.diamond(1.3), fx: "chain", color: "storm", label: "옮겨 붙는 번개" },
  beam: { shape: "line", weight: 0.662, fade: 0.45, area: AREA.line(1.2, 2.4), fx: "beam", color: "arcane", label: "꿰뚫는 광선" },
  dagger: { shape: "multi", weight: 1.17, area: AREA.fan(100, 1.6), fx: "dagger", label: "단검 던지기" },
  shadow: { shape: "multi", weight: 1.02, area: AREA.cross(1.4, 1.7), fx: "shadow", label: "그림자 습격" },
  cloud: { shape: "zone", weight: 0.399, area: AREA.circle(), fx: "burst", color: "poison", label: "독안개" },
  holy: { shape: "multi", weight: 0.761, area: AREA.circle(), fx: "fall", color: "holy", label: "빛 내리기" },
  judge: { shape: "splash", weight: 0.695, area: AREA.cross(1.4, 1.7), fx: "fall", color: "holy", label: "심판의 빛 기둥" },
  vine: { shape: "zone", weight: 0.527, area: AREA.square(0.95), fx: "burst", color: "wind", label: "발을 묶는 덩굴" },
  hammer: { shape: "multi", weight: 0.719, area: AREA.square(0.9), fx: "quake", label: "망치질" },
  gun: { shape: "multi", weight: 0.736, area: AREA.fan(50, 1.8), fx: "gun", label: "총 쏘기" },
  fist: { shape: "multi", weight: 1.12, area: AREA.line(2.1, 1.35), fx: "stab", label: "연속 주먹" },
  smash: { shape: "cleave", weight: 0.64, area: AREA.fan(140, 1.3), fx: "quake", label: "묵직한 주먹으로 주변까지 때리기" },
  palm: { shape: "line", weight: 0.462, fade: 0.45, area: AREA.line(1.4, 1.9), fx: "wave", color: "wind", label: "장풍" },
  dark: { shape: "splash", weight: 0.484, area: AREA.circle(1.1), fx: "burst", color: "dark", label: "어둠 폭발" },
  sweep: { shape: "cleave", weight: 1.25, area: AREA.circle(), fx: "bigslash", color: "soul", label: "영혼의 칼로 넓게 베기" },
  reap: { shape: "around", weight: 0.707, area: AREA.circle(), fx: "spin", color: "soul", label: "영혼의 불꽃으로 둘레 전체 베기" },
};

const node = (name, traits, next = []) => ({ name, traits, next });
// look: { cloth 5차 진화 날개의 색(character-art.js의 WING_COLORS), weapon 무기의 움직임(WEAPON_SWINGS) }. finals는 5차 진화로, 그 갈래의 어느 4차에서든 고를 수 있다
const branch = (name, traits, look, next, finals) => ({ name, traits, look, next, finals });

const TREES = {
  knight: [
    branch("신속의 기사", { p: 1.36, i: 0.4, k: "stab" }, { cloth: "teal", weapon: "rapier" }, [
      node("질풍의 검객", { p: 1.14, i: 0.7, crit: [0.2, 2] }, [node("섬광의 검객", { p: 1.06, i: 0.65 }), node("폭풍의 춤꾼", { p: 0.77, k: "spin", r: 0.2 })]),
      node("그림자 기사", { p: 1.11, exec: 0.1 }, [node("밤의 집행자", { exec: 0.18, crit: [0.25, 2.2] }), node("환영 기사", { p: 0.85, n: 3 })]),
    ], [node("천 개의 검", { p: 1.17, n: 5, k: "stab" }), node("빛을 앞지른 자", { p: 1.4, i: 0.45, crit: [0.4, 2.5] })]),
    branch("파괴의 기사", { p: 1.64, i: 1.9, k: "cleave", n: 4 }, { cloth: "red", weapon: "great" }, [
      node("대지의 파쇄자", { stun: [0.35, 1] }, [node("지진의 군주", { p: 0.63, k: "quake", r: 0.4, stun: [0.4, 1.2] }), node("거암의 용사", { p: 1.1, brk: [0.3, 4], i: 1.2 })]),
      node("광전사", { p: 0.92, i: 0.6 }, [node("피의 폭군", { p: 1.14, exec: 0.15, crit: [0.25, 2] }), node("분노의 화신", { p: 1.25, i: 0.65, dot: [0.3, 3, "burn"] })]),
    ], [node("세계를 부수는 자", { p: 1.26, n: 9, stun: [0.5, 1.4] }), node("파멸의 기사왕", { dot: [0.6, 4, "burn"], boss: 1.6 })]),
    branch("수호의 기사", { p: 0.83, k: "thrust", r: 0.4, slow: [0.25, 1.5] }, { cloth: "gold", weapon: "spear" }, [
      node("성기사", { p: 1.83, k: "wave", aura: 0.12 }, [node("빛의 십자군", { boss: 1.6 }), node("왕국의 방패", { p: 1.18, aura: 0.2, slow: [0.4, 2] })]),
      node("창기사", { p: 1.54, r: 0.6 }, [node("용기사", { p: 1.53, dot: [0.5, 3, "burn"], r: 0.2 }), node("천마기사", { p: 0.82, i: 0.6 })]),
    ], [node("성스러운 수호신", { p: 1.49, aura: 0.28, slow: [0.4, 2] }), node("천룡의 창", { p: 1.75, r: 0.9, i: 0.8, boss: 1.5 })]),
  ],
  archer: [
    branch("속사 궁수", { p: 1.08, i: 0.5 }, { cloth: "green", weapon: "bow" }, [
      node("연사의 명수", { i: 0.65 }, [node("바람의 사수", { i: 0.6 }), node("화살 폭풍", { p: 1.07, n: 4 })]),
      node("쌍궁수", { p: 1.12, n: 2 }, [node("네 갈래 화살", { p: 0.94, n: 4 }), node("독화살 사냥꾼", { p: 1.14, dot: [0.5, 4, "poison"] })]),
    ], [node("폭풍을 쏘는 자", { n: 7, i: 0.8 }), node("천 발의 신궁", { p: 1.16, i: 0.4, crit: [0.3, 2] })]),
    branch("저격수", { i: 3.2, r: 1.4, k: "snipe", crit: [0.25, 2.5] }, { cloth: "black", weapon: "longbow" }, [
      node("매의 눈", { p: 1.11, r: 0.7, crit: [0.45, 2.8] }, [node("용 사냥꾼", { p: 0.91, boss: 2.2 }), node("심장 파괴자", { p: 1.22, exec: 0.2 })]),
      node("관통 사수", { p: 1.58, k: "pierce" }, [node("창공의 화살", { p: 1.23, r: 0.9 }), node("철갑 사수", { p: 0.6, brk: [0.4, 5] })]),
    ], [node("별을 떨구는 자", { p: 1.35, k: "meteor", splash: 1.6 }), node("운명의 한 발", { p: 1.52, exec: 0.25, crit: [0.6, 3.2] })]),
    branch("폭파 궁수", { i: 1.7, k: "blast", splash: 0.9 }, { cloth: "red", weapon: "bow" }, [
      node("화염 궁수", { p: 1.07, dot: [0.6, 3, "burn"] }, [node("불사조 사수", { p: 1.2, dot: [0.9, 4, "burn"], splash: 1.1 }), node("유성 궁수", { p: 1.32, k: "rain", splash: 1.5 })]),
      node("빙결 궁수", { k: "frost", slow: [0.4, 2] }, [node("눈보라 사수", { p: 1.27, k: "blizzard", splash: 1.3, slow: [0.5, 2.5] }), node("얼음 감옥", { p: 1.06, stun: [0.35, 1.4] })]),
    ], [node("태양의 활", { p: 1.72, splash: 1.9, dot: [1, 4, "burn"] }), node("겨울을 부르는 활", { p: 0.79, splash: 1.7, slow: [0.5, 2.5] })]),
  ],
  mage: [
    branch("불꽃 마법사", { k: "fireball", i: 1.15, splash: 0.9, dot: [0.4, 3, "burn"] }, { cloth: "red", weapon: "staff" }, [
      node("화염술사", { p: 1.06, i: 0.65 }, [node("용암의 지배자", { p: 0.74, k: "lava", splash: 1.2 }), node("폭염의 현자", { p: 1.07, dot: [0.9, 4, "burn"] })]),
      node("운석 마법사", { p: 0.94, k: "meteor", splash: 1.5, i: 1.3 }, [node("유성우 소환사", { p: 1.32, i: 0.55 }), node("종말의 예언자", { p: 1.13, splash: 2, stun: [0.4, 1.2] })]),
    ], [node("태양을 삼킨 자", { p: 1.24, splash: 2.2, dot: [1.2, 5, "burn"] }), node("대멸망의 마도사", { p: 1.06, exec: 0.15, boss: 1.7 })]),
    branch("서리 마법사", { p: 1.48, k: "frost", i: 0.85, splash: 0.9, slow: [0.4, 2] }, { cloth: "ice", weapon: "staff" }, [
      node("빙결술사", { p: 1.22, stun: [0.3, 1.2] }, [node("빙하의 군주", { p: 0.75, splash: 1.6 }), node("절대영도", { slow: [0.55, 2.5] })]),
      node("눈보라술사", { p: 1.15, k: "blizzard", splash: 1.3 }, [node("설원의 지배자", { p: 1.32, splash: 1.8 }), node("서리 칼날", { p: 1.59, crit: [0.35, 2.5], boss: 1.4 })]),
    ], [node("영원한 겨울", { p: 0.72, k: "blizzard", splash: 2, slow: [0.55, 2.5] }), node("얼음별의 마녀왕", { p: 0.91, stun: [0.5, 1.6], splash: 1.8 })]),
    branch("번개 마법사", { p: 0.92, k: "chain", n: 4, i: 0.7 }, { cloth: "purple", weapon: "staff" }, [
      node("폭풍술사", { n: 6 }, [node("뇌신의 사도", { p: 1.22, i: 0.6 }), node("천둥 군주", { p: 1.31, stun: [0.25, 0.8] })]),
      node("마력 폭주자", { k: "beam", i: 0.7 }, [node("비전 대포", { p: 1.16, r: 0.8, i: 1.3 }), node("시공술사", { p: 1.46, slow: [0.45, 2], haste: 0.1 })]),
    ], [node("천둥의 신", { p: 0.8, k: "chain", n: 12 }), node("차원의 지배자", { p: 1.37, k: "beam", r: 1, crit: [0.4, 2.5] })]),
  ],
  rogue: [
    branch("암살자", { p: 1.25, k: "shadow", i: 1.6, crit: [0.35, 2.8], exec: 0.08 }, { cloth: "black", weapon: "dagger" }, [
      node("그림자 암살자", { p: 0.82, k: "shadow", exec: 0.16 }, [node("죽음의 속삭임", { p: 1.2, exec: 0.26 }), node("밤의 군주", { p: 1.19, crit: [0.6, 3] })]),
      node("칼춤꾼", { p: 0.76, k: "spin", r: 0.2 }, [node("피의 무희", { i: 0.6 }), node("천 개의 상처", { dot: [0.6, 4, "bleed"] })]),
    ], [node("그림자의 신", { p: 1.08, n: 4, exec: 0.3 }), node("보이지 않는 종말", { boss: 2, crit: [0.7, 3] })]),
    branch("독술사", { dot: [0.9, 4, "poison"], i: 1.2 }, { cloth: "green", weapon: "dagger" }, [
      node("맹독 사냥꾼", { p: 1.11, dot: [1.4, 5, "poison"] }, [node("코브라", { p: 1.59, slow: [0.35, 2] }), node("녹슨 칼날", { p: 0.66, brk: [0.4, 5] })]),
      node("역병술사", { p: 0.83, k: "cloud", splash: 1.1 }, [node("검은 안개", { p: 1.11, splash: 1.6 }), node("독의 연금술사", { i: 0.65 })]),
    ], [node("역병의 군주", { p: 1.33, k: "cloud", splash: 2.1, dot: [1.8, 6, "poison"] }), node("만독불침", { p: 1.17, dot: [2.4, 6, "poison"], boss: 1.5 })]),
    branch("보물 사냥꾼", { p: 1.19, k: "dagger", i: 0.8, r: 0.5, coin: 0.25 }, { cloth: "gold", weapon: "dagger" }, [
      node("황금손", { p: 0.92, coin: 0.45 }, [node("도적왕", { p: 1.06, coin: 0.7 }), node("행운의 도박사", { crit: [0.15, 6], coin: 0.5 })]),
      node("표창 고수", { k: "dagger", n: 3, r: 0.5 }, [node("비도의 달인", { n: 5 }), node("바람 표창", { p: 1.22, r: 0.8, i: 0.7 })]),
    ], [node("황금의 왕", { p: 1.3, coin: 1.1 }), node("천수관음 표창", { p: 0.94, k: "dagger", n: 9 })]),
  ],
  monk: [
    branch("질풍권", { p: 1.18, i: 0.45 }, { cloth: "teal", weapon: "fist" }, [
      node("백열각", { p: 1.07, i: 0.65 }, [node("무영각", { p: 1.09, i: 0.6, crit: [0.25, 2] }), node("회오리 발차기", { p: 0.9, k: "spin", r: 0.3 })]),
      node("연환권", { n: 2 }, [node("천수권", { p: 0.83, n: 4 }), node("급소 찌르기", { p: 1.58, stun: [0.15, 0.8], crit: [0.3, 2.4] })]),
    ], [node("바람의 권성", { i: 0.4, n: 3 }), node("백 번의 일격", { p: 1.2, crit: [0.5, 2.6], i: 0.7 })]),
    branch("파산권", { p: 1.47, k: "smash", i: 2, knock: 0.45, stun: [0.35, 0.9] }, { cloth: "red", weapon: "fist" }, [
      node("철산고", { p: 1.13, k: "quake", r: 0.2 }, [node("산을 옮기는 자", { knock: 0.8 }), node("땅울림", { stun: [0.5, 1.3], r: 0.3 })]),
      node("일격필살", { p: 1.07, crit: [0.35, 3] }, [node("강철을 부수는 손", { p: 0.85, brk: [0.45, 5] }), node("한 방의 전설", { p: 0.94, exec: 0.2, i: 1.2 })]),
    ], [node("하늘을 무너뜨리는 주먹", { p: 1.11, k: "quake", r: 0.5, knock: 1 }), node("무패의 투신", { p: 1.13, boss: 2.2, crit: [0.5, 3] })]),
    branch("장풍 고수", { p: 1.14, k: "palm", r: 0.9 }, { cloth: "blue", weapon: "fist" }, [
      node("기공사", { p: 0.74, r: 0.6 }, [node("용의 숨결", { p: 1.34, dot: [0.6, 3, "burn"] }), node("태극권사", { slow: [0.35, 2] })]),
      node("내공의 대가", { p: 1.35, aura: 0.12 }, [node("무림 맹주", { p: 1.18, aura: 0.22, haste: 0.1 }), node("진기 폭발", { p: 0.71, k: "dark", splash: 1.4 })]),
    ], [node("천룡장", { p: 2.02, k: "palm", r: 1, knock: 0.4 }), node("깨달은 자", { p: 1.59, aura: 0.25, haste: 0.12 })]),
  ],
  healer: [
    branch("빛의 사제", { p: 1.39, i: 0.8, aura: 0.2, heal: 0.05 }, { cloth: "gold", weapon: "staff" }, [
      node("축복의 사제", { p: 1.07, aura: 0.3 }, [node("찬가의 인도자", { p: 0.85, haste: 0.2 }), node("축복의 대주교", { p: 0.6, aura: 0.42, r: 0.3 })]),
      node("치유의 성직자", { p: 0.88, heal: 0.09, castle: 1 }, [node("생명의 수호자", { p: 1.06, heal: 0.15 }), node("기적의 성자", { castle: 2, aura: 0.3 })]),
    ], [node("여명의 대신관", { p: 0.8, aura: 0.65, haste: 0.25 }), node("생명의 나무", { heal: 0.3, castle: 3 })]),
    branch("심판의 사제", { k: "judge", i: 1.5, splash: 0.9, boss: 1.3 }, { cloth: "purple", weapon: "staff" }, [
      node("이단심문관", { p: 0.89, exec: 0.12, dot: [0.4, 3, "burn"] }, [node("정화의 불꽃", { p: 1.25, dot: [1, 4, "burn"] }), node("최후의 심문", { p: 1.11, exec: 0.24 })]),
      node("천벌의 사도", { p: 1.18, k: "chain", n: 5 }, [node("하늘의 분노", { p: 1.13, n: 8 }), node("벼락의 성자", { p: 1.51, stun: [0.3, 1] })]),
    ], [node("심판의 천사", { p: 0.7, k: "judge", splash: 2, boss: 1.8 }), node("천벌 그 자체", { p: 1.07, k: "chain", n: 12, i: 0.8 })]),
    branch("숲의 드루이드", { p: 1.09, k: "vine", splash: 1, slow: [0.35, 2] }, { cloth: "green", weapon: "staff" }, [
      node("덩굴술사", { p: 0.6, slow: [0.5, 2.5] }, [node("가시나무 군주", { p: 2.2, dot: [0.7, 4, "poison"] }), node("뿌리의 감옥", { p: 2.09, stun: [0.3, 1.4] })]),
      node("숲의 치유사", { p: 0.85, heal: 0.08, aura: 0.18 }, [node("정령의 친구", { p: 0.88, aura: 0.28, haste: 0.12 }), node("세계수의 아이", { p: 1.14, heal: 0.16, castle: 1 })]),
    ], [node("대자연의 분노", { p: 2.2, splash: 2.2, dot: [1.2, 5, "poison"] }), node("세계수의 화신", { p: 0.6, aura: 0.5, heal: 0.2, castle: 2 })]),
  ],
  artisan: [
    branch("총기 장인", { p: 1.17, k: "gun", i: 0.35, r: 0.8 }, { cloth: "blue", weapon: "gun" }, [
      node("쌍권총 장인", { p: 0.84, i: 0.6 }, [node("기관총 기술자", { p: 1.15, i: 0.5 }), node("산탄총 장인", { p: 1.07, k: "blast", splash: 1, i: 2.5 })]),
      node("저격총 장인", { k: "snipe", i: 3, r: 1, crit: [0.3, 2.5] }, [node("대물 저격수", { p: 0.85, boss: 2 }), node("관통탄 장인", { p: 0.76, k: "pierce", brk: [0.3, 4] })]),
    ], [node("강철비를 내리는 자", { k: "gun", n: 6 }), node("전자기포의 아버지", { p: 2.07, k: "beam", r: 1, crit: [0.4, 2.5] })]),
    branch("대장장이", { p: 1.09, k: "quake", i: 1.4, stun: [0.35, 0.9] }, { cloth: "orange", weapon: "hammer" }, [
      node("용광로 장인", { p: 0.81, dot: [0.6, 3, "burn"] }, [node("쇳물의 지배자", { p: 0.87, k: "lava", splash: 1.3 }), node("불꽃 망치", { p: 1.12, i: 0.65 })]),
      node("강철 장인", { p: 1.41, brk: [0.35, 5] }, [node("갑옷 분쇄자", { p: 0.63, brk: [0.6, 6] }), node("전설의 대장장이", { aura: 0.25 })]),
    ], [node("신의 망치", { p: 1.14, k: "quake", r: 0.6, stun: [0.6, 1.4] }), node("화산을 두드리는 자", { p: 1.29, dot: [1.2, 5, "burn"], r: 0.4 })]),
    branch("공성 기술자", { p: 0.9, rig: 0.4, heal: 0.06, r: 0.4 }, { cloth: "brown", weapon: "wrench" }, [
      node("도구의 대가", { rig: 0.65 }, [node("공성 총사령관", { p: 1.26, rig: 1 }), node("톱니바퀴 천재", { p: 1.14, rig: 0.7, haste: 0.15 })]),
      node("수리의 달인", { heal: 0.12 }, [node("불멸의 정비사", { p: 1.17, heal: 0.22 }), node("요새 건축가", { p: 1.19, castle: 1, heal: 0.14, rig: 0.55 })]),
    ], [node("움직이는 요새의 주인", { p: 1.49, rig: 1.6, heal: 0.15 }), node("기계 문명의 창조주", { p: 1.56, rig: 1.1, haste: 0.3 })]),
  ],
  hero: [
    branch("용사의 환생", { p: 1.18, k: "wave", i: 0.85, grow: 0.005 }, { cloth: "blue", weapon: "sword" }, [
      node("성검의 주인", { p: 0.75, boss: 1.5 }, [node("마왕을 벤 자", { boss: 2.2 }), node("빛의 용사", { p: 1.7, aura: 0.2 })]),
      node("검성의 기억", { p: 0.83, i: 0.6, crit: [0.25, 2.2] }, [node("무한의 검성", { p: 1.15, i: 0.6 }), node("시간을 베는 자", { p: 1.17, slow: [0.5, 2] })]),
    ], [node("전설을 끝낸 용사", { p: 0.92, boss: 2.6, r: 0.8 }), node("검의 신", { p: 1.08, i: 0.45, crit: [0.45, 2.6] })]),
    branch("마왕의 환생", { k: "dark", i: 1.4, splash: 1, grow: 0.006 }, { cloth: "crimson", weapon: "orb" }, [
      node("공포의 군주", { p: 1.32, slow: [0.35, 2] }, [node("절망의 마왕", { p: 0.67, slow: [0.55, 2.5], splash: 1.4 }), node("영혼 포식자", { p: 0.9, exec: 0.18, grow: 0.008 })]),
      node("지옥불 마왕", { p: 0.87, dot: [0.6, 4, "burn"] }, [node("업화의 폭군", { p: 1.07, dot: [1.1, 5, "burn"] }), node("지옥문을 연 자", { k: "lava", splash: 1.6 })]),
    ], [node("세상을 삼킨 마왕", { p: 1.16, k: "dark", splash: 2.4, exec: 0.2 }), node("종말의 대마왕", { p: 1.17, dot: [1.6, 5, "burn"], boss: 1.8 })]),
    branch("현자의 환생", { k: "chain", n: 4, grow: 0.005 }, { cloth: "purple", weapon: "orb" }, [
      node("모든 마법을 아는 자", { p: 1.35, n: 6, slow: [0.25, 1.5] }, [node("원소의 지배자", { p: 1.42, dot: [0.5, 3, "burn"], n: 7 }), node("시간의 현자", { p: 1.33, haste: 0.2 })]),
      node("치트 능력자", { p: 0.86, crit: [0.3, 3] }, [node("규칙을 부수는 자", { p: 1.21, crit: [0.5, 3.5] }), node("무한 마력", { p: 1.27, i: 0.5 })]),
    ], [node("만물을 이해한 자", { n: 14, brk: [0.4, 4] }), node("게임 마스터", { crit: [0.6, 4], haste: 0.2 })]),
  ],
};
