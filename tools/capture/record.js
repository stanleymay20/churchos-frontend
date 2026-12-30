/* Records the real scene from a local build, frame by frame, for demonstrations. Development only: nothing here ships in the site.
 *   node scripts/serve-build.js &   then   node tools/capture/record.js tools/capture/refused.json out.mp4 [--size 540x960] [--fps 20] [--url http://localhost:4173]
 * It drives the same engine a visitor uses. The picture is slower to make than to watch, so it says nothing about speed on a device.
 * The files it makes are cut together from several moments. For uncut play, record a single shot. */
const { chromium } = require('@playwright/test'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const [file, out] = process.argv.slice(2), arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const plan = JSON.parse(fs.readFileSync(file, 'utf8')), [W, H] = arg('size', '540x960').split('x').map(Number), FPS = Number(arg('fps', 20)), url = arg('url', 'http://localhost:4173'), stills = process.argv.includes('--stills');
const script = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/data/story.morning.json'), 'utf8')), names = { guide: 'Hanan', weaver: 'Adah', smith: 'Shemer', elder: 'The older woman', herald: 'A voice in the camp' };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(240000); p.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await p.goto(`${url}/episodes/enough?quality=full&seed=${plan.seed || 1}`); await p.waitForSelector('[data-status=ready]'); await p.getByRole('button', { name: 'Enter without sound' }).click();
  await p.evaluate(() => { window.__story.manual(true); const d = document.createElement('div'); d.id = 'reel'; document.body.append(d); });
  await p.addStyleTag({ content: `.hud,[aria-live=polite],.pointer-events-none.absolute,[role=status]{visibility:hidden!important}
    #reel{position:fixed;inset:0;z-index:99;pointer-events:none;font-family:Inter,sans-serif;color:#fff;text-align:center;visibility:visible}
    #reel p{position:absolute;left:7%;right:7%;margin:0;text-wrap:balance;text-shadow:0 2px 14px #000c,0 0 3px #000a}
    #reel .title{top:13%;font-size:${Math.round(W * 0.079)}px;line-height:1.12;font-weight:700}#reel .line{bottom:21%;font-size:${Math.round(W * 0.044)}px;line-height:1.3}#reel .line b{color:#ffcf96;font-weight:600}#reel .small{bottom:7%;font-size:${Math.round(W * 0.029)}px;opacity:.92}` });
  const sim = s => p.evaluate(async s => { for (let i = 0; i < s * 20; i++) { window.__story.sim(0.05); await Promise.resolve(); } }, s), cdp = await p.context().newCDPSession(p);
  const ff = stills ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', `${out}.silent.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  let frame = 0; const cuts = [], lines = [];
  for (const [k, s] of plan.shots.entries()) {
    if (s.until) { const now = (await p.evaluate(() => window.__story.state())).now; await sim(Math.max(0, s.until - now)); }
    await p.evaluate(() => { window.__story.camera(null); window.__story.sim(0.05); }); // the visitor looks with their own eyes again between shots
    if (s.run) await p.evaluate(s.run); if (s.press) await p.getByRole('button', { name: s.press, includeHidden: true }).first().evaluate(x => x.click()); if (s.wait) await sim(s.wait); if (s.then) await p.evaluate(s.then);
    const first = frame, n = Math.round(s.seconds * FPS); let spoken = null; cuts.push({ from: first / FPS, seconds: s.seconds, short: s.short || 0 });
    for (let i = 0; i < n; i++) {
      const u = i / Math.max(1, n - 1);
      const voice = await p.evaluate(([s, u, dt, script, names, small]) => {
        const e = window.__story, S = e.state(), mix = (a, b) => a.map((x, i) => x + ((b || a)[i] - x) * u * u * (3 - 2 * u)); let from = null, to = null;
        if (s.follow) { const q = S.people[s.follow]; window.__c = window.__c || [q.x, q.z]; window.__c = [window.__c[0] + (q.x - window.__c[0]) * 0.12, window.__c[1] + (q.z - window.__c[1]) * 0.12]; from = [window.__c[0] + s.offset[0], s.offset[1], window.__c[1] + s.offset[2]]; to = [q.x, s.height || 1.2, q.z]; }
        else if (s.camera) { from = mix(s.camera.from, s.camera.to); to = mix(s.camera.look, s.camera.lookTo); }
        e.camera(from, to); e.step(dt); const v = S.voice, l = v && script.find(x => x.id === v), t = s.title && u >= (s.titleAt || 0) ? s.title : '';
        document.getElementById('reel').innerHTML = `${t ? `<p class="title">${t}</p>` : ''}${l && !s.quiet ? `<p class="line"><b>${names[l.who]}</b> ${l.text}</p>` : ''}<p class="small">${s.small || small}</p>`; return v;
      }, [s, u, 1 / FPS, script, names, plan.small || 'Recorded from the working ChurchOS prototype. People are invented.']);
      if (voice !== spoken) { if (voice) lines.push({ id: voice, at: frame / FPS, end: (first + n) / FPS, cont: i === 0 }); spoken = voice; }
      if (stills) { if (i === Math.floor(n * 0.6)) await p.screenshot({ path: `${out}.${k}.jpg`, type: 'jpeg' }); if (i > n * 0.6) break; } else { const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 }); if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
      frame += 1;
    }
    await p.evaluate(() => { window.__c = null; });
  }
  await b.close(); if (stills) return; ff.stdin.end(); await new Promise(r => ff.on('close', r)); fs.writeFileSync(`${out}.json`, JSON.stringify({ fps: FPS, cuts, lines }));
  const run = (a) => new Promise((ok, no) => spawn('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }).on('close', c => c ? no(new Error('ffmpeg')) : ok()));
  // The scene's own recorded voices, each where it began on screen. A line already under way when a shot begins is left out.
  const use = lines.filter(l => !l.cont), voice = l => path.join(__dirname, '../../public/audio/morning', `${l.id}.mp3`), total = frame / FPS;
  await run(['-i', `${out}.silent.mp4`, ...use.flatMap(l => ['-i', voice(l)]), '-f', 'lavfi', '-i', `anoisesrc=color=brown:amplitude=0.05:duration=${total}`, '-filter_complex',
    use.map((l, i) => `[${i + 1}:a]aresample=44100,atrim=0:${(l.end - l.at).toFixed(2)},afade=t=out:st=${Math.max(0, l.end - l.at - 0.15).toFixed(2)}:d=0.15,adelay=${Math.round(l.at * 1000)}:all=1[a${i}];`).join('') + `[${use.length + 1}:a]lowpass=f=420,volume=0.5[w];${use.map((_, i) => `[a${i}]`).join('')}[w]amix=inputs=${use.length + 1}:normalize=0,apad[m]`,
    '-map', '0:v', '-map', '[m]', '-t', String(total), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]);
  const short = cuts.filter(c => c.short); if (short.length) await run(['-i', out, '-filter_complex', short.map((c, i) => `[0:v]trim=${c.from}:${c.from + c.short},setpts=PTS-STARTPTS[v${i}];[0:a]atrim=${c.from}:${c.from + c.short},asetpts=PTS-STARTPTS,afade=t=out:st=${c.short - 0.12}:d=0.12[s${i}];`).join('') + short.map((_, i) => `[v${i}][s${i}]`).join('') + `concat=n=${short.length}:v=1:a=1[v][a]`, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', out.replace(/\.mp4$/, '.15s.mp4')]);
  fs.unlinkSync(`${out}.silent.mp4`); console.log('DONE', out, total, 's');
})().catch(e => { console.error(e); process.exit(1); });
