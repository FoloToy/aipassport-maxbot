// MaxBot 宣传片分镜。时间单位是拍（128 BPM），frame(ctx, 秒) 是纯函数，可逐帧渲染。
(() => {
const W = 1920, H = 1080, BEAT = 60 / 128, BEATS = 68, PI = Math.PI;
const INK = '#0c0c0d', PAPER = '#f5f7f4', GREEN = '#09b96b', LIME = '#20e47c', DEEP = '#06301d';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const seg = (B, a, b) => cl((B - a) / (b - a));
const io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const out = k => k >= 1 ? 1 : 1 - Math.pow(2, -10 * k), inn = k => k * k * k;
const back = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const GREENBOT = { lo: '#04633a', mid: '#12c274', hi: '#8dffc4', eye: DEEP, glow: 0 };
const base = MaxBot.base, pose = MaxBot.pose;
const SMILE = { w: .2, h: .062, bend: 4, ey: .04 }, TALL = { w: .16, h: .34 };

const pool = new Map();
function sprite(size, p, o, id = '') {
  const s = Math.min(1408, Math.ceil(size / 32) * 32), k = s + id;
  let c = pool.get(k);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = s; pool.set(k, c); }
  MaxBot.renderPose(c, p, o); return c;
}
// size 是画布边长，立方体约占其 56%
function bot(g, x, y, size, p, o = {}) {
  if (size < 4) return;
  const c = sprite(size, p, { theme: 'dark', skin: 'solid', ...o });
  g.save(); if (o.alpha != null) g.globalAlpha *= o.alpha;
  g.drawImage(c, x - size / 2, y - size / 2, size, size); g.restore();
}
function text(g, s, x, y, px, color, { align = 'center', w = 'Black', sp = 0, alpha = 1, stroke } = {}) {
  g.save(); g.globalAlpha *= alpha; g.font = `${px}px PuHui${w}`; g.textAlign = align; g.textBaseline = 'middle'; g.letterSpacing = sp + 'px';
  if (stroke) { g.strokeStyle = color; g.lineWidth = stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); } else { g.fillStyle = color; g.fillText(s, x, y); }
  g.restore();
}
const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
function halo(g, x, y, r, a, rgb = '32,228,124') {
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(.45, `rgba(${rgb},${a * .35})`); q.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = q; g.fillRect(0, 0, W, H);
}
function burst(g, B, at, x, y, n = 70, colors = [LIME, '#ffffff', GREEN]) {
  const t = B - at; if (t < 0 || t > 5) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i) * PI * 2, v = 300 + hash(i + 99) * 1300, k = 1 - Math.exp(-t * 1.5), s = (8 + hash(i + 7) * 26) * cl(1 - t / 5);
    g.save(); g.translate(x + Math.cos(a) * v * k, y + Math.sin(a) * v * k * .8 + t * t * 26); g.rotate(a + t * (hash(i + 3) - .5) * 5);
    g.fillStyle = colors[i % colors.length]; g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, s * .28); g.fill(); g.restore();
  }
}
function ring(g, B, at, x, y, color = LIME) {
  const t = seg(B, at, at + 1.6); if (B < at || t >= 1) return;
  const r = 200 + out(t) * 1100; g.save(); g.globalAlpha = (1 - t) ** 2; g.strokeStyle = color; g.lineWidth = 46 * (1 - t);
  g.beginPath(); g.roundRect(x - r, y - r, 2 * r, 2 * r, r * .48); g.stroke(); g.restore();
}
function flash(g, B, at, a = .75) { if (B >= at && B < at + 1) { g.save(); g.globalAlpha = a * (1 - (B - at)) ** 3; fill(g, '#eafff3'); g.restore(); } }
function marquee(g, B, color, a) {
  g.save(); g.globalAlpha = a; g.translate(W / 2, H / 2); g.rotate(-.1);
  for (let r = -2; r <= 2; r++) { const x = ((B * 60 * (r % 2 ? 1 : -1)) % 1180); for (let i = -2; i <= 2; i++) text(g, 'MAXBOT', x + i * 1180, r * 262, 270, color, { stroke: 3 }); }
  g.restore();
}

