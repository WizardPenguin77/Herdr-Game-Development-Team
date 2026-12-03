# Architecture (Programmer)

Plain HTML5 Canvas + vanilla JS, classic `<script>` tags, no modules and no fetch, so it runs from `file://`.
Everything lives under `window.G`. Internal resolution is 426x240, tiles are 16 px, and logic runs at a fixed 60 Hz.

## Files and load order (see `index.html`)
| # | File | Owner | Role |
|---|------|-------|------|
| 1 | `js/core.js` | Prog | `G` namespace, constants (`G.VIEW_W/H`, `G.TILE`), **`G.CONFIG`** (all tuning numbers), `G.util` |
| 2 | `js/input.js` | Prog | keyboard → actions; held / pressed / released edges per fixed step; test overrides |
| 3 | `js/audio.js` | Prog | WebAudio synth, unlocked on the first key press; `G.audio.play(name)` |
| 4 | `js/sprites.js` | Designer | `G.SPRITE_DATA` (palette + pixel-string frames) |
| 5 | `js/level.js` | Designer | `G.LEVEL_DATA` (15 rows + legend + theme) |
| 6 | `js/gfx.js` | Prog | builds sprites into offscreen canvases (+ mirrored copies); animation helper |
| 7 | `js/world.js` | Prog | level loader: tile grid, solidity, entity spawn list |
| 8 | `js/physics.js` | Prog | AABB vs. tile collision, resolved separately per axis |
| 9 | `js/player.js` | Prog | player controller (run, variable jump, coyote, buffer, knockback lock) |
| 9b | `js/effects.js` | Prog | `G.fx`: particles, sprite one-shots, "+1" popups, coin pop (visual only) |
| 9c | `js/entities.js` | Prog | `G.ENTITY_FACTORY` + Moss Muncher, Breezebit, Prickle Pod, coin, checkpoint, goal, moving platform |
| 10 | `js/camera.js` | Prog | smooth follow, look-ahead, clamped to the level |
| 11 | `js/render.js` | Prog | draws the background, tiles, entities, HUD, overlays and debug view |
| 12 | `js/game.js` | Prog | state machine, rules (hearts, coins, hits, checkpoints, respawn), `G.game` API |
| 13 | `js/main.js` | Prog | canvas setup, integer scaling/letterbox, rAF loop |

Data files load before the engine files that use them. `G.game.init()` runs on `DOMContentLoaded`.

## Main loop
`main.js` uses requestAnimationFrame and an accumulator: `while (acc >= 1000/60) game.update()`. It runs at most 5 catch-up
steps per frame, and a long gap (a hidden tab) resets the accumulator. Rendering happens once per rAF and never changes state.
`G.game.setManual(true)` stops the real-time loop, so tests advance time only with `G.game.step(n)` (deterministic).

## State machine (`G.game.state`)
`title` --Enter--> `playing` <--P/Esc--> `paused`
`playing` --pit, hearts left--> `respawn` (45 f) --> checkpoint/start, facing right, 90 f invulnerable --> `playing`
`playing` --0 hearts (hit or pit)--> `dead` (death card) --Enter/R--> full restart
`playing` --goal--> `complete` --Enter/R--> full restart. R restarts from any state except `title`.
Hit: -1 heart, 8 f whole-game freeze (Pip drawn white), knockback (±2.0, -2.2), 12 f no control, 90 f blinking invulnerability.
Full restart (`resetRun`) rebuilds the world from level data: blocks, enemies, coins, checkpoint, hearts, coins, timer.

## Entity model
Plain objects with an AABB `{x, y, w, h}` in pixels (floats), snapped only at draw time; velocities in px/frame.
Each has `update(game)`, `draw(ctx, cam, game)` and optionally `onPlayer(game, player)` (called on AABB overlap).
`G.spawnEntities(world)` builds `game.entities` from `world.spawns` via `G.ENTITY_FACTORY[name]`, and `game.platforms`
by pairing `m` markers per column (top+bottom = vertical path; lone = static). Enemies stay idle until within 48 px of
the screen. Stomp = Pip falling and its feet were within 6 px of the enemy top last frame. Spikes are tiles (`hazard`).
Per-frame order: platforms → carry rider → player → platform landing → head-bump → entities → overlaps → spikes → camera → pit.

