---
name: open-motion
description: Makes any kind of motion graphics as real code and renders it on the user's own computer to MP4, GIF or transparent video, up to 4K 60 fps, with voice-over, music and sound. Use for any animation or motion video - explainers, data and chart films, kinetic type, logo stings, intros, lower thirds, cinematic 3D light and glass titles, seamless loops, stickers, maths and science, tutorials, greetings and invitations, characters, title sequences, abstract visuals, UI animation, captions over footage, reels, ads and product launches. Use it whenever someone asks to animate something, make a video, motion graphic, GIF or loop, or "a video in X style", even if they never say "motion graphics". Not for trimming footage or AI-generated video.
license: MIT
---

# open-motion

A film is one HTML page whose picture is a pure function of time. `scripts/render.mjs` steps Chrome through it frame by frame, averages sub-frames for motion blur, synthesises the sound from the film's own cue list and writes the file. Nothing to install from npm.

It can make anything that can be drawn by code: type, shapes, charts, interfaces, characters, 3D, light. The styles and templates are starting points. When a request fits none of them, design it from the kit's parts instead of bending it into the nearest template, and do not turn a birthday card or a maths lesson into an advert.

Needs Node 18+, Google Chrome (or Edge/Chromium) and ffmpeg. Check first: `node scripts/render.mjs --check`. If something is missing, give the user the install line it prints.

## Workflow

1. **Brief.** Work out the kind of piece with `references/kinds.md`: an explainer, a loop, a logo sting and an ad need different shapes. You need: what it should say or do, where it runs (9:16, 16:9, 4:5, 1:1), length, whether someone should speak, and any real logo, screenshot or colour. Guess what is not given and say what you guessed. Ask only if you cannot tell what it is about.
2. **Look.** Pick one style from `references/styles.md`. If the user names a style or shows a reference, find the nearest recipe and match its *mechanics* (palette logic, camera, easing, transition device). Mixing two styles usually reads as none. If the subject suggests a look of its own, invent one with the eight questions at the end of that file.
3. **Script and storyboard.** Offer a voice-over for explainers, lessons and product films; many people expect one and only notice when it is missing. Loops, stickers and stings do not need one. For anything meant to impress, read `references/direction.md` first: it decides the actor, the verb of each scene and what carries each cut. With a voice, read `references/voice.md` and record it before you animate. Write a beat table before any code: time, what is on screen, what moves, what is heard. One idea per scene. For a film over 10 s, show it to the user and wait for a yes, because it is much cheaper to change here.
4. **Build.** Copy the closest template from `templates/` into a project folder next to a copy of `assets/`, so the relative paths hold: `my-film/assets/…` and `my-film/films/film.html`. Then rewrite its content and timing. `references/api.md` lists every kit function.
5. **Look at it.** `node scripts/render.mjs film.html --sheet 12` and read the picture. Then `--stills 1.2,3.4` at full size for the busiest moments, and always for the middle of each transition. Then answer the review at the end of `references/direction.md` honestly, fix what it finds, and look again. Two rounds at least. Do not send a film you have not looked at.
6. **Draft, then final.** Render the default 720p draft, send it, take notes in plain words ("at 0:04, too fast"), then `--final` (1080p60) or `--4k`. Final uses 8 samples a frame, so it takes about 16 times as long as a draft: tell the user the estimate the renderer prints.

For depth, lamps, solid type, light shafts and prism glass use the 3D stage in `assets/light.js` (`references/light.md`). Reach for it whenever the user wants something cinematic, premium, wow, 3D or "like that reel"; flat layers cannot get there.

Templates (all run as they are): `light-show` 16:9 3D light, `scale-story` 16:9 explainer, `seamless-loop` 1:1 transparent, `type-hit` 16:9, `ui-click` 4:5, `focus-blur` 16:9, `silk-phone` 9:16, `liquid-lens` 9:16, `voxel-swarm` 9:16, `captions` 9:16 over footage. Opening one in Chrome plays it live, with a scrubber.

## Formats

