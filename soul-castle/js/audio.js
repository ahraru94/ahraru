// 소리: 파일 없이 브라우저가 바로 만들어 낸다
"use strict";

const audio = { ac: null, out: null, sfx: null, bgm: null, song: null, next: 0, step: 0, last: {} };

function startAudio() {
  if (audio.ac || !(window.AudioContext || window.webkitAudioContext)) { if (audio.ac && audio.ac.state === "suspended") audio.ac.resume(); return; }
  buildAudio(new (window.AudioContext || window.webkitAudioContext)());
}

function buildAudio(ac) {
  const out = ac.createDynamicsCompressor();
  out.threshold.value = -14;
  out.ratio.value = 5;
  const loud = ac.createGain(); // 큰 소리는 위에서 눌러 주니 전체를 키워도 찢어지지 않는다
  loud.gain.value = 1.8;
  out.connect(loud);
  loud.connect(ac.destination);
  const sfx = ac.createGain(), bgm = ac.createGain();
  sfx.connect(out);
  bgm.connect(out);
  // 성 안처럼 살짝 울리게
  const echo = ac.createDelay(1), back = ac.createGain(), wet = ac.createGain();
  echo.delayTime.value = .19;
  back.gain.value = .28;
  wet.gain.value = .16;
  sfx.connect(echo); bgm.connect(echo);
  echo.connect(back); back.connect(echo); echo.connect(wet); wet.connect(out);
  const len = ac.sampleRate, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  Object.assign(audio, { ac, out, sfx, bgm, noise: buf });
  setVolume();
}

function setVolume() {
  if (!audio.ac) return;
  audio.sfx.gain.value = saved.set.sound * .8;
  audio.bgm.gain.value = saved.set.music * .5;
}

function note(o) {
  // 음 하나: w 모양, f 높이, to 끝 높이, t 길이, v 크기, d 늦게 시작, lp 부드럽게
  const ac = audio.ac, t0 = (o.at || ac.currentTime) + (o.d || 0), g = ac.createGain(), osc = ac.createOscillator();
  osc.type = o.w || "triangle";
  osc.frequency.setValueAtTime(o.f, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + o.t);
  g.gain.setValueAtTime(.0001, t0);
  g.gain.linearRampToValueAtTime(o.v, t0 + (o.a || .004));
  g.gain.exponentialRampToValueAtTime(.0001, t0 + o.t);
  let end = osc;
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; osc.connect(f); end = f; }
  end.connect(g);
  g.connect(o.out || audio.sfx);
  osc.start(t0);
  osc.stop(t0 + o.t + .03);
}

function hiss(o) {
  // 바람이나 부딪히는 소리: f 거르는 높이, to 끝 높이, q 날카로움
  const ac = audio.ac, t0 = (o.at || ac.currentTime) + (o.d || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = audio.noise;
  s.loop = true;
  f.type = o.type || "bandpass";
  f.frequency.setValueAtTime(o.f, t0);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + o.t);
  f.Q.value = o.q || .8;
  g.gain.setValueAtTime(.0001, t0);
  g.gain.linearRampToValueAtTime(o.v, t0 + (o.a || .004));
  g.gain.exponentialRampToValueAtTime(.0001, t0 + o.t);
  s.connect(f); f.connect(g); g.connect(o.out || audio.sfx);
  s.start(t0, Math.random() * .5);
  s.stop(t0 + o.t + .03);
}

