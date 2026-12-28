#!/usr/bin/env node
// open-motion voice. MIT. Turns a script into a natural voice-over on this computer: no account, no key, no cost.
// Engine: sherpa-onnx (Apache 2.0) with the Kokoro voices (Apache 2.0), fetched once into ~/.open-motion.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, copyFileSync } from 'node:fs';
import { homedir, platform, arch, tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';

const HELP = `node voice.mjs script.json [-o voice]     makes voice.wav and voice.js (exact times for the film)
node voice.mjs --setup                    fetches the engine and voices once (about 380 MB)
node voice.mjs --list                     names the voices
node voice.mjs --audition "A line" [-o f] one line in several voices, as f.wav`;
const VOICES = ['af_alloy', 'af_aoede', 'af_bella', 'af_heart', 'af_jessica', 'af_kore', 'af_nicole', 'af_nova', 'af_river', 'af_sarah', 'af_sky', 'am_adam', 'am_echo', 'am_eric', 'am_fenrir', 'am_liam', 'am_michael', 'am_onyx', 'am_puck', 'am_santa', 'bf_alice', 'bf_emma', 'bf_isabella', 'bf_lily', 'bm_daniel', 'bm_fable', 'bm_george', 'bm_lewis', 'ef_dora', 'em_alex', 'ff_siwis', 'hf_alpha', 'hf_beta', 'hm_omega', 'hm_psi', 'if_sara', 'im_nicola'];
const LANG = { e: 'es', f: 'fr', h: 'hi', i: 'it' };
const REL = 'https://github.com/k2-fsa/sherpa-onnx/releases/download', VER = 'v1.13.2', MODEL = 'kokoro-multi-lang-v1_0';
const HOME = process.env.OPEN_MOTION_HOME || join(homedir(), '.open-motion'), FF = process.env.FFMPEG_PATH || 'ffmpeg', WIN = platform() === 'win32';
const die = m => { console.error('✗ ' + m); process.exit(1); };
const run = (c, a, o = {}) => { const r = spawnSync(c, a, { maxBuffer: 1 << 28, ...o }); if (r.error) throw r.error; if (r.status) throw new Error(`${c}: ${(r.stderr || '').toString().slice(-600)}`); return r; };

const build = WIN ? 'win-x64-shared-MD-Release' : platform() === 'darwin' ? 'osx-universal2-shared' : arch() === 'arm64' ? 'linux-aarch64-shared-cpu' : 'linux-x64-shared';
const find = (d, n, k = 4) => { if (!existsSync(d) || !k) return; for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isFile() && e.name === n) return p; if (e.isDirectory()) { const r = find(p, n, k - 1); if (r) return r; } } };
const exe = () => process.env.SHERPA_TTS || find(join(HOME, 'engine'), 'sherpa-onnx-offline-tts' + (WIN ? '.exe' : ''));
const model = () => process.env.KOKORO_DIR || join(HOME, 'voices', MODEL);
const ready = () => exe() && existsSync(join(model(), 'model.onnx'));
function setup() {
  const get = (url, dir) => { mkdirSync(dir, { recursive: true }); const f = join(dir, 'd.tar.bz2'); console.log('Fetching ' + url); run('curl', ['-fL', '--retry', '3', '--progress-bar', '-o', f, url], { stdio: ['ignore', 'ignore', 'inherit'] }); run('tar', ['xjf', f, '-C', dir]); rmSync(f); };
  if (!exe()) get(`${REL}/${VER}/sherpa-onnx-${VER}-${build}.tar.bz2`, join(HOME, 'engine'));
  if (!existsSync(join(model(), 'model.onnx'))) get(`${REL}/tts-models/${MODEL}.tar.bz2`, join(HOME, 'voices'));
  if (!ready()) die('The download is incomplete. Run --setup again.'); console.log('✓ Voice is ready in ' + HOME);
}

const SR = 48000;
const decode = f => { const b = run(FF, ['-loglevel', 'error', '-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-']).stdout; return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length >> 2 << 2))); };
const rms = (x, a, n) => { let s = 0; const z = Math.min(x.length, a + n); for (let i = a; i < z; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, z - a)); };
function trim(x) { const h = 480; let a = 0, z = x.length - h; let p = 0; for (let i = 0; i < x.length; i += h) p = Math.max(p, rms(x, i, h)); while (a < z && rms(x, a, h) < p * .02) a += h; while (z > a && rms(x, z, h) < p * .012) z -= h; return x.slice(Math.max(0, a - 960), Math.min(x.length, z + 3360)); }