/* 1. 黑场点亮 0–8 */
function intro(g, B) {
  fill(g, INK);
  const lit = seg(B, 2, 4); halo(g, 960, 480, 900, .16 * lit + .1 * seg(B, 6, 8));
  let open = B < 2 ? 0 : B < 3 ? .12 : .12 + .88 * back(seg(B, 3, 3.35)); for (const at of [3.75, 5.5]) { const d = Math.abs(B - at) / .16; if (d < 1) open = Math.min(open, .1 + .9 * d); }
  let yaw = 0; yaw = mix(yaw, -30, io(seg(B, 4, 4.35))); yaw = mix(yaw, 30, io(seg(B, 5, 5.4))); yaw = mix(yaw, 0, io(seg(B, 6, 6.3)));
  const tall = Math.max(seg(B, 4, 4.3) * (1 - seg(B, 5.9, 6.2)), 0), sq = io(seg(B, 7, 7.9));
  const p = { ...base, yaw, pitch: 4 * tall, oL: open, oR: open, w: mix(.235, .17, tall), h: mix(.235, .32, tall), dS: 0, dE: io(seg(B, 4.5, 6.9)), glow: lit, sq: 1 - .2 * sq, y: -.16 * sq, s: 1 - .06 * sq,
    x: B > 7 ? .02 * sq * Math.sin(B * 80) : 0 };
  if (B >= 2) bot(g, 960, 480, 820 + B * 26, p, { skin: 'flat', alpha: seg(B, 2, 2.3) });
  const s = '灵感，即将亮起', a = 1 - seg(B, 7, 7.5);
  [...s].forEach((c, i) => { const k = seg(B, .5 + i * .32, 1.3 + i * .32); text(g, c, 960 + (i - 3) * 84 + (i > 2 ? -14 : 0), 910 + 24 * (1 - out(k)), 58, i > 2 && B > 3 ? LIME : PAPER, { w: 'Medium', alpha: k * a }); });
}

/* 2. 登场 8–16 */
function reveal(g, B) {
  fill(g, INK); halo(g, 960, 500, 1100, .34 * (1 - .4 * seg(B, 8, 11))); marquee(g, B, LIME, .2 * seg(B, 8.3, 9.5));
  const wipe = io(seg(B, 11.75, 12.6)), move = io(seg(B, 11.6, 12.6));
  const x = mix(960, 540, move), y = 520;
  if (wipe > 0) { const r = wipe * 1900; g.save(); g.beginPath(); g.roundRect(x - r, y - r, 2 * r, 2 * r, r * .48); g.clip(); fill(g, GREEN); g.restore(); }
  burst(g, B, 8, 960, 500, 90); ring(g, B, 8, 960, 500); ring(g, B, 8.35, 960, 500, '#ffffff');
  const spin = out(seg(B, 8, 10.2)), turn = io(seg(B, 11.6, 12.8)), beat = Math.exp(-(B % 1) * 5);
  let p = { ...base, yaw: -60 + (706 + 60) * spin + turn * 374, pitch: 8 + 14 * Math.sin(spin * PI), roll: 18 * (1 - spin) - 5 * Math.sin(B * PI / 2) * seg(B, 12.6, 13), sq: 1 - .06 * beat, y: .02 - .05 * beat };
  if (B > 9.5 && B < 11.4) { const d = Math.abs(B - 10.5) / .12; if (d < 1) p.oL = p.oR = .1 + .9 * d; }
  if (B > 13.6) { const k = back(seg(B, 13.6, 14)); p = { ...p, w: mix(.235, SMILE.w, k), h: mix(.235, SMILE.h, k), bend: SMILE.bend * k, roll: 12 * Math.sin((B - 13.6) * PI) }; }
  bot(g, x, y, mix(700, 1300, back(seg(B, 8, 8.6))) * mix(1, .84, move), p, wipe > .5 ? { shadow: 0 } : {});
  if (B > 12.3) {
    [...'MaxBot'].forEach((c, i) => { const k = seg(B, 12.4 + i * .09, 13 + i * .09); g.save(); g.beginPath(); g.rect(860, 300, 1060, 270); g.clip(); g.font = '222px PuHuiBlack'; const off = g.measureText('MaxBot'.slice(0, i)).width; text(g, c, 900 + off, 440 + 280 * (1 - back(k)), 222, '#fff', { align: 'left' }); g.restore(); });
    const k = out(seg(B, 13.2, 14)); text(g, 'AI Passport 吉祥物', 908 - 60 * (1 - k), 622, 76, DEEP, { align: 'left', w: 'Bold', alpha: k });
  }
  flash(g, B, 8);
}

