# Light: the 3D stage

`assets/light.js` is a small 3D stage in which lamps do the storytelling: they light the type, the floor and the air. Use it for title films, launches, logo stings and anything that should feel filmed. Load it after `kit.js`. `templates/light-show.html` shows every part of it at work.

```js
let L, W;
F.draw(t => {
  if (!L) { L = Light(F, '#gl'); W = L.word('motion'); }      // fonts are ready inside draw
  const x = F.lerp(-1.7, 1.7, F.E.inOut(F.clamp((t - .3) / 2.4))), y = .75 + .4 * Math.abs(Math.sin(t * 4));
  L.show({ a: {
    cam: { z: 4.2, y: .6, ty: .44 },
    wall: { z: -2.2, color: '#1f45e6' }, floor: { y: 0, color: '#0f2478', mirror: .42 }, ambient: '#10131f',
    lamps: [{ x, y, z: .12, r: .3, color: '#ff9d4a', rays: .7 }, { y: 1.8, z: 2.4, hidden: 1, color: '#a8dcff', power: .8 }],
    planes: W.map(l => ({ tex: l, x: l.x, y: l.y, depth: .07, side: '#20378c' })),
  } }, t);
});
```

`<canvas id="gl" class="fill" style="width:1920px;height:1080px">`. One unit is the font size, letters stand on y = 0, the camera looks down -z.

## Parts

- **`L.word(text, {font, weight, track, whole})`** gives solid letters `{x, y, w, h}` to place one by one. `whole: true` makes one plane, for crowds. `L.picture(w, h, draw)` and `L.image(img, height)` turn drawings, screenshots and logos into planes. `L.glow` is a soft disc: lay it on the floor (`rx: -90, add: 1, flat: 1, noMirror: 1`) as a pool of light.
- **Plane:** `x y z s sx sy r rx ry o color color2` (top, bottom), `depth` and `side` for solid type, `bevel`, `gloss`, `emis` (glows), `flat` (1 ignores light: dark type on white), `blur`, `lamp` (one of its own, for crowds of any size), `clear` (casts no shadow).
- **Lamp**, up to 8: `x y z color power`; `h` makes it a bar, `r` its width; `rays` sends light through the air, so that type casts long shadows; `spread` the size of the source; `hidden` lights without being seen. `sparks` are lamps that only glow: hundreds are fine.
- **Room:** `back`, `wall {z, color, color2, far}`, `floor {y, color, mirror, rough}`, `ambient`, `air`, `bloom`.
- **Camera:** `x y z tx ty tz fov roll`, `focus` (.03–.1) for depth of field, `dist` for what is sharp.
- **Lens**, beside `a`: `b` and `wipe` (0–1 across, `wipeY` 0–1 up, `wipeA` degrees; -90 falls from the top) to cut from one world to another along an edge; `glass: [{x, y, w, h, radius, power, split, r}]`, up to 4 slabs, in frame heights from the centre, `split` is how much colour it breaks into; `fade`, `fadeTo`, `fringe`, `vignette`, `grain`.

## How to light it

- **One lamp is the hero.** It is the cursor, the pen, the sun. It enters first, the word exists because it passed, and it leads the eye to the next cut. Give it a reason to move.
- **Three lights at most in a scene:** the hero, a hidden soft lamp in front so that type stays readable, and maybe one behind for the rim.
- **Put a lamp behind and above solid type, with `rays` 1–3,** and move it slowly. The swinging shadows are the shot.
- **Dark rooms need a coloured wall.** Black behind coloured light looks empty; a deep version of the light's colour looks rich.
- **Type fills 60–80 % of the frame's width.** The commonest mistake here is a small word in a big dark room.
- **Turn letters 8–15°** and let them drift. Straight on, depth cannot be seen.
- **Between dark worlds put a white one.** Contrast from scene to scene is what makes colour feel strong.
- **Do not let the glass race.** The slab needs 1.5–2 s to cross, so the viewer sees each letter bend.
- **Crowds:** wake them outwards from the hero, pull back and up, tilt 2–4°.

## Speed

Fast on a normal graphics card. On a machine without one, allow about ten times as long as a flat film and draft at `--size 540`.
