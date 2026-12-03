/* background.js: parallax layers (sun, clouds, far hills, near hills, bushes).
   Uses the Designer's sprites when present; otherwise draws crisp code-made layers (built once). */
window.G = window.G || {};
(function (G) {
  'use strict';

  var PERIOD = 512;     // procedural layers repeat every 512 px
  var HORIZON = 208;    // bottom of the hill layers (hidden behind the ground)
  var cache = null;

  function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // Periodic hill silhouette, drawn as 1-px columns so edges stay crisp.
  function hillLayer(h, base, amp1, amp2, phase, body, rim) {
    var c = makeCanvas(PERIOD, h), ctx = c.getContext('2d');
    for (var x = 0; x < PERIOD; x++) {
      var a = (x / PERIOD) * Math.PI * 2;
      var top = Math.round(base - amp1 * Math.sin(a * 2 + phase) - amp2 * Math.sin(a * 5 + phase * 2));
      ctx.fillStyle = rim; ctx.fillRect(x, top, 1, 2);
      ctx.fillStyle = body; ctx.fillRect(x, top + 2, 1, h - top - 2);
    }
    return c;
  }

  // Filled pixel circle (no anti-aliasing).
  function disc(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    for (var dy = -r; dy <= r; dy++) {
      var hw = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
    }
  }

  function sunCanvas() {
    var c = makeCanvas(48, 48), ctx = c.getContext('2d');
    disc(ctx, 24, 24, 22, 'rgba(255,231,163,0.35)');
    disc(ctx, 24, 24, 17, '#ffe7a3');
    disc(ctx, 24, 24, 14, '#ffc857');
    return c;
  }

  function cloudCanvas(big) {
    var w = big ? 64 : 40, h = big ? 24 : 16, c = makeCanvas(w, h), ctx = c.getContext('2d');
    var puffs = big ? [[12, 15, 9], [28, 11, 11], [44, 13, 10], [54, 17, 7]] : [[10, 10, 6], [20, 7, 7], [30, 10, 6]];
    var i;
    for (i = 0; i < puffs.length; i++) disc(ctx, puffs[i][0], puffs[i][1] + 1, puffs[i][2], '#b9e8d2');
    for (i = 0; i < puffs.length; i++) disc(ctx, puffs[i][0], puffs[i][1], puffs[i][2], '#f7f4d5');
    ctx.clearRect(0, h - 3, w, 3);
    ctx.fillStyle = '#b9e8d2'; ctx.fillRect(4, h - 4, w - 8, 1);
    return c;
  }

  function build() {
    cache = {
      sun: sunCanvas(),
      cloudSmall: cloudCanvas(false),
      cloudLarge: cloudCanvas(true),
      far: hillLayer(96, 48, 18, 8, 0.7, '#9be7e5', '#f7f4d5'),
      near: hillLayer(64, 30, 12, 6, 2.1, '#57c7a3', '#b9e8d2')
    };
  }

  var CLOUDS = [ // positions within a 640 px repeat
    { x: 20, y: 30, big: false }, { x: 160, y: 56, big: true }, { x: 330, y: 22, big: false }, { x: 470, y: 46, big: true }
  ];

  // Draws an image repeated horizontally with parallax factor f.
  function tileX(ctx, img, period, camX, f, y) {
    var off = -((camX * f) % period);
    if (off > 0) off -= period;
    for (var x = Math.floor(off); x < G.VIEW_W; x += period) ctx.drawImage(img, x, y);
  }

  function spriteImage(name, frame) {
    var s = G.gfx.sprites[name];
    return s ? s[(frame || 0) % s.length].canvas : null;
  }

  G.background = {
    // camX: camera x; t: frame counter (cloud drift).
    draw: function (ctx, camX, t) {
      if (!cache) build();
      var img;

      // Sun: almost fixed.
      img = spriteImage('sun') || cache.sun;
      ctx.drawImage(img, Math.round(G.VIEW_W - 90 - camX * 0.02), 18);

      // Clouds: slow parallax + drift.
      var period = 640, base = camX * 0.12 + t * 0.08;
      for (var i = 0; i < CLOUDS.length; i++) {
        var c = CLOUDS[i];
        img = spriteImage(c.big ? 'cloud_large' : 'cloud_small', Math.floor(t / 40)) || (c.big ? cache.cloudLarge : cache.cloudSmall);
        var x = ((c.x - base) % period + period) % period - 80;
        ctx.drawImage(img, Math.round(x), c.y);
        if (x + period < G.VIEW_W) ctx.drawImage(img, Math.round(x + period), c.y);
      }

      // Far and near hills.
      img = spriteImage('hill_far');
      if (img) tileX(ctx, img, img.width, camX, 0.25, HORIZON - img.height - 16);
      else tileX(ctx, cache.far, PERIOD, camX, 0.25, HORIZON - cache.far.height);
      img = spriteImage('hill_near');
      if (img) tileX(ctx, img, img.width, camX, 0.5, HORIZON - img.height);
      else tileX(ctx, cache.near, PERIOD, camX, 0.5, HORIZON - cache.near.height);

      // Bushes (sprite only): along the horizon, faster layer.
      img = spriteImage('bush', Math.floor(t / 30));
      if (img) {
        var bp = 180, boff = -((camX * 0.75) % bp);
        for (var bx = boff - bp; bx < G.VIEW_W; bx += bp) ctx.drawImage(img, Math.round(bx + 40), HORIZON - img.height);
      }
    }
  };
})(window.G);