/* 3. 表情快切 16–32 */
const MOODS = [['happy', '开心', .25], ['curious', '好奇', .2], ['shy', '害羞', 1.95], ['angry', '生气', .1], ['smug', '得意', .2], ['dizzy', '晕了', .35],
  ['surprised', '惊讶', .5], ['sad', '难过', 1.35], ['confused', '疑惑', 1.9], ['focus', '专注', .15], ['yawn', '困了', 1.2], ['peek', '偷看', 2.05]];
const LOOK = [
  { bg: INK, fg: PAPER, o: {} }, { bg: GREEN, fg: DEEP, o: { theme: 'light', shadow: .8 } },
  { bg: PAPER, fg: '#16251d', o: { theme: 'light' } }, { bg: '#0a3d27', fg: LIME, o: { shadow: 0 } }];
function moods(g, B) {
  if (B < 28) {
    const i = Math.floor(B - 16), f = B - 16 - i, [name, word, t0] = MOODS[i], L = LOOK[i % 4];
    fill(g, L.bg);
    const k = back(cl(f / .3)), sh = name === 'angry' ? 14 * (1 - f) : 0, dx = sh * Math.sin(f * 90), dy = sh * Math.cos(f * 77);
    const side = i % 2 ? 1 : -1;
    text(g, word[0], 300 - 260 * (1 - k) + dx + f * 14, 540 + dy, 470, L.fg); text(g, word[1], 1620 + 260 * (1 - k) + dx - f * 14, 540 + dy, 470, L.fg);
    const p = pose(name, t0 + f * BEAT * 1.15); p.roll += side * 10 * (1 - k);
    bot(g, 960 + dx, 540 + dy, 1030 * mix(1.35, 1, k) * (1 + f * .03), p, L.o);
  } else {
    fill(g, INK); halo(g, 960, 540, 1100, .16);
    const list = MaxBot.expressions.filter(e => e.group === 'mood'), z = 1 + .04 * seg(B, 28, 32), S = 250;
    g.save(); g.translate(960, 540); g.scale(z, z);
    const dim = io(seg(B, 30.6, 31.1));
    list.forEach((e, i) => {
      const at = 28 + i * .1, k = seg(B, at, at + .4); if (!k) return;
      const x = (i % 8 - 3.5) * 232, y = (Math.floor(i / 8) - 1) * 300;
      bot(g, x, y, S * 1.14 * back(k), pose(e.name, (B - at) * BEAT + .3), { ...(i % 3 === 1 ? { colors: GREENBOT } : {}), alpha: 1 - .82 * dim });
    });
    g.restore();
    if (dim) { const k = back(seg(B, 30.7, 31.2)); text(g, '24 种表情', 960, 540, 270 * mix(.6, 1, k), '#fff', { alpha: dim }); }
  }
}

