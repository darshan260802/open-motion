// open-motion sound. MIT. Every sound is synthesised here, so there are no samples to license.
import { writeFileSync } from 'node:fs';
const SR = 48000, TAU = Math.PI * 2;
const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), (s ^ s >>> 14) >>> 0) / 2147483648 - 1);
const make = (d, f) => { const a = new Float32Array(Math.ceil(d * SR)); for (let i = 0; i < a.length; i++) a[i] = f(i / SR, i); return a; };
const ex = (t, k) => Math.exp(-t * k), atk = (t, a) => Math.min(1, t / a);
// state-variable filter, cutoff may move over time
const svf = (cut, q, mode) => { let l = 0, b = 0; return (x, t) => { const f = 2 * Math.sin(Math.PI * Math.min(.22, (typeof cut === 'function' ? cut(t) : cut) / SR)); l += f * b; const h = x - l - b / q; b += f * h; return mode === 'l' ? l : mode === 'h' ? h : b; }; };
const sweep = (f0, f1, k) => t => TAU * (f1 * t + (f0 - f1) * (1 - Math.exp(-k * t)) / k); // phase of a falling/rising tone
const noiseHit = (d, cut, q, k, mode = 'b', a = .001) => p => { const r = rng(7), f = svf(cut * p, q, mode); return make(d, t => f(r(), t) * ex(t, k) * atk(t, a)); };
const air = (d, lo, hi, peak = .55, q = 1.1) => p => { const r = rng(11), f = svf(t => p * (lo + (hi - lo) * Math.exp(-(((t / d - peak) / .22) ** 2))), q, 'b'); return make(d, t => { const x = t / d; const e = x < peak ? (x / peak) ** 2.2 : ((1 - x) / (1 - peak)) ** 1.8; return f(r(), t) * e * .9; }); };
const bell = (fr, d, k, parts = [[1, 1], [2.76, .35], [5.4, .15]]) => p => make(d, t => parts.reduce((s, [m, g], i) => s + Math.sin(TAU * fr * p * m * t) * g * ex(t, k * (1 + i * .8)), 0) * atk(t, .002) * .5);
const seq = (...xs) => p => { const L = xs.map(([at, f, g = 1]) => [Math.round(at * SR), f(p), g]), n = Math.max(...L.map(([a, b]) => a + b.length)), out = new Float32Array(n); for (const [a, b, g] of L) for (let i = 0; i < b.length; i++) out[a + i] += b[i] * g; return out; };
const tone = (f0, f1, k, d, dk, a = .001) => p => { const ph = sweep(f0 * p, f1 * p, k); return make(d, t => Math.sin(ph(t)) * ex(t, dk) * atk(t, a)); };

export const SFX = {
  click: seq([0, noiseHit(.03, 3800, 2, 220), .7], [0, tone(1900, 900, 200, .03, 170), .35], [.055, noiseHit(.025, 5200, 2, 260), .4]),
  tap: seq([0, tone(420, 190, 70, .09, 55), .7], [0, noiseHit(.02, 2600, 1.4, 260), .4]),
  toggle: seq([0, tone(620, 380, 90, .05, 90), .5], [.06, tone(940, 760, 90, .06, 80), .55], [.06, noiseHit(.02, 5000, 2, 300), .3]),
  tick: noiseHit(.02, 6500, 3, 320),
  key: seq([0, noiseHit(.035, 2300, 1.5, 150), .5], [0, noiseHit(.015, 6200, 2, 380), .35], [0, tone(210, 140, 60, .04, 90), .3]),
  pop: tone(320, 1150, 38, .1, 38), bubble: seq([0, tone(300, 900, 30, .08, 42), .6], [.07, tone(480, 1400, 30, .08, 46), .45]),
  drop: seq([0, tone(1500, 520, 45, .06, 50), .45], [.04, tone(420, 1500, 16, .22, 17), .6]),
  whoosh: air(.55, 250, 2600), 'whoosh-soft': air(.8, 180, 1100, .5, .8), swipe: air(.24, 700, 5200, .45), 'whoosh-deep': air(.9, 90, 620, .6, 1.4),
  hit: seq([0, tone(210, 46, 26, .5, 8), 1], [0, noiseHit(.12, 1500, .8, 42), .7]),
  thud: seq([0, tone(130, 52, 30, .28, 15), .95], [0, noiseHit(.05, 500, .8, 80, 'l'), .6]),
  boom: seq([0, tone(120, 32, 9, 1.6, 2.6), 1], [0, noiseHit(1, 260, .8, 5, 'l'), 1]),
  sub: tone(62, 38, 3, 1.1, 3.4, .01),
  riser: p => { const r = rng(3), f = svf(t => p * (300 + 5200 * (t / 1.5) ** 2.4), 2.2, 'b'); return make(1.5, t => (f(r(), t) * .5 + Math.sin(TAU * p * (180 * t + 220 * t ** 3 / 3)) * .12) * (t / 1.5) ** 2); },
  reverse: p => bell(620, 1.1, 5)(p).reverse(),
  shimmer: p => { const r = rng(21), n = Array.from({ length: 14 }, (_, i) => [i * .045, bell([1318, 1568, 1976, 2349, 2637, 3136][(r() * 3 + 3) | 0], .7, 8, [[1, 1], [2, .2]]), .22]); return seq(...n)(p); },
  chime: seq([0, bell(1046.5, 1.4, 4), .6], [.09, bell(1568, 1.4, 4), .5]), ding: bell(1318.5, 1.3, 4.5),
  success: seq([0, bell(784, .9, 6), .5], [.1, bell(1046.5, .9, 6), .5], [.2, bell(1568, 1.4, 4), .55]),
  error: seq([0, tone(220, 200, 20, .13, 14), .6], [.15, tone(170, 150, 20, .22, 12), .7]),
  glitch: p => { const r = rng(5); let h = 0; return make(.28, (t, i) => { if (i % 190 === 0) h = r(); const g = (Math.floor(t * 46) * 7 % 5) < 3 ? 1 : 0; return h * g * .45 * (1 - t / .28); }); },
  paper: p => { const r = rng(9), f = svf(3400 * p, .8, 'b'); return make(.3, t => f(r(), t) * (.4 + .6 * Math.abs(Math.sin(t * 61) * Math.sin(t * 23))) * Math.sin(Math.PI * t / .3)); },
  shutter: seq([0, noiseHit(.03, 2800, 1.4, 160), .7], [.07, noiseHit(.05, 1800, 1.4, 110), .6]),
  blocks: seq([0, tone(480, 300, 60, .06, 60), .5], [.045, tone(560, 360, 60, .06, 60), .4], [.09, tone(430, 280, 60, .07, 55), .5]),
};

