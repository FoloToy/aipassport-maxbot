// 《从 AI Passport 里跑出来》分镜：图标被点亮 → 跳出硬件 → 一起玩 → 嵌回面板原位。单位：拍（124 BPM）
(() => {
const { W, H, INK, PAPER, GREEN, LIME, DEEP, SMILE, TALL, cl, mix, seg, io, out, inn, back, bot, text, fill, halo, burst, ring, flash, marquee } = PromoKit;
const P = Passport, base = MaxBot.base, pose = MaxBot.pose, BEAT = 60 / 124, BEATS = 68, PI = Math.PI, NIGHT = '#0a3d27';
const blink = (B, ats, w = .16) => { let o = 1; for (const a of ats) { const d = Math.abs(B - a) / w; if (d < 1) o = Math.min(o, .1 + .9 * d); } return o; };
const smile = (p, k) => ({ ...p, w: mix(p.w, SMILE.w, k), h: mix(p.h, SMILE.h, k), bend: SMILE.bend * k });
const EMPTY = { logo: null, slot: 0 };

/* 0–8 面板特写：图标保持产品原样，只被点亮；标语逐字亮起 */
const CLOSE = 6.2, SLOGAN = '点亮你的创作空间';
function wake(g, B) {
  fill(g, '#050606');
  const z = io(seg(B, 5.2, 7)), S = mix(2.05 + B * .02, CLOSE, z) + .15 * seg(B, 7, 8), shake = seg(B, 7, 8), lit = seg(B, 2, 4.2);
  const o = P.pin({ x: 960 + 9 * shake * Math.sin(B * 70), y: mix(640, 540, z) + 7 * shake * Math.cos(B * 83), s: S, yaw: mix(-12, 0, io(seg(B, 0, 6))), pitch: mix(8, 0, io(seg(B, 0, 6))), light: .12 + .5 * out(seg(B, 0, 2.5)) + .38 * lit, sheen: mix(300, 2400, seg(B, .2, 3)) }, mix(550, P.LOGO.x, z), P.LOGO.y);
  P.draw(g, { ...o, panel: { logo: base }, screen: {} });
  const l = P.logoSpot(o); g.save(); g.globalCompositeOperation = 'screen'; halo(g, l.x, l.y, mix(420, 760, z), .3 * lit + .25 * shake); g.restore(); // 滤色：白框不被染绿
  const gone = 1 - io(seg(B, 5.1, 5.7));
  if (gone) [...SLOGAN].forEach((c, i) => {
    const k = seg(B, 2 + i * .25, 2.5 + i * .25), x = 960 + (i - 3.5) * 158, hot = i < 2; if (!k) return;
    g.save(); g.shadowColor = LIME; g.shadowBlur = (70 * (1 - k) + (hot ? 34 : 12)) * gone; text(g, c, x, 300 + 16 * (1 - out(k)), 144, hot ? LIME : '#fff', { alpha: out(k) * gone }); g.restore();
  });
}

/* 8–16 跳出来 */
const cruise = B => ({ x: mix(960, 500, io(seg(B, 11.4, 12.6))), y: 540, s: .5, yaw: 16 * Math.sin((B - 9) * .8) + 10 * io(seg(B, 11.4, 12.6)), pitch: 4 * Math.sin(B * .9), roll: -3 });
function escape(g, B) {
  fill(g, INK); halo(g, 960, 540, 1100, .34 * (1 - .5 * seg(B, 8, 11))); marquee(g, B, LIME, .13 * seg(B, 8.6, 10) * (1 - seg(B, 11.4, 12)));
  const k = out(seg(B, 8, 10.4)), c = cruise(B), at = P.logoSpot({ x: 960, y: 540, s: 1 }), S = Math.exp(mix(Math.log(CLOSE), Math.log(c.s), k));
  const p0 = P.pin({ ...c, x: 960, y: 540, s: S, yaw: c.yaw * k, pitch: c.pitch * k, roll: c.roll * k }, P.LOGO.x, P.LOGO.y);
  const o = { ...p0, x: mix(p0.x, c.x, k), y: mix(p0.y, c.y, k), screen: { pose: { ...smile(base, 1), roll: 8 * Math.sin(B * PI) }, a: seg(B, 10, 11) }, panel: EMPTY };
  const a = 2.2 + (B - 8.7) * 2.05, orb = io(seg(B, 8.5, 9.5)), land = io(seg(B, 11.3, 12.4)), depth = Math.cos(a) * (1 - land);
  let x = mix(960, 960 + 590 * Math.sin(a), orb), y = mix(540, 520 - 170 * Math.cos(a), orb), size = mix(mix(860, 2100, Math.sin(PI * seg(B, 8, 9.3)) ), 520 * (1 + .32 * depth), orb);
  x = mix(x, 1290, land); y = mix(y, 330 - 40 * Math.abs(Math.sin((B - 12.4) * PI)) * seg(B, 12.4, 12.6), land); size = mix(size, 640, land);
  const rush = Math.sin(PI * seg(B, 8, 9.2)); let p = { ...base, w: mix(.235, .18, rush), h: mix(.235, .33, rush), yaw: 720 * io(seg(B, 8.75, 12)), pitch: 8 + 360 * io(seg(B, 9.2, 11.2)), roll: 24 * Math.sin((B - 8) * 1.7) * (1 - land), oL: blink(B, [12.9]), oR: blink(B, [12.9]) };
  if (B > 13.4) p = { ...smile(p, back(seg(B, 13.4, 13.8))), roll: 10 * Math.sin((B - 13.4) * PI) };
  const draws = [() => P.draw(g, o), () => bot(g, x, y, size, p, { shadow: 0 })]; if (depth < 0 && orb > .9) draws.reverse(); draws.forEach(f => f());
  burst(g, B, 8, 960, 540, 100); ring(g, B, 8, 960, 540); ring(g, B, 8.4, 960, 540, '#ffffff');
  if (B > 12.2) { [...'MaxBot'].forEach((ch, i) => { const q = seg(B, 12.3 + i * .1, 12.9 + i * .1); g.font = '210px PuHuiBlack'; const tot = g.measureText('MaxBot').width, off = g.measureText('MaxBot'.slice(0, i)).width; text(g, ch, 1290 - tot / 2 + off, 690 + 120 * (1 - back(q)), 210, '#fff', { align: 'left', alpha: cl(q * 2) }); });
    const q = out(seg(B, 13.3, 14.1)); text(g, '从 AI Passport 里跑出来了', 1290, 850 + 24 * (1 - q), 62, LIME, { w: 'Bold', alpha: q }); }
  flash(g, B, 8);
}

/* 16–24 和硬件一起玩 */
function play(g, B) {
  if (B < 20) {
    fill(g, GREEN); const f = (B - 16) % 1, n = Math.floor(B - 16), h = Math.sin(PI * f), l = Math.exp(-f * 7) * Math.cos(f * 16), e = Math.exp(-Math.min(f, 1 - f) * 14);
    text(g, '弹跳', 960, 500, 800, DEEP, { alpha: .16 });
    const o = { x: 960, y: 930 + 36 * l, s: .56, yaw: (n % 2 ? 12 : -12) * Math.cos(PI * f) * -1, roll: (n % 2 ? 4 : -4) * l, pitch: -8 * l, panel: EMPTY, screen: { pose: { ...smile(base, 1), y: .1 * h } } };
    const top = P.project(o, 605, 48, 0); P.draw(g, o);
    bot(g, top.x + 30 * Math.sin((B - 16) * PI), top.y - 112 - 175 * h + 34 * e, 430, { ...base, yaw: 360 * io(cl((f - .12) / .76)), pitch: 10 * Math.cos(PI * f), sq: 1 + .1 * h - .24 * e, w: mix(mix(.235, .17, h), .29, e), h: mix(mix(.235, .33, h), .16, e) }, { theme: 'light', shadow: 0 });
  } else {
    fill(g, NIGHT); const q = seg(B, 20, 24), a = (B - 20) * PI * 1.0 + PI / 2, d = Math.cos(a);
    text(g, '转圈', 960, 540, 800, LIME, { alpha: .13 });
    const o = { x: 960, y: 540, s: .54, yaw: 720 * io(q), pitch: 10 * Math.sin(q * PI * 2), roll: 6 * Math.sin(q * PI * 2), panel: EMPTY, screen: { pose: { ...base, yaw: -200 * q } } };
    const draws = [() => P.draw(g, o), () => bot(g, 960 + 640 * Math.sin(a), 540 + 130 * d, 480 * (1 + .35 * d), { ...base, yaw: -720 * q, roll: -14 * Math.sin(a), pitch: 8, ...TALL }, { shadow: 0 })]; if (d < 0) draws.reverse(); draws.forEach(f => f());
  }
}

/* 24–28 钻进屏幕 */
function dive(g, B) {
  fill(g, INK); halo(g, 960, 540, 1000, .2 + .25 * Math.exp(-Math.abs(B - 25) * 2));
  const z = io(seg(B, 24.2, 25.4)), o = P.pin({ x: 960, y: 540, s: mix(.54, 1.22, z), yaw: 8 * Math.sin((B - 24) * 1.4), pitch: 5 * Math.cos(B), panel: EMPTY }, mix(605, 537, z), mix(931, 663, z));
  const i = Math.floor((B - 25) * 2), list = ['happy', 'curious', 'wink', 'surprised', 'angry', 'dizzy'], at = [.25, .3, 1.25, .8, .4, .3], cols = [null, GREEN, null, PAPER, null, NIGHT];
  if (B >= 25) { const f = (B - 25) * 2 - i, p = pose(list[i], at[i] + f * .25); p.s *= mix(1.3, 1, back(cl(f / .5))); o.screen = { pose: p, bg: cols[i], colors: i === 1 ? { line: DEEP, eye: '#fff' } : i === 3 ? { line: '#16251d', eye: GREEN } : {} }; }
  else o.screen = { pose: base, a: 0 };
  P.draw(g, o);
  if (B < 25) { const k = inn(seg(B, 24.15, 25)), t = P.project(o, 537, 663); bot(g, mix(1600, t.x, k), mix(540, t.y, k) - 330 * Math.sin(PI * seg(B, 24, 25)), mix(480, 330, k), { ...base, yaw: -30 * (1 - k), roll: -720 * io(seg(B, 24, 25)), pitch: 8, sq: 1 + .1 * k }, { shadow: 0 }); }
  ring(g, B, 25, 960, 540); flash(g, B, 25, .4);
}

/* 28–36 屏里屏外同一个表情 */
const M = [['happy', '开心', .25], ['curious', '好奇', .3], ['shy', '害羞', 2.0], ['angry', '生气', .35], ['smug', '得意', .4], ['surprised', '惊讶', .65], ['yawn', '困了', 1.4], ['dizzy', '晕了', .35]];
const LOOK = [[INK, PAPER, {}], [GREEN, DEEP, { theme: 'light' }], [PAPER, '#16251d', { theme: 'light' }], [NIGHT, LIME, {}]];
function moods(g, B) {
  const i = Math.floor(B - 28), f = B - 28 - i, [name, word, t0] = M[i], [bg, fg, th] = LOOK[i % 4], d = i % 2 ? -1 : 1, k = back(cl(f / .32)), p = pose(name, t0 + f * BEAT);
  fill(g, bg); if (bg === INK) halo(g, 960, 540, 1000, .14);
  [...word].forEach((c, j) => text(g, c, 960 + d * (690 + 260 * (1 - k)), 305 + j * 470, 420, fg));
  const o = { x: 960 - d * (590 + 200 * (1 - k)), y: 540, s: .53, yaw: d * (24 - f * 6), pitch: 3, roll: d * 4, panel: EMPTY, screen: { pose: p } };
  P.draw(g, o); const s = P.project(o, 537, 663), q = out(cl(f / .45));
  bot(g, mix(s.x, 960 + d * 95, q), mix(s.y, 540, q), mix(300, 900, k) * (1 + f * .03), p, { ...th, shadow: 0 });
}

/* 36–44 一整面墙 */
function wall(g, B) {
  fill(g, INK); const z = io(seg(B, 36, 39)), end = inn(seg(B, 43, 44)), S = Math.exp(mix(Math.log(.95), Math.log(.235), z)) * (1 + end * 5), dx = 1340 * S, dy = 1990 * S, dim = io(seg(B, 40.6, 41.2)) * (1 - end), L = [], bots = [];
  halo(g, 960, 540, 1100, .16);
  for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) {
    const x = 960 + (i + (j % 2 ? .5 : 0)) * dx, y = 540 + j * dy; if (x < -dx || x > W + dx || y < -dy || y > H + dy) continue;
    const r = Math.hypot(i, j * 1.4), w = Math.sin(B * PI / 2 - r * .8), at = 37.6 + r * .42, k = seg(B, at, at + .7);
    const o = { x, y, s: S, yaw: 20 * w, pitch: 8 * Math.cos(B * PI / 2 - r * .8), layers: 10, key: 'w' + (k > 0 ? 1 : 0) + Math.round(B * 1e4), screen: { pose: { ...smile(base, 1), roll: 8 * Math.sin(B * PI) } }, panel: k > 0 ? EMPTY : { logo: { ...base, lit: 1 } } };
    L.push(o); if (k > 0) bots.push([o, k, (i * 5 + j * 3 + 40) % 12, r]);
  }
  L.sort((a, b) => a.key < b.key ? -1 : 1); P.draw(g, L);
  const names = ['happy', 'curious', 'excited', 'listening', 'wink', 'smug', 'greeting', 'surprised', 'agree', 'dizzy', 'speaking', 'shy'];
  for (const [o, k, n, r] of bots) { const l = P.logoSpot(o), e = back(k), h = Math.abs(Math.sin((B + r * .5) * PI / 2)); bot(g, mix(l.x, o.x + 190 * o.s, e), mix(l.y, o.y + 260 * o.s - 160 * o.s * h, e) - Math.sin(PI * k) * 500 * o.s, mix(l.size, 1130 * o.s, e), { ...pose(names[n], (B - 37) * BEAT), s: 1 }, { shadow: 0 }); }
  if (dim) { g.save(); g.globalAlpha = .8 * dim; fill(g, INK); g.restore(); const q = back(seg(B, 40.8, 41.3)), q2 = back(seg(B, 41.3, 41.8)); text(g, '每一张 AI Passport', 960, 430, 150 * mix(.7, 1, q), '#fff', { alpha: cl(q) * dim }); text(g, '都住着一个 MaxBot', 960, 640, 150 * mix(.7, 1, q2), LIME, { alpha: cl(q2) * dim }); }
  flash(g, B, 36, .5); if (end) { g.save(); g.globalAlpha = end; fill(g, '#050606'); g.restore(); }
}

/* 44–56 回家：嵌回面板原位 */
const HOME = 5.6;
function home(g, B) {
  fill(g, INK); const z = io(seg(B, 48.7, 51.6)), zo = io(seg(B, 54.1, 55.8)), hit = B - 52;
  const S = Math.exp(mix(mix(Math.log(.52), Math.log(HOME), z), Math.log(2.05), zo)), spot0 = P.logoSpot({ x: 600, y: 540, s: .52, yaw: 14, pitch: 2, roll: -3 });
  const bump = hit > 0 ? Math.exp(-hit * 5) * Math.cos(hit * 16) : 0, turn = 1 - z;
  const o = P.pin({ x: mix(spot0.x, 960, z), y: mix(spot0.y, 540, z) + 16 * bump, s: S * (1 - .035 * bump), yaw: 14 * turn, pitch: 2 * turn, roll: -3 * turn }, mix(P.LOGO.x, 550, zo), P.LOGO.y);
  const slot = (.35 + .65 * (.5 + .5 * Math.cos((B - 46) * PI * 2))) * seg(B, 45.6, 46.2);
  if (B < 52) o.panel = { logo: null, slot, word: mix(1, .5, z) };
  else { const wk = back(seg(B, 53.4, 53.65)) * (1 - io(seg(B, 54.1, 54.4))), bl = blink(B, [52.9, 55.2]); o.panel = { logo: { ...base, lit: 1, sq: 1 - .2 * bump, s: 1, oL: bl, oR: Math.min(bl, 1 - .87 * wk), zL: 1 + .1 * wk, roll: -7 * wk }, word: mix(.5, 1, seg(B, 54, 55)) }; }
  o.screen = { pose: { ...base, yaw: -20 }, a: 1 - seg(B, 44, 44.8) }; if (B > 54) o.sheen = mix(-200, 2600, seg(B, 54.6, 56));
  halo(g, mix(700, 960, z), 540, 1000, .16); P.draw(g, o); const l = P.logoSpot(o);
  if (B > 52) halo(g, l.x, l.y, 900, .5 * Math.exp(-hit * .9) * (1 - zo * .6));
  if (B < 52) {
    // 打哈欠 → 看见自己的位置 → 笑 → 翻身跳回去
    let p = B < 46 ? pose('yawn', .5 + (B - 44) * .85) : { ...base, yaw: -34, pitch: -8, ...TALL };
    if (B >= 46) { const q = io(seg(B, 46, 46.35)), y = pose('yawn', 2.2), t = { ...p }; for (const n in t) p[n] = mix(y[n] ?? t[n], t[n], q); }
    if (B > 47.2) { p = smile({ ...p, w: .235, h: .235 }, back(seg(B, 47.2, 47.5))); p.pitch = -8 + 18 * Math.abs(Math.sin((B - 47.2) * PI * 1.6)) * (B < 48.4 ? 1 : 0); }
    const cr = seg(B, 48.4, 48.9) * (1 - seg(B, 49, 49.2)), j = seg(B, 49, 51.3), e = io(j), press = seg(B, 51.45, 52); if (cr) { p.sq = 1 - .22 * cr; p.y = -.14 * cr; }
    if (B > 49) { const o2 = io(seg(B, 49, 49.6)); p = { ...base, yaw: mix(-34, 360, e), pitch: mix(-8, 360, e), w: mix(SMILE.w, .235, o2), h: mix(SMILE.h, .235, o2), bend: SMILE.bend * (1 - o2), sq: 1 + .08 * Math.sin(PI * j) }; }
    const hover = mix(1.32, 1, inn(press)), x = mix(1370, l.x, e), y = mix(540, l.y, e) - 330 * Math.sin(PI * j) - 26 * (1 - inn(press)) * seg(B, 51, 51.45);
    if (B > 51) { const r = l.size * .5; g.save(); g.globalAlpha = .55 * seg(B, 51, 51.5) * (.4 + .6 * press); halo(g, l.x, l.y + 30 * (1 - press), r * 1.1, .9, '0,0,0'); g.restore(); }
    bot(g, x, y, mix(700, l.size * hover, e), p, { shadow: 1 - seg(B, 48.9, 49.1) });
  }
  burst(g, B, 52, 960, 540, 80); ring(g, B, 52, 960, 540); ring(g, B, 52.35, 960, 540, '#ffffff'); flash(g, B, 52, .8);
  if (B < 44.6) { g.save(); g.globalAlpha = 1 - seg(B, 44, 44.6); fill(g, '#050606'); g.restore(); }
}

/* 56–68 落版 */
function finale(g, B, logo) {
  fill(g, INK); const z = io(seg(B, 55.8, 58)), a0 = P.pin({ x: 960, y: 540, s: 2.05 }, 550, P.LOGO.y), S = Math.exp(mix(Math.log(2.05), Math.log(.53), z));
  halo(g, mix(960, 560, z), 540, 1000, .16 + .1 * z); marquee(g, B, LIME, .06 * seg(B, 58, 60));
  const sway = seg(B, 57.4, 59), t0 = { s: S, yaw: 20 * Math.sin((B - 58) * .55 + .5) * sway, pitch: 4 * Math.sin(B * .6) * sway, roll: -3 * sway }, pinned = P.pin({ x: 960, y: 540, ...t0 }, 550, P.LOGO.y);
  const wk = back(seg(B, 62.4, 62.7)) * (1 - io(seg(B, 63.8, 64.1))), bl = blink(B, [60.2, 65.4]), p = { ...base, oL: bl, oR: Math.min(bl, 1 - .87 * wk), zL: 1 + .1 * wk };
  P.draw(g, { ...t0, x: mix(pinned.x, 560, z), y: mix(pinned.y, 540 + 8 * Math.sin(B), z), panel: { logo: { ...p, lit: 1 } }, screen: { pose: { ...p, yaw: 16 * Math.sin(B * .9), roll: -9 * wk }, a: seg(B, 57, 58) } });
  const X = 930, q = i => out(seg(B, 57.4 + i, 58.5 + i));
  text(g, 'AI Passport', X - 40 * (1 - q(0)), 400, 144, '#fff', { align: 'left', alpha: q(0) }); text(g, SLOGAN, X - 40 * (1 - q(1.2)), 555, 76, LIME, { align: 'left', w: 'Bold', alpha: q(1.2) });
  const b = q(3); if (b) { g.save(); g.globalAlpha = b; g.drawImage(logo, X + 4, 706, 248, 46); g.restore(); text(g, 'Make it anything.', X + 286, 731, 44, PAPER, { align: 'left', w: 'Medium', alpha: b }); }
  g.save(); g.globalAlpha = seg(B, 66.6, 68); fill(g, '#000'); g.restore();
}

window.Promo = {
  W, H, BEAT, duration: BEATS * BEAT,
  async init(load) { P.init(await load('/passport-front.png'), await load('/passport-back.webp')); },
  frame(g, t, logo) {
    const B = Math.min(t / BEAT, BEATS - 1e-4); g.save();
    (B < 8 ? wake : B < 16 ? escape : B < 24 ? play : B < 28 ? dive : B < 36 ? moods : B < 44 ? wall : B < 56 ? home : finale)(g, B, logo); g.restore();
  },
};
})();
