// 用代码合成宣传片配乐与音效，与 scene.js 同一条拍子（128 BPM，68 拍）。用法：node promo/music.mjs out.wav
import { createSynth } from './synth.mjs';
const { kick, clap, hat, boom, riser, whoosh, chirp, bell, lead, stab, pad, bass, mixdown } = createSynth({ bpm: 128, beats: 68 });

const PROG = [[45, [57, 60, 64, 71]], [41, [57, 60, 65, 67]], [48, [55, 60, 64, 71]], [43, [55, 59, 62, 69]]]; // Am9 F9 Cmaj7 G9
const chord = B => PROG[Math.floor(B / 4) % 4];
const RIFF = [0, , 2, 3, , 2, 1, , 3, , 2, 0, , 1, 2, 3];

// 1. 黑场
pad(0, [45, 57, 64], 8, .22);
for (const b of [0, 1, 2, 3]) { kick(b, .32); kick(b + .28, .18); }
bell(2, 76, .1); chirp(3, 81, 1, .2); chirp(3.75, 88, -1, .1); chirp(4, 76, 1, .13); chirp(5, 79, 1, .13); chirp(6, 83, 1, .13);
[69, 71, 72, 76, 79, 81, 83, 84, 88].forEach((m, i) => bell(4.5 + i * .27, m, .05, .7)); riser(4, 7.9, .34);
for (let i = 0; i < 12; i++) hat(6 + i / 8, 0, .02 + i * .008);

// 主体鼓组
for (let b = 8; b < 56; b++) {
  const gap = (b === 31) || (b >= 43 && b < 44) || b === 55, soft = b >= 44 && b < 48;
  if (!gap) kick(b, soft ? .6 : .95);
  if (!gap && !soft && b % 2) clap(b);
  if (!gap && !soft) { hat(b + .5, 1, .17); for (const o of [.25, .75]) hat(b + o, 0, .09); }
  const [r] = chord(b);
  if (!gap && !soft) for (const o of [.25, .5, .75]) bass(b + o, r - 12 + (o === .75 && b % 4 === 3 ? 12 : 0), .23);
  if (soft && b % 2 === 0) bass(b, r - 12, 1.9, .24);
}
for (let b = 8; b < 56; b += 4) {
  const [, n] = chord(b), soft = b === 44;
  if (soft) { pad(b, n, 4, .3); continue; }
  for (const o of [0, .75, 1.5, 2.5, 3.25]) if (b + o < 55 && !(b === 28 && o > 2.4)) stab(b + o, n, .45, b >= 48 ? .5 : .4, b >= 48 ? 7500 : 5000);
}
for (let b = 8; b < 55; b += .25) {
  if ((b >= 31 && b < 32) || (b >= 43 && b < 46)) continue;
  const [, n] = chord(b), k = RIFF[(b * 4) % 16]; if (k == null) continue;
  lead(b, n[k] + 12 + (b >= 48 && b % 2 >= 1 ? 12 : 0), .3, b < 16 ? .09 : b < 32 ? .075 : .11);
}
// 表情快切：每拍一声机器人叫声
[1, 1, -1, -1, 1, -1, 1, -1, 1, 1, -1, 1].forEach((u, i) => { chirp(16 + i, chord(16 + i)[1][i % 4] + 24, u, .13); if (i) whoosh(16 + i, .1, .22); });
for (let i = 0; i < 24; i++) chirp(28 + i * .1, 69 + [0, 3, 7, 10, 12, 15, 19, 22][i % 8] + Math.floor(i / 8) * 2, 1, .05);
riser(28, 31, .2); boom(30.75, .55);
for (const b of [32, 32.3, 32.6, 33.9, 35.1, 36, 38, 40, 42]) whoosh(b, .2);
for (const q of [.4, .8, 1.2, 1.6, 2]) chirp(36 + q, 64, -1, .07);
riser(42, 43.95, .36); whoosh(43.9, .4, .8); riser(46, 50, .22); bell(44, 76, .12, 3); bell(45, 83, .1, 3); bell(46, 88, .1, 3);
boom(50, .6); for (let i = 0; i < 14; i++) bell(50 + i * .125, 69 + [0, 3, 7, 10, 12, 15, 19][i % 7] + (i > 6 ? 12 : 0), .035, .6);
chirp(53, 84, -1, .16); chirp(54.2, 91, 1, .16); riser(54, 55.95, .42);
// 6. 落版
boom(8, .95); boom(32, .5); boom(56, 1); kick(56);
pad(56, [45, 57, 60, 64, 71], 4, .3); pad(60, [41, 57, 60, 65, 72], 4, .27); pad(64, [48, 55, 60, 64, 71], 4, .25); stab(56, [57, 60, 64, 71], 1.6, .5);
[76, 79, 83, 84, 88, 91].forEach((m, i) => bell(57 + i * .1 + .3, m, .09)); // 逐字亮出 MaxBot
for (const b of [58, 58.5, 59, 59.5, 60]) chirp(b, 76, 1, .045);
bell(58.2, 72, .1, 2); bell(60, 76, .1, 2); chirp(62, 88, 1, .18); chirp(62.18, 95, 1, .14); bell(64, 84, .1, 3); bell(64.5, 88, .08, 3);

mixdown(process.argv[2] || 'music.wav', b => b >= 8 && b < 55 && !(b >= 31 && b < 32) && !(b >= 43 && b < 44));
