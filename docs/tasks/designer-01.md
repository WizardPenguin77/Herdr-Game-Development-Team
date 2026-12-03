# Designer: Task 01, game design spec (Phase 1)

Read `docs/TEAM.md` first. The project is an original, colorful side-scrolling platformer in the classic genre. It has **one polished level** of about 60–90 seconds of play and will be shown in a ~2 min YouTube video. Keep it small, charming and readable.

Write **`docs/DESIGN.md`**. Keep it tight and decision-focused (aim for under ~250 lines) and cover:
1. **Title + identity:** an original game name, the hero (name, look, personality), a one-line premise, a color palette (hex codes, ~16–24 colors, bright and high contrast) and the overall mood.
2. **Player feel numbers:** walk/run speed, acceleration, friction, gravity, jump velocity, variable-jump cut, coyote time, jump buffer, max fall speed, stomp bounce. Use pixels/frame at 60 Hz and 16 px tiles, and pick values that feel snappy. Also the hitbox size and sprite size (suggested 16x16 hitbox ~12x14, or 16x24).
3. **Health/death:** e.g. 3 hearts, invulnerability frames after a hit, knockback, falling into a pit = lose a life or respawn at the last checkpoint. Include at least one mid-level checkpoint. Keep it simple and forgiving for a demo.
4. **Enemies (2–3 types):** an original look and name for each, its behavior (e.g. a patrol walker that turns at walls and ledges, a hopping or flying enemy on a sine wave, optionally a spiky one that can't be stomped), its speed, and how it is defeated (stomp/avoid).
5. **Collectibles & blocks:** coins (with a counter), bonus blocks you hit from below (they pop out a coin or a power-up, optional), breakable bricks (optional), one hidden or optional area (e.g. a high coin path or a secret block). Also feedback: particles, a "+1" popup, sounds.
6. **Hazards:** pits, spikes, and at most one more (e.g. moving platforms).
7. **Level layout:** a section-by-section plan (intro/tutorial → enemies → vertical section → hazard gauntlet → finale/goal), its length in tiles (suggested ~200–260 wide x 15 high) and the checkpoint position. The first 5 seconds must be fun and visually striking.
8. **Legend:** the exact char → tile/entity mapping for `js/level.js` (see the format in TEAM.md).
9. **Sprite list:** every sprite name and frame count you will deliver in `js/sprites.js` (player idle/run/jump/fall/hurt, each enemy's frames, tiles, coin spin, block, goal flag, checkpoint, particles, hearts/UI icons, background elements like clouds/hills/bushes).
10. **Screens/UI:** title screen, HUD (coins, hearts, time optional), death/respawn flow, level-complete screen with stats and "press Enter/R to play again", and a pause overlay. Keep the menus minimal.
11. **Juice/polish list:** screen shake, squash and stretch, dust puffs, parallax background layers, and a sound effect list (synthesized). Keep it short and prioritized.

Make reasonable decisions yourself and don't ask open questions unless they block you. When you're done, reply with a short summary.
Next (Task 02, coming after this one) you'll write `js/sprites.js` and `js/level.js`, so design with that in mind.