## Collision
`G.physics.move(body, world)`: move along X and resolve, then along Y and resolve. Each axis is split into sub-steps of
at most 8 px (half a tile), so nothing tunnels through a tile. The tile range uses `floor((edge - 0.001) / 16)`, so a box
resting exactly on a tile seam never counts the next row or column. That stops wall sticking and seam snagging.
Results: `hitX` (-1/0/1), `hitY` (-1 ceiling / 1 floor). A floor hit sets `onGround`. A ceiling hit sets `vy = 0` (head bump).
Level sides are walls, above the top is open, below the bottom is a pit. Moving platforms are one-way (land from above).

## Level loading (`world.js`)
The world is built from `G.LEVEL_DATA.rows` and `legend`. Each char maps to a legend name, and the name sets its role:
- a tile type in `G.TILE_TYPES` (e.g. `ground`, `brick`, `bonus_block`): stored in the grid, solid or not.
- an entity (`player_start`, `coin`, `goal`, `checkpoint`, `moss_muncher`, `breezebit`, `prickle_pod`, `moving_platform`).
Names are normalized (case, aliases like `enemy_walker`→`moss_muncher`); an unknown name falls back to the DESIGN.md char meaning.
- `' '`, `'.'`, or `empty`/`sky`/`air`: empty.
- an unknown char or name: kept as a non-solid decoration (drawn if a sprite of that name exists), with one console warning.
Ragged rows are padded, and a row count other than 15 gives a warning.

## Renderer and sprites
`gfx.build(G.SPRITE_DATA)` converts each frame (an array of strings, one palette char per pixel, `'.'` or `null` = clear)
into an offscreen canvas plus a horizontally mirrored copy. `gfx.draw(ctx, name, frame, x, y, flip)` rounds to whole pixels.
`gfx.frameAt(name, tick, fps)` picks the animation frame. Tiles use the sprite `tile_<name>` (or `<name>`; ground uses `tile_ground_top` when the tile above isn't ground), and a missing sprite
falls back to a colored rectangle, so the game always runs with placeholder art.
Draw order: sky gradient (`theme.sky`) → parallax layers (later) → tiles in view → entities → player → particles → HUD
→ state overlay → debug overlay (backquote key: hitboxes + FPS).
The canvas is 426x240 and is scaled with CSS by the largest integer factor that fits (fractional if the window is tiny),
using `image-rendering: pixelated` with black letterboxing.

## Audio
`G.audio.init()` runs on the first keydown and creates or resumes the AudioContext. Sound effects are small synth recipes
(oscillator + gain envelope + pitch sweep) in a `SFX` table: jump, bump, coin, pop, stomp, hurt, pit, checkpoint, goal.
Music, if added, is a short looping step sequencer. A missing AudioContext fails silently.

## Debug / test hooks
- `G.game.state`, `.player`, `.world`, `.camera`, `.entities`, `.platforms`, `.hearts`, `.coins`, `.time`, `.checkpoint`
- `G.game.useLevel(data)`: fresh run on another level (`null` = `G.LEVEL_DATA`). `index.html?level=test` plays `tests/fixtures/test_level.js`.
- `G.game.setManual(true)`: stop the real-time loop. `G.game.step(n)`: run n fixed updates, then render.
- `G.game.start()`, `G.game.restart()`, `G.game.snapshot()` (plain JSON of the key state)
- `G.input.set(action, bool)` holds or releases an action. `G.input.tap(action)` presses it for exactly one step.
  `G.input.releaseAll()` releases everything. Actions: `left right jump run down start restart pause debug`.
- `G.CONFIG` can be changed live, e.g. `G.CONFIG.player.gravity = 0.3`.
- `G.game.getState()`: alias of `snapshot()` (used by QA's `tests/smoke.js`).
- `cd tests && node engine_check.js` (movement/collision/camera) and `node gameplay_check.js` (M3/M4 rules); fixtures in `tests/fixtures/`.
