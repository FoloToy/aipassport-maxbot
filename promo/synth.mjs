// 代码合成器：鼓、贝斯、和声、音效、混响与输出，供各支片子的配乐共用
import { writeFileSync } from 'node:fs';
export function createSynth({ bpm, beats }) {
const SR = 48000, BEAT = 60 / bpm, N = Math.ceil(beats * BEAT * SR), PI2 = Math.PI * 2;
const bus = () => [new Float32Array(N), new Float32Array(N)];
const dry = bus(), pump = bus(), send = bus();
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
const hz = m => 440 * 2 ** ((m - 69) / 12);
// 通用发声：fn(秒, 序号) 返回采样
function put(B, dur, fn, { g = 1, pan = 0, to = dry, rev = 0, dly = 0 } = {}) {
  const s = Math.round(B * BEAT * SR), n = Math.round(dur * SR), l = Math.cos((pan + 1) * Math.PI / 4) * 1.414, r = Math.sin((pan + 1) * Math.PI / 4) * 1.414;
  for (let i = 0; i < n && s + i < N; i++) {
    if (s + i < 0) continue; const v = fn(i / SR, i) * g * Math.min(1, (n - i) / 200), k = s + i;
    to[0][k] += v * l; to[1][k] += v * r; if (rev) { send[0][k] += v * rev * l; send[1][k] += v * rev * r; }
    if (dly) for (let e = 1; e <= 3; e++) { const q = k + Math.round(e * .75 * BEAT * SR), w = v * dly ** e; if (q < N) { to[0][q] += w * (e % 2 ? .3 : 1.2); to[1][q] += w * (e % 2 ? 1.2 : .3); } }
  }
}
const blep = (p, d) => p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0;
const saw = f => { let p = Math.abs(rnd()); return (k = 1) => { const d = f * k / SR; p += d; if (p >= 1) p -= 1; return 2 * p - 1 - blep(p, d); }; };
const sqr = (f, w = .5) => { let p = 0; return (k = 1) => { const d = f * k / SR; p += d; if (p >= 1) p -= 1; const q = (p + 1 - w) % 1; return (p < w ? 1 : -1) + blep(p, d) - blep(q, d); }; };
// 状态变量滤波器
const svf = () => { let a = 0, b = 0; return (x, fc, q = .7, type = 'l') => { const g = Math.tan(Math.PI * Math.min(fc, 20000) / SR), k = 1 / q, a1 = 1 / (1 + g * (g + k)), v3 = x - b, v1 = a1 * a + g * a1 * v3, v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return type === 'l' ? v2 : type === 'b' ? v1 : x - k * v1 - v2; }; };

const kick = (B, g = .95) => { let ph = 0; put(B, .38, t => { ph += (46 + 190 * Math.exp(-t * 34)) / SR; return Math.tanh(1.7 * Math.sin(ph * PI2) * Math.exp(-t * 7.5)) + (t < .004 ? rnd() * .35 : 0); }, { g }); };
const clap = (B, g = .42) => { const f = svf(); put(B, .3, t => { const e = t < .03 ? Math.exp(-(t % .01) * 320) : Math.exp(-(t - .03) * 20); return f(rnd(), 1700, 1.1, 'b') * e * 1.7; }, { g, rev: .35 }); };
const hat = (B, open, g) => { const f = svf(); put(B, open ? .2 : .05, t => f(rnd(), 8200, .8, 'h') * Math.exp(-t * (open ? 17 : 75)), { g, pan: .25 }); };
const boom = (B, g = .9) => { let ph = 0; const f = svf(); put(B, 3, t => { ph += (32 + 60 * Math.exp(-t * 7)) / SR; return Math.sin(ph * PI2) * Math.exp(-t * 1.7) + f(rnd(), 3200 * Math.exp(-t * 2.4) + 120) * Math.exp(-t * 2.6) * .6; }, { g, rev: .4 }); };
const riser = (a, b, g = .25) => { const d = (b - a) * BEAT, f = svf(), o = saw(110); put(a, d, t => { const k = t / d; return (f(rnd(), 300 + 8500 * k * k, 2.2, 'b') * 1.3 + o(1 + 3 * k * k) * .18) * k * k; }, { g, rev: .3 }); };
const whoosh = (B, g = .22, d = .5) => { const f = svf(); put(B - d * .45 / BEAT, d, t => { const k = t / d; return f(rnd(), 400 + 5200 * Math.sin(Math.PI * k), 1.3, 'b') * Math.sin(Math.PI * k) ** 2; }, { g, pan: Math.sin(B), rev: .2 }); };
const chirp = (B, m, up = 1, g = .16) => { let ph = 0; put(B, .16, t => { ph += hz(m) * 2 ** (up * t * 5) / SR; return (Math.sin(ph * PI2) + .3 * Math.sin(ph * 2 * PI2)) * Math.exp(-t * 17) * Math.min(1, t * 600); }, { g, rev: .3, dly: .3 }); };
const bell = (B, m, g = .12, d = 1.6) => put(B, d, t => (Math.sin(PI2 * hz(m) * t + 1.6 * Math.exp(-t * 6) * Math.sin(PI2 * hz(m) * 3.01 * t)) * Math.exp(-t * 3.2)), { g, rev: .5, dly: .35 });
const lead = (B, m, len, g = .1) => { const o = sqr(hz(m), .25), f = svf(); put(B, len * BEAT, t => f(o(1 + .004 * Math.sin(t * 36)), 900 + 5200 * Math.exp(-t * 9), 1.2) * Math.min(1, t * 400) * Math.exp(-t * 3.5), { g, to: pump, rev: .18, dly: .32, pan: -.15 }); };
const stab = (B, notes, len, g, bright = 5200) => notes.forEach(m => [-.13, -.05, .06, .14].forEach((c, i) => { const o = saw(hz(m + c)), f = svf(); put(B, len * BEAT, t => f(o(), bright * Math.exp(-t * 2.6) + 500, .9) * Math.min(1, t * 300), { g: g / notes.length, pan: i % 2 ? .75 : -.75, to: pump, rev: .22 }); }));
const pad = (B, notes, len, g) => notes.forEach((m, j) => [-.08, .09].forEach((c, i) => { const o = saw(hz(m + c)), f = svf(), d = len * BEAT; put(B, d, t => f(o(), 380 + 900 * (t / d), .8) * Math.min(1, t * 2, (d - t) * 3), { g: g / notes.length, pan: i ? .7 : -.7, rev: .6 }); }));
const bass = (B, m, len, g = .3) => { const o = saw(hz(m)), f = svf(); let p = 0; put(B, len * BEAT, t => { p += hz(m) / SR; return Math.tanh(1.5 * f(o(), 240 + 1500 * Math.exp(-t * 14), 1.8)) * .6 + Math.sin(p * PI2) * .75; }, { g, to: pump }); };

function mixdown(file, ducked) {
// 侧链：和声跟着底鼓呼吸
for (let i = 0; i < N; i++) { const b = i / SR / BEAT, on = ducked(b); const d = on ? 1 - .72 * Math.exp(-(b % 1) * 5.2) * Math.min(1, (b % 1) * 60) : 1; for (const c of [0, 1]) dry[c][i] += pump[c][i] * d; }
// 混响
for (const c of [0, 1]) {
  const x = send[c], wet = new Float32Array(N);
  for (const [d, g] of [[1557, .84], [1617, .835], [1491, .845], [1422, .85], [1277, .86], [1356, .855]]) { const L = Math.round(d * 1.35) + c * 37, y = new Float32Array(L); let p = 0, lp = 0; for (let i = 0; i < N; i++) { const v = y[p]; lp += (v - lp) * .55; y[p] = x[i] + lp * g; wet[i] += v; p = (p + 1) % L; } }
  for (const d of [556, 225]) { const L = d + c * 11, y = new Float32Array(L); let p = 0; for (let i = 0; i < N; i++) { const v = y[p], o = -wet[i] * .5 + v; y[p] = wet[i] + v * .5; wet[i] = o; p = (p + 1) % L; } }
  let hp = 0; for (let i = 0; i < N; i++) { hp += (wet[i] - hp) * .02; dry[c][i] += (wet[i] - hp) * .13; }
}
const buf = Buffer.alloc(44 + N * 4); let peak = 0;
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / SR / .9); for (const c of [0, 1]) { const raw = dry[c][i] * .8; peak = Math.max(peak, Math.abs(raw)); buf.writeInt16LE(Math.round(Math.tanh(raw) * .95 * f * 32767), 44 + i * 4 + c * 2); } }
writeFileSync(file, buf); console.log('music peak', peak.toFixed(2), (N / SR).toFixed(2) + 's');
}
return { kick, clap, hat, boom, riser, whoosh, chirp, bell, lead, stab, pad, bass, mixdown };
}
