# Starling Sprint — Game Design Specification

## Identity

**Premise:** Pip, a tiny comet-tailed courier, races across the Sunmeadow rooftops to relight the town's festival beacon before sunset.

**Hero:** Pip is a round, teal-feathered starling with a coral scarf, gold goggles, and a bright comet-tail accent. Pip is optimistic, curious, and always moving; the silhouette is readable at 16 px.

**Mood:** Bright, breezy, playful, and celebratory. The first screen should communicate “run right, jump, collect” immediately.

**Palette (24 colors):**

`#172038` ink · `#2b315b` deep violet · `#51457a` dusk violet · `#8b5fbf` plum · `#e85d75` coral · `#ff8a5b` orange · `#ffc857` sun gold · `#ffe7a3` cream · `#f7f4d5` cloud white · `#b9e8d2` mint · `#57c7a3` teal · `#209b86` deep teal · `#3976a8` sky blue · `#58b8d8` bright sky · `#9be7e5` pale cyan · `#f3a83b` amber · `#c96b35` brick · `#7d4b3e` brown · `#8bc34a` leaf green · `#4e9b45` deep leaf · `#d94f70` danger pink · `#6b6f9e` slate · `#303b64` shadow blue · `#ffffff` highlight.

## Player feel

All values are pixels per frame at 60 Hz; one tile is 16x16 px.

- Walk max speed: 1.45; run max speed: 2.35 while Shift/X is held.
- Ground acceleration: 0.16 toward target speed; air acceleration: 0.11.
- Friction: 0.22 per frame when no horizontal input; airborne drag: 0.985 multiplier.
- Gravity: 0.34; max fall speed: 5.4.
- Jump velocity: -5.8. Holding jump applies the full arc; releasing jump cuts upward velocity to -2.1.
- Coyote time: 6 frames. Jump buffer: 8 frames.
- Stomp bounce: -4.4 vertical velocity after defeating an enemy.
- Player sprite: 16x16. Collision hitbox: 12x14, centered horizontally, feet aligned to sprite bottom.
- Input: Arrow keys/A-D move; Space/Z/W/Up jump; Shift/X run. Direction changes are responsive but retain momentum briefly in air.

## Health, damage, and respawn

Pip has 3 hearts per attempt. Enemy contact, spikes, or a moving-platform crush removes one heart, gives 90 invulnerability frames during which Pip blinks, and knocks Pip 2.0 px/frame horizontally away from the source and -2.2 vertically.

Falling into a pit removes one heart, then respawns Pip at the latest checkpoint/start. At zero hearts, show the death card and reset to the start on Enter/R. The checkpoint is forgiving: touching it activates it, changes its flag from violet to gold, plays a chime, and restores hearts to 3 once.

## Enemies

All enemies use a readable dark outline and a two-frame idle/movement cycle.

1. **Moss Muncher (`e`)** — squat green beetle with a leaf cap. Patrols at 0.55 px/frame, turns at solid walls and ledges, and is defeated by a downward stomp. Side contact damages Pip.
2. **Breezebit (`b`)** — coral-and-cyan moth. Flies horizontally at 0.75 px/frame while bobbing 10 px on a sine wave; patrols ±3 tiles from its spawn, unless walls stop it. It cannot be stomped safely: contact damages Pip, so jump over it or route around it.
3. **Prickle Pod (`s`)** — stationary orange seed pod with three spikes. It occupies one tile, cannot be defeated, and damages Pip from every direction. Place only where its silhouette is visible before commitment.

## Collectibles and blocks

- **Coin (`o`):** collectible on contact; increments the HUD counter and emits a gold sparkle, brief “+1” popup, and high-pitched blip. Coins are worth score only and never disappear permanently from a checkpoint retry.
- **Bonus block (`?`):** solid while unspent; hitting its underside pops a coin. It changes to a dark used block (`u`) and cannot be triggered again.
- **Breakable brick (`B`):** solid platform tile. Pip running into it does nothing; a powered-up state is intentionally out of scope, so bricks are visual/route structure only.
- **Secret/optional route:** at x=91, a jumpable high ledge contains a three-coin arc and one bonus block above the main path. It is visible as a bright cloud-framed alternate route, never required to finish.
- Feedback priority: coin sparkle and `+1` popup first, block bounce second, then the short sound. Keep popups under 0.7 seconds.

## Hazards

- **Pit (`^`):** empty space below the safe floor; falling triggers checkpoint respawn.
- **Spikes (`S`):** one-tile coral spike strip; visible collision occupies the upper 8 px of the tile.
- **Moving platform (`m`):** mint platform travelling vertically between two `m` markers in the same column. Its left edge starts at that column; it is 3 tiles wide (48x8 px), moves at 0.7 px/frame, pauses 20 frames at each endpoint, carries Pip, and is used only over a short pit.

## Level layout

The level is 224 tiles wide by 15 tiles high. Camera follows Pip with a small look-ahead to the right. The safe route should take 60–90 seconds, with a 2-minute video-friendly completion state.