function speak(text, voice, speed, dir) {
  const sid = VOICES.indexOf(voice); if (sid < 0) die(`No voice "${voice}". See --list.`);
  const lang = LANG[voice[0]], m = model(), key = createHash('sha1').update([VER, voice, speed.toFixed(3), text].join('|')).digest('hex').slice(0, 16), out = join(dir, key + '.wav');
  if (!existsSync(out)) run(exe(), [`--kokoro-model=${join(m, 'model.onnx')}`, `--kokoro-voices=${join(m, 'voices.bin')}`, `--kokoro-tokens=${join(m, 'tokens.txt')}`, `--kokoro-data-dir=${join(m, 'espeak-ng-data')}`,
    ...(lang ? [`--kokoro-lang=${lang}`] : [`--kokoro-lexicon=${join(m, voice[0] === 'b' ? 'lexicon-gb-en.txt' : 'lexicon-us-en.txt')}`]),
    '--num-threads=4', `--sid=${sid}`, `--kokoro-length-scale=${(1 / speed).toFixed(3)}`, `--output-filename=${out}`, text]);
  return trim(decode(out));
}
// your own recording, or another engine: "{text}" and "{out}" are filled in
const custom = (cmd, text, dir) => { const out = join(dir, createHash('sha1').update(cmd + text).digest('hex').slice(0, 16) + '.wav'); if (!existsSync(out)) { const parts = cmd.map(p => p.replaceAll('{text}', text).replaceAll('{out}', out)); run(parts[0], parts.slice(1)); } return trim(decode(out)); };

// [text, seconds]: a pause written as "[0.4]" is silence of exactly that length, so one line can breathe like speech
const pieces = t => t.split(/(\[\d*\.?\d+\])/).map(s => s.trim()).filter(Boolean).map(s => /^\[[\d.]+\]$/.test(s) ? { gap: +s.slice(1, -1) } : { text: s });
// word times from loud stretches and word length: good to about a tenth of a second
function words(x, text, t0) {
  const h = 480, W = text.replace(/[…—]/g, ' ').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)), e = []; let pk = 0; for (let i = 0; i < x.length; i += h) { const v = rms(x, i, h); e.push(v); pk = Math.max(pk, v); }
  const run = []; let acc = 0; for (const v of e) { acc += v > pk * .05 ? 1 : .08; run.push(acc); } const wt = W.map(w => 1.4 + w.replace(/[^\p{L}\p{N}]/gu, '').length + (/[,.?!:;]$/.test(w) ? .8 : 0)), tot = wt.reduce((a, b) => a + b, 0), at = f => Math.max(0, run.findIndex(v => v >= f * acc)) * h / SR;
  let c = 0; return W.map((w, i) => { const a = at(c / tot); c += wt[i]; return [w, +(t0 + a).toFixed(3), +(t0 + at(c / tot)).toFixed(3)]; });
}