const SFX = {
  jump: () => note({ f: 260, to: 520, t: .13, v: .14 }),
  jump2: () => { note({ f: 380, to: 760, t: .14, v: .13 }); hiss({ f: 1800, to: 3200, t: .12, v: .05 }); },
  land: () => hiss({ f: 420, to: 160, t: .1, v: .45, type: "lowpass" }),
  dash: () => hiss({ f: 900, to: 3600, t: .17, v: .22, q: .6 }),
  swing: () => hiss({ f: 2600, to: 700, t: .13, v: .2, q: .9 }),
  swing2: () => { hiss({ f: 1700, to: 380, t: .2, v: .3, q: .8 }); note({ f: 150, to: 70, t: .16, v: .16 }); },
  bow: () => { note({ f: 320, to: 120, t: .1, v: .15 }); hiss({ f: 3400, to: 1500, t: .1, v: .12 }); },
  magic: () => { note({ f: 620, to: 1240, t: .16, v: .1, w: "sine" }); note({ f: 930, to: 1500, t: .13, v: .05, d: .03 }); },
  hit: () => { hiss({ f: 1200, to: 260, t: .1, v: .3, q: .6 }); note({ f: 190, to: 80, t: .1, v: .2 }); },
  crit: () => { hiss({ f: 2200, to: 300, t: .15, v: .34, q: .5 }); note({ f: 320, to: 70, t: .17, v: .26, w: "square", lp: 1200 }); note({ f: 1400, to: 900, t: .1, v: .07 }); },
  kill: () => { hiss({ f: 800, to: 120, t: .26, v: .26, q: .5 }); note({ f: 260, to: 60, t: .24, v: .18 }); note({ f: 880, to: 1320, t: .16, v: .05, d: .05, w: "sine" }); },
  hurt: () => { note({ f: 240, to: 90, t: .22, v: .26, w: "sawtooth", lp: 900 }); hiss({ f: 700, to: 200, t: .16, v: .25 }); },
  block: () => { note({ f: 1500, to: 1100, t: .22, v: .12 }); note({ f: 2230, t: .16, v: .07 }); hiss({ f: 4000, t: .05, v: .16 }); },
  coin: () => { note({ f: 1180, t: .06, v: .06, w: "sine" }); note({ f: 1760, t: .1, v: .06, d: .05, w: "sine" }); },
  heal: () => [523, 659, 784].forEach((f, i) => note({ f, t: .26, v: .09, d: i * .06, w: "sine" })),
  potion: () => { note({ f: 300, to: 620, t: .1, v: .12, w: "sine" }); note({ f: 380, to: 740, t: .1, v: .1, d: .09, w: "sine" }); [659, 880].forEach((f, i) => note({ f, t: .3, v: .07, d: .2 + i * .07, w: "sine" })); },
  chest: () => { hiss({ f: 500, to: 1400, t: .16, v: .14 }); [392, 523, 659, 784, 1047].forEach((f, i) => note({ f, t: .34, v: .1, d: .08 + i * .07 })); },
  pick: () => [659, 988, 1319].forEach((f, i) => note({ f, t: .24, v: .09, d: i * .05 })),
  click: () => note({ f: 700, to: 900, t: .05, v: .08, w: "sine" }),
  open: () => { note({ f: 440, to: 660, t: .09, v: .08, w: "sine" }); },
  no: () => { note({ f: 220, t: .1, v: .12, w: "square", lp: 700 }); note({ f: 175, t: .15, v: .12, d: .1, w: "square", lp: 700 }); },
  fire: () => hiss({ f: 500, to: 1500, t: .34, v: .26, q: .5 }),
  ice: () => { note({ f: 1900, to: 1200, t: .14, v: .07, w: "sine" }); note({ f: 2600, to: 2100, t: .1, v: .05, d: .04, w: "sine" }); },
  zap: () => { hiss({ f: 5200, to: 1400, t: .16, v: .24, q: .4 }); note({ f: 900, to: 110, t: .13, v: .1, w: "sawtooth", lp: 2600 }); },
  boom: () => { hiss({ f: 420, to: 60, t: .42, v: .6, type: "lowpass" }); note({ f: 130, to: 34, t: .4, v: .4, w: "sine" }); },
  slam: () => { hiss({ f: 260, to: 50, t: .3, v: .55, type: "lowpass" }); note({ f: 100, to: 36, t: .28, v: .42, w: "sine" }); },
  chain: () => [1900, 1500, 2100].forEach((f, i) => note({ f, to: f * .8, t: .07, v: .06, d: i * .035, w: "square", lp: 3600 })),
  warn: () => { note({ f: 740, t: .09, v: .08, w: "square", lp: 1800 }); note({ f: 740, t: .09, v: .08, d: .12, w: "square", lp: 1800 }); },
  roar: () => { note({ f: 120, to: 52, t: .9, v: .34, w: "sawtooth", lp: 520, a: .06 }); hiss({ f: 340, to: 130, t: .9, v: .4, q: .7, a: .06 }); },
  door: () => { hiss({ f: 160, to: 70, t: .5, v: .5, type: "lowpass" }); note({ f: 74, to: 46, t: .5, v: .3 }); },
  rest: () => [392, 494, 587, 784, 988].forEach((f, i) => note({ f, t: .7, v: .07, d: i * .11, w: "sine" })),
  combo: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => note({ f, t: .5, v: .1, d: i * .06 })); hiss({ f: 3000, to: 7000, t: .5, v: .06, d: .1 }); },
  evolve: () => { note({ f: 65, to: 131, t: 1.5, v: .28, w: "sawtooth", lp: 700, a: .5 }); hiss({ f: 400, to: 6000, t: 1.4, v: .18, a: .9 }); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => note({ f, t: 1.1, v: .11, d: 1.4 + i * .05 })); },
  die: () => [392, 330, 262, 196].forEach((f, i) => note({ f, t: .5, v: .12, d: i * .17 })),
  spring: () => note({ f: 180, to: 720, t: .2, v: .18 }),
  crack: () => { hiss({ f: 900, to: 200, t: .3, v: .5, type: "lowpass" }); hiss({ f: 2600, to: 900, t: .12, v: .2, d: .04 }); },
  soul: () => { note({ f: 880, to: 1760, t: .5, v: .06, w: "sine" }); note({ f: 1320, to: 2640, t: .5, v: .03, w: "sine", d: .06 }); },
  step: () => hiss({ f: 620, to: 300, t: .05, v: .16, type: "lowpass" }),
};

