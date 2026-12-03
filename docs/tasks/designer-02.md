# Designer: Task 02, final art + level data (Milestone 2)

Your DESIGN.md is approved, with the PM changes below (please also update DESIGN.md to match).

## PM design decisions (these override DESIGN.md)
- **Invulnerability after a hit: 90 frames** (18 was too short to escape). Pip blinks during it.
- **Pit fall:** lose 1 heart, then respawn at the last checkpoint/start. At 0 hearts, show the death card. (This replaces "respawn with 2 hearts".)
- **Moving platform `m`:** put two `m` chars **in the same column** to mark the top and bottom endpoints of its vertical path. The platform is **3 tiles wide (48x8 px)**, and its left edge is at the `m` column.
- **Breezebit `b`:** patrols ±3 tiles horizontally from where it spawns, unless walls stop it first.
- **Entity sprite anchoring:** entity/decoration sprites are drawn bottom-center on their tile cell, so sprites larger than 16x16 are fine (e.g. a goal flag 16x48, a beacon 32x48, a checkpoint 16x32).

## Deliverables (you own these two files; replace the Programmer's placeholder stubs)
1. **`js/sprites.js`:** every sprite in DESIGN.md's deliverables list, in the TEAM.md format (`G.SPRITE_DATA = { palette, sprites }`). One palette char per color and `'.'` = transparent. Every frame of a sprite has the same size, and every row in a frame has the same length.
   - Tile sprites: name them **`tile_ground`, `tile_brick`, `tile_bonus_block`, `tile_used_block`, `tile_spikes`** (16x16), plus an optional `tile_ground_top` (grass top) and `tile_ground_fill` (dirt under the surface). The renderer uses `_top` when the tile above is not ground.
   - Go for charm and readability: a dark outline on characters, strong silhouettes, and hazards in danger pink/coral so they're clearly different from collectibles in gold.
   - The background sprites can be large (e.g. `hill_far` 128x48). Keep them simple, with flat color and few details.
2. **`js/level.js`:** the full 224x15 level following your section plan and legend. It must be exactly 15 rows, all exactly the same length. Row 14 is the bottom. The ground surface is around rows 11–12, leaving 2–3 rows of ground below. Pits are columns with no ground down to the bottom row.
   - Make sure the level can be finished with walk speed alone (no run needed). Jump height is about 3.1 tiles (49 px) and the horizontal reach while walking is about 3–4 tiles. **Keep gaps to 3 tiles at most and steps up to 3 tiles at most.**
   - Include `theme: { sky: ['#58b8d8', '#ffe7a3'] }` (top → bottom gradient) or your choice.

Before reporting, check this yourself (e.g. with a short Python or Node script): the row count and lengths, every char is in the legend, there's exactly one `P`, one `F` and at least one `C`, and the sprite frame dimensions are consistent. Then report to the PM (t4) as described in TEAM.md.
