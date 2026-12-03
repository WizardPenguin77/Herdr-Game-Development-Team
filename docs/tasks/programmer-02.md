# Programmer: Task 02, gameplay systems (Milestones 3 + 4)

M1 is accepted, nice work. `docs/DESIGN.md` is now final (game: **Starling Sprint**, hero Pip). Use its numbers in `G.CONFIG`.
The Designer is now writing the real `js/sprites.js` and `js/level.js`. **Don't wait for them.** Build against the spec using your own test level (e.g. `tests/fixtures/` or a `?level=test` switch, not `js/level.js`). Your code must handle the sprite names in DESIGN.md and fall back to rectangles if any are missing.

## PM design decisions (these override DESIGN.md)
- Invulnerability after a hit: **90 frames**, with Pip blinking. Hit freeze: 8 frames.
- **Pit fall:** -1 heart, respawn at the last checkpoint/start facing right. At 0 hearts → the `dead` state with the death card, and Enter/R does a full restart.
- **Moving platform `m`:** two `m` chars in the same column mark the top and bottom of the vertical path (one alone = static). The platform is 48x8 px with its left edge at the column. Speed 0.7, a 20-frame pause at each end, and it carries the player (one-way from above is fine).
- **Breezebit:** ±3 tiles patrol from spawn, 10 px sine bob, can't be stomped.
- Entity sprites are anchored bottom-center on their tile cell (they can be larger than 16x16).
- Tile sprites: `tile_<name>`, with `tile_ground_top` used when the tile above isn't ground (fall back to `tile_ground`).

## M3: entities and interaction
- Entity factory keyed by legend name: `coin`, `enemy_walker`/Moss Muncher, Breezebit, Prickle Pod, `checkpoint`, `goal`, `moving_platform`. Map the legend names the Designer uses in DESIGN.md (`e`, `b`, `s`, `S`, `m`, `C`, `F`, `?`, `u`, `B`, `^`). Be tolerant of the exact name strings.
- Moss Muncher: patrols at 0.55, turns at walls and ledges, stomp = defeated (squash animation + bounce -4.4), side contact = damage.
- Prickle Pod + spikes `S` (the hitbox is the top 8 px of the tile): damage from any direction.
- Coins: collect, counter, sparkle particles + "+1" popup.
- Bonus block `?`: hit from below → the block bounces, a coin pops out (counted), and it turns into a used block. Head bump on `B`/`u` just stops Pip.

## M4: health, death, checkpoints
- 3 hearts, knockback, and invulnerability per the spec. Checkpoint: touching it activates it (the flag changes, a chime plays, hearts refill once) and sets the respawn point.
- Respawn flow per the spec. A full restart resets coins, hearts, checkpoint, timer, enemies and blocks.

## Also include if cheap
HUD (hearts, `COINS 000`, `TIME`), and SFX hooks for coin/stomp/hurt/bump/checkpoint/pit in `audio.js` (simple synth recipes are fine).

## Done means
Add deterministic checks to `tests/engine_check.js` (or a new `tests/gameplay_check.js`) covering stomp vs. side hit, coin count, bonus block, spike damage, pit → heart loss + respawn, checkpoint respawn, death at 0 hearts, and restart reset. All checks pass with no console errors. Update ARCHITECTURE.md briefly, then report to the PM (t4) per TEAM.md.
Next (Task 03): goal + title/complete screens, then polish (particles, parallax, squash and stretch, shake, full SFX).