function sfx(name) {
  const ac = audio.ac;
  if (!ac || ac.state !== "running" || !saved.set.sound || !SFX[name]) return;
  // 같은 소리가 한꺼번에 겹치면 시끄러우니 조금씩 띄운다
  if (ac.currentTime - (audio.last[name] || -1) < .045) return;
  audio.last[name] = ac.currentTime;
  SFX[name]();
}

// ---- 배경 음악 ---- 화음 넷을 돌며 뜯는 소리와 낮은 소리, 가락을 얹는다
const SONGS = {
  lobby: { bpm: 72, chords: [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 64, 67], [55, 59, 62, 69]], lead: [76, 0, 0, 74, 72, 0, 71, 0, 0, 0, 69, 0, 0, 0, 0, 0, 72, 0, 0, 71, 67, 0, 0, 0, 74, 0, 72, 0, 71, 0, 0, 0], drum: 0 },
  hall: { bpm: 84, chords: [[50, 57, 62, 65], [46, 53, 62, 65], [48, 55, 60, 64], [45, 52, 61, 64]], lead: [69, 0, 74, 0, 77, 0, 76, 0, 74, 0, 0, 0, 70, 0, 0, 0, 72, 0, 76, 0, 79, 0, 77, 0, 76, 0, 73, 0, 69, 0, 0, 0], drum: 0 },
  prison: { bpm: 92, chords: [[45, 52, 57, 60], [45, 53, 57, 62], [44, 52, 56, 59], [45, 52, 57, 60]], lead: [64, 0, 0, 0, 0, 0, 65, 64, 0, 0, 60, 0, 0, 0, 0, 0, 63, 0, 0, 0, 0, 0, 64, 0, 59, 0, 0, 0, 57, 0, 0, 0], drum: 1 },
  garden: { bpm: 104, chords: [[52, 59, 64, 67], [48, 55, 64, 67], [50, 57, 62, 66], [47, 54, 62, 66]], lead: [71, 0, 74, 76, 0, 0, 79, 0, 76, 0, 74, 0, 71, 0, 0, 0, 69, 0, 71, 74, 0, 0, 78, 0, 74, 0, 71, 0, 66, 0, 0, 0], drum: 1 },
  library: { bpm: 88, chords: [[54, 57, 61, 66], [50, 57, 62, 66], [47, 54, 59, 62], [49, 56, 59, 65]], lead: [73, 0, 0, 78, 0, 77, 0, 73, 0, 0, 69, 0, 0, 0, 0, 0, 71, 0, 0, 74, 0, 73, 0, 68, 0, 0, 65, 0, 0, 0, 0, 0], drum: 0 },
  tower: { bpm: 112, chords: [[48, 55, 60, 63], [44, 51, 60, 63], [46, 53, 58, 62], [43, 50, 59, 62]], lead: [72, 0, 0, 75, 0, 74, 72, 0, 79, 0, 0, 0, 75, 0, 0, 0, 74, 0, 0, 77, 0, 75, 74, 0, 71, 0, 0, 0, 67, 0, 0, 0], drum: 2 },
  boss: { bpm: 138, chords: [[45, 52, 57, 60], [43, 50, 55, 59], [41, 48, 53, 57], [40, 47, 56, 59]], lead: [69, 0, 72, 0, 76, 0, 75, 76, 0, 0, 72, 0, 69, 0, 0, 0, 67, 0, 71, 0, 74, 0, 72, 71, 0, 0, 68, 0, 64, 0, 0, 0], drum: 3 },
  king: { bpm: 148, chords: [[38, 50, 57, 62], [34, 46, 53, 62], [36, 48, 55, 64], [33, 45, 52, 61]], lead: [74, 0, 77, 81, 0, 0, 79, 77, 0, 76, 0, 74, 0, 0, 73, 0, 74, 0, 72, 70, 0, 0, 69, 0, 76, 0, 77, 76, 73, 0, 69, 0], drum: 3 },
  end: { bpm: 80, chords: [[48, 55, 64, 67], [53, 57, 65, 69], [45, 52, 60, 64], [43, 50, 59, 62]], lead: [79, 0, 0, 76, 0, 0, 77, 79, 81, 0, 0, 0, 77, 0, 0, 0, 76, 0, 0, 72, 0, 0, 74, 76, 74, 0, 0, 0, 71, 0, 0, 0], drum: 0 },
};
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function playSong(name) {
  if (audio.song === name) return;
  audio.song = name;
  audio.step = 0;
  audio.next = 0;
}

