/* main.js: canvas setup, integer scaling with letterbox, requestAnimationFrame loop with fixed timestep. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var MAX_STEPS_PER_FRAME = 5;

  function resize(canvas) {
    var sw = window.innerWidth, sh = window.innerHeight;
    var fit = Math.min(sw / G.VIEW_W, sh / G.VIEW_H);
    var scale = fit >= 1 ? Math.floor(fit) : fit; // integer when possible; fractional only if the window is tiny
    canvas.style.width = Math.floor(G.VIEW_W * scale) + 'px';
    canvas.style.height = Math.floor(G.VIEW_H * scale) + 'px';
  }

  function boot() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    resize(canvas);
    window.addEventListener('resize', function () { resize(canvas); });
    G.input.attach(window);

    try {
      G.game.init(ctx);
    } catch (e) {
      G.renderError(ctx, e.message);
      throw e;
    }

    var acc = 0, last = performance.now(), fpsTime = last, fpsFrames = 0;
    function frame(now) {
      var dt = now - last;
      last = now;
      if (dt > 250) dt = G.STEP_MS; // tab was hidden or a long stall: don't fast-forward
      if (!G.game.manual) {
        acc += dt;
        var steps = 0;
        while (acc >= G.STEP_MS && steps < MAX_STEPS_PER_FRAME) {
          G.game.update();
          acc -= G.STEP_MS;
          steps++;
        }
        if (steps === MAX_STEPS_PER_FRAME) acc = 0;
      } else {
        acc = 0;
      }
      G.game.render();

      fpsFrames++;
      if (now - fpsTime >= 500) {
        G.game.fps = fpsFrames * 1000 / (now - fpsTime);
        fpsFrames = 0;
        fpsTime = now;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Dev switch: index.html?level=test plays the Programmer's test level (tests/fixtures/test_level.js).
  // The normal game never loads anything from tests/.
  function bootWithOptions() {
    if (!/[?&]level=test(&|$)/.test(location.search)) return boot();
    var s = document.createElement('script');
    s.src = 'tests/fixtures/test_level.js';
    s.onload = function () { G.game.levelData = G.TEST_LEVEL_DATA || null; boot(); };
    s.onerror = function () { console.warn('Test level not found; using G.LEVEL_DATA.'); boot(); };
    document.head.appendChild(s);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootWithOptions);
  else bootWithOptions();
})(window.G);
