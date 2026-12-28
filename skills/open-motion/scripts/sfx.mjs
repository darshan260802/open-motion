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
const MOODS = { // chords as midi notes, one per bar
  calm: { ch: [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 64, 67], [55, 59, 62, 69]], kick: 0, hat: 0, arp: .5, cut: 900 },
  pulse: { ch: [[57, 60, 64, 67], [57, 60, 65, 69], [55, 59, 62, 67], [52, 59, 62, 67]], kick: 1, hat: .6, arp: .7, cut: 1300 },
  bright: { ch: [[48, 55, 64, 71], [53, 57, 64, 69], [57, 60, 64, 67], [55, 59, 62, 69]], kick: 1, hat: .8, arp: 1, cut: 1900 },
  dark: { ch: [[45, 52, 57, 60], [45, 52, 56, 59], [41, 48, 57, 60], [40, 47, 56, 59]], kick: .8, hat: .3, arp: .35, cut: 700 },
};
function bed(D, { mood = 'calm', bpm = 100, gain = 1, drop = 0, end } = {}) {
  const M = MOODS[mood] || MOODS.calm, n = Math.ceil(D * SR), L = new Float32Array(n), R = new Float32Array(n), beat = 60 / bpm, bar = beat * 4, stop = end ?? D;
  const put = (at, buf, g, pan = 0) => { const s = Math.round(at * SR); for (let i = 0; i < buf.length && s + i < n; i++) { if (s + i < 0) continue; L[s + i] += buf[i] * g * (1 - Math.max(0, pan)); R[s + i] += buf[i] * g * (1 + Math.min(0, pan)); } };
  const kick = tone(150, 44, 28, .34, 11)(1), hat = noiseHit(.06, 8200, 1.2, 75, 'h')(1), clap = noiseHit(.16, 1700, 1, 26)(1), duck = t => M.kick && t >= drop ? .45 + .55 * Math.min(1, (t % beat) / (beat * .7)) : 1;
  for (let b = 0; b * bar < stop; b++) {
    const ch = M.ch[b % 4], t0 = b * bar, len = bar + .5;
    ch.forEach((note, v) => { const f = midi(note), lp = [svf(M.cut, .8, 'l'), svf(M.cut, .8, 'l')]; for (const s of [0, 1]) { const det = 1 + (s ? 1 : -1) * .0032, saw = x => 2 * (x % 1) - 1; put(t0, make(len, t => lp[s](saw(f * det * t + v * .27) + saw(f / det * t + .4), t) * Math.min(1, t / .25) * Math.min(1, (len - t) / .5) * duck(t0 + t)), .045, s ? .8 : -.8); } });
    put(t0, make(bar, t => Math.sin(TAU * midi(ch[0] - 12) * t) * Math.min(1, t / .02, (bar - t) / .05) * duck(t0 + t)), t0 >= drop ? .17 : .07);
    for (let s = 0; s < 8; s++) { const at = t0 + s * beat / 2; if (at >= stop) break; const nt = ch[[0, 2, 3, 1, 2, 3, 1, 2][s]] + 12; if (M.arp) for (const [e, g] of [[0, 1], [beat * .75, .35], [beat * 1.5, .14]]) put(at + e, bell(midi(nt), .5, 9, [[1, 1], [2, .25], [3, .08]])(1), .13 * M.arp * g, (s % 2 ? .5 : -.5) * (e ? -1 : 1));
      if (M.hat && at >= drop && s % 2) put(at, hat, .07 * M.hat, .2); }
    for (let s = 0; s < 4; s++) { const at = t0 + s * beat; if (at >= stop || at < drop - .001) continue; if (M.kick) put(at, kick, .42 * M.kick); if (M.kick && s % 2) put(at, clap, .1 * M.kick); }
  }
  for (let i = 0; i < n; i++) { const t = i / SR, g = gain * Math.min(1, t / .15) * Math.max(0, Math.min(1, (D - t) / .9)); L[i] *= g; R[i] *= g; }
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
