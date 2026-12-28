#!/usr/bin/env node
// open-motion renderer. MIT. No npm packages: drives Chrome over its debugging pipe, encodes with ffmpeg.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, renameSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir, cpus, homedir } from 'node:os';
import { resolve, join, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mix, writeWav } from './sfx.mjs';

const HELP = `node render.mjs film.html [-o out.mp4]
  The name decides the format: .mp4 · .gif (loops) · .mov or .webm (transparent background, for editors and the web)
  --draft          720p, 30 fps, no blur (default)
  --final          1080p, 60 fps, 8-sample motion blur
  --4k             2160p, 60 fps, 8-sample motion blur
  --size N         short side in px      --fps N    --blur N (samples, 1 = off)
  --shutter N      shutter angle, default 180
  --stills a,b,c   PNG stills at those seconds, no video
  --sheet N        one contact sheet of N evenly spaced frames
  --from S --to S  render only that part (silent)
  --music FILE     your own track under the film (replaces the built-in bed)
  --voice FILE     voice-over (see voice.mjs); music steps back while it speaks
  --mute           no sound
  --over FILE      draw the film, transparent, over this footage (captions)
  --workers N      parallel Chromes
  --check          test Chrome and ffmpeg, then exit`;

const argv = process.argv.slice(2), o = {}, pos = [];
const FLAGS = new Set(['draft', 'final', '4k', 'mute', 'check', 'help']);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '-o') o.out = argv[++i];
  else if (a.startsWith('--')) { const k = a.slice(2); o[k] = FLAGS.has(k) ? true : argv[++i]; }
  else pos.push(a);
}
const die = m => { console.error('✗ ' + m); process.exit(1); };

function findChrome() {
  const env = process.env.CHROME_PATH, L = process.env.LOCALAPPDATA || '';
  const list = [env,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    L + '\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium',
  ].filter(Boolean);
  const hit = list.find(existsSync); if (hit) return hit;
  for (const base of [process.env.PLAYWRIGHT_BROWSERS_PATH, join(homedir(), '.cache/ms-playwright'), join(homedir(), 'Library/Caches/ms-playwright')].filter(Boolean)) {
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base).filter(x => x.startsWith('chromium-')).reverse())
      for (const p of ['chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'])
        if (existsSync(join(base, d, p))) return join(base, d, p);
  }
}
const CHROME = findChrome(), FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const hasFF = spawnSync(FFMPEG, ['-version']).status === 0;

class Browser {
  constructor() {
    this.dir = mkdtempSync(join(tmpdir(), 'om-chrome-')); this.id = 0; this.wait = new Map(); this.events = [];
    this.p = spawn(CHROME, ['--headless=new', '--remote-debugging-pipe', '--user-data-dir=' + this.dir, '--no-first-run', '--disable-background-networking', '--disable-component-update', '--no-default-browser-check',
      '--hide-scrollbars', '--mute-audio', '--allow-file-access-from-files', '--force-color-profile=srgb', '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      ...(process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split(' ') : []), 'about:blank'],
      { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
    this.err = ''; this.p.stderr.on('data', d => this.err = (this.err + d).slice(-3000));
    this.p.on('exit', () => { for (const w of this.wait.values()) w.rej(new Error('Chrome stopped.\n' + this.err)); this.wait.clear(); });
    this.p.stdio[3].on('error', () => {});
    let parts = [];
    this.p.stdio[4].on('data', d => {
      let s = 0, i;
      while ((i = d.indexOf(0, s)) >= 0) { parts.push(d.subarray(s, i)); this.msg(JSON.parse(Buffer.concat(parts).toString())); parts = []; s = i + 1; }
      if (s < d.length) parts.push(d.subarray(s));
    });
  }
  msg(m) {
    if (m.id) { const w = this.wait.get(m.id); this.wait.delete(m.id); if (w) m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); }
    else { if (m.method === 'Runtime.exceptionThrown') console.error('page error:', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); this.events.forEach(f => f(m)); }
  }
  send(method, params = {}, sessionId = this.sid) {
    return new Promise((res, rej) => { const id = ++this.id; this.wait.set(id, { res, rej }); this.p.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId && { sessionId }) }) + '\0'); });
  }
  async ev(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  async open(url) {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    this.sid = (await this.send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    await this.send('Page.enable'); await this.send('Runtime.enable');
    await this.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    const loaded = new Promise(r => this.events.push(m => m.method === 'Page.loadEventFired' && r()));
    await this.send('Page.navigate', { url: url + '?render' }); await loaded;
    return this.ev(`(async()=>{ if(!window.film) throw new Error('No window.film: the page must call Film({...})'); await film.ready; return film.meta(); })()`);
  }
  async size(w, h, k) { await this.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: k, mobile: false }); await this.ev('film.resize&&film.resize()'); }
  async shot(t, fmt = 'jpeg') {
    await this.ev(`film.seek(${t})`);
    const r = await this.send('Page.captureScreenshot', fmt === 'png' ? { format: 'png', optimizeForSpeed: true } : { format: 'jpeg', quality: 93, optimizeForSpeed: true });
    return Buffer.from(r.data, 'base64');
  }
  close() { this.p.kill(); setTimeout(() => { try { rmSync(this.dir, { recursive: true, force: true, maxRetries: 3 }); } catch {} }, 300); }
}

