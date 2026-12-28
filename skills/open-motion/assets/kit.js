/* open-motion kit. MIT. The picture is a pure function of time: film.seek(t) always draws the same frame. */
(() => {
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, p) => a + (b - a) * p;
const bez = (x1, y1, x2, y2) => x => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const f = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  let lo = 0, hi = 1, u = x; for (let i = 0; i < 24; i++) { f(x1, x2, u) < x ? lo = u : hi = u; u = (lo + hi) / 2; } return f(y1, y2, u);
};
// spring(b): b = 0 settles without overshoot, .3 lively, .5 toy-like
const spring = (b = .25) => { const z = 1 - b, w = 7.2 / z, wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z)); return p => p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-z * w * p) * (Math.cos(wd * p) + z * w / wd * Math.sin(wd * p)) * (1 - p ** 6); };
const E = { linear: p => clamp(p), out: bez(.16, 1, .3, 1), soft: bez(.33, 0, .2, 1), inOut: bez(.76, 0, .24, 1), in: bez(.7, 0, .84, 0), quick: bez(.3, .8, .3, 1), hold: p => p < 1 ? 0 : 1, spring, bez, pop: spring(.35), settle: spring(.12) };
const ease = e => typeof e === 'function' ? e : E[e] || E.out;
const rng = (s = 1) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h1 = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const noise = (t, seed = 0) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(h1(i + seed * 57), h1(i + 1 + seed * 57), u) * 2 - 1; };
const hex = c => { if (c[0] !== '#') { const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; } c = c.slice(1); if (c.length === 3) c = [...c].map(x => x + x).join(''); return [0, 2, 4, 6].map(i => i < c.length ? parseInt(c.slice(i, i + 2), 16) / (i === 6 ? 255 : 1) : 1); };
const blend = (a, b, p) => { if (typeof a === 'string') { const A = hex(a), B = hex(b), q = clamp(p); return `rgba(${A.slice(0, 3).map((v, i) => Math.round(lerp(v, B[i], q)))},${lerp(A[3], B[3], q)})`; } return lerp(a, b, p); };
const DEF = { x: 0, y: 0, z: 0, s: 1, sx: 1, sy: 1, r: 0, rx: 0, ry: 0, skew: 0, o: 1, blur: 0, bright: 1, sat: 1 };
const PX = { w: 'width', h: 'height', rad: 'borderRadius', left: 'left', top: 'top', ls: 'letterSpacing', fs: 'fontSize' }, COL = { bg: 'backgroundColor', color: 'color', border: 'borderColor' };