const midi = n => 440 * 2 ** ((n - 69) / 12);
const MOODS = { // four chords as midi notes, one per bar
  calm: { ch: [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 64, 67], [55, 59, 62, 69]], cut: 900, drums: 0 },
  pulse: { ch: [[57, 60, 64, 67], [53, 57, 60, 69], [48, 55, 60, 67], [55, 59, 62, 67]], cut: 1300, drums: 1 },
  bright: { ch: [[48, 55, 64, 71], [53, 57, 64, 69], [57, 60, 64, 67], [55, 59, 62, 69]], cut: 1900, drums: 1 },
  dark: { ch: [[45, 52, 57, 60], [45, 52, 56, 59], [41, 48, 57, 60], [40, 47, 56, 59]], cut: 700, drums: .85 },
  epic: { ch: [[50, 57, 62, 65], [46, 53, 58, 65], [41, 53, 57, 60], [48, 55, 60, 64]], cut: 1500, drums: 1 },
};
const LEVEL = { hold: 0, lift: 1, hush: 1, groove: 2, full: 3, end: 4 };
/* sections: [[seconds, 'hold' | 'lift' | 'groove' | 'full' | 'hush' | 'end'], ...] so the score follows the film.
   hold: a clock and a low note. lift: chords and bells. groove, full: drums and bass. hush: everything steps back. end: one last chord. */
