# QA Report

Newest findings first. The Phase 1 harness is prepared before the game build exists; unavailable checks are blocked rather than passed.

## QA-004 — Milestone 1 core engine passes independent QA suite

- **Status:** PASS
- **Severity:** None
- **Area:** M1 movement, physics, camera, state flow, input, performance
- **Steps:** Run `cmd.exe /c "cd /d D:\\Projects\\herdrpractice\\tests && node qa_m1.js"` in the supported Windows Node/Chrome environment.
- **Expected:** Independent QA checks pass for title/start, acceleration/braking, tap-vs-held jump height, ceiling collision, tile seams, coyote time, jump buffer, camera clamps, pit death/respawn, pause, restart, real keyboard input, fixed-step count, realtime pacing, and console errors.
- **Actual:** **17/17 checks passed.** Full jump measured 46.58 px versus tap jump 16.04 px; camera reached both bounds (`0` and `598`); pit recovery returned to start with one death; manual stepping advanced exactly 120 frames; realtime pacing measured 60 frames/second; no console errors. Screenshots saved under `tests/screenshots/qa-m1-*.png`.
- **Suggested owner:** QA verification complete; no owner action required.

## QA-001 — Smoke test blocked: game build not present

- **Severity:** Critical
- **Area:** Launch / automated smoke test
- **Steps:** Run `npm --prefix tests run smoke` from the repository root, or run `node tests/smoke.js` after installing `tests` dependencies.
- **Expected:** `index.html` loads from `file://`, a canvas renders, no browser errors occur, and the documented `window.G.game` / `G.input.set` hooks are available.
- **Actual:** At task preparation time the repository has no `index.html` or `js/` build, so gameplay smoke testing cannot yet run. This is a blocked test prerequisite, not a verified programmer defect.
- **Suggested owner:** Programmer

## QA-002 — Functional test suite pending build

- **Severity:** High
- **Area:** Movement, physics, collisions, camera, enemies, collectibles, hazards, state flow, performance
- **Steps:** Execute the cases in `docs/TEST_PLAN.md` after the build lands; run the scripted route once its level layout and design values are available.
- **Expected:** F-01 through F-19 pass with no Critical/High defects and no console errors.
- **Actual:** No implementation exists yet, so these cases are blocked and have no pass/fail evidence.
- **Suggested owner:** Programmer / Designer

## QA-003 — Referenced game scripts are missing

- **Severity:** Critical
- **Area:** Launch / script loading
- **Steps:** Open `index.html` and compare its script tags with the files present in `js/`.
- **Expected:** Every script in the documented load order exists and loads without a browser error.
- **Actual:** `index.html` references `js/sprites.js`, `js/level.js`, `js/gfx.js`, `js/world.js`, `js/physics.js`, `js/player.js`, `js/camera.js`, `js/render.js`, `js/game.js`, and `js/main.js`, but only `audio.js`, `core.js`, and `input.js` are currently present. The smoke harness cannot pass until the build is complete.
- **Suggested owner:** Programmer / Designer for the data files

## Execution note

The harness dependency installed successfully and the script passes Node syntax validation. In this managed WSL environment, Linux Node cannot launch the configured Windows Chrome executable, so the smoke run remains environment-blocked after the profile fix. Re-run the Windows command below once the build files land.