function make(file, out) {
  const S = JSON.parse(readFileSync(file, 'utf8')), cache = join(HOME, 'cache'); mkdirSync(cache, { recursive: true });
  const L = []; let cur = S.start ?? .3; const as = t => Object.entries(S.say || {}).reduce((v, [a, b]) => v.replaceAll(a, b), t); // say: {"written": "spoken"}
  S.lines.forEach((l, i) => {
    const who = { ...(S.voices?.[l.who || 'narrator'] || {}) }, parts = [], ws = []; const sp = (l.speed ?? who.speed ?? 1);
    if (l.file) { const x = trim(decode(resolve(dirname(file), l.file))); parts.push(x); ws.push(...words(x, l.text || '', 0)); }
    else { let n = 0; for (const p of pieces(l.text)) { if (p.gap) { const z = new Float32Array(Math.round(p.gap * SR)); parts.push(z); n += z.length; continue; }
      const x = S.command || who.command ? custom(who.command || S.command, as(p.text), cache) : speak(as(p.text), who.voice || 'af_heart', sp, cache); ws.push(...words(x, p.text, n / SR)); parts.push(x); n += x.length; } }
    const len = parts.reduce((a, p) => a + p.length, 0), x = new Float32Array(len); let o = 0; for (const p of parts) { x.set(p, o); o += p.length; }
    const start = l.at ?? cur + (l.after ?? .35); cur = start + len / SR;
    if (L.length && start < L.at(-1).end - .02 && l.at !== undefined) console.warn(`! "${l.id || i}" starts at ${start.toFixed(2)}s, before the last line ends at ${L.at(-1).end.toFixed(2)}s`);
    // even loudness from line to line
    const h = 2400; let s = 0, c = 0; for (let k = 0; k < len; k += h) { const v = rms(x, k, h); if (v > .01) { s += v * v; c++; } } const g = .1 / Math.sqrt(s / Math.max(1, c)) * 10 ** ((l.gain ?? 0) / 20);
    L.push({ id: l.id || String(i + 1), who: l.who || 'narrator', text: l.text, start: +start.toFixed(3), end: +cur.toFixed(3), words: ws.map(([w, a, b]) => [w, +(a + start).toFixed(3), +(b + start).toFixed(3)]), x, g });
  });
  const D = Math.max(S.duration || 0, L.at(-1).end + .6), N = Math.ceil(D * SR), who = [...new Set(L.map(l => l.who))], tmp = tmpdir(), fin = [];
  for (const w of who) { // each speaker gets a chain of their own, as with a microphone each
    const b = new Float32Array(N); for (const l of L) if (l.who === w) { const a = Math.round(l.start * SR); for (let i = 0; i < l.x.length && a + i < N; i++) b[a + i] += l.x[i] * l.g; }
    const f = join(tmp, `om-${process.pid}-${w}.f32`), g = f + '.wav', room = S.voices?.[w]?.sound === 'room'; writeFileSync(f, Buffer.from(b.buffer));
    run(FF, ['-loglevel', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', f, '-af',
      room ? 'highpass=f=120,lowpass=f=9000,equalizer=f=900:t=q:w=1:g=1.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=1.5,aecho=.95:.5:11|19|31:.16|.11|.07'
        : 'highpass=f=75,equalizer=f=180:t=q:w=.9:g=1.8,equalizer=f=420:t=q:w=1.1:g=-1.6,equalizer=f=3300:t=q:w=1:g=1.4,deesser=i=.35:f=.5,acompressor=threshold=-21dB:ratio=2.6:attack=6:release=110:makeup=1.6,highshelf=f=9500:g=1.5,aecho=.98:.35:7|13:.05|.035',
      '-ac', '2', '-c:a', 'pcm_s16le', g]); rmSync(f); fin.push(g);
  }
  const wav = out + '.wav'; run(FF, ['-loglevel', 'error', '-y', ...fin.flatMap(f => ['-i', f]), '-filter_complex', `${fin.map((_, i) => `[${i}:a]`).join('')}amix=inputs=${fin.length}:normalize=0,loudnorm=I=-17:TP=-2:LRA=9,aresample=${SR}[a]`, '-map', '[a]', '-t', String(D), '-c:a', 'pcm_s16le', wav]); fin.forEach(f => rmSync(f));
  const lines = L.map(({ x, g, ...l }) => { const e = [], h = SR / 60; for (let i = 0; i < x.length; i += h) e.push(rms(x, i | 0, h * 2) * g); return { ...l, level: e.map(v => +Math.min(1, v / .2).toFixed(2)) }; });
  writeFileSync(out + '.js', 'window.VOICE=' + JSON.stringify({ duration: +D.toFixed(3), lines }) + ';\n');
  for (const l of lines) console.log(`${l.start.toFixed(2).padStart(6)} – ${l.end.toFixed(2).padEnd(6)} ${l.id.padEnd(8)} ${l.who.padEnd(9)} ${l.text}`);
  console.log(`✓ ${wav}\n✓ ${out}.js   ${D.toFixed(1)} s`);
}

const a = process.argv.slice(2), oi = a.indexOf('-o'), out = oi >= 0 ? resolve(a.splice(oi, 2)[1].replace(/\.wav$/, '')) : null;
try {
  if (!a[0] || a[0] === '--help') console.log(HELP);
  else if (a[0] === '--list') console.log(VOICES.join('\n') + '\n\nFirst letter: a American, b British, e Spanish, f French, h Hindi, i Italian. Second: f female, m male.\nThe strongest: af_heart, af_bella, then am_michael, am_fenrir, am_puck, bf_emma, bm_george.');
  else if (a[0] === '--setup') setup();
  else {
    const audition = a[0] === '--audition', script = audition ? null : resolve(a[0]); if (script && !existsSync(script)) die('No such file: ' + script);
    const needs = audition || (() => { const s = JSON.parse(readFileSync(script)); return !s.command && s.lines.some(l => !l.file && !s.voices?.[l.who || 'narrator']?.command); })();
    if (needs && !ready()) die('The voice engine is not here yet. Run: node voice.mjs --setup   (about 380 MB, once)');
    if (audition) { const f = join(tmpdir(), 'om-aud.json'), v = ['af_heart', 'af_bella', 'bf_emma', 'am_michael', 'am_fenrir', 'am_puck', 'bm_george']; writeFileSync(f, JSON.stringify({ voices: Object.fromEntries(v.map(x => [x, { voice: x }])), lines: v.map(x => ({ id: x, who: x, text: a[1], after: .7 })) })); make(f, out || resolve('audition')); rmSync(f); }
    else make(script, out || script.replace(/\.json$/, ''));
  }
} catch (e) { die(e.message); }
