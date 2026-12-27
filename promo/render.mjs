// node promo/render.mjs            渲染成片 promo/out/maxbot-promo.mp4（需要 Chrome、ffmpeg、阿里巴巴普惠体 3.0）
// node promo/render.mjs 9 12.5 20  只截取指定拍数的画面，拼成 promo/out/stills.jpg
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(here, 'out'); mkdirSync(out, { recursive: true });
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', FONTS = process.env.FONTS || join(homedir(), 'Library/Fonts');
const FPS = 60, SUB = 8, beats = process.argv.slice(2).map(Number), stills = beats.length > 0;
const files = { '/maxbot.js': join(root, 'src/maxbot.js'), '/scene.js': join(here, 'scene.js'), '/logo.png': join(here, 'folotoy-logo.png'),
  '/Black.ttf': join(FONTS, 'AlibabaPuHuiTi-3-115-Black.ttf'), '/Bold.ttf': join(FONTS, 'AlibabaPuHuiTi-3-85-Bold.ttf'), '/Medium.ttf': join(FONTS, 'AlibabaPuHuiTi-3-65-Medium.ttf') };
const page = `<!doctype html><meta charset="utf-8"><script src="/maxbot.js"></script><script src="/scene.js"></script><script>(async()=>{try{
for(const w of ['Black','Bold','Medium']){const f=new FontFace('PuHui'+w,'url(/'+w+'.ttf)');await f.load();document.fonts.add(f);}
const logo=new Image();logo.src='/logo.png';await logo.decode();
const mk=()=>{const c=document.createElement('canvas');c.width=Promo.W;c.height=Promo.H;return c};const A=mk(),S=mk(),a=A.getContext('2d'),s=S.getContext('2d');
const FPS=${FPS},SUB=${SUB},T=${JSON.stringify(stills ? beats : null)},n=T?T.length:Math.round(Promo.duration*FPS);
for(let i=0;i<n;i++){let t=T?T[i]*Promo.BEAT:i/FPS;
const q=Math.ceil(t/Promo.BEAT-1e-6)*Promo.BEAT;if(q>t&&q<t+.5/FPS)t=q+1e-5; // 切点落在快门内时整帧归到新镜头，避免叠影
for(let k=0;k<SUB;k++){s.globalAlpha=1;Promo.frame(s,t+k/SUB*.5/FPS,logo);a.globalAlpha=1/(k+1);a.drawImage(S,0,0);} // 180° 快门的动态模糊
const b=await new Promise(r=>A.toBlob(r,'image/jpeg',.96));await fetch('/f?i='+i+'&n='+n,{method:'POST',body:b});}
await fetch('/done',{method:'POST'});}catch(e){await fetch('/fail',{method:'POST',body:String(e&&e.stack||e)})}})()</script>`;
const tmp = mkdtempSync(join(tmpdir(), 'promo-'));
const music = join(out, 'music.wav'); if (!stills) execFileSync('node', [join(here, 'music.mjs'), music], { stdio: 'inherit' });
const enc = stills
  ? spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=640:-1,tile=3x${Math.ceil(beats.length / 3)}`, '-frames:v', '1', '-q:v', '3', join(out, 'stills.jpg')], { stdio: ['pipe', 'inherit', 'inherit'] })
  : spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-i', music, '-vf', 'noise=alls=3:allf=t,scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-af', 'volume=-3dB,alimiter=limit=0.87:level=false', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', join(out, 'maxbot-promo.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
let chrome; const quit = code => { chrome.kill(); server.close(); setTimeout(() => { rmSync(tmp, { recursive: true, force: true }); process.exit(code); }, 600); };
const server = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), buf = []; for await (const d of q) buf.push(d);
  if (files[u.pathname]) { if (u.pathname.endsWith('.js')) r.setHeader('content-type', 'text/javascript; charset=utf-8'); return r.end(readFileSync(files[u.pathname])); }
  if (u.pathname === '/') return r.setHeader('content-type', 'text/html'), r.end(page);
  if (u.pathname === '/f') { if (!enc.stdin.write(Buffer.concat(buf))) await new Promise(k => enc.stdin.once('drain', k)); const i = +u.searchParams.get('i'); if (i % 200 === 0) console.log(i + '/' + u.searchParams.get('n')); }
  r.end();
  if (u.pathname === '/done') { enc.on('close', c => quit(c)); enc.stdin.end(); }
  if (u.pathname === '/fail') { console.error(Buffer.concat(buf).toString()); enc.kill(); quit(1); }
}).listen(0, '127.0.0.1', () => { chrome = spawn(CHROME, ['--headless=new', '--user-data-dir=' + tmp, '--no-first-run', '--disable-background-timer-throttling', `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' }); });
