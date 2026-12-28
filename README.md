# open-motion

**Any kind of motion graphics, from a prompt.** A free, open source skill for Claude Code, Codex, Cursor, Gemini CLI and other coding agents. Your agent writes the animation as code, gives it a voice, music and sound effects, and renders it on your own computer.

![Frames from the nine templates: a paper-folding explainer, liquid glass, big type, a phone on silk, a dot loop, a voxel rocket, a dark inbox, a button that becomes a card, and property captions](docs/preview.jpg)

Every frame is drawn by code, not by a video model. Type stays sharp, numbers stay right, and you change things by saying so: *"at 0:04, slower"*.

## What you can make

Explainers · chart and data films · maths and science · tutorials · kinetic type · logo stings · intros and lower thirds · seamless loops · stickers and GIFs · website animations · birthday, wedding and festival greetings · characters and stories · title sequences · abstract visuals · captions over your footage · reels · ads · product launches

If you can describe it and it can be drawn, ask for it. The 10 templates and 50 styles are starting points, not limits.

> Explain how vaccines are kept cold on the way to a village, 40 seconds, with a calm narrator.

> A seamless loop of ink dots breathing, transparent, for my site's hero.

> Turn this CSV into a 20 second bar race.

> A Diwali greeting from the Shah family, vertical, warm, with diyas lighting up one by one.

> A cinematic title: an ember bounces along the letters of my product's name and wakes them one by one.

> Animate my logo.svg. Three seconds, one satisfying click at the end.

## Install

You need [Node.js](https://nodejs.org) 18 or newer, Google Chrome (or Edge or Chromium), and ffmpeg:

| | |
|---|---|
| macOS | `brew install ffmpeg` |
| Windows | `winget install Gyan.FFmpeg` |
| Linux | `sudo apt install ffmpeg` |

### Claude Code

Inside Claude Code, add the marketplace once, then install the plugin:

```
/plugin marketplace add darshan260802/open-motion
/plugin install open-motion@darshan-open-motion
```

Start a new session, or run `/reload-plugins`. Then ask for an animation, or type `/open-motion:open-motion`.

The same from a terminal:

```bash
claude plugin marketplace add darshan260802/open-motion
claude plugin install open-motion@darshan-open-motion
```

To get new versions: `claude plugin update open-motion@darshan-open-motion`

### Codex

```bash
npx skills add darshan260802/open-motion -a codex -g
```

Or copy it by hand:

```bash
git clone https://github.com/darshan260802/open-motion
mkdir -p ~/.agents/skills
cp -r open-motion/skills/open-motion ~/.agents/skills/
```

Restart Codex, then type `$open-motion` and your request.

### Cursor

```bash
npx skills add darshan260802/open-motion -a cursor -g
```

Or copy `skills/open-motion` to `~/.cursor/skills/`. In Agent chat, type `/open-motion`.

### Gemini CLI

```bash
gemini skills install https://github.com/darshan260802/open-motion.git --path skills/open-motion
```

### GitHub Copilot and VS Code

```bash
npx skills add darshan260802/open-motion -a github-copilot -g
```

Or, with GitHub CLI 2.90 or newer: `gh skill install darshan260802/open-motion open-motion`

### Any other agent

open-motion is a standard [Agent Skill](https://agentskills.io): a folder with a `SKILL.md`. This finds the agents on your computer and asks where to put it:

```bash
npx skills add darshan260802/open-motion
```

No agent at all? Point any capable assistant that can run commands at `skills/open-motion/SKILL.md`.

### Check it

Ask your agent *"check that open-motion is ready"*, or run this in `skills/open-motion`:

```bash
node scripts/render.mjs --check
```

## What is in it

- **Formats:** MP4, looping GIF, and transparent WebM and ProRes MOV. Drafts at 720p, finals up to 4K at 60 fps with true motion blur. Any shape: 16:9, 9:16, 1:1, 4:5.
- **Voice:** natural speech with several speakers, pauses and name pronunciation, made on your computer. Your own recording works too.
- **3D light:** solid type, lamps, reflections, light shafts, prism glass and depth of field, on a small WebGL stage.
- **Sound:** 27 effects and music that follows your film's structure, made by code, so there are no samples to license.
- **Kit:** tracks and springs, camera, type, charts, counters, cursor, silk and aurora shaders, glass that really bends light, voxels.
- **Guides:** a page on every kind of motion, 50 styles, a direction guide, and the craft rules that make work look finished.

## Use it without an agent

```bash
cd skills/open-motion
node scripts/render.mjs templates/scale-story.html --final -o explainer.mp4
node scripts/render.mjs templates/seamless-loop.html -o loop.webm
```

Open any file in `templates/` with Chrome to play it live, with a scrubber.

## What it runs, and what it downloads

- It runs Chrome without a window, ffmpeg and Node.js on your computer, on files in your project.
- Voice is optional. The first time you use it, it downloads the sherpa-onnx speech program and the Kokoro voices, about 380 MB, from [sherpa-onnx's GitHub releases](https://github.com/k2-fsa/sherpa-onnx/releases) into `~/.open-motion`. After that it works offline. Delete that folder to remove it.
- It sends nothing anywhere. There is no account, API key, analytics or render credit.

## Good to know

- It draws; it does not film. For live action, bring your own footage and let it add type and captions.
- Detailed 3D characters and photo collages take more rounds, and often need your own models or pictures.
- Voices are best in English. Kokoro also has Hindi, Spanish, French and Italian voices.
- Use only logos, music and lyrics you have the right to use.

## Contributing

New styles, templates, sounds and fixes are welcome as pull requests. Please send only your own work, or work under a licence that allows it, and no files from paid motion packs. Render your template and look at it before you send it.

## Licence

Code is [MIT](LICENSE). The fonts are under the SIL Open Font License 1.1. The voice engine and voices are Apache 2.0 and are downloaded, not included. What you make is yours.

This is an independent project by [Darshan Patel](https://github.com/darshan260802). It is not made or endorsed by Anthropic, OpenAI, Google, Cursor or GitHub.
