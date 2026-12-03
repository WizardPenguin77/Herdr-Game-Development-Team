/* input.js: keyboard -> actions, with held/pressed/released edges computed once per fixed update. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'jump', KeyZ: 'jump', KeyW: 'jump', ArrowUp: 'jump',
    ShiftLeft: 'run', ShiftRight: 'run', KeyX: 'run',
    Enter: 'start', NumpadEnter: 'start',
    KeyR: 'restart',
    KeyP: 'pause', Escape: 'pause',
    Backquote: 'debug'
  };
  var ACTIONS = ['left', 'right', 'down', 'jump', 'run', 'start', 'restart', 'pause', 'debug'];

  var downCodes = {};   // physical keys currently down
  var latched = {};     // action went down since the last update (catches taps shorter than one step)
  var overrides = {};   // test-driven held state
  var taps = {};        // test taps: held for exactly one update
  var held = {}, prev = {}, pressed = {}, released = {};

  function keyHeld(action) {
    for (var code in downCodes) {
      if (downCodes[code] && KEYMAP[code] === action) return true;
    }
    return false;
  }

  function onKeyDown(e) {
    var action = KEYMAP[e.code];
    if (G.audio) G.audio.init();
    if (!action) return;
    e.preventDefault();
    if (!downCodes[e.code]) latched[action] = true; // ignore OS key repeat
    downCodes[e.code] = true;
  }

  function onKeyUp(e) {
    var action = KEYMAP[e.code];
    if (!action) return;
    e.preventDefault();
    downCodes[e.code] = false;
  }

  G.input = {
    ACTIONS: ACTIONS,

    attach: function (target) {
      target.addEventListener('keydown', onKeyDown);
      target.addEventListener('keyup', onKeyUp);
      // Avoid stuck keys when the window loses focus.
      window.addEventListener('blur', function () { downCodes = {}; });
    },

    // Call exactly once at the start of every fixed update.
    update: function () {
      for (var i = 0; i < ACTIONS.length; i++) {
        var a = ACTIONS[i];
        var h = keyHeld(a) || !!overrides[a] || !!taps[a];
        pressed[a] = (h && !prev[a]) || !!latched[a];
        released[a] = !h && !!prev[a];
        held[a] = h || !!latched[a]; // a tap that went up between updates still counts as held for one step
        prev[a] = held[a];
        latched[a] = false;
        taps[a] = false;
      }
    },

    held: function (a) { return !!held[a]; },
    pressed: function (a) { return !!pressed[a]; },
    released: function (a) { return !!released[a]; },

    // Test hooks
    set: function (action, value) { overrides[action] = !!value; },
    tap: function (action) { taps[action] = true; },
    releaseAll: function () { overrides = {}; taps = {}; downCodes = {}; latched = {}; }
  };
})(window.G);