function songStep(s, i, at) {
  const out = audio.bgm, beat = 60 / s.bpm / 4, bar = s.chords[(i >> 4) % 4], k = i % 16;
  if (k % 8 === 0) note({ at, out, f: hz(bar[0] - 12), t: beat * 9, v: .3, w: "sine", a: .02 });
  if (s.drum > 1 && k % 4 === 2) note({ at, out, f: hz(bar[0]), t: beat * 2.4, v: .14, w: "triangle" });
  const order = [0, 2, 1, 3, 2, 1, 3, 2];
  if (k % 2 === 0) note({ at, out, f: hz(bar[order[(k / 2) % 8]] + 12), t: beat * 4, v: .085, w: "triangle" });
  if (k === 0) for (const m of bar.slice(1)) note({ at, out, f: hz(m), t: beat * 17, v: .038, w: "sawtooth", lp: 640, a: .3 });
  // 가락은 두 바퀴에 한 번 쉰다
  const m = s.lead[i % 32];
  if (m && (i >> 5) % 4 !== 3) { note({ at, out, f: hz(m), t: beat * 5, v: .1, w: "sine", a: .012 }); note({ at, out, f: hz(m + 12), t: beat * 2.6, v: .022, w: "triangle" }); }
  if (s.drum) {
    if (k === 0 || (s.drum > 1 && k === 8) || (s.drum > 2 && (k === 6 || k === 11))) note({ at, out, f: 120, to: 42, t: .16, v: .34, w: "sine" });
    if (s.drum > 1 && (k === 4 || k === 12)) hiss({ at, out, f: 1500, to: 800, t: .12, v: .13, q: .7 });
    if (k % 4 === 2 || (s.drum > 2 && k % 2 === 0)) hiss({ at, out, f: 7000, t: .035, v: .045, type: "highpass" });
  }
}

function tickSong() {
  const ac = audio.ac, s = SONGS[audio.song];
  if (!ac || ac.state !== "running" || !s || !saved.set.music) { audio.next = 0; return; }
  const beat = 60 / s.bpm / 4;
  if (audio.next < ac.currentTime) audio.next = ac.currentTime + .06;
  while (audio.next < ac.currentTime + .25) { songStep(s, audio.step++, audio.next); audio.next += beat; }
}