The name after `-o` decides: `.mp4` · `.gif` (loops, 25 fps, keep it under 600 px) · `.webm` (transparent, for the web) · `.mov` (transparent ProRes 4444, for Premiere, Final Cut, Resolve, After Effects). For a transparent file give the film no background. Safari does not show transparency in this `.webm`, so offer a GIF or a solid background there.

## What makes it look expensive

These matter more than the style, and hold for every kind of piece. When something looks cheap, one of these is the reason. Loops, ambient pieces and lessons may break the ones about speed and the beat: calm is allowed.

- **Nothing appears; everything comes from somewhere.** A card grows out of the button that was pressed. The next world grows out of a dot in this one. If two scenes share no object, colour or direction, find one before you reach for a fade.
- **Fast in, slow out.** Arrive in .3–.6 s with `out`, `soft` or a spring. Leave in .15–.35 s with `in`. Linear is only for things that never stop: rotation, drift, conveyor.
- **Overlap.** Start the next move when the last is 60–70 % done. Moves that wait politely for each other look like slides.
- **Stagger small.** 20–40 ms between letters, 60–100 ms between words or rows. More than .6 s in total and the viewer is waiting.
- **No frozen frames.** While a line is being read, let it scale 1 → 1.03 or drift the camera a few pixels. Keep it below notice.
- **Hierarchy by size, not by count.** One hero per frame, at least a third of the frame's width. Type on a phone: 90 px and up at 1080 wide; nothing below 28 px.
- **Reading time.** .3 s a word plus .4 s, *after* the line has landed.
- **Real content.** Plausible names, numbers and copy. Never lorem ipsum, never a grey box where a screen should be.
- **Three colours**: ground, ink, one accent. Shadows take the hue of what casts them.
- **Cut on the beat.** Set `bpm`, place every hit with `F.beat(n)`, and let the sound's cue sit on the same time as the picture's contact, not its start.
- **Weight.** Things that land squash; things that stop overshoot a little or settle; heavy things start slowly. In interfaces, the cursor lands, waits .1 s, presses; the button dips to .94 and springs back while it is already turning into the next thing.
- **End on stillness.** The last picture holds for 1–1.5 s. (A loop ends where it began.)

## Rules of the engine

- Facts and figures in explainers and charts are checked, and positions are computed from the real values.
- Everything is derived from `t`. No `setTimeout`, CSS transitions, CSS animations, `Date` or `Math.random`: workers render different parts of the film at once and must agree. Use `F.rng(seed)` and `F.noise(t, seed)`.
- Put layout in CSS and motion in `F.to`. Do not write a CSS `transform` on an element the kit moves; centre with `.mid` or `.cx`, which use the separate `translate` property.
- All sizes are in stage pixels. The renderer handles 720p to 4K.
- Images, fonts and logos are local files. Load video as an image sequence, or put it behind the film with `--over`.

## Sound

`F.cue(time, 'whoosh', gain, pitch, pan)` and `F.music({mood, sections})`, where sections follow the film: `[[0,'hold'],[4,'groove'],[8,'full'],[12,'hush'],[13,'end']]`. Every sound is synthesised, so films carry no sample licences. About one cue per visible contact is right; quiet ones at .3–.5, one or two loud ones per film. The user's own track replaces the bed with `--music song.mp3`.

## Voice

`scripts/voice.mjs` turns a script into natural speech on the user's own computer, with several speakers, pauses, name pronunciation and exact timings for the film. Mix it in with `--voice voice.wav`; the music ducks by itself. The writing decides whether it sounds human, so follow `references/voice.md`.

## Captions over footage

Edit `WORDS` in `templates/captions.html` ([word, start, end]; `*` lifts a word) and render with `--over clip.mp4`. The clip's sound is kept. For word times, use whisper.cpp or faster-whisper if installed; otherwise ask the user for a transcript and place the words by hand.

## Rights

Films may use the user's own logos, screenshots and product names. For someone else's brand, make it clear it is a concept, and build an original composition rather than redrawing an existing ad shot for shot. Do not copy files out of paid motion packs into a project or into this skill: it is MIT and has to stay clean.
