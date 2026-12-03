/* physics.js: axis-separated AABB vs. tile-grid collision. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var EPS = 0.001;
  var MAX_SUBSTEP = 8; // half a tile: a box can never skip over a tile

  function stepX(b, world, dx) {
    var T = G.TILE;
    b.x += dx;
    var top = Math.floor(b.y / T), bot = Math.floor((b.y + b.h - EPS) / T), ty, tx;
    if (dx > 0) {
      tx = Math.floor((b.x + b.w - EPS) / T);
      for (ty = top; ty <= bot; ty++) if (world.isSolid(tx, ty)) { b.x = tx * T - b.w; return 1; }
    } else if (dx < 0) {
      tx = Math.floor(b.x / T);
      for (ty = top; ty <= bot; ty++) if (world.isSolid(tx, ty)) { b.x = (tx + 1) * T; return -1; }
    }
    return 0;
  }

  function stepY(b, world, dy, hitTiles) {
    var T = G.TILE;
    b.y += dy;
    var left = Math.floor(b.x / T), right = Math.floor((b.x + b.w - EPS) / T), tx, ty, hit = 0;
    if (dy > 0) {
      ty = Math.floor((b.y + b.h - EPS) / T);
      for (tx = left; tx <= right; tx++) if (world.isSolid(tx, ty)) { b.y = ty * T - b.h; return 1; }
    } else if (dy < 0) {
      ty = Math.floor(b.y / T);
      for (tx = left; tx <= right; tx++) {
        if (world.isSolid(tx, ty)) { hit = -1; if (hitTiles) hitTiles.push({ tx: tx, ty: ty }); }
      }
      if (hit) b.y = (ty + 1) * T;
    }
    return hit;
  }

  function moveAxis(b, world, d, fn, hitTiles) {
    if (d === 0) return 0;
    var n = Math.ceil(Math.abs(d) / MAX_SUBSTEP), s = d / n;
    for (var i = 0; i < n; i++) {
      var h = fn(b, world, s, hitTiles);
      if (h) return h;
    }
    return 0;
  }

  G.physics = {
    // Moves body {x,y,w,h,vx,vy} by its velocity, resolving X then Y.
    // Returns { hitX, hitY, ceilingTiles }; hitY: 1 = landed on floor, -1 = bumped ceiling.
    move: function (b, world) {
      var res = { hitX: 0, hitY: 0, ceilingTiles: [] };
      res.hitX = moveAxis(b, world, b.vx, stepX);
      res.hitY = moveAxis(b, world, b.vy, stepY, res.ceilingTiles);
      return res;
    },

    // True if the box overlaps any solid tile (used by tests / spawn checks).
    overlapsSolid: function (b, world) {
      var T = G.TILE;
      for (var ty = Math.floor(b.y / T); ty <= Math.floor((b.y + b.h - EPS) / T); ty++)
        for (var tx = Math.floor(b.x / T); tx <= Math.floor((b.x + b.w - EPS) / T); tx++)
          if (world.isSolid(tx, ty)) return true;
      return false;
    }
  };
})(window.G);