/* 4. 三种外观 32–36，动作 36–44 */
function skins(g, B) {
  const A = [[INK, { shadow: 1 }, '立体', PAPER], [PAPER, { theme: 'light', skin: 'line' }, '描边', '#16251d'], [GREEN, { skin: 'flat', theme: 'light', colors: { eye: '#ffffff', line: DEEP } }, '平面', DEEP]];
  fill(g, INK);
  const f1 = io(seg(B, 33.5, 34.6)), f2 = io(seg(B, 34.7, 35.7)), hop = Math.sin(PI * seg(B, 34.7, 35.7));
  A.forEach(([bg, o, name, fg], i) => {
    const k = out(seg(B, 32 + i * .3, 33 + i * .3)), up = i % 2 ? -1 : 1, y0 = up * H * (1 - k);
    g.save(); g.translate(i * 640, y0); g.beginPath(); g.rect(0, 0, 641, H); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, 641, H);
    const mv = Math.sin(PI * f1), st = Math.max(mv, hop);
    bot(g, 320, 470, 860, { ...base, yaw: -18 + 360 * f1, pitch: 8 + 360 * f2, y: .22 * hop, w: mix(.235, .16, st), h: mix(.235, .33, st), sq: 1 + .07 * hop, glow: 0 }, o);
    text(g, name, 320, 890, 110, fg); g.restore();
  });
}
function moves(g, B) {
  const n = Math.floor((B - 36) / 2), bgs = [PAPER, '#0a3d27', GREEN, INK], fg = ['#16251d', LIME, DEEP, PAPER][n], name = ['弹跳', '翻跟头', '拧转', '冲刺'][n];
  fill(g, bgs[n]); if (n === 3) halo(g, 960, 540, 1000, .22);
  const s0 = 36 + n * 2, f = (B - s0) / 2;
  text(g, name, 960 + (n % 2 ? 1 : -1) * (40 - 80 * f), 540, n === 1 ? 560 : 760, fg, { alpha: out(cl(f * 6)) * (n === 3 ? .14 : .16) });
  const at = q => {
    if (n === 0) { const h = (q * 2.5) % 1, a = Math.sin(PI * h), l = Math.exp(-Math.min(h, 1 - h) * 16); return [mix(-120, 2040, q), 720 - 420 * a, 760, { ...base, yaw: 24, pitch: 16 * Math.cos(PI * h), roll: -8 * Math.cos(PI * h), sq: 1 + .1 * a - .24 * l, w: mix(mix(.235, .17, a), .29, l), h: mix(mix(.235, .33, a), .16, l) }]; }
    if (n === 1) { const h = (q * 2) % 1; return [mix(2060, -140, q), 700 - 380 * Math.sin(PI * h), 780, { ...base, yaw: -22, pitch: 360 * io(cl((h - .08) / .8)), sq: 1 + .06 * Math.sin(PI * h), w: .19, h: .29 }]; }
    if (n === 2) { const k = out(q * 1.15); return [960, mix(1500, 530, k), mix(500, 1300, k), { ...base, yaw: 1096 * k, pitch: 10 + 24 * Math.sin(PI * k), roll: -40 * Math.sin(PI * 2 * k), w: mix(.16, .235, k), h: mix(.34, .235, k) }]; }
    const a = io(cl(q / .35)), z = inn(cl((q - .5) / .5));
    return [960, 540 + z * 300, mix(1000, 420, a) * (1 + z * 24), { ...base, yaw: -16 * (1 - z) + 360 * io(cl(q / .5)), pitch: 6 * (1 - z), roll: 200 * z * 0 + 14 * Math.sin(q * 30) * a * (1 - z), w: mix(.235, .12, a * (1 - z)), h: mix(.235, .12, a * (1 - z)), gap: mix(.37, .3, a * (1 - z)) }];
  };
  const o = [{ theme: 'light', shadow: 0 }, { shadow: 0 }, { theme: 'light', shadow: 0 }, { shadow: 0 }][n];
  if (n < 3) for (let k = 5; k > 0; k--) { const q = f - k * .028; if (q > 0) { const [x, y, s, p] = at(q); bot(g, x, y, s * (1 - k * .03), p, { ...o, alpha: .3 - k * .045 }); } }
  const [x, y, s, p] = at(f); bot(g, x, y, s, p, o);
  if (n === 3) { g.save(); g.globalAlpha = io(seg(B, 43.55, 43.95)); fill(g, '#dfe7e1'); g.restore(); }
}

/* 5. 千军万马 44–56 */
const face = (i, j, oL, oR) => {
  const q = [Math.abs(i) - 5, Math.abs(j) - 5], d = Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0)) + Math.min(Math.max(...q), 0) - 4.4;
  if (Math.abs(d) < .62) return 1;
  const e = i < 0 ? oL : oR, x = (Math.abs(i) - 3.5) / 2.1, y = j / Math.max(2.1 * e, .6);
  return x * x + y * y <= 1.05 ? 2 : 0;
};
function army(g, B) {
  fill(g, INK);
  const z = io(seg(B, 44, 50)), imp = inn(seg(B, 55, 56)), c = Math.exp(mix(Math.log(1900), Math.log(47), z)) * (1 - imp * .97);
  halo(g, 960, 540, 1000, .1 + .5 * imp);
  const blink = at => { const d = Math.abs(B - at) / .3; return d < 1 ? .05 + .95 * d : 1; };
  const oL = Math.min(blink(53), blink(54.2)), oR = blink(53), cache = new Map(); let id = 0;
  const S = c * 1.55, nx = Math.min(24, Math.ceil(1010 / Math.max(c, 41)) + 1), ny = Math.min(14, Math.ceil(600 / Math.max(c, 41)) + 1);
  g.save(); g.translate(960, 540); g.rotate(imp * 1.6);
  for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) {
    const d = Math.hypot(i, j), at = 50 + d * .075, k = Math.round(io(seg(B, at, at + .9)) * 28) / 28;
    const cls = k > .5 ? face(i, j, oL, oR) : (i + j) % 2 ? 2 : 1;
    const ph = ((Math.round((d * .16 - B * .5) * 32) % 32) + 32) % 32, w = Math.sin(ph / 32 * PI * 2), calm = B > 52 ? .4 : 1;
    const key = ph + '|' + k + '|' + cls;
    let sp = cache.get(key);
    if (!sp) {
      const p = { ...base, yaw: 26 * w * calm + 360 * k, pitch: 14 * Math.cos(ph / 32 * PI * 2) * calm, y: .1 * w * calm, roll: 6 * w * calm, h: .235 + .07 * w, w: .235 - .04 * w };
      sp = sprite(S, p, { theme: cls ? 'dark' : 'light', shadow: 0, colors: cls === 2 ? GREENBOT : cls ? undefined : { lo: '#060807', mid: '#131816', hi: '#222b26', eye: '#0d5a38', glow: 0 } }, '#' + id++);
      cache.set(key, sp);
    }
    g.drawImage(sp, i * c - S / 2, j * c - S / 2, S, S);
  }
  g.restore();
  if (B < 44.6) { g.save(); g.globalAlpha = 1 - seg(B, 44, 44.6); fill(g, '#dfe7e1'); g.restore(); }
}

