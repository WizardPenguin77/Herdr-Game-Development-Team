# Programmer: Task 01, architecture + core engine (Milestone 1)

Read `docs/TEAM.md` first. Its technical rules are fixed: vanilla JS, no ES modules, runs from file://, 426x240 internal resolution, 16 px tiles, `window.G` namespace.

The Designer is writing `docs/DESIGN.md` and will then write `js/sprites.js` + `js/level.js` using the data formats in TEAM.md. QA is writing a test plan and a browser test harness. **Start building now, don't wait for them.**

1. Write a short **`docs/ARCHITECTURE.md`** (≤80 lines): the file list, script load order, the main loop, the entity model, the collision approach, the camera, the state machine (title → playing → dead/respawn → complete, plus pause), the renderer and how sprites are built from `G.SPRITE_DATA`, the audio plan, and the debug/test hooks.
2. Implement **Milestone 1** with placeholders (colored rectangles, or temporary sprite and level files of your own that the Designer will replace, e.g. `js/sprites.js` / `js/level.js` stubs that follow the TEAM.md format):
   - `index.html`, `css/style.css`, integer-scaled crisp canvas with letterboxing
   - fixed 60 Hz timestep loop and keyboard input with pressed/held/released edges
   - player: accelerate/decelerate, run button, jump with **variable height**, coyote time, jump buffer, gravity, max fall speed. Put all tuning constants in one config object so they're easy to change from DESIGN.md
   - solid tile collision done separately per axis (no tunneling, no sticking to walls, no snagging on tile seams), head-bump on ceilings
   - horizontal scrolling camera with smooth follow and a slight look-ahead, clamped to the level bounds (vertical follow if the level needs it)
   - level loader that parses `G.LEVEL_DATA.rows` + `legend`, and treats unknown legend values gracefully
   - sprite builder that turns `G.SPRITE_DATA` into offscreen canvases (with flipped variants) plus an animation helper
   - expose `G.game` with state access, a `G.game.step(n)` helper and a way to set inputs from tests (e.g. `G.input.set('right', true)`), so QA can drive it headlessly through Chrome.
3. Sanity-check it yourself: there should be no console errors, and the player should run and jump around a test level.

Keep the code clean and modular (e.g. `js/core.js, input.js, physics.js, level.js-loader as world.js, sprites-builder render.js, player.js, camera.js, main.js`). Your choice. When you're done, reply with a short summary: files, how to run it, and the test hooks.
Next milestones (coming later): enemies + collectibles + blocks, health/death/checkpoints, the goal + screens, then polish (particles, parallax, sound).
