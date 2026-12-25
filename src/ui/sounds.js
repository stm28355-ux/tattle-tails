// 音：えんぴつ・紙・木・オルゴール。流れる音は、静かなオルゴールの子守歌（1節ごとに長く休む）。
import { bgmOut, setSounds, tone } from './audio.js';

let noise = null;
function hiss(at, dur, { f = 3000, q = 0.8, vol = 0.2, type = 'bandpass', to = f } = {}) {
  const b = bgmOut(); if (!b) return; const { ctx } = b; const out = b.fx ?? b.out;
  if (!noise || noise.sampleRate !== ctx.sampleRate) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + at; const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
// オルゴールの1音：澄んだ音に、短い高い音を重ねる
const box = (f, at, vol = 0.3, dur = 1) => { tone(f, at, dur, { type: 'sine', vol }); tone(f * 3.01, at, dur * 0.25, { type: 'sine', vol: vol * 0.25 }); tone(f * 6.2, at, 0.05, { type: 'sine', vol: vol * 0.12 }); };
const wood = (f, at, vol = 0.3) => { tone(f, at, 0.07, { type: 'sine', vol, slide: 0.7 }); tone(f * 2.7, at, 0.03, { type: 'triangle', vol: vol * 0.4 }); };
const SCALE = [0, 2, 4, 7, 9]; const step = (n) => 523.25 * 2 ** ((SCALE[n % 5] + 12 * Math.floor(n / 5)) / 12);

setSounds({
  ok: () => wood(620, 0, 0.22),
  ring: () => { hiss(0, 0.09, { f: 3600, vol: 0.32, to: 2600 }); hiss(0.08, 0.12, { f: 2800, vol: 0.36, to: 4200 }); },
  erase: () => hiss(0, 0.13, { f: 1500, vol: 0.3, to: 900 }),
  no: () => wood(240, 0, 0.2),
  reach: () => { wood(330, 0, 0.35); hiss(0.02, 0.2, { f: 700, vol: 0.2, to: 2200 }); },
  got: (n) => { tone(300 + n * 26, 0, 0.12, { type: 'sine', vol: 0.4, slide: 2.4 }); box(step(Math.min(n, 13)), 0.05, 0.42, 0.9); },
  deep: (n) => { tone(300 + n * 26, 0, 0.12, { type: 'sine', vol: 0.4, slide: 2.4 }); box(step(Math.min(n, 13)), 0.05, 0.42, 1.1); box(step(Math.min(n, 13) + 3), 0.13, 0.28, 1); box(step(Math.min(n, 13) + 5), 0.2, 0.2, 1); },
  miss: () => { wood(180, 0, 0.5); tone(150, 0.05, 0.3, { type: 'sine', vol: 0.5, slide: 0.55 }); hiss(0.28, 0.5, { f: 900, vol: 0.26, to: 260, q: 0.5 }); },
  turn: () => { hiss(0, 0.24, { f: 1200, vol: 0.34, to: 5200, q: 0.6 }); hiss(0.26, 0.3, { f: 4200, vol: 0.26, to: 900, q: 0.6 }); },
  open: () => { wood(280, 0, 0.35); hiss(0.05, 0.3, { f: 1200, vol: 0.28, to: 4000, q: 0.6 }); [0, 2, 4].forEach((n, i) => box(step(n), 0.25 + i * 0.1, 0.26, 1.1)); },
  one: () => { wood(200, 0, 0.55); [0, 2, 3, 5, 7, 8, 10].forEach((n, i) => box(step(n), 0.1 + i * 0.07, 0.36, 1.5)); [0, 2, 3].forEach((n) => box(step(n + 5), 0.68, 0.24, 2)); },
  all: () => [4, 3, 5].forEach((n, i) => box(step(n), i * 0.14, 0.32, 1.2)),
  lost: () => [3, 2, 1, 0].forEach((n, i) => box(step(n) / 2, i * 0.2, 0.3, 1)),
  end: () => [[2, 0], [3, 0.22], [5, 0.44], [4, 0.8], [2, 1.02], [3, 1.24], [0, 1.6]].forEach(([n, t]) => { box(step(n), t, 0.34, 1.6); if (t === 1.6) { box(step(0) / 2, t, 0.3, 2.2); box(step(2), t, 0.22, 2); } }),
  rustle: () => { hiss(0, 0.08, { f: 2200, vol: 0.3, to: 1400 }); hiss(0.12, 0.1, { f: 2600, vol: 0.3, to: 1600 }); },
  hint: () => [7, 5].forEach((n, i) => box(step(n), i * 0.12, 0.26, 0.9)),
  pet: (n) => { tone(420 + n * 30, 0, 0.14, { type: 'triangle', vol: 0.3, slide: 1.7 }); },
  tick: (n) => tone(900 + n * 40, 0, 0.03, { type: 'sine', vol: 0.12 }),
});

// 子守歌：3拍子。数は音の高さ（ソを 0 とした半音）、null は休み。1節 8小節
const SONGS = [
  [0, null, 4, 7, null, null, 5, null, 2, 4, null, null, 0, null, 4, 9, null, 7, 2, null, 5, 0, null, null],
  [7, null, 9, 12, null, null, 11, null, 7, 9, null, null, 5, null, 7, 4, null, 2, 0, null, 2, 0, null, null],
  [4, 5, 7, 9, null, null, 7, 5, 4, 2, null, null, 0, 2, 4, 7, null, 5, 4, null, 2, 0, null, null],
];
const BASS = [0, 5, 7, 0, 0, 5, 7, 0];
const KEY = { shelf: 0, kitchen: 0, garden: 2, nursery: -2, harbor: 5, library: -3, festival: -5 };
let next = 0; let place = 'shelf'; let turnNo = 0;
export const setPlace = (p) => { place = p; };
export function lullaby() {
  const b = bgmOut(); if (!b || b.ctx.state !== 'running') return;
  const t = b.ctx.currentTime; if (t < next) return;
  const beat = place === 'festival' ? 0.52 : 0.46; const key = 392 * 2 ** ((KEY[place] ?? 0) / 12); const song = SONGS[turnNo++ % SONGS.length];
  const ring = (semi, at, vol, dur) => { const f = key * 2 ** (semi / 12); for (const [m, v, d] of [[1, 1, 1], [3.01, 0.18, 0.2]]) { const o = b.ctx.createOscillator(); const g = b.ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol * v, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + dur * d); o.connect(g); g.connect(b.out); o.start(at); o.stop(at + dur * d + 0.05); } };
  const s = t + 0.3;
  song.forEach((n, i) => { if (n !== null) ring(n, s + i * beat, 0.34, 1.9); });
  BASS.forEach((n, i) => { ring(n - 12, s + i * 3 * beat, 0.2, 2.2); ring(n - 12 + 7, s + (i * 3 + 1) * beat, 0.08, 1.2); ring(n - 12 + 16, s + (i * 3 + 2) * beat, 0.08, 1.2); });
  next = t + 24 * beat + 7; // 1節ひいたら、7秒休む
}