window.Film = (opt = {}) => {
  const { w = 1920, h = 1080, dur = 8, bpm = 100, bg } = opt, stage = document.getElementById('stage'), $ = (q, root = stage) => typeof q === 'string' ? [...root.querySelectorAll(q)] : q instanceof Element ? [q] : [...q];
  Object.assign(stage.style, { width: w + 'px', height: h + 'px' }, bg && { background: bg });
  const T = new Map(), adds = new Map(), draws = [], cues = [], waits = []; let music = opt.music || null, cur = 0;
  const render = location.search.includes('render'); if (render) document.body.classList.add('render');
  const tracks = el => { if (!T.has(el)) T.set(el, {}); return T.get(el); };

  const F = {
    w, h, dur, bpm, stage, E, rng, noise, clamp, lerp, blend, $: q => $(q)[0], $$: $,
    beat: n => n * 60 / bpm,
    /* to(target, start, length, {prop: end | [start, end]}, ease) */
    to(q, t0, d, props, e = 'out') { for (const el of $(q)) { const tr = tracks(el); for (const k in props) { const v = props[k], a = Array.isArray(v); if (!tr[k] && !a && (PX[k] || COL[k])) base(el, k); (tr[k] ||= []).push({ t0, d: Math.max(d, 1e-4), from: a ? v[0] : undefined, to: a ? v[1] : v, e: ease(e) }); tr[k].sort((a, b) => a.t0 - b.t0); } } return F; },
    /* a cut: the new value is already there on the frame at t */
    set(q, t, props) { return F.to(q, t - 2e-3, 0, props, 'hold'); },
    /* same move on many elements, one after another; stagger may be a function (i, n) => seconds */
    each(q, t0, stagger, d, props, e) { const L = $(q); L.forEach((el, i) => F.to(el, t0 + (typeof stagger === 'function' ? stagger(i, L.length) : i * stagger), d, typeof props === 'function' ? props(i, L.length) : props, e)); return F; },
    show(q, a, b = 1e9) { F.set(q, a, { o: [0, 1] }); if (b < 1e9) F.set(q, b, { o: 0 }); return F; },
    /* continuous motion on top of tracks: add(target, (t, i) => ({x, y, r...})) */
    add(q, fn) { $(q).forEach((el, i) => { tracks(el); if (!adds.has(el)) adds.set(el, []); adds.get(el).push(t => fn(t, i)); }); return F; },
    float(q, amt = 8, speed = .35, seed = 1) { return F.add(q, (t, i) => ({ x: noise(t * speed, seed + i * 3) * amt, y: noise(t * speed + 9, seed + i * 3 + 1) * amt, r: noise(t * speed, seed + i * 3 + 2) * amt * .08 })); },
    /* for seamless loops: both end exactly where they began. wave(t, turns, phase) -1..1; drift(t, seed) smooth noise */
    wave: (t, n = 1, ph = 0) => Math.sin((t / dur * n + ph) * Math.PI * 2),
    drift: (t, seed = 0, n = 2) => { const p = ((t / dur) % 1 + 1) % 1, a = noise(p * n, seed), b = noise(p * n - n, seed); return a * (1 - p) + b * p; },
    draw(fn) { draws.push(fn); return F; },
    cue(t, s, g = 1, p = 1, pan = 0) { cues.push({ t, s, g, p, pan }); return F; },
    music(m) { music = { bpm, ...m }; return F; },
    /* voice-over timings, when the page loads voice.js: line(id) -> {start, end, words}, loud(t, who) -> 0..1 */
    line(id) { const l = window.VOICE?.lines.find(l => l.id === id); if (!l) throw new Error(`voice.js has no line "${id}"`); return l; },
    loud(t, who) { let v = 0; for (const l of window.VOICE?.lines || []) if ((!who || l.who === who) && t >= l.start && t < l.end) { const f = (t - l.start) * 60, i = Math.floor(f); v = Math.max(v, lerp(l.level[i] ?? 0, l.level[i + 1] ?? 0, f - i)); } return v; },
    val(q, k, t = cur) { return value($(q)[0], k, t); },
    /* wrap text in spans; <br> and inner tags stay as they are */
    split(q, by = 'chars') { const out = [], walk = n => { if (n.nodeType === 1) return [...n.childNodes].forEach(walk); if (n.nodeType !== 3) return; const fr = document.createDocumentFragment(); for (const wd of n.data.split(/(\s+)/)) { if (!wd) continue; if (/^\s+$/.test(wd)) { fr.append(' '); continue; } const s = document.createElement('span'); s.className = 'w'; fr.append(s); if (by === 'words') { s.textContent = wd; out.push(s); } else for (const c of new Intl.Segmenter().segment(wd)) { const g = document.createElement('span'); g.className = 'c'; g.textContent = c.segment; s.append(g); out.push(g); } } n.replaceWith(fr); }; $(q).forEach(walk); return out; },
    type(q, t0, cps = 22, { sound = true, caret } = {}) { for (const el of $(q)) { const cs = F.split(el), r = rng(cs.length); let t = t0; const at = cs.map(c => { const a = t; t += (.6 + r() * .8) / cps * (/[,.!?]/.test(c.textContent) ? 3 : 1); return a; }); cs.forEach((c, i) => { F.show(c, at[i]); if (sound && i % 2 === 0) F.cue(at[i], 'key', .35, .92 + r() * .16); });
      if (caret) { const k = document.createElement('span'); k.style.cssText = `position:absolute;width:.06em;height:1.05em;background:${caret};border-radius:2px`; el.style.position = el.style.position || 'relative'; el.append(k); F.draw(tt => { let n = at.filter(a => a <= tt).length, c = cs[Math.max(0, n - 1)]; k.style.left = (c.offsetLeft + (n ? c.offsetWidth : 0) + 2) + 'px'; k.style.top = (c.offsetTop + c.offsetHeight * .08) + 'px'; k.style.opacity = tt < t0 - .6 || tt > t + .8 ? 0 : tt > t || tt < t0 ? +((tt * 1.8 % 1) < .55) : 1; }); } F.typedAt = t; } return F; },
    count(q, t0, d, a, b, fmt = v => Math.round(v).toLocaleString('en-US'), e = 'out') { const f = ease(e), els = $(q); return F.draw(t => els.forEach(el => el.textContent = fmt(lerp(a, b, f(clamp((t - t0) / d)))))); },
    /* camera over a .world: keys [{t: start, d, x, y: the world point in the middle of the frame, z: zoom, r}] */
    cam(q, keys, { drift = 0 } = {}) { const el = $(q)[0]; F.camAt = t => { let c = { x: w / 2, y: h / 2, z: 1, r: 0, ...keys[0] }; for (const k of keys.slice(1)) { if (t < k.t) break; const p = ease(k.e || 'inOut')(clamp((t - k.t) / k.d)), n = { ...c, ...k }; c = { x: lerp(c.x, n.x, p), y: lerp(c.y, n.y, p), z: Math.exp(lerp(Math.log(c.z), Math.log(n.z), p)), r: lerp(c.r, n.r, p) }; } if (drift) { c.x += noise(t * .4, 91) * drift / c.z; c.y += noise(t * .4, 92) * drift / c.z; } return c; };
      const at = F.camAt; return F.draw(t => { const c = at(t); el.style.transform = `translate(${w / 2}px,${h / 2}px) rotate(${c.r}deg) scale(${c.z}) translate(${-c.x}px,${-c.y}px)`; }); },
    /* cursor keys [{t: arrival, x, y, click: bool, d: travel}] ; the press lands .1 s after arrival */
    cursor(keys, { size = 56, parent = stage, kind = 'arrow', color = '#111', sound = 'click', hide } = {}) {
      const el = document.createElement('div'); el.className = 'abs'; el.style.cssText = `left:0;top:0;width:${size}px;height:${size}px;z-index:50;pointer-events:none;transform-origin:${kind === 'arrow' ? '18% 10%' : '50% 50%'};`;
      el.innerHTML = kind === 'arrow' ? `<svg viewBox="0 0 24 24" width="100%" height="100%" style="overflow:visible;filter:drop-shadow(0 3px 4px #0005)"><path d="M4.2 2.4 L4.2 19.2 L8.7 15.2 L11.6 21.6 L14.7 20.2 L11.8 13.9 L17.9 13.4 Z" fill="${color}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>` : `<div style="width:100%;height:100%;border-radius:50%;background:#ffffff66;border:3px solid #fffc;box-shadow:0 6px 20px #0004"></div>`;
      parent.append(el); const off = kind === 'arrow' ? [size * .175, size * .1] : [size / 2, size / 2], presses = keys.filter(k => k.click).map(k => k.t + .1);
      if (sound) presses.forEach(t => F.cue(t, kind === 'arrow' ? sound : 'tap', .9));
      return F.draw(t => { let c = keys[0], i = 1; for (; i < keys.length && t >= keys[i].t; i++) c = keys[i]; const n = keys[i]; let x = c.x, y = c.y;
        if (n) { const dist = Math.hypot(n.x - c.x, n.y - c.y), d = Math.min(n.d || clamp(.32 + dist / 1900, .35, .95), n.t - c.t - (c.click ? .22 : 0)), p = clamp((t - (n.t - d)) / d), q = p ** 3 * (p * (p * 6 - 15) + 10), bow = Math.sin(Math.PI * q) * dist * .07; x = lerp(c.x, n.x, q) + (n.y - c.y) / (dist || 1) * bow; y = lerp(c.y, n.y, q) - (n.x - c.x) / (dist || 1) * bow; }
        let s = 1; for (const a of presses) { const u = t - a; if (u > -.07 && u < .22) s = u < 0 ? 1 - .16 * (1 + u / .07) : 1 - .16 * (1 - E.out(u / .22)); }
        el.style.transform = `translate(${x - off[0]}px,${y - off[1]}px) scale(${s})`; el.style.opacity = hide && t > hide ? 1 - clamp((t - hide) / .25) : 1; }); },
    /* fragment shader on a <canvas>; uniforms u_t, u_res + your own. scale < 1 renders smaller: fine for soft pictures */
    shader(q, frag, { scale = .5, uniforms = () => ({}) } = {}) {
      const cv = $(q)[0], gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false }); if (!gl) throw new Error('WebGL is off in this browser');
      const W = cv.offsetWidth || w, H = cv.offsetHeight || h; cv.width = W * scale; cv.height = H * scale;
      const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const own = uniforms(0), decl = Object.entries(own).map(([k, v]) => `uniform ${v.length ? 'vec' + v.length : 'float'} ${k};`).join('\n');
      const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform float u_t;uniform vec2 u_res;${decl}\n${GLSL}\n${frag}`)); gl.linkProgram(P); gl.useProgram(P);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
      const L = {}, loc = n => L[n] ??= gl.getUniformLocation(P, n);
      return F.draw(t => { let n = cv; while (n && n !== stage) { if (n.style.visibility === 'hidden') return; n = n.parentElement; } gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(loc('u_t'), t); gl.uniform2f(loc('u_res'), cv.width, cv.height); const u = uniforms(t); for (const k in u) u[k].length ? gl['uniform' + u[k].length + 'f'](loc(k), ...u[k]) : gl.uniform1f(loc(k), u[k]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }); },
    /* 2D canvas that is sharp at any render size: fn(ctx, t) in stage pixels */
    canvas(q, fn) { const cv = $(q)[0], c = cv.getContext('2d'); let k = 0; return F.draw(t => { const W = cv.offsetWidth, H = cv.offsetHeight, d = render ? devicePixelRatio : 1; if (k !== d || cv.width !== Math.round(W * d)) { k = d; cv.width = Math.round(W * d); cv.height = Math.round(H * d); } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); fn(c, t, W, H); }); },
    /* real refraction: whatever is behind this round element is bent through it (Chrome) */
    lens(q, { size = 300, power = 1, rim = .2, blur = 0, tint = 1.06 } = {}) {
      const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + .5) / N * 2 - 1, v = (j + .5) / N * 2 - 1, r = Math.hypot(u, v), k = Math.min(1, .34 * r + .66 * clamp((r - (1 - rim)) / rim) ** 2.2), o = (j * N + i) * 4; im.data[o] = 128 - 127 * (u / (r || 1)) * k; im.data[o + 1] = 128 - 127 * (v / (r || 1)) * k; im.data[o + 2] = 128; im.data[o + 3] = 255; }
      x.putImageData(im, 0, 0); const id = 'lens' + Math.random().toString(36).slice(2), src = cv.toDataURL(), S = size * .5 * power, ch = (n, m, k) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${S * k}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" values="${m}" result="c${n}"/>`;
      const s = document.createElement('div'); s.style.cssText = 'position:absolute;width:0;height:0'; s.innerHTML = `<svg width="0" height="0"><filter id="${id}" x="0" y="0" width="${size}" height="${size}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${src}" x="0" y="0" width="${size}" height="${size}" preserveAspectRatio="none" result="m"/>${ch(1, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0', 1)}${ch(2, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0', 1.07)}${ch(3, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0', 1.14)}<feBlend in="c1" in2="c2" mode="screen" result="a"/><feBlend in="a" in2="c3" mode="screen"/></filter></svg>`; document.body.append(s);
      waits.push(new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src; }));
      for (const el of $(q)) Object.assign(el.style, { width: size + 'px', height: size + 'px', borderRadius: '50%', backdropFilter: `${blur ? `blur(${blur}px) ` : ''}url(#${id}) brightness(${tint})`, boxShadow: `inset 0 0 ${size * .02}px #ffffffcc, inset ${size * .03}px ${size * .05}px ${size * .09}px #ffffff66, inset ${-size * .03}px ${-size * .05}px ${size * .12}px #ffffff33, 0 ${size * .08}px ${size * .2}px #00000038` }); for (const el of $(q)) el.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 100 100" style="position:absolute;inset:0;overflow:visible"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff" stop-opacity=".08"/><stop offset=".7" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".85"/></linearGradient><filter id="${id}b"><feGaussianBlur stdDeviation="1.3"/></filter></defs><circle cx="50" cy="50" r="49.2" fill="none" stroke="url(#${id}a)" stroke-width="1.5"/><path d="M13 40 A39 39 0 0 1 40 12.500" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85" filter="url(#${id}b)"/><path d="M66 86 A40 40 0 0 0 84 69" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".55" filter="url(#${id}b)"/></svg>`); return F; },
    /* voxels: 3D cubes on a 2D canvas. list(t) -> [{x,y,z,s,c}] ; view(t) -> {yaw,pitch,zoom,x,y,persp} */
    voxels(q, list, view) { const V = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], FC = [[[0, 1, 2, 3], [0, 0, -1]], [[5, 4, 7, 6], [0, 0, 1]], [[4, 0, 3, 7], [-1, 0, 0]], [[1, 5, 6, 2], [1, 0, 0]], [[4, 5, 1, 0], [0, -1, 0]], [[3, 2, 6, 7], [0, 1, 0]]], Lt = [-.3, -.66, -.69], cache = {};
      return F.canvas(q, (c, t, W, H) => { const v = { yaw: .6, pitch: .5, zoom: 40, x: W / 2, y: H / 2, persp: 40, ...view(t) }, cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch), rot = (x, y, z) => { const a = x * cy + z * sy, b = -x * sy + z * cy; return [a, y * cp - b * sp, y * sp + b * cp]; };
        const L = list(t).filter(p => p.s > .01).map(p => ({ p, d: rot(p.x, p.y, p.z) })).sort((a, b) => b.d[2] - a.d[2]), nrm = FC.map(f => rot(...f[1])), vs = V.map(a => rot(...a)); c.lineJoin = 'round';
        for (const { p, d } of L) { const hs = p.s / 2, pt = vs.map(a => { const z = d[2] + a[2] * hs, k = v.zoom * v.persp / (v.persp + z); return [v.x + (d[0] + a[0] * hs) * k, v.y + (d[1] + a[1] * hs) * k]; });
          FC.forEach((f, i) => { const n = nrm[i], k = v.persp + d[2]; if (n[0] * d[0] + n[1] * d[1] + n[2] * (k) + hs >= 0) return; const [a, b, e, g] = f[0].map(j => pt[j]); if ((b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) <= 0) return; const lit = Math.round(clamp(.7 + .42 * (n[0] * Lt[0] + n[1] * Lt[1] + n[2] * Lt[2]), .42, 1.12) * 60) / 60, key = p.c + lit; const col = cache[key] ||= shade(p.c, lit); c.fillStyle = c.strokeStyle = col; c.lineWidth = .7; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(...e); c.lineTo(...g); c.closePath(); c.fill(); c.stroke(); }); } }); },
    /* text map -> cubes. Rows of characters, colours = {char: '#hex'}, depth in cubes */
    pixels(rows, colors, depth = 2) { const out = [], W = Math.max(...rows.map(r => r.length)); rows.forEach((r, j) => [...r].forEach((ch, i) => { if (colors[ch]) for (let k = 0; k < depth; k++) out.push({ x: i - W / 2 + .5, y: j - rows.length / 2 + .5, z: k - depth / 2 + .5, s: 1, c: colors[ch] }); })); return out; },
    /* swarm from one cube list to another; p 0..1 */
    swarm(A, B, p, { spread = 6, stagger = .45, e = 'inOut', spin = 1 } = {}) { const n = Math.max(A.length, B.length), f = ease(e), out = []; for (let i = 0; i < n; i++) { const a = A[i % A.length], b = B[i % B.length], u = clamp((p * (1 + stagger) - h1(i + 3) * stagger)), q = f(u), k = Math.sin(Math.PI * q), g = i * 2.399 + q * spin * 3, extraA = i >= A.length ? q : 1, extraB = i >= B.length ? 1 - q : 1; out.push({ x: lerp(a.x, b.x, q) + Math.cos(g) * k * spread * (.4 + h1(i)), y: lerp(a.y, b.y, q) + (h1(i + 9) - .5) * k * spread * 1.6, z: lerp(a.z, b.z, q) + Math.sin(g) * k * spread * (.4 + h1(i)), s: lerp(a.s, b.s, q) * (1 - .35 * k) * Math.min(1, extraA * 1.02, extraB * 1.02), c: q < .5 ? a.c : b.c }); } return out; },
    seek(t) { cur = t; for (const [el, tr] of T) apply(el, tr, t); for (const d of draws) d(t); },
    meta: () => ({ w, h, dur, bpm, cues: [...cues].sort((a, b) => a.t - b.t), music }),
  };
  const shade = (c, k) => { const [r, g, b] = hex(c), m = k > 1 ? v => v + (255 - v) * (k - 1) : v => v * k; return `rgb(${[m(r), m(g), m(b) + (k < 1 ? 255 * (1 - k) * .05 : 0)].map(v => Math.round(clamp(v, 0, 255)))})`; };
  const BASE = new Map(), base = (el, k) => { const v = getComputedStyle(el)[PX[k] || COL[k]]; if (!BASE.has(el)) BASE.set(el, {}); BASE.get(el)[k] = PX[k] ? parseFloat(v) || 0 : v; };
  function value(el, k, t) { const s = T.get(el)?.[k]; if (!s) return DEF[k] ?? 0; let v = s[0].from ?? BASE.get(el)?.[k] ?? DEF[k] ?? s[0].to; for (let i = 0; i < s.length; i++) { const g = s[i], a = g.from ?? v, u = Math.min(t, s[i + 1]?.t0 ?? 1e9); if (t < g.t0) break; v = u >= g.t0 + g.d ? g.to : blend(a, g.to, g.e((u - g.t0) / g.d)); } return v; }
  // a later move on the same property takes over from wherever the earlier one had got to
  function apply(el, tr, t) {
    const v = {}; for (const k in tr) v[k] = value(el, k, t); for (const f of adds.get(el) || []) { const a = f(t); for (const k in a) v[k] = k in v ? (['s', 'sx', 'sy', 'o', 'bright'].includes(k) ? v[k] * a[k] : v[k] + a[k]) : a[k]; }
    const g = k => v[k] ?? DEF[k], st = el.style; let tf = '';
    if (v.x || v.y || v.z) tf += `translate3d(${g('x')}px,${g('y')}px,${g('z')}px) `; if (v.r) tf += `rotate(${v.r}deg) `; if (v.rx) tf += `rotateX(${v.rx}deg) `; if (v.ry) tf += `rotateY(${v.ry}deg) `; if (v.skew) tf += `skewX(${v.skew}deg) `;
    const sx = g('s') * g('sx'), sy = g('s') * g('sy'); if (sx !== 1 || sy !== 1) tf += `scale(${sx},${sy})`; st.transform = tf || 'none';
    if ('o' in v) { const o = clamp(v.o); st.opacity = o; st.visibility = o < .002 ? 'hidden' : 'visible'; }
    if ('blur' in v || 'bright' in v || 'sat' in v) { const b = Math.max(0, g('blur')); st.filter = [b > .05 && `blur(${b}px)`, g('bright') !== 1 && `brightness(${g('bright')})`, g('sat') !== 1 && `saturate(${g('sat')})`].filter(Boolean).join(' ') || 'none'; }
    for (const k in v) { if (PX[k]) st[PX[k]] = v[k] + 'px'; else if (COL[k]) st[COL[k]] = v[k]; else if (k[0] === '-') st.setProperty(k, v[k]); else if (k === 'clip') st.clipPath = `circle(${Math.max(0, v[k])}px at var(--cx,50%) var(--cy,50%))`; else if (k === 'dash') st.strokeDashoffset = 1 - v[k]; }
  }
  F.ready = (async () => { await new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r)); await Promise.all([...document.fonts].map(f => f.load().catch(() => {}))); await Promise.all([...document.images].map(i => i.decode().catch(() => console.error('image failed: ' + i.src)))); await Promise.all(waits); F.seek(0); })();
  if (!render) F.ready.then(() => { const ui = document.createElement('div'); ui.id = 'om-ui'; ui.innerHTML = `<button>❚❚</button><input type="range" min="0" max="${dur}" step=".001"><span></span>`; document.body.append(ui); const [b, r, s] = ui.children; let on = true, t = 0, p = performance.now(); const fit = () => { const k = Math.min(innerWidth / w, innerHeight / h); stage.style.transform = `translate(${(innerWidth - w * k) / 2}px,${(innerHeight - h * k) / 2}px) scale(${k})`; }; addEventListener('resize', fit); fit(); b.onclick = () => { on = !on; b.textContent = on ? '❚❚' : '▶'; }; r.oninput = () => { t = +r.value; on = false; b.textContent = '▶'; F.seek(t); }; addEventListener('keydown', e => { if (e.key === ' ') b.onclick(); if (e.key === 'h') ui.hidden = !ui.hidden, ui.style.display = ui.hidden ? 'none' : 'flex'; }); (function loop(n) { if (on) { t = (t + (n - p) / 1000) % dur; F.seek(t); r.value = t; } p = n; s.textContent = t.toFixed(2) + 's'; requestAnimationFrame(loop); })(p); });
  return window.film = F;
};
const GLSL = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float dither(){return (h2(gl_FragCoord.xy)-.5)/200.;}
float folds(vec2 p,float t){vec2 q=p+vec2(.5*vn(p*.8+t*.13),.3*vn(p*.7-t*.1+7.));float a=q.x*1.9+q.y*.55+.55*vn(vec2(q.x*.7,q.y*.55-t*.12));float r=1.-abs(sin(a*2.1)),r2=1.-abs(sin(a*3.7+vn(q*.9+3.)*2.4));return r*r*.62+r2*r2*r2*.24+.05*sin(a*17.+q.y*2.);}
vec3 silk(vec2 p,float t,vec3 lo,vec3 mid,vec3 hi){float e=.01,h=folds(p,t);vec2 g=vec2(folds(p+vec2(e,0),t)-h,folds(p+vec2(0,e),t)-h)/e;vec3 n=normalize(vec3(-g*.55,1.));vec3 l=normalize(vec3(-.6,.45,.62));float d=max(dot(n,l),0.),s=pow(max(dot(reflect(-l,n),vec3(0,0,1)),0.),14.),f=pow(1.-n.z,1.6);vec3 c=mix(lo,mid,smoothstep(.12,.85,d)*(.45+.75*h));c+=hi*s*.55+mid*f*.35;return c;}
vec3 aurora(vec2 p,float t,vec3 a,vec3 b,vec3 c){vec2 q=p+.35*vec2(sin(p.y*2.1+t*.31),cos(p.x*2.4-t*.27));float x=.5+.5*sin(q.x*2.2+t*.23+1.3*sin(q.y*1.5-t*.19)),y=.5+.5*sin(q.y*2.6-t*.29+1.1*cos(q.x*1.9+t*.17)+2.);return mix(mix(a,b,smoothstep(.1,.9,x)),c,smoothstep(.45,1.,y));}
`;
})();
