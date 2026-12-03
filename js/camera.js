/* camera.js: smooth horizontal follow with look-ahead, clamped to level bounds; vertical follow only for tall levels. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var U = G.util;

  G.Camera = function (world) {
    this.world = world;
    this.x = 0;
    this.y = 0;
    this.look = 0;
  };

  G.Camera.prototype.clamp = function () {
    var w = this.world;
    this.x = U.clamp(this.x, 0, Math.max(0, w.pixelWidth - G.VIEW_W));
    this.y = U.clamp(this.y, Math.min(0, w.pixelHeight - G.VIEW_H), Math.max(0, w.pixelHeight - G.VIEW_H));
    if (w.pixelHeight <= G.VIEW_H) this.y = w.pixelHeight - G.VIEW_H; // short level: align to the bottom
  };

  G.Camera.prototype.targetX = function (p) { return p.centerX() + this.look - G.VIEW_W / 2; };

  G.Camera.prototype.update = function (p) {
    var c = G.CONFIG.camera;
    // Look ahead in the facing direction; only shift when actually moving so standing still doesn't drift.
    if (Math.abs(p.vx) > 0.5) this.look = U.lerp(this.look, p.facing * c.lookAhead, c.lookLerp);
    this.x += (this.targetX(p) - this.x) * c.followLerp;
    if (this.world.pixelHeight > G.VIEW_H) {
      var dy = p.centerY() - (this.y + G.VIEW_H / 2);
      if (Math.abs(dy) > c.deadzoneY) this.y += (dy - U.sign(dy) * c.deadzoneY) * c.followLerp;
    }
    this.clamp();
  };

  // Jump straight to the player (level start / respawn).
  G.Camera.prototype.snap = function (p) {
    this.look = p.facing * G.CONFIG.camera.lookAhead;
    this.x = this.targetX(p);
    this.y = p.centerY() - G.VIEW_H / 2;
    this.clamp();
  };
})(window.G);
