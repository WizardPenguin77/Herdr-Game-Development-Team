# Programmer: Task 03, finish the game (M5 + lean M6)

**Scope reminder from the user:** the game will be shown for only a couple of minutes. We need it *finished and good-looking*, not more content. Do the items below and nothing extra.

The Designer's final `js/sprites.js` (37 sprites) and `js/level.js` (224x15, validated) are now in place. Make sure the real level and art run correctly. Use real sprite names, `tile_ground_top` vs. `tile_ground` (or whatever names sprites.js actually defines, so check), and the moving platform from the `m` pair at x=104.

## M5: complete loop
- **Title screen:** sky + parallax background, the `title_logo` sprite (or styled text "STARLING SPRINT"), Pip idle animation, a blinking "Press Enter to Start", and a one-line controls hint.
- **Goal `F`:** touching it → `complete` state. Pip stops, there's a short celebration (beacon glow / flag animation + a fanfare), then the overlay "SUNMEADOW SHINES!" with coins (x/total) and time, plus "Enter/R Play Again".
- **Death card** at 0 hearts ("PIP FELL SHORT", "Enter/R Try Again"), and the **pause overlay**, per DESIGN.md.
- HUD per DESIGN.md (if it isn't done yet).

## M6: polish (cheap, high-impact only)
- Parallax background: sun, clouds, far/near hills, bushes, using the Designer's background sprites.
- Player animations: idle/run/jump/fall/hurt; landing squash / jump stretch; dust puffs; hurt blink.
- Coin sparkle + "+1"; stomp star; a small screen shake on stomp/damage.
- Synthesized SFX for: jump, coin, bonus pop, stomp, hurt, pit, checkpoint, goal fanfare. Optional: a tiny looping chiptune melody at low volume (skip it if it takes more than a few minutes).

## Done means
- Your checks pass on the **real level**, including a scripted run that reaches the goal (e.g. a test that teleports Pip near the flag and walks into it → `complete`).
- No console errors. Steady frame rate.
- Report to the PM (t4) per TEAM.md.
