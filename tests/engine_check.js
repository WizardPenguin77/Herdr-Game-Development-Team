/* eslint-env node */
// Programmer's Milestone 1 engine checks (dev tool only; uses QA's puppeteer-core install).
// Run from tests/:  node engine_check.js
const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const url = process.env.GAME_URL || 'file:///D:/Projects/herdrpractice/index.html';
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const shots = path.join(__dirname, 'screenshots');

let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''}`);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(shots, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: chromePath, headless: true, args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 300));

  const ev = (fn, arg) => page.evaluate(fn, arg);

  check('G.game exists, title state', await ev(() => window.G && G.game && G.game.state === 'title'));
  check('canvas integer-scaled (3x at 1280x720)', await ev(() => {
    const c = document.getElementById('game'); return c.style.width === '1278px' && c.style.height === '720px';
  }), await ev(() => document.getElementById('game').style.cssText));

  // Deterministic mode from here on.
  await ev(() => { G.game.setManual(true); G.input.releaseAll(); G.input.tap('start'); G.game.step(1); });
  check('Enter starts game', await ev(() => G.game.state === 'playing'));
  // Engine checks run on the fixed test yard, independent of the Designer's level.
  await page.addScriptTag({ path: path.join(__dirname, 'fixtures', 'engine_level.js') });
  await ev(() => { G.game.useLevel(G.TEST_ENGINE_LEVEL); G.game.step(1); });

  const reset = (tx) => ev((tx) => { G.input.releaseAll(); G.game.player.spawnAt(tx, 12); G.game.camera.snap(G.game.player); G.game.step(5); }, tx);
  const floorY = 13 * 16 - 14;

  await reset(3);
  let s = await ev(() => G.game.step(30));
  check('rests on ground', s.player.onGround && s.player.y === floorY, s.player);

  // Walk / run speeds
  await ev(() => { G.input.set('right', true); });
  s = await ev(() => G.game.step(30));
  check('walk reaches walkSpeed', Math.abs(s.player.vx - 1.45) < 1e-9, s.player.vx);
  await reset(3);
  await ev(() => { G.input.set('right', true); G.input.set('run', true); });
  s = await ev(() => G.game.step(30));
  check('run reaches runSpeed', Math.abs(s.player.vx - 2.35) < 1e-9, s.player.vx);
  await ev(() => { G.input.releaseAll(); });
  s = await ev(() => G.game.step(20));
  check('decelerates to stop', s.player.vx === 0, s.player.vx);

  // Variable jump height
  const apex = (holdFrames) => ev((hold) => {
    const p = G.game.player; const y0 = p.y; let minY = y0;
    G.input.set('jump', true);
    for (let i = 0; i < 80; i++) { if (i === hold) G.input.set('jump', false); G.game.step(1); minY = Math.min(minY, p.y); }
    G.input.releaseAll();
    return { height: y0 - minY, landed: p.onGround };
  }, holdFrames);
  await reset(3); const full = await apex(80);
  await reset(3); const short = await apex(2);
  check('full jump ~3 tiles and lands', full.height > 44 && full.height < 56 && full.landed, full);
  check('tap jump much lower (variable height)', short.height < full.height / 2 && short.height > 4, short);

  // Seams: run across the floor; y must never change and speed never drop
  await reset(0);
  s = await ev(() => {
    G.input.set('right', true); G.input.set('run', true);
    const p = G.game.player; let bad = 0; G.game.step(20);
    for (let i = 0; i < 70; i++) { G.game.step(1); if (!p.onGround || p.y !== 13 * 16 - 14 || p.vx < 2.3) bad++; }
    G.input.releaseAll(); return { bad, x: p.x };
  });
  check('no snagging on tile seams', s.bad === 0, s);

  // Wall: col 24 is a 2-tall wall on the floor
  await reset(21);
  s = await ev(() => { G.input.set('right', true); G.game.step(60); const p = G.game.player; return { x: p.x, vx: p.vx, g: p.onGround }; });
  check('stops flush at wall', s.x === 24 * 16 - 12 && s.vx === 0 && s.g, s);
  // Jump while pushing into the wall: must not stick; rises and lands again
  s = await ev(() => {
    const p = G.game.player; G.input.tap('jump'); let minY = p.y, stuck = 0, prevY = p.y;
    for (let i = 0; i < 60; i++) { G.game.step(1); minY = Math.min(minY, p.y); if (!p.onGround && p.y === prevY && i > 2) stuck++; prevY = p.y; }
    G.input.releaseAll(); return { minY, onGround: p.onGround, stuck, x: p.x };
  });
  check('no wall sticking', s.stuck <= 1 && s.onGround, s);
  // Hold jump + right: should clear the 2-tall wall
  await reset(21);
  s = await ev(() => { G.input.set('right', true); G.game.step(40); G.input.set('jump', true); G.game.step(90); G.input.releaseAll(); return G.game.player.x; });
  check('can jump over 2-tile wall', s > 25 * 16, s);

  // Ceiling: bricks row 9 (bottom edge y=160) over cols 10-14
  await reset(12);
  s = await ev(() => {
    const p = G.game.player; G.input.set('jump', true); let minY = p.y, bumpVy = null;
    for (let i = 0; i < 40; i++) { G.game.step(1); if (p.y < minY) minY = p.y; if (p.y === 160 && bumpVy === null) bumpVy = p.vy; }
    G.input.releaseAll(); return { minY, bumpVy };
  });
  check('head bump stops at ceiling (y=160)', s.minY === 160 && s.bumpVy === 0, s);

  // Coyote time: walk off the pit edge (col 17 is the last floor tile)
  const coyote = (late) => ev((late) => {
    const p = G.game.player; G.input.releaseAll(); p.spawnAt(16, 12); G.game.step(3);
    G.input.set('right', true);
    let n = 0; while (p.onGround && n++ < 120) G.game.step(1);
    G.game.step(late); G.input.tap('jump'); G.game.step(1);
    const vy = p.vy; G.input.releaseAll(); return vy;
  }, late);
  await reset(3);
  let vyEarly = await coyote(3);
  check('coyote jump allowed 4 frames after leaving ledge', vyEarly < -4, vyEarly);
  let vyLate = await coyote(10);
  check('no jump 11 frames after leaving ledge', vyLate > 0, vyLate);
  await ev(() => { G.game.restart(); G.game.step(1); });

  // Jump buffer: press jump a few frames before landing
  s = await ev(() => {
    const p = G.game.player; G.input.releaseAll(); p.spawnAt(3, 12); G.game.step(3);
    p.y -= 60; p.vy = 0; p.onGround = false;
    let i = 0; while ((13 * 16 - 14) - p.y > p.vy * 5 + 1 && i++ < 200) G.game.step(1);
    G.input.set('jump', true); let jumped = false;
    for (let k = 0; k < 10; k++) { G.game.step(1); if (p.vy < -4) { jumped = true; break; } }
    G.input.releaseAll(); return { jumped };
  });
  check('buffered jump fires on landing', s.jumped, s);

  // Tunneling: absurd downward speed still lands on floor
  s = await ev(() => {
    const W = G.game.world; const b = { x: 3 * 16, y: 0, w: 12, h: 14, vx: 0, vy: 400 };
    const r = G.physics.move(b, W); return { y: b.y, hitY: r.hitY };
  });
  check('no tunneling at 400 px/frame', s.y === floorY && s.hitY === 1, s);

  // Camera bounds
  s = await ev(() => { G.input.releaseAll(); G.game.player.spawnAt(3, 12); G.game.camera.snap(G.game.player); G.game.step(30); return G.game.camera.x; });
  check('camera clamped at left edge', s === 0, s);
  s = await ev(() => { const p = G.game.player; p.spawnAt(62, 12); G.game.step(240); return { cx: G.game.camera.x, max: G.game.world.pixelWidth - 426 }; });
  check('camera clamped at right edge', Math.abs(s.cx - s.max) < 0.5 && s.cx <= s.max, s);
  s = await ev(() => { const p = G.game.player; p.spawnAt(30, 12); G.game.camera.snap(p); G.input.set('right', true); G.game.step(60); G.input.releaseAll(); return { cx: G.game.camera.x, px: p.x + 6 }; });
  check('camera has look-ahead to the right', s.px - s.cx < 213, s);

  // Pit death -> respawn
  s = await ev(() => {
    const p = G.game.player; p.spawnAt(17, 12); G.input.set('right', true); let sawDead = false;
    for (let i = 0; i < 300; i++) { G.game.step(1); if (G.game.state === 'respawn') { sawDead = true; G.input.releaseAll(); } if (sawDead && G.game.state === 'playing') break; }
    return { sawDead, state: G.game.state, x: p.x, deaths: G.game.deaths };
  });
  check('pit -> respawn state -> back at start', s.sawDead && s.state === 'playing' && s.x === 3 * 16 + 2, s);

  // Pause / restart
  s = await ev(() => { G.input.tap('pause'); G.game.step(1); const a = G.game.state; const f = G.game.player.x; G.input.set('right', true); G.game.step(30); const b = G.game.player.x; G.input.releaseAll(); G.input.tap('pause'); G.game.step(1); return { a, frozen: f === b, c: G.game.state }; });
  check('pause freezes and resumes', s.a === 'paused' && s.frozen && s.c === 'playing', s);
  s = await ev(() => { G.game.player.spawnAt(40, 5); G.input.tap('restart'); G.game.step(1); return { st: G.game.state, x: G.game.player.x }; });
  check('R restarts level', s.st === 'playing' && s.x === 50, s);

  // Loader robustness
  s = await ev(() => {
    try {
      const w = new G.World({ name: 'x', rows: ['ab', 'Zq#', '#'], legend: { '#': 'ground', 'q': 'mystery_thing', 'a': 42 } });
      return { ok: true, cols: w.cols, solid: w.isSolid(2, 1), deco: w.tileAt(1, 1), start: w.playerStart };
    } catch (e) { return { ok: false, err: String(e) }; }
  });
  check('loader tolerates unknown chars/values and ragged rows', s.ok && s.cols === 3 && s.solid && s.deco === 'mystery_thing', s);

  // Sprites
  s = await ev(() => {
    G.gfx.build({ palette: { '.': null, a: '#ff0000' }, sprites: { t1: [['a.', '.a'], ['aa', 'aa']] } });
    const r = { n: G.gfx.frameCount('t1'), w: G.gfx.size('t1').w, flip: !!G.gfx.sprites.t1[0].flipped, white: !!G.gfx.sprites.t1[0].white };
    G.gfx.build(G.SPRITE_DATA); return r;
  });
  check('sprite builder: frames, flipped + white variants', s.n === 2 && s.w === 2 && s.flip && s.white, s);

  // Real keyboard in real-time mode
  await ev(() => { G.game.setManual(false); G.input.releaseAll(); G.game.restart(); });
  const x0 = await ev(() => G.game.player.x);
  await page.keyboard.down('ArrowRight'); await new Promise(r => setTimeout(r, 600)); await page.keyboard.up('ArrowRight');
  await page.keyboard.press('Space'); await new Promise(r => setTimeout(r, 100));
  s = await ev((x0) => ({ moved: G.game.player.x - x0, vy: G.game.player.vy, onGround: G.game.player.onGround }), x0);
  check('real keyboard: ArrowRight moves, Space jumps', s.moved > 20 && !s.onGround, s);
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(shots, 'engine_check.png') });

  check('no console errors', errors.length === 0, errors);
  await browser.close();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exitCode = failures ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });

