/* eslint-env node */
// Programmer's Milestone 3+4 gameplay checks (dev tool only; uses QA's puppeteer-core install).
// Deterministic: runs the game in manual-step mode on tests/fixtures/test_level.js.
// Run from tests/:  node gameplay_check.js
const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const url = process.env.GAME_URL || 'file:///D:/Projects/herdrpractice/index.html';
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const shots = path.join(__dirname, 'screenshots');

let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''}`);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(shots, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: chromePath, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url, { waitUntil: 'load' });
  await page.addScriptTag({ path: path.join(__dirname, 'fixtures', 'test_level.js') });

  const ev = (fn, arg) => page.evaluate(fn, arg);

  // In-page helpers
  await ev(() => {
    G.game.setManual(true);
    G.input.releaseAll();
    G.input.tap('start'); G.game.step(1);
    window.T = {
      fresh() { G.input.releaseAll(); G.game.useLevel(G.TEST_LEVEL_DATA); G.game.step(1); },
      // Stand Pip on the floor at column tx (row 12), camera snapped, enemies near the screen activate.
      place(tx) { const p = G.game.player; G.input.releaseAll(); p.spawnAt(tx, 12); G.game.camera.snap(p); G.game.step(1); },
      ent(type) { return G.game.entities.find(e => e.type === type); },
      // Step until fn() is true (max n frames); returns frames used or -1.
      until(fn, n) { for (let i = 0; i < n; i++) { G.game.step(1); if (fn()) return i + 1; } return -1; },
      walkRight(n) { G.input.set('right', true); const r = G.game.step(n); G.input.releaseAll(); return r; }
    };
    T.fresh();
  });

  // ---- Spawning ----
  let s = await ev(() => {
    const c = {}; G.game.entities.forEach(e => { c[e.type] = (c[e.type] || 0) + 1; });
    const m = G.game.platforms[0];
    return { c, platforms: G.game.platforms.length, top: m && m.topY, bottom: m && m.bottomY, hearts: G.game.hearts };
  });
  check('fixture spawns all entity types', s.c.coin === 2 && s.c.moss_muncher === 1 && s.c.breezebit === 1 && s.c.prickle_pod === 1 &&
    s.c.checkpoint === 1 && s.c.goal === 1 && s.platforms === 1 && s.top === 128 && s.bottom === 192 && s.hearts === 3, s);

  // ---- Coins ----
  s = await ev(() => { T.place(3); T.walkRight(40); return { coins: G.game.coins, left: G.game.entities.filter(e => e.type === 'coin').length }; });
  check('coins collected and counted', s.coins === 2 && s.left === 0, s);

  // ---- Bonus block / brick ----
  s = await ev(() => {
    T.fresh(); T.place(9);
    G.input.set('jump', true); G.game.step(40); G.input.releaseAll(); G.game.step(30);
    const first = { tile: G.game.world.tileAt(9, 9), coins: G.game.coins, bounced: G.game.world.bumpOffset(9, 9) };
    G.input.set('jump', true); G.game.step(40); G.input.releaseAll(); G.game.step(30);
    const again = G.game.coins;
    T.place(11); G.input.set('jump', true); G.game.step(40); G.input.releaseAll(); G.game.step(30);
    return { first, again, brick: G.game.world.tileAt(11, 9), coinsAfterBrick: G.game.coins };
  });
  check('bonus block gives 1 coin and becomes used_block', s.first.tile === 'used_block' && s.first.coins === 1, s.first);
  check('used block gives nothing more', s.again === 1, s.again);
  check('brick head bump: no change', s.brick === 'brick' && s.coinsAfterBrick === 1, s);
  s = await ev(() => {
    T.fresh(); T.place(9); G.input.set('jump', true);
    const n = T.until(() => G.game.world.tileAt(9, 9) === 'used_block', 30);
    const off = G.game.world.bumpOffset(9, 9); G.input.releaseAll(); return { n, off };
  });
  check('bonus block bounces when hit', s.n > 0 && s.off < 0, s);

  // ---- Moss Muncher: stomp vs side hit ----
  s = await ev(() => {
    T.fresh(); T.place(15);
    const m = T.ent('moss_muncher'), p = G.game.player;
    p.x = m.x + 1; p.y = m.y - 30; p.vy = 0; p.onGround = false;
    const n = T.until(() => m.squashed || G.game.hearts < 3, 40);
    const r = { n, squashed: m.squashed, hearts: G.game.hearts, vy: p.vy };
    G.game.step(31);
    r.removed = !G.game.entities.includes(m);
    return r;
  });
  check('stomp defeats Moss Muncher, bounces Pip, no damage', s.squashed && s.hearts === 3 && s.vy < -3.5 && s.vy > -4.5, s);
  check('squashed Muncher is removed after its animation', s.removed, s.removed);

  s = await ev(() => {
    T.fresh(); T.place(15);
    const p = G.game.player;
    const n = T.until(() => G.game.hearts < 3, 120);
    const hit = { n, hearts: G.game.hearts, vx: p.vx, vy: p.vy, freeze: G.game.freeze, invuln: p.invuln };
    const x0 = p.x, y0 = p.y; G.game.step(8);
    hit.frozen = p.x === x0 && p.y === y0;
    G.game.step(1); hit.movedAfterFreeze = p.x !== x0;
    G.game.step(70); hit.heartsDuringInvuln = G.game.hearts;
    return hit;
  });
  check('side contact with Muncher damages Pip', s.n > 0 && s.hearts === 2, s);
  check('knockback away from source (-2.0, -2.2)', s.vx === -2 && s.vy === -2.2, { vx: s.vx, vy: s.vy });
  check('hit freeze 8 frames, then resumes', s.freeze === 8 && s.frozen && s.movedAfterFreeze, s);
  check('invulnerable (90 f): no further damage', s.invuln === 90 && s.heartsDuringInvuln === 2, s);

  s = await ev(() => { T.fresh(); T.place(15); T.until(() => G.game.hearts < 3, 120); G.game.step(8 + 90); return G.game.player.invuln; });
  check('invulnerability wears off', s === 0, s);

  // ---- Spikes, Prickle Pod, Breezebit ----
  s = await ev(() => { T.fresh(); T.place(24); G.input.set('right', true); const n = T.until(() => G.game.hearts < 3, 60); G.input.releaseAll(); return { n, hearts: G.game.hearts, vx: G.game.player.vx }; });
  check('spikes damage Pip (knocked back left)', s.n > 0 && s.hearts === 2 && s.vx < 0, s);
  s = await ev(() => {
    T.fresh(); T.place(22); const p = G.game.player, g = G.game;
    p.x = 26 * 16 + 2; p.y = 12 * 16 + 8.5;  // overlaps only the lower half of the spike tile
    g.checkHazardTiles(p); const lower = g.hearts;
    p.y = 12 * 16 + 7.5 - p.h + 1;           // bottom 1 px into the top 8 px
    g.checkHazardTiles(p); return { lower, upper: g.hearts };
  });
  check('spike hitbox is the top 8 px of its tile', s.lower === 3 && s.upper === 2, s);
  s = await ev(() => { T.fresh(); T.place(28); G.input.set('right', true); const n = T.until(() => G.game.hearts < 3, 60); G.input.releaseAll(); return { n, hearts: G.game.hearts }; });
  check('Prickle Pod damages on side contact', s.n > 0 && s.hearts === 2, s);
  s = await ev(() => {
    T.fresh(); T.place(28); const pod = T.ent('prickle_pod'), p = G.game.player;
    p.x = pod.x; p.y = pod.y - 30; p.vy = 0; p.onGround = false;
    const n = T.until(() => G.game.hearts < 3, 40);
    return { n, hearts: G.game.hearts, podAlive: G.game.entities.includes(pod) };
  });
  check('Prickle Pod cannot be stomped', s.n > 0 && s.hearts === 2 && s.podAlive, s);
  s = await ev(() => {
    T.fresh(); T.place(33); const b = T.ent('breezebit'), p = G.game.player;
    G.game.step(1);
    p.x = b.x; p.y = b.y - 30; p.vy = 0; p.onGround = false;
    const n = T.until(() => { if (G.game.hearts === 3) p.x = b.x; return G.game.hearts < 3; }, 40);
    return { n, hearts: G.game.hearts, alive: G.game.entities.includes(b) };
  });
  check('Breezebit cannot be stomped (damages Pip)', s.n > 0 && s.hearts === 2 && s.alive, s);
  s = await ev(() => {
    T.fresh(); T.place(33); const b = T.ent('breezebit'); let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    const p = G.game.player; p.spawnAt(2, 12); // keep Pip away
    for (let i = 0; i < 400; i++) { G.game.step(1); minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x); minY = Math.min(minY, b.y); maxY = Math.max(maxY, b.y); }
    return { range: maxX - minX, bob: maxY - minY, baseX: b.baseX, minX, maxX };
  });
  check('Breezebit patrols ±3 tiles with a 10 px bob', Math.abs(s.range - 96) < 0.01 && s.bob > 9.5 && s.bob <= 10.01, s);

  // ---- Muncher turns at walls (pen cols 14-19) ----
  s = await ev(() => {
    T.fresh(); T.place(15); const m = T.ent('moss_muncher'); G.game.player.spawnAt(2, 12);
    let minX = 1e9, maxX = -1e9; for (let i = 0; i < 600; i++) { G.game.step(1); minX = Math.min(minX, m.x); maxX = Math.max(maxX, m.x); }
    return { minX, maxX, alive: G.game.entities.includes(m) };
  });
  check('Moss Muncher patrols and turns at walls', s.alive && s.minX === 14 * 16 && s.maxX === 20 * 16 - 14, s);
  s = await ev(() => {
    // Ledge turning: drop a Muncher on a floating 3-tile ledge and make sure it never falls off.
    const data = JSON.parse(JSON.stringify(G.TEST_LEVEL_DATA));
    data.rows[8] = data.rows[8].substring(0, 70) + '###' + data.rows[8].substring(73);
    data.rows[7] = data.rows[7].substring(0, 71) + 'e' + data.rows[7].substring(72);
    G.game.useLevel(data); T.place(66); G.game.player.spawnAt(80, 12);
    const m = T.ent('moss_muncher'); const c = G.game.camera; c.x = 66 * 16; // keep it on screen
    let minX = 1e9, maxX = -1e9; for (let i = 0; i < 600; i++) { G.game.step(1); c.x = 66 * 16; minX = Math.min(minX, m.x); maxX = Math.max(maxX, m.x); }
    const r = { minX, maxX, y: m.y, alive: G.game.entities.includes(m) };
    G.game.useLevel(G.TEST_LEVEL_DATA); return r;
  });
  check('Moss Muncher turns at ledges', s.alive && s.y === 8 * 16 - 12 && s.minX >= 70 * 16 - 1 && s.maxX <= 73 * 16 - 14 + 1, s);

  // ---- Pit -> heart loss + respawn at start ----
  s = await ev(() => {
    T.fresh(); T.place(40); G.input.set('right', true);
    const n = T.until(() => G.game.state === 'respawn', 120); G.input.releaseAll();
    const r = { n, hearts: G.game.hearts };
    T.until(() => G.game.state === 'playing', 120);
    const p = G.game.player; Object.assign(r, { state: G.game.state, x: p.x, facing: p.facing, invuln: p.invuln, onGround: p.onGround });
    return r;
  });
  check('pit costs 1 heart', s.n > 0 && s.hearts === 2, s);
  check('pit respawn at start facing right', s.state === 'playing' && s.x === 2 * 16 + 2 && s.facing === 1, s);

  // ---- Checkpoint ----
  s = await ev(() => {
    T.fresh(); G.game.hearts = 1; T.place(48); T.walkRight(40);
    const cp = T.ent('checkpoint');
    const r = { activated: cp.activated, hearts: G.game.hearts, checkpoint: G.game.checkpoint };
    T.place(64); G.input.set('right', true); T.until(() => G.game.state === 'respawn', 120); G.input.releaseAll();
    T.until(() => G.game.state === 'playing', 120);
    r.respawnX = G.game.player.x; r.heartsAfterPit = G.game.hearts;
    T.walkRight(30); r.heartsAfterRetouch = G.game.hearts;
    return r;
  });
  check('checkpoint activates, sets respawn, refills hearts', s.activated && s.hearts === 3 && s.checkpoint && s.checkpoint.tx === 50, s);
  check('pit after checkpoint respawns at checkpoint', s.respawnX === 50 * 16 + 2 && s.heartsAfterPit === 2, s);
  check('checkpoint refills hearts only once', s.heartsAfterRetouch === 2, s.heartsAfterRetouch);

  // ---- Death at 0 hearts ----
  s = await ev(() => {
    T.fresh(); G.game.hearts = 1; T.place(24); G.input.set('right', true);
    const n = T.until(() => G.game.state !== 'playing', 60); G.input.releaseAll();
    const r = { n, state: G.game.state, hearts: G.game.hearts };
    G.game.step(30); r.stillDead = G.game.state === 'dead';
    G.input.tap('start'); G.game.step(1); r.after = G.game.state; r.heartsAfter = G.game.hearts;
    return r;
  });
  check('0 hearts from damage -> dead (death card)', s.state === 'dead' && s.hearts === 0 && s.stillDead, s);
  check('Enter on death card restarts', s.after === 'playing' && s.heartsAfter === 3, s);
  s = await ev(() => { T.fresh(); G.game.hearts = 1; T.place(40); G.input.set('right', true); T.until(() => G.game.state !== 'playing', 120); G.input.releaseAll(); return G.game.state; });
  check('0 hearts from pit -> dead', s === 'dead', s);

  // ---- Restart resets everything ----
  s = await ev(() => {
    T.fresh();
    T.place(3); T.walkRight(40);                                                   // coins
    T.place(9); G.input.set('jump', true); G.game.step(40); G.input.releaseAll();   // bonus block
    const m = T.ent('moss_muncher'); const p = G.game.player; T.place(15); p.x = m.x + 1; p.y = m.y - 30; T.until(() => m.squashed, 40); // stomp
    T.place(48); T.walkRight(40);                                                  // checkpoint
    T.place(24); T.walkRight(30);                                                  // spikes: -1 heart
    G.game.step(120);
    const before = { coins: G.game.coins, hearts: G.game.hearts, cp: !!G.game.checkpoint, block: G.game.world.tileAt(9, 9), time: G.game.time, n: G.game.entities.length };
    G.input.tap('restart'); G.game.step(1);
    const g = G.game;
    const after = { state: g.state, coins: g.coins, hearts: g.hearts, cp: g.checkpoint, block: g.world.tileAt(9, 9), time: g.time, n: g.entities.length, x: g.player.x,
      muncher: !!g.entities.find(e => e.type === 'moss_muncher' && !e.squashed) };
    return { before, after };
  });
  check('state changed before restart', s.before.coins >= 3 && s.before.hearts === 2 && s.before.cp && s.before.block === 'used_block', s.before);
  check('R restart resets coins/hearts/checkpoint/timer/enemies/blocks', s.after.state === 'playing' && s.after.coins === 0 && s.after.hearts === 3 &&
    s.after.cp === null && s.after.block === 'bonus_block' && s.after.time <= 1 && s.after.n === 7 && s.after.muncher && s.after.x === 34, s.after);

  // ---- Moving platform ----
  s = await ev(() => {
    T.fresh(); const p = G.game.player, m = G.game.platforms[0]; T.place(52);
    p.x = m.x + 18; p.y = m.y - p.h - 2; p.vy = 0; p.onGround = false;
    let minY = 1e9, maxY = -1e9, riding = 0, offTop = 0, still = 0, lastY = m.y;
    for (let i = 0; i < 400; i++) {
      G.game.step(1);
      minY = Math.min(minY, m.y); maxY = Math.max(maxY, m.y);
      if (p.riding === m) riding++;
      if (i > 3 && Math.abs(p.y + p.h - m.y) > 0.01) offTop++;
      if (m.y === lastY) still++; lastY = m.y;
    }
    return { minY, maxY, riding, offTop, still, state: G.game.state, hearts: G.game.hearts };
  });
  check('platform travels between its markers (128..192)', s.minY === 128 && s.maxY === 192, s);
  check('platform pauses at the ends', s.still >= 40, s.still);
  check('platform carries Pip (stays on top, no fall)', s.riding >= 395 && s.offTop === 0 && s.state === 'playing' && s.hearts === 3, s);
  s = await ev(() => {
    T.fresh(); const p = G.game.player, m = G.game.platforms[0]; T.place(52);
    p.x = m.x + 18; p.y = m.y - p.h - 2; G.game.step(5);
    G.input.set('right', true); G.input.set('run', true);
    const n = T.until(() => !p.riding, 60);
    G.game.step(60); G.input.releaseAll();
    return { n, x: p.x, state: G.game.state };
  });
  check('Pip can walk off the platform', s.n > 0, s);
  s = await ev(() => {
    T.fresh(); const p = G.game.player, m = G.game.platforms[0]; T.place(52);
    G.game.step(1);
    p.x = m.x + 18; p.y = m.y + 20; p.vy = -5; p.onGround = false; // from below, rising
    G.game.step(1);
    return { y: p.y, passedThrough: p.y < m.y + 20, riding: !!p.riding };
  });
  check('platform is one-way (no collision from below)', s.passedThrough && !s.riding, s);

  // ---- Goal ----
  s = await ev(() => { T.fresh(); T.place(87); G.input.set('right', true); const n = T.until(() => G.game.state === 'complete', 120); G.input.releaseAll(); const t = G.game.time; G.game.step(30); return { n, timeFrozen: G.game.time === t }; });
  check('goal -> complete, timer stops', s.n > 0 && s.timeFrozen, s);

  // ---- Timer and pause ----
  s = await ev(() => { T.fresh(); G.game.step(60); const t1 = G.game.time; G.input.tap('pause'); G.game.step(1); G.game.step(60); const t2 = G.game.time; G.input.tap('pause'); G.game.step(1); return { t1, t2, state: G.game.state }; });
  check('timer counts in play, not while paused', s.t1 >= 60 && s.t2 === s.t1 && s.state === 'playing', s);

  // ---- HUD render, screenshot ----
  await ev(() => { T.fresh(); T.place(14); G.game.step(30); });
  await page.screenshot({ path: path.join(shots, 'gameplay_check.png') });

  // ---- Designer's real level: loads and survives a scripted run ----
  s = await ev(() => {
    G.game.useLevel(null);
    const c = {}; G.game.entities.forEach(e => { c[e.type] = (c[e.type] || 0) + 1; });
    G.input.set('right', true);
    for (let i = 0; i < 1200; i++) { if (i % 45 === 0) G.input.set('jump', true); if (i % 45 === 25) G.input.set('jump', false); G.game.step(1); }
    G.input.releaseAll();
    return { name: G.game.world.name, cols: G.game.world.cols, counts: c, platforms: G.game.platforms.length, state: G.game.state, x: Math.round(G.game.player.x), coins: G.game.coins, hearts: G.game.hearts };
  });
  check('real level (js/level.js) loads and runs 1200 frames', s.cols > 0 && Object.keys(s.counts).length > 0, s);
  await page.screenshot({ path: path.join(shots, 'gameplay_real_level.png') });

  check('no console errors', errors.length === 0, errors);
  await browser.close();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exitCode = failures ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
