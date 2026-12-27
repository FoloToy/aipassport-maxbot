// AI Passport 实机渲染：官方正反面图贴在有厚度的机身上，屏幕和面板图标可实时绘制。
// 坐标用正面图的像素（1210×1862）；尺寸比例按 61×96×8.32 mm。
(() => {
const TW = 1210, TH = 1862, ZH = 76, D = 3800, LOGO = { x: 205.4, y: 1662.6, half: 40.4 };
const SCREEN = [248, 280, 825, 1046], PANEL = [140, 1600, 860, 1726];
const VS = `#version 300 es
uniform vec4 uRect; uniform mat3 uR; uniform vec4 uPos; uniform vec2 uRes; uniform float uZ; out vec2 v; out vec2 px;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); v=c; vec2 t=mix(uRect.xy,uRect.zw,c); px=t;
 vec3 P=uR*vec3(t.x-605.,931.-t.y,uZ); float w=(${D}.-P.z)/${D}.;
 vec2 n=vec2(uPos.x*2./uRes.x-1.,1.-uPos.y*2./uRes.y); gl_Position=vec4(n*w+P.xy*uPos.z*2./uRes,0.,w); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; in vec2 px; uniform sampler2D uT; uniform int uMode; uniform float uK,uSheen,uLight,uA; out vec4 o;
void main(){ vec4 c=texture(uT,v);
 if(uMode==1){ float e=.3+.62*pow(abs(uK*2.-1.),2.); c=vec4(vec3(e)*vec3(.95,1.,.97),1.)*c.a*.5; }
 if(uMode==0){ float b=px.x+px.y*.42-uSheen; c.rgb+=c.a*(.2*exp(-b*b/26000.)+.09*exp(-pow(b-330.,2.)/5200.)); }
 if(uMode!=2) c.rgb*=uLight; o=c*uA; }`;
let gl, cv, u, tex = {}, last = {};
function init(front, back) {
  cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080;
  gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  u = Object.fromEntries(['uRect', 'uR', 'uPos', 'uRes', 'uZ', 'uMode', 'uK', 'uSheen', 'uLight', 'uA'].map(n => [n, gl.getUniformLocation(p, n)]));
  gl.uniform2f(u.uRes, 1920, 1080); upload('front', front); upload('back', back);
}
function upload(id, src) {
  if (!tex[id]) tex[id] = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex[id]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
}
function rot(yaw, pitch, roll) {
  const d = Math.PI / 180, y = yaw * d, x = -pitch * d, z = roll * d, [cy, sy, cx, sx, cz, sz] = [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x), Math.cos(z), Math.sin(z)];
  return [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx];
}
// 机身上某点落在画面哪里、放大多少
function project(o, x, y, z = ZH) {
  const m = rot(o.yaw || 0, o.pitch || 0, o.roll || 0), X = x - 605, Y = 931 - y, P = [0, 1, 2].map(i => m[i] * X + m[3 + i] * Y + m[6 + i] * z), k = D / (D - P[2]) * o.s;
  return { x: o.x + P[0] * k, y: o.y - P[1] * k, s: k };
}
// 让机身上的点 (ax, ay) 正好落在画面 (x, y)
function pin(o, ax, ay) { const p = project(o, ax, ay); return { ...o, x: 2 * o.x - p.x, y: 2 * o.y - p.y }; }
const logoSpot = o => { const p = project(o, LOGO.x, LOGO.y); return { ...p, size: LOGO.half * 3.56 * p.s }; };

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const face = mk(512, 512), scr = mk(577, 766), pan = mk(720 * 5, 126 * 5);
function paintScreen(s = {}) {
  const g = scr.getContext('2d'); g.clearRect(0, 0, 577, 766); g.save(); g.beginPath(); g.roundRect(0, 0, 577, 766, 58); g.clip();
  g.fillStyle = s.bg || '#07110c'; g.fillRect(0, 0, 577, 766);
  if (s.pose) {
    if (!s.bg) { const q = g.createRadialGradient(288, 383, 0, 288, 383, 420); q.addColorStop(0, 'rgba(32,228,124,.3)'); q.addColorStop(1, 'rgba(32,228,124,0)'); g.fillStyle = q; g.fillRect(0, 0, 577, 766); }
    MaxBot.renderPose(face, { ...s.pose, glow: 0 }, { theme: 'dark', skin: 'flat', colors: { lw: .12, eye: '#20e47c', ...s.colors } });
    g.globalAlpha = s.a ?? 1; g.drawImage(face, 288 - 360, 383 - 360, 720, 720);
  }
  g.restore();
}
// logo: 姿态或 null（空位）；slot: 空位的绿色虚线亮度；word: 标语亮度
function paintPanel({ logo, slot = 0, word = 1 }) {
  const g = pan.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pan.width, pan.height); g.setTransform(5, 0, 0, 5, -PANEL[0] * 5, -PANEL[1] * 5);
  const { x, y, half } = LOGO;
  if (slot) { g.save(); g.globalAlpha = slot; const q = g.createRadialGradient(x, y, 0, x, y, 62); q.addColorStop(0, 'rgba(32,228,124,.55)'); q.addColorStop(1, 'rgba(32,228,124,0)'); g.fillStyle = q; g.fillRect(x - 62, y - 62, 124, 124); g.strokeStyle = '#20e47c'; g.lineWidth = 3; g.setLineDash([9, 7]); g.beginPath(); g.roundRect(x - half, y - half, 2 * half, 2 * half, 19); g.stroke(); g.restore(); }
  if (logo) { const S = 768, c = paintPanel.c ||= mk(S, S), sz = half * 3.56; MaxBot.renderPose(c, { ...logo, glow: 0 }, { theme: 'dark', skin: 'flat', colors: { lw: .2, line: '#ffffff', eye: logo.lit ? '#20e47c' : '#45c794' } }); g.drawImage(c, x - sz / 2, y - sz / 2, sz, sz); }
  g.globalAlpha = word; g.fillStyle = '#fff'; g.font = '42px SourceSans'; const w = g.measureText('The Open Wearable AI Passport').width; g.save(); g.translate(274, 1677); g.scale(554 / w, 1); g.fillText('The Open Wearable AI Passport', 0, 0); g.restore(); g.globalAlpha = 1;
}
function quad(id, r, z, mode, k = 0) { gl.bindTexture(gl.TEXTURE_2D, tex[id]); gl.uniform4f(u.uRect, ...r); gl.uniform1f(u.uZ, z); gl.uniform1i(u.uMode, mode); gl.uniform1f(u.uK, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
// 可一次画多台；key 相同的屏幕/面板复用上一次的贴图
function draw(g, list) {
  gl.viewport(0, 0, 1920, 1080); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  for (const o of [].concat(list)) {
    const m = rot(o.yaw || 0, o.pitch || 0, o.roll || 0), n = o.layers || 26, Zc = m[2] * (o.x - 960) * 0 + m[8], front = Zc > 0;
    const ks = o.key && 's' + o.key, kp = o.key && 'p' + o.key;
    if (front) { if (!ks || last.s !== ks) { paintScreen(o.screen); upload('s', scr); last.s = ks; } if (!kp || last.p !== kp) { paintPanel(o.panel || { logo: MaxBot.base }); upload('p', pan); last.p = kp; } }
    gl.uniformMatrix3fv(u.uR, false, m); gl.uniform4f(u.uPos, o.x, o.y, o.s, 0); gl.uniform1f(u.uA, o.alpha ?? 1);
    gl.uniform1f(u.uSheen, o.sheen ?? 700 + (o.yaw || 0) * 34 + (o.pitch || 0) * 20); gl.uniform1f(u.uLight, (o.light ?? 1) * (.62 + .43 * Math.abs(m[8])));
    const all = [0, 0, TW, TH], rev = [TW, 0, 0, TH];
    if (front) quad('back', rev, -ZH, 0); else quad('front', all, ZH, 0);
    for (let i = 0; i < n; i++) { const k = front ? i / (n - 1) : 1 - i / (n - 1); quad('front', all, (k * 2 - 1) * ZH, 1, k); }
    if (front) { quad('front', all, ZH, 0); quad('s', SCREEN, ZH, 2); quad('p', PANEL, ZH, 2); } else quad('back', rev, -ZH, 0);
  }
  g.drawImage(cv, 0, 0);
}
window.Passport = { init, draw, project, pin, logoSpot, LOGO };
})();