function ff(args, input) {
  const p = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: [input ? 'pipe' : 'ignore', 'ignore', 'pipe'] });
  let e = ''; p.stderr.on('data', d => e += d); if (input) p.stdin.on('error', () => {});
  p.done = new Promise((res, rej) => p.on('close', c => c ? rej(new Error('ffmpeg: ' + e)) : res()));
  p.done.catch(() => {});
  let wake = () => {}; const go = () => wake(); p.on('close', go); p.stdin?.on('drain', go);
  p.put = b => { if (p.exitCode !== null) throw new Error('ffmpeg stopped: ' + e); return p.stdin.write(b) ? null : new Promise(r => { wake = r; }); };
  return p;
}

async function main() {
  if (o.check) {
    console.log((CHROME ? '✓ Chrome: ' + CHROME : '✗ Chrome not found. Install Google Chrome, or set CHROME_PATH.'));
    console.log(hasFF ? '✓ ffmpeg' : '✗ ffmpeg not found. macOS: brew install ffmpeg · Windows: winget install Gyan.FFmpeg · Linux: apt install ffmpeg');
    process.exit(CHROME && hasFF ? 0 : 1);
  }
  if (o.help || !pos[0]) { console.log(HELP); return; }
  if (!CHROME) die('Chrome not found. Install Google Chrome, or set CHROME_PATH.');
  if (!hasFF) die('ffmpeg not found. macOS: brew install ffmpeg · Windows: winget install Gyan.FFmpeg');
  const file = resolve(pos[0]); if (!existsSync(file)) die('No such file: ' + file);
  const url = pathToFileURL(file).href, name = basename(file).replace(/\.html?$/, '');
  const hi = o.final || o['4k'], short = +(o.size || (o['4k'] ? 2160 : o.final ? 1080 : 720));
  const fps = +(o.fps || (hi ? 60 : 30)), blur = Math.max(1, +(o.blur || (hi ? 8 : 1))), shutter = +(o.shutter || 180) / 360;
  const b0 = new Browser(), all = [b0], T0 = Date.now();
  try {
    const m = await b0.open(url), k = short / Math.min(m.w, m.h);
    const W = Math.round(m.w * k / 2) * 2, H = Math.round(m.h * k / 2) * 2;
    await b0.size(m.w, m.h, k);

    if (o.stills || o.sheet) {
      const n = +(o.sheet || 0), ts = o.stills ? o.stills.split(',').map(Number) : Array.from({ length: n }, (_, i) => (i + .5) * m.dur / n);
      const out = resolve(o.out || name + '-stills'); mkdirSync(o.sheet ? dirname(out) : out, { recursive: true });
      if (o.stills) { for (const t of ts) { const f = join(out, `${t.toFixed(2)}s.png`); writeFileSync(f, await b0.shot(t, 'png')); console.log(f); } return; }
      const dst = out.replace(/(\.(png|jpg))?$/, '.jpg'), cols = m.w >= m.h ? Math.min(4, n) : Math.min(6, n), cw = m.w >= m.h ? 480 : 300;
      const p = ff(['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '1', '-i', '-', '-vf', `scale=${cw}:-2,tile=${cols}x${Math.ceil(n / cols)}:padding=8:color=gray`, '-frames:v', '1', '-q:v', '3', dst], true);
      for (const t of ts) await p.put(await b0.shot(t)); p.stdin.end(); await p.done;
      console.log(dst + '\nframes at: ' + ts.map(t => t.toFixed(2) + 's').join(', ')); return;
    }

    const from = +(o.from || 0), to = Math.min(m.dur, +(o.to || m.dur)), F0 = Math.round(from * fps), N = Math.round((to - from) * fps);
    const out = resolve(o.out || name + '.mp4'); mkdirSync(dirname(out), { recursive: true });
    const tmp = mkdtempSync(join(tmpdir(), 'om-')), ext = (out.match(/\.(\w+)$/)?.[1] || 'mp4').toLowerCase(), clear = !o.over && (ext === 'mov' || ext === 'webm'), alpha = !!o.over || clear, gif = ext === 'gif';
    if (!['mp4', 'gif', 'mov', 'webm'].includes(ext)) throw new Error('Unknown format .' + ext);
    const workers = Math.min(alpha ? 1 : +(o.workers || Math.max(1, Math.min(6, cpus().length - (cpus().length > 3 ? 1 : 0)))), Math.max(1, Math.ceil(N / 20)));
    for (let i = 1; i < workers; i++) all.push(new Browser());
    let done = 0, last = 0;
    const tick = () => { done++; const p = Math.floor(done / N * 10); if (p > last) { last = p; const s = (Date.now() - T0) / 1000; console.log(`${p * 10}%  ${s.toFixed(0)}s, about ${(s / done * (N - done)).toFixed(0)}s left`); } };
    const crf = hi ? '16' : '20', enc = ['-c:v', 'libx264', '-preset', hi ? 'medium' : 'veryfast', '-crf', crf, '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(fps)];
    const avg = blur > 1 ? `tmix=frames=${blur},select='eq(mod(n\\,${blur})\\,${blur - 1})',setpts=N/(${fps}*TB),` : '';
    const segs = await Promise.all(all.map(async (b, w) => {
      if (w) { await b.open(url); await b.size(m.w, m.h, k); }
      if (alpha) await b.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
      const a = Math.floor(N * w / workers), z = Math.floor(N * (w + 1) / workers), seg = join(tmp, `s${w}.${clear ? ext : 'mp4'}`);
      const src = ['-f', 'image2pipe', '-c:v', alpha ? 'png' : 'mjpeg', '-framerate', String(fps * blur), '-i', '-'];
      const fg = blur > 1 ? `format=gbrap,premultiply=inplace=1,${avg}unpremultiply=inplace=1,` : '';
      const p = clear
        ? ff([...src, '-vf', `${fg}scale=${W}:${H},format=${ext === 'mov' ? 'yuva444p10le' : 'yuva420p'}`, ...(ext === 'mov' ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-alpha_bits', '16', '-vendor', 'apl0'] : ['-c:v', 'libvpx-vp9', '-crf', hi ? '18' : '28', '-b:v', '0', '-row-mt', '1', '-auto-alt-ref', '0', '-metadata:s:v:0', 'alpha_mode=1']), '-r', String(fps), seg], true)
        : alpha ? ff([...src, '-ss', String(from), '-i', resolve(o.over), '-filter_complex', `[1:v]fps=${fps},scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1[bg];[0:v]${fg}scale=${W}:${H}[fg];[bg][fg]overlay=eof_action=pass:format=auto[v]`, '-map', '[v]', '-t', String(N / fps), ...enc, seg], true)
        : ff([...src, '-vf', `${avg}scale=${W}:${H}:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p`, ...enc, seg], true);
      for (let f = a; f < z; f++) {
        for (let s = 0; s < blur; s++) await p.put(await b.shot((F0 + f + s / blur * shutter) / fps, alpha ? 'png' : 'jpeg'));
        tick();
      }
      p.stdin.end(); await p.done; return seg;
    }));
    writeFileSync(join(tmp, 'l.txt'), segs.map(s => `file '${s.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));

    if (gif) { const g = Math.min(fps, 25), part = join(dirname(out), '.part-' + basename(out)); await ff(['-f', 'concat', '-safe', '0', '-i', join(tmp, 'l.txt'), '-filter_complex', `fps=${g},split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a`, '-loop', '0', part]).done; renameSync(part, out); rmSync(tmp, { recursive: true, force: true }); console.log(`✓ ${out}\n  ${W}×${H}, ${g} fps, ${(N / fps).toFixed(1)} s, looping`); return; }
    const part = join(dirname(out), '.part-' + basename(out)), D = N / fps, inp = ['-f', 'concat', '-safe', '0', '-i', join(tmp, 'l.txt')], fl = [], mixIn = [];
    let n = 1; const add = (f, chain) => { inp.push('-i', f); fl.push(`[${n}:a]${chain}aresample=48000,aformat=channel_layouts=stereo[a${n}]`); mixIn.push(`[a${n}]`); n++; };
    let voiceAt = 0, bedAt = 0;
    if (!o.mute && !from && to === m.dur) {
      if (m.cues.length) { const w = join(tmp, 'fx.wav'); writeWav(w, mix({ dur: D, cues: m.cues })); add(w, o.voice ? 'volume=.8,' : ''); }
      if (o.music) { bedAt = n; add(resolve(o.music), `volume=.75,afade=t=out:st=${Math.max(0, D - 1)}:d=1,`); }
      else if (m.music) { bedAt = n; const w = join(tmp, 'bed.wav'); writeWav(w, mix({ dur: D, music: m.music })); add(w, ''); }
      if (o.voice) { voiceAt = n; add(resolve(o.voice), ''); }
    }
    // the music steps back while someone speaks, and returns in the pauses
    if (voiceAt && bedAt) { fl.push(`[a${voiceAt}]apad,asplit=2[vo][key]`, `[a${bedAt}][key]sidechaincompress=threshold=.018:ratio=5:attack=60:release=520:knee=5[bd]`); mixIn.splice(mixIn.indexOf(`[a${voiceAt}]`), 1, '[vo]'); mixIn.splice(mixIn.indexOf(`[a${bedAt}]`), 1, '[bd]'); }
    if (o.over && !o.mute) { const r = spawnSync(FFMPEG, ['-hide_banner', '-i', resolve(o.over)]); if (/Audio:/.test(r.stderr.toString())) add(resolve(o.over), from ? `atrim=start=${from},asetpts=PTS-STARTPTS,` : ''); }
    const aud = mixIn.length ? ['-filter_complex', fl.join(';') + `;${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0:duration=longest,apad,alimiter=limit=.94:level=0[a]`, '-map', '0:v', '-map', '[a]', ...(ext === 'webm' ? ['-c:a', 'libopus', '-b:a', '160k'] : ext === 'mov' ? ['-c:a', 'pcm_s16le'] : ['-c:a', 'aac', '-b:a', '256k'])] : ['-map', '0:v'];
    await ff([...inp, ...aud, '-c:v', 'copy', '-t', String(D), ...(ext === 'webm' ? [] : ['-movflags', '+faststart']), part]).done;
    renameSync(part, out); rmSync(tmp, { recursive: true, force: true });
    console.log(`✓ ${out}\n  ${W}×${H}, ${fps} fps, ${D.toFixed(1)} s, blur ×${blur}, rendered in ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  } finally { all.forEach(b => b.close()); }
}
main().catch(e => { console.error('✗ ' + e.message); process.exitCode = 1; }).finally(() => setTimeout(() => process.exit(), 900));
