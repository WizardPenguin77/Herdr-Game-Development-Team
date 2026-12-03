# Roadmap (PM-owned)

Target: one polished level of an original side-scrolling platformer that runs from `index.html` and works for a ~2 min video.

| # | Milestone | Owner(s) | Status |
|---|-----------|----------|--------|
| P1 | Design spec (`DESIGN.md`, "Starling Sprint") | Designer | done |
| P1 | Architecture + test plan + harness | Programmer, QA | done |
| M1 | Core engine: loop, input, player movement/variable jump, tile collision, camera, level + sprite loaders | Programmer | done (28/28 checks); QA verification in progress (qa-02) |
| M2 | Final art + level data (`sprites.js`, `level.js`) | Designer | in progress (designer-02) |
| M3 | Enemies (2–3 types), coins + counter, bonus blocks, hazards (pits, spikes) | Programmer | in progress (programmer-02) |
| M4 | Health, damage, death, checkpoint respawn | Programmer | in progress (programmer-02) |
| M5 | Title screen, goal + level complete screen, restart, pause, HUD | Programmer | todo |
| M6 | Polish: animations, particles, parallax, screen shake, synthesized SFX/music | Programmer + Designer | todo |
| QA | Test each milestone; regressions; final full playthrough | QA | ongoing |

## Process
Designer spec → Programmer builds → QA tests in headless Chrome → bugs go to their owner → retest.
Coordination runs through the PM over herdr (`hc send`). Tasks live in `docs/tasks/`.

## Decisions log
- 2026-12-03: Vanilla JS/Canvas, file:// compatible (no modules), 426x240 internal resolution, 16 px tiles, art as code pixel maps, WebAudio SFX.
- 2026-12-03: Scope is one level of ~60–90 s, with a mid-level checkpoint.
- 2026-12-03 (PM overrides to DESIGN.md): 90-frame invulnerability; a pit costs 1 heart and respawns at the checkpoint; moving platform = two `m` in one column, 48x8; Breezebit patrol ±3 tiles; entity sprites anchored bottom-center.
- 2026-12-03: QA from WSL runs the Windows node/Chrome through `cmd.exe /c`.