/* 6. 落版 56–68 */
function finale(g, B, logo) {
  fill(g, INK); halo(g, 960, 400, 1100, .3 * Math.exp(-(B - 56) * .5) + .15); marquee(g, B, LIME, .07 * seg(B, 57, 59));
  burst(g, B, 56, 960, 400, 110); ring(g, B, 56, 960, 400); ring(g, B, 56.4, 960, 400, '#ffffff');
  const k = back(seg(B, 56, 56.6)), sm = back(seg(B, 57.5, 57.9)) * (1 - io(seg(B, 60.2, 60.6))), wk = back(seg(B, 62, 62.3)) * (1 - io(seg(B, 63.6, 64)));
  const hop = Math.abs(Math.sin((B - 57.5) * PI)) * (B > 57.5 && B < 60.5 ? 1 : 0);
  let bl = 1; for (const at of [61.3, 65.3]) { const d = Math.abs(B - at) / .2; if (d < 1) bl = .1 + .9 * d; }
  const p = { ...base, yaw: -16 + 380 * out(seg(B, 56, 58)) - 364 * 0 + 26 * wk - 20 * io(seg(B, 60.2, 61)), pitch: 8, roll: -13 * wk + 8 * Math.sin((B - 57.5) * PI) * sm, y: .16 * hop + .02 * Math.sin(B * PI / 2), sq: 1 - .2 * Math.exp(-(B - 56) * 4) + .04 * hop,
    w: mix(.235, SMILE.w, sm), h: mix(.235, SMILE.h, sm), bend: SMILE.bend * sm, oL: bl, oR: Math.min(bl, 1 - .85 * wk), zL: 1 + .1 * wk };
  bot(g, 960, 370, 860 * mix(1.7, 1, k), p);
  [...'MaxBot'].forEach((c, i) => { const q = back(seg(B, 57 + i * .1, 57.6 + i * .1)); g.font = '210px PuHuiBlack'; const tot = g.measureText('MaxBot').width, off = g.measureText('MaxBot'.slice(0, i)).width; text(g, c, 960 - tot / 2 + off, 735 + 90 * (1 - q), 210, '#fff', { align: 'left', alpha: cl(q) }); });
  const a = out(seg(B, 58.2, 59.2)); text(g, 'AI Passport 吉祥物', 960, 872 + 20 * (1 - a), 58, LIME, { w: 'Bold', alpha: a, sp: 4 });
  const b = out(seg(B, 60, 61));
  if (b) { g.save(); g.globalAlpha = b; g.drawImage(logo, 660, 965, 232, 43); g.restore(); text(g, 'Make it anything.', 932, 988, 42, PAPER, { align: 'left', w: 'Medium', alpha: b }); }
  flash(g, B, 56); g.save(); g.globalAlpha = seg(B, 66.8, 68); fill(g, '#000'); g.restore();
}

window.PromoKit = { W, H, INK, PAPER, GREEN, LIME, DEEP, SMILE, TALL, cl, mix, seg, io, out, inn, back, hash, bot, text, fill, halo, burst, ring, flash, marquee };
window.Promo = {
  W, H, BEAT, duration: BEATS * BEAT,
  frame(g, t, logo) {
    const B = Math.min(t / BEAT, BEATS - 1e-4);
    g.save();
    if (B < 8) intro(g, B); else if (B < 16) reveal(g, B); else if (B < 32) moods(g, B); else if (B < 36) skins(g, B);
    else if (B < 44) moves(g, B); else if (B < 56) army(g, B); else finale(g, B, logo);
    g.restore();
  },
};
})();
