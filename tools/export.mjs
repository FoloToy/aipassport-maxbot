// 逐帧导出：node tools/export.mjs [名称过滤] [外观]   例：node tools/export.mjs '' flat
// 产出 export/<skin>/<theme>/<name>.webp（480px 透明底）与 .gif（240px 实底，适配设备 240 宽屏幕）
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), FPS = 25, filter = process.argv[2] || '', only = process.argv[3];
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = mkdtempSync(join(tmpdir(), 'maxbot-')), BG = { light: '0xf5f7f4', dark: '0x0c0c0d' };
const page = `<script src="/maxbot.js"></script><script>(async()=>{
const c=document.createElement('canvas');c.width=c.height=480;
try{for(const e of MaxBot.expressions){if(!e.name.includes(${JSON.stringify(filter)}))continue;
for(const skin of ${JSON.stringify(only ? [only] : ['solid', 'line', 'flat'])})for(const theme of ['light','dark']){if(e.skin&&e.skin!==skin)continue;const n=Math.round(e.duration*${FPS});
for(let i=0;i<n;i++){// 平面款的绿光逐帧变化，透明通道压不动：WebP 不带光，GIF 带光
for(const k of skin==='flat'?['a','b']:['a']){MaxBot.renderFrame(c,{expression:e.name,t:i/${FPS},theme,skin,glow:k==='b'});
const b=await new Promise(r=>c.toBlob(r));await fetch('/f?k='+k+'&i='+i,{method:'POST',body:b});}}
await fetch('/end?'+new URLSearchParams({skin,theme,name:e.name,n}),{method:'POST'});}}
await fetch('/done',{method:'POST'});}catch(x){await fetch('/fail',{method:'POST',body:String(x)})}})()</script>`;
let chrome;
const quit = code => { chrome?.kill(); server.close(); setTimeout(() => { rmSync(tmp, { recursive: true, force: true }); process.exit(code); }, 800); };
const server = http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x'), P = u.searchParams, buf = [];
  for await (const d of q) buf.push(d);
  if (u.pathname === '/') return s.setHeader('content-type', 'text/html'), s.end(page);
  if (u.pathname === '/maxbot.js') return s.setHeader('content-type', 'text/javascript'), s.end(readFileSync(join(root, 'src/maxbot.js')));
  if (u.pathname === '/f') writeFileSync(join(tmp, (P.get('k') === 'b' ? 'b' : 'a') + String(+P.get('i')).padStart(4, '0') + '.png'), Buffer.concat(buf));
  if (u.pathname === '/end') {
    const dir = join(root, 'export', P.get('skin'), P.get('theme')), n = +P.get('n'), out = join(dir, P.get('name'));
    mkdirSync(dir, { recursive: true });
    const frames = Array.from({ length: n }, (_, i) => join(tmp, 'a' + String(i).padStart(4, '0') + '.png'));
    execFileSync('img2webp', ['-loop', '0', '-lossy', '-q', '82', '-d', String(1000 / FPS), ...frames, '-o', out + '.webp'], { stdio: 'pipe' });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(tmp, (P.get('skin') === 'flat' ? 'b' : 'a') + '%04d.png'), '-frames:v', String(n), '-filter_complex',
      `color=${BG[P.get('theme')]}:s=480x480:r=${FPS}[b];[b][0]overlay=shortest=1:format=auto,scale=240:-1:flags=lanczos,split[a][c];[a]palettegen=max_colors=96[p];[c][p]paletteuse=dither=none`, '-loop', '0', out + '.gif']);
    console.log(P.get('skin'), P.get('theme'), P.get('name'), n + ' 帧');
  }
  s.end();
  if (u.pathname === '/done') quit(0);
  if (u.pathname === '/fail') { console.error(Buffer.concat(buf).toString()); quit(1); }
}).listen(0, '127.0.0.1', () => {
  chrome = spawn(CHROME, ['--headless=new', '--user-data-dir=' + join(tmp, 'profile'), '--no-first-run', `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
});
