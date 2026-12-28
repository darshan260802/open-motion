# Style recipes

These are looks, not jobs: any of them can carry an explainer, a greeting, a chart or an ad. For the job, see `kinds.md`.

50 looks. Each gives the ground, the hero, how it moves, how it changes scene, and the sound. Numbers are starting points at 1080 px on the short side. **T:** the template to start from.

Find by need: product UI → 1–12 · phone and app → 13–18 · type only → 19–26 · 3D and objects → 27–34 · collage and film → 35–40 · captions → 41–44 · light → 45–50.

## Interface

1. **UI click** T: ui-click. Pale tinted radial ground, one saturated accent. One control at a time in the centre, large. It *becomes* the next thing: button → circle .25 s → card (spring .2, .55 s) → switch. Cursor presses on the beat. Sound: click, swipe, success.
2. **Focus blur** T: focus-blur. Near-black (#0d0d0f), one coloured light behind. No cuts: old picture goes to blur 44 and scale 1.09 while the new one sharpens from .93, overlapping .3 s. The light slides to whatever matters. Calm bed, soft whooshes.
3. **Quiet tool** T: focus-blur. Dark neutral panels, 1.5 px borders, off-white type, almost no colour until the result. Camera creeps 1 → 1.1. Messy input on the left while the tidy result is already filling in on the right. Sound: keys, one chime.
4. **Inside the interface** World 4000 px wide holding one real screen; camera at zoom 3–5, so a single toggle fills the frame. `inOut` flights of .7 s, stop, action, fly. Label plates in one acid colour stick to the active control. Full screen shown once, at the end.
5. **Cursor as hero** T: ui-click. The pointer is 160 px, soft and round, with squash (sx 1.15 / sy .87) on landing. It drags, throws, gets chased by the interface. Give it an entrance, a mistake and a win.
6. **Many cursors** T: focus-blur. A design canvas with 5–8 named cursors, each with its colour tag, building the frame together. Offset them by .15 s; each does one job and leaves. The last selects all and presses play.
7. **Construction lines** White canvas, faint dots, blue 2 px paths and square handles draw the logo (`dash` 0 → 1, .8 s, `inOut`). Fill floods in. Camera pulls out (z 1 → .3) and the logo turns out to sit in a finished page.
8. **One field, many jobs** Black, one pill-shaped input in the centre. Text types, clears, types again; each request changes the coloured light circling the border (rotating conic gradient, blur 30) and throws out a different result card. Speeds up each time: 2 s, 1.4 s, 1 s, .7 s.
9. **Prompt grows a product** One typed line. Enter. The line shrinks to the top and wireframe boxes spring out beneath it, then gain colour, image and copy in three passes .3 s apart. End on the working thing with a cursor using it.
10. **Three panels** Three tall panels, each a stage of a workflow. The active one is 70 % of the width, the others 15 %; widths swap with `inOut` .7 s, like shutters. A single object is handed across the seams.
11. **Neon wire** #050507 ground. The interface is drawn by thin glowing lines (2 px stroke, `dash`, two drop-shadow glows). Lines finish, flash, and the panel they enclose fades in at 10 % fill. Sound: dark bed, ticks, shimmer.
12. **Curved monitor** Any film inside a bulging screen: corner radius 8 %, vignette, scan lines at 6 %, slight rx/ry drift, a reflection band that slides with the camera. Turn on with a white line that opens (sy .01 → 1, .25 s).

## Phone and app

13. **Silk phone** T: silk-phone. Full-frame moving cloth in the brand hue (`silk` shader, dark/mid/light of one hue). Phone rises 1500 px with rx 38 → 6, spring .08, 1.5 s. Push in for the tap. Elegant serif.
14. **Glass over silk** T: silk-phone. The cloth goes almost black and frosted panels float above (`backdrop-filter: blur(30px)`, 1 px white edge at 25 %, 8 % white fill). Panels arrive with ry 25 → 0 and overlap in depth.
15. **Liquid lens** T: liquid-lens. Saturated slow gradient. One clear drop is the guide: it falls in, presses play, becomes the slider's thumb, then grows and carries the name. Always `inOut`, never a straight stop.
16. **Clear morning** T: liquid-lens. Same drop, but white-to-sky-blue ground, lots of air, one line at a time in dark blue. The light breathes (scale .96–1.04 over 4 s). For a calm launch.
17. **Flat launch** T: voxel-swarm. Vertical, three flat colours, changed on the hit with no fade. Huge word, phone rushes through the frame diagonally with blur, word answers. 1–1.5 s per beat.
18. **Tap to doorstep** Starts as a finger on a button, zooms through the screen (z ×12, .8 s `in`), and lands on the real thing: a parcel, a cup, a car. Colour of the button becomes the colour of the new world.

## Type

19. **Type hit** T: type-hit. Condensed capitals at 80 % of the width. Slam: 2.6 → 1 in .16 s, 5-frame shake, creep. Every scene a new flat colour and a new kind of move. 120 bpm and up.
20. **White air** T: type-hit. White ground, near-black type, word by word from y 40 with blur 12. Words stay a moment, breathe 1 → 1.03, leave upwards. One small coloured object per line.
21. **Each word acts** T: type-hit. Driven by a voice. "Fall" falls, "fast" smears, "two" splits. One event per stressed word, none for the small words. Needs word times.
22. **Letters alive** Big glyphs; each letter has its own `F.add` wobble with its own seed and pivot. Different scripts move by their own logic: Latin bounces on the baseline, Devanagari swings from its top line, Arabic draws right to left.
23. **Word drum** A sentence with one word that spins through options (masked column, y steps of the line height, .35 s `inOut`, stop 4 times, then land). The rest of the sentence shifts to fit its width.
24. **Pixel burst** A word lands and throws 200 squares from its edges: canvas, seeded directions, gravity, gone in .6 s. Two frames inverted on the hit.
25. **Words and props** T: type-hit. Copy carries the film; each noun is answered by a small object that pops beside it (spring .35), is used, and is pushed off by the next word.
26. **Inflated chrome** Bubble letters with a metal gradient (`background-clip:text`, 6 stops, moving `--p`), sky and cloud ground, camera dives into the cloud and out into the next word. Star glints on the beat.

## Objects and 3D

27. **Voxel swarm** T: voxel-swarm. Object of cubes on a flat colour. Every idea is a new object *made from the same cubes*, colour of the ground changes on the hit. Full turn of the yaw hides the swap.
28. **Voxel pop** T: voxel-swarm. Several small voxel objects. Each pops in with three fading echoes behind it, then falls apart: cubes drop with gravity and seeded spin.
29. **Screen-face robot** three.js. A rounded character with a display for a head; words of the script appear on that display. Rim light in blue and orange, dark space, debris rushing past in −z. Camera swings round on each sentence.
30. **Packed objects** three.js or CSS circles. One object doubles on every beat (1, 2, 4, 8 …) and packs into a shape: a heart, a logo, a number. Precompute the packing with `F.rng` and relaxation before the film starts.
31. **Parcel and orbit** A box opens; things fly out and settle into an ellipse round one heavy word. Depth by size, blur and z-order (`sin` of the angle). Orbit slows as the line is read.
32. **Glass folders** Translucent tabs with colour behind them. Tilt rx 20, fan out 8° each from the bottom edge, one opens its mouth, a file drops in, all close like a hand of cards.
33. **Mirror plates** White room, tilted reflective plates (gradient sweep tied to ry). Work samples show inside the plates; a wide shot turns them into a cloud of 40.
34. **Things give birth** One take. Zoom into a detail of object A until it fills the frame with one colour; that colour is object B's skin; pull out. Match direction and speed over the join. 1.2 s per link.

## Collage and film

35. **Painting collage** Cut-out figures from public-domain paintings (Met and Rijksmuseum open access), sky or red disc behind, one huge condensed word *between* figure and ground. Modern props: headphones, paper plane. Parallax .3 / .6 / 1.
36. **Gallery flight** T: focus-blur. Seven paintings on one long wall in a world 12 000 px wide. One camera, never stopping, slows at each. Figures sit on their own layer, 40 px closer.
37. **Sliced face** One portrait cut in 4–5 horizontal bands. On each beat one band swaps to another treatment: halftone, line drawing, paint, duotone, photo. Bands slide in from the sides in .12 s, 2 px misaligned on purpose. Flat orange or yellow ground.
38. **Paper cut-out** Black-and-white halftone cut-outs with white torn edges on paper texture. Quantise time to 12 fps: `const q = Math.floor(t*12)/12`. Jitter ±1° each step. Paper, shutter.
39. **Voice and archive** A serif line under a voice, old photographs pushing in 1 → 1.08, a new ground colour for each chapter with its number. Grain at 5 %. Cuts only at the end of a sentence.
40. **Archive trailer** Mixed old footage joined by one treatment: the same duotone, grain and 2.39 crop. Title cards in wide-tracked capitals. Boom and black between acts.

## Captions (over footage, render with `--over`)

41. **Lift** T: captions. White, 92 px, key word yellow and 8 % larger. Words arrive .05 s before they are said.
42. **Box** T: captions, `STYLE='box'`. The key word in a white rounded box with dark type.
43. **Editorial** T: captions, `STYLE='serif'`. Key word in italic serif, 25 % larger. For property, fashion, food.
44. **On the subject** Words sit at the speaker's shoulder, not at the bottom: place each group by hand, big nouns behind a cut-out of the speaker if there is one. Keep out of the top 220 px and bottom 380 px of a reel, where the app's own buttons are.

## Light (3D stage, see light.md)

**T:** light-show for all of these.

45. **Ember** T: light-show. A deep blue room, a sleeping word in blue-grey. A small warm lamp hops from letter to letter; each squashes, tilts, turns to face us and takes the lamp's colour. The last hop throws the lamp at the camera, and it carries the cut.
46. **Canyon of screens** T: light-show. Chase a lamp between two rows of tall screens (chat, map, chart, photo). They swing and light up as it passes. Lens 44 → 62°, camera leans into the turns. Lay out twice as many screens as you think: running out reads as a mistake.
47. **Prism wipe** T: light-show. White world, black word. A slab of glass falls through the frame in 1.4 s (`wipeA: -94`, `wipeY` with the slab's centre); inside it the letters stretch and break into colours, behind it the world has another colour and another word.
48. **Backlit block** Solid condensed capitals drop in on the beat. A sun moves behind them, and their shadows swing across the floor towards the viewer. One hot colour.
49. **Four lights and a name** Black. Four small coloured lamps circle, and the name is only ever seen by their light. A white one comes up last. For endings.
50. **Lit windows** A dark facade of small panels, each its own lamp. They come on at random like a street in the evening, then some go dark, and those left on spell the word. Camera drifts up along the wall.

## Making a new one

From a reference, write down eight things before any code: ground colours, share of the frame the hero takes, type (weight, tracking, case), length of a scene in beats, how things arrive (length, overshoot, blur), how scene A turns into B, what the camera does when nothing else moves, and the loudest sound. That list *is* the style. Then apply it to the user's own subject with an original composition.
