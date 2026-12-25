// 캐릭터 목록. 여기에 추가하면 아래쪽 선택창에도 나타난다.
// cost 배치 코인, damage 공격력, range 자기 칸에서 닿는 칸 수(대각선 포함),
// attackInterval 공격 간격(초)
// attack 공격 모습: "arrow"면 화살, 없으면 베기
// draw는 발끝을 (0, 0)으로 두고 1칸 = 1 단위로 그린다.
const CHARACTERS = [
  { id: "knight", name: "기사", cost: 5, damage: 4, range: 1, attackInterval: 1, draw: drawKnight },
  { id: "archer", name: "궁수", cost: 6, damage: 2, range: 2, attackInterval: 0.5, attack: "arrow", draw: drawArcher },
];

function drawArcher(c) {
  c.fillStyle = "rgba(20, 30, 15, 0.35)";
  c.beginPath();
  c.ellipse(0, 0, 0.25, 0.08, 0, 0, Math.PI * 2);
  c.fill();

  // 화살통
  c.fillStyle = "#6b4427";
  c.fillRect(-0.22, -0.46, 0.09, 0.28);
  c.fillStyle = "#f2f5f6";
  c.fillRect(-0.21, -0.54, 0.025, 0.09);
  c.fillRect(-0.17, -0.52, 0.025, 0.07);

  // 다리와 옷
  c.fillStyle = "#4a3426";
  c.fillRect(-0.11, -0.14, 0.08, 0.14);
  c.fillRect(0.03, -0.14, 0.08, 0.14);
  c.fillStyle = "#e6d3a8";
  c.beginPath();
  c.moveTo(-0.11, -0.44);
  c.lineTo(0.11, -0.44);
  c.lineTo(0.16, -0.1);
  c.lineTo(-0.16, -0.1);
  c.fill();
  c.fillStyle = "#8a5630";
  c.fillRect(-0.14, -0.25, 0.28, 0.05);

  // 두건과 얼굴
  c.fillStyle = "#c8692f";
  c.beginPath();
  c.moveTo(-0.17, -0.42);
  c.quadraticCurveTo(-0.2, -0.74, 0.02, -0.76);
  c.quadraticCurveTo(0.18, -0.7, 0.15, -0.42);
  c.fill();
  c.fillStyle = "#f0c9a0";
  c.beginPath();
  c.ellipse(0.04, -0.55, 0.09, 0.1, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#23292d";
  c.fillRect(0.02, -0.57, 0.025, 0.045);
  c.fillRect(0.085, -0.57, 0.025, 0.045);

  // 활과 팔
  c.strokeStyle = "#e6d3a8";
  c.lineWidth = 0.06;
  c.beginPath();
  c.moveTo(0.06, -0.36);
  c.lineTo(0.3, -0.34);
  c.stroke();
  c.strokeStyle = "#6b4427";
  c.lineWidth = 0.045;
  c.beginPath();
  c.arc(0.14, -0.34, 0.24, -1.2, 1.2);
  c.stroke();
  c.strokeStyle = "#f2f5f6";
  c.lineWidth = 0.015;
  c.beginPath();
  c.moveTo(0.227, -0.564);
  c.lineTo(0.227, -0.116);
  c.stroke();
}

function drawKnight(c) {
  c.fillStyle = "rgba(20, 30, 15, 0.35)";
  c.beginPath();
  c.ellipse(0, 0, 0.27, 0.08, 0, 0, Math.PI * 2);
  c.fill();

  // 망토
  c.fillStyle = "#b23a3a";
  c.beginPath();
  c.moveTo(-0.13, -0.42);
  c.lineTo(-0.27, -0.06);
  c.lineTo(0.12, -0.06);
  c.lineTo(0.13, -0.42);
  c.fill();

  // 다리와 갑옷
  c.fillStyle = "#59636b";
  c.fillRect(-0.12, -0.14, 0.09, 0.14);
  c.fillRect(0.03, -0.14, 0.09, 0.14);
  c.fillStyle = "#c9d1d6";
  c.fillRect(-0.15, -0.44, 0.3, 0.32);
  c.fillStyle = "#e0ae45";
  c.fillRect(-0.15, -0.2, 0.3, 0.05);

  // 투구
  c.fillStyle = "#dfe5e8";
  c.beginPath();
  c.arc(0, -0.56, 0.15, Math.PI, 0);
  c.lineTo(0.15, -0.44);
  c.lineTo(-0.15, -0.44);
  c.fill();
  c.fillStyle = "#23292d";
  c.fillRect(-0.09, -0.57, 0.2, 0.045);
  c.fillStyle = "#b23a3a";
  c.beginPath();
  c.ellipse(-0.03, -0.75, 0.1, 0.055, -0.3, 0, Math.PI * 2);
  c.fill();

  // 검
  c.fillStyle = "#f2f5f6";
  c.fillRect(0.235, -0.78, 0.05, 0.46);
  c.fillStyle = "#e0ae45";
  c.fillRect(0.18, -0.34, 0.16, 0.04);
  c.fillRect(0.24, -0.31, 0.04, 0.09);

  // 방패
  c.fillStyle = "#2f6f86";
  c.beginPath();
  c.moveTo(-0.32, -0.4);
  c.lineTo(-0.08, -0.4);
  c.lineTo(-0.08, -0.24);
  c.quadraticCurveTo(-0.1, -0.13, -0.2, -0.08);
  c.quadraticCurveTo(-0.3, -0.13, -0.32, -0.24);
  c.fill();
  c.fillStyle = "#e0ae45";
  c.fillRect(-0.215, -0.36, 0.03, 0.2);
  c.fillRect(-0.27, -0.3, 0.14, 0.03);
}