| Section | Tiles | Design intent |
|---|---:|---|
| Festival launch | x=0–28 | Start on a sunny rooftop. Three ground coins teach movement; a low bonus block and first Moss Muncher teach jump/stomp. Use animated bunting, hills, and a large beacon silhouette in the distance. |
| Garden run | x=29–66 | Alternating low gaps and platforms, two Moss Munchers, then a Breezebit with a clear jump-over lane. Coins draw the safest line. |
| Checkpoint plaza | x=67–76 | Wide flat landing with checkpoint `C`, heart-restoring activation, and a brief visual breath. |
| Canopy climb | x=77–123 | Stacked platforms introduce vertical movement. Optional high coin route at x=91. One moving platform crosses a 2-tile pit; show its full cycle before requiring it. |
| Thorn gauntlet | x=124–177 | Spikes, two Prickle Pods, and a Breezebit sequence. Alternate safe low/high lanes; no blind hazards. Place a used-block visual after the first block lesson. |
| Beacon finale | x=178–223 | Short rising staircase, two Moss Munchers, final coin trail, then goal flag `F` beside the festival beacon. Goal freezes play and opens completion screen. |

The first five seconds (roughly x=0–35) contain immediate running space, a coin arc, a bouncing bonus block, a stompable enemy, and a parallax sun/hill reveal. No damage hazard appears before the player has seen the first enemy.

## `js/level.js` legend

Rows must be exactly 15 equal-length strings. Every symbol below is implemented by the Programmer. A space is empty air.

| Char | Mapping |
|---|---|
| ` ` | empty air |
| `#` | solid grass-topped ground |
| `B` | solid breakable brick |
| `?` | unspent bonus block |
| `u` | spent bonus block |
| `o` | coin collectible |
| `P` | player start (spawn marker, not solid) |
| `F` | goal flag/beacon trigger |
| `C` | checkpoint flag/trigger |
| `e` | Moss Muncher |
| `b` | Breezebit |
| `s` | Prickle Pod |
| `S` | spike hazard |
| `m` | moving-platform marker |
| `^` | pit marker/explicit hazard tile |

Recommended solid ground rows use `#` continuously under walkable surfaces. `^` is placed at the exposed pit lip or pit span for authoring clarity; it is not solid.

## Sprite deliverables for `js/sprites.js`

Each name is an array of frames; static entries have one frame. Pixel maps use the shared palette. Entity and decoration sprites are bottom-centered on their tile cell, so goal flag, beacon, and checkpoint art may exceed 16x16.

- Player: `player_idle` (2), `player_run` (4), `player_jump` (1), `player_fall` (1), `player_hurt` (2).
- Enemies: `moss_muncher` (2), `breezebit` (2), `prickle_pod` (1).
- Tiles/interactive: `ground` (1), `brick` (1), `bonus_block` (2), `used_block` (1), `spikes` (1), `moving_platform` (2), `goal_flag` (2), `checkpoint_inactive` (1), `checkpoint_active` (2).
- Collectible/effects: `coin_spin` (4), `dust_puff` (3), `coin_sparkle` (3), `stomp_star` (2), `plus_one` (1).
- HUD/UI: `heart_full` (1), `heart_empty` (1), `pause_icon` (1), `title_logo` (1), `button_prompt` (1).
- Background: `sun` (1), `cloud_small` (2), `cloud_large` (2), `hill_far` (1), `hill_near` (1), `bush` (2), `bunting` (2), `beacon_glow` (2).

## Screens and UI

- **Title:** logo, Pip silhouette, “Press Enter to Start,” and a one-line controls hint. Enter starts; arrow/WASD and Space/Z remain visible in the hint.
- **HUD:** top-left hearts, top-center `COINS 000`, top-right optional `TIME 00:00`. HUD has a dark translucent backing for contrast and never overlaps the play-critical bottom 2 tiles.
- **Pause:** P/Esc pauses simulation and audio envelope, with a centered “PAUSED” and “P/Esc Resume · R Restart.” No menu navigation.
- **Damage/respawn:** briefly flash Pip white, freeze for 8 frames, then resume with invulnerability blink. Pit respawn places Pip on the checkpoint/start platform facing right.
- **Death:** darken the playfield, show “PIP FELL SHORT” and “Enter/R Try Again.” Reset coins, time, checkpoint, and hearts.
- **Complete:** stop movement, play beacon animation, show “SUNMEADOW SHINES!” plus coins and time, then “Enter/R Play Again.”

## Prioritized juice and polish

1. Screen shake: 2 px for stomp/block impact, 3 px for damage, never shake during UI screens.
2. Squash Pip to 14x12 on landing for 4 frames; stretch to 12x18 for 3 frames at jump launch.
3. Spawn 2–3 pixel dust puffs on run start, hard landing, and stomp; use palette-matched particles.
4. Parallax: slow sun/cloud layer, medium far hills, faster near hills/bushes; keep gameplay silhouettes high contrast.
5. Synthesized WebAudio cues: start chirp, jump, landing, coin, bonus pop, stomp, checkpoint chime, damage thud, pit fall swoop, goal fanfare, pause click.
