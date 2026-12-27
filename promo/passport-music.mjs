// 《从 AI Passport 里跑出来》配乐，与 passport-scene.js 同一条拍子（124 BPM，68 拍）
import { createSynth } from './synth.mjs';
const { kick, clap, hat, boom, riser, whoosh, chirp, bell, lead, stab, pad, bass, mixdown } = createSynth({ bpm: 124, beats: 68 });
const PROG = [[38, [57, 60, 65, 69]], [46, [58, 62, 65, 69]], [41, [57, 60, 65, 67]], [48, [55, 60, 64, 67]]]; // Dm7 Bbmaj7 F C
const chord = b => PROG[Math.floor(b / 4) % 4], RIFF = [3, , 2, , 3, 1, , 0, , 2, 3, , 1, , 2, 1];
const FULL = b => (b >= 8 && b < 24) || (b >= 28 && b < 43);

// 面板特写：标语逐字点亮，推近图标
pad(0, [38, 57, 62, 65], 8, .2); boom(0, .28);
[69, 72, 74, 77, 81, 84, 86, 89].forEach((m, i) => bell(2 + i * .25, m, .1, 1.4)); whoosh(6, .2, 1);
for (let i = 0; i < 8; i++) { chirp(7 + i / 8, 74 + i, 1, .06); kick(7 + i / 8, .15 + i * .03); }
riser(4.5, 7.95, .32);
// 主体
for (let b = 8; b < 43; b++) {
  const [r] = chord(b);
  if (!FULL(b)) { if (b % 2 === 0) bass(b, r - 12, 1.8, .22); hat(b + .5, 0, .06); continue; }
  kick(b); if (b % 2) clap(b); hat(b + .5, 1, .16); hat(b + .25, 0, .08); hat(b + .75, 0, .1);
  for (const o of [.5, .75]) bass(b + o, r - 12, .24); if (b % 2) bass(b + .25, r, .2, .2);
}
for (let b = 8; b < 43; b += 4) { const [, n] = chord(b); if (!FULL(b)) { pad(b, n, 4, .28); continue; } for (const o of [0, .5, 1.5, 2.25, 3]) if (b + o < 43) stab(b + o, n, .4, b >= 36 ? .52 : .42, b >= 36 ? 7500 : 5200); }
for (let b = 8; b < 43; b += .25) { const k = RIFF[(b * 4) % 16]; if (k != null) lead(b, chord(b)[1][k] + 12 + (b >= 36 && b % 4 >= 2 ? 12 : 0), .3, FULL(b) ? (b >= 36 ? .11 : .085) : .05); }
boom(8, .95); whoosh(8.2, .3, .8); for (const b of [9.2, 10.3, 11.4]) whoosh(b, .18);
[74, 77, 81, 84, 86, 89].forEach((m, i) => bell(12.3 + i * .1, m, .08));
for (let b = 16; b < 20; b++) chirp(b, 65 + (b - 16) * 3, 1, .15); whoosh(20, .2); whoosh(21.5, .2); whoosh(23, .2);
// 钻进屏幕
chirp(24, 86, -1, .18); whoosh(24.8, .3, .6); boom(25, .35); [77, 81, 74, 84, 79, 86].forEach((m, i) => chirp(25 + i * .5, m, i % 2 ? -1 : 1, .12)); riser(26, 27.95, .3);
// 表情快切
boom(28, .7); [1, 1, -1, -1, 1, 1, -1, -1].forEach((u, i) => { chirp(28 + i, chord(28 + i)[1][i % 4] + 24, u, .13); whoosh(28 + i, .11, .22); });
// 一整面墙
boom(36, .8); whoosh(36.5, .3, 1.2); for (let i = 0; i < 20; i++) chirp(38 + i * .11, 69 + [0, 3, 5, 8, 12, 15, 17, 20][i % 8], 1, .05);
bell(41, 77, .1, 2); bell(41.3, 81, .1, 2); riser(41.5, 43.95, .34);
// 回家
boom(44, .4); pad(44, [38, 57, 60, 65], 4, .26); pad(48, [46, 58, 62, 65], 4, .28);
chirp(44.8, 76, -1, .12); chirp(46.2, 84, 1, .13); chirp(47.4, 81, 1, .13); chirp(47.9, 84, 1, .13);
[62, 65, 69, 74, 77, 81, 86, 89].forEach((m, i) => bell(48 + i * .45, m, .06, .9)); chirp(49, 69, 1, .2); whoosh(50.2, .28, 1); riser(48.5, 51.9, .42);
kick(52, 1.1); boom(52, 1); clap(52, .5); stab(52, [57, 62, 65, 69], 1.6, .5); chirp(53.5, 88, 1, .18); chirp(53.7, 95, 1, .12);
pad(52, [41, 57, 60, 65, 69], 4, .28); pad(56, [38, 57, 62, 65, 69], 4, .3); pad(60, [46, 58, 62, 65, 69], 4, .28); pad(64, [41, 57, 60, 65, 72], 4, .26);
whoosh(56, .24, 1.2); kick(56, .7); for (let b = 57; b < 64; b++) { kick(b, .4); hat(b + .5, 1, .07); bass(b + .5, chord(b)[0] - 12, .3, .15); }
[77, 81, 84, 89].forEach((m, i) => bell(57.4 + i * .14, m, .09, 2)); bell(59, 84, .09, 2); bell(61, 81, .09, 2); chirp(62.5, 89, 1, .16); chirp(62.7, 96, 1, .11); bell(64, 89, .1, 3);
mixdown(process.argv[2] || 'music.wav', b => FULL(b));
