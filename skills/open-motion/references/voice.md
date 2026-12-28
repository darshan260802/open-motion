# Voice-over

`scripts/voice.mjs` speaks a script on the user's own computer with the Kokoro voices (Apache 2.0). No account, key or cost.

First time only: `node scripts/voice.mjs --setup`. It downloads about 380 MB from the sherpa-onnx releases on GitHub into `~/.open-motion`. Tell the user before you run it.

## Script file

```json
{ "voices": { "narrator": {"voice": "af_heart", "speed": 0.96},
              "user":     {"voice": "am_puck", "sound": "room"} },
  "say":   { "Spaceleap": "Space Leap", "lofi": "lo-fi" },
  "duration": 24,
  "lines": [
    {"id": "hook", "at": 0.5, "text": "There are about a thousand buttons on your Mac."},
    {"id": "turn", "after": 0.45, "text": "Or, [0.18] you could just say it."},
    {"id": "ask", "who": "user", "at": 7, "text": "Where is the export button?"} ] }
```

`node scripts/voice.mjs voice.json -o films/voice` writes `voice.wav` and `voice.js`.

- `at` is a time in seconds; `after` is the gap since the last line (default .35). `[0.4]` inside a line is a pause.
- `speed` can be set for a voice or a line. .9–1.0 sounds like a person; above 1.1 sounds like an advert.
- `sound: "room"` makes a voice sound recorded in the room, which sets a character apart from the narrator.
- `say` changes how a word is spoken, not how it is shown. Use it for names. Spell by ear: "Space Leap", "Post gress".
- `"file": "me.m4a"` on a line uses a recording. `"command": ["tool", "--text", "{text}", "--out", "{out}"]` on a voice uses any other engine, such as Qwen3-TTS on a strong machine, or a paid service.

## Make it sound like a person

The model reads what is written, so the writing does most of the work.

- Write how people talk: contractions, short sentences, now and then a fragment. "Oh, and it draws." beats "Additionally, it provides drawing functionality."
- Read it aloud. If you run out of breath, split it.
- Punctuation is the direction: a comma is a small lift, "..." a hesitation, "?" a rise, "!" a smile. Do not stack them.
- Never read the screen out word for word. Screen: "Or one sentence." Voice: "Or, you could just say it."
- Leave silence. Speech over 60–65 % of the film at most. Let the best visual moment play without talking.
- Vary the gaps: .2 s inside a thought, .5–.8 s between thoughts, over 1 s before the name.
- Give the product's user a voice of their own. Two people talking feel real; one voice reading a list does not.
- Kokoro is best at 5–25 words a line. Very short lines ("Yes.") can sound clipped: add a word.
- Ask which kind of English the audience speaks. American `af_heart`, `am_michael`; British `bf_emma`, `bm_george`; Hindi `hf_alpha`, `hm_omega` (write in Devanagari).
- You cannot hear it. Check names and odd words with a transcriber if there is one, and ask the user to listen. Offer `--audition "a line from the script"`, which puts seven voices in one file.
- Copying a real person's voice needs that person's permission.

## Time the film to the voice

Voice first, picture second. Make the voice, read the printed times, then place scenes on them.

```html
<script src="voice.js"></script>
```
```js
const l = F.line('ask');               // {start, end, words: [[word, start, end], …]}
F.to('#card', l.start - .1, .5, {o:[0,1]});
F.draw(t => { bars(F.loud(t, 'user')); });   // 0–1 loudness of one speaker, for waveforms and mouths
```

Let the picture arrive .1 s before the word that names it. Word times are estimates, good to about .1 s.

If the picture exists already, stretch its time instead of recutting: map film time to cut time with pairs, slow only the moments where things rest, and keep moves at full speed.

Render with `--voice films/voice.wav`, plus `--music` for a track of your own. The music steps back while someone speaks and returns in the pauses.
