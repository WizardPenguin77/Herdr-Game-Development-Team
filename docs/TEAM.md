# Team Brief: original 2D side-scrolling platformer

The PM owns this file. Every agent reads it before starting work.

## Goal
One polished, fully playable level of a colorful side-scrolling platformer in the classic genre. It's a school project and will be shown in a ~2 minute YouTube video. It needs visual impact, has to be fun within seconds and should show off several mechanics. Keep the scope small.
**Originality rule:** take inspiration from the genre only. Use original characters, names, art, music and level layouts. Don't copy any existing game's characters, sprites, sounds or levels.

## Fixed technical rules (don't change these without asking the PM)
- Plain HTML5 Canvas + vanilla JavaScript. No engine, framework, bundler or npm runtime dependencies.
- It must run by **double-clicking `index.html`** (file://). That means **no ES modules** and no fetch()/XHR of local files. Use classic `<script src>` tags and shared globals under one namespace object, `window.G`.
- Internal resolution **426x240**, scaled up with crisp pixels (`image-rendering: pixelated`, integer scale when possible, letterbox the rest). Tiles are **16x16 px**, so the level is 15 tiles tall.
- Fixed-timestep update (60 Hz) with separate rendering.
- Art: pixel art defined **in code** as string pixel maps plus a palette, rendered once to offscreen canvases. No image files are required.
- Sound: synthesized with the WebAudio API (no audio files). Audio starts after the first key press.
- Controls: Arrow keys / A-D to move, Space / Z / W / Up to jump (holding it jumps higher), Shift / X to run, Enter to start, R to restart, P / Esc to pause.

## File layout
```
index.html
css/style.css
js/sprites.js     <- Designer writes the sprite data (format below)
js/level.js       <- Designer writes the level data (format below)
js/*.js           <- Programmer writes everything else (engine, player, enemies, ui, audio, main)
docs/DESIGN.md    <- Designer: game design spec
docs/ARCHITECTURE.md <- Programmer: technical plan
docs/TEST_PLAN.md <- QA: test plan
docs/QA_REPORT.md <- QA: bug reports and results (newest at top)
docs/ROADMAP.md   <- PM: milestones and status
tests/            <- automated checks (QA and Programmer)
```

## Data contracts (Designer ↔ Programmer)
**Sprites (`js/sprites.js`):**
```js
window.G = window.G || {};
G.SPRITE_DATA = {
  palette: { '.': null, 'k': '#1a1c2c', 'w': '#ffffff', /* one char -> color */ },
  sprites: {
    // name: array of frames; each frame is an array of equal-length strings
    player_idle: [[ "....kkkk....", ... ]],
    player_run:  [[...],[...],[...]],
    // ...
  }
};
```
**Level (`js/level.js`):**
```js
window.G = window.G || {};
G.LEVEL_DATA = {
  name: "...",
  tileSize: 16,
  rows: [ /* exactly 15 strings, all the same length; one char = one tile */ ],
  legend: { '#': 'ground', 'B': 'brick', '?': 'bonus_block', 'o': 'coin', 'P': 'player_start', 'F': 'goal', 'e': 'enemy_walker', /* ... */ },
  theme: { sky: ['#..', '#..'], /* background layer hints */ }
};
```
The Designer defines the real legend in DESIGN.md. The Programmer implements every legend entry. Any change to the format needs both sides to agree, through the PM.

## Testing
- Windows has `node` (v24) and Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`). WSL agents can call them through `/mnt/c/...` (`node.exe`, `chrome.exe`).
- The Programmer keeps game logic separate from rendering and exposes `window.G.game` (state, player, entities, a `step()` hook) so it can be tested and inspected.
- Dev tools in `tests/` (puppeteer-core etc.) are allowed, but the game itself must never depend on them.

## Communication
The PM coordinates everything and runs in herdr terminal **t4**. Don't edit another role's files. If you need a change there, say so in your report.

**Reporting rule (required):** when you finish any task, send the PM a one-sentence summary of what you did that ends with "DONE":
- Windows (Claude): `"C:\Users\andre\AppData\Local\Programs\herdr-core\hc.exe" send t4 "[ROLE] <one sentence>. DONE"`
- WSL (Codex): `/mnt/c/Users/andre/AppData/Local/Programs/herdr-core/hc.exe send t4 "[ROLE] <one sentence>. DONE"`

ROLE is DESIGNER, PROGRAMMER or QA. Put details (files, open questions, bugs) in your normal reply or in the docs, not in the report message. If you're blocked, send `"[ROLE] BLOCKED: <reason>"` instead.
