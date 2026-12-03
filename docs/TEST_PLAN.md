# QA Test Plan

## Scope and severity

This plan covers the Definition of Done for the one-level HTML5 Canvas build. Run browser tests against the local `file://` build at 426x240 internal resolution. A failure that blocks launch, progression, input, or completion is **Critical**; a broken core mechanic, repeated crash, or unrecoverable soft-lock is **High**; a localized mechanic/UI/regression issue is **Medium**; cosmetic, wording, or minor polish is **Low**. Record the lowest reproducible severity only when the impact is genuinely limited.

## Functional test cases

| ID | Area | Test | Expected |
|---|---|---|---|
| F-01 | Launch/title | Open `index.html` directly with Chrome; inspect canvas and console. | Title screen renders, canvas is visible, no console errors or failed local resource loads. |
| F-02 | Title/start | Press Enter; repeat after reload with Space and a movement key. | Game starts once, input is not lost, title does not remain over gameplay. |
| F-03 | Movement | Hold left/right, release, then use walk and run inputs (Arrow/A-D, Shift/X). | Direction, acceleration, deceleration, facing, and run speed match the design; release stops without drift or stuck input. |
| F-04 | Jump | Tap jump, hold jump, release early, and press jump just before landing/after leaving a ledge. | Tap is a short jump; hold reaches the higher jump; coyote time and jump buffer work once; no double jump or repeat jump. |
| F-05 | Collision: walls | Run into both sides of one-tile and multi-tile walls at walk/run speed. | Player stops flush, does not tunnel, stick, jitter, or pass through; can turn away. |
| F-06 | Collision: ceiling | Jump under flat and stepped ceilings. | Vertical speed resolves cleanly, player does not enter tiles, and can fall/continue moving. |
| F-07 | Collision: seams/corners | Walk across adjacent tiles, land on corners, and jump into wall/ceiling corners at different speeds. | No snagging, sinking, phantom bumps, or sideways teleporting at tile seams/corners. |
| F-08 | Pits/bottom | Walk and run off every pit type and the level bottom. | Falling is detected reliably, player cannot remain below the level, and the documented death/respawn flow starts. |
| F-09 | Camera | Traverse from spawn to both horizontal ends and any vertical section. | Camera follows smoothly with look-ahead, clamps to level bounds, never exposes invalid space, and keeps player readable. |
| F-10 | Enemies: stomp | Approach each stompable enemy from above at multiple speeds. | Enemy is defeated once, stomp bounce/feedback occurs, and the player does not take side damage in a valid stomp. |
| F-11 | Enemies: side hit | Contact enemies from left/right and from below. | Correct damage/knockback or death occurs; enemy remains valid; no soft-lock or accidental stomp. |
| F-12 | Collectibles/counter | Collect isolated and grouped coins; collect at screen edges and while jumping; reload/restart. | Each coin is collected once, feedback plays, counter increments exactly once, and reset behavior matches the design. |
| F-13 | Hazards | Touch spikes and every other hazard from each relevant approach. | Hazard is consistently detected, feedback/death flow occurs, and no safe-looking overlap is ignored. |
| F-14 | Death/respawn/checkpoint | Die before and after checkpoint; wait through transition; repeat quickly. | State resets deterministically at spawn/checkpoint, hazards/enemies reset as specified, controls recover, and no duplicate life loss occurs. |
| F-15 | Goal/complete | Reach the goal from the intended route, including a jump into/through its trigger. | Goal triggers once, player cannot bypass it accidentally, completion screen/stats appear, and gameplay input is disabled or documented. |
| F-16 | Restart | Press R on title, during play, while dead/respawning, paused, and after completion. | Restart is safe and deterministic; no duplicate loops, stuck audio, stale entities, or corrupted counters. |
| F-17 | Pause | Press P and Esc during movement, jump, death transition, and completion. | Pause overlay/state is clear; simulation freezes while paused; resume restores input without a physics jump or time jump. |
| F-18 | Performance | Run a full playthrough and observe frame pacing; exercise particles/enemies and camera motion. | Fixed update remains stable at 60 Hz (or documented fallback), no visible runaway allocation, and no progressive slowdown. |
| F-19 | Scripted playthrough | Use the harness to start, move/jump through the planned route, collect an intended coin, pass checkpoint, defeat/avoid required enemies, and reach goal. | A fresh session reaches completion without manual intervention or state manipulation; all major systems participate. |

## Browser/diagnostic checks

- Capture console `error` messages, uncaught page exceptions, failed requests, and missing canvas on every automated run. Any such issue is at least **High** if it affects play; otherwise **Medium**.
- Inspect `window.G.game` state during smoke and scripted runs: state transitions, player position/velocity, entity counts, camera bounds, collectibles, checkpoint, and completion must remain finite and internally consistent.
- Verify the page works from `file://`, with no fetch/XHR/module dependency and no network request required.
- Save screenshots at title, gameplay, pause, death/respawn, and completion when those states are available. Review for letterboxing, crisp integer scaling, clipping, contrast, readable HUD, and accidental debug UI.

## Exit criteria

QA approval requires F-01 through F-19 to pass, no open Critical/High defects, no console errors in the scripted run, and a reviewed screenshot set. Any unavailable feature is marked **Blocked**, not Passed.