function bed(D, { mood = 'calm', bpm = 100, gain = 1, drop, sections } = {}) {
  const M = MOODS[mood] || MOODS.calm, n = Math.ceil(D * SR), beat = 60 / bpm, bar = beat * 4, bus = () => [new Float32Array(n), new Float32Array(n)], pad = bus(), key = bus(), low = bus(), drum = bus(), lead = bus();
  const S = (sections || (M.drums ? drop ? [[0, 'lift'], [drop, 'groove']] : [[0, 'groove']] : [[0, 'lift']])).map(([t, l]) => ({ t, l: LEVEL[l] ?? 2, name: l })), r = rng(17);
  const put = (b, at, x, g, pan = 0) => { const s = Math.round(at * SR), a = g * Math.sqrt((1 - pan) / 2) * 1.414, c = g * Math.sqrt((1 + pan) / 2) * 1.414; for (let i = Math.max(0, -s); i < x.length && s + i < n; i++) { b[0][s + i] += x[i] * a; b[1][s + i] += x[i] * c; } };
  const env = (t, d, a, z) => Math.min(1, t / a, Math.max(0, (d - t) / z)), saw = x => 2 * (x - Math.floor(x)) - 1;
  const chord = (at, ch, d, cut, g) => { for (const m of ch) for (const side of [-1, 1]) { const f = midi(m), f1 = svf(cut, .75, 'l'), ph = [r(), r(), r()], det = [3, 8, 13].map(c => f * 2 ** (side * c / 1200)); put(pad, at, make(d, t => f1((saw(det[0] * t + ph[0]) + saw(det[1] * t + ph[1]) + saw(det[2] * t + ph[2])) / 3, t) * env(t, d, .3, .6)), g, side * .8); } };
  const PC = {}, pluck = m => PC[m] ||= make(.5, t => { let s = 0; for (let k = 1; k < 6; k++) s += Math.sin(TAU * midi(m) * k * t) * Math.exp(-t * (7 + k * 3)) / k ** 1.25; return s * Math.min(1, t / .002) * .5; });
  const BC = {}, bellN = m => BC[m] ||= make(2, t => (Math.sin(TAU * midi(m) * t) * ex(t, 2.2) + .4 * Math.sin(TAU * midi(m) * 2 * t) * ex(t, 3.6) + .15 * Math.sin(TAU * midi(m) * 3.01 * t) * ex(t, 7)) * Math.min(1, t / .003) * .5);
  const bass = (m, d) => { const f = midi(m), l = svf(420, .8, 'l'); return make(d, t => Math.tanh((Math.sin(TAU * f * t) + .4 * l(saw(f * t) + saw(f * 1.004 * t), t)) * 1.2) * env(t, d, .006, .05)); };
  const kick = make(.4, t => Math.tanh(1.6 * Math.sin(TAU * (46 * t + 119 * (1 - Math.exp(-t * 34)) / 34)) * ex(t, 8.5))), cf = svf(1900, .9, 'b'), clap = make(.22, t => cf(r(), t) * (ex(t, 26) + (t > .01 ? ex(t - .01, 60) : 0)) * .9), hf = svf(9500, 1, 'h'), hat = make(.12, t => hf(r(), t) * ex(t, 42)), hf2 = svf(9500, 1, 'h'), tickS = make(.05, t => hf2(r(), t) * ex(t, 120)), sub = make(2.6, t => Math.sin(TAU * (33 * t + 60 * (1 - Math.exp(-t * 8)) / 8)) * ex(t, 1.7));
  const roll = (at, d, g) => { const k = Math.round(d / (beat / 8)); for (let i = 0; i < k; i++) { const f = svf(2200, 1, 'h'); put(drum, at + i * beat / 8, make(.07, t => f(r(), t) * ex(t, 50)), .02 + g * (i / k) ** 2); } };
  const kicks = [], arp = [0, 2, 3, 1, 2, 3, 1, 2];
  S.forEach((s, si) => {
    const end = S[si + 1]?.t ?? D, len = end - s.t, up = S[si + 1] && S[si + 1].l > s.l && S[si + 1].l < 4; if (up && len > beat * 3) roll(end - beat * 3, beat * 3, .13);
    if (si && s.l >= 2) put(low, s.t, sub, .42);
    if (s.l === 4) { const c = M.ch[mood === 'epic' ? 0 : 2]; put(low, s.t, sub, .5); put(drum, s.t, kick, .6); chord(s.t, [c[0] - 12, ...c, c[1] + 12], Math.max(1, D - s.t), M.cut * 1.5, .075); [0, 1, 2, 3].forEach(i => put(lead, s.t + i * beat / 4, bellN(c[i] + 24), .2, .5 * (-1) ** i)); put(lead, s.t + beat * 3, bellN(c[2] + 24), .12, -.3); return; }
    for (let b = 0; b * bar < len - .01; b++) { const a = s.t + b * bar, ch = M.ch[b % 4], d = Math.min(bar, end - a), root = ch[0] - (ch[0] > 50 ? 24 : 12) + (ch[0] - 24 < 28 && ch[0] > 50 ? 12 : 0), open = s.l === 0 ? .4 : s.name === 'hush' ? .6 : .85 + .2 * s.l;
      chord(a, s.l === 0 ? [ch[0] - 12, ch[1]] : ch, d + (s.l > 1 ? .3 : .5), M.cut * open, s.l === 0 ? .06 : .062);
      for (let q = 0; q * beat < d - .01; q++) { const at = a + q * beat, left = end - at;
        if (s.l === 0) for (let i = 0; i < 4; i++) put(drum, at + i * beat / 4, tickS, .05 + .1 * ((at - s.t) / len) ** 2, .5 * (-1) ** i);
        if (s.l > 0) for (let i = 0; i < 4; i++) { if (s.l === 1 && i % 2) continue; const m = ch[arp[(q * 4 + i) % 8]] + 12 * (1 + (s.l === 3 && q > 1 ? 1 : 0)); put(key, at + i * beat / 4, pluck(m), (i % 2 ? .07 : .125), .45 * (-1) ** i); put(key, at + (i + 3) * beat / 4, pluck(m), .035, -.6 * (-1) ** i); }
        if (s.l === 1 && s.name !== 'hush' && q % 2 === 0) put(lead, at, bellN(ch[(q / 2 + b) % 2 ? 3 : 2] + 12), .14, .3 * (-1) ** (b + q / 2));
        if (s.l > 1 && M.drums) { put(drum, at, kick, .56 * M.drums); kicks.push(at); if (q % 2) put(drum, at, clap, .27 * M.drums, .05); if (left > beat / 2) put(drum, at + beat / 2, hat, .15 * M.drums, .2); if (s.l > 2) for (const e of [.25, .75]) put(drum, at + e * beat, tickS, .07, -.4); }
        if (s.l > 1) { put(low, at, bass(root, beat * .8), .3); if (q % 2 === 0 && left > beat * .75) put(low, at + beat * .75, bass(root + 12, beat * .22), .22); }
        if (s.l > 2) { const mel = [3, null, 2, 3, null, 1, 2, null][(b * 4 + q) % 8]; if (mel !== null) put(lead, at + (q % 2 ? beat / 2 : 0), bellN(ch[mel] + 24), .15, .15); } } } });
  const duck = new Float32Array(n).fill(1), dl = Math.round(beat * .72 * SR); for (const k of kicks) { const a = Math.round(k * SR); for (let i = 0; i < dl && a + i < n; i++) duck[a + i] = Math.min(duck[a + i], .4 + .6 * (i / dl) ** .8); }
  // a hall: eight combs and two allpasses a side
  const L = new Float32Array(n), R = new Float32Array(n); [L, R].forEach((out, c) => { const send = new Float32Array(n); for (let i = 0; i < n; i++) send[i] = pad[c][i] * .3 + key[c][i] * .55 + lead[c][i] * .9 + drum[c][i] * .06; const hp = svf(220, .7, 'h'); for (let i = 0; i < n; i++) send[i] = hp(send[i], 0); let wet = new Float32Array(n);
    for (const d0 of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) { const d = Math.round(d0 * SR / 44100) + c * 25, buf = new Float32Array(d); let p = 0, lp = 0; for (let i = 0; i < n; i++) { const y = buf[p]; lp = y * .72 + lp * .28; buf[p] = send[i] + lp * .86; if (++p === d) p = 0; wet[i] += y * .12; } }
    for (const d0 of [556, 225]) { const d = d0 + c * 23, buf = new Float32Array(d); let p = 0; for (let i = 0; i < n; i++) { const y = buf[p], x = wet[i]; buf[p] = x + y * .5; wet[i] = y - x * .5; if (++p === d) p = 0; } }
    for (let i = 0; i < n; i++) { const t = i / SR; out[i] = ((pad[c][i] * 1.25 + key[c][i] + lead[c][i]) * duck[i] + low[c][i] * (.45 + .55 * duck[i]) + drum[c][i] + wet[i] * .5) * gain * Math.min(1, t / .05) * Math.max(0, Math.min(1, (D - t) / .9)); } });
  return [L, R];
}
export function mix({ dur, cues = [], music = null }) {
  const n = Math.ceil(dur * SR); let [L, R] = music ? bed(dur, music) : [new Float32Array(n), new Float32Array(n)];
  const wet = new Float32Array(n);
  for (const { t, s, g = 1, p = 1, pan = 0 } of cues) {
    if (!SFX[s]) { console.warn(`unknown sound "${s}". Known: ${Object.keys(SFX).join(', ')}`); continue; }
    const b = SFX[s](p), at = Math.round(t * SR), a = .5 * g; // cue time = the moment the sound starts
    for (let i = 0; i < b.length; i++) { const j = at + i; if (j < 0 || j >= n) continue; L[j] += b[i] * a * (1 - Math.max(0, pan)); R[j] += b[i] * a * (1 + Math.min(0, pan)); wet[j] += b[i] * a; }
  }
  for (const [d, g] of [[.029, .1], [.043, .08], [.071, .06], [.113, .04], [.167, .025]]) { const k = Math.round(d * SR), k2 = k + 331; for (let i = n - 1; i >= 0; i--) { if (i >= k) L[i] += wet[i - k] * g; if (i >= k2) R[i] += wet[i - k2] * g; } } // small room
  for (let i = 0; i < n; i++) { const e = Math.min(1, (n - i) / (SR * .04)); L[i] = Math.tanh(L[i] * 1.25) * .85 * e; R[i] = Math.tanh(R[i] * 1.25) * .85 * e; }
  return [L, R];
}
export function writeWav(path, [L, R]) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-1, Math.min(1, L[i])) * 32767 | 0, 44 + i * 4); b.writeInt16LE(Math.max(-1, Math.min(1, R[i])) * 32767 | 0, 46 + i * 4); }
  writeFileSync(path, b);
}
