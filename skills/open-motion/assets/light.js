/* open-motion light: a small 3D stage where lamps do the storytelling. MIT. WebGL2, no libraries.
   Lamps light the type, the floor and the air. Type is solid. Glass splits colour. Every frame is a pure function of t. */
(() => {
const V = `#version 300 es
in vec2 a; uniform mat4 VP, M; uniform vec2 S; uniform float Z; out vec2 uv; out vec3 w; out vec3 nn;
void main(){ uv = vec2(a.x, 1.-a.y); vec4 p = M*vec4((a.x-.5)*S.x, (a.y-.5)*S.y, Z, 1.); w = p.xyz; nn = normalize((M*vec4(0,0,1,0)).xyz); gl_Position = VP*p; }`;
const FV = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv = a; gl_Position = vec4(a*2.-1.,0.,1.); }`;
const LIT = `
#define NL 8
uniform int nl; uniform vec4 Lp[NL], Lc[NL]; uniform vec4 oP, oC; uniform vec3 amb, eye;
vec3 lamp(vec4 P, vec4 C, vec3 w, vec3 n, float gloss){ vec3 q = vec3(P.x, clamp(w.y, P.y-P.w, P.y+P.w), P.z), d = q-w; float r2 = dot(d,d); vec3 l = d/sqrt(r2+1e-4); float k = .42+.58*max(dot(n,l),0.); vec3 h = normalize(l+normalize(eye-w)); return C.rgb*C.w*(k/(1.+r2*.62) + gloss*pow(max(dot(n,h),0.),24.)/(1.+r2*.5)); }
vec3 light(vec3 w, vec3 n, float gloss){ vec3 c = amb; for(int i=0;i<nl;i++) c += lamp(Lp[i],Lc[i],w,n,gloss); if(oC.w>0.) c += lamp(oP,oC,w,n,gloss); return c; }
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }`;
const PLANE = `#version 300 es
precision highp float; in vec2 uv; in vec3 w, nn; out vec4 o; uniform sampler2D T; uniform vec4 c1, c2; uniform float img, emis, lod, bevel, gloss, fadeY, floorY, flatK; ${LIT}
void main(){ vec4 t = textureLod(T, uv, lod); float A = t.a; vec2 e = 1./vec2(textureSize(T,3));
  // the slope of the edge, from a ring of soft samples, so bevels stay smooth on curves and diagonals
  vec2 g = vec2(0.); if(A<.004) discard; if(bevel>0.) for(int i=0;i<12;i++){ float q = float(i)*.5235988; vec2 u = vec2(cos(q),sin(q)); g -= u*vec2(1,-1)*(textureLod(T,uv+u*e*1.15,1.8+lod*.6).a + textureLod(T,uv+u*e*2.1,2.4+lod*.6).a); } g *= .17;
  vec3 up = vec3(0,1,0), rt = normalize(cross(up, nn)+vec3(1e-4,0,0)); vec3 n = normalize(nn + (rt*g.x+up*g.y)*bevel*2.2);
  vec4 c = mix(c1, c2, uv.y); vec3 base = img>.5 ? t.rgb/max(A,1e-3)*c.rgb : c.rgb;
  vec3 col = base*mix(light(w,n,gloss), vec3(1.), flatK) + base*emis; float k = A*c.a;
  if(fadeY>0.) k *= fadeY*exp(-max(floorY-w.y,0.)*1.7);
  o = vec4(col*k, k); }`;
const ROOM = `#version 300 es
precision highp float; in vec2 uv; in vec3 w, nn; out vec4 o; uniform vec4 c1, c2, w1, w2; uniform float far, wfar, wz, shine; ${LIT}
void main(){ vec3 c = mix(c1.rgb, c2.rgb, clamp(length(abs(nn.z)>.5 ? w.xy : w.xz)*far,0.,1.))*light(w,nn,.0);
  // a polished floor mirrors the wall, fully at a grazing angle, so there is no seam where they meet
  if(shine>0.){ vec3 v = normalize(w-eye), r = reflect(v,nn); float f = pow(1.-max(dot(-v,nn),0.),3.); if(r.z<-1e-3){ vec3 h = w+r*((wz-w.z)/r.z); vec3 k = mix(w1.rgb,w2.rgb,clamp(length(h.xy)*wfar,0.,1.))*light(h,vec3(0,0,1),0.); c = mix(c, k, clamp(shine*.35+f,0.,1.)*step(wz,w.z)); if(w.z<wz) c = k; } }
  o = vec4(c+(hash(gl_FragCoord.xy)-.5)/140., 1.); }`;
const BAR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform vec4 c1; uniform float soft, blob;
void main(){ vec2 p = uv*2.-1.; float x = abs(p.x), e = smoothstep(1.,.86,abs(p.y)); float v = blob>.5 ? pow(max(0.,1.-length(p)),2.2) : (smoothstep(.034,.012,x)*2.4 + .42*exp(-x*x*70.) + .13*exp(-x*x*7.)*(1.-x))*e; vec3 c = c1.rgb*v; if(blob<.5) c += vec3(1.)*smoothstep(.030,.010,x)*e*2.2; o = vec4(c*c1.a, 0.); }`;
const RAYS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 L; uniform vec4 c1; uniform float len, seed;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ const int N = 44; vec2 d = (L-uv)*len/float(N), p = uv + d*hash(gl_FragCoord.xy+seed); vec3 s = vec3(0.); float k = 1.; for(int i=0;i<N;i++){ s += textureLod(T, p, 0.).rgb*k; p += d; k *= .972; } o = vec4(s/float(N)*c1.rgb*c1.a, 1.); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 d; uniform float cut;
void main(){ vec3 s = vec3(0.); float w = 0.; for(int i=-6;i<=6;i++){ float k = exp(-float(i*i)/14.); vec3 c = textureLod(T, uv+d*float(i), 0.).rgb; s += max(c-cut,0.)*k; w += k; } o = vec4(s/w, 1.); }`;
const MIX = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D T, R, B1, B2; uniform float bloom;
void main(){ o = vec4(texture(T,uv).rgb + texture(R,uv).rgb + (texture(B1,uv).rgb*.55+texture(B2,uv).rgb*.75)*bloom, 1.); }`;
// the lens: glass slabs with real dispersion, a hard wipe between two worlds, fringe, vignette, grain
const LENS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D A, B; uniform float wipe, wipeY, wipeA, asp, fringe, vig, grain, seed, fade; uniform int ng; uniform vec4 Gb[4], Gp[4]; uniform vec3 fadeC;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float rb(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c*p.x-s*p.y, s*p.x+c*p.y); }
vec3 src(vec2 u){ u = clamp(u, vec2(.001), vec2(.999)); vec2 q = rot(vec2((u.x-wipe)*asp, u.y-wipeY), -wipeA); return q.x < 0. ? texture(B,u).rgb : texture(A,u).rgb; }
vec3 spec(float x){ return max(vec3(0.), vec3(1.-abs(x-.12)*2.6, 1.-abs(x-.5)*2.8, 1.-abs(x-.88)*2.6)); }
void main(){ vec2 p = vec2((uv.x-.5)*asp, uv.y-.5); vec3 c; bool hit = false;
  for(int i=0;i<ng;i++){ vec2 q = rot(p-Gb[i].xy, -Gp[i].w); float r = Gp[i].x, s = rb(q, Gb[i].zw, r);
    if(s < 0.){ hit = true; float th = min(min(Gb[i].z,Gb[i].w), .16), e = clamp(1.+s/th, 0., 1.), k = pow(e, 2.6); vec2 g = normalize(vec2(rb(q+vec2(.002,0),Gb[i].zw,r)-rb(q-vec2(.002,0),Gb[i].zw,r), rb(q+vec2(0,.002),Gb[i].zw,r)-rb(q-vec2(0,.002),Gb[i].zw,r))+1e-5);
      vec3 a = vec3(0.), w = vec3(0.); float j = hash(gl_FragCoord.xy+seed);
      for(int n=0;n<14;n++){ float l = (float(n)+j)/14., x = 1.+Gp[i].z*(l-.5); vec2 z = q*mix(vec2(1.), vec2(.42,.86), Gp[i].y*.8) - g*k*Gp[i].y*.22*x; z.x += q.x*Gp[i].z*(l-.5)*1.1 + Gp[i].z*(l-.5)*.10; vec2 u = rot(z,Gp[i].w)+Gb[i].xy; vec3 m = spec(l); a += src(vec2(u.x/asp+.5,u.y+.5))*m; w += m; }
      c = a/w; float rim = smoothstep(-.012,-.001,s); float top = clamp(dot(g, normalize(vec2(-.5,.8)))*.5+.5,0.,1.); c = c*(1.02+.10*k) + vec3(1.)*(rim*.5*top + pow(k,5.)*.10*top); }
    else c = c; if(!hit){ float sh = exp(-max(s,0.)*22.)*.16; fringeShadow: ; if(i==0) c = vec3(0.); }
  }
  if(!hit){ vec2 d = (uv-.5)*fringe*dot(p,p); c = vec3(src(uv+d).r, src(uv).g, src(uv-d).b); for(int i=0;i<ng;i++){ float s = rb(rot(p-Gb[i].xy-vec2(.004,-.012),-Gp[i].w), Gb[i].zw, Gp[i].x); c *= 1.-.22*exp(-max(s,0.)*26.); } }
  c *= 1.-vig*smoothstep(.35,1.05,length(p*vec2(.92,1.25))); c = mix(c, fadeC, fade);
  vec3 k = max(c-.82,0.); c = min(c,.82)+.18*(1.-exp(-k/.18)); float g = hash(gl_FragCoord.xy*.71+seed*7.3)-.5; o = vec4(c+g*grain*(.35+c)*.5+g/255., 1.); }`.replace(/fringeShadow: ;/, '');

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nor = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const view = (e, t, roll) => { const z = nor(sub(e, t)); let x = nor(crs([Math.sin(roll), Math.cos(roll), 0], z)); const y = crs(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
const persp = (f, a, n, r) => { const k = 1 / Math.tan(f / 2); return new Float32Array([k / a, 0, 0, 0, 0, k, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); };
const D = Math.PI / 180, trs = p => { const [cx, sx, cy, sy, cz, sz] = [p.rx || 0, p.ry || 0, p.r || 0].flatMap(a => [Math.cos(a * D), Math.sin(a * D)]), s = p.s ?? 1, X = s * (p.sx ?? 1), Y = s * (p.sy ?? 1); return new Float32Array([(cy * cz) * X, (cx * sz + sx * sy * cz) * X, (sx * sz - cx * sy * cz) * X, 0, (-cy * sz) * Y, (cx * cz - sx * sy * sz) * Y, (sx * cz + cx * sy * sz) * Y, 0, sy * s, -sx * cy * s, cx * cy * s, 0, p.x || 0, p.y || 0, p.z || 0, 1]); };
const rgb = c => { if (Array.isArray(c)) return c; const h = c.slice(1), f = h.length === 3 ? [...h].map(x => x + x).join('') : h; return [0, 2, 4, 6].map(i => i < f.length ? parseInt(f.slice(i, i + 2), 16) / 255 : 1); };

window.Light = (F, canvas, { scale = 1 } = {}) => {
  const cv = F.$(canvas), gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false }); if (!gl) throw new Error('This browser has no WebGL2');
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const L = {}; return { p, u: n => L[n] ??= gl.getUniformLocation(p, n) }; };
  const P = { plane: prog(V, PLANE), room: prog(V, ROOM), bar: prog(V, BAR), rays: prog(FV, RAYS), blur: prog(FV, BLUR), mix: prog(FV, MIX), lens: prog(FV, LENS) };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); let W = 0, H = 0, fb = {};
  const target = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); hdr ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const size = () => { const k = (document.body.classList.contains('render') ? devicePixelRatio : 1) * scale, w = Math.round(F.w * k), h = Math.round(F.h * k); if (w === W && h === H) return; for (const x of Object.values(fb)) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } W = cv.width = w; H = cv.height = h; const q = (a, d) => target(Math.max(2, Math.round(W / d)), Math.max(2, Math.round(H / d))); fb = { s: q(0, 1), occ: q(0, 3), ray: q(0, 3), r2: q(0, 3), b1: q(0, 4), b1x: q(0, 4), b2: q(0, 16), b2x: q(0, 16), A: q(0, 1), B: q(0, 1) }; };
  const to = x => { gl.bindFramebuffer(gl.FRAMEBUFFER, x ? x.f : null); gl.viewport(0, 0, x ? x.w : W, x ? x.h : H); }, bind = (p, n, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(n), i); };
  const upload = c => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };

  const L = {
    /* any picture as a plane: draw(ctx, w, h) in pixels; the plane is h/px units high */
    picture(w, h, draw, { px = 400 } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return { t: upload(c), w: w / px, h: h / px, img: 1 }; },
    image(el, height = 1) { const c = document.createElement('canvas'); c.width = el.naturalWidth || el.width; c.height = el.naturalHeight || el.height; c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); return { t: upload(c), w: height * c.width / c.height, h: height, img: 1 }; },
    /* one word as separate letters. 1 unit = the font size. Returns [{t, w, h, x, ch}], centred on x = 0, standing on y = 0 */
    word(text, { font = 'OMDisplay', weight = 700, track = -.02, px = 420, whole = false } = {}) { const c = document.createElement('canvas'), g = c.getContext('2d'), f = `${weight} ${px}px ${font}`, pad = px * .16; g.font = f; const gs = whole ? [text] : [...new Intl.Segmenter().segment(text)].map(s => s.segment), out = []; let pre = '', total = g.measureText(text).width + (whole ? 0 : track * px * (gs.length - 1));
      gs.forEach((ch, i) => { g.font = f; const a = g.measureText(pre).width + (whole ? 0 : track * px * i), w = g.measureText(ch).width; pre += ch; if (!ch.trim()) return; c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(px * 1.5); g.font = f; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(ch, pad, px * 1.08); out.push({ t: upload(c), w: c.width / px, h: c.height / px, x: (a + w / 2 - total / 2) / px, y: (px * 1.08 - c.height / 2) / px, ch, i }); }); out.width = total / px; return out; },
    glow: null,
    /* draw(t => scene) or draw(t => ({a: scene, b: scene, wipe: 0..1, wipeA, glass, ...})) */
    draw(fn) { F.draw(t => { let n = cv; while (n && n !== F.stage) { if (n.style.visibility === 'hidden') return; n = n.parentElement; } const s = fn(t); if (!s) return; size(); L.show(s, t); }); return L; },
    show(s, t) { size();
      const two = !!s.a; world(two ? s.a : s, fb.A, t); if (two && s.b) world(s.b, fb.B, t);
      to(null); gl.disable(gl.BLEND); const p = P.lens; gl.useProgram(p.p); bind(p, 'A', 0, fb.A.t); bind(p, 'B', 1, two && s.b ? fb.B.t : fb.A.t); const o = s, gs = o.glass || [];
      gl.uniform1f(p.u('wipe'), two && s.b ? o.wipe : -9); gl.uniform1f(p.u('wipeY'), o.wipeY ?? .5); gl.uniform1f(p.u('wipeA'), (o.wipeA || 0) * D); gl.uniform1f(p.u('asp'), W / H); gl.uniform1f(p.u('fringe'), o.fringe ?? .012); gl.uniform1f(p.u('vig'), o.vignette ?? .35); gl.uniform1f(p.u('grain'), o.grain ?? .035); gl.uniform1f(p.u('seed'), Math.floor(t * 24) % 97 + .5); gl.uniform1f(p.u('fade'), o.fade || 0); gl.uniform3f(p.u('fadeC'), ...rgb(o.fadeTo || '#000000').slice(0, 3)); gl.uniform1i(p.u('ng'), Math.min(4, gs.length));
      gs.slice(0, 4).forEach((g, i) => { gl.uniform4f(p.u(`Gb[${i}]`), g.x, g.y, g.w / 2, g.h / 2); gl.uniform4f(p.u(`Gp[${i}]`), Math.min(g.radius ?? .05, g.w / 2, g.h / 2), g.power ?? 1, g.split ?? .5, (g.r || 0) * D); }); quad(); gl.finish();
    },
  };
  L.glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 10; i++) r.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2.4})`); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return { t: upload(c), w: 1, h: 1 }; })();

  function world(s, out, t) {
    const c = { x: 0, y: .4, z: 6, tx: 0, ty: .35, tz: 0, fov: 34, roll: 0, ...s.cam }, eye = [c.x, c.y, c.z], VW = view(eye, [c.tx, c.ty, c.tz], c.roll * D), VP = mul(persp(c.fov * D, W / H, .05, 200), VW), at0 = l => ({ x: 0, y: 0, z: 0, ...l }), sparks = (s.sparks || []).map(at0), lamps = (s.lamps || []).filter(l => l && (l.power ?? 1) > .001).slice(0, 8).map(at0), amb = rgb(s.ambient || '#080808');
    const lit = (p, own) => { gl.uniform1i(p.u('nl'), lamps.length); lamps.forEach((l, i) => { gl.uniform4f(p.u(`Lp[${i}]`), l.x, l.y, l.z, (l.h || 0) / 2); gl.uniform4f(p.u(`Lc[${i}]`), ...rgb(l.color || '#ffffff').slice(0, 3), (l.power ?? 1) * 1.9); }); gl.uniform4f(p.u('oP'), ...(own ? [own.x, own.y, own.z, (own.h || 0) / 2] : [0, 0, 0, 0])); gl.uniform4f(p.u('oC'), ...(own ? [...rgb(own.color || '#fff').slice(0, 3), (own.power ?? 1) * 1.9] : [0, 0, 0, 0])); gl.uniform3f(p.u('amb'), amb[0], amb[1], amb[2]); gl.uniform3f(p.u('eye'), ...eye); };
    const vz = p => -(VW[2] * (p.x || 0) + VW[6] * (p.y || 0) + VW[10] * (p.z || 0) + VW[14]), planes = (s.planes || []).filter(p => p && (p.o ?? 1) > .003).map(p => ({ p, d: vz(p) })).filter(q => q.d > .06).sort((a, b) => b.d - a.d);
    to(fb.s); gl.disable(gl.BLEND); const bg = rgb(s.back || '#000000'); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
    let q = P.room; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('VP'), false, VP); lit(q); gl.uniform1f(q.u('Z'), 0); const room = (m, sx, sy, col, col2, far, shine) => { const wl = s.wall || { color: '#000' }; gl.uniform1f(q.u('shine'), shine || 0); gl.uniform1f(q.u('wz'), wl.z ?? -3); gl.uniform1f(q.u('wfar'), wl.far || 0); gl.uniform4f(q.u('w1'), ...rgb(wl.color)); gl.uniform4f(q.u('w2'), ...rgb(wl.color2 || wl.color)); gl.uniformMatrix4fv(q.u('M'), false, trs(m)); gl.uniform2f(q.u('S'), sx, sy); gl.uniform4f(q.u('c1'), ...rgb(col)); gl.uniform4f(q.u('c2'), ...rgb(col2 || col)); gl.uniform1f(q.u('far'), far || 0); quad(); };
    if (s.wall) room({ z: s.wall.z ?? -3, y: 0 }, 120, 120, s.wall.color, s.wall.color2, s.wall.far); const fy = s.floor?.y ?? 0; if (s.floor && c.y > fy) room({ y: fy, rx: -90 }, 160, 160, s.floor.color, s.floor.color2, s.floor.far, s.wall ? s.floor.mirror ?? .4 : 0);
    gl.enable(gl.BLEND); q = P.plane; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('VP'), false, VP); gl.uniform1f(q.u('floorY'), fy);
    const plane = (p, d, mirror, black) => { const vx = VW[0] * (p.x || 0) + VW[4] * (p.y || 0) + VW[8] * (p.z || 0) + VW[12], half = d * Math.tan(c.fov * D / 2) * W / H, rad = Math.hypot(p.tex.w, p.tex.h) * (p.s ?? 1) * .6 * Math.max(p.sx ?? 1, 1); if (Math.abs(vx) - rad > half * 1.05 + .2) return; const m = mirror ? { ...p, y: 2 * fy - (p.y || 0), sy: -(p.sy ?? 1), rx: -(p.rx || 0), r: -(p.r || 0) } : p, M = trs(m); gl.uniformMatrix4fv(q.u('M'), false, M); lit(q, p.lamp && at0(p.lamp)); bind(q, 'T', 0, p.tex.t); const a = rgb(p.color || '#ffffff'), b = rgb(p.color2 || p.color || '#ffffff'), o = p.o ?? 1; gl.uniform2f(q.u('S'), p.tex.w, p.tex.h);
      gl.blendFunc(gl.ONE, p.add && !black ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(q.u('img'), p.tex.img || 0); gl.uniform1f(q.u('gloss'), p.gloss ?? .5); gl.uniform1f(q.u('fadeY'), mirror ? (s.floor.mirror ?? .4) : 0);
      const foc = c.focus ?? 0, blur = (p.blur || 0) + foc * Math.abs(d - (c.dist ?? Math.hypot(c.x - c.tx, c.y - c.ty, c.z - c.tz))) * 1.4 + (mirror ? (s.floor.rough ?? 1.6) : 0); gl.uniform1f(q.u('lod'), Math.min(7, blur + Math.max(0, Math.log2(Math.max(1e-3, d / 7 * (1080 / H))))));
      const deep = p.depth || 0, n = black || mirror ? (deep ? 3 : 1) : deep ? Math.max(5, Math.min(22, Math.round(deep * 60))) : 1; for (let i = 0; i < n; i++) { const top = i === n - 1; gl.uniform1f(q.u('Z'), deep ? -deep * (1 - (n > 1 ? i / (n - 1) : 1)) : 0); const k = black ? 0 : top ? 1 : (p.side ? 1 : .34); const A = !black && !top && p.side ? rgb(p.side) : a, B = !black && !top && p.side ? rgb(p.side) : b; gl.uniform4f(q.u('c1'), A[0] * k, A[1] * k, A[2] * k, o * a[3]); gl.uniform4f(q.u('c2'), B[0] * k, B[1] * k, B[2] * k, o * b[3]); gl.uniform1f(q.u('emis'), black || !top ? 0 : p.emis || 0); gl.uniform1f(q.u('bevel'), top && !black && !mirror ? p.bevel ?? 1 : mirror ? (p.bevel ?? 1) * (p.tex.w > 1.5 ? 0 : 1) : 0); gl.uniform1f(q.u('flatK'), p.flat || 0); quad(); } };
    if (s.floor && (s.floor.mirror ?? .4) > 0) { for (const { p, d } of planes) if (!p.noMirror) plane(p, d, true); }
    for (const { p, d } of planes) plane(p, d);
    const bar = (l, mirror, wide, k) => { const h = l.h || 0, r = l.r ?? .3; gl.uniformMatrix4fv(q.u('M'), false, trs({ x: l.x, y: mirror ? 2 * fy - l.y : l.y, z: l.z, ry: Math.atan2(c.x - l.x, c.z - l.z) / D, r: l.tilt || 0 })); gl.uniform2f(q.u('S'), h ? r * wide : r * 2.4 * wide, h ? h * 1.04 : r * 2.4 * wide); gl.uniform4f(q.u('c1'), ...rgb(l.color || '#ffffff').slice(0, 3), Math.min(2.2, l.power ?? 1) * k); gl.uniform1f(q.u('blob'), h ? 0 : 1); quad(); };
    q = P.bar; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('VP'), false, VP); gl.uniform1f(q.u('Z'), 0); gl.blendFunc(gl.ONE, gl.ONE); for (const l of [...lamps, ...sparks]) if (!l.hidden) { bar(l, false, 1, 1); if (s.floor && s.floor.mirror !== 0) bar(l, true, 1.6, .3); }
    // light in the air: lamps shine through the planes, which cast long shadows towards the viewer
    const rl = lamps.filter(l => l.rays), air = s.air ?? 1; to(fb.ray); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (rl.length && air > 0) { to(fb.occ); for (const l of rl) { to(fb.occ); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); q = P.bar; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('VP'), false, VP); gl.uniform1f(q.u('Z'), 0); bar({ ...l, r: (l.r ?? .3) * (l.spread ?? 3), color: '#ffffff', power: 1 }, false, 1.6, 1); q = P.plane; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('VP'), false, VP); for (const { p, d } of planes) if (!p.add && !p.clear) plane(p, d, false, true);
        const v = [l.x, l.y, l.z, 1], cp = [0, 1, 3].map(r => VP[r] * v[0] + VP[4 + r] * v[1] + VP[8 + r] * v[2] + VP[12 + r]); if (cp[2] <= .05) continue; to(fb.ray); gl.blendFunc(gl.ONE, gl.ONE); q = P.rays; gl.useProgram(q.p); bind(q, 'T', 0, fb.occ.t); gl.uniform2f(q.u('L'), cp[0] / cp[2] * .5 + .5, cp[1] / cp[2] * .5 + .5); gl.uniform4f(q.u('c1'), ...rgb(l.color || '#fff').slice(0, 3), l.rays * air * Math.min(1.4, l.power ?? 1) * 1.1); gl.uniform1f(q.u('len'), l.reach ?? .96); gl.uniform1f(q.u('seed'), Math.floor(t * 24) % 89); quad(); } }
    gl.disable(gl.BLEND); q = P.blur; gl.useProgram(q.p); const bl = (a, b, dx, dy, cut) => { to(b); bind(q, 'T', 0, a.t); gl.uniform2f(q.u('d'), dx / b.w, dy / b.h); gl.uniform1f(q.u('cut'), cut || 0); quad(); };
    if (rl.length) { bl(fb.ray, fb.r2, .8, 0); bl(fb.r2, fb.ray, 0, .8); } const cut = s.glowFrom ?? .85; bl(fb.s, fb.b1x, 1, 0, cut); bl(fb.b1x, fb.b1, 0, 1); bl(fb.b1, fb.b2x, 1, 0); bl(fb.b2x, fb.b2, 0, 1);
    to(out); q = P.mix; gl.useProgram(q.p); bind(q, 'T', 0, fb.s.t); bind(q, 'R', 1, fb.ray.t); bind(q, 'B1', 2, fb.b1.t); bind(q, 'B2', 3, fb.b2.t); gl.uniform1f(q.u('bloom'), s.bloom ?? 1); quad();
  }
  return L;
};
})();
