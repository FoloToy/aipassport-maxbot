/*! MaxBot — AI Passport 圆角立方体表情。零依赖，WebGL2。
 *  <max-bot expression="loading-spin" theme="auto|light|dark" skin="solid|line|flat" follow></max-bot>
 *  所有动画都是时间的纯函数 pose(name, t)，所以既能实时播放，也能逐帧导出且首尾无缝。
 */
(function () {
  'use strict';

  /* ---------- 姿态参数 ----------
   * yaw/pitch/roll 角度（yaw+ 看向右，pitch+ 看向上，roll+ 逆时针歪头）
   * x/y/s 位移与缩放，sq 挤压（<1 压扁）
   * w/h/gap 单眼半宽、半高、离中线距离；ex/ey 眼睛在表面上的滑动
   * tilt 两眼对称倾斜；bend 弯成 ^（正）或 ‿（负）
   * oL/oR 左右眼张开度；zL/zR 左右眼大小；warn 眼睛转为警示色
   */
  const BASE = {
    yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, s: 1, sq: 1,
    w: .235, h: .235, gap: .37, ex: 0, ey: 0, tilt: 0, bend: 0,
    oL: 1, oR: 1, zL: 1, zR: 1, warn: 0,
    dS: 0, dE: 1, glow: .7, // 仅平面款：描边起止（0–1）、背后绿光强度
  };
  const KEYS = Object.keys(BASE);
  // 眼型库：圆眼是主角，每段动画从圆眼出发、回到圆眼，中间借这些形状表达情绪
  const TALL = { w: .16, h: .34 };              // 竖长：好奇、专注听
  const WIDE = { w: .29, h: .17 };              // 扁宽：用力、落地
  const SLIT = { w: .25, h: .08 };              // 眯缝：怀疑、得意
  const DOT = { w: .11, h: .11, gap: .3 };      // 小圆点：发呆、紧张
  const BIG = { w: .29, h: .29, gap: .4 };      // 大圆：惊喜
  const SMALL = { w: .16, h: .16, gap: .32 };
  const SMILE = { w: .2, h: .062, bend: 4, ey: .04 };
  const SHUT = { w: .19, h: .05, bend: -2.2, ey: -.06 };

  const E = {
    linear: k => k,
    io: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
    sine: k => .5 - Math.cos(Math.PI * k) / 2,
    in: k => k * k,
    out: k => 1 - Math.pow(1 - k, 3),
    back: k => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2),
  };
  const wave = (t, period, phase = 0) => Math.sin((t / period + phase) * Math.PI * 2);

  const stretch = (p, t, a, b, w, h) => {
    if (t <= a || t >= b) return;
    const k = Math.sin((t - a) / (b - a) * Math.PI) ** 2;
    p.w *= 1 + (w - 1) * k; p.h *= 1 + (h - 1) * k;
  };

  /* 关键帧: [秒, 姿态, 到达该帧的缓动]。最后一帧必须等于第一帧（角度可差 360）。 */
  const X = {
    idle: {
      label: '待机', group: 'mood', dur: 10, blinks: [1.3, 5.0, 9.4],
      keys: [
        [0, { yaw: -16, pitch: 7 }], [1.5, { yaw: -16, pitch: 7 }],
        [2, { ...TALL, yaw: 22, pitch: 11, roll: -7 }, 'back'], [3.3, { ...TALL, yaw: 24, pitch: 12, roll: -8 }, 'sine'],
        [3.8, { yaw: 9, pitch: -12 }, 'back'], [5.2, { yaw: 9, pitch: -12 }],
        [5.7, { ...WIDE, yaw: -26, pitch: 3, roll: 6 }, 'back'], [6.8, { ...WIDE, yaw: -28, pitch: 3, roll: 7 }, 'sine'],
        [7.3, { ...TALL, yaw: -6, pitch: 20 }, 'back'], [8.3, { ...TALL, yaw: 4, pitch: 20 }, 'sine'],
        [8.9, { yaw: -16, pitch: 7 }, 'back'], [10, { yaw: -16, pitch: 7 }],
      ],
      live: (p, t) => { p.y += .025 * wave(t, 5); },
    },
    listening: {
      label: '聆听', group: 'mood', dur: 4.8, blinks: [2.3],
      keys: [
        [0, { yaw: 20, pitch: 10, roll: -13 }], [.5, { yaw: 20, pitch: 10, roll: -13 }],
        [.8, { ...TALL, yaw: 24, pitch: 13, roll: -17 }, 'back'], [2, { ...TALL, yaw: 25, pitch: 13, roll: -18 }, 'sine'],
        [2.5, { yaw: -20, pitch: 10, roll: 13 }, 'back'], [2.9, { yaw: -20, pitch: 10, roll: 13 }],
        [3.2, { ...TALL, yaw: -24, pitch: 13, roll: 17 }, 'back'], [4.3, { ...TALL, yaw: -25, pitch: 13, roll: 18 }, 'sine'],
        [4.8, { yaw: 20, pitch: 10, roll: -13 }, 'io'],
      ],
    },
    thinking: {
      label: '思考', group: 'mood', dur: 6, blinks: [2.35, 5.6],
      keys: [
        [0, { ...SMALL, yaw: 30, pitch: 24, roll: -8 }], [1.1, { ...SMALL, yaw: 35, pitch: 27, roll: -10 }, 'sine'],
        [1.4, { w: .11, h: .23, gap: .3, yaw: 35, pitch: 27, roll: -10 }, 'back'], [2.1, { w: .11, h: .23, gap: .3, yaw: 33, pitch: 26, roll: -10 }],
        [2.7, { ...SMALL, yaw: -30, pitch: 24, roll: 8 }, 'io'], [3.7, { ...SMALL, yaw: -35, pitch: 27, roll: 10 }, 'sine'],
        [4, { ...SLIT, gap: .32, yaw: -20, pitch: 6, roll: 6 }, 'io'], [5.1, { ...SLIT, gap: .32, yaw: 14, pitch: 4, roll: -4 }, 'sine'],
        [6, { ...SMALL, yaw: 30, pitch: 24, roll: -8 }, 'io'],
      ],
    },
    speaking: {
      label: '说话', group: 'mood', dur: 3.2, blinks: [1.5],
      keys: [
        [0, { yaw: -13, pitch: 4 }], [.8, { yaw: -4, pitch: 10, roll: 4 }, 'sine'],
        [1.6, { yaw: 14, pitch: 3 }, 'sine'], [2.4, { yaw: 5, pitch: 10, roll: -4 }, 'sine'],
        [3.2, { yaw: -13, pitch: 4 }, 'sine'],
      ],
      live: (p, t) => {
        const v = Math.abs(wave(t, .8)) * .6 + Math.abs(wave(t, .64, .2)) * .4;
        p.sq *= .965 + .07 * v; p.y += .05 * v; p.h *= .72 + .62 * v; p.w *= 1.12 - .32 * v;
      },
    },
    happy: {
      label: '开心', group: 'mood', dur: 1.6, blinks: [],
      keys: [
        [0, { ...SMILE, yaw: -12, pitch: 4, roll: 8, sq: .9, y: -.1 }],
        [.4, { ...SMILE, yaw: 0, pitch: 12, y: .24, sq: 1.05 }, 'out'],
        [.8, { ...SMILE, yaw: 12, pitch: 4, roll: -8, sq: .9, y: -.1 }, 'in'],
        [1.2, { ...SMILE, yaw: 0, pitch: 12, y: .24, sq: 1.05 }, 'out'],
        [1.6, { ...SMILE, yaw: -12, pitch: 4, roll: 8, sq: .9, y: -.1 }, 'in'],
      ],
    },
    wink: {
      label: '眨眼', group: 'mood', dur: 3, blinks: [],
      keys: [
        [0, { yaw: -14, pitch: 6 }], [.8, { yaw: -14, pitch: 6 }],
        [1.05, { yaw: 16, pitch: 8, roll: -12, oR: .16, zL: 1.12 }, 'back'],
        [1.7, { yaw: 18, pitch: 8, roll: -13, oR: .16, zL: 1.12 }, 'sine'],
        [2.1, { yaw: -14, pitch: 6 }, 'back'], [3, { yaw: -14, pitch: 6 }],
      ],
    },
    surprised: {
      label: '惊讶', group: 'mood', dur: 2.8, blinks: [2.35],
      keys: [
        [0, { yaw: 14, pitch: 4 }], [.45, { yaw: 14, pitch: -4, sq: .86, y: -.14 }, 'sine'],
        [.7, { yaw: 8, pitch: 14, sq: 1.1, y: .26, w: .29, h: .29, gap: .4 }, 'out'],
        [1, { yaw: 8, pitch: 10, w: .29, h: .29, gap: .4 }, 'io'], [2.1, { yaw: 6, pitch: 10, w: .29, h: .29, gap: .4 }, 'sine'],
        [2.5, { yaw: 14, pitch: 4 }, 'io'], [2.8, { yaw: 14, pitch: 4 }],
      ],
    },
    confused: {
      label: '疑惑', group: 'mood', dur: 4, blinks: [1.95],
      keys: [
        [0, { yaw: 18, pitch: 8, roll: 17, zL: .62, zR: 1.12 }], [1.7, { yaw: 22, pitch: 10, roll: 20, zL: .62, zR: 1.12 }, 'sine'],
        [2.15, { yaw: -18, pitch: 8, roll: -17, zL: 1.12, zR: .62 }, 'back'], [3.6, { yaw: -22, pitch: 10, roll: -20, zL: 1.12, zR: .62 }, 'sine'],
        [4, { yaw: 18, pitch: 8, roll: 17, zL: .62, zR: 1.12 }, 'io'],
      ],
    },
    sleeping: {
      label: '睡觉', group: 'mood', dur: 4, blinks: [],
      keys: [
        [0, { ...SHUT, yaw: 17, pitch: -14, roll: -9, sq: .95, s: .94, y: -.12 }],
        [2, { ...SHUT, yaw: 17, pitch: -7, roll: -7, sq: 1.03, s: .97, y: -.04 }, 'sine'],
        [4, { ...SHUT, yaw: 17, pitch: -14, roll: -9, sq: .95, s: .94, y: -.12 }, 'sine'],
      ],
    },
    success: {
      label: '完成', group: 'mood', dur: 2.8, blinks: [],
      keys: [
        [0, { yaw: -14, pitch: 6 }], [.35, { yaw: -26, pitch: -4, sq: .84, y: -.16 }, 'sine'],
        [.95, { ...SMILE, yaw: 346, pitch: 8, y: .3, sq: 1.05 }, 'sine'],
        [1.2, { ...SMILE, yaw: 346, pitch: 4, y: -.1, sq: .9 }, 'in'], [1.45, { ...SMILE, yaw: 346, pitch: 8 }, 'back'],
        [2.4, { ...SMILE, yaw: 346, pitch: 8 }], [2.8, { yaw: 346, pitch: 6 }, 'io'],
      ],
    },
    error: {
      label: '出错', group: 'mood', dur: 3, blinks: [],
      keys: (() => {
        const e = { w: .2, h: .085, tilt: 16, warn: 1, pitch: -5 };
        return [
          [0, { ...e, yaw: 0 }], [.12, { ...e, yaw: -24 }, 'sine'], [.32, { ...e, yaw: 24 }, 'sine'],
          [.52, { ...e, yaw: -18 }, 'sine'], [.72, { ...e, yaw: 14 }, 'sine'], [.95, { ...e, yaw: 0 }, 'sine'],
          [1.5, { ...e, yaw: 0, pitch: -15, y: -.05 }, 'io'], [2.5, { ...e, yaw: 0, pitch: -15, y: -.05 }], [3, { ...e, yaw: 0 }, 'io'],
        ];
      })(),
    },

    greeting: {
      label: '打招呼', group: 'mood', dur: 3, blinks: [],
      keys: [
        [0, { yaw: -10, pitch: 6 }], [.3, { ...WIDE, yaw: -10, pitch: -6, sq: .88, y: -.12 }, 'sine'],
        [.6, { ...TALL, yaw: 0, pitch: 14, y: .22, sq: 1.06 }, 'out'], [.9, { ...SMILE, yaw: 8, pitch: 8, roll: -18 }, 'sine'],
        [1.2, { ...SMILE, yaw: -4, pitch: 8, roll: 14 }, 'sine'], [1.5, { ...SMILE, yaw: 8, pitch: 8, roll: -16 }, 'sine'],
        [1.8, { ...SMILE, yaw: 0, pitch: 8, roll: 0 }, 'sine'], [2.3, { ...SMILE, yaw: 0, pitch: 8 }], [2.7, { yaw: -10, pitch: 6 }, 'back'], [3, { yaw: -10, pitch: 6 }],
      ],
    },
    agree: {
      label: '点头', group: 'mood', dur: 2.6, blinks: [2.2],
      keys: [
        [0, { yaw: 12, pitch: 6 }], [.25, { ...TALL, yaw: 12, pitch: 20 }, 'sine'],
        [.5, { ...WIDE, yaw: 12, pitch: -22, y: -.1 }, 'io'], [.8, { ...TALL, yaw: 12, pitch: 16, y: .05 }, 'io'],
        [1.05, { ...WIDE, yaw: 12, pitch: -20, y: -.1 }, 'io'], [1.35, { ...SMILE, yaw: 12, pitch: 8 }, 'back'],
        [1.75, { ...SMILE, yaw: 12, pitch: 8 }], [2, { yaw: 12, pitch: 6 }, 'io'], [2.6, { yaw: 12, pitch: 6 }],
      ],
    },
    disagree: {
      label: '摇头', group: 'mood', dur: 2.6, blinks: [],
      keys: [
        [0, { yaw: 0, pitch: 5 }], [.25, { ...SLIT, yaw: -32, pitch: 2, roll: 4 }, 'sine'], [.6, { ...SLIT, yaw: 32, pitch: 2, roll: -4 }, 'sine'],
        [.95, { ...SLIT, yaw: -30, pitch: 0, roll: 4 }, 'sine'], [1.3, { ...SLIT, yaw: 26, pitch: -2, roll: -3 }, 'sine'],
        [1.6, { ...SLIT, yaw: 0, pitch: -6 }, 'sine'], [2, { ...SLIT, yaw: 0, pitch: -6 }], [2.3, { yaw: 0, pitch: 5 }, 'back'], [2.6, { yaw: 0, pitch: 5 }],
      ],
    },
    curious: {
      label: '好奇', group: 'mood', dur: 4, blinks: [1.95],
      keys: [
        [0, { yaw: -12, pitch: 6 }], [.4, { ...TALL, yaw: 26, pitch: 14, roll: -20, s: 1.08, zL: 1.15, zR: .8 }, 'back'],
        [1.7, { ...TALL, yaw: 28, pitch: 15, roll: -22, s: 1.08, zL: 1.15, zR: .8 }, 'sine'],
        [2.15, { ...TALL, yaw: -26, pitch: -8, roll: 18, s: 1.08, zL: .8, zR: 1.15 }, 'back'],
        [3.2, { ...TALL, yaw: -28, pitch: -10, roll: 20, s: 1.08, zL: .8, zR: 1.15 }, 'sine'],
        [3.6, { yaw: -12, pitch: 6 }, 'back'], [4, { yaw: -12, pitch: 6 }],
      ],
    },
    excited: {
      label: '兴奋', group: 'mood', dur: 2.4, blinks: [],
      keys: [
        [0, { ...BIG, yaw: -10, pitch: 6 }], [.2, { ...WIDE, yaw: -14, pitch: -4, sq: .82, y: -.18 }, 'sine'],
        [.45, { ...TALL, yaw: -4, pitch: 14, sq: 1.1, y: .28, roll: 8 }, 'out'], [.7, { ...WIDE, yaw: 10, pitch: -2, sq: .82, y: -.18 }, 'in'],
        [.95, { ...TALL, yaw: 4, pitch: 14, sq: 1.1, y: .28, roll: -8 }, 'out'], [1.2, { ...WIDE, yaw: -14, pitch: -2, sq: .8, y: -.18 }, 'in'],
        [1.65, { ...SMILE, yaw: 180, pitch: 10, sq: 1.06, y: .28 }, 'sine'], [2, { ...SMILE, yaw: 350, pitch: 4, sq: .88, y: -.12 }, 'sine'],
        [2.4, { ...BIG, yaw: 350, pitch: 6 }, 'back'],
      ],
    },
    shy: {
      label: '害羞', group: 'mood', dur: 4, blinks: [2.5],
      keys: [
        [0, { ...SMALL, yaw: 26, pitch: -16, roll: 9, s: .92 }], [.9, { ...SMALL, yaw: 30, pitch: -18, roll: 11, s: .9 }, 'sine'],
        [1.2, { ...SMALL, yaw: -4, pitch: 2, roll: 7, s: .92, ey: -.02 }, 'back'], [1.7, { ...SMALL, yaw: -4, pitch: 2, roll: 7, s: .92, ey: -.02 }],
        [2, { ...SMILE, w: .15, yaw: 26, pitch: -16, roll: 10, s: .9 }, 'io'], [2.3, { ...SMILE, w: .15, yaw: 20, pitch: -16, roll: 13, s: .9 }, 'sine'],
        [2.6, { ...SMILE, w: .15, yaw: 30, pitch: -16, roll: 7, s: .9 }, 'sine'], [2.9, { ...SMILE, w: .15, yaw: 20, pitch: -16, roll: 13, s: .9 }, 'sine'],
        [3.4, { ...SMALL, yaw: 26, pitch: -16, roll: 9, s: .92 }, 'io'], [4, { ...SMALL, yaw: 26, pitch: -16, roll: 9, s: .92 }],
      ],
    },
    angry: {
      label: '生气', group: 'mood', dur: 3, blinks: [],
      keys: (() => {
        const a = { w: .25, h: .13, tilt: 24, pitch: -6 };
        return [
          [0, { yaw: 0, pitch: 2 }], [.3, { ...a, yaw: 0, sq: .88, y: -.12, s: 1.04 }, 'back'],
          [1.5, { ...a, yaw: 0, sq: .86, y: -.14, s: 1.06 }], [1.75, { ...a, yaw: 0, pitch: -14, sq: 1.08, y: .16, h: .09 }, 'out'],
          [1.95, { ...a, yaw: 0, pitch: -10, sq: .84, y: -.18 }, 'in'], [2.5, { ...a, yaw: 0, sq: .95, y: -.05 }, 'back'], [3, { yaw: 0, pitch: 2 }, 'io'],
        ];
      })(),
      live: (p, t) => { if (t > .3 && t < 1.5) { const k = Math.sin((t - .3) / 1.2 * Math.PI); p.x += .035 * k * wave(t, .1); p.roll += 2.5 * k * wave(t, .14); } },
    },
    sad: {
      label: '难过', group: 'mood', dur: 4.4, blinks: [2.3],
      keys: [
        [0, { w: .2, h: .17, tilt: -22, yaw: -14, pitch: -14, roll: 6, y: -.1, sq: .95 }],
        [1.4, { w: .2, h: .14, tilt: -26, yaw: -18, pitch: -20, roll: 9, y: -.16, sq: .91 }, 'sine'],
        [2.1, { w: .2, h: .21, tilt: -20, yaw: 12, pitch: 6, roll: -5, y: -.08, sq: .97 }, 'io'],
        [2.9, { w: .2, h: .21, tilt: -20, yaw: 14, pitch: 6, roll: -6, y: -.08, sq: .97 }],
        [4.4, { w: .2, h: .17, tilt: -22, yaw: -14, pitch: -14, roll: 6, y: -.1, sq: .95 }, 'io'],
      ],
    },
    dizzy: {
      label: '晕', group: 'mood', dur: 3.2, blinks: [],
      keys: [[0, {}], [3.2, {}]],
      live: (p, t) => {
        const a = t / 1.6 * Math.PI * 2, b = t / 3.2 * Math.PI * 2;
        p.yaw = 22 * Math.sin(a); p.pitch = 14 * Math.cos(a); p.roll = 16 * Math.sin(b) + 6 * Math.cos(a);
        p.x = .1 * Math.sin(b); p.zL = 1 + .38 * Math.sin(a); p.zR = 1 - .38 * Math.sin(a);
        p.oL = .75 + .25 * Math.cos(a); p.oR = .75 - .25 * Math.cos(a); p.sq = 1 + .04 * Math.sin(a * 2);
      },
    },
    smug: {
      label: '得意', group: 'mood', dur: 3.6, blinks: [],
      keys: [
        [0, { yaw: -14, pitch: 6 }], [.45, { ...SLIT, h: .1, yaw: 24, pitch: 16, roll: 10, tilt: 6 }, 'back'],
        [1.3, { ...SLIT, h: .1, yaw: 28, pitch: 18, roll: 12, tilt: 6 }, 'sine'],
        [1.6, { ...SLIT, h: .1, yaw: 28, pitch: 18, roll: 12, tilt: 6, oL: 2.3, y: .06 }, 'back'], [2, { ...SLIT, h: .1, yaw: 28, pitch: 18, roll: 12, tilt: 6, oL: 2.3 }],
        [2.3, { ...SLIT, h: .1, yaw: 26, pitch: 16, roll: 10, tilt: 6 }, 'io'], [2.8, { ...SLIT, h: .1, yaw: 26, pitch: 16, roll: 10, tilt: 6 }],
        [3.3, { yaw: -14, pitch: 6 }, 'back'], [3.6, { yaw: -14, pitch: 6 }],
      ],
    },
    yawn: {
      label: '打哈欠', group: 'mood', dur: 4.2, blinks: [3.75],
      keys: [
        [0, { yaw: 12, pitch: 2 }], [.7, { ...WIDE, h: .1, yaw: 12, pitch: -8, y: -.08, sq: .94 }, 'sine'],
        [1.6, { ...SHUT, bend: 2.4, ey: 0, yaw: 6, pitch: 24, y: .1, sq: 1.13 }, 'io'], [2.3, { ...SHUT, bend: 2.4, ey: 0, yaw: 6, pitch: 26, roll: 5, y: .12, sq: 1.15 }, 'sine'],
        [2.9, { ...SLIT, yaw: 12, pitch: -14, roll: -5, y: -.14, sq: .9 }, 'io'], [3.4, { ...SLIT, yaw: 12, pitch: -12, roll: -5, y: -.12, sq: .92 }],
        [3.9, { yaw: 12, pitch: 2 }, 'io'], [4.2, { yaw: 12, pitch: 2 }],
      ],
    },
    focus: {
      label: '专注', group: 'mood', dur: 4, blinks: [3.3],
      keys: [
        [0, { yaw: 0, pitch: 4 }], [.4, { w: .13, h: .28, gap: .24, yaw: 0, pitch: -4, s: 1.12 }, 'back'],
        [.9, { w: .13, h: .28, gap: .24, yaw: -13, pitch: -6, s: 1.12 }, 'io'], [1.4, { w: .13, h: .28, gap: .24, yaw: 13, pitch: -6, s: 1.12 }, 'io'],
        [1.9, { w: .13, h: .28, gap: .24, yaw: 0, pitch: -12, s: 1.14 }, 'io'], [2.2, { w: .19, h: .07, gap: .28, yaw: 0, pitch: -6, s: 1.14 }, 'io'],
        [2.8, { w: .19, h: .07, gap: .28, yaw: 0, pitch: -6, s: 1.14 }], [3.1, { yaw: 0, pitch: 4 }, 'back'], [4, { yaw: 0, pitch: 4 }],
      ],
    },
    peek: {
      label: '偷看', group: 'mood', dur: 4, start: 2.6, blinks: [2.05],
      keys: [
        [0, { ...DOT, yaw: 180, pitch: 0, s: .9 }], [.5, { ...DOT, yaw: 180, pitch: 0, s: .9 }],
        [1, { yaw: 306, pitch: 6, roll: 8, s: .95 }, 'io'], [1.7, { ...TALL, yaw: 308, pitch: 8, roll: 9, s: .95 }, 'sine'],
        [2.3, { yaw: 336, pitch: 8, roll: 4 }, 'back'], [3, { ...TALL, yaw: 338, pitch: 8, roll: 4 }, 'sine'],
        [3.45, { ...DOT, yaw: 180, pitch: 0, s: .9 }, 'io'], [4, { ...DOT, yaw: 180, pitch: 0, s: .9 }],
      ],
    },

    /* ---------- 加载 ---------- */
    'loading-spin': {
      label: '转身', group: 'loading', dur: 2.4, blinks: [2.0],
      keys: [
        [0, { yaw: -18, pitch: 8 }], [.3, { yaw: -32, pitch: 5, sq: .93, y: -.07 }, 'sine'],
        [1.35, { yaw: 350, pitch: 8, sq: 1 }, 'io'], [1.7, { yaw: 342, pitch: 8 }, 'sine'],
        [2.4, { yaw: 342, pitch: 8 }],
      ],
      live: (p, t) => stretch(p, t, .1, 1.6, .58, 1.5),
    },
    'loading-flip': {
      label: '翻跟头', group: 'loading', dur: 2, blinks: [1.72],
      keys: [
        [0, { yaw: 16, pitch: 6 }], [.3, { yaw: 16, pitch: -10, sq: .82, y: -.18 }, 'sine'],
        [.72, { yaw: 16, pitch: 190, sq: 1.05, y: .3 }, 'out'], [1.1, { yaw: 16, pitch: 358, sq: .86, y: -.14 }, 'in'],
        [1.42, { yaw: 16, pitch: 366 }, 'back'], [2, { yaw: 16, pitch: 366 }],
      ],
      live: (p, t) => { stretch(p, t, .05, .45, 1.2, .7); stretch(p, t, .35, 1.3, .62, 1.55); },
    },
    'loading-roll': {
      label: '滚动', group: 'loading', dur: 3.2, blinks: [],
      keys: (() => {
        const k = [[0, { yaw: 14, pitch: 8, y: -.04, sq: .95 }]];
        for (let i = 0; i < 4; i++) {
          k.push([i * .8 + .3, { yaw: 14, pitch: 8, roll: -45 - 90 * i, y: .2 }, 'sine']);
          k.push([i * .8 + .55, { yaw: 14, pitch: 8, roll: -90 - 90 * i, y: -.04, sq: .95 }, 'in']);
          k.push([i * .8 + .8, { yaw: 14, pitch: 8, roll: -90 - 90 * i, y: -.04, sq: i === 3 ? .95 : 1 }, 'out']);
          if (i < 3) k[k.length - 1][1].sq = .95;
        }
        return k;
      })(),
    },
    'loading-orbit': {
      label: '张望', group: 'loading', dur: 2.4, blinks: [],
      keys: [[0, {}], [2.4, {}]],
      live: (p, t) => {
        const a = t / 2.4 * Math.PI * 2;
        p.yaw = 32 * Math.sin(a); p.pitch = 4 + 24 * Math.cos(a); p.roll = -7 * Math.sin(a);
        p.ex = .07 * Math.sin(a); p.ey = .06 * Math.cos(a); p.w = p.h = .2; p.gap = .32;
      },
    },
    'loading-bounce': {
      label: '弹跳', group: 'loading', dur: 1.8, blinks: [],
      keys: [
        [0, { ...WIDE, yaw: -14, pitch: 0, sq: .8, y: -.2 }], [.4, { ...TALL, yaw: 0, pitch: 12, sq: 1.1, y: .3 }, 'out'],
        [.5, { yaw: 2, pitch: 10, y: .32 }, 'sine'], [.9, { ...WIDE, yaw: 14, pitch: 0, sq: .8, y: -.2 }, 'in'],
        [1.3, { ...TALL, yaw: 0, pitch: 12, sq: 1.1, y: .3 }, 'out'], [1.4, { yaw: -2, pitch: 10, y: .32 }, 'sine'],
        [1.8, { ...WIDE, yaw: -14, pitch: 0, sq: .8, y: -.2 }, 'in'],
      ],
    },
    'loading-shrink': {
      label: '缩放', group: 'loading', dur: 3.6, blinks: [3.2],
      keys: [
        [0, { yaw: 12, pitch: 6 }], [.35, { ...BIG, yaw: 12, pitch: 6, s: 1.07 }, 'sine'],
        [.8, { ...DOT, yaw: -28, pitch: 10, roll: 14, s: .62 }, 'io'], [1.35, { ...DOT, yaw: -20, pitch: -16, roll: -12, s: .6 }, 'sine'],
        [1.8, { ...DOT, yaw: 26, pitch: -10, roll: -16, s: .62 }, 'sine'], [2.1, { ...DOT, yaw: 26, pitch: 16, roll: -6, s: .64 }, 'sine'],
        [2.5, { ...TALL, yaw: 26, pitch: 18, roll: -20, s: 1.08 }, 'back'], [2.8, { ...TALL, yaw: 24, pitch: 16, roll: -18, s: 1.05 }, 'sine'],
        [3.1, { yaw: 12, pitch: 6 }, 'io'], [3.6, { yaw: 12, pitch: 6 }],
      ],
    },
    'loading-scan': {
      label: '扫视', group: 'loading', dur: 3.2, blinks: [1.5, 3.05],
      keys: [
        [0, { yaw: -34, pitch: 12 }], [.25, { ...TALL, yaw: -34, pitch: 12 }, 'sine'], [1.15, { ...TALL, yaw: 34, pitch: 12 }, 'sine'],
        [1.35, { yaw: 34, pitch: 12 }, 'sine'], [1.65, { ...WIDE, yaw: -34, pitch: -14 }, 'io'],
        [1.85, { ...TALL, yaw: -34, pitch: -14 }, 'sine'], [2.7, { ...TALL, yaw: 34, pitch: -14 }, 'sine'],
        [2.9, { yaw: 34, pitch: -14 }, 'sine'], [3.2, { yaw: -34, pitch: 12 }, 'io'],
      ],
    },
    'loading-twist': {
      label: '拧转', group: 'loading', dur: 2.8, blinks: [2.45],
      keys: [
        [0, { yaw: 14, pitch: 8 }], [.45, { ...TALL, yaw: 34, pitch: 20, roll: -26, s: 1.04 }, 'sine'],
        [.75, { ...TALL, yaw: 38, pitch: 22, roll: -30, s: 1.05 }, 'sine'],
        [1.6, { ...WIDE, yaw: -346, pitch: 4, roll: 8, sq: .94 }, 'io'], [1.95, { yaw: -346, pitch: 8 }, 'back'], [2.8, { yaw: -346, pitch: 8 }],
      ],
    },
    'loading-sway': {
      label: '摇摆', group: 'loading', dur: 2.4, blinks: [],
      keys: [[0, {}], [2.4, {}]],
      live: (p, t) => {
        const a = wave(t, 2.4), f = Math.abs(a);
        p.roll = -24 * a; p.x = .2 * a; p.yaw = 16 * a; p.pitch = 5 + 5 * f; p.y = .1 * (1 - f) - .05;
        p.w = .235 - .07 * f; p.h = .235 + .1 * f; p.zL = 1 - .18 * a; p.zR = 1 + .18 * a;
      },
    },
    'loading-nod': {
      label: '打盹', group: 'loading', dur: 3.6, blinks: [2.95, 3.2],
      keys: [
        [0, { yaw: 14, pitch: 6 }], [.8, { ...SLIT, h: .12, yaw: 14, pitch: -8, roll: -4, y: -.05 }, 'sine'], [1.1, { ...SLIT, h: .15, yaw: 14, pitch: -2, roll: -3 }, 'sine'],
        [2, { ...SHUT, yaw: 14, pitch: -26, roll: -10, y: -.16, sq: .94 }, 'sine'], [2.25, { ...SHUT, yaw: 14, pitch: -28, roll: -11, y: -.17, sq: .93 }],
        [2.45, { ...BIG, yaw: 10, pitch: 16, y: .2, sq: 1.08 }, 'out'], [2.75, { ...BIG, yaw: 14, pitch: 6 }, 'back'], [3.1, { yaw: 14, pitch: 6 }, 'io'], [3.6, { yaw: 14, pitch: 6 }],
      ],
    },
  };

  /* 平面款专用：复刻 vibe-coding 开屏的描边动画，并补上收笔使其可循环 */
  X['loading-draw'] = {
    label: '描边', group: 'loading', skin: 'flat', dur: 3.6, still: 1.8, blinks: [1.5, 1.8],
    keys: [
      [0, { dS: 0, dE: 0 }], [1.1, { dS: 0, dE: 1 }, 'out'], [2.6, { dS: 0, dE: 1 }], [3.6, { dS: 1, dE: 1 }, 'io'],
    ],
    live: (p, t) => { p.y += .06 * wave(t, 3.6); },
  };

  function sample(name, t) {
    const x = X[name] || X.idle, ks = x.keys;
    t = (((t + (x.start || 0)) % x.dur) + x.dur) % x.dur; // start：从中途开始，保证首帧有表情
    let i = 1; while (i < ks.length - 1 && t > ks[i][0]) i++;
    const a = ks[i - 1], b = ks[i];
    const k = E[b[2] || 'linear'](Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
    const A = { ...BASE, ...a[1] }, B = { ...BASE, ...b[1] }, p = {};
    for (const q of KEYS) p[q] = A[q] + (B[q] - A[q]) * k;
    p.glow = .72 + .28 * wave(t, x.dur);
    if (x.live) x.live(p, t);
    for (const at of x.blinks) {
      const d = Math.abs(t - at) / .11;
      if (d < 1) { const o = .1 + .9 * E.sine(d); p.oL *= o; p.oR *= o; }
    }
    return p;
  }

  /* ---------- 配色：light/dark 指页面背景 ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const SKINS = {
    solid: {
      light: { lo: '#050706', mid: '#111513', hi: '#39423d', eye: '#20e47c', line: '#111513', lw: 0, glow: .16, shadow: '#16251d', sa: .26 },
      dark: { lo: '#9fb0a6', mid: '#dfe7e1', hi: '#ffffff', eye: '#09b96b', line: '#ffffff', lw: 0, glow: 0, shadow: '#20e47c', sa: .13 },
    },
    line: {
      light: { lo: '#cfdad2', mid: '#eef3ef', hi: '#ffffff', eye: '#09b96b', line: '#16251d', lw: .085, glow: 0, shadow: '#16251d', sa: .16 },
      dark: { lo: '#0a0c0b', mid: '#161a18', hi: '#3a433e', eye: '#20e47c', line: '#f5f6f2', lw: .085, glow: .16, shadow: '#20e47c', sa: .1 },
    },
    // 与网站开屏 SVG 同值：线宽 17/163，框内透明
    flat: {
      light: { mid: null, eye: '#09b96b', line: '#16251d', lw: .104 },
      dark: { mid: null, eye: '#09b96b', line: '#f5f6f2', lw: .104 },
    },
  };

  const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform mat3 uRot; uniform vec3 uPos; uniform vec3 uScl;
uniform vec4 uEye;   // w h gap tilt
uniform vec4 uEye2;  // ex ey bend glow
uniform vec4 uOpen;  // oL oR zL zR
uniform vec3 uLo,uMid,uHi,uEyeC,uLine,uSh; uniform vec2 uP; // lw, shadowAlpha
out vec4 o;
const float R=.48, F=.52, VIEW=1.78, CAM=7.;
float sd(vec3 p){ vec3 q=abs(p)-F; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-R; }
vec3 loc(vec3 p){ return (transpose(uRot)*((p-uPos)/uScl)); }
float mapd(vec3 p){ return sd(loc(p))*min(uScl.x,uScl.y); }
// 把立方体表面摊平：正面是平面坐标，越过圆角后按弧长继续，眼睛因此会贴着棱弯过去
vec2 unroll(vec3 p){
  vec3 c=clamp(p,-F,F), q=p-c, n=q/max(length(q),1e-4);
  vec2 a=vec2(atan(q.x,length(q.yz)),atan(q.y,length(q.xz)));
  return c.xy+R*a+n.xy*(F-c.z);
}
float eye(vec2 p,float sg){
  float op=sg<0.?uOpen.x:uOpen.y, z=sg<0.?uOpen.z:uOpen.w;
  p-=vec2(sg*uEye.z,0.)+uEye2.xy;
  float a=uEye.w*sg, c=cos(a), s=sin(a); p=mat2(c,-s,s,c)*p;
  vec2 p0=p; float k=uEye2.z, x=clamp(p.x,-uEye.x,uEye.x);
  p.y+=k*(x*x-uEye.x*uEye.x*.5);
  vec2 b=vec2(uEye.x,max(uEye.y*op,.045))*z;
  float r=min(b.x,b.y); vec2 q=abs(p)-b+r;
  float box=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
  // 弯眼：沿抛物线取折线求真实距离，得到等粗、圆头的笔画
  float arc=1e3;
  if(abs(k)>.01){
    float m=uEye.x; vec2 a0=vec2(-m,-k*m*m*.5);
    for(int i=1;i<=12;i++){ float x1=m*(float(i)/6.-1.); vec2 b0=vec2(x1,-k*(x1*x1-m*m*.5)), pa=p0-a0, ba=b0-a0;
      arc=min(arc,length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))); a0=b0; }
    arc-=uEye.y;
  }
  return abs(k)>.01?mix(box,arc,clamp(abs(k),0.,1.)):box;
}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y*VIEW;
  float px=2.*VIEW/uRes.y;
  vec3 ro=vec3(0,0,CAM), rd=normalize(vec3(uv,-CAM));
  // 地面柔影：跳得越高越淡越窄
  float lift=clamp(uPos.y+.1,0.,1.);
  vec2 g=vec2(uv.x-uPos.x,uv.y+1.47)/vec2((.8-lift*.35)*uScl.x,.1);
  float sh=exp(-dot(g,g))*uP.y*(1.-lift*1.2);
  vec4 col=vec4(uSh*sh,sh);
  float t=CAM-2.2, md=1e3; bool hit=false;
  for(int i=0;i<72;i++){
    float d=mapd(ro+rd*t); md=min(md,d);
    if(d<.0008){hit=true;break;}
    t+=d*.9; if(t>CAM+2.2)break;
  }
  if(uP.x>0.){ float a=1.-smoothstep(uP.x-px*.5,uP.x+px*.5,md); col=mix(col,vec4(uLine,1.),a); }
  float cov=hit?1.:1.-smoothstep(0.,px,md);
  // 未命中的边缘像素也着色，用最近点近似，得到平滑轮廓
  if(cov>0.){
    vec3 p=ro+rd*t; if(!hit) p=ro+rd*(CAM-.0);
    vec2 e=vec2(.002,0);
    vec3 n=normalize(vec3(mapd(p+e.xyy)-mapd(p-e.xyy),mapd(p+e.yxy)-mapd(p-e.yxy),mapd(p+e.yyx)-mapd(p-e.yyx)));
    float l=dot(n,normalize(vec3(-.42,.78,.46)));
    vec3 c=mix(uMid,uHi,smoothstep(.35,1.,l)); c=mix(c,uLo,smoothstep(.3,-.55,l));
    float sp=pow(max(dot(reflect(rd,n),normalize(vec3(-.4,.75,.55))),0.),18.);
    c=mix(c,uHi,sp*.35);
    if(hit){
      vec3 q=loc(p); vec2 u=unroll(q);
      float d=min(eye(u,-1.),eye(u,1.)), w=clamp(fwidth(d),px*.6,px*5.);
      float on=smoothstep(-.35,-.1,q.z);
      c=mix(c,uEyeC,exp(-max(d,0.)*9.)*uEye2.w*on);
      c=mix(c,uEyeC,(1.-smoothstep(-w*.5,w*.5,d))*on);
    }
    col=mix(col,vec4(c,1.),cov);
  }
  o=col;
}`;
  const VERT = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;

  /* 全页共用一个 WebGL 上下文，再拷贝到各自的 2D canvas，数量不受浏览器上下文上限限制 */
  let R = null;
  function renderer() {
    if (R) return R;
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return (R = { gl: null });
    const make = () => {
      const pr = gl.createProgram();
      for (const [ty, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
        const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
      }
      gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindVertexArray(gl.createVertexArray());
      R.u = new Proxy({}, { get: (c, n) => n in c ? c[n] : (c[n] = gl.getUniformLocation(pr, n)) });
    };
    R = { cv, gl };
    cv.addEventListener('webglcontextlost', e => e.preventDefault());
    cv.addEventListener('webglcontextrestored', make);
    make();
    return R;
  }

  function rotation(yaw, pitch, roll) {
    const d = Math.PI / 180, y = yaw * d, x = -pitch * d, z = roll * d;
    const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z);
    // Ry * Rx * Rz，列主序
    return [
      cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
      -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
      sy * cx, -sx, cy * cx,
    ];
  }

  function draw(canvas, p, theme, skin, o = {}) {
    const w = canvas.width, h = canvas.height, c2 = canvas.getContext('2d');
    if (!w || !h) return;
    // 眼睛先收细再弯曲，避免大眼变笑眼的中途糊成一团
    const thin = Math.min(1, Math.max(0, (.17 - p.h) / .09)), bend = p.bend * thin;
    p = { ...p, bend, w: p.w - Math.max(0, p.h - .062) * Math.min(1, Math.abs(bend)) };
    const c = { ...(SKINS[skin] || SKINS.solid)[theme === 'dark' ? 'dark' : 'light'], ...o.colors };
    c2.clearRect(0, 0, w, h);
    if (skin === 'flat') return flat(c2, w, h, p, c);
    const r = renderer(), gl = r.gl;
    if (!gl) return flat(c2, w, h, p, c);
    if (r.cv.width < w || r.cv.height < h) { r.cv.width = Math.max(r.cv.width, w); r.cv.height = Math.max(r.cv.height, h); }
    const u = r.u, k = p.s * (c.lw ? .95 : 1), wide = 1 / Math.sqrt(p.sq);
    const eye = rgb(c.eye), warn = rgb('#ff7a45');
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.uRes, w, h);
    gl.uniformMatrix3fv(u.uRot, false, rotation(p.yaw, p.pitch, p.roll));
    gl.uniform3f(u.uPos, p.x, p.y, 0);
    gl.uniform3f(u.uScl, k * wide, k * p.sq, k * wide);
    gl.uniform4f(u.uEye, p.w, p.h, p.gap, p.tilt * Math.PI / 180);
    gl.uniform4f(u.uEye2, p.ex, p.ey, p.bend, c.glow * Math.max(0, 1 - Math.abs(p.bend) / 2));
    gl.uniform4f(u.uOpen, p.oL, p.oR, p.zL, p.zR);
    gl.uniform3fv(u.uLo, rgb(c.lo)); gl.uniform3fv(u.uMid, rgb(c.mid)); gl.uniform3fv(u.uHi, rgb(c.hi));
    gl.uniform3fv(u.uEyeC, eye.map((v, i) => v + (warn[i] - v) * p.warn));
    gl.uniform3fv(u.uLine, rgb(c.line)); gl.uniform3fv(u.uSh, rgb(c.shadow));
    gl.uniform2f(u.uP, c.lw, c.sa * (o.shadow ?? 1));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    c2.drawImage(r.cv, 0, r.cv.height - h, w, h, 0, 0, w, h);
  }

  /* 平面款（也是没有 WebGL2 时的后备）：圆角方框不转，转头变成眼睛在框内滑动，
   * 转满半圈时眼睛正好滑出框外，再从另一侧进来 */
  function flat(g, w, h, p, c) {
    const k = h / 3.56, D = Math.PI / 180, r = .478;
    const turn = a => { a -= 360 * Math.round(a / 360); return a / 100 * (.8 + .2 * Math.abs(a) / 180); }; // 180° → 1.8，超出框外
    const mixHex = (a, b, m) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(255 * (v + (B[i] - v) * m))).join()})`; };
    const eye = mixHex(c.eye, '#ff7a45', p.warn);
    const box = () => { g.beginPath(); g.roundRect(-1, -1, 2, 2, r); };
    g.save();
    g.translate(w / 2, h / 2); g.scale(k, k);
    const cx = p.x + .07 * Math.sin(p.yaw * D), cy = -p.y - .05 * Math.sin(p.pitch * D);
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 1.5), a = p.glow * (1 - p.warn);
    for (const [at, v] of [[0, .16], [.35, .1], [.65, .035], [1, 0]]) gr.addColorStop(at, `rgba(32,228,124,${v * a})`);
    g.fillStyle = gr; g.fillRect(-1.78, -1.78, 3.56, 3.56);
    g.translate(cx, cy); g.rotate(-p.roll * D);
    g.scale(p.s / Math.sqrt(p.sq), p.s * p.sq);
    if (c.mid) { box(); g.fillStyle = c.mid; g.fill(); }
    g.save(); box(); g.clip();
    g.fillStyle = g.strokeStyle = eye; g.lineCap = g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const z = s < 0 ? p.zL : p.zR, eh = Math.max(p.h * (s < 0 ? p.oL : p.oR), .045);
      g.save();
      g.translate(s * p.gap - p.ex + turn(p.yaw), p.ey - turn(p.pitch));
      g.rotate(-p.tilt * s * D); g.scale(z, z); g.beginPath();
      if (Math.abs(p.bend) > .3) {
        const m = Math.max(.01, p.w - eh * Math.max(0, 1 - Math.abs(p.bend)));
        for (let i = 0; i <= 16; i++) { const x = m * (i / 8 - 1); g.lineTo(x, p.bend * (x * x - m * m / 2)); }
        g.lineWidth = eh * 2; g.stroke();
      } else { g.roundRect(-p.w, -eh, p.w * 2, eh * 2, Math.min(p.w, eh)); g.fill(); }
      g.restore();
    }
    g.restore();
    const len = p.dE - p.dS;
    if (c.lw && len > .002) {
      const P = 8 * (1 - r) + 2 * Math.PI * r;
      if (len < .999) { g.setLineDash([len * P, P * 2]); g.lineDashOffset = -p.dS * P; g.lineCap = 'round'; }
      box(); g.strokeStyle = c.line; g.lineWidth = c.lw; g.stroke();
    }
    g.restore();
  }

  /* ---------- 自定义元素 ---------- */
  const live = new Set();
  let raf = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const osDark = matchMedia('(prefers-color-scheme: dark)');
  function tick(ms) {
    raf = 0;
    for (const el of live) el._frame(ms / 1000);
    if (live.size) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && live.size) raf = requestAnimationFrame(tick); };

  class MaxBot extends HTMLElement {
    static get observedAttributes() { return ['expression']; }
    connectedCallback() {
      if (!this._cv) {
        const s = this.attachShadow({ mode: 'open' });
        s.innerHTML = '<style>:host{display:inline-block;width:160px;aspect-ratio:1;line-height:0}canvas{width:100%;height:100%;display:block}</style><canvas aria-hidden="true"></canvas>';
        this._cv = s.querySelector('canvas');
        this._look = { x: 0, y: 0, tx: 0, ty: 0 };
      }
      if (!this.hasAttribute('role')) this.setAttribute('role', 'img');
      this._aria();
      this._io = new IntersectionObserver(([e]) => { e.isIntersecting ? live.add(this) : live.delete(this); wake(); });
      this._io.observe(this);
      this._frame(performance.now() / 1000); // 先画第一帧，不等观察器回调
      live.add(this); wake();
      this._mv = e => {
        if (!this.hasAttribute('follow')) return;
        const b = this.getBoundingClientRect(), f = v => Math.max(-1, Math.min(1, v));
        this._look.tx = f((e.clientX - b.left - b.width / 2) / (innerWidth / 2));
        this._look.ty = f((b.top + b.height / 2 - e.clientY) / (innerHeight / 2));
      };
      addEventListener('pointermove', this._mv, { passive: true });
    }
    disconnectedCallback() { this._io.disconnect(); live.delete(this); removeEventListener('pointermove', this._mv); }
    attributeChangedCallback(n, a, b) { if (a !== b && this._last) { this._from = this._last; this._t0 = null; } if (this._cv) this._aria(); }
    _aria() { const x = X[this.expression]; if (!this.hasAttribute('aria-label') || this._auto) { this._auto = true; this.setAttribute('aria-label', 'MaxBot ' + (x.group === 'loading' ? '加载中' : x.label)); } }
    get expression() { const n = this.getAttribute('expression'); return n === 'loading' ? 'loading-spin' : X[n] ? n : 'idle'; }
    set expression(v) { this.setAttribute('expression', v); }
    _theme() {
      const v = this.getAttribute('theme');
      if (v === 'light' || v === 'dark') return v;
      const r = document.documentElement, d = r.dataset.theme;
      if (d === 'light' || r.classList.contains('light')) return 'light';
      if (d === 'dark' || r.classList.contains('dark')) return 'dark';
      return osDark.matches ? 'dark' : 'light';
    }
    _frame(now) {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(this.clientWidth * dpr), h = Math.round(this.clientHeight * dpr);
      if (!w || !h) return;
      if (this._cv.width !== w || this._cv.height !== h) { this._cv.width = w; this._cv.height = h; }
      const name = this.expression;
      if (this._t0 == null) this._t0 = now;
      const t = Math.max(0, now - this._t0);
      // 减弱动态效果：停在代表姿势，不旋转不跳动
      const p = sample(name, calm.matches ? X[name].still || 0 : t);
      if (this._from) {
        const k = calm.matches ? 1 : Math.min(1, t / .4), e = E.io(k), f = this._from;
        for (const q of KEYS) {
          let a = f[q];
          if (q === 'yaw' || q === 'pitch' || q === 'roll') a -= 360 * Math.round((a - p[q]) / 360);
          p[q] = a + (p[q] - a) * e;
        }
        if (k === 1) this._from = null;
      }
      this._last = { ...p };
      if (this.hasAttribute('follow') && !calm.matches) {
        const l = this._look; l.x += (l.tx - l.x) * .12; l.y += (l.ty - l.y) * .12;
        p.yaw += l.x * 30; p.pitch += l.y * 24;
      }
      draw(this._cv, p, this._theme(), this.getAttribute('skin') || 'solid');
    }
  }
  if (!customElements.get('max-bot')) customElements.define('max-bot', MaxBot);

  window.MaxBot = {
    expressions: Object.entries(X).map(([name, x]) => ({ name, label: x.label, group: x.group, duration: x.dur, skin: x.skin })),
    pose: sample,
    base: BASE,
    // 画任意姿态：colors 可覆盖配色，shadow 为 0–1
    renderPose(canvas, pose, { theme = 'light', skin = 'solid', colors, shadow } = {}) { draw(canvas, { ...BASE, ...pose }, theme, skin, { colors, shadow }); },
    renderFrame(canvas, { expression = 'idle', t = 0, theme = 'light', skin = 'solid', glow = true } = {}) {
      const p = sample(expression, t); if (!glow) p.glow = 0; // glow 只影响平面款
      draw(canvas, p, theme, skin);
    },
  };
})();
