# Kit API

```html
<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="../assets/kit.css"><script src="../assets/kit.js"></script>
<div id="stage"><div id="t" class="mid" style="font-size:180px">Hello</div></div>
<script>
const F = Film({w:1920, h:1080, dur:6, bpm:110, bg:'#f4f1ea'}), b = F.beat;
F.music({mood:'pulse', drop:b(4)});
F.each(F.split('#t'), .1, .025, .5, {y:[80,0], o:[0,1], blur:[14,0]}).cue(.1,'whoosh-soft',.5);
F.to('#t', b(6), .3, {o:0, y:-60}, 'in');
</script>
```

Every function takes a CSS selector (inside the stage), an element or a list, and returns `F`, except where noted.

## Motion
| Call | What it does |
|---|---|
| `F.to(q, start, length, {prop: end}, ease)` | Move from the current value. `{prop: [a, b]}` sets the start too, and `a` holds from the beginning of the film. A later move takes over from wherever the earlier one had got to |
| `F.each(q, start, stagger, length, props, ease)` | The same on many. `stagger` or `props` can be functions of `(i, n)` |
| `F.set(q, t, props)` | Jump. The new value is there on the frame at `t` |
| `F.show(q, a, b)` | Visible only from a to b. One call per element |
| `F.add(q, (t, i) => ({x, y, r, s…}))` | Continuous motion on top. Offsets add; scale and opacity multiply |
| `F.float(q, px, speed, seed)` | Gentle noise drift |
| `F.wave(t, turns, phase)`, `F.drift(t, seed)` | -1 to 1; both end where they began, for seamless loops |
| `F.draw(t => …)` | Your own code on every frame |
| `F.line(id)`, `F.loud(t, who)` | Times and loudness of the voice-over, see voice.md |
| `F.val(q, prop, t)` | Read a value (returns it) |

Props: `x y z s sx sy r rx ry skew o blur bright sat`, `w h rad left top ls fs` (px), `bg color border` (hex), `clip` (circle radius in px, centre `--cx --cy`), `dash` (0–1 of an SVG path with `pathLength="1" stroke-dasharray="1"`), `--any-css-number`.

3D: put `perspective` on the parent, then use `rx ry z`.

## Easing
`out` arrives (default) · `soft` slow arrival · `quick` UI · `inOut` camera and morphs · `in` leaves · `linear` · `hold` · `pop` lively spring · `settle` calm spring · `F.E.spring(0–.5)` · `F.E.bez(x1,y1,x2,y2)`. A spring's length is the full settling time, so give it .5–.9 s.

## Text
`F.split(q, 'chars'|'words')` returns the spans; `<br>` and inner tags survive. `F.type(q, start, cps, {caret:'#fff'})` types with key sounds; `F.typedAt` is when it finished. `F.count(q, start, length, from, to, format, ease)`. For a masked reveal wrap a line in `<span class="mask"><span class="l">…` and move `.l` from `y: its height`.

Fonts: `OMDisplay` (default), `.serif`, `.poster`, `.mono`. Add your own with `@font-face` and a local file. For scripts the fonts lack (Hindi, Gujarati, Arabic, Chinese) add a font file that covers them.

## Camera
`<div class="world">` holds a scene of any size. `F.cam('.world', [{x, y, z}, {t, d, x, y, z, r, e}], {drift: 10})`: x, y is the world point in the middle of the frame, z the zoom. Keys must not overlap.

## Cursor
`F.cursor([{t, x, y, click}], {size, kind:'arrow'|'touch', hide, sound})`. `t` is arrival. The press, and its sound, lands at `t + .1`: start the button's reaction there.

## Pictures from code
- `F.shader(canvas, glsl, {scale, uniforms: t => ({u_x: 1})})`. Write `void main()`. Given: `u_t u_res`, `vn fbm dither`, `silk(p, t, dark, mid, light)`, `aurora(p, t, a, b, c)`. Use `scale: .25–.5` for soft pictures: they render many times faster and nobody can tell.
- `F.canvas(canvas, (ctx, t, w, h) => …)` 2D drawing in stage pixels, sharp at 4K.
- `F.lens(q, {size, power, rim, blur})` bends what is behind a round element. It must sit on top in the same stacking context; do not put it inside an element that has a filter or opacity. Resize it with `s`.
- `F.pixels(rows, {char: '#hex'}, depth)` makes a cube list, `F.swarm(A, B, p, {spread, stagger, spin})` flies one into another, `F.voxels(canvas, t => cubes, t => ({yaw, pitch, zoom, x, y}))` draws. Sort both shapes the same way so the streams read. Up to about 900 cubes.
- `.phone > .screen` a neutral phone; size with `--pw`.
- Lamps, solid type, reflections, light shafts, prism glass: `assets/light.js`, see light.md.
- Real 3D models: put three.js in `assets/`, render in `F.draw(t => renderer.render(scene, camera))` with `preserveDrawingBuffer: true`, and set every pose from `t`.

## Sounds
`click tap toggle tick key pop bubble drop whoosh whoosh-soft whoosh-deep swipe hit thud boom sub riser reverse shimmer chime ding success error glitch paper shutter blocks`

All 27 are listed. `riser` peaks 1.5 s after its cue; `whoosh` about .3 s after, so cue it .3 s before the contact. Moods: `calm pulse bright dark epic`. `sections` is the score's shape, `[[seconds, part], …]`: `hold` (a clock and a low note), `lift` (chords and bells), `groove` and `full` (drums and bass), `hush` (steps back), `end` (a last chord). Drum rolls into louder parts and the hits on them come by themselves. `gain` .5–.8 under many effects.

## Renderer
`node scripts/render.mjs film.html -o out.mp4` (or `.gif`, `.webm`, `.mov`) with `--draft` (default) `--final` `--4k` `--size` `--fps` `--blur` `--shutter` `--stills` `--sheet` `--from --to` `--music` `--voice` `--mute` `--over` `--workers`. `CHROME_PATH`, `FFMPEG_PATH` and `CHROME_ARGS` (for example `--no-sandbox` when running as root in a container) are read from the environment.
