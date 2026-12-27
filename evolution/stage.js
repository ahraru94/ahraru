// 스테이지 데이터. 맵 모양, 코인, 난이도는 이 파일에서 바꾼다.
//   S 출현 지점   B 기지   . 길(환생자만 설 수 있는 곳)
//   H 언덕(캐릭터와 도구를 세우는 초록색 칸)   # 배치할 수 없는 곳
// from을 지나 to까지 몇 스테이지나 왔는지
const stepsAfter = (stage, from, to = Infinity) => Math.max(0, Math.min(stage, to) - from);

const STAGE = {
  tiles: [
    "HHHHHHHHHHHHHH",
    "S....HHHHHHHHH",
    "HHHH.HHH....HH",
    "HHHH.HHH.HH.HH",
    "HHHH.HHH.HH.HH",
    "HHHH.HHH.HH..B",
    "HHHH.....HHHHH",
    "HHHHHHHHHHHHHH",
  ],
  // 적이 차례로 지나는 꺾이는 지점 [열, 행]
  route: [[0, 1], [4, 1], [4, 6], [8, 6], [8, 2], [11, 2], [11, 5], [13, 5]],
  // 보스 스테이지가 끝나면 열리는 새 입구. after 스테이지가 끝나면 path를 따라 길이 난다.
  // 적의 절반은 처음 입구로, 나머지는 새 입구들이 나눠서 나온다. 보스는 처음 입구로만 온다.
  // path의 마지막 칸은 원래 길 위의 칸이어야 한다. 거기서 길이 합쳐져 성으로 간다
  gates: [
    { after: 10, name: "왼쪽 아래", path: [[0, 6], [4, 6]] },
    { after: 30, name: "오른쪽 아래", path: [[13, 7], [8, 7], [8, 6]] },
  ],
  lastStage: 50, // 여기까지 깨면 승리. 그 뒤로는 무한 모드
  castleHp: 10, // 성의 체력. 스테이지가 끝나도 회복하지 않고, 보스를 쓰러뜨리면 가득 찬다
  // 적의 등급: 체력(enemies.js의 hp)이 이 수 이상이면 1, 2, 3등급. 보스는 가장 높은 4등급이다
  gradeHp: [0, 1.4, 2.4],
  gradeDamage: [1, 2, 3, 5], // 등급마다 성에 닿았을 때 깎는 체력
  waveDelay: 10, // 스테이지 사이에 기다리는 시간(초). 버튼을 누르면 바로 시작한다
  gateDelay: 20, // 새 입구가 막 열렸을 때는 이만큼 기다린다(초)
  startCoins: 70,
  enemyHp: 80,
  enemySpeed: 1.7, // 초당 칸 수
  enemyReward: 20, // 적을 쓰러뜨리면 얻는 코인
  bossCores: 10, // 보스를 쓰러뜨리면 얻는 핵
  retryCores: 3, // 다시 도전할 때 받는 핵. 같은 곳에서 계속 막히지 않게 한다
  eliteCount: 4, // 2스테이지부터 마지막에 나오는 정예의 수. 10스테이지마다 1명씩 늘어난다. 핵은 정예와 보스만 준다
  enemyCount: (stage) => [7, 10, 15][stage - 1] ?? Math.min(48, Math.round(15 + (stage - 3) * 0.7)),
  spawnInterval: (stage) => Math.max(0.6, 1 - stage * 0.01), // 초
  // 스테이지가 오를수록 적의 체력에 곱하는 수. 정예가 처음 나오는 2~4스테이지는 살살 시작하고,
  // 그 뒤로 12, 25스테이지까지와 26스테이지부터는 한 스테이지에 이만큼씩 더 단단해진다
  hpScale: (stage) => [1, 0.6, 1, 1.4][stage - 1] ?? 1.21 ** stepsAfter(stage, 2, 12) * 1.145 ** stepsAfter(stage, 12, 25) * 1.1 ** stepsAfter(stage, 25),
  toolDamage: (stage) => 85 * 1.1 ** (stage - 1), // 보스가 도구를 한 번 때리는 피해
  spawnGap: 3, // 적이 나오는 칸과 거기서 이어지는 이만큼의 칸에는 환생자를 세울 수 없다
  enemyDamage: (stage) => 15 * 1.14 ** (stage - 1), // 적이 환생자를 한 번 때리는 피해. 등급이 높으면 gradeDamage배
  enemyStrike: 1.1, // 적이 환생자를 때리는 간격(초)
  fury: 0.1, // 환생자에게 막힌 적은 한 번 때릴 때마다 이만큼씩 더 세게 때린다. 영원히 막아 둘 수는 없다
  // 스테이지가 오를수록 코인에 곱하는 수. 1스테이지는 그대로 1이라 첫 기사가 2명을 잡으면 다음 캐릭터를 살 수 있다
  rewardScale: (stage) => (stage === 1 ? 1 : 0.9 * 1.11 ** (stage - 1)),
};
