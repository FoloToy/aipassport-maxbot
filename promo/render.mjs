// node promo/render.mjs [片名]            渲染成片到 promo/out/（需要 Chrome、ffmpeg、阿里巴巴普惠体 3.0、思源黑体）
// node promo/render.mjs [片名] 9 12.5 20  只截取指定拍数的画面，拼成 promo/out/stills-片名.jpg
// 片名：maxbot（默认，吉祥物宣传片）、passport（从 AI Passport 里跑出来）。WORKERS=3 可调并行数。
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const FILMS = {
  maxbot: { music: 'music.mjs', scripts: ['scene.js'], out: 'maxbot-promo.mp4' },
  passport: { music: 'passport-music.mjs', scripts: ['scene.js', 'device.js', 'passport-scene.js'], out: 'maxbot-passport.mp4' },
};
const args = process.argv.slice(2), film = args[0] in FILMS ? args.shift() : 'maxbot', F = FILMS[film];
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(here, 'out'); mkdirSync(out, { recursive: true });
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', FONTS = process.env.FONTS || join(homedir(), 'Library/Fonts');
const FPS = 60, SUB = 8, beats = args.map(Number), stills = beats.length > 0, N = stills ? 1 : +(process.env.WORKERS || 3);
const files = { '/maxbot.js': join(root, 'src/maxbot.js'), '/logo.png': join(here, 'folotoy-logo.png'), '/passport-front.png': join(here, 'passport-front.png'), '/passport-back.webp': join(here, 'passport-back.webp'),
  '/Black.ttf': join(FONTS, 'AlibabaPuHuiTi-3-115-Black.ttf'), '/Bold.ttf': join(FONTS, 'AlibabaPuHuiTi-3-85-Bold.ttf'), '/Medium.ttf': join(FONTS, 'AlibabaPuHuiTi-3-65-Medium.ttf'), '/Sans.otf': join(FONTS, 'SourceHanSansCN-Regular.otf') };
for (const s of F.scripts) files['/' + s] = join(here, s);
const page = `<!doctype html><meta charset="utf-8">${['maxbot.js', ...F.scripts].map(s => `<script src="/${s}"></script>`).join('')}<script>(async()=>{const w=+new URLSearchParams(location.search).get('w');try{
for(const [n,f] of [['PuHuiBlack','Black.ttf'],['PuHuiBold','Bold.ttf'],['PuHuiMedium','Medium.ttf']${film === 'passport' ? ",['SourceSans','Sans.otf']" : ''}]){const x=new FontFace(n,'url(/'+f+')');await x.load();document.fonts.add(x);}
const load=async s=>{const i=new Image();i.src=s;await i.decode();return i};const logo=await load('/logo.png');if(Promo.init)await Promo.init(load);
const mk=()=>{const c=document.createElement('canvas');c.width=Promo.W;c.height=Promo.H;return c};const A=mk(),S=mk(),a=A.getContext('2d'),s=S.getContext('2d');
const FPS=${FPS},SUB=${SUB},T=${JSON.stringify(stills ? beats : null)},n=T?T.length:Math.round(Promo.duration*FPS),lo=Math.round(n*w/${N}),hi=Math.round(n*(w+1)/${N});
for(let i=lo;i<hi;i++){let t=T?T[i]*Promo.BEAT:i/FPS;
const q=Math.ceil(t/Promo.BEAT-1e-6)*Promo.BEAT;if(q>t&&q<t+.5/FPS)t=q+1e-5; // 切点落在快门内时整帧归到新镜头，避免叠影
for(let k=0;k<SUB;k++){s.globalAlpha=1;Promo.frame(s,t+k/SUB*.5/FPS,logo);a.globalAlpha=1/(k+1);a.drawImage(S,0,0);} // 180° 快门的动态模糊
const b=await new Promise(r=>A.toBlob(r,'image/jpeg',.96));await fetch('/f?w='+w+'&i='+(i-lo)+'&n='+(hi-lo),{method:'POST',body:b});}
await fetch('/done?w='+w,{method:'POST'});}catch(e){await fetch('/fail',{method:'POST',body:String(e&&e.stack||e)})}})()</script>`;
const tmp = mkdtempSync(join(tmpdir(), 'promo-')), chromes = [], done = [];
const music = join(tmp, 'music.wav'); if (!stills) execFileSync('node', [join(here, F.music), music], { stdio: 'inherit' });
const part = w => join(tmp, `part${w}.mp4`), IN = ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg'], io = { stdio: ['pipe', 'inherit', 'inherit'] };
const enc = Array.from({ length: N }, (_, w) => stills
  ? spawn('ffmpeg', [...IN, '-i', '-', '-vf', `scale=640:-1,tile=3x${Math.ceil(beats.length / 3)}`, '-frames:v', '1', '-q:v', '3', join(out, `stills-${film}.jpg`)], io)
  : spawn('ffmpeg', [...IN, '-framerate', String(FPS), '-i', '-', '-vf', 'noise=alls=3:allf=t,scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-threads', '4',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', part(w)], io));
const quit = code => { chromes.forEach(c => c.kill()); server.close(); setTimeout(() => { rmSync(tmp, { recursive: true, force: true }); process.exit(code); }, 600); };
const server = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), buf = [], w = +u.searchParams.get('w'); for await (const d of q) buf.push(d);
  if (files[u.pathname]) { if (u.pathname.endsWith('.js')) r.setHeader('content-type', 'text/javascript; charset=utf-8'); return r.end(readFileSync(files[u.pathname])); }
  if (u.pathname === '/') return r.setHeader('content-type', 'text/html'), r.end(page);
  if (u.pathname === '/f') { if (!enc[w].stdin.write(Buffer.concat(buf))) await once(enc[w].stdin, 'drain'); const i = +u.searchParams.get('i'); if (!stills && i % 200 === 0) console.log(`[${w}] ${i}/${u.searchParams.get('n')}`); }
  r.end();
  if (u.pathname === '/fail') { console.error(Buffer.concat(buf).toString()); enc.forEach(e => e.kill()); quit(1); }
  if (u.pathname === '/done') {
    enc[w].stdin.end(); const [c] = await once(enc[w], 'close'); if (c) return quit(c); done.push(w); if (done.length < N) return;
    if (!stills) { const list = join(tmp, 'list.txt'); writeFileSync(list, enc.map((_, i) => `file '${part(i)}'\n`).join(''));
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', music, '-c:v', 'copy', '-af', 'volume=-3dB,alimiter=limit=0.87:level=false', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', join(out, F.out)], { stdio: 'inherit' }); }
    quit(0);
  }
}).listen(0, '127.0.0.1', () => { for (let w = 0; w < N; w++) chromes.push(spawn(CHROME, ['--headless=new', '--user-data-dir=' + join(tmp, 'c' + w), '--no-first-run', '--disable-background-timer-throttling', `http://127.0.0.1:${server.address().port}/?w=${w}`], { stdio: 'ignore' })); });
