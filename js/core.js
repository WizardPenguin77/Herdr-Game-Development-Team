/* core.js: namespace, constants, tuning config, small utilities. Loaded first. */
window.G = window.G || {};
(function (G) {
  'use strict';

  G.VIEW_W = 426;
  G.VIEW_H = 240;
  G.TILE = 16;
  G.FPS = 60;
  G.STEP_MS = 1000 / G.FPS;

  // All gameplay tuning lives here. Units: pixels and frames (60 Hz). Values should follow docs/DESIGN.md.
  G.CONFIG = {
    player: {
      width: 12,              // hitbox (DESIGN: 12x14, sprite 16x16, feet aligned)
      height: 14,
      walkSpeed: 1.45,        // max horizontal speed, walking
      runSpeed: 2.35,         // max horizontal speed, holding run
      accel: 0.16,            // ground acceleration (walk)
      runAccel: 0.16,         // ground acceleration (run)
      turnAccel: 0.16,        // ground acceleration when reversing direction (not in DESIGN; = accel)
      friction: 0.22,         // ground deceleration with no input / when above max speed
      airAccel: 0.11,         // air control
      airDrag: 0.985,         // airborne vx multiplier per frame with no input
      gravity: 0.34,
      maxFallSpeed: 5.4,
      jumpVelocity: -5.8,     // initial jump speed (~49 px, about 3 tiles)
      runJumpBonus: 0,        // optional extra jump speed at full run speed (not in DESIGN; off)
      jumpCutVelocity: -2.1,  // when jump is released while rising faster than this, clamp to it
      coyoteFrames: 6,        // jump still allowed this many frames after leaving a ledge
      jumpBufferFrames: 8,    // a jump pressed this many frames before landing still fires
      stompBounce: -4.4       // Milestone 2
    },
    camera: {
      followLerp: 0.12,       // fraction of the distance to the target covered per frame
      lookAhead: 28,          // pixels ahead in the facing direction
      lookLerp: 0.04,
      deadzoneY: 32           // vertical follow only when the level is taller than the view
    },
    game: {
      respawnDelay: 45,       // frames in the 'respawn' state after a pit fall before Pip reappears
      fallDeathMargin: 32,    // pixels below the level bottom that count as falling into a pit
      activationMargin: 48,   // enemies start updating once within this many px of the visible screen
      celebrateFrames: 90     // goal celebration before the "complete" overlay (Enter accepted after it)
    },
    health: {
      maxHearts: 3,
      invulnFrames: 90,       // PM decision (overrides DESIGN's 18)
      hitFreezeFrames: 8,     // whole-game hit stop
      knockbackX: 2.0,
      knockbackY: -2.2,
      knockbackLockFrames: 12 // no player control for this long after a hit (not in DESIGN; keeps knockback readable)
    },
    enemies: {
      muncherSpeed: 0.55,
      muncherSquashFrames: 30,
      breezebitSpeed: 0.75,
      breezebitRange: 48,     // ±3 tiles from spawn
      breezebitBob: 5,        // sine amplitude: 10 px total bob
      breezebitBobPeriod: 90, // frames per bob cycle
      stompTolerance: 6       // player bottom may be this far below the enemy top on the previous frame and still stomp
    },
    platform: {
      width: 48, height: 8, speed: 0.7, pauseFrames: 20
    },
    hazards: {
      spikeTop: 0, spikeHeight: 8 // spike hitbox inside its tile: the top 8 px
    }
  };

  G.util = {
    clamp: function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    // Move v toward target by at most step.
    approach: function (v, target, step) {
      return v < target ? Math.min(v + step, target) : Math.max(v - step, target);
    },
    sign: function (v) { return v > 0 ? 1 : (v < 0 ? -1 : 0); },
    overlaps: function (a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },
    _warned: {},
    warnOnce: function (key, msg) {
      if (this._warned[key]) return;
      this._warned[key] = true;
      console.warn(msg);
    }
  };
})(window.G);
