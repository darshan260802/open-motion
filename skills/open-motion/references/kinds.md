# Kinds of motion

Find the job first, then the style. Each entry says what the piece is for, its usual shape, and what goes wrong. **T:** a template with the closest mechanics; none is a limit. If nothing here fits, use "Something else" at the end.

## To explain

- **Explainer.** One question, one answer. 30–90 s, 16:9, usually with a voice. Order: the puzzle, the simple version, the twist, what it means. Draw the idea itself, not icons about it. One new thing at a time, and it stays where it was put. **T:** scale-story. Goes wrong: words on screen repeating the voice.
- **How a process works.** Parts appear in the order they act. A single token (a parcel, a request, a drop) travels the whole path, and the camera follows it. Slow the step that people get wrong.
- **Maths, science, code.** Transform, never swap: the terms of an equation slide to their new places, the array's boxes move. Keep colours tied to meanings for the whole film. Check every number.
- **Lesson or tutorial.** A cursor or hand does it at real speed, then the key step again, close up. Number the steps. **T:** ui-click.
- **History, map, timeline.** One long world and a camera (`F.cam`). Draw routes with `dash`. Borders and dates need a source.

## To show data

- **Chart film.** Say the finding, then draw the axis, then the data, then point at the one thing that matters. Bars grow from zero, lines draw left to right, and labels arrive with their mark. 1–1.5 s to draw, 2 s to read. Compute positions from the real values in code, never by eye. Say the source on screen.
- **Counter, scoreboard, year in review.** `F.count`. One number per scene at half the frame's height, with something to compare it to. **T:** scale-story, type-hit.
- **Bar race.** Interpolate values between dates, sort every frame, and ease the *rank*, so bars glide past each other.

## To name things

- **Logo sting.** **T:** light-show, last scene. 2–5 s. Break the logo into the shapes it is made of; they arrive, meet, lock on the loudest sound. Hold for 1 s. Use the real file as SVG and never redraw it from memory. Export with a clear background too.
- **Intro, outro, lower third, end card.** Transparent `.mov` for an editor. In .4 s, hold still, out .3 s. Keep the middle static so editors can stretch it.
- **Title sequence.** One material, one idea about it, and type that lives in the same light. Slower than you think.

## To feel

- **Kinetic type, quote, poem of your own.** The words are the picture. Give each one the movement of its meaning. **T:** type-hit.
- **Lyric or music video.** Get the beat and the word times first. Big changes on section changes, small ones on the beat. Lyrics need the rights: ask whose song it is.
- **Greeting, invitation, birthday, wedding, festival.** Names and date must be right and readable for 3 s. Use the occasion's real colours and patterns, not stock ones. Warm and slow; one surprise.
- **Character or story.** Squash, stretch, anticipation, follow-through. Eyes move first, then the head. Build the character from shapes with a pose object, so that every feature eases (`F.lerp` from pose to pose). Three poses held well beat constant movement.
- **Abstract, ambient, wallpaper, stage visuals.** `F.shader`, `silk`, `aurora`. 10–30 s loops, no focal point, nothing sharp.

## To use in something else

- **Seamless loop.** **T:** seamless-loop. Everything is a whole number of turns: `F.wave(t, n)` and `F.drift(t, seed)` close by themselves. Prove it: stills at 0 and at `dur` must be the same picture.
- **Sticker, emoji, reaction.** 512 px square, 1–3 s loop, thick shapes, a clear silhouette. `-o sticker.webm` or `.gif`.
- **Website hero, loader, icon animation.** Transparent `.webm`, `.gif` as a fallback. Small: `--size 480`. Quiet, because it plays all day.
- **Stream overlay, alert, transition.** Transparent. A transition must cover the whole frame at its middle, so that the cut can hide there.
- **Captions.** **T:** captions, with `--over clip.mp4`.
- **UI animation for developers.** Film it, and give the exact durations and curves in the reply, so it can be built.

## To persuade

- **Launch film, app promo, ad.** The mess, the one move, the result, the name. 10–40 s. **T:** light-show, ui-click, focus-blur, silk-phone, liquid-lens, voxel-swarm.
- **Reel or short.** 9:16. Something moving in the first half second, and the promise in words by second two. A change every 1–2 s. Keep out of the top 220 px and bottom 380 px.
- **Presentation backdrop, event opener, digital sign.** Read from ten metres: five words, huge. No sound needed.
- **Case study, pitch, recap.** Use real screenshots and real numbers, with the camera moving through them.

## Something else

Answer these and you have a film: What should someone know, feel or do at the end? What is the one object that carries it? What does that object do that it could not do in a photo? Where will it be seen, how big, with sound or without? Then pick a style whose *movement* suits the object, and build it from the kit's parts: tracks, camera, canvas, shader, SVG, voxels, type. The styles and templates are a starting point, not a menu.
