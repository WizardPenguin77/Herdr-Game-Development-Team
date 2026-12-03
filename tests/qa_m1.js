/* eslint-env node */
// QA-owned independent Milestone 1 checks. Development tool only.
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const url = process.env.GAME_URL || 'file:///D:/Projects/herdrpractice/index.html';
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const shots = path.join(__dirname, 'screenshots');
let failures = 0;

function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === undefined ? '' : ` -> ${JSON.stringify(detail)}`}`);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(shots, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    userDataDir: path.join(shots, '.qa-m1-profile'),
    args: ['--allow-file-access-from-files']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  await page.goto(url, { waitUntil: 'load' });
  await new Promise(resolve => setTimeout(resolve, 250));

  const ev = (fn, arg) => page.evaluate(fn, arg);
  const snap = () => ev(() => G.game.snapshot());
  const reset = tx => ev(tx => {
    G.game.setManual(true);
    G.input.releaseAll();
    G.game.player.spawnAt(tx, 12);
    G.game.camera.snap(G.game.player);
    G.game.step(5);
  }, tx);

  await page.screenshot({ path: path.join(shots, 'qa-m1-title.png') });
  check('title state and canvas', await ev(() => G.game.state === 'title' && !!document.querySelector('canvas')));

  await ev(() => { G.input.tap('start'); G.game.step(1); });
  check('title transitions to playing', (await snap()).state === 'playing');
  await page.screenshot({ path: path.join(shots, 'qa-m1-playing.png') });

  // Movement acceleration and braking are sampled independently of target-speed checks.
  await reset(3);
  const movement = await ev(() => {
    const p = G.game.player; const samples = [];
    G.input.set('right', true);
    for (let i = 0; i < 8; i++) { G.game.step(1); samples.push(p.vx); }
    G.input.releaseAll();
    for (let i = 0; i < 8; i++) { G.game.step(1); samples.push(p.vx); }
    return samples;
  });
  check('acceleration is monotonic before cap', movement.slice(0, 7).every((v, i, a) => i === 0 || v >= a[i - 1]) && movement[7] > 0, movement);
  check('release decelerates', movement[15] < movement[8] && movement[15] === 0, movement.slice(8));

  // Compare peak heights for an actual tap versus a held jump.
  const jumpHeight = hold => ev(holdFrames => {
    const p = G.game.player; const startY = p.y; let minY = p.y;
    G.input.set('jump', true);
    for (let i = 0; i < 80; i++) {
      if (i === holdFrames) G.input.set('jump', false);
      G.game.step(1); minY = Math.min(minY, p.y);
    }
    G.input.releaseAll();
    return { height: startY - minY, landed: p.onGround };
  }, hold);
  await reset(3); const held = await jumpHeight(80);
  await reset(3); const tapped = await jumpHeight(2);
  check('variable jump has distinct tap/hold heights', held.height > tapped.height * 1.8 && tapped.height > 5 && held.landed && tapped.landed, { held, tapped });

  // Independent ceiling and tile seam checks.
  await reset(12);
  const ceiling = await ev(() => {
    const p = G.game.player; G.input.set('jump', true); let minY = p.y; let ceilingHit = false;
    for (let i = 0; i < 45; i++) { G.game.step(1); minY = Math.min(minY, p.y); if (p.y === 160 && p.vy === 0) ceilingHit = true; }
    G.input.releaseAll(); return { minY, ceilingHit };
  });
  check('ceiling collision resolves without penetration', ceiling.minY >= 160 && ceiling.ceilingHit, ceiling);

  await reset(0);
  const seams = await ev(() => {
    const p = G.game.player; const ys = []; G.input.set('right', true); G.input.set('run', true);
    for (let i = 0; i < 100; i++) { G.game.step(1); ys.push(p.y); }
    G.input.releaseAll(); return { distinctY: [...new Set(ys)].length, finalX: p.x, onGround: p.onGround };
  });
  check('floor tile seams do not snag', seams.distinctY === 1 && seams.onGround && seams.finalX > 190, seams);

  // Coyote and jump buffer behavior.
  await reset(3);
  const coyote = await ev(() => {
    const p = G.game.player; p.spawnAt(16, 12); G.game.step(2); G.input.set('right', true);
    let left = 0; while (p.onGround && left++ < 100) G.game.step(1);
    G.game.step(3); G.input.tap('jump'); G.game.step(1); G.input.releaseAll(); return p.vy;
  });
  check('coyote jump works after leaving ledge', coyote < -4, coyote);
  const buffered = await ev(() => {
    const p = G.game.player; p.spawnAt(3, 12); G.game.step(2); p.y -= 50; p.vy = 4; p.onGround = false;
    G.input.tap('jump'); let jumped = false;
    for (let i = 0; i < 40; i++) { G.game.step(1); if (p.vy < -4) jumped = true; }
    G.input.releaseAll(); return jumped;
  });
  check('jump buffer triggers near landing', buffered === true);

  // Camera ends and pit recovery.
  const camera = await ev(() => {
    const p = G.game.player; p.spawnAt(3, 12); G.game.camera.snap(p); G.game.step(2); const left = G.game.camera.x;
    p.spawnAt(62, 12); G.game.step(240); const right = G.game.camera.x;
    return { left, right, max: G.game.world.pixelWidth - 426 };
  });
  check('camera clamps both level bounds', camera.left === 0 && camera.right <= camera.max && Math.abs(camera.right - camera.max) < 0.5, camera);

  const pit = await ev(() => {
    const p = G.game.player; p.spawnAt(17, 12); G.input.set('right', true); let dead = false;
    for (let i = 0; i < 300; i++) { G.game.step(1); if (G.game.state === 'dead') dead = true; if (dead && G.game.state === 'playing') break; }
    G.input.releaseAll(); return { dead, state: G.game.state, x: p.x, deaths: G.game.deaths };
  });
  check('pit death respawns at start', pit.dead && pit.state === 'playing' && pit.x === 50 && pit.deaths === 1, pit);
  await page.screenshot({ path: path.join(shots, 'qa-m1-respawn.png') });

  // Pause and restart state integrity.
  const pause = await ev(() => {
    G.input.tap('pause'); G.game.step(1); const paused = G.game.state; const x = G.game.player.x;
    G.input.set('right', true); G.game.step(20); const frozen = G.game.player.x === x;
    G.input.releaseAll(); G.input.tap('pause'); G.game.step(1); return { paused, frozen, resumed: G.game.state };
  });
  check('pause freezes simulation and resumes', pause.paused === 'paused' && pause.frozen && pause.resumed === 'playing', pause);
  const restart = await ev(() => { G.game.player.spawnAt(40, 5); G.input.tap('restart'); G.game.step(1); return G.game.snapshot(); });
  check('restart restores initial state', restart.state === 'playing' && restart.player.x === 50 && restart.deaths === 0, restart);

  // Real keyboard input in real-time mode, separate from G.input test overrides.
  await ev(() => { G.game.setManual(false); G.input.releaseAll(); G.game.restart(); });
  const x0 = await ev(() => G.game.player.x);
  await page.keyboard.down('ArrowRight');
  await new Promise(resolve => setTimeout(resolve, 350));
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('Space');
  await new Promise(resolve => setTimeout(resolve, 80));
  await page.keyboard.up('Space');
  await new Promise(resolve => setTimeout(resolve, 30));
  const keyboard = await snap();
  check('real keyboard moves and jumps', keyboard.player.x - x0 > 10 && keyboard.player.y < 194, keyboard);

  // Manual fixed-step accounting and a broad realtime pacing sanity window.
  const fixed = await ev(() => {
    G.game.setManual(true); const before = G.game.frame; G.game.step(120); return G.game.frame - before;
  });
  check('manual stepping advances exactly 60 Hz ticks', fixed === 120, fixed);
  await ev(() => { G.game.setManual(false); G.game.restart(); });
  const frame0 = await ev(() => G.game.frame);
  await new Promise(resolve => setTimeout(resolve, 1000));
  const realtimeFrames = (await ev(frame => G.game.frame - frame, frame0));
  check('realtime frame pacing is near 60 Hz', realtimeFrames >= 45 && realtimeFrames <= 75, realtimeFrames);

  check('no console errors', errors.length === 0, errors);
  await browser.close();
  console.log(failures ? `\n${failures} FAILED` : '\nALL QA M1 PASSED');
  process.exitCode = failures ? 1 : 0;
})().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
